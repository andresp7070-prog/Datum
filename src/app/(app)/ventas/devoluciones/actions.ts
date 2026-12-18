"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  MENSAJE_ACEPTAR_EN_VENTA_ANULADA,
  MENSAJE_VENTA_ANULADA,
  claveDeProducto,
  disponiblePorLinea,
  mensajeMontoSobreElTope,
  mensajeMontoSobreLoPagado,
  repartirLoDevuelto,
  resumirDevoluciones,
  soloDevuelveElCupon,
  topeDeMonto,
  validarPedidoDeDevolucion,
  type DevolucionDeVenta,
  type EstadoDevolucion,
  type TipoDevolucion,
} from "@/lib/devoluciones";
import { cuponPuedeRecuperarSaldo, type EstadoGuardadoDelCupon } from "@/lib/cupones";
import { ahoraFecha } from "@/lib/fecha";
import {
  emitirNotaCreditoDeDevolucion,
  type NotaCreditoEmitida,
} from "@/lib/nota-credito-devolucion";
import { leerCuponMontoDeLaVenta, revisarTopeDeMonto } from "@/lib/tope-devolucion";

export type ItemVentaEncontrado = {
  ventaItemId: string;
  itemId: string | null;
  nombreLibre: string | null;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  // Unidades de este producto que ya van en otra devolución de esta venta
  // (pendiente o aceptada — una rechazada no cuenta).
  yaDevuelto: number;
  // Cuántas unidades se pueden devolver todavía desde esta línea.
  disponible: number;
};

export type DevolucionPrevia = {
  id: string;
  tipo: TipoDevolucion;
  estado: EstadoDevolucion;
  fecha: string;
};

// El cupón con el que se pagó (en parte) una venta. Al devolverla, el reembolso o el
// cupón nuevo son solo por lo que el cliente pagó en dinero, y la parte que cubrió
// este cupón vuelve a él si sigue vigente (ver resolver_devolucion() en schema.sql).
export type CuponDeLaVenta = {
  // Cuánto cubrió el cupón en esa venta (ventas.cupon_monto).
  monto: number;
  // Si el cupón sigue vigente hoy (no venció ni se canceló) y, por lo tanto, lo que
  // cubrió puede volver a él; null si no se pudo revisar.
  recuperable: boolean | null;
  // "AAAA-MM-DD", o null si no vence nunca (o no se pudo revisar).
  fechaVencimiento: string | null;
};

export type VentaEncontrada = {
  id: string;
  numeroVenta: number | null;
  fecha: string;
  monto: number;
  clienteNombre: string | null;
  contactoId: string | null;
  // Una venta anulada con nota crédito ya devolvió todo su inventario al
  // anularse (ver anular_venta() en schema.sql) — devolverla otra vez
  // sumaría esas unidades dos veces.
  anulada: boolean;
  devueltaPorCompleto: boolean;
  devolucionesPrevias: DevolucionPrevia[];
  items: ItemVentaEncontrado[];
  // La factura electrónica validada de la venta, si la tiene: al aceptar la
  // devolución con reembolso o cupón, Datum emite su nota crédito. Es solo el
  // aviso — la acción de aceptar lo vuelve a revisar por su cuenta.
  facturaElectronica: { numero: string } | null;
  // El cupón con el que se pagó la venta, si usó uno. Es solo para explicar y
  // sugerir montos en pantalla: el servidor lo vuelve a revisar al registrar.
  cupon: CuponDeLaVenta | null;
  // Si no se pudo revisar si la venta usó un cupón (no se pierde la pantalla: el
  // servidor igual lo revisa antes de registrar nada).
  errorCupon: string | null;
};

type DevolucionConDatos = DevolucionDeVenta & { id: string; fecha: string };

// Las devoluciones de una venta que cuentan para saber qué ya se devolvió.
// Trae también las rechazadas (para mostrarlas en la pantalla); la regla de
// src/lib/devoluciones.ts es la que decide cuáles no suman.
async function cargarDevolucionesDeVenta(
  supabase: SupabaseClient,
  empresaId: string,
  ventaId: string,
): Promise<{ error: string | null; devoluciones: DevolucionConDatos[] }> {
  const { data, error } = await supabase
    .from("devoluciones")
    .select("id, tipo, estado, fecha, devoluciones_items ( item_id, nombre_libre, cantidad )")
    .eq("empresa_id", empresaId)
    .eq("venta_id", ventaId)
    .order("fecha", { ascending: false });

  if (error) return { error: error.message, devoluciones: [] };
  return { error: null, devoluciones: (data ?? []) as unknown as DevolucionConDatos[] };
}

// El cupón con el que se pagó la venta, si usó uno, y si todavía puede recuperar
// saldo. Consulta APARTE y no fatal, a propósito: si falla, la pantalla sigue
// funcionando (el servidor vuelve a revisarlo todo antes de registrar) y solo se
// pierde la explicación del cupón.
async function cargarCuponDeLaVenta(
  supabase: SupabaseClient,
  ventaId: string,
): Promise<{ cupon: CuponDeLaVenta | null; error: string | null }> {
  const { data: venta, error } = await supabase
    .from("ventas")
    .select("cupon_id, cupon_monto")
    .eq("id", ventaId)
    .maybeSingle();
  if (error) return { cupon: null, error: error.message };

  const monto = Number(venta?.cupon_monto ?? 0);
  if (!(monto > 0) || !venta?.cupon_id) return { cupon: null, error: null };

  const { data: cupon, error: errorCupon } = await supabase
    .from("cupones")
    .select("estado, fecha_vencimiento")
    .eq("id", venta.cupon_id)
    .maybeSingle();
  if (errorCupon || !cupon) {
    return { cupon: { monto, recuperable: null, fechaVencimiento: null }, error: null };
  }
  return {
    cupon: {
      monto,
      recuperable: cuponPuedeRecuperarSaldo(
        { estado: cupon.estado as EstadoGuardadoDelCupon, fecha_vencimiento: cupon.fecha_vencimiento },
        ahoraFecha(),
      ),
      fechaVencimiento: cupon.fecha_vencimiento,
    },
    error: null,
  };
}

export async function buscarVentaParaDevolucion(input: {
  ventaId?: string;
  numeroVenta?: number;
}): Promise<{ error: string | null; venta?: VentaEncontrada }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No hay sesión activa." };

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("empresa_id")
    .eq("id", user.id)
    .single();
  if (!perfil?.empresa_id) return { error: "Tu usuario no tiene una empresa asignada." };

  let query = supabase
    .from("ventas")
    .select(
      "id, numero_venta, fecha, monto, anulada, cliente_nombre, contacto_id, ventas_items ( id, item_id, cantidad, nombre_libre, precio_unitario, inventario_items ( nombre ) )",
    )
    .eq("empresa_id", perfil.empresa_id);

  if (input.ventaId) {
    query = query.eq("id", input.ventaId);
  } else if (input.numeroVenta) {
    query = query.eq("numero_venta", input.numeroVenta);
  } else {
    return { error: "Escribe un número de venta para buscar." };
  }

  const { data: venta, error: errorVenta } = await query.maybeSingle();

  if (errorVenta) {
    return { error: `No se pudo buscar la venta: ${errorVenta.message}` };
  }

  if (!venta) {
    return { error: "No se encontró ninguna venta con ese número." };
  }

  type ItemLinea = {
    id: string;
    item_id: string | null;
    cantidad: number;
    nombre_libre: string | null;
    precio_unitario: number;
    inventario_items: { nombre: string } | null;
  };

  // Sin saber qué ya se devolvió no se puede dejar registrar otra con
  // seguridad — mejor avisar que mostrar el formulario "a ciegas".
  const { error: errorPrevias, devoluciones } = await cargarDevolucionesDeVenta(
    supabase,
    perfil.empresa_id,
    venta.id,
  );
  if (errorPrevias) {
    return {
      error: `No se pudieron revisar las devoluciones anteriores de esta venta: ${errorPrevias}`,
    };
  }

  const lineas = venta.ventas_items as unknown as ItemLinea[];
  const resumen = resumirDevoluciones(lineas, devoluciones);
  const disponibles = disponiblePorLinea(lineas, resumen);

  const items = lineas.map((linea, indice) => {
    const clave = claveDeProducto(linea.item_id, linea.nombre_libre);
    return {
      ventaItemId: linea.id,
      itemId: linea.item_id,
      nombreLibre: linea.nombre_libre,
      nombre: linea.inventario_items?.nombre ?? linea.nombre_libre ?? "Producto eliminado",
      cantidad: Number(linea.cantidad),
      precioUnitario: Number(linea.precio_unitario),
      yaDevuelto: clave ? (resumen.devuelto.get(clave) ?? 0) : 0,
      disponible: disponibles[indice],
    };
  });

  // Consulta APARTE y no fatal, a propósito: si falla, la pantalla sigue
  // funcionando y solo se pierde el aviso de la factura electrónica.
  const { data: factura } = await supabase
    .from("facturas_electronicas")
    .select("numero_factus")
    .eq("venta_id", venta.id)
    .eq("estado", "validada")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { cupon, error: errorCupon } = await cargarCuponDeLaVenta(supabase, venta.id);

  return {
    error: null,
    venta: {
      id: venta.id,
      numeroVenta: venta.numero_venta,
      fecha: venta.fecha,
      monto: Number(venta.monto),
      clienteNombre: venta.cliente_nombre,
      contactoId: venta.contacto_id,
      anulada: Boolean(venta.anulada),
      devueltaPorCompleto: resumen.devueltaPorCompleto,
      devolucionesPrevias: devoluciones.map((d) => ({
        id: d.id,
        tipo: d.tipo,
        estado: d.estado,
        fecha: d.fecha,
      })),
      items,
      facturaElectronica: factura?.numero_factus ? { numero: factura.numero_factus } : null,
      cupon,
      errorCupon,
    },
  };
}

export type ItemDevolucionInput = {
  itemId: string | null;
  nombreLibre: string | null;
  cantidad: number;
  estadoProducto: "buen_estado" | "danado";
};

// La regla "no se devuelve dos veces lo mismo" vive acá (en el servidor) y no
// en la función de la base de datos: así no hace falta correr nada a mano en
// Supabase y la lógica de negocio se queda en el código propio. Devuelve el
// mensaje de error, o null si la devolución se puede registrar.
async function revisarDevolucion(
  supabase: SupabaseClient,
  empresaId: string,
  input: { ventaId: string; items: ItemDevolucionInput[] },
): Promise<string | null> {
  if (input.items.length === 0) return "Elige al menos un producto de esta venta.";
  if (input.items.some((item) => !(item.cantidad > 0))) {
    return "La cantidad de cada producto debe ser mayor a cero.";
  }

  const { data: venta, error: errorVenta } = await supabase
    .from("ventas")
    .select("id, anulada, ventas_items ( item_id, nombre_libre, cantidad, inventario_items ( nombre ) )")
    .eq("id", input.ventaId)
    .eq("empresa_id", empresaId)
    .maybeSingle();

  if (errorVenta) return `No se pudo revisar la venta: ${errorVenta.message}`;
  if (!venta) return "No se encontró la venta que se quiere devolver.";
  if (venta.anulada) return MENSAJE_VENTA_ANULADA;

  const { error: errorPrevias, devoluciones } = await cargarDevolucionesDeVenta(
    supabase,
    empresaId,
    venta.id,
  );
  if (errorPrevias) {
    return `No se pudieron revisar las devoluciones anteriores de esta venta: ${errorPrevias}`;
  }

  type LineaConNombre = {
    item_id: string | null;
    nombre_libre: string | null;
    cantidad: number;
    inventario_items: { nombre: string } | null;
  };
  const lineas = venta.ventas_items as unknown as LineaConNombre[];
  const resumen = resumirDevoluciones(lineas, devoluciones);

  const nombres = new Map<string, string>();
  for (const linea of lineas) {
    const clave = claveDeProducto(linea.item_id, linea.nombre_libre);
    if (clave && !nombres.has(clave)) {
      nombres.set(clave, linea.inventario_items?.nombre ?? linea.nombre_libre ?? "Producto");
    }
  }

  return validarPedidoDeDevolucion(
    input.items.map((item) => ({
      itemId: item.itemId,
      nombreLibre: item.nombreLibre,
      cantidad: item.cantidad,
    })),
    resumen,
    nombres,
  );
}

// Cómo se le responde al cliente cuando se devuelve algo. Con esto, la devolución
// se hace COMPLETA en un solo paso (ver registrarDevolucion).
export type RespuestaAlCliente = {
  resolucion: "reembolso" | "cambio" | "cupon";
  montoReembolso?: number;
  itemCambioId?: string;
  cantidadCambio?: number;
  cuponMonto?: number;
  cuponVencimiento?: string;
};

type NotaCreditoDeDevolucion = { numero: string; linkPublico: string; linkQr: string };

// Revisa, ANTES de registrar nada, que la respuesta elegida se pueda cumplir: el
// cupón necesita un cliente del CRM, el cambio necesita stock del producto de
// reemplazo, y un reembolso o un cupón no pueden pasar de lo que el cliente pagó
// en dinero por lo que se devuelve (si la venta usó un cupón, la parte que cubrió
// ese cupón no se da en dinero: vuelve al cupón). Es solo para no registrar algo
// que se sabe que va a fallar — la función de la base de datos vuelve a revisar
// sus propias reglas. Devuelve también cuánto cubrió un cupón en la venta (0 si no
// usó ninguno), para que quien registra sepa si hay que mirar qué volvió al cupón.
async function revisarRespuesta(
  supabase: SupabaseClient,
  empresaId: string,
  input: {
    ventaId: string;
    contactoId: string | null;
    items: ItemDevolucionInput[];
    respuesta: RespuestaAlCliente;
  },
): Promise<{ error: string | null; cuponEnVenta: number }> {
  const r = input.respuesta;

  if (r.resolucion === "cambio") {
    if (!r.itemCambioId) return { error: "Elige el producto de reemplazo.", cuponEnVenta: 0 };
    if (!(Number(r.cantidadCambio) > 0)) {
      return { error: "La cantidad del producto de reemplazo debe ser mayor a cero.", cuponEnVenta: 0 };
    }
    const { data: producto, error } = await supabase
      .from("inventario_items")
      .select("cantidad")
      .eq("id", r.itemCambioId)
      .eq("empresa_id", empresaId)
      .maybeSingle();
    if (error) return { error: `No se pudo revisar el producto de reemplazo: ${error.message}`, cuponEnVenta: 0 };
    if (!producto) return { error: "El producto de reemplazo no existe.", cuponEnVenta: 0 };
    // Al aceptar, la función de la base de datos primero devuelve al inventario
    // lo que vuelve en buen estado y DESPUÉS revisa el stock del reemplazo: si
    // se cambia por el mismo producto, esas unidades cuentan.
    const quedaranPorDevolucion = input.items
      .filter((item) => item.itemId === r.itemCambioId && item.estadoProducto === "buen_estado")
      .reduce((suma, item) => suma + Number(item.cantidad), 0);
    const disponible = Number(producto.cantidad) + quedaranPorDevolucion;
    if (disponible < Number(r.cantidadCambio)) {
      return {
        error: `No hay suficiente stock del producto de reemplazo: quedan ${disponible}, se necesitan ${r.cantidadCambio}.`,
        cuponEnVenta: 0,
      };
    }
    return { error: null, cuponEnVenta: 0 };
  }

  const esCupon = r.resolucion === "cupon";
  const monto = esCupon ? r.cuponMonto : r.montoReembolso;
  if (esCupon && !input.contactoId) {
    return { error: "Esta devolución no tiene cliente asociado — no se puede crear un cupón.", cuponEnVenta: 0 };
  }
  const mensajeMontoCero = esCupon
    ? "El monto del cupón debe ser mayor a cero."
    : "El monto del reembolso debe ser mayor a cero.";
  // Revisión barata primero: solo un reembolso de exactamente $0 podría ser válido
  // (ver abajo); cualquier otro monto tiene que ser mayor a cero.
  if (!(Number(monto) > 0) && !(!esCupon && Number(monto) === 0)) {
    return { error: mensajeMontoCero, cuponEnVenta: 0 };
  }

  const { data: lineas, error: errorLineas } = await supabase
    .from("ventas_items")
    .select("id, item_id, nombre_libre, cantidad, precio_unitario")
    .eq("venta_id", input.ventaId);
  if (errorLineas) {
    return { error: `No se pudo revisar el valor de lo devuelto: ${errorLineas.message}`, cuponEnVenta: 0 };
  }
  // Sin saber si la venta se pagó con un cupón no se puede poner el tope con
  // seguridad: se falla cerrado, no se registra nada.
  const { error: errorCupon, cuponMonto } = await leerCuponMontoDeLaVenta(supabase, input.ventaId);
  if (errorCupon) {
    return {
      error: `No se pudo revisar si la venta se pagó con un cupón (${errorCupon}), así que no se registró nada. Intenta de nuevo.`,
      cuponEnVenta: 0,
    };
  }

  const reparto = repartirLoDevuelto(
    lineas ?? [],
    input.items.map((item) => ({
      item_id: item.itemId,
      nombre_libre: item.nombreLibre,
      cantidad: item.cantidad,
    })),
    cuponMonto,
  );

  // El monto tiene que ser mayor a cero — salvo un reembolso de $0 cuando el cliente
  // no puso dinero por lo que devuelve (todo lo cubrió el cupón): ahí solo vuelve
  // el cupón. Un cupón NUEVO nunca puede ser de $0.
  const reembolsoSoloDelCupon = !esCupon && Number(monto) === 0 && soloDevuelveElCupon(reparto);
  if (!(Number(monto) > 0) && !reembolsoSoloDelCupon) {
    return { error: mensajeMontoCero, cuponEnVenta: cuponMonto };
  }

  if (reparto !== null) {
    const tope = topeDeMonto(reparto.pagado);
    if (Number(monto) > tope) {
      return {
        error: reparto.cupon > 0 ? mensajeMontoSobreLoPagado(tope) : mensajeMontoSobreElTope(tope),
        cuponEnVenta: cuponMonto,
      };
    }
  }
  return { error: null, cuponEnVenta: cuponMonto };
}

// Si algo falla después de registrar la devolución (Factus rechaza la nota, no
// alcanza el stock, se cae la conexión…), se deja todo como estaba: nadie quiere
// ver en el historial una devolución a medias. Solo se borra si hay certeza de
// que no pasó nada fuera de Datum:
//  - sigue pendiente (si la base de datos sí alcanzó a aceptarla, se respeta);
//  - y, si la venta tiene factura electrónica, ninguna nota de esta devolución
//    está viva en Factus (pendiente de confirmar o ya validada — esas sí pueden
//    existir ante la DIAN y no se borran jamás).
// Devuelve qué pasó: "deshecha", "conservada" (queda pendiente en Devoluciones
// para terminarla o cerrarla desde ahí) o "ya_aceptada".
async function deshacerDevolucionFallida(
  supabase: SupabaseClient,
  empresaId: string,
  devolucionId: string,
  ventaId: string,
): Promise<"deshecha" | "conservada" | "ya_aceptada"> {
  const { data: fila, error: errorFila } = await supabase
    .from("devoluciones")
    .select("estado")
    .eq("id", devolucionId)
    .eq("empresa_id", empresaId)
    .maybeSingle();
  if (errorFila) return "conservada";
  if (!fila) return "deshecha";
  if (fila.estado === "aceptada") return "ya_aceptada";
  if (fila.estado !== "pendiente") return "conservada";

  const { data: facturas, error: errorFacturas } = await supabase
    .from("facturas_electronicas")
    .select("id")
    .eq("venta_id", ventaId)
    .eq("estado", "validada")
    .limit(1);
  if (errorFacturas) return "conservada";

  if ((facturas ?? []).length > 0) {
    const { data: notas, error: errorNotas } = await supabase
      .from("notas_credito_devoluciones")
      .select("id, estado")
      .eq("devolucion_id", devolucionId);
    if (errorNotas) return "conservada";
    if ((notas ?? []).some((nota) => nota.estado !== "rechazada")) return "conservada";
    if ((notas ?? []).length > 0) {
      // Las rechazadas (Factus nunca las validó) solo estorban a la llave foránea.
      const { error } = await supabase
        .from("notas_credito_devoluciones")
        .delete()
        .eq("devolucion_id", devolucionId);
      if (error) return "conservada";
    }
  }

  const { error: errorItems } = await supabase
    .from("devoluciones_items")
    .delete()
    .eq("devolucion_id", devolucionId);
  if (errorItems) return "conservada";
  const { error: errorDevolucion } = await supabase
    .from("devoluciones")
    .delete()
    .eq("id", devolucionId)
    .eq("estado", "pendiente");
  return errorDevolucion ? "conservada" : "deshecha";
}

// La devolución se hace COMPLETA en un solo paso desde Ventas (pedido de Andrés,
// 2026-12-17): se elige qué se devuelve y cómo se le responde al cliente
// (reembolso, cambio o cupón), y al guardar pasa todo junto — vuelve el
// inventario, queda el reembolso o el cupón, y si la venta tiene factura
// electrónica se emite la nota crédito. Por dentro usa las mismas dos funciones de
// siempre (registrar_devolucion y resolver_devolucion) una detrás de la otra: no
// cambia nada de la base de datos. Si algo falla, no queda nada guardado y se
// dice el motivo (ver deshacerDevolucionFallida). Sin "respuesta" (quien llame así
// es de antes de este flujo), solo se registra como pendiente.
export async function registrarDevolucion(input: {
  ventaId: string;
  contactoId: string | null;
  tipo: "devolucion" | "garantia";
  motivo: string;
  items: ItemDevolucionInput[];
  respuesta?: RespuestaAlCliente;
}): Promise<{
  error: string | null;
  devolucionId?: string;
  notaCredito?: NotaCreditoDeDevolucion;
  // Solo si la venta se pagó en parte con un cupón y se resolvió con reembolso o
  // cupón: cuánto de ese cupón volvió al cliente (0 si ya no estaba vigente). Se
  // lee de lo que de verdad guardó la base de datos; undefined si no se pudo leer.
  cuponRestituido?: number;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No hay sesión activa." };

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("empresa_id")
    .eq("id", user.id)
    .single();
  if (!perfil?.empresa_id) return { error: "Tu usuario no tiene una empresa asignada." };
  const empresaId: string = perfil.empresa_id;

  const problema = await revisarDevolucion(supabase, empresaId, input);
  if (problema) return { error: problema };

  let cuponEnVenta = 0;
  if (input.respuesta) {
    const revision = await revisarRespuesta(supabase, empresaId, {
      ventaId: input.ventaId,
      contactoId: input.contactoId,
      items: input.items,
      respuesta: input.respuesta,
    });
    if (revision.error) return { error: revision.error };
    cuponEnVenta = revision.cuponEnVenta;
  }

  const { data: devolucionId, error } = await supabase.rpc("registrar_devolucion", {
    p_empresa_id: empresaId,
    p_venta_id: input.ventaId,
    p_contacto_id: input.contactoId,
    p_tipo: input.tipo,
    p_motivo: input.motivo || null,
    p_items: input.items.map((item) => ({
      item_id: item.itemId,
      nombre_libre: item.nombreLibre,
      cantidad: item.cantidad,
      estado_producto: item.estadoProducto,
    })),
  });

  if (error) return { error: error.message };
  const id = devolucionId as string;

  const refrescar = () => {
    revalidatePath("/ventas/devoluciones");
    // El Historial muestra la marca de devolución de cada venta.
    revalidatePath("/ventas");
  };

  if (!input.respuesta) {
    refrescar();
    return { error: null, devolucionId: id };
  }

  const resultado = await resolverInterno(
    supabase,
    user.id,
    // devolucionId y estado van DESPUÉS: lo que mande el navegador en "respuesta"
    // nunca los puede cambiar.
    { ...input.respuesta, devolucionId: id, estado: "aceptada" },
    // El tope ya se revisó arriba, antes de registrar.
    { empresaId, topeRevisado: true },
  );
  if (!resultado.error) {
    // Si la venta se pagó en parte con un cupón, se lee de la base de datos cuánto de
    // él volvió (consulta aparte y no fatal: si falla, la devolución igual quedó bien
    // y solo se pierde ese dato en el mensaje).
    let cuponRestituido: number | undefined;
    if (cuponEnVenta > 0 && input.respuesta.resolucion !== "cambio") {
      const { data: fila, error: errorLeer } = await supabase
        .from("devoluciones")
        .select("cupon_restituido")
        .eq("id", id)
        .eq("empresa_id", empresaId)
        .maybeSingle();
      if (!errorLeer && fila) cuponRestituido = Number(fila.cupon_restituido);
    }
    return { error: null, devolucionId: id, notaCredito: resultado.notaCredito, cuponRestituido };
  }

  const destino = await deshacerDevolucionFallida(supabase, empresaId, id, input.ventaId);
  refrescar();
  if (destino === "ya_aceptada") return { error: null, devolucionId: id };
  if (destino === "deshecha") {
    // Los mensajes de aceptar dicen "no se aceptó nada"; acá nada se registró.
    return {
      error: resultado.error
        .replace(/No se aceptó nada\./g, "No se registró nada.")
        .replace(/no se aceptó nada/g, "no se registró nada"),
    };
  }
  return {
    error: `${resultado.error} La devolución quedó pendiente en la pestaña Devoluciones: desde ahí puedes terminarla (Aceptar) o cerrarla (Rechazar).`,
  };
}

type ResolverInput = {
  devolucionId: string;
  estado: "aceptada" | "rechazada";
  resolucion?: "reembolso" | "cambio" | "cupon";
  montoReembolso?: number;
  itemCambioId?: string;
  cantidadCambio?: number;
  cuponMonto?: number;
  cuponVencimiento?: string;
};

type ResultadoResolver = {
  error: string | null;
  // Solo cuando la venta tenía factura electrónica y se emitió su nota crédito.
  notaCredito?: NotaCreditoDeDevolucion;
};

// Acepta o rechaza una devolución que está pendiente. Lo usan dos caminos: la
// pestaña Devoluciones (para las pendientes que hayan quedado de antes, o por una
// falla — ver resolverDevolucion) y el registro en un solo paso (registrarDevolucion).
async function resolverInterno(
  supabase: SupabaseClient,
  userId: string,
  input: ResolverInput,
  contexto: { empresaId?: string; topeRevisado?: boolean } = {},
): Promise<ResultadoResolver> {
  // Aceptar una devolución devuelve al inventario lo que volvió. Si la venta ya
  // se anuló con nota crédito, anular_venta() ya devolvió TODO su inventario:
  // aceptarla sumaría esas unidades otra vez. Puede pasar con una devolución que
  // ya estaba pendiente cuando se anuló la venta (de antes de que anular se
  // bloqueara si hay devoluciones). Solo se revisa al aceptar — rechazarla no
  // mueve nada y sirve justamente para despejar esa devolución. Si no se puede
  // revisar, tampoco se acepta (falla cerrado). Una devolución que no existe (o
  // de otra empresa) no devuelve fila: sigue de largo y la función de la base
  // de datos responde "no encontrada", como siempre.
  if (input.estado === "aceptada") {
    const { data: fila, error: errorRevisar } = await supabase
      .from("devoluciones")
      .select("ventas ( anulada )")
      .eq("id", input.devolucionId)
      .maybeSingle();
    if (errorRevisar) {
      return {
        error: `No se pudo revisar la venta de esta devolución (${errorRevisar.message}), así que no se aceptó nada. Intenta de nuevo.`,
      };
    }
    const ventaDeLaDevolucion = (fila as unknown as { ventas: { anulada: boolean } | null } | null)
      ?.ventas;
    if (ventaDeLaDevolucion?.anulada) return { error: MENSAJE_ACEPTAR_EN_VENTA_ANULADA };
  }

  // Un reembolso o un cupón no pueden pasar del valor de lo devuelto, y si la
  // venta tiene factura electrónica, aceptar con reembolso o cupón exige emitir
  // ANTES la nota crédito por lo devuelto (ver src/lib/nota-credito-devolucion.ts).
  // Un cambio de producto no la genera: el producto de reemplazo todavía no se
  // factura en Datum. Una venta sin factura electrónica sigue igual que siempre
  // (nota = null).
  let nota: NotaCreditoEmitida | null = null;
  if (
    input.estado === "aceptada" &&
    (input.resolucion === "reembolso" || input.resolucion === "cupon")
  ) {
    let empresaId = contexto.empresaId;
    if (!empresaId) {
      const { data: perfil } = await supabase
        .from("perfiles")
        .select("empresa_id")
        .eq("id", userId)
        .single();
      empresaId = perfil?.empresa_id ?? undefined;
    }
    if (!empresaId) return { error: "Tu usuario no tiene una empresa asignada." };

    const monto = input.resolucion === "cupon" ? input.cuponMonto : input.montoReembolso;

    if (!contexto.topeRevisado) {
      const problemaTope = await revisarTopeDeMonto(
        supabase,
        empresaId,
        input.devolucionId,
        monto,
        input.resolucion,
      );
      if (problemaTope) return { error: problemaTope };
    }

    const resultado = await emitirNotaCreditoDeDevolucion(supabase, empresaId, input.devolucionId, {
      resolucion: input.resolucion,
      monto,
    });
    if (!resultado.ok) return { error: resultado.error };
    nota = resultado.nota;
  }

  const { error } = await supabase.rpc("resolver_devolucion", {
    p_devolucion_id: input.devolucionId,
    p_estado: input.estado,
    p_resolucion: input.resolucion ?? null,
    p_monto_reembolso: input.montoReembolso ?? null,
    p_item_cambio_id: input.itemCambioId ?? null,
    p_cantidad_cambio: input.cantidadCambio ?? null,
    p_cupon_monto: input.cuponMonto ?? null,
    p_cupon_vencimiento: input.cuponVencimiento ?? null,
  });

  if (error) {
    // La nota ante la DIAN ya no se puede deshacer: se dice claro que ya
    // existe y que reintentar no emite otra.
    if (nota) {
      return {
        error: `La nota crédito ${nota.numero} ya quedó emitida ante la DIAN, pero no se pudo aceptar la devolución: ${error.message}. Corrige eso y vuelve a confirmar: Datum no emitirá otra nota crédito.`,
      };
    }
    return { error: error.message };
  }

  revalidatePath("/ventas/devoluciones");
  // Pasar de pendiente a aceptada/rechazada cambia la marca en el Historial.
  revalidatePath("/ventas");
  return nota
    ? {
        error: null,
        notaCredito: { numero: nota.numero, linkPublico: nota.linkPublico, linkQr: nota.linkQr },
      }
    : { error: null };
}

// Para las devoluciones que quedaron PENDIENTES (de antes del registro en un solo
// paso, o por una falla): se aceptan o se rechazan desde la pestaña Devoluciones.
// Las nuevas ya nacen resueltas y nunca pasan por acá.
export async function resolverDevolucion(input: ResolverInput): Promise<ResultadoResolver> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No hay sesión activa." };

  return resolverInterno(supabase, user.id, input);
}

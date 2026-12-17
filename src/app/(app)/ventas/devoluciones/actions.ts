"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  MENSAJE_ACEPTAR_EN_VENTA_ANULADA,
  MENSAJE_VENTA_ANULADA,
  claveDeProducto,
  disponiblePorLinea,
  resumirDevoluciones,
  validarPedidoDeDevolucion,
  type DevolucionDeVenta,
  type EstadoDevolucion,
  type TipoDevolucion,
} from "@/lib/devoluciones";
import {
  emitirNotaCreditoDeDevolucion,
  type NotaCreditoEmitida,
} from "@/lib/nota-credito-devolucion";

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

export async function registrarDevolucion(input: {
  ventaId: string;
  contactoId: string | null;
  tipo: "devolucion" | "garantia";
  motivo: string;
  items: ItemDevolucionInput[];
}): Promise<{ error: string | null; devolucionId?: string }> {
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

  const problema = await revisarDevolucion(supabase, perfil.empresa_id, input);
  if (problema) return { error: problema };

  const { data: devolucionId, error } = await supabase.rpc("registrar_devolucion", {
    p_empresa_id: perfil.empresa_id,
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

  revalidatePath("/ventas/devoluciones");
  // El Historial muestra la marca de devolución de cada venta.
  revalidatePath("/ventas");
  return { error: null, devolucionId: devolucionId as string };
}

export async function resolverDevolucion(input: {
  devolucionId: string;
  estado: "aceptada" | "rechazada";
  resolucion?: "reembolso" | "cambio" | "cupon";
  montoReembolso?: number;
  itemCambioId?: string;
  cantidadCambio?: number;
  cuponMonto?: number;
  cuponVencimiento?: string;
}): Promise<{
  error: string | null;
  // Solo cuando la venta tenía factura electrónica y se emitió su nota crédito.
  notaCredito?: { numero: string; linkPublico: string; linkQr: string };
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No hay sesión activa." };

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

  // Si la venta tiene factura electrónica, aceptar la devolución con reembolso
  // o con cupón exige emitir ANTES la nota crédito por lo devuelto (ver
  // src/lib/nota-credito-devolucion.ts). Un cambio de producto no la genera:
  // el producto de reemplazo todavía no se factura en Datum. Una venta sin
  // factura electrónica sigue exactamente igual que siempre (nota = null).
  let nota: NotaCreditoEmitida | null = null;
  if (
    input.estado === "aceptada" &&
    (input.resolucion === "reembolso" || input.resolucion === "cupon")
  ) {
    const { data: perfil } = await supabase
      .from("perfiles")
      .select("empresa_id")
      .eq("id", user.id)
      .single();
    if (!perfil?.empresa_id) return { error: "Tu usuario no tiene una empresa asignada." };

    const resultado = await emitirNotaCreditoDeDevolucion(
      supabase,
      perfil.empresa_id,
      input.devolucionId,
      {
        resolucion: input.resolucion,
        monto: input.resolucion === "cupon" ? input.cuponMonto : input.montoReembolso,
      },
    );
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
    ? { error: null, notaCredito: { numero: nota.numero, linkPublico: nota.linkPublico, linkQr: nota.linkQr } }
    : { error: null };
}

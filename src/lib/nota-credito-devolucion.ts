// Nota crédito automática al ACEPTAR una devolución o garantía de una venta
// que tiene factura electrónica (ver CLAUDE.md, "Devoluciones y garantías" y
// "Facturación electrónica — Factus").
//
// Lo llama resolverDevolucion() (src/app/(app)/ventas/devoluciones/actions.ts)
// justo ANTES de aceptar la devolución en la base de datos, solo cuando se
// acepta con reembolso o con cupón (un cambio de producto no genera nota: el
// producto de reemplazo todavía no se factura en Datum). Orden a propósito:
// la nota ante la DIAN no se puede deshacer, así que primero se revisa todo lo
// que la aceptación va a exigir, después se emite la nota, y solo si Factus la
// valida se acepta la devolución. Si algo falla antes de emitirla, no se
// acepta nada y la devolución sigue pendiente para reintentar.
//
// Idempotencia (que un reintento nunca emita dos notas por la misma
// devolución): la fila de notas_credito_devoluciones se crea 'pendiente' ANTES
// de llamar a Factus y su id es el reference_code que se le manda — si un
// intento queda sin respuesta, el siguiente reutiliza esa misma fila (y por
// eso el mismo reference_code), y Factus devuelve la nota que ya emitió en vez
// de crear otra. Un índice único en la base de datos impide dos notas vivas
// (pendiente o validada) para una misma devolución.
//
// Las lecturas y escrituras de las notas van con la sesión normal de la
// persona (RLS ya las limita a su empresa); la llave de servicio solo se usa
// para leer las credenciales de Factus de la empresa, que ninguna sesión puede
// leer (mismo motivo que facturarVentaElectronicamente(), ver
// src/lib/supabase/admin.ts).
//
// Esto NO es una acción de servidor (no lleva "use server"): nadie lo puede
// llamar desde el navegador, solo desde otras acciones del servidor.

import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  ErrorAntesDeEmitirFactus,
  construirItemsFactura,
  crearNotaCreditoFactus,
  eliminarNotaCreditoNoValidadaFactus,
  formatearErroresFactus,
} from "@/lib/factus";
import { lineasDeNotaCredito } from "@/lib/devoluciones";
import { factorDeFactura, totalDeProductos } from "@/lib/cupones";
import { leerCuponDeLaVenta } from "@/lib/cupon-de-venta";

export type NotaCreditoEmitida = {
  numero: string;
  linkPublico: string;
  linkQr: string;
  // true cuando la nota ya estaba emitida de un intento anterior (la
  // devolución quedó pendiente porque algo falló DESPUÉS de emitirla).
  yaEmitida: boolean;
};

export type ResultadoNotaCreditoDevolucion =
  // nota: null = no hay nada que emitir (la venta no tiene factura
  // electrónica, o lo devuelto no tiene valor): la devolución se acepta como
  // siempre.
  | { ok: true; nota: NotaCreditoEmitida | null }
  | { ok: false; error: string };

// Con qué se resuelve la devolución — hace falta para revisar, ANTES de emitir
// la nota, lo mismo que la función de la base de datos va a exigir después
// (si fallara ahí, la nota ya estaría emitida ante la DIAN).
export type ResolucionDeLaDevolucion = {
  resolucion: "reembolso" | "cupon";
  monto: number | undefined;
};

const NO_SE_ACEPTO = "No se aceptó nada.";

function falloAlRevisar(que: string, motivo: string): ResultadoNotaCreditoDevolucion {
  // Si no se puede revisar, tampoco se acepta: aceptar sin saber si hace falta
  // la nota dejaría la factura sin corregir.
  return { ok: false, error: `No se pudo ${que} (${motivo}), así que no se aceptó nada. Intenta de nuevo.` };
}

export async function emitirNotaCreditoDeDevolucion(
  supabase: SupabaseClient,
  empresaId: string,
  devolucionId: string,
  resolucion: ResolucionDeLaDevolucion,
): Promise<ResultadoNotaCreditoDevolucion> {
  // 1. La devolución. Si no existe (o es de otra empresa) o ya se resolvió, no
  // hay nada que emitir: que responda la base de datos con su mensaje de
  // siempre ("no encontrada" / "ya fue resuelta"). Lo importante es NO emitir
  // una nota por una devolución que ya no está pendiente.
  const { data: devolucion, error: errorDevolucion } = await supabase
    .from("devoluciones")
    .select("estado, venta_id, contacto_id")
    .eq("id", devolucionId)
    .eq("empresa_id", empresaId)
    .maybeSingle();
  if (errorDevolucion) return falloAlRevisar("revisar la devolución", errorDevolucion.message);
  if (!devolucion || devolucion.estado !== "pendiente") return { ok: true, nota: null };

  // 2. ¿La venta tiene factura electrónica validada? Si no, todo sigue como siempre.
  const { data: factura, error: errorFactura } = await supabase
    .from("facturas_electronicas")
    .select("id, numero_factus")
    .eq("venta_id", devolucion.venta_id)
    .eq("estado", "validada")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (errorFactura) {
    return falloAlRevisar("revisar si la venta tiene factura electrónica", errorFactura.message);
  }
  if (!factura) return { ok: true, nota: null };
  if (!factura.numero_factus) {
    return {
      ok: false,
      error: `La factura electrónica de esta venta no tiene el número de Factus guardado, así que no se puede emitir la nota crédito. ${NO_SE_ACEPTO} Contáctanos.`,
    };
  }

  // 3. Lo que la base de datos exigiría después, revisado antes de emitir nada.
  if (resolucion.resolucion === "cupon") {
    if (!devolucion.contacto_id) {
      return { ok: false, error: "Esta devolución no tiene cliente asociado — no se puede crear un cupón." };
    }
    if (!(Number(resolucion.monto) > 0)) {
      return { ok: false, error: "El monto del cupón debe ser mayor a cero." };
    }
  } else if (!(Number(resolucion.monto) > 0)) {
    return { ok: false, error: "El monto del reembolso debe ser mayor a cero." };
  }

  // 4. ¿La factura ya se anuló completa con una nota crédito? (La venta ya se
  // revisó como anulada antes de llegar acá; esto cubre el caso raro en que la
  // nota quedó validada pero la venta no alcanzó a marcarse.)
  const { data: anulaciones, error: errorAnulaciones } = await supabase
    .from("notas_credito_electronicas")
    .select("id")
    .eq("factura_electronica_id", factura.id)
    .eq("estado", "validada")
    .limit(1);
  if (errorAnulaciones) {
    return falloAlRevisar("revisar si la factura ya se anuló", errorAnulaciones.message);
  }
  if ((anulaciones ?? []).length > 0) {
    return {
      ok: false,
      error: `La factura de esta venta ya se anuló con una nota crédito, así que no se puede emitir otra por esta devolución. ${NO_SE_ACEPTO} Si no procede, recházala.`,
    };
  }

  // 5. ¿Esta devolución ya tiene su nota? Pasa si un intento anterior emitió la
  // nota pero la aceptación falló después: se reutiliza, nunca se emite otra.
  const { data: previas, error: errorPrevias } = await supabase
    .from("notas_credito_devoluciones")
    .select("id, estado, numero_factus, link_publico, link_qr")
    .eq("devolucion_id", devolucionId)
    .in("estado", ["pendiente", "validada"])
    .order("created_at", { ascending: false });
  if (errorPrevias) {
    return falloAlRevisar("revisar si ya se emitió la nota crédito de esta devolución", errorPrevias.message);
  }
  const yaValidada = (previas ?? []).find((nota) => nota.estado === "validada");
  if (yaValidada) {
    return {
      ok: true,
      nota: {
        numero: yaValidada.numero_factus ?? "",
        linkPublico: yaValidada.link_publico ?? "",
        linkQr: yaValidada.link_qr ?? "",
        yaEmitida: true,
      },
    };
  }
  const pendiente = (previas ?? []).find((nota) => nota.estado === "pendiente");

  // 6. Los datos con los que se arma la nota.
  const [rEmpresa, rVenta, rLineas, rDevueltos, rCupon] = await Promise.all([
    supabase.from("empresas").select("responsable_iva").eq("id", empresaId).single(),
    supabase
      .from("ventas")
      .select("cliente_nombre, contacto_id")
      .eq("id", devolucion.venta_id)
      .eq("empresa_id", empresaId)
      .single(),
    supabase
      .from("ventas_items")
      .select("id, item_id, nombre_libre, cantidad, precio_unitario")
      .eq("venta_id", devolucion.venta_id),
    supabase
      .from("devoluciones_items")
      .select("item_id, nombre_libre, cantidad")
      .eq("devolucion_id", devolucionId),
    // De qué tipo es el cupón con el que se pagó la venta, si usó uno: cambia lo que se
    // acredita (ver factorDeFactura() en src/lib/cupones.ts).
    leerCuponDeLaVenta(supabase, devolucion.venta_id),
  ]);
  const errorLectura = rEmpresa.error?.message ?? rVenta.error?.message ?? rLineas.error?.message ?? rDevueltos.error?.message;
  if (errorLectura) return falloAlRevisar("leer los datos de la venta", errorLectura);
  if (rCupon.error) return falloAlRevisar("revisar el cupón de la venta", rCupon.error);

  const empresa = rEmpresa.data;
  const venta = rVenta.data;
  const lineasVenta = rLineas.data ?? [];
  if (!empresa || !venta) return falloAlRevisar("leer los datos de la venta", "no se encontró la empresa o la venta");
  if (empresa.responsable_iva === null) {
    return {
      ok: false,
      error: `Esta empresa todavía no tiene configurado si es responsable de IVA, y hace falta para la nota crédito. ${NO_SE_ACEPTO} Contáctanos.`,
    };
  }

  const { lineas: lineasNota, sinIdentificar } = lineasDeNotaCredito(lineasVenta, rDevueltos.data ?? []);
  if (sinIdentificar) {
    return {
      ok: false,
      error: `No se pudo calcular lo que pagó el cliente por alguno de los productos devueltos (no se encontró en la venta), así que no se puede emitir la nota crédito. ${NO_SE_ACEPTO} Contáctanos.`,
    };
  }
  // Lo devuelto no tiene valor (ej. solo un regalo): no hay nada que acreditar.
  if (lineasNota.length === 0) return { ok: true, nota: null };

  // El documento del cliente se lee de donde ya quedó guardado al facturar la
  // venta (crm_contactos.atributos) — esta acción no tiene formulario, nunca se
  // le vuelve a pedir a nadie.
  let tipoDocumento = "13";
  let numeroDocumento = "";
  if (venta.contacto_id) {
    const { data: contacto, error: errorContacto } = await supabase
      .from("crm_contactos")
      .select("atributos")
      .eq("id", venta.contacto_id)
      .single();
    if (errorContacto) return falloAlRevisar("leer el documento del cliente", errorContacto.message);
    const atributos = (contacto?.atributos ?? {}) as Record<string, unknown>;
    if (typeof atributos.tipo_documento === "string") tipoDocumento = atributos.tipo_documento;
    if (typeof atributos.numero_documento === "string") numeroDocumento = atributos.numero_documento;
  }
  if (!numeroDocumento) {
    return {
      ok: false,
      error: `No se encontró el documento del cliente de esta venta (hace falta para la nota crédito). ${NO_SE_ACEPTO}`,
    };
  }

  const idsCatalogo = [
    ...new Set(lineasNota.map((linea) => linea.item_id).filter((id): id is string => Boolean(id))),
  ];
  const nombrePorItem = new Map<string, string>();
  if (idsCatalogo.length > 0) {
    const { data: catalogo, error: errorCatalogo } = await supabase
      .from("inventario_items")
      .select("id, nombre")
      .in("id", idsCatalogo);
    if (errorCatalogo) return falloAlRevisar("leer los productos devueltos", errorCatalogo.message);
    for (const item of catalogo ?? []) nombrePorItem.set(item.id, item.nombre);
  }

  // La nota acredita lo devuelto con la MISMA fracción con la que salió la factura: nunca
  // más de lo que se facturó. Si la venta usó un cupón de devolución, la factura salió
  // completa y la nota también (así vale lo mismo que el cupón nuevo que se le entrega al
  // cliente); si usó un cupón que es un descuento, salió por lo que el cliente pagó y la
  // nota igual. Sin cupón la fracción es 1 y nada cambia.
  const { items, monto } = construirItemsFactura(
    lineasNota,
    nombrePorItem,
    empresa.responsable_iva === true,
    factorDeFactura(totalDeProductos(lineasVenta), rCupon.cupon),
  );

  // 7. Las credenciales de Factus de esta empresa (solo con la llave de servicio).
  const { data: integracion, error: errorIntegracion } = await createAdminClient()
    .from("integraciones_factus")
    .select(
      "estado, numbering_range_id_notas_credito, factus_client_id, factus_client_secret, factus_username, factus_password",
    )
    .eq("empresa_id", empresaId)
    .maybeSingle();
  if (errorIntegracion) {
    return falloAlRevisar("leer la configuración de facturación electrónica", errorIntegracion.message);
  }
  if (
    !integracion ||
    integracion.estado !== "activa" ||
    !integracion.numbering_range_id_notas_credito ||
    !integracion.factus_client_id ||
    !integracion.factus_client_secret ||
    !integracion.factus_username ||
    !integracion.factus_password
  ) {
    return {
      ok: false,
      error: `Esta venta tiene factura electrónica, así que aceptar la devolución exige emitir una nota crédito, pero a esta empresa le falta el rango de numeración de notas crédito (o su facturación electrónica no está activa). ${NO_SE_ACEPTO} Contáctanos.`,
    };
  }

  // 8. La fila 'pendiente' ANTES de llamar a Factus (o la que ya había de un
  // intento que quedó sin respuesta). Su id es el reference_code.
  let notaId: string | undefined = pendiente?.id;
  if (!notaId) {
    const { data: nueva, error: errorCrear } = await supabase
      .from("notas_credito_devoluciones")
      .insert({ devolucion_id: devolucionId, factura_electronica_id: factura.id, estado: "pendiente", monto })
      .select("id")
      .single();
    if (errorCrear || !nueva) {
      // 23505 = otra petición acaba de crear la fila de esta misma devolución
      // (dos clics casi a la vez): esa es la que está emitiendo la nota.
      if (errorCrear?.code === "23505") {
        return {
          ok: false,
          error: "Ya se está emitiendo la nota crédito de esta devolución. Espera unos segundos y revisa la lista de Devoluciones antes de volver a intentar.",
        };
      }
      return {
        ok: false,
        error: `No se pudo preparar la nota crédito (${errorCrear?.message ?? "sin detalle"}). ${NO_SE_ACEPTO}`,
      };
    }
    notaId = nueva.id as string;
  }

  // 9. Factus.
  const credenciales = {
    clientId: integracion.factus_client_id,
    clientSecret: integracion.factus_client_secret,
    username: integracion.factus_username,
    password: integracion.factus_password,
  };
  let resultado: Awaited<ReturnType<typeof crearNotaCreditoFactus>>;
  try {
    resultado = await crearNotaCreditoFactus(credenciales, {
      billNumber: factura.numero_factus,
      numberingRangeId: integracion.numbering_range_id_notas_credito,
      referenceCode: notaId,
      // 1 = "Devolución parcial de los bienes y/o no aceptación parcial del
      // servicio" en el catálogo de la DIAN para notas crédito (el 2 es la
      // anulación completa, que sigue siendo "Anular con nota crédito").
      correctionConceptCode: "1",
      paymentDetails: [{ paymentForm: "1", paymentMethodCode: "10", amount: monto }],
      customer: {
        identificationDocumentCode: tipoDocumento,
        identification: numeroDocumento,
        names: venta.cliente_nombre ?? "Consumidor final",
        responsibilities: ["R-99-PN"],
        legalOrganizationCode: tipoDocumento === "31" ? "1" : undefined,
        company: tipoDocumento === "31" ? venta.cliente_nombre ?? "Consumidor final" : undefined,
      },
      items,
    });
  } catch (err) {
    const mensaje = err instanceof Error ? err.message : "No se pudo conectar con Factus.";
    // Falló ANTES de mandar la nota (no se pudo iniciar sesión en Factus, o falta
    // su configuración): se sabe con certeza que este intento no emitió nada. Si la
    // fila la acabamos de crear acá, se descarta como rechazada. Si es la de un
    // intento anterior que quedó sin respuesta (pendiente), se deja como está:
    // ESE intento sí pudo haber emitido la nota.
    if (err instanceof ErrorAntesDeEmitirFactus && !pendiente) {
      await supabase
        .from("notas_credito_devoluciones")
        .update({ estado: "rechazada", mensaje_error: mensaje })
        .eq("id", notaId);
      return {
        ok: false,
        error: `No se pudo iniciar la conexión con Factus (${mensaje}). ${NO_SE_ACEPTO} Intenta de nuevo y, si el problema sigue, contáctanos.`,
      };
    }
    // No se sabe si Factus alcanzó a emitir la nota: la fila se queda
    // 'pendiente' (NO 'rechazada') para que el próximo intento use el mismo
    // reference_code y Factus devuelva la nota si ya existe, en vez de emitir
    // una repetida.
    await supabase
      .from("notas_credito_devoluciones")
      .update({ mensaje_error: mensaje })
      .eq("id", notaId);
    return {
      ok: false,
      error: `No se pudo comunicar con Factus (${mensaje}). ${NO_SE_ACEPTO} Puedes volver a intentarlo: Datum reutiliza este mismo intento, así que no se emite una nota repetida.`,
    };
  }

  if (!resultado.exitosa) {
    const detalle = formatearErroresFactus(resultado.errores);
    // Si Factus llegó a crear la nota pero la DIAN no la validó, esa nota queda
    // viva en Factus y bloquearía las siguientes (409) hasta eliminarla. Se
    // intenta limpiar por su reference_code; si no se puede, no pasa nada: el
    // error de abajo es el que importa.
    await eliminarNotaCreditoNoValidadaFactus(credenciales, notaId);
    await supabase
      .from("notas_credito_devoluciones")
      .update({ estado: "rechazada", mensaje_error: detalle })
      .eq("id", notaId);
    return { ok: false, error: `Factus rechazó la nota crédito: ${detalle}. ${NO_SE_ACEPTO}` };
  }

  const { error: errorGuardar } = await supabase
    .from("notas_credito_devoluciones")
    .update({
      estado: "validada",
      numero_factus: resultado.numero,
      cude: resultado.cude,
      link_publico: resultado.linkPublico,
      link_qr: resultado.linkQr,
      mensaje_error: null,
    })
    .eq("id", notaId);
  if (errorGuardar) {
    // La nota SÍ quedó emitida, pero no se pudo anotar en Datum. No se acepta la
    // devolución: al reintentar se reutiliza la misma fila y el mismo
    // reference_code, así Factus devuelve esta misma nota y se guarda bien.
    return {
      ok: false,
      error: `La nota crédito ${resultado.numero} ya quedó emitida ante la DIAN, pero no se pudo guardar en Datum (${errorGuardar.message}) y por eso no se aceptó la devolución. Vuelve a confirmar: no se emitirá otra nota.`,
    };
  }

  return {
    ok: true,
    nota: {
      numero: resultado.numero,
      linkPublico: resultado.linkPublico,
      linkQr: resultado.linkQr,
      yaEmitida: false,
    },
  };
}

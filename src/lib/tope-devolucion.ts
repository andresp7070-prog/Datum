// Reglas de un reembolso o un cupón al aceptar una devolución que YA está guardada
// (ver CLAUDE.md, "Devoluciones y garantías"):
//  - no pueden pasar del valor de lo que se devuelve — la misma cuenta de "Valor de lo
//    devuelto" que muestra la pantalla (valorDeLoDevuelto() en src/lib/devoluciones.ts).
//    Antes no había ningún tope y se pudo dejar un cupón de $30.000 sobre una compra
//    de $10.000;
//  - si la venta se pagó con un cupón (ventas.cupon_monto > 0), NO se reembolsa en
//    dinero: lo que se devuelve se entrega como un cupón nuevo por ese mismo valor, o
//    como un cambio de producto — salvo que se devuelva la venta COMPLETA, que también
//    se puede devolver en dinero (pedido de Andrés, 2026-12-18), o que la devolución
//    sea una GARANTÍA (producto defectuoso): ahí el dinero siempre se puede dar
//    (Andrés, 2026-12-21);
//  - y ese dinero, en una venta pagada con un cupón, llega solo hasta lo que el cliente
//    pagó en dinero por lo que devuelve — topeDeDinero() en src/lib/devoluciones.ts
//    ("Solo en efectivo", Andrés, 2026-12-21). El cupón nuevo sigue por el valor completo.
//
// Esto NO es una acción de servidor (no lleva "use server"): solo la llaman otras
// acciones del servidor, con la sesión normal de la persona.

import type { SupabaseClient } from "@supabase/supabase-js";
import { totalDeProductos } from "@/lib/cupones";
import {
  MENSAJE_SIN_REEMBOLSO_CON_CUPON,
  esDevolucionTotal,
  mensajeDineroSobreElTope,
  mensajeMontoSobreElTope,
  topeDeDinero,
  topeDeMonto,
  valorDeLoDevuelto,
  type LineaVendida,
} from "@/lib/devoluciones";

// Cuánto cubrió un cupón en la venta (ventas.cupon_monto); 0 si no usó ninguno.
export async function leerCuponMontoDeLaVenta(
  supabase: SupabaseClient,
  ventaId: string,
): Promise<{ error: string | null; cuponMonto: number }> {
  const { data, error } = await supabase
    .from("ventas")
    .select("cupon_monto")
    .eq("id", ventaId)
    .maybeSingle();
  if (error) return { error: error.message, cuponMonto: 0 };
  return { error: null, cuponMonto: Number(data?.cupon_monto ?? 0) };
}

// ¿Lo que se devuelve ahora es TODA la venta? (ver esDevolucionTotal en
// src/lib/devoluciones.ts). Lee lo que hace falta: las líneas de la venta (si quien
// llama ya las leyó, las pasa y no se piden de nuevo) y si la venta tiene OTRA
// devolución o garantía pendiente o aceptada — una rechazada no cuenta —,
// descontando la devolución que se está aceptando, si ya existe. Si no se puede
// leer algo, devuelve el error: quien llama no debe dejar pasar el dinero (falla
// cerrado).
export async function devolucionCubreTodaLaVenta(
  supabase: SupabaseClient,
  ventaId: string,
  devueltos: LineaVendida[],
  opciones: { excluirDevolucionId?: string; lineasVenta?: LineaVendida[] } = {},
): Promise<{ error: string | null; esTotal: boolean }> {
  const [rLineas, rOtras] = await Promise.all([
    opciones.lineasVenta
      ? Promise.resolve({ data: opciones.lineasVenta, error: null })
      : supabase.from("ventas_items").select("item_id, nombre_libre, cantidad").eq("venta_id", ventaId),
    supabase.from("devoluciones").select("id").eq("venta_id", ventaId).in("estado", ["pendiente", "aceptada"]),
  ]);
  const errorLectura = rLineas.error?.message ?? rOtras.error?.message;
  if (errorLectura) return { error: errorLectura, esTotal: false };

  const lineasVenta = (rLineas.data ?? []) as LineaVendida[];
  const hayOtrasActivas = ((rOtras.data ?? []) as { id: string }[]).some(
    (devolucion) => devolucion.id !== opciones.excluirDevolucionId,
  );
  return { error: null, esTotal: esDevolucionTotal(lineasVenta, devueltos, hayOtrasActivas) };
}

// Devuelve el mensaje de error, o null si el monto está bien o si no hay base para
// ponerle tope (no se puede calcular el valor, o la devolución no existe — en ese
// caso responde la función de la base de datos con su mensaje de siempre).
export async function revisarTopeDeMonto(
  supabase: SupabaseClient,
  empresaId: string,
  devolucionId: string,
  monto: number | undefined,
  // Un reembolso necesita un monto mayor a cero, y si la venta se pagó con un cupón solo
  // se permite en la venta completa o en una garantía. Un cupón nuevo también necesita un
  // monto mayor a cero (eso lo revisa además la función de la base de datos).
  resolucion: "reembolso" | "cupon" = "reembolso",
): Promise<string | null> {
  const noSePudo = (motivo: string) =>
    `No se pudo revisar el valor de lo devuelto (${motivo}), así que no se aceptó nada. Intenta de nuevo.`;

  const { data: devolucion, error: errorDevolucion } = await supabase
    .from("devoluciones")
    .select("venta_id, tipo")
    .eq("id", devolucionId)
    .eq("empresa_id", empresaId)
    .maybeSingle();
  if (errorDevolucion) return noSePudo(errorDevolucion.message);
  if (!devolucion) return null;

  // En una garantía el dinero se puede dar aunque la venta se haya pagado con un cupón.
  // Lo que no sea exactamente "garantia" se trata como una devolución normal.
  const esGarantia = devolucion.tipo === "garantia";

  const [rLineas, rDevueltos, rCupon] = await Promise.all([
    supabase
      .from("ventas_items")
      .select("id, item_id, nombre_libre, cantidad, precio_unitario")
      .eq("venta_id", devolucion.venta_id),
    supabase
      .from("devoluciones_items")
      .select("item_id, nombre_libre, cantidad")
      .eq("devolucion_id", devolucionId),
    leerCuponMontoDeLaVenta(supabase, devolucion.venta_id),
  ]);
  const errorLectura = rLineas.error?.message ?? rDevueltos.error?.message ?? rCupon.error;
  if (errorLectura) return noSePudo(errorLectura);

  // Sin saber si la venta se pagó con un cupón no se puede dejar pasar un reembolso:
  // el error de lectura de arriba ya frena todo (falla cerrado). Con cupón, el dinero
  // solo se permite si esta devolución es la venta COMPLETA o una garantía.
  if (resolucion === "reembolso" && rCupon.cuponMonto > 0 && !esGarantia) {
    const total = await devolucionCubreTodaLaVenta(supabase, devolucion.venta_id, rDevueltos.data ?? [], {
      excluirDevolucionId: devolucionId,
      lineasVenta: rLineas.data ?? [],
    });
    if (total.error) return noSePudo(total.error);
    if (!total.esTotal) return MENSAJE_SIN_REEMBOLSO_CON_CUPON;
  }

  if (resolucion === "reembolso" && !(Number(monto) > 0)) {
    return "El monto del reembolso debe ser mayor a cero.";
  }

  const valor = valorDeLoDevuelto(rLineas.data ?? [], rDevueltos.data ?? []);
  if (valor === null) return null;

  // El dinero de una venta pagada con un cupón: solo lo que el cliente pagó en dinero por
  // lo que devuelve. Un cupón nuevo sigue siendo por el valor completo.
  if (resolucion === "reembolso" && rCupon.cuponMonto > 0) {
    const topeEnDinero = topeDeDinero(valor, totalDeProductos(rLineas.data ?? []), rCupon.cuponMonto);
    return Number(monto) > topeEnDinero ? mensajeDineroSobreElTope(topeEnDinero, valor) : null;
  }

  const tope = topeDeMonto(valor);
  return Number(monto) > tope ? mensajeMontoSobreElTope(tope) : null;
}

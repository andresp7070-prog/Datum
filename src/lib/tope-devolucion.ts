// Reglas de un reembolso o un cupón al aceptar una devolución que YA está guardada
// (ver CLAUDE.md, "Devoluciones y garantías"):
//  - no pueden pasar del valor de lo que se devuelve — la misma cuenta de "Valor de lo
//    devuelto" que muestra la pantalla (valorDeLoDevuelto() en src/lib/devoluciones.ts).
//    Antes no había ningún tope y se pudo dejar un cupón de $30.000 sobre una compra
//    de $10.000;
//  - si la venta se pagó con un cupón (ventas.cupon_monto > 0), NO se reembolsa en
//    dinero: lo que se devuelve se entrega como un cupón nuevo por ese mismo valor, o
//    como un cambio de producto (pedido de Andrés, 2026-12-18).
//
// Esto NO es una acción de servidor (no lleva "use server"): solo la llaman otras
// acciones del servidor, con la sesión normal de la persona.

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  MENSAJE_SIN_REEMBOLSO_CON_CUPON,
  mensajeMontoSobreElTope,
  topeDeMonto,
  valorDeLoDevuelto,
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

// Devuelve el mensaje de error, o null si el monto está bien o si no hay base para
// ponerle tope (no se puede calcular el valor, o la devolución no existe — en ese
// caso responde la función de la base de datos con su mensaje de siempre).
export async function revisarTopeDeMonto(
  supabase: SupabaseClient,
  empresaId: string,
  devolucionId: string,
  monto: number | undefined,
  // Un reembolso necesita un monto mayor a cero, y no se permite si la venta se pagó
  // con un cupón. Un cupón nuevo también necesita un monto mayor a cero (eso lo
  // revisa además la función de la base de datos).
  resolucion: "reembolso" | "cupon" = "reembolso",
): Promise<string | null> {
  const noSePudo = (motivo: string) =>
    `No se pudo revisar el valor de lo devuelto (${motivo}), así que no se aceptó nada. Intenta de nuevo.`;

  const { data: devolucion, error: errorDevolucion } = await supabase
    .from("devoluciones")
    .select("venta_id")
    .eq("id", devolucionId)
    .eq("empresa_id", empresaId)
    .maybeSingle();
  if (errorDevolucion) return noSePudo(errorDevolucion.message);
  if (!devolucion) return null;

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
  // el error de lectura de arriba ya frena todo (falla cerrado).
  if (resolucion === "reembolso" && rCupon.cuponMonto > 0) return MENSAJE_SIN_REEMBOLSO_CON_CUPON;

  if (resolucion === "reembolso" && !(Number(monto) > 0)) {
    return "El monto del reembolso debe ser mayor a cero.";
  }

  const valor = valorDeLoDevuelto(rLineas.data ?? [], rDevueltos.data ?? []);
  if (valor === null) return null;

  const tope = topeDeMonto(valor);
  return Number(monto) > tope ? mensajeMontoSobreElTope(tope) : null;
}

// Tope de un reembolso o un cupón al aceptar una devolución que YA está guardada
// (ver CLAUDE.md, "Devoluciones y garantías"): no puede pasar de lo que el cliente
// pagó EN DINERO por lo que se devuelve — la misma cuenta que muestra la pantalla
// (repartirLoDevuelto() en src/lib/devoluciones.ts). En una venta sin cupón eso es
// todo el valor de lo devuelto; en una venta pagada en parte con un cupón, solo la
// parte que no cubrió el cupón (esa parte vuelve al cupón, nunca en dinero). Antes
// no había ningún tope y se pudo dejar un cupón de $30.000 sobre una compra de
// $10.000.
//
// Esto NO es una acción de servidor (no lleva "use server"): solo la llaman otras
// acciones del servidor, con la sesión normal de la persona.

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  mensajeMontoSobreElTope,
  mensajeMontoSobreLoPagado,
  repartirLoDevuelto,
  soloDevuelveElCupon,
  topeDeMonto,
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
  // Para un reembolso con todo cubierto por el cupón, el monto es $0 (solo vuelve el
  // cupón). Un cupón nuevo siempre necesita un monto mayor a cero.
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

  const reparto = repartirLoDevuelto(rLineas.data ?? [], rDevueltos.data ?? [], rCupon.cuponMonto);
  if (reparto === null) return null;

  const tope = topeDeMonto(reparto.pagado);
  if (Number(monto) > tope) {
    return reparto.cupon > 0 ? mensajeMontoSobreLoPagado(tope) : mensajeMontoSobreElTope(tope);
  }
  // Un reembolso de $0 solo tiene sentido cuando no se pagó nada en dinero y lo que
  // vuelve es el cupón; en cualquier otro caso el monto tiene que ser mayor a cero.
  if (resolucion === "reembolso" && Number(monto) === 0 && !soloDevuelveElCupon(reparto)) {
    return "El monto del reembolso debe ser mayor a cero.";
  }
  return null;
}

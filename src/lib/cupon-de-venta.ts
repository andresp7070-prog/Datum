// Qué cupón usó una venta y de qué tipo es, para decidir cómo se factura (ver
// factorDeFactura() en src/lib/cupones.ts): un cupón de una DEVOLUCIÓN se factura completo
// con el cupón como medio de pago; cualquier otro es un descuento y se factura neto.
//
// Esto NO es una acción de servidor (no lleva "use server"): solo la llaman otras acciones
// del servidor (facturar, anular con nota crédito y la nota crédito de una devolución), con
// la sesión normal de la persona — RLS ya limita las lecturas a su empresa.
//
// Devuelve el error en vez de lanzarlo: quien llama no debe emitir ningún documento ante la
// DIAN sin saber de qué tipo es el cupón (falla cerrado), porque lo facturado cambia.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { CuponEnFactura } from "@/lib/cupones";

export async function leerCuponDeLaVenta(
  supabase: SupabaseClient,
  ventaId: string,
): Promise<{ error: string | null; cupon: CuponEnFactura }> {
  const { data: venta, error: errorVenta } = await supabase
    .from("ventas")
    .select("cupon_id, cupon_monto")
    .eq("id", ventaId)
    .maybeSingle();
  if (errorVenta) return { error: errorVenta.message, cupon: null };

  const monto = Number(venta?.cupon_monto ?? 0);
  if (!(monto > 0)) return { error: null, cupon: null };
  if (!venta?.cupon_id) {
    return { error: "la venta dice que usó un cupón pero no tiene cuál", cupon: null };
  }

  const { data: cupon, error: errorCupon } = await supabase
    .from("cupones")
    .select("devolucion_id")
    .eq("id", venta.cupon_id)
    .maybeSingle();
  if (errorCupon) return { error: errorCupon.message, cupon: null };
  if (!cupon) return { error: "no se encontró el cupón con el que se pagó la venta", cupon: null };

  return { error: null, cupon: { monto, esDeDevolucion: Boolean(cupon.devolucion_id) } };
}

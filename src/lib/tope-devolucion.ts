// Tope de un reembolso o un cupón al aceptar una devolución que YA está guardada
// (ver CLAUDE.md, "Devoluciones y garantías"): no puede pasar del valor de lo que
// se devuelve — la misma cuenta de "Valor de lo devuelto" que muestra la pantalla
// (valorDeLoDevuelto() en src/lib/devoluciones.ts). Antes no había ningún tope y
// se pudo dejar un cupón de $30.000 sobre una compra de $10.000.
//
// Esto NO es una acción de servidor (no lleva "use server"): solo la llaman otras
// acciones del servidor, con la sesión normal de la persona.

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  mensajeMontoSobreElTope,
  topeDeMonto,
  valorDeLoDevuelto,
} from "@/lib/devoluciones";

// Devuelve el mensaje de error, o null si el monto está bien o si no hay base para
// ponerle tope (no se puede calcular el valor, o la devolución no existe — en ese
// caso responde la función de la base de datos con su mensaje de siempre).
export async function revisarTopeDeMonto(
  supabase: SupabaseClient,
  empresaId: string,
  devolucionId: string,
  monto: number | undefined,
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

  const [rLineas, rDevueltos] = await Promise.all([
    supabase
      .from("ventas_items")
      .select("id, item_id, nombre_libre, cantidad, precio_unitario")
      .eq("venta_id", devolucion.venta_id),
    supabase
      .from("devoluciones_items")
      .select("item_id, nombre_libre, cantidad")
      .eq("devolucion_id", devolucionId),
  ]);
  const errorLectura = rLineas.error ?? rDevueltos.error;
  if (errorLectura) return noSePudo(errorLectura.message);

  const valor = valorDeLoDevuelto(rLineas.data ?? [], rDevueltos.data ?? []);
  if (valor === null) return null;

  const tope = topeDeMonto(valor);
  return Number(monto) > tope ? mensajeMontoSobreElTope(tope) : null;
}

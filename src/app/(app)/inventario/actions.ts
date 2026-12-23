"use server";

import { createClient } from "@/lib/supabase/server";
import { getPerfilActual } from "@/lib/empresa";
import { asignarSkuFaltantes } from "@/lib/sku-servidor";

// Botón «Asignar SKU» de la lista de Productos: le pone un SKU automático a todos los productos
// de la empresa que no tienen (los que ya tienen no se tocan). La regla de numeración está en
// `src/lib/sku.ts` y el trabajo con la base de datos en `src/lib/sku-servidor.ts`; esta función
// solo comprueba quién lo pide.
export async function asignarSku(): Promise<{
  error: string | null;
  asignados: number;
  pendientes: number;
}> {
  const perfil = await getPerfilActual();
  if (!perfil) return { error: "No hay sesión activa.", asignados: 0, pendientes: 0 };
  if (!perfil.empresa_id) {
    return { error: "Tu usuario no tiene una empresa asignada.", asignados: 0, pendientes: 0 };
  }
  // Una persona limitada a un punto de venta solo ve los productos de ese punto: no puede saber
  // qué números ya usan los otros puntos (el SKU es único para toda la empresa).
  if (perfil.punto_venta_id) {
    return {
      error:
        "Tu usuario solo ve un punto de venta, y el SKU es único para toda la empresa. Pídele a quien administra la empresa que lo asigne.",
      asignados: 0,
      pendientes: 0,
    };
  }

  const supabase = await createClient();
  return asignarSkuFaltantes(supabase, perfil.empresa_id);
}

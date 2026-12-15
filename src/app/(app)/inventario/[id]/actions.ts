"use server";

import { createClient } from "@/lib/supabase/server";
import { reemplazarReceta } from "@/lib/inventario";

export async function guardarReceta(input: {
  itemResultanteId: string;
  lineas: { insumoId: string; cantidad: number }[];
}): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No hay sesión activa." };

  try {
    await reemplazarReceta(supabase, input.itemResultanteId, input.lineas);
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "No se pudo guardar la receta." };
  }
}

export async function ajustarInventario(input: {
  itemId: string;
  cantidadReal: number;
  nota: string;
}): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No hay sesión activa." };

  const { error } = await supabase.rpc("ajustar_inventario", {
    p_item_id: input.itemId,
    p_cantidad_real: input.cantidadReal,
    p_nota: input.nota || null,
  });

  if (error) return { error: error.message };
  return { error: null };
}

export async function registrarDotacion(input: {
  itemId: string;
  cantidad: number;
  nota: string;
  empleadoId: string;
  fecha: string;
}): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No hay sesión activa." };

  const { error } = await supabase.rpc("registrar_dotacion", {
    p_item_id: input.itemId,
    p_cantidad: input.cantidad,
    p_nota: input.nota || null,
    p_empleado_id: input.empleadoId,
    p_fecha: input.fecha,
  });

  if (error) return { error: error.message };
  return { error: null };
}

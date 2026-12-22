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

// Convierte un insumo (material de receta: no se vende, no tiene precio) en producto: le pone
// precio de venta y le quita la marca de insumo. La cantidad, el costo, los lotes, el proveedor
// y las recetas donde se usa como insumo no cambian. Es un update directo —las reglas de
// seguridad por empresa de inventario_items aplican— y solo si todavía es insumo: si otra
// persona ya lo convirtió, no le pisa el precio que puso.
export async function convertirInsumoEnProducto(input: {
  itemId: string;
  precioVenta: number;
}): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No hay sesión activa." };

  if (!Number.isFinite(input.precioVenta) || input.precioVenta < 0) {
    return {
      error: "El precio de venta es obligatorio y debe ser un número mayor o igual a cero.",
    };
  }

  const { data, error } = await supabase
    .from("inventario_items")
    .update({ es_insumo: false, precio_venta: input.precioVenta })
    .eq("id", input.itemId)
    .eq("es_insumo", true)
    .select("id");

  if (error) return { error: error.message };
  if (!data || data.length === 0) {
    return { error: "Este ítem ya no es un insumo (o no se encontró). Recarga la página." };
  }
  return { error: null };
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

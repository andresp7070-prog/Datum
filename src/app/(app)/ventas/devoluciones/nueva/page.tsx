import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { VentasTabs } from "../../ventas-tabs";
import { buscarVentaParaDevolucion } from "../actions";
import { NuevaDevolucionForm, type ItemCatalogo } from "./nueva-devolucion-form";

// Los productos con su stock sirven solo para el "cambio de producto". Es una
// consulta aparte y no fatal, a propósito: si falla, la devolución sigue
// funcionando con reembolso o cupón y solo se pierde la opción del cambio (y se
// avisa en el formulario).
async function cargarCatalogo(
  supabase: SupabaseClient,
  userId: string,
): Promise<{ catalogo: ItemCatalogo[]; error: string | null }> {
  const { data: perfil } = await supabase
    .from("perfiles")
    .select("empresa_id")
    .eq("id", userId)
    .single();
  if (!perfil?.empresa_id) return { catalogo: [], error: null };

  const { data, error } = await supabase
    .from("inventario_items")
    .select("id, nombre, cantidad")
    .eq("empresa_id", perfil.empresa_id)
    .eq("tipo", "producto")
    .order("nombre");
  if (error) return { catalogo: [], error: error.message };

  return {
    catalogo: (data ?? []).map((item) => ({
      id: item.id as string,
      nombre: item.nombre as string,
      cantidad: Number(item.cantidad),
    })),
    error: null,
  };
}

export default async function NuevaDevolucionPage({
  searchParams,
}: {
  searchParams: Promise<{ ventaId?: string; numero?: string }>;
}) {
  const { ventaId, numero } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Ninguna de las dos depende de la otra.
  const [resultadoVenta, { catalogo, error: errorCatalogo }] = await Promise.all([
    ventaId || numero
      ? buscarVentaParaDevolucion({
          ventaId,
          numeroVenta: numero ? Number(numero) : undefined,
        })
      : Promise.resolve(null),
    cargarCatalogo(supabase, user.id),
  ]);

  return (
    <div>
      <VentasTabs />
      <NuevaDevolucionForm
        ventaInicial={resultadoVenta?.venta ?? null}
        errorInicial={resultadoVenta?.error ?? null}
        catalogo={catalogo}
        errorCatalogo={errorCatalogo}
      />
    </div>
  );
}

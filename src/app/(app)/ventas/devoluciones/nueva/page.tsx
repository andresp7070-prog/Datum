import { createClient } from "@/lib/supabase/server";
import { getPerfilActual } from "@/lib/empresa";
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
): Promise<{ sinPerfil: boolean; catalogo: ItemCatalogo[]; error: string | null }> {
  // El perfil (y con él la sesión y la empresa) es el compartido de esta petición — ya lo está
  // leyendo el layout —, en vez de pedir uno propio a la base de datos.
  const perfil = await getPerfilActual();
  if (!perfil) return { sinPerfil: true, catalogo: [], error: null };
  if (!perfil.empresa_id) return { sinPerfil: false, catalogo: [], error: null };

  const { data, error } = await supabase
    .from("inventario_items")
    .select("id, nombre, cantidad")
    .eq("empresa_id", perfil.empresa_id)
    .eq("tipo", "producto")
    .order("nombre");
  if (error) return { sinPerfil: false, catalogo: [], error: error.message };

  return {
    sinPerfil: false,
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

  // Ninguna de las dos depende de la otra. La búsqueda de la venta (la cadena más larga) arranca
  // de una vez, sin esperar al perfil: esperarlo primero agregaría un viaje a la base de datos.
  const [resultadoVenta, { sinPerfil, catalogo, error: errorCatalogo }] = await Promise.all([
    ventaId || numero
      ? buscarVentaParaDevolucion({
          ventaId,
          numeroVenta: numero ? Number(numero) : undefined,
        })
      : Promise.resolve(null),
    cargarCatalogo(supabase),
  ]);
  if (sinPerfil) redirect("/login");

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

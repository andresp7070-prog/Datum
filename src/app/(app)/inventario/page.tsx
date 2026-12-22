import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getPerfilActual } from "@/lib/empresa";
import { calcularDiasRestantes } from "@/lib/inventario";
import { firmarFotoUrls } from "@/lib/fotos";
import { contextoPuntoDelPerfil } from "@/lib/puntos";
import { DirectorioInventario } from "./directorio-inventario";

export default async function InventarioPage({
  searchParams,
}: {
  searchParams: Promise<{ creado?: string }>;
}) {
  const { creado } = await searchParams;

  const supabase = await createClient();
  const perfil = await getPerfilActual();
  if (!perfil) redirect("/login");

  if (!perfil.empresa_id) {
    return (
      <p className="text-red-600">
        Tu usuario no tiene una empresa asignada. Pídele a un administrador que la configure.
      </p>
    );
  }

  // Los puntos de venta ya vienen en el perfil: no hay que pedirlos. La velocidad de venta
  // y el catálogo no dependen uno del otro, así que salen juntos.
  const { puntoSeleccionado } = await contextoPuntoDelPerfil(supabase, perfil);

  let itemsQuery = supabase
    .from("inventario_items")
    .select(
      "id, nombre, categoria, unidad, cantidad, costo, precio_venta, es_insumo, foto_path, marca:atributos->>marca",
    )
    .eq("empresa_id", perfil.empresa_id)
    .order("nombre");

  if (puntoSeleccionado) itemsQuery = itemsQuery.eq("punto_venta_id", puntoSeleccionado);

  const [{ data: velocidadData }, { data: items }] = await Promise.all([
    supabase.from("vista_velocidad_ventas").select("item_id, unidades_por_dia").eq("empresa_id", perfil.empresa_id),
    itemsQuery,
  ]);

  const itemIds = (items ?? []).map((item) => item.id);

  // Ninguna depende de la otra — ambas solo necesitan los items ya cargados.
  const [fotoUrlsPorPath, { data: recetaRows }] = await Promise.all([
    firmarFotoUrls(
      supabase,
      (items ?? []).map((item) => item.foto_path),
    ),
    itemIds.length > 0
      ? supabase.from("inventario_receta").select("item_resultante_id").in("item_resultante_id", itemIds)
      : Promise.resolve({ data: [] as { item_resultante_id: string }[] }),
  ]);

  const idsConReceta = new Set((recetaRows ?? []).map((r) => r.item_resultante_id));

  const velocidadPorItem = new Map(
    (velocidadData ?? []).map((v) => [v.item_id, Number(v.unidades_por_dia)]),
  );

  const itemsConDisponible = (items ?? []).map((item) => ({
    ...item,
    tieneReceta: idsConReceta.has(item.id),
    diasRestantes: calcularDiasRestantes(item.cantidad, velocidadPorItem.get(item.id)),
    fotoUrl: item.foto_path ? (fotoUrlsPorPath[item.foto_path] ?? null) : null,
  }));

  return <DirectorioInventario items={itemsConDisponible} creado={creado === "1"} />;
}

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getPerfilActual } from "@/lib/empresa";
import { calcularDiasRestantes } from "@/lib/inventario";
import { firmarFotoUrls } from "@/lib/fotos";
import { contextoPuntoDelPerfil } from "@/lib/puntos";
import { leerTodas } from "@/lib/leer-todas";
import { DirectorioInventario } from "./directorio-inventario";

export default async function InventarioPage({
  searchParams,
}: {
  searchParams: Promise<{ creado?: string; sku?: string; skuPend?: string }>;
}) {
  const { creado, sku, skuPend } = await searchParams;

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
      "id, nombre, sku, categoria, tipo, unidad, cantidad, costo, precio_venta, es_insumo, foto_path, marca:atributos->>marca",
    )
    .eq("empresa_id", perfil.empresa_id)
    .order("nombre");

  if (puntoSeleccionado) itemsQuery = itemsQuery.eq("punto_venta_id", puntoSeleccionado);

  const [{ data: velocidadData }, { data: items }, { count: sinSku }] = await Promise.all([
    supabase.from("vista_velocidad_ventas").select("item_id, unidades_por_dia").eq("empresa_id", perfil.empresa_id),
    itemsQuery,
    // Cuántos productos de la empresa no tienen SKU (para el aviso con el botón «Asignar SKU»).
    // Consulta aparte: si falla, solo no sale el aviso. Una persona limitada a un punto de venta
    // no lo ve: solo ve los productos de su punto y no podría numerar sin repetir.
    perfil.punto_venta_id
      ? Promise.resolve({ count: 0 })
      : supabase
          .from("inventario_items")
          .select("id", { count: "exact", head: true })
          .eq("empresa_id", perfil.empresa_id)
          .is("sku", null),
  ]);

  const itemIds = (items ?? []).map((item) => item.id);

  // Ninguna depende de la otra — todas solo necesitan los items ya cargados.
  const [fotoUrlsPorPath, { data: recetaRows }, usadosComoInsumo] = await Promise.all([
    firmarFotoUrls(
      supabase,
      (items ?? []).map((item) => item.foto_path),
    ),
    itemIds.length > 0
      ? supabase.from("inventario_receta").select("item_resultante_id").in("item_resultante_id", itemIds)
      : Promise.resolve({ data: [] as { item_resultante_id: string }[] }),
    // Etiqueta «Insumo»: además de los ítems marcados como insumo, lleva el ítem que aparece como
    // INGREDIENTE en la receta de otro (aunque ya se venda). Es una consulta aparte y paginada: si
    // falla, solo faltaría esa parte de la etiqueta — la lista sigue cargando.
    itemIds.length > 0
      ? leerTodas<{ item_insumo_id: string }>((desde, hasta) =>
          supabase
            .from("inventario_receta")
            .select("item_insumo_id")
            .in("item_insumo_id", itemIds)
            .order("id")
            .range(desde, hasta),
        ).catch(() => ({ data: [] as { item_insumo_id: string }[], error: "falló", excedido: false }))
      : Promise.resolve({ data: [] as { item_insumo_id: string }[], error: null, excedido: false }),
  ]);

  const idsConReceta = new Set((recetaRows ?? []).map((r) => r.item_resultante_id));
  const idsUsadosComoInsumo = new Set(usadosComoInsumo.data.map((r) => r.item_insumo_id));

  const velocidadPorItem = new Map(
    (velocidadData ?? []).map((v) => [v.item_id, Number(v.unidades_por_dia)]),
  );

  const itemsConDisponible = (items ?? []).map((item) => ({
    ...item,
    tieneReceta: idsConReceta.has(item.id),
    usadoComoInsumo: idsUsadosComoInsumo.has(item.id),
    diasRestantes: calcularDiasRestantes(item.cantidad, velocidadPorItem.get(item.id)),
    fotoUrl: item.foto_path ? (fotoUrlsPorPath[item.foto_path] ?? null) : null,
  }));

  // Resultado del botón «Asignar SKU» (viene en la dirección al recargar): solo números enteros.
  const numeroDeLaDireccion = (valor?: string) =>
    valor && /^\d{1,6}$/.test(valor) ? Number(valor) : null;

  return (
    <DirectorioInventario
      items={itemsConDisponible}
      creado={creado === "1"}
      skuFaltantes={sinSku ?? 0}
      skuAsignados={numeroDeLaDireccion(sku)}
      skuPendientes={numeroDeLaDireccion(skuPend) ?? 0}
      usaPuntos={perfil.empresas?.puntos_venta ? perfil.empresas.puntos_venta.some((punto) => punto.activo) : false}
    />
  );
}

import { createClient } from "@/lib/supabase/server";
import { getPerfilActual } from "@/lib/empresa";
import { redirect, notFound } from "next/navigation";
import { RecetaForm } from "./receta-form";

type RecetaFila = {
  item_insumo_id: string;
  cantidad_insumo: number;
};

export default async function RecetaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  // Perfil y empresa en un solo viaje a la base de datos, compartido con el layout y requerirModulo.
  const perfil = await getPerfilActual();
  if (!perfil) redirect("/login");

  if (!perfil?.empresa_id) {
    return (
      <p className="text-red-600">
        Tu usuario no tiene una empresa asignada. Pídele a un administrador que la configure.
      </p>
    );
  }

  // Ninguna depende de otra — todas solo necesitan el id de la ruta o
  // empresa_id, ya conocido.
  const [{ data: item }, { data: otrosItems }, { data: recetaData }] = await Promise.all([
    supabase.from("inventario_items").select("id, nombre").eq("id", id).single(),
    supabase
      .from("inventario_items")
      .select("id, nombre, unidad")
      .eq("empresa_id", perfil.empresa_id)
      .neq("id", id)
      .order("nombre"),
    supabase.from("inventario_receta").select("item_insumo_id, cantidad_insumo").eq("item_resultante_id", id),
  ]);

  if (!item) notFound();

  const receta = (recetaData ?? []) as RecetaFila[];

  return (
    <RecetaForm
      itemResultante={item}
      insumosDisponibles={otrosItems ?? []}
      recetaInicial={receta}
    />
  );
}

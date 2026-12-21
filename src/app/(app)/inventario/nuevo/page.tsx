import { createClient } from "@/lib/supabase/server";
import { getPerfilActual } from "@/lib/empresa";
import { redirect } from "next/navigation";
import { contextoPuntoDelPerfil } from "@/lib/puntos";
import { NuevoProductoForm } from "./nuevo-producto-form";

export default async function NuevoProductoPage({
  searchParams,
}: {
  searchParams: Promise<{ nombre?: string; volver?: string }>;
}) {
  const { nombre, volver } = await searchParams;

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

  // La relación empresa_id -> empresas.id es uno-a-uno; Supabase la tipa como
  // arreglo por falta de tipos generados, pero en tiempo de ejecución es un objeto.
  const empresa = perfil.empresas as unknown as { tipo_negocio: string | null } | null;
  const tipoNegocio = empresa?.tipo_negocio ?? null;

  // Ninguna depende de otra — las tres solo necesitan empresa_id.
  const [{ data: items }, { data: proveedores }, { puntosVenta, puntoSeleccionado }] = await Promise.all([
    supabase
      .from("inventario_items")
      .select(
        "id, nombre, categoria, cantidad, costo, precio_venta, unidad, proveedor_id, sku, es_insumo, punto_venta_id, tipo",
      )
      .eq("empresa_id", perfil.empresa_id)
      .order("nombre"),
    supabase.from("proveedores").select("id, nombre").eq("empresa_id", perfil.empresa_id).order("nombre"),
    contextoPuntoDelPerfil(supabase, perfil),
  ]);

  return (
    <NuevoProductoForm
      items={items ?? []}
      proveedores={proveedores ?? []}
      nombreInicial={nombre ?? ""}
      volverAReceta={volver === "receta"}
      puntosVenta={puntosVenta}
      puntoInicial={puntoSeleccionado}
      tipoNegocio={tipoNegocio}
    />
  );
}

import { createClient } from "@/lib/supabase/server";
import { getPerfilActual } from "@/lib/empresa";
import { redirect } from "next/navigation";
import { contextoPuntoDelPerfil } from "@/lib/puntos";
import { NuevaPromocionForm } from "./nueva-promocion-form";

export default async function NuevaPromocionPage() {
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

  // Ninguna depende de la otra — ambas solo necesitan empresa_id.
  const [{ data: items }, { puntosVenta, puntoSeleccionado }] = await Promise.all([
    supabase.from("inventario_items").select("id, nombre, categoria, punto_venta_id").eq("empresa_id", perfil.empresa_id).order("nombre"),
    contextoPuntoDelPerfil(supabase, perfil),
  ]);

  return (
    <NuevaPromocionForm
      items={items ?? []}
      puntosVenta={puntosVenta}
      puntoInicial={puntoSeleccionado}
    />
  );
}

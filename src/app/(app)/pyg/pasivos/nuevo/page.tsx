import { getPerfilActual } from "@/lib/empresa";
import { redirect } from "next/navigation";
import { NuevoPasivoForm } from "./nuevo-pasivo-form";

export default async function NuevoPasivoPage() {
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

  return <NuevoPasivoForm />;
}

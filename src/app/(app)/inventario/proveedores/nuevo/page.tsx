import { redirect } from "next/navigation";
import { getPerfilActual } from "@/lib/empresa";
import { NuevoProveedorForm } from "./nuevo-proveedor-form";

export default async function NuevoProveedorPage() {
  // El perfil (y con él la sesión) ya lo leyó el layout en esta misma petición: se comparte.
  const perfil = await getPerfilActual();
  if (!perfil) redirect("/login");

  return <NuevoProveedorForm />;
}

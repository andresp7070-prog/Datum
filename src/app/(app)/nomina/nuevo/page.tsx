import { redirect } from "next/navigation";
import { getPerfilActual, requerirModulo } from "@/lib/empresa";
import { NuevoEmpleadoForm } from "./nuevo-empleado-form";

export default async function NuevoEmpleadoPage() {
  await requerirModulo("nomina");

  const perfil = await getPerfilActual();
  if (!perfil) redirect("/login");

  return <NuevoEmpleadoForm />;
}

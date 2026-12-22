import { redirect } from "next/navigation";
import { getPerfilActual, requerirModulo } from "@/lib/empresa";
import { GenerarNominaForm } from "./generar-nomina-form";

export default async function NuevoPeriodoNominaPage() {
  await requerirModulo("nomina");

  const perfil = await getPerfilActual();
  if (!perfil) redirect("/login");

  return <GenerarNominaForm />;
}

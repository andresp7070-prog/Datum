import { createClient } from "@/lib/supabase/server";
import { getPerfilActual } from "@/lib/empresa";
import { redirect } from "next/navigation";
import { contextoPuntoDelPerfil } from "@/lib/puntos";
import { InventarioTabs } from "../inventario-tabs";
import { ImportarInventarioForm } from "./importar-form";
import { ImportarRecetasForm } from "./importar-recetas-form";

export default async function ImportarInventarioPage() {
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

  const { puntosVenta, puntoSeleccionado } = await contextoPuntoDelPerfil(supabase, perfil);

  return (
    <div>
      <InventarioTabs />
      <ImportarInventarioForm
        puntosVenta={puntosVenta}
        puntoInicial={puntoSeleccionado}
        tipoNegocio={tipoNegocio}
      />
      <hr className="my-8 max-w-2xl border-gray-200" />
      <ImportarRecetasForm puntoVentaId={puntoSeleccionado} />
    </div>
  );
}

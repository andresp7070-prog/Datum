import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getPerfilActual, requerirModulo } from "@/lib/empresa";
import { DirectorioClientes } from "./directorio-clientes";

export default async function CrmPage() {
  await requerirModulo("crm");

  const supabase = await createClient();
  // El perfil (con el modo del CRM) se comparte con requerirModulo y el layout: un solo viaje.
  const perfil = await getPerfilActual();
  if (!perfil) redirect("/login");

  if (!perfil.empresa_id) {
    return (
      <p className="text-red-600">
        Tu usuario no tiene una empresa asignada. Pídele a un administrador que la configure.
      </p>
    );
  }

  const esCrmDeLeads = perfil.empresas?.crm_modo === "leads";

  // Las reglas de inactividad y "Configurar etapas" son exclusivas del CRM
  // de leads — una empresa de venta directa (crm_modo = 'ventas') se queda
  // exactamente como siempre, sin esta capa extra.
  if (esCrmDeLeads) {
    await supabase.rpc("aplicar_reglas_inactividad_crm", { p_empresa_id: perfil.empresa_id });
  }

  // Las etapas, los contactos y las calificaciones no dependen unos de otros: salen juntos
  // (antes eran tres viajes seguidos). Las etapas solo se muestran en el CRM de leads (la
  // etiqueta de cada cliente, su filtro y la columna del CSV) — en el de ventas ni se piden.
  // La calificación ya no se pone a mano: se calcula sola según el historial de compras de
  // cada cliente (ver vista_calificacion_clientes).
  const [{ data: etapas }, { data: contactos }, { data: calificaciones }] = await Promise.all([
    esCrmDeLeads
      ? supabase
          .from("crm_etapas")
          .select("id, nombre, orden")
          .eq("empresa_id", perfil.empresa_id)
          .order("orden")
      : Promise.resolve({ data: [] as { id: string; nombre: string; orden: number }[] }),
    supabase
      .from("crm_contactos")
      .select("id, nombre, telefono, email, etapa_id, prioridad, empresa_cliente:atributos->>empresa")
      .eq("empresa_id", perfil.empresa_id)
      .order("nombre"),
    supabase
      .from("vista_calificacion_clientes")
      .select("contacto_id, calificacion_automatica")
      .eq("empresa_id", perfil.empresa_id),
  ]);

  const calificacionPorContacto = new Map(
    (calificaciones ?? []).map((c) => [c.contacto_id, c.calificacion_automatica]),
  );

  const contactosConCalificacion = (contactos ?? []).map((contacto) => ({
    ...contacto,
    calificacion: calificacionPorContacto.get(contacto.id) ?? null,
  }));

  return (
    <DirectorioClientes
      contactos={contactosConCalificacion}
      etapas={etapas ?? []}
      mostrarConfigEtapas={esCrmDeLeads}
      mostrarPrioridad={esCrmDeLeads}
      mostrarEtapa={esCrmDeLeads}
    />
  );
}

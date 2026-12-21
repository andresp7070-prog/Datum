import { createClient } from "@/lib/supabase/server";
import { getPerfilActual } from "@/lib/empresa";
import { redirect } from "next/navigation";
import { DirectorioPasivos } from "./directorio-pasivos";

export default async function PasivosPage() {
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

  const { data: pasivos } = await supabase
    .from("pasivos")
    .select("id, descripcion, tipo, monto_total, monto_pagado, fecha_vencimiento, estado, frecuencia_pago")
    .eq("empresa_id", perfil.empresa_id)
    .order("fecha_vencimiento", { ascending: true, nullsFirst: false });

  const pasivoIds = (pasivos ?? []).map((p) => p.id);

  const { data: pagosData } =
    pasivoIds.length > 0
      ? await supabase
          .from("finanzas_movimientos")
          .select("pasivo_id, monto, fecha")
          .in("pasivo_id", pasivoIds)
          .order("fecha", { ascending: false })
      : { data: [] };

  const pagosPorPasivo: Record<string, { monto: number; fecha: string }[]> = {};
  for (const pago of pagosData ?? []) {
    if (!pago.pasivo_id) continue;
    const lista = pagosPorPasivo[pago.pasivo_id] ?? [];
    lista.push({ monto: pago.monto, fecha: pago.fecha });
    pagosPorPasivo[pago.pasivo_id] = lista;
  }

  return <DirectorioPasivos pasivos={pasivos ?? []} pagosPorPasivo={pagosPorPasivo} />;
}

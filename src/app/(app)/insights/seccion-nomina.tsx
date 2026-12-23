import { createClient } from "@/lib/supabase/server";
import { GraficoBarras, GraficoBarrasHorizontal, type Barra } from "./graficos";
import { VariacionBadge } from "./variacion";
import { primeraMayuscula } from "@/lib/texto";
import type { RangoFechas } from "@/lib/periodos";

function formatoMonedaCorta(valor: number) {
  return valor.toLocaleString("es-CO", {
    style: "currency",
    currency: "COP",
    notation: "compact",
    maximumFractionDigits: 1,
  });
}

function etiquetaMesCorta(mes: string) {
  return primeraMayuscula(
    new Date(`${mes}-01T00:00:00`).toLocaleDateString("es-CO", { month: "short", year: "2-digit" }),
  );
}

// Lo que devuelve panel_nomina() (ver migraciones/2026-12-23-panel-cifras-en-sql.sql). Los sueldos,
// aportes y prestaciones se suman en la base de datos: antes la pantalla bajaba todos los detalles de
// nómina (uno por empleado y por período) y Supabase corta en 1.000 filas sin avisar, así que con
// unos 40 empleados y más de dos años de nóminas las cifras salían cortadas.
type PanelNomina = {
  por_mes: { mes: string; sueldos: number; aportes: number; prestaciones: number }[];
  tipos: { pension: number; arl: number; caja: number; salud: number; icbf_sena: number };
  actual: { sueldos: number; aportes: number; prestaciones: number };
  anterior: { sueldos: number; aportes: number; prestaciones: number };
};

export async function SeccionNomina({
  empresaId,
  rango,
}: {
  empresaId: string;
  rango: RangoFechas | null;
}) {
  const supabase = await createClient();
  const hayComparacion = Boolean(rango);

  // Criterio de caja: un período 'borrador' no es gasto real todavía — solo
  // cuentan los períodos ya marcados 'pagado' (mismo criterio que
  // marcar_nomina_pagada(), ver CLAUDE.md sección Nómina). Eso lo resuelve panel_nomina().
  const [{ count: empleadosActivos }, { data, error }] = await Promise.all([
    supabase
      .from("empleados")
      .select("id", { count: "exact", head: true })
      .eq("empresa_id", empresaId)
      .eq("activo", true),
    supabase.rpc("panel_nomina", {
      p_empresa_id: empresaId,
      p_desde: rango?.desde ?? null,
      p_hasta: rango?.hasta ?? null,
      p_desde_anterior: rango?.desdeAnterior ?? null,
      p_hasta_anterior: rango?.hastaAnterior ?? null,
    }),
  ]);

  const nomina = (error || !data ? null : data) as PanelNomina | null;
  const errorNomina = error ? error.message : !data ? "la base de datos no devolvió nada" : null;

  const aBarras = (campo: "sueldos" | "aportes" | "prestaciones"): Barra[] =>
    (nomina?.por_mes ?? []).map((m) => ({
      etiqueta: etiquetaMesCorta(m.mes),
      valor: Number(m[campo]),
      textoValor: formatoMonedaCorta(Number(m[campo])),
    }));

  const barrasSueldos = aBarras("sueldos");
  const barrasAportes = aBarras("aportes");
  const barrasPrestaciones = aBarras("prestaciones");

  const tipos = nomina?.tipos;
  const barrasAportesPorTipo: Barra[] = tipos
    ? [
        { etiqueta: "Pensión", valor: Number(tipos.pension), textoValor: formatoMonedaCorta(Number(tipos.pension)) },
        { etiqueta: "ARL", valor: Number(tipos.arl), textoValor: formatoMonedaCorta(Number(tipos.arl)) },
        {
          etiqueta: "Caja de compensación",
          valor: Number(tipos.caja),
          textoValor: formatoMonedaCorta(Number(tipos.caja)),
        },
        { etiqueta: "Salud", valor: Number(tipos.salud), textoValor: formatoMonedaCorta(Number(tipos.salud)) },
        {
          etiqueta: "ICBF + SENA",
          valor: Number(tipos.icbf_sena),
          textoValor: formatoMonedaCorta(Number(tipos.icbf_sena)),
        },
      ].filter((b) => b.valor > 0)
    : [];

  const sueldosTotal = Number(nomina?.actual.sueldos ?? 0);
  const aportesTotal = Number(nomina?.actual.aportes ?? 0);
  const prestacionesTotal = Number(nomina?.actual.prestaciones ?? 0);
  const totalesAnteriores = nomina
    ? {
        sueldos: Number(nomina.anterior.sueldos),
        aportes: Number(nomina.anterior.aportes),
        prestaciones: Number(nomina.anterior.prestaciones),
      }
    : null;

  const sinNominas = (
    <p className="text-sm text-gray-400">Aún no hay nóminas pagadas.</p>
  );
  const falloNomina = (
    <p className="text-sm font-medium text-red-700">No se pudo calcular: {errorNomina}</p>
  );

  return (
    <>
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-gray-200 bg-gray-50 p-4 text-center">
        <h3 className="text-xs font-medium text-gray-700">Empleados activos</h3>
        <p className="mt-2 text-4xl font-semibold tabular-nums text-gray-900 sm:text-5xl">
          {empleadosActivos ?? 0}
        </p>
      </div>

      <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-3">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-medium text-gray-700">Gasto mensual en sueldos</h3>
          {hayComparacion && totalesAnteriores && (
            <VariacionBadge actual={sueldosTotal} anterior={totalesAnteriores.sueldos} />
          )}
        </div>
        {errorNomina ? falloNomina : barrasSueldos.length === 0 ? sinNominas : <GraficoBarras datos={barrasSueldos} />}
      </div>

      <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-medium text-gray-700">Gasto mensual en aportes patronales</h3>
          {hayComparacion && totalesAnteriores && (
            <VariacionBadge actual={aportesTotal} anterior={totalesAnteriores.aportes} />
          )}
        </div>
        {errorNomina ? falloNomina : barrasAportes.length === 0 ? sinNominas : <GraficoBarras datos={barrasAportes} />}
      </div>

      <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-medium text-gray-700">Aportes patronales por tipo</h3>
          {hayComparacion && totalesAnteriores && (
            <VariacionBadge actual={aportesTotal} anterior={totalesAnteriores.aportes} />
          )}
        </div>
        {errorNomina ? (
          falloNomina
        ) : barrasAportesPorTipo.length === 0 ? (
          sinNominas
        ) : (
          <GraficoBarrasHorizontal datos={barrasAportesPorTipo} />
        )}
      </div>

      <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-medium text-gray-700">
            Gasto mensual en prestaciones sociales
          </h3>
          {hayComparacion && totalesAnteriores && (
            <VariacionBadge actual={prestacionesTotal} anterior={totalesAnteriores.prestaciones} />
          )}
        </div>
        {errorNomina ? (
          falloNomina
        ) : barrasPrestaciones.length === 0 ? (
          sinNominas
        ) : (
          <GraficoBarras datos={barrasPrestaciones} />
        )}
      </div>
    </>
  );
}

import { createClient } from "@/lib/supabase/server";
import { GraficoBarras, type Barra } from "./graficos";
import { VariacionBadge } from "./variacion";
import type { RangoFechas } from "@/lib/periodos";
import { ahoraFecha, primerDiaDelMes } from "@/lib/fecha";
import type { SupabaseClient } from "@supabase/supabase-js";
import { formatoPesosCompacto } from "@/lib/formato";

function formatoMonedaCorta(valor: number) {
  return formatoPesosCompacto(valor);
}

type ResumenCrm = {
  totalClientes: number;
  promedioProductosPorCliente: number;
  promedioGastoPorCliente: number;
  nuevos: number;
  recurrentes: number;
};

// Clientes del período, sus unidades y su gasto, y cuántos son nuevos y cuántos recurrentes: todo se
// suma en la base de datos (panel_clientes, ver migraciones/2026-12-23-panel-cifras-en-sql.sql).
// Antes la pantalla bajaba todas las ventas del período (Supabase corta en 1.000 filas sin avisar) y
// pedía los perfiles de todos esos clientes en una sola dirección de internet, que con unos cientos
// de clientes se hacía demasiado larga y fallaba sin decir nada.
async function calcularResumenCrm(
  supabase: SupabaseClient,
  empresaId: string,
  desde: string,
  hasta: string,
): Promise<{ data: ResumenCrm; error: null } | { data: null; error: string }> {
  const { data, error } = await supabase.rpc("panel_clientes", {
    p_empresa_id: empresaId,
    p_desde: desde,
    p_hasta: hasta,
  });
  if (error) return { data: null, error: error.message };

  const fila = ((data ?? []) as {
    clientes: number;
    unidades: number;
    monto: number;
    nuevos: number;
    recurrentes: number;
  }[])[0];
  const clientes = Number(fila?.clientes ?? 0);
  return {
    data: {
      totalClientes: clientes,
      promedioProductosPorCliente: clientes > 0 ? Number(fila.unidades) / clientes : 0,
      promedioGastoPorCliente: clientes > 0 ? Number(fila.monto) / clientes : 0,
      nuevos: Number(fila?.nuevos ?? 0),
      recurrentes: Number(fila?.recurrentes ?? 0),
    },
    error: null,
  };
}

// Solo aplica a empresas con crm_modo = 'ventas' — "cliente nuevo vs.
// recurrente" y "productos comprados por cliente" son conceptos de venta
// directa (todo contacto ya compró), no de un embudo de leads.
//
// Sin wrapper propio ni título: las tarjetas se insertan directo en la
// cuadrícula continua de Panel de control (ver insights/page.tsx).
export async function SeccionCrmVentas({
  empresaId,
  rango,
}: {
  empresaId: string;
  rango: RangoFechas | null;
}) {
  const supabase = await createClient();
  const hayComparacion = Boolean(rango);

  // Sin un rango de fechas activo ("todo"), "nuevo vs. recurrente" no tiene
  // contra qué medirse — se usa el mes calendario actual como período
  // implícito solo para esta sección. La comparativa con el período
  // anterior solo se calcula (y se muestra) cuando sí hay un filtro
  // explícito, igual que el resto de Panel de control.
  const desde = rango?.desde ?? primerDiaDelMes(ahoraFecha());
  const hasta = rango?.hasta ?? ahoraFecha();

  const [resultadoActual, resultadoAnterior] = await Promise.all([
    calcularResumenCrm(supabase, empresaId, desde, hasta),
    rango ? calcularResumenCrm(supabase, empresaId, rango.desdeAnterior, rango.hastaAnterior) : Promise.resolve(null),
  ]);

  // Si la base de datos no pudo calcularlo, las dos tarjetas lo dicen en vez de mostrar ceros que
  // parecen verdad.
  const errorCrm = resultadoActual.error ?? resultadoAnterior?.error ?? null;
  if (errorCrm || !resultadoActual.data) {
    return (
      <>
        {["Promedio de productos comprados por cliente", "Clientes nuevos vs. clientes recurrentes"].map((titulo) => (
          <div key={titulo} className="rounded-xl border-2 border-gray-200 p-4 md:col-span-2">
            <h3 className="text-xs font-medium text-gray-700">{titulo}</h3>
            <p className="mt-3 text-sm font-medium text-red-700">No se pudo calcular: {errorCrm}</p>
          </div>
        ))}
      </>
    );
  }
  const actual = resultadoActual.data;
  const anterior = resultadoAnterior?.data ?? null;

  const barrasNuevosRecurrentes: Barra[] =
    actual.totalClientes > 0
      ? [
          { etiqueta: "Nuevos", valor: actual.nuevos, textoValor: String(actual.nuevos) },
          { etiqueta: "Recurrentes", valor: actual.recurrentes, textoValor: String(actual.recurrentes) },
        ]
      : [];

  return (
    <>
      <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-2">
        <h3 className="text-xs font-medium text-gray-700">
          Promedio de productos comprados por cliente
        </h3>
        <div className="mt-3 grid grid-cols-2 gap-4 text-center">
          <div>
            <p className="text-3xl font-semibold tabular-nums text-gray-900">
              {actual.promedioProductosPorCliente.toLocaleString("es-CO", { maximumFractionDigits: 1 })}
            </p>
            <p className="mt-1 text-xs text-gray-400">unidades</p>
            {hayComparacion && anterior && (
              <div className="mt-1">
                <VariacionBadge
                  actual={actual.promedioProductosPorCliente}
                  anterior={anterior.promedioProductosPorCliente}
                  formato="numero"
                />
              </div>
            )}
          </div>
          <div>
            <p className="text-3xl font-semibold tabular-nums text-gray-900">
              {formatoMonedaCorta(actual.promedioGastoPorCliente)}
            </p>
            <p className="mt-1 text-xs text-gray-400">gasto</p>
            {hayComparacion && anterior && (
              <div className="mt-1">
                <VariacionBadge actual={actual.promedioGastoPorCliente} anterior={anterior.promedioGastoPorCliente} />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-medium text-gray-700">
            Clientes nuevos vs. clientes recurrentes
          </h3>
          {hayComparacion && anterior && (
            <VariacionBadge actual={actual.totalClientes} anterior={anterior.totalClientes} formato="numero" />
          )}
        </div>
        {barrasNuevosRecurrentes.length === 0 ? (
          <p className="text-sm text-gray-400">
            Aún no hay ventas con cliente asociado en este período.
          </p>
        ) : (
          <GraficoBarras datos={barrasNuevosRecurrentes} />
        )}
      </div>
    </>
  );
}

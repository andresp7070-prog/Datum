import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { GraficoBarrasAgrupadas, type BarraAgrupada } from "./graficos";
import { VariacionBadge } from "./variacion";
import type { RangoFechas } from "@/lib/periodos";
import { ahoraFecha, formatoDia } from "@/lib/fecha";
import { formatoPesosCompacto } from "@/lib/formato";

// Una fila por promoción, tal como la devuelve panel_promociones() (ver
// migraciones/2026-12-23-panel-promociones.sql). Todo el cálculo (qué productos entran, qué días se
// comparan, qué ventas cuentan) vive en esa función; aquí solo se dibuja.
type FilaPromocion = {
  promocion_id: string;
  nombre: string;
  tipo_promocion: string;
  fecha_inicio: string;
  fecha_fin: string;
  dias: number;
  vigente: boolean;
  antes_desde: string;
  antes_hasta: string;
  ventas_con: number | string;
  ventas_sin: number | string;
  hay_datos_antes: boolean;
  antes_con_promocion: boolean;
};

// Cuántas promociones se muestran (las más recientes del período). Con más no cabrían las barras ni se
// leería la lista de abajo. Se le pide UNA más a la base de datos solo para saber si había más que estas.
const LIMITE = 12;

function dinero(valor: number) {
  return formatoPesosCompacto(valor);
}

// "8 dic" (o "8 dic 2025" si no es del año en curso).
function textoDia(dia: string) {
  const conAnio = dia.slice(0, 4) !== ahoraFecha().slice(0, 4);
  return formatoDia(dia, conAnio ? { day: "numeric", month: "short", year: "numeric" } : { day: "numeric", month: "short" });
}

function textoRango(desde: string, hasta: string) {
  return desde === hasta ? textoDia(desde) : `${textoDia(desde)} al ${textoDia(hasta)}`;
}

function dias(n: number) {
  return `${n} ${n === 1 ? "día" : "días"}`;
}

async function leerPromociones(
  empresaId: string,
  rango: RangoFechas | null,
  puntoVentaId: string | null,
): Promise<{ data: FilaPromocion[]; error: null } | { data: null; error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("panel_promociones", {
    p_empresa_id: empresaId,
    p_desde: rango?.desde ?? null,
    p_hasta: rango?.hasta ?? null,
    p_punto_venta_id: puntoVentaId,
    p_limite: LIMITE + 1,
  });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []) as FilaPromocion[], error: null };
}

// «Promociones: con y sin promoción» (pedido de Andrés, 2026-12-23): por cada promoción, dos barras —
// lo vendido de los productos de la promoción mientras estuvo vigente y lo vendido de esos mismos
// productos en el período anterior de la misma duración. Es una sección aparte, con su propia consulta:
// si falla, solo esta tarjeta muestra el aviso y el resto del Panel sigue igual.
// Qué promociones salen: las que ya empezaron y coinciden con el período del Panel (sin período: las
// más recientes), del punto de venta elegido en la barra lateral y de todos los puntos. Cada una se
// calcula con sus PROPIAS fechas (si sigue vigente, hasta hoy), no con las del filtro: el filtro solo
// elige cuáles se ven. No cambia con los filtros de día, hora, producto ni categoría.
export async function SeccionPromociones({
  empresaId,
  rango,
  puntoVentaId,
  hayFiltrosQueNoAplican,
}: {
  empresaId: string;
  rango: RangoFechas | null;
  puntoVentaId: string | null;
  hayFiltrosQueNoAplican: boolean;
}) {
  const resultado = await leerPromociones(empresaId, rango, puntoVentaId);

  return (
    // «min-w-0»: sin esto, en el celular la gráfica (que mide más que la pantalla) estira la tarjeta y con ella toda la
    // página hacia los lados; con esto la tarjeta puede encogerse y la gráfica se desplaza dentro de ella.
    <div className="min-w-0 rounded-xl border-2 border-gray-200 p-4 md:col-span-4">
      <h3 className="text-xs font-medium text-gray-700">Promociones: con y sin promoción</h3>

      {resultado.error !== null ? (
        <p className="mt-3 text-sm font-medium text-red-700">No se pudo calcular: {resultado.error}</p>
      ) : resultado.data.length === 0 ? (
        <>
          <p className="mt-3 text-sm text-gray-400">No hay promociones en este período.</p>
          <p className="mt-1 text-xs text-gray-400">
            Aparecen las promociones que ya empezaron y coinciden con el período elegido.
          </p>
        </>
      ) : (
        <ContenidoPromociones
          filas={resultado.data.slice(0, LIMITE)}
          hayFiltrosQueNoAplican={hayFiltrosQueNoAplican}
          hayMas={resultado.data.length > LIMITE}
        />
      )}
    </div>
  );
}

function ContenidoPromociones({
  filas,
  hayFiltrosQueNoAplican,
  hayMas,
}: {
  filas: FilaPromocion[];
  hayFiltrosQueNoAplican: boolean;
  hayMas: boolean;
}) {
  // La función las entrega de la más reciente a la más antigua; la gráfica se lee de izquierda a derecha
  // en el tiempo (como «Rendimiento por mes»).
  const cronologicas = [...filas].reverse();

  const barras: BarraAgrupada[] = cronologicas.map((f) => {
    const con = Number(f.ventas_con);
    const sin = Number(f.ventas_sin);
    return {
      etiqueta: f.nombre,
      valorA: con,
      textoA: dinero(con),
      // Sin ventas guardadas en el período anterior no hay con qué comparar: no se dibuja una barra en
      // cero (que parecería «no se vendió nada»), se deja vacía y la lista de abajo lo explica.
      valorB: f.hay_datos_antes ? sin : null,
      textoB: f.hay_datos_antes ? dinero(sin) : "",
      detalle: [
        `${f.nombre} (${textoRango(f.fecha_inicio, f.fecha_fin)}, ${dias(f.dias)})`,
        `Con promoción: ${dinero(con)}`,
        f.hay_datos_antes
          ? `Sin promoción (${textoRango(f.antes_desde, f.antes_hasta)}): ${dinero(sin)}`
          : "Sin promoción: sin ventas guardadas en ese período",
      ].join("\n"),
    };
  });

  return (
    <>
      <p className="mt-1 text-xs text-gray-500">
        Lo vendido de los productos de cada promoción mientras estuvo vigente, contra lo vendido de esos
        mismos productos en el período anterior de la misma duración.
      </p>

      <div className="mt-3">
        <GraficoBarrasAgrupadas
          datos={barras}
          leyendaA="Con promoción"
          leyendaB="Sin promoción"
          colorA="#9c6900"
          colorB="#1a1b33"
          // Con hasta 12 promociones y cifras largas ($228,6 k, $14,6 M) los números sobre las barras se pisan: las
          // cifras exactas van en la lista de abajo y en el texto que sale al pasar el mouse. Los nombres se acortan
          // según el espacio que le toca a cada grupo (el nombre completo también sale al pasar el mouse).
          mostrarValores={false}
          acortarEtiquetas
        />
      </div>

      <ul className="mt-4 divide-y divide-gray-100 text-xs">
        {filas.map((f) => {
          const con = Number(f.ventas_con);
          const sin = Number(f.ventas_sin);
          return (
            <li key={f.promocion_id} className="py-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="min-w-0 text-gray-500">
                  <Link href={`/promociones/${f.promocion_id}`} className="font-medium text-gray-900 hover:text-gray-600">
                    {f.nombre}
                  </Link>
                  <span className="ml-2">
                    {textoRango(f.fecha_inicio, f.fecha_fin)} · {dias(f.dias)}
                    {f.vigente ? " · sigue vigente" : ""}
                  </span>
                </p>
                <p className="tabular-nums text-gray-700">
                  Con promoción {dinero(con)} · Sin promoción {f.hay_datos_antes ? dinero(sin) : "sin datos"}
                </p>
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                {f.hay_datos_antes ? (
                  con === 0 && sin === 0 ? (
                    <span className="text-gray-400">
                      Sin ventas de estos productos en ninguno de los dos períodos.
                    </span>
                  ) : (
                    <>
                      <VariacionBadge actual={con} anterior={sin} />
                      <span className="text-gray-400">
                        comparado con {textoRango(f.antes_desde, f.antes_hasta)}
                      </span>
                    </>
                  )
                ) : (
                  <span className="text-gray-500">
                    Todavía no había ventas guardadas desde el {textoDia(f.antes_desde)}, así que no hay con qué
                    comparar.
                  </span>
                )}
                {f.vigente && (
                  <span className="text-gray-500">En curso: comparada hasta hoy (el día de hoy aún no termina).</span>
                )}
                {f.hay_datos_antes && f.antes_con_promocion && (
                  <span className="text-amber-700">
                    Ojo: el período anterior también tuvo promoción de estos productos (comparación no limpia).
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 space-y-1 text-xs text-gray-400">
        <p>Es una comparación simple: no descuenta festivos, temporadas ni otros cambios de esos días.</p>
        {hayMas && <p>Se muestran las {filas.length} promociones más recientes del período.</p>}
        {hayFiltrosQueNoAplican && (
          <p>Esta tarjeta no cambia con los filtros de día, hora, producto ni categoría.</p>
        )}
      </div>
    </>
  );
}

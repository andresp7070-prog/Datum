import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getPerfilActual, requerirModulo } from "@/lib/empresa";
import { contextoPuntoDelPerfil } from "@/lib/puntos";
import { primeraMayuscula } from "@/lib/texto";
import { calcularRango, type Periodo } from "@/lib/periodos";
import { leerTodas } from "@/lib/leer-todas";
import { formatoDia, formatoMes, primerDiaDelMes, ultimoDiaDelMes } from "@/lib/fecha";
import {
  GraficoBarras,
  GraficoBarrasHorizontal,
  GraficoBarrasAgrupadas,
  GraficoLinea,
  type Barra,
  type BarraAgrupada,
  type PuntoLinea,
} from "./graficos";
import { FiltroFecha } from "./filtro-fecha";
import { VariacionBadge } from "./variacion";
import { SeccionCrmVentas } from "./seccion-crm-ventas";
import { SeccionNomina } from "./seccion-nomina";
import {
  DATOS_VENTAS_VACIOS,
  resumenDeVentas,
  utilidadNetaPeriodo,
  ventasConFiltros,
  ventasSinFiltros,
} from "./datos-panel";
import { formatoPesosCompacto } from "@/lib/formato";

function formatoMonedaCorta(valor: number) {
  return formatoPesosCompacto(valor);
}

function etiquetaMesCorta(mes: string) {
  return primeraMayuscula(formatoMes(mes, { month: "short" }));
}

const ORDEN_DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const ABREVIATURA_DIA: Record<string, string> = {
  Lunes: "Lun",
  Martes: "Mar",
  Miércoles: "Mié",
  Jueves: "Jue",
  Viernes: "Vie",
  Sábado: "Sáb",
  Domingo: "Dom",
};
// empresas.dias_atencion guarda las mismas claves que proveedores.dia_semana_pago
// (minúscula, sin tilde) — este mapa las conecta con ORDEN_DIAS, que sigue el
// formato de vista_ventas_por_dia (capitalizado, con tilde).
const DIA_A_CLAVE: Record<string, string> = {
  Lunes: "lunes",
  Martes: "martes",
  Miércoles: "miercoles",
  Jueves: "jueves",
  Viernes: "viernes",
  Sábado: "sabado",
  Domingo: "domingo",
};
const UMBRAL_DESVIACION_DIA = 0.2; // 20%
const UMBRAL_MARGEN_BAJO = 15; // %

async function ContenidoInsights({
  searchParams,
}: {
  searchParams: {
    periodo?: string;
    desde?: string;
    hasta?: string;
    dia_semana?: string;
    producto?: string;
    categoria?: string;
    hora?: string;
  };
}) {
  const {
    periodo = "todo",
    desde: desdeParam,
    hasta: hastaParam,
    dia_semana: diaSemanaFiltro = "",
    producto: productoFiltro = "",
    categoria: categoriaFiltro = "",
    hora: horaFiltro = "",
  } = searchParams;
  const rango = calcularRango(periodo as Periodo, desdeParam, hastaParam);

  // Arma el enlace de una barra al hacer clic: parte de los filtros que ya
  // están activos y solo cambia la dimensión que se está fijando — así el
  // clic en una gráfica se suma a lo que ya estaba filtrado en otra, en vez
  // de reemplazarlo.
  function enlaceConFiltro(
    overrides: Partial<{
      periodo: string;
      desde: string;
      hasta: string;
      dia_semana: string;
      producto: string;
      categoria: string;
      hora: string;
    }>,
  ) {
    const base: Record<string, string | undefined> = {
      periodo,
      desde: desdeParam,
      hasta: hastaParam,
      dia_semana: diaSemanaFiltro || undefined,
      producto: productoFiltro || undefined,
      categoria: categoriaFiltro || undefined,
      hora: horaFiltro || undefined,
      ...overrides,
    };
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(base)) {
      if (v) params.set(k, v);
    }
    return `?${params.toString()}`;
  }

  const supabase = await createClient();
  // Perfil, empresa (módulos, modo del CRM, horario) y puntos de venta en un solo viaje,
  // compartido con requerirModulo y el layout.
  const perfil = await getPerfilActual();
  if (!perfil) redirect("/login");

  if (!perfil.empresa_id) {
    return (
      <p className="text-red-600">
        Tu usuario no tiene una empresa asignada. Pídele a un administrador que la configure.
      </p>
    );
  }
  const empresaId = perfil.empresa_id;

  const empresaInfo = perfil.empresas;
  const modulosActivos = empresaInfo?.modulos_activos ?? [];
  const crmModo = empresaInfo?.crm_modo ?? "ventas";
  const tieneVentas = modulosActivos.includes("ventas");
  const tieneInventario = modulosActivos.includes("inventario");
  const tieneCrmVentas = modulosActivos.includes("crm") && crmModo === "ventas";
  const tieneNomina = modulosActivos.includes("nomina");
  const sinModulosParaGraficas = !tieneVentas && !tieneInventario && !tieneCrmVentas && !tieneNomina;

  // El punto de venta elegido en la barra lateral se lee del perfil y de una cookie: no hay viaje
  // a la base de datos (y sí hace falta antes de armar las consultas de abajo).
  const { puntoSeleccionado: puntoVentaFiltro } = await contextoPuntoDelPerfil(supabase, perfil);

  const sinFiltros =
    !rango && !diaSemanaFiltro && !productoFiltro && !categoriaFiltro && !horaFiltro && !puntoVentaFiltro;

  // Las cifras de ventas se suman en la base de datos (ver `datos-panel.ts`): Supabase corta en 1.000
  // filas por consulta sin avisar, y bajar todas las líneas de venta para sumarlas aquí daba cifras
  // cortadas. Sin ningún filtro se leen las vistas de siempre; con cualquier filtro, la función
  // panel_ventas(). Solo hace falta si hay Ventas o Inventario (son las tarjetas que las usan).
  const necesitaVentas = tieneVentas || tieneInventario;

  // UNA sola tanda: el horario (solo si no vino en el perfil), el catálogo de productos, el ticket
  // medio y los datos principales de las gráficas — ninguna depende de otra (antes eran tres olas
  // seguidas). Horario real del negocio: para no mostrar comparaciones ni horas que no le aplican
  // (festivos si nunca abre esos días, horas fuera de atención). Sin configurar (null / true por
  // defecto), el comportamiento es exactamente el de siempre: se asume que aplica todo. El punto de
  // venta se elige desde el selector de la barra lateral (una sola vez para toda la sesión), no con
  // un filtro propio de esta página — así queda consistente con Ventas, Inventario y P y G.
  const [{ data: empresaHorario }, productosLeidos, resumenesVentas, principales, utilidadesNetas] = await Promise.all([
    empresaInfo && empresaInfo.hora_apertura !== undefined
      ? Promise.resolve({ data: empresaInfo })
      : supabase
          .from("empresas")
          .select("hora_apertura, hora_cierre, atiende_festivos, dias_atencion")
          .eq("id", empresaId)
          .single(),
    // Todos los productos para el selector, sin el corte de 1.000 filas.
    leerTodas<{ id: string; nombre: string }>((desde, hasta) =>
      supabase
        .from("inventario_items")
        .select("id, nombre")
        .eq("empresa_id", empresaId)
        .order("nombre")
        .order("id")
        .range(desde, hasta),
    ),
    // Ticket medio y promedio de productos vendidos por día: se calculan aparte de las demás gráficas
    // de Ventas (panel_resumen_ventas, una fila por venta) y NO filtran por punto de venta (la vista
    // no lo expone) — mismo alcance que "Utilidad neta del período" cuando se mira sin filtros.
    tieneVentas
      ? Promise.all([
          resumenDeVentas(supabase, empresaId, rango?.desde ?? null, rango?.hasta ?? null),
          rango ? resumenDeVentas(supabase, empresaId, rango.desdeAnterior, rango.hastaAnterior) : Promise.resolve(null),
        ])
      : Promise.resolve(null),
    !necesitaVentas
      ? Promise.resolve({ data: DATOS_VENTAS_VACIOS, error: null })
      : sinFiltros
        ? ventasSinFiltros(supabase, empresaId)
        : ventasConFiltros(supabase, empresaId, {
            rango,
            diaSemana: diaSemanaFiltro,
            producto: productoFiltro,
            categoria: categoriaFiltro,
            hora: horaFiltro,
            puntoVentaId: puntoVentaFiltro,
          }),
    // «Utilidad neta del período»: SIEMPRE la utilidad neta del período elegido (decidido por Andrés,
    // 2026-12-23). Sin ningún filtro sale de las vistas de arriba; con cualquier filtro, de
    // panel_utilidad_neta() (rango y punto de venta; los filtros de día, producto, categoría y hora no
    // la cambian). Es una consulta aparte: si falla, solo la tarjeta lo dice.
    tieneVentas && !sinFiltros
      ? Promise.all([
          utilidadNetaPeriodo(supabase, empresaId, rango?.desde ?? null, rango?.hasta ?? null, puntoVentaFiltro),
          rango
            ? utilidadNetaPeriodo(supabase, empresaId, rango.desdeAnterior, rango.hastaAnterior, puntoVentaFiltro)
            : Promise.resolve(null),
        ])
      : Promise.resolve(null),
  ]);
  // Si no se pudieron calcular las cifras de ventas, se avisa en la pantalla (abajo) en vez de dibujar
  // gráficas en cero que parecen verdad.
  const errorVentas = principales.error;
  const {
    ventasPorDia,
    porMes,
    porHora,
    hayVentas,
    errorHora,
    topVentas,
    topMargen,
    topCategorias,
    ingresosProductos: ingresosProductosActual,
    ingresosCategorias: categoriaIngresosActual,
    totalVentasActual,
    totalVentasAnterior,
    utilidadAnteriorTotal,
    ingresosAnteriorProductos,
  } = principales.data ?? DATOS_VENTAS_VACIOS;

  const horaApertura = empresaHorario?.hora_apertura
    ? Number(empresaHorario.hora_apertura.slice(0, 2))
    : null;
  const horaCierre = empresaHorario?.hora_cierre
    ? Number(empresaHorario.hora_cierre.slice(0, 2))
    : null;
  const atiendeFestivos = empresaHorario?.atiende_festivos ?? true;
  // Sin configurar (null, el default), se asume que atiende todos los días —
  // mismo criterio que hora_apertura/hora_cierre sin configurar.
  const diasAtencion = (empresaHorario?.dias_atencion ?? null) as string[] | null;
  const diasVisibles = ORDEN_DIAS.filter(
    (dia) => diasAtencion === null || diasAtencion.includes(DIA_A_CLAVE[dia]),
  );

  const productos = productosLeidos.data;

  let ticketMedio = 0;
  let promedioProductosPorDia = 0;
  let ticketMedioAnterior = 0;
  let promedioProductosPorDiaAnterior = 0;
  let errorResumen: string | null = null;
  if (resumenesVentas) {
    const [actualResumen, anteriorResumen] = resumenesVentas;
    errorResumen = actualResumen.error ?? anteriorResumen?.error ?? null;
    if (actualResumen.data) {
      ticketMedio = actualResumen.data.ticketMedio;
      promedioProductosPorDia = actualResumen.data.promedioProductosPorDia;
    }
    if (anteriorResumen?.data) {
      ticketMedioAnterior = anteriorResumen.data.ticketMedio;
      promedioProductosPorDiaAnterior = anteriorResumen.data.promedioProductosPorDia;
    }
  }

  // ---- Agregados para el resumen general ----
  const porDiaSemana = diasVisibles.map((dia) => {
    const filas = ventasPorDia.filter((f) => f.dia_semana === dia);
    const totalVendido = filas.reduce((s, f) => s + f.total_vendido, 0);
    const promedio = filas.length > 0 ? totalVendido / filas.length : 0;
    return { dia, promedio, diasConVenta: filas.length };
  });

  const promedioGeneral =
    ventasPorDia.length > 0
      ? ventasPorDia.reduce((s, f) => s + f.total_vendido, 0) / ventasPorDia.length
      : 0;

  const diasConDatos = porDiaSemana.filter((d) => d.diasConVenta > 0);
  const mejorDia = diasConDatos.reduce(
    (mejor, d) => (d.promedio > (mejor?.promedio ?? -Infinity) ? d : mejor),
    null as (typeof diasConDatos)[number] | null,
  );
  const peorDia = diasConDatos.reduce(
    (peor, d) => (d.promedio < (peor?.promedio ?? Infinity) ? d : peor),
    null as (typeof diasConDatos)[number] | null,
  );
  const mejorDiaDestaca =
    promedioGeneral > 0 && mejorDia && mejorDia.promedio >= promedioGeneral * (1 + UMBRAL_DESVIACION_DIA);
  const peorDiaDestaca =
    promedioGeneral > 0 && peorDia && peorDia.promedio <= promedioGeneral * (1 - UMBRAL_DESVIACION_DIA);

  // Festivo vs. normal, día de semana por día de semana — para responder
  // directamente "lunes vs. lunes festivo, martes vs. martes festivo...".
  const festivosPorDiaSemana = diasVisibles.map((dia) => {
    const normales = ventasPorDia.filter((f) => f.dia_semana === dia && !f.es_festivo);
    const festivosDia = ventasPorDia.filter((f) => f.dia_semana === dia && f.es_festivo);
    const promedioNormalDia = normales.length > 0 ? normales.reduce((s, f) => s + f.total_vendido, 0) / normales.length : null;
    const promedioFestivoDia = festivosDia.length > 0 ? festivosDia.reduce((s, f) => s + f.total_vendido, 0) / festivosDia.length : null;
    return { dia, promedioNormalDia, promedioFestivoDia, cantidadFestivos: festivosDia.length };
  });

  const barrasAgrupadasFestivos: BarraAgrupada[] = festivosPorDiaSemana.map((d) => ({
    etiqueta: ABREVIATURA_DIA[d.dia],
    valorA: d.promedioNormalDia ?? 0,
    textoA: d.promedioNormalDia !== null ? formatoMonedaCorta(d.promedioNormalDia) : "",
    valorB: d.promedioFestivoDia,
    textoB: d.promedioFestivoDia !== null ? formatoMonedaCorta(d.promedioFestivoDia) : "",
  }));

  const festivos = ventasPorDia.filter((f) => f.es_festivo);
  const noFestivos = ventasPorDia.filter((f) => !f.es_festivo);
  const promedioFestivo =
    festivos.length > 0 ? festivos.reduce((s, f) => s + f.total_vendido, 0) / festivos.length : null;
  const promedioNoFestivo =
    noFestivos.length > 0
      ? noFestivos.reduce((s, f) => s + f.total_vendido, 0) / noFestivos.length
      : null;
  // Lo vendido en cada hora (hora de Colombia): ya viene sumado desde la base de datos.
  const totalPorHora = porHora;
  // Si el negocio tiene horario configurado, la gráfica solo muestra esas
  // horas — mostrar el resto en $0 no informa nada, solo estira la gráfica
  // con horas en las que ni siquiera está abierto. Contempla el caso de un
  // negocio que cierra después de medianoche (ej. 18h a 2h).
  function dentroDelHorario(hora: number) {
    if (horaApertura === null || horaCierre === null) return true;
    if (horaApertura <= horaCierre) return hora >= horaApertura && hora <= horaCierre;
    return hora >= horaApertura || hora <= horaCierre;
  }

  const barrasHora: Barra[] = totalPorHora
    .map((total, hora) => ({ total, hora }))
    .filter(({ hora }) => dentroDelHorario(hora))
    .map(({ total, hora }) => ({
      etiqueta: `${hora}h`,
      valor: total,
      textoValor: formatoMonedaCorta(total),
      enlace: enlaceConFiltro({ hora: String(hora) }),
    }));

  // ---- Datos para las gráficas ----
  const barrasDiaSemana: Barra[] = porDiaSemana.map((d) => ({
    etiqueta: ABREVIATURA_DIA[d.dia],
    valor: d.promedio,
    textoValor: formatoMonedaCorta(d.promedio),
    tono:
      mejorDiaDestaca && d.dia === mejorDia?.dia
        ? "positivo"
        : peorDiaDestaca && d.dia === peorDia?.dia
          ? "alerta"
          : "default",
    enlace: enlaceConFiltro({ dia_semana: d.dia }),
  }));

  // Los 10 mejores márgenes ya vienen elegidos y ordenados (de la vista, o de panel_ventas()).
  const barrasMargen: Barra[] = topMargen.map((p) => ({
    etiqueta: p.nombre,
    valor: p.margen_porcentaje,
    textoValor: `${p.margen_porcentaje}%`,
    tono: p.margen_porcentaje < UMBRAL_MARGEN_BAJO ? "alerta" : "default",
    enlace: enlaceConFiltro({ producto: p.item_id }),
  }));

  // ---- Utilidad ----
  // «Utilidad neta del período» es SIEMPRE la utilidad neta (ventas - costo + otros ingresos - gastos) del
  // período elegido (decidido por Andrés, 2026-12-23): sin filtros sale de las vistas de siempre y con
  // cualquier filtro de panel_utilidad_neta(). Los filtros de día de la semana, producto, categoría y hora
  // no la cambian (los gastos no se pueden repartir por ellos). Las barras de utilidad de «Rendimiento por
  // mes» usan esa misma cifra mientras solo haya filtros de fecha o de punto de venta; con un filtro de
  // día, producto, categoría u hora siguen mostrando el margen (sin gastos) de lo filtrado.
  // `margenActual` es ese margen (ventas - costo, sin gastos) y lo usa la comparación de «Margen por
  // producto», que compara margen contra margen.
  const margenActual = porMes.reduce((s, f) => s + f.utilidad_neta, 0);
  const soloFechas = !diaSemanaFiltro && !productoFiltro && !categoriaFiltro && !horaFiltro;
  let utilidadNetaActual = margenActual; // sin filtros: la neta de las vistas
  let utilidadNetaAnterior = 0;
  let errorUtilidad: string | null = null;
  let porMesRendimiento = porMes;
  if (utilidadesNetas) {
    const [actualU, anteriorU] = utilidadesNetas;
    errorUtilidad = actualU.error ?? anteriorU?.error ?? null;
    // Ante cualquier error, la tarjeta lo dice y las barras vuelven juntas a su forma anterior.
    if (actualU.data && !errorUtilidad) {
      utilidadNetaActual = actualU.data.total;
      if (soloFechas) {
        porMesRendimiento = actualU.data.porMes.map((f) => ({
          mes: f.mes,
          ingresos_por_ventas: f.ventas,
          utilidad_neta: f.utilidad,
        }));
      }
    }
    if (anteriorU?.data) utilidadNetaAnterior = anteriorU.data.total;
  }

  const añosConVentas = new Set(
    porMes.filter((f) => f.ingresos_por_ventas > 0).map((f) => f.mes.slice(0, 4)),
  );
  const mostrarPorAnio = sinFiltros && añosConVentas.size >= 2;

  // "Rendimiento" combina ventas y utilidad en una sola gráfica protagonista
  // — ventas (la línea de arriba) y utilidad (lo que de verdad queda) una al
  // lado de la otra, mes a mes o año a año según cuántos datos haya.
  const barrasRendimientoAnio: BarraAgrupada[] = mostrarPorAnio
    ? Array.from(
        porMesRendimiento.reduce((mapa, f) => {
          const anio = f.mes.slice(0, 4);
          const actual = mapa.get(anio) ?? { ingresos: 0, utilidad: 0 };
          actual.ingresos += f.ingresos_por_ventas;
          actual.utilidad += f.utilidad_neta;
          mapa.set(anio, actual);
          return mapa;
        }, new Map<string, { ingresos: number; utilidad: number }>()),
      )
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([anio, v]) => ({
          etiqueta: anio,
          valorA: v.ingresos,
          textoA: formatoMonedaCorta(v.ingresos),
          valorB: v.utilidad,
          textoB: formatoMonedaCorta(v.utilidad),
          enlace: enlaceConFiltro({ periodo: "personalizado", desde: `${anio}-01-01`, hasta: `${anio}-12-31` }),
        }))
    : [];

  const barrasRendimientoMes: BarraAgrupada[] = [...porMesRendimiento]
    .sort((a, b) => a.mes.localeCompare(b.mes))
    .map((f) => ({
      etiqueta: etiquetaMesCorta(f.mes),
      valorA: f.ingresos_por_ventas,
      textoA: formatoMonedaCorta(f.ingresos_por_ventas),
      valorB: f.utilidad_neta,
      textoB: formatoMonedaCorta(f.utilidad_neta),
      enlace: enlaceConFiltro({
        periodo: "personalizado",
        desde: primerDiaDelMes(f.mes.slice(0, 10)),
        hasta: ultimoDiaDelMes(f.mes.slice(0, 10)),
      }),
    }));

  const ventasPorDiaOrdenadas = [...ventasPorDia].sort((a, b) => a.dia.localeCompare(b.dia));
  const puntosVentasPorDia: PuntoLinea[] = ventasPorDiaOrdenadas.map((f, i) => ({
    etiqueta: formatoDia(f.dia, { day: "2-digit", month: "2-digit" }),
    valor: f.total_vendido,
    textoValor: formatoMonedaCorta(f.total_vendido),
    mostrarEtiqueta: i % Math.max(1, Math.ceil(ventasPorDiaOrdenadas.length / 10)) === 0,
  }));

  const barrasCategoria: Barra[] = topCategorias.map((c) => ({
    etiqueta: c.categoria ?? "Sin categoría",
    valor: c.ingresos,
    textoValor: formatoMonedaCorta(c.ingresos),
    enlace: enlaceConFiltro({ categoria: c.categoria ?? "Sin categoría" }),
  }));

  const barrasProductoVentas: Barra[] = topVentas.map((p) => ({
    etiqueta: p.nombre,
    valor: p.ingresos,
    textoValor: formatoMonedaCorta(p.ingresos),
    enlace: enlaceConFiltro({ producto: p.item_id }),
  }));

  const hayComparacion = Boolean(rango);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Panel de control</h1>
        <p className="mt-1 text-sm text-gray-500">Cómo va tu negocio, con datos reales.</p>
      </div>

      <FiltroFecha
        periodoActual={periodo}
        diaSemanaActual={diaSemanaFiltro}
        productoActual={productoFiltro}
        categoriaActual={categoriaFiltro}
        horaActual={horaFiltro}
        productos={productos}
      />

      {sinModulosParaGraficas ? (
        <p className="text-sm text-gray-400">
          Activa Ventas, CRM, Inventario o Nómina para ver sus gráficas acá.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-4">
          {errorVentas && necesitaVentas && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700 md:col-span-4">
              No se pudieron calcular las cifras de ventas: {errorVentas}. Prueba de nuevo o limpia los
              filtros.
            </p>
          )}

          {tieneVentas && !errorVentas && (
            <>
              <div className="grid gap-4 sm:grid-cols-3 md:col-span-4">
                <div className="flex flex-col items-center justify-center rounded-xl border-2 border-gray-200 bg-gray-50 p-4 text-center">
                  <h3 className="text-xs font-medium text-gray-700">Utilidad neta del período</h3>
                  {errorUtilidad ? (
                    <p className="mt-2 text-sm font-medium text-red-700">No se pudo calcular: {errorUtilidad}</p>
                  ) : (
                    <>
                      <p className="mt-2 text-4xl font-semibold tabular-nums text-gray-900 sm:text-5xl">
                        {formatoMonedaCorta(utilidadNetaActual)}
                      </p>
                      {hayComparacion && (
                        <div className="mt-2">
                          <VariacionBadge actual={utilidadNetaActual} anterior={utilidadNetaAnterior} />
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className="flex flex-col items-center justify-center rounded-xl border-2 border-gray-200 bg-gray-50 p-4 text-center">
                  <h3 className="text-xs font-medium text-gray-700">Ticket medio</h3>
                  {errorResumen ? (
                    <p className="mt-2 text-sm font-medium text-red-700">No se pudo calcular: {errorResumen}</p>
                  ) : (
                    <>
                      <p className="mt-2 text-4xl font-semibold tabular-nums text-gray-900 sm:text-5xl">
                        {formatoMonedaCorta(ticketMedio)}
                      </p>
                      {hayComparacion && (
                        <div className="mt-2">
                          <VariacionBadge actual={ticketMedio} anterior={ticketMedioAnterior} />
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className="flex flex-col items-center justify-center rounded-xl border-2 border-gray-200 bg-gray-50 p-4 text-center">
                  <h3 className="text-xs font-medium text-gray-700">
                    Promedio de productos vendidos por día
                  </h3>
                  {errorResumen ? (
                    <p className="mt-2 text-sm font-medium text-red-700">No se pudo calcular: {errorResumen}</p>
                  ) : (
                    <>
                      <p className="mt-2 text-4xl font-semibold tabular-nums text-gray-900 sm:text-5xl">
                        {promedioProductosPorDia.toLocaleString("es-CO", { maximumFractionDigits: 1 })}
                      </p>
                      {hayComparacion && (
                        <div className="mt-2">
                          <VariacionBadge
                            actual={promedioProductosPorDia}
                            anterior={promedioProductosPorDiaAnterior}
                            formato="numero"
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-2">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-medium text-gray-700">Ventas por día</h3>
                  {hayComparacion && <VariacionBadge actual={totalVentasActual} anterior={totalVentasAnterior} />}
                </div>
                {puntosVentasPorDia.length === 0 ? (
                  <p className="text-sm text-gray-400">Aún no hay ventas registradas.</p>
                ) : (
                  <GraficoLinea puntos={puntosVentasPorDia} compacto />
                )}
              </div>

              <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-2">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-medium text-gray-700">Ventas por día de la semana</h3>
                  {hayComparacion && <VariacionBadge actual={totalVentasActual} anterior={totalVentasAnterior} />}
                </div>
                {promedioGeneral > 0 ? (
                  <GraficoBarras datos={barrasDiaSemana} />
                ) : (
                  <p className="text-sm text-gray-400">Aún no hay ventas registradas.</p>
                )}
              </div>

              {/* Todo el ancho de la fila (4 columnas): con 3 quedaba un hueco vacío a la derecha. */}
              <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-medium text-gray-700">Ventas por hora del día</h3>
                  {hayComparacion && <VariacionBadge actual={totalVentasActual} anterior={totalVentasAnterior} />}
                </div>
                {errorHora ? (
                  <p className="text-sm font-medium text-red-700">No se pudo calcular: {errorHora}</p>
                ) : !hayVentas ? (
                  <p className="text-sm text-gray-400">Aún no hay ventas registradas.</p>
                ) : (
                  <GraficoBarras datos={barrasHora} />
                )}
              </div>

              {/* «Rendimiento» y «Festivos vs. días normales» van cada una en su propio apartado, de lado
                  a lado y debajo de la gráfica por hora (pedido de Andrés, 2026-12-23): en media fila o en
                  una sola columna no cabían y se cortaban a la derecha. */}
              <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-medium text-gray-700">
                    {mostrarPorAnio ? "Rendimiento por año" : "Rendimiento por mes"}
                  </h3>
                  {hayComparacion && <VariacionBadge actual={totalVentasActual} anterior={totalVentasAnterior} />}
                </div>
                {(mostrarPorAnio ? barrasRendimientoAnio : barrasRendimientoMes).length === 0 ? (
                  <p className="text-sm text-gray-400">Aún no hay datos suficientes.</p>
                ) : (
                  <GraficoBarrasAgrupadas
                    datos={mostrarPorAnio ? barrasRendimientoAnio : barrasRendimientoMes}
                    leyendaA="Ventas"
                    leyendaB="Utilidad"
                  />
                )}
              </div>

              {atiendeFestivos && (
                <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-medium text-gray-700">Festivos vs. días normales</h3>
                    {hayComparacion && <VariacionBadge actual={totalVentasActual} anterior={totalVentasAnterior} />}
                  </div>
                  {promedioFestivo === null && promedioNoFestivo === null ? (
                    <p className="text-sm text-gray-400">Aún no hay ventas registradas.</p>
                  ) : (
                    <GraficoBarrasAgrupadas datos={barrasAgrupadasFestivos} leyendaA="Normal" leyendaB="Festivo" />
                  )}
                </div>
              )}
            </>
          )}

          {tieneInventario && !errorVentas && (
            <>
              <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-2">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-medium text-gray-700">Categorías con más ventas</h3>
                  {hayComparacion && (
                    <VariacionBadge actual={categoriaIngresosActual} anterior={ingresosAnteriorProductos} />
                  )}
                </div>
                {barrasCategoria.length === 0 ? (
                  <p className="text-sm text-gray-400">Aún no hay ventas registradas.</p>
                ) : (
                  <GraficoBarrasHorizontal datos={barrasCategoria} />
                )}
              </div>

              <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-2">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-medium text-gray-700">Productos con más ventas</h3>
                  {hayComparacion && (
                    <VariacionBadge actual={ingresosProductosActual} anterior={ingresosAnteriorProductos} />
                  )}
                </div>
                {barrasProductoVentas.length === 0 ? (
                  <p className="text-sm text-gray-400">Aún no hay ventas registradas.</p>
                ) : (
                  <GraficoBarrasHorizontal datos={barrasProductoVentas} />
                )}
              </div>

              <div className="rounded-xl border-2 border-gray-200 p-4 md:col-span-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-medium text-gray-700">Margen por producto</h3>
                  {hayComparacion && <VariacionBadge actual={margenActual} anterior={utilidadAnteriorTotal} />}
                </div>
                {barrasMargen.length === 0 ? (
                  <p className="text-sm text-gray-400">Aún no hay ventas registradas.</p>
                ) : (
                  <GraficoBarrasHorizontal datos={barrasMargen} />
                )}
              </div>
            </>
          )}

          {tieneCrmVentas && <SeccionCrmVentas empresaId={empresaId} rango={rango} />}

          {tieneNomina && <SeccionNomina empresaId={empresaId} rango={rango} />}
        </div>
      )}
    </div>
  );
}

export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<{
    periodo?: string;
    desde?: string;
    hasta?: string;
    dia_semana?: string;
    producto?: string;
    categoria?: string;
    hora?: string;
  }>;
}) {
  await requerirModulo("insights");
  const params = await searchParams;
  return (
    <Suspense fallback={<p className="text-sm text-gray-400">Cargando…</p>}>
      <ContenidoInsights searchParams={params} />
    </Suspense>
  );
}

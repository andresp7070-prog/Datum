// Lecturas de las cifras de VENTAS del Panel de control. Todo se suma en la base de datos
// (funciones panel_ventas(), panel_ventas_por_hora() y panel_resumen_ventas(); ver
// migraciones/2026-12-23-panel-cifras-en-sql.sql) y aquí solo se leen ya sumadas: Supabase corta en
// 1.000 filas por consulta SIN avisar, y bajar todas las líneas de venta para sumarlas en la pantalla
// daba cifras cortadas apenas había más de 1.000.
//
// Dos caminos, igual que antes (cada uno conserva su significado):
// - SIN ningún filtro: las vistas de siempre (utilidad neta mensual con gastos, etc.), leídas con
//   `leerTodas` para que ninguna se corte, más la gráfica por hora desde la base de datos.
// - CON algún filtro (período, día de la semana, producto, categoría, hora o punto de venta):
//   `panel_ventas()`, que suma las líneas de venta ya filtradas y devuelve solo lo que se dibuja.
import type { SupabaseClient } from "@supabase/supabase-js";
import { leerTodas } from "@/lib/leer-todas";
import type { RangoFechas } from "@/lib/periodos";

export type FilaVentaDia = {
  dia: string;
  dia_semana: string;
  es_festivo: boolean;
  numero_ventas: number;
  total_vendido: number;
};

export type FilaProducto = {
  item_id: string;
  nombre: string;
  ingresos: number;
  utilidad: number;
  margen_porcentaje: number;
};

export type FilaMes = {
  mes: string;
  ingresos_por_ventas: number;
  utilidad_neta: number;
};

export type FilaCategoria = {
  categoria: string | null;
  ingresos: number;
};

// Lo que la página dibuja, ya sumado, venga de donde venga.
export type DatosVentas = {
  ventasPorDia: FilaVentaDia[];
  porMes: FilaMes[];
  // 24 valores (hora 0 a 23, hora de Colombia): lo vendido en cada hora.
  porHora: number[];
  // Hay al menos una venta (para decir «Aún no hay ventas registradas» en la gráfica por hora).
  hayVentas: boolean;
  // Sin filtros, la gráfica por hora se lee aparte de las demás: si esa lectura falla, solo esa gráfica
  // lo avisa (las demás siguen). Con filtros todo sale de una sola función, y si falla, falla todo.
  errorHora: string | null;
  // Los 10 productos con más ventas, los 10 con mejor margen y las 10 categorías con más ventas.
  topVentas: FilaProducto[];
  topMargen: FilaProducto[];
  topCategorias: FilaCategoria[];
  // Suma de lo vendido de TODOS los productos / categorías del catálogo en el período.
  ingresosProductos: number;
  ingresosCategorias: number;
  totalVentasActual: number;
  totalVentasAnterior: number;
  // Margen (ventas menos costo, sin gastos) del período anterior, para la comparación de «Margen por
  // producto». La tarjeta «Utilidad neta del período» NO sale de aquí: ver utilidadNetaPeriodo() abajo.
  utilidadAnteriorTotal: number;
  ingresosAnteriorProductos: number;
};

// Para cuando no hace falta leer nada (la empresa no tiene Ventas ni Inventario) o no se pudo leer.
export const DATOS_VENTAS_VACIOS: DatosVentas = {
  ventasPorDia: [],
  porMes: [],
  porHora: Array.from({ length: 24 }, () => 0),
  hayVentas: false,
  errorHora: null,
  topVentas: [],
  topMargen: [],
  topCategorias: [],
  ingresosProductos: 0,
  ingresosCategorias: 0,
  totalVentasActual: 0,
  totalVentasAnterior: 0,
  utilidadAnteriorTotal: 0,
  ingresosAnteriorProductos: 0,
};

export type Resultado<T> = { data: T; error: null } | { data: null; error: string };

export type ResumenVentas = { ticketMedio: number; promedioProductosPorDia: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UUID_NULO = "00000000-0000-0000-0000-000000000000";

// Un producto que no es un identificador válido (dirección escrita a mano) no encuentra nada, igual
// que antes, en vez de hacer fallar toda la consulta.
export function uuidONulo(valor: string): string | null {
  if (!valor) return null;
  return UUID.test(valor) ? valor : UUID_NULO;
}

const num = (valor: unknown) => Number(valor ?? 0);

// ---------------------------------------------------------------------------
// Sin ningún filtro
// ---------------------------------------------------------------------------

export async function ventasSinFiltros(
  supabase: SupabaseClient,
  empresaId: string,
): Promise<Resultado<DatosVentas>> {
  const [dias, meses, productos, categorias, horas] = await Promise.all([
    leerTodas<FilaVentaDia>((desde, hasta) =>
      supabase
        .from("vista_ventas_por_dia")
        .select("dia, dia_semana, es_festivo, numero_ventas, total_vendido")
        .eq("empresa_id", empresaId)
        .order("dia")
        .range(desde, hasta),
    ),
    // Una fila por mes Y por punto de venta: más abajo se juntan por mes.
    leerTodas<FilaMes>((desde, hasta) =>
      supabase
        .from("vista_estado_resultados")
        .select("mes, ingresos_por_ventas, utilidad_neta")
        .eq("empresa_id", empresaId)
        .order("mes")
        .order("punto_venta_id", { nullsFirst: true })
        .range(desde, hasta),
    ),
    leerTodas<FilaProducto>((desde, hasta) =>
      supabase
        .from("vista_utilidad_por_producto")
        .select("item_id, nombre, ingresos, utilidad, margen_porcentaje")
        .eq("empresa_id", empresaId)
        .order("item_id")
        .range(desde, hasta),
    ),
    supabase.from("vista_utilidad_por_categoria").select("categoria, ingresos").eq("empresa_id", empresaId),
    supabase.rpc("panel_ventas_por_hora", { p_empresa_id: empresaId }),
  ]);

  if (dias.error) return { data: null, error: dias.error };
  if (meses.error) return { data: null, error: meses.error };
  if (productos.error) return { data: null, error: productos.error };
  if (dias.excedido || meses.excedido || productos.excedido) {
    return { data: null, error: "hay demasiados datos para calcularlo sin filtro; prueba con un período" };
  }
  if (categorias.error) return { data: null, error: categorias.error.message };

  const ventasPorDia = dias.data.map((d) => ({ ...d, total_vendido: num(d.total_vendido), numero_ventas: num(d.numero_ventas) }));

  // Una barra por mes: si el negocio tiene varios puntos de venta la vista trae una fila por punto, y
  // sin juntarlas el mismo mes salía repetido en «Rendimiento por mes».
  const porMesMapa = new Map<string, FilaMes>();
  for (const fila of meses.data) {
    const clave = String(fila.mes).slice(0, 10);
    const previo = porMesMapa.get(clave);
    if (previo) {
      previo.ingresos_por_ventas += num(fila.ingresos_por_ventas);
      previo.utilidad_neta += num(fila.utilidad_neta);
    } else {
      porMesMapa.set(clave, {
        mes: fila.mes,
        ingresos_por_ventas: num(fila.ingresos_por_ventas),
        utilidad_neta: num(fila.utilidad_neta),
      });
    }
  }
  const porMes = Array.from(porMesMapa.values());

  const porProducto = productos.data.map((p) => ({
    ...p,
    ingresos: num(p.ingresos),
    utilidad: num(p.utilidad),
    margen_porcentaje: num(p.margen_porcentaje),
  }));
  const porCategoria = ((categorias.data ?? []) as FilaCategoria[]).map((c) => ({
    categoria: c.categoria,
    ingresos: num(c.ingresos),
  }));

  const porHora = Array.from({ length: 24 }, () => 0);
  for (const fila of (horas.error ? [] : (horas.data ?? [])) as { hora: number; total: number | string }[]) {
    if (fila.hora >= 0 && fila.hora <= 23) porHora[fila.hora] += num(fila.total);
  }

  return {
    data: {
      ventasPorDia,
      porMes,
      porHora,
      // Si la gráfica por hora no se pudo leer, «hay ventas» se deduce de las ventas por día.
      hayVentas: horas.error ? ventasPorDia.length > 0 : ((horas.data ?? []) as unknown[]).length > 0,
      errorHora: horas.error ? horas.error.message : null,
      topVentas: [...porProducto].filter((p) => p.ingresos > 0).sort((a, b) => b.ingresos - a.ingresos).slice(0, 10),
      topMargen: [...porProducto]
        .filter((p) => p.ingresos > 0)
        .sort((a, b) => b.margen_porcentaje - a.margen_porcentaje)
        .slice(0, 10),
      topCategorias: [...porCategoria].filter((c) => c.ingresos > 0).sort((a, b) => b.ingresos - a.ingresos).slice(0, 10),
      ingresosProductos: porProducto.reduce((s, p) => s + p.ingresos, 0),
      ingresosCategorias: porCategoria.reduce((s, c) => s + c.ingresos, 0),
      totalVentasActual: porHora.reduce((s, v) => s + v, 0),
      totalVentasAnterior: 0,
      utilidadAnteriorTotal: 0,
      ingresosAnteriorProductos: 0,
    },
    error: null,
  };
}

// ---------------------------------------------------------------------------
// Con algún filtro
// ---------------------------------------------------------------------------

export type FiltrosVentas = {
  rango: RangoFechas | null;
  diaSemana: string;
  producto: string;
  categoria: string;
  hora: string;
  puntoVentaId: string | null;
};

type JsonProducto = { item_id: string; nombre: string | null; ingresos: number; utilidad: number; margen: number };

const aFilaProducto = (p: JsonProducto): FilaProducto => ({
  item_id: p.item_id,
  nombre: p.nombre ?? "Sin nombre",
  ingresos: num(p.ingresos),
  utilidad: num(p.utilidad),
  margen_porcentaje: num(p.margen),
});

export async function ventasConFiltros(
  supabase: SupabaseClient,
  empresaId: string,
  filtros: FiltrosVentas,
): Promise<Resultado<DatosVentas>> {
  const { rango } = filtros;
  const hora = filtros.hora === "" ? null : /^\d{1,2}$/.test(filtros.hora) ? Number(filtros.hora) : -1;

  const { data, error } = await supabase.rpc("panel_ventas", {
    p_empresa_id: empresaId,
    p_desde: rango?.desde ?? null,
    p_hasta: rango?.hasta ?? null,
    p_desde_anterior: rango?.desdeAnterior ?? null,
    p_hasta_anterior: rango?.hastaAnterior ?? null,
    p_dia_semana: filtros.diaSemana || null,
    p_item_id: uuidONulo(filtros.producto),
    p_categoria: filtros.categoria || null,
    p_hora: hora,
    p_punto_venta_id: filtros.puntoVentaId || null,
  });
  if (error) return { data: null, error: error.message };
  if (!data) return { data: null, error: "la base de datos no devolvió nada" };

  const d = data as {
    por_dia: { dia: string; dia_semana: string; es_festivo: boolean; total: number }[];
    por_mes: { mes: string; ingresos: number; utilidad: number }[];
    por_hora: number[];
    top_ventas: JsonProducto[];
    top_margen: JsonProducto[];
    top_categorias: { categoria: string; ingresos: number }[];
    actual: { ingresos: number; utilidad: number; ingresos_productos: number; utilidad_productos: number };
    anterior: { ingresos: number; utilidad: number; ingresos_productos: number; utilidad_productos: number };
  };

  return {
    data: {
      ventasPorDia: d.por_dia.map((f) => ({
        dia: f.dia,
        dia_semana: f.dia_semana,
        es_festivo: f.es_festivo,
        numero_ventas: 0,
        total_vendido: num(f.total),
      })),
      porMes: d.por_mes.map((m) => ({
        mes: m.mes,
        ingresos_por_ventas: num(m.ingresos),
        utilidad_neta: num(m.utilidad),
      })),
      porHora: d.por_hora.map(num),
      hayVentas: d.por_dia.length > 0,
      errorHora: null,
      topVentas: d.top_ventas.map(aFilaProducto),
      topMargen: d.top_margen.map(aFilaProducto),
      topCategorias: d.top_categorias.map((c) => ({ categoria: c.categoria, ingresos: num(c.ingresos) })),
      ingresosProductos: num(d.actual.ingresos_productos),
      ingresosCategorias: num(d.actual.ingresos_productos),
      totalVentasActual: num(d.actual.ingresos),
      totalVentasAnterior: num(d.anterior.ingresos),
      utilidadAnteriorTotal: num(d.anterior.utilidad_productos),
      ingresosAnteriorProductos: num(d.anterior.ingresos_productos),
    },
    error: null,
  };
}

// ---------------------------------------------------------------------------
// Utilidad neta del período (la tarjeta «Utilidad neta del período» y, mientras solo haya filtros de
// fecha o de punto de venta, las barras de utilidad de «Rendimiento por mes»)
// ---------------------------------------------------------------------------

export type FilaUtilidadMes = { mes: string; ventas: number; utilidad: number };
export type UtilidadNeta = { total: number; porMes: FilaUtilidadMes[] };

// La utilidad NETA de un rango de días —ventas menos el costo de lo vendido, más otros ingresos, menos
// los gastos—, la misma cuenta de Estado de P y G y del Resumen (función panel_utilidad_neta(); ver
// migraciones/2026-12-23-panel-utilidad-neta.sql). Decidido por Andrés el 2026-12-23: la tarjeta es
// SIEMPRE esta cifra, sin importar los filtros de día de la semana, producto, categoría u hora (los gastos
// no se pueden repartir por ellos). desde/hasta en null = todo el tiempo; puntoVentaId en null = todos
// los puntos de venta.
export async function utilidadNetaPeriodo(
  supabase: SupabaseClient,
  empresaId: string,
  desde: string | null,
  hasta: string | null,
  puntoVentaId: string | null,
): Promise<Resultado<UtilidadNeta>> {
  const { data, error } = await supabase.rpc("panel_utilidad_neta", {
    p_empresa_id: empresaId,
    p_desde: desde,
    p_hasta: hasta,
    p_punto_venta_id: puntoVentaId || null,
  });
  if (error) return { data: null, error: error.message };

  const porMes = ((data ?? []) as { mes: string; ventas: number | string; utilidad: number | string }[]).map((f) => ({
    mes: String(f.mes).slice(0, 10),
    ventas: num(f.ventas),
    utilidad: num(f.utilidad),
  }));
  return { data: { total: porMes.reduce((s, f) => s + f.utilidad, 0), porMes }, error: null };
}

// ---------------------------------------------------------------------------
// Ticket medio y promedio de productos por día (con o sin filtro de fechas)
// ---------------------------------------------------------------------------

export async function resumenDeVentas(
  supabase: SupabaseClient,
  empresaId: string,
  desde: string | null,
  hasta: string | null,
): Promise<Resultado<ResumenVentas>> {
  const { data, error } = await supabase.rpc("panel_resumen_ventas", {
    p_empresa_id: empresaId,
    p_desde: desde,
    p_hasta: hasta,
  });
  if (error) return { data: null, error: error.message };

  const fila = ((data ?? []) as { ventas: number; vendido: number; unidades: number; dias: number }[])[0];
  const ventas = num(fila?.ventas);
  const dias = num(fila?.dias);
  return {
    data: {
      ticketMedio: ventas > 0 ? num(fila.vendido) / ventas : 0,
      promedioProductosPorDia: dias > 0 ? num(fila.unidades) / dias : 0,
    },
    error: null,
  };
}

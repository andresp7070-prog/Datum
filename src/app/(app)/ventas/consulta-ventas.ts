import { ahoraFecha, inicioDelDia, sumarDias } from "@/lib/fecha";

// Cuántas ventas se muestran por página en el Historial.
export const VENTAS_POR_PAGINA = 100;

export const etiquetaMetodoPago: Record<string, string> = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
  nequi: "Nequi",
  daviplata: "Daviplata",
  bre_b: "Bre-B",
  otro: "Otro",
};

// Qué ventas muestra el Historial (y descarga el CSV):
// - "ultimo_mes": sin ningún filtro puesto — desde hace 30 días hasta hoy, sin
//   tope arriba (igual que siempre).
// - "rango": las ventas de un día a otro, ambos incluidos, en días de Colombia.
// - "todo": todas las ventas, sin importar la fecha.
export type FiltroVentas =
  | { modo: "ultimo_mes"; desde: string; hasta: null }
  | { modo: "rango"; desde: string; hasta: string }
  | { modo: "todo"; desde: null; hasta: null };

const FORMATO_DIA = /^\d{4}-\d{2}-\d{2}$/;

// "2026-02-31" cumple el formato pero ese día no existe — se descarta igual
// que un texto cualquiera, en vez de dejar que se convierta en otra fecha.
function esDiaReal(valor: string | null | undefined): valor is string {
  if (!valor || !FORMATO_DIA.test(valor)) return false;
  const [anio, mes, dia] = valor.split("-").map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia
  );
}

export function filtroDesdeParametros(
  params: { desde?: string | null; hasta?: string | null; todo?: string | null },
  hoy: string = ahoraFecha(),
): FiltroVentas {
  if (params.todo === "1") return { modo: "todo", desde: null, hasta: null };

  if (esDiaReal(params.desde) && esDiaReal(params.hasta)) {
    // Si alguien escribe las fechas al revés, se ordenan en vez de mostrar una lista vacía.
    return params.desde <= params.hasta
      ? { modo: "rango", desde: params.desde, hasta: params.hasta }
      : { modo: "rango", desde: params.hasta, hasta: params.desde };
  }

  return { modo: "ultimo_mes", desde: sumarDias(hoy, -30), hasta: null };
}

// Los límites ya como instantes de Colombia (con -05:00 explícito), listos para
// `.gte("fecha", desdeInstante)` y `.lt("fecha", hastaExclusivo)` — ver
// "Fechas y horas" en CLAUDE.md. null = sin límite de ese lado.
export function limitesDelFiltro(filtro: FiltroVentas) {
  return {
    desdeInstante: filtro.desde ? inicioDelDia(filtro.desde) : null,
    hastaExclusivo: filtro.hasta ? inicioDelDia(sumarDias(filtro.hasta, 1)) : null,
  };
}

// Los parámetros de la URL que describen el filtro, para los enlaces de
// página y para el botón de descargar el CSV. Sin filtro puesto, ninguno.
export function parametrosDelFiltro(filtro: FiltroVentas): URLSearchParams {
  const params = new URLSearchParams();
  if (filtro.modo === "todo") params.set("todo", "1");
  if (filtro.modo === "rango") {
    params.set("desde", filtro.desde);
    params.set("hasta", filtro.hasta);
  }
  return params;
}

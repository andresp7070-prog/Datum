import {
  ahoraFecha,
  diasEntre,
  primerDiaDelAnio,
  primerDiaDelMes,
  sumarDias,
  ultimoDiaDelAnio,
  ultimoDiaDelMes,
} from "./fecha";

export type Periodo =
  | "todo"
  | "7d"
  | "15d"
  | "30d"
  | "este_mes"
  | "mes_anterior"
  | "este_anio"
  | "personalizado";

export type RangoFechas = {
  desde: string; // yyyy-mm-dd, inclusive
  hasta: string; // yyyy-mm-dd, inclusive
  desdeAnterior: string;
  hastaAnterior: string;
  etiqueta: string;
};

// Calcula el rango del período elegido y, de una vez, el rango del período
// inmediatamente anterior (misma duración) para poder comparar variación.
// "Hoy" es el de Colombia, no el del servidor (UTC).
export function calcularRango(
  periodo: Periodo,
  desdeParam?: string,
  hastaParam?: string,
): RangoFechas | null {
  if (periodo === "todo") return null;

  const hoyStr = ahoraFecha();

  if (periodo === "personalizado") {
    if (!desdeParam || !hastaParam) return null;
    const dias = diasEntre(desdeParam, hastaParam);
    return {
      desde: desdeParam,
      hasta: hastaParam,
      desdeAnterior: sumarDias(desdeParam, -dias),
      hastaAnterior: sumarDias(desdeParam, -1),
      etiqueta: `${desdeParam} a ${hastaParam}`,
    };
  }

  if (periodo === "7d" || periodo === "15d" || periodo === "30d") {
    const dias = periodo === "7d" ? 7 : periodo === "15d" ? 15 : 30;
    const desde = sumarDias(hoyStr, -(dias - 1));
    return {
      desde,
      hasta: hoyStr,
      desdeAnterior: sumarDias(desde, -dias),
      hastaAnterior: sumarDias(desde, -1),
      etiqueta: `Últimos ${dias} días`,
    };
  }

  if (periodo === "este_mes") {
    const desde = primerDiaDelMes(hoyStr);
    return {
      desde,
      hasta: hoyStr,
      desdeAnterior: primerDiaDelMes(hoyStr, -1),
      hastaAnterior: sumarDias(desde, -1),
      etiqueta: "Este mes",
    };
  }

  if (periodo === "mes_anterior") {
    const desde = primerDiaDelMes(hoyStr, -1);
    return {
      desde,
      hasta: ultimoDiaDelMes(hoyStr, -1),
      desdeAnterior: primerDiaDelMes(hoyStr, -2),
      hastaAnterior: sumarDias(desde, -1),
      etiqueta: "Mes anterior",
    };
  }

  if (periodo === "este_anio") {
    return {
      desde: primerDiaDelAnio(hoyStr),
      hasta: hoyStr,
      desdeAnterior: primerDiaDelAnio(hoyStr, -1),
      hastaAnterior: ultimoDiaDelAnio(hoyStr, -1),
      etiqueta: "Este año",
    };
  }

  return null;
}

// Variación porcentual entre dos totales — null si no hay con qué comparar.
export function variacionPorcentual(actual: number, anterior: number): number | null {
  if (anterior === 0) return actual === 0 ? 0 : null;
  return ((actual - anterior) / Math.abs(anterior)) * 100;
}

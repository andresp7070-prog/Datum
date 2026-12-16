// Toda fecha y hora del producto se piensa en hora de Colombia (America/Bogota,
// UTC-5 fijo, sin horario de verano) — nunca en la zona del dispositivo ni del
// servidor (Vercel corre en UTC, 5 horas adelante). Bug real: entre las 7 p. m.
// y la medianoche de Colombia, "hoy" en UTC ya es mañana, y un reporte, una
// promoción vigente o una fecha prellenada caían un día corrido.
//
// Un "día" siempre viaja como texto "YYYY-MM-DD" (nunca como Date) y se opera
// con aritmética de calendario pura; un instante (timestamptz) solo se vuelve
// día pasando por diaDeColombia().

const ZONA = "America/Bogota";
const OFFSET = "-05:00";

export function ahoraFecha(ahora: Date = new Date()) {
  return ahora.toLocaleDateString("en-CA", { timeZone: ZONA });
}

export function ahoraHora(ahora: Date = new Date()) {
  return ahora.toLocaleTimeString("en-GB", {
    timeZone: ZONA,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

// El día de Colombia ("YYYY-MM-DD") en que cae un instante guardado.
export function diaDeColombia(instante: Date | string) {
  return new Date(instante).toLocaleDateString("en-CA", { timeZone: ZONA });
}

function partes(dia: string) {
  const [anio, mes, diaMes] = dia.split("-").map(Number);
  return { anio, mes, diaMes };
}

function aTexto(fecha: Date) {
  return fecha.toISOString().slice(0, 10);
}

export function sumarDias(dia: string, dias: number) {
  const { anio, mes, diaMes } = partes(dia);
  return aTexto(new Date(Date.UTC(anio, mes - 1, diaMes + dias)));
}

// Primer día del mes de `dia`, corrido `mesesDespues` meses (negativo = atrás).
export function primerDiaDelMes(dia: string, mesesDespues = 0) {
  const { anio, mes } = partes(dia);
  return aTexto(new Date(Date.UTC(anio, mes - 1 + mesesDespues, 1)));
}

export function ultimoDiaDelMes(dia: string, mesesDespues = 0) {
  const { anio, mes } = partes(dia);
  return aTexto(new Date(Date.UTC(anio, mes + mesesDespues, 0)));
}

export function primerDiaDelAnio(dia: string, aniosDespues = 0) {
  return `${partes(dia).anio + aniosDespues}-01-01`;
}

export function ultimoDiaDelAnio(dia: string, aniosDespues = 0) {
  return `${partes(dia).anio + aniosDespues}-12-31`;
}

// Cuántos días faltan para llegar de `desde` a `hasta` (negativo si `hasta`
// ya pasó).
export function diferenciaEnDias(desde: string, hasta: string) {
  const a = partes(desde);
  const b = partes(hasta);
  return Math.round(
    (Date.UTC(b.anio, b.mes - 1, b.diaMes) - Date.UTC(a.anio, a.mes - 1, a.diaMes)) / 86400000,
  );
}

// Cuántos días hay de `desde` a `hasta`, contando los dos extremos.
export function diasEntre(desde: string, hasta: string) {
  return diferenciaEnDias(desde, hasta) + 1;
}

// Medianoche de Colombia de un día, como instante — para filtrar columnas
// timestamptz por rango de días: .gte(col, inicioDelDia(desde)) y
// .lt(col, inicioDelDia(sumarDias(hasta, 1))). Con el desfase explícito el
// resultado no depende de la zona horaria con que esté configurada la base de
// datos. Sin él, "2026-12-01T00:00:00" se leía como medianoche UTC, o sea las
// 7 p. m. del día anterior en Colombia.
export function inicioDelDia(dia: string) {
  return `${dia}T00:00:00${OFFSET}`;
}

// Fecha y hora de Colombia (día y hora que escribió la persona) como instante.
export function instanteDeColombia(dia: string, hora: string) {
  return new Date(`${dia}T${hora}:00${OFFSET}`);
}

// Lo que entrega un <input type="datetime-local"> ("2026-12-20T14:00"): la hora
// que la persona eligió, sin zona. Se toma como hora de Colombia — si se
// pasara directo a new Date() en el servidor (UTC), el evento quedaría 5 horas
// antes de lo elegido.
export function instanteDesdeDatetimeLocal(valor: string) {
  const [dia, hora = ""] = valor.split("T");
  return instanteDeColombia(dia, hora.slice(0, 5));
}

// Formatos para mostrar un instante guardado, siempre en hora de Colombia.
export function formatoFechaHora(instante: Date | string, opciones?: Intl.DateTimeFormatOptions) {
  return new Date(instante).toLocaleString("es-CO", { timeZone: ZONA, ...opciones });
}

export function formatoFecha(instante: Date | string, opciones?: Intl.DateTimeFormatOptions) {
  return new Date(instante).toLocaleDateString("es-CO", { timeZone: ZONA, ...opciones });
}

// "2026-12-31" -> "31/12/2026". Para columnas tipo date (sin hora), que no
// pasan por Date a propósito: una fecha sin hora se lee como medianoche UTC y,
// según dónde corra el código, puede mostrar el día anterior.
export function formatoDiaCorto(dia: string) {
  const [anio, mes, diaMes] = dia.split("-");
  return anio && mes && diaMes ? `${diaMes}/${mes}/${anio}` : dia;
}

// "2026-12-31" con el formato que se pida (ej. { day: "numeric", month: "short",
// year: "numeric" }) — también sin pasar por la zona del dispositivo.
export function formatoDia(dia: string, opciones: Intl.DateTimeFormatOptions) {
  const { anio, mes, diaMes } = partes(dia);
  return new Date(Date.UTC(anio, mes - 1, diaMes)).toLocaleDateString("es-CO", {
    ...opciones,
    timeZone: "UTC",
  });
}

// Etiqueta de un mes a partir de una marca de tiempo de "inicio de mes" que
// devuelve la base de datos (ej. "2026-05-01T00:00:00+00:00"): se lee el mes
// escrito en el texto, sin convertirlo a ninguna zona horaria, para que no
// se corra al mes anterior.
export function formatoMes(marca: string, opciones: Intl.DateTimeFormatOptions) {
  return formatoDia(marca.slice(0, 7) + "-01", opciones);
}

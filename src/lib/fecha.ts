// Ancladas a la hora de Colombia explícitamente (America/Bogota, UTC-5 fijo,
// sin horario de verano) — nunca a la zona horaria del dispositivo o
// servidor. Bug real (2026-12-15): antes usaban new Date().getFullYear()/
// getHours()/etc., que leen la hora LOCAL de donde corra el código — en un
// dispositivo o ambiente en UTC (5 horas adelante de Bogotá), cualquier
// pantalla que prellena "hoy" con esto quedaba con la fecha de MAÑANA entre
// las 7pm y la medianoche hora Colombia.
export function ahoraFecha() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
}

export function ahoraHora() {
  return new Date().toLocaleTimeString("en-GB", {
    timeZone: "America/Bogota",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

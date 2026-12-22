// Formatear dinero con `valor.toLocaleString("es-CO", { style: "currency", ... })` arma un
// formateador de Intl nuevo en CADA llamada (~20 µs). En una lista de cientos de filas (Ventas,
// Devoluciones, la ficha de un cliente, las gráficas del Panel de control) eso suma decenas de
// milisegundos por pantalla. Un formateador creado una sola vez da exactamente el mismo texto
// (`toLocaleString` se define como `new Intl.NumberFormat(locale, opciones).format(valor)`).
const PESOS = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP" });
const PESOS_COMPACTO = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  notation: "compact",
  maximumFractionDigits: 1,
});

// "$ 1.234.567" — igual que valor.toLocaleString("es-CO", { style: "currency", currency: "COP" }).
export function formatoPesos(valor: number): string {
  return PESOS.format(valor);
}

// "$ 1,2 M" — igual que con notation: "compact" y maximumFractionDigits: 1 (gráficas del Panel de control).
export function formatoPesosCompacto(valor: number): string {
  return PESOS_COMPACTO.format(valor);
}

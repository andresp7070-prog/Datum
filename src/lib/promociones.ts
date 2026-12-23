// Qué promoción se usó en una venta y cómo nombrarla. Lo comparten el Historial de ventas (la
// etiqueta junto al cliente), el CSV de ese Historial y la lista de Promociones.
//
// Una venta no guarda la promoción en su encabezado sino en cada una de sus líneas
// (`ventas_items.promocion_id` y `descuento_aplicado`). Y Agregar venta
// (`ventas/nueva/nueva-venta-form.tsx`) marca las líneas así:
//   · descuento % o fijo → la línea del producto (con el precio ya rebajado);
//   · 2x1                → solo la unidad regalada (precio 0); lo pagado queda como línea normal;
//   · «lleve X gratis» y fidelidad → solo el regalo (precio 0).
// Por eso «la venta usó una promoción» significa «alguna de sus líneas trae `promocion_id`», y lo
// que esa promoción descontó en la venta es la suma del `descuento_aplicado` de esas líneas.
// Si cambia cómo se marcan las líneas, hay que revisar este archivo y `panel_promociones()`
// (schema.sql), que repite esas reglas en SQL.
import { formatoPesos } from "@/lib/formato";

export const etiquetaTipoPromocion: Record<string, string> = {
  descuento_porcentaje: "Descuento %",
  descuento_fijo: "Descuento fijo",
  "2x1": "2x1",
  lleve_x_gratis: "Lleve X gratis",
  fidelidad: "Fidelidad",
};

// Lo que dice una promoción de sí misma en una etiqueta: «2x1», «20% de descuento»,
// «$ 5.000 de descuento», «Lleve X gratis», «Fidelidad». En los dos descuentos se muestra el
// valor (lo que Andrés pidió: «si es 2x1, x% de descuento, etc.»); si por algo no hay valor, se
// cae al nombre del tipo («Descuento %»).
export function descripcionDePromocion(tipo: string, valor: number | string | null): string {
  const numero = valor === null || valor === "" ? Number.NaN : Number(valor);
  if (Number.isFinite(numero)) {
    if (tipo === "descuento_porcentaje") {
      return `${numero.toLocaleString("es-CO", { maximumFractionDigits: 2 })}% de descuento`;
    }
    if (tipo === "descuento_fijo") return `${formatoPesos(numero)} de descuento`;
  }
  return etiquetaTipoPromocion[tipo] ?? tipo;
}

// Una línea de venta tal como la devuelve Supabase al pedir
// `ventas_items ( promocion_id, descuento_aplicado, promociones ( nombre, tipo_promocion, valor ) )`.
export type LineaConPromocion = {
  promocion_id: string | null;
  descuento_aplicado: number | string | null;
  promociones: {
    nombre: string;
    tipo_promocion: string;
    valor: number | string | null;
  } | null;
};

export type PromocionUsada = {
  id: string;
  nombre: string;
  // «2x1», «20% de descuento»… (ver descripcionDePromocion). Vacío si no se pudo leer la promoción.
  descripcion: string;
  // Lo que esta promoción descontó o regaló en ESTA venta (suma de sus líneas), en pesos.
  descuento: number;
};

// Las promociones distintas que usó una venta, ordenadas por nombre (las líneas de una venta no
// traen un orden garantizado, y la etiqueta no debe cambiar de lugar entre una carga y otra). Una
// promoción que marca varias líneas (o varias unidades) sale una sola vez, con el descuento
// sumado. Las líneas sin promoción se ignoran.
export function promocionesUsadasEnLaVenta(lineas: LineaConPromocion[]): PromocionUsada[] {
  const porId = new Map<string, PromocionUsada>();
  for (const linea of lineas) {
    if (!linea.promocion_id) continue;
    const descuento = Number(linea.descuento_aplicado ?? 0) || 0;
    const existente = porId.get(linea.promocion_id);
    if (existente) {
      existente.descuento += descuento;
      continue;
    }
    porId.set(linea.promocion_id, {
      id: linea.promocion_id,
      // Si la promoción no se puede leer (una regla de seguridad la oculta), la venta sigue
      // diciendo que usó una; solo falta el nombre.
      nombre: linea.promociones?.nombre ?? "Promoción no disponible",
      descripcion: linea.promociones
        ? descripcionDePromocion(linea.promociones.tipo_promocion, linea.promociones.valor)
        : "",
      descuento,
    });
  }
  const lista = [...porId.values()];
  for (const promocion of lista) promocion.descuento = Math.round(promocion.descuento * 100) / 100;
  return lista.sort(
    (a, b) => a.nombre.localeCompare(b.nombre, "es") || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

// «Martes de café · 2x1» — para la etiqueta de la pantalla.
export function textoDeEtiqueta(promocion: PromocionUsada): string {
  return promocion.descripcion ? `${promocion.nombre} · ${promocion.descripcion}` : promocion.nombre;
}

// «Martes de café (2x1)» — para una celda de CSV, como ya se escribe en Agregar venta. El formato de
// pesos separa el «$» del número con un espacio que no se parte al final de renglón (bueno en
// pantalla); en un archivo se cambia por un espacio normal, para que se pueda buscar y comparar.
export function textoParaCsv(promocion: PromocionUsada): string {
  const texto = promocion.descripcion
    ? `${promocion.nombre} (${promocion.descripcion})`
    : promocion.nombre;
  return texto.replace(/[\u00a0\u202f]/g, " ");
}

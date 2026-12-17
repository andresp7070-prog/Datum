// Reglas para que una misma venta no se devuelva dos veces (ver CLAUDE.md,
// "Devoluciones y garantías"). Son funciones puras, sin ninguna consulta: las
// usan el servidor (registrarDevolucion valida antes de guardar), el
// formulario de "Nueva devolución" (muestra lo que todavía se puede devolver)
// y el Historial de Ventas (pone la marca de devolución en cada venta).
//
// La regla: cada unidad de una venta se puede devolver (o reclamar por
// garantía) UNA sola vez. Cuentan las devoluciones pendientes y las aceptadas
// — una pendiente ya "reserva" esas unidades — y NO cuentan las rechazadas,
// porque esa devolución nunca ocurrió y se puede volver a registrar.

export type EstadoDevolucion = "pendiente" | "aceptada" | "rechazada";
export type TipoDevolucion = "devolucion" | "garantia";

// Una venta anulada con nota crédito ya devolvió todo su inventario al
// anularse (ver anular_venta() en schema.sql) — devolverla otra vez sumaría
// esas unidades dos veces. Lo comparten el servidor y el formulario.
export const MENSAJE_VENTA_ANULADA =
  "Esta venta está anulada (se canceló su factura con una nota crédito y su inventario ya se devolvió), así que no se puede devolver.";

// Lo contrario de lo anterior: una venta con una devolución o garantía
// pendiente o aceptada NO se puede anular con nota crédito, porque
// anular_venta() devuelve al inventario TODO lo vendido sin mirar lo que ya
// volvió por esa devolución — esas unidades se sumarían dos veces. Con la
// regla de arriba, las dos cosas se excluyen entre sí: o la venta tiene
// devoluciones, o está anulada, nunca las dos. Las rechazadas no cuentan
// (nunca movieron nada). Lo comparten la acción que anula (que es la que de
// verdad frena) y el Historial de Ventas (que no ofrece el botón).
export const MENSAJE_ANULACION_CON_DEVOLUCION =
  "Esta venta tiene una devolución o garantía pendiente o aceptada, así que no se puede anular con nota crédito: la anulación devolvería al inventario todo lo vendido y lo que ya volvió por la devolución se contaría dos veces. Si está pendiente y no procede, recházala primero en Ventas → Devoluciones.";

// Y el caso contrario por el otro lado: aceptar una devolución sobre una venta
// que ya se anuló (ej. una devolución que estaba pendiente cuando se anuló,
// de antes de existir el bloqueo de arriba). Rechazarla sí se puede: no mueve
// nada.
export const MENSAJE_ACEPTAR_EN_VENTA_ANULADA =
  "Esta venta ya está anulada (se canceló su factura con una nota crédito y su inventario ya se devolvió), así que no se puede aceptar esta devolución: sumaría esas unidades otra vez. Si no procede, recházala.";

// ¿Alguna de estas devoluciones impide anular la venta? Cualquiera que no esté
// rechazada (una desconocida también frena: ante la duda, no se anula).
export function impideAnularVenta(devoluciones: ReadonlyArray<{ estado: EstadoDevolucion }>): boolean {
  return devoluciones.some((d) => d.estado !== "rechazada");
}

type FilaConProducto = {
  item_id: string | null;
  nombre_libre: string | null;
  cantidad: number | string;
};

export type LineaVendida = FilaConProducto;

export type DevolucionDeVenta = {
  tipo: TipoDevolucion;
  estado: EstadoDevolucion;
  devoluciones_items: FilaConProducto[];
};

// Dos filas son "el mismo producto" si comparten el ítem del catálogo o, para
// una empresa sin Inventario, el mismo nombre escrito a mano. Una fila sin
// ninguno de los dos (ej. una devolución vieja, de antes de que se guardara el
// nombre) no se puede atribuir a ningún producto, y no cuenta para nada.
export function claveDeProducto(itemId: string | null, nombreLibre: string | null): string | null {
  if (itemId) return `item:${itemId}`;
  if (nombreLibre) return `nombre:${nombreLibre}`;
  return null;
}

// Las cantidades son numeric(12,2): se redondea a centavos para que sumas como
// 0.1 + 0.2 no dejen restos de punto flotante.
const redondear = (valor: number) => Math.round(valor * 100) / 100;

function sumarPorProducto(filas: FilaConProducto[]): Map<string, number> {
  const mapa = new Map<string, number>();
  for (const fila of filas) {
    const clave = claveDeProducto(fila.item_id, fila.nombre_libre);
    if (!clave) continue;
    mapa.set(clave, redondear((mapa.get(clave) ?? 0) + Number(fila.cantidad)));
  }
  return mapa;
}

export type ResumenDevoluciones = {
  vendido: Map<string, number>;
  devuelto: Map<string, number>;
  disponible: Map<string, number>;
  // Hay al menos una devolución pendiente o aceptada (no solo rechazadas).
  hayActivas: boolean;
  // No queda ninguna unidad por devolver — ya no se puede registrar otra.
  devueltaPorCompleto: boolean;
};

export function resumirDevoluciones(
  lineas: LineaVendida[],
  devoluciones: DevolucionDeVenta[],
): ResumenDevoluciones {
  const activas = devoluciones.filter((d) => d.estado !== "rechazada");

  const vendido = sumarPorProducto(lineas);
  const devuelto = sumarPorProducto(activas.flatMap((d) => d.devoluciones_items));

  const disponible = new Map<string, number>();
  for (const [clave, cantidad] of vendido) {
    disponible.set(clave, Math.max(0, redondear(cantidad - (devuelto.get(clave) ?? 0))));
  }

  // Una línea que no se puede identificar (sin ítem ni nombre) impide asegurar
  // que "ya se devolvió todo" — mejor dejar abierta la puerta que cerrarla mal.
  const hayLineaSinIdentificar = lineas.some((l) => !claveDeProducto(l.item_id, l.nombre_libre));
  const devueltaPorCompleto =
    vendido.size > 0 && !hayLineaSinIdentificar && [...disponible.values()].every((d) => d <= 0);

  return { vendido, devuelto, disponible, hayActivas: activas.length > 0, devueltaPorCompleto };
}

// Reparte lo que queda por devolver de cada producto entre las líneas de la
// venta que lo traen, en orden. Una venta con 2x1 trae dos líneas del mismo
// producto (una pagada y una gratis), y entre las dos no pueden pasar de lo
// que queda. Devuelve un número por línea, en el mismo orden.
export function disponiblePorLinea(lineas: LineaVendida[], resumen: ResumenDevoluciones): number[] {
  const restante = new Map(resumen.disponible);
  return lineas.map((linea) => {
    const clave = claveDeProducto(linea.item_id, linea.nombre_libre);
    // Sin forma de identificarla, se deja como antes (hasta lo vendido).
    if (!clave) return Number(linea.cantidad);
    const bolsa = restante.get(clave) ?? 0;
    const asignado = Math.min(Number(linea.cantidad), bolsa);
    restante.set(clave, redondear(bolsa - asignado));
    return asignado;
  });
}

export type PedidoDeDevolucion = {
  itemId: string | null;
  nombreLibre: string | null;
  cantidad: number;
};

// Revisa lo que se quiere devolver contra lo que de verdad se puede. Devuelve
// el mensaje de error (en español, para mostrarle directo a la persona) o null
// si todo está bien. "nombres" traduce la clave de un producto a su nombre.
export function validarPedidoDeDevolucion(
  pedidos: PedidoDeDevolucion[],
  resumen: ResumenDevoluciones,
  nombres: Map<string, string>,
): string | null {
  const pedidoPorProducto = new Map<string, number>();
  for (const pedido of pedidos) {
    const clave = claveDeProducto(pedido.itemId, pedido.nombreLibre);
    if (!clave) continue; // sin forma de identificarlo: se acepta como antes
    pedidoPorProducto.set(clave, redondear((pedidoPorProducto.get(clave) ?? 0) + pedido.cantidad));
  }

  for (const [clave, pedido] of pedidoPorProducto) {
    const nombre = nombres.get(clave) ?? "Un producto";
    const vendido = resumen.vendido.get(clave);
    if (vendido === undefined) {
      return `"${nombre}" no es un producto de esta venta.`;
    }
    const devuelto = resumen.devuelto.get(clave) ?? 0;
    const disponible = resumen.disponible.get(clave) ?? 0;
    if (disponible <= 0) {
      return `"${nombre}" ya se devolvió por completo en esta venta (vendidos ${vendido}, ya devueltos ${devuelto}).`;
    }
    if (pedido > disponible) {
      return `De "${nombre}" solo quedan ${disponible} por devolver en esta venta (vendidos ${vendido}, ya devueltos ${devuelto}) y estás intentando devolver ${pedido}.`;
    }
  }
  return null;
}

export type MarcaDevolucion = {
  texto: string;
  tono: EstadoDevolucion;
};

const NOMBRE_TIPO: Record<TipoDevolucion, string> = {
  devolucion: "Devolución",
  garantia: "Garantía",
};

const ETIQUETA_ESTADO: Record<EstadoDevolucion, string> = {
  pendiente: "pendiente",
  aceptada: "aceptada",
  rechazada: "rechazada",
};

// Qué marca(s) se le ponen a una venta en el Historial. Una por tipo
// (devolución / garantía) que tenga la venta, con el estado más importante de
// ese tipo: si alguna está pendiente, "pendiente" (es la que pide acción); si
// no, "aceptada"; y "rechazada" solo si todas lo fueron. Si la devolución no
// cubre toda la venta, se aclara con "parcial".
export function marcasDeDevolucion(
  devoluciones: DevolucionDeVenta[],
  resumen: ResumenDevoluciones,
): MarcaDevolucion[] {
  const marcas: MarcaDevolucion[] = [];
  for (const tipo of ["devolucion", "garantia"] as const) {
    const delTipo = devoluciones.filter((d) => d.tipo === tipo);
    if (delTipo.length === 0) continue;

    const estado: EstadoDevolucion = delTipo.some((d) => d.estado === "pendiente")
      ? "pendiente"
      : delTipo.some((d) => d.estado === "aceptada")
        ? "aceptada"
        : "rechazada";

    const esParcial = tipo === "devolucion" && estado !== "rechazada" && !resumen.devueltaPorCompleto;
    marcas.push({
      texto: `${NOMBRE_TIPO[tipo]} ${ETIQUETA_ESTADO[estado]}${esParcial ? " · parcial" : ""}`,
      tono: estado,
    });
  }
  return marcas;
}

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

// ---------------------------------------------------------------------------
// Nota crédito por una devolución (ver CLAUDE.md, "Devoluciones y garantías"):
// al aceptar una devolución de una venta con factura electrónica, Datum emite
// la nota crédito por lo que se devuelve. Esto calcula QUÉ se acredita: una
// línea por producto devuelto, con las unidades devueltas y lo que pagó el
// cliente por cada una.
//
// El precio es el promedio ponderado de las líneas de la venta donde aparece
// ese producto — el mismo que ya muestra la pantalla de Devoluciones como
// "Valor de lo devuelto" — porque un mismo producto puede venir en más de una
// línea (ej. un 2x1: una a precio completo y otra en $0) y devolver una unidad
// de ahí vale la mitad, no el precio completo.
// ---------------------------------------------------------------------------
export type LineaVentaConPrecio = {
  id: string;
  item_id: string | null;
  nombre_libre: string | null;
  cantidad: number | string;
  precio_unitario: number | string;
};

export type LineaDeNotaCredito = {
  // Una de las líneas de la venta donde aparece el producto (la primera) —
  // sirve de referencia del ítem en el documento, igual que en la factura.
  id: string;
  item_id: string | null;
  nombre_libre: string | null;
  cantidad: number;
  precio_unitario: number;
};

export function lineasDeNotaCredito(
  lineasVenta: LineaVentaConPrecio[],
  devueltos: LineaVendida[],
): { lineas: LineaDeNotaCredito[]; sinIdentificar: boolean } {
  const lineasPorProducto = new Map<string, LineaVentaConPrecio[]>();
  for (const linea of lineasVenta) {
    const clave = claveDeProducto(linea.item_id, linea.nombre_libre);
    if (!clave) continue;
    lineasPorProducto.set(clave, [...(lineasPorProducto.get(clave) ?? []), linea]);
  }

  // Algo devuelto que no se puede atribuir a un producto de la venta (sin ítem
  // ni nombre, o que ya no está en la venta): no se adivina su valor.
  let sinIdentificar = devueltos.some((fila) => !claveDeProducto(fila.item_id, fila.nombre_libre));

  const lineas: LineaDeNotaCredito[] = [];
  for (const [clave, cantidad] of sumarPorProducto(devueltos)) {
    const delProducto = lineasPorProducto.get(clave);
    if (!delProducto) {
      sinIdentificar = true;
      continue;
    }
    const unidades = delProducto.reduce((suma, linea) => suma + Number(linea.cantidad), 0);
    const pagado = delProducto.reduce(
      (suma, linea) => suma + Number(linea.cantidad) * Number(linea.precio_unitario),
      0,
    );
    const precio = unidades > 0 ? pagado / unidades : 0;
    // Lo que el cliente no pagó (un regalo, la unidad gratis de un 2x1) no se
    // acredita: no hay nada que devolverle ni que restar de la factura.
    if (!(precio > 0) || !(cantidad > 0)) continue;

    const primera = delProducto[0];
    lineas.push({
      id: primera.id,
      item_id: primera.item_id,
      nombre_libre: primera.nombre_libre,
      cantidad,
      precio_unitario: precio,
    });
  }
  return { lineas, sinIdentificar };
}

// ---------------------------------------------------------------------------
// Cuánto vale lo que se devuelve, y el tope de un reembolso o un cupón.
//
// Es la misma cuenta de "Valor de lo devuelto" (promedio ponderado de lo que
// pagó el cliente por ese producto), usada por la pantalla de Devoluciones, por
// el formulario y por el servidor — así los tres siempre dicen lo mismo. Un
// reembolso o un cupón NUNCA puede pasar de ese valor (antes no había tope: se
// pudo dejar un cupón de $30.000 sobre una compra de $10.000).
//
// Devuelve null cuando no se puede calcular (algo devuelto que no se encuentra
// en la venta): en ese caso no hay base para poner un tope.
// ---------------------------------------------------------------------------
export function valorDeLoDevuelto(
  lineasVenta: LineaVentaConPrecio[],
  devueltos: LineaVendida[],
): number | null {
  const { lineas, sinIdentificar } = lineasDeNotaCredito(lineasVenta, devueltos);
  if (sinIdentificar) return null;
  return lineas.reduce((suma, linea) => suma + linea.cantidad * linea.precio_unitario, 0);
}

// Los montos se escriben en pesos enteros, así que el tope también: el valor
// redondeado al peso más cercano (el mismo número con el que el formulario
// rellena el monto de entrada).
export function topeDeMonto(valorDevuelto: number): number {
  return Math.round(valorDevuelto);
}

export function mensajeMontoSobreElTope(tope: number): string {
  return `El monto no puede ser mayor al valor de lo que se devuelve (${tope.toLocaleString("es-CO", { style: "currency", currency: "COP" })}).`;
}

// ---------------------------------------------------------------------------
// Devolver una venta que se pagó con un cupón (pedido de Andrés, 2026-12-18:
// "entre más simple la solución mejor"). Una venta se "pagó con un cupón" cuando
// ventas.cupon_monto es mayor a cero. Lo que se devuelve se entrega como un cupón
// NUEVO por el valor completo de lo devuelto (el mismo "Valor de lo devuelto" de
// arriba, sin descontar lo que cubrió el cupón de la venta) o como un cambio de
// producto; el cupón con el que se pagó la venta no se toca.
//
// Solo cuando se devuelve la venta COMPLETA (todas sus unidades, de una vez, y sin
// que antes se haya devuelto nada de ella) también se puede devolver en dinero:
// "la devolución total da un cupón nuevo, o dinero" (Andrés, 2026-12-18). Así
// nadie puede elegir dinero devolviendo la venta por partes.
//
// Excepción: una GARANTÍA (el producto llegó defectuoso). Ahí el dinero SIEMPRE se
// puede dar, aunque la venta se haya pagado con un cupón y se devuelva por partes
// (aprobado por Andrés, 2026-12-21, tras la respuesta de Oficina Datum: en una
// garantía legal la elección es del consumidor — Ley 1480 de 2011, art. 11 —, así que
// no se le puede imponer un cupón si pide su dinero).
//
// Cuánto dinero (Andrés, 2026-12-21: "Solo en efectivo"): en una venta pagada con un
// cupón, el dinero — en una devolución total o en una garantía — llega solo hasta lo que
// el cliente pagó en dinero por lo que devuelve (topeDeDinero, más abajo). El valor
// completo se le puede entregar como un cupón nuevo, que no cambia.
// ---------------------------------------------------------------------------
export const MENSAJE_SIN_REEMBOLSO_CON_CUPON =
  "Esta venta se pagó con un cupón, así que solo se puede devolver en dinero si se devuelve la venta completa. Lo que se devuelve ahora se entrega como un cupón nuevo por el valor de lo devuelto, o como un cambio de producto. Si el producto llegó defectuoso, regístralo como garantía: ahí el cliente puede pedir su dinero.";

// ¿Se puede devolver en dinero una venta que se pagó con un cupón? Sí si es una garantía
// o si se devuelve la venta completa (ver arriba). Las pantallas usan esta misma regla;
// el servidor la aplica por su cuenta (no confía en lo que muestre la pantalla).
export function puedeReembolsarVentaConCupon(tipo: TipoDevolucion, esTotal: boolean): boolean {
  return tipo === "garantia" || esTotal;
}

// Lo que se le dice a quien registra o acepta una GARANTÍA: quien elige es el cliente.
export const AVISO_GARANTIA_ELIGE_EL_CLIENTE =
  "En una garantía, quien elige cómo se resuelve es el cliente. Un cambio o un cupón solo valen si él los acepta: no se le puede imponer un cupón si pide su dinero.";

// Cuánto dinero se puede devolver de lo que se devuelve (Andrés, 2026-12-21: "Solo en
// efectivo"). Sin cupón en la venta, el valor completo de lo devuelto, como siempre. En
// una venta pagada con un cupón, solo lo que el cliente pagó EN DINERO por eso: la parte
// proporcional — del valor de lo devuelto, la fracción de la compra que no cubrió el
// cupón —, en pesos enteros y nunca redondeada hacia arriba. Así, aunque la venta se
// devuelva por partes, lo que se entrega en dinero nunca suma más de lo que el cliente
// pagó en dinero. Ej.: 2 productos de $25.000 pagados con un cupón de $30.000 y $20.000
// en dinero → devolver uno: hasta $10.000 en dinero (o $25.000 como cupón nuevo);
// devolver los dos: hasta $20.000 (o $50.000 como cupón nuevo).
export function topeDeDinero(valorDevuelto: number, totalProductos: number, cuponMonto: number): number {
  if (!(cuponMonto > 0) || !(totalProductos > 0)) return topeDeMonto(valorDevuelto);
  const pagadoEnDinero = Math.max(totalProductos - cuponMonto, 0);
  // El margen chico evita que un 9.999,9999999 del punto flotante cuente como 9.999.
  return Math.floor((valorDevuelto * pagadoEnDinero) / totalProductos + 1e-7);
}

export function mensajeDineroSobreElTope(topeEnDinero: number, valorDevuelto: number): string {
  const pesos = (valor: number) => valor.toLocaleString("es-CO", { style: "currency", currency: "COP" });
  if (topeEnDinero <= 0) {
    return "Lo que se devuelve se pagó por completo con un cupón: no hay dinero que devolver. Se puede entregar como un cupón nuevo o como un cambio de producto.";
  }
  return `El dinero no puede ser mayor a lo que el cliente pagó en dinero por lo que devuelve (${pesos(topeEnDinero)}): el resto lo cubrió el cupón. Para devolverle el valor completo (${pesos(topeDeMonto(valorDevuelto))}) se le puede entregar un cupón nuevo.`;
}

// ¿Lo que se devuelve es TODA la venta? Sí, solo si (1) no hay ninguna otra
// devolución o garantía pendiente o aceptada de esa venta, (2) todas las líneas de
// la venta se pueden atribuir a un producto, y (3) de cada producto se devuelven
// exactamente las unidades que se vendieron. Ante cualquier duda dice que NO: es el
// lado seguro (no se ofrece dinero).
export function esDevolucionTotal(
  lineasVenta: LineaVendida[],
  devueltos: LineaVendida[],
  hayOtrasActivas: boolean,
): boolean {
  if (hayOtrasActivas) return false;
  if (lineasVenta.length === 0 || devueltos.length === 0) return false;
  const sinAtribuir = (fila: LineaVendida) => !claveDeProducto(fila.item_id, fila.nombre_libre);
  if (lineasVenta.some(sinAtribuir) || devueltos.some(sinAtribuir)) return false;

  const vendido = sumarPorProducto(lineasVenta);
  const devuelto = sumarPorProducto(devueltos);
  if (devuelto.size !== vendido.size) return false;
  for (const [clave, cantidad] of vendido) {
    if (devuelto.get(clave) !== cantidad) return false;
  }
  return true;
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

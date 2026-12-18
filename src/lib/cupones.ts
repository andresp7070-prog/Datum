// Estado "real" de un cupón de cliente, y el resumen que se muestra en
// Promociones (todos los cupones de la empresa) y en la ficha de cada cliente
// del CRM de ventas. Es la misma regla en los dos lados — por eso vive acá y no
// repetida en cada pantalla. Funciones puras, sin consultas.
//
// Un cupón con fecha de vencimiento ya pasada sigue con estado 'activo' en la
// base de datos (nada lo cambia solo), así que el estado real se calcula con el
// día de hoy en Colombia (ver "Fechas y horas" en CLAUDE.md).

export type EstadoGuardadoDelCupon = "activo" | "usado" | "vencido" | "cancelado";

export type EstadoDelCupon = {
  etiqueta: "Activo" | "Usado" | "Vencido" | "Cancelado";
  clase: string;
  // true solo si el cupón todavía se puede usar hoy.
  vigente: boolean;
};

export function estadoCupon(
  cupon: { estado: EstadoGuardadoDelCupon; fecha_vencimiento: string | null },
  hoy: string,
): EstadoDelCupon {
  if (cupon.estado === "usado") return { etiqueta: "Usado", clase: "text-gray-400", vigente: false };
  if (cupon.estado === "cancelado") return { etiqueta: "Cancelado", clase: "text-gray-400", vigente: false };
  if (cupon.estado === "vencido" || (cupon.fecha_vencimiento && cupon.fecha_vencimiento < hoy)) {
    return { etiqueta: "Vencido", clase: "text-amber-600", vigente: false };
  }
  return { etiqueta: "Activo", clase: "text-green-700", vigente: true };
}

export type ResumenDeCupones = {
  total: number;
  porEstado: Record<EstadoDelCupon["etiqueta"], number>;
  // Lo que queda por usar, sumando solo los cupones vigentes.
  disponible: number;
};

export function resumirCupones(
  cupones: {
    monto: number | string;
    monto_usado: number | string;
    estado: EstadoGuardadoDelCupon;
    fecha_vencimiento: string | null;
  }[],
  hoy: string,
): ResumenDeCupones {
  const porEstado: ResumenDeCupones["porEstado"] = { Activo: 0, Usado: 0, Vencido: 0, Cancelado: 0 };
  let disponible = 0;
  for (const cupon of cupones) {
    const estado = estadoCupon(cupon, hoy);
    porEstado[estado.etiqueta] += 1;
    if (estado.vigente) disponible += Number(cupon.monto) - Number(cupon.monto_usado);
  }
  return { total: cupones.length, porEstado, disponible };
}

// ---------------------------------------------------------------------------
// Usar un cupón en una venta ("Agregar venta", desde 2026-12-18).
//
// Es la MISMA cuenta que hace registrar_venta() en la base de datos — y quien
// manda es la base de datos: esto solo sirve para mostrar el resultado en
// pantalla antes de guardar. Un cupón mayor que la compra SÍ se puede usar
// (pedido de Andrés, 2026-12-18), y lo que sobra depende de dónde viene:
//  · Cupón de una DEVOLUCIÓN (conservaSaldo = true): es plata del cliente. Se
//    descuenta lo que alcance y el resto queda de saldo para otra compra.
//  · Cualquier OTRO cupón (p. ej. de una iniciativa): se usa completo en una
//    sola compra. Si la compra vale menos que su saldo, la diferencia se pierde.
// ---------------------------------------------------------------------------
export function saldoDelCupon(cupon: {
  monto: number | string;
  monto_usado: number | string;
}): number {
  return Math.max(0, Number(cupon.monto) - Number(cupon.monto_usado));
}

export type AplicacionDeCupon = {
  // Lo que el cupón cubre de esta venta: el menor entre su saldo y lo que valen los
  // productos.
  aplicado: number;
  // Lo que el cliente de verdad paga (los productos menos el cupón).
  aPagar: number;
  // Lo que le queda de saldo al cupón para otra compra (solo un cupón de devolución).
  sobra: number;
  // Lo que se pierde porque el cupón se usa completo en una compra menor (solo un
  // cupón que no es de una devolución).
  perdido: number;
};

export function aplicacionDeCupon(
  saldo: number,
  totalProductos: number,
  conservaSaldo: boolean,
): AplicacionDeCupon {
  const total = Math.max(0, totalProductos);
  const disponible = Math.max(0, saldo);
  const aplicado = Math.min(disponible, total);
  const resto = disponible - aplicado;
  return {
    aplicado,
    aPagar: total - aplicado,
    sobra: conservaSaldo ? resto : 0,
    perdido: conservaSaldo ? 0 : resto,
  };
}

// Lo que se perdió de un cupón que se usó completo en una compra menor que su saldo
// (un cupón que no es de una devolución): quedó 'usado' pero sin gastar todo. Un
// cupón de devolución nunca pierde nada — conserva su saldo hasta agotarse.
export function montoPerdidoDelCupon(cupon: {
  monto: number | string;
  monto_usado: number | string;
  estado: EstadoGuardadoDelCupon;
}): number {
  if (cupon.estado !== "usado") return 0;
  return Math.max(0, Number(cupon.monto) - Number(cupon.monto_usado));
}

// ---------------------------------------------------------------------------
// Lo que de verdad pagó el cliente en una venta que usó un cupón.
//
// ventas_items guarda los productos a su precio completo (de ahí salen el
// inventario, el costo y las gráficas), pero el cliente pagó menos: productos −
// cupón. Esta fracción — (productos − cupón) / productos — solo se usa para facturar
// un cupón que es un DESCUENTO real (ver factorDeFactura() más abajo): la MISMA en la
// factura y en sus notas crédito para que nunca digan cosas distintas. (Lo que se le
// devuelve al cliente al devolver una venta pagada con cupón NO usa esta fracción: es
// un cupón nuevo por el valor completo del producto.)
// ---------------------------------------------------------------------------

// Lo que valen los productos de una venta a los precios de la venta (con los
// descuentos de promociones ya aplicados; una unidad gratis cuenta 0).
export function totalDeProductos(
  lineas: { cantidad: number | string; precio_unitario: number | string }[],
): number {
  return lineas.reduce((suma, linea) => suma + Number(linea.cantidad) * Number(linea.precio_unitario), 0);
}

// La parte de lo que valen los productos que el cliente pagó en dinero:
// (productos − cupón) / productos. Una venta sin cupón devuelve 1.
export function factorDeCobro(totalProductos: number, cuponMonto: number | string | null | undefined): number {
  const total = Number(totalProductos);
  const cupon = Number(cuponMonto ?? 0);
  if (!(total > 0) || !(cupon > 0)) return 1;
  return Math.min(1, Math.max(0, (total - cupon) / total));
}

// ---------------------------------------------------------------------------
// Cómo entra el cupón de una venta a la FACTURA ELECTRÓNICA (respuesta de Oficina
// Datum, el equipo de finanzas, 2026-12-18; Andrés: "hay que seguir las indicaciones
// por temas legales"). Depende de dónde viene el cupón:
//  · Cupón de una DEVOLUCIÓN (cupones.devolucion_id no nulo): no es un descuento, es
//    el pago de una deuda que el comercio ya tenía con el cliente (la nota crédito de
//    la venta original ya la reconoció). La venta se factura COMPLETA — todos los
//    productos a su precio, con el IVA sobre el valor completo — y el cupón se
//    declara como un medio de pago más. Facturar neto escondería base gravable. Por
//    lo mismo una venta pagada POR COMPLETO con un cupón de devolución también se
//    factura, y su nota crédito sale por el valor completo.
//  · Cualquier OTRO cupón (p. ej. de una iniciativa, regalado): es un descuento real —
//    nadie pagó nada antes—, así que se factura por lo que el cliente pagó (factorDeCobro).
//    Si cubrió toda la compra no se cobró nada y no hay nada que facturar.
// Según Oficina; las fuentes legales que citan (art. 454 del Estatuto Tributario y el
// Oficio DIAN 906484/2021) no las verifiqué yo.
// ---------------------------------------------------------------------------
export type CuponEnFactura = {
  // Cuánto cubrió el cupón en la venta (ventas.cupon_monto).
  monto: number;
  // true si el cupón salió de una devolución (cupones.devolucion_id no nulo).
  esDeDevolucion: boolean;
} | null;

// La fracción del precio de cada línea con la que sale la factura (y sus notas crédito):
// 1 (completa) si no hubo cupón o si el cupón es de una devolución; (productos − cupón) /
// productos si el cupón es un descuento.
export function factorDeFactura(totalProductos: number, cupon: CuponEnFactura): number {
  if (!cupon || !(cupon.monto > 0) || cupon.esDeDevolucion) return 1;
  return factorDeCobro(totalProductos, cupon.monto);
}

// Cuánto del pago de la factura se declara con el cupón como medio de pago — solo los
// cupones de devolución; un cupón que es un descuento ya va dentro de los precios.
export function cuponComoMedioDePago(cupon: CuponEnFactura): number {
  return cupon && cupon.monto > 0 && cupon.esDeDevolucion ? cupon.monto : 0;
}

// ¿Hay algo que facturar? Solo deja de haberlo si un cupón que es un descuento cubrió
// toda la compra (no se cobró nada).
export function hayQueFacturar(totalProductos: number, cupon: CuponEnFactura): boolean {
  return factorDeFactura(totalProductos, cupon) > 0;
}

// Un cupón del cliente que se puede usar HOY en una venta (activo, sin vencer y con
// saldo) — lo que "Agregar venta" muestra para elegir. Ver obtenerCuponesDelCliente().
export type CuponDisponible = {
  id: string;
  // De cuánto era el cupón al crearse.
  monto: number;
  // Lo que le queda por usar (monto − lo ya usado).
  saldo: number;
  // "AAAA-MM-DD", o null si no vence nunca.
  fechaVencimiento: string | null;
  // Número de la venta cuya devolución lo originó, si se sabe.
  ventaOrigen: number | null;
  // true si el cupón salió de una devolución: conserva su saldo hasta gastarse todo.
  // Si es false se usa completo en una sola compra y lo que sobre se pierde.
  conservaSaldo: boolean;
};

// ---------------------------------------------------------------------------
// En qué ventas se usó cada cupón (la ficha del cliente y Promociones lo
// muestran). Una venta anulada con nota crédito no cuenta: anular_venta() le
// devolvió el saldo al cupón, así que ese uso ya no existe. (Una venta
// deshecha ni siquiera queda: deshacer_venta() la borra.)
// ---------------------------------------------------------------------------
export type UsoDeCupon = {
  id: string;
  numero_venta: number | null;
  fecha: string;
  cupon_id: string;
  cupon_monto: number | string;
  anulada: boolean;
};

export function agruparUsosPorCupon(usos: UsoDeCupon[]): Map<string, UsoDeCupon[]> {
  const porCupon = new Map<string, UsoDeCupon[]>();
  for (const uso of usos) {
    if (uso.anulada) continue;
    const lista = porCupon.get(uso.cupon_id) ?? [];
    lista.push(uso);
    porCupon.set(uso.cupon_id, lista);
  }
  // El uso más reciente primero.
  for (const lista of porCupon.values()) {
    lista.sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));
  }
  return porCupon;
}

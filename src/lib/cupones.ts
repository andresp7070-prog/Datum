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
// pantalla antes de guardar. Un cupón cubre lo que alcance: el saldo que le
// queda o lo que valen los productos, lo menor. Si le sobra saldo, sigue
// disponible para otra compra.
// ---------------------------------------------------------------------------
export function saldoDelCupon(cupon: {
  monto: number | string;
  monto_usado: number | string;
}): number {
  return Math.max(0, Number(cupon.monto) - Number(cupon.monto_usado));
}

export type AplicacionDeCupon = {
  // Lo que el cupón cubre de esta venta.
  aplicado: number;
  // Lo que el cliente de verdad paga (los productos menos el cupón).
  aPagar: number;
  // Lo que le sobra al cupón después de esta venta.
  sobra: number;
};

export function aplicacionDeCupon(saldo: number, totalProductos: number): AplicacionDeCupon {
  const total = Math.max(0, totalProductos);
  const disponible = Math.max(0, saldo);
  const aplicado = Math.min(disponible, total);
  return { aplicado, aPagar: total - aplicado, sobra: disponible - aplicado };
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

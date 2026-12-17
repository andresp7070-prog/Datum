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

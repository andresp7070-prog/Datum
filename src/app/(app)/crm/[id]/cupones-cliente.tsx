import {
  agruparUsosPorCupon,
  estadoCupon,
  montoPerdidoDelCupon,
  resumirCupones,
  type EstadoGuardadoDelCupon,
  type UsoDeCupon,
} from "@/lib/cupones";
import { formatoDiaCorto, formatoFecha } from "@/lib/fecha";

// Sección "Cupones" de la ficha de un cliente del CRM de VENTAS: todos sus
// cupones — los que puede usar, los que ya usó, los que se vencieron y los
// cancelados — con el mismo estado que muestra Promociones (src/lib/cupones.ts).
// El CRM de leads mantiene su recuadro de siempre ("Cupones activos").
//
// Un cupón pasa a "Usado" cuando se gasta en una venta de "Agregar venta" (desde
// 2026-12-18): cada cupón muestra en qué ventas se usó, y cuánto cubrió en cada una.

export type CuponDeCliente = {
  id: string;
  monto: number | string;
  monto_usado: number | string;
  fecha_vencimiento: string | null;
  estado: EstadoGuardadoDelCupon;
  created_at: string;
  devoluciones: { ventas: { numero_venta: number | null } | null } | null;
};

function formatoMoneda(valor: number) {
  return valor.toLocaleString("es-CO", { style: "currency", currency: "COP" });
}

export function CuponesCliente({
  cupones,
  error,
  hoy,
  usos = [],
  errorUsos = null,
}: {
  cupones: CuponDeCliente[];
  // Si la consulta de los cupones falló: se avisa acá, sin romper el resto de la ficha.
  error: string | null;
  // El día de hoy en Colombia, "AAAA-MM-DD" (ver src/lib/fecha.ts).
  hoy: string;
  // Las ventas de este cliente que usaron algún cupón. Va en una consulta aparte: si
  // falla (errorUsos), la sección sigue completa y solo se pierde el detalle de dónde se usó.
  usos?: UsoDeCupon[];
  errorUsos?: string | null;
}) {
  const usosPorCupon = agruparUsosPorCupon(usos);
  const resumen = resumirCupones(cupones, hoy);
  // Los que todavía se pueden usar, primero; el resto sigue el orden de la
  // consulta (el más reciente arriba).
  const filas = cupones
    .map((cupon) => ({ cupon, estado: estadoCupon(cupon, hoy) }))
    .sort((a, b) => Number(b.estado.vigente) - Number(a.estado.vigente));

  const partes = (
    [
      [resumen.porEstado.Activo, "activo", "activos"],
      [resumen.porEstado.Usado, "usado", "usados"],
      [resumen.porEstado.Vencido, "vencido", "vencidos"],
      [resumen.porEstado.Cancelado, "cancelado", "cancelados"],
    ] as const
  )
    .filter(([cantidad]) => cantidad > 0)
    .map(([cantidad, uno, varios]) => `${cantidad} ${cantidad === 1 ? uno : varios}`);

  return (
    <div className="rounded-xl border border-gray-200 p-4">
      <h2 className="mb-1 text-sm font-semibold text-gray-900">Cupones</h2>

      {error ? (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          No se pudieron cargar los cupones: {error}
        </p>
      ) : filas.length === 0 ? (
        <p className="mt-3 text-sm text-gray-400">
          Este cliente todavía no tiene cupones. Se crean solos cuando una devolución se resuelve con
          cupón para una compra futura.
        </p>
      ) : (
        <>
          <p className="mb-3 text-xs text-gray-400">
            {resumen.total} {resumen.total === 1 ? "cupón" : "cupones"}: {partes.join(", ")}.
            {resumen.disponible > 0 && ` Disponible para usar hoy: ${formatoMoneda(resumen.disponible)}.`}
          </p>
          {errorUsos && (
            <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
              No se pudo cargar en qué ventas se usaron los cupones ({errorUsos}). La lista de
              cupones está completa.
            </p>
          )}
          <ul className="divide-y divide-gray-200">
            {filas.map(({ cupon, estado }) => {
              // Un cupón 'usado' no tiene saldo: si se usó completo en una compra
              // menor, lo que no alcanzó a usarse se perdió (no es "disponible").
              const perdido = montoPerdidoDelCupon(cupon);
              const disponible =
                cupon.estado === "usado" ? 0 : Number(cupon.monto) - Number(cupon.monto_usado);
              const ventaOrigen = cupon.devoluciones?.ventas?.numero_venta;
              const ventasQueLoUsaron = usosPorCupon.get(cupon.id) ?? [];
              return (
                <li key={cupon.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                  <div>
                    <p className="text-gray-900">
                      {ventaOrigen ? `Devolución de la venta #${ventaOrigen}` : "Cupón"}
                    </p>
                    <p className="text-xs text-gray-400">
                      {[
                        `creado el ${formatoFecha(cupon.created_at)}`,
                        cupon.fecha_vencimiento
                          ? `vence el ${formatoDiaCorto(cupon.fecha_vencimiento)}`
                          : "sin fecha de vencimiento",
                      ].join(" · ")}
                    </p>
                    {ventasQueLoUsaron.map((uso) => (
                      <p key={uso.id} className="text-xs text-green-700">
                        Usado en la venta {uso.numero_venta !== null ? `#${uso.numero_venta}` : ""} ·{" "}
                        {formatoMoneda(Number(uso.cupon_monto))} · {formatoFecha(uso.fecha)}
                        {uso.restituido && uso.restituido > 0
                          ? ` · ${formatoMoneda(uso.restituido)} volvieron al cupón por una devolución`
                          : ""}
                      </p>
                    ))}
                    {perdido > 0 && (
                      <p className="text-xs text-amber-700">
                        Se usó completo en una sola compra: se perdieron {formatoMoneda(perdido)} que no
                        alcanzaron a usarse.
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="whitespace-nowrap font-medium text-gray-900">
                      {formatoMoneda(disponible)}
                    </p>
                    {Number(cupon.monto_usado) > 0 && (
                      <p className="text-xs text-gray-400">de {formatoMoneda(Number(cupon.monto))}</p>
                    )}
                    <p className={`text-xs font-medium ${estado.clase}`}>{estado.etiqueta}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

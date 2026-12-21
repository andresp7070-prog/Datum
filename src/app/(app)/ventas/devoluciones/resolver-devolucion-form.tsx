"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EntradaMoneda } from "@/components/campo-moneda";
import { ahoraFecha } from "@/lib/fecha";
import { AVISO_GARANTIA_ELIGE_EL_CLIENTE, puedeReembolsarVentaConCupon } from "@/lib/devoluciones";
import { resolverDevolucion } from "./actions";

type ItemCatalogo = {
  id: string;
  nombre: string;
  cantidad: number;
  precio_venta: number | null;
};

function formatoMoneda(valor: number) {
  return valor.toLocaleString("es-CO", { style: "currency", currency: "COP" });
}

// Lo que se le dice a quien acepta una devolución de una venta con factura
// electrónica: con reembolso o cupón, Datum emite solo la nota crédito ante la
// DIAN antes de aceptarla; con un cambio de producto no hay nota.
export function AvisoNotaCredito({
  facturaNumero,
  resolucion,
  valorDevuelto,
  conCupon = false,
}: {
  facturaNumero: string;
  resolucion: "reembolso" | "cambio" | "cupon";
  valorDevuelto: number | null;
  // La venta se pagó con un cupón que fue un DESCUENTO: la factura salió por lo que el
  // cliente pagó, así que la nota acredita esa parte de lo devuelto (no su valor completo).
  // Con un cupón de devolución la factura salió completa y la nota también.
  conCupon?: boolean;
}) {
  if (resolucion === "cambio") {
    return (
      <p className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
        Esta venta tiene factura electrónica {facturaNumero}. Un cambio de producto no genera nota
        crédito: Datum todavía no factura el producto de reemplazo.
      </p>
    );
  }
  return (
    <p className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
      Esta venta tiene factura electrónica {facturaNumero}. Al confirmar, Datum emite automáticamente la
      nota crédito ante la DIAN
      {valorDevuelto !== null &&
        ` por ${conCupon ? "lo que se facturó de lo devuelto" : "lo devuelto"} (${formatoMoneda(valorDevuelto)})`}{" "}
      y después acepta
      la devolución. Si Factus rechaza la nota, la devolución sigue pendiente y no se mueve nada.
    </p>
  );
}

export function ResolverDevolucionForm({
  devolucionId,
  tieneCliente,
  catalogo,
  valorDevuelto,
  ventaConCupon,
  devolucionTotal,
  tipo = "devolucion",
  topeDinero,
  valorNotaCredito,
  notaNeta,
  facturaNumero,
}: {
  devolucionId: string;
  tieneCliente: boolean;
  catalogo: ItemCatalogo[];
  valorDevuelto: number | null;
  // La venta se pagó con un cupón: lo que se devuelve se entrega como un cupón nuevo
  // por su valor completo o como un cambio, y solo se reembolsa en dinero si esta
  // devolución es la venta COMPLETA (pedido de Andrés, 2026-12-18).
  ventaConCupon: boolean;
  // Esta devolución cubre toda la venta (todas sus unidades, y no hay otra devolución
  // de esa venta pendiente o aceptada).
  devolucionTotal: boolean;
  // Si es una garantía (producto defectuoso): el dinero siempre se puede dar, aunque la venta
  // se haya pagado con un cupón, y quien elige cómo se resuelve es el cliente (aprobado por
  // Andrés, 2026-12-21). Sin este dato se trata como una devolución normal.
  tipo?: "devolucion" | "garantia";
  // Cuánto dinero se puede devolver de lo que se devuelve cuando la venta se pagó con un
  // cupón: solo lo que el cliente pagó en dinero por eso ("Solo en efectivo", Andrés,
  // 2026-12-21). Sin este dato, o sin cupón en la venta, el dinero llega al valor completo.
  topeDinero?: number | null;
  // Lo que acreditará la nota crédito si la venta tiene factura electrónica: el valor
  // de lo devuelto, o su parte facturada si la venta se pagó con un cupón que fue un descuento.
  valorNotaCredito: number | null;
  // true si la nota sale por la parte facturada (un cupón que fue un descuento) y no por el
  // valor completo de lo devuelto.
  notaNeta: boolean;
  // Número de la factura electrónica validada de la venta, si la tiene.
  facturaNumero: string | null;
}) {
  const router = useRouter();

  // Se escribe de entrada el valor de lo devuelto como monto del cupón y, como monto del
  // reembolso, el dinero que puede devolverse (en una venta pagada con cupón, solo lo que el
  // cliente pagó en dinero por eso) — quien resuelve lo puede bajar, no subir.
  const montoSugerido = valorDevuelto !== null ? String(Math.round(valorDevuelto)) : "";
  const dineroDeLaVenta = ventaConCupon && typeof topeDinero === "number" ? topeDinero : null;
  const dineroSugerido = dineroDeLaVenta !== null ? String(dineroDeLaVenta) : montoSugerido;

  const [decision, setDecision] = useState<"aceptada" | "rechazada" | null>(null);
  // Arranca en cupón siempre que haya un cliente del CRM (Andrés, 2026-12-21: "todas las
  // devoluciones en cupón, más sencillo y rápido; si el cliente quiere el efectivo, se hace
  // en efectivo"). Sin cliente no hay cupón posible: en cambio si la venta se pagó con un
  // cupón, y en reembolso en cualquier otra.
  const [resolucion, setResolucion] = useState<"reembolso" | "cambio" | "cupon">(
    tieneCliente ? "cupon" : ventaConCupon ? "cambio" : "reembolso",
  );

  const [montoReembolso, setMontoReembolso] = useState(dineroSugerido);
  const [itemCambioId, setItemCambioId] = useState("");
  const [cantidadCambio, setCantidadCambio] = useState("1");
  const [cuponMonto, setCuponMonto] = useState(montoSugerido);
  const [cuponVencimiento, setCuponVencimiento] = useState("");

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmar() {
    if (!decision) return;
    setError(null);

    if (decision === "aceptada") {
      if (resolucion === "reembolso") {
        const monto = Number(montoReembolso) || 0;
        if (!montoReembolso.trim() || monto <= 0) {
          setError("El monto del reembolso debe ser mayor a cero.");
          return;
        }
      }
      if (resolucion === "cambio") {
        const cantidad = Number(cantidadCambio) || 0;
        if (!itemCambioId) {
          setError("Elige el producto de reemplazo.");
          return;
        }
        if (cantidad <= 0) {
          setError("La cantidad del producto de reemplazo debe ser mayor a cero.");
          return;
        }
      }
      if (resolucion === "cupon") {
        if (!tieneCliente) {
          setError("Esta devolución no tiene cliente asociado — no se puede crear un cupón.");
          return;
        }
        const monto = Number(cuponMonto) || 0;
        if (!cuponMonto.trim() || monto <= 0) {
          setError("El monto del cupón debe ser mayor a cero.");
          return;
        }
      }
    }

    setGuardando(true);
    try {
      const resultado = await resolverDevolucion({
        devolucionId,
        estado: decision,
        resolucion: decision === "aceptada" ? resolucion : undefined,
        montoReembolso:
          decision === "aceptada" && resolucion === "reembolso" ? Number(montoReembolso) : undefined,
        itemCambioId: decision === "aceptada" && resolucion === "cambio" ? itemCambioId : undefined,
        cantidadCambio:
          decision === "aceptada" && resolucion === "cambio" ? Number(cantidadCambio) : undefined,
        cuponMonto: decision === "aceptada" && resolucion === "cupon" ? Number(cuponMonto) : undefined,
        cuponVencimiento:
          decision === "aceptada" && resolucion === "cupon" && cuponVencimiento
            ? cuponVencimiento
            : undefined,
      });
      if (resultado.error) {
        setError(resultado.error);
        return;
      }
      router.refresh();
    } finally {
      setGuardando(false);
    }
  }

  // Con factura electrónica, aceptar con reembolso o cupón emite la nota crédito.
  const emiteNota = Boolean(facturaNumero) && resolucion !== "cambio";
  // Con un cupón en la venta, el dinero solo se ofrece si se devuelve la venta completa
  // o si es una garantía.
  const reembolsoBloqueado = ventaConCupon && !puedeReembolsarVentaConCupon(tipo, devolucionTotal);

  if (!decision) {
    return (
      <div className="mt-3 flex gap-2 border-t border-gray-200 pt-3">
        <button
          type="button"
          onClick={() => setDecision("aceptada")}
          className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
        >
          Aceptar
        </button>
        <button
          type="button"
          onClick={() => setDecision("rechazada")}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
        >
          Rechazar
        </button>
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-3 border-t border-gray-200 pt-3">
      {decision === "rechazada" ? (
        <p className="text-sm text-gray-700">Se marcará como rechazada.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-3 text-sm">
            <label
              className={reembolsoBloqueado ? "flex items-center gap-1.5 text-gray-400" : "flex items-center gap-1.5"}
            >
              <input
                type="radio"
                checked={resolucion === "reembolso"}
                disabled={reembolsoBloqueado}
                onChange={() => setResolucion("reembolso")}
              />
              Reembolso
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={resolucion === "cambio"}
                onChange={() => setResolucion("cambio")}
              />
              Cambio de producto
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={resolucion === "cupon"}
                onChange={() => setResolucion("cupon")}
              />
              Cupón para compra futura
            </label>
          </div>

          {tipo === "garantia" && (
            <p className="text-xs text-gray-600">{AVISO_GARANTIA_ELIGE_EL_CLIENTE}</p>
          )}
          {reembolsoBloqueado && (
            <p className="text-xs text-gray-600">
              Esta venta se pagó con un cupón y esta devolución no es la venta completa, así que no se
              reembolsa en dinero: lo que se devuelve se entrega como un cupón nuevo por su valor (o
              como un cambio de producto). El cupón con el que se pagó no se toca.
            </p>
          )}
          {ventaConCupon && tipo === "garantia" && !devolucionTotal && (
            <p className="text-xs text-gray-600">
              Es una garantía: aunque la venta se pagó con un cupón, se puede devolver en dinero, como
              un cupón nuevo o como un cambio de producto, según lo que elija el cliente. El cupón con
              el que se pagó no se toca. El dinero llega solo hasta lo que el cliente pagó en dinero.
            </p>
          )}
          {ventaConCupon && devolucionTotal && (
            <p className="text-xs text-gray-600">
              Esta venta se pagó con un cupón y se devuelve completa: se puede devolver en dinero o
              entregar como un cupón nuevo por su valor (o como un cambio de producto). El cupón con el
              que se pagó no se toca. El dinero llega solo hasta lo que el cliente pagó en dinero.
            </p>
          )}

          {valorDevuelto !== null && resolucion !== "cambio" && !(resolucion === "reembolso" && dineroDeLaVenta !== null) && (
            <p className="text-xs text-gray-500">
              Valor de lo devuelto: {formatoMoneda(valorDevuelto)}. Ya está escrito como monto: puedes
              bajarlo, pero no subirlo.
            </p>
          )}
          {valorDevuelto !== null && resolucion === "reembolso" && dineroDeLaVenta !== null && dineroDeLaVenta > 0 && (
            <p className="text-xs text-gray-500">
              Lo que el cliente pagó en dinero por lo que devuelve: {formatoMoneda(dineroDeLaVenta)} (el
              valor de lo devuelto es {formatoMoneda(valorDevuelto)}; el resto lo cubrió el cupón). Ya
              está escrito como monto: puedes bajarlo, pero no subirlo. Para devolverle el valor
              completo, entrégalo como cupón nuevo.
            </p>
          )}
          {valorDevuelto !== null && resolucion === "reembolso" && dineroDeLaVenta === 0 && (
            <p className="text-xs text-amber-700">
              Lo que se devuelve se pagó por completo con el cupón: no hay dinero que devolver.
              Entrégalo como cupón nuevo o como cambio de producto.
            </p>
          )}

          {facturaNumero && (
            <AvisoNotaCredito
              facturaNumero={facturaNumero}
              resolucion={resolucion}
              valorDevuelto={valorNotaCredito}
              conCupon={notaNeta}
            />
          )}

          {resolucion === "reembolso" && (
            <div className="max-w-40">
              <label className="mb-1 block text-xs font-medium text-gray-700">Monto</label>
              <EntradaMoneda
                value={montoReembolso}
                onChange={setMontoReembolso}
                className="w-full rounded-lg border border-gray-300 py-2 pl-6 pr-2 text-sm focus:border-gray-500 focus:outline-none"
              />
            </div>
          )}

          {resolucion === "cambio" && (
            <div className="grid max-w-md grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Producto de reemplazo
                </label>
                <select
                  value={itemCambioId}
                  onChange={(e) => setItemCambioId(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm focus:border-gray-500 focus:outline-none"
                >
                  <option value="">Elige un producto</option>
                  {catalogo.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nombre} (quedan {item.cantidad})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">Cantidad</label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={cantidadCambio}
                  onChange={(e) => setCantidadCambio(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm focus:border-gray-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {resolucion === "cupon" &&
            (tieneCliente ? (
              <div className="grid max-w-md grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Monto</label>
                  <EntradaMoneda
                    value={cuponMonto}
                    onChange={setCuponMonto}
                    className="w-full rounded-lg border border-gray-300 py-2 pl-6 pr-2 text-sm focus:border-gray-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Vence (opcional)
                  </label>
                  <input
                    type="date"
                    min={ahoraFecha()}
                    value={cuponVencimiento}
                    onChange={(e) => setCuponVencimiento(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm focus:border-gray-500 focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-red-600">
                Esta devolución no tiene cliente asociado — no se puede crear un cupón.
              </p>
            ))}
        </>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={confirmar}
          disabled={guardando}
          className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
        >
          {guardando
            ? decision === "aceptada" && emiteNota
              ? "Emitiendo nota crédito..."
              : "Guardando..."
            : decision === "aceptada" && emiteNota
              ? "Confirmar y emitir nota crédito"
              : "Confirmar"}
        </button>
        <button
          type="button"
          onClick={() => setDecision(null)}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}

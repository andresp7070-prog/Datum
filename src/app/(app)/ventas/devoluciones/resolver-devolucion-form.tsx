"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EntradaMoneda } from "@/components/campo-moneda";
import { ahoraFecha } from "@/lib/fecha";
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
}: {
  facturaNumero: string;
  resolucion: "reembolso" | "cambio" | "cupon";
  valorDevuelto: number | null;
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
      {valorDevuelto !== null && ` por lo devuelto (${formatoMoneda(valorDevuelto)})`} y después acepta
      la devolución. Si Factus rechaza la nota, la devolución sigue pendiente y no se mueve nada.
    </p>
  );
}

export function ResolverDevolucionForm({
  devolucionId,
  tieneCliente,
  catalogo,
  valorPagado,
  parteCupon,
  facturaNumero,
}: {
  devolucionId: string;
  tieneCliente: boolean;
  catalogo: ItemCatalogo[];
  // Lo que el cliente pagó en dinero por lo devuelto: lo máximo que se puede
  // reembolsar o dar en un cupón nuevo. Es todo el valor de lo devuelto, salvo en una
  // venta pagada en parte con un cupón (esa parte vuelve al cupón, no en dinero).
  valorPagado: number | null;
  // Lo que cubrió el cupón de la venta en lo devuelto (0 si la venta no usó cupón).
  parteCupon: number;
  // Número de la factura electrónica validada de la venta, si la tiene.
  facturaNumero: string | null;
}) {
  const router = useRouter();

  // Se escribe de entrada lo que el cliente pagó en dinero como monto del reembolso
  // o del cupón — quien resuelve lo puede bajar, nunca subir.
  const tope = valorPagado !== null ? Math.round(valorPagado) : null;
  const montoSugerido = tope !== null && tope > 0 ? String(tope) : "";
  // El cliente no puso dinero por lo que devuelve (todo lo cubrió el cupón): solo
  // vuelve el cupón, y se resuelve como un reembolso de $0.
  const soloCupon = tope === 0 && parteCupon > 0;

  const [decision, setDecision] = useState<"aceptada" | "rechazada" | null>(null);
  const [resolucion, setResolucion] = useState<"reembolso" | "cambio" | "cupon">("reembolso");

  const [montoReembolso, setMontoReembolso] = useState(montoSugerido);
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
      if (resolucion === "reembolso" && !soloCupon) {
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
          decision === "aceptada" && resolucion === "reembolso"
            ? soloCupon
              ? 0
              : Number(montoReembolso)
            : undefined,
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
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={resolucion === "reembolso"}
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
            <label className={`flex items-center gap-1.5 ${soloCupon ? "text-gray-400" : ""}`}>
              <input
                type="radio"
                checked={resolucion === "cupon"}
                // Si el cliente no puso dinero por lo que devuelve, no hay nada que
                // convertir en un cupón nuevo (el de la venta vuelve solo).
                disabled={soloCupon}
                onChange={() => setResolucion("cupon")}
              />
              Cupón para compra futura
            </label>
          </div>

          {valorPagado !== null && resolucion !== "cambio" && !soloCupon && (
            <p className="text-xs text-gray-500">
              {parteCupon > 0 ? "Lo que el cliente pagó en dinero por lo devuelto" : "Valor de lo devuelto"}:{" "}
              {formatoMoneda(valorPagado)}. Ya está escrito como monto: puedes bajarlo, pero no subirlo.
              {parteCupon > 0 &&
                ` Los ${formatoMoneda(parteCupon)} que cubrió el cupón de la venta no se dan en dinero: vuelven al cupón si sigue vigente.`}
            </p>
          )}
          {soloCupon && resolucion !== "cambio" && (
            <p className="text-xs text-gray-600">
              El cliente pagó esto por completo con el cupón, así que no hay dinero que reembolsar ni que
              convertir en un cupón nuevo. Al aceptar, el cupón de la venta vuelve a estar disponible si
              todavía está vigente.
            </p>
          )}

          {facturaNumero && (
            <AvisoNotaCredito
              facturaNumero={facturaNumero}
              resolucion={resolucion}
              // La factura salió por lo que el cliente pagó, así que la nota acredita eso.
              valorDevuelto={valorPagado}
            />
          )}

          {resolucion === "reembolso" && !soloCupon && (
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

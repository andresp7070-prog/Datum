"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EntradaMoneda } from "@/components/campo-moneda";
import { ahoraFecha, formatoDiaCorto, formatoFechaHora } from "@/lib/fecha";
import {
  AVISO_GARANTIA_ELIGE_EL_CLIENTE,
  MENSAJE_VENTA_ANULADA,
  esDevolucionTotal,
  mensajeDineroSobreElTope,
  mensajeMontoSobreElTope,
  puedeReembolsarVentaConCupon,
  topeDeDinero,
  topeDeMonto,
  valorDeLoDevuelto,
} from "@/lib/devoluciones";
import {
  buscarVentaParaDevolucion,
  registrarDevolucion,
  type DevolucionPrevia,
  type RespuestaAlCliente,
  type VentaEncontrada,
} from "../actions";

// Productos del catálogo con su stock — solo para el "cambio de producto".
export type ItemCatalogo = {
  id: string;
  nombre: string;
  cantidad: number;
};

type SeleccionItem = {
  seleccionado: boolean;
  cantidad: number;
  estadoProducto: "buen_estado" | "danado";
};

type Respuesta = "reembolso" | "cambio" | "cupon";

type Exito = {
  resumen: string;
  // La nota crédito que Datum emitió ante la DIAN, si la venta tenía factura.
  nota: { numero: string; linkPublico: string; linkQr: string } | null;
  // La venta tiene factura y se esperaba nota, pero la respuesta no la trajo
  // (ej. la devolución quedó aceptada pero la conexión se cortó al responder).
  notaPorConfirmar: boolean;
};

function formatoMoneda(valor: number) {
  return valor.toLocaleString("es-CO", { style: "currency", currency: "COP" });
}

const NOMBRE_TIPO: Record<DevolucionPrevia["tipo"], string> = {
  devolucion: "Devolución",
  garantia: "Garantía",
};

const COLOR_ESTADO: Record<DevolucionPrevia["estado"], string> = {
  pendiente: "bg-amber-50 text-amber-700",
  aceptada: "bg-green-50 text-green-700",
  rechazada: "bg-red-50 text-red-700",
};

// El valor de lo que se devuelve, con la MISMA regla con la que el servidor le
// pone tope al reembolso o al cupón (el precio promedio que el cliente pagó por
// ese producto en la venta). null si no se puede calcular.
function valorSeleccionado(
  venta: VentaEncontrada,
  selecciones: Record<string, SeleccionItem>,
): number | null {
  const lineasVenta = venta.items.map((item) => ({
    id: item.ventaItemId,
    item_id: item.itemId,
    nombre_libre: item.nombreLibre,
    cantidad: item.cantidad,
    precio_unitario: item.precioUnitario,
  }));
  const devueltos = venta.items.flatMap((item) => {
    const seleccion = selecciones[item.ventaItemId];
    return seleccion?.seleccionado
      ? [{ item_id: item.itemId, nombre_libre: item.nombreLibre, cantidad: seleccion.cantidad }]
      : [];
  });
  return valorDeLoDevuelto(lineasVenta, devueltos);
}

// De entrada el monto es el tope (en pesos enteros): el valor de lo devuelto para un cupón
// y, para el dinero de una venta pagada con cupón, lo que el cliente pagó en dinero por eso.
// Quien registra lo puede bajar, nunca subir.
function montoSugerido(tope: number | null): string {
  return tope !== null && tope > 0 ? String(tope) : "";
}

// El tope de lo que se puede devolver en DINERO, con la misma cuenta que hace el servidor
// (topeDeDinero): sin cupón, el valor de lo devuelto; en una venta pagada con un cupón,
// solo lo que el cliente pagó en dinero por eso ("Solo en efectivo", Andrés, 2026-12-21).
function topeDelDinero(venta: VentaEncontrada, valor: number): number {
  const total = venta.items.reduce((suma, item) => suma + item.cantidad * item.precioUnitario, 0);
  return topeDeDinero(valor, total, venta.cupon?.monto ?? 0);
}

// ¿Lo que está marcado es TODA la venta? Con la misma regla que revisa el servidor
// (esDevolucionTotal): todas las unidades de todos los productos, y que antes no se
// haya devuelto nada de esa venta (las rechazadas no cuentan).
function devuelveTodaLaVenta(
  venta: VentaEncontrada,
  selecciones: Record<string, SeleccionItem>,
): boolean {
  const lineasVenta = venta.items.map((item) => ({
    item_id: item.itemId,
    nombre_libre: item.nombreLibre,
    cantidad: item.cantidad,
  }));
  const devueltos = venta.items.flatMap((item) => {
    const seleccion = selecciones[item.ventaItemId];
    return seleccion?.seleccionado
      ? [{ item_id: item.itemId, nombre_libre: item.nombreLibre, cantidad: seleccion.cantidad }]
      : [];
  });
  const hayOtrasActivas = venta.devolucionesPrevias.some((devolucion) => devolucion.estado !== "rechazada");
  return esDevolucionTotal(lineasVenta, devueltos, hayOtrasActivas);
}

// Una venta pagada con un cupón no se reembolsa en dinero (pedido de Andrés, 2026-12-18):
// lo que se devuelve se entrega como un cupón nuevo por el valor completo, o como un
// cambio de producto — salvo que se devuelva la venta COMPLETA, o que sea una GARANTÍA
// (producto defectuoso, 2026-12-21), que también se pueden devolver en dinero. Por eso el
// "Reembolso" queda apagado en esas ventas mientras no se cumpla ninguna de las dos, y si
// estaba elegido pasa a "Cupón" (o a "Cambio" si la venta no tiene cliente del CRM).
function respuestaPermitida(
  venta: VentaEncontrada,
  elegida: Respuesta,
  esTotal: boolean,
  tipo: "devolucion" | "garantia",
): Respuesta {
  if (!venta.cupon || elegida !== "reembolso" || puedeReembolsarVentaConCupon(tipo, esTotal)) return elegida;
  return venta.contactoId ? "cupon" : "cambio";
}

// Cómo arranca la respuesta (Andrés, 2026-12-21: "intentemos que todas las devoluciones
// sean en cupón para que sea más sencillo y rápido; si el cliente quiere el efectivo, se
// hace en efectivo"): con un cupón nuevo siempre que la venta tenga un cliente del CRM —
// el dinero hay que elegirlo a propósito. Sin cliente no hay cupón posible: en una venta
// pagada con un cupón arranca en cambio de producto; en cualquier otra, en reembolso.
function respuestaInicial(venta: VentaEncontrada | null): Respuesta {
  if (venta?.contactoId) return "cupon";
  return venta?.cupon ? "cambio" : "reembolso";
}

function resumenDeLaRespuesta(respuesta: RespuestaAlCliente, catalogo: ItemCatalogo[]): string {
  if (respuesta.resolucion === "reembolso") {
    return `Se resolvió con un reembolso de ${formatoMoneda(respuesta.montoReembolso ?? 0)}.`;
  }
  if (respuesta.resolucion === "cupon") {
    const vence = respuesta.cuponVencimiento
      ? `vence el ${formatoDiaCorto(respuesta.cuponVencimiento)}`
      : "sin fecha de vencimiento";
    return `Se resolvió con un cupón de ${formatoMoneda(respuesta.cuponMonto ?? 0)} (${vence}). Lo ves en Promociones y en el perfil del cliente en CRM.`;
  }
  const producto =
    catalogo.find((item) => item.id === respuesta.itemCambioId)?.nombre ?? "el producto de reemplazo";
  return `Se resolvió con un cambio de producto: ${respuesta.cantidadCambio} × ${producto}.`;
}

// Una venta con factura electrónica: se avisa desde el momento de registrar la
// devolución que Datum emite la nota crédito ante la DIAN en el mismo paso.
export function AvisoFacturaElectronica({ numero }: { numero: string }) {
  return (
    <p className="mb-4 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
      <span className="font-medium">Esta venta tiene factura electrónica {numero}.</span> Al registrar la
      devolución con reembolso o cupón, Datum emite automáticamente la nota crédito ante la DIAN por lo
      que se devuelve; si la nota no se puede emitir, no se registra nada. Un cambio de producto no
      genera nota crédito.
    </p>
  );
}

// Lo que ya se registró de esta venta, para que quien devuelve entienda por
// qué algunos productos ya no tienen unidades disponibles.
function DevolucionesPrevias({ devoluciones }: { devoluciones: DevolucionPrevia[] }) {
  if (devoluciones.length === 0) return null;
  return (
    <section className="mb-4 rounded-xl border border-gray-200 p-4">
      <h2 className="mb-2 text-sm font-semibold text-gray-900">Lo que ya se registró de esta venta</h2>
      <ul className="space-y-1.5">
        {devoluciones.map((devolucion) => (
          <li key={devolucion.id} className="flex items-center gap-2 text-xs text-gray-600">
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${COLOR_ESTADO[devolucion.estado]}`}
            >
              {NOMBRE_TIPO[devolucion.tipo]} {devolucion.estado}
            </span>
            <span>{formatoFechaHora(devolucion.fecha)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-gray-400">
        Las rechazadas no cuentan: esos productos se pueden volver a devolver.
      </p>
    </section>
  );
}

export function NuevaDevolucionForm({
  ventaInicial,
  errorInicial,
  catalogo,
  errorCatalogo,
}: {
  ventaInicial: VentaEncontrada | null;
  errorInicial: string | null;
  catalogo: ItemCatalogo[];
  errorCatalogo: string | null;
}) {
  const router = useRouter();

  const [venta, setVenta] = useState<VentaEncontrada | null>(ventaInicial);
  const [numeroBusqueda, setNumeroBusqueda] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState<string | null>(errorInicial);

  const [selecciones, setSelecciones] = useState<Record<string, SeleccionItem>>({});
  const [tipo, setTipo] = useState<"devolucion" | "garantia">("devolucion");
  const [motivo, setMotivo] = useState("");

  // Cómo se le responde al cliente. El monto sirve para el reembolso y para el
  // cupón; mientras nadie lo escriba a mano, sigue al valor de lo devuelto.
  const [respuesta, setRespuesta] = useState<Respuesta>(respuestaInicial(ventaInicial));
  const [montoManual, setMontoManual] = useState<string | null>(null);
  const [itemCambioId, setItemCambioId] = useState("");
  const [cantidadCambio, setCantidadCambio] = useState("1");
  const [cuponVencimiento, setCuponVencimiento] = useState("");

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<Exito | null>(null);

  function reiniciarFormulario() {
    setSelecciones({});
    setTipo("devolucion");
    setMotivo("");
    setRespuesta("reembolso");
    setMontoManual(null);
    setItemCambioId("");
    setCantidadCambio("1");
    setCuponVencimiento("");
    setError(null);
  }

  async function buscar() {
    const numero = Number(numeroBusqueda);
    if (!numeroBusqueda.trim() || !numero || numero <= 0) {
      setErrorBusqueda("Escribe un número de venta válido.");
      return;
    }
    setErrorBusqueda(null);
    setBuscando(true);
    try {
      const resultado = await buscarVentaParaDevolucion({ numeroVenta: numero });
      if (resultado.error || !resultado.venta) {
        setErrorBusqueda(resultado.error ?? "No se encontró la venta.");
        return;
      }
      setVenta(resultado.venta);
      setRespuesta(respuestaInicial(resultado.venta));
    } finally {
      setBuscando(false);
    }
  }

  function actualizarSeleccion(ventaItemId: string, cambios: Partial<SeleccionItem>) {
    setSelecciones((actual) => ({
      ...actual,
      [ventaItemId]: {
        seleccionado: actual[ventaItemId]?.seleccionado ?? false,
        cantidad: actual[ventaItemId]?.cantidad ?? 1,
        estadoProducto: actual[ventaItemId]?.estadoProducto ?? "buen_estado",
        ...cambios,
      },
    }));
  }

  async function guardar() {
    if (!venta) return;
    setError(null);

    const itemsSeleccionados = venta.items
      .filter((item) => selecciones[item.ventaItemId]?.seleccionado)
      .map((item) => ({
        itemId: item.itemId,
        nombreLibre: item.nombreLibre,
        cantidad: selecciones[item.ventaItemId].cantidad,
        estadoProducto: selecciones[item.ventaItemId].estadoProducto,
      }));

    if (itemsSeleccionados.length === 0) {
      setError("Elige al menos un producto de esta venta.");
      return;
    }
    for (const item of itemsSeleccionados) {
      if (!item.cantidad || item.cantidad <= 0) {
        setError("La cantidad de cada producto debe ser mayor a cero.");
        return;
      }
    }

    // Lo mismo que revisa el servidor, para avisar sin esperar su respuesta.
    const respuestaActiva = respuestaPermitida(venta, respuesta, devuelveTodaLaVenta(venta, selecciones), tipo);
    let respuestaCliente: RespuestaAlCliente;
    if (respuestaActiva === "cambio") {
      const cantidad = Number(cantidadCambio) || 0;
      if (!itemCambioId) {
        setError("Elige el producto de reemplazo.");
        return;
      }
      if (cantidad <= 0) {
        setError("La cantidad del producto de reemplazo debe ser mayor a cero.");
        return;
      }
      respuestaCliente = { resolucion: "cambio", itemCambioId, cantidadCambio: cantidad };
    } else {
      const valor = valorSeleccionado(venta, selecciones);
      // El dinero y el cupón tienen cada uno su tope: el cupón, el valor completo de lo
      // devuelto; el dinero, en una venta pagada con cupón, lo que el cliente pagó en dinero.
      const conDinero = respuestaActiva !== "cupon";
      const topeElegido = valor === null ? null : conDinero ? topeDelDinero(venta, valor) : topeDeMonto(valor);
      const monto = Number(montoManual ?? montoSugerido(topeElegido)) || 0;
      if (respuestaActiva === "cupon" && !venta.contactoId) {
        setError("Esta venta no tiene un cliente del CRM asociado — no se puede crear un cupón.");
        return;
      }
      if (monto <= 0) {
        setError(
          respuestaActiva === "cupon"
            ? "El monto del cupón debe ser mayor a cero."
            : "El monto del reembolso debe ser mayor a cero.",
        );
        return;
      }
      if (valor !== null && topeElegido !== null && monto > topeElegido) {
        setError(
          conDinero && venta.cupon
            ? mensajeDineroSobreElTope(topeElegido, valor)
            : mensajeMontoSobreElTope(topeElegido),
        );
        return;
      }
      respuestaCliente =
        respuestaActiva === "cupon"
          ? {
              resolucion: "cupon",
              cuponMonto: monto,
              cuponVencimiento: cuponVencimiento || undefined,
            }
          : { resolucion: "reembolso", montoReembolso: monto };
    }

    setGuardando(true);
    try {
      const resultado = await registrarDevolucion({
        ventaId: venta.id,
        contactoId: venta.contactoId,
        tipo,
        motivo: motivo.trim(),
        items: itemsSeleccionados,
        respuesta: respuestaCliente,
      });
      if (resultado.error) {
        setError(resultado.error);
        return;
      }
      setExito({
        resumen: resumenDeLaRespuesta(respuestaCliente, catalogo),
        nota: resultado.notaCredito ?? null,
        notaPorConfirmar:
          Boolean(venta.facturaElectronica) &&
          respuestaCliente.resolucion !== "cambio" &&
          !resultado.notaCredito,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo registrar la devolución.");
    } finally {
      setGuardando(false);
    }
  }

  if (exito) {
    return (
      <div className="max-w-2xl">
        <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          Devolución registrada. {exito.resumen}
        </p>
        {exito.nota && (
          <p className="mt-3 text-sm text-gray-700">
            Nota crédito {exito.nota.numero} emitida ante la DIAN
            {exito.nota.linkPublico && (
              <>
                {" · "}
                <a
                  href={exito.nota.linkPublico}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-gray-900"
                >
                  Ver nota
                </a>
              </>
            )}
            {exito.nota.linkQr && (
              <>
                {" · "}
                <a
                  href={exito.nota.linkQr}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-gray-900"
                >
                  Verificar ante la DIAN
                </a>
              </>
            )}
          </p>
        )}
        {exito.notaPorConfirmar && (
          <p className="mt-3 text-sm text-gray-500">
            No llegó el número de la nota crédito. Revisa la pestaña Devoluciones: ahí aparece la nota
            apenas queda emitida.
          </p>
        )}
        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={() => router.push("/ventas/devoluciones")}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Ir a Devoluciones
          </button>
          <Link
            href="/ventas"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Volver a Ventas
          </Link>
        </div>
      </div>
    );
  }

  if (!venta) {
    return (
      <div className="max-w-md">
        <h1 className="mb-4 text-lg font-semibold text-gray-900">Nueva devolución</h1>
        <label className="mb-1 block text-sm font-medium text-gray-700">Número de venta</label>
        <div className="flex gap-2">
          <input
            value={numeroBusqueda}
            onChange={(e) => setNumeroBusqueda(e.target.value.replace(/\D/g, ""))}
            placeholder="Ej. 47"
            inputMode="numeric"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={buscar}
            disabled={buscando}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium whitespace-nowrap text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {buscando ? "Buscando..." : "Buscar"}
          </button>
        </div>
        {errorBusqueda && <p className="mt-2 text-sm text-red-600">{errorBusqueda}</p>}
      </div>
    );
  }

  // Una venta anulada, o ya devuelta por completo, no admite otra devolución:
  // se muestra qué pasó con ella en vez del formulario.
  const bloqueo = venta.anulada
    ? MENSAJE_VENTA_ANULADA
    : venta.devueltaPorCompleto
      ? "Esta venta ya se devolvió por completo: no queda ningún producto por devolver."
      : null;

  if (bloqueo) {
    return (
      <div className="max-w-2xl">
        <h1 className="mb-1 text-lg font-semibold text-gray-900">Nueva devolución</h1>
        <p className="mb-6 text-sm text-gray-500">
          Venta #{venta.numeroVenta ?? "—"} · {formatoFechaHora(venta.fecha)} ·{" "}
          {venta.clienteNombre ?? "Cliente sin nombre"} · {formatoMoneda(venta.monto)}
        </p>
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">{bloqueo}</p>
        <DevolucionesPrevias devoluciones={venta.devolucionesPrevias} />
        <div className="flex gap-3">
          <Link
            href="/ventas/devoluciones"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Ir a Devoluciones
          </Link>
          <button
            type="button"
            onClick={() => {
              setVenta(null);
              setErrorBusqueda(null);
              setNumeroBusqueda("");
              reiniciarFormulario();
            }}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Buscar otra venta
          </button>
        </div>
      </div>
    );
  }

  const valorDevuelto = valorSeleccionado(venta, selecciones);
  const tope = valorDevuelto !== null ? topeDeMonto(valorDevuelto) : null;
  // Lo que se puede devolver en DINERO: igual al valor de lo devuelto, salvo en una venta
  // pagada con un cupón, donde es solo lo que el cliente pagó en dinero por eso.
  const topeEnDinero = valorDevuelto !== null ? topeDelDinero(venta, valorDevuelto) : null;
  const hayProductosMarcados = venta.items.some((item) => selecciones[item.ventaItemId]?.seleccionado);
  const puedeCambiar = catalogo.length > 0;
  const esTotal = devuelveTodaLaVenta(venta, selecciones);
  const respuestaActiva = respuestaPermitida(venta, respuesta, esTotal, tipo);
  // De entrada el monto es el tope de lo elegido (el cupón, el valor completo; el dinero, lo
  // que el cliente pagó en dinero); mientras nadie lo escriba a mano, sigue a lo que se marque.
  const montoTexto = montoManual ?? montoSugerido(respuestaActiva === "cupon" ? tope : topeEnDinero);
  // Con un cupón en la venta, el dinero solo se ofrece si se devuelve la venta completa
  // o si es una garantía.
  const reembolsoBloqueado = Boolean(venta.cupon) && !puedeReembolsarVentaConCupon(tipo, esTotal);
  // Con factura electrónica, reembolsar o dar un cupón emite la nota crédito.
  const emiteNota = Boolean(venta.facturaElectronica) && respuestaActiva !== "cambio";

  return (
    <div className="max-w-2xl">
      <h1 className="mb-1 text-lg font-semibold text-gray-900">Nueva devolución</h1>
      <p className="mb-6 text-sm text-gray-500">
        Venta #{venta.numeroVenta ?? "—"} · {formatoFechaHora(venta.fecha)} ·{" "}
        {venta.clienteNombre ?? "Cliente sin nombre"} · {formatoMoneda(venta.monto)}
      </p>

      {venta.facturaElectronica && <AvisoFacturaElectronica numero={venta.facturaElectronica.numero} />}

      {venta.cupon && (
        <p className="mb-4 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
          <span className="font-medium">
            Esta venta se pagó con un cupón de {formatoMoneda(venta.cupon.monto)}.
          </span>{" "}
          Si se devuelve solo una parte, el cliente recibe un cupón nuevo por el valor completo de lo
          que devuelve (o un cambio de producto). Si se devuelve la venta completa, o si es una
          garantía (el producto llegó defectuoso), también se puede devolver en dinero, pero solo lo
          que el cliente pagó en dinero. El cupón con el que pagó no se toca.
        </p>
      )}
      {venta.errorCupon && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
          No se pudo revisar si esta venta se pagó con un cupón ({venta.errorCupon}). Datum lo vuelve a
          revisar al guardar.
        </p>
      )}

      <DevolucionesPrevias devoluciones={venta.devolucionesPrevias} />

      <section className="rounded-xl border border-gray-200 p-4">
        <h2 className="mb-4 text-sm font-semibold text-gray-900">Productos de esta venta</h2>
        <div className="space-y-3">
          {venta.items.map((item) => {
            const seleccion = selecciones[item.ventaItemId];
            const marcado = seleccion?.seleccionado ?? false;
            const sinDisponible = item.disponible <= 0;
            return (
              <div
                key={item.ventaItemId}
                className={`rounded-lg border border-gray-200 p-3 ${sinDisponible ? "bg-gray-50" : ""}`}
              >
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={marcado}
                    disabled={sinDisponible}
                    onChange={(e) =>
                      actualizarSeleccion(item.ventaItemId, {
                        seleccionado: e.target.checked,
                        cantidad: item.disponible,
                      })
                    }
                  />
                  <span className={`font-medium ${sinDisponible ? "text-gray-400" : "text-gray-900"}`}>
                    {item.nombre}
                  </span>
                  <span className="text-gray-400">
                    (vendidos {item.cantidad}
                    {item.yaDevuelto > 0 && ` · ya devueltos ${item.yaDevuelto}`}
                    {item.yaDevuelto > 0 && !sinDisponible && ` · quedan ${item.disponible}`} ·{" "}
                    {formatoMoneda(item.precioUnitario)} c/u)
                  </span>
                </label>
                {sinDisponible && (
                  <p className="mt-1 pl-6 text-xs text-gray-400">Sin unidades por devolver.</p>
                )}

                {marcado && (
                  <div className="mt-3 grid grid-cols-2 gap-3 pl-6">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Cantidad devuelta
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={item.disponible}
                        step={1}
                        value={seleccion.cantidad}
                        onChange={(e) =>
                          actualizarSeleccion(item.ventaItemId, {
                            cantidad: Math.min(item.disponible, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm focus:border-gray-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Estado del producto
                      </label>
                      <select
                        value={seleccion.estadoProducto}
                        onChange={(e) =>
                          actualizarSeleccion(item.ventaItemId, {
                            estadoProducto: e.target.value as "buen_estado" | "danado",
                          })
                        }
                        className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm focus:border-gray-500 focus:outline-none"
                      >
                        <option value="buen_estado">Buen estado — vuelve al inventario</option>
                        <option value="danado">Dañado — no vuelve al inventario</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {hayProductosMarcados && valorDevuelto !== null && (
          <p className="mt-4 border-t border-gray-200 pt-3 text-sm font-medium text-gray-900">
            Valor de lo que se devuelve: {formatoMoneda(valorDevuelto)}
          </p>
        )}
      </section>

      <section className="mt-4 rounded-xl border border-gray-200 p-4">
        <h2 className="mb-4 text-sm font-semibold text-gray-900">Motivo</h2>
        <div className="mb-4 flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={tipo === "devolucion"}
              onChange={() => setTipo("devolucion")}
            />
            Devolución — el cliente se arrepintió
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={tipo === "garantia"}
              onChange={() => setTipo("garantia")}
            />
            Garantía — producto defectuoso
          </label>
        </div>
        {tipo === "garantia" && (
          <p className="mb-4 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
            {AVISO_GARANTIA_ELIGE_EL_CLIENTE}
          </p>
        )}
        <textarea
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          rows={3}
          placeholder="Detalle opcional"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-500 focus:outline-none"
        />
      </section>

      <section className="mt-4 rounded-xl border border-gray-200 p-4">
        <h2 className="mb-1 text-sm font-semibold text-gray-900">¿Cómo se le responde al cliente?</h2>
        <p className="mb-4 text-xs text-gray-500">
          Al guardar queda todo resuelto de una vez: el inventario, el reembolso, el cambio o el cupón
          {venta.facturaElectronica ? " y la nota crédito" : ""}.
        </p>

        <div className="flex flex-col gap-2 text-sm">
          <label
            className={reembolsoBloqueado ? "flex items-center gap-2 text-gray-400" : "flex items-center gap-2"}
          >
            <input
              type="radio"
              checked={respuestaActiva === "reembolso"}
              disabled={reembolsoBloqueado}
              onChange={() => setRespuesta("reembolso")}
            />
            Devolver el dinero (reembolso)
          </label>
          {puedeCambiar && (
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={respuestaActiva === "cambio"}
                onChange={() => setRespuesta("cambio")}
              />
              Cambio de producto
            </label>
          )}
          <label className={`flex items-center gap-2 ${venta.contactoId ? "" : "text-gray-400"}`}>
            <input
              type="radio"
              checked={respuestaActiva === "cupon"}
              disabled={!venta.contactoId}
              onChange={() => setRespuesta("cupon")}
            />
            Cupón para una compra futura
          </label>
        </div>
        {reembolsoBloqueado && (
          <p className="mt-1 pl-6 text-xs text-gray-400">
            El reembolso en dinero solo está disponible si se devuelve la venta completa (todos los
            productos, todas las unidades), porque se pagó con un cupón. Si es una garantía (producto
            defectuoso), también se puede devolver en dinero.
          </p>
        )}
        {venta.cupon && esTotal && (
          <p className="mt-1 pl-6 text-xs text-gray-400">
            Se devuelve la venta completa: se puede devolver en dinero o entregar como cupón nuevo.
            El dinero llega solo hasta lo que el cliente pagó en dinero.
          </p>
        )}
        {venta.cupon && tipo === "garantia" && !esTotal && (
          <p className="mt-1 pl-6 text-xs text-gray-400">
            Es una garantía: aunque la venta se pagó con un cupón, se puede devolver en dinero, como
            cupón nuevo o como cambio de producto, según lo que elija el cliente. El cupón con el que
            se pagó no se toca. El dinero llega solo hasta lo que el cliente pagó en dinero.
          </p>
        )}
        {!venta.contactoId && (
          <p className="mt-1 pl-6 text-xs text-gray-400">
            Esta venta no tiene un cliente del CRM asociado, así que no se puede crear un cupón.
          </p>
        )}
        {errorCatalogo && (
          <p className="mt-1 text-xs text-amber-700">
            No se pudo cargar el catálogo de productos, así que por ahora no se ofrece el cambio de
            producto ({errorCatalogo}).
          </p>
        )}

        {respuestaActiva !== "cambio" && (
          <div className="mt-4">
            <div className="grid max-w-md grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  {respuestaActiva === "cupon" ? "Monto del cupón" : "Monto del reembolso"}
                </label>
                <EntradaMoneda
                  value={montoTexto}
                  onChange={setMontoManual}
                  className="w-full rounded-lg border border-gray-300 py-2 pl-6 pr-2 text-sm focus:border-gray-500 focus:outline-none"
                />
              </div>
              {respuestaActiva === "cupon" && (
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
              )}
            </div>
            {hayProductosMarcados && tope !== null && tope > 0 && !(venta.cupon && respuestaActiva === "reembolso") && (
              <p className="mt-2 text-xs text-gray-500">
                Valor de lo devuelto: {formatoMoneda(tope)}. Ya está escrito como monto: puedes bajarlo,
                pero no subirlo.
              </p>
            )}
            {hayProductosMarcados &&
              tope !== null &&
              tope > 0 &&
              venta.cupon &&
              respuestaActiva === "reembolso" &&
              topeEnDinero !== null &&
              topeEnDinero > 0 && (
                <p className="mt-2 text-xs text-gray-500">
                  Lo que el cliente pagó en dinero por lo que devuelve: {formatoMoneda(topeEnDinero)} (el
                  valor de lo devuelto es {formatoMoneda(tope)}; el resto lo cubrió el cupón). Ya está
                  escrito como monto: puedes bajarlo, pero no subirlo. Para devolverle el valor completo,
                  entrégalo como cupón nuevo.
                </p>
              )}
            {hayProductosMarcados &&
              tope !== null &&
              tope > 0 &&
              venta.cupon &&
              respuestaActiva === "reembolso" &&
              topeEnDinero === 0 && (
                <p className="mt-2 text-xs text-amber-700">
                  Lo que se devuelve se pagó por completo con el cupón: no hay dinero que devolver.
                  Entrégalo como cupón nuevo o como cambio de producto.
                </p>
              )}
            {hayProductosMarcados && tope === 0 && (
              <p className="mt-2 text-xs text-amber-700">
                Lo que se devuelve no tiene valor porque no se cobró (ej. la unidad gratis de un 2x1): no
                hay nada que reembolsar ni convertir en cupón.
              </p>
            )}
          </div>
        )}

        {respuestaActiva === "cambio" && (
          <div className="mt-4 grid max-w-md grid-cols-2 gap-3">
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
      </section>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      <button
        type="button"
        onClick={guardar}
        disabled={guardando}
        className="mt-6 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
      >
        {guardando
          ? emiteNota
            ? "Emitiendo nota crédito..."
            : "Guardando..."
          : emiteNota
            ? "Devolver y emitir nota crédito"
            : "Registrar devolución"}
      </button>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EntradaMoneda } from "@/components/campo-moneda";
import { ahoraFecha, formatoDiaCorto, formatoFechaHora } from "@/lib/fecha";
import {
  MENSAJE_VENTA_ANULADA,
  mensajeMontoSobreElTope,
  mensajeMontoSobreLoPagado,
  repartirLoDevuelto,
  soloDevuelveElCupon,
  topeDeMonto,
  type RepartoDeLoDevuelto,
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
  // Qué pasó con el cupón con el que se pagó la venta, si usó uno.
  cupon: string | null;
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

// Cuánto vale lo que se devuelve y cuánto de eso pagó el cliente en dinero (el resto
// lo cubrió el cupón de la venta, si usó uno), con la MISMA regla con la que el
// servidor le pone tope al reembolso o al cupón (el precio promedio que el cliente
// pagó por ese producto en la venta). null si no se puede calcular.
function repartoSeleccionado(
  venta: VentaEncontrada,
  selecciones: Record<string, SeleccionItem>,
): RepartoDeLoDevuelto | null {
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
  return repartirLoDevuelto(lineasVenta, devueltos, venta.cupon?.monto ?? 0);
}

// De entrada el monto es lo que el cliente pagó en dinero por lo devuelto (en pesos
// enteros): quien registra lo puede bajar, nunca subir.
function montoSugerido(reparto: RepartoDeLoDevuelto | null): string {
  return reparto !== null && topeDeMonto(reparto.pagado) > 0 ? String(topeDeMonto(reparto.pagado)) : "";
}

// Lo que se le dice a quien registra sobre el cupón con el que se pagó la venta:
// cuánto de lo devuelto lo cubrió el cupón y qué pasa con él. Es solo una vista
// previa — quien manda es la base de datos al guardar.
export function describirElCupon(
  cupon: NonNullable<VentaEncontrada["cupon"]>,
  reparto: RepartoDeLoDevuelto | null,
): string | null {
  if (reparto === null || reparto.cupon <= 0) return null;
  const hasta = cupon.fechaVencimiento
    ? `hasta el ${formatoDiaCorto(cupon.fechaVencimiento)}`
    : "sin fecha de vencimiento";
  if (cupon.recuperable === true) {
    return `${formatoMoneda(reparto.cupon)} de lo que devuelves los cubrió el cupón: con un reembolso o un cupón nuevo, esa parte vuelve al cupón de la venta y el cliente podrá usarlo otra vez (${hasta}). Con un cambio de producto el cupón no vuelve.`;
  }
  if (cupon.recuperable === false) {
    return `${formatoMoneda(reparto.cupon)} de lo que devuelves los cubrió un cupón que ya no está vigente (venció o se canceló), así que esa parte no se puede devolver: el cliente recupera solo lo que pagó en dinero.`;
  }
  return `${formatoMoneda(reparto.cupon)} de lo que devuelves los cubrió el cupón. No se pudo revisar si sigue vigente: Datum lo decide al guardar.`;
}

// Qué pasó con el cupón de la venta, dicho al terminar. "restituido" es lo que de
// verdad guardó la base de datos (undefined si no se pudo leer).
function textoDelCuponAlTerminar(
  venta: VentaEncontrada,
  respuesta: RespuestaAlCliente,
  restituido: number | undefined,
): string | null {
  if (!venta.cupon || respuesta.resolucion === "cambio") return null;
  if (restituido === undefined) {
    return "No se pudo confirmar si el cupón de la venta volvió al cliente: revísalo en Promociones o en su perfil del CRM.";
  }
  if (restituido > 0) {
    const hasta = venta.cupon.fechaVencimiento
      ? `hasta el ${formatoDiaCorto(venta.cupon.fechaVencimiento)}`
      : "sin fecha de vencimiento";
    return `Del cupón que se usó en esa venta volvieron ${formatoMoneda(restituido)} al cliente: ya puede usarlos otra vez (${hasta}).`;
  }
  return venta.cupon.recuperable === false
    ? "El cupón que se usó en esa venta ya no estaba vigente, así que su parte no volvió al cliente."
    : "Esta devolución no devolvió nada del cupón de la venta.";
}

function resumenDeLaRespuesta(respuesta: RespuestaAlCliente, catalogo: ItemCatalogo[]): string {
  if (respuesta.resolucion === "reembolso") {
    // Un reembolso de $0: el cliente no había puesto dinero por lo que devolvió (todo
    // lo cubrió el cupón), así que solo vuelve el cupón.
    if (!respuesta.montoReembolso) {
      return "Se resolvió devolviendo solo el cupón: el cliente no había puesto dinero por esos productos.";
    }
    return `Se resolvió con un reembolso de ${formatoMoneda(respuesta.montoReembolso)}.`;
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
  const [respuesta, setRespuesta] = useState<Respuesta>("reembolso");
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
    let respuestaCliente: RespuestaAlCliente;
    if (respuesta === "cambio") {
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
      const reparto = repartoSeleccionado(venta, selecciones);
      const monto = Number(montoManual ?? montoSugerido(reparto)) || 0;
      if (respuesta === "cupon" && !venta.contactoId) {
        setError("Esta venta no tiene un cliente del CRM asociado — no se puede crear un cupón.");
        return;
      }
      // Si el cliente no puso dinero por lo que devuelve (todo lo cubrió el cupón), el
      // reembolso es de $0: solo vuelve el cupón. Un cupón nuevo nunca puede ser de $0.
      const reembolsoSoloDelCupon = respuesta === "reembolso" && soloDevuelveElCupon(reparto);
      if (monto <= 0 && !reembolsoSoloDelCupon) {
        setError(
          respuesta === "cupon"
            ? "El monto del cupón debe ser mayor a cero."
            : "El monto del reembolso debe ser mayor a cero.",
        );
        return;
      }
      if (reparto !== null && monto > topeDeMonto(reparto.pagado)) {
        setError(
          reparto.cupon > 0
            ? mensajeMontoSobreLoPagado(topeDeMonto(reparto.pagado))
            : mensajeMontoSobreElTope(topeDeMonto(reparto.pagado)),
        );
        return;
      }
      respuestaCliente =
        respuesta === "cupon"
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
        cupon: textoDelCuponAlTerminar(venta, respuestaCliente, resultado.cuponRestituido),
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
        {exito.cupon && <p className="mt-3 text-sm text-gray-700">{exito.cupon}</p>}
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

  const reparto = repartoSeleccionado(venta, selecciones);
  const valorDevuelto = reparto?.valor ?? null;
  // Lo máximo que se puede dar en dinero (o en un cupón nuevo): lo que el cliente pagó.
  const tope = reparto !== null ? topeDeMonto(reparto.pagado) : null;
  const montoTexto = montoManual ?? montoSugerido(reparto);
  // El cliente no puso dinero por lo que devuelve (todo lo cubrió el cupón): solo vuelve el cupón.
  const soloCupon = soloDevuelveElCupon(reparto);
  const hayProductosMarcados = venta.items.some((item) => selecciones[item.ventaItemId]?.seleccionado);
  const puedeCambiar = catalogo.length > 0;
  // Con factura electrónica, reembolsar o dar un cupón emite la nota crédito.
  const emiteNota = Boolean(venta.facturaElectronica) && respuesta !== "cambio";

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
            Esta venta se pagó en parte con un cupón de {formatoMoneda(venta.cupon.monto)}.
          </span>{" "}
          Solo se devuelve en dinero (o en un cupón nuevo) lo que el cliente pagó; la parte que cubrió el
          cupón vuelve al cupón, si todavía está vigente.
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
        {hayProductosMarcados && venta.cupon && reparto !== null && reparto.cupon > 0 && (
          <p className="mt-1 text-xs text-gray-500">
            De eso, el cliente pagó {formatoMoneda(reparto.pagado)} en dinero.{" "}
            {describirElCupon(venta.cupon, reparto)}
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
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={respuesta === "reembolso"}
              onChange={() => setRespuesta("reembolso")}
            />
            {soloCupon
              ? "Devolver el cupón al cliente (no hay dinero que reembolsar)"
              : "Devolver el dinero (reembolso)"}
          </label>
          {puedeCambiar && (
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={respuesta === "cambio"}
                onChange={() => setRespuesta("cambio")}
              />
              Cambio de producto
            </label>
          )}
          <label
            className={`flex items-center gap-2 ${venta.contactoId && !soloCupon ? "" : "text-gray-400"}`}
          >
            <input
              type="radio"
              checked={respuesta === "cupon"}
              disabled={!venta.contactoId || soloCupon}
              onChange={() => setRespuesta("cupon")}
            />
            Cupón para una compra futura
          </label>
        </div>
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

        {respuesta !== "cambio" && (
          <div className="mt-4">
            {/* Si el cliente no puso dinero por lo que devuelve, no hay monto que escribir:
                solo vuelve el cupón. */}
            {!(respuesta === "reembolso" && soloCupon) && (
              <div className="grid max-w-md grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    {respuesta === "cupon" ? "Monto del cupón" : "Monto del reembolso"}
                  </label>
                  <EntradaMoneda
                    value={montoTexto}
                    onChange={setMontoManual}
                    className="w-full rounded-lg border border-gray-300 py-2 pl-6 pr-2 text-sm focus:border-gray-500 focus:outline-none"
                  />
                </div>
                {respuesta === "cupon" && (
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
            )}
            {hayProductosMarcados && tope !== null && tope > 0 && (
              <p className="mt-2 text-xs text-gray-500">
                {venta.cupon ? "Lo que el cliente pagó en dinero por lo devuelto" : "Valor de lo devuelto"}:{" "}
                {formatoMoneda(tope)}. Ya está escrito como monto: puedes bajarlo, pero no subirlo.
              </p>
            )}
            {hayProductosMarcados && tope === 0 && soloCupon && (
              <p className="mt-2 text-xs text-gray-600">
                El cliente pagó esto por completo con el cupón, así que no hay dinero que reembolsar ni
                que convertir en un cupón nuevo. Al guardar, el cupón vuelve a estar disponible
                {venta.cupon?.recuperable === false ? " — salvo que ya no esté vigente, y entonces no vuelve" : ""}.
              </p>
            )}
            {hayProductosMarcados && tope === 0 && !soloCupon && (
              <p className="mt-2 text-xs text-amber-700">
                Lo que se devuelve no tiene valor porque no se cobró (ej. la unidad gratis de un 2x1): no
                hay nada que reembolsar ni convertir en cupón.
              </p>
            )}
          </div>
        )}

        {respuesta === "cambio" && (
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

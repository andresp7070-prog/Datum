import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { formatoDiaCorto, formatoFechaHora } from "@/lib/fecha";
import { repartirLoDevuelto } from "@/lib/devoluciones";
import { VentasTabs } from "../ventas-tabs";
import { ResolverDevolucionForm } from "./resolver-devolucion-form";

type ItemDevolucion = {
  id: string;
  item_id: string | null;
  cantidad: number;
  estado_producto: "buen_estado" | "danado";
  nombre_libre: string | null;
  inventario_items: { nombre: string } | null;
};

type LineaVenta = {
  item_id: string | null;
  nombre_libre: string | null;
  cantidad: number;
  precio_unitario: number;
};

type Devolucion = {
  id: string;
  venta_id: string;
  tipo: "devolucion" | "garantia";
  motivo: string | null;
  fecha: string;
  estado: "pendiente" | "aceptada" | "rechazada";
  resolucion: "reembolso" | "cambio" | "cupon" | null;
  monto_reembolso: number | null;
  contacto_id: string | null;
  ventas: {
    numero_venta: number | null;
    cliente_nombre: string | null;
    monto: number;
    ventas_items: LineaVenta[];
    facturas_electronicas: FacturaDeVenta[];
  } | null;
  devoluciones_items: ItemDevolucion[];
  cupones: { monto: number; fecha_vencimiento: string | null }[];
};

type FacturaDeVenta = {
  numero_factus: string | null;
  estado: string;
  created_at: string;
};

// Las notas crédito que Datum emitió al aceptar una devolución (tabla
// notas_credito_devoluciones) — solo las validadas.
type NotaCreditoDevolucion = {
  devolucion_id: string;
  numero_factus: string | null;
  link_publico: string | null;
  link_qr: string | null;
  created_at: string;
};

const etiquetaEstado: Record<string, string> = {
  pendiente: "Pendiente",
  aceptada: "Aceptada",
  rechazada: "Rechazada",
};

const colorEstado: Record<string, string> = {
  pendiente: "bg-amber-50 text-amber-700",
  aceptada: "bg-green-50 text-green-700",
  rechazada: "bg-red-50 text-red-700",
};

const etiquetaTipo: Record<string, string> = {
  devolucion: "Devolución",
  garantia: "Garantía",
};

const ordenEstado: Record<string, number> = { pendiente: 0, aceptada: 1, rechazada: 2 };

// Lo que pagó el cliente por unidad en la venta original. Es un promedio
// ponderado porque el mismo producto puede aparecer en más de una línea de la
// venta (ej. un 2x1: una línea a precio completo y otra en $0).
function precioUnitarioDeItem(item: ItemDevolucion, lineas: LineaVenta[]): number | null {
  const coincidentes = lineas.filter((linea) =>
    item.item_id
      ? linea.item_id === item.item_id
      : linea.item_id === null &&
        item.nombre_libre !== null &&
        linea.nombre_libre === item.nombre_libre,
  );
  const unidades = coincidentes.reduce((suma, linea) => suma + Number(linea.cantidad), 0);
  if (unidades === 0) return null;
  const total = coincidentes.reduce(
    (suma, linea) => suma + Number(linea.cantidad) * Number(linea.precio_unitario),
    0,
  );
  return total / unidades;
}

export default async function DevolucionesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("empresa_id")
    .eq("id", user.id)
    .single();

  if (!perfil?.empresa_id) {
    return (
      <p className="text-red-600">
        Tu usuario no tiene una empresa asignada. Pídele a un administrador que la configure.
      </p>
    );
  }

  // Ninguna depende de la otra — todas solo necesitan empresa_id. Las notas
  // crédito, y lo del cupón (qué ventas se pagaron con uno y cuánto volvió a cada
  // cupón), van en sus propias consultas (y no dentro de la de devoluciones) a
  // propósito: si una falla, la lista de devoluciones sigue cargando y solo se
  // pierde ese dato (y se avisa).
  const [{ data, error: errorDevoluciones }, { data: catalogo }, notas, ventasConCupon, restituciones] =
    await Promise.all([
    supabase
      .from("devoluciones")
      .select(
        "id, tipo, motivo, fecha, estado, resolucion, monto_reembolso, contacto_id, ventas ( numero_venta, cliente_nombre, monto, ventas_items ( item_id, nombre_libre, cantidad, precio_unitario ), facturas_electronicas ( numero_factus, estado, created_at ) ), devoluciones_items ( id, item_id, cantidad, estado_producto, nombre_libre, inventario_items ( nombre ) ), cupones ( monto, fecha_vencimiento ), venta_id",
      )
      .eq("empresa_id", perfil.empresa_id)
      .order("fecha", { ascending: false }),
    supabase
      .from("inventario_items")
      .select("id, nombre, cantidad, precio_venta")
      .eq("empresa_id", perfil.empresa_id)
      .eq("tipo", "producto")
      .order("nombre"),
    supabase
      .from("notas_credito_devoluciones")
      .select("devolucion_id, numero_factus, link_publico, link_qr, created_at")
      .eq("estado", "validada")
      .order("created_at", { ascending: false }),
    // Las ventas que se pagaron en parte con un cupón, y cuánto cubrió el cupón.
    supabase
      .from("ventas")
      .select("id, cupon_monto")
      .eq("empresa_id", perfil.empresa_id)
      .gt("cupon_monto", 0),
    // Cuánto del cupón de la venta volvió al cliente con cada devolución.
    supabase
      .from("devoluciones")
      .select("id, cupon_restituido")
      .eq("empresa_id", perfil.empresa_id)
      .gt("cupon_restituido", 0),
  ]);

  if (errorDevoluciones) {
    return (
      <div>
        <VentasTabs />
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          No se pudieron cargar las devoluciones: {errorDevoluciones.message}
        </p>
      </div>
    );
  }

  const devoluciones = ((data ?? []) as unknown as Devolucion[]).sort(
    (a, b) => ordenEstado[a.estado] - ordenEstado[b.estado],
  );

  // La nota crédito más reciente (validada) de cada devolución.
  const notaPorDevolucion = new Map<string, NotaCreditoDevolucion>();
  for (const nota of (notas.data ?? []) as NotaCreditoDevolucion[]) {
    if (!notaPorDevolucion.has(nota.devolucion_id)) notaPorDevolucion.set(nota.devolucion_id, nota);
  }

  // Cuánto cubrió un cupón en cada venta que se pagó con uno, y cuánto de ese cupón
  // volvió al cliente con cada devolución. Si alguna de las dos consultas falló, la
  // lista sigue completa y solo se avisa.
  const cuponPorVenta = new Map<string, number>(
    ((ventasConCupon.data ?? []) as { id: string; cupon_monto: number | string }[]).map((venta) => [
      venta.id,
      Number(venta.cupon_monto),
    ]),
  );
  const restituidoPorDevolucion = new Map<string, number>(
    ((restituciones.data ?? []) as { id: string; cupon_restituido: number | string }[]).map((fila) => [
      fila.id,
      Number(fila.cupon_restituido),
    ]),
  );
  const errorCupones = ventasConCupon.error?.message ?? restituciones.error?.message ?? null;

  function formatoMoneda(valor: number) {
    return valor.toLocaleString("es-CO", { style: "currency", currency: "COP" });
  }

  return (
    <div>
      <VentasTabs />

      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Devoluciones y garantías</h1>
          <p className="mt-1 text-sm text-gray-500">
            Este es el historial. Cada devolución se registra de una vez con «Nueva devolución» (o
            desde una venta del Historial): vuelve el inventario, se le responde al cliente y, si la
            venta tiene factura electrónica, se emite la nota crédito.
          </p>
        </div>
        <Link
          href="/ventas/devoluciones/nueva"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium whitespace-nowrap text-white hover:bg-accent-hover"
        >
          Nueva devolución
        </Link>
      </div>

      {notas.error && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
          No se pudieron cargar las notas crédito emitidas ({notas.error.message}). La lista de
          devoluciones está completa, pero no se ven los enlaces a las notas.
        </p>
      )}
      {errorCupones && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
          No se pudo revisar qué ventas se pagaron con un cupón ({errorCupones}). La lista de
          devoluciones está completa, pero no se ve lo que pasó con esos cupones.
        </p>
      )}

      {devoluciones.length === 0 ? (
        <p className="text-gray-400">Todavía no hay devoluciones registradas.</p>
      ) : (
        <ul className="space-y-3">
          {devoluciones.map((devolucion) => {
            const lineasVenta = devolucion.ventas?.ventas_items ?? [];
            const productos = devolucion.devoluciones_items.map((item) => ({
              id: item.id,
              nombre: item.inventario_items?.nombre ?? item.nombre_libre ?? "Producto eliminado",
              cantidad: Number(item.cantidad),
              precio: precioUnitarioDeItem(item, lineasVenta),
            }));
            const conPrecio = productos.flatMap((producto) =>
              producto.precio === null ? [] : [{ ...producto, precio: producto.precio }],
            );
            const valorDevuelto =
              productos.length > 0 && conPrecio.length === productos.length
                ? conPrecio.reduce((suma, producto) => suma + producto.cantidad * producto.precio, 0)
                : null;

            // Si la venta se pagó en parte con un cupón: de lo devuelto, cuánto pagó el
            // cliente en dinero y cuánto cubrió el cupón (la misma cuenta del formulario).
            const cuponEnVenta = cuponPorVenta.get(devolucion.venta_id) ?? 0;
            const reparto =
              cuponEnVenta > 0
                ? repartirLoDevuelto(
                    lineasVenta.map((linea, indice) => ({ id: String(indice), ...linea })),
                    devolucion.devoluciones_items.map((item) => ({
                      item_id: item.item_id,
                      nombre_libre: item.nombre_libre,
                      cantidad: item.cantidad,
                    })),
                    cuponEnVenta,
                  )
                : null;
            const cuponRestituido = restituidoPorDevolucion.get(devolucion.id) ?? 0;

            // La factura electrónica de la venta (la validada más reciente) y la
            // nota crédito que Datum emitió por esta devolución, si ya la emitió.
            const facturaElectronica = (devolucion.ventas?.facturas_electronicas ?? [])
              .filter((f) => f.estado === "validada" && f.numero_factus)
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
            const notaCredito = notaPorDevolucion.get(devolucion.id);

            return (
              <li key={devolucion.id} className="rounded-xl border border-gray-200 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {etiquetaTipo[devolucion.tipo]} — Venta #{devolucion.ventas?.numero_venta ?? "—"}
                      {devolucion.ventas?.cliente_nombre
                        ? ` · ${devolucion.ventas.cliente_nombre}`
                        : ""}
                    </p>
                    <p className="text-xs text-gray-400">
                      {formatoFechaHora(devolucion.fecha)}
                      {devolucion.ventas &&
                        ` · Total de la venta: ${formatoMoneda(Number(devolucion.ventas.monto))}`}
                    </p>
                    <ul className="mt-1 space-y-0.5">
                      {productos.map((producto) => (
                        <li key={producto.id} className="text-xs text-gray-500">
                          {producto.nombre} ×{producto.cantidad}
                          {producto.precio !== null &&
                            ` · ${formatoMoneda(producto.precio)} c/u · ${formatoMoneda(producto.precio * producto.cantidad)}`}
                        </li>
                      ))}
                    </ul>
                    {valorDevuelto !== null && (
                      <p className="mt-1 text-xs font-medium text-gray-700">
                        Valor de lo devuelto: {formatoMoneda(valorDevuelto)}
                      </p>
                    )}
                    {reparto !== null && reparto.cupon > 0 && (
                      <p className="mt-1 text-xs text-gray-500">
                        La venta se pagó en parte con un cupón: de eso, el cliente pagó{" "}
                        {formatoMoneda(reparto.pagado)} en dinero y {formatoMoneda(reparto.cupon)} los cubrió
                        el cupón.
                      </p>
                    )}
                    {devolucion.motivo && (
                      <p className="mt-1 text-xs text-gray-500">Motivo: {devolucion.motivo}</p>
                    )}
                    {devolucion.estado === "aceptada" && (
                      <p className="mt-1 text-xs text-gray-500">
                        Resuelta con {devolucion.resolucion === "reembolso" && "reembolso"}
                        {devolucion.resolucion === "cambio" && "cambio de producto"}
                        {devolucion.resolucion === "cupon" && "cupón"}
                        {devolucion.resolucion === "reembolso" &&
                          devolucion.monto_reembolso !== null &&
                          (Number(devolucion.monto_reembolso) === 0
                            ? " (solo se devolvió el cupón: el cliente no había puesto dinero por esto)"
                            : ` de ${formatoMoneda(Number(devolucion.monto_reembolso))}`)}
                      </p>
                    )}
                    {devolucion.estado === "aceptada" && cuponRestituido > 0 && (
                      <p className="mt-1 text-xs text-gray-500">
                        Del cupón con el que se pagó la venta volvieron {formatoMoneda(cuponRestituido)} al
                        cliente: ya puede usarlos otra vez.
                      </p>
                    )}
                    {devolucion.estado === "aceptada" &&
                      cuponRestituido === 0 &&
                      reparto !== null &&
                      reparto.cupon > 0 &&
                      devolucion.resolucion !== "cambio" &&
                      !errorCupones && (
                        <p className="mt-1 text-xs text-gray-400">
                          La parte pagada con cupón ({formatoMoneda(reparto.cupon)}) no volvió: el cupón ya no
                          estaba vigente cuando se aceptó.
                        </p>
                      )}
                    {devolucion.resolucion === "cupon" && devolucion.cupones[0] && (
                      <p className="mt-1 text-xs text-gray-500">
                        Cupón de {formatoMoneda(Number(devolucion.cupones[0].monto))}
                        {devolucion.cupones[0].fecha_vencimiento
                          ? `, vence el ${formatoDiaCorto(devolucion.cupones[0].fecha_vencimiento)}`
                          : ", sin fecha de vencimiento"}
                        . Lo ves en Promociones y en el perfil del cliente en CRM.
                      </p>
                    )}
                    {facturaElectronica && devolucion.estado === "pendiente" && (
                      <p className="mt-1 text-xs text-gray-500">
                        Esta venta tiene factura electrónica {facturaElectronica.numero_factus}: al
                        aceptar la devolución con reembolso o cupón, Datum emite la nota crédito ante la
                        DIAN.
                      </p>
                    )}
                    {notaCredito && (
                      <p className="mt-1 text-xs text-gray-500">
                        Nota crédito {notaCredito.numero_factus} emitida ante la DIAN
                        {notaCredito.link_publico && (
                          <>
                            {" · "}
                            <a
                              href={notaCredito.link_publico}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline hover:text-gray-700"
                            >
                              Ver nota
                            </a>
                          </>
                        )}
                        {notaCredito.link_qr && (
                          <>
                            {" · "}
                            <a
                              href={notaCredito.link_qr}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline hover:text-gray-700"
                            >
                              Verificar ante la DIAN
                            </a>
                          </>
                        )}
                      </p>
                    )}
                    {!notaCredito &&
                      !notas.error &&
                      facturaElectronica &&
                      devolucion.estado === "aceptada" && (
                        <p className="mt-1 text-xs text-gray-400">
                          {devolucion.resolucion === "cambio"
                            ? "Un cambio de producto no genera nota crédito."
                            : "Esta devolución no tiene una nota crédito emitida desde Datum."}
                        </p>
                      )}
                  </div>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium whitespace-nowrap ${colorEstado[devolucion.estado]}`}
                  >
                    {etiquetaEstado[devolucion.estado]}
                  </span>
                </div>

                {devolucion.estado === "pendiente" && (
                  <>
                    <p className="mt-3 text-xs text-gray-500">
                      Quedó pendiente de resolver (viene de antes, o algo falló al terminarla). Acéptala
                      con reembolso, cambio o cupón, o recházala si ya no aplica.
                    </p>
                    <ResolverDevolucionForm
                      devolucionId={devolucion.id}
                      tieneCliente={devolucion.contacto_id !== null}
                      catalogo={catalogo ?? []}
                      valorPagado={reparto !== null ? reparto.pagado : valorDevuelto}
                      parteCupon={reparto?.cupon ?? 0}
                      facturaNumero={facturaElectronica?.numero_factus ?? null}
                    />
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

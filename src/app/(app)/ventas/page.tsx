import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { obtenerContextoPunto } from "@/lib/puntos";
import { VentasTabs } from "./ventas-tabs";
import { DescargarCsv } from "@/components/descargar-csv";
import { BotonAnularNotaCredito } from "./boton-anular-nota-credito";
import { BotonAgregarNotaDebito } from "./boton-agregar-nota-debito";

type ItemLinea = {
  cantidad: number;
  nombre_libre: string | null;
  inventario_items: { nombre: string } | null;
};

type NotaCreditoElectronica = {
  estado: string;
  created_at: string;
};

type NotaDebitoElectronica = {
  estado: string;
  numero_factus: string | null;
  link_publico: string | null;
  created_at: string;
};

type FacturaElectronica = {
  estado: string;
  link_publico: string | null;
  link_qr: string | null;
  created_at: string;
  notas_credito_electronicas: NotaCreditoElectronica[];
  notas_debito_electronicas: NotaDebitoElectronica[];
};

type Venta = {
  id: string;
  numero_venta: number | null;
  fecha: string;
  monto: number;
  anulada: boolean;
  cliente_nombre: string | null;
  metodo_pago: string | null;
  ventas_items: ItemLinea[];
  facturas_electronicas: FacturaElectronica[];
};

const etiquetaMetodoPago: Record<string, string> = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
  nequi: "Nequi",
  daviplata: "Daviplata",
  bre_b: "Bre-B",
  otro: "Otro",
};

export default async function VentasPage({
  searchParams,
}: {
  searchParams: Promise<{ guardada?: string }>;
}) {
  const { guardada } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("empresa_id, punto_venta_id, empresas ( permite_apartados )")
    .eq("id", user.id)
    .single();

  if (!perfil?.empresa_id) {
    return (
      <p className="text-red-600">
        Tu usuario no tiene una empresa asignada. Pídele a un administrador que la configure.
      </p>
    );
  }

  const { puntoSeleccionado } = await obtenerContextoPunto(
    supabase,
    perfil.empresa_id,
    perfil.punto_venta_id,
  );

  // La relación empresa_id -> empresas.id es uno-a-uno; Supabase la tipa como
  // arreglo por falta de tipos generados, pero en tiempo de ejecución es un objeto.
  const empresa = perfil.empresas as unknown as { permite_apartados: boolean } | null;
  const permiteApartados = Boolean(empresa?.permite_apartados);

  // El historial muestra solo el último mes (30 días corridos) — para ver
  // más atrás está el CSV, que exporta todo lo que se ve en pantalla.
  const haceUnMes = new Date();
  haceUnMes.setDate(haceUnMes.getDate() - 30);

  let query = supabase
    .from("ventas")
    .select(
      "id, numero_venta, fecha, monto, anulada, cliente_nombre, metodo_pago, ventas_items ( cantidad, nombre_libre, inventario_items ( nombre ) ), facturas_electronicas ( estado, link_publico, link_qr, created_at, notas_credito_electronicas ( estado, created_at ), notas_debito_electronicas ( estado, numero_factus, link_publico, created_at ) )",
    )
    .eq("empresa_id", perfil.empresa_id)
    .gte("fecha", haceUnMes.toISOString())
    .order("fecha", { ascending: false });

  if (puntoSeleccionado) query = query.eq("punto_venta_id", puntoSeleccionado);

  const { data, error: errorVentas } = await query;

  // Antes, un error acá (de cualquier tipo) quedaba en silencio: "data"
  // caía en null y la pantalla mostraba "Todavía no hay ventas
  // registradas", exactamente igual que si de verdad no hubiera ninguna —
  // sin ningún aviso de que la consulta había fallado.
  if (errorVentas) {
    return (
      <div>
        <VentasTabs permiteApartados={permiteApartados} />
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          No se pudo cargar el historial de ventas: {errorVentas.message}
        </p>
      </div>
    );
  }

  const ventas = (data ?? []) as unknown as Venta[];

  const diaColombia = (fechaIso: string) =>
    new Date(fechaIso).toLocaleDateString("en-CA", { timeZone: "America/Bogota" });

  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });

  // Una venta anulada (nota crédito) no cuenta en ninguna de estas cifras —
  // esa plata ya no entró de verdad — pero sigue viéndose en la lista de
  // abajo, marcada "Factura anulada", para no perder el rastro.
  const ventasHoy = ventas.filter((venta) => diaColombia(venta.fecha) === hoy && !venta.anulada);
  const totalVentasHoy = ventasHoy.length;
  const totalVendidoHoy = ventasHoy.reduce((suma, venta) => suma + Number(venta.monto), 0);

  const vendidoPorDia: Record<string, number> = {};
  for (const venta of ventas) {
    if (venta.anulada) continue;
    const dia = diaColombia(venta.fecha);
    vendidoPorDia[dia] = (vendidoPorDia[dia] ?? 0) + Number(venta.monto);
  }
  const diasAnteriores = Object.entries(vendidoPorDia).filter(([dia]) => dia !== hoy);
  const promedioDiario =
    diasAnteriores.length > 0
      ? diasAnteriores.reduce((suma, [, monto]) => suma + monto, 0) / diasAnteriores.length
      : null;

  const diferenciaPromedio =
    promedioDiario !== null && promedioDiario > 0
      ? Math.round(((totalVendidoHoy - promedioDiario) / promedioDiario) * 100)
      : null;

  const filasCsv = ventas.map((venta) => ({
    fecha: new Date(venta.fecha).toLocaleString("es-CO"),
    cliente: venta.cliente_nombre ?? "",
    monto: Number(venta.monto),
    metodo_pago: venta.metodo_pago ? (etiquetaMetodoPago[venta.metodo_pago] ?? venta.metodo_pago) : "",
    productos: venta.ventas_items
      .map(
        (item) =>
          `${item.inventario_items?.nombre ?? item.nombre_libre ?? "Producto eliminado"} x${item.cantidad}`,
      )
      .join("; "),
  }));

  return (
    <div>
      <VentasTabs permiteApartados={permiteApartados} />

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Ventas</h1>
          <p className="text-xs text-gray-400">Mostrando el último mes</p>
        </div>
        <div className="flex gap-2">
          <DescargarCsv
            filas={filasCsv}
            columnas={[
              { clave: "fecha", titulo: "Fecha" },
              { clave: "cliente", titulo: "Cliente" },
              { clave: "monto", titulo: "Monto" },
              { clave: "metodo_pago", titulo: "Método de pago" },
              { clave: "productos", titulo: "Productos" },
            ]}
            nombreArchivo="ventas.csv"
          />
          <Link
            href="/ventas/nueva"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Agregar venta
          </Link>
        </div>
      </div>

      {guardada === "1" && (
        <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          Venta registrada correctamente.
        </p>
      )}

      <div className="mb-6 grid grid-cols-2 gap-4 sm:w-96">
        <div className="rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400">Ventas de hoy</p>
          <p className="text-lg font-semibold text-gray-900">{totalVentasHoy}</p>
        </div>
        <div className="rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400">Vendido hoy</p>
          <p className="text-lg font-semibold text-gray-900">
            {totalVendidoHoy.toLocaleString("es-CO", { style: "currency", currency: "COP" })}
          </p>
          {diferenciaPromedio !== null ? (
            <p
              className={`mt-1 text-xs font-medium ${
                diferenciaPromedio > 0
                  ? "text-green-600"
                  : diferenciaPromedio < 0
                    ? "text-red-600"
                    : "text-gray-400"
              }`}
            >
              {diferenciaPromedio > 0 && `▲ ${diferenciaPromedio}% sobre el promedio`}
              {diferenciaPromedio < 0 && `▼ ${Math.abs(diferenciaPromedio)}% bajo el promedio`}
              {diferenciaPromedio === 0 && "Igual al promedio"}
            </p>
          ) : (
            <p className="mt-1 text-xs text-gray-400">Aún no hay suficientes días para comparar</p>
          )}
        </div>
      </div>

      {ventas.length === 0 ? (
        <p className="text-gray-400">Todavía no hay ventas registradas.</p>
      ) : (
        <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
          {ventas.map((venta) => {
            const productos = venta.ventas_items
              .map(
                (item) =>
                  `${item.inventario_items?.nombre ?? item.nombre_libre ?? "Producto eliminado"} ×${item.cantidad}`,
              )
              .join(", ");

            // Si se facturó más de una vez (ej. un rechazo y luego un
            // reintento exitoso), se muestra la validada más reciente —
            // mismo criterio que facturas_electronicas no sobrescribe
            // intentos anteriores (ver schema.sql).
            const facturaValidada = venta.facturas_electronicas
              .filter((f) => f.estado === "validada" && f.link_publico)
              .sort(
                (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
              )[0];

            const yaAnulada = facturaValidada?.notas_credito_electronicas.some(
              (n) => n.estado === "validada",
            );

            // A diferencia de la nota crédito, una venta puede tener
            // varias notas débito a lo largo del tiempo — se listan
            // todas, más reciente primero, en vez de solo la última.
            const notasDebitoValidadas = (facturaValidada?.notas_debito_electronicas ?? [])
              .filter((n) => n.estado === "validada")
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

            return (
              <li key={venta.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {venta.cliente_nombre ?? "Cliente sin nombre"}
                    {venta.numero_venta !== null && (
                      <span className="ml-2 font-normal text-gray-400">#{venta.numero_venta}</span>
                    )}
                  </p>
                  <p className="text-xs text-gray-400">{new Date(venta.fecha).toLocaleString("es-CO")}</p>
                  <p className="mt-1 text-xs text-gray-500">{productos || "Sin productos"}</p>
                </div>
                <div className="text-right">
                  <span className="whitespace-nowrap font-medium text-gray-900">
                    {Number(venta.monto).toLocaleString("es-CO", {
                      style: "currency",
                      currency: "COP",
                    })}
                  </span>
                  {venta.metodo_pago && (
                    <p className="text-xs text-gray-400">
                      {etiquetaMetodoPago[venta.metodo_pago] ?? venta.metodo_pago}
                    </p>
                  )}
                  {facturaValidada && (
                    <a
                      href={facturaValidada.link_publico!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block text-xs text-gray-400 underline hover:text-gray-600"
                    >
                      Ver factura
                    </a>
                  )}
                  {facturaValidada?.link_qr && (
                    <a
                      href={facturaValidada.link_qr}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block text-xs text-gray-400 underline hover:text-gray-600"
                    >
                      Verificar ante la DIAN
                    </a>
                  )}
                  {facturaValidada && !yaAnulada && <BotonAnularNotaCredito ventaId={venta.id} />}
                  {yaAnulada && <p className="mt-1 text-xs text-gray-400">Factura anulada</p>}
                  {facturaValidada && !yaAnulada && <BotonAgregarNotaDebito ventaId={venta.id} />}
                  {notasDebitoValidadas.map((nota) => (
                    <a
                      key={nota.created_at}
                      href={nota.link_publico ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block text-xs text-gray-400 underline hover:text-gray-600"
                    >
                      Ver nota débito {nota.numero_factus}
                    </a>
                  ))}
                  <Link
                    href={`/ventas/devoluciones/nueva?ventaId=${venta.id}`}
                    className="mt-1 block text-xs text-gray-400 underline hover:text-gray-600"
                  >
                    Devolución
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { obtenerContextoPunto } from "@/lib/puntos";
import { ahoraFecha, formatoDiaCorto, formatoFecha } from "@/lib/fecha";
import { DescargarCsv } from "@/components/descargar-csv";
import {
  agruparUsosPorCupon,
  estadoCupon,
  montoPerdidoDelCupon,
  restituidoPorVenta,
  type UsoDeCupon,
} from "@/lib/cupones";

type Promocion = {
  id: string;
  nombre: string;
  codigo: string | null;
  tipo_promocion: string;
  fecha_inicio: string;
  fecha_fin: string;
  activo: boolean;
  punto_venta_id: string | null;
};

type Cupon = {
  id: string;
  monto: number;
  monto_usado: number;
  fecha_vencimiento: string | null;
  estado: "activo" | "usado" | "vencido" | "cancelado";
  created_at: string;
  crm_contactos: { nombre: string } | null;
  devoluciones: { ventas: { numero_venta: number | null } | null } | null;
};

function formatoMoneda(valor: number) {
  return valor.toLocaleString("es-CO", { style: "currency", currency: "COP" });
}

const etiquetaTipo: Record<string, string> = {
  descuento_porcentaje: "Descuento %",
  descuento_fijo: "Descuento fijo",
  "2x1": "2x1",
  lleve_x_gratis: "Lleve X gratis",
  fidelidad: "Fidelidad",
};

function estadoPromocion(p: Promocion) {
  if (!p.activo) return { etiqueta: "Desactivada", clase: "text-gray-400" };
  const hoy = ahoraFecha();
  if (hoy < p.fecha_inicio) return { etiqueta: "Programada", clase: "text-amber-600" };
  if (hoy > p.fecha_fin) return { etiqueta: "Finalizada", clase: "text-gray-400" };
  return { etiqueta: "Activa ahora", clase: "text-green-700" };
}

export default async function PromocionesPage() {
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

  const { puntoSeleccionado, puntosVenta } = await obtenerContextoPunto(
    supabase,
    perfil.empresa_id,
    null,
  );
  const nombrePorPunto = new Map(puntosVenta.map((p) => [p.id, p.nombre]));

  let query = supabase
    .from("promociones")
    .select("id, nombre, codigo, tipo_promocion, fecha_inicio, fecha_fin, activo, punto_venta_id")
    .eq("empresa_id", perfil.empresa_id)
    .order("fecha_inicio", { ascending: false });

  // Con un punto elegido: sus promociones propias + las que aplican a todos
  // los puntos (punto_venta_id null). Con "todos los puntos", se ven todas.
  if (puntoSeleccionado) {
    query = query.or(`punto_venta_id.is.null,punto_venta_id.eq.${puntoSeleccionado}`);
  }

  const [
    { data, error: errorPromociones },
    { data: dataCupones, error: errorCupones },
    { data: dataUsos, error: errorUsos },
    { data: dataRestituido, error: errorRestituido },
  ] = await Promise.all([
    query,
    supabase
      .from("cupones")
      .select(
        "id, monto, monto_usado, fecha_vencimiento, estado, created_at, crm_contactos ( nombre ), devoluciones ( ventas ( numero_venta ) )",
      )
      .eq("empresa_id", perfil.empresa_id)
      .order("created_at", { ascending: false }),
    // En qué ventas se usó cada cupón. Consulta aparte: si falla, la lista de cupones
    // sigue completa y solo se pierde ese detalle (y se avisa).
    supabase
      .from("ventas")
      .select("id, numero_venta, fecha, cupon_id, cupon_monto, anulada")
      .eq("empresa_id", perfil.empresa_id)
      .not("cupon_id", "is", null)
      .order("fecha", { ascending: false }),
    // Cuánto del cupón de una venta volvió al cliente porque la venta se devolvió.
    // También aparte y no fatal.
    supabase
      .from("devoluciones")
      .select("venta_id, cupon_restituido")
      .eq("empresa_id", perfil.empresa_id)
      .gt("cupon_restituido", 0),
  ]);
  const restituidoPorLaVenta = restituidoPorVenta(
    (dataRestituido ?? []) as { venta_id: string; cupon_restituido: number | string }[],
  );
  const usosPorCupon = agruparUsosPorCupon(
    ((dataUsos ?? []) as unknown as UsoDeCupon[]).map((uso) => ({
      ...uso,
      restituido: restituidoPorLaVenta.get(uso.id) ?? 0,
    })),
  );

  const promociones = (data ?? []) as Promocion[];

  const hoyColombia = ahoraFecha();
  const cupones = ((dataCupones ?? []) as unknown as Cupon[])
    .map((cupon) => ({ cupon, estado: estadoCupon(cupon, hoyColombia) }))
    .sort((a, b) => Number(b.estado.vigente) - Number(a.estado.vigente));
  const cuponesVigentes = cupones.filter(({ estado }) => estado.vigente);
  const totalDisponible = cuponesVigentes.reduce(
    (suma, { cupon }) => suma + Number(cupon.monto) - Number(cupon.monto_usado),
    0,
  );

  const filasCsv = promociones.map((p) => ({
    nombre: p.nombre,
    tipo: etiquetaTipo[p.tipo_promocion] ?? p.tipo_promocion,
    codigo: p.codigo ?? "",
    fecha_inicio: p.fecha_inicio,
    fecha_fin: p.fecha_fin,
    estado: estadoPromocion(p).etiqueta,
  }));

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-900">Promociones</h1>
        <div className="flex gap-2">
          <DescargarCsv
            filas={filasCsv}
            columnas={[
              { clave: "nombre", titulo: "Nombre" },
              { clave: "tipo", titulo: "Tipo" },
              { clave: "codigo", titulo: "Código" },
              { clave: "fecha_inicio", titulo: "Fecha inicio" },
              { clave: "fecha_fin", titulo: "Fecha fin" },
              { clave: "estado", titulo: "Estado" },
            ]}
            nombreArchivo="promociones.csv"
          />
          <Link
            href="/promociones/nueva"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Agregar promoción
          </Link>
        </div>
      </div>

      {errorPromociones ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          No se pudieron cargar las promociones: {errorPromociones.message}
        </p>
      ) : promociones.length === 0 ? (
        <p className="text-gray-400">Todavía no tienes promociones registradas.</p>
      ) : (
        <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
          {promociones.map((p) => {
            const estado = estadoPromocion(p);
            return (
              <li key={p.id}>
                <Link
                  href={`/promociones/${p.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-gray-50"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">{p.nombre}</p>
                    <p className="text-xs text-gray-400">
                      {[
                        etiquetaTipo[p.tipo_promocion] ?? p.tipo_promocion,
                        p.codigo,
                        p.punto_venta_id ? nombrePorPunto.get(p.punto_venta_id) : puntosVenta.length > 0 ? "Todos los puntos" : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}{" "}
                      · {p.fecha_inicio} a {p.fecha_fin}
                    </p>
                  </div>
                  <span className={`text-sm font-medium ${estado.clase}`}>{estado.etiqueta}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-gray-900">Cupones de clientes</h2>
        <p className="mb-4 text-xs text-gray-400">
          Se crean solos cuando una devolución se resuelve con cupón para compra futura. También
          aparecen en el perfil del cliente en CRM.
          {cuponesVigentes.length > 0 &&
            ` Hoy hay ${cuponesVigentes.length} activo${cuponesVigentes.length === 1 ? "" : "s"}, por ${formatoMoneda(totalDisponible)} en total.`}
        </p>

        {errorCupones ? (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            No se pudieron cargar los cupones: {errorCupones.message}
          </p>
        ) : cupones.length === 0 ? (
          <p className="text-gray-400">Todavía no hay cupones de clientes.</p>
        ) : (
          <>
          {(errorUsos ?? errorRestituido) && (
            <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
              No se pudo cargar en qué ventas se usaron los cupones (
              {(errorUsos ?? errorRestituido)?.message}). La lista de cupones está completa.
            </p>
          )}
          <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
            {cupones.map(({ cupon, estado }) => {
              // Un cupón 'usado' no tiene saldo: si se usó completo en una compra
              // menor, lo que no alcanzó a usarse se perdió (no es "disponible").
              const perdido = montoPerdidoDelCupon(cupon);
              const disponible =
                cupon.estado === "usado" ? 0 : Number(cupon.monto) - Number(cupon.monto_usado);
              const ventaOrigen = cupon.devoluciones?.ventas?.numero_venta;
              const ventasQueLoUsaron = usosPorCupon.get(cupon.id) ?? [];
              return (
                <li key={cupon.id} className="flex items-center justify-between gap-4 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {cupon.crm_contactos?.nombre ?? "Cliente sin nombre"}
                    </p>
                    <p className="text-xs text-gray-400">
                      {[
                        ventaOrigen ? `Devolución de la venta #${ventaOrigen}` : "Cupón",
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
                    <p className="whitespace-nowrap text-sm font-medium text-gray-900">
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
      </section>
    </div>
  );
}

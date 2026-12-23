import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getPerfilActual } from "@/lib/empresa";
import { contextoPuntoDelPerfil } from "@/lib/puntos";
import { ahoraFecha, formatoDiaCorto, formatoFecha } from "@/lib/fecha";
import { DescargarCsv } from "@/components/descargar-csv";
import type { ColumnaCsv } from "@/lib/csv";
import {
  agruparUsosPorCupon,
  estadoCupon,
  montoPerdidoDelCupon,
  type UsoDeCupon,
} from "@/lib/cupones";
import { formatoPesos } from "@/lib/formato";
import { etiquetaTipoPromocion } from "@/lib/promociones";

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

// Las cifras de ventas de una promoción: las mismas del cuadro «Desempeño» de su ficha
// (`promociones/[id]/page.tsx`), que salen de la misma vista.
type CifrasDePromocion = {
  promocion_id: string;
  ventas_con_este_descuento: number | string;
  ingresos_de_esas_ventas: number | string;
  ticket_promedio: number | string;
  unidades_con_descuento: number | string;
  descuento_total_otorgado: number | string;
  ventas_totales_del_periodo: number | string;
};

// Columnas nuevas del CSV, con los mismos nombres que tienen en la ficha de la promoción.
const COLUMNAS_CIFRAS_CSV: (ColumnaCsv & { campo: keyof CifrasDePromocion })[] = [
  { clave: "ventas_con_promocion", titulo: "Ventas con este descuento", campo: "ventas_con_este_descuento" },
  { clave: "ingresos", titulo: "Ingresos de esas ventas", campo: "ingresos_de_esas_ventas" },
  { clave: "ticket_promedio", titulo: "Ticket promedio", campo: "ticket_promedio" },
  { clave: "unidades", titulo: "Unidades con descuento", campo: "unidades_con_descuento" },
  { clave: "dinero_descontado", titulo: "Dinero regalado/descontado", campo: "descuento_total_otorgado" },
  { clave: "ventas_totales_periodo", titulo: "Ventas totales del período", campo: "ventas_totales_del_periodo" },
];

function formatoMoneda(valor: number) {
  return formatoPesos(valor);
}

function estadoPromocion(p: Promocion) {
  if (!p.activo) return { etiqueta: "Desactivada", clase: "text-gray-400" };
  const hoy = ahoraFecha();
  if (hoy < p.fecha_inicio) return { etiqueta: "Programada", clase: "text-amber-600" };
  if (hoy > p.fecha_fin) return { etiqueta: "Finalizada", clase: "text-gray-400" };
  return { etiqueta: "Activa ahora", clase: "text-green-700" };
}

export default async function PromocionesPage() {
  const supabase = await createClient();
  const perfil = await getPerfilActual();
  if (!perfil) redirect("/login");

  if (!perfil.empresa_id) {
    return (
      <p className="text-red-600">
        Tu usuario no tiene una empresa asignada. Pídele a un administrador que la configure.
      </p>
    );
  }

  const { puntoSeleccionado, puntosVenta } = await contextoPuntoDelPerfil(supabase, perfil);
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
    { data: dataCifras, error: errorCifras },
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
    // Las cifras de ventas de cada promoción, solo para las columnas nuevas del CSV. Consulta
    // aparte —y no pegada a la de promociones— por la misma razón que la de arriba: si falla,
    // la lista sigue completa y solo el CSV pierde esas columnas (y se avisa). La vista trae una
    // fila por promoción, así que no se acerca al corte de 1.000 filas de Supabase.
    supabase
      .from("vista_efectividad_promociones")
      .select(
        "promocion_id, ventas_con_este_descuento, ingresos_de_esas_ventas, ticket_promedio, unidades_con_descuento, descuento_total_otorgado, ventas_totales_del_periodo",
      )
      .eq("empresa_id", perfil.empresa_id),
  ]);
  const usosPorCupon = agruparUsosPorCupon((dataUsos ?? []) as unknown as UsoDeCupon[]);

  const promociones = (data ?? []) as Promocion[];
  const cifrasPorPromocion = new Map(
    ((dataCifras ?? []) as CifrasDePromocion[]).map((fila) => [fila.promocion_id, fila]),
  );

  const hoyColombia = ahoraFecha();
  const cupones = ((dataCupones ?? []) as unknown as Cupon[])
    .map((cupon) => ({ cupon, estado: estadoCupon(cupon, hoyColombia) }))
    .sort((a, b) => Number(b.estado.vigente) - Number(a.estado.vigente));
  const cuponesVigentes = cupones.filter(({ estado }) => estado.vigente);
  const totalDisponible = cuponesVigentes.reduce(
    (suma, { cupon }) => suma + Number(cupon.monto) - Number(cupon.monto_usado),
    0,
  );

  // Si las cifras no se pudieron leer, el CSV sale SIN esas columnas (y la pantalla avisa): una
  // celda vacía o en cero se confundiría con «esta promoción no vendió nada».
  const columnasCifras = errorCifras ? [] : COLUMNAS_CIFRAS_CSV;
  const filasCsv = promociones.map((p) => {
    const cifras = cifrasPorPromocion.get(p.id);
    const fila: Record<string, string | number | null> = {
      nombre: p.nombre,
      tipo: etiquetaTipoPromocion[p.tipo_promocion] ?? p.tipo_promocion,
      codigo: p.codigo ?? "",
      fecha_inicio: p.fecha_inicio,
      fecha_fin: p.fecha_fin,
      estado: estadoPromocion(p).etiqueta,
    };
    for (const columna of columnasCifras) {
      // Una promoción sin fila en la vista (no debería pasar) deja las celdas vacías, no en cero.
      fila[columna.clave] = cifras ? Number(cifras[columna.campo]) : "";
    }
    return fila;
  });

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
              ...columnasCifras.map(({ clave, titulo }) => ({ clave, titulo })),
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

      {errorCifras && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
          No se pudieron cargar las cifras de ventas de las promociones ({errorCifras.message}). La
          lista está completa, pero el CSV saldrá sin las columnas de ventas.
        </p>
      )}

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
                        etiquetaTipoPromocion[p.tipo_promocion] ?? p.tipo_promocion,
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
          {errorUsos && (
            <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
              No se pudo cargar en qué ventas se usaron los cupones ({errorUsos.message}). La lista de
              cupones está completa.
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

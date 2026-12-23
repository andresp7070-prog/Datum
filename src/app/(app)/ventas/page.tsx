import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getPerfilActual } from "@/lib/empresa";
import { contextoPuntoDelPerfil } from "@/lib/puntos";
import {
  ahoraFecha,
  diaDeColombia,
  formatoDiaCorto,
  formatoFechaHora,
  inicioDelDia,
  sumarDias,
} from "@/lib/fecha";
import { leerTodas } from "@/lib/leer-todas";
import {
  MENSAJE_ANULACION_CON_DEVOLUCION,
  impideAnularVenta,
  marcasDeDevolucion,
  resumirDevoluciones,
  type DevolucionDeVenta,
} from "@/lib/devoluciones";
import { VentasTabs } from "./ventas-tabs";
import { BotonAnularNotaCredito } from "./boton-anular-nota-credito";
import { BotonAgregarNotaDebito } from "./boton-agregar-nota-debito";
import { SelectorRangoVentas } from "./selector-rango-ventas";
import {
  VENTAS_POR_PAGINA,
  etiquetaMetodoPago,
  filtroDesdeParametros,
  limitesDelFiltro,
  parametrosDelFiltro,
} from "./consulta-ventas";
import { formatoPesos } from "@/lib/formato";
import {
  promocionesUsadasEnLaVenta,
  textoDeEtiqueta,
  type LineaConPromocion,
  type PromocionUsada,
} from "@/lib/promociones";

type ItemLinea = {
  item_id: string | null;
  cantidad: number;
  nombre_libre: string | null;
  inventario_items: { nombre: string } | null;
};

// Colores de la marca de devolución — los mismos de la lista de Devoluciones.
const COLOR_MARCA_DEVOLUCION = {
  pendiente: "bg-amber-50 text-amber-700",
  aceptada: "bg-green-50 text-green-700",
  rechazada: "bg-red-50 text-red-700",
} as const;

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
  importada: boolean;
  cliente_nombre: string | null;
  metodo_pago: string | null;
  ventas_items: ItemLinea[];
  facturas_electronicas: FacturaElectronica[];
};

type VentaLigera = { fecha: string; monto: number; anulada: boolean };

// Lo que devuelve la función de la base de datos para la primera tarjeta (vendido = null si falló).
type TotalDelFiltro = { vendido: number | null; cantidad: number; error: string | null };

export default async function VentasPage({
  searchParams,
}: {
  searchParams: Promise<{
    guardada?: string;
    desde?: string;
    hasta?: string;
    todo?: string;
    pagina?: string;
  }>;
}) {
  const {
    guardada,
    desde: desdeParam,
    hasta: hastaParam,
    todo: todoParam,
    pagina: paginaParam,
  } = await searchParams;

  const supabase = await createClient();
  // Perfil, empresa y puntos de venta en un solo viaje, compartido con el layout.
  const perfil = await getPerfilActual();
  if (!perfil) redirect("/login");

  if (!perfil.empresa_id) {
    return (
      <p className="text-red-600">
        Tu usuario no tiene una empresa asignada. Pídele a un administrador que la configure.
      </p>
    );
  }
  const empresaId: string = perfil.empresa_id;

  const { puntoSeleccionado } = await contextoPuntoDelPerfil(supabase, perfil);
  const permiteApartados = Boolean(perfil.empresas?.permite_apartados);

  const hoy = ahoraFecha();

  // Sin ningún filtro puesto, el Historial muestra el último mes (30 días
  // corridos) como siempre. Con el selector de fechas se puede ver cualquier
  // rango, o "Todo" — que es la única forma de ver las ventas importadas de
  // hace meses o años. La lista va por páginas de VENTAS_POR_PAGINA porque
  // Supabase corta cada consulta en 1.000 filas sin avisar.
  const filtro = filtroDesdeParametros(
    { desde: desdeParam, hasta: hastaParam, todo: todoParam },
    hoy,
  );
  const { desdeInstante, hastaExclusivo } = limitesDelFiltro(filtro);

  const paginaPedida = Math.max(1, Number.parseInt(paginaParam ?? "1", 10) || 1);
  const primeraFila = (paginaPedida - 1) * VENTAS_POR_PAGINA;

  let consultaLista = supabase
    .from("ventas")
    .select(
      "id, numero_venta, fecha, monto, anulada, importada, cliente_nombre, metodo_pago, ventas_items ( item_id, cantidad, nombre_libre, inventario_items ( nombre ) ), facturas_electronicas ( estado, link_publico, link_qr, created_at, notas_credito_electronicas ( estado, created_at ), notas_debito_electronicas ( estado, numero_factus, link_publico, created_at ) )",
      { count: "exact" },
    )
    .eq("empresa_id", empresaId)
    // El desempate por id mantiene el orden estable entre páginas cuando varias
    // ventas tienen exactamente la misma fecha (pasa con las importadas, que
    // traen solo el día y se guardan todas a las 12:00).
    .order("fecha", { ascending: false })
    .order("id", { ascending: false });

  if (desdeInstante) consultaLista = consultaLista.gte("fecha", desdeInstante);
  if (hastaExclusivo) consultaLista = consultaLista.lt("fecha", hastaExclusivo);
  if (puntoSeleccionado) consultaLista = consultaLista.eq("punto_venta_id", puntoSeleccionado);

  // "Vendido hoy" y su comparación contra el promedio salen de su propia
  // consulta liviana (solo fecha, monto y si está anulada, de los últimos 30
  // días) — así no dependen del filtro: con un rango viejo, o con la página 3,
  // "Vendido hoy" seguiría siendo el de hoy. (La tarjeta de la izquierda, en
  // cambio, sí sigue al filtro: ver `totalFiltroPromesa` más abajo.)
  const inicioVentanaHoy = inicioDelDia(sumarDias(hoy, -30));

  // Las tarjetas arrancan YA y siguen en segundo plano mientras llega la lista: las marcas de
  // abajo solo necesitan la lista, así que no tienen por qué esperar a las tarjetas.
  const ligerasPromesa = leerTodas<VentaLigera>((desde, hasta) => {
    let consulta = supabase
      .from("ventas")
      .select("fecha, monto, anulada")
      .eq("empresa_id", empresaId)
      .gte("fecha", inicioVentanaHoy)
      .order("fecha", { ascending: false })
      .order("id", { ascending: false });
    if (puntoSeleccionado) consulta = consulta.eq("punto_venta_id", puntoSeleccionado);
    return consulta.range(desde, hasta);
  });
  // Si la pantalla termina antes que las tarjetas (ej. error en la lista), que no quede suelto.
  ligerasPromesa.catch(() => undefined);

  // Primera tarjeta: cuánto dinero vendieron las ventas del filtro activo, sin contar las anuladas
  // (igual que el resto de las cifras de arriba), y cuántas fueron. Lo suma la base de datos
  // (`total_vendido_periodo`): bajar las ventas del filtro a la aplicación para sumarlas chocaría con
  // el tope de 1.000 filas de Supabase. Es una consulta aparte y arranca ya, junto con la lista.
  // Nunca "rompe": si falla, devuelve el error y solo esta tarjeta avisa; la lista y "Vendido hoy"
  // siguen cargando.
  const totalFiltroPromesa: Promise<TotalDelFiltro> = Promise.resolve(
    supabase.rpc("total_vendido_periodo", {
      p_empresa_id: empresaId,
      p_desde: desdeInstante,
      p_hasta: hastaExclusivo,
      p_punto_venta_id: puntoSeleccionado,
    }),
  ).then(
    ({ data, error }): TotalDelFiltro => {
      const fila = Array.isArray(data)
        ? (data[0] as { vendido: number | string; cantidad: number | string } | undefined)
        : undefined;
      if (error || !fila) {
        return {
          vendido: null,
          cantidad: 0,
          error: error ? error.message : "la base de datos no devolvió el total",
        };
      }
      return { vendido: Number(fila.vendido), cantidad: Number(fila.cantidad), error: null };
    },
    (fallo: unknown): TotalDelFiltro => ({
      vendido: null,
      cantidad: 0,
      error: fallo instanceof Error ? fallo.message : "no se pudo consultar",
    }),
  );

  const {
    data,
    error: errorVentas,
    count,
  } = await consultaLista.range(primeraFila, primeraFila + VENTAS_POR_PAGINA - 1);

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
  const total = count ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / VENTAS_POR_PAGINA));

  // Una página que ya no existe (ej. se cambió el filtro estando en la 5) vuelve
  // a la última que sí tiene ventas, en vez de mostrar una lista vacía.
  const enlacePagina = (pagina: number) => {
    const params = parametrosDelFiltro(filtro);
    if (pagina > 1) params.set("pagina", String(pagina));
    const texto = params.toString();
    return texto ? `/ventas?${texto}` : "/ventas";
  };
  if (ventas.length === 0 && total > 0 && paginaPedida > totalPaginas) {
    redirect(enlacePagina(totalPaginas));
  }
  const pagina = Math.min(paginaPedida, totalPaginas);

  // Marca de devolución, cupón y promoción de cada venta de esta página. Van en consultas aparte —
  // y no dentro de la de ventas — a propósito: si una falla, el Historial sigue cargando
  // normal, solo sin esa marca (y avisa). Solo necesitan los ids de la página, así que salen
  // juntas (antes iban una detrás de otra).
  const devolucionesPorVenta = new Map<string, DevolucionDeVenta[]>();
  let errorMarcasDevolucion: string | null = null;
  // Cuánto cubrió un cupón en cada venta de esta página (solo las que usaron uno).
  const cuponPorVenta = new Map<string, number>();
  let errorMarcasCupon: string | null = null;
  // Las promociones que usó cada venta de esta página (solo las que usaron alguna).
  const promocionesPorVenta = new Map<string, PromocionUsada[]>();
  let errorMarcasPromocion: string | null = null;
  if (ventas.length > 0) {
    const idsVentas = ventas.map((venta) => venta.id);
    const [
      { data: devolucionesData, error: errorDevoluciones },
      { data: cuponesData, error: errorCupones },
      { data: promocionesData, error: errorPromociones },
    ] = await Promise.all([
      supabase
        .from("devoluciones")
        .select("venta_id, tipo, estado, devoluciones_items ( item_id, nombre_libre, cantidad )")
        .eq("empresa_id", empresaId)
        .in("venta_id", idsVentas),
      supabase
        .from("ventas")
        .select("id, cupon_monto")
        .eq("empresa_id", empresaId)
        .gt("cupon_monto", 0)
        .in("id", idsVentas),
      // La promoción no se guarda en la venta sino en cada una de sus líneas (ver
      // src/lib/promociones.ts). `!inner` + el filtro de abajo dejan solo las ventas que tienen
      // alguna línea con promoción, y de ellas solo esas líneas. Parte de `ventas` (máximo
      // VENTAS_POR_PAGINA filas) y no de `ventas_items` para no toparse con el corte de 1.000
      // filas de Supabase.
      supabase
        .from("ventas")
        .select(
          "id, ventas_items!inner ( promocion_id, descuento_aplicado, promociones ( nombre, tipo_promocion, valor ) )",
        )
        .eq("empresa_id", empresaId)
        .in("id", idsVentas)
        .not("ventas_items.promocion_id", "is", null),
    ]);

    if (errorDevoluciones) {
      errorMarcasDevolucion = errorDevoluciones.message;
    } else {
      const filas = (devolucionesData ?? []) as unknown as (DevolucionDeVenta & {
        venta_id: string;
      })[];
      for (const fila of filas) {
        const lista = devolucionesPorVenta.get(fila.venta_id) ?? [];
        lista.push(fila);
        devolucionesPorVenta.set(fila.venta_id, lista);
      }
    }

    if (errorCupones) {
      errorMarcasCupon = errorCupones.message;
    } else {
      for (const fila of (cuponesData ?? []) as { id: string; cupon_monto: number | string }[]) {
        cuponPorVenta.set(fila.id, Number(fila.cupon_monto));
      }
    }

    if (errorPromociones) {
      errorMarcasPromocion = errorPromociones.message;
    } else {
      const filas = (promocionesData ?? []) as unknown as {
        id: string;
        ventas_items: LineaConPromocion[];
      }[];
      for (const fila of filas) {
        const usadas = promocionesUsadasEnLaVenta(fila.ventas_items);
        if (usadas.length > 0) promocionesPorVenta.set(fila.id, usadas);
      }
    }
  }

  // Las tarjetas (empezaron antes de la lista, normalmente ya terminaron).
  const ligeras = await ligerasPromesa;
  const totalFiltro = await totalFiltroPromesa;

  const paramsCsv = parametrosDelFiltro(filtro).toString();
  const enlaceCsv = paramsCsv ? `/ventas/exportar?${paramsCsv}` : "/ventas/exportar";

  // Una venta anulada (nota crédito) no cuenta en ninguna de estas cifras —
  // esa plata ya no entró de verdad — pero sigue viéndose en la lista de
  // abajo, marcada "Factura anulada", para no perder el rastro.
  const ventasHoy = ligeras.data.filter(
    (venta) => diaDeColombia(venta.fecha) === hoy && !venta.anulada,
  );
  const totalVendidoHoy = ventasHoy.reduce((suma, venta) => suma + Number(venta.monto), 0);

  // Primera tarjeta: el dinero de las ventas del filtro, sin las anuladas. Estas siguen viéndose en
  // la lista —el total del encabezado ("1–100 de N") sí las incluye—, así que la tarjeta avisa
  // cuántas no entraron en la suma.
  const vendidoDelFiltro = totalFiltro.vendido;
  const anuladasDelFiltro =
    vendidoDelFiltro === null ? 0 : Math.max(0, total - totalFiltro.cantidad);
  const etiquetaVendidoDelFiltro =
    filtro.modo === "todo"
      ? "Vendido en total"
      : filtro.modo === "rango"
        ? "Vendido en el período"
        : "Vendido en el último mes";

  const vendidoPorDia: Record<string, number> = {};
  for (const venta of ligeras.data) {
    if (venta.anulada) continue;
    const dia = diaDeColombia(venta.fecha);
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

  const textoRango =
    filtro.modo === "todo"
      ? "Mostrando todas las ventas"
      : filtro.modo === "rango"
        ? `Mostrando del ${formatoDiaCorto(filtro.desde)} al ${formatoDiaCorto(filtro.hasta)}`
        : "Mostrando el último mes";
  const textoConteo =
    total > 0
      ? ` · ${(primeraFila + 1).toLocaleString("es-CO")}–${(primeraFila + ventas.length).toLocaleString("es-CO")} de ${total.toLocaleString("es-CO")}`
      : "";

  return (
    <div>
      <VentasTabs permiteApartados={permiteApartados} />

      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Ventas</h1>
          <p className="text-xs text-gray-400">
            {textoRango}
            {textoConteo}
          </p>
        </div>
        <div className="flex gap-2">
          {total > 0 ? (
            // <a> y no <Link>: Link intenta cargar el destino por adelantado, y acá
            // el destino es una descarga.
            <a
              href={enlaceCsv}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
            >
              Descargar CSV
            </a>
          ) : (
            <span className="cursor-not-allowed rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 opacity-50">
              Descargar CSV
            </span>
          )}
          <Link
            href="/ventas/nueva"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Agregar venta
          </Link>
        </div>
      </div>

      <div className="mb-6">
        <SelectorRangoVentas
          key={`${filtro.modo}-${filtro.desde}-${filtro.hasta}`}
          modo={filtro.modo}
          desde={filtro.desde ?? ""}
          hasta={filtro.hasta ?? (filtro.modo === "ultimo_mes" ? hoy : "")}
        />
      </div>

      {guardada === "1" && (
        <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          Venta registrada correctamente.
        </p>
      )}

      {/* Cada tarjeta falla por separado: la de "Vendido hoy" y la del filtro salen de consultas
          distintas, y que una falle no tapa a la otra ni a la lista. */}
      {(ligeras.error || ligeras.excedido) && (
        <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          No se pudieron calcular las ventas de hoy
          {ligeras.error ? `: ${ligeras.error}` : " (hay demasiadas ventas en los últimos 30 días)"}.
        </p>
      )}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:w-96">
        <div className="rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400">{etiquetaVendidoDelFiltro}</p>
          {vendidoDelFiltro !== null ? (
            <>
              <p className="text-lg font-semibold text-gray-900">{formatoPesos(vendidoDelFiltro)}</p>
              {anuladasDelFiltro > 0 && (
                <p className="mt-1 text-xs text-gray-400">
                  {anuladasDelFiltro === 1
                    ? "No incluye 1 venta anulada"
                    : `No incluye ${anuladasDelFiltro.toLocaleString("es-CO")} ventas anuladas`}
                </p>
              )}
            </>
          ) : (
            <p className="mt-1 text-xs font-medium text-red-700">
              No se pudo calcular{totalFiltro.error ? `: ${totalFiltro.error}` : ""}
            </p>
          )}
        </div>
        {!(ligeras.error || ligeras.excedido) && (
          <div className="rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-400">Vendido hoy</p>
            <p className="text-lg font-semibold text-gray-900">
              {formatoPesos(totalVendidoHoy)}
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
        )}
      </div>

      {errorMarcasDevolucion && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
          No se pudo revisar qué ventas tienen devolución ({errorMarcasDevolucion}). La lista de
          ventas está completa, pero no se ven las marcas.
        </p>
      )}
      {errorMarcasCupon && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
          No se pudo revisar qué ventas usaron un cupón ({errorMarcasCupon}). La lista de ventas
          está completa, pero no se ve el cupón de cada una.
        </p>
      )}
      {errorMarcasPromocion && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
          No se pudo revisar qué ventas usaron una promoción ({errorMarcasPromocion}). La lista de
          ventas está completa, pero no se ve la promoción de cada una.
        </p>
      )}

      {ventas.length === 0 ? (
        <p className="text-gray-400">
          {filtro.modo === "todo"
            ? "Todavía no hay ventas registradas."
            : "No hay ventas en este período. Prueba con otro rango de fechas."}
        </p>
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

            // Devoluciones de esta venta: la marca que se ve junto al nombre, y
            // si todavía queda algo por devolver (una venta anulada con nota
            // crédito no se puede devolver — ya devolvió su inventario).
            const devolucionesDeLaVenta = devolucionesPorVenta.get(venta.id) ?? [];
            const resumenDevoluciones = resumirDevoluciones(venta.ventas_items, devolucionesDeLaVenta);
            const marcasDevolucion = marcasDeDevolucion(devolucionesDeLaVenta, resumenDevoluciones);
            const sePuedeDevolver = !venta.anulada && !resumenDevoluciones.devueltaPorCompleto;
            // Con una devolución pendiente o aceptada no se ofrece anular la
            // factura (ver impideAnularVenta). La acción de anular lo vuelve a
            // revisar por su cuenta: aquí solo se evita mostrar un botón que
            // sabemos que va a fallar.
            const anulacionBloqueada = impideAnularVenta(devolucionesDeLaVenta);

            return (
              <li key={venta.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {venta.cliente_nombre ?? "Cliente sin nombre"}
                    {venta.numero_venta !== null && (
                      <span className="ml-2 font-normal text-gray-400">#{venta.numero_venta}</span>
                    )}
                    {venta.importada && (
                      <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">
                        Venta importada
                      </span>
                    )}
                    {/* Una etiqueta por cada promoción que usó la venta, con su nombre y su tipo
                        («Promo: Martes de café · 2x1»), y otra si pagó con un cupón. Al pasar el
                        mouse por la promoción se ve cuánto descontó en esta venta. */}
                    {(promocionesPorVenta.get(venta.id) ?? []).map((promocion) => (
                      <span
                        key={promocion.id}
                        title={
                          promocion.descuento > 0
                            ? `Esta promoción descontó ${formatoPesos(promocion.descuento)} en la venta`
                            : undefined
                        }
                        className="ml-2 inline-block max-w-full rounded-xl bg-amber-50 px-2 py-0.5 align-middle text-[11px] font-medium text-amber-600 ring-1 ring-inset ring-amber-600/25"
                      >
                        Promo: {textoDeEtiqueta(promocion)}
                      </span>
                    ))}
                    {(cuponPorVenta.get(venta.id) ?? 0) > 0 && (
                      <span className="ml-2 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-medium text-green-700">
                        Cupón
                      </span>
                    )}
                    {marcasDevolucion.map((marca) => (
                      <Link
                        key={marca.texto}
                        href="/ventas/devoluciones"
                        className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-medium ${COLOR_MARCA_DEVOLUCION[marca.tono]}`}
                      >
                        {marca.texto}
                      </Link>
                    ))}
                  </p>
                  <p className="text-xs text-gray-400">{formatoFechaHora(venta.fecha)}</p>
                  <p className="mt-1 text-xs text-gray-500">{productos || "Sin productos"}</p>
                </div>
                <div className="text-right">
                  <span className="whitespace-nowrap font-medium text-gray-900">
                    {formatoPesos(Number(venta.monto))}
                  </span>
                  {venta.metodo_pago && (
                    <p className="text-xs text-gray-400">
                      {etiquetaMetodoPago[venta.metodo_pago] ?? venta.metodo_pago}
                    </p>
                  )}
                  {(cuponPorVenta.get(venta.id) ?? 0) > 0 && (
                    <p className="text-xs text-green-700">
                      {Number(venta.monto) > 0
                        ? `Cupón −${formatoPesos(cuponPorVenta.get(venta.id) ?? 0)}`
                        : "Pagada con cupón"}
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
                  {facturaValidada && !yaAnulada && !anulacionBloqueada && (
                    <BotonAnularNotaCredito ventaId={venta.id} />
                  )}
                  {facturaValidada && !yaAnulada && anulacionBloqueada && (
                    <p className="mt-1 text-xs text-gray-400" title={MENSAJE_ANULACION_CON_DEVOLUCION}>
                      No se puede anular con nota crédito: tiene una devolución
                    </p>
                  )}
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
                  {sePuedeDevolver && (
                    <Link
                      href={`/ventas/devoluciones/nueva?ventaId=${venta.id}`}
                      className="mt-1 block text-xs text-gray-400 underline hover:text-gray-600"
                    >
                      {resumenDevoluciones.hayActivas ? "Devolver el resto" : "Devolución"}
                    </Link>
                  )}
                  {!venta.anulada && resumenDevoluciones.devueltaPorCompleto && (
                    <p className="mt-1 text-xs text-gray-400">Devuelta por completo</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {totalPaginas > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm">
          {pagina > 1 ? (
            <Link
              href={enlacePagina(pagina - 1)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-gray-700 hover:bg-gray-100"
            >
              ← Anterior
            </Link>
          ) : (
            <span className="rounded-lg border border-gray-200 px-3 py-1.5 text-gray-300">
              ← Anterior
            </span>
          )}
          <span className="text-xs text-gray-400">
            Página {pagina.toLocaleString("es-CO")} de {totalPaginas.toLocaleString("es-CO")}
          </span>
          {pagina < totalPaginas ? (
            <Link
              href={enlacePagina(pagina + 1)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-gray-700 hover:bg-gray-100"
            >
              Siguiente →
            </Link>
          ) : (
            <span className="rounded-lg border border-gray-200 px-3 py-1.5 text-gray-300">
              Siguiente →
            </span>
          )}
        </nav>
      )}
    </div>
  );
}

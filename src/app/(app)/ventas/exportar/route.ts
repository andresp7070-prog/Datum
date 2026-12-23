import { createClient } from "@/lib/supabase/server";
import { obtenerContextoPunto } from "@/lib/puntos";
import { generarCsv } from "@/lib/csv";
import { formatoFechaHora } from "@/lib/fecha";
import { leerTodas } from "@/lib/leer-todas";
import { etiquetaMetodoPago, filtroDesdeParametros, limitesDelFiltro } from "../consulta-ventas";
import {
  promocionesUsadasEnLaVenta,
  textoParaCsv,
  type LineaConPromocion,
} from "@/lib/promociones";

// Descarga TODAS las ventas del filtro activo del Historial (no solo la página
// que se ve en pantalla), en el mismo formato de siempre más cuatro columnas:
// "Cupón usado" (lo que cubrió un cupón; "Monto" es lo que el cliente pagó),
// "Promoción" (nombre y tipo de cada promoción que usó la venta, separadas con
// «;» si fueron varias), "Importada" y "Anulada". Lee en tandas de 1.000 porque
// Supabase corta cada consulta ahí sin avisar (ver src/lib/leer-todas.ts).
const MAXIMO_VENTAS = 50_000;

type VentaExportada = {
  fecha: string;
  cliente_nombre: string | null;
  monto: number;
  cupon_monto: number | string;
  metodo_pago: string | null;
  anulada: boolean;
  importada: boolean;
  ventas_items: (LineaConPromocion & {
    cantidad: number;
    nombre_libre: string | null;
    inventario_items: { nombre: string } | null;
  })[];
};

function texto(mensaje: string, status: number) {
  return new Response(mensaje, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return texto("No hay sesión activa.", 401);

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("empresa_id, punto_venta_id, empresas ( activa )")
    .eq("id", user.id)
    .single();

  if (!perfil?.empresa_id) return texto("Tu usuario no tiene una empresa asignada.", 400);

  // Las pantallas ya bloquean a una empresa desactivada desde (app)/layout.tsx,
  // pero esa revisión no corre en una ruta como esta — se repite acá.
  const empresa = perfil.empresas as unknown as { activa: boolean } | null;
  if (empresa && empresa.activa === false) return texto("Tu cuenta está desactivada.", 403);

  const { puntoSeleccionado } = await obtenerContextoPunto(
    supabase,
    perfil.empresa_id,
    perfil.punto_venta_id,
  );

  const parametros = new URL(request.url).searchParams;
  const filtro = filtroDesdeParametros({
    desde: parametros.get("desde"),
    hasta: parametros.get("hasta"),
    todo: parametros.get("todo"),
  });
  const { desdeInstante, hastaExclusivo } = limitesDelFiltro(filtro);

  // <unknown> y el cast de abajo: Supabase tipa las relaciones anidadas (ventas_items,
  // inventario_items) como arreglos aunque en tiempo de ejecución son lo que declara
  // VentaExportada — mismo patrón que ya usa la pantalla del Historial.
  const { data, error, excedido } = await leerTodas<unknown>(
    (desde, hasta) => {
      let consulta = supabase
        .from("ventas")
        .select(
          "fecha, cliente_nombre, monto, cupon_monto, metodo_pago, anulada, importada, ventas_items ( cantidad, nombre_libre, promocion_id, descuento_aplicado, inventario_items ( nombre ), promociones ( nombre, tipo_promocion, valor ) )",
        )
        .eq("empresa_id", perfil.empresa_id)
        .order("fecha", { ascending: false })
        .order("id", { ascending: false });

      if (desdeInstante) consulta = consulta.gte("fecha", desdeInstante);
      if (hastaExclusivo) consulta = consulta.lt("fecha", hastaExclusivo);
      if (puntoSeleccionado) consulta = consulta.eq("punto_venta_id", puntoSeleccionado);

      return consulta.range(desde, hasta);
    },
    { maximo: MAXIMO_VENTAS },
  );

  if (error) return texto(`No se pudo armar el archivo: ${error}`, 500);
  if (excedido) {
    return texto(
      `Hay más de ${MAXIMO_VENTAS.toLocaleString("es-CO")} ventas en ese rango. Acórtalo y vuelve a descargar.`,
      400,
    );
  }

  const ventas = data as unknown as VentaExportada[];

  const filas = ventas.map((venta) => ({
    fecha: formatoFechaHora(venta.fecha),
    cliente: venta.cliente_nombre ?? "",
    monto: Number(venta.monto),
    cupon: Number(venta.cupon_monto) > 0 ? Number(venta.cupon_monto) : "",
    promocion: promocionesUsadasEnLaVenta(venta.ventas_items).map(textoParaCsv).join("; "),
    metodo_pago: venta.metodo_pago
      ? (etiquetaMetodoPago[venta.metodo_pago] ?? venta.metodo_pago)
      : "",
    productos: venta.ventas_items
      .map(
        (item) =>
          `${item.inventario_items?.nombre ?? item.nombre_libre ?? "Producto eliminado"} x${item.cantidad}`,
      )
      .join("; "),
    importada: venta.importada ? "Sí" : "No",
    anulada: venta.anulada ? "Sí" : "No",
  }));

  const csv = generarCsv(filas, [
    { clave: "fecha", titulo: "Fecha" },
    { clave: "cliente", titulo: "Cliente" },
    { clave: "monto", titulo: "Monto" },
    { clave: "cupon", titulo: "Cupón usado" },
    { clave: "promocion", titulo: "Promoción" },
    { clave: "metodo_pago", titulo: "Método de pago" },
    { clave: "productos", titulo: "Productos" },
    { clave: "importada", titulo: "Importada" },
    { clave: "anulada", titulo: "Anulada" },
  ]);

  const nombreArchivo =
    filtro.modo === "todo"
      ? "ventas-todas.csv"
      : filtro.modo === "rango"
        ? `ventas-${filtro.desde}-a-${filtro.hasta}.csv`
        : "ventas-ultimo-mes.csv";

  // El "\ufeff" del principio hace que Excel lea bien las tildes (igual que
  // el botón de descarga que ya existía).
  return new Response("\ufeff" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nombreArchivo}"`,
      "Cache-Control": "no-store",
    },
  });
}

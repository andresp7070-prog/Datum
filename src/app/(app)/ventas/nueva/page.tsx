import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getPerfilActual } from "@/lib/empresa";
import { calcularDiasRestantes } from "@/lib/inventario";
import { contextoPuntoDelPerfil } from "@/lib/puntos";
import { ahoraFecha } from "@/lib/fecha";
import { NuevaVentaForm } from "./nueva-venta-form";

export default async function NuevaVentaPage() {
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

  const { puntoSeleccionado } = await contextoPuntoDelPerfil(supabase, perfil);

  // La configuración de la empresa ya viene en el perfil. Solo si no vino completa (la
  // consulta de respaldo de getPerfilActual no trae los métodos de pago) se pide aparte,
  // como antes.
  let empresa:
    | {
        metodos_pago_disponibles?: string[] | null;
        modulos_activos?: string[] | null;
        permite_apartados?: boolean | null;
        factura_electronica_activa?: boolean | null;
      }
    | null = perfil.empresas;
  let errorEmpresa: { message: string } | null = null;
  if (!empresa || empresa.metodos_pago_disponibles === undefined) {
    const respuesta = await supabase
      .from("empresas")
      .select("metodos_pago_disponibles, modulos_activos, permite_apartados, factura_electronica_activa")
      .eq("id", perfil.empresa_id)
      .single();
    empresa = respuesta.data;
    errorEmpresa = respuesta.error;
  }

  // Si esta consulta falla (ej. una columna que todavía no existe en esta
  // base de datos), antes quedaba en silencio: "empresa" caía en null y
  // crmActivo/inventarioActivo/permiteApartados se iban todos a false sin
  // ningún aviso, dejando la pantalla en un modo "normal" confuso. Mejor
  // mostrar el error real.
  if (errorEmpresa || !empresa) {
    return (
      <p className="text-red-600">
        No se pudo cargar la configuración de tu empresa
        {errorEmpresa?.message ? `: ${errorEmpresa.message}` : "."} Intenta de nuevo en un momento.
      </p>
    );
  }

  const crmActivo = (empresa?.modulos_activos ?? []).includes("crm");
  const inventarioActivo = (empresa?.modulos_activos ?? []).includes("inventario");
  // El check de "Facturar electrónicamente" solo tiene sentido si además
  // hay CRM activo — es ahí donde se piden los datos del cliente que
  // Factus exige (nombre, y el documento que se agrega junto al check).
  // Ver CLAUDE.md para el detalle de este alcance.
  const facturaElectronicaActiva = Boolean(empresa?.factura_electronica_activa) && crmActivo;
  // permite_apartados no depende de tener el módulo de Inventario contratado
  // — son cosas aparte. Una empresa sin Inventario (ej. Manantial) arma un
  // apartado exactamente igual que una venta normal sin catálogo: nombre y
  // costo escritos a mano — el check de apartado solo le agrega el campo
  // de abono inicial, nada de cambiar cómo se cargan los productos.
  const permiteApartados = Boolean(empresa?.permite_apartados);

  // Todos los contactos de la empresa, cargados completos de una sola vez —
  // igual que el catálogo de productos — para que la búsqueda de cliente se
  // filtre en memoria y se sienta igual de instantánea, sin ida y vuelta a
  // internet por cada letra. Solo tiene sentido si hay CRM activo.
  const contactosQuery = crmActivo
    ? supabase
        .from("crm_contactos")
        .select("id, nombre, telefono, email, placa:atributos->>placa")
        .eq("empresa_id", perfil.empresa_id)
        .order("nombre")
    : Promise.resolve({ data: [] as { id: string; nombre: string; telefono: string | null; email: string | null; placa: string | null }[] });

  // Sin el módulo de Inventario, la empresa no tiene catálogo — la persona
  // escribe libremente qué vendió, y solo le ayudamos con lo que ya haya
  // escrito antes, en vez de un catálogo real.
  if (!inventarioActivo) {
    const [{ data: ventasPrevias }, { data: contactosData }] = await Promise.all([
      supabase
        .from("ventas_items")
        .select("nombre_libre, ventas!inner(empresa_id)")
        .eq("ventas.empresa_id", perfil.empresa_id)
        .not("nombre_libre", "is", null)
        .limit(500),
      contactosQuery,
    ]);

    const sugerenciasProductos = Array.from(
      new Set((ventasPrevias ?? []).map((v) => v.nombre_libre).filter((n): n is string => Boolean(n))),
    ).sort();

    return (
      <NuevaVentaForm
        items={[]}
        sugerenciasProductos={sugerenciasProductos}
        inventarioActivo={false}
        metodosPago={empresa?.metodos_pago_disponibles ?? []}
        promociones={[]}
        crmActivo={crmActivo}
        contactos={contactosData ?? []}
        puntoVentaId={puntoSeleccionado}
        permiteApartados={permiteApartados}
        facturaElectronicaActiva={facturaElectronicaActiva}
      />
    );
  }

  let itemsQuery = supabase
    .from("inventario_items")
    .select("id, nombre, categoria, unidad, cantidad, precio_venta, sku, marca:atributos->>marca")
    .eq("empresa_id", perfil.empresa_id)
    .eq("es_insumo", false)
    .order("nombre");

  if (puntoSeleccionado) itemsQuery = itemsQuery.eq("punto_venta_id", puntoSeleccionado);

  const hoy = ahoraFecha();
  let promocionesQuery = supabase
    .from("promociones")
    .select(
      "id, nombre, tipo_promocion, valor, aplica_a_categoria, item_regalo_id, promocion_items ( item_id )",
    )
    .eq("empresa_id", perfil.empresa_id)
    .eq("activo", true)
    .lte("fecha_inicio", hoy)
    .gte("fecha_fin", hoy);

  // Promociones de este punto en particular, más las que aplican a todos
  // los puntos (punto_venta_id null).
  if (puntoSeleccionado) {
    promocionesQuery = promocionesQuery.or(
      `punto_venta_id.is.null,punto_venta_id.eq.${puntoSeleccionado}`,
    );
  }

  // Las cuatro son independientes entre sí — solo necesitan empresa_id y el
  // punto ya resuelto, así que salen juntas en vez de una detrás de otra.
  const [{ data: itemsData }, { data: velocidadData }, { data: promocionesData }, { data: contactosData }] =
    await Promise.all([
      itemsQuery,
      supabase.from("vista_velocidad_ventas").select("item_id, unidades_por_dia").eq("empresa_id", perfil.empresa_id),
      promocionesQuery,
      contactosQuery,
    ]);

  const velocidadPorItem = new Map(
    (velocidadData ?? []).map((v) => [v.item_id, Number(v.unidades_por_dia)]),
  );

  const items = (itemsData ?? []).map((item) => ({
    ...item,
    diasRestantes: calcularDiasRestantes(item.cantidad, velocidadPorItem.get(item.id)),
  }));

  // Las promociones son parte del módulo de Inventario propiamente dicho —
  // una empresa que solo tiene apartados (sin Inventario contratado) no las
  // ve, aunque igual tenga acceso al catálogo para elegir qué se apartó.
  let promociones: {
    id: string;
    nombre: string;
    tipoPromocion: "descuento_porcentaje" | "descuento_fijo" | "2x1" | "lleve_x_gratis" | "fidelidad";
    valor: number | null;
    aplicaACategoria: string | null;
    itemIds: string[];
    itemRegaloId: string | null;
    regaloNombre: string | null;
    regaloPrecio: number;
  }[] = [];

  if (inventarioActivo) {
    promociones = (promocionesData ?? []).map((p) => {
      const regalo = p.item_regalo_id ? items.find((i) => i.id === p.item_regalo_id) : null;
      return {
        id: p.id,
        nombre: p.nombre,
        tipoPromocion: p.tipo_promocion as
          | "descuento_porcentaje"
          | "descuento_fijo"
          | "2x1"
          | "lleve_x_gratis"
          | "fidelidad",
        valor: p.valor,
        aplicaACategoria: p.aplica_a_categoria,
        itemIds: (p.promocion_items ?? []).map((pi) => pi.item_id),
        itemRegaloId: p.item_regalo_id,
        regaloNombre: regalo?.nombre ?? null,
        regaloPrecio: regalo?.precio_venta ?? 0,
      };
    });
  }

  return (
    <NuevaVentaForm
      items={items}
      sugerenciasProductos={[]}
      inventarioActivo={inventarioActivo}
      metodosPago={empresa?.metodos_pago_disponibles ?? []}
      promociones={promociones}
      crmActivo={crmActivo}
      contactos={contactosData ?? []}
      puntoVentaId={puntoSeleccionado}
      permiteApartados={permiteApartados}
      facturaElectronicaActiva={facturaElectronicaActiva}
    />
  );
}

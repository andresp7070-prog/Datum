import { redirect } from "next/navigation";
import Link from "next/link";
import { getPerfilActual, esRolDePlataforma } from "@/lib/empresa";
import { contextoPuntoDelPerfil } from "@/lib/puntos";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "./sidebar";
import { MenuMovil } from "./menu-movil";
import { PopupActualizacion } from "./popup-actualizacion";
import { NavegacionProvider } from "./navegacion";
import { NavegandoOverlay } from "./navegando-overlay";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const perfil = await getPerfilActual();

  if (!perfil) {
    redirect("/login");
  }

  const esDePlataforma = esRolDePlataforma(perfil.rol);

  // Primer gate de todos — antes que cambiar contraseña, aceptar términos
  // o cualquier otro paso: si Andrés desactivó esta empresa desde
  // /admin/clientes/[id], no importa en qué paso se haya quedado, nadie
  // de ahí entra hasta que la reactive. Nunca aplica a una cuenta de
  // plataforma (la suya propia también tiene fila en empresas).
  if (!esDePlataforma && perfil.empresas?.activa === false) {
    redirect("/cuenta-desactivada");
  }

  if (perfil.debe_cambiar_password) {
    redirect("/cambiar-password");
  }

  // Una cuenta limitada a un punto de venta (ej. Florida) no ve el menú
  // normal de la plataforma en absoluto — su única pantalla es el kiosko de
  // autopedido de ese punto. No hay forma de navegar a otro lado desde acá.
  if (perfil.punto_venta_id) {
    redirect(`/pedir/${perfil.punto_venta_id}`);
  }

  // Reemplaza la firma física del contrato — ver schema.sql, sección
  // "ACEPTACIÓN DEL CONTRATO DENTRO DE LA PLATAFORMA". Toda cuenta cliente
  // (nunca una de plataforma, que no le "firma" un contrato a sí misma)
  // tiene que aceptarlo antes de ver cualquier otra pantalla — incluidas
  // las cuentas que ya existían antes de que esto se construyera, porque
  // ninguna tiene terminos_aceptados_en todavía.
  if (!esDePlataforma && !perfil.empresas?.terminos_aceptados_en) {
    redirect("/aceptar-terminos");
  }

  let puntosVenta: { id: string; nombre: string }[] = [];
  let puntoSeleccionado: string | null = null;
  let mostrarSelectorPunto = false;
  let actualizacionPendiente: { id: string; titulo: string; contenido: string } | null = null;

  if (!esDePlataforma) {
    const supabase = await createClient();

    // La suscripción, los puntos de venta y el aviso de actualización no dependen
    // uno de otro: salen los tres al mismo tiempo (antes eran tres viajes seguidos
    // a la base de datos, y la pantalla no aparecía hasta que terminaba el último).
    const [{ data: suscripcion }, contexto, { data: ultimaActualizacion }] = await Promise.all([
      supabase
        .from("suscripciones")
        .select("fecha_fin_prueba")
        .eq("empresa_id", perfil.empresa_id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      // Los puntos de venta ya vienen dentro de la consulta del perfil: sin viaje extra.
      perfil.empresa_id ? contextoPuntoDelPerfil(supabase, perfil) : Promise.resolve(null),
      supabase
        .from("actualizaciones")
        .select("id, titulo, contenido")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    // Tercer gate (después de cambiar la contraseña y aceptar el
    // contrato): si ya se venció la prueba gratuita y la empresa todavía
    // no tiene ninguna tarjeta guardada en Wompi (ver metodos_pago en
    // schema.sql — ahora puede haber varias, no una sola), no puede
    // seguir usando la plataforma hasta que agregue al menos una — ver
    // CLAUDE.md, sección "Cobros".
    const pruebaVencida = suscripcion?.fecha_fin_prueba
      ? new Date(suscripcion.fecha_fin_prueba) < new Date()
      : false;

    if (pruebaVencida) {
      const { count: metodosExistentes } = await supabase
        .from("metodos_pago")
        .select("id", { count: "exact", head: true })
        .eq("empresa_id", perfil.empresa_id);
      if (!metodosExistentes) {
        redirect("/agregar-metodo-pago");
      }
    }

    if (contexto) {
      puntosVenta = contexto.puntosVenta;
      puntoSeleccionado = contexto.puntoSeleccionado;
      mostrarSelectorPunto = contexto.mostrarSelector;
    }

    if (ultimaActualizacion && ultimaActualizacion.id !== perfil.ultima_actualizacion_vista_id) {
      actualizacionPendiente = ultimaActualizacion;
    }
  }

  // El mismo menú se dibuja de dos formas: la barra de escritorio (768 px o más) y el cajón del celular (menu-movil.tsx).
  const propiedadesMenu = {
    modulosActivos: perfil.empresas?.modulos_activos ?? [],
    rolEmpresa: perfil.rol_empresa,
    esAdmin: esDePlataforma,
    puntosVenta,
    puntoSeleccionado,
    mostrarSelectorPunto,
    puntoFijoNombre:
      !mostrarSelectorPunto && perfil.punto_venta_id
        ? (puntosVenta.find((p) => p.id === perfil.punto_venta_id)?.nombre ?? null)
        : null,
  };

  return (
    <NavegacionProvider>
      <div className="flex min-h-screen">
        {actualizacionPendiente && <PopupActualizacion actualizacion={actualizacionPendiente} />}
        {/* Barra lateral: de 768 px en adelante queda exactamente como siempre. En el celular se esconde (con
            224 px fijos ocupaba más de la mitad de la pantalla y todas las pantallas se salían por la derecha) y
            el menú se abre con el botón ☰ del encabezado. */}
        <div className="hidden md:flex">
          <Sidebar {...propiedadesMenu} />
        </div>
        {/* min-w-0: sin esto, una gráfica o una tabla más ancha que la pantalla estira toda la columna (y con ella el
            encabezado) en vez de desplazarse dentro de su tarjeta. */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-3 bg-accent px-4 py-3 md:px-6 md:py-4">
            <div className="flex min-w-0 items-center gap-2">
              <MenuMovil {...propiedadesMenu} />
              <span className="truncate text-sm text-[#c7c8dd]">{perfil.nombre}</span>
            </div>
            <Link
              href="/cuenta"
              className="rounded-lg border border-[#3f4166] px-3 py-1.5 text-sm text-[#e3e3ef] hover:bg-accent-hover"
            >
              Mi cuenta
            </Link>
          </header>
          <main className="relative flex-1 p-4 md:p-6">
            {children}
            <NavegandoOverlay />
          </main>
        </div>
      </div>
    </NavegacionProvider>
  );
}

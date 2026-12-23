"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PuntoSelector } from "./punto-selector";
import { useNavegacion } from "./navegacion";
import type { PuntoVenta } from "@/lib/puntos";

// Clic normal (sin modificadores) navega vía startTransition, para que la
// pantalla anterior se quede visible con NavegandoOverlay encima en vez de
// desaparecer de golpe. Ctrl/Cmd/Shift/clic-central se dejan pasar tal cual,
// para no romper "abrir en pestaña nueva".
function manejarClic(
  e: React.MouseEvent<HTMLAnchorElement>,
  href: string,
  navegar: (href: string) => void,
) {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
    return;
  }
  e.preventDefault();
  navegar(href);
}

const modulos = [
  { nombre: "Resumen", href: "/resumen", slug: null },
  { nombre: "Ventas", href: "/ventas", slug: "ventas" },
  { nombre: "CRM", href: "/crm", slug: "crm" },
  { nombre: "Inventario", href: "/inventario", slug: "inventario" },
  { nombre: "Estado P y G", href: "/pyg", slug: "pyg" },
  { nombre: "Panel de control", href: "/insights", slug: "insights" },
  { nombre: "Promociones", href: "/promociones", slug: "promociones" },
  { nombre: "Nómina", href: "/nomina", slug: "nomina" },
];

// Mismo orden que "modulos" (el menú genérico que ve cualquier cliente),
// para que no se sienta como una experiencia distinta, con los exclusivos de
// admin agrupados en las puntas — "Panel" y "Crear cliente" (sin equivalente
// de cliente) primero, "Probar correos" al final.
const enlacesAdmin = [
  { nombre: "Panel", href: "/admin" },
  { nombre: "Empresas", href: "/admin/empresas" },
  { nombre: "Crear cliente", href: "/admin/clientes/nuevo" },
  { nombre: "Ventas", href: "/ventas" },
  { nombre: "CRM", href: "/admin/leads" },
  { nombre: "Inventario", href: "/inventario" },
  { nombre: "Estado P y G", href: "/admin/finanzas" },
  { nombre: "Panel de control", href: "/admin/panel" },
  { nombre: "Promociones", href: "/promociones" },
  { nombre: "Nómina", href: "/nomina" },
  { nombre: "Probar correos", href: "/admin/correos" },
];

function IconoCandado() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M5 7V4.8a3 3 0 0 1 6 0V7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function LogoCompass({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
      <path
        d="M 24 42 A 18 18 0 1 1 36.321 37.122"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M24 10 L29 24 L24 38 L19 24 Z" fill="currentColor" />
    </svg>
  );
}

function estaHabilitado(
  modulo: (typeof modulos)[number],
  modulosActivos: string[],
  esVendedor: boolean,
) {
  if (esVendedor) return modulo.slug === "ventas";
  return modulo.slug === null || modulosActivos.includes(modulo.slug);
}

export type PropiedadesSidebar = {
  modulosActivos: string[];
  rolEmpresa: "administrador" | "vendedor";
  esAdmin?: boolean;
  puntosVenta?: PuntoVenta[];
  puntoSeleccionado?: string | null;
  mostrarSelectorPunto?: boolean;
  puntoFijoNombre?: string | null;
};

export function Sidebar({
  modulosActivos,
  rolEmpresa,
  esAdmin = false,
  puntosVenta = [],
  puntoSeleccionado = null,
  mostrarSelectorPunto = false,
  puntoFijoNombre = null,
  movil = false,
  alNavegar,
}: PropiedadesSidebar & {
  // true = la versión del celular: el mismo menú dentro del cajón que se abre con el botón ☰ (ver
  // menu-movil.tsx), con su propio ancho y alto en vez del ancho fijo de la barra de escritorio.
  movil?: boolean;
  // Se llama al elegir una opción, para que el cajón del celular se cierre.
  alNavegar?: () => void;
}) {
  const pathname = usePathname();
  const { navegar } = useNavegacion();
  const esVendedor = rolEmpresa === "vendedor";

  // En escritorio la barra mide siempre 224 px (w-56) y se queda pegada a la izquierda (idéntica a como era). En el celular,
  // el cajón mide un poco más, nunca más del 85 % de la pantalla, y se desplaza si el menú no cabe a lo alto.
  const claseNav = movil
    ? "flex h-full w-72 max-w-[85vw] flex-col justify-between overflow-y-auto bg-accent p-4"
    : "flex w-56 shrink-0 flex-col justify-between bg-accent p-4";
  const alHacerClic = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    manejarClic(e, href, navegar);
    alNavegar?.();
  };

  const habilitados = modulos.filter((m) => estaHabilitado(m, modulosActivos, esVendedor));
  // Para un vendedor, lo que no ve no es porque falte en el plan — es su rol.
  // No tiene sentido mostrarle candados de "no incluido en tu plan".
  const bloqueados = esVendedor
    ? []
    : modulos.filter((m) => !estaHabilitado(m, modulosActivos, esVendedor));

  if (esAdmin) {
    return (
      <nav className={claseNav}>
        <div>
          <div className="mb-6 flex items-center gap-3 px-3 text-white">
            <LogoCompass className="h-9 w-9" />
            <span className="font-serif text-4xl font-semibold text-white">Datum</span>
          </div>
          <ul className="space-y-1">
            {enlacesAdmin.map((enlace) => {
              // "/admin" es prefijo de todas las demás rutas de este menú
              // (/admin/leads, /admin/finanzas...) — sin este caso especial,
              // "Panel" y la sección en la que de verdad estás quedan
              // marcadas activas al mismo tiempo.
              const activo =
                enlace.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === enlace.href || pathname.startsWith(`${enlace.href}/`);
              return (
                <li key={enlace.href}>
                  <Link
                    href={enlace.href}
                    onClick={(e) => alHacerClic(e, enlace.href)}
                    className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                      activo
                        ? "bg-amber-600 text-white"
                        : "text-[#c7c8dd] hover:bg-accent-hover"
                    }`}
                  >
                    {enlace.nombre}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="flex items-center gap-1.5 px-3 text-[11px] whitespace-nowrap text-[#8f91b0]">
          <LogoCompass className="h-3 w-3 shrink-0" />
          <span>Desarrollado por Datum</span>
        </div>
      </nav>
    );
  }

  return (
    <nav className={claseNav}>
      <div>
        <div className="mb-6 flex items-center gap-3 px-3 text-white">
          <LogoCompass className="h-9 w-9" />
          <span className="font-serif text-4xl font-semibold text-white">Datum</span>
        </div>

        {mostrarSelectorPunto && (
          <div className="mb-3">
            <PuntoSelector puntos={puntosVenta} seleccionado={puntoSeleccionado} alElegir={alNavegar} />
          </div>
        )}
        {!mostrarSelectorPunto && puntoFijoNombre && (
          <div className="mb-3 px-3 py-2">
            <p className="text-xs font-medium text-[#9496b8]">Punto de venta</p>
            <p className="text-sm text-[#e3e3ef]">{puntoFijoNombre}</p>
          </div>
        )}

        <ul className="space-y-1">
          {habilitados.map((modulo) => {
            const activo = pathname === modulo.href || pathname.startsWith(`${modulo.href}/`);
            return (
              <li key={modulo.href}>
                <Link
                  href={modulo.href}
                  onClick={(e) => alHacerClic(e, modulo.href)}
                  className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                    activo
                      ? "bg-amber-600 text-white"
                      : "text-[#c7c8dd] hover:bg-accent-hover"
                  }`}
                >
                  {modulo.nombre}
                </Link>
              </li>
            );
          })}
          {/* No es un módulo (no cuenta contra modulos_activos ni el límite
              del plan — ver CLAUDE.md) así que no pasa por estaHabilitado()
              ni por "bloqueados": se ve siempre, igual para toda empresa. La
              propia pantalla decide qué mostrar según si ya tiene fila en
              integraciones_factus (invita a escribir, pendiente, activa o
              suspendida) — agregado 2026-11-19 a pedido de Andrés. */}
          {!esVendedor && (
            <li>
              <Link
                href="/facturacion-electronica"
                onClick={(e) => alHacerClic(e, "/facturacion-electronica")}
                className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                  pathname === "/facturacion-electronica"
                    ? "bg-amber-600 text-white"
                    : "text-[#c7c8dd] hover:bg-accent-hover"
                }`}
              >
                Facturación electrónica
              </Link>
            </li>
          )}
        </ul>

        {bloqueados.length > 0 && (
          <>
            <hr className="my-3 border-accent-hover" />
            <ul className="space-y-1">
              {bloqueados.map((modulo) => (
                <li key={modulo.href}>
                  <span
                    title="No incluido en tu plan actual"
                    className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-[#6b6d8c]"
                  >
                    {modulo.nombre}
                    <IconoCandado />
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="flex items-center gap-1.5 px-3 text-[11px] whitespace-nowrap text-[#8f91b0]">
        <LogoCompass className="h-3 w-3 shrink-0" />
        <span>Desarrollado por Datum</span>
      </div>
    </nav>
  );
}

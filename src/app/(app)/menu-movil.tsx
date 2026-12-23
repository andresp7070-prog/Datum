"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar, type PropiedadesSidebar } from "./sidebar";

// El menú lateral en el celular (pedido de Andrés, 2026-12-23). La barra de escritorio mide 224 px fijos y en una pantalla
// de 390 px ocupaba más de la mitad: TODAS las pantallas se salían por la derecha. Por debajo de `md` (768 px) esa barra
// se esconde (layout.tsx) y en su lugar va este botón ☰, en el encabezado, que abre el mismo menú como un cajón encima de
// la pantalla. En 768 px o más no se ve nada de esto y la barra queda como siempre.
//
// El cajón se cierra solo con: elegir una opción o un punto de venta (Sidebar llama a `alNavegar`), tocar fuera del menú,
// la tecla Escape, o cualquier cambio de pantalla (por ejemplo, el botón «atrás» del navegador). Mientras está abierto,
// la pantalla de atrás no se desplaza.
export function MenuMovil(props: PropiedadesSidebar) {
  const pathname = usePathname();
  // Se guarda EN QUÉ pantalla se abrió, en vez de un simple sí/no: si la pantalla cambia, `abierto` pasa a ser falso
  // solo, sin tener que cerrarlo a mano desde un efecto.
  const [abiertoEn, setAbiertoEn] = useState<string | null>(null);
  const abierto = abiertoEn === pathname;
  const cerrar = () => setAbiertoEn(null);

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbiertoEn(null);
    };
    document.addEventListener("keydown", alTeclear);
    // Si la pantalla se agranda hasta 768 px o más con el cajón abierto (por ejemplo, al girar una tablet), la barra de
    // escritorio vuelve sola: el cajón se cierra para no dejar la pantalla de atrás sin poder desplazarse.
    const escritorio = window.matchMedia("(min-width: 768px)");
    const alCambiarTamano = () => {
      if (escritorio.matches) setAbiertoEn(null);
    };
    escritorio.addEventListener("change", alCambiarTamano);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", alTeclear);
      escritorio.removeEventListener("change", alCambiarTamano);
      document.body.style.overflow = overflowAnterior;
    };
  }, [abierto]);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbiertoEn(pathname)}
        aria-label="Abrir el menú"
        aria-expanded={abierto}
        className="-ml-2 rounded-lg p-2 text-[#e3e3ef] hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 md:hidden"
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>

      {abierto && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          {/* Tocar fuera del menú lo cierra */}
          <button type="button" aria-label="Cerrar el menú" onClick={cerrar} className="absolute inset-0 bg-black/50" />
          <div className="relative h-full w-fit">
            <Sidebar {...props} movil alNavegar={cerrar} />
          </div>
        </div>
      )}
    </>
  );
}

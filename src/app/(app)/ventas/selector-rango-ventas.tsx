"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ahoraFecha,
  primerDiaDelAnio,
  primerDiaDelMes,
  ultimoDiaDelAnio,
  ultimoDiaDelMes,
} from "@/lib/fecha";

type Atajo = "este_mes" | "mes_anterior" | "este_anio";

const ATAJOS: { tipo: Atajo; etiqueta: string }[] = [
  { tipo: "este_mes", etiqueta: "Este mes" },
  { tipo: "mes_anterior", etiqueta: "Mes anterior" },
  { tipo: "este_anio", etiqueta: "Este año" },
];

// Las fechas (desde y hasta, ambas incluidas) de cada atajo, en días de Colombia.
function rangoDelAtajo(tipo: Atajo, hoy: string): { desde: string; hasta: string } {
  if (tipo === "este_mes") return { desde: primerDiaDelMes(hoy), hasta: ultimoDiaDelMes(hoy) };
  if (tipo === "mes_anterior") {
    return { desde: primerDiaDelMes(hoy, -1), hasta: ultimoDiaDelMes(hoy, -1) };
  }
  return { desde: primerDiaDelAnio(hoy), hasta: ultimoDiaDelAnio(hoy) };
}

// El selector de fechas del Historial de Ventas. Tiene las mismas opciones que el filtro del Panel de
// control (decidido por Andrés el 2026-12-23, para que no se vea cargado de filtros): «Este mes»,
// «Mes anterior», «Este año» y «Personalizado» (las fechas Desde/Hasta a mano, que solo se ven al
// elegir «Personalizado»). Sin ningún filtro puesto la lista muestra los últimos 30 días y ningún
// botón queda marcado; «Limpiar filtro» vuelve ahí. El filtro «todo» (`?todo=1`) se sigue entendiendo
// si llega en la dirección, pero ya no hay botón para él.
export function SelectorRangoVentas({
  modo,
  desde,
  hasta,
}: {
  modo: "ultimo_mes" | "rango" | "todo";
  desde: string;
  hasta: string;
}) {
  const router = useRouter();

  // Qué botón corresponde al rango que se está viendo: el atajo, si las fechas son justo las suyas;
  // si no, es un rango escrito a mano («Personalizado»).
  const hoy = ahoraFecha();
  const atajoActivo =
    modo === "rango"
      ? (ATAJOS.find((a) => {
          const rango = rangoDelAtajo(a.tipo, hoy);
          return rango.desde === desde && rango.hasta === hasta;
        })?.tipo ?? null)
      : null;
  const personalizadoActivo = modo === "rango" && atajoActivo === null;

  const [mostrarPersonalizado, setMostrarPersonalizado] = useState(personalizadoActivo);
  const [desdeInput, setDesdeInput] = useState(desde);
  const [hastaInput, setHastaInput] = useState(hasta);

  function ir(nuevoDesde: string, nuevoHasta: string) {
    router.push(`/ventas?desde=${nuevoDesde}&hasta=${nuevoHasta}`);
  }

  function aplicar() {
    if (!desdeInput || !hastaInput) return;
    ir(desdeInput, hastaInput);
  }

  function limpiar() {
    router.push("/ventas");
  }

  function elegirAtajo(tipo: Atajo) {
    const rango = rangoDelAtajo(tipo, ahoraFecha());
    setMostrarPersonalizado(false);
    setDesdeInput(rango.desde);
    setHastaInput(rango.hasta);
    ir(rango.desde, rango.hasta);
  }

  function claseBoton(activo: boolean) {
    return `rounded-lg border px-3 py-1.5 text-xs font-medium ${
      activo
        ? "border-gray-400 bg-gray-100 text-gray-900"
        : "border-gray-300 text-gray-700 hover:bg-gray-100"
    }`;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {ATAJOS.map((atajo) => (
          <button
            key={atajo.tipo}
            type="button"
            onClick={() => elegirAtajo(atajo.tipo)}
            className={claseBoton(atajoActivo === atajo.tipo)}
          >
            {atajo.etiqueta}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setMostrarPersonalizado((v) => !v)}
          className={claseBoton(personalizadoActivo)}
        >
          Personalizado
        </button>
        {modo !== "ultimo_mes" && (
          <button
            type="button"
            onClick={limpiar}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100"
          >
            Limpiar filtro
          </button>
        )}
      </div>

      {mostrarPersonalizado && (
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">Desde</label>
            <input
              type="date"
              value={desdeInput}
              onChange={(e) => setDesdeInput(e.target.value)}
              className="rounded-lg border border-gray-300 px-2 py-1.5 text-xs focus:border-gray-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">Hasta</label>
            <input
              type="date"
              value={hastaInput}
              onChange={(e) => setHastaInput(e.target.value)}
              className="rounded-lg border border-gray-300 px-2 py-1.5 text-xs focus:border-gray-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={aplicar}
            disabled={!desdeInput || !hastaInput}
            className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
          >
            Aplicar
          </button>
        </div>
      )}
    </div>
  );
}

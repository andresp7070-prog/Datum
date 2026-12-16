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

// El selector de fechas del Historial de Ventas. Mismo estilo que el de
// Estado de P y G, con dos atajos más: "Últimos 30 días" (lo que se ve sin
// ningún filtro) y "Todo" (sin límite de fechas, para ver también las ventas
// importadas de hace meses o años).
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

  function preset(tipo: "este_mes" | "mes_anterior" | "este_anio") {
    const hoy = ahoraFecha();
    let dIso: string;
    let hIso: string;
    if (tipo === "este_mes") {
      dIso = primerDiaDelMes(hoy);
      hIso = ultimoDiaDelMes(hoy);
    } else if (tipo === "mes_anterior") {
      dIso = primerDiaDelMes(hoy, -1);
      hIso = ultimoDiaDelMes(hoy, -1);
    } else {
      dIso = primerDiaDelAnio(hoy);
      hIso = ultimoDiaDelAnio(hoy);
    }
    setDesdeInput(dIso);
    setHastaInput(hIso);
    ir(dIso, hIso);
  }

  function claseBoton(activo: boolean) {
    return `rounded-lg border px-3 py-1.5 text-xs font-medium ${
      activo
        ? "border-gray-400 bg-gray-100 text-gray-900"
        : "border-gray-300 text-gray-700 hover:bg-gray-100"
    }`;
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={limpiar} className={claseBoton(modo === "ultimo_mes")}>
          Últimos 30 días
        </button>
        <button type="button" onClick={() => preset("este_mes")} className={claseBoton(false)}>
          Este mes
        </button>
        <button type="button" onClick={() => preset("mes_anterior")} className={claseBoton(false)}>
          Mes anterior
        </button>
        <button type="button" onClick={() => preset("este_anio")} className={claseBoton(false)}>
          Este año
        </button>
        <button
          type="button"
          onClick={() => router.push("/ventas?todo=1")}
          className={claseBoton(modo === "todo")}
        >
          Todo
        </button>
      </div>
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
  );
}

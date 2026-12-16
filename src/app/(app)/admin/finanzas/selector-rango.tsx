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

export function SelectorRangoFinanzas({ desde, hasta }: { desde: string; hasta: string }) {
  const router = useRouter();
  const [desdeInput, setDesdeInput] = useState(desde);
  const [hastaInput, setHastaInput] = useState(hasta);

  function ir(nuevoDesde: string, nuevoHasta: string) {
    router.push(`/admin/finanzas?desde=${nuevoDesde}&hasta=${nuevoHasta}`);
  }

  function aplicar() {
    if (!desdeInput || !hastaInput) return;
    ir(desdeInput, hastaInput);
  }

  function limpiar() {
    const hoy = ahoraFecha();
    setDesdeInput(primerDiaDelMes(hoy));
    setHastaInput(ultimoDiaDelMes(hoy));
    router.push("/admin/finanzas");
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

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => preset("este_mes")}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
        >
          Este mes
        </button>
        <button
          type="button"
          onClick={() => preset("mes_anterior")}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
        >
          Mes anterior
        </button>
        <button
          type="button"
          onClick={() => preset("este_anio")}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
        >
          Este año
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
      <button
        type="button"
        onClick={limpiar}
        className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100"
      >
        Limpiar filtro
      </button>
    </div>
  );
}

"use client";

import { useState } from "react";
import { asignarSku } from "./actions";

// Aviso de la lista de Productos cuando hay productos sin SKU (por ejemplo los que entraron por
// la importación CSV antes de que esta asignara uno), con el botón que se lo pone a todos.
export function AsignarSku({
  faltantes,
  usaPuntos,
}: {
  faltantes: number;
  usaPuntos: boolean;
}) {
  const [asignando, setAsignando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function asignar() {
    setAsignando(true);
    setError(null);
    try {
      const r = await asignarSku();
      if (r.error && r.asignados === 0) {
        setError(r.error);
        setAsignando(false);
        return;
      }
      // Se recarga la página entera (con el resultado en la dirección): este aviso desaparece
      // cuando ya no quedan productos sin SKU, y un refresco normal de Next a veces no
      // aplicaba el cambio cuando el componente que lo pidió es justo el que se quita.
      const pendientes = r.pendientes > 0 ? `&skuPend=${r.pendientes}` : "";
      window.location.assign(`/inventario?sku=${r.asignados}${pendientes}`);
    } catch {
      setError("No se pudo asignar. Revisa tu conexión e inténtalo de nuevo.");
      setAsignando(false);
    }
  }

  return (
    <div className="mb-4 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-600">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-[16rem] flex-1">
          {faltantes} producto{faltantes === 1 ? "" : "s"} no tiene{faltantes === 1 ? "" : "n"} SKU
          {usaPuntos ? " (contando todos los puntos de venta)" : ""}. Se les puede asignar uno
          automático, en orden (de 5 dígitos); los que ya tienen no se tocan.
        </p>
        <button
          type="button"
          onClick={asignar}
          disabled={asignando}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
        >
          {asignando ? "Asignando..." : "Asignar SKU"}
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

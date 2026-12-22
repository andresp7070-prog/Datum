"use client";

import { useState } from "react";
import { CampoMoneda } from "@/components/campo-moneda";
import { convertirInsumoEnProducto } from "./actions";

// Solo se muestra en la ficha de un insumo. Convertirlo en producto pide el precio de venta; lo
// demás (cantidad, costo, proveedor, recetas donde se usa) se queda igual.
export function ConvertirEnProducto({ itemId, costo }: { itemId: string; costo: number | null }) {
  const [abierto, setAbierto] = useState(false);
  const [precio, setPrecio] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const precioNum = Number(precio);
  const ganancia = precio.trim() !== "" && costo !== null ? precioNum - costo : null;

  async function convertir() {
    setError(null);
    if (precio.trim() === "" || Number.isNaN(precioNum) || precioNum < 0) {
      setError("El precio de venta es obligatorio y debe ser un número mayor o igual a cero.");
      return;
    }

    setGuardando(true);
    try {
      const resultado = await convertirInsumoEnProducto({ itemId, precioVenta: precioNum });
      if (resultado.error) {
        setError(resultado.error);
        return;
      }
      // Después de convertir, la ficha cambia por completo (desaparecen la etiqueta «Insumo» y
      // este mismo botón). Se recarga la página entera en vez de usar router.refresh(): pasa una
      // sola vez por insumo, y con el refresco normal, cuando el componente que lo pide es
      // justo el que desaparece, a veces el navegador recibía la ficha nueva y no la mostraba
      // (visto en pruebas, ~1 de cada 4); recargar siempre deja la pantalla al día.
      setAbierto(false);
      window.location.reload();
    } finally {
      setGuardando(false);
    }
  }

  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
      >
        Convertir en producto
      </button>
    );
  }

  return (
    <div className="w-72 rounded-lg border border-gray-200 bg-gray-50 p-3">
      <p className="mb-3 text-xs text-gray-500">
        Un producto se puede vender en Ventas; un insumo no. Su cantidad, su costo y las recetas
        donde se usa no cambian.
      </p>
      <CampoMoneda
        id="precioVentaConversion"
        label="Precio de venta"
        required
        value={precio}
        onChange={(valor) => {
          setPrecio(valor);
          setError(null);
        }}
      />
      {ganancia !== null && (
        <p className={`mt-1 text-xs ${ganancia >= 0 ? "text-green-600" : "text-red-600"}`}>
          Ganancia por unidad:{" "}
          {ganancia.toLocaleString("es-CO", { style: "currency", currency: "COP" })}
        </p>
      )}
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={convertir}
          disabled={guardando}
          className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
        >
          {guardando ? "Convirtiendo..." : "Convertir"}
        </button>
        <button
          type="button"
          onClick={() => {
            setAbierto(false);
            setError(null);
          }}
          className="rounded-lg px-3 py-1.5 text-xs text-gray-500 hover:text-gray-700"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}

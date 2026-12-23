"use client";

import { useState } from "react";
import Link from "next/link";
import { sinTildes } from "@/lib/texto";
import { etiquetaUnidad } from "@/lib/unidades";
import { InventarioTabs } from "./inventario-tabs";
import { EtiquetasItem } from "./etiquetas-item";
import { AsignarSku } from "./asignar-sku";
import { clasificarItem, siNo } from "@/lib/inventario-etiquetas";
import { DescargarCsv } from "@/components/descargar-csv";

type Item = {
  id: string;
  nombre: string;
  sku: string | null;
  categoria: string | null;
  unidad: string;
  cantidad: number;
  costo: number | null;
  precio_venta: number | null;
  marca: string | null;
  tipo: string;
  es_insumo: boolean;
  usadoComoInsumo: boolean;
  tieneReceta: boolean;
  diasRestantes: number | null;
  fotoUrl: string | null;
};

type Orden =
  | "cantidad-asc"
  | "cantidad-desc"
  | "dias-asc"
  | "dias-desc"
  | "costo-asc"
  | "costo-desc";

const opcionesOrden: { value: Orden; label: string }[] = [
  { value: "cantidad-asc", label: "Cantidad: menor a mayor" },
  { value: "cantidad-desc", label: "Cantidad: mayor a menor" },
  { value: "dias-asc", label: "Se acaba antes" },
  { value: "dias-desc", label: "Se acaba después" },
  { value: "costo-asc", label: "Costo: menor a mayor" },
  { value: "costo-desc", label: "Costo: mayor a menor" },
];

function formatoMoneda(valor: number | null) {
  if (valor === null) return "—";
  return valor.toLocaleString("es-CO", { style: "currency", currency: "COP" });
}

export function DirectorioInventario({
  items,
  creado,
  skuFaltantes,
  skuAsignados,
  skuPendientes,
  usaPuntos,
}: {
  items: Item[];
  creado: boolean;
  // Productos de la empresa que no tienen SKU (0 = no se muestra el aviso).
  skuFaltantes: number;
  // Resultado de «Asignar SKU» al recargar: cuántos se asignaron (null = no vienen de ahí).
  skuAsignados: number | null;
  skuPendientes: number;
  usaPuntos: boolean;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [orden, setOrden] = useState<Orden>("cantidad-asc");

  const filtrados = items
    .filter((item) => {
      const q = sinTildes(busqueda.trim());
      if (!q) return true;
      return (
        sinTildes(item.nombre).includes(q) ||
        sinTildes(item.categoria ?? "").includes(q) ||
        sinTildes(item.marca ?? "").includes(q)
      );
    })
    .sort((a, b) => {
      if (orden === "cantidad-asc") return a.cantidad - b.cantidad;
      if (orden === "cantidad-desc") return b.cantidad - a.cantidad;
      // Sin ventas suficientes para proyectar (null) siempre va al final, sin importar la dirección
      if (orden === "dias-asc") {
        if (a.diasRestantes === null) return 1;
        if (b.diasRestantes === null) return -1;
        return a.diasRestantes - b.diasRestantes;
      }
      if (orden === "dias-desc") {
        if (a.diasRestantes === null) return 1;
        if (b.diasRestantes === null) return -1;
        return b.diasRestantes - a.diasRestantes;
      }
      // Sin costo registrado (null) siempre va al final, sin importar la dirección
      if (orden === "costo-asc") {
        if (a.costo === null) return 1;
        if (b.costo === null) return -1;
        return a.costo - b.costo;
      }
      if (a.costo === null) return 1;
      if (b.costo === null) return -1;
      return b.costo - a.costo;
    });

  // Producto / Servicio / Insumo / Receta salen de la misma regla que las etiquetas de la pantalla
  // (src/lib/inventario-etiquetas.ts): lo que ves en la lista es lo que baja en el archivo.
  const filasCsv = filtrados.map((item) => {
    const clase = clasificarItem({
      tipo: item.tipo,
      esInsumo: item.es_insumo,
      usadoComoInsumo: item.usadoComoInsumo,
      tieneReceta: item.tieneReceta,
    });
    return {
      nombre: item.nombre,
      sku: item.sku ?? "",
      producto: siNo(clase.producto),
      servicio: siNo(clase.servicio),
      insumo: siNo(clase.insumo),
      receta: siNo(clase.receta),
      categoria: item.categoria ?? "",
      marca: item.marca ?? "",
      unidad: etiquetaUnidad(item.unidad),
      cantidad: item.cantidad,
      dias_restantes: item.diasRestantes ?? "",
      costo: item.costo ?? "",
      precio_venta: item.precio_venta ?? "",
    };
  });

  return (
    <div>
      <InventarioTabs />

      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-900">Inventario</h1>
        <div className="flex gap-2">
          <DescargarCsv
            filas={filasCsv}
            columnas={[
              { clave: "nombre", titulo: "Nombre" },
              { clave: "sku", titulo: "SKU" },
              { clave: "producto", titulo: "Producto" },
              { clave: "servicio", titulo: "Servicio" },
              { clave: "insumo", titulo: "Insumo" },
              { clave: "receta", titulo: "Receta" },
              { clave: "categoria", titulo: "Categoría" },
              { clave: "marca", titulo: "Marca" },
              { clave: "unidad", titulo: "Unidad" },
              { clave: "cantidad", titulo: "Cantidad" },
              { clave: "dias_restantes", titulo: "Días restantes" },
              { clave: "costo", titulo: "Costo" },
              { clave: "precio_venta", titulo: "Precio de venta" },
            ]}
            nombreArchivo="inventario.csv"
          />
          <Link
            href="/inventario/nuevo"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Agregar producto
          </Link>
        </div>
      </div>

      {creado && (
        <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          Producto creado correctamente.
        </p>
      )}

      {skuAsignados !== null && (
        <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          {skuAsignados === 0
            ? "Todos los productos ya tienen SKU."
            : `Listo: se asignó SKU a ${skuAsignados} producto${skuAsignados === 1 ? "" : "s"}.`}
          {skuPendientes > 0 &&
            ` Quedaron ${skuPendientes} sin SKU; vuelve a intentarlo con el botón de abajo.`}
        </p>
      )}

      {skuFaltantes > 0 && <AsignarSku faltantes={skuFaltantes} usaPuntos={usaPuntos} />}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre, categoría o marca"
          className="w-full max-w-xs rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-500 focus:outline-none"
        />
        <select
          value={orden}
          onChange={(e) => setOrden(e.target.value as Orden)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-500 focus:outline-none"
        >
          {opcionesOrden.map((opcion) => (
            <option key={opcion.value} value={opcion.value}>
              {opcion.label}
            </option>
          ))}
        </select>
      </div>

      {filtrados.length === 0 ? (
        <p className="text-gray-400">No hay productos que coincidan.</p>
      ) : (
        <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
          {filtrados.map((item) => (
            <li key={item.id}>
              <Link
                href={`/inventario/${item.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 max-md:flex-wrap max-md:gap-y-2"
              >
                <div className="flex items-center gap-3">
                  {item.fotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.fotoUrl}
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-lg border border-gray-200 bg-gray-50 object-contain p-0.5"
                    />
                  ) : (
                    <div className="h-10 w-10 shrink-0 rounded-lg border border-dashed border-gray-200" />
                  )}
                  <div>
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-gray-900">
                      {item.nombre}
                      <EtiquetasItem
                        tipo={item.tipo}
                        esInsumo={item.es_insumo}
                        usadoComoInsumo={item.usadoComoInsumo}
                        tieneReceta={item.tieneReceta}
                        tamano="pequena"
                      />
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-6 text-right text-sm max-md:flex-wrap max-md:gap-x-5 max-md:gap-y-1 max-md:text-left">
                  <div>
                    <p className="text-xs text-gray-400">Cantidad</p>
                    <p
                      className={`font-medium ${
                        item.cantidad <= 0 ? "text-red-600" : "text-gray-900"
                      }`}
                    >
                      {item.cantidad} {etiquetaUnidad(item.unidad)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Se acaba en</p>
                    <p
                      className={`font-medium ${
                        item.diasRestantes !== null && item.diasRestantes <= 3
                          ? "text-red-600"
                          : item.diasRestantes !== null && item.diasRestantes <= 7
                            ? "text-amber-600"
                            : "text-gray-900"
                      }`}
                    >
                      {item.diasRestantes !== null ? `${item.diasRestantes} día(s)` : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Costo</p>
                    <p className="font-medium text-gray-900">{formatoMoneda(item.costo)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Precio de venta</p>
                    <p className="font-medium text-gray-900">{formatoMoneda(item.precio_venta)}</p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

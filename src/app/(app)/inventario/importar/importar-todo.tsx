"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { sinTildes } from "@/lib/texto";
import { etiquetaUnidad } from "@/lib/unidades";
import { DescargarCsv } from "@/components/descargar-csv";
import { ejemplosInventario } from "@/lib/ejemplos-negocio";
import { createClient } from "@/lib/supabase/client";
import { leerTodas } from "@/lib/leer-todas";
import {
  PLANTILLA_PRODUCTOS,
  PLANTILLA_RECETAS,
  formatoCantidad,
  parsearProductos,
  parsearRecetas,
  revisarCruce,
} from "@/lib/importar-inventario";
import { cargarInventarioInicial, cargarRecetasIniciales } from "./actions";

// Importar el inventario en UNA sola pantalla: el archivo de productos (con las columnas Sí/No
// es_producto, es_insumo y es_receta) y, si los hay, el archivo de recetas. Se revisan juntos antes de
// guardar (que los ingredientes existan, que lo marcado como receta tenga ingredientes…) y un solo
// botón guarda todo: primero los productos y después las recetas, con las mismas funciones de la base
// de datos de siempre. La lógica de leer y revisar los archivos está en `src/lib/importar-inventario.ts`.

type PuntoVenta = { id: string; nombre: string };
type Archivo = { nombre: string; texto: string };

type ResultadoCarga = {
  productos: {
    creados: number;
    actualizados: number;
    skuAsignados: number;
    avisoSku: string | null;
  } | null;
  recetas: { creadas: number; errores: string[] } | null;
  // Líneas de receta que ni se intentaron guardar porque la revisión les encontró problemas.
  lineasOmitidas: number;
  // Si los productos quedaron guardados pero las recetas fallaron (el archivo de recetas se conserva).
  errorRecetas: string | null;
};

function plural(n: number, uno: string, varios: string) {
  return n === 1 ? uno : varios;
}

// Frases con el singular y el plural escritos completos. Pegar terminaciones sueltas ("tiene" + "n") dentro del
// JSX ya produjo errores de redacción («no sen van», «importóron», «tienenalgún»): estas se escriben enteras.
function frasePocasLineasConProblema(n: number) {
  return n === 1
    ? '1 línea de receta tiene algún problema (columna "Error" abajo) y no se va a importar. El resto sí.'
    : `${n} líneas de receta tienen algún problema (columna "Error" abajo) y no se van a importar. El resto sí.`;
}

function fraseFilasConProblema(n: number) {
  return n === 1
    ? '1 fila tiene algún problema (columna "Error" abajo). Descarga el archivo de arriba para ver el detalle, corrígelo en tu CSV original y vuelve a subirlo.'
    : `${n} filas tienen algún problema (columna "Error" abajo). Descarga el archivo de arriba para verlos todos con el detalle, corrígelos en tu CSV original y vuelve a subirlo.`;
}

function fraseLineasOmitidas(n: number) {
  return n === 1
    ? "1 línea de receta no se importó por tener problemas (la viste en la revisión)."
    : `${n} líneas de receta no se importaron por tener problemas (las viste en la revisión).`;
}

export function ImportarInventario({
  puntosVenta = [],
  puntoInicial = null,
  tipoNegocio = null,
}: {
  puntosVenta?: PuntoVenta[];
  puntoInicial?: string | null;
  tipoNegocio?: string | null;
}) {
  const router = useRouter();
  const inputProductos = useRef<HTMLInputElement>(null);
  const inputRecetas = useRef<HTMLInputElement>(null);
  const usaPuntos = puntosVenta.length > 0;
  const ejemplo = ejemplosInventario(tipoNegocio).producto;

  const [puntoVentaId, setPuntoVentaId] = useState(puntoInicial ?? "");
  const [reemplazar, setReemplazar] = useState(false);
  const [archivoProductos, setArchivoProductos] = useState<Archivo | null>(null);
  const [archivoRecetas, setArchivoRecetas] = useState<Archivo | null>(null);
  const [errorLectura, setErrorLectura] = useState<string | null>(null);

  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoCarga | null>(null);

  // Lo que YA existe en el inventario (nombre y unidad), para revisar que los ingredientes existan y
  // para convertir la «medida» de las recetas. Se vuelve a leer al cambiar de punto de venta y después
  // de guardar. `clave` dice a qué punto/lectura pertenece lo que hay guardado: si no coincide con la
  // actual, todavía se está leyendo.
  const [recarga, setRecarga] = useState(0);
  const claveBd = `${puntoVentaId}|${recarga}`;
  const [datosBd, setDatosBd] = useState<{
    clave: string;
    items: { nombre: string; unidad: string }[] | null;
  } | null>(null);

  useEffect(() => {
    let vigente = true;
    (async () => {
      let items: { nombre: string; unidad: string }[] | null = null;
      try {
        const supabase = createClient();
        const lectura = await leerTodas<{ nombre: string; unidad: string }>((desde, hasta) => {
          let consulta = supabase.from("inventario_items").select("nombre, unidad").order("id");
          if (puntoVentaId) consulta = consulta.eq("punto_venta_id", puntoVentaId);
          return consulta.range(desde, hasta);
        });
        items = lectura.error || lectura.excedido ? null : lectura.data;
      } catch {
        items = null;
      }
      if (vigente) setDatosBd({ clave: claveBd, items });
    })();
    return () => {
      vigente = false;
    };
  }, [claveBd, puntoVentaId]);

  const inventarioBd = useMemo(() => {
    const cargando = datosBd?.clave !== claveBd;
    return { cargando, items: cargando ? null : (datosBd?.items ?? null) };
  }, [datosBd, claveBd]);

  const productos = useMemo(
    () => (archivoProductos ? parsearProductos(archivoProductos.texto) : null),
    [archivoProductos],
  );

  // La unidad de cada ingrediente: la que ya tiene en el inventario y, si es nuevo, la del archivo de
  // productos (así «300 gramos» de un arroz que se carga en kilogramos en este mismo archivo se convierte).
  const unidadDe = useMemo(() => {
    const deLaBase = new Map((inventarioBd.items ?? []).map((i) => [sinTildes(i.nombre.trim()), i.unidad]));
    const delArchivo = new Map(
      (productos?.filas ?? [])
        .filter((f) => f.nombre)
        .map((f) => [sinTildes(f.nombre.trim()), f.unidad] as const),
    );
    return (nombreSinTildes: string) => deLaBase.get(nombreSinTildes) ?? delArchivo.get(nombreSinTildes) ?? null;
  }, [inventarioBd.items, productos]);

  const recetas = useMemo(
    () => (archivoRecetas ? parsearRecetas(archivoRecetas.texto, unidadDe) : null),
    [archivoRecetas, unidadDe],
  );

  const nombresBd = useMemo(
    () =>
      !inventarioBd.cargando && inventarioBd.items
        ? new Set(inventarioBd.items.map((i) => sinTildes(i.nombre.trim())))
        : null,
    [inventarioBd],
  );

  const filasProductos = useMemo(() => productos?.filas ?? [], [productos]);
  const filasRecetas = useMemo(() => recetas?.filas ?? [], [recetas]);
  const revision = useMemo(
    () => revisarCruce(filasProductos, filasRecetas, nombresBd),
    [filasProductos, filasRecetas, nombresBd],
  );
  // Problemas de cada línea de receta: los del propio archivo + los de la revisión cruzada.
  const erroresLinea = useMemo(
    () => filasRecetas.map((fila, i) => [...fila.errores, ...(revision.erroresReceta[i] ?? [])]),
    [filasRecetas, revision],
  );

  const productosAImportar = filasProductos.filter((fila) => fila.nombre !== "");
  const lineasValidas = filasRecetas.filter((_, i) => erroresLinea[i].length === 0);
  const lineasConProblema = filasRecetas.length - lineasValidas.length;
  const filasProductosConError = filasProductos.filter((fila) => fila.errores.length > 0);
  const hayAlgoParaCargar = productosAImportar.length > 0 || lineasValidas.length > 0;

  function leerArchivo(file: File, destino: "productos" | "recetas") {
    setResultado(null);
    setError(null);
    const lector = new FileReader();
    lector.onload = () => {
      const archivo = { nombre: file.name, texto: String(lector.result ?? "") };
      setErrorLectura(null);
      if (destino === "productos") setArchivoProductos(archivo);
      else setArchivoRecetas(archivo);
    };
    lector.onerror = () => setErrorLectura("No se pudo leer el archivo.");
    lector.readAsText(file, "utf-8");
  }

  function limpiarTodo() {
    setArchivoProductos(null);
    setArchivoRecetas(null);
    setErrorLectura(null);
    setError(null);
    setResultado(null);
    if (inputProductos.current) inputProductos.current.value = "";
    if (inputRecetas.current) inputRecetas.current.value = "";
  }

  async function confirmar() {
    setError(null);
    setResultado(null);

    if (usaPuntos && !puntoVentaId) {
      setError("Elige a qué punto de venta va este catálogo.");
      return;
    }

    setCargando(true);
    try {
      const punto = usaPuntos ? puntoVentaId : null;
      const hecho: ResultadoCarga = { productos: null, recetas: null, lineasOmitidas: 0, errorRecetas: null };

      // 1) Productos
      if (productosAImportar.length > 0) {
        const r = await cargarInventarioInicial(
          productosAImportar.map((f) => ({
            nombre: f.nombre,
            categoria: f.categoria,
            unidad: f.unidad,
            cantidad: f.cantidad,
            costo: f.costo,
            precioVenta: f.precioVenta,
            esInsumo: f.esInsumo,
          })),
          reemplazar,
          punto,
        );
        if (r.error) {
          setError(r.error);
          return;
        }
        hecho.productos = {
          creados: r.creados ?? 0,
          actualizados: r.actualizados ?? 0,
          skuAsignados: r.skuAsignados ?? 0,
          avisoSku: r.avisoSku ?? null,
        };
        // Ya quedaron guardados: se saca el archivo para que, si algo falla más abajo y se vuelve a
        // intentar, NO se vuelvan a sumar sus cantidades.
        setArchivoProductos(null);
        if (inputProductos.current) inputProductos.current.value = "";
      }

      // 2) Recetas (con los productos ya guardados)
      if (lineasValidas.length > 0) {
        const r = await cargarRecetasIniciales(
          lineasValidas.map((f) => ({ producto: f.producto, insumo: f.insumo, cantidad: f.cantidad })),
          punto,
        );
        if (r.error) {
          hecho.errorRecetas = r.error;
        } else {
          hecho.recetas = { creadas: r.creadas ?? 0, errores: r.errores ?? [] };
          hecho.lineasOmitidas = lineasConProblema;
          setArchivoRecetas(null);
          if (inputRecetas.current) inputRecetas.current.value = "";
        }
      } else if (filasRecetas.length > 0) {
        hecho.lineasOmitidas = lineasConProblema;
      }

      setResultado(hecho);
      setRecarga((n) => n + 1);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo importar el inventario.");
    } finally {
      setCargando(false);
    }
  }

  const resumen: string[] = [];
  if (productosAImportar.length > 0) {
    resumen.push(`${productosAImportar.length} producto${plural(productosAImportar.length, "", "s")}`);
  }
  if (lineasValidas.length > 0) {
    resumen.push(`${lineasValidas.length} línea${plural(lineasValidas.length, "", "s")} de receta`);
  }

  return (
    <div className="max-w-4xl">
      <div className="mb-6">
        <h1 className="text-lg font-semibold text-gray-900">Importar inventario</h1>
        <p className="mt-1 text-sm text-gray-500">
          Sube tus productos y, si los tienes, sus recetas: se revisan juntos antes de guardar y un
          solo botón lo carga todo.
        </p>
      </div>

      <div className="mb-6 max-w-2xl rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600">
        <p className="mb-2 font-medium text-gray-900">Cómo funciona</p>
        <p className="mb-1">
          1. Descarga las plantillas, llénalas con tu catálogo y súbelas aquí: el archivo de
          productos es el principal y el de recetas es opcional. Verás una vista previa y una
          revisión antes de guardar nada.
        </p>
        <p className="mb-1">
          2. En el archivo de productos, cada producto dice qué es con tres columnas que se
          responden <em>si</em> o <em>no</em>: <strong>es_producto</strong> (se vende),{" "}
          <strong>es_insumo</strong> (se usa como ingrediente) y <strong>es_receta</strong> (se
          arma con una receta). Una misma fila puede ser varias cosas a la vez; por ejemplo, el
          chicharrón: producto, insumo y receta.
        </p>
        <p className="mb-1">
          3. Un <strong>insumo que no es producto</strong> es un material que no se vende: no
          lleva precio de venta. Si no pones es_producto, es_insumo = <em>si</em> sigue
          significando eso, como en los archivos de antes.
        </p>
        <p className="mb-1">
          4. En el archivo de recetas va una fila por cada insumo de cada receta, con el nombre del
          producto, el nombre del insumo, la cantidad que se consume por CADA unidad y, si quieres,
          la &quot;medida&quot; (ej. <em>gramos</em>): el sistema la convierte a la unidad del insumo.
          Los nombres pueden ser de productos que ya tienes o de los que estás cargando en el otro
          archivo. Si un producto ya tenía receta, la del archivo la reemplaza por completo.
        </p>
        <p className="mb-1">
          5. En &quot;unidad&quot; puedes escribir como te salga natural — <em>kg, kilo, litro, lt, ml,
          libra, galón, unidad</em>. Cada producto que no tenga SKU recibe uno automático al
          terminar la carga (de 5 dígitos, en orden); los que ya lo tienen no se tocan.
        </p>
        <p>
          6. <strong>es_receta</strong> no se guarda: sirve para revisar. Si marcas un producto como
          receta y no tiene ingredientes en el archivo de recetas (o al revés), te avisamos antes de
          guardar.
        </p>
      </div>

      {usaPuntos && (
        <div className="mb-4 max-w-2xl rounded-xl border border-gray-200 p-4">
          <label className="mb-1 block text-sm font-medium text-gray-900">Punto de venta *</label>
          <select
            value={puntoVentaId}
            onChange={(e) => setPuntoVentaId(e.target.value)}
            className="w-full max-w-xs rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-500 focus:outline-none"
          >
            <option value="">Elige un punto...</option>
            {puntosVenta.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-gray-400">
            Todo el archivo se carga a este punto — cada punto tiene su propio catálogo y stock.
          </p>
        </div>
      )}

      <div className="mb-4 max-w-2xl rounded-xl border border-gray-200 p-4">
        <p className="mb-2 text-sm font-medium text-gray-900">
          Si un producto del archivo ya existe, ¿qué hacemos con la cantidad?
        </p>
        <div className="flex flex-col gap-2">
          <label className="flex items-start gap-2 text-sm text-gray-700">
            <input
              type="radio"
              name="modo-carga"
              checked={!reemplazar}
              onChange={() => setReemplazar(false)}
              className="mt-0.5"
            />
            <span>
              <strong>Sumar</strong> a la cantidad que ya hay — para reabastecimientos normales.
            </span>
          </label>
          <label className="flex items-start gap-2 text-sm text-gray-700">
            <input
              type="radio"
              name="modo-carga"
              checked={reemplazar}
              onChange={() => setReemplazar(true)}
              className="mt-0.5"
            />
            <span>
              <strong>Reemplazar</strong> la cantidad por la del archivo — para la carga inicial o
              un recuento completo. Si el mismo producto aparece en dos filas con costos
              distintos, la cantidad de ambas se suma, pero se guardan como dos lotes separados
              (no se pierde el detalle de a qué costo entró cada uno).
            </span>
          </label>
        </div>
      </div>

      <div className="mb-4 grid max-w-2xl gap-4">
        <div>
          <div className="mb-1 flex items-center justify-between gap-3">
            <label className="block text-sm font-medium text-gray-700">
              1. Archivo de productos (CSV)
            </label>
            <DescargarCsv
              etiqueta="Descargar plantilla de productos"
              filas={PLANTILLA_PRODUCTOS.filas(ejemplo)}
              columnas={PLANTILLA_PRODUCTOS.columnas}
              nombreArchivo={PLANTILLA_PRODUCTOS.nombreArchivo}
            />
          </div>
          <input
            ref={inputProductos}
            id="archivo-productos"
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) leerArchivo(file, "productos");
            }}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-1 file:text-sm"
          />
          {archivoProductos && !productos?.error && (
            <p className="mt-1 text-xs text-gray-400">{archivoProductos.nombre}</p>
          )}
          {productos?.error && <p className="mt-1 text-xs text-red-600">{productos.error}</p>}
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between gap-3">
            <label className="block text-sm font-medium text-gray-700">
              2. Archivo de recetas (CSV) — opcional
            </label>
            <DescargarCsv
              etiqueta="Descargar plantilla de recetas"
              filas={PLANTILLA_RECETAS.filas}
              columnas={PLANTILLA_RECETAS.columnas}
              nombreArchivo={PLANTILLA_RECETAS.nombreArchivo}
            />
          </div>
          <input
            ref={inputRecetas}
            id="archivo-recetas"
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) leerArchivo(file, "recetas");
            }}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-1 file:text-sm"
          />
          {archivoRecetas && !recetas?.error && (
            <p className="mt-1 text-xs text-gray-400">{archivoRecetas.nombre}</p>
          )}
          {recetas?.error && <p className="mt-1 text-xs text-red-600">{recetas.error}</p>}
        </div>
        {errorLectura && <p className="text-xs text-red-600">{errorLectura}</p>}
      </div>

      {(filasProductos.length > 0 || filasRecetas.length > 0) && (
        <div className="mb-6">
          <p className="mb-2 text-sm font-medium text-gray-900">Revisión antes de guardar</p>

          <div className="mb-3 rounded-xl border border-gray-200 p-3 text-sm text-gray-700">
            {resumen.length > 0 ? (
              <p>
                Se va a cargar: <strong>{resumen.join(" y ")}</strong>.
              </p>
            ) : (
              <p className="text-amber-700">No hay nada que se pueda cargar todavía.</p>
            )}
            {inventarioBd.cargando && (
              <p className="mt-1 text-xs text-gray-400">Revisando tu inventario actual…</p>
            )}
            {!inventarioBd.cargando && !inventarioBd.items && filasRecetas.length > 0 && (
              <p className="mt-1 text-xs text-amber-700">
                No se pudo leer tu inventario actual: no se revisó si los nombres de las recetas
                existen. Se buscarán al guardar y lo que no aparezca se te avisará.
              </p>
            )}
            {lineasConProblema > 0 && (
              <p className="mt-1 text-xs text-amber-700">
                {frasePocasLineasConProblema(lineasConProblema)}
              </p>
            )}
            {revision.avisos.length > 0 && (
              <div className="mt-2">
                <p className="text-xs font-medium text-amber-700">
                  Para revisar (no impiden cargar):
                </p>
                <ul className="mt-1 list-disc pl-5 text-xs text-amber-700">
                  {revision.avisos.map((aviso, i) => (
                    <li key={i}>{aviso}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {filasProductos.length > 0 && (
            <div className="mb-4">
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-gray-900">
                  Productos ({filasProductos.length} fila{plural(filasProductos.length, "", "s")})
                </p>
                {filasProductosConError.length > 0 && (
                  <DescargarCsv
                    etiqueta="Descargar archivo con errores"
                    filas={filasProductos.map((fila) => ({
                      nombre: fila.nombre,
                      categoria: fila.categoria,
                      unidad: fila.unidadOriginal || fila.unidad,
                      cantidad: fila.cantidad,
                      costo: fila.costo,
                      precio_venta: fila.precioVenta,
                      es_producto: fila.original.producto,
                      es_insumo: fila.original.insumo,
                      es_receta: fila.original.receta,
                      error: fila.errores.join(" / "),
                    }))}
                    columnas={[...PLANTILLA_PRODUCTOS.columnas, { clave: "error", titulo: "error" }]}
                    nombreArchivo="productos-con-errores.csv"
                  />
                )}
              </div>
              {filasProductosConError.length > 0 && (
                <p className="mb-2 text-xs text-amber-600">
                  {fraseFilasConProblema(filasProductosConError.length)} Las filas sin nombre no se
                  importan; el resto sí, usando el valor por defecto que se indica en cada caso.
                </p>
              )}
              <div className="max-h-80 overflow-auto rounded-xl border border-gray-200">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-gray-50 text-xs text-gray-400">
                    <tr>
                      <th className="px-3 py-2">Nombre</th>
                      <th className="px-3 py-2">Categoría</th>
                      <th className="px-3 py-2">Unidad</th>
                      <th className="px-3 py-2">Cantidad</th>
                      <th className="px-3 py-2">Costo</th>
                      <th className="px-3 py-2">Precio venta</th>
                      <th className="px-3 py-2">Producto</th>
                      <th className="px-3 py-2">Insumo</th>
                      <th className="px-3 py-2">Receta</th>
                      <th className="px-3 py-2">Error</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filasProductos.map((fila, i) => (
                      <tr key={i} className={fila.errores.length > 0 ? "bg-amber-50" : undefined}>
                        <td className="px-3 py-2 text-gray-900">{fila.nombre || "—"}</td>
                        <td className="px-3 py-2 text-gray-500">{fila.categoria || "—"}</td>
                        <td className="px-3 py-2 text-gray-500">{etiquetaUnidad(fila.unidad)}</td>
                        <td className="px-3 py-2 text-gray-500">{fila.cantidad}</td>
                        <td className="px-3 py-2 text-gray-500">{fila.costo}</td>
                        <td className="px-3 py-2 text-gray-500">
                          {fila.esInsumo ? "—" : fila.precioVenta}
                        </td>
                        <td className="px-3 py-2 text-gray-500">{fila.producto ? "Sí" : "No"}</td>
                        <td className="px-3 py-2 text-gray-500">{fila.insumo ? "Sí" : "No"}</td>
                        <td className="px-3 py-2 text-gray-500">
                          {fila.receta === "si" ? "Sí" : fila.receta === "no" ? "No" : "—"}
                        </td>
                        <td className="px-3 py-2 text-amber-600">
                          {fila.errores.length > 0 ? fila.errores.join(" / ") : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {filasRecetas.length > 0 && (
            <div className="mb-4">
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-gray-900">
                  Recetas ({filasRecetas.length} línea{plural(filasRecetas.length, "", "s")})
                </p>
                {lineasConProblema > 0 && (
                  <DescargarCsv
                    etiqueta="Descargar archivo con errores"
                    filas={filasRecetas.map((fila, i) => ({
                      producto: fila.producto,
                      insumo: fila.insumo,
                      cantidad: fila.cantidadOriginal,
                      medida: fila.medidaOriginal,
                      error: erroresLinea[i].join(" / "),
                    }))}
                    columnas={[...PLANTILLA_RECETAS.columnas, { clave: "error", titulo: "error" }]}
                    nombreArchivo="recetas-con-errores.csv"
                  />
                )}
              </div>
              <div className="max-h-80 overflow-auto rounded-xl border border-gray-200">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-gray-50 text-xs text-gray-400">
                    <tr>
                      <th className="px-3 py-2">Producto</th>
                      <th className="px-3 py-2">Insumo</th>
                      <th className="px-3 py-2">Cantidad</th>
                      <th className="px-3 py-2">Error</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filasRecetas.map((fila, i) => (
                      <tr key={i} className={erroresLinea[i].length > 0 ? "bg-amber-50" : undefined}>
                        <td className="px-3 py-2 text-gray-900">{fila.producto || "—"}</td>
                        <td className="px-3 py-2 text-gray-500">{fila.insumo || "—"}</td>
                        <td className="px-3 py-2 text-gray-500">
                          {fila.cantidadOriginal || "—"}
                          {fila.medidaOriginal && ` ${fila.medidaOriginal}`}
                          {fila.cantidadConvertida && fila.unidadInsumo && (
                            <span className="text-gray-400">
                              {" "}
                              → {formatoCantidad(fila.cantidad)} {etiquetaUnidad(fila.unidadInsumo)}
                            </span>
                          )}
                          {!fila.medidaOriginal &&
                            fila.unidadInsumo &&
                            ` ${etiquetaUnidad(fila.unidadInsumo)}`}
                        </td>
                        <td className="px-3 py-2 text-amber-600">
                          {erroresLinea[i].length > 0 ? erroresLinea[i].join(" / ") : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={confirmar}
              disabled={
                cargando ||
                inventarioBd.cargando ||
                !hayAlgoParaCargar ||
                (usaPuntos && !puntoVentaId)
              }
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {cargando ? "Importando..." : `Confirmar carga de ${resumen.join(" y ") || "0 productos"}`}
            </button>
            <button
              type="button"
              onClick={limpiarTodo}
              disabled={cargando}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {resultado && (
        <div className="max-w-2xl rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          {resultado.productos && (
            <>
              <p>
                Listo: {resultado.productos.creados} producto
                {plural(resultado.productos.creados, "", "s")} nuevo
                {plural(resultado.productos.creados, "", "s")} creado
                {plural(resultado.productos.creados, "", "s")}
                {resultado.productos.actualizados > 0
                  ? `, ${resultado.productos.actualizados} existente${plural(resultado.productos.actualizados, "", "s")} actualizado${plural(resultado.productos.actualizados, "", "s")}.`
                  : "."}
                {resultado.productos.skuAsignados > 0 &&
                  ` Se asignó un SKU automático a ${resultado.productos.skuAsignados} producto${plural(resultado.productos.skuAsignados, "", "s")} que no tenían.`}
              </p>
              {resultado.productos.avisoSku && (
                <p className="mt-1 text-amber-700">{resultado.productos.avisoSku}</p>
              )}
            </>
          )}
          {resultado.recetas && (
            <p className={resultado.productos ? "mt-1" : undefined}>
              Recetas: {resultado.recetas.creadas} línea{plural(resultado.recetas.creadas, "", "s")} de
              receta conectada{plural(resultado.recetas.creadas, "", "s")}.
            </p>
          )}
          {resultado.lineasOmitidas > 0 && (
            <p className="mt-1 text-amber-700">{fraseLineasOmitidas(resultado.lineasOmitidas)}</p>
          )}
          {resultado.recetas && resultado.recetas.errores.length > 0 && (
            <div className="mt-2 text-amber-700">
              <p>{resultado.recetas.errores.length} línea(s) no se pudieron conectar:</p>
              <ul className="ml-4 list-disc">
                {resultado.recetas.errores.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
          {resultado.errorRecetas && (
            <p className="mt-1 text-red-600">
              {resultado.productos ? "Los productos quedaron guardados, pero las" : "Las"} recetas no se
              pudieron guardar: {resultado.errorRecetas}. Vuelve a subir el archivo de recetas
              {resultado.productos ? " (los productos ya no hace falta volver a subirlos)." : "."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// Lógica (sin pantalla) de la importación de inventario por CSV: el archivo de PRODUCTOS (con las
// columnas Sí/No es_producto, es_insumo y es_receta), el archivo de RECETAS, y la revisión cruzada
// entre los dos. La pantalla (`inventario/importar/importar-todo.tsx`) solo muestra lo que esto
// calcula, y lo guardado lo hacen las funciones de siempre de la base de datos
// (`cargar_inventario_inicial()` y `cargar_recetas_iniciales()`), que NO cambiaron.
//
// Sin imports de servidor: se usa en pantalla (la vista previa se arma en el navegador).
import { parsearCsv } from "@/lib/csv";
import { numeroDesdeTexto, sinTildes } from "@/lib/texto";
import { convertir, etiquetaUnidad, normalizarUnidad } from "@/lib/unidades";

// ---------------------------------------------------------------------------
// Sí / No
// ---------------------------------------------------------------------------

export type SiNo = "si" | "no" | "vacio" | "invalido";

const VALORES_SI = ["si", "s", "sí", "yes", "y", "x", "1", "true"];
const VALORES_NO = ["no", "n", "0", "false"];

// Reconoce las formas comunes de escribir sí o no (con o sin tilde, mayúscula o minúscula).
export function leerSiNo(texto: string): SiNo {
  const limpio = sinTildes(texto.trim());
  if (!limpio) return "vacio";
  if (VALORES_SI.includes(limpio)) return "si";
  if (VALORES_NO.includes(limpio)) return "no";
  return "invalido";
}

// ---------------------------------------------------------------------------
// Las tres columnas: es_producto, es_insumo, es_receta
// ---------------------------------------------------------------------------
//
//   es_producto  Sí → se vende.
//   es_insumo    Sí → se usa como ingrediente. Si además NO es producto, es un material que no se
//                vende (en la base: `es_insumo = true`, sin precio de venta).
//   es_receta    Sí → se arma con una receta (los ingredientes van en el archivo de recetas). Solo
//                sirve para REVISAR que los dos archivos cuadren: no se guarda como casilla (la receta
//                «existe» cuando tiene líneas en inventario_receta).
//
// Lo único de las tres que cambia lo guardado es «insumo Sí y producto No» = material que no se vende.
// Un producto que se vende y además es ingrediente (ej. el chicharrón) se guarda como producto
// (`es_insumo = false`): su etiqueta «Insumo» sale de las recetas donde se usa.
//
// Compatible con los archivos de antes (solo la columna es_insumo): sin es_producto, «es_insumo = sí»
// sigue significando material que no se vende, y todo lo demás sigue siendo producto.
export function clasificarMarcas(
  esProducto: SiNo,
  esInsumo: SiNo,
): { esInsumo: boolean; producto: boolean; insumo: boolean; contradiccion: boolean } {
  // Un valor que no se entiende se trata como «no dijeron nada» (y la fila lo avisa).
  const p = esProducto === "invalido" ? "vacio" : esProducto;
  const i = esInsumo === "invalido" ? "vacio" : esInsumo;

  let guardaComoInsumo: boolean;
  let contradiccion = false;
  if (p === "si") {
    guardaComoInsumo = false;
  } else if (p === "no") {
    if (i === "no") {
      // «No es producto y tampoco es insumo»: no se sabe qué es → se guarda como producto y se avisa.
      contradiccion = true;
      guardaComoInsumo = false;
    } else {
      guardaComoInsumo = true;
    }
  } else {
    guardaComoInsumo = i === "si";
  }

  return {
    esInsumo: guardaComoInsumo,
    producto: !guardaComoInsumo,
    insumo: guardaComoInsumo || i === "si",
    contradiccion,
  };
}

// ---------------------------------------------------------------------------
// Archivo de PRODUCTOS
// ---------------------------------------------------------------------------

export const COLUMNAS_PRODUCTOS = [
  "nombre",
  "categoria",
  "unidad",
  "cantidad",
  "costo",
  "precio_venta",
  "es_producto",
  "es_insumo",
  "es_receta",
] as const;

// Obligatorias en el encabezado. Además hace falta es_insumo O es_producto (los archivos de antes
// traen es_insumo; los nuevos traen las tres).
const OBLIGATORIAS_PRODUCTOS = ["nombre", "categoria", "unidad", "cantidad", "costo", "precio_venta"];

export type FilaProducto = {
  nombre: string;
  categoria: string;
  unidad: string;
  unidadOriginal: string;
  unidadReconocida: boolean;
  cantidad: number;
  costo: number;
  precioVenta: number;
  // Lo que se guarda en la base: material que NO se vende (`es_insumo`).
  esInsumo: boolean;
  // Cómo queda clasificada la fila según sus columnas.
  producto: boolean;
  insumo: boolean;
  // Lo que escribieron en es_insumo y en es_receta (para la revisión cruzada).
  insumoDicho: SiNo;
  receta: SiNo;
  // Lo escrito tal cual (para el archivo «con errores»).
  original: { producto: string; insumo: string; receta: string };
  errores: string[];
};

function normalizarEncabezado(valor: string) {
  return sinTildes(valor.trim());
}

export function parsearProductos(texto: string): { error: string | null; filas: FilaProducto[] } {
  const crudas = parsearCsv(texto);
  if (crudas.length < 2) {
    return { error: "El archivo no tiene filas de datos, solo encabezado (o está vacío).", filas: [] };
  }

  const encabezado = crudas[0].map(normalizarEncabezado);
  const faltantes = OBLIGATORIAS_PRODUCTOS.filter((c) => !encabezado.includes(c));
  const sinMarcas = !encabezado.includes("es_insumo") && !encabezado.includes("es_producto");
  if (faltantes.length > 0 || sinMarcas) {
    const lista = [...faltantes, ...(sinMarcas ? ["es_producto (o es_insumo)"] : [])];
    return {
      error: `Faltan columnas en el archivo de productos: ${lista.join(", ")}. Usa la plantilla tal cual, sin cambiar los títulos.`,
      filas: [],
    };
  }

  const indice = Object.fromEntries(COLUMNAS_PRODUCTOS.map((c) => [c, encabezado.indexOf(c)]));
  const celda = (fila: string[], columna: (typeof COLUMNAS_PRODUCTOS)[number]) =>
    indice[columna] >= 0 ? (fila[indice[columna]] ?? "").trim() : "";

  const filas: FilaProducto[] = crudas.slice(1).map((fila) => {
    const nombre = celda(fila, "nombre");
    const unidadOriginal = celda(fila, "unidad");
    const { valor: unidad, reconocida: unidadReconocida } = normalizarUnidad(unidadOriginal);

    const cantidadCruda = celda(fila, "cantidad");
    const costoCrudo = celda(fila, "costo");
    const precioCrudo = celda(fila, "precio_venta");
    const original = {
      producto: celda(fila, "es_producto"),
      insumo: celda(fila, "es_insumo"),
      receta: celda(fila, "es_receta"),
    };
    const p = leerSiNo(original.producto);
    const i = leerSiNo(original.insumo);
    const r = leerSiNo(original.receta);
    const marcas = clasificarMarcas(p, i);

    const errores: string[] = [];
    if (!nombre) errores.push("Falta el nombre del producto");
    if (unidadOriginal && !unidadReconocida) {
      errores.push(`Unidad "${unidadOriginal}" no reconocida, se guarda como Unidades`);
    }
    if (cantidadCruda && Number.isNaN(numeroDesdeTexto(cantidadCruda))) {
      errores.push(`Cantidad "${cantidadCruda}" no es un número válido, se guarda como 0`);
    }
    if (costoCrudo && Number.isNaN(numeroDesdeTexto(costoCrudo))) {
      errores.push(`Costo "${costoCrudo}" no es un número válido, se guarda como 0`);
    }
    if (precioCrudo && Number.isNaN(numeroDesdeTexto(precioCrudo))) {
      errores.push(`Precio de venta "${precioCrudo}" no es un número válido, se guarda como 0`);
    }
    if (p === "invalido") {
      errores.push(`"es_producto" con valor "${original.producto}" no reconocido, se ignora`);
    }
    if (i === "invalido") {
      errores.push(`"es_insumo" con valor "${original.insumo}" no reconocido, se guarda como No`);
    }
    if (r === "invalido") {
      errores.push(`"es_receta" con valor "${original.receta}" no reconocido, se ignora`);
    }
    if (marcas.contradiccion) {
      errores.push("Marcaste No en es_producto y en es_insumo: no se sabe qué es — se guarda como producto");
    }
    if (marcas.esInsumo && precioCrudo && numeroDesdeTexto(precioCrudo) > 0) {
      errores.push("Tiene precio de venta pero está marcado como insumo — se guarda sin precio de venta");
    }

    return {
      nombre,
      categoria: celda(fila, "categoria"),
      unidad,
      unidadOriginal,
      unidadReconocida,
      cantidad: numeroDesdeTexto(cantidadCruda) || 0,
      costo: numeroDesdeTexto(costoCrudo) || 0,
      precioVenta: numeroDesdeTexto(precioCrudo) || 0,
      esInsumo: marcas.esInsumo,
      producto: marcas.producto,
      insumo: marcas.insumo,
      insumoDicho: i,
      receta: r,
      original,
      errores,
    };
  });

  if (filas.length === 0) return { error: "El archivo no tiene filas de datos.", filas: [] };
  return { error: null, filas };
}

// ---------------------------------------------------------------------------
// Archivo de RECETAS
// ---------------------------------------------------------------------------

export const COLUMNAS_RECETAS = ["producto", "insumo", "cantidad", "medida"] as const;

export type FilaReceta = {
  producto: string;
  insumo: string;
  // Ya convertida a la unidad del insumo si escribieron una «medida» distinta.
  cantidad: number;
  cantidadOriginal: string;
  medidaOriginal: string;
  unidadInsumo: string | null;
  cantidadConvertida: boolean;
  errores: string[];
};

// Redondea a 4 decimales (el tope de cantidad_insumo en la base) y quita ceros de sobra, para que
// la conversión no se vea como «0.30000000000000004».
export function formatoCantidad(valor: number) {
  return Number(valor.toFixed(4)).toString();
}

// `unidadDe(nombre)` devuelve la unidad en que está cargado ese ingrediente (lo busca por nombre sin
// tildes ni mayúsculas, igual que la base de datos), o null si no se conoce. Sirve para convertir
// «gramos» a «kilogramos» cuando el ingrediente está cargado en otra unidad.
export function parsearRecetas(
  texto: string,
  unidadDe: (nombreSinTildes: string) => string | null,
): { error: string | null; filas: FilaReceta[] } {
  const crudas = parsearCsv(texto);
  if (crudas.length < 2) {
    return { error: "El archivo no tiene filas de datos, solo encabezado (o está vacío).", filas: [] };
  }

  const encabezado = crudas[0].map(normalizarEncabezado);
  const faltantes = COLUMNAS_RECETAS.filter((c) => !encabezado.includes(c));
  if (faltantes.length > 0) {
    return {
      error: `Faltan columnas en el archivo de recetas: ${faltantes.join(", ")}. Usa la plantilla tal cual, sin cambiar los títulos.`,
      filas: [],
    };
  }
  const indice = Object.fromEntries(COLUMNAS_RECETAS.map((c) => [c, encabezado.indexOf(c)]));

  const filas: FilaReceta[] = crudas.slice(1).map((fila) => {
    const producto = (fila[indice.producto] ?? "").trim();
    const insumo = (fila[indice.insumo] ?? "").trim();
    const cantidadOriginal = (fila[indice.cantidad] ?? "").trim();
    const medidaOriginal = (fila[indice.medida] ?? "").trim();
    const cantidadEscrita = numeroDesdeTexto(cantidadOriginal);
    const unidadInsumo = insumo ? unidadDe(sinTildes(insumo)) : null;

    const errores: string[] = [];
    if (!producto) errores.push("Falta el nombre del producto");
    if (!insumo) errores.push("Falta el nombre del insumo");
    if (!cantidadOriginal || Number.isNaN(cantidadEscrita) || cantidadEscrita <= 0) {
      errores.push(`Cantidad "${cantidadOriginal}" no es un número válido mayor a cero`);
    }

    // «medida» es opcional: vacía, la cantidad ya está en la unidad en que está cargado el insumo.
    // Si la llenan, se convierte a esa unidad (para poder escribir la receta en gramos aunque el
    // insumo esté cargado en kilogramos).
    let cantidadFinal = cantidadEscrita;
    let cantidadConvertida = false;
    if (medidaOriginal) {
      const { valor: medida, reconocida } = normalizarUnidad(medidaOriginal);
      if (!reconocida) {
        errores.push(`Medida "${medidaOriginal}" no reconocida`);
      } else if (unidadInsumo && medida !== unidadInsumo) {
        try {
          cantidadFinal = convertir(cantidadEscrita, medida, unidadInsumo);
          cantidadConvertida = true;
        } catch {
          errores.push(
            `No se puede convertir "${medidaOriginal}" a la unidad del insumo (${etiquetaUnidad(unidadInsumo)})`,
          );
        }
      }
    }

    return {
      producto,
      insumo,
      cantidad: cantidadFinal,
      cantidadOriginal,
      medidaOriginal,
      unidadInsumo,
      cantidadConvertida,
      errores,
    };
  });

  if (filas.length === 0) return { error: "El archivo no tiene filas de datos.", filas: [] };
  return { error: null, filas };
}

// ---------------------------------------------------------------------------
// Revisión cruzada: que los dos archivos cuadren entre sí y con el inventario que ya existe
// ---------------------------------------------------------------------------

export type RevisionCruzada = {
  // Por cada línea de receta (mismo orden): problemas que impiden importarla.
  erroresReceta: string[][];
  // Avisos que NO frenan nada (se carga igual): cosas que conviene revisar.
  avisos: string[];
};

const clave = (nombre: string) => sinTildes(nombre.trim());

// `nombresEnBd`: nombres (sin tildes ni mayúsculas) de lo que YA existe en el inventario, o null si
// no se pudo leer (entonces no se revisa si los nombres existen; la base de datos igual lo dirá al guardar).
export function revisarCruce(
  productos: ReadonlyArray<FilaProducto>,
  recetas: ReadonlyArray<FilaReceta>,
  nombresEnBd: ReadonlySet<string> | null,
): RevisionCruzada {
  const enArchivo = new Map<string, FilaProducto>();
  for (const fila of productos) {
    if (fila.nombre && !enArchivo.has(clave(fila.nombre))) enArchivo.set(clave(fila.nombre), fila);
  }
  const existe = (nombre: string) =>
    enArchivo.has(clave(nombre)) || (nombresEnBd ? nombresEnBd.has(clave(nombre)) : true);

  const erroresReceta = recetas.map((linea) => {
    const errores: string[] = [];
    if (linea.producto && !existe(linea.producto)) {
      errores.push(`El producto "${linea.producto}" no está ni en el archivo de productos ni en tu inventario`);
    }
    if (linea.insumo && !existe(linea.insumo)) {
      errores.push(`El insumo "${linea.insumo}" no está ni en el archivo de productos ni en tu inventario`);
    }
    if (linea.producto && linea.insumo && clave(linea.producto) === clave(linea.insumo)) {
      errores.push(`"${linea.producto}" no puede ser insumo de sí mismo`);
    }
    return errores;
  });

  const lineasPorProducto = new Map<string, number>();
  const insumosUsados = new Set<string>();
  for (const linea of recetas) {
    if (linea.producto) {
      lineasPorProducto.set(clave(linea.producto), (lineasPorProducto.get(clave(linea.producto)) ?? 0) + 1);
    }
    if (linea.insumo) insumosUsados.add(clave(linea.insumo));
  }

  const avisos: string[] = [];
  for (const [k, fila] of enArchivo) {
    if (fila.receta === "si" && !lineasPorProducto.has(k)) {
      avisos.push(
        `«${fila.nombre}» está marcado como receta (es_receta = sí) pero no tiene ingredientes en el archivo de recetas.`,
      );
    }
  }
  for (const k of lineasPorProducto.keys()) {
    const fila = enArchivo.get(k);
    if (fila && fila.receta === "no") {
      avisos.push(
        `«${fila.nombre}» tiene ingredientes en el archivo de recetas pero lo marcaste con es_receta = no. Se carga como receta igual.`,
      );
    }
  }
  for (const k of insumosUsados) {
    const fila = enArchivo.get(k);
    if (fila && fila.insumoDicho === "no") {
      avisos.push(
        `«${fila.nombre}» se usa de ingrediente en las recetas pero lo marcaste con es_insumo = no. Se carga igual (un producto puede ser ingrediente de otros).`,
      );
    }
  }

  return { erroresReceta, avisos };
}

// ---------------------------------------------------------------------------
// Plantillas para descargar
// ---------------------------------------------------------------------------

export const PLANTILLA_PRODUCTOS = {
  nombreArchivo: "plantilla-productos.csv",
  columnas: COLUMNAS_PRODUCTOS.map((c) => ({ clave: c, titulo: c })),
  // Una fila de producto (del tipo de negocio) y una de material que no se vende, para ver las tres
  // columnas en acción. La persona las borra y pone las suyas.
  filas: (ejemplo: { nombre: string; categoria: string; costo: number; precioVenta: number }) => [
    {
      nombre: ejemplo.nombre,
      categoria: ejemplo.categoria,
      unidad: "unidad",
      cantidad: 50,
      costo: ejemplo.costo,
      precio_venta: ejemplo.precioVenta,
      es_producto: "si",
      es_insumo: "no",
      es_receta: "no",
    },
    {
      nombre: "Material de ejemplo",
      categoria: "Insumos",
      unidad: "kg",
      cantidad: 20,
      costo: 3000,
      precio_venta: "",
      es_producto: "no",
      es_insumo: "si",
      es_receta: "no",
    },
  ],
};

export const PLANTILLA_RECETAS = {
  nombreArchivo: "plantilla-recetas.csv",
  columnas: COLUMNAS_RECETAS.map((c) => ({ clave: c, titulo: c })),
  filas: [
    { producto: "Bandeja paisa", insumo: "Arroz", cantidad: 300, medida: "gramos" },
    { producto: "Bandeja paisa", insumo: "Carne molida", cantidad: 200, medida: "gramos" },
  ],
};

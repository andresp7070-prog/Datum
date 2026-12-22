// Etiquetas de un ítem del inventario. Un mismo ítem puede tener varias a la vez —por ejemplo, un
// material que no se vende (Insumo) y que además se arma con su propia receta (Receta)—, así que se
// muestran todas las que apliquen, una al lado de la otra y siempre en el mismo orden.
//
// Se usa en la lista de Productos y en la ficha del producto: si algún día se agrega otra etiqueta,
// se agrega aquí y aparece en las dos pantallas con el mismo estilo.
export function EtiquetasItem({
  esInsumo,
  tieneReceta,
  tamano = "normal",
  className = "",
}: {
  esInsumo: boolean;
  tieneReceta: boolean;
  // "pequena" para las filas de la lista; "normal" para el título de la ficha.
  tamano?: "normal" | "pequena";
  // Para que cada pantalla decida su separación del nombre (ej. "ml-2" en el título de la ficha).
  className?: string;
}) {
  const etiquetas = [esInsumo ? "Insumo" : null, tieneReceta ? "Receta" : null].filter(
    (texto): texto is string => texto !== null,
  );
  if (etiquetas.length === 0) return null;

  const clasesTamano = tamano === "pequena" ? "text-[10px] font-medium" : "text-xs font-normal";

  return (
    <span className={`inline-flex flex-wrap items-center gap-1 align-middle ${className}`}>
      {etiquetas.map((texto) => (
        <span
          key={texto}
          className={`rounded-full bg-gray-100 px-2 py-0.5 text-gray-500 ${clasesTamano}`}
        >
          {texto}
        </span>
      ))}
    </span>
  );
}

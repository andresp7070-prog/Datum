// Etiquetas de un ítem del inventario. Un mismo ítem puede tener varias a la vez —por ejemplo, un
// producto que se vende, que además se usa de ingrediente en otras recetas y que además se arma con
// su propia receta—, así que se muestran todas las que apliquen, una al lado de la otra y siempre en
// el mismo orden:
//
//   · Producto → se vende: su tipo es «producto» y NO está marcado como insumo.
//   · Servicio → su tipo es «servicio» (ej. mano de obra).
//   · Insumo   → está marcado como material que no se vende (`es_insumo`) O se usa como ingrediente
//                en al menos una receta, aunque el ítem ya se venda.
//   · Receta   → tiene receta propia (se arma combinando otros ítems).
//
// Se usa en la lista de Productos y en la ficha del producto: si algún día se agrega otra etiqueta,
// se agrega aquí y aparece en las dos pantallas con el mismo estilo.
export function EtiquetasItem({
  tipo,
  esInsumo,
  usadoComoInsumo,
  tieneReceta,
  tamano = "normal",
  className = "",
}: {
  // 'producto' o 'servicio' (columna `inventario_items.tipo`).
  tipo: string | null | undefined;
  // La casilla «Es material de receta (insumo)»: material que no se vende.
  esInsumo: boolean;
  // Aparece como ingrediente en la receta de algún otro ítem.
  usadoComoInsumo: boolean;
  // Tiene receta propia.
  tieneReceta: boolean;
  // "pequena" para las filas de la lista; "normal" para el título de la ficha.
  tamano?: "normal" | "pequena";
  // Para que cada pantalla decida su separación del nombre (ej. "ml-2" en el título de la ficha).
  className?: string;
}) {
  const esServicio = tipo === "servicio";

  const etiquetas = [
    esServicio ? "Servicio" : esInsumo ? null : "Producto",
    esInsumo || usadoComoInsumo ? "Insumo" : null,
    tieneReceta ? "Receta" : null,
  ].filter((texto): texto is string => texto !== null);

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

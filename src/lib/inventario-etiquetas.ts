// Qué ES un ítem del inventario: Producto, Servicio, Insumo y/o Receta. UN solo lugar para esa
// regla, para que las etiquetas de la pantalla (lista y ficha) y las columnas Sí/No del CSV que se
// descarga de la lista digan siempre lo mismo.
//
//   · Producto → se vende: su tipo es «producto» y NO está marcado como insumo (`es_insumo`).
//   · Servicio → su tipo es «servicio» (ej. mano de obra). Va en lugar de «Producto».
//   · Insumo   → está marcado como material que no se vende (`es_insumo`) O se usa como ingrediente
//                en al menos una receta, aunque el ítem ya se venda.
//   · Receta   → tiene receta propia (se arma combinando otros ítems).
//
// Un ítem puede ser varias cosas a la vez (ej. un producto que se vende, que además es ingrediente de
// otros y que tiene su propia receta). Sin imports: se usa en servidor y en pantalla.

export type ClasificacionItem = {
  producto: boolean;
  servicio: boolean;
  insumo: boolean;
  receta: boolean;
};

export function clasificarItem(entrada: {
  // 'producto' o 'servicio' (columna `inventario_items.tipo`).
  tipo: string | null | undefined;
  // La casilla «Es material de receta (insumo)»: material que no se vende.
  esInsumo: boolean;
  // Aparece como ingrediente en la receta de algún otro ítem.
  usadoComoInsumo: boolean;
  // Tiene receta propia.
  tieneReceta: boolean;
}): ClasificacionItem {
  const servicio = entrada.tipo === "servicio";
  return {
    servicio,
    producto: !servicio && !entrada.esInsumo,
    insumo: entrada.esInsumo || entrada.usadoComoInsumo,
    receta: entrada.tieneReceta,
  };
}

// Para las columnas de los CSV.
export function siNo(valor: boolean): "Sí" | "No" {
  return valor ? "Sí" : "No";
}

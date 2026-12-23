# Inventario — pendientes

> Cabos sueltos y decisiones abiertas de esta carpeta. Los puntos de abajo se **movieron sin cambios** desde la sección «Pendientes» de `CLAUDE.md` el 2026-12-22. Un pendiente tachado (`~~así~~`) ya está resuelto y se deja como registro. Índice de todos los pendientes del proyecto: [`docs/pendientes.md`](../../pendientes.md).

## Observaciones nuevas (2026-12-22, al ordenar la documentación)

_Lo de arriba es texto movido sin cambios. Lo de abajo es nuevo: cosas que se vieron al ordenar y quedan anotadas para decidir._

- **El «Caso trasvase» de `reglas.md` quedó desactualizado (anotado 2026-12-22).** Habla de `registrar_trasvase()`, `item_origen_id` y `factor_conversion`, que ya no existen en `schema.sql` ni en el código (se reemplazaron por las recetas en el commit `cbcd9da`). Decidir con Andrés si se reescribe ese párrafo o si el trasvase de aseo (galón → botellas de 250 ml) se resuelve con una receta. No se tocó el texto original.

- **La lista de Productos corta en 1.000 filas en dos consultas que no se paginan (anotado 2026-12-23).** `inventario/page.tsx` lee los ítems (`inventario_items`) y, para la etiqueta «Receta», las filas de `inventario_receta` por `item_resultante_id`, sin `.range()` ni `leerTodas()`: con más de 1.000 ítems, o más de 1.000 líneas de recetas, Supabase entrega las primeras 1.000 sin avisar y faltarían filas o etiquetas «Receta». **Ya existía antes de las etiquetas nuevas** (la consulta nueva de «se usa de ingrediente» sí va paginada). Ningún cliente se acerca a ese tamaño hoy; arreglarlo cuando haya uno grande (paginar las dos, o sumar en una vista).

- **SKU propio en el CSV de importación y SKU editable (anotado 2026-12-23).** Hoy el SKU se asigna automático (después de cargar, o con el botón «Asignar SKU» de la lista), pero la plantilla de productos no tiene columna `sku` y `cargar_inventario_inicial()` (SQL) no lo inserta: para traer los códigos propios de un cliente hay que agregar `sku` a la plantilla y a esa función (cambio de SQL en las dos bases, solo a pedido de Andrés). Tampoco existe ninguna pantalla para **editar** el SKU de un producto ya creado.

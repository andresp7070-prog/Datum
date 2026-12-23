# Inventario — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - _En el código:_ `inventario_items` (lee) en `admin/leads/[id]/page.tsx`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Apartados](../apartados/README.md)**
  - un apartado separa la prenda del inventario disponible (si la empresa tiene inventario).
  - solo si la empresa tiene Inventario (Manantial no lo tiene: escribe el producto a mano).
  - _En el código:_ `inventario_items` (lee) en `ventas/apartados/[id]/page.tsx`.
- **[CRM](../crm/README.md)**
  - _En el código:_ `inventario_items` (lee) en `crm/[id]/page.tsx`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md)**
  - una devolución en buen estado vuelve al inventario como un lote nuevo.
  - lo devuelto en buen estado entra como lote nuevo (resolver_devolucion).
  - _En el código:_ `inventario_items` (lee) en `lib/nota-credito-devolucion.ts`, `ventas/devoluciones/actions.ts`, y 2 más.
- **[Importación de datos (migración)](../importacion-de-datos/README.md)**
  - las ventas importadas se ligan por nombre a los productos del catálogo (si no coinciden se guardan con el nombre escrito a mano); la carga de inventario crea los productos que falten y conecta las recetas.
  - _En el código:_ `inventario_items` (lee) en `inventario/importar/importar-todo.tsx`, `ventas/importar/page.tsx`; importa `inventario/inventario-tabs.tsx`, `lib/ejemplos-negocio.ts`, `lib/unidades.ts`.
- **[Panel de control (Insights)](../panel-de-control/README.md)**
  - categorías y productos con más ventas, margen por producto (`panel_ventas()` une las líneas de venta con `inventario_items` para el nombre y la categoría).
  - _En el código:_ `inventario_items` (lee) en `insights/page.tsx`.
- **[Promociones y descuentos](../promociones/README.md)**
  - las promociones aplican a productos o categorías del catálogo.
  - _En el código:_ `inventario_items` (lee) en `promociones/[id]/page.tsx`, `promociones/nueva/page.tsx`.
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - _En el código:_ `inventario_items` (lee) en `pedir/[puntoId]/page.tsx`; importa `lib/fotos.ts`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Estado de pérdidas y ganancias (P y G)](../pyg/README.md)**
  - reabastecer registra solo el gasto de la compra (trigger registrar_gasto_compra) en `finanzas_movimientos`.
  - cada reabastecimiento crea el gasto de la compra.
- **[Resumen](../resumen/README.md)**
  - productos agotados o por agotarse, cruzando `inventario_items` con `vista_velocidad_ventas`.
  - tarjeta "Inventario por agotarse".
  - _En el código:_ `inventario_items` (lee) en `resumen/page.tsx`; importa `lib/fotos.ts`, `lib/inventario.ts`.
- **[Ventas](../ventas/README.md)**
  - el catálogo (`inventario_items`), el precio sugerido y el descuento de stock al guardar (trigger descontar_inventario).
  - Agregar venta valida y descuenta stock; sin el módulo Inventario se vende escribiendo el producto a mano.
  - _En el código:_ `inventario_items` (lee) en `ventas/actions.ts`, `ventas/exportar/route.ts`, y 4 más; importa `lib/inventario.ts`, `lib/unidades.ts`.

## Este módulo se apoya en

- **[Nómina](../nomina/README.md)**
  - la dotación se entrega a un empleado real (`inventario_movimientos.empleado_id`).
  - la dotación entregada queda ligada a un empleado.
  - _En el código:_ `empleados` (lee) en `inventario/[id]/page.tsx`.
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - el stock y los lotes se llevan por punto (`inventario_items.punto_venta_id`).
  - _En el código:_ importa `lib/puntos.ts`.
- **[Ventas](../ventas/README.md)**
  - cada línea de un producto baja el stock (FIFO por lotes); deshacer o anular una venta lo devuelve.
  - la velocidad de venta (`vista_velocidad_ventas`) alimenta las proyecciones y el aviso de "por agotarse".
  - _En el código:_ `ventas` (lee) en `inventario/[id]/page.tsx`; `ventas_items` (lee) en `inventario/[id]/page.tsx`; `vista_velocidad_ventas` (lee) en `inventario/page.tsx`, `inventario/proyecciones/page.tsx`.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `ajustar_inventario` | función | — |
| `consumir_lotes_fifo` | función | — |
| `descontar_inventario` | función | — |
| `inventario_items` | tabla | Administrador (panel de Andrés), Apartados, CRM, Devoluciones y garantías (con cupones), Importación de datos (migración), Panel de control (Insights), Plataforma, Promociones y descuentos, Puntos de venta y kiosko, Resumen, Ventas |
| `inventario_lotes` | tabla | — |
| `inventario_movimientos` | tabla | — |
| `inventario_receta` | tabla | — |
| `proveedores` | tabla | — |
| `reabastecer_producto` | función | — |
| `registrar_dotacion` | función | — |
| `registrar_gasto_compra` | función | — |
| `vista_compras_producto` | vista | — |
| `vista_proveedores` | vista | — |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `empleados` | tabla | Nómina | lee | `inventario/[id]/page.tsx` |
| `perfiles` | tabla | Plataforma | lee | `inventario/nuevo/actions.ts`, `inventario/proveedores/actions.ts` |
| `ventas` | tabla | Ventas | lee | `inventario/[id]/page.tsx` |
| `ventas_items` | tabla | Ventas | lee | `inventario/[id]/page.tsx` |
| `vista_velocidad_ventas` | vista | Ventas | lee | `inventario/page.tsx`, `inventario/proyecciones/page.tsx` |

## Código compartido que importa

- De [Puntos de venta y kiosko](../puntos-de-venta/README.md): `lib/puntos.ts`.
- De la plataforma (utilidades de todos): `components/campo-moneda.tsx`, `components/descargar-csv.tsx`, `lib/empresa.ts`, `lib/fecha.ts`, `lib/inventario-etiquetas.ts`, `lib/leer-todas.ts`, `lib/sku-servidor.ts`, `lib/sku.ts`, `lib/supabase/server.ts`, `lib/texto.ts`.

## Cuidado antes de cambiar algo aquí

- Un servicio nunca debe recibir stock (ya se corrigió en devoluciones y en anular).
- Las fotos de producto ya no se pueden subir (por el costo de Storage); las que existían se siguen mostrando.
- `es_insumo` decide qué sale en «Agregar venta» y en la página pública `/pedir/[puntoId]` (las dos filtran `es_insumo = false`) y hace que `registrar_venta()` rechace vender un insumo: cualquier lugar nuevo que liste productos vendibles debe filtrarlo igual.
- Un insumo se vuelve producto desde su ficha («Convertir en producto»): update directo de `es_insumo` y `precio_venta`, sin SQL. No existe el camino contrario.
- Las etiquetas de la lista y la ficha (Producto, Servicio, Insumo, Receta) salen de `inventario_items.es_insumo` y `tipo` y de `inventario_receta` leída por los dos lados (como resultado y como ingrediente): la regla vive en `src/lib/inventario-etiquetas.ts` y también alimenta las columnas Sí/No del CSV de la lista: si cambia cómo se guardan las recetas o el significado de `es_insumo`, revisar esa regla, `inventario/page.tsx`, `inventario/[id]/page.tsx` y `directorio-inventario.tsx`.
- La categoría de un producto (`inventario_items.categoria`) ya no se muestra en la lista ni en la ficha, pero **se sigue usando**: Promociones (por categoría), las secciones del menú público `/pedir/[puntoId]` e Insights (por categoría). No borrarla ni renombrarla pensando que «no se ve en ningún lado».
- El SKU automático sale de UNA sola regla (`src/lib/sku.ts`) que usan «Agregar producto», la importación CSV y el botón «Asignar SKU»: si cambia el formato, se cambia ahí. El SKU es único por empresa (no por punto): quien solo ve un punto de venta no puede numerar sin repetir, por eso no puede asignarlo en bloque.

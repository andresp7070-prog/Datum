# Inventario — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/(app)/inventario/`, `src/lib/inventario.ts`, `src/lib/unidades.ts`, `src/lib/fotos.ts`, `src/lib/imagenes.ts`, `src/lib/proveedores.ts`, `src/lib/ejemplos-negocio.ts`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-23 | `cc4a51c` | Celular: menú ☰ que se esconde en pantallas chicas y el Panel (y otras pantallas) que ya caben |
| 2026-12-23 | `bad7163` | Inventario: el CSV de la lista trae columnas Sí/No (Producto, Servicio, Insumo, Receta) y el SKU |
| 2026-12-23 | `44bf306` | Inventario: SKU automático para los productos que no tienen (importación CSV y botón «Asignar SKU») |
| 2026-12-23 | `ce229dc` | Inventario: la ficha del producto ya no muestra la categoría ni la marca |
| 2026-12-23 | `7834dec` | Inventario: la lista de Productos ya no muestra la categoría ni la marca debajo del nombre |
| 2026-12-23 | `60e7612` | Inventario: las etiquetas muestran Producto, Servicio, Insumo y Receta, todas las que apliquen |
| 2026-12-22 | `4856a15` | Inventario: las etiquetas «Insumo» y «Receta» se muestran juntas, en la lista de Productos y en la ficha |
| 2026-12-22 | `7b5a78e` | Inventario: botón «← Volver a productos» en la ficha y conversión de insumo a producto |
| 2026-12-22 | `57ce2ea` | Pantallas menores: usan el perfil compartido (getPerfilActual) dentro de su tanda de consultas; Mi cuenta pide juntas sus tres consultas |
| 2026-12-21 | `9596b40` | Velocidad de carga: las pantallas hacían 5 a 9 viajes seguidos a Supabase; ahora 2 a 4 |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-12-15 | `5dca269` | Quitar la opción de agregar fotos a productos |
| 2026-11-27 | `e30d578` | Excluir ventas anuladas en Proyecciones de Ventas y la ficha de producto |
| 2026-08-15 | `5404b8a` | Inventario: agrega orden por costo (mayor a menor y menor a mayor) |
| 2026-08-15 | `7e5138e` | Dotación: vincular a un empleado real y registrar fecha de entrega |
| 2026-08-13 | `6c9a58e` | Paraleliza consultas independientes en el resto de la plataforma |
| 2026-08-13 | `9fa4f85` | Paraleliza consultas independientes en 7 pantallas más |
| 2026-08-12 | `1085fe6` | Inventario: agregar servicios (sin stock, costo opcional) |
| 2026-08-05 | `bd9191a` | Reconciliar main con todo lo construido y no enviado, y traer lo que faltaba de producción (#82) |
| 2026-07-17 | `a18a086` | Muestra la foto completa del producto en vez de recortarla |
| 2026-07-17 | `02407c9` | Comprime las fotos de producto antes de subirlas |
| 2026-07-17 | `1373849` | Arregla la subida de fotos que se quedaba sin avisar, agrega barra de progreso |
| 2026-07-17 | `b2f0de1` | Agrega selector de punto de venta al crear un producto nuevo |
| 2026-07-17 | `6bd963b` | Agrega selector de punto de venta en la barra lateral |
| 2026-07-15 | `7dfbcb2` | Insights, inventario, ventas sin catálogo, roles y panel de administrador (#66) |
| 2026-07-12 | `20f35b1` | Importar ventas históricas, marca Datum, SKU y material de receta (#65) |
| 2026-07-11 | `dfa1562` | Proveedores, pago rápido de deudas, ajuste de recetas y costeo FIFO (#64) |
| 2026-07-11 | `27ef66f` | Aplica la paleta minimalista (Opción C) y el redondeado de la Opción B (#63) |
| 2026-07-11 | `cb1c01f` | Frecuencia de pago en deudas, gasto recurrente, y carga masiva de inventario (#62) |
| 2026-07-11 | `99b2f2f` | Rentabilidad al agregar producto, CSV marca receta, y corrige 2x1 (#61) |
| 2026-07-10 | `e567f40` | Contraseña obligatoria, ajuste de inventario, y stock/proyección en ventas e inventario (#56) |
| 2026-07-09 | `c2d0091` | Agrega logo de empresa en Resumen (#51) |
| 2026-07-09 | `9c33101` | Aumenta el redondeo de esquinas en toda la aplicación (#48) |
| 2026-07-08 | `75be3c3` | Valida el tamaño de la foto antes de subirla (#44) |
| 2026-07-08 | `adc1468` | Agrega foto opcional a productos de inventario (#43) |
| 2026-07-08 | `85e10cd` | Agrega descarga de CSV en Ventas, CRM, Inventario, P y G y Promociones (#42) |
| 2026-07-08 | `b5d349b` | Agrega pestaña Proyecciones a Ventas, Inventario y Estado P y G (#34) |
| 2026-07-07 | `2a9fa07` | Corrige que los mensajes de error del servidor no se veían en producción (#32) |
| 2026-07-07 | `ea1cf72` | Mensaje claro al elegir el mismo insumo dos veces en una receta (#31) |
| 2026-07-07 | `1ffb85e` | Vender un producto compuesto descuenta sus insumos automáticamente (#30) |

_Se muestran los 40 más recientes de 59. Para ver todos: `git log -- src/app/(app)/inventario/ src/lib/inventario.ts src/lib/unidades.ts src/lib/fotos.ts src/lib/imagenes.ts src/lib/proveedores.ts src/lib/ejemplos-negocio.ts`._

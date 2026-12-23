# Importación de datos (migración) — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/(app)/ventas/importar/`, `src/app/(app)/inventario/importar/`, `src/lib/importar-inventario.ts`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-23 | `b1f6f33` | Inventario: importar productos y recetas en una sola pantalla, con columnas Sí/No |
| 2026-12-23 | `44bf306` | Inventario: SKU automático para los productos que no tienen (importación CSV y botón «Asignar SKU») |
| 2026-12-21 | `9596b40` | Velocidad de carga: las pantallas hacían 5 a 9 viajes seguidos a Supabase; ahora 2 a 4 |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-12-15 | `a33fd21` | Corregir conversión de unidades en el Paso 2 de importar recetas |
| 2026-08-16 | `2951ea1` | Importar recetas: agrega columna "medida" a la plantilla, con conversión |
| 2026-08-16 | `40ef32d` | Importar recetas: muestra la unidad del insumo junto a la cantidad |
| 2026-08-16 | `c50e684` | Importaciones: acepta comas como separador de miles en los números |
| 2026-08-16 | `cc68c23` | Inventario: importar recetas en un segundo paso tras cargar productos |
| 2026-08-05 | `bd9191a` | Reconciliar main con todo lo construido y no enviado, y traer lo que faltaba de producción (#82) |
| 2026-07-17 | `3eb2720` | Agrega punto de venta a la importación masiva de inventario |
| 2026-07-15 | `7dfbcb2` | Insights, inventario, ventas sin catálogo, roles y panel de administrador (#66) |
| 2026-07-12 | `20f35b1` | Importar ventas históricas, marca Datum, SKU y material de receta (#65) |
| 2026-07-11 | `27ef66f` | Aplica la paleta minimalista (Opción C) y el redondeado de la Opción B (#63) |
| 2026-07-11 | `cb1c01f` | Frecuencia de pago en deudas, gasto recurrente, y carga masiva de inventario (#62) |

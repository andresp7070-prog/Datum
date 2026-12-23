# Inventario

> Catálogo único de productos y servicios (`inventario_items`), stock con lotes y costo, reabastecer, trasvase, recetas de productos compuestos, proveedores, dotación a empleados y proyecciones de cuánto dura el stock. Los servicios no manejan stock.

**Estado:** Construido (módulo de pago).

**Grupo:** Vender

## Qué hay en esta carpeta

| Archivo | Para qué sirve |
|---|---|
| [`README.md`](README.md) | Esta página: qué es el módulo, con quién se conecta, qué cuidar y qué código tiene. |
| [`reglas.md`](reglas.md) | Las reglas y decisiones del módulo, tal como estaban escritas en `CLAUDE.md` (texto movido sin cambios). |
| [`conexiones.md`](conexiones.md) | Qué revisar si cambias algo aquí y de qué otros módulos depende. Tablas, vistas y funciones que toca. *Generado.* |
| [`integraciones-y-credenciales.md`](integraciones-y-credenciales.md) | Servicios externos, variables de entorno (solo nombres) y llaves que usa. *Generado.* |
| [`cambios.md`](cambios.md) | Historial de cambios al código del módulo, sacado de `git log`. *Generado.* |
| [`pendientes.md`](pendientes.md) | Cabos sueltos y decisiones abiertas del módulo. |

## Con quién se conecta (resumen)

**Se apoya en:** [Nómina](../nomina/README.md), [Puntos de venta y kiosko](../puntos-de-venta/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** [Administrador (panel de Andrés)](../admin/README.md), [Apartados](../apartados/README.md), [CRM](../crm/README.md), [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md), [Importación de datos (migración)](../importacion-de-datos/README.md), [Panel de control (Insights)](../panel-de-control/README.md), [Promociones y descuentos](../promociones/README.md), [Puntos de venta y kiosko](../puntos-de-venta/README.md), [Estado de pérdidas y ganancias (P y G)](../pyg/README.md), [Resumen](../resumen/README.md), [Ventas](../ventas/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Un servicio nunca debe recibir stock (ya se corrigió en devoluciones y en anular).
- Las fotos de producto ya no se pueden subir (por el costo de Storage); las que existían se siguen mostrando.
- `es_insumo` decide qué sale en «Agregar venta» y en la página pública `/pedir/[puntoId]` (las dos filtran `es_insumo = false`) y hace que `registrar_venta()` rechace vender un insumo: cualquier lugar nuevo que liste productos vendibles debe filtrarlo igual.
- Un insumo se vuelve producto desde su ficha («Convertir en producto»): update directo de `es_insumo` y `precio_venta`, sin SQL. No existe el camino contrario.
- Las etiquetas de la lista y la ficha (Producto, Servicio, Insumo, Receta) salen de `inventario_items.es_insumo` y `tipo` y de `inventario_receta` leída por los dos lados (como resultado y como ingrediente): la regla vive en `src/lib/inventario-etiquetas.ts` y también alimenta las columnas Sí/No del CSV de la lista: si cambia cómo se guardan las recetas o el significado de `es_insumo`, revisar esa regla, `inventario/page.tsx`, `inventario/[id]/page.tsx` y `directorio-inventario.tsx`.
- La categoría de un producto (`inventario_items.categoria`) ya no se muestra en la lista ni en la ficha, pero **se sigue usando**: Promociones (por categoría), las secciones del menú público `/pedir/[puntoId]` e Insights (por categoría). No borrarla ni renombrarla pensando que «no se ve en ningún lado».
- El SKU automático sale de UNA sola regla (`src/lib/sku.ts`) que usan «Agregar producto», la importación CSV y el botón «Asignar SKU»: si cambia el formato, se cambia ahí. El SKU es único por empresa (no por punto): quien solo ve un punto de venta no puede numerar sin repetir, por eso no puede asignarlo en bloque.

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/inventario` | Pantalla | `inventario/page.tsx` |
| `/inventario/[id]` | Pantalla | `inventario/[id]/page.tsx` |
| `/inventario/[id]/receta` | Pantalla | `inventario/[id]/receta/page.tsx` |
| `/inventario/nuevo` | Pantalla | `inventario/nuevo/page.tsx` |
| `/inventario/proveedores` | Pantalla | `inventario/proveedores/page.tsx` |
| `/inventario/proveedores/nuevo` | Pantalla | `inventario/proveedores/nuevo/page.tsx` |
| `/inventario/proyecciones` | Pantalla | `inventario/proyecciones/page.tsx` |
| `/inventario/recetas` | Pantalla | `inventario/recetas/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `inventario/[id]/actions.ts`, `inventario/actions.ts`, `inventario/nuevo/actions.ts`, `inventario/proveedores/actions.ts`.

<details><summary>Archivos de apoyo (20): formularios, componentes y utilidades</summary>

- `inventario/[id]/ajustar-inventario.tsx`
- `inventario/[id]/convertir-en-producto.tsx`
- `inventario/[id]/dar-dotacion.tsx`
- `inventario/[id]/receta/receta-form.tsx`
- `inventario/asignar-sku.tsx`
- `inventario/directorio-inventario.tsx`
- `inventario/etiquetas-item.tsx`
- `inventario/inventario-tabs.tsx`
- `inventario/layout.tsx`
- `inventario/nuevo/nuevo-producto-form.tsx`
- `inventario/proveedores/directorio-proveedores.tsx`
- `inventario/proveedores/nuevo/nuevo-proveedor-form.tsx`
- `inventario/receta-lineas.tsx`
- `inventario/recetas/directorio-recetas.tsx`
- `lib/ejemplos-negocio.ts`
- `lib/fotos.ts`
- `lib/imagenes.ts`
- `lib/inventario.ts`
- `lib/proveedores.ts`
- `lib/unidades.ts`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

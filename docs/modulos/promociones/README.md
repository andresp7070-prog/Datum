# Promociones y descuentos

> Cuatro tipos de campaña (descuento por porcentaje, descuento fijo, 2x1, lleve X gratis; más fidelidad) con fecha de inicio y fin, su desempeño (ventas que la usaron, ticket promedio, dinero regalado) y la lista de cupones de clientes con su estado.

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

**Se apoya en:** [CRM](../crm/README.md), [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md), [Inventario](../inventario/README.md), [Puntos de venta y kiosko](../puntos-de-venta/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** [Panel de control (Insights)](../panel-de-control/README.md), [Resumen](../resumen/README.md), [Ventas](../ventas/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Hoy ninguna pantalla crea cupones que no sean de devolución (los de iniciativa se crearían aquí; la regla de uso ya existe en la base de datos).
- Si cambias a qué productos aplica una promoción (productos, categoría, todo el catálogo, fidelidad) o cómo Agregar venta marca las líneas con la promoción (`promocion_id`; precio 0 en las unidades regaladas), revisa también la tarjeta de promociones del Panel de control (`panel_promociones()` en `schema.sql`): repite esas reglas en SQL.
- El Historial de ventas y su CSV nombran la promoción de cada venta con `src/lib/promociones.ts` (`etiquetaTipoPromocion`, `descripcionDePromocion()`, `promocionesUsadasEnLaVenta()`): si agregas un tipo de promoción o cambias qué guarda una línea de venta, revisa ese archivo.
- El CSV de la lista de Promociones trae las cifras de `vista_efectividad_promociones`, las mismas de la ficha (y el Resumen lee `ventas_con_este_descuento` de la misma vista): si cambias esa vista, cambian las tres pantallas. Ninguna de las seis cifras cuenta las ventas anuladas; cualquier cifra nueva debe seguir esa regla. Recuerda que `create or replace view` borra `security_invoker`: hay que volver a ponerlo.

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/promociones` | Pantalla | `promociones/page.tsx` |
| `/promociones/[id]` | Pantalla | `promociones/[id]/page.tsx` |
| `/promociones/nueva` | Pantalla | `promociones/nueva/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `promociones/actions.ts`.

<details><summary>Archivos de apoyo (3): formularios, componentes y utilidades</summary>

- `promociones/layout.tsx`
- `promociones/nueva/nueva-promocion-form.tsx`
- `lib/promociones.ts`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

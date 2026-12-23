# Ventas

> Registrar una venta en una sola pantalla (cliente + productos + descuento + cupón + factura electrónica opcional), ver el historial con filtros y paginado, descargar el CSV y ver las proyecciones. `registrar_venta()` hace todo en una sola operación: busca o crea el cliente en el CRM, crea la venta, agrega cada línea y descuenta el inventario.

**Estado:** Construido (módulo de pago). Devoluciones, Apartados e Importar viven dentro de Ventas como pestañas pero tienen su propia carpeta.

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

**Se apoya en:** [Apartados](../apartados/README.md), [CRM](../crm/README.md), [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md), [Facturación electrónica (Factus)](../facturacion-electronica/README.md), [Inventario](../inventario/README.md), [Promociones y descuentos](../promociones/README.md), [Puntos de venta y kiosko](../puntos-de-venta/README.md), [Estado de pérdidas y ganancias (P y G)](../pyg/README.md).

**Un cambio aquí puede afectar a:** [Administrador (panel de Andrés)](../admin/README.md), [Apartados](../apartados/README.md), [CRM](../crm/README.md), [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md), [Facturación electrónica (Factus)](../facturacion-electronica/README.md), [Importación de datos (migración)](../importacion-de-datos/README.md), [Inventario](../inventario/README.md), [Panel de control (Insights)](../panel-de-control/README.md), [Promociones y descuentos](../promociones/README.md), [Puntos de venta y kiosko](../puntos-de-venta/README.md), [Estado de pérdidas y ganancias (P y G)](../pyg/README.md), [Resumen](../resumen/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- `registrar_venta()` es UNA operación: nunca reemplazarla por varias llamadas desde la pantalla (si algo falla, no debe quedar información a medias).
- Si cambia la forma de `ventas` o `ventas_items`, revisar las 13 vistas, las funciones que suman en la base de datos (`resumen_ventas()`, `utilidad_neta_mes()`, `total_vendido_periodo()` y las cinco `panel_*` del Panel de control), el importador histórico, apartados (crea ventas al resolverse) y la factura electrónica (recalcula los ítems con el mismo IVA).
- Toda consulta que pueda traer más de 1.000 filas debe paginarse o sumarse en SQL (ver plataforma/base-de-datos-y-seguridad).
- La regla «una venta anulada no cuenta en las cifras» vive en varios lugares que se cambian juntos: la tarjeta «Vendido hoy» (consulta liviana de `/ventas/page.tsx`), la función `total_vendido_periodo()` (tarjeta «Vendido en el período»), `resumen_ventas()` / `utilidad_neta_mes()` (Resumen) y `panel_ventas()`, `panel_ventas_por_hora()`, `panel_clientes()` y `panel_utilidad_neta()` (Panel de control; `panel_resumen_ventas()` la hereda de `vista_resumen_ventas`).

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/ventas` | Pantalla | `ventas/page.tsx` |
| `/ventas/exportar` | Ruta de servidor | `ventas/exportar/route.ts` |
| `/ventas/nueva` | Pantalla | `ventas/nueva/page.tsx` |
| `/ventas/proyecciones` | Pantalla | `ventas/proyecciones/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `ventas/actions.ts`, `ventas/nueva/actions.ts`.

<details><summary>Archivos de apoyo (7): formularios, componentes y utilidades</summary>

- `ventas/boton-agregar-nota-debito.tsx`
- `ventas/boton-anular-nota-credito.tsx`
- `ventas/consulta-ventas.ts`
- `ventas/layout.tsx`
- `ventas/nueva/nueva-venta-form.tsx`
- `ventas/selector-rango-ventas.tsx`
- `ventas/ventas-tabs.tsx`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

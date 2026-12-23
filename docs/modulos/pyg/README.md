# Estado de pérdidas y ganancias (P y G)

> Utilidad neta del período (ingresos por ventas − costo de ventas + otros ingresos − gastos), gastos e ingresos manuales, deudas (pasivos) con sus abonos y proyecciones por mes, trimestre, semestre y año. Criterio de caja: crear una deuda no genera gasto; el gasto es cada abono real.

**Estado:** Construido (módulo de pago).

**Grupo:** Medir y decidir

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

**Se apoya en:** [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md), [Inventario](../inventario/README.md), [Nómina](../nomina/README.md), [Puntos de venta y kiosko](../puntos-de-venta/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** [Panel de control (Insights)](../panel-de-control/README.md), [Resumen](../resumen/README.md), [Ventas](../ventas/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Hoy una devolución con reembolso o cupón NO resta nada de P y G (decisión pendiente de Andrés; Oficina recomienda reconocerla — ver devoluciones-y-garantias/pendientes).
- El pago real de la prima o las cesantías NUNCA se registra aparte en Gastos: ya se reconoció mes a mes al pagar cada nómina (sería contarlo dos veces).
- La cuenta de la utilidad neta (ventas − costo de lo vendido + otros ingresos − gastos) vive en DOS lugares que se cambian juntos: `vista_estado_resultados` (esta pantalla; el Panel de control sin filtros lee de ahí las ventas y el margen) y `utilidad_neta_mes()` (Resumen). Hay una tercera copia sin uso, `panel_utilidad_neta()`, pendiente de borrar (ver panel-de-control/pendientes). Si cambia esa cuenta, o la forma de `finanzas_movimientos` (tipo, monto, fecha, punto de venta), revisa las dos.

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/pyg` | Pantalla | `pyg/page.tsx` |
| `/pyg/movimientos` | Pantalla | `pyg/movimientos/page.tsx` |
| `/pyg/movimientos/nuevo` | Pantalla | `pyg/movimientos/nuevo/page.tsx` |
| `/pyg/pasivos` | Pantalla | `pyg/pasivos/page.tsx` |
| `/pyg/pasivos/nuevo` | Pantalla | `pyg/pasivos/nuevo/page.tsx` |
| `/pyg/proyecciones` | Pantalla | `pyg/proyecciones/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `pyg/movimientos/actions.ts`, `pyg/pasivos/actions.ts`.

<details><summary>Archivos de apoyo (8): formularios, componentes y utilidades</summary>

- `pyg/layout.tsx`
- `pyg/movimientos/directorio-movimientos.tsx`
- `pyg/movimientos/nuevo/nuevo-movimiento-form.tsx`
- `pyg/pago-rapido-deuda.tsx`
- `pyg/pasivos/directorio-pasivos.tsx`
- `pyg/pasivos/nuevo/nuevo-pasivo-form.tsx`
- `pyg/pyg-tabs.tsx`
- `pyg/selector-rango.tsx`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

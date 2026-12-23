# Estado de pérdidas y ganancias (P y G) — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Panel de control (Insights)](../panel-de-control/README.md)**
  - utilidad neta por mes y rendimiento.
  - utilidad neta por mes (`vista_estado_resultados`, sin filtros) y utilidad neta de cualquier rango de fechas (función `panel_utilidad_neta()`: la misma cuenta, sobre `ventas`, `ventas_items` y `finanzas_movimientos`).
  - _En el código:_ `vista_estado_resultados` (lee) en `insights/datos-panel.ts`; `vista_utilidad_por_categoria` (lee) en `insights/datos-panel.ts`; `vista_utilidad_por_producto` (lee) en `insights/datos-panel.ts`.
- **[Resumen](../resumen/README.md)**
  - utilidad neta del mes (función utilidad_neta_mes) y las deudas (`pasivos`).
  - utilidad neta del mes y deudas por vencer.
  - _En el código:_ `pasivos` (lee) en `resumen/page.tsx`.
- **[Ventas](../ventas/README.md)**
  - _En el código:_ `vista_estado_resultados` (lee) en `ventas/proyecciones/page.tsx`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._

## Este módulo se apoya en

- **[Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md)**
  - HOY no resta nada (pendiente de decisión).
- **[Inventario](../inventario/README.md)**
  - reabastecer registra solo el gasto de la compra (trigger registrar_gasto_compra) en `finanzas_movimientos`.
  - cada reabastecimiento crea el gasto de la compra.
- **[Nómina](../nomina/README.md)**
  - al marcar un período de nómina como pagado se crean gastos de nómina, aportes patronales y prestaciones sociales.
  - marcar un período como pagado crea los gastos reales (nómina, aportes patronales, prestaciones sociales).
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - `finanzas_movimientos` y `vista_estado_resultados` agrupan también por punto.
  - _En el código:_ importa `lib/puntos.ts`.
- **[Ventas](../ventas/README.md)**
  - `ventas.monto` es el ingreso y `ventas_items.costo_unitario` el costo de ventas — todo el Estado de P y G sale de acá.
  - ingresos (`ventas.monto`) y costo de ventas (líneas con su costo congelado).
  - _En el código:_ `ventas` (lee) en `pyg/page.tsx`; `ventas_items` (lee) en `pyg/page.tsx`.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `finanzas_movimientos` | tabla | — |
| `pasivos` | tabla | Resumen |
| `vista_estado_resultados` | vista | Panel de control (Insights), Ventas |
| `vista_utilidad_por_categoria` | vista | Panel de control (Insights) |
| `vista_utilidad_por_producto` | vista | Panel de control (Insights) |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `perfiles` | tabla | Plataforma | lee | `pyg/movimientos/actions.ts`, `pyg/pasivos/actions.ts` |
| `ventas` | tabla | Ventas | lee | `pyg/page.tsx` |
| `ventas_items` | tabla | Ventas | lee | `pyg/page.tsx` |

## Código compartido que importa

- De [Puntos de venta y kiosko](../puntos-de-venta/README.md): `lib/puntos.ts`.
- De la plataforma (utilidades de todos): `components/campo-moneda.tsx`, `lib/empresa.ts`, `lib/fecha.ts`, `lib/formato.ts`, `lib/supabase/server.ts`, `lib/texto.ts`.

## Cuidado antes de cambiar algo aquí

- Hoy una devolución con reembolso o cupón NO resta nada de P y G (decisión pendiente de Andrés; Oficina recomienda reconocerla — ver devoluciones-y-garantias/pendientes).
- El pago real de la prima o las cesantías NUNCA se registra aparte en Gastos: ya se reconoció mes a mes al pagar cada nómina (sería contarlo dos veces).
- La cuenta de la utilidad neta (ventas − costo de lo vendido + otros ingresos − gastos) vive en TRES lugares que se cambian juntos: `vista_estado_resultados` (esta pantalla y el Panel sin filtros), `utilidad_neta_mes()` (Resumen) y `panel_utilidad_neta()` (Panel de control con filtros). Si cambia esa cuenta, o la forma de `finanzas_movimientos` (tipo, monto, fecha, punto de venta), revisa los tres.

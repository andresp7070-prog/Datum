# Panel de control (Insights) — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - _En el código:_ importa `insights/graficos.tsx`, `insights/variacion.tsx`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._

## Este módulo se apoya en

- **[CRM](../crm/README.md)**
  - la sección de CRM (clientes nuevos vs. recurrentes, promedio por cliente) lee `vista_perfil_cliente` y las ventas por cliente.
  - clientes, unidades y gasto, y clientes nuevos vs. recurrentes (función `panel_clientes()`, sobre `ventas` y `vista_resumen_ventas`).
- **[Inventario](../inventario/README.md)**
  - categorías y productos con más ventas, margen por producto (`panel_ventas()` une las líneas de venta con `inventario_items` para el nombre y la categoría).
  - _En el código:_ `inventario_items` (lee) en `insights/page.tsx`.
- **[Nómina](../nomina/README.md)**
  - sección de nómina (gasto en sueldos, aportes, prestaciones).
  - gasto en sueldos, aportes y prestaciones de los períodos pagados (función `panel_nomina()`, sobre `nomina_detalles` y `nomina_periodos`).
  - _En el código:_ `empleados` (lee) en `insights/seccion-nomina.tsx`.
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - las gráficas respetan el punto elegido.
  - _En el código:_ importa `lib/puntos.ts`.
- **[Estado de pérdidas y ganancias (P y G)](../pyg/README.md)**
  - utilidad neta por mes y rendimiento.
  - utilidad neta por mes (`vista_estado_resultados`, sin filtros) y utilidad neta de cualquier rango de fechas (función `panel_utilidad_neta()`: la misma cuenta, sobre `ventas`, `ventas_items` y `finanzas_movimientos`).
  - _En el código:_ `vista_estado_resultados` (lee) en `insights/datos-panel.ts`; `vista_utilidad_por_categoria` (lee) en `insights/datos-panel.ts`; `vista_utilidad_por_producto` (lee) en `insights/datos-panel.ts`.
- **[Ventas](../ventas/README.md)**
  - casi todas las gráficas salen de ventas y sus líneas.
  - vistas de ventas por día, resumen de ventas y utilidad por producto y categoría (sin filtros), y las funciones `panel_ventas()` (con filtros), `panel_ventas_por_hora()` y `panel_resumen_ventas()`, que suman `ventas`, `ventas_items` y `vista_resumen_ventas` en la base de datos.
  - _En el código:_ `vista_ventas_por_dia` (lee) en `insights/datos-panel.ts`.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `insights_resumen_ia` | tabla | — |
| `panel_clientes` | función | — |
| `panel_nomina` | función | — |
| `panel_resumen_ventas` | función | — |
| `panel_utilidad_neta` | función | — |
| `panel_ventas` | función | — |
| `panel_ventas_por_hora` | función | — |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `empleados` | tabla | Nómina | lee | `insights/seccion-nomina.tsx` |
| `empresas` | tabla | Plataforma | lee | `insights/page.tsx` |
| `inventario_items` | tabla | Inventario | lee | `insights/page.tsx` |
| `vista_estado_resultados` | vista | Estado de pérdidas y ganancias (P y G) | lee | `insights/datos-panel.ts` |
| `vista_utilidad_por_categoria` | vista | Estado de pérdidas y ganancias (P y G) | lee | `insights/datos-panel.ts` |
| `vista_utilidad_por_producto` | vista | Estado de pérdidas y ganancias (P y G) | lee | `insights/datos-panel.ts` |
| `vista_ventas_por_dia` | vista | Ventas | lee | `insights/datos-panel.ts` |

## Código compartido que importa

- De [Puntos de venta y kiosko](../puntos-de-venta/README.md): `lib/puntos.ts`.
- De la plataforma (utilidades de todos): `lib/empresa.ts`, `lib/fecha.ts`, `lib/formato.ts`, `lib/leer-todas.ts`, `lib/periodos.ts`, `lib/supabase/server.ts`, `lib/texto.ts`.

## Cuidado antes de cambiar algo aquí

- Las cifras se suman en la base de datos con seis funciones (`panel_ventas`, `panel_ventas_por_hora`, `panel_resumen_ventas`, `panel_clientes`, `panel_nomina` y `panel_utilidad_neta`), al final de `schema.sql` y en `migraciones/2026-12-23-panel-cifras-en-sql.sql` (las cinco primeras) y `migraciones/2026-12-23-panel-utilidad-neta.sql` (la sexta). Si cambias una tabla o vista que leen (`ventas`, `ventas_items`, `inventario_items`, `vista_resumen_ventas`, `festivos`, `nomina_periodos`, `nomina_detalles`, `finanzas_movimientos`) o la regla de «venta anulada», revisa también esas funciones. Cambiar una función es cambiar `schema.sql`: se corre a mano en las dos bases y el código que depende de eso sube a `main` solo después. No volver a bajar filas a la pantalla para sumarlas: Supabase corta en 1.000 sin avisar.
- La página tiene dos caminos: sin ningún filtro lee las vistas de siempre y con algún filtro llama a `panel_ventas()`. «Utilidad neta del período» es SIEMPRE la utilidad neta (con gastos) del período y punto elegidos (decidido por Andrés, 2026-12-23): sin filtros sale de `vista_estado_resultados` y con filtros de `panel_utilidad_neta()`; los filtros de día de la semana, producto, categoría y hora no la cambian (los gastos no se pueden repartir por ellos). Las barras de utilidad de «Rendimiento por mes» usan esa misma cifra mientras solo haya filtros de fecha o punto; con un filtro de día, producto, categoría u hora siguen siendo el margen (sin gastos) de lo filtrado. «Margen por producto» compara margen contra margen: no le pongas la utilidad neta.
- Una nota débito sube `ventas.monto` pero no aparece desglosada por producto, día u hora.
- Los selectores de período del Panel de los clientes (`insights/filtro-fecha.tsx`) y del panel interno `/admin/panel` (`admin/panel/filtro-periodo.tsx`) solo ofrecen Este mes, Mes anterior, Este año y Personalizado; la página y `lib/periodos.ts` siguen entendiendo `todo`, `7d`, `15d` y `30d` solo para enlaces viejos. Las barras con enlace de `graficos.tsx` llevan una zona de clic invisible (columna completa); si se agrega un gráfico nuevo con enlaces, tiene que llevarla también, o solo responderá el clic justo sobre las letras.

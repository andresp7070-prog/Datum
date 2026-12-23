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
- **[Promociones y descuentos](../promociones/README.md)**
  - tarjeta «Promociones: con y sin promoción» (función `panel_promociones()`): repite en SQL a qué productos aplica una promoción y cómo Agregar venta marca las líneas.
  - la tarjeta «Promociones: con y sin promoción» (función `panel_promociones()`, sobre `promociones`, `promocion_items`, `ventas`, `ventas_items` e `inventario_items`).
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - las gráficas respetan el punto elegido.
  - _En el código:_ importa `lib/puntos.ts`.
- **[Estado de pérdidas y ganancias (P y G)](../pyg/README.md)**
  - utilidad neta por mes y rendimiento.
  - ventas y margen por mes cuando no hay filtros (`vista_estado_resultados`: `ingresos_por_ventas` y `utilidad_bruta`).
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
| `panel_promociones` | función | — |
| `panel_resumen_ventas` | función | — |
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

- Las cifras se suman en la base de datos con cinco funciones (`panel_ventas`, `panel_ventas_por_hora`, `panel_resumen_ventas`, `panel_clientes` y `panel_nomina`), al final de `schema.sql` y en `migraciones/2026-12-23-panel-cifras-en-sql.sql`. (Hay una sexta, `panel_promociones`, para la tarjeta de promociones, en `migraciones/2026-12-23-panel-promociones.sql`; ese mismo script borra `panel_utilidad_neta`, que ya no se usaba.) Si cambias una tabla o vista que leen (`ventas`, `ventas_items`, `inventario_items`, `vista_resumen_ventas`, `festivos`, `nomina_periodos`, `nomina_detalles`) o la regla de «venta anulada», revisa también esas funciones. Cambiar una función es cambiar `schema.sql`: se corre a mano en las dos bases y el código que depende de eso sube a `main` solo después. No volver a bajar filas a la pantalla para sumarlas: Supabase corta en 1.000 sin avisar.
- La página tiene dos caminos: sin ningún filtro lee las vistas de siempre y con algún filtro llama a `panel_ventas()`. El Panel NO muestra utilidad neta (decidido por Andrés, 2026-12-23: esa se ve en Estado de P y G): la tarjeta de arriba es «Total ventas» y «Rendimiento por mes/año» muestra ventas y margen (ventas − costo de lo vendido, sin gastos; leyenda «Margen»). Sin filtros salen de `vista_estado_resultados` (`ingresos_por_ventas` y `utilidad_bruta`) y con filtros de `panel_ventas()`. Ojo: sin filtros las ventas son `ventas.monto` (lo que el cliente pagó, descontado el cupón) y con filtros son la suma de las líneas (valor de los productos): difieren en ventas con cupón o notas débito. «Margen por producto» compara margen contra margen.
- Una nota débito sube `ventas.monto` pero no aparece desglosada por producto, día u hora.
- La tarjeta de promociones (`seccion-promociones.tsx`, función `panel_promociones()`) decide a qué productos aplica cada promoción con las MISMAS reglas que `promocionesAplicables()` de Agregar venta (productos elegidos; si no hay, la categoría; si tampoco, todo el catálogo; en fidelidad, `item_regalo_id`) y cuenta TODO lo vendido de esos productos en los días de la promoción, no solo las líneas marcadas con `promocion_id` (en 2x1, «lleve X gratis» y fidelidad solo se marca la unidad regalada, que vale $0). Si cambia una de esas reglas, o cómo Agregar venta marca las líneas, hay que cambiar también la función. `GraficoBarrasAgrupadas` tiene dos opciones apagadas por defecto (`mostrarValores` y `acortarEtiquetas`) que solo usa esa tarjeta.
- La cuadrícula de `insights/page.tsx` empieza con `grid-cols-1` antes de `md:grid-cols-4` (y la de los tres números de arriba, antes de `sm:grid-cols-3`): sin eso, en el celular la columna crece hasta la gráfica más ancha y todo el Panel se sale por los lados. Una tarjeta nueva debe poder encogerse (`min-w-0`) y su gráfica desplazarse dentro de ella. Ver `docs/plataforma/pantallas-y-celular.md`.
- Los selectores de período del Panel de los clientes (`insights/filtro-fecha.tsx`) y del panel interno `/admin/panel` (`admin/panel/filtro-periodo.tsx`) solo ofrecen Este mes, Mes anterior, Este año y Personalizado; la página y `lib/periodos.ts` siguen entendiendo `todo`, `7d`, `15d` y `30d` solo para enlaces viejos. Las barras con enlace de `graficos.tsx` llevan una zona de clic invisible (columna completa); si se agrega un gráfico nuevo con enlaces, tiene que llevarla también, o solo responderá el clic justo sobre las letras.

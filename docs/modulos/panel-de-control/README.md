# Panel de control (Insights)

> Cuadrícula de gráficas por módulo activo (Ventas, Inventario, Promociones, CRM, Nómina) con filtros que se suman haciendo clic (período, día de la semana, producto, categoría, hora) y comparación automática contra el período anterior. Es análisis a fondo; el Resumen es la foto rápida.

**Estado:** Construido. El motor de anomalías se quitó (tres intentos fallidos; no reconstruir sin que Andrés lo pida). Las cifras las suman cinco funciones de la base de datos (panel_ventas, panel_ventas_por_hora, panel_resumen_ventas, panel_clientes, panel_nomina) — corridas a mano en las dos bases el 2026-12-23, con el código ya en main. La tarjeta «Promociones: con y sin promoción» (2026-12-23) usa una sexta, panel_promociones: su SQL (migraciones/2026-12-23-panel-promociones.sql, que también borró la función sin uso panel_utilidad_neta) lo corrió Andrés en las dos bases el 2026-12-23 (la comprobación dio 1 | 1 | 0 | 0 | 0 en las dos) y el código está en main. El Panel no muestra utilidad neta (decidido por Andrés, 2026-12-23: esa se ve en Estado de P y G).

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

**Se apoya en:** [CRM](../crm/README.md), [Inventario](../inventario/README.md), [Nómina](../nomina/README.md), [Promociones y descuentos](../promociones/README.md), [Puntos de venta y kiosko](../puntos-de-venta/README.md), [Estado de pérdidas y ganancias (P y G)](../pyg/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** [Administrador (panel de Andrés)](../admin/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Las cifras se suman en la base de datos con cinco funciones (`panel_ventas`, `panel_ventas_por_hora`, `panel_resumen_ventas`, `panel_clientes` y `panel_nomina`), al final de `schema.sql` y en `migraciones/2026-12-23-panel-cifras-en-sql.sql`. (Hay una sexta, `panel_promociones`, para la tarjeta de promociones, en `migraciones/2026-12-23-panel-promociones.sql`; ese mismo script borra `panel_utilidad_neta`, que ya no se usaba.) Si cambias una tabla o vista que leen (`ventas`, `ventas_items`, `inventario_items`, `vista_resumen_ventas`, `festivos`, `nomina_periodos`, `nomina_detalles`) o la regla de «venta anulada», revisa también esas funciones. Cambiar una función es cambiar `schema.sql`: se corre a mano en las dos bases y el código que depende de eso sube a `main` solo después. No volver a bajar filas a la pantalla para sumarlas: Supabase corta en 1.000 sin avisar.
- La página tiene dos caminos: sin ningún filtro lee las vistas de siempre y con algún filtro llama a `panel_ventas()`. El Panel NO muestra utilidad neta (decidido por Andrés, 2026-12-23: esa se ve en Estado de P y G): la tarjeta de arriba es «Total ventas» y «Rendimiento por mes/año» muestra ventas y margen (ventas − costo de lo vendido, sin gastos; leyenda «Margen»). Sin filtros salen de `vista_estado_resultados` (`ingresos_por_ventas` y `utilidad_bruta`) y con filtros de `panel_ventas()`. Ojo: sin filtros las ventas son `ventas.monto` (lo que el cliente pagó, descontado el cupón) y con filtros son la suma de las líneas (valor de los productos): difieren en ventas con cupón o notas débito. «Margen por producto» compara margen contra margen.
- Una nota débito sube `ventas.monto` pero no aparece desglosada por producto, día u hora.
- La tarjeta de promociones (`seccion-promociones.tsx`, función `panel_promociones()`) decide a qué productos aplica cada promoción con las MISMAS reglas que `promocionesAplicables()` de Agregar venta (productos elegidos; si no hay, la categoría; si tampoco, todo el catálogo; en fidelidad, `item_regalo_id`) y cuenta TODO lo vendido de esos productos en los días de la promoción, no solo las líneas marcadas con `promocion_id` (en 2x1, «lleve X gratis» y fidelidad solo se marca la unidad regalada, que vale $0). Si cambia una de esas reglas, o cómo Agregar venta marca las líneas, hay que cambiar también la función. `GraficoBarrasAgrupadas` tiene dos opciones apagadas por defecto (`mostrarValores` y `acortarEtiquetas`) que solo usa esa tarjeta.
- La cuadrícula de `insights/page.tsx` empieza con `grid-cols-1` antes de `md:grid-cols-4` (y la de los tres números de arriba, antes de `sm:grid-cols-3`): sin eso, en el celular la columna crece hasta la gráfica más ancha y todo el Panel se sale por los lados. Una tarjeta nueva debe poder encogerse (`min-w-0`) y su gráfica desplazarse dentro de ella. Ver `docs/plataforma/pantallas-y-celular.md`.
- Los selectores de período del Panel de los clientes (`insights/filtro-fecha.tsx`) y del panel interno `/admin/panel` (`admin/panel/filtro-periodo.tsx`) solo ofrecen Este mes, Mes anterior, Este año y Personalizado; la página y `lib/periodos.ts` siguen entendiendo `todo`, `7d`, `15d` y `30d` solo para enlaces viejos. Las barras con enlace de `graficos.tsx` llevan una zona de clic invisible (columna completa); si se agrega un gráfico nuevo con enlaces, tiene que llevarla también, o solo responderá el clic justo sobre las letras.

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/insights` | Pantalla | `insights/page.tsx` |

<details><summary>Archivos de apoyo (7): formularios, componentes y utilidades</summary>

- `insights/datos-panel.ts`
- `insights/filtro-fecha.tsx`
- `insights/graficos.tsx`
- `insights/seccion-crm-ventas.tsx`
- `insights/seccion-nomina.tsx`
- `insights/seccion-promociones.tsx`
- `insights/variacion.tsx`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

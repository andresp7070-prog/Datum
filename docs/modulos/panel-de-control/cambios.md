# Panel de control (Insights) — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/(app)/insights/`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-23 | `21b9f15` | Panel de control: «Rendimiento por mes/año» pasa a ser la primera gráfica |
| 2026-12-23 | `cc4a51c` | Celular: menú ☰ que se esconde en pantallas chicas y el Panel (y otras pantallas) que ya caben |
| 2026-12-23 | `1d5773d` | Panel de control: tarjeta «Promociones: con y sin promoción» (SQL por correr; solo rama) |
| 2026-12-23 | `f9e93b8` | Panel de control: sin utilidad neta — la tarjeta de arriba es «Total ventas» y «Rendimiento» muestra ventas y margen |
| 2026-12-23 | `e52e8d7` | Panel de control: «Utilidad neta del período» es siempre la utilidad neta del período elegido (función SQL nueva panel_utilidad_neta) |
| 2026-12-23 | `f9b50cf` | Panel de control: las cifras se suman en la base de datos (cinco funciones SQL) y la pantalla avisa si algo falla |
| 2026-12-23 | `71484fc` | Panel de control: «Rendimiento» y «Festivos vs. días normales» en su propio apartado, de lado a lado, debajo de la gráfica por hora |
| 2026-12-23 | `a5f4898` | Panel de control y Ventas: clic en el nombre de la barra, sin subrayado, gráfica por hora a todo el ancho y solo 4 filtros de fecha |
| 2026-12-22 | `3b8c126` | Velocidad con volumen (parte sin SQL): día de Colombia y formatos de fecha y dinero sin crear un formateador por llamada |
| 2026-12-21 | `9596b40` | Velocidad de carga: las pantallas hacían 5 a 9 viajes seguidos a Supabase; ahora 2 a 4 |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-11-27 | `dadbde1` | Excluir ventas anuladas también en Estado de P y G y Panel de control |
| 2026-11-25 | `d707f3c` | Excluir ventas anuladas (nota crédito) y sumar notas débito en todos los reportes |
| 2026-08-26 | `aa715f2` | Crear cliente: retirar página de entrada, agregar CRM/horario/días/plan (#134) |
| 2026-08-14 | `14d9cff` | Quita la pestaña Insights (motor de anomalías + resumen con IA) |
| 2026-08-14 | `b550951` | Prende la pestaña Insights (motor de anomalías) sin esperar la API key |
| 2026-08-13 | `fc33f2e` | Panel de control: paraleliza horario, punto de venta y catálogo |
| 2026-08-13 | `e1f6bab` | Insights: paraleliza consultas independientes en Ventas, Inventario y P y G |
| 2026-08-12 | `d0f0f0e` | Panel de control: los 3 numéricos ocupan todo el ancho, sin espacio vacío |
| 2026-08-12 | `6300257` | Panel de control: agrupa los 3 numéricos arriba, gráficas después |
| 2026-08-12 | `b8406e8` | Panel de control: cuadrícula continua, corrige tamaño de Rendimiento y compara con período anterior en todos los cuadros numéricos |
| 2026-08-12 | `fb6c634` | Panel de control: atar cada gráfica a su módulo + gráficas nuevas |
| 2026-08-05 | `bd9191a` | Reconciliar main con todo lo construido y no enviado, y traer lo que faltaba de producción (#82) |
| 2026-07-17 | `422ecd2` | Corrige filtro por punto en Resumen y Ventas, agrega punto a promociones, quita el insight de "cliente en riesgo" y agrega pie de marca al kiosko |
| 2026-07-17 | `6bd963b` | Agrega selector de punto de venta en la barra lateral |
| 2026-07-16 | `43d91b0` | Renombra Insights a Panel de control y prioriza insights por impacto en plata |
| 2026-07-15 | `7dfbcb2` | Insights, inventario, ventas sin catálogo, roles y panel de administrador (#66) |
| 2026-07-12 | `20f35b1` | Importar ventas históricas, marca Datum, SKU y material de receta (#65) |
| 2026-07-09 | `9c33101` | Aumenta el redondeo de esquinas en toda la aplicación (#48) |
| 2026-07-08 | `84c491c` | Agrega gráfica de línea: ventas por hora del día en Insights (#39) |
| 2026-07-08 | `def6675` | Corrige que Insights no cargaba en producción (#38) |
| 2026-07-08 | `ce94a9c` | Deudas afectan la utilidad al pagarse (caja) + gráficas en Insights (#37) |
| 2026-07-08 | `2c9d9cc` | Construye Insights: hallazgos destacados + resumen general (#36) |
| 2026-07-06 | `eba88d8` | Fase 2: layout autenticado con barra lateral y pantalla de Agregar venta |

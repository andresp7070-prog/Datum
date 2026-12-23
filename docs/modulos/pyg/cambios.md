# Estado de pérdidas y ganancias (P y G) — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/(app)/pyg/`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-23 | `cc4a51c` | Celular: menú ☰ que se esconde en pantallas chicas y el Panel (y otras pantallas) que ya caben |
| 2026-12-22 | `3b8c126` | Velocidad con volumen (parte sin SQL): día de Colombia y formatos de fecha y dinero sin crear un formateador por llamada |
| 2026-12-21 | `9596b40` | Velocidad de carga: las pantallas hacían 5 a 9 viajes seguidos a Supabase; ahora 2 a 4 |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-11-27 | `dadbde1` | Excluir ventas anuladas también en Estado de P y G y Panel de control |
| 2026-08-13 | `6c9a58e` | Paraleliza consultas independientes en el resto de la plataforma |
| 2026-08-05 | `bd9191a` | Reconciliar main con todo lo construido y no enviado, y traer lo que faltaba de producción (#82) |
| 2026-07-17 | `67bc04a` | Cambia P y G a un rango de fechas con día, no solo mes |
| 2026-07-17 | `d0a3517` | Cambia el selector de mes de P y G a un calendario compacto |
| 2026-07-17 | `6bd963b` | Agrega selector de punto de venta en la barra lateral |
| 2026-07-15 | `7dfbcb2` | Insights, inventario, ventas sin catálogo, roles y panel de administrador (#66) |
| 2026-07-11 | `dfa1562` | Proveedores, pago rápido de deudas, ajuste de recetas y costeo FIFO (#64) |
| 2026-07-11 | `27ef66f` | Aplica la paleta minimalista (Opción C) y el redondeado de la Opción B (#63) |
| 2026-07-11 | `cb1c01f` | Frecuencia de pago en deudas, gasto recurrente, y carga masiva de inventario (#62) |
| 2026-07-09 | `9c33101` | Aumenta el redondeo de esquinas en toda la aplicación (#48) |
| 2026-07-08 | `85e10cd` | Agrega descarga de CSV en Ventas, CRM, Inventario, P y G y Promociones (#42) |
| 2026-07-08 | `ce94a9c` | Deudas afectan la utilidad al pagarse (caja) + gráficas en Insights (#37) |
| 2026-07-08 | `b5d349b` | Agrega pestaña Proyecciones a Ventas, Inventario y Estado P y G (#34) |
| 2026-07-08 | `5e90068` | Construye el módulo de Estado de pérdidas y ganancias (#33) |
| 2026-07-06 | `eba88d8` | Fase 2: layout autenticado con barra lateral y pantalla de Agregar venta |

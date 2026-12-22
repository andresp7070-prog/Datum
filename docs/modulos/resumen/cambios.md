# Resumen — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/(app)/resumen/`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-22 | `1cf2ab8` | Velocidad con volumen (SQL + Resumen): JIT apagado, índice de promociones, tres vistas reescritas y dos funciones para el Resumen |
| 2026-12-22 | `3b8c126` | Velocidad con volumen (parte sin SQL): día de Colombia y formatos de fecha y dinero sin crear un formateador por llamada |
| 2026-12-21 | `9596b40` | Velocidad de carga: las pantallas hacían 5 a 9 viajes seguidos a Supabase; ahora 2 a 4 |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-11-25 | `d707f3c` | Excluir ventas anuladas (nota crédito) y sumar notas débito en todos los reportes |
| 2026-08-14 | `b5e2d46` | Resumen: quita la sección de accesos directos |
| 2026-08-14 | `1743042` | Resumen: promociones muestran ventas generadas y días restantes |
| 2026-08-14 | `940cfb9` | Resumen: ventas del mes, deudas con fecha de vencimiento, inventario por agotarse |
| 2026-08-05 | `bd9191a` | Reconciliar main con todo lo construido y no enviado, y traer lo que faltaba de producción (#82) |
| 2026-07-17 | `422ecd2` | Corrige filtro por punto en Resumen y Ventas, agrega punto a promociones, quita el insight de "cliente en riesgo" y agrega pie de marca al kiosko |
| 2026-07-15 | `7dfbcb2` | Insights, inventario, ventas sin catálogo, roles y panel de administrador (#66) |
| 2026-07-11 | `dfa1562` | Proveedores, pago rápido de deudas, ajuste de recetas y costeo FIFO (#64) |
| 2026-07-11 | `27ef66f` | Aplica la paleta minimalista (Opción C) y el redondeado de la Opción B (#63) |
| 2026-07-10 | `61deb63` | Corrige inventario agotado en Resumen para productos con receta (#58) |
| 2026-07-09 | `c2d0091` | Agrega logo de empresa en Resumen (#51) |
| 2026-07-09 | `3bf1fab` | Construye la pantalla de Resumen (#50) |
| 2026-07-06 | `eba88d8` | Fase 2: layout autenticado con barra lateral y pantalla de Agregar venta |

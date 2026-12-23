# Puntos de venta y kiosko — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/pedir/`, `src/app/(app)/punto-selector.tsx`, `src/lib/puntos.ts`, `src/lib/puntos-actions.ts`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-23 | `cc4a51c` | Celular: menú ☰ que se esconde en pantallas chicas y el Panel (y otras pantallas) que ya caben |
| 2026-12-21 | `9596b40` | Velocidad de carga: las pantallas hacían 5 a 9 viajes seguidos a Supabase; ahora 2 a 4 |
| 2026-08-14 | `83b1cc1` | Menú y cabecera con fondo navy, logo en blanco, activo en dorado |
| 2026-08-13 | `12514fa` | Paraleliza consultas independientes en 5 pantallas más |
| 2026-08-05 | `bd9191a` | Reconciliar main con todo lo construido y no enviado, y traer lo que faltaba de producción (#82) |
| 2026-07-17 | `a18a086` | Muestra la foto completa del producto en vez de recortarla |
| 2026-07-17 | `9a2d7cb` | Arregla el pie de la barra lateral y agrega fondo amaderado al kiosko |
| 2026-07-17 | `422ecd2` | Corrige filtro por punto en Resumen y Ventas, agrega punto a promociones, quita el insight de "cliente en riesgo" y agrega pie de marca al kiosko |
| 2026-07-17 | `e13669c` | Agrega botón de cerrar sesión al kiosko |
| 2026-07-17 | `aac3bf0` | Bloquea las cuentas de un solo punto al kiosko, y captura CRM opcional |
| 2026-07-17 | `6d39e08` | Agrega pantalla de autopedido a la medida (kiosko) para un punto |
| 2026-07-17 | `6bd963b` | Agrega selector de punto de venta en la barra lateral |

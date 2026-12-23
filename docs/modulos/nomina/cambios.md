# Nómina — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/(app)/nomina/`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-23 | `cc4a51c` | Celular: menú ☰ que se esconde en pantallas chicas y el Panel (y otras pantallas) que ya caben |
| 2026-12-22 | `57ce2ea` | Pantallas menores: usan el perfil compartido (getPerfilActual) dentro de su tanda de consultas; Mi cuenta pide juntas sus tres consultas |
| 2026-12-21 | `9596b40` | Velocidad de carga: las pantallas hacían 5 a 9 viajes seguidos a Supabase; ahora 2 a 4 |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-11-10 | `600eadf` | Agregar correo de empleado: columna, formulario de alta, y edición en la ficha |
| 2026-08-26 | `c038fed` | Nómina: arreglar formato de salario y agregar frecuencia de pago a Crear cliente (#135) |
| 2026-08-13 | `12514fa` | Paraleliza consultas independientes en 5 pantallas más |
| 2026-08-13 | `9fa4f85` | Paraleliza consultas independientes en 7 pantallas más |
| 2026-08-05 | `bd9191a` | Reconciliar main con todo lo construido y no enviado, y traer lo que faltaba de producción (#82) |

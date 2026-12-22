# Cobros y suscripciones (Wompi) — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/agregar-metodo-pago/`, `src/app/metodos-pago/`, `src/app/api/wompi/`, `src/app/api/cron/cobro-suscripciones/`, `src/app/api/webhooks/wompi/`, `src/lib/wompi.ts`, `src/lib/metodos-pago.ts`, `src/components/logo-tarjeta.tsx`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-11-11 | `a2bfc02` | Conectar los 7 correos nuevos a sus disparadores reales |
| 2026-11-10 | `cd9944c` | Ajustar copy de Aviso fin de prueba y Pago fallido |
| 2026-11-10 | `2164315` | Rediseñar y conectar correos de Bienvenida, Aviso fin de prueba y Pago fallido |
| 2026-10-29 | `03e4455` | Muestra el nombre del titular en los métodos de pago guardados |
| 2026-10-29 | `3eccf8b` | Bancolombia: sin ícono, nombre como texto en su lugar |
| 2026-10-29 | `f3dd636` | Cambia el logo de Bancolombia a los tres trazos dorados |
| 2026-10-29 | `ecdcb38` | Arregla el logo de Bancolombia (texto cortado por el recuadro) |
| 2026-10-29 | `b7cf6ca` | Arregla el redirect de Bancolombia (404 al volver de autorizar) |
| 2026-10-29 | `0005cbd` | Agrega cobro automático con Botón Bancolombia |
| 2026-10-29 | `4752963` | Muestra la tarjeta predeterminada con logo en Mi cuenta |
| 2026-10-29 | `ec830dc` | Guarda marca y últimos 4 dígitos de la tarjeta en metodos_pago |
| 2026-10-29 | `cb23567` | Permite guardar varias tarjetas por empresa, el cliente elige cuál usar |
| 2026-10-29 | `5ff714d` | Log temporal: qué devuelve Wompi al crear una fuente de pago |
| 2026-10-28 | `e15523e` | Contabiliza aparte la comisión que Wompi cobra por cada transacción |
| 2026-10-28 | `60df285` | Permite cambiar la tarjeta ya guardada desde Mi cuenta |
| 2026-10-28 | `363fd07` | Lee el token de tarjeta del campo real que manda el widget de Wompi |
| 2026-10-28 | `d43f5b4` | Corrige el payload del cobro recurrente contra documentación real |
| 2026-10-28 | `a2ab868` | Centra el botón real de Wompi (antes quedaba pegado a la izquierda) |
| 2026-10-28 | `6d526d1` | Vuelve a ocultar el botón real de Wompi al desmarcar una casilla |
| 2026-10-28 | `f88fadb` | Monta el widget de Wompi una sola vez, nunca lo vuelve a quitar |
| 2026-10-28 | `668bd19` | Corrige duplicación del botón de Wompi al marcar/desmarcar casillas |
| 2026-10-28 | `35ed65b` | Agrega el script del widget de Wompi como hijo directo del form |
| 2026-10-28 | `d53c5cc` | Forzar el orden method/action del <form> para el validador de Wompi |
| 2026-10-28 | `b2b50eb` | Arreglar que el botón de Wompi no aparecía al marcar los checkboxes |
| 2026-10-28 | `038f2d1` | Corregir el host de la API de Wompi: hay uno distinto por ambiente |
| 2026-10-28 | `f5ee0ff` | Cobro automático con Wompi: pasarela, pantalla, cron y webhook (#173) |

# Correos transaccionales — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/(app)/admin/correos/`, `src/app/api/cron/aviso-fin-prueba/`, `src/lib/email.ts`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-22 | `5b25d58` | Dorado de la marca (#9c6900) en correos y landing, sin perder legibilidad |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-11-20 | `9029010` | revert: volver a que Factus mande el correo de la factura |
| 2026-11-20 | `81be803` | feat: Datum envía la factura electrónica por correo, no Factus |
| 2026-11-11 | `4f73de0` | Ocultar el botón de WhatsApp hasta tener el número real |
| 2026-11-11 | `c534f4b` | Agregar botones de agendar llamada y WhatsApp a los correos de prueba |
| 2026-11-11 | `ebf23fd` | Eliminar por completo el correo de resumen semanal |
| 2026-11-11 | `360981d` | Agregar los 8 correos nuevos a la pantalla de prueba /admin/correos |
| 2026-11-11 | `a2bfc02` | Conectar los 7 correos nuevos a sus disparadores reales |
| 2026-11-10 | `933ec4c` | Agregar las 8 funciones de correo confirmadas (sin conectar todavía) |
| 2026-11-10 | `abb0382` | Quitar los centavos del formato de pesos en los correos |
| 2026-11-10 | `7bb77f0` | Simplificar frase de contacto y de pago fallido |
| 2026-11-10 | `cd9944c` | Ajustar copy de Aviso fin de prueba y Pago fallido |
| 2026-11-10 | `2164315` | Rediseñar y conectar correos de Bienvenida, Aviso fin de prueba y Pago fallido |
| 2026-08-02 | `905ef3a` | Agregar "Probar correos" al panel de administrador (#69) |
| 2026-08-01 | `c3ac9be` | Correos, Mi cuenta y cron del resumen semanal (#68) |
| 2026-07-15 | `7dfbcb2` | Insights, inventario, ventas sin catálogo, roles y panel de administrador (#66) |

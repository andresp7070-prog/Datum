# Cobros y suscripciones (Wompi) — integraciones y credenciales

> ⚠️ **Aquí solo van NOMBRES y DÓNDE vive cada cosa — nunca valores.** Este repositorio es público: una llave, una contraseña o un token escritos en cualquier archivo quedan expuestos.

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

## Servicios externos

| Servicio | Para qué lo usa la plataforma |
|---|---|
| Wompi | Cobro automático de la suscripción (tarjeta y Bancolombia). |

## Variables de entorno que usa su código (solo nombres)

| Variable | Servicio | Dónde vive | Archivos de este módulo que la usan |
|---|---|---|---|
| `CRON_SECRET` | Vercel Cron | Vercel → Environment Variables. Cada tarea programada (cobro de suscripciones, aviso de fin de prueba) la exige para que nadie más pueda dispararla. | `api/cron/cobro-suscripciones/route.ts` |
| `INTEGRIDAD_EVENTOS_WOMPI` | Wompi | Vercel → Environment Variables (por ambiente). Es el "Secreto de Integridad" que firma cada cobro que crea Datum. | `lib/wompi.ts` |
| `LLAVE_PRIVADA_WOMPI` | Wompi | Vercel → Environment Variables (por ambiente). Solo servidor. | `lib/wompi.ts` |
| `LLAVE_PUBLICA_WOMPI` | Wompi | Vercel → Environment Variables: llave de pruebas (`pub_test_`) en Preview y de producción (`pub_prod_`) en Production. | `agregar-metodo-pago/page.tsx`, `lib/wompi.ts` |
| `NODE_ENV` | Node.js | La pone Next.js / Vercel sola (no se configura a mano). | `agregar-metodo-pago/actions.ts` |
| `SECRETO_EVENTOS_WOMPI` | Wompi | Vercel → Environment Variables (por ambiente). Verifica la firma de cada aviso (webhook) de Wompi. | `lib/wompi.ts` |

## Credenciales guardadas en la base de datos

| Tabla | Qué guarda | Quién la puede leer | Relación |
|---|---|---|---|
| `metodos_pago` | El identificador de la fuente de pago de Wompi de cada empresa (NUNCA el número de la tarjeta: eso solo vive en Wompi). | La propia empresa lee y administra sus métodos; el servidor los usa con la llave de servicio al cobrar. | Es de este módulo |

## Uso de la llave de servicio de Supabase

Estos archivos usan `createAdminClient()` — la llave de servicio, que **se salta las reglas de seguridad por empresa**. Cada uso legítimo está explicado en `src/lib/supabase/admin.ts`; solo desde código de servidor:

- `api/cron/cobro-suscripciones/route.ts`
- `api/webhooks/wompi/route.ts`
- `lib/metodos-pago.ts`

## Historial (sin valores)

- 2026-08-27: cotizadas Wompi y Bold; los dos permiten registrarse como persona natural (solo RUT y cuenta bancaria).
- 2026-10-28: se elige Wompi (cambio desde Bold, que se quedó en revisión); la cuenta de Wompi ya está creada y activa. El dinero se desembolsa a una cuenta de Nequi (elegida para evitar Bancolombia; se revisa cuando el negocio crezca).
- 2026-10-28/29: llaves de Sandbox de Wompi puestas en Vercel (ambiente Preview) y primer cobro de prueba aprobado de punta a punta.
- 2026-11-03: llaves de producción de Wompi copiadas de nuevo desde su Dashboard y puestas en Vercel (ambiente Production); comisión confirmada: 2,65 % + $700 + IVA.
- Pendiente: registrar el webhook de Wompi en producción (espera al dominio real) y probar una compra real. En Preview, la URL del webhook necesita el parámetro de bypass de la protección de Vercel.

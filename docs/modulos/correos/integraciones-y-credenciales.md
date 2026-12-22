# Correos transaccionales — integraciones y credenciales

> ⚠️ **Aquí solo van NOMBRES y DÓNDE vive cada cosa — nunca valores.** Este repositorio es público: una llave, una contraseña o un token escritos en cualquier archivo quedan expuestos.

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

## Servicios externos

| Servicio | Para qué lo usa la plataforma |
|---|---|
| Resend | Envío de los correos transaccionales. |

## Variables de entorno que usa su código (solo nombres)

| Variable | Servicio | Dónde vive | Archivos de este módulo que la usan |
|---|---|---|---|
| `CRON_SECRET` | Vercel Cron | Vercel → Environment Variables. Cada tarea programada (cobro de suscripciones, aviso de fin de prueba) la exige para que nadie más pueda dispararla. | `api/cron/aviso-fin-prueba/route.ts` |
| `NEXT_PUBLIC_APP_URL` | Vercel | Vercel → Environment Variables (por ambiente). La dirección pública de la aplicación (enlaces de correos y retorno de Google). | `lib/email.ts` |
| `RESEND_API_KEY` | Resend | Vercel → Environment Variables. No se puede volver a ver una vez guardada: si se pierde, se crea una nueva en resend.com. | `lib/email.ts` |
| `RESEND_FROM_EMAIL` | Resend | Vercel → Environment Variables. Falta un dominio propio verificado: mientras tanto Resend solo envía a la cuenta de Andrés. | `lib/email.ts` |

## Credenciales guardadas en la base de datos

| Tabla | Qué guarda | Quién la puede leer | Relación |
|---|---|---|---|
| `metodos_pago` | El identificador de la fuente de pago de Wompi de cada empresa (NUNCA el número de la tarjeta: eso solo vive en Wompi). | La propia empresa lee y administra sus métodos; el servidor los usa con la llave de servicio al cobrar. | La toca el código de este módulo; es de Cobros y suscripciones (Wompi) |

## Uso de la llave de servicio de Supabase

Estos archivos usan `createAdminClient()` — la llave de servicio, que **se salta las reglas de seguridad por empresa**. Cada uso legítimo está explicado en `src/lib/supabase/admin.ts`; solo desde código de servidor:

- `api/cron/aviso-fin-prueba/route.ts`

## Historial (sin valores)

- 2026-08-26: Resend está en modo de pruebas: solo puede enviar a la cuenta de Andrés. Falta comprar y verificar un dominio propio y configurar `RESEND_FROM_EMAIL` con una dirección de ese dominio.
- Los correos de Supabase Auth (restablecer contraseña) salen con el servidor de correo por defecto de Supabase, no con Resend. Falta configurar un SMTP propio apuntando a Resend (Authentication → SMTP Settings).
- Falta el número real de WhatsApp de Datum (`WHATSAPP_DATUM` en `src/lib/email.ts` sigue en `null`): mientras no exista, el botón no se muestra.

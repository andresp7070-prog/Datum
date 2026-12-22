# Landing pública y agendamiento — integraciones y credenciales

> ⚠️ **Aquí solo van NOMBRES y DÓNDE vive cada cosa — nunca valores.** Este repositorio es público: una llave, una contraseña o un token escritos en cualquier archivo quedan expuestos.

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

## Servicios externos

| Servicio | Para qué lo usa la plataforma |
|---|---|
| Google Calendar / Meet | Agendamiento en la landing y seguimientos del CRM de leads. |

## Variables de entorno que usa su código (solo nombres)

| Variable | Servicio | Dónde vive | Archivos de este módulo que la usan |
|---|---|---|---|
| `GOOGLE_CLIENT_ID` | Google Cloud (OAuth) | Vercel → Environment Variables. Mientras la app de Google esté en modo "Testing", solo los correos agregados a mano en la pantalla de consentimiento pueden conectar su cuenta. | `api/auth/google/debug/route.ts`, `lib/google.ts` |
| `GOOGLE_CLIENT_SECRET` | Google Cloud (OAuth) | Vercel → Environment Variables. | `api/auth/google/debug/route.ts`, `lib/google.ts` |
| `NEXT_PUBLIC_APP_URL` | Vercel | Vercel → Environment Variables (por ambiente). La dirección pública de la aplicación (enlaces de correos y retorno de Google). | `lib/google.ts` |
| `SUPER_ADMIN_USER_ID` | Supabase Auth | Vercel → Environment Variables. Es el id de la cuenta de Andrés en `auth.users` de CADA proyecto de Supabase, así que su valor es DISTINTO en Preview y en Production. | `lib/agendar.ts` |

## Credenciales guardadas en la base de datos

| Tabla | Qué guarda | Quién la puede leer | Relación |
|---|---|---|---|
| `integraciones_google` | El refresh token de Google Calendar de cada persona que conectó su cuenta (el access token nunca se guarda). | Solo la propia persona; ni siquiera el administrador. | Es de este módulo |

## Uso de la llave de servicio de Supabase

Estos archivos usan `createAdminClient()` — la llave de servicio, que **se salta las reglas de seguridad por empresa**. Cada uso legítimo está explicado en `src/lib/supabase/admin.ts`; solo desde código de servidor:

- `lib/agendar.ts`

## Historial (sin valores)

- La conexión con Google Calendar es por persona: cada quien conecta su propia cuenta y su `refresh_token` queda en `integraciones_google` (el access token nunca se guarda).
- Mientras la app de Google esté en modo «Testing» (sin verificar), solo pueden conectarse los correos agregados a mano en Audience → Test users de la pantalla de consentimiento (hasta 100).
- El URI de redirección que debe estar registrado en Google Cloud Console es `{NEXT_PUBLIC_APP_URL}/api/auth/google/callback`.

# Administrador (panel de Andrés) — integraciones y credenciales

> ⚠️ **Aquí solo van NOMBRES y DÓNDE vive cada cosa — nunca valores.** Este repositorio es público: una llave, una contraseña o un token escritos en cualquier archivo quedan expuestos.

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

## Servicios externos

_Este módulo no habla directamente con ningún servicio externo (solo con la base de datos)._

## Variables de entorno que usa su código (solo nombres)

_Su código no lee variables de entorno propias (usa las de la plataforma a través de `src/lib/supabase/`)._

## Credenciales guardadas en la base de datos

| Tabla | Qué guarda | Quién la puede leer | Relación |
|---|---|---|---|
| `integraciones_google` | El refresh token de Google Calendar de cada persona que conectó su cuenta (el access token nunca se guarda). | Solo la propia persona; ni siquiera el administrador. | La toca el código de este módulo; es de Landing pública y agendamiento |

## Uso de la llave de servicio de Supabase

Estos archivos usan `createAdminClient()` — la llave de servicio, que **se salta las reglas de seguridad por empresa**. Cada uso legítimo está explicado en `src/lib/supabase/admin.ts`; solo desde código de servidor:

- `admin/clientes/[id]/editar/actions.ts`
- `admin/clientes/nuevo/actions.ts`

## Historial (sin valores)

- 2026-11-19: descubierto que `SUPER_ADMIN_USER_ID` es distinto en cada proyecto de Supabase (cada uno tiene su propio `auth.users`): en Preview debe ser el UUID de Andrés en «Datum-test-first».

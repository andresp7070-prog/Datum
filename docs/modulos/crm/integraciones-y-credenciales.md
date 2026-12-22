# CRM — integraciones y credenciales

> ⚠️ **Aquí solo van NOMBRES y DÓNDE vive cada cosa — nunca valores.** Este repositorio es público: una llave, una contraseña o un token escritos en cualquier archivo quedan expuestos.

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

## Servicios externos

| Servicio | Para qué lo usa la plataforma |
|---|---|
| Google Calendar / Meet | Agendamiento en la landing y seguimientos del CRM de leads. |

## Variables de entorno que usa su código (solo nombres)

_Su código no lee variables de entorno propias (usa las de la plataforma a través de `src/lib/supabase/`)._

## Credenciales guardadas en la base de datos

| Tabla | Qué guarda | Quién la puede leer | Relación |
|---|---|---|---|
| `integraciones_google` | El refresh token de Google Calendar de cada persona que conectó su cuenta (el access token nunca se guarda). | Solo la propia persona; ni siquiera el administrador. | La toca el código de este módulo; es de Landing pública y agendamiento |

## Uso de la llave de servicio de Supabase

_Ningún archivo de este módulo usa la llave de servicio (todo corre con la sesión de la persona y sus reglas de seguridad)._

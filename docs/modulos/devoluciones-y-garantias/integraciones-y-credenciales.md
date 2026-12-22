# Devoluciones y garantías (con cupones) — integraciones y credenciales

> ⚠️ **Aquí solo van NOMBRES y DÓNDE vive cada cosa — nunca valores.** Este repositorio es público: una llave, una contraseña o un token escritos en cualquier archivo quedan expuestos.

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

## Servicios externos

_Este módulo no habla directamente con ningún servicio externo (solo con la base de datos)._

## Variables de entorno que usa su código (solo nombres)

_Su código no lee variables de entorno propias (usa las de la plataforma a través de `src/lib/supabase/`)._

## Credenciales guardadas en la base de datos

| Tabla | Qué guarda | Quién la puede leer | Relación |
|---|---|---|---|
| `integraciones_factus` | Credenciales de Factus de CADA empresa (client id, secreto, usuario, contraseña) y sus rangos de numeración. | Solo administradores por reglas de seguridad; el servidor las lee con la llave de servicio al facturar. | La toca el código de este módulo; es de Facturación electrónica (Factus) |

## Uso de la llave de servicio de Supabase

Estos archivos usan `createAdminClient()` — la llave de servicio, que **se salta las reglas de seguridad por empresa**. Cada uso legítimo está explicado en `src/lib/supabase/admin.ts`; solo desde código de servidor:

- `lib/nota-credito-devolucion.ts`

# Cuenta y sesión — integraciones y credenciales

> ⚠️ **Aquí solo van NOMBRES y DÓNDE vive cada cosa — nunca valores.** Este repositorio es público: una llave, una contraseña o un token escritos en cualquier archivo quedan expuestos.

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

## Servicios externos

| Servicio | Para qué lo usa la plataforma |
|---|---|
| Supabase | Base de datos (Postgres), autenticación y almacenamiento de archivos. Dos proyectos: "Datum-test-first" (pruebas, East US) y "Datum" (producción, West US). |

## Variables de entorno que usa su código (solo nombres)

| Variable | Servicio | Dónde vive | Archivos de este módulo que la usan |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Vercel | Vercel → Environment Variables (por ambiente). La dirección pública de la aplicación (enlaces de correos y retorno de Google). | `recuperar-password/actions.ts` |

## Credenciales guardadas en la base de datos

| Tabla | Qué guarda | Quién la puede leer | Relación |
|---|---|---|---|
| `metodos_pago` | El identificador de la fuente de pago de Wompi de cada empresa (NUNCA el número de la tarjeta: eso solo vive en Wompi). | La propia empresa lee y administra sus métodos; el servidor los usa con la llave de servicio al cobrar. | La toca el código de este módulo; es de Cobros y suscripciones (Wompi) |

## Uso de la llave de servicio de Supabase

_Ningún archivo de este módulo usa la llave de servicio (todo corre con la sesión de la persona y sus reglas de seguridad)._

## Historial (sin valores)

- Supabase → Authentication → Sessions → «Access token (JWT) expiry time» está en 3600 (el valor por defecto): se probó bajarlo a 60 segundos y se revirtió porque las renovaciones casi simultáneas hacían que Supabase cerrara también la sesión legítima.

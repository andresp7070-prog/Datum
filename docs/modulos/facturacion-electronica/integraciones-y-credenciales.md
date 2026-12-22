# Facturación electrónica (Factus) — integraciones y credenciales

> ⚠️ **Aquí solo van NOMBRES y DÓNDE vive cada cosa — nunca valores.** Este repositorio es público: una llave, una contraseña o un token escritos en cualquier archivo quedan expuestos.

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

## Servicios externos

| Servicio | Para qué lo usa la plataforma |
|---|---|
| Factus | Proveedor tecnológico de facturación electrónica ante la DIAN. |

## Variables de entorno que usa su código (solo nombres)

| Variable | Servicio | Dónde vive | Archivos de este módulo que la usan |
|---|---|---|---|
| `FACTUS_BASE_URL` | Factus | Vercel → Environment Variables: la dirección del sandbox en Preview y la de producción en Production. Es la ÚNICA variable de Factus: las credenciales (client id, secreto, usuario, contraseña) son por empresa y viven en la tabla `integraciones_factus`. | `lib/factus.ts` |

## Credenciales guardadas en la base de datos

| Tabla | Qué guarda | Quién la puede leer | Relación |
|---|---|---|---|
| `integraciones_factus` | Credenciales de Factus de CADA empresa (client id, secreto, usuario, contraseña) y sus rangos de numeración. | Solo administradores por reglas de seguridad; el servidor las lee con la llave de servicio al facturar. | Es de este módulo |

## Uso de la llave de servicio de Supabase

Estos archivos usan `createAdminClient()` — la llave de servicio, que **se salta las reglas de seguridad por empresa**. Cada uso legítimo está explicado en `src/lib/supabase/admin.ts`; solo desde código de servidor:

- `facturacion-electronica/actions.ts`
- `facturacion-electronica/page.tsx`

## Historial (sin valores)

- 2026-10-28: Factus elegido como proveedor tecnológico (se mencionó «Alanube» el 2026-11-03 y se confirmó que sigue siendo Factus).
- 2026-11-17: credenciales de sandbox de Factus obtenidas y probadas de punta a punta (login, rango de numeración, factura de prueba validada). Quedaron solo en el chat de esa sesión: nunca se guardaron en un archivo del repositorio.
- 2026-11-19: recibidos y leídos los 4 documentos de Factus para formalizar a Datum como Aliado (contrato de alianza y acuerdo de confidencialidad, aún sin completar ni firmar; acuerdo de nivel de servicio; términos y condiciones).
- 2026-11-20: `FACTUS_BASE_URL` puesta en Preview y Production; las credenciales de cada cliente se cargan por empresa en `/admin/clientes/[id]/factus` (tabla `integraciones_factus`), nunca como variables de entorno.
- 2026-11-25: un cliente real falló con «Client authentication failed»: se habían cargado credenciales del sandbox en producción (son cuentas separadas, cada una en su propio servidor de Factus).
- Rangos de numeración de la cuenta de sandbox (identificadores, no secretos): factura de venta 389, nota crédito 390, nota débito 391.

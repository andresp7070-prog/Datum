# Credenciales y servicios — mapa de toda la plataforma

> ⚠️ **Aquí solo van NOMBRES y DÓNDE vive cada cosa — nunca valores.** Este repositorio es público: una llave, una contraseña o un token escritos en cualquier archivo quedan expuestos.

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Para ver lo que usa **un** módulo, abre el archivo `integraciones-y-credenciales.md` de su carpeta.

## Servicios externos

| Servicio | Para qué | Módulos |
|---|---|---|
| Supabase | Base de datos (Postgres), autenticación y almacenamiento de archivos. Dos proyectos: "Datum-test-first" (pruebas, East US) y "Datum" (producción, West US). | [Plataforma](README.md), [Cuenta y sesión](../modulos/cuenta-y-sesion/README.md) |
| Vercel | Hosting de la aplicación (región pdx1, Portland) y tareas programadas (crons). | [Plataforma](README.md) |
| Wompi | Cobro automático de la suscripción (tarjeta y Bancolombia). | [Cobros y suscripciones (Wompi)](../modulos/cobros-y-suscripciones/README.md) |
| Factus | Proveedor tecnológico de facturación electrónica ante la DIAN. | [Facturación electrónica (Factus)](../modulos/facturacion-electronica/README.md) |
| Resend | Envío de los correos transaccionales. | [Correos transaccionales](../modulos/correos/README.md) |
| Google Calendar / Meet | Agendamiento en la landing y seguimientos del CRM de leads. | [Landing pública y agendamiento](../modulos/landing-y-agendamiento/README.md), [CRM](../modulos/crm/README.md) |
| GitHub | Código del producto (público) y repositorio privado Oficina-Datum (legal, contabilidad, marca, equipo creativo). | [Plataforma](README.md) |

## Variables de entorno (solo nombres)

Se configuran en **Vercel → Settings → Environment Variables**, con un valor distinto por ambiente (*Production* = lo que ven los clientes; *Preview* = pruebas, con la base «Datum-test-first» y llaves de pruebas). Para trabajar en tu computador, el archivo `.env.local.example` lista los nombres mínimos.

| Variable | Servicio | Dónde vive | Archivos que la leen | Módulos |
|---|---|---|---|---|
| `CRON_SECRET` | Vercel Cron | Vercel → Environment Variables. Cada tarea programada (cobro de suscripciones, aviso de fin de prueba) la exige para que nadie más pueda dispararla. | `api/cron/aviso-fin-prueba/route.ts`, `api/cron/cobro-suscripciones/route.ts` | [Cobros y suscripciones (Wompi)](../modulos/cobros-y-suscripciones/README.md), [Correos transaccionales](../modulos/correos/README.md) |
| `FACTUS_BASE_URL` | Factus | Vercel → Environment Variables: la dirección del sandbox en Preview y la de producción en Production. Es la ÚNICA variable de Factus: las credenciales (client id, secreto, usuario, contraseña) son por empresa y viven en la tabla `integraciones_factus`. | `lib/factus.ts` | [Facturación electrónica (Factus)](../modulos/facturacion-electronica/README.md) |
| `GOOGLE_CLIENT_ID` | Google Cloud (OAuth) | Vercel → Environment Variables. Mientras la app de Google esté en modo "Testing", solo los correos agregados a mano en la pantalla de consentimiento pueden conectar su cuenta. | `api/auth/google/debug/route.ts`, `lib/google.ts` | [Landing pública y agendamiento](../modulos/landing-y-agendamiento/README.md) |
| `GOOGLE_CLIENT_SECRET` | Google Cloud (OAuth) | Vercel → Environment Variables. | `api/auth/google/debug/route.ts`, `lib/google.ts` | [Landing pública y agendamiento](../modulos/landing-y-agendamiento/README.md) |
| `INTEGRIDAD_EVENTOS_WOMPI` | Wompi | Vercel → Environment Variables (por ambiente). Es el "Secreto de Integridad" que firma cada cobro que crea Datum. | `lib/wompi.ts` | [Cobros y suscripciones (Wompi)](../modulos/cobros-y-suscripciones/README.md) |
| `LLAVE_PRIVADA_WOMPI` | Wompi | Vercel → Environment Variables (por ambiente). Solo servidor. | `lib/wompi.ts` | [Cobros y suscripciones (Wompi)](../modulos/cobros-y-suscripciones/README.md) |
| `LLAVE_PUBLICA_WOMPI` | Wompi | Vercel → Environment Variables: llave de pruebas (`pub_test_`) en Preview y de producción (`pub_prod_`) en Production. | `agregar-metodo-pago/page.tsx`, `lib/wompi.ts` | [Cobros y suscripciones (Wompi)](../modulos/cobros-y-suscripciones/README.md) |
| `NEXT_PUBLIC_APP_URL` | Vercel | Vercel → Environment Variables (por ambiente). La dirección pública de la aplicación (enlaces de correos y retorno de Google). | `lib/email.ts`, `lib/google.ts`, `recuperar-password/actions.ts` | [Correos transaccionales](../modulos/correos/README.md), [Cuenta y sesión](../modulos/cuenta-y-sesion/README.md), [Landing pública y agendamiento](../modulos/landing-y-agendamiento/README.md) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase | Vercel → Environment Variables (por ambiente). Pública por diseño: la protección real son las reglas de seguridad (RLS) de la base de datos. | `lib/supabase/client.ts`, `lib/supabase/middleware.ts`, `lib/supabase/server.ts` | [Plataforma](README.md) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase | Vercel → Environment Variables (distinta en Preview y en Production: Preview apunta a Datum-test-first, Production a Datum). Es pública (va al navegador). | `lib/supabase/admin.ts`, `lib/supabase/client.ts`, `lib/supabase/middleware.ts`, y 1 más | [Plataforma](README.md) |
| `NODE_ENV` | Node.js | La pone Next.js / Vercel sola (no se configura a mano). | `agregar-metodo-pago/actions.ts` | [Cobros y suscripciones (Wompi)](../modulos/cobros-y-suscripciones/README.md) |
| `RESEND_API_KEY` | Resend | Vercel → Environment Variables. No se puede volver a ver una vez guardada: si se pierde, se crea una nueva en resend.com. | `lib/email.ts` | [Correos transaccionales](../modulos/correos/README.md) |
| `RESEND_FROM_EMAIL` | Resend | Vercel → Environment Variables. Falta un dominio propio verificado: mientras tanto Resend solo envía a la cuenta de Andrés. | `lib/email.ts` | [Correos transaccionales](../modulos/correos/README.md) |
| `SECRETO_EVENTOS_WOMPI` | Wompi | Vercel → Environment Variables (por ambiente). Verifica la firma de cada aviso (webhook) de Wompi. | `lib/wompi.ts` | [Cobros y suscripciones (Wompi)](../modulos/cobros-y-suscripciones/README.md) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase | Vercel → Environment Variables (por ambiente), SOLO en el servidor. Se salta las reglas de seguridad: cada uso legítimo está documentado en src/lib/supabase/admin.ts. Nunca en el navegador, nunca en el repositorio. | `lib/supabase/admin.ts` | [Plataforma](README.md) |
| `SUPER_ADMIN_USER_ID` | Supabase Auth | Vercel → Environment Variables. Es el id de la cuenta de Andrés en `auth.users` de CADA proyecto de Supabase, así que su valor es DISTINTO en Preview y en Production. | `lib/agendar.ts`, `lib/empresa.ts` | [Landing pública y agendamiento](../modulos/landing-y-agendamiento/README.md), [Plataforma](README.md) |

## Credenciales guardadas en la base de datos

| Tabla | Qué guarda | Quién la puede leer | Módulo |
|---|---|---|---|
| `integraciones_factus` | Credenciales de Factus de CADA empresa (client id, secreto, usuario, contraseña) y sus rangos de numeración. | Solo administradores por reglas de seguridad; el servidor las lee con la llave de servicio al facturar. | [Facturación electrónica (Factus)](../modulos/facturacion-electronica/README.md) |
| `integraciones_google` | El refresh token de Google Calendar de cada persona que conectó su cuenta (el access token nunca se guarda). | Solo la propia persona; ni siquiera el administrador. | [Landing pública y agendamiento](../modulos/landing-y-agendamiento/README.md) |
| `metodos_pago` | El identificador de la fuente de pago de Wompi de cada empresa (NUNCA el número de la tarjeta: eso solo vive en Wompi). | La propia empresa lee y administra sus métodos; el servidor los usa con la llave de servicio al cobrar. | [Cobros y suscripciones (Wompi)](../modulos/cobros-y-suscripciones/README.md) |

## Quién usa la llave de servicio de Supabase (se salta las reglas de seguridad)

Detectado con `createAdminClient()` en el código. Cada uso está explicado en `src/lib/supabase/admin.ts`. Una lista que crece sin que nadie lo decida es una señal de alerta: revisa cualquier archivo nuevo que aparezca aquí.

- `admin/clientes/[id]/editar/actions.ts` — [Administrador (panel de Andrés)](../modulos/admin/README.md)
- `admin/clientes/nuevo/actions.ts` — [Administrador (panel de Andrés)](../modulos/admin/README.md)
- `ventas/actions.ts` — [Ventas](../modulos/ventas/README.md)
- `ventas/nueva/actions.ts` — [Ventas](../modulos/ventas/README.md)
- `api/cron/aviso-fin-prueba/route.ts` — [Correos transaccionales](../modulos/correos/README.md)
- `api/cron/cobro-suscripciones/route.ts` — [Cobros y suscripciones (Wompi)](../modulos/cobros-y-suscripciones/README.md)
- `api/webhooks/wompi/route.ts` — [Cobros y suscripciones (Wompi)](../modulos/cobros-y-suscripciones/README.md)
- `facturacion-electronica/actions.ts` — [Facturación electrónica (Factus)](../modulos/facturacion-electronica/README.md)
- `facturacion-electronica/page.tsx` — [Facturación electrónica (Factus)](../modulos/facturacion-electronica/README.md)
- `lib/agendar.ts` — [Landing pública y agendamiento](../modulos/landing-y-agendamiento/README.md)
- `lib/metodos-pago.ts` — [Cobros y suscripciones (Wompi)](../modulos/cobros-y-suscripciones/README.md)
- `lib/nota-credito-devolucion.ts` — [Devoluciones y garantías (con cupones)](../modulos/devoluciones-y-garantias/README.md)

## Tareas programadas (crons de Vercel)

| Ruta | Horario (UTC) | Módulo |
|---|---|---|
| `/api/cron/cobro-suscripciones` | `0 13 * * *` | [Cobros y suscripciones (Wompi)](../modulos/cobros-y-suscripciones/README.md) |
| `/api/cron/aviso-fin-prueba` | `0 14 * * *` | [Correos transaccionales](../modulos/correos/README.md) |

**Región de las funciones de Vercel:** pdx1 (la misma región de AWS que la base de datos de producción).

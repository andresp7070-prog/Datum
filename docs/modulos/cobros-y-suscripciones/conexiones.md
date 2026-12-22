# Cobros y suscripciones (Wompi) — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - cada cobro aprobado crea un ingreso y un gasto de comisión en `datum_movimientos` (el P y G interno de Datum).
  - crea y edita las suscripciones.
  - _En el código:_ `suscripciones` (escribe/lee) en `admin/clientes/[id]/editar/actions.ts`, `admin/clientes/[id]/editar/page.tsx`, y 1 más.
- **[Correos transaccionales](../correos/README.md)**
  - disparan pago realizado, pago fallido, método de pago agregado y fin de prueba.
  - _En el código:_ `metodos_pago` (lee) en `api/cron/aviso-fin-prueba/route.ts`; `suscripciones` (lee) en `api/cron/aviso-fin-prueba/route.ts`.
- **[Cuenta y sesión](../cuenta-y-sesion/README.md)**
  - una suscripción vencida o cancelada hoy no bloquea el acceso (la suspensión por mora está pendiente de decidir).
  - el último candado exige una tarjeta guardada cuando la prueba venció.
  - _En el código:_ `metodos_pago` (lee) en `cuenta/page.tsx`; `suscripciones` (lee) en `aceptar-terminos/page.tsx`, `cuenta/page.tsx`; importa `components/logo-tarjeta.tsx`.

## Este módulo se apoya en

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - "Crear cliente" y "Editar plan" fijan plan, monto, frecuencia y fecha del próximo cobro en `suscripciones`.
  - _En el código:_ `datum_movimientos` (escribe) en `api/webhooks/wompi/route.ts`.
- **[Correos transaccionales](../correos/README.md)**
  - avisos de método de pago agregado, pago realizado y pago fallido.
  - _En el código:_ importa `lib/email.ts`.
- **[Cuenta y sesión](../cuenta-y-sesion/README.md)**
  - el layout manda a /agregar-metodo-pago cuando la prueba de 15 días venció y no hay ninguna tarjeta guardada.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `marcar_metodo_pago_predeterminado` | función | — |
| `metodos_pago` | tabla | Correos transaccionales, Cuenta y sesión, Plataforma |
| `planes` | tabla | — |
| `suscripcion_cobros` | tabla | — |
| `suscripciones` | tabla | Administrador (panel de Andrés), Correos transaccionales, Cuenta y sesión, Plataforma |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `datum_movimientos` | tabla | Administrador (panel de Andrés) | escribe | `api/webhooks/wompi/route.ts` |
| `empresas` | tabla | Plataforma | lee | `agregar-metodo-pago/page.tsx`, `api/webhooks/wompi/route.ts`, `lib/metodos-pago.ts` |
| `perfiles` | tabla | Plataforma | escribe/lee | `agregar-metodo-pago/page.tsx`, `api/cron/cobro-suscripciones/route.ts`, `api/webhooks/wompi/route.ts`, y 4 más |

## Código compartido que importa

- De [Correos transaccionales](../correos/README.md): `lib/email.ts`.
- De la plataforma (utilidades de todos): `lib/empresa.ts`, `lib/fecha.ts`, `lib/supabase/admin.ts`, `lib/supabase/server.ts`.

## Cuidado antes de cambiar algo aquí

- Un cliente NO puede escribir su propia fila de `suscripciones` (decide si puede usar la plataforma): solo la llave de servicio (webhook, cron, guardar método de pago).
- En Preview (Vercel) el webhook de Wompi necesita el parámetro de bypass de la protección de Vercel o nunca llega.
- Pasar la cuenta de Nequi (destino del dinero) de "bajo monto" a "cuenta de ahorros" antes de que varios clientes paguen el mismo mes.

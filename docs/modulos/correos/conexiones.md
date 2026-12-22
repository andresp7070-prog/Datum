# Correos transaccionales — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - el correo de bienvenida al crear un cliente y la pantalla Probar correos.
  - _En el código:_ importa `lib/email.ts`.
- **[Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md)**
  - avisos de método de pago agregado, pago realizado y pago fallido.
  - _En el código:_ importa `lib/email.ts`.
- **[Cuenta y sesión](../cuenta-y-sesion/README.md)**
  - _En el código:_ importa `lib/email.ts`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Landing pública y agendamiento](../landing-y-agendamiento/README.md)**
  - correo de reunión agendada.
  - _En el código:_ importa `lib/email.ts`.

## Este módulo se apoya en

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - bienvenida, prueba activada y cambio de plan salen de las pantallas de administrador.
- **[Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md)**
  - disparan pago realizado, pago fallido, método de pago agregado y fin de prueba.
  - _En el código:_ `metodos_pago` (lee) en `api/cron/aviso-fin-prueba/route.ts`; `suscripciones` (lee) en `api/cron/aviso-fin-prueba/route.ts`.

## Tablas, vistas y funciones

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `empresas` | tabla | Plataforma | lee | `api/cron/aviso-fin-prueba/route.ts` |
| `metodos_pago` | tabla | Cobros y suscripciones (Wompi) | lee | `api/cron/aviso-fin-prueba/route.ts` |
| `perfiles` | tabla | Plataforma | lee | `admin/correos/actions.ts`, `api/cron/aviso-fin-prueba/route.ts` |
| `suscripciones` | tabla | Cobros y suscripciones (Wompi) | lee | `api/cron/aviso-fin-prueba/route.ts` |

## Código compartido que importa

- De la plataforma (utilidades de todos): `lib/empresa.ts`, `lib/fecha.ts`, `lib/supabase/admin.ts`, `lib/supabase/server.ts`.

## Cuidado antes de cambiar algo aquí

- Ningún correo debe bloquear su operación principal si el envío falla.
- Colores y tipografías de los correos deben seguir la marca (ver marca/README).
- El dorado de los correos es `#9c6900` (no `#e3a748`): los correos tienen fondo claro. Una insignia dorada lleva el texto en blanco.

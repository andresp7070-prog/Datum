# Cuenta y sesión — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md)**
  - el layout manda a /agregar-metodo-pago cuando la prueba de 15 días venció y no hay ninguna tarjeta guardada.
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - el perfil de cada persona (`perfiles.punto_venta_id`) decide si es una cuenta general o limitada a un punto; el layout de la plataforma redirige a las cuentas limitadas al kiosko.
  - _En el código:_ importa `components/signout-button.tsx`.
- **[Resumen](../resumen/README.md)**
  - usa el perfil compartido (getPerfilActual): nombre y logo de la empresa, módulos activos, punto de venta elegido.
  - TODAS las pantallas comparten el perfil (getPerfilActual): una columna nueva de la empresa se agrega ahí, en `leerPerfil()`.

## Este módulo se apoya en

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - desactivar una empresa la manda a /cuenta-desactivada en su próximo ingreso.
- **[Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md)**
  - una suscripción vencida o cancelada hoy no bloquea el acceso (la suspensión por mora está pendiente de decidir).
  - el último candado exige una tarjeta guardada cuando la prueba venció.
  - _En el código:_ `metodos_pago` (lee) en `cuenta/page.tsx`; `suscripciones` (lee) en `aceptar-terminos/page.tsx`, `cuenta/page.tsx`; importa `components/logo-tarjeta.tsx`.
- **[Correos transaccionales](../correos/README.md)**
  - _En el código:_ importa `lib/email.ts`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._

## Relación con Plataforma

- Se apoya en [Plataforma](../../plataforma/README.md): toda la seguridad por empresa descansa en Row Level Security.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `actualizaciones` | tabla | Plataforma |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `empresas` | tabla | Plataforma | escribe/lee | `aceptar-terminos/actions.ts`, `aceptar-terminos/page.tsx`, `cuenta/actions.ts` |
| `metodos_pago` | tabla | Cobros y suscripciones (Wompi) | lee | `cuenta/page.tsx` |
| `perfiles` | tabla | Plataforma | escribe/lee | `aceptar-terminos/actions.ts`, `aceptar-terminos/page.tsx`, `actualizaciones-actions.ts`, y 2 más |
| `suscripciones` | tabla | Cobros y suscripciones (Wompi) | lee | `aceptar-terminos/page.tsx`, `cuenta/page.tsx` |

## Código compartido que importa

- De [Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md): `components/logo-tarjeta.tsx`.
- De [Correos transaccionales](../correos/README.md): `lib/email.ts`.
- De la plataforma (utilidades de todos): `lib/empresa.ts`, `lib/supabase/client.ts`, `lib/supabase/server.ts`.

## Cuidado antes de cambiar algo aquí

- La sesión se recuerda UN minuto en la memoria del servidor: una sesión cerrada desde otro dispositivo puede seguir entrando hasta un minuto.
- Una pantalla nueva NO hace su propio `getUser()` + `perfiles`: usa `getPerfilActual()` dentro de su tanda de consultas.

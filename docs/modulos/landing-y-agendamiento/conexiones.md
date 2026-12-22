# Landing pública y agendamiento — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - _En el código:_ `datum_crm_eventos_calendar` (escribe/lee) en `admin/leads/[id]/actions.ts`, `admin/leads/[id]/page.tsx`; `integraciones_google` (lee) en `admin/leads/[id]/page.tsx`; importa `lib/google.ts`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[CRM](../crm/README.md)**
  - "Agendar seguimiento" usa la conexión de Google Calendar de cada persona.
  - "Agendar seguimiento" reutiliza la conexión de Google Calendar.
  - _En el código:_ `integraciones_google` (lee) en `crm/[id]/page.tsx`; importa `lib/google.ts`.

## Este módulo se apoya en

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - los leads van al CRM de Datum (`datum_leads`) y el horario sale de la empresa "Datum".
  - _En el código:_ `datum_crm_historial_lead` (escribe) en `lib/agendar.ts`; `datum_leads` (escribe) en `lib/agendar.ts`.
- **[Correos transaccionales](../correos/README.md)**
  - correo de reunión agendada.
  - _En el código:_ importa `lib/email.ts`.

## Relación con Empresa

- Se apoya en [Empresa](../../empresa/README.md): planes, precios y textos legales públicos (deben coincidir con el contrato y los T&C).

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `datum_crm_eventos_calendar` | tabla | Administrador (panel de Andrés) |
| `integraciones_google` | tabla | Administrador (panel de Andrés), CRM |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `datum_crm_historial_lead` | tabla | Administrador (panel de Andrés) | escribe | `lib/agendar.ts` |
| `datum_leads` | tabla | Administrador (panel de Andrés) | escribe | `lib/agendar.ts` |
| `empresas` | tabla | Plataforma | lee | `lib/agendar.ts` |
| `perfiles` | tabla | Plataforma | lee | `lib/agendar.ts` |

## Código compartido que importa

- De [Correos transaccionales](../correos/README.md): `lib/email.ts`.
- De la plataforma (utilidades de todos): `lib/empresa.ts`, `lib/supabase/admin.ts`, `lib/supabase/server.ts`.

## Cuidado antes de cambiar algo aquí

- Precios, planes y el 15 % de descuento anual están en `landing.tsx` (constante PLANES): si cambian, actualizar también el contrato (`aceptar-terminos/contrato.tsx`), los T&C y "Crear cliente".
- La demostración animada (`ecosistema-demo.tsx`) todavía dibuja la etapa "Cerrado" y las "Interacciones" en su CRM de ejemplo: Andrés decidió dejarla así.
- Dorado: `#9c6900` sobre fondo claro; sobre las franjas azul marino y en el modo oscuro se usa su tono claro `#e3a748` (con `#9c6900` ahí el contraste baja a 3,6–4,0). Si agregas algo dorado, elige según el fondo: ver `docs/marca/README.md`.
- `/api/auth/google/debug` SE QUEDA activa a propósito (decisión de Andrés, 2026-12-22): al configurar Google para un cliente o para agendar llamadas, abrirla dice en un paso si las credenciales de Google llegaron a Vercel y cuál es la dirección de retorno que debe estar en Google Cloud. No muestra valores secretos, pero no pide sesión. No la borres aunque su nombre suene a temporal.

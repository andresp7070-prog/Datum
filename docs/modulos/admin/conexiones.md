# Administrador (panel de Andrés) — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md)**
  - "Crear cliente" y "Editar plan" fijan plan, monto, frecuencia y fecha del próximo cobro en `suscripciones`.
  - _En el código:_ `datum_movimientos` (escribe) en `api/webhooks/wompi/route.ts`.
- **[Correos transaccionales](../correos/README.md)**
  - bienvenida, prueba activada y cambio de plan salen de las pantallas de administrador.
- **[Cuenta y sesión](../cuenta-y-sesion/README.md)**
  - desactivar una empresa la manda a /cuenta-desactivada en su próximo ingreso.
- **[Facturación electrónica (Factus)](../facturacion-electronica/README.md)**
  - Andrés carga las credenciales de Factus de cada cliente desde /admin/clientes/[id]/factus.
- **[Landing pública y agendamiento](../landing-y-agendamiento/README.md)**
  - los leads van al CRM de Datum (`datum_leads`) y el horario sale de la empresa "Datum".
  - _En el código:_ `datum_crm_historial_lead` (escribe) en `lib/agendar.ts`; `datum_leads` (escribe) en `lib/agendar.ts`.

## Este módulo se apoya en

- **[Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md)**
  - cada cobro aprobado crea un ingreso y un gasto de comisión en `datum_movimientos` (el P y G interno de Datum).
  - crea y edita las suscripciones.
  - _En el código:_ `suscripciones` (escribe/lee) en `admin/clientes/[id]/editar/actions.ts`, `admin/clientes/[id]/editar/page.tsx`, y 1 más.
- **[Correos transaccionales](../correos/README.md)**
  - el correo de bienvenida al crear un cliente y la pantalla Probar correos.
  - _En el código:_ importa `lib/email.ts`.
- **[CRM](../crm/README.md)**
  - _En el código:_ importa `crm/estrellas.tsx`, `crm/multi-selector.tsx`, `crm/prioridad.tsx`, y 2 más.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Facturación electrónica (Factus)](../facturacion-electronica/README.md)**
  - carga las credenciales de Factus de cada cliente.
- **[Inventario](../inventario/README.md)**
  - _En el código:_ `inventario_items` (lee) en `admin/leads/[id]/page.tsx`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Landing pública y agendamiento](../landing-y-agendamiento/README.md)**
  - _En el código:_ `datum_crm_eventos_calendar` (escribe/lee) en `admin/leads/[id]/actions.ts`, `admin/leads/[id]/page.tsx`; `integraciones_google` (lee) en `admin/leads/[id]/page.tsx`; importa `lib/google.ts`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Panel de control (Insights)](../panel-de-control/README.md)**
  - _En el código:_ importa `insights/graficos.tsx`, `insights/variacion.tsx`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Ventas](../ventas/README.md)**
  - _En el código:_ `ventas` (lee) en `admin/page.tsx`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `aplicar_reglas_inactividad_crm_datum` | función | — |
| `datum_crm_campos_generales` | tabla | — |
| `datum_crm_etapa_campos` | tabla | — |
| `datum_crm_etapas` | tabla | — |
| `datum_crm_historial_lead` | tabla | Landing pública y agendamiento |
| `datum_crm_interacciones` | tabla | — |
| `datum_etapa_inicial_crm` | función | — |
| `datum_leads` | tabla | Landing pública y agendamiento |
| `datum_movimientos` | tabla | Cobros y suscripciones (Wompi) |
| `datum_pasivos` | tabla | — |
| `datum_responsables` | tabla | — |
| `diagnosticos` | tabla | — |
| `fijar_etapa_inicial_datum_lead` | función | — |
| `marcar_etapa_cierre_datum` | función | — |
| `mover_etapa_datum` | función | — |
| `vista_calificacion_leads_datum` | vista | — |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `datum_crm_eventos_calendar` | tabla | Landing pública y agendamiento | escribe/lee | `admin/leads/[id]/actions.ts`, `admin/leads/[id]/page.tsx` |
| `empresas` | tabla | Plataforma | escribe/lee | `admin/clientes/[id]/actions.ts`, `admin/clientes/[id]/editar/actions.ts`, `admin/clientes/[id]/editar/page.tsx`, y 4 más |
| `integraciones_google` | tabla | Landing pública y agendamiento | lee | `admin/leads/[id]/page.tsx` |
| `inventario_items` | tabla | Inventario | lee | `admin/leads/[id]/page.tsx` |
| `perfiles` | tabla | Plataforma | escribe/lee | `admin/clientes/[id]/editar/actions.ts`, `admin/clientes/nuevo/actions.ts`, `admin/leads/[id]/page.tsx` |
| `suscripciones` | tabla | Cobros y suscripciones (Wompi) | escribe/lee | `admin/clientes/[id]/editar/actions.ts`, `admin/clientes/[id]/editar/page.tsx`, `admin/clientes/nuevo/actions.ts` |
| `tamano_base_datos` | función | Plataforma | llama | `admin/page.tsx` |
| `ventas` | tabla | Ventas | lee | `admin/page.tsx` |

## Código compartido que importa

- De [Correos transaccionales](../correos/README.md): `lib/email.ts`.
- De [CRM](../crm/README.md): `crm/estrellas.tsx`, `crm/multi-selector.tsx`, `crm/prioridad.tsx`, `crm/responsable-selector.tsx`, `lib/historial.ts`.
- De [Landing pública y agendamiento](../landing-y-agendamiento/README.md): `lib/google.ts`.
- De [Panel de control (Insights)](../panel-de-control/README.md): `insights/graficos.tsx`, `insights/variacion.tsx`.
- De la plataforma (utilidades de todos): `components/campo-moneda.tsx`, `components/descargar-csv.tsx`, `lib/empresa.ts`, `lib/fecha.ts`, `lib/periodos.ts`, `lib/supabase/admin.ts`, `lib/supabase/server.ts`, `lib/texto.ts`.

## Cuidado antes de cambiar algo aquí

- Usa la llave de servicio de Supabase (`createAdminClient()`), que se salta las reglas de seguridad: cada uso legítimo está documentado en `src/lib/supabase/admin.ts`. Nunca desde el navegador.
- `SUPER_ADMIN_USER_ID` es DISTINTO en Preview y en Producción (cada proyecto de Supabase tiene su propio `auth.users`).

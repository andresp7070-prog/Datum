# CRM — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - _En el código:_ importa `crm/estrellas.tsx`, `crm/multi-selector.tsx`, `crm/prioridad.tsx`, y 2 más.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Apartados](../apartados/README.md)**
  - el cliente pasa a la etapa de cierre al resolverse.
- **[Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md)**
  - un cupón solo se puede crear si la venta tiene un cliente del CRM.
  - _En el código:_ `crm_contactos` (lee) en `lib/nota-credito-devolucion.ts`.
- **[Panel de control (Insights)](../panel-de-control/README.md)**
  - la sección de CRM (clientes nuevos vs. recurrentes, promedio por cliente) lee `vista_perfil_cliente` y las ventas por cliente.
  - clientes nuevos vs. recurrentes (`vista_perfil_cliente`).
  - _En el código:_ `vista_perfil_cliente` (lee) en `insights/seccion-crm-ventas.tsx`.
- **[Promociones y descuentos](../promociones/README.md)**
  - las promociones de fidelidad cuentan las compras de cada cliente.
  - _En el código:_ `crm_contactos` (lee) en `promociones/page.tsx`.
- **[Ventas](../ventas/README.md)**
  - busca al cliente o lo crea, y lo pasa a la etapa de cierre; los cupones del cliente salen de su ficha.
  - Agregar venta busca clientes aquí y crea el contacto si no existe.
  - _En el código:_ `crm_contactos` (escribe/lee) en `ventas/actions.ts`, `ventas/nueva/actions.ts`, y 1 más.

## Este módulo se apoya en

- **[Apartados](../apartados/README.md)**
  - _En el código:_ `apartados` (lee) en `crm/[id]/actions.ts`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md)**
  - la sección "Cupones" de la ficha lista los cupones del cliente.
  - la sección "Cupones" de la ficha del cliente.
  - _En el código:_ `cupones` (lee) en `crm/[id]/actions.ts`, `crm/[id]/page.tsx`; `devoluciones` (lee) en `crm/[id]/actions.ts`, `crm/[id]/page.tsx`; importa `lib/cupones.ts`.
- **[Importación de datos (migración)](../importacion-de-datos/README.md)**
  - con teléfono, busca o crea el cliente y lo pasa a la etapa de cierre.
- **[Inventario](../inventario/README.md)**
  - _En el código:_ `inventario_items` (lee) en `crm/[id]/page.tsx`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Landing pública y agendamiento](../landing-y-agendamiento/README.md)**
  - "Agendar seguimiento" usa la conexión de Google Calendar de cada persona.
  - "Agendar seguimiento" reutiliza la conexión de Google Calendar.
  - _En el código:_ `integraciones_google` (lee) en `crm/[id]/page.tsx`; importa `lib/google.ts`.
- **[Ventas](../ventas/README.md)**
  - el perfil de compra y la calificación de cada cliente se calculan con sus ventas.
  - historial de compras, perfil de compra y calificación salen de `ventas` y `ventas_items`.
  - _En el código:_ `ventas` (lee) en `crm/[id]/actions.ts`, `crm/[id]/page.tsx`; `vista_resumen_ventas` (lee) en `crm/[id]/page.tsx`.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `aplicar_reglas_inactividad_crm` | función | — |
| `buscar_clientes` | función | — |
| `crear_etapas_por_defecto` | función | — |
| `crm_campos_generales` | tabla | — |
| `crm_contactos` | tabla | Devoluciones y garantías (con cupones), Promociones y descuentos, Ventas |
| `crm_etapa_campos` | tabla | — |
| `crm_etapas` | tabla | — |
| `crm_eventos_calendar` | tabla | — |
| `crm_historial_contacto` | tabla | — |
| `crm_interacciones` | tabla | — |
| `crm_responsables` | tabla | — |
| `etapa_cierre_crm` | función | — |
| `etapa_inicial_crm` | función | — |
| `fijar_etapa_inicial_crm` | función | — |
| `marcar_etapa_cierre` | función | — |
| `mover_etapa_crm` | función | — |
| `vista_calificacion_clientes` | vista | — |
| `vista_perfil_cliente` | vista | Panel de control (Insights) |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `apartados` | tabla | Apartados | lee | `crm/[id]/actions.ts` |
| `cupones` | tabla | Devoluciones y garantías (con cupones) | lee | `crm/[id]/actions.ts`, `crm/[id]/page.tsx` |
| `devoluciones` | tabla | Devoluciones y garantías (con cupones) | lee | `crm/[id]/actions.ts`, `crm/[id]/page.tsx` |
| `empresas` | tabla | Plataforma | lee | `crm/[id]/actions.ts` |
| `integraciones_google` | tabla | Landing pública y agendamiento | lee | `crm/[id]/page.tsx` |
| `inventario_items` | tabla | Inventario | lee | `crm/[id]/page.tsx` |
| `perfiles` | tabla | Plataforma | lee | `crm/[id]/actions.ts`, `crm/[id]/page.tsx`, `crm/etapas/actions.ts`, y 1 más |
| `ventas` | tabla | Ventas | lee | `crm/[id]/actions.ts`, `crm/[id]/page.tsx` |
| `vista_resumen_ventas` | vista | Ventas | lee | `crm/[id]/page.tsx` |

## Código compartido que importa

- De [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md): `lib/cupones.ts`.
- De [Landing pública y agendamiento](../landing-y-agendamiento/README.md): `lib/google.ts`.
- De la plataforma (utilidades de todos): `components/descargar-csv.tsx`, `lib/empresa.ts`, `lib/fecha.ts`, `lib/formato.ts`, `lib/supabase/server.ts`, `lib/texto.ts`.

## Cuidado antes de cambiar algo aquí

- En modo `ventas` NO se muestra la etapa del cliente ni las interacciones (decisión de Andrés, 2026-12-17 y 2026-12-21); por dentro `crm_contactos.etapa_id` se sigue guardando.
- `vista_perfil_cliente` y `vista_calificacion_clientes` son pesadas con muchas ventas: se reescribieron el 2026-12-22 (ver plataforma/velocidad-y-rendimiento).

# Apartados — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[CRM](../crm/README.md)**
  - _En el código:_ `apartados` (lee) en `crm/[id]/actions.ts`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Ventas](../ventas/README.md)**
  - mientras está activo NO aparece en ningún reporte de ventas ni en P y G (criterio de caja).
  - _En el código:_ `registrar_apartado` (llama) en `ventas/nueva/actions.ts`.

## Este módulo se apoya en

- **[CRM](../crm/README.md)**
  - el cliente pasa a la etapa de cierre al resolverse.
- **[Inventario](../inventario/README.md)**
  - un apartado separa la prenda del inventario disponible (si la empresa tiene inventario).
  - solo si la empresa tiene Inventario (Manantial no lo tiene: escribe el producto a mano).
  - _En el código:_ `inventario_items` (lee) en `ventas/apartados/[id]/page.tsx`.
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - un apartado guarda el punto donde se hizo.
- **[Ventas](../ventas/README.md)**
  - al resolverse crea una venta real.
  - _En el código:_ importa `ventas/ventas-tabs.tsx`.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `agregar_abono_apartado` | función | — |
| `apartados` | tabla | CRM |
| `apartados_abonos` | tabla | — |
| `apartados_items` | tabla | — |
| `aplicar_vencimiento_apartados` | función | — |
| `reclamar_apartado` | función | — |
| `registrar_apartado` | función | Ventas |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `inventario_items` | tabla | Inventario | lee | `ventas/apartados/[id]/page.tsx` |

## Código compartido que importa

- De [Ventas](../ventas/README.md): `ventas/ventas-tabs.tsx`.
- De la plataforma (utilidades de todos): `components/campo-moneda.tsx`, `lib/empresa.ts`, `lib/fecha.ts`, `lib/supabase/server.ts`.

## Cuidado antes de cambiar algo aquí

- Nunca activar `inventario` en una empresa solo para que le aparezca el check de apartado: son interruptores independientes.
- El vencimiento no corre en segundo plano: se revisa cada vez que alguien abre la pantalla de Apartados.

# Nómina — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Inventario](../inventario/README.md)**
  - la dotación se entrega a un empleado real (`inventario_movimientos.empleado_id`).
  - la dotación entregada queda ligada a un empleado.
  - _En el código:_ `empleados` (lee) en `inventario/[id]/page.tsx`.
- **[Panel de control (Insights)](../panel-de-control/README.md)**
  - sección de nómina (gasto en sueldos, aportes, prestaciones).
  - gasto en sueldos, aportes y prestaciones de los períodos pagados (función `panel_nomina()`, sobre `nomina_detalles` y `nomina_periodos`).
  - _En el código:_ `empleados` (lee) en `insights/seccion-nomina.tsx`.
- **[Estado de pérdidas y ganancias (P y G)](../pyg/README.md)**
  - al marcar un período de nómina como pagado se crean gastos de nómina, aportes patronales y prestaciones sociales.
  - marcar un período como pagado crea los gastos reales (nómina, aportes patronales, prestaciones sociales).

## Este módulo se apoya en

_Ninguno detectado ni declarado._

## Relación con Plataforma

- Se apoya en [Plataforma](../../plataforma/README.md): `nomina_parametros_legales` (salario mínimo y auxilio de transporte por año) hay que agregarla a mano cada enero.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `empleados` | tabla | Inventario, Panel de control (Insights) |
| `finalizar_contrato_empleado` | función | — |
| `generar_nomina` | función | — |
| `marcar_nomina_pagada` | función | — |
| `nomina_detalles` | tabla | — |
| `nomina_parametros_legales` | tabla | — |
| `nomina_periodos` | tabla | — |
| `nomina_vacaciones` | tabla | — |
| `vista_vacaciones_empleado` | vista | — |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `perfiles` | tabla | Plataforma | lee | `nomina/actions.ts` |

## Código compartido que importa

- De la plataforma (utilidades de todos): `components/campo-moneda.tsx`, `lib/empresa.ts`, `lib/fecha.ts`, `lib/supabase/server.ts`.

## Cuidado antes de cambiar algo aquí

- Las prestaciones (cesantías, intereses, prima) se reconocen por causación, no por caja — única excepción a la regla de caja del P y G.
- `generar_nomina()` falla con un mensaje claro si falta la fila del año en `nomina_parametros_legales`.
- Si cambia la forma de `nomina_detalles` o `nomina_periodos` (columnas de sueldo, aportes, prestaciones o el estado `pagado`), revisar también `panel_nomina()` (las cifras de Nómina del Panel de control), que las suma en la base de datos.

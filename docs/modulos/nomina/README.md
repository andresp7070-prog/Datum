# Nómina

> Empleados de planta con sueldo fijo (mensual o quincenal): generar un período, marcarlo pagado, desprendible por empleado, aportes patronales, prestaciones sociales acumuladas, vacaciones y liquidación al terminar el contrato (con indemnización para contrato indefinido).

**Estado:** Fase 1 y fase 2 construidas. Falta mandar el desprendible por correo (a propósito).

**Grupo:** Personas

## Qué hay en esta carpeta

| Archivo | Para qué sirve |
|---|---|
| [`README.md`](README.md) | Esta página: qué es el módulo, con quién se conecta, qué cuidar y qué código tiene. |
| [`reglas.md`](reglas.md) | Las reglas y decisiones del módulo, tal como estaban escritas en `CLAUDE.md` (texto movido sin cambios). |
| [`conexiones.md`](conexiones.md) | Qué revisar si cambias algo aquí y de qué otros módulos depende. Tablas, vistas y funciones que toca. *Generado.* |
| [`integraciones-y-credenciales.md`](integraciones-y-credenciales.md) | Servicios externos, variables de entorno (solo nombres) y llaves que usa. *Generado.* |
| [`cambios.md`](cambios.md) | Historial de cambios al código del módulo, sacado de `git log`. *Generado.* |
| [`pendientes.md`](pendientes.md) | Cabos sueltos y decisiones abiertas del módulo. |

## Con quién se conecta (resumen)

**Se apoya en:** nadie más (módulo independiente).

**Un cambio aquí puede afectar a:** [Inventario](../inventario/README.md), [Panel de control (Insights)](../panel-de-control/README.md), [Estado de pérdidas y ganancias (P y G)](../pyg/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Las prestaciones (cesantías, intereses, prima) se reconocen por causación, no por caja — única excepción a la regla de caja del P y G.
- `generar_nomina()` falla con un mensaje claro si falta la fila del año en `nomina_parametros_legales`.
- Si cambia la forma de `nomina_detalles` o `nomina_periodos` (columnas de sueldo, aportes, prestaciones o el estado `pagado`), revisar también `panel_nomina()` (las cifras de Nómina del Panel de control), que las suma en la base de datos.

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/nomina` | Pantalla | `nomina/page.tsx` |
| `/nomina/[id]` | Pantalla | `nomina/[id]/page.tsx` |
| `/nomina/nuevo` | Pantalla | `nomina/nuevo/page.tsx` |
| `/nomina/periodos` | Pantalla | `nomina/periodos/page.tsx` |
| `/nomina/periodos/[id]` | Pantalla | `nomina/periodos/[id]/page.tsx` |
| `/nomina/periodos/[id]/[detalleId]` | Pantalla | `nomina/periodos/[id]/[detalleId]/page.tsx` |
| `/nomina/periodos/nuevo` | Pantalla | `nomina/periodos/nuevo/page.tsx` |
| `/nomina/prestaciones` | Pantalla | `nomina/prestaciones/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `nomina/actions.ts`.

<details><summary>Archivos de apoyo (6): formularios, componentes y utilidades</summary>

- `nomina/[id]/ficha-empleado.tsx`
- `nomina/nomina-tabs.tsx`
- `nomina/nuevo/nuevo-empleado-form.tsx`
- `nomina/periodos/[id]/[detalleId]/desprendible-imprimir.tsx`
- `nomina/periodos/[id]/periodo-detalle.tsx`
- `nomina/periodos/nuevo/generar-nomina-form.tsx`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

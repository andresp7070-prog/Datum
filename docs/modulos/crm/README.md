# CRM

> Directorio de clientes, ficha de cada cliente (perfil de compra, calificación automática de 0 a 5 estrellas, historial de compras, cupones) y, solo para las empresas en modo `leads`, embudo de etapas personalizable con campos por etapa, interacciones, historial de cambios y seguimiento con Google Calendar.

**Estado:** Construido (módulo de pago). Dos modos separados: `ventas` (por defecto, sin etapas) y `leads` (con embudo). El CRM de leads se revisa después del de ventas.

**Grupo:** Vender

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

**Se apoya en:** [Apartados](../apartados/README.md), [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md), [Importación de datos (migración)](../importacion-de-datos/README.md), [Inventario](../inventario/README.md), [Landing pública y agendamiento](../landing-y-agendamiento/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** [Administrador (panel de Andrés)](../admin/README.md), [Apartados](../apartados/README.md), [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md), [Panel de control (Insights)](../panel-de-control/README.md), [Promociones y descuentos](../promociones/README.md), [Ventas](../ventas/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- En modo `ventas` NO se muestra la etapa del cliente ni las interacciones (decisión de Andrés, 2026-12-17 y 2026-12-21); por dentro `crm_contactos.etapa_id` se sigue guardando.
- `vista_perfil_cliente` y `vista_calificacion_clientes` son pesadas con muchas ventas: se reescribieron el 2026-12-22 (ver plataforma/velocidad-y-rendimiento).

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/crm` | Pantalla | `crm/page.tsx` |
| `/crm/[id]` | Pantalla | `crm/[id]/page.tsx` |
| `/crm/etapas` | Pantalla | `crm/etapas/page.tsx` |
| `/crm/nuevo` | Pantalla | `crm/nuevo/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `crm/[id]/actions.ts`, `crm/etapas/actions.ts`, `crm/nuevo/actions.ts`.

<details><summary>Archivos de apoyo (15): formularios, componentes y utilidades</summary>

- `crm/[id]/cambiar-etapa.tsx`
- `crm/[id]/campos-adicionales.tsx`
- `crm/[id]/cupones-cliente.tsx`
- `crm/[id]/detalles-lead.tsx`
- `crm/[id]/eliminar-contacto.tsx`
- `crm/[id]/nueva-interaccion-form.tsx`
- `crm/[id]/seguimiento.tsx`
- `crm/directorio-clientes.tsx`
- `crm/estrellas.tsx`
- `crm/etapas/etapas-form.tsx`
- `crm/multi-selector.tsx`
- `crm/nuevo/nuevo-cliente-form.tsx`
- `crm/prioridad.tsx`
- `crm/responsable-selector.tsx`
- `lib/historial.ts`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

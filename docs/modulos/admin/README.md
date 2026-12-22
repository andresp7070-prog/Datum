# Administrador (panel de Andrés)

> Lo que ve solo la cuenta dueña de la plataforma: Panel (estadísticas), Empresas (buscador y ficha de cada cliente con estado Activa/Desactivada), Crear cliente (crea usuario, empresa, perfil y suscripción en un paso), Editar plan, credenciales de Factus por cliente, Probar correos, y el negocio propio de Datum (CRM de leads con Kanban, panel de control interno, gastos, ingresos y deudas de Datum).

**Estado:** Construido. Solo existen las pantallas que Andrés pidió explícitamente (mientras haya menos de 5 clientes, el panel de tablas de Supabase hace de admin).

**Grupo:** Administrar la plataforma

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

**Se apoya en:** [Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md), [Correos transaccionales](../correos/README.md), [CRM](../crm/README.md), [Facturación electrónica (Factus)](../facturacion-electronica/README.md), [Inventario](../inventario/README.md), [Landing pública y agendamiento](../landing-y-agendamiento/README.md), [Panel de control (Insights)](../panel-de-control/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** [Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md), [Correos transaccionales](../correos/README.md), [Cuenta y sesión](../cuenta-y-sesion/README.md), [Facturación electrónica (Factus)](../facturacion-electronica/README.md), [Landing pública y agendamiento](../landing-y-agendamiento/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Usa la llave de servicio de Supabase (`createAdminClient()`), que se salta las reglas de seguridad: cada uso legítimo está documentado en `src/lib/supabase/admin.ts`. Nunca desde el navegador.
- `SUPER_ADMIN_USER_ID` es DISTINTO en Preview y en Producción (cada proyecto de Supabase tiene su propio `auth.users`).

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/admin` | Pantalla | `admin/page.tsx` |
| `/admin/clientes/[id]` | Pantalla | `admin/clientes/[id]/page.tsx` |
| `/admin/clientes/[id]/editar` | Pantalla | `admin/clientes/[id]/editar/page.tsx` |
| `/admin/clientes/nuevo` | Pantalla | `admin/clientes/nuevo/page.tsx` |
| `/admin/empresas` | Pantalla | `admin/empresas/page.tsx` |
| `/admin/finanzas` | Pantalla | `admin/finanzas/page.tsx` |
| `/admin/finanzas/movimientos` | Pantalla | `admin/finanzas/movimientos/page.tsx` |
| `/admin/finanzas/movimientos/nuevo` | Pantalla | `admin/finanzas/movimientos/nuevo/page.tsx` |
| `/admin/finanzas/pasivos` | Pantalla | `admin/finanzas/pasivos/page.tsx` |
| `/admin/finanzas/pasivos/nuevo` | Pantalla | `admin/finanzas/pasivos/nuevo/page.tsx` |
| `/admin/leads` | Pantalla | `admin/leads/page.tsx` |
| `/admin/leads/[id]` | Pantalla | `admin/leads/[id]/page.tsx` |
| `/admin/leads/etapas` | Pantalla | `admin/leads/etapas/page.tsx` |
| `/admin/leads/nuevo` | Pantalla | `admin/leads/nuevo/page.tsx` |
| `/admin/panel` | Pantalla | `admin/panel/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `admin/clientes/[id]/actions.ts`, `admin/clientes/[id]/editar/actions.ts`, `admin/clientes/nuevo/actions.ts`, `admin/finanzas/actions.ts`, `admin/leads/[id]/actions.ts`, `admin/leads/etapas/actions.ts`, `admin/leads/nuevo/actions.ts`.

<details><summary>Archivos de apoyo (22): formularios, componentes y utilidades</summary>

- `admin/clientes/[id]/editar/editar-cliente-form.tsx`
- `admin/clientes/[id]/estado-empresa.tsx`
- `admin/clientes/nuevo/nuevo-cliente-form.tsx`
- `admin/empresas/buscador-empresas.tsx`
- `admin/finanzas/movimientos/directorio-movimientos.tsx`
- `admin/finanzas/movimientos/nuevo/nuevo-movimiento-form.tsx`
- `admin/finanzas/pago-rapido-deuda.tsx`
- `admin/finanzas/pasivos/directorio-pasivos.tsx`
- `admin/finanzas/pasivos/nuevo/nuevo-pasivo-form.tsx`
- `admin/finanzas/selector-rango.tsx`
- `admin/leads/[id]/cambiar-etapa.tsx`
- `admin/leads/[id]/campos-adicionales.tsx`
- `admin/leads/[id]/detalles-lead.tsx`
- `admin/leads/[id]/eliminar-lead.tsx`
- `admin/leads/[id]/nueva-interaccion-form.tsx`
- `admin/leads/[id]/seguimiento.tsx`
- `admin/leads/borrar-lead-modal.tsx`
- `admin/leads/directorio-leads.tsx`
- `admin/leads/etapas/etapas-form.tsx`
- `admin/leads/nuevo/nuevo-lead-form.tsx`
- `admin/leads/valor-venta-modal.tsx`
- `admin/panel/filtro-periodo.tsx`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

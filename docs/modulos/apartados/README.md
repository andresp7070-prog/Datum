# Apartados

> Desarrollo a la medida de Manantial (tienda de ropa), no un módulo del producto: el cliente abona, la prenda se separa del inventario, tiene 30 días para completar el pago; si lo completa se convierte en venta, si no, lo abonado queda como ingreso y la prenda vuelve a estar disponible.

**Estado:** Construido. Se activa a mano con `empresas.permite_apartados`.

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

**Se apoya en:** [CRM](../crm/README.md), [Inventario](../inventario/README.md), [Puntos de venta y kiosko](../puntos-de-venta/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** [CRM](../crm/README.md), [Ventas](../ventas/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Nunca activar `inventario` en una empresa solo para que le aparezca el check de apartado: son interruptores independientes.
- El vencimiento no corre en segundo plano: se revisa cada vez que alguien abre la pantalla de Apartados.

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/ventas/apartados` | Pantalla | `ventas/apartados/page.tsx` |
| `/ventas/apartados/[id]` | Pantalla | `ventas/apartados/[id]/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `ventas/apartados/[id]/actions.ts`.

<details><summary>Archivos de apoyo (1): formularios, componentes y utilidades</summary>

- `ventas/apartados/[id]/agregar-abono-form.tsx`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

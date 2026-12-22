# Devoluciones y garantías (con cupones)

> Un solo flujo para "el cliente se arrepintió" y "el producto vino defectuoso": desde la venta se registra y se resuelve en un solo botón (reembolso, cambio de producto o cupón), el inventario vuelve si el producto está en buen estado y, si la venta tiene factura electrónica, se emite sola la nota crédito parcial. Un cupón es crédito a favor del cliente para una compra futura.

**Estado:** Construido. Vive como pestaña dentro de Ventas, no como módulo propio en `modulos_activos`. La nota crédito por devolución está en producción pero sin probar con Factus real.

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

**Se apoya en:** [CRM](../crm/README.md), [Facturación electrónica (Factus)](../facturacion-electronica/README.md), [Inventario](../inventario/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** [CRM](../crm/README.md), [Facturación electrónica (Factus)](../facturacion-electronica/README.md), [Promociones y descuentos](../promociones/README.md), [Estado de pérdidas y ganancias (P y G)](../pyg/README.md), [Ventas](../ventas/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Una venta que usó un cupón NO se reembolsa en dinero por partes (solo cupón nuevo o cambio); la excepción es una devolución total y la garantía (la ley deja elegir al cliente).
- Cada unidad de una venta se devuelve UNA sola vez (pendientes y aceptadas cuentan; las rechazadas no).
- Anular con nota crédito y devolver se excluyen entre sí.

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/ventas/devoluciones` | Pantalla | `ventas/devoluciones/page.tsx` |
| `/ventas/devoluciones/nueva` | Pantalla | `ventas/devoluciones/nueva/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `ventas/devoluciones/actions.ts`.

<details><summary>Archivos de apoyo (6): formularios, componentes y utilidades</summary>

- `ventas/devoluciones/nueva/nueva-devolucion-form.tsx`
- `ventas/devoluciones/resolver-devolucion-form.tsx`
- `lib/cupones.ts`
- `lib/devoluciones.ts`
- `lib/nota-credito-devolucion.ts`
- `lib/tope-devolucion.ts`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

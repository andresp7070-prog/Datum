# Devoluciones y garantías (con cupones) — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[CRM](../crm/README.md)**
  - la sección "Cupones" de la ficha lista los cupones del cliente.
  - la sección "Cupones" de la ficha del cliente.
  - _En el código:_ `cupones` (lee) en `crm/[id]/actions.ts`, `crm/[id]/page.tsx`; `devoluciones` (lee) en `crm/[id]/actions.ts`, `crm/[id]/page.tsx`; importa `lib/cupones.ts`.
- **[Facturación electrónica (Factus)](../facturacion-electronica/README.md)**
  - emite la nota crédito parcial al aceptar una devolución con reembolso o cupón.
  - _En el código:_ `cupones` (lee) en `lib/cupon-de-venta.ts`; importa `lib/cupones.ts`.
- **[Promociones y descuentos](../promociones/README.md)**
  - la lista "Cupones de clientes" muestra los cupones que nacen de devoluciones.
  - la lista de cupones de clientes.
  - _En el código:_ `cupones` (lee) en `promociones/page.tsx`; `devoluciones` (lee) en `promociones/page.tsx`; importa `lib/cupones.ts`.
- **[Estado de pérdidas y ganancias (P y G)](../pyg/README.md)**
  - HOY no resta nada (pendiente de decisión).
- **[Ventas](../ventas/README.md)**
  - los cupones (`cupones`) se gastan al registrar la venta.
  - el cupón se gasta en Agregar venta; el Historial marca las ventas con devoluciones.
  - _En el código:_ `cupones` (lee) en `ventas/nueva/actions.ts`; `devoluciones` (lee) en `ventas/actions.ts`, `ventas/nueva/actions.ts`, y 1 más; `devoluciones_items` (lee) en `ventas/page.tsx`; importa `lib/cupones.ts`, `lib/devoluciones.ts`.

## Este módulo se apoya en

- **[CRM](../crm/README.md)**
  - un cupón solo se puede crear si la venta tiene un cliente del CRM.
  - _En el código:_ `crm_contactos` (lee) en `lib/nota-credito-devolucion.ts`.
- **[Facturación electrónica (Factus)](../facturacion-electronica/README.md)**
  - si la venta tiene factura validada, se emite la nota crédito parcial ANTES de aceptar la devolución.
  - bloquea anular una venta con devoluciones.
  - _En el código:_ `facturas_electronicas` (lee) en `lib/nota-credito-devolucion.ts`, `ventas/devoluciones/actions.ts`, y 1 más; `integraciones_factus` (lee) en `lib/nota-credito-devolucion.ts`; `notas_credito_devoluciones` (escribe/lee) en `lib/nota-credito-devolucion.ts`, `ventas/devoluciones/actions.ts`, y 1 más; `notas_credito_electronicas` (lee) en `lib/nota-credito-devolucion.ts`; importa `lib/cupon-de-venta.ts`, `lib/factus.ts`.
- **[Inventario](../inventario/README.md)**
  - una devolución en buen estado vuelve al inventario como un lote nuevo.
  - lo devuelto en buen estado entra como lote nuevo (resolver_devolucion).
  - _En el código:_ `inventario_items` (lee) en `lib/nota-credito-devolucion.ts`, `ventas/devoluciones/actions.ts`, y 2 más.
- **[Ventas](../ventas/README.md)**
  - una devolución se registra contra una venta y puede crear un cupón.
  - se registra contra una venta y usa sus líneas y precios; una venta anulada no se puede devolver.
  - _En el código:_ `ventas` (lee) en `lib/nota-credito-devolucion.ts`, `lib/tope-devolucion.ts`, y 2 más; `ventas_items` (lee) en `lib/nota-credito-devolucion.ts`, `lib/tope-devolucion.ts`, y 2 más; importa `ventas/ventas-tabs.tsx`.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `cupones` | tabla | CRM, Facturación electrónica (Factus), Promociones y descuentos, Ventas |
| `devoluciones` | tabla | CRM, Promociones y descuentos, Ventas |
| `devoluciones_items` | tabla | Ventas |
| `registrar_devolucion` | función | — |
| `resolver_devolucion` | función | — |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `crm_contactos` | tabla | CRM | lee | `lib/nota-credito-devolucion.ts` |
| `empresas` | tabla | Plataforma | lee | `lib/nota-credito-devolucion.ts` |
| `facturas_electronicas` | tabla | Facturación electrónica (Factus) | lee | `lib/nota-credito-devolucion.ts`, `ventas/devoluciones/actions.ts`, `ventas/devoluciones/page.tsx` |
| `integraciones_factus` | tabla | Facturación electrónica (Factus) | lee | `lib/nota-credito-devolucion.ts` |
| `inventario_items` | tabla | Inventario | lee | `lib/nota-credito-devolucion.ts`, `ventas/devoluciones/actions.ts`, `ventas/devoluciones/nueva/page.tsx`, y 1 más |
| `notas_credito_devoluciones` | tabla | Facturación electrónica (Factus) | escribe/lee | `lib/nota-credito-devolucion.ts`, `ventas/devoluciones/actions.ts`, `ventas/devoluciones/page.tsx` |
| `notas_credito_electronicas` | tabla | Facturación electrónica (Factus) | lee | `lib/nota-credito-devolucion.ts` |
| `perfiles` | tabla | Plataforma | lee | `ventas/devoluciones/actions.ts` |
| `ventas` | tabla | Ventas | lee | `lib/nota-credito-devolucion.ts`, `lib/tope-devolucion.ts`, `ventas/devoluciones/actions.ts`, y 1 más |
| `ventas_items` | tabla | Ventas | lee | `lib/nota-credito-devolucion.ts`, `lib/tope-devolucion.ts`, `ventas/devoluciones/actions.ts`, y 1 más |

## Código compartido que importa

- De [Facturación electrónica (Factus)](../facturacion-electronica/README.md): `lib/cupon-de-venta.ts`, `lib/factus.ts`.
- De [Ventas](../ventas/README.md): `ventas/ventas-tabs.tsx`.
- De la plataforma (utilidades de todos): `components/campo-moneda.tsx`, `lib/empresa.ts`, `lib/fecha.ts`, `lib/formato.ts`, `lib/supabase/admin.ts`, `lib/supabase/server.ts`.

## Cuidado antes de cambiar algo aquí

- Una venta que usó un cupón NO se reembolsa en dinero por partes (solo cupón nuevo o cambio); la excepción es una devolución total y la garantía (la ley deja elegir al cliente).
- Cada unidad de una venta se devuelve UNA sola vez (pendientes y aceptadas cuentan; las rechazadas no).
- Anular con nota crédito y devolver se excluyen entre sí.

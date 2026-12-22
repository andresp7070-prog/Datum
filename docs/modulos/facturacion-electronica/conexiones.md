# Facturación electrónica (Factus) — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - carga las credenciales de Factus de cada cliente.
- **[Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md)**
  - si la venta tiene factura validada, se emite la nota crédito parcial ANTES de aceptar la devolución.
  - bloquea anular una venta con devoluciones.
  - _En el código:_ `facturas_electronicas` (lee) en `lib/nota-credito-devolucion.ts`, `ventas/devoluciones/actions.ts`, y 1 más; `integraciones_factus` (lee) en `lib/nota-credito-devolucion.ts`; `notas_credito_devoluciones` (escribe/lee) en `lib/nota-credito-devolucion.ts`, `ventas/devoluciones/actions.ts`, y 1 más; `notas_credito_electronicas` (lee) en `lib/nota-credito-devolucion.ts`; importa `lib/cupon-de-venta.ts`, `lib/factus.ts`.
- **[Ventas](../ventas/README.md)**
  - el check "Facturar electrónicamente" (solo si la empresa lo tiene activo) emite la factura DIAN después de guardar la venta.
  - el check de facturar, el botón "Anular con nota crédito", los enlaces "Ver factura" y "Verificar ante la DIAN" del Historial.
  - _En el código:_ `facturas_electronicas` (escribe/lee) en `ventas/actions.ts`, `ventas/nueva/actions.ts`, y 1 más; `integraciones_factus` (lee) en `ventas/actions.ts`, `ventas/nueva/actions.ts`; `notas_credito_electronicas` (escribe/lee) en `ventas/actions.ts`, `ventas/page.tsx`; `notas_debito_electronicas` (escribe/lee) en `ventas/actions.ts`, `ventas/page.tsx`; importa `lib/cupon-de-venta.ts`, `lib/factus.ts`.

## Este módulo se apoya en

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - Andrés carga las credenciales de Factus de cada cliente desde /admin/clientes/[id]/factus.
- **[Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md)**
  - emite la nota crédito parcial al aceptar una devolución con reembolso o cupón.
  - _En el código:_ `cupones` (lee) en `lib/cupon-de-venta.ts`; importa `lib/cupones.ts`.
- **[Ventas](../ventas/README.md)**
  - una venta facturada no se puede anular si tiene devoluciones, y viceversa.
  - factura una venta ya guardada (si Factus falla, la venta queda guardada igual).
  - _En el código:_ `ventas` (lee) en `lib/cupon-de-venta.ts`.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `facturas_electronicas` | tabla | Devoluciones y garantías (con cupones), Ventas |
| `integraciones_factus` | tabla | Devoluciones y garantías (con cupones), Ventas |
| `notas_credito_devoluciones` | tabla | Devoluciones y garantías (con cupones) |
| `notas_credito_electronicas` | tabla | Devoluciones y garantías (con cupones), Ventas |
| `notas_debito_electronicas` | tabla | Ventas |
| `proteger_responsable_iva` | función | — |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `cupones` | tabla | Devoluciones y garantías (con cupones) | lee | `lib/cupon-de-venta.ts` |
| `empresas` | tabla | Plataforma | escribe/lee | `admin/clientes/[id]/factus/actions.ts`, `admin/clientes/[id]/factus/page.tsx`, `facturacion-electronica/actions.ts` |
| `ventas` | tabla | Ventas | lee | `lib/cupon-de-venta.ts` |

## Código compartido que importa

- De [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md): `lib/cupones.ts`.
- De la plataforma (utilidades de todos): `lib/empresa.ts`, `lib/fecha.ts`, `lib/supabase/admin.ts`, `lib/supabase/server.ts`.

## Cuidado antes de cambiar algo aquí

- Las credenciales de Factus NUNCA van en este repositorio ni en variables de entorno: viven por empresa en `integraciones_factus` (solo admin; se leen con la llave de servicio).
- El sandbox de Factus es una cuenta compartida con otros desarrolladores: una factura ajena sin validar la puede bloquear.
- El total de la factura tiene que coincidir EXACTO con el que calcula Factus (IVA por línea con redondeo al par).

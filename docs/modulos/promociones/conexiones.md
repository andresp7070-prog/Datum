# Promociones y descuentos — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Panel de control (Insights)](../panel-de-control/README.md)**
  - tarjeta «Promociones: con y sin promoción» (función `panel_promociones()`): repite en SQL a qué productos aplica una promoción y cómo Agregar venta marca las líneas.
  - la tarjeta «Promociones: con y sin promoción» (función `panel_promociones()`, sobre `promociones`, `promocion_items`, `ventas`, `ventas_items` e `inventario_items`).
- **[Resumen](../resumen/README.md)**
  - promociones vigentes y cuántas ventas generó cada una (`vista_efectividad_promociones`).
  - tarjeta de promociones activas.
  - _En el código:_ `promociones` (lee) en `resumen/page.tsx`; `vista_efectividad_promociones` (lee) en `resumen/page.tsx`.
- **[Ventas](../ventas/README.md)**
  - promociones vigentes que se aplican como descuento en cada línea; el Historial de ventas muestra qué promoción usó cada venta (etiqueta «Promo: nombre · tipo» y columna «Promoción» del CSV: lee `ventas_items.promocion_id` y `promociones`, con `src/lib/promociones.ts`).
  - Agregar venta ofrece las promociones vigentes (solo si la empresa tiene Inventario); el Historial de ventas y su CSV nombran la promoción de cada venta (nombre y tipo).
  - _En el código:_ `progreso_fidelidad` (llama) en `ventas/nueva/actions.ts`; `promocion_items` (lee) en `ventas/nueva/page.tsx`; `promociones` (lee) en `ventas/exportar/route.ts`, `ventas/nueva/page.tsx`, y 1 más; importa `lib/promociones.ts`.

## Este módulo se apoya en

- **[CRM](../crm/README.md)**
  - las promociones de fidelidad cuentan las compras de cada cliente.
  - _En el código:_ `crm_contactos` (lee) en `promociones/page.tsx`.
- **[Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md)**
  - la lista "Cupones de clientes" muestra los cupones que nacen de devoluciones.
  - la lista de cupones de clientes.
  - _En el código:_ `cupones` (lee) en `promociones/page.tsx`; `devoluciones` (lee) en `promociones/page.tsx`; importa `lib/cupones.ts`.
- **[Inventario](../inventario/README.md)**
  - las promociones aplican a productos o categorías del catálogo.
  - _En el código:_ `inventario_items` (lee) en `promociones/[id]/page.tsx`, `promociones/nueva/page.tsx`.
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - _En el código:_ importa `lib/puntos.ts`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Ventas](../ventas/README.md)**
  - el desempeño se calcula con `ventas_items.promocion_id` y `descuento_aplicado`; el CSV de la lista trae esas mismas cifras por promoción.
  - _En el código:_ `ventas` (lee) en `promociones/page.tsx`.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `progreso_fidelidad` | función | Ventas |
| `promocion_items` | tabla | Ventas |
| `promociones` | tabla | Resumen, Ventas |
| `vista_efectividad_promociones` | vista | Resumen |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `crm_contactos` | tabla | CRM | lee | `promociones/page.tsx` |
| `cupones` | tabla | Devoluciones y garantías (con cupones) | lee | `promociones/page.tsx` |
| `devoluciones` | tabla | Devoluciones y garantías (con cupones) | lee | `promociones/page.tsx` |
| `inventario_items` | tabla | Inventario | lee | `promociones/[id]/page.tsx`, `promociones/nueva/page.tsx` |
| `perfiles` | tabla | Plataforma | lee | `promociones/actions.ts` |
| `ventas` | tabla | Ventas | lee | `promociones/page.tsx` |

## Código compartido que importa

- De [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md): `lib/cupones.ts`.
- De [Puntos de venta y kiosko](../puntos-de-venta/README.md): `lib/puntos.ts`.
- De la plataforma (utilidades de todos): `components/campo-moneda.tsx`, `components/descargar-csv.tsx`, `lib/csv.ts`, `lib/empresa.ts`, `lib/fecha.ts`, `lib/formato.ts`, `lib/supabase/server.ts`, `lib/texto.ts`.

## Cuidado antes de cambiar algo aquí

- Hoy ninguna pantalla crea cupones que no sean de devolución (los de iniciativa se crearían aquí; la regla de uso ya existe en la base de datos).
- Si cambias a qué productos aplica una promoción (productos, categoría, todo el catálogo, fidelidad) o cómo Agregar venta marca las líneas con la promoción (`promocion_id`; precio 0 en las unidades regaladas), revisa también la tarjeta de promociones del Panel de control (`panel_promociones()` en `schema.sql`): repite esas reglas en SQL.
- El Historial de ventas y su CSV nombran la promoción de cada venta con `src/lib/promociones.ts` (`etiquetaTipoPromocion`, `descripcionDePromocion()`, `promocionesUsadasEnLaVenta()`): si agregas un tipo de promoción o cambias qué guarda una línea de venta, revisa ese archivo.
- El CSV de la lista de Promociones trae las cifras de `vista_efectividad_promociones`, las mismas de la ficha (y el Resumen lee `ventas_con_este_descuento` de la misma vista): si cambias esa vista, cambian las tres pantallas. Ninguna de las seis cifras cuenta las ventas anuladas; cualquier cifra nueva debe seguir esa regla. Recuerda que `create or replace view` borra `security_invoker`: hay que volver a ponerlo.

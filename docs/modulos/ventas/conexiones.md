# Ventas — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - _En el código:_ `ventas` (lee) en `admin/page.tsx`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Apartados](../apartados/README.md)**
  - al resolverse crea una venta real.
  - _En el código:_ importa `ventas/ventas-tabs.tsx`.
- **[CRM](../crm/README.md)**
  - el perfil de compra y la calificación de cada cliente se calculan con sus ventas.
  - historial de compras, perfil de compra y calificación salen de `ventas` y `ventas_items`.
  - _En el código:_ `ventas` (lee) en `crm/[id]/actions.ts`, `crm/[id]/page.tsx`; `vista_resumen_ventas` (lee) en `crm/[id]/page.tsx`.
- **[Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md)**
  - una devolución se registra contra una venta y puede crear un cupón.
  - se registra contra una venta y usa sus líneas y precios; una venta anulada no se puede devolver.
  - _En el código:_ `ventas` (lee) en `lib/nota-credito-devolucion.ts`, `lib/tope-devolucion.ts`, y 2 más; `ventas_items` (lee) en `lib/nota-credito-devolucion.ts`, `lib/tope-devolucion.ts`, y 2 más; importa `ventas/ventas-tabs.tsx`.
- **[Facturación electrónica (Factus)](../facturacion-electronica/README.md)**
  - una venta facturada no se puede anular si tiene devoluciones, y viceversa.
  - factura una venta ya guardada (si Factus falla, la venta queda guardada igual).
  - _En el código:_ `ventas` (lee) en `lib/cupon-de-venta.ts`.
- **[Importación de datos (migración)](../importacion-de-datos/README.md)**
  - crea ventas con `importada = true` (etiqueta "Venta importada" en el Historial).
  - _En el código:_ importa `ventas/ventas-tabs.tsx`.
- **[Inventario](../inventario/README.md)**
  - cada línea de un producto baja el stock (FIFO por lotes); deshacer o anular una venta lo devuelve.
  - la velocidad de venta (`vista_velocidad_ventas`) alimenta las proyecciones y el aviso de "por agotarse".
  - _En el código:_ `ventas` (lee) en `inventario/[id]/page.tsx`; `ventas_items` (lee) en `inventario/[id]/page.tsx`; `vista_velocidad_ventas` (lee) en `inventario/page.tsx`, `inventario/proyecciones/page.tsx`.
- **[Panel de control (Insights)](../panel-de-control/README.md)**
  - casi todas las gráficas salen de ventas y sus líneas.
  - vistas de ventas por día, resumen de ventas y utilidad por producto y categoría (sin filtros), y las funciones `panel_ventas()` (con filtros), `panel_ventas_por_hora()` y `panel_resumen_ventas()`, que suman `ventas`, `ventas_items` y `vista_resumen_ventas` en la base de datos.
  - _En el código:_ `vista_ventas_por_dia` (lee) en `insights/datos-panel.ts`.
- **[Promociones y descuentos](../promociones/README.md)**
  - el desempeño se calcula con `ventas_items.promocion_id` y `descuento_aplicado`; el CSV de la lista trae esas mismas cifras por promoción.
  - _En el código:_ `ventas` (lee) en `promociones/page.tsx`.
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - el kiosko guarda sus pedidos con `registrar_venta()`, igual que Agregar venta.
  - _En el código:_ `registrar_venta` (llama) en `pedir/[puntoId]/actions.ts`.
- **[Estado de pérdidas y ganancias (P y G)](../pyg/README.md)**
  - `ventas.monto` es el ingreso y `ventas_items.costo_unitario` el costo de ventas — todo el Estado de P y G sale de acá.
  - ingresos (`ventas.monto`) y costo de ventas (líneas con su costo congelado).
  - _En el código:_ `ventas` (lee) en `pyg/page.tsx`; `ventas_items` (lee) en `pyg/page.tsx`.
- **[Resumen](../resumen/README.md)**
  - ventas de hoy, del mes y promedio diario (función resumen_ventas sobre `ventas`).
  - ventas de hoy y del mes.
  - _En el código:_ `vista_velocidad_ventas` (lee) en `resumen/page.tsx`.

## Este módulo se apoya en

- **[Apartados](../apartados/README.md)**
  - mientras está activo NO aparece en ningún reporte de ventas ni en P y G (criterio de caja).
  - _En el código:_ `registrar_apartado` (llama) en `ventas/nueva/actions.ts`.
- **[CRM](../crm/README.md)**
  - busca al cliente o lo crea, y lo pasa a la etapa de cierre; los cupones del cliente salen de su ficha.
  - Agregar venta busca clientes aquí y crea el contacto si no existe.
  - _En el código:_ `crm_contactos` (escribe/lee) en `ventas/actions.ts`, `ventas/nueva/actions.ts`, y 1 más.
- **[Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md)**
  - los cupones (`cupones`) se gastan al registrar la venta.
  - el cupón se gasta en Agregar venta; el Historial marca las ventas con devoluciones.
  - _En el código:_ `cupones` (lee) en `ventas/nueva/actions.ts`; `devoluciones` (lee) en `ventas/actions.ts`, `ventas/nueva/actions.ts`, y 1 más; `devoluciones_items` (lee) en `ventas/page.tsx`; importa `lib/cupones.ts`, `lib/devoluciones.ts`.
- **[Facturación electrónica (Factus)](../facturacion-electronica/README.md)**
  - el check "Facturar electrónicamente" (solo si la empresa lo tiene activo) emite la factura DIAN después de guardar la venta.
  - el check de facturar, el botón "Anular con nota crédito", los enlaces "Ver factura" y "Verificar ante la DIAN" del Historial.
  - _En el código:_ `facturas_electronicas` (escribe/lee) en `ventas/actions.ts`, `ventas/nueva/actions.ts`, y 1 más; `integraciones_factus` (lee) en `ventas/actions.ts`, `ventas/nueva/actions.ts`; `notas_credito_electronicas` (escribe/lee) en `ventas/actions.ts`, `ventas/page.tsx`; `notas_debito_electronicas` (escribe/lee) en `ventas/actions.ts`, `ventas/page.tsx`; importa `lib/cupon-de-venta.ts`, `lib/factus.ts`.
- **[Inventario](../inventario/README.md)**
  - el catálogo (`inventario_items`), el precio sugerido y el descuento de stock al guardar (trigger descontar_inventario).
  - Agregar venta valida y descuenta stock; sin el módulo Inventario se vende escribiendo el producto a mano.
  - _En el código:_ `inventario_items` (lee) en `ventas/actions.ts`, `ventas/exportar/route.ts`, y 4 más; importa `lib/inventario.ts`, `lib/unidades.ts`.
- **[Promociones y descuentos](../promociones/README.md)**
  - promociones vigentes que se aplican como descuento en cada línea; el Historial de ventas muestra qué promoción usó cada venta (etiqueta «Promo: nombre · tipo» y columna «Promoción» del CSV: lee `ventas_items.promocion_id` y `promociones`, con `src/lib/promociones.ts`).
  - Agregar venta ofrece las promociones vigentes (solo si la empresa tiene Inventario); el Historial de ventas y su CSV nombran la promoción de cada venta (nombre y tipo).
  - _En el código:_ `progreso_fidelidad` (llama) en `ventas/nueva/actions.ts`; `promocion_items` (lee) en `ventas/nueva/page.tsx`; `promociones` (lee) en `ventas/exportar/route.ts`, `ventas/nueva/page.tsx`, y 1 más; importa `lib/promociones.ts`.
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - las ventas guardan `punto_venta_id` y el Historial se filtra por el punto elegido en la barra lateral.
  - _En el código:_ importa `lib/puntos.ts`.
- **[Estado de pérdidas y ganancias (P y G)](../pyg/README.md)**
  - _En el código:_ `vista_estado_resultados` (lee) en `ventas/proyecciones/page.tsx`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `anular_venta` | función | — |
| `asignar_numero_venta` | función | — |
| `deshacer_venta` | función | — |
| `incrementar_monto_venta` | función | — |
| `registrar_venta` | función | Puntos de venta y kiosko |
| `total_vendido_periodo` | función | — |
| `ventas` | tabla | Administrador (panel de Andrés), CRM, Devoluciones y garantías (con cupones), Estado de pérdidas y ganancias (P y G), Facturación electrónica (Factus), Inventario, Promociones y descuentos |
| `ventas_items` | tabla | Devoluciones y garantías (con cupones), Estado de pérdidas y ganancias (P y G), Inventario |
| `vista_resumen_ventas` | vista | CRM |
| `vista_velocidad_ventas` | vista | Inventario, Resumen |
| `vista_ventas_por_dia` | vista | Panel de control (Insights) |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `crm_contactos` | tabla | CRM | escribe/lee | `ventas/actions.ts`, `ventas/nueva/actions.ts`, `ventas/nueva/page.tsx` |
| `cupones` | tabla | Devoluciones y garantías (con cupones) | lee | `ventas/nueva/actions.ts` |
| `devoluciones` | tabla | Devoluciones y garantías (con cupones) | lee | `ventas/actions.ts`, `ventas/nueva/actions.ts`, `ventas/page.tsx` |
| `devoluciones_items` | tabla | Devoluciones y garantías (con cupones) | lee | `ventas/page.tsx` |
| `empresas` | tabla | Plataforma | lee | `ventas/actions.ts`, `ventas/exportar/route.ts`, `ventas/nueva/actions.ts`, y 1 más |
| `facturas_electronicas` | tabla | Facturación electrónica (Factus) | escribe/lee | `ventas/actions.ts`, `ventas/nueva/actions.ts`, `ventas/page.tsx` |
| `integraciones_factus` | tabla | Facturación electrónica (Factus) | lee | `ventas/actions.ts`, `ventas/nueva/actions.ts` |
| `inventario_items` | tabla | Inventario | lee | `ventas/actions.ts`, `ventas/exportar/route.ts`, `ventas/nueva/actions.ts`, y 3 más |
| `notas_credito_electronicas` | tabla | Facturación electrónica (Factus) | escribe/lee | `ventas/actions.ts`, `ventas/page.tsx` |
| `notas_debito_electronicas` | tabla | Facturación electrónica (Factus) | escribe/lee | `ventas/actions.ts`, `ventas/page.tsx` |
| `perfiles` | tabla | Plataforma | lee | `ventas/actions.ts`, `ventas/exportar/route.ts`, `ventas/nueva/actions.ts` |
| `progreso_fidelidad` | función | Promociones y descuentos | llama | `ventas/nueva/actions.ts` |
| `promocion_items` | tabla | Promociones y descuentos | lee | `ventas/nueva/page.tsx` |
| `promociones` | tabla | Promociones y descuentos | lee | `ventas/exportar/route.ts`, `ventas/nueva/page.tsx`, `ventas/page.tsx` |
| `registrar_apartado` | función | Apartados | llama | `ventas/nueva/actions.ts` |
| `vista_estado_resultados` | vista | Estado de pérdidas y ganancias (P y G) | lee | `ventas/proyecciones/page.tsx` |

## Código compartido que importa

- De [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md): `lib/cupones.ts`, `lib/devoluciones.ts`.
- De [Facturación electrónica (Factus)](../facturacion-electronica/README.md): `lib/cupon-de-venta.ts`, `lib/factus.ts`.
- De [Inventario](../inventario/README.md): `lib/inventario.ts`, `lib/unidades.ts`.
- De [Promociones y descuentos](../promociones/README.md): `lib/promociones.ts`.
- De [Puntos de venta y kiosko](../puntos-de-venta/README.md): `lib/puntos.ts`.
- De la plataforma (utilidades de todos): `components/campo-moneda.tsx`, `lib/csv.ts`, `lib/empresa.ts`, `lib/fecha.ts`, `lib/formato.ts`, `lib/leer-todas.ts`, `lib/supabase/admin.ts`, `lib/supabase/server.ts`, `lib/texto.ts`.

## Cuidado antes de cambiar algo aquí

- `registrar_venta()` es UNA operación: nunca reemplazarla por varias llamadas desde la pantalla (si algo falla, no debe quedar información a medias).
- Si cambia la forma de `ventas` o `ventas_items`, revisar las 13 vistas, las funciones que suman en la base de datos (`resumen_ventas()`, `utilidad_neta_mes()`, `total_vendido_periodo()` y las cinco `panel_*` del Panel de control), el importador histórico, apartados (crea ventas al resolverse) y la factura electrónica (recalcula los ítems con el mismo IVA).
- Toda consulta que pueda traer más de 1.000 filas debe paginarse o sumarse en SQL (ver plataforma/base-de-datos-y-seguridad).
- La regla «una venta anulada no cuenta en las cifras» vive en varios lugares que se cambian juntos: la tarjeta «Vendido hoy» (consulta liviana de `/ventas/page.tsx`), la función `total_vendido_periodo()` (tarjeta «Vendido en el período»), `resumen_ventas()` / `utilidad_neta_mes()` (Resumen) y `panel_ventas()`, `panel_ventas_por_hora()` y `panel_clientes()` (Panel de control; `panel_resumen_ventas()` la hereda de `vista_resumen_ventas`).

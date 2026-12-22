# Resumen — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

_Ninguno detectado ni declarado._

## Este módulo se apoya en

- **[Cuenta y sesión](../cuenta-y-sesion/README.md)**
  - usa el perfil compartido (getPerfilActual): nombre y logo de la empresa, módulos activos, punto de venta elegido.
  - TODAS las pantallas comparten el perfil (getPerfilActual): una columna nueva de la empresa se agrega ahí, en `leerPerfil()`.
- **[Inventario](../inventario/README.md)**
  - productos agotados o por agotarse, cruzando `inventario_items` con `vista_velocidad_ventas`.
  - tarjeta "Inventario por agotarse".
  - _En el código:_ `inventario_items` (lee) en `resumen/page.tsx`; importa `lib/fotos.ts`, `lib/inventario.ts`.
- **[Promociones y descuentos](../promociones/README.md)**
  - promociones vigentes y cuántas ventas generó cada una (`vista_efectividad_promociones`).
  - tarjeta de promociones activas.
  - _En el código:_ `promociones` (lee) en `resumen/page.tsx`; `vista_efectividad_promociones` (lee) en `resumen/page.tsx`.
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - las cifras del Resumen se filtran por el punto elegido.
  - _En el código:_ importa `lib/puntos.ts`.
- **[Estado de pérdidas y ganancias (P y G)](../pyg/README.md)**
  - utilidad neta del mes (función utilidad_neta_mes) y las deudas (`pasivos`).
  - utilidad neta del mes y deudas por vencer.
  - _En el código:_ `pasivos` (lee) en `resumen/page.tsx`; `vista_estado_resultados` (lee) en `resumen/page.tsx`.
- **[Ventas](../ventas/README.md)**
  - ventas de hoy, del mes y promedio diario (función resumen_ventas sobre `ventas`).
  - ventas de hoy y del mes.
  - _En el código:_ `ventas` (lee) en `resumen/page.tsx`; `vista_velocidad_ventas` (lee) en `resumen/page.tsx`.

## Tablas, vistas y funciones

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `empresas` | tabla | Plataforma | escribe/lee | `resumen/actions.ts`, `resumen/page.tsx` |
| `inventario_items` | tabla | Inventario | lee | `resumen/page.tsx` |
| `pasivos` | tabla | Estado de pérdidas y ganancias (P y G) | lee | `resumen/page.tsx` |
| `perfiles` | tabla | Plataforma | lee | `resumen/actions.ts` |
| `promociones` | tabla | Promociones y descuentos | lee | `resumen/page.tsx` |
| `ventas` | tabla | Ventas | lee | `resumen/page.tsx` |
| `vista_efectividad_promociones` | vista | Promociones y descuentos | lee | `resumen/page.tsx` |
| `vista_estado_resultados` | vista | Estado de pérdidas y ganancias (P y G) | lee | `resumen/page.tsx` |
| `vista_velocidad_ventas` | vista | Ventas | lee | `resumen/page.tsx` |

## Código compartido que importa

- De [Inventario](../inventario/README.md): `lib/fotos.ts`, `lib/inventario.ts`.
- De [Puntos de venta y kiosko](../puntos-de-venta/README.md): `lib/puntos.ts`.
- De la plataforma (utilidades de todos): `lib/empresa.ts`, `lib/fecha.ts`, `lib/formato.ts`, `lib/supabase/server.ts`, `lib/texto.ts`.

## Cuidado antes de cambiar algo aquí

- Si cambia cómo se guarda `ventas.monto`, `ventas.anulada` o la fecha de una venta, cambian las cifras de esta pantalla (y las de Ventas, P y G y Panel de control).
- No volver a bajar todas las ventas a la pantalla para sumarlas: Supabase corta en 1.000 filas sin avisar (ya pasó: mostraba cifras de un pedazo de las ventas).

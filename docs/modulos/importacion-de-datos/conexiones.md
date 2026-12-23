# Importación de datos (migración) — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[CRM](../crm/README.md)**
  - con teléfono, busca o crea el cliente y lo pasa a la etapa de cierre.

## Este módulo se apoya en

- **[Inventario](../inventario/README.md)**
  - las ventas importadas se ligan por nombre a los productos del catálogo (si no coinciden se guardan con el nombre escrito a mano); la carga de inventario crea los productos que falten y conecta las recetas.
  - _En el código:_ `inventario_items` (lee) en `inventario/importar/importar-todo.tsx`, `ventas/importar/page.tsx`; importa `inventario/inventario-tabs.tsx`, `lib/ejemplos-negocio.ts`, `lib/unidades.ts`.
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - _En el código:_ importa `lib/puntos.ts`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Ventas](../ventas/README.md)**
  - crea ventas con `importada = true` (etiqueta "Venta importada" en el Historial).
  - _En el código:_ importa `ventas/ventas-tabs.tsx`.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `cargar_inventario_inicial` | función | — |
| `cargar_recetas_iniciales` | función | — |
| `importar_ventas_historicas` | función | — |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `inventario_items` | tabla | Inventario | lee | `inventario/importar/importar-todo.tsx`, `ventas/importar/page.tsx` |
| `perfiles` | tabla | Plataforma | lee | `inventario/importar/actions.ts`, `ventas/importar/actions.ts` |

## Código compartido que importa

- De [Inventario](../inventario/README.md): `inventario/inventario-tabs.tsx`, `lib/ejemplos-negocio.ts`, `lib/unidades.ts`.
- De [Puntos de venta y kiosko](../puntos-de-venta/README.md): `lib/puntos.ts`.
- De [Ventas](../ventas/README.md): `ventas/ventas-tabs.tsx`.
- De la plataforma (utilidades de todos): `components/descargar-csv.tsx`, `lib/csv.ts`, `lib/empresa.ts`, `lib/leer-todas.ts`, `lib/sku-servidor.ts`, `lib/supabase/client.ts`, `lib/supabase/server.ts`, `lib/texto.ts`.

## Cuidado antes de cambiar algo aquí

- Las ventas históricas NO descuentan inventario (ya ocurrieron en el sistema anterior): se desactiva el trigger mientras corre.
- `cargar_inventario_inicial()` no inserta `sku`: el SKU lo asigna la pantalla después de cargar (`inventario/importar/actions.ts`). Si esa función se usa desde otro lugar, hay que asignar el SKU igual (`asignarSkuFaltantes()` en `src/lib/sku-servidor.ts`).
- Importar inventario es UNA sola pantalla (`inventario/importar/importar-todo.tsx`): productos y recetas se revisan juntos y se cargan con un solo botón. Su lógica sin pantalla (leer los Sí/No, validar, convertir `medida`, revisión cruzada) vive en `src/lib/importar-inventario.ts`. Las dos funciones SQL que guardan (`cargar_inventario_inicial()` y `cargar_recetas_iniciales()`) no cambiaron: si cambian sus parámetros, ajustar `inventario/importar/actions.ts` y esa lógica. `es_receta` no se guarda (solo sirve para revisar), y los archivos con solo `es_insumo` (los de antes) tienen que seguir funcionando. Si los productos se guardan y las recetas fallan, el archivo de productos se quita de la pantalla para que reintentar no vuelva a sumar el stock.

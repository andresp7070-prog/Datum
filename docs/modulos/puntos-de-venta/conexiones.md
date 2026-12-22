# Puntos de venta y kiosko — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Apartados](../apartados/README.md)**
  - un apartado guarda el punto donde se hizo.
- **[Importación de datos (migración)](../importacion-de-datos/README.md)**
  - _En el código:_ importa `lib/puntos.ts`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Inventario](../inventario/README.md)**
  - el stock y los lotes se llevan por punto (`inventario_items.punto_venta_id`).
  - _En el código:_ importa `lib/puntos.ts`.
- **[Panel de control (Insights)](../panel-de-control/README.md)**
  - las gráficas respetan el punto elegido.
  - _En el código:_ importa `lib/puntos.ts`.
- **[Promociones y descuentos](../promociones/README.md)**
  - _En el código:_ importa `lib/puntos.ts`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Estado de pérdidas y ganancias (P y G)](../pyg/README.md)**
  - `finanzas_movimientos` y `vista_estado_resultados` agrupan también por punto.
  - _En el código:_ importa `lib/puntos.ts`.
- **[Resumen](../resumen/README.md)**
  - las cifras del Resumen se filtran por el punto elegido.
  - _En el código:_ importa `lib/puntos.ts`.
- **[Ventas](../ventas/README.md)**
  - las ventas guardan `punto_venta_id` y el Historial se filtra por el punto elegido en la barra lateral.
  - _En el código:_ importa `lib/puntos.ts`.

## Este módulo se apoya en

- **[Cuenta y sesión](../cuenta-y-sesion/README.md)**
  - el perfil de cada persona (`perfiles.punto_venta_id`) decide si es una cuenta general o limitada a un punto; el layout de la plataforma redirige a las cuentas limitadas al kiosko.
  - _En el código:_ importa `components/signout-button.tsx`.
- **[Inventario](../inventario/README.md)**
  - _En el código:_ `inventario_items` (lee) en `pedir/[puntoId]/page.tsx`; importa `lib/fotos.ts`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._
- **[Ventas](../ventas/README.md)**
  - el kiosko guarda sus pedidos con `registrar_venta()`, igual que Agregar venta.
  - _En el código:_ `registrar_venta` (llama) en `pedir/[puntoId]/actions.ts`.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `puntos_venta` | tabla | — |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `inventario_items` | tabla | Inventario | lee | `pedir/[puntoId]/page.tsx` |
| `perfiles` | tabla | Plataforma | lee | `pedir/[puntoId]/actions.ts`, `pedir/[puntoId]/page.tsx` |
| `registrar_venta` | función | Ventas | llama | `pedir/[puntoId]/actions.ts` |

## Código compartido que importa

- De [Cuenta y sesión](../cuenta-y-sesion/README.md): `components/signout-button.tsx`.
- De [Inventario](../inventario/README.md): `lib/fotos.ts`.
- De la plataforma (utilidades de todos): `lib/empresa.ts`, `lib/supabase/server.ts`.

## Cuidado antes de cambiar algo aquí

- Una empresa sin puntos de venta (el caso normal) debe seguir funcionando igual: en las consultas el punto se compara con `is not distinct from`, no con `=`, para que null y null coincidan.
- Una cuenta limitada a un punto ni siquiera llega a las pantallas de `(app)`: el layout la manda a `/pedir/[puntoId]`. Cualquier pantalla nueva debe suponer que esa cuenta no la verá.
- El kiosko exige sesión: la tablet queda con la sesión abierta todo el día (no hay un modo anónimo).

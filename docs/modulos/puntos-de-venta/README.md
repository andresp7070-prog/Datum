# Puntos de venta y kiosko

> Una empresa puede tener varios puntos de venta (locales). Una cuenta general los ve todos combinados o elige uno con el selector de la barra lateral; una cuenta limitada a un solo punto no entra a la plataforma normal sino a la pantalla de autopedido (kiosko) de ese punto, pensada para quedar fija en una tablet.

**Estado:** Construido, sin sección propia en las reglas históricas. El kiosko (`/pedir/[puntoId]`) es a la medida de un cliente puntual, no un módulo estándar del producto.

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

**Se apoya en:** [Cuenta y sesión](../cuenta-y-sesion/README.md), [Inventario](../inventario/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** [Apartados](../apartados/README.md), [Importación de datos (migración)](../importacion-de-datos/README.md), [Inventario](../inventario/README.md), [Panel de control (Insights)](../panel-de-control/README.md), [Promociones y descuentos](../promociones/README.md), [Estado de pérdidas y ganancias (P y G)](../pyg/README.md), [Resumen](../resumen/README.md), [Ventas](../ventas/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Una empresa sin puntos de venta (el caso normal) debe seguir funcionando igual: en las consultas el punto se compara con `is not distinct from`, no con `=`, para que null y null coincidan.
- Una cuenta limitada a un punto ni siquiera llega a las pantallas de `(app)`: el layout la manda a `/pedir/[puntoId]`. Cualquier pantalla nueva debe suponer que esa cuenta no la verá.
- El kiosko exige sesión: la tablet queda con la sesión abierta todo el día (no hay un modo anónimo).

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/pedir/[puntoId]` | Pantalla | `pedir/[puntoId]/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `lib/puntos-actions.ts`, `pedir/[puntoId]/actions.ts`.

<details><summary>Archivos de apoyo (3): formularios, componentes y utilidades</summary>

- `punto-selector.tsx`
- `pedir/[puntoId]/kiosko.tsx`
- `lib/puntos.ts`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

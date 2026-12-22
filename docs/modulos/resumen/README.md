# Resumen

> La primera pantalla al entrar: una foto rápida del negocio HOY — ventas de hoy y del mes (con la comparación contra el promedio de los días anteriores), utilidad neta del mes, deudas por vencer, inventario por agotarse y promociones activas. Cada tarjeta solo aparece si la empresa tiene ese módulo activo.

**Estado:** Construido. Las cifras de ventas y la utilidad del mes las suman dos funciones de la base de datos (resumen_ventas, utilidad_neta_mes) — pendiente de correr el SQL en las dos bases (ver pendientes de plataforma).

**Grupo:** Medir y decidir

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

**Se apoya en:** [Cuenta y sesión](../cuenta-y-sesion/README.md), [Inventario](../inventario/README.md), [Promociones y descuentos](../promociones/README.md), [Puntos de venta y kiosko](../puntos-de-venta/README.md), [Estado de pérdidas y ganancias (P y G)](../pyg/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** ningún otro módulo.

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Si cambia cómo se guarda `ventas.monto`, `ventas.anulada` o la fecha de una venta, cambian las cifras de esta pantalla (y las de Ventas, P y G y Panel de control).
- No volver a bajar todas las ventas a la pantalla para sumarlas: Supabase corta en 1.000 filas sin avisar (ya pasó: mostraba cifras de un pedazo de las ventas).

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/resumen` | Pantalla | `resumen/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `resumen/actions.ts`.

<details><summary>Archivos de apoyo (1): formularios, componentes y utilidades</summary>

- `resumen/logo-empresa.tsx`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

# Importación de datos (migración)

> Para una empresa que viene de otra herramienta: importar ventas históricas (CSV con plantilla, con vista previa antes de confirmar), cargar el inventario inicial y sus recetas en dos pasos. Basado en plantillas, no en detección automática de columnas. Importar clientes aparte existe como función pero nunca tuvo pantalla.

**Estado:** Construido (ventas, inventario y recetas). Sin pantalla: `importar_clientes()`.

**Grupo:** Administrar la plataforma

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

**Se apoya en:** [Inventario](../inventario/README.md), [Puntos de venta y kiosko](../puntos-de-venta/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** [CRM](../crm/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Las ventas históricas NO descuentan inventario (ya ocurrieron en el sistema anterior): se desactiva el trigger mientras corre.
- `cargar_inventario_inicial()` no inserta `sku`: el SKU lo asigna la pantalla después de cargar (`inventario/importar/actions.ts`). Si esa función se usa desde otro lugar, hay que asignar el SKU igual (`asignarSkuFaltantes()` en `src/lib/sku-servidor.ts`).

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/inventario/importar` | Pantalla | `inventario/importar/page.tsx` |
| `/ventas/importar` | Pantalla | `ventas/importar/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `inventario/importar/actions.ts`, `ventas/importar/actions.ts`.

<details><summary>Archivos de apoyo (3): formularios, componentes y utilidades</summary>

- `inventario/importar/importar-form.tsx`
- `inventario/importar/importar-recetas-form.tsx`
- `ventas/importar/importar-ventas-form.tsx`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

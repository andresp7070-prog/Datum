# Panel de control (Insights)

> Cuadrícula de gráficas por módulo activo (Ventas, Inventario, CRM, Nómina) con filtros que se suman haciendo clic (período, día de la semana, producto, categoría, hora) y comparación automática contra el período anterior. Es análisis a fondo; el Resumen es la foto rápida.

**Estado:** Construido. El motor de anomalías se quitó (tres intentos fallidos; no reconstruir sin que Andrés lo pida).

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

**Se apoya en:** [CRM](../crm/README.md), [Inventario](../inventario/README.md), [Nómina](../nomina/README.md), [Puntos de venta y kiosko](../puntos-de-venta/README.md), [Estado de pérdidas y ganancias (P y G)](../pyg/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** [Administrador (panel de Andrés)](../admin/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Con cualquier filtro activo recalcula todo desde `ventas_items` en crudo (sin pasar por las vistas) y esa lectura se corta a 1.000 filas — pendiente de pasar a SQL (ver plataforma/pendientes).
- Una nota débito sube `ventas.monto` pero no aparece desglosada por producto, día u hora.
- El selector de período del Panel (`insights/filtro-fecha.tsx`) solo ofrece Este mes, Mes anterior, Este año y Personalizado, pero la página y `lib/periodos.ts` siguen entendiendo `todo`, `7d`, `15d` y `30d`: `/admin/panel` los usa con su propio selector (`filtro-periodo.tsx`), así que no se borran de la librería. Las barras con enlace de `graficos.tsx` llevan una zona de clic invisible (columna completa); si se agrega un gráfico nuevo con enlaces, tiene que llevarla también, o solo responderá el clic justo sobre las letras.

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/insights` | Pantalla | `insights/page.tsx` |

<details><summary>Archivos de apoyo (5): formularios, componentes y utilidades</summary>

- `insights/filtro-fecha.tsx`
- `insights/graficos.tsx`
- `insights/seccion-crm-ventas.tsx`
- `insights/seccion-nomina.tsx`
- `insights/variacion.tsx`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

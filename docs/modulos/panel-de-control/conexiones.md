# Panel de control (Insights) — conexiones con otros módulos

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, revisa los módulos de la primera lista y confirma que siguen funcionando igual.

## Si cambias algo aquí, revisa también

- **[Administrador (panel de Andrés)](../admin/README.md)**
  - _En el código:_ importa `insights/graficos.tsx`, `insights/variacion.tsx`.
  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._

## Este módulo se apoya en

- **[CRM](../crm/README.md)**
  - la sección de CRM (clientes nuevos vs. recurrentes, promedio por cliente) lee `vista_perfil_cliente` y las ventas por cliente.
  - clientes nuevos vs. recurrentes (`vista_perfil_cliente`).
  - _En el código:_ `vista_perfil_cliente` (lee) en `insights/seccion-crm-ventas.tsx`.
- **[Inventario](../inventario/README.md)**
  - categorías y productos con más ventas, margen por producto.
  - _En el código:_ `inventario_items` (lee) en `insights/page.tsx`.
- **[Nómina](../nomina/README.md)**
  - sección de nómina (gasto en sueldos, aportes, prestaciones).
  - gasto en sueldos, aportes y prestaciones de los períodos pagados.
  - _En el código:_ `empleados` (lee) en `insights/seccion-nomina.tsx`; `nomina_detalles` (lee) en `insights/seccion-nomina.tsx`; `nomina_periodos` (lee) en `insights/seccion-nomina.tsx`.
- **[Puntos de venta y kiosko](../puntos-de-venta/README.md)**
  - las gráficas respetan el punto elegido.
  - _En el código:_ importa `lib/puntos.ts`.
- **[Estado de pérdidas y ganancias (P y G)](../pyg/README.md)**
  - utilidad neta por mes y rendimiento.
  - utilidad neta por mes (`vista_estado_resultados`).
  - _En el código:_ `vista_estado_resultados` (lee) en `insights/page.tsx`; `vista_utilidad_por_categoria` (lee) en `insights/page.tsx`; `vista_utilidad_por_producto` (lee) en `insights/page.tsx`.
- **[Ventas](../ventas/README.md)**
  - casi todas las gráficas salen de ventas y sus líneas.
  - vistas de ventas por día, resumen de ventas y utilidad por producto y categoría.
  - _En el código:_ `ventas` (lee) en `insights/page.tsx`; `ventas_items` (lee) en `insights/page.tsx`; `vista_resumen_ventas` (lee) en `insights/page.tsx`, `insights/seccion-crm-ventas.tsx`; `vista_ventas_por_dia` (lee) en `insights/page.tsx`.

## Tablas, vistas y funciones

### Propias de este módulo

| Objeto | Tipo | Quién más lo usa en el código |
|---|---|---|
| `insights_resumen_ia` | tabla | — |

### Que este módulo usa y son de otros

| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |
|---|---|---|---|---|
| `empleados` | tabla | Nómina | lee | `insights/seccion-nomina.tsx` |
| `empresas` | tabla | Plataforma | lee | `insights/page.tsx` |
| `festivos` | tabla | Plataforma | lee | `insights/page.tsx` |
| `inventario_items` | tabla | Inventario | lee | `insights/page.tsx` |
| `nomina_detalles` | tabla | Nómina | lee | `insights/seccion-nomina.tsx` |
| `nomina_periodos` | tabla | Nómina | lee | `insights/seccion-nomina.tsx` |
| `ventas` | tabla | Ventas | lee | `insights/page.tsx` |
| `ventas_items` | tabla | Ventas | lee | `insights/page.tsx` |
| `vista_estado_resultados` | vista | Estado de pérdidas y ganancias (P y G) | lee | `insights/page.tsx` |
| `vista_perfil_cliente` | vista | CRM | lee | `insights/seccion-crm-ventas.tsx` |
| `vista_resumen_ventas` | vista | Ventas | lee | `insights/page.tsx`, `insights/seccion-crm-ventas.tsx` |
| `vista_utilidad_por_categoria` | vista | Estado de pérdidas y ganancias (P y G) | lee | `insights/page.tsx` |
| `vista_utilidad_por_producto` | vista | Estado de pérdidas y ganancias (P y G) | lee | `insights/page.tsx` |
| `vista_ventas_por_dia` | vista | Ventas | lee | `insights/page.tsx` |

## Código compartido que importa

- De [Puntos de venta y kiosko](../puntos-de-venta/README.md): `lib/puntos.ts`.
- De la plataforma (utilidades de todos): `lib/empresa.ts`, `lib/fecha.ts`, `lib/formato.ts`, `lib/periodos.ts`, `lib/supabase/server.ts`, `lib/texto.ts`.

## Cuidado antes de cambiar algo aquí

- Con cualquier filtro activo recalcula todo desde `ventas_items` en crudo (sin pasar por las vistas) y esa lectura se corta a 1.000 filas — pendiente de pasar a SQL (ver plataforma/pendientes).
- Una nota débito sube `ventas.monto` pero no aparece desglosada por producto, día u hora.
- El selector de período del Panel (`insights/filtro-fecha.tsx`) solo ofrece Este mes, Mes anterior, Este año y Personalizado, pero la página y `lib/periodos.ts` siguen entendiendo `todo`, `7d`, `15d` y `30d`: `/admin/panel` los usa con su propio selector (`filtro-periodo.tsx`), así que no se borran de la librería. Las barras con enlace de `graficos.tsx` llevan una zona de clic invisible (columna completa); si se agrega un gráfico nuevo con enlaces, tiene que llevarla también, o solo responderá el clic justo sobre las letras.

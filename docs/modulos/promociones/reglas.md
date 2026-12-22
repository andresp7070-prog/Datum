# Promociones y descuentos — reglas y decisiones

> Texto **movido sin cambios** desde `CLAUDE.md` el 2026-12-22 (secciones: «Descuentos y promociones — reglas cerradas»). Es la fuente de verdad de las reglas de este módulo: cuando una regla cambie, se edita aquí (y se avisa en el mensaje del commit).
> Las frases como «ver "Pendientes"» o «ver la sección "Cobros"» usan los nombres antiguos de las secciones: la tabla «Dónde quedó cada sección de CLAUDE.md» de [`docs/README.md`](../../README.md) dice a qué archivo corresponde cada una.
> Pendientes de este módulo: [`pendientes.md`](pendientes.md) · con quién se conecta: [`conexiones.md`](conexiones.md) · vista general: [`README.md`](README.md).

## Descuentos y promociones — reglas cerradas

- Cuatro tipos de campaña: `descuento_porcentaje`, `descuento_fijo`, `2x1`, `lleve_x_gratis`. Para `2x1`, el segundo ítem se agrega en `ventas_items` con `precio_unitario = 0` y `descuento_aplicado` igual a su precio normal. Para `lleve_x_gratis`, el producto regalado (`promociones.item_regalo_id`) se agrega como línea aparte, también con `precio_unitario = 0`.
- Toda campaña tiene `fecha_inicio` y `fecha_fin` — con eso, cualquier gráfica de ventas puede marcar visualmente el período en que hubo una campaña activa, sin necesitar una tabla aparte para eso.
- `vista_efectividad_promociones` ya trae todo lo necesario para la pantalla de desempeño: ventas que usaron el descuento, ticket promedio de esas ventas, unidades con descuento, dinero regalado, y las ventas totales de todo el período de la campaña (para comparar campaña vs. período sin campaña) — no recalcular nada de esto en el frontend.
- Al hacer clic en una campaña se despliega el detalle completo que ya da esa vista — no hace falta una consulta distinta para eso.

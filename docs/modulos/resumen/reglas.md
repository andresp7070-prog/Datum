# Resumen — reglas y decisiones

> Texto **movido sin cambios** desde `CLAUDE.md` el 2026-12-22 (secciones: «`/resumen` — foto rápida del negocio (ampliado 2026-08-14)»). Es la fuente de verdad de las reglas de este módulo: cuando una regla cambie, se edita aquí (y se avisa en el mensaje del commit).
> Las frases como «ver "Pendientes"» o «ver la sección "Cobros"» usan los nombres antiguos de las secciones: la tabla «Dónde quedó cada sección de CLAUDE.md» de [`docs/README.md`](../../README.md) dice a qué archivo corresponde cada una.
> Pendientes de este módulo: [`pendientes.md`](pendientes.md) · con quién se conecta: [`conexiones.md`](conexiones.md) · vista general: [`README.md`](README.md).

## `/resumen` — foto rápida del negocio (ampliado 2026-08-14)
No es Panel de control (eso es análisis a fondo, con filtros) — es lo primero que ve alguien al entrar: qué necesita saber HOY, sin tener que ir a buscarlo. Cada tarjeta solo aparece si la empresa tiene el módulo correspondiente activo.
- **Ventas** (si `'ventas'` activo): "Ventas de hoy" (con variación % vs. el promedio de días anteriores) y "Ventas de este mes" — dos tarjetas aparte, ambas del mismo arreglo de ventas ya cargado, sin consulta extra.
- **Utilidad neta del mes** (si `'pyg'` activo).
- **Deudas por vencer** (si `'pyg'` activo y hay al menos una deuda pendiente): ya no es solo el total pendiente — muestra hasta 3 deudas ordenadas por la más próxima a vencer, con su descripción, cuántos días faltan (o hace cuántos venció, en rojo) y el monto que falta pagar. Las deudas sin fecha de vencimiento registrada no entran en esa lista, pero sí cuentan en el total.
- **Inventario por agotarse** (si `'inventario'` activo): ya no es solo "está en cero" — cruza el catálogo con `vista_velocidad_ventas` (misma fórmula que `/inventario/proyecciones`) para avisar también de productos que a este ritmo se agotan en 7 días o menos, aunque todavía no lleguen a cero. Los ya agotados siempre aparecen primero, luego por días restantes ascendente.
- **Promociones activas** (si `'promociones'` activo): por cada promoción vigente muestra cuál es, cuántos días le quedan (contra `fecha_fin`) y cuántas ventas ha generado hasta ahora (`vista_efectividad_promociones.ventas_con_este_descuento`).
- **CRM y Nómina no tienen tarjeta acá, a propósito** — ni en modo `'ventas'` ni en modo `'leads'` del CRM. Confirmado explícitamente: el Resumen se queda en Ventas, P y G, Inventario y Promociones.

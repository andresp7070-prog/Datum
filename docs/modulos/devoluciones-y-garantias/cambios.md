# Devoluciones y garantías (con cupones) — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/(app)/ventas/devoluciones/`, `src/lib/devoluciones.ts`, `src/lib/tope-devolucion.ts`, `src/lib/nota-credito-devolucion.ts`, `src/lib/cupones.ts`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-22 | `3b8c126` | Velocidad con volumen (parte sin SQL): día de Colombia y formatos de fecha y dinero sin crear un formateador por llamada |
| 2026-12-22 | `57ce2ea` | Pantallas menores: usan el perfil compartido (getPerfilActual) dentro de su tanda de consultas; Mi cuenta pide juntas sus tres consultas |
| 2026-12-21 | `9596b40` | Velocidad de carga: las pantallas hacían 5 a 9 viajes seguidos a Supabase; ahora 2 a 4 |
| 2026-12-21 | `e3aedf0` | Devoluciones: la respuesta que arranca elegida es el cupón |
| 2026-12-21 | `e3ab3a1` | Devoluciones con cupón: el dinero llega solo hasta lo que el cliente pagó en dinero |
| 2026-12-21 | `cd4b95e` | Garantías: el dinero se puede devolver aunque la venta se haya pagado con cupón |
| 2026-12-18 | `4733985` | Factura con cupón según Oficina: un cupón de devolución se factura completo, con el cupón como medio de pago |
| 2026-12-18 | `07a5bed` | Devolución total de una venta pagada con cupón: cupón nuevo o dinero |
| 2026-12-18 | `5fb8322` | Cupón: una venta pagada con cupón se devuelve con un cupón nuevo por el valor completo (ronda 4) |
| 2026-12-18 | `ed943dd` | Cupón: un cupón mayor que la compra sí se usa (ronda 3) |
| 2026-12-18 | `188a62e` | Cupón: se usa completo, devolver una venta pagada con cupón y factura por lo cobrado |
| 2026-12-18 | `bdd8341` | Usar un cupón en "Agregar venta" |
| 2026-12-17 | `70964ff` | CRM de ventas: sin etapa del cliente y con sección "Cupones" en la ficha |
| 2026-12-17 | `4416a44` | Devolución en un solo paso: registrar, resolver y emitir la nota crédito con un botón |
| 2026-12-17 | `868424a` | Nota crédito automática al aceptar una devolución de una venta con factura electrónica |
| 2026-12-17 | `11b1753` | No anular con nota crédito una venta con devolución pendiente o aceptada |
| 2026-12-17 | `6d77651` | Devoluciones: no repetir lo ya devuelto y marcar la devolución en el Historial de Ventas |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-12-16 | `d25da2e` | Mostrar precios en Devoluciones y listar los cupones de clientes en Promociones |
| 2026-08-13 | `12514fa` | Paraleliza consultas independientes en 5 pantallas más |
| 2026-08-02 | `ac415e4` | Interfaz de Devoluciones y garantías, dentro de Ventas (#73) |

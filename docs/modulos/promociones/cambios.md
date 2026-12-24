# Promociones y descuentos — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/(app)/promociones/`, `src/lib/promociones.ts`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-23 | `136e907` | Promociones: la venta muestra su promoción en el Historial y el CSV de Promociones trae las cifras de ventas |
| 2026-12-22 | `3b8c126` | Velocidad con volumen (parte sin SQL): día de Colombia y formatos de fecha y dinero sin crear un formateador por llamada |
| 2026-12-22 | `57ce2ea` | Pantallas menores: usan el perfil compartido (getPerfilActual) dentro de su tanda de consultas; Mi cuenta pide juntas sus tres consultas |
| 2026-12-21 | `9596b40` | Velocidad de carga: las pantallas hacían 5 a 9 viajes seguidos a Supabase; ahora 2 a 4 |
| 2026-12-18 | `5fb8322` | Cupón: una venta pagada con cupón se devuelve con un cupón nuevo por el valor completo (ronda 4) |
| 2026-12-18 | `ed943dd` | Cupón: un cupón mayor que la compra sí se usa (ronda 3) |
| 2026-12-18 | `188a62e` | Cupón: se usa completo, devolver una venta pagada con cupón y factura por lo cobrado |
| 2026-12-18 | `bdd8341` | Usar un cupón en "Agregar venta" |
| 2026-12-17 | `70964ff` | CRM de ventas: sin etapa del cliente y con sección "Cupones" en la ficha |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-12-16 | `d25da2e` | Mostrar precios en Devoluciones y listar los cupones de clientes en Promociones |
| 2026-08-13 | `6c9a58e` | Paraleliza consultas independientes en el resto de la plataforma |
| 2026-08-05 | `c7b2b79` | Promociones: agregar tipo "fidelidad" (cada N compras, una gratis) (#79) |
| 2026-07-17 | `422ecd2` | Corrige filtro por punto en Resumen y Ventas, agrega punto a promociones, quita el insight de "cliente en riesgo" y agrega pie de marca al kiosko |
| 2026-07-15 | `7dfbcb2` | Insights, inventario, ventas sin catálogo, roles y panel de administrador (#66) |
| 2026-07-11 | `27ef66f` | Aplica la paleta minimalista (Opción C) y el redondeado de la Opción B (#63) |
| 2026-07-09 | `9c33101` | Aumenta el redondeo de esquinas en toda la aplicación (#48) |
| 2026-07-08 | `4790523` | Corrige el conteo de unidades en 2x1/lleve X gratis y abre el calendario con un clic (#46) |
| 2026-07-08 | `85e10cd` | Agrega descarga de CSV en Ventas, CRM, Inventario, P y G y Promociones (#42) |
| 2026-07-08 | `45fc080` | Permite elegir varios productos en una promoción (#41) |
| 2026-07-08 | `172659e` | Construye la gestión de promociones (crear, listar, ver desempeño) (#40) |

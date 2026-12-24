# Ventas — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/(app)/ventas/`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-23 | `136e907` | Promociones: la venta muestra su promoción en el Historial y el CSV de Promociones trae las cifras de ventas |
| 2026-12-23 | `cc4a51c` | Celular: menú ☰ que se esconde en pantallas chicas y el Panel (y otras pantallas) que ya caben |
| 2026-12-23 | `a5f4898` | Panel de control y Ventas: clic en el nombre de la barra, sin subrayado, gráfica por hora a todo el ancho y solo 4 filtros de fecha |
| 2026-12-22 | `6d67724` | Ventas: la tarjeta de la izquierda muestra el dinero vendido en el filtro (función nueva en la base de datos) |
| 2026-12-22 | `d10622c` | Ventas: la primera tarjeta cuenta las ventas del filtro; "Vendido hoy" sigue siendo de hoy |
| 2026-12-22 | `3b8c126` | Velocidad con volumen (parte sin SQL): día de Colombia y formatos de fecha y dinero sin crear un formateador por llamada |
| 2026-12-21 | `9596b40` | Velocidad de carga: las pantallas hacían 5 a 9 viajes seguidos a Supabase; ahora 2 a 4 |
| 2026-12-18 | `4733985` | Factura con cupón según Oficina: un cupón de devolución se factura completo, con el cupón como medio de pago |
| 2026-12-18 | `ed943dd` | Cupón: un cupón mayor que la compra sí se usa (ronda 3) |
| 2026-12-18 | `188a62e` | Cupón: se usa completo, devolver una venta pagada con cupón y factura por lo cobrado |
| 2026-12-18 | `bdd8341` | Usar un cupón en "Agregar venta" |
| 2026-12-17 | `1eeef2e` | Agregar venta: quitar "$99 COP por esta venta" de la casilla de facturar electrónicamente |
| 2026-12-17 | `11b1753` | No anular con nota crédito una venta con devolución pendiente o aceptada |
| 2026-12-17 | `6d77651` | Devoluciones: no repetir lo ya devuelto y marcar la devolución en el Historial de Ventas |
| 2026-12-16 | `bddb22a` | Historial de Ventas: filtro de fechas, páginas de 100, etiqueta "Venta importada" y CSV con todo el filtro |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-12-15 | `418d349` | Agregar Bre-B al catálogo de métodos de pago |
| 2026-12-15 | `bea0082` | Revisión de los cambios de hoy: parejar el umbral del buscador de cliente y documentar en CLAUDE.md |
| 2026-12-15 | `b9fd606` | Mostrar el error real si falla la consulta del historial de Ventas |
| 2026-12-15 | `4ef4b03` | Buscador de cliente en Agregar venta: filtrado local, sin ida y vuelta a internet |
| 2026-11-27 | `e30d578` | Excluir ventas anuladas en Proyecciones de Ventas y la ficha de producto |
| 2026-11-25 | `d707f3c` | Excluir ventas anuladas (nota crédito) y sumar notas débito en todos los reportes |
| 2026-11-25 | `7cace0b` | feat: agregar nota débito desde Ventas (ajuste genérico por error) |
| 2026-11-25 | `6b0fa8b` | feat: anular factura electrónica con nota crédito desde Ventas |
| 2026-11-23 | `9f41047` | feat: agregar enlace "Verificar ante la DIAN" en el historial de Ventas |
| 2026-11-23 | `3cf64f6` | feat: guardar enlaces de factura electrónica y mostrar "Ver factura" en Ventas |
| 2026-11-20 | `169ddad` | feat: interruptor de responsable de IVA por empresa (admin) |
| 2026-11-20 | `9029010` | revert: volver a que Factus mande el correo de la factura |
| 2026-11-20 | `81be803` | feat: Datum envía la factura electrónica por correo, no Factus |
| 2026-11-20 | `40a5a2c` | fix: mostrar el motivo real cuando falla el envío de factura por correo |
| 2026-11-20 | `151e6cb` | feat: enviar la factura electrónica por correo automáticamente (Factus) |
| 2026-11-20 | `18d26c4` | Mandar company (razón social) a Factus cuando el cliente usa NIT |
| 2026-11-20 | `e9771e2` | Mandar legal_organization_code a Factus cuando el cliente usa NIT |
| 2026-11-20 | `8d54118` | Prellenar documento del cliente en Agregar venta si ya facturó antes |
| 2026-11-20 | `6b868fe` | Retrasar router.refresh() para que el banner de factura no desaparezca |
| 2026-11-20 | `f0bf6f2` | Usar el UUID de la venta como reference_code de Factus, no numero_venta |
| 2026-11-20 | `833e56c` | Mostrar también el enlace de verificación de la DIAN al facturar |
| 2026-11-20 | `693cde2` | Restar el IVA del precio antes de mandarlo a Factus |
| 2026-11-20 | `dd93152` | Mostrar el error de validación real que da Factus al rechazar una factura |
| 2026-11-20 | `2146b35` | Mostrar el error real si Factus falla al facturar una venta |

_Se muestran los 40 más recientes de 74. Para ver todos: `git log -- src/app/(app)/ventas/`._

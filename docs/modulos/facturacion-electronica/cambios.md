# Facturación electrónica (Factus) — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/facturacion-electronica/`, `src/app/(app)/admin/clientes/[id]/factus/`, `src/lib/factus.ts`, `src/lib/cupon-de-venta.ts`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-18 | `2aeba63` | Factus: el total de la factura se calcula como lo calcula Factus (IVA por línea, la mitad al par) |
| 2026-12-18 | `4733985` | Factura con cupón según Oficina: un cupón de devolución se factura completo, con el cupón como medio de pago |
| 2026-12-18 | `188a62e` | Cupón: se usa completo, devolver una venta pagada con cupón y factura por lo cobrado |
| 2026-12-17 | `4416a44` | Devolución en un solo paso: registrar, resolver y emitir la nota crédito con un botón |
| 2026-12-17 | `a6b9797` | Factus: mostrar el motivo real cuando responde sin "data" (409, 401, 500) |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-11-25 | `7cace0b` | feat: agregar nota débito desde Ventas (ajuste genérico por error) |
| 2026-11-25 | `6b0fa8b` | feat: anular factura electrónica con nota crédito desde Ventas |
| 2026-11-25 | `5eae27b` | fix: mostrar el host, código HTTP y error real de Factus al fallar el login |
| 2026-11-20 | `169ddad` | feat: interruptor de responsable de IVA por empresa (admin) |
| 2026-11-20 | `9029010` | revert: volver a que Factus mande el correo de la factura |
| 2026-11-20 | `81be803` | feat: Datum envía la factura electrónica por correo, no Factus |
| 2026-11-20 | `40a5a2c` | fix: mostrar el motivo real cuando falla el envío de factura por correo |
| 2026-11-20 | `151e6cb` | feat: enviar la factura electrónica por correo automáticamente (Factus) |
| 2026-11-20 | `18d26c4` | Mandar company (razón social) a Factus cuando el cliente usa NIT |
| 2026-11-20 | `e9771e2` | Mandar legal_organization_code a Factus cuando el cliente usa NIT |
| 2026-11-20 | `926e22b` | Agregar check de facturar electrónicamente en Agregar venta |
| 2026-11-19 | `6e94c3d` | Mostrar la configuración real en el estado "activa" de Facturación electrónica |
| 2026-11-19 | `2e079ff` | Logo siempre navy y enlace para volver en /facturacion-electronica |
| 2026-11-19 | `c89b671` | Centrar el contenido de /facturacion-electronica en pantalla |
| 2026-11-19 | `aa40ecc` | Rediseñar visual de los 4 estados de /facturacion-electronica |
| 2026-11-19 | `45b2645` | Construir la pantalla de activación de Facturación Electrónica |
| 2026-11-17 | `f5aa06c` | Factus: confirmar factura completa, descarga de PDF y XML |
| 2026-11-17 | `44ae220` | Crear src/lib/factus.ts: login y creación/validación de factura |

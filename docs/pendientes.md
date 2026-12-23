# Pendientes (lista para revisar de vez en cuando)
A diferencia de "Ideas futuras" (cosas que no se han pedido todavía), esto son cabos sueltos de cosas que YA se construyeron o ya se decidieron, pero les falta un paso para quedar completas. Se va marcando como resuelto (o se borra) a medida que se cierra cada uno — no es un historial, es la lista de "qué falta ajustar hoy".


> Cada carpeta de `docs/` guarda sus propios pendientes en un archivo `pendientes.md` (texto movido sin cambios desde `CLAUDE.md` el 2026-12-22). Esta página es el **índice**: se rellena sola con `python3 docs/herramientas/actualizar_mapas.py`.

<!-- generado:inicio indice -->
**45 pendientes abiertos** en 21 carpetas. Los tachados (`~~así~~`) ya están resueltos y no se cuentan.

| Carpeta | Abiertos | Resueltos |
|---|---:|---:|
| [Empresa](empresa/pendientes.md) | 1 | 2 |
| [Equipo](equipo/pendientes.md) | 3 | 0 |
| [Administrador (panel de Andrés)](modulos/admin/pendientes.md) | 0 | 0 |
| [Apartados](modulos/apartados/pendientes.md) | 0 | 0 |
| [Cobros y suscripciones (Wompi)](modulos/cobros-y-suscripciones/pendientes.md) | 5 | 1 |
| [Correos transaccionales](modulos/correos/pendientes.md) | 6 | 0 |
| [CRM](modulos/crm/pendientes.md) | 1 | 0 |
| [Cuenta y sesión](modulos/cuenta-y-sesion/pendientes.md) | 0 | 0 |
| [Devoluciones y garantías (con cupones)](modulos/devoluciones-y-garantias/pendientes.md) | 2 | 3 |
| [Facturación electrónica (Factus)](modulos/facturacion-electronica/pendientes.md) | 5 | 0 |
| [Importación de datos (migración)](modulos/importacion-de-datos/pendientes.md) | 2 | 0 |
| [Inventario](modulos/inventario/pendientes.md) | 3 | 0 |
| [Landing pública y agendamiento](modulos/landing-y-agendamiento/pendientes.md) | 1 | 1 |
| [Nómina](modulos/nomina/pendientes.md) | 0 | 1 |
| [Panel de control (Insights)](modulos/panel-de-control/pendientes.md) | 5 | 6 |
| [Promociones y descuentos](modulos/promociones/pendientes.md) | 5 | 0 |
| [Puntos de venta y kiosko](modulos/puntos-de-venta/pendientes.md) | 1 | 0 |
| [Estado de pérdidas y ganancias (P y G)](modulos/pyg/pendientes.md) | 0 | 0 |
| [Resumen](modulos/resumen/pendientes.md) | 0 | 0 |
| [Ventas](modulos/ventas/pendientes.md) | 0 | 0 |
| [Plataforma](plataforma/pendientes.md) | 5 | 8 |

### Empresa  ([abrir](empresa/pendientes.md))

- Los dos documentos legales (contrato, política de datos) son borradores

### Equipo  ([abrir](equipo/pendientes.md))

- Repaso general de la plataforma, para ver qué puede estar faltando
- Plantillas para distintos tipos de negocio
- Otra persona de confianza trabajará en el equipo Oficina, con su propia cuenta (decidido 2026-12-21, Andrés)

### Cobros y suscripciones (Wompi)  ([abrir](modulos/cobros-y-suscripciones/pendientes.md))

- Cobro automático con Wompi — construido y confirmado de punta a punta en sandbox, 2026-10-29. Ya fusionado a main (producción)
- Varias tarjetas guardadas (metodospago), Botón Bancolombia, y nombre del titular — construidos, probados en Preview y YA fusionados a main (producc…
- Nequi y Daviplata como método de cobro — decidido NO implementar ninguno de los dos (confirmado de nuevo 2026-11-03, ya no es solo "pausado")
- Cabos sueltos del cobro automático, a propósito pendientes hasta que haya un caso real que los necesite
- Pasar la cuenta de Nequi de "depósito de bajo monto" a "cuenta de ahorros"

### Correos transaccionales  ([abrir](modulos/correos/pendientes.md))

- Todo el flujo de correos (bienvenida a dominio real, fin de prueba, pago fallido) — decidido (2026-11-03): queda empacado para resolverlo todo junt…
- Falta el número real de WhatsApp de Datum
- Correo de bienvenida no le llega a clientes reales todavía
- Supabase todavía manda sus propios correos (Restablecer contraseña, y cualquier otro de su sistema de Auth) con su propio servidor de correo, no co…
- Cadencia de los correos automáticos — falta terminar de definir cuáles se mandan solos y cuándo
- WhatsApp automático de bienvenida — decidido NO implementarlo (2026-11-03)

### CRM  ([abrir](modulos/crm/pendientes.md))

- CRM de leads — Andrés lo revisa después del de ventas (2026-12-17)

### Devoluciones y garantías (con cupones)  ([abrir](modulos/devoluciones-y-garantias/pendientes.md))

- Usar un cupón en "Agregar venta" + devolver una venta pagada con cupón + factura según el tipo de cupón — construido (2026-12-18). Las cuatro ronda…
- Devolución en un solo paso + nota crédito automática — YA EN PRODUCCIÓN desde 2026-12-17; falta probarla con Factus de verdad

### Facturación electrónica (Factus)  ([abrir](modulos/facturacion-electronica/pendientes.md))

- Facturación electrónica, proveedor Factus — alcance dividido en dos (decidido 2026-11-17) para poder avanzar sin esperar a Wompi
- Factus rechaza cantidades con más de 2 decimales (descubierto 2026-12-18, sin tratar)
- La cuenta de PRUEBAS de Factus es compartida con otros desarrolladores: una factura ajena la bloqueó del 2026-12-17 al 2026-12-21 (ya liberada) y, …
- Una factura rechazada por la DIAN bloquea las facturas siguientes de esa empresa en Factus hasta eliminarla — Datum todavía NO la elimina (descubie…
- Mensaje de error de Factus arreglado (2026-12-17)

### Importación de datos (migración)  ([abrir](modulos/importacion-de-datos/pendientes.md))

- Probar la importación de inventario con un archivo real (anotado 2026-12-23; Andrés prefirió dejarlo para más adelante)
- Dos detalles de la importación que ya existían antes de la pantalla única (anotados 2026-12-23, no se tocaron)

### Inventario  ([abrir](modulos/inventario/pendientes.md))

- El «Caso trasvase» de reglas.md quedó desactualizado (anotado 2026-12-22)
- La lista de Productos corta en 1.000 filas en dos consultas que no se paginan (anotado 2026-12-23)
- SKU propio en el CSV de importación y SKU editable (anotado 2026-12-23)

### Landing pública y agendamiento  ([abrir](modulos/landing-y-agendamiento/pendientes.md))

- La demostración animada de la landing todavía muestra la etapa "Cerrado" y la sección "Interacciones" en su CRM de ejemplo (descubierto 2026-12-17,…

### Panel de control (Insights)  ([abrir](modulos/panel-de-control/pendientes.md))

- Confirmar el Panel con datos reales de un cliente (anotado 2026-12-23)
- «Total ventas» del Panel sale de dos bases distintas según haya filtros o no (anotado 2026-12-23, ya era así y no se tocó)
- Si un negocio llega a tener unas 10 veces más ventas que el banco de pruebas, panelventas() podría acercarse al límite de 8 s por consulta de Supab…
- Tarjeta «Promociones: con y sin promoción»: confirmar con datos reales (anotado 2026-12-23)
- Ideas para la tarjeta de promociones (no pedidas; anotadas 2026-12-23)

### Promociones y descuentos  ([abrir](modulos/promociones/pendientes.md))

- La ficha de una promoción no muestra la comparación con y sin promoción que sí muestra el Panel de control (anotado 2026-12-23, idea, no pedida)
- «Unidades con descuento» y «Dinero regalado/descontado» cuentan también las ventas ANULADAS; las otras cuatro cifras no (anotado 2026-12-23 al arma…
- La pantalla de Promociones ahora tarda más porque trae las cifras para el CSV (medido 2026-12-23)
- El nombre de los tipos de promoción está escrito en tres archivos (anotado 2026-12-23)
- Ideas (no pedidas; anotadas 2026-12-23)

### Puntos de venta y kiosko  ([abrir](modulos/puntos-de-venta/pendientes.md))

- Crear una empresa de prueba con varias tiendas y probar con ella lo que depende del punto de venta (anotado 2026-12-23, a pedido de Andrés)

### Plataforma  ([abrir](plataforma/pendientes.md))

- Velocidad de carga — lo que falta (actualizado 2026-12-22, tercera tanda)
- Revisar las pantallas que podrían estar cortando cifras a 1.000 filas (descubierto 2026-12-16, sin arreglar todavía)
- src/lib/imagenes.ts no lo importa ningún archivo (anotado 2026-12-22)
- Al fusionar a main la rama con el SQL de velocidad (anotado 2026-12-22)
- Celular: faltan pantallas por revisar y probar en un celular de verdad (anotado 2026-12-23)
<!-- generado:fin indice -->

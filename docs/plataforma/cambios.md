# Plataforma — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios al código compartido por todos los módulos: base de datos (`schema.sql`, `migraciones/`), configuración de Vercel, utilidades de `src/lib/` y `src/components/`, y la estructura de la aplicación (menú, layout). No incluye el código que pertenece a un solo módulo: ese está en la carpeta de cada módulo.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-23 | `cc4a51c` | Celular: menú ☰ que se esconde en pantallas chicas y el Panel (y otras pantallas) que ya caben |
| 2026-12-23 | `1d5773d` | Panel de control: tarjeta «Promociones: con y sin promoción» (SQL por correr; solo rama) |
| 2026-12-23 | `f9e93b8` | Panel de control: sin utilidad neta — la tarjeta de arriba es «Total ventas» y «Rendimiento» muestra ventas y margen |
| 2026-12-23 | `e52e8d7` | Panel de control: «Utilidad neta del período» es siempre la utilidad neta del período elegido (función SQL nueva panel_utilidad_neta) |
| 2026-12-23 | `f9b50cf` | Panel de control: las cifras se suman en la base de datos (cinco funciones SQL) y la pantalla avisa si algo falla |
| 2026-12-23 | `bad7163` | Inventario: el CSV de la lista trae columnas Sí/No (Producto, Servicio, Insumo, Receta) y el SKU |
| 2026-12-23 | `44bf306` | Inventario: SKU automático para los productos que no tienen (importación CSV y botón «Asignar SKU») |
| 2026-12-22 | `6d67724` | Ventas: la tarjeta de la izquierda muestra el dinero vendido en el filtro (función nueva en la base de datos) |
| 2026-12-22 | `1cf2ab8` | Velocidad con volumen (SQL + Resumen): JIT apagado, índice de promociones, tres vistas reescritas y dos funciones para el Resumen |
| 2026-12-22 | `3b8c126` | Velocidad con volumen (parte sin SQL): día de Colombia y formatos de fecha y dinero sin crear un formateador por llamada |
| 2026-12-22 | `3b0e489` | RLS: las políticas llaman mi_empresa_id()/es_admin()/mi_punto_venta_id()/auth.uid() envueltas en (select …) — 2 a 18 veces más rápido con 30.000 ventas |
| 2026-12-21 | `1cd6f12` | Vercel: funciones en Portland (pdx1), la misma región de AWS que Supabase (Oregón) |
| 2026-12-21 | `9596b40` | Velocidad de carga: las pantallas hacían 5 a 9 viajes seguidos a Supabase; ahora 2 a 4 |
| 2026-12-18 | `5fb8322` | Cupón: una venta pagada con cupón se devuelve con un cupón nuevo por el valor completo (ronda 4) |
| 2026-12-18 | `ed943dd` | Cupón: un cupón mayor que la compra sí se usa (ronda 3) |
| 2026-12-18 | `188a62e` | Cupón: se usa completo, devolver una venta pagada con cupón y factura por lo cobrado |
| 2026-12-18 | `bdd8341` | Usar un cupón en "Agregar venta" |
| 2026-12-17 | `868424a` | Nota crédito automática al aceptar una devolución de una venta con factura electrónica |
| 2026-12-17 | `2eed0b6` | resolver_devolucion: un servicio devuelto ya no recibe inventario |
| 2026-12-17 | `a606b7d` | resolver_devolucion: cada producto devuelto entra al inventario una sola vez (arreglo del 2x1) |
| 2026-12-16 | `bddb22a` | Historial de Ventas: filtro de fechas, páginas de 100, etiqueta "Venta importada" y CSV con todo el filtro |
| 2026-12-16 | `3e69662` | Dejar escritas las políticas de planes, festivos y parámetros de nómina |
| 2026-12-16 | `5a59e59` | Seguridad: las 13 vistas respetan Row Level Security (security_invoker) |
| 2026-12-16 | `1483307` | Hora de Colombia también dentro de la base de datos (SQL escrito, falta correrlo) |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-12-16 | `d25da2e` | Mostrar precios en Devoluciones y listar los cupones de clientes en Promociones |
| 2026-12-15 | `418d349` | Agregar Bre-B al catálogo de métodos de pago |
| 2026-12-15 | `56e6d2a` | Anclar ahoraFecha()/ahoraHora() a la hora de Colombia, no al dispositivo |
| 2026-11-27 | `4eb7b4d` | Separar "Empresas" del panel de administrador, con buscador |
| 2026-11-25 | `d707f3c` | Excluir ventas anuladas (nota crédito) y sumar notas débito en todos los reportes |
| 2026-11-25 | `7cace0b` | feat: agregar nota débito desde Ventas (ajuste genérico por error) |
| 2026-11-25 | `6b0fa8b` | feat: anular factura electrónica con nota crédito desde Ventas |
| 2026-11-23 | `3cf64f6` | feat: guardar enlaces de factura electrónica y mostrar "Ver factura" en Ventas |
| 2026-11-20 | `169ddad` | feat: interruptor de responsable de IVA por empresa (admin) |
| 2026-11-20 | `926e22b` | Agregar check de facturar electrónicamente en Agregar venta |
| 2026-11-19 | `059a443` | Agregar Facturación electrónica al menú lateral |
| 2026-11-19 | `499d7ce` | Agregar ficha de empresa en admin con activar/desactivar |
| 2026-11-19 | `45b2645` | Construir la pantalla de activación de Facturación Electrónica |
| 2026-11-17 | `1ba9c19` | Agregar tabla facturas_electronicas para la integración con Factus |
| 2026-11-11 | `15cf159` | Eliminar /admin/bienvenida, duplicado de /admin/correos |
| 2026-11-11 | `ebf23fd` | Eliminar por completo el correo de resumen semanal |
| 2026-11-10 | `600eadf` | Agregar correo de empleado: columna, formulario de alta, y edición en la ficha |
| 2026-11-10 | `2164315` | Rediseñar y conectar correos de Bienvenida, Aviso fin de prueba y Pago fallido |
| 2026-11-03 | `f04d01e` | Limpiar el código de diagnóstico temporal del login en Preview |
| 2026-10-31 | `fc3e96d` | Diagnóstico temporal: página aparte para comparar ids de requerirAdmin() |
| 2026-10-29 | `03e4455` | Muestra el nombre del titular en los métodos de pago guardados |
| 2026-10-29 | `0005cbd` | Agrega cobro automático con Botón Bancolombia |
| 2026-10-29 | `cb23567` | Permite guardar varias tarjetas por empresa, el cliente elige cuál usar |
| 2026-10-28 | `e15523e` | Contabiliza aparte la comisión que Wompi cobra por cada transacción |
| 2026-10-28 | `a97db57` | Agrega pantalla de admin para cambiar el plan de un cliente |
| 2026-10-28 | `f5ee0ff` | Cobro automático con Wompi: pasarela, pantalla, cron y webhook (#173) |
| 2026-10-26 | `d9b9b9f` | Aceptación del contrato dentro de la plataforma, en vez de firma física (#168) |
| 2026-08-27 | `b9d50e0` | Crear cliente: agregar frecuencia de pago (mensual/anual) (#146) |
| 2026-08-27 | `f763291` | Nueva estructura de 4 planes: Basic, Startup, Pyme, Enterprise |
| 2026-08-26 | `aa715f2` | Crear cliente: retirar página de entrada, agregar CRM/horario/días/plan (#134) |
| 2026-08-26 | `92459e7` | Agenda: pop-up con calendario desde los CTAs + origen del lead (#130) |
| 2026-08-20 | `71be999` | Agrega páginas propias de Términos y Privacidad (/terminos, /privacidad) |
| 2026-08-20 | `590c1a0` | Agrega formulario público de agendamiento en la landing con Google Calendar |
| 2026-08-16 | `0bb3603` | Importaciones: acepta el signo $ en los números del CSV |
| 2026-08-16 | `c50e684` | Importaciones: acepta comas como separador de miles en los números |

_Se muestran los 60 más recientes de 131. Para ver todos: `git log -- schema.sql migraciones/ vercel.json src/lib/ src/components/`._

# CRM — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/(app)/crm/`, `src/lib/historial.ts`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-22 | `3b8c126` | Velocidad con volumen (parte sin SQL): día de Colombia y formatos de fecha y dinero sin crear un formateador por llamada |
| 2026-12-21 | `9596b40` | Velocidad de carga: las pantallas hacían 5 a 9 viajes seguidos a Supabase; ahora 2 a 4 |
| 2026-12-21 | `02822d7` | CRM de ventas: la ficha del cliente ya no muestra "Interacciones" (solo CRM de leads) |
| 2026-12-18 | `5fb8322` | Cupón: una venta pagada con cupón se devuelve con un cupón nuevo por el valor completo (ronda 4) |
| 2026-12-18 | `ed943dd` | Cupón: un cupón mayor que la compra sí se usa (ronda 3) |
| 2026-12-18 | `188a62e` | Cupón: se usa completo, devolver una venta pagada con cupón y factura por lo cobrado |
| 2026-12-18 | `bdd8341` | Usar un cupón en "Agregar venta" |
| 2026-12-17 | `70964ff` | CRM de ventas: sin etapa del cliente y con sección "Cupones" en la ficha |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-09-03 | `abbf861` | CRM: no truncar el texto de módulos de interés elegidos (#166) |
| 2026-09-02 | `4f46adf` | CRM: mostrar valores de módulos de interés aunque no estén en el catálogo (#163) |
| 2026-08-20 | `8bfc789` | Corrige "Agendar seguimiento": permite reconectar y valida correos antes de llamar a Google |
| 2026-08-13 | `9fa4f85` | Paraleliza consultas independientes en 7 pantallas más |
| 2026-08-13 | `fb999fe` | CRM: paraleliza las consultas de la ficha de cliente |
| 2026-08-12 | `ca85991` | CRM leads: alto fijo con scroll para la lista de Historial |
| 2026-08-12 | `b1f660c` | CRM leads: mover Seguimiento y Agregar interacción a la columna izquierda |
| 2026-08-12 | `989b65d` | CRM leads: optimizar la velocidad al ajustar la tarjeta de un lead |
| 2026-08-12 | `8c3c21d` | CRM: no tragar el error si falla el registro del cambio de etapa en Historial |
| 2026-08-12 | `caf2ce7` | CRM leads: mover Detalles del lead al panel izquierdo, en vertical |
| 2026-08-12 | `ee95084` | CRM leads: valor estimado, prioridad, productos de interés y responsable |
| 2026-08-12 | `f00558f` | CRM leads: ficha en dos columnas + papelera fuera de la esquina |
| 2026-08-12 | `1bda9b1` | CRM: cerrar fuga de Historial/Eliminar hacia empresas en modo 'ventas' |
| 2026-08-12 | `a723f49` | CRM: borrar contacto/lead + historial completo (Calendar e interacciones) |
| 2026-08-11 | `a58d443` | CRM: campos obligatorios al crear un lead + historial de cambios |
| 2026-08-11 | `7da0a44` | Google Calendar: título editable, invitados y link de Meet automático |
| 2026-08-11 | `1fab7b5` | CRM: agendar seguimientos en Google Calendar (modo leads) |
| 2026-08-11 | `6d867c3` | CRM: nuevo tipo de campo "Enlace" para adjuntar archivos de Drive |
| 2026-08-11 | `5ba07b4` | CRM: campos generales por empresa, valor de venta al cerrar un lead, y estrellas automáticas para leads de Datum |
| 2026-08-11 | `ca4d2f0` | CRM de clientes: calificación por estrellas pasa de manual a automática (#106) |
| 2026-08-11 | `c051c13` | Agregar campos personalizados por etapa (CRM de clientes y de Datum) (#104) |
| 2026-08-05 | `bd9191a` | Reconciliar main con todo lo construido y no enviado, y traer lo que faltaba de producción (#82) |
| 2026-08-02 | `ac415e4` | Interfaz de Devoluciones y garantías, dentro de Ventas (#73) |
| 2026-07-11 | `27ef66f` | Aplica la paleta minimalista (Opción C) y el redondeado de la Opción B (#63) |
| 2026-07-09 | `1ef81f1` | Oculta y bloquea módulos que la empresa no tiene activos (#54) |
| 2026-07-09 | `9c33101` | Aumenta el redondeo de esquinas en toda la aplicación (#48) |
| 2026-07-08 | `85e10cd` | Agrega descarga de CSV en Ventas, CRM, Inventario, P y G y Promociones (#42) |
| 2026-07-07 | `2a9fa07` | Corrige que los mensajes de error del servidor no se veían en producción (#32) |
| 2026-07-06 | `efe4a0b` | Historial de ventas y formato de días promedio entre compras |
| 2026-07-06 | `32aa8d2` | Marca con asterisco los campos obligatorios |
| 2026-07-06 | `d2096ff` | Fase 2: módulo CRM (directorio, ficha de cliente, agregar cliente manual) |

_Se muestran los 40 más recientes de 41. Para ver todos: `git log -- src/app/(app)/crm/ src/lib/historial.ts`._

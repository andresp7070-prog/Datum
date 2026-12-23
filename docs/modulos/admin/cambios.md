# Administrador (panel de Andrés) — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/(app)/admin/`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-23 | `cc4a51c` | Celular: menú ☰ que se esconde en pantallas chicas y el Panel (y otras pantallas) que ya caben |
| 2026-12-23 | `f8913ec` | /admin/panel: el selector de período ofrece solo las mismas 4 opciones que el Panel de los clientes; docs al día tras correr el SQL |
| 2026-12-22 | `57ce2ea` | Pantallas menores: usan el perfil compartido (getPerfilActual) dentro de su tanda de consultas; Mi cuenta pide juntas sus tres consultas |
| 2026-12-16 | `787e514` | Arreglar todas las fechas y horas para que usen la hora de Colombia |
| 2026-12-15 | `cd13294` | Quitar el campo "día de pago" al crear cliente |
| 2026-11-27 | `4eb7b4d` | Separar "Empresas" del panel de administrador, con buscador |
| 2026-11-25 | `d707f3c` | Excluir ventas anuladas (nota crédito) y sumar notas débito en todos los reportes |
| 2026-11-19 | `499d7ce` | Agregar ficha de empresa en admin con activar/desactivar |
| 2026-11-19 | `45b2645` | Construir la pantalla de activación de Facturación Electrónica |
| 2026-11-11 | `15cf159` | Eliminar /admin/bienvenida, duplicado de /admin/correos |
| 2026-11-11 | `a2bfc02` | Conectar los 7 correos nuevos a sus disparadores reales |
| 2026-10-30 | `37beb2a` | Mejorar Crear cliente: orden del plan, texto de cobro, evitar duplicados |
| 2026-10-28 | `3700315` | Limita la cantidad de módulos elegibles según el plan |
| 2026-10-28 | `a97db57` | Agrega pantalla de admin para cambiar el plan de un cliente |
| 2026-10-26 | `cd4d273` | Ajustar precios de los 4 planes (#169) |
| 2026-10-26 | `d9b9b9f` | Aceptación del contrato dentro de la plataforma, en vez de firma física (#168) |
| 2026-08-27 | `d8606b0` | Subir precios de los 4 planes para incluir la comisión de Bold (#147) |
| 2026-08-27 | `b9d50e0` | Crear cliente: agregar frecuencia de pago (mensual/anual) (#146) |
| 2026-08-27 | `f763291` | Nueva estructura de 4 planes: Basic, Startup, Pyme, Enterprise |
| 2026-08-26 | `c038fed` | Nómina: arreglar formato de salario y agregar frecuencia de pago a Crear cliente (#135) |
| 2026-08-26 | `aa715f2` | Crear cliente: retirar página de entrada, agregar CRM/horario/días/plan (#134) |
| 2026-08-26 | `92459e7` | Agenda: pop-up con calendario desde los CTAs + origen del lead (#130) |
| 2026-08-20 | `8bfc789` | Corrige "Agendar seguimiento": permite reconectar y valida correos antes de llamar a Google |
| 2026-08-14 | `a505d1e` | Admin: el Panel de control interno ahora se ve igual al de los clientes |
| 2026-08-13 | `6c9a58e` | Paraleliza consultas independientes en el resto de la plataforma |
| 2026-08-13 | `faf5550` | Admin: paraleliza las consultas de la ficha de lead (CRM interno de Datum) |
| 2026-08-12 | `ca85991` | CRM leads: alto fijo con scroll para la lista de Historial |
| 2026-08-12 | `b1f660c` | CRM leads: mover Seguimiento y Agregar interacción a la columna izquierda |
| 2026-08-12 | `989b65d` | CRM leads: optimizar la velocidad al ajustar la tarjeta de un lead |
| 2026-08-12 | `8c3c21d` | CRM: no tragar el error si falla el registro del cambio de etapa en Historial |
| 2026-08-12 | `caf2ce7` | CRM leads: mover Detalles del lead al panel izquierdo, en vertical |
| 2026-08-12 | `554a95d` | Panel admin: "Leads de Datum" -> "CRM" |
| 2026-08-12 | `b7513a4` | Panel admin: usar los mismos nombres de módulo que ve un cliente |
| 2026-08-12 | `257fe64` | Leads de Datum: usar catálogo real de Inventario para "Módulos de interés" |
| 2026-08-12 | `ee95084` | CRM leads: valor estimado, prioridad, productos de interés y responsable |
| 2026-08-12 | `c4b1828` | Leads Kanban: reemplazar drag nativo por seguimiento de puntero en JS |
| 2026-08-12 | `f00558f` | CRM leads: ficha en dos columnas + papelera fuera de la esquina |
| 2026-08-12 | `a723f49` | CRM: borrar contacto/lead + historial completo (Calendar e interacciones) |
| 2026-08-11 | `a58d443` | CRM: campos obligatorios al crear un lead + historial de cambios |
| 2026-08-11 | `7da0a44` | Google Calendar: título editable, invitados y link de Meet automático |

_Se muestran los 40 más recientes de 58. Para ver todos: `git log -- src/app/(app)/admin/`._

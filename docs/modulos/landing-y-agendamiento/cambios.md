# Landing pública y agendamiento — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/page.tsx`, `src/app/landing.tsx`, `src/app/landing.css`, `src/app/agendar-widget.tsx`, `src/app/ecosistema-demo.tsx`, `src/app/terminos/`, `src/app/privacidad/`, `src/app/api/agendar/`, `src/app/api/auth/google/`, `src/lib/agendar.ts`, `src/lib/google.ts`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-22 | `6d67724` | Ventas: la tarjeta de la izquierda muestra el dinero vendido en el filtro (función nueva en la base de datos) |
| 2026-12-22 | `a8cfab1` | Google: la ruta de diagnóstico /api/auth/google/debug se queda activa (decisión de Andrés) |
| 2026-12-22 | `5b25d58` | Dorado de la marca (#9c6900) en correos y landing, sin perder legibilidad |
| 2026-11-19 | `7ad7e86` | Agregar cláusula de Facturación Electrónica al contrato y a los T&C |
| 2026-11-11 | `a2bfc02` | Conectar los 7 correos nuevos a sus disparadores reales |
| 2026-11-10 | `938b939` | Unificar cláusula de limitación de responsabilidad (contrato y T&C públicos) |
| 2026-11-10 | `429190f` | Cambiar el salto de "Nuestro ecosistema" de párrafo a <br /> |
| 2026-11-10 | `1b8597f` | Separar el texto de "Nuestro ecosistema" en dos párrafos |
| 2026-11-10 | `6e51007` | Ajustar texto de la sección "Nuestro ecosistema" en la landing |
| 2026-11-10 | `d4d0c6c` | Agregar Onboarding personalizado y Atención personalizada a los 4 planes |
| 2026-11-10 | `53952b2` | Actualizar 3 textos de la landing (hero, ecosistema, paso 2) |
| 2026-11-03 | `f04d01e` | Limpiar el código de diagnóstico temporal del login en Preview |
| 2026-10-31 | `3ee9daa` | Diagnóstico temporal: mostrar por qué la sesión no se reconoce en / |
| 2026-10-26 | `cd4d273` | Ajustar precios de los 4 planes (#169) |
| 2026-09-03 | `17d8bed` | Formulario de agendamiento: celular solo números + indicativo de país (#167) |
| 2026-09-02 | `c86c436` | Formulario de agendamiento: ocultar texto de invitación al confirmar (#165) |
| 2026-09-02 | `25b2357` | Formulario de agendamiento: "Confirmar reunión virtual" (#164) |
| 2026-09-02 | `3ff0fa5` | Formulario de agendamiento: reemplazar nota libre por módulos de interés |
| 2026-09-02 | `244fb04` | Landing: igualar tamaño de todos los botones de prueba gratis |
| 2026-09-02 | `04216fd` | Landing: agregar texto de facturación electrónica dentro de Precios |
| 2026-09-02 | `280e4cb` | Landing: un solo botón de precios en vez de 4 duplicados (#159) |
| 2026-09-02 | `93e596b` | Landing: pausar el demo de Ecosistema cuando no está en pantalla (#158) |
| 2026-09-02 | `ba21256` | Landing: pausar también el giro CSS de la esfera fuera de pantalla (#157) |
| 2026-09-02 | `85c065b` | Landing: pausar la animación del hero cuando queda fuera de pantalla |
| 2026-09-02 | `a150f1d` | Landing: disparar antes el fade-in de las secciones al hacer scroll |
| 2026-09-02 | `56f3188` | Landing: mover el giro de la esfera del hero de JS a una animación CSS |
| 2026-09-02 | `8e84b8d` | Landing: quitar el destello beige al revelar las secciones oscuras |
| 2026-08-28 | `6c1d53e` | Landing: agrandar más el ícono de llama del badge "Recomendado" |
| 2026-08-28 | `5369da9` | Landing: agrandar el ícono de llama del badge "Recomendado" |
| 2026-08-28 | `5c6c878` | Landing: corregir color del texto de transición en la demo (seguía navy) |
| 2026-08-28 | `ee21d01` | Landing: aclarar color del texto de transición en la demo del ecosistema |
| 2026-08-28 | `5c89490` | Landing: reducir el espacio vacío arriba del hero |
| 2026-08-28 | `ff9ba65` | Subir precios de los 4 planes para incluir la comisión de Bold |
| 2026-08-27 | `dcfdf33` | Landing: "Prueba gratis por 15 días" en el botón de precios (#145) |
| 2026-08-27 | `fe169d5` | Landing: acortar el botón de precios a "Prueba gratis de 15 días" (#144) |
| 2026-08-27 | `542b215` | Landing: precio y "COP / mes" en un solo renglón para los 4 planes (#143) |
| 2026-08-27 | `b46a606` | Landing: arreglar precios que se pisaban en la tabla de 4 planes (#142) |
| 2026-08-27 | `f763291` | Nueva estructura de 4 planes: Basic, Startup, Pyme, Enterprise |
| 2026-08-26 | `aa715f2` | Crear cliente: retirar página de entrada, agregar CRM/horario/días/plan (#134) |
| 2026-08-26 | `1190f95` | Agenda pop-up: arreglar salto de scroll al abrir (#133) |

_Se muestran los 40 más recientes de 117. Para ver todos: `git log -- src/app/page.tsx src/app/landing.tsx src/app/landing.css src/app/agendar-widget.tsx src/app/ecosistema-demo.tsx src/app/terminos/ src/app/privacidad/ src/app/api/agendar/ src/app/api/auth/google/ src/lib/agendar.ts src/lib/google.ts`._

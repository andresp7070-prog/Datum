# Landing pública y agendamiento

> La página pública de mercadeo (`/`), los Términos y la Política de privacidad, y el formulario de agendamiento tipo Calendly: el visitante ve horarios libres reales, agenda solo, se crea el evento en el Google Calendar conectado con Meet e invitación, y se guarda un lead en el CRM propio de Datum.

**Estado:** Construido. La landing vive en el mismo despliegue que la plataforma (cualquier cambio de diseño se explora primero como artifact y luego se porta a `landing.tsx`/`landing.css`).

**Grupo:** Comunicar

## Qué hay en esta carpeta

| Archivo | Para qué sirve |
|---|---|
| [`README.md`](README.md) | Esta página: qué es el módulo, con quién se conecta, qué cuidar y qué código tiene. |
| [`reglas.md`](reglas.md) | Las reglas y decisiones del módulo, tal como estaban escritas en `CLAUDE.md` (texto movido sin cambios). |
| [`conexiones.md`](conexiones.md) | Qué revisar si cambias algo aquí y de qué otros módulos depende. Tablas, vistas y funciones que toca. *Generado.* |
| [`integraciones-y-credenciales.md`](integraciones-y-credenciales.md) | Servicios externos, variables de entorno (solo nombres) y llaves que usa. *Generado.* |
| [`cambios.md`](cambios.md) | Historial de cambios al código del módulo, sacado de `git log`. *Generado.* |
| [`pendientes.md`](pendientes.md) | Cabos sueltos y decisiones abiertas del módulo. |

## Con quién se conecta (resumen)

**Se apoya en:** [Administrador (panel de Andrés)](../admin/README.md), [Correos transaccionales](../correos/README.md).

**Un cambio aquí puede afectar a:** [Administrador (panel de Andrés)](../admin/README.md), [CRM](../crm/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Precios, planes y el 15 % de descuento anual están en `landing.tsx` (constante PLANES): si cambian, actualizar también el contrato (`aceptar-terminos/contrato.tsx`), los T&C y "Crear cliente".
- La demostración animada (`ecosistema-demo.tsx`) todavía dibuja la etapa "Cerrado" y las "Interacciones" en su CRM de ejemplo: Andrés decidió dejarla así.
- Dorado: `#9c6900` sobre fondo claro; sobre las franjas azul marino y en el modo oscuro se usa su tono claro `#e3a748` (con `#9c6900` ahí el contraste baja a 3,6–4,0). Si agregas algo dorado, elige según el fondo: ver `docs/marca/README.md`.
- `/api/auth/google/debug` SE QUEDA activa a propósito (decisión de Andrés, 2026-12-22): al configurar Google para un cliente o para agendar llamadas, abrirla dice en un paso si las credenciales de Google llegaron a Vercel y cuál es la dirección de retorno que debe estar en Google Cloud. No muestra valores secretos, pero no pide sesión. No la borres aunque su nombre suene a temporal.

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/` | Pantalla | `page.tsx` |
| `/api/agendar/disponibilidad` | Ruta de servidor | `api/agendar/disponibilidad/route.ts` |
| `/api/agendar/reservar` | Ruta de servidor | `api/agendar/reservar/route.ts` |
| `/api/auth/google/callback` | Ruta de servidor | `api/auth/google/callback/route.ts` |
| `/api/auth/google/connect` | Ruta de servidor | `api/auth/google/connect/route.ts` |
| `/api/auth/google/debug` | Ruta de servidor | `api/auth/google/debug/route.ts` |
| `/privacidad` | Pantalla | `privacidad/page.tsx` |
| `/terminos` | Pantalla | `terminos/page.tsx` |

<details><summary>Archivos de apoyo (5): formularios, componentes y utilidades</summary>

- `agendar-widget.tsx`
- `ecosistema-demo.tsx`
- `landing.tsx`
- `lib/agendar.ts`
- `lib/google.ts`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

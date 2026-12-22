# Correos transaccionales

> Los 11 correos del ciclo de vida de un cliente (bienvenida, prueba activada, aviso 3 días antes del fin de prueba, prueba vencida, método de pago agregado, pago realizado y fallido, cambio de plan, cambio de contraseña, reunión agendada, restablecer contraseña) con diseño de marca, enviados por Resend; el de restablecer contraseña es una plantilla de Supabase Auth.

**Estado:** Los 11 están construidos y conectados; faltan por probar contra su disparador real y falta el dominio propio (hoy Resend solo envía a la cuenta de Andrés).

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

**Se apoya en:** [Administrador (panel de Andrés)](../admin/README.md), [Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md).

**Un cambio aquí puede afectar a:** [Administrador (panel de Andrés)](../admin/README.md), [Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md), [Cuenta y sesión](../cuenta-y-sesion/README.md), [Landing pública y agendamiento](../landing-y-agendamiento/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Ningún correo debe bloquear su operación principal si el envío falla.
- Colores y tipografías de los correos deben seguir la marca (ver marca/README).
- El dorado de los correos es `#9c6900` (no `#e3a748`): los correos tienen fondo claro. Una insignia dorada lleva el texto en blanco.

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/admin/correos` | Pantalla | `admin/correos/page.tsx` |
| `/api/cron/aviso-fin-prueba` | Ruta de servidor | `api/cron/aviso-fin-prueba/route.ts` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `admin/correos/actions.ts`.

<details><summary>Archivos de apoyo (2): formularios, componentes y utilidades</summary>

- `admin/correos/correos-form.tsx`
- `lib/email.ts`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

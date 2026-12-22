# Cuenta y sesión

> Iniciar sesión (una sola sesión activa por usuario), recuperar y cambiar contraseña, aceptar el contrato dentro de la plataforma, Mi cuenta, el aviso de actualizaciones, y los "candados" del layout que deciden a dónde va cada persona al entrar (empresa desactivada → cambiar contraseña → punto de venta → aceptar términos → agregar método de pago).

**Estado:** Construido.

**Grupo:** Administrar la plataforma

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

**Se apoya en:** [Administrador (panel de Andrés)](../admin/README.md), [Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md), [Correos transaccionales](../correos/README.md).

**Un cambio aquí puede afectar a:** [Cobros y suscripciones (Wompi)](../cobros-y-suscripciones/README.md), [Puntos de venta y kiosko](../puntos-de-venta/README.md), [Resumen](../resumen/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- La sesión se recuerda UN minuto en la memoria del servidor: una sesión cerrada desde otro dispositivo puede seguir entrando hasta un minuto.
- Una pantalla nueva NO hace su propio `getUser()` + `perfiles`: usa `getPerfilActual()` dentro de su tanda de consultas.

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/aceptar-terminos` | Pantalla | `aceptar-terminos/page.tsx` |
| `/auth/confirm` | Ruta de servidor | `auth/confirm/route.ts` |
| `/cambiar-password` | Pantalla | `cambiar-password/page.tsx` |
| `/cuenta` | Pantalla | `cuenta/page.tsx` |
| `/cuenta-desactivada` | Pantalla | `cuenta-desactivada/page.tsx` |
| `/login` | Pantalla | `login/page.tsx` |
| `/recuperar-password` | Pantalla | `recuperar-password/page.tsx` |
| `/restablecer-password` | Pantalla | `restablecer-password/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `aceptar-terminos/actions.ts`, `actualizaciones-actions.ts`, `cambiar-password/actions.ts`, `cuenta/actions.ts`, `login/actions.ts`, `recuperar-password/actions.ts`, `restablecer-password/actions.ts`.

<details><summary>Archivos de apoyo (7): formularios, componentes y utilidades</summary>

- `cuenta/cambiar-password-form.tsx`
- `popup-actualizacion.tsx`
- `aceptar-terminos/contrato.tsx`
- `login/boton-entrar.tsx`
- `login/campo-password.tsx`
- `components/signout-button.tsx`
- `lib/auth-errores.ts`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

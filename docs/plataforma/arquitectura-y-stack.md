# Arquitectura y stack

## Con qué está hecho

| Pieza | Qué es | Para qué se usa |
|---|---|---|
| **Next.js 16** (App Router) + **React 19** | El marco con el que se escriben las pantallas y las rutas de servidor. | Toda la aplicación y la landing pública. Esta versión de Next.js tiene cambios respecto a lo que muchos conocen: antes de programar, lee la guía correspondiente en `node_modules/next/dist/docs/` (lo pide `AGENTS.md`). |
| **Tailwind CSS 4** | Estilos. | Las pantallas de la aplicación; la landing tiene su propio `landing.css`. |
| **Supabase** | Base de datos Postgres + autenticación + almacenamiento de archivos. | Todos los datos, el inicio de sesión y la seguridad por empresa. Dos proyectos: «Datum-test-first» (pruebas) y «Datum» (producción). |
| **Vercel** | Hosting. Región `pdx1` (Portland), la misma de AWS que la base de producción. | Publica la aplicación, genera una URL de prueba (*Preview*) por cada rama y ejecuta las tareas programadas (crons). |
| **Resend** | Envío de correos. | Los 11 correos transaccionales. |
| **Wompi** | Pasarela de pagos. | Cobro automático de la suscripción. |
| **Factus** | Proveedor tecnológico de facturación electrónica. | Facturas, notas crédito y notas débito ante la DIAN. |

**Sin servidores propios que administrar.** Todo es servicio gestionado. Las versiones exactas están en `package.json`.

## Cómo se organiza el código

```
src/
  app/
    (app)/          pantallas de quien YA inició sesión (con el menú lateral): resumen, ventas, crm, inventario,
                    pyg, nomina, promociones, insights, admin, cuenta…  ← una carpeta por módulo
    api/            rutas de servidor: crons, webhook de Wompi, Google, agendamiento, Wompi (tarjeta/Bancolombia)
    login/ …        pantallas de entrada y cuenta (cambiar contraseña, aceptar términos, método de pago…)
    pedir/          kiosko de autopedido (pantalla completa, sin menú)
    landing.tsx     la página pública de mercadeo (ruta `/`)
  lib/              utilidades y lógica compartida (fecha, formato, perfil, Supabase, Wompi, Factus, correos…)
  components/       componentes sueltos que usan varios módulos
  proxy.ts          el «portero»: revisa la sesión antes de cada página
schema.sql          la base de datos completa (tablas, vistas, funciones, reglas de seguridad)
migraciones/        scripts SQL para poner al día una base que ya existe
docs/               esta documentación
```

Cada módulo es una carpeta de `src/app/(app)/` más algunos archivos de `src/lib/`. La tabla de quién es dueño de qué es [`../herramientas/modulos.json`](../herramientas/modulos.json); los README de cada módulo la muestran ya resuelta.

## Cómo viaja una petición

1. **`src/proxy.ts`** corre primero (Next.js 16 lo llama «proxy»; antes se llamaba middleware). Refresca la sesión y manda a `/login` a quien no la tenga. Son públicas: `/`, `/login`, `/recuperar-password`, `/auth/confirm`, `/terminos` y `/privacidad`. Las rutas `/api/*` y los archivos estáticos quedan fuera: cada ruta de servidor valida su propio acceso (por ejemplo, los crons revisan `CRON_SECRET`).
2. **`src/app/(app)/layout.tsx`** aplica los «candados» en este orden: sin sesión o sin perfil → `/login`; empresa desactivada → `/cuenta-desactivada`; contraseña por cambiar → `/cambiar-password`; cuenta limitada a un punto de venta → `/pedir/<punto>`; términos sin aceptar → `/aceptar-terminos`; prueba vencida y sin método de pago → `/agregar-metodo-pago`.
3. **La pantalla** pide el perfil con `getPerfilActual()` (`src/lib/empresa.ts`): UNA sola lectura que trae a la persona, su empresa, sus módulos activos y sus puntos de venta, compartida por todo lo que corre en esa petición. Si el módulo no está activo, `requerirModulo()` la manda de vuelta.
4. **Las consultas** salen con la sesión de la persona, así que las **reglas de seguridad por fila (RLS)** de Postgres filtran sin que el código tenga que acordarse: cada empresa ve solo lo suyo.
5. **Al guardar algo** corre una *acción del servidor* (`actions.ts`) que llama a una función de la base de datos cuando la operación debe ser atómica (por ejemplo `registrar_venta()` crea el cliente, la venta, las líneas y baja el inventario en un solo paso: si algo falla, no queda nada a medias).

## Los tres clientes de Supabase

| Cliente | Dónde | Cuándo se usa |
|---|---|---|
| `src/lib/supabase/server.ts` | Servidor, con la sesión de la persona | Lo normal: pantallas y acciones. Las reglas de seguridad aplican. |
| `src/lib/supabase/client.ts` | Navegador | Solo para lo que no puede pasar por el servidor. |
| `src/lib/supabase/admin.ts` (`createAdminClient()`) | Servidor, con la llave de servicio | **Se salta las reglas de seguridad.** Solo cuando no hay sesión posible (webhook, cron, visitante de la landing) o la tabla exige la llave (credenciales de Factus, estado de la suscripción). Cada uso está explicado en ese archivo; la lista de quién lo usa hoy está en [`credenciales-y-servicios.md`](credenciales-y-servicios.md). |

## Principio de portabilidad (no negociable)

- La lógica de negocio vive en **código propio** (rutas de Next.js y funciones SQL estándar), nunca en funciones exclusivas de una plataforma. No se usan *Supabase Edge Functions* para reglas de negocio centrales.
- Las reglas de seguridad por fila se escriben en **SQL estándar** dentro de `schema.sql`, no en configuración exclusiva del panel de Supabase.
- Ninguna función «mágica» de un proveedor para algo central del negocio (diagnóstico, planes, módulos): eso se reserva para detalles menores.

Por qué importa: si algún día hay que cambiar de proveedor, el negocio se va con nosotros. El texto original de la regla está en [`../../CLAUDE.md`](../../CLAUDE.md).

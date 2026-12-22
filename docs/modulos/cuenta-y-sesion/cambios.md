# Cuenta y sesión — historial de cambios

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); esto es el rastro técnico.

**Rutas que se miran:** `src/app/login/`, `src/app/cambiar-password/`, `src/app/recuperar-password/`, `src/app/restablecer-password/`, `src/app/aceptar-terminos/`, `src/app/cuenta-desactivada/`, `src/app/auth/`, `src/app/(app)/cuenta/`, `src/lib/auth-errores.ts`, `src/components/signout-button.tsx`, `src/app/(app)/actualizaciones-actions.ts`, `src/app/(app)/popup-actualizacion.tsx`.

| Fecha | Commit | Qué cambió |
|---|---|---|
| 2026-12-22 | `57ce2ea` | Pantallas menores: usan el perfil compartido (getPerfilActual) dentro de su tanda de consultas; Mi cuenta pide juntas sus tres consultas |
| 2026-11-19 | `499d7ce` | Agregar ficha de empresa en admin con activar/desactivar |
| 2026-11-19 | `7ad7e86` | Agregar cláusula de Facturación Electrónica al contrato y a los T&C |
| 2026-11-11 | `26f43e1` | Agregar estado "Esperando" al botón de login |
| 2026-11-11 | `a2bfc02` | Conectar los 7 correos nuevos a sus disparadores reales |
| 2026-11-10 | `938b939` | Unificar cláusula de limitación de responsabilidad (contrato y T&C públicos) |
| 2026-11-03 | `f04d01e` | Limpiar el código de diagnóstico temporal del login en Preview |
| 2026-10-31 | `1c42fae` | Diagnóstico: mostrar el error si falla el signOut de otras sesiones |
| 2026-10-29 | `03e4455` | Muestra el nombre del titular en los métodos de pago guardados |
| 2026-10-29 | `3eccf8b` | Bancolombia: sin ícono, nombre como texto en su lugar |
| 2026-10-29 | `0005cbd` | Agrega cobro automático con Botón Bancolombia |
| 2026-10-29 | `4752963` | Muestra la tarjeta predeterminada con logo en Mi cuenta |
| 2026-10-29 | `cb23567` | Permite guardar varias tarjetas por empresa, el cliente elige cuál usar |
| 2026-10-28 | `60df285` | Permite cambiar la tarjeta ya guardada desde Mi cuenta |
| 2026-10-26 | `cd4d273` | Ajustar precios de los 4 planes (#169) |
| 2026-10-26 | `d9b9b9f` | Aceptación del contrato dentro de la plataforma, en vez de firma física (#168) |
| 2026-08-21 | `8905de8` | Mi cuenta: "Cambiar contraseña" colapsado detrás de un botón (#110) |
| 2026-08-13 | `58d651c` | Login: una sola sesión activa por usuario |
| 2026-08-12 | `40cc234` | Cuenta: agregar cambiar contraseña, con cierre de sesión forzado |
| 2026-08-06 | `e4161ce` | Portada como diagrama de flujo de trabajo + logo en el login (#87) |
| 2026-08-05 | `bd9191a` | Reconciliar main con todo lo construido y no enviado, y traer lo que faltaba de producción (#82) |
| 2026-08-02 | `3ff9801` | Ojo para mostrar/ocultar la contraseña en el login (#70) |
| 2026-08-01 | `c3ac9be` | Correos, Mi cuenta y cron del resumen semanal (#68) |
| 2026-07-11 | `27ef66f` | Aplica la paleta minimalista (Opción C) y el redondeado de la Opción B (#63) |
| 2026-07-10 | `e567f40` | Contraseña obligatoria, ajuste de inventario, y stock/proyección en ventas e inventario (#56) |
| 2026-07-09 | `9c33101` | Aumenta el redondeo de esquinas en toda la aplicación (#48) |
| 2026-07-06 | `ede7811` | Hotfix: elimina archivos obsoletos que competían con la ruta / |
| 2026-07-06 | `eba88d8` | Fase 2: layout autenticado con barra lateral y pantalla de Agregar venta |
| 2026-07-05 | `4e3df78` | Fase 1: cimientos del proyecto (Next.js + Supabase Auth) |
| 2026-07-04 | `a5a2d6d` | Fase 1: proyecto Next.js con Supabase Auth (login) y RLS-ready |

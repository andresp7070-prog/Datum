# Plataforma — lo técnico que comparten todos los módulos

«Plataforma» es todo lo que no pertenece a un solo módulo: la base de datos y su seguridad, el perfil de cada persona, el menú, las utilidades de `src/lib/`, los ambientes y los servicios externos. Un cambio aquí puede afectar a **todos** los módulos, así que se hace con más cuidado.

## Qué hay en esta carpeta

| Archivo | Para qué sirve |
|---|---|
| [`arquitectura-y-stack.md`](arquitectura-y-stack.md) | Con qué está hecho, cómo se organiza el código y cómo viaja una petición desde que alguien abre la página. |
| [`base-de-datos-y-seguridad.md`](base-de-datos-y-seguridad.md) | `schema.sql`, el tope de 1.000 filas, los índices y la seguridad por empresa y de las vistas. *(Texto movido de `CLAUDE.md`.)* |
| [`ambientes-y-flujo-de-trabajo.md`](ambientes-y-flujo-de-trabajo.md) | Pruebas vs. producción, cómo se publica un cambio y qué hace (y qué NO hace) fusionar a `main`. |
| [`fechas-y-horas.md`](fechas-y-horas.md) | Todo el producto trabaja en hora de Colombia: las reglas para no equivocarse con un día. *(Texto movido.)* |
| [`velocidad-y-rendimiento.md`](velocidad-y-rendimiento.md) | Qué se midió, qué se arregló y las reglas para que las pantallas no vuelvan a ser lentas. *(Texto movido.)* |
| [`pantallas-y-celular.md`](pantallas-y-celular.md) | El menú ☰ del celular y las reglas para que ninguna pantalla se salga por los lados en pantallas chicas (2026-12-23). |
| [`credenciales-y-servicios.md`](credenciales-y-servicios.md) | Todos los servicios externos, variables de entorno (solo nombres), llaves en la base de datos, usos de la llave de servicio y tareas programadas. *(Generado.)* |
| [`cambios.md`](cambios.md) | Historial de cambios al código compartido, de `git log`. *(Generado.)* |
| [`pendientes.md`](pendientes.md) | Cabos sueltos de la plataforma. |

## Las reglas que más se rompen (resumen — el texto completo está en los archivos de arriba)

1. **Cada empresa ve solo lo suyo.** Las reglas de seguridad por fila (RLS) lo garantizan; nunca se esquivan con la llave de servicio desde el navegador. En una política, las funciones de seguridad siempre van envueltas: `(select mi_empresa_id())`.
2. **Todo cambio a `schema.sql` se corre a mano en las DOS bases de datos** (la de pruebas y la de producción). Fusionar a `main` nunca toca ninguna base.
3. **Una consulta que pueda traer más de 1.000 filas se pagina o se suma en SQL**: Supabase corta en 1.000 sin avisar.
4. **Días y horas: siempre por `src/lib/fecha.ts`**, nunca `new Date().toISOString().slice(0, 10)`.
5. **Una pantalla nueva usa `getPerfilActual()`** (una sola lectura del perfil por petición) y mete sus consultas en un solo `Promise.all`.
6. **Toda vista (`vista_*`) lleva `security_invoker = true`**, y `create or replace view` lo borra: hay que volver a ponerlo.
7. **Nunca valores de llaves en este repositorio** (es público): solo nombres y dónde viven.
8. **La lógica de negocio vive en código propio**, no en funciones exclusivas de un proveedor (principio de portabilidad).

Las reglas 1, 2 y 8 y todo el flujo de publicación están también en [`../../CLAUDE.md`](../../CLAUDE.md), porque aplican siempre.

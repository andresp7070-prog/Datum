# Ambientes y flujo de trabajo

> El texto **obligatorio y completo** de estas reglas está en [`../../CLAUDE.md`](../../CLAUDE.md), sección «Ambiente de pruebas»: se quedó allí a propósito porque son reglas que siempre aplican y quien trabaja en el proyecto las tiene que tener a la vista. Esta página es el resumen para entenderlas rápido; si choca con `CLAUDE.md`, manda `CLAUDE.md`.

## Los dos ambientes

| | **Production** (lo que ven los clientes) | **Preview** (pruebas) |
|---|---|---|
| Qué rama lo despliega | `main` | Cualquier otra rama (genera sola una URL nueva cada vez que se empuja un cambio) |
| Base de datos (Supabase) | «Datum» (West US, Oregón) — datos reales | «Datum-test-first» (East US, Virginia) — sin ningún cliente real |
| Wompi | Llaves de producción (`_prod_`) | Llaves de Sandbox (`_test_`) |
| Factus | `FACTUS_BASE_URL` de producción | `FACTUS_BASE_URL` del sandbox |
| `SUPER_ADMIN_USER_ID` | El UUID de Andrés en la base «Datum» | El UUID de Andrés en «Datum-test-first» (**es otro**: cada proyecto de Supabase tiene su propio `auth.users`) |

Todas las variables de entorno se configuran en Vercel con un valor distinto por ambiente. Los nombres (nunca los valores) están en [`credenciales-y-servicios.md`](credenciales-y-servicios.md).

**Ojo con Preview:** Vercel protege esas URLs con su propio candado, así que el webhook de Wompi no les llega sin el parámetro `x-vercel-protection-bypass` (Settings → Deployment Protection → *Protection Bypass for Automation*). Y como las funciones de Vercel están en Portland y la base de pruebas en Virginia, las pantallas de Preview van más lentas que las de producción: es esperado.

## Cómo se publica un cambio (la regla de siempre)

1. **Nunca se trabaja directo sobre `main`.** Se desarrolla en una rama aparte, se prueba en la URL de Preview que esa rama genera sola (datos y pagos de mentira) y solo se fusiona a `main` —lo que de verdad despliega a producción— una vez probado y aprobado.
2. **Solo el chat «Datum» aplica cambios a `main`** (decidido 2026-12-21). Las sesiones y personas que trabajan en Oficina Datum nunca fusionan ni empujan a este repositorio.
3. Antes de subir código se corren `tsc`, `eslint` y `npm run build`, y todo SQL se prueba primero en una copia local de Postgres.
4. Antes de dar un cambio por bueno se revisa **qué otros módulos y pantallas se conectan con lo que se tocó** ([`../mapa-de-impacto.md`](../mapa-de-impacto.md) y el `conexiones.md` del módulo) y se cuenta qué se revisó, qué se probó de verdad y qué no se pudo probar.

> **Excepción temporal, vigente hasta nuevo aviso (2026-12-16):** mientras se revisan los módulos y no hay clientes reales, todo va directo a `main` apenas queda listo (se commitea en la rama de trabajo, se fusiona a `main` con avance rápido y se sube) y se actualizan las dos bases a la par. **Lo que no cambia:** las pruebas, el SQL a mano en las dos bases, y que el código que **depende de un SQL nuevo** no se fusiona a `main` hasta que Andrés confirme que el SQL ya corrió en las dos. Se desactiva cuando haya clientes reales o cuando Andrés avise. Ver el texto completo en `CLAUDE.md`.

## Lo que fusionar a `main` NO hace (aprendido de la mala manera)

Fusionar una rama a `main` despliega el **código**, pero **no toca ninguna base de datos**. Si el cambio también necesitaba algo en `schema.sql` (una columna, función, vista o trigger nuevo), ese cambio se corre **a mano**, aparte, contra «Datum-test-first» **y** contra «Datum» (producción). Haberlo probado en Preview solo confirma que funciona contra la base de pruebas. Esto ya hizo que producción se desincronizara de `schema.sql` durante meses (y, el 2026-12-15, rompió todo el Historial de Ventas por dos tablas que nunca se habían creado en producción).

Y volver a correr `schema.sql` completo **no** sirve para poner al día una base que ya existe: `create table if not exists` no hace nada si la tabla existe. Por eso cada cambio de esquema que sea un `alter table`, una función, un trigger o una vista nueva se entrega como un script aparte en `migraciones/` (con una consulta de comprobación al final), se corre primero en la base de pruebas y después en producción, y se confirma el resultado antes de fusionar el código que lo usa.

## Lista de comprobación antes de dar por terminado un cambio

- [ ] ¿`tsc`, `eslint` y `npm run build` pasan?
- [ ] ¿Revisé el `conexiones.md` del módulo y el [mapa de impacto](../mapa-de-impacto.md)? ¿Qué otro módulo podía romperse?
- [ ] ¿Cambió `schema.sql`? → script en `migraciones/`, probado en una copia local, corrido en las dos bases y confirmado **antes** de fusionar el código que lo usa.
- [ ] ¿Agregué una tabla, función, pantalla, variable de entorno o módulo? → `modulos.json` y `python3 docs/herramientas/actualizar_mapas.py`.
- [ ] ¿Cambió una regla o una decisión? → se editó el `reglas.md` del módulo en el mismo cambio.
- [ ] ¿Cambió un precio, un plan o un texto legal? → contrato, Términos públicos y landing dicen lo mismo.
- [ ] ¿Escribí alguna llave, contraseña o token en un archivo? **No debe haber ninguna.**

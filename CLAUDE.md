# CLAUDE.md

Contexto del proyecto para Claude Code. Este archivo se actualiza a medida que el negocio y la aplicación avanzan — no es estático, edítalo cuando algo cambie.

## Dónde está cada cosa (leer primero)

Hasta el 2026-12-22 este archivo tenía casi todo el proyecto (~400 KB). Se dividió **sin cambiar ni una palabra** y se movió a [`docs/`](docs/README.md), una carpeta por módulo, para encontrar rápido lo que buscas. **Aquí quedan solo las reglas que siempre aplican** (cómo trabajamos, cómo se publica, qué nunca se rompe) y este índice. El `CLAUDE.md` de antes, completo, sigue en el historial de git (`git log --follow -- CLAUDE.md`).

| Vas a… | Lee |
|---|---|
| Entender todo el mapa (mapa mental, módulos, qué leer según la tarea) | [`docs/README.md`](docs/README.md) |
| Tocar un módulo | `docs/modulos/<módulo>/` → `README.md`, `reglas.md`, `conexiones.md` (qué más revisar), `pendientes.md` |
| Saber qué otros módulos revisar al cambiar uno | [`docs/mapa-de-impacto.md`](docs/mapa-de-impacto.md) |
| Cambiar la base de datos, o entender la seguridad por empresa | [`docs/plataforma/base-de-datos-y-seguridad.md`](docs/plataforma/base-de-datos-y-seguridad.md) |
| Usar un servicio externo o una llave (solo nombres, nunca valores) | [`docs/plataforma/credenciales-y-servicios.md`](docs/plataforma/credenciales-y-servicios.md) y el `integraciones-y-credenciales.md` del módulo |
| Mostrar o guardar fechas y horas | [`docs/plataforma/fechas-y-horas.md`](docs/plataforma/fechas-y-horas.md) |
| Que una pantalla cargue más rápido | [`docs/plataforma/velocidad-y-rendimiento.md`](docs/plataforma/velocidad-y-rendimiento.md) |
| Que una pantalla se vea bien en el celular (el menú ☰, qué no estirar) | [`docs/plataforma/pantallas-y-celular.md`](docs/plataforma/pantallas-y-celular.md) |
| Publicar un cambio | La sección «Ambiente de pruebas» de este archivo y [`docs/plataforma/ambientes-y-flujo-de-trabajo.md`](docs/plataforma/ambientes-y-flujo-de-trabajo.md) |
| Planes, precios, contrato, términos | [`docs/empresa/planes-y-precios.md`](docs/empresa/planes-y-precios.md) y [`docs/empresa/legal-y-contratos.md`](docs/empresa/legal-y-contratos.md) (esta última, lista para copiar y pegar a un asesor legal) |
| Qué módulos existen y su estado | [`docs/empresa/modulos-y-estado.md`](docs/empresa/modulos-y-estado.md) |
| Marca, colores, tipografías, logo | [`docs/marca/README.md`](docs/marca/README.md) (el brand book está en `Oficina-Datum/MARCA.md`) |
| Qué está pendiente | [`docs/pendientes.md`](docs/pendientes.md) (índice) |
| Incorporar a alguien nuevo | [`docs/equipo/incorporacion.md`](docs/equipo/incorporacion.md) |
| Proteger las cuentas del equipo (verificación en dos pasos) | [`docs/equipo/seguridad-de-cuentas.md`](docs/equipo/seguridad-de-cuentas.md) |

**Los módulos** (cada uno es `docs/modulos/<nombre>/`): `resumen`, `ventas`, `crm`, `inventario`, `pyg`, `nomina`, `promociones`, `panel-de-control`, `devoluciones-y-garantias`, `apartados`, `puntos-de-venta`, `facturacion-electronica`, `cobros-y-suscripciones`, `admin`, `landing-y-agendamiento`, `correos`, `cuenta-y-sesion`, `importacion-de-datos`.

### Nombres antiguos de sección (los comentarios del código dicen «ver CLAUDE.md, sección X»)

| Si el comentario dice… | Está hoy en… |
|---|---|
| «Cobros» | [`docs/modulos/cobros-y-suscripciones/reglas.md`](docs/modulos/cobros-y-suscripciones/reglas.md) (el «Cobro variable por uso» de facturación: [`docs/modulos/facturacion-electronica/reglas.md`](docs/modulos/facturacion-electronica/reglas.md)) |
| «Planes y precios» | [`docs/empresa/planes-y-precios.md`](docs/empresa/planes-y-precios.md) |
| «Datos con impacto legal» | [`docs/empresa/legal-y-contratos.md`](docs/empresa/legal-y-contratos.md) |
| «Pendientes», «Facturación electrónica — Factus» | el `pendientes.md` de cada carpeta; Factus en [`docs/modulos/facturacion-electronica/pendientes.md`](docs/modulos/facturacion-electronica/pendientes.md); índice en [`docs/pendientes.md`](docs/pendientes.md) |
| «Devoluciones y garantías», «Usar un cupón en una venta» | [`docs/modulos/devoluciones-y-garantias/reglas.md`](docs/modulos/devoluciones-y-garantias/reglas.md) y [`docs/modulos/ventas/reglas.md`](docs/modulos/ventas/reglas.md) |
| «Formulario de agendamiento», «Landing pública» | [`docs/modulos/landing-y-agendamiento/reglas.md`](docs/modulos/landing-y-agendamiento/reglas.md) |
| «Lista completa de correos transaccionales» | [`docs/modulos/correos/reglas.md`](docs/modulos/correos/reglas.md) |
| «Fechas y horas» | [`docs/plataforma/fechas-y-horas.md`](docs/plataforma/fechas-y-horas.md) |
| «Velocidad de carga de las pantallas» | [`docs/plataforma/velocidad-y-rendimiento.md`](docs/plataforma/velocidad-y-rendimiento.md) |
| «Base de datos», «Seguridad de las vistas», «Tope de 1.000 filas» | [`docs/plataforma/base-de-datos-y-seguridad.md`](docs/plataforma/base-de-datos-y-seguridad.md) |
| «CRM», «Inventario», «Nómina», «Apartados», «Estado de pérdidas y ganancias», «Panel de control», «Descuentos y promociones», «Migración de datos», «Cuenta y sesión», «/resumen», «Los dos módulos de la aplicación» | el `reglas.md` de ese módulo |

La tabla completa, sección por sección, está en [`docs/README.md`](docs/README.md) → «Dónde quedó cada sección de CLAUDE.md».


## El negocio, en una frase
Diagnóstico personalizado + plataforma propia de gestión para pymes colombianas: ventas, CRM, inventario, estado de pérdidas y ganancias, proyecciones e insights en un solo lugar, sin que la empresa necesite un equipo de BI interno.

## Quién soy (la persona con la que hablas)
No tengo experiencia técnica. Explica en español simple, sin dar por hecho que conozco jerga. Antes de cambios grandes (nueva tabla, nueva dependencia, reestructurar algo existente), pregúntame primero y explica el porqué en una frase.

## Cómo trabajar conmigo
- Sesiones cortas, un objetivo claro cada vez. Mejor "agrega la tabla de contactos con su formulario de creación" que "construye todo el CRM".
- Muéstrame qué vas a cambiar antes de tocar archivos.
- **Revisar siempre las conexiones antes de dar un cambio por bueno (pedido explícito de Andrés, 2026-12-17 — vale para TODOS los cambios, sin excepción):** nada se toca "de a una sola pieza". Antes de subir cualquier cambio hay que mirar qué otras pantallas, funciones SQL, vistas, exportaciones y módulos se conectan con lo que se tocó (buscando con `grep` quién usa esa tabla, columna, función o componente), comprobar que siguen funcionando igual, y decirle a Andrés qué se revisó, qué se probó de verdad y qué no se pudo probar. Si algo conectado queda afectado, se avisa y se decide con él — nunca se deja pasar en silencio, ni siquiera si el problema ya existía antes del cambio (se anota como pendiente). Preferir siempre la forma que toque menos cosas: por ejemplo, una consulta aparte que, si falla, no rompe la pantalla (en vez de meter el dato dentro de la consulta principal), o una regla en el código de la aplicación (en vez de cambiar una función de la base de datos que hay que correr a mano en las dos bases).
- Si algo no está en este archivo y no sabes qué decisión tomar, pregúntame — no asumas.
- **Dónde buscar y dónde escribir (agregado 2026-12-22):** «este archivo», en las reglas de arriba, incluye ahora la carpeta `docs/` (ver el índice de abajo): si algo no está ni aquí ni allá, pregunta. Cuando cambie una regla, edítala en el `reglas.md` del módulo (o en el archivo de `docs/plataforma/` o `docs/empresa/` que corresponda) **en el mismo cambio**; si agregas una tabla, función, pantalla, variable de entorno o módulo, corre `python3 docs/herramientas/actualizar_mapas.py`. **Nunca escribas el valor de una llave, contraseña o token en ningún archivo: este repositorio es público.**

## Stack
- Next.js (React) + Tailwind CSS
- Supabase: base de datos Postgres + autenticación
- Vercel: hosting
- Sin servidores propios que administrar

## Ambiente de pruebas (agregado 2026-10-28)
Antes de esto, probar algo nuevo significaba hacerlo directo contra la base de datos y las cuentas reales, sin margen para que algo saliera mal. Ya no — y esto sirve para cualquier desarrollo futuro, no solo para Wompi: una futura plantilla de restaurantes, o cualquier otro desarrollo a la medida, se prueba primero acá.

- **Un segundo proyecto de Supabase ("Datum-test-first")**, vacío, con el mismo `schema.sql` corrido ahí — una base de datos real pero sin ningún cliente de verdad.
- **Vercel ya separa "Production" (la rama `main`, lo que ven los clientes) de "Preview" (cualquier otra rama — genera sola una URL nueva cada vez que se empuja un cambio)** — no hizo falta crear un proyecto de Vercel aparte. Las variables de entorno tienen un valor distinto por ambiente: en Production, el proyecto de Supabase real y las llaves de Wompi reales (`_prod_`); en Preview, "Datum-test-first" y las llaves de Sandbox de Wompi (`_test_`).
- **`SUPER_ADMIN_USER_ID` también es distinto por ambiente (descubierto 2026-11-19, al entrar a `/admin` en Preview y quedar rebotando sin poder entrar — ver `requerirAdmin()` en `src/lib/empresa.ts`).** Esta variable guarda el UUID exacto de la cuenta de Andrés dentro de Supabase Auth, para que el panel de administrador sea siempre de una sola persona. Pero cada proyecto de Supabase tiene su propio `auth.users` — la misma cuenta (mismo correo) tiene un UUID distinto en "Datum-test-first" que en producción. Si el valor en Preview es el UUID de producción (o no está puesto), `requerirAdmin()` nunca reconoce a Andrés ahí y lo manda de vuelta a `/resumen` cada vez que intenta entrar a `/admin`. **Arreglo:** en el proyecto "Datum-test-first" → Authentication → Users, copiar el "User UID" de la cuenta de Andrés, y ponerlo en Vercel como el valor de `SUPER_ADMIN_USER_ID` específicamente para el ambiente Preview — sin tocar el de Production, que se queda con el UUID de producción. Mismo caso aplica a `src/lib/agendar.ts` (el formulario público de agendamiento), que usa la misma variable.
- **Regla de ahora en adelante: nunca trabajar directo sobre `main`.** Todo cambio se desarrolla en una rama aparte, se prueba en la URL de Preview que esa rama genera sola (datos y pagos de mentira, sin ningún riesgo), y solo se fusiona a `main` — lo que de verdad despliega a producción — una vez probado y aprobado.
- **Quién puede aplicar cambios a `main` (decidido 2026-12-21, Andrés): solo este chat (el chat "Datum").** Las sesiones y las personas que trabajan en Oficina Datum (repositorio aparte, `Oficina-Datum`) leen este `CLAUDE.md` como fuente de verdad pero nunca fusionan ni empujan a este repositorio: lo que produzcan para el producto (textos del contrato o de los T&C, correos, diseños, decisiones) lo entregan como archivo en `Oficina-Datum` o como mensaje a Andrés, y este chat lo revisa con él y lo aplica. **La garantía real no es esta regla sino GitHub:** quien trabaja en Oficina no es colaborador de este repositorio, así que no puede escribir en él (hoy es público: cualquiera puede leerlo, pero solo los colaboradores pueden empujar). **Ojo si alguien se agrega alguna vez como colaborador de este repositorio:** en repositorios de cuenta personal GitHub no tiene "solo lectura" — todo colaborador puede escribir, `main` incluido (y la protección de ramas para repositorios privados de cuenta personal no está garantizada en el plan gratuito; no se pudo confirmar) — avisar a Andrés antes. Lo mismo vale al revés: la regla equivalente quedó escrita en el `CLAUDE.md` de `Oficina-Datum`.
- **⚠️ Excepción temporal, vigente hasta nuevo aviso de Andrés (2026-12-16): durante la revisión de módulos, TODO va directo a `main`.** Como todavía no hay clientes reales, Andrés decidió que mientras se revisan y arreglan los módulos no hace falta la rama aparte, ni la URL de Preview, ni pedirle permiso para cada fusión: cada cambio (código, `schema.sql`, `CLAUDE.md`) se commitea y se sube a `main` apenas queda listo — "hasta nuevo aviso, todo va a main". La rama de trabajo de la sesión (`claude/new-session-…`) se sigue usando para commitear, pero se fusiona a `main` (avance rápido) y se empuja de inmediato, sin preguntar. **Lo que NO cambia:** (1) todo cambio de `schema.sql` se corre a mano en las DOS bases — Datum-test-first y Datum (producción) — a la par, para que queden siempre iguales (ya no hay que esperar a que el test salga bien antes de pasar a producción); fusionar a `main` sigue sin tocar ninguna base de datos. (2) Antes de subir código, igual se corre `tsc`, `eslint` y `npm run build`, y todo SQL se prueba primero en una copia local de Postgres — que ahora no haya Preview no quita la revisión. (3) Se sigue explicando en español simple y preguntando antes de cambios grandes (tabla nueva, dependencia nueva, reestructurar algo). (4) Antes de dar un cambio por bueno se revisa qué otros módulos y pantallas se conectan con lo que se tocó, y se le cuenta a Andrés qué se revisó (ver "Cómo trabajar conmigo"). **Esto se desactiva cuando haya clientes reales o cuando Andrés avise** — ahí se vuelve a la regla de arriba (rama → Preview → `main` con aprobación). Si no estás seguro de si esta excepción sigue vigente, pregúntale antes de subir algo a `main`.
- **Lo que fusionar a `main` NO hace, nunca (aprendido de la mala manera, 2026-10-30):** fusionar una rama a `main` despliega el CÓDIGO a producción, pero no toca la base de datos. Si esa rama también necesitaba un cambio en `schema.sql` (una columna, función, vista o trigger nuevo), ese cambio no se aplica solo — hay que correrlo A MANO, aparte, contra el proyecto de Supabase de PRODUCCIÓN ("Datum", no "Datum-test-first"). Haberlo probado en Preview solo confirma que funciona contra "Datum-test-first", nunca contra producción. Esto hizo que producción se desincronizara de `schema.sql` durante meses sin que nadie lo notara, hasta que un error real la delató (ver "Base de datos" más abajo). Regla de ahora en adelante: cada vez que `schema.sql` cambie, correr ese mismo cambio contra producción también — antes o justo después de fusionar a `main`, nunca asumir que ya quedó aplicado solo.

## Principio de portabilidad (no negociable)
- La lógica de negocio vive en código propio (rutas de Next.js), nunca en funciones exclusivas de la plataforma. No usar Supabase Edge Functions para reglas de negocio centrales.
- Row Level Security se define en SQL estándar, no en configuración exclusiva del panel de Supabase.
- Ninguna función "mágica" exclusiva de un proveedor para algo central del negocio (diagnóstico, planes, módulos). Eso se reserva para detalles menores.

## Multi-tenant: la regla que nunca se rompe
Cada empresa cliente ve solo sus propios datos. Ya está resuelto vía Row Level Security (funciones `mi_empresa_id()` y `es_admin()` en el esquema). Al escribir una política nueva, esas funciones van SIEMPRE envueltas — `(select mi_empresa_id())`, nunca `mi_empresa_id()` suelta (ver "Velocidad de carga de las pantallas"). Nunca escribas una consulta que la esquive — por ejemplo, usando la service role key desde el cliente. Si una función de verdad necesita más privilegios, dilo explícitamente y explica por qué antes de hacerlo.

## Reglas técnicas que siempre aplican (resumen — el detalle y el porqué están en `docs/plataforma/`)

El esquema completo vive en `schema.sql`, en la raíz del proyecto. Ejecútalo tal cual en Supabase antes de escribir código que dependa de estas tablas. No lo modifiques sin decírmelo explícitamente primero — si hace falta un cambio, proponlo y espera mi confirmación.

**Ojo: "ejecutar schema.sql tal cual" NO sirve para poner al día una base de datos que ya existe (descubierto 2026-10-30).** `create table if not exists` no hace nada si la tabla ya existe — así que si una columna se agregó editando directo el `create table` original en vez de un `alter table` aparte (pasó varias veces a lo largo de este archivo), volver a correr el archivo completo nunca la agrega a una base ya creada. Así quedó producción desincronizada de este archivo durante meses: faltaban columnas enteras de `suscripciones`/`suscripcion_cobros`, la tabla `metodos_pago` completa, la columna `ventas.numero_venta`, y 4 funciones tenían versiones viejas de sus parámetros sin borrar (el error real que lo sacó a la luz: "No se pudo crear la suscripción: Could not find the 'facturacion' column"). Ya se hizo la revisión completa y producción quedó al día (2026-10-30) — pero de ahora en adelante, cualquier cambio a este archivo que sea un `alter table add column`, `create or replace function`, `create trigger` o `create view` nuevo hay que correrlo a mano en Supabase, tanto en "Datum-test-first" como en producción ("Datum") — nunca asumir que uno de los dos ya quedó al día porque el otro lo está. Ver también la nota en "Ambiente de pruebas" sobre qué NO hace fusionar a `main`.

- **Toda vista (`vista_*`) lleva `security_invoker = true`**, y `create or replace view` lo BORRA: hay que volver a ponerlo. Toda tabla nueva trae su `enable row level security` y sus políticas escritas. En una política, las funciones de seguridad siempre van envueltas: `(select mi_empresa_id())`, nunca suelta. Detalle: [`docs/plataforma/base-de-datos-y-seguridad.md`](docs/plataforma/base-de-datos-y-seguridad.md).
- **Supabase corta en 1.000 filas por consulta, sin avisar.** Toda consulta que pueda traer más se pagina (`.range()` o `leerTodas()`), o mejor, se suma en SQL (vista o función). Nunca bajar todas las filas a la pantalla para sumarlas.
- **Días y horas: todo en hora de Colombia, siempre por `src/lib/fecha.ts`.** Nunca `new Date().toISOString().slice(0, 10)`, ni `getFullYear()/getMonth()/getDate()`, ni `new Date("YYYY-MM-DDTHH:mm")` sin zona. Detalle: [`docs/plataforma/fechas-y-horas.md`](docs/plataforma/fechas-y-horas.md).
- **Pantalla nueva: `getPerfilActual()`** (`src/lib/empresa.ts`) —una sola lectura del perfil por petición—, dentro del mismo `Promise.all` que las demás consultas; no su propio `getUser()` + `from("perfiles")`. Detalle: [`docs/plataforma/velocidad-y-rendimiento.md`](docs/plataforma/velocidad-y-rendimiento.md).
- **La llave de servicio (`createAdminClient()`) se salta las reglas de seguridad:** solo en código de servidor, solo cuando no hay sesión posible o la tabla la exige, y cada uso nuevo se documenta en `src/lib/supabase/admin.ts`. Quién la usa hoy: [`docs/plataforma/credenciales-y-servicios.md`](docs/plataforma/credenciales-y-servicios.md).
- **Un precio, un plan o un texto legal nunca se cambia en un solo lugar:** landing, «Crear cliente» y contrato dicen lo mismo; y las cláusulas que existen en el contrato y en los Términos públicos se mantienen iguales en sustancia. Detalle: [`docs/empresa/`](docs/empresa/README.md).

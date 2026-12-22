# Puntos de venta y kiosko — reglas y decisiones

> **Este módulo no tenía sección propia en `CLAUDE.md`.** Lo de abajo se escribió el 2026-12-22 leyendo el código, `schema.sql` y lo que `CLAUDE.md` decía de pasada (en «Velocidad de carga» y «Seguridad de las vistas»). Cuando se decida algo nuevo sobre puntos de venta, anótalo aquí.
> Con quién se conecta: [`conexiones.md`](conexiones.md) · vista general: [`README.md`](README.md).

## Qué son los puntos de venta

Una empresa puede tener varios locales. Cada uno es una fila de `puntos_venta` (nombre y si está activo). **La mayoría de las empresas no usa puntos de venta**: para ellas todo funciona como siempre, sin selector y sin filtro. Es una función para quien de verdad tiene varios locales.

## Tres tipos de cuenta

Lo decide `perfiles.punto_venta_id` y la empresa (`src/lib/puntos.ts`, función `decidirContexto`):

| Cuenta | Qué ve | Cómo se elige el punto |
|---|---|---|
| **Empresa sin puntos de venta** (el caso normal) | Toda la empresa, sin selector. | No aplica. |
| **Cuenta general de una empresa con puntos activos** | Todos los puntos combinados, o uno solo si lo elige. | Con el selector de la barra lateral (`punto-selector.tsx`). La elección se guarda en la cookie `datum_punto_venta` durante un año; si la cookie ya no apunta a un punto válido, se vuelve a «todos». |
| **Cuenta limitada a un punto** (`perfiles.punto_venta_id` con valor) | Solo ese punto, sin selector. **Ni siquiera entra a las pantallas normales**: el layout de `(app)` la manda al kiosko de su punto (`/pedir/<punto>`). | Fijo. |

El punto elegido filtra Ventas, Inventario, P y G, Apartados, Resumen y Panel de control.

## Dónde se guarda el punto

Seis tablas tienen `punto_venta_id`: `perfiles`, `ventas`, `inventario_items`, `apartados`, `finanzas_movimientos` y `promociones`. Las **reglas de seguridad** de cuatro de ellas (`ventas`, `inventario_items`, `finanzas_movimientos` y `apartados`) hacen cumplir el límite: si la cuenta está limitada a un punto (`mi_punto_venta_id()` no es nulo), solo ve las filas de ese punto; si no, ve toda la empresa. En `promociones` la columna existe pero la regla de seguridad no filtra por punto.

En las vistas y consultas que agrupan por punto (por ejemplo `vista_estado_resultados`), el punto se compara con `is not distinct from` y no con `=`, para que una empresa sin puntos (`null` contra `null`) siga sumando bien.

## El kiosko `/pedir/[puntoId]`

- Es una **pantalla de autopedido a la medida de un cliente puntual** (Café del Mensajero, punto Florida), **no un módulo estándar** de la plataforma. Quien lo necesite en otra empresa pide desarrollo a la medida (se cobra aparte, ver [`../../empresa/planes-y-precios.md`](../../empresa/planes-y-precios.md)).
- Vive **fuera de `(app)`** a propósito: es pantalla completa, sin barra lateral ni menú, pensada para quedar fija en una tablet en el punto de venta.
- **Exige sesión:** reutiliza el login normal de la empresa y la tablet queda con la sesión abierta todo el día. No existe un modo anónimo.
- Muestra el catálogo del punto (`inventario_items`, con fotos firmadas) y guarda el pedido llamando a `registrar_venta()`, la misma función de «Agregar venta».
- La sesión de la tablet es una cuenta limitada a ese punto: por eso solo puede ver y vender lo de su punto.

## Reglas para quien toque esto

- Una pantalla nueva debe suponer que una cuenta limitada **no la verá**.
- Si filtras por punto, usa `contextoPuntoDelPerfil(supabase, perfil)` (decide el punto a partir de los puntos que ya vienen en el perfil, sin una consulta extra); `obtenerContextoPunto()` queda para rutas y acciones que no tienen el perfil a mano.
- Una tabla nueva con datos por local necesita su `punto_venta_id` **y** su regla de seguridad; si solo agregas la columna, la cuenta limitada ve (o escribe) filas de otros puntos.

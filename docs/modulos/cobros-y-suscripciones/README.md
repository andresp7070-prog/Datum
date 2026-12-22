# Cobros y suscripciones (Wompi)

> Cobro automático mensual (o anual) de la suscripción de cada empresa con Wompi: la empresa agrega su tarjeta o su cuenta Bancolombia dentro de la plataforma (el dato sensible vive en Wompi, nunca en Datum), un cron diario cobra a quien le toca y un webhook confirma el resultado y lo registra como ingreso (y la comisión como gasto) en las finanzas de Datum.

**Estado:** Construido y confirmado de punta a punta en sandbox. Falta registrar el webhook en producción (espera al dominio real) y probar una compra real.

**Grupo:** Cobrar y facturar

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

**Se apoya en:** [Administrador (panel de Andrés)](../admin/README.md), [Correos transaccionales](../correos/README.md), [Cuenta y sesión](../cuenta-y-sesion/README.md).

**Un cambio aquí puede afectar a:** [Administrador (panel de Andrés)](../admin/README.md), [Correos transaccionales](../correos/README.md), [Cuenta y sesión](../cuenta-y-sesion/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Un cliente NO puede escribir su propia fila de `suscripciones` (decide si puede usar la plataforma): solo la llave de servicio (webhook, cron, guardar método de pago).
- En Preview (Vercel) el webhook de Wompi necesita el parámetro de bypass de la protección de Vercel o nunca llega.
- Pasar la cuenta de Nequi (destino del dinero) de "bajo monto" a "cuenta de ahorros" antes de que varios clientes paguen el mismo mes.

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/agregar-metodo-pago` | Pantalla | `agregar-metodo-pago/page.tsx` |
| `/api/cron/cobro-suscripciones` | Ruta de servidor | `api/cron/cobro-suscripciones/route.ts` |
| `/api/webhooks/wompi` | Ruta de servidor | `api/webhooks/wompi/route.ts` |
| `/api/wompi/bancolombia-callback` | Ruta de servidor | `api/wompi/bancolombia-callback/route.ts` |
| `/api/wompi/guardar-metodo-pago` | Ruta de servidor | `api/wompi/guardar-metodo-pago/route.ts` |
| `/metodos-pago` | Pantalla | `metodos-pago/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `agregar-metodo-pago/actions.ts`, `metodos-pago/actions.ts`.

<details><summary>Archivos de apoyo (7): formularios, componentes y utilidades</summary>

- `agregar-metodo-pago/formulario-bancolombia.tsx`
- `agregar-metodo-pago/formulario-metodo-pago.tsx`
- `agregar-metodo-pago/selector-metodo-pago.tsx`
- `metodos-pago/lista-metodos-pago.tsx`
- `components/logo-tarjeta.tsx`
- `lib/metodos-pago.ts`
- `lib/wompi.ts`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

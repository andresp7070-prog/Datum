# Guía de incorporación — para quien llega nuevo al equipo

Esta guía te lleva de «no sé qué es Datum» a «puedo hacer un cambio sin romper nada». No hace falta saber programar para leer las dos primeras partes.

## 1. Entiende el negocio (15 minutos)

1. [`../README.md`](../README.md) — el mapa de toda la documentación.
2. [`../empresa/README.md`](../empresa/README.md) — qué se vende y cómo.
3. [`../empresa/planes-y-precios.md`](../empresa/planes-y-precios.md) y [`../empresa/modulos-y-estado.md`](../empresa/modulos-y-estado.md) — los planes y los módulos del producto, cuáles están construidos.
4. [`README.md`](README.md) (esta carpeta) — quién es quién y los acuerdos de trabajo.

## 2. Pide tus accesos (a Andrés, cada uno con tu propia cuenta)

**Antes de recibir cualquier acceso, activa la verificación en dos pasos en tu cuenta de ese servicio** (guía paso a paso: [`seguridad-de-cuentas.md`](seguridad-de-cuentas.md)). **Nunca compartas ni pidas una contraseña, una llave o un token por chat, correo o archivo.** Se te invita al servicio con tu propia cuenta. Pide solo lo que tu rol necesita:

| Servicio | Para qué |
|---|---|
| **GitHub** — repositorio `Datum` (público) | Leer el código. Escribir exige ser colaborador, y **solo el chat «Datum» aplica cambios a `main`**. |
| **GitHub** — repositorio `Oficina-Datum` (privado) | Marca, legal, contabilidad, competidores y el equipo creativo. Nunca escribe en el repositorio del producto. |
| **Vercel** | Ver los despliegues, las variables de entorno (por ambiente) y los registros de las funciones. |
| **Supabase** — proyectos «Datum-test-first» y «Datum» | Ver tablas y datos. **Producción tiene datos reales: cualquier cambio de esquema pasa por la regla de las dos bases** (ver abajo). |
| **Resend**, **Wompi**, **Factus**, **Google Cloud** | Solo si vas a tocar correos, cobros, facturación electrónica o Google Calendar. |

Qué hace cada servicio y qué variables de entorno usa: [`../plataforma/credenciales-y-servicios.md`](../plataforma/credenciales-y-servicios.md).

## 3. Corre el proyecto en tu computador

Necesitas Node.js (una versión reciente, la que pida Next.js 16) y Git.

```bash
git clone https://github.com/andresp7070-prog/Datum.git
cd Datum
npm install
cp .env.local.example .env.local     # y rellénalo (ver abajo)
npm run dev                          # http://localhost:3000
```

- **`.env.local`** lista los nombres que hacen falta. Los valores te los pasa Andrés **del ambiente de pruebas** («Datum-test-first» y llaves de Sandbox), nunca los de producción. Si vas a probar cobros, facturación o Google, además necesitas las variables de esos servicios (sus nombres están en `credenciales-y-servicios.md`).
- Esta versión de **Next.js (16)** cambió cosas respecto a lo que muchos conocen: antes de programar, lee la guía correspondiente en `node_modules/next/dist/docs/` (lo pide `AGENTS.md`).
- Antes de subir cualquier cambio: `npx tsc --noEmit`, `npm run lint` y `npm run build` deben pasar.

## 4. Cómo hacer un cambio sin romper nada

1. **Abre la carpeta del módulo** que vas a tocar en [`../modulos/`](../modulos/README.md): su `README.md`, su `reglas.md` (lo que ya se decidió) y su `conexiones.md` (**qué otros módulos pueden romperse**). Mira también el [mapa de impacto](../mapa-de-impacto.md).
2. **Trabaja en una rama**, nunca directo sobre `main`. Cada rama genera sola una URL de prueba (*Preview*) con datos de mentira.
3. **Si tocas `schema.sql`** (una columna, función, vista o trigger): se prueba primero en una copia local, se entrega como script aparte en `migraciones/` y se corre **a mano en las dos bases** (pruebas y producción). Fusionar a `main` nunca toca una base de datos.
4. **Revisa lo conectado** y cuenta qué revisaste, qué probaste de verdad y qué no pudiste probar.
5. **Deja la documentación al día:** si cambió una regla, edita el `reglas.md`; si agregaste una tabla, pantalla, variable o módulo, corre `python3 docs/herramientas/actualizar_mapas.py`.

El flujo completo, con sus excepciones vigentes, está en [`../plataforma/ambientes-y-flujo-de-trabajo.md`](../plataforma/ambientes-y-flujo-de-trabajo.md) y, con carácter obligatorio, en [`../../CLAUDE.md`](../../CLAUDE.md).

## 5. Glosario (sin jerga)

| Palabra | Qué significa aquí |
|---|---|
| **Módulo** | Una parte del producto que la empresa cliente puede tener o no (Ventas, CRM, Inventario…). Cada una tiene su carpeta en `docs/modulos/`. |
| **Plan** | Cuántos módulos de pago puede elegir un cliente (Basic, Startup, Pyme, Enterprise). |
| **Empresa cliente / multi-tenant** | Muchas empresas usan la misma plataforma y **cada una ve solo sus propios datos**. Es la regla que nunca se rompe. |
| **RLS (reglas de seguridad por fila)** | Reglas dentro de la base de datos que filtran cada consulta por empresa. Aunque el código se olvide de filtrar, la base no entrega datos ajenos. |
| **Supabase** | El servicio donde viven la base de datos, el inicio de sesión y los archivos. |
| **Vercel** | El servicio que publica la aplicación en internet. |
| **Production / Preview** | Production es lo que ven los clientes (rama `main`). Preview es una copia de pruebas que se crea sola por cada rama. |
| **`main`** | La rama principal: lo que está ahí se publica a los clientes. |
| **Rama (branch)** | Una copia paralela del código donde se trabaja sin afectar a `main`. |
| **`schema.sql`** | El archivo que describe toda la base de datos (tablas, vistas, funciones y reglas de seguridad). |
| **Vista** | Una «consulta guardada» de la base de datos con nombre propio (`vista_resumen_ventas`…). Se lee como una tabla. |
| **Función de la base de datos** | Una operación guardada en la base que hace varios pasos juntos (por ejemplo `registrar_venta()`): o se hace todo, o no se hace nada. |
| **Acción del servidor (`actions.ts`)** | El código que se ejecuta cuando alguien guarda o envía un formulario. |
| **Cron** | Una tarea programada que corre sola a cierta hora (cobrar suscripciones, avisar que termina la prueba). |
| **Webhook** | Un aviso que otro servicio (por ejemplo Wompi) le manda a Datum cuando pasa algo, como «el cobro fue aprobado». |
| **Sandbox** | El ambiente de pruebas de un servicio externo: nada es de verdad (ni el dinero ni las facturas). |
| **DIAN** | La autoridad de impuestos de Colombia. |
| **Factura electrónica / nota crédito / nota débito** | Los documentos que se emiten ante la DIAN a través de Factus. La nota crédito anula o corrige una factura; la nota débito agrega un cobro. |
| **Cupón** | Crédito a favor de un cliente para una compra futura; hoy nace al aceptar una devolución. |
| **P y G** | Estado de pérdidas y ganancias: cuánto se ganó (ingresos − costos − gastos). |
| **Kiosko** | La pantalla de autopedido de una tablet en un punto de venta. |

## 6. Primeras lecturas según tu rol

- **Producto / negocio:** `empresa/`, el `README.md` de cada módulo y `pendientes.md`.
- **Desarrollo:** `plataforma/arquitectura-y-stack.md`, `plataforma/base-de-datos-y-seguridad.md`, `plataforma/fechas-y-horas.md` y el módulo en el que vas a trabajar.
- **Legal, contabilidad o marca:** `empresa/legal-y-contratos.md` (pensado para copiar y pegar a un asesor), `marca/README.md` y el repositorio `Oficina-Datum`.

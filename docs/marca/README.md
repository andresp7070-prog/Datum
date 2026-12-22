# Marca — dónde está el brand book y dónde vive la marca en el código

## El brand book ya existe: `Oficina-Datum/MARCA.md`

La guía de marca (a quién le hablamos, tono, tipografías, colores, el logo compás y las reglas duras de qué se puede y qué no se puede decir sobre Datum) vive en `MARCA.md`, en el repositorio **privado** `Oficina-Datum`. Es la fuente de verdad de la marca, así que **no se copia aquí**: este repositorio es público y duplicarla la dejaría desactualizada. Los equipos Creativo, Legal y Contabilidad la leen desde allá.

> Si quieres una copia del brand book dentro de este repositorio, dilo: se puede hacer, pero entonces habría dos lugares que mantener iguales.

## Dónde vive la marca en el código

Esto sí es de este repositorio: son los lugares donde un cambio de marca (un color, una tipografía, el logo) se tiene que hacer.

| Qué | Dónde está | Valor hoy |
|---|---|---|
| **Color principal (índigo oscuro)** | `src/app/globals.css` (`--color-accent`) y `src/app/landing.css` (`--accent`) | `#1a1b33` |
| **Índigo al pasar el cursor** | `--color-accent-hover` / `--accent-hover` | `#2c2e57` |
| **Dorado de acento** (un solo detalle a resaltar) | `src/app/globals.css` (`--color-amber-600`) y `--highlight` de `src/app/landing.css`; gráficas en `src/app/(app)/insights/graficos.tsx` | `#9c6900` (modo claro) |
| **Fondos y tintas de la landing** | `src/app/landing.css`, bloque `:root` (`--bg`, `--bg-alt`, `--ink`, `--ink-soft`, `--ink-faint`, `--line`…) y su versión para modo oscuro | `#faf9f6`, `#f2f1eb`, `#14151f`, `#5b5d6e`, `#9092a3`, `#c7c4d2` |
| **Tipografía de títulos y frases destacadas** | Fraunces, cargada en `src/app/layout.tsx` (`--font-fraunces`) | serif |
| **Tipografía de apoyo** | Public Sans (`--font-public-sans`); la aplicación usa Hanken Grotesk (`--font-hanken-grotesk`) como letra base y tiene cargada Geist Mono (`--font-mono`) como letra monoespaciada | sans-serif |
| **Logo compás** | `src/app/icon.svg` (ícono de la pestaña), componente `LogoCompass` de `src/app/(app)/sidebar.tsx` y el SVG del hero en `src/app/landing.tsx` | anillo + aguja, `#1A1B33` |
| **Correos** | `src/lib/email.ts` (plantillas en HTML con colores escritos directamente) | índigo `#1a1b33`, tintas `#14151f` / `#5b5d6e`, fondo `#f8f6f0` |
| **Presentación comercial** | `public/presentacion-comercial/index.html` (página aparte, enlazada desde la landing) | usa Fraunces incrustada |

## Una inconsistencia conocida (dorado)

El brand book dice que el dorado correcto es **`#9c6900`**, único para mercadeo y producto (decidido por Andrés el 2026-11-11), porque el dorado claro `#e3a748` se lee mal sobre fondo blanco. Hoy en el código:

- La aplicación (`globals.css`) y las gráficas ya usan `#9c6900`.
- `src/app/landing.css` usa `#9c6900` en el modo claro (`--highlight`) pero **todavía `#e3a748`** en el modo oscuro y en varios detalles (acentos de algunas secciones y puntos decorativos de la landing).
- `src/lib/email.ts` usa `#e3a748` en un solo lugar: la insignia «Te quedan N días» del correo de fin de prueba.

Cambiarlo no se ha hecho: es una decisión de diseño visible para clientes (la landing y los correos). Quedó anotado en [`../plataforma/pendientes.md`](../plataforma/pendientes.md).

## Reglas para quien produzca cualquier pieza

- Antes de publicar un precio, un nombre de plan o una funcionalidad, confírmalo en [`../empresa/planes-y-precios.md`](../empresa/planes-y-precios.md) y [`../empresa/modulos-y-estado.md`](../empresa/modulos-y-estado.md): el brand book prohíbe prometer algo que Datum no tiene construido hoy.
- Si cambias un color o una tipografía de la aplicación, revisa también los correos (`src/lib/email.ts`) y la presentación comercial: no comparten variables con la aplicación, tienen los valores escritos aparte.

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
| **Dorado de acento** (un solo detalle a resaltar) | `src/app/globals.css` (`--color-amber-600`), `--highlight` de `src/app/landing.css`, bordes e insignia de `src/lib/email.ts`; gráficas en `src/app/(app)/insights/graficos.tsx` | `#9c6900` sobre fondo claro; `#e3a748` solo sobre fondo oscuro (ver abajo) |
| **Fondos y tintas de la landing** | `src/app/landing.css`, bloque `:root` (`--bg`, `--bg-alt`, `--ink`, `--ink-soft`, `--ink-faint`, `--line`…) y su versión para modo oscuro | `#faf9f6`, `#f2f1eb`, `#14151f`, `#5b5d6e`, `#9092a3`, `#c7c4d2` |
| **Tipografía de títulos y frases destacadas** | Fraunces, cargada en `src/app/layout.tsx` (`--font-fraunces`) | serif |
| **Tipografía de apoyo** | Public Sans (`--font-public-sans`); la aplicación usa Hanken Grotesk (`--font-hanken-grotesk`) como letra base y tiene cargada Geist Mono (`--font-mono`) como letra monoespaciada | sans-serif |
| **Logo compás** | `src/app/icon.svg` (ícono de la pestaña), componente `LogoCompass` de `src/app/(app)/sidebar.tsx` y el SVG del hero en `src/app/landing.tsx` | anillo + aguja, `#1A1B33` |
| **Correos** | `src/lib/email.ts` (plantillas en HTML con colores escritos directamente) | índigo `#1a1b33`, tintas `#14151f` / `#5b5d6e`, fondo `#f8f6f0`, dorado `#9c6900` |
| **Presentación comercial** | `public/presentacion-comercial/index.html` (página aparte, enlazada desde la landing) | usa Fraunces incrustada |

## El dorado: una regla, dos tonos según el fondo (resuelto 2026-12-22)

El brand book dice que el dorado de la marca es **`#9c6900`**, único para mercadeo y producto (decidido por Andrés el 2026-11-11), porque el dorado claro `#e3a748` se lee mal sobre fondo blanco. El 2026-12-22, a pedido de Andrés, se llevó eso al código **donde el fondo es claro**. Las medidas de contraste (WCAG; 4,5 es el mínimo para texto normal y 3 para líneas y detalles gráficos):

| Fondo | `#e3a748` (claro) | `#9c6900` (marca) |
|---|:-:|:-:|
| Blanco, crema de la landing, recuadros de los correos | 1,9 – 2,1 ✗ | 4,2 – 4,7 ✓ |
| Azul marino de las franjas de la landing | 7,9 ✓ | 3,6 ✗ |
| Fondo del modo oscuro de la landing | 8,1 – 9,0 ✓ | 3,6 – 4,0 ✗ |

**La regla que quedó:**

- **Sobre fondo claro: `#9c6900`.** Correos, aplicación, landing en tema claro. Si el dorado es el relleno de algo con texto encima (una insignia, un botón), el texto va en blanco (blanco sobre `#9c6900` = 4,7).
- **Sobre fondo oscuro (las franjas azul marino de la landing y todo su modo oscuro): el tono claro `#e3a748`.** Con `#9c6900` ahí no se lee (3,6 – 4,0) y los puntos y pulsos dorados del hero se apagan y se ven marrones. Es el mismo dorado en dos tonos —uno para cada fondo—, no dos colores de marca.
- **Un solo caso en el que el relleno dorado va con texto claro sobre fondo oscuro** (el botón «Escríbenos directamente» de la tarjeta de agendamiento): ahí se usa `#9c6900` con texto blanco, porque con el dorado claro el texto crema daba 2:1.

**Qué se cambió el 2026-12-22:**

- `src/lib/email.ts`: en los **9 de los 11 correos que lo tenían**, el borde izquierdo de 4 px de los recuadros (8 correos) y la insignia «Te quedan N días» (correo de fin de prueba, ahora con texto blanco) pasaron a `#9c6900`. *(Antes de esto, este documento decía que solo la insignia usaba el dorado claro; estaba equivocado.)*
- `src/app/landing.css`: la barra de progreso de scroll (arriba de la página) ahora usa `var(--highlight)`, que ya cambia sola entre `#9c6900` (tema claro) y `#e3a748` (tema oscuro); y el botón de la tarjeta de agendamiento pasó a `#9c6900` con texto blanco.

**Lo que NO se cambió, a propósito:** todo el dorado claro que está sobre azul marino o en el modo oscuro de la landing (puntos y pulsos del hero, palomitas y «-15 % OFF» de Precios, la etiqueta «RECOMENDADO», los botones «Continuar» y «Confirmar» del agendamiento, el resaltado del chip de facturación electrónica). Si se quiere forzar `#9c6900` también ahí, es una decisión de diseño de Andrés: la landing se vería más apagada.

> **Para Oficina (brand book):** `MARCA.md` dice «un solo dorado». Conviene que diga también cuál es su tono sobre fondo oscuro (`#e3a748`) para que ninguna pieza nueva lo use sobre blanco. Ese archivo es de `Oficina-Datum`: se cambia desde allá, con aprobación de Andrés.

## Reglas para quien produzca cualquier pieza

- Antes de publicar un precio, un nombre de plan o una funcionalidad, confírmalo en [`../empresa/planes-y-precios.md`](../empresa/planes-y-precios.md) y [`../empresa/modulos-y-estado.md`](../empresa/modulos-y-estado.md): el brand book prohíbe prometer algo que Datum no tiene construido hoy.
- Si cambias un color o una tipografía de la aplicación, revisa también los correos (`src/lib/email.ts`) y la presentación comercial: no comparten variables con la aplicación, tienen los valores escritos aparte.

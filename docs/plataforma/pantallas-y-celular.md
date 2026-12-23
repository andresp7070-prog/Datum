# Pantallas y celular

> Cómo se ve la plataforma en pantallas chicas y las reglas para no volver a romperlo. Agregado el 2026-12-23, a pedido de Andrés («el Panel se sale por los lados en el celular… arreglémoslo»). Código: `src/app/(app)/layout.tsx`, `menu-movil.tsx`, `sidebar.tsx`, `punto-selector.tsx`.

## Lo que había

El menú lateral medía **224 px fijos** y no se escondía nunca. En un celular (390 px) ocupaba más de la mitad de la pantalla y **todas las pantallas se salían por la derecha**, no solo el Panel de control. Medido el 2026-12-23 contra la copia local (ancho de la página contra ancho de la ventana, a 390 px): Panel de control 1.086 px, Inventario 708, Ventas 628, Proyecciones de Ventas 628, Promociones 575, Nómina 533, Estado de P y G 510, CRM 491, Resumen 458 y Mi cuenta 411. A 768 px o más todas cabían.

## Lo que se hizo

- **Menú ☰ en el celular.** Por debajo de 768 px (el `md` de Tailwind) la barra lateral se esconde (`hidden md:flex` en `layout.tsx`) y en el encabezado aparece un botón ☰ que abre **el mismo menú** como un cajón encima de la pantalla (`menu-movil.tsx`; `Sidebar` recibe `movil` para dibujarse con ancho de cajón y `alNavegar` para avisar que se eligió una opción). Funciona igual para una cuenta de cliente y para una de administrador de Datum (la lista de opciones cambia sola). De 768 px en adelante **no cambia nada** (comprobado píxel a píxel, ver abajo).
- **Cómo se cierra el cajón:** al elegir una opción o un punto de venta, al tocar fuera del menú, con la tecla Escape, cuando la pantalla cambia (también con el botón «atrás» del navegador) y si la ventana se agranda a 768 px o más (por ejemplo, al girar una tablet). Mientras está abierto, la pantalla de atrás no se desplaza. Es accesible: el botón dice «Abrir el menú» y avisa si está abierto (`aria-expanded`), el cajón es un `dialog` con `aria-modal`.
- **Columna principal:** `min-w-0` (una gráfica o una tabla más ancha que la pantalla ya no estira la columna ni el encabezado) y relleno `p-4` en el celular (`p-6` desde 768 px).
- **Panel de control:** la cuadrícula ahora empieza con `grid-cols-1` antes de `md:grid-cols-4`. Sin eso, en pantallas chicas la columna no tenía ancho máximo y crecía hasta el ancho de la gráfica más grande (1.086 px). Ahora cada tarjeta ocupa el ancho de la pantalla y su gráfica se desplaza dentro de ella.
- **Pestañas de Ventas, Inventario, Estado de P y G y Nómina:** `overflow-x-auto` y pestañas que no se parten; en un celular angosto la fila se desplaza hacia los lados. (Inventario, con 5 pestañas, se salía a 390 px; Ventas se salía a 360.)
- **Inventario, lista de productos:** por debajo de 768 px (`max-md:`) las cifras de cada producto (cantidad, cuándo se acaba, costo, precio) bajan debajo del nombre.
- **Panel de administrador (`/admin`):** la fila de botones se acomoda en varias líneas (también mejora a 768 px, donde se apretaban en pastillas de dos líneas).

## Reglas para no volver a romperlo

1. **Toda cuadrícula que cambie de columnas con `md:` o `sm:` empieza con `grid-cols-1`** (una columna `minmax(0, 1fr)`). Sin eso, la columna de un celular se estira hasta el contenido más ancho.
2. **Lo que puede ser más ancho que la pantalla** (gráfica, tabla, fila de pestañas) va en un contenedor con `overflow-x-auto`, y los contenedores flex que lo rodean llevan `min-w-0`.
3. **Filas de botones o pestañas:** `flex-wrap` (se acomodan en varias líneas) o `overflow-x-auto` con las pestañas en una sola línea (`shrink-0 whitespace-nowrap`).
4. **Filas con varias columnas de cifras** (listas de productos, de ventas…): `max-md:flex-wrap` para que las cifras bajen debajo del nombre en vez de salirse.
5. **Cómo comprobarlo:** abrir la pantalla a 320, 360, 390 y 600 px de ancho y comparar `document.documentElement.scrollWidth` con `window.innerWidth`; si el primero es mayor, la pantalla se sale por los lados. Para saber qué la estira, buscar el elemento más externo cuyo borde derecho pase del ancho de la ventana.

## Cómo se comprobó (copia local, banco de pruebas)

- **Desborde de cada pantalla** a 320, 360, 390 y 600 px: de las 10 pantallas medidas al principio, las 10 se salían a 390 px; después del cambio caben las 29 pantallas con ruta fija que se pudieron medir (Resumen, Ventas con sus pestañas, CRM, Inventario con las suyas, Estado de P y G, Panel de control, Promociones, Nómina, Mi cuenta y Métodos de pago) y las 7 de administrador que se midieron a 390 px.
- **Menú:** 57 comprobaciones en el navegador (se abre y se cierra de las seis formas, lleva a la pantalla elegida, marca la opción actual, el punto de venta elegido dentro del menú se guarda y cierra el cajón, aparece solo por debajo de 768 px) y 24 con una cuenta de administrador.
- **Escritorio y tablet sin cambios:** 33 pantallazos (11 pantallas × 1.440, 1.024 y 768 px) antes y después, comparados píxel a píxel: 30 idénticos y 3 (Inventario) que solo difieren en un número que cambia con el tiempo («Se acaba en: 55 día(s)» pasó a 58). En administrador, 11 de 12 idénticos; el distinto es `/admin` a 768 px, donde la fila de botones ahora se acomoda mejor.
- **Regresión del Panel:** clics y filtros, anchos de gráficas, las 179 cifras contra SQL y las fallas simuladas de cada función, todo igual que antes.
- `tsc`, `eslint` y `build`. **Sin probar en un celular de verdad ni en el Safari del iPhone.**

## Pendientes

- **Pantallas que no se midieron:** las que llevan un identificador (fichas de `/ventas/[id]`, `/inventario/[id]`, `/crm/[id]`, `/promociones/[id]` y similares), las de administrador que no están en la lista de arriba, `/facturacion-electronica` (en la copia local da error 500 porque necesita la llave de servicio), `/ventas/apartados` y `/crm/etapas` (se redirigen en la empresa de prueba), el kiosko `/pedir/<punto>` (pantalla completa aparte), el login y el registro, la landing y la presentación comercial.
- **Se midió que la página no se salga, no que cada pantalla sea cómoda en el celular.** Tablas anchas, formularios largos y gráficas con muchos datos pueden seguir siendo incómodos aunque ya no se salgan.
- **Tablero de `/admin` a 768 px (visto 2026-12-23, ya era así):** una cifra grande («$ 60.950.293») se sale de su tarjeta; con la barra lateral a 224 px las cuatro tarjetas quedan angostas.
- **«Promociones: con y sin promoción» en el celular:** los nombres bajo las barras quedan de 4 o 5 letras y dos promociones con nombres parecidos se ven iguales (el nombre completo sale al pasar el mouse y está en la lista de abajo).

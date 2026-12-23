# Puntos de venta y kiosko — pendientes

> Cabos sueltos y decisiones abiertas de esta carpeta. Un pendiente tachado (`~~así~~`) ya está resuelto y se deja como registro. Índice de todos los pendientes del proyecto: [`docs/pendientes.md`](../../pendientes.md).

- **Crear una empresa de prueba con varias tiendas y probar con ella lo que depende del punto de venta (anotado 2026-12-23, a pedido de Andrés).** Todavía no existe esa empresa de prueba: hay que crearla en Datum-test-first (con 2 o 3 puntos de venta, una cuenta general que los ve todos y una cuenta limitada a un solo punto) y probar con ella, como mínimo:
  - **Importar inventario** (`/inventario/importar`): la pantalla pide elegir un punto y carga todo el archivo ahí. Cada punto tiene su propio catálogo y stock, así que el mismo producto en dos tiendas son dos filas distintas (`cargar_inventario_inicial()` busca el nombre dentro del mismo punto).
  - **Recetas:** `cargar_recetas_iniciales()` busca el producto y el insumo por nombre dentro del **mismo** punto: un insumo que solo existe en otra tienda no se encuentra y esa línea sale con error. Ver si eso es lo que el cliente espera.
  - **SKU:** es único por empresa, no por punto (`unique (empresa_id, sku)`), así que el mismo producto en dos tiendas recibe dos SKU distintos. Decidir con Andrés si eso está bien o si las tiendas deberían compartir el código. Además, la cuenta limitada a un solo punto no puede asignar SKU en bloque (no ve los números que usan las otras tiendas).
  - **Lo demás que depende del punto:** el selector «Todos los puntos» / un punto de la barra lateral (cómo se ve la lista de Productos con las dos filas del mismo producto), las ventas y el inventario por punto, y lo que ve la cuenta limitada a un solo punto.

# Facturación electrónica (Factus)

> Emitir facturas electrónicas ante la DIAN desde Agregar venta, anular con nota crédito, agregar notas débito y emitir la nota crédito parcial de una devolución, a través de Factus (proveedor tecnológico ya habilitado). Cada empresa necesita su PROPIA cuenta de Factus (una por NIT); las credenciales se guardan por empresa.

**Estado:** Construido y en uso con un cliente real. No es un módulo del catálogo ni cuenta contra el límite del plan: se activa por empresa y se cobra aparte ($99 por documento + certificado digital).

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

**Se apoya en:** [Administrador (panel de Andrés)](../admin/README.md), [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md), [Ventas](../ventas/README.md).

**Un cambio aquí puede afectar a:** [Administrador (panel de Andrés)](../admin/README.md), [Devoluciones y garantías (con cupones)](../devoluciones-y-garantias/README.md), [Ventas](../ventas/README.md).

Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).

## Cuidado antes de cambiar algo aquí

- Las credenciales de Factus NUNCA van en este repositorio ni en variables de entorno: viven por empresa en `integraciones_factus` (solo admin; se leen con la llave de servicio).
- El sandbox de Factus es una cuenta compartida con otros desarrolladores: una factura ajena sin validar la puede bloquear.
- El total de la factura tiene que coincidir EXACTO con el que calcula Factus (IVA por línea con redondeo al par).

## Pantallas, rutas y código

| Dirección | Tipo | Archivo |
|---|---|---|
| `/admin/clientes/[id]/factus` | Pantalla | `admin/clientes/[id]/factus/page.tsx` |
| `/facturacion-electronica` | Pantalla | `facturacion-electronica/page.tsx` |

**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): `admin/clientes/[id]/factus/actions.ts`, `facturacion-electronica/actions.ts`.

<details><summary>Archivos de apoyo (5): formularios, componentes y utilidades</summary>

- `admin/clientes/[id]/factus/factus-cliente-form.tsx`
- `facturacion-electronica/activar-factus.tsx`
- `facturacion-electronica/encabezado-factus.tsx`
- `lib/cupon-de-venta.ts`
- `lib/factus.ts`

</details>

<!-- notas-del-equipo -->
## Notas del equipo

_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._

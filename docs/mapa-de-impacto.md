# Mapa de impacto — si cambias un módulo, qué más revisar

> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, `schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`.

Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Mezcla las conexiones **escritas a mano** (`modulos.json`, las que el código no dice solo) con las **detectadas en el código** (tablas que lee o escribe, funciones que llama, archivos que importa). `●` = declarada a mano · `○` = solo detectada en el código.

Regla de trabajo (de `CLAUDE.md`): antes de dar un cambio por bueno, abre la fila del módulo que tocaste, revisa cada módulo marcado y cuéntale a Andrés qué revisaste.

## Diagrama

```mermaid
flowchart LR
    subgraph G0["Medir y decidir"]
        resumen["Resumen"]
        pyg["P y G"]
        panel_de_control["Panel de control"]
    end
    subgraph G1["Vender"]
        ventas["Ventas"]
        crm["CRM"]
        inventario["Inventario"]
        promociones["Promociones"]
        devoluciones_y_garantias["Devoluciones y garantías"]
        apartados["Apartados"]
        puntos_de_venta["Puntos de venta"]
    end
    subgraph G2["Personas"]
        nomina["Nómina"]
    end
    subgraph G3["Cobrar y facturar"]
        facturacion_electronica["Facturación electrónica"]
        cobros_y_suscripciones["Cobros y suscripciones"]
    end
    subgraph G4["Administrar la plataforma"]
        admin["Administrador"]
        cuenta_y_sesion["Cuenta y sesión"]
        importacion_de_datos["Importación de datos"]
    end
    subgraph G5["Comunicar"]
        landing_y_agendamiento["Landing y agendamiento"]
        correos["Correos"]
    end
    admin <--> cobros_y_suscripciones
    admin <--> correos
    admin --> cuenta_y_sesion
    admin <--> facturacion_electronica
    admin --> landing_y_agendamiento
    apartados <--> ventas
    cobros_y_suscripciones <--> correos
    cobros_y_suscripciones <--> cuenta_y_sesion
    correos --> landing_y_agendamiento
    crm --> apartados
    crm <--> devoluciones_y_garantias
    crm --> panel_de_control
    crm --> promociones
    crm <--> ventas
    cuenta_y_sesion --> puntos_de_venta
    cuenta_y_sesion --> resumen
    devoluciones_y_garantias <--> facturacion_electronica
    devoluciones_y_garantias --> promociones
    devoluciones_y_garantias --> pyg
    devoluciones_y_garantias <--> ventas
    facturacion_electronica <--> ventas
    importacion_de_datos --> crm
    inventario --> apartados
    inventario --> devoluciones_y_garantias
    inventario --> importacion_de_datos
    inventario --> panel_de_control
    inventario --> promociones
    inventario --> pyg
    inventario --> resumen
    inventario <--> ventas
    landing_y_agendamiento --> crm
    nomina --> inventario
    nomina --> panel_de_control
    nomina --> pyg
    promociones --> panel_de_control
    promociones --> resumen
    promociones <--> ventas
    puntos_de_venta --> apartados
    puntos_de_venta --> inventario
    puntos_de_venta --> panel_de_control
    puntos_de_venta --> pyg
    puntos_de_venta --> resumen
    puntos_de_venta <--> ventas
    pyg --> panel_de_control
    pyg --> resumen
    ventas --> importacion_de_datos
    ventas --> panel_de_control
    ventas --> pyg
    ventas --> resumen
```

_Solo se dibujan las conexiones escritas a mano, para que el diagrama se pueda leer (una flecha con dos puntas es que se afectan en los dos sentidos); las detectadas en el código están en la tabla y en cada `conexiones.md`._

## Tabla: fila = lo que cambias · columna = lo que debes revisar

| Si cambias ↓ / revisa → | res | ven | crm | inv | pyg | nom | pro | pan | dev | apa | fac | cob | adm | lan | cor | cue | imp | pun |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| **Resumen** |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| **Ventas** | ● |  | ● | ● | ● |  | ● | ● | ● | ● | ● |  | ○ |  |  |  | ● | ● |
| **CRM** |  | ● |  |  |  |  | ● | ● | ● | ● |  |  | ○ |  |  |  |  |  |
| **Inventario** | ● | ● | ○ |  | ● |  | ● | ● | ● | ● |  |  | ○ |  |  |  | ● | ○ |
| **P y G** | ● | ○ |  |  |  |  |  | ● |  |  |  |  |  |  |  |  |  |  |
| **Nómina** |  |  |  | ● | ● |  |  | ● |  |  |  |  |  |  |  |  |  |  |
| **Promociones** | ● | ● |  |  |  |  |  | ● |  |  |  |  |  |  |  |  |  |  |
| **Panel de control** |  |  |  |  |  |  |  |  |  |  |  |  | ○ |  |  |  |  |  |
| **Devoluciones y garantías** |  | ● | ● |  | ● |  | ● |  |  |  | ● |  |  |  |  |  |  |  |
| **Apartados** |  | ● | ○ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| **Facturación electrónica** |  | ● |  |  |  |  |  |  | ● |  |  |  | ● |  |  |  |  |  |
| **Cobros y suscripciones** |  |  |  |  |  |  |  |  |  |  |  |  | ● |  | ● | ● |  |  |
| **Administrador** |  |  |  |  |  |  |  |  |  |  | ● | ● |  | ● | ● | ● |  |  |
| **Landing y agendamiento** |  |  | ● |  |  |  |  |  |  |  |  |  | ○ |  |  |  |  |  |
| **Correos** |  |  |  |  |  |  |  |  |  |  |  | ● | ● | ● |  | ○ |  |  |
| **Cuenta y sesión** | ● |  |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  | ● |
| **Importación de datos** |  |  | ● |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| **Puntos de venta** | ● | ● |  | ● | ● |  | ○ | ● |  | ● |  |  |  |  |  |  | ○ |  |

**Leyenda de las columnas:** `res` = [Resumen](modulos/resumen/README.md) · `ven` = [Ventas](modulos/ventas/README.md) · `crm` = [CRM](modulos/crm/README.md) · `inv` = [Inventario](modulos/inventario/README.md) · `pyg` = [Estado de pérdidas y ganancias (P y G)](modulos/pyg/README.md) · `nom` = [Nómina](modulos/nomina/README.md) · `pro` = [Promociones y descuentos](modulos/promociones/README.md) · `pan` = [Panel de control (Insights)](modulos/panel-de-control/README.md) · `dev` = [Devoluciones y garantías (con cupones)](modulos/devoluciones-y-garantias/README.md) · `apa` = [Apartados](modulos/apartados/README.md) · `fac` = [Facturación electrónica (Factus)](modulos/facturacion-electronica/README.md) · `cob` = [Cobros y suscripciones (Wompi)](modulos/cobros-y-suscripciones/README.md) · `adm` = [Administrador (panel de Andrés)](modulos/admin/README.md) · `lan` = [Landing pública y agendamiento](modulos/landing-y-agendamiento/README.md) · `cor` = [Correos transaccionales](modulos/correos/README.md) · `cue` = [Cuenta y sesión](modulos/cuenta-y-sesion/README.md) · `imp` = [Importación de datos (migración)](modulos/importacion-de-datos/README.md) · `pun` = [Puntos de venta y kiosko](modulos/puntos-de-venta/README.md).

## Por módulo

### Resumen

Un cambio aquí no afecta (que sepamos) a ningún otro módulo.

### Ventas

Revisa también: [Administrador (panel de Andrés)](modulos/admin/README.md), [Apartados](modulos/apartados/README.md), [CRM](modulos/crm/README.md), [Devoluciones y garantías (con cupones)](modulos/devoluciones-y-garantias/README.md), [Facturación electrónica (Factus)](modulos/facturacion-electronica/README.md), [Importación de datos (migración)](modulos/importacion-de-datos/README.md), [Inventario](modulos/inventario/README.md), [Panel de control (Insights)](modulos/panel-de-control/README.md), [Promociones y descuentos](modulos/promociones/README.md), [Puntos de venta y kiosko](modulos/puntos-de-venta/README.md), [Estado de pérdidas y ganancias (P y G)](modulos/pyg/README.md), [Resumen](modulos/resumen/README.md).

### CRM

Revisa también: [Administrador (panel de Andrés)](modulos/admin/README.md), [Apartados](modulos/apartados/README.md), [Devoluciones y garantías (con cupones)](modulos/devoluciones-y-garantias/README.md), [Panel de control (Insights)](modulos/panel-de-control/README.md), [Promociones y descuentos](modulos/promociones/README.md), [Ventas](modulos/ventas/README.md).

### Inventario

Revisa también: [Administrador (panel de Andrés)](modulos/admin/README.md), [Apartados](modulos/apartados/README.md), [CRM](modulos/crm/README.md), [Devoluciones y garantías (con cupones)](modulos/devoluciones-y-garantias/README.md), [Importación de datos (migración)](modulos/importacion-de-datos/README.md), [Panel de control (Insights)](modulos/panel-de-control/README.md), [Promociones y descuentos](modulos/promociones/README.md), [Puntos de venta y kiosko](modulos/puntos-de-venta/README.md), [Estado de pérdidas y ganancias (P y G)](modulos/pyg/README.md), [Resumen](modulos/resumen/README.md), [Ventas](modulos/ventas/README.md).

### Estado de pérdidas y ganancias (P y G)

Revisa también: [Panel de control (Insights)](modulos/panel-de-control/README.md), [Resumen](modulos/resumen/README.md), [Ventas](modulos/ventas/README.md).

### Nómina

Revisa también: [Inventario](modulos/inventario/README.md), [Panel de control (Insights)](modulos/panel-de-control/README.md), [Estado de pérdidas y ganancias (P y G)](modulos/pyg/README.md).

### Promociones y descuentos

Revisa también: [Panel de control (Insights)](modulos/panel-de-control/README.md), [Resumen](modulos/resumen/README.md), [Ventas](modulos/ventas/README.md).

### Panel de control (Insights)

Revisa también: [Administrador (panel de Andrés)](modulos/admin/README.md).

### Devoluciones y garantías (con cupones)

Revisa también: [CRM](modulos/crm/README.md), [Facturación electrónica (Factus)](modulos/facturacion-electronica/README.md), [Promociones y descuentos](modulos/promociones/README.md), [Estado de pérdidas y ganancias (P y G)](modulos/pyg/README.md), [Ventas](modulos/ventas/README.md).

### Apartados

Revisa también: [CRM](modulos/crm/README.md), [Ventas](modulos/ventas/README.md).

### Facturación electrónica (Factus)

Revisa también: [Administrador (panel de Andrés)](modulos/admin/README.md), [Devoluciones y garantías (con cupones)](modulos/devoluciones-y-garantias/README.md), [Ventas](modulos/ventas/README.md).

### Cobros y suscripciones (Wompi)

Revisa también: [Administrador (panel de Andrés)](modulos/admin/README.md), [Correos transaccionales](modulos/correos/README.md), [Cuenta y sesión](modulos/cuenta-y-sesion/README.md).

### Administrador (panel de Andrés)

Revisa también: [Cobros y suscripciones (Wompi)](modulos/cobros-y-suscripciones/README.md), [Correos transaccionales](modulos/correos/README.md), [Cuenta y sesión](modulos/cuenta-y-sesion/README.md), [Facturación electrónica (Factus)](modulos/facturacion-electronica/README.md), [Landing pública y agendamiento](modulos/landing-y-agendamiento/README.md).

### Landing pública y agendamiento

Revisa también: [Administrador (panel de Andrés)](modulos/admin/README.md), [CRM](modulos/crm/README.md).

### Correos transaccionales

Revisa también: [Administrador (panel de Andrés)](modulos/admin/README.md), [Cobros y suscripciones (Wompi)](modulos/cobros-y-suscripciones/README.md), [Cuenta y sesión](modulos/cuenta-y-sesion/README.md), [Landing pública y agendamiento](modulos/landing-y-agendamiento/README.md).

### Cuenta y sesión

Revisa también: [Cobros y suscripciones (Wompi)](modulos/cobros-y-suscripciones/README.md), [Puntos de venta y kiosko](modulos/puntos-de-venta/README.md), [Resumen](modulos/resumen/README.md).

### Importación de datos (migración)

Revisa también: [CRM](modulos/crm/README.md).

### Puntos de venta y kiosko

Revisa también: [Apartados](modulos/apartados/README.md), [Importación de datos (migración)](modulos/importacion-de-datos/README.md), [Inventario](modulos/inventario/README.md), [Panel de control (Insights)](modulos/panel-de-control/README.md), [Promociones y descuentos](modulos/promociones/README.md), [Estado de pérdidas y ganancias (P y G)](modulos/pyg/README.md), [Resumen](modulos/resumen/README.md), [Ventas](modulos/ventas/README.md).

_Nota: la plataforma (base de datos, seguridad, perfil, utilidades de `src/lib/`) afecta a todos los módulos; ver [`plataforma/README.md`](plataforma/README.md)._

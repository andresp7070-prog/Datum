# Datum — documentación del proyecto

**Datum** es una plataforma de gestión para pymes colombianas —ventas, CRM, inventario, estado de pérdidas y ganancias, proyecciones e insights en un solo lugar— más un diagnóstico personalizado. Esta carpeta es el **mapa de todo el proyecto**: dice dónde está cada cosa, con qué se conecta, qué credenciales usa (solo sus nombres) y qué se decidió y cuándo.

> **¿Primer día en el equipo?** Empieza por [`equipo/incorporacion.md`](equipo/incorporacion.md).
> **¿Vas a cambiar algo?** Abre la carpeta del módulo, lee su `README.md` y su `conexiones.md`, y mira el [mapa de impacto](mapa-de-impacto.md) antes de dar el cambio por bueno.
> **Las reglas que siempre aplican** (cómo trabajamos, cómo se publica, qué nunca se rompe) están en [`CLAUDE.md`](../CLAUDE.md), en la raíz del repositorio.

## El mapa de un vistazo

<!-- generado:inicio mapa-mental -->
```mermaid
mindmap
  root((Datum))
    Empresa
      Planes y precios
      Legal y contratos
      Módulos y estado
    Marca
      Brand book en Oficina
      Colores y tipografías en el código
    Plataforma
      Arquitectura y stack
      Base de datos y seguridad
      Ambientes y flujo de trabajo
      Fechas y horas
      Velocidad y rendimiento
      Credenciales y servicios
    Equipo
      Incorporación
      Ideas futuras
    Medir y decidir
      Resumen
      P y G
      Panel de control
    Vender
      Ventas
      CRM
      Inventario
      Promociones
      Devoluciones y garantías
      Apartados
      Puntos de venta
    Personas
      Nómina
    Cobrar y facturar
      Facturación electrónica
      Cobros y suscripciones
    Administrar la plataforma
      Administrador
      Cuenta y sesión
      Importación de datos
    Comunicar
      Landing y agendamiento
      Correos
```
<!-- generado:fin mapa-mental -->

_Si tu visor no dibuja el diagrama, las tablas de abajo dicen lo mismo._

## Cómo está organizada esta carpeta

| Carpeta | Qué hay |
|---|---|
| [`empresa/`](empresa/README.md) | El negocio: planes y precios, datos legales y contratos, qué módulos existen y en qué estado están. |
| [`marca/`](marca/README.md) | La marca: dónde está el brand book y dónde viven los colores, las tipografías y el logo en el código. |
| [`plataforma/`](plataforma/README.md) | Lo técnico que comparten todos los módulos: arquitectura, base de datos y seguridad, ambientes, fechas, velocidad, credenciales y servicios. |
| [`modulos/`](modulos/README.md) | **Una carpeta por módulo** del producto, todas con los mismos 6 archivos. |
| [`equipo/`](equipo/README.md) | Cómo trabajamos, cómo incorporar a alguien nuevo, ideas futuras. |
| [`herramientas/`](herramientas/README.md) | El script que mantiene al día lo generado y el archivo que dice quién es dueño de qué. |
| [`mapa-de-impacto.md`](mapa-de-impacto.md) | Si cambias un módulo, qué otros hay que revisar. *(Generado.)* |
| [`pendientes.md`](pendientes.md) | Índice de todo lo que está abierto, de todas las carpetas. *(Generado.)* |

### Los 6 archivos de cada módulo

| Archivo | Para qué sirve |
|---|---|
| `README.md` | Qué es, en qué estado está, con quién se conecta (resumen), qué cuidar, sus pantallas y su código. |
| `reglas.md` | Las reglas y decisiones (texto movido sin cambios desde `CLAUDE.md`). Aquí se editan cuando algo cambia. |
| `conexiones.md` | **Qué revisar si cambias algo aquí**, de qué otros módulos depende, y las tablas, vistas y funciones que toca. *(Generado.)* |
| `integraciones-y-credenciales.md` | Servicios externos, variables de entorno (**solo nombres**), llaves de servicio y su historial. *(Generado.)* |
| `cambios.md` | Historial de cambios al código del módulo, sacado de `git log`. *(Generado.)* |
| `pendientes.md` | Cabos sueltos y decisiones abiertas. |

## Módulos

<!-- generado:inicio modulos -->
**Medir y decidir**

| Módulo | Qué es | Pendientes abiertos |
|---|---|---:|
| [Resumen](modulos/resumen/README.md) | La primera pantalla: una foto del negocio de hoy (ventas, utilidad, deudas, inventario y promociones). | 0 |
| [Estado de pérdidas y ganancias (P y G)](modulos/pyg/README.md) | Cuánto se ganó: ingresos − costos − gastos, con deudas y proyecciones. | 0 |
| [Panel de control (Insights)](modulos/panel-de-control/README.md) | Gráficas por módulo, con filtros que se suman haciendo clic y comparación con el período anterior. | 0 |

**Vender**

| Módulo | Qué es | Pendientes abiertos |
|---|---|---:|
| [Ventas](modulos/ventas/README.md) | Registrar una venta en una sola pantalla, ver el historial, descargarlo y proyectar. | 0 |
| [CRM](modulos/crm/README.md) | Clientes, su ficha con perfil de compra y calificación, y (solo en modo leads) el embudo de etapas. | 1 |
| [Inventario](modulos/inventario/README.md) | Productos y servicios, stock con lotes, recetas, proveedores y proyecciones. | 3 |
| [Promociones y descuentos](modulos/promociones/README.md) | Campañas de descuento, 2x1 y «lleve X gratis», su desempeño y los cupones de los clientes. | 0 |
| [Devoluciones y garantías (con cupones)](modulos/devoluciones-y-garantias/README.md) | Devolver o reclamar una garantía en un solo paso (reembolso, cambio o cupón), con nota crédito automática. | 2 |
| [Apartados](modulos/apartados/README.md) | A la medida de Manantial: el cliente abona, se separa la prenda y tiene 30 días para completar el pago. | 0 |
| [Puntos de venta y kiosko](modulos/puntos-de-venta/README.md) | Varios locales por empresa, el selector de punto y el kiosko de autopedido. | 0 |

**Personas**

| Módulo | Qué es | Pendientes abiertos |
|---|---|---:|
| [Nómina](modulos/nomina/README.md) | Sueldo fijo, desprendibles, aportes patronales, prestaciones, vacaciones y liquidación. | 0 |

**Cobrar y facturar**

| Módulo | Qué es | Pendientes abiertos |
|---|---|---:|
| [Facturación electrónica (Factus)](modulos/facturacion-electronica/README.md) | Facturas, notas crédito y notas débito ante la DIAN, a través de Factus. | 5 |
| [Cobros y suscripciones (Wompi)](modulos/cobros-y-suscripciones/README.md) | Cobro automático de la suscripción con Wompi (tarjeta o Bancolombia). | 5 |

**Administrar la plataforma**

| Módulo | Qué es | Pendientes abiertos |
|---|---|---:|
| [Administrador (panel de Andrés)](modulos/admin/README.md) | El panel de Andrés: empresas cliente, crear cliente, editar plan y el negocio interno de Datum. | 0 |
| [Cuenta y sesión](modulos/cuenta-y-sesion/README.md) | Iniciar sesión, contraseñas, aceptar el contrato y los candados que deciden a dónde va cada persona. | 0 |
| [Importación de datos (migración)](modulos/importacion-de-datos/README.md) | Traer ventas históricas, inventario y recetas desde otra herramienta. | 0 |

**Comunicar**

| Módulo | Qué es | Pendientes abiertos |
|---|---|---:|
| [Landing pública y agendamiento](modulos/landing-y-agendamiento/README.md) | La página pública, los términos y el agendamiento de reuniones tipo Calendly. | 1 |
| [Correos transaccionales](modulos/correos/README.md) | Los 11 correos del ciclo de vida de un cliente, enviados por Resend. | 6 |
<!-- generado:fin modulos -->

## Qué leer según lo que vas a hacer

| Vas a… | Lee primero |
|---|---|
| Cambiar algo de un módulo | Su `README.md` → `reglas.md` → `conexiones.md`; después el [mapa de impacto](mapa-de-impacto.md). |
| Tocar la base de datos (`schema.sql`) | [`plataforma/base-de-datos-y-seguridad.md`](plataforma/base-de-datos-y-seguridad.md) y [`plataforma/ambientes-y-flujo-de-trabajo.md`](plataforma/ambientes-y-flujo-de-trabajo.md). |
| Usar o cambiar un servicio externo o una llave | [`plataforma/credenciales-y-servicios.md`](plataforma/credenciales-y-servicios.md) y el `integraciones-y-credenciales.md` del módulo. |
| Hacer que una pantalla cargue más rápido | [`plataforma/velocidad-y-rendimiento.md`](plataforma/velocidad-y-rendimiento.md). |
| Mostrar, guardar o comparar una fecha | [`plataforma/fechas-y-horas.md`](plataforma/fechas-y-horas.md). |
| Cambiar precios, planes o textos legales | [`empresa/planes-y-precios.md`](empresa/planes-y-precios.md) y [`empresa/legal-y-contratos.md`](empresa/legal-y-contratos.md) (contrato, términos públicos y landing deben decir lo mismo). |
| Cambiar colores, tipografías o el logo | [`marca/README.md`](marca/README.md). |
| Publicar un cambio | [`CLAUDE.md`](../CLAUDE.md) (sección «Ambiente de pruebas») y [`plataforma/ambientes-y-flujo-de-trabajo.md`](plataforma/ambientes-y-flujo-de-trabajo.md). |
| Sumar a una persona nueva al equipo | [`equipo/incorporacion.md`](equipo/incorporacion.md). |
| Proteger una cuenta (verificación en dos pasos) | [`equipo/seguridad-de-cuentas.md`](equipo/seguridad-de-cuentas.md). |
| Saber qué está pendiente | [`pendientes.md`](pendientes.md). |

## Cómo se mantiene esto al día

1. **Las reglas y decisiones** se editan en el `reglas.md` del módulo (o en el archivo de `plataforma/` o `empresa/` que corresponda), **en el mismo cambio** que modifica el comportamiento. Nunca en dos lugares.
2. **Los pendientes** viven en el `pendientes.md` de la carpeta. Cuando se resuelve uno se tacha (`~~así~~`) y se deja como registro; no se borra.
3. **Lo generado** (conexiones, integraciones, cambios, mapa de impacto, índices) se pone al día con `python3 docs/herramientas/actualizar_mapas.py`. Con `--verificar` comprueba sin escribir. Detalle en [`herramientas/README.md`](herramientas/README.md).
4. **Quién es dueño de qué** (qué módulo tiene cada pantalla, tabla y función) está en [`herramientas/modulos.json`](herramientas/modulos.json). Si agregas una tabla o un módulo, se anota ahí.
5. **Nunca valores de llaves, contraseñas ni tokens** en ningún archivo de este repositorio: es público. Solo nombres y dónde viven.
6. **`CLAUDE.md`** guarda solo las reglas que siempre aplican y este índice; todo lo demás vive aquí.

## Dónde quedó cada sección de CLAUDE.md

Hasta el 2026-12-22 todo esto estaba en un solo `CLAUDE.md` de ~400 KB. Se movió **sin cambiar ni una palabra** (se comprobó línea por línea). Muchos comentarios del código dicen «ver CLAUDE.md, sección X»: esta tabla dice dónde está hoy esa sección.

| Sección de `CLAUDE.md` (nombre antiguo) | Dónde está hoy |
|---|---|
| CLAUDE.md | [`CLAUDE.md`](../CLAUDE.md) (se queda: son reglas que siempre aplican) |
| Datos con impacto legal | [`empresa/legal-y-contratos.md`](empresa/legal-y-contratos.md) |
| El negocio, en una frase | [`CLAUDE.md`](../CLAUDE.md) (se queda: son reglas que siempre aplican) |
| Quién soy | [`CLAUDE.md`](../CLAUDE.md) (se queda: son reglas que siempre aplican) |
| Stack | [`CLAUDE.md`](../CLAUDE.md) (se queda: son reglas que siempre aplican) |
| Fechas y horas — todo en hora de Colombia | [`plataforma/fechas-y-horas.md`](plataforma/fechas-y-horas.md) |
| Velocidad de carga de las pantallas | [`plataforma/velocidad-y-rendimiento.md`](plataforma/velocidad-y-rendimiento.md) |
| Ambiente de pruebas | [`CLAUDE.md`](../CLAUDE.md) (se queda: son reglas que siempre aplican) |
| Principio de portabilidad | [`CLAUDE.md`](../CLAUDE.md) (se queda: son reglas que siempre aplican) |
| Base de datos | [`plataforma/base-de-datos-y-seguridad.md`](plataforma/base-de-datos-y-seguridad.md) |
| Multi-tenant: la regla que nunca se rompe | [`CLAUDE.md`](../CLAUDE.md) (se queda: son reglas que siempre aplican) |
| Seguridad de las vistas | [`plataforma/base-de-datos-y-seguridad.md`](plataforma/base-de-datos-y-seguridad.md) |
| Landing pública — acoplada a la plataforma | [`modulos/landing-y-agendamiento/reglas.md`](modulos/landing-y-agendamiento/reglas.md) |
| Los dos módulos de la aplicación | [`modulos/admin/reglas.md`](modulos/admin/reglas.md) |
| `/resumen` — foto rápida del negocio | [`modulos/resumen/reglas.md`](modulos/resumen/reglas.md) |
| Cómo se registra una venta | [`modulos/ventas/reglas.md`](modulos/ventas/reglas.md) |
| Ventas — especificación cerrada para el MVP | [`modulos/ventas/reglas.md`](modulos/ventas/reglas.md) |
| CRM — reglas cerradas | [`modulos/crm/reglas.md`](modulos/crm/reglas.md) |
| Inventario — reglas cerradas | [`modulos/inventario/reglas.md`](modulos/inventario/reglas.md) |
| Estado de pérdidas y ganancias — reglas cerradas | [`modulos/pyg/reglas.md`](modulos/pyg/reglas.md) |
| Descuentos y promociones — reglas cerradas | [`modulos/promociones/reglas.md`](modulos/promociones/reglas.md) |
| Panel de control — construido | [`modulos/panel-de-control/reglas.md`](modulos/panel-de-control/reglas.md) |
| Migración de datos — reglas cerradas, mayormente construida | [`modulos/importacion-de-datos/reglas.md`](modulos/importacion-de-datos/reglas.md) |
| Apartados — desarrollo a la medida de Manantial, no un módulo del producto | [`modulos/apartados/reglas.md`](modulos/apartados/reglas.md) |
| Nómina — reglas cerradas | [`modulos/nomina/reglas.md`](modulos/nomina/reglas.md) |
| Devoluciones y garantías — reglas cerradas, construido | [`modulos/devoluciones-y-garantias/reglas.md`](modulos/devoluciones-y-garantias/reglas.md) |
| Los módulos del producto, y su estado | [`empresa/modulos-y-estado.md`](empresa/modulos-y-estado.md) |
| Orden de construcción | [`empresa/modulos-y-estado.md`](empresa/modulos-y-estado.md) |
| Planes y precios | [`empresa/planes-y-precios.md`](empresa/planes-y-precios.md) |
| Cobros | [`modulos/cobros-y-suscripciones/reglas.md`](modulos/cobros-y-suscripciones/reglas.md) y, desde «Cobro variable por uso…», [`modulos/facturacion-electronica/reglas.md`](modulos/facturacion-electronica/reglas.md) |
| Formulario de agendamiento | [`modulos/landing-y-agendamiento/reglas.md`](modulos/landing-y-agendamiento/reglas.md) |
| Cuenta y sesión | [`modulos/cuenta-y-sesion/reglas.md`](modulos/cuenta-y-sesion/reglas.md) |
| Pendientes | cada carpeta tiene su `pendientes.md`; el índice de todos: [`pendientes.md`](pendientes.md) |
| Lista completa de correos transaccionales | [`modulos/correos/reglas.md`](modulos/correos/reglas.md) |
| Ideas futuras | [`equipo/ideas-futuras.md`](equipo/ideas-futuras.md) |
| Cómo trabajar conmigo | [`CLAUDE.md`](../CLAUDE.md) (se queda: son reglas que siempre aplican) |
| Puntos de venta y kiosko (no tenía sección propia) | [`modulos/puntos-de-venta/reglas.md`](modulos/puntos-de-venta/reglas.md) — escrito de nuevo a partir del código |

> El `CLAUDE.md` de antes completo sigue disponible en el historial de git (`git log --follow -- CLAUDE.md`).

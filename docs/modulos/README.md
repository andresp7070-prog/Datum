# Módulos del producto

Una carpeta por módulo, todas con los mismos 6 archivos para que siempre sepas dónde buscar:

| Archivo | Para qué sirve |
|---|---|
| `README.md` | Qué es el módulo, en qué estado está, con quién se conecta (resumen), qué cuidar, y sus pantallas y código. |
| `reglas.md` | Las reglas y decisiones, tal como estaban escritas (texto movido sin cambios). Aquí se editan cuando algo cambia. |
| `conexiones.md` | **Qué revisar si cambias algo aquí** y de qué otros módulos depende; las tablas, vistas y funciones que toca. *Generado.* |
| `integraciones-y-credenciales.md` | Servicios externos, variables de entorno (solo nombres), llaves y su historial. *Generado.* |
| `cambios.md` | Historial de cambios al código del módulo, de `git log`. *Generado.* |
| `pendientes.md` | Cabos sueltos y decisiones abiertas. |

El mapa que junta a todos: [`../mapa-de-impacto.md`](../mapa-de-impacto.md). Índice general: [`../README.md`](../README.md).

<!-- generado:inicio modulos -->
**Medir y decidir**

| Módulo | Qué es | Pendientes abiertos |
|---|---|---:|
| [Resumen](resumen/README.md) | La primera pantalla: una foto del negocio de hoy (ventas, utilidad, deudas, inventario y promociones). | 0 |
| [Estado de pérdidas y ganancias (P y G)](pyg/README.md) | Cuánto se ganó: ingresos − costos − gastos, con deudas y proyecciones. | 0 |
| [Panel de control (Insights)](panel-de-control/README.md) | Gráficas por módulo, con filtros que se suman haciendo clic y comparación con el período anterior. | 5 |

**Vender**

| Módulo | Qué es | Pendientes abiertos |
|---|---|---:|
| [Ventas](ventas/README.md) | Registrar una venta en una sola pantalla, ver el historial, descargarlo y proyectar. | 0 |
| [CRM](crm/README.md) | Clientes, su ficha con perfil de compra y calificación, y (solo en modo leads) el embudo de etapas. | 1 |
| [Inventario](inventario/README.md) | Productos y servicios, stock con lotes, recetas, proveedores y proyecciones. | 3 |
| [Promociones y descuentos](promociones/README.md) | Campañas de descuento, 2x1 y «lleve X gratis», su desempeño y los cupones de los clientes. | 1 |
| [Devoluciones y garantías (con cupones)](devoluciones-y-garantias/README.md) | Devolver o reclamar una garantía en un solo paso (reembolso, cambio o cupón), con nota crédito automática. | 2 |
| [Apartados](apartados/README.md) | A la medida de Manantial: el cliente abona, se separa la prenda y tiene 30 días para completar el pago. | 0 |
| [Puntos de venta y kiosko](puntos-de-venta/README.md) | Varios locales por empresa, el selector de punto y el kiosko de autopedido. | 1 |

**Personas**

| Módulo | Qué es | Pendientes abiertos |
|---|---|---:|
| [Nómina](nomina/README.md) | Sueldo fijo, desprendibles, aportes patronales, prestaciones, vacaciones y liquidación. | 0 |

**Cobrar y facturar**

| Módulo | Qué es | Pendientes abiertos |
|---|---|---:|
| [Facturación electrónica (Factus)](facturacion-electronica/README.md) | Facturas, notas crédito y notas débito ante la DIAN, a través de Factus. | 5 |
| [Cobros y suscripciones (Wompi)](cobros-y-suscripciones/README.md) | Cobro automático de la suscripción con Wompi (tarjeta o Bancolombia). | 5 |

**Administrar la plataforma**

| Módulo | Qué es | Pendientes abiertos |
|---|---|---:|
| [Administrador (panel de Andrés)](admin/README.md) | El panel de Andrés: empresas cliente, crear cliente, editar plan y el negocio interno de Datum. | 0 |
| [Cuenta y sesión](cuenta-y-sesion/README.md) | Iniciar sesión, contraseñas, aceptar el contrato y los candados que deciden a dónde va cada persona. | 0 |
| [Importación de datos (migración)](importacion-de-datos/README.md) | Traer ventas históricas, inventario y recetas desde otra herramienta. | 2 |

**Comunicar**

| Módulo | Qué es | Pendientes abiertos |
|---|---|---:|
| [Landing pública y agendamiento](landing-y-agendamiento/README.md) | La página pública, los términos y el agendamiento de reuniones tipo Calendly. | 1 |
| [Correos transaccionales](correos/README.md) | Los 11 correos del ciclo de vida de un cliente, enviados por Resend. | 6 |
<!-- generado:fin modulos -->

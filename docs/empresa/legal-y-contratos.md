# Empresa — datos con impacto legal y contratos

> Texto **movido sin cambios** desde `CLAUDE.md` el 2026-12-22 (secciones: «Datos con impacto legal»). Sección de referencia rápida para uso legal/tributario, pensada para copiar y pegar tal cual a un asesor legal.
> Las frases como «ver "Pendientes"» usan los nombres antiguos de las secciones: la tabla «Dónde quedó cada sección de CLAUDE.md» de [`docs/README.md`](../README.md) dice a qué archivo corresponde cada una.

## Datos con impacto legal

> Sección de referencia rápida para uso legal/tributario — pensada para copiar y pegar tal cual a un asesor legal. Todo el contenido de acá abajo es texto tomado literalmente de otras partes de este archivo o del código fuente (`src/app/landing.tsx`), no un resumen ni una interpretación. Se actualiza en el mismo momento en que cambie cualquiera de estos datos en el resto del archivo o en el código — nunca queda desactualizada a propósito.


### 1. Planes y precios vigentes
Tomado literalmente de la sección "Planes y precios" de este archivo:

> **La estructura ya está decidida: suscripción mensual pura, sin ningún cobro inicial de implementación.** Los montos de la tabla de abajo son los vigentes desde 2026-10-26. Antes de eso, desde 2026-08-28, eran $125.500/$280.900/$415.700/$466.700. A propósito no incluyen el 19% de IVA — eso se dejó afuera adrede, para no subir el precio por un impuesto que hoy no aplica.
>
> **Los planes NO son paquetes fijos de módulos — el cliente elige cuáles quiere, hasta el límite de su plan. Panel de control (Insights) es la excepción: siempre viene gratis en cualquier plan, sin ocupar cupo.**

| Plan | Módulos permitidos | Mensual |
|---|---|---|
| Basic | 1 módulo | $199.000 COP/mes |
| Startup | Hasta 3 módulos, a elección del cliente | $409.000 COP/mes |
| Pyme | Hasta 5 módulos, a elección del cliente | $649.000 COP/mes |
| Enterprise | Todos los módulos disponibles | $799.000 COP/mes |

> Estos son los nombres y precios que ya están publicados en la landing (`src/app/landing.tsx`, constante `PLANES`), en el formulario "Crear cliente" (`/admin/clientes/nuevo`) y en el contrato que cada cliente ve y acepta dentro de la plataforma (`src/app/aceptar-terminos/contrato.tsx`) — las tres fuentes ya dicen lo mismo (actualizado 2026-10-26). El archivo `Contrato_Datum_Prestacion_Servicios_SaaS.docx` original se quedó con los precios/planes de antes del 2026-08-28 — no se actualiza solo.

> Como el cliente elige libremente sus módulos dentro del límite de su plan, ningún módulo de pago del catálogo (Ventas, CRM, Inventario, Estado de Resultados, Nómina, Promociones) necesita asignación especial a un plan — todos están disponibles para elegir en los cuatro planes, la única diferencia es cuántos. Facturación electrónica no aparece en esa lista porque todavía no existe como funcionalidad; Devoluciones y garantías tampoco, porque vive dentro de Ventas, no como módulo aparte. Panel de control tampoco aparece porque no cuenta contra ningún límite — va incluido gratis siempre.

> **Los precios de hoy no incluyen IVA — actualmente eres No responsable de IVA (código 49 en el RUT), así que no se cobra ni se declara.** **Decidido (2026-11-05): si en el futuro se supera el umbral de 3.500 UVT/año y se pierde esa condición, los precios de la tabla ($199.000/$409.000/$649.000/$799.000) se mantienen como precio final — Datum absorbe el IVA desde su propio margen, nunca el cliente.**


### 1.1. Período de prueba gratuita y vigencia (contrato)
Tomado literalmente del `Contrato_Datum_Prestacion_Servicios_SaaS.docx` (Cláusula Primera, literal h; Cláusula Quinta; Cláusula Sexta):

> h) Período de Prueba Gratuita: los primeros quince (15) días calendario contados desde la fecha de activación de la Plataforma, durante los cuales EL CLIENTE podrá usarla sin costo, conforme a la Cláusula Quinta.
>
> 5.1. Período de Prueba Gratuita. EL CLIENTE contará con un Período de Prueba Gratuita de quince (15) días calendario, contado a partir de la fecha de activación de la Plataforma, durante el cual podrá usarla sin costo. El cobro de la Cuota de Suscripción iniciará al vencimiento del Período de Prueba Gratuita. Durante el Período de Prueba Gratuita, EL CLIENTE podrá terminar este Contrato en cualquier momento, sin necesidad de preaviso ni penalidad alguna, mediante aviso escrito a EL PRESTADOR.
>
> 5.2. Condiciones del Período de Prueba Gratuita. El Período de Prueba Gratuita solo aplica una única vez por EL CLIENTE. Si EL CLIENTE cancela el Contrato durante o al finalizar dicho período y posteriormente contrata nuevamente los servicios de EL PRESTADOR, no tendrá derecho a un nuevo Período de Prueba Gratuita.
>
> 6.2. La Fase de Suscripción tendrá una vigencia inicial de doce (12) meses contados a partir de la fecha de activación de la Plataforma, y se renovará automáticamente por períodos iguales y sucesivos, salvo que cualquiera de las partes manifieste por escrito su intención de no renovar, con una antelación mínima de treinta (30) días al vencimiento del período en curso.

**Cambio reciente:** el Período de Prueba Gratuita bajó de 30 a 15 días el 2026-08-10 — ya editado en `Contrato_Datum_Prestacion_Servicios_SaaS.docx` (cláusulas 1.h, 5.1 y el Anexo No. 1; la frase de inicio de cobro se reescribió de "a partir del segundo mes" a "al vencimiento del Período de Prueba Gratuita", ya que "segundo mes" solo tenía sentido con un período de 30 días).

> **Nota:** este contrato es un borrador de uso interno (así lo indica su propia nota inicial) — falta que un abogado colombiano habilitado lo revise antes de usarlo con un cliente real.


### 2. Descuento por pago anual (código público, `src/app/landing.tsx`)
Tomado literalmente del código de la landing pública:

- `const DESCUENTO_ANUAL = 0.15;`
- Badge visible al público en el selector de facturación: `Anual <span className="off-badge">-15% OFF</span>`
- Precios base mensuales usados en el cálculo (constante `PLANES`): Startup `mensual: 99900`, Pyme `mensual: 199900`, Enterprise `mensual: 349900`.
- Fórmula tal cual está en el código: `totalSinDescuento = plan.mensual * 12`; `totalConDescuento = totalSinDescuento * (1 - DESCUENTO_ANUAL)`.

**Cambio reciente:** este descuento bajó de 20% a 15% el 2026-08-06.


### 3. Lista completa de módulos del producto (estén o no asignados a un plan)
Tomado literalmente de la sección "Los módulos del producto, y su estado" de este archivo:

| Módulo | Estado |
|---|---|
| Informe general de ventas | **construido** — ver detalle arriba (sección "Cómo se registra una venta" y "Ventas — especificación cerrada para el MVP") |
| CRM | **construido** — ver detalle arriba (sección "CRM — reglas cerradas") |
| Inventario | **construido** — ver detalle arriba (sección "Inventario — reglas cerradas") |
| Estado de pérdidas y ganancias | **construido** — ver detalle arriba (sección "Estado de pérdidas y ganancias — reglas cerradas") |
| Proyecciones e insights | **construido** — Panel de control, ver detalle arriba |
| Descuentos y promociones | **construido** — ver detalle arriba (sección "Descuentos y promociones — reglas cerradas") |
| Facturación electrónica | **adelantado por decisión explícita de Andrés (2026-11-03). La integración con Factus en sí ya no está en pausa (desde 2026-11-17, credenciales de sandbox obtenidas y probadas) — solo sigue en pausa cobrarle al cliente por su uso, porque eso sí depende de Wompi en producción — ver "Pendientes".** Ser reconocidos directamente por la DIAN como proveedor tecnológico se descartó — exige patrimonio líquido ≥20.000 UVT (~$1.047 millones COP en 2026) y activos fijos ≥10.000 UVT, fuera de alcance para Datum en esta etapa. El camino es integrar el módulo de Ventas con un proveedor tecnológico YA habilitado por la DIAN vía su API — Datum le manda los datos de la venta, ellos firman/transmiten/validan ante la DIAN y devuelven el documento. **Proveedor elegido: Factus (confirmado 2026-10-28)** — se mencionó "Alanube" al pedir adelantar esto, pero se confirmó que sigue siendo Factus (2026-11-03). **Precio al cliente final decidido (2026-11-19): $99 COP por documento electrónico emitido, tarifa plana** — mecanismo ya explicado conceptualmente en la sección "Cobros" (variable, por uso, a diferencia de la suscripción fija); ver ahí el detalle y la tabla de costos reales de Factus. Sigue pendiente solo definir cómo se traslada a cada cliente el costo del certificado digital por NIT (~$130.000 COP/año, aparte de la bolsa) — no bloquea empezar la integración técnica con Factus, pero sí afecta la rentabilidad real en clientes de bajo volumen. |
| Nómina | **fase 1 y fase 2 construidas** — ver detalle arriba: empleados, generar período, marcarlo pagado (con aportes patronales), desprendible en pantalla, y prestaciones sociales acumuladas. Falta confirmar el envío del desprendible por correo (pendiente a propósito). |
| Devoluciones y garantías | **construido** — ver detalle arriba. Vive como pestaña dentro de Ventas, no como módulo propio en `modulos_activos`. |

Nota aparte, no listada en esa tabla porque no es un módulo del producto sino desarrollo a la medida de un cliente específico (Manantial): **Apartados**. Tomado literalmente de la sección "Apartados — desarrollo a la medida de Manantial, no un módulo del producto":

> Esto es desarrollo específico para un cliente (ver "Planes y precios" — se cobra aparte de la suscripción), no un módulo general: se activa a mano con `empresas.permite_apartados`, igual criterio que `crm_modo` — ninguna otra empresa ve el check "Es un apartado" en Agregar venta ni la pestaña "Apartados".


### 4. Cómo se cobra
Tomado literalmente de la sección "Cobros" de este archivo:

> Por ahora, manuales (transferencia + factura de venta simple). No integrar ninguna pasarela de pagos todavía — eso viene después de validar con los primeros clientes reales.
>
> **En preparación: cobro recurrente autogestionable con un mes de prueba.** La idea es que cada empresa cliente pueda agregar su propio método de pago dentro de la plataforma (sin que tú tengas que cobrar manual), con un mes gratis antes del primer cobro. La tarjeta nunca se guarda en la base de datos de Datum — eso siempre vive en la pasarela de pago, por PCI. Candidatos evaluados: Wompi y Bold (ambos permiten registrarse como persona natural, sin necesidad de Cámara de Comercio — solo RUT y cuenta bancaria; en ambos, el momento de cobrar se decide desde el código propio, no desde la pasarela, siguiendo el principio de portabilidad de este documento). Ya existe la tabla `suscripciones` en `schema.sql` con el estado de cada empresa (prueba/activa/vencida/cancelada) y las fechas del ciclo — todavía no hay pasarela elegida ni webhook conectado, así que esto no cambia el cobro manual de hoy.

**Pasarela elegida: Wompi (decidido 2026-10-28 — cambio desde Bold).** Comparación original (investigado 2026-08-27): las dos SÍ pueden hacer cobro recurrente — ambas tienen checkout hospedado (los datos de tarjeta nunca tocan los servidores de Datum, cumple PCI) y permiten guardar el método de pago del cliente para cobrarle después vía API. **Corrección (2026-10-28, tras revisar la documentación real de Wompi): no tiene un producto de "suscripciones" que cobre solo.** El patrón real se llama "Fuentes de pago": se tokeniza la tarjeta una vez (lo más simple es con su Widget en modo tokenización, un `<script>` que ya hace Wompi, sin que la tarjeta pase por nuestro servidor), se crea con esa tarjeta tokenizada una fuente de pago reutilizable (`payment_source_id`), y el cobro de cada mes lo dispara Datum mismo creando una transacción nueva contra esa fuente — con un proceso propio (cron, el mismo patrón que ya usan los demás procesos automáticos del proyecto), exactamente el mismo trabajo que habría exigido Bold, no menos. Antes de crear la fuente de pago hay que mostrarle al cliente y que acepte los propios términos de Wompi (un "token de aceptación" + uno de tratamiento de datos personales que da su API) — aparte de nuestro propio contrato, ya cubierto en `/aceptar-terminos`. **Motivo del cambio (2026-10-28): malas experiencias previas con Bancolombia.** En el modelo Agregador de Wompi, el desembolso va a una cuenta de Bancolombia o a Nequi (esto último solo si te registras como persona natural) — se eligió **Nequi como destino del dinero, por ahora**, justamente para evitar Bancolombia; queda anotado que esta elección se revisa cuando el negocio crezca (ver la nota de abajo sobre el tope de Nequi). **Estado de la cuenta (confirmado 2026-10-28): la cuenta de Wompi ya está creada y activa** — a diferencia de Bold, que se quedó bloqueada en revisión — así que ya se puede generar llaves de API y empezar la integración real.

**Nequi como destino del dinero (confirmado 2026-10-28, elegido por evitar Bancolombia — ver arriba)**: pendiente antes de lanzar Datum confirmar que esa cuenta de Nequi ya esté como "cuenta de ahorros" y no como "depósito de bajo monto" — el modo bajo monto tiene un tope de ~$11.024.727 COP en movimientos por mes (cifra 2026, ligada a la UVT), que se podría alcanzar rápido si varios clientes pagan el mismo mes; pasar a cuenta de ahorros quita ese tope y se hace gratis desde la misma app de Nequi.

**Comparación de comisiones (cotizado 2026-08-27, Wompi Plan Avanzado vs. Bold — cifra de Bold confirmada con su propio simulador de cobro, así que ya se sabe que su tarifa mostrada incluye IVA)**: Wompi cobra 2,65% + $700 + IVA por transacción exitosa con tarjeta; Bold cobra 3,59% + $900, IVA ya incluido.

> **Desactualizada tras el cambio de precios de 2026-10-26** — la tabla de abajo (y la proyección a 10/100/500 clientes que sigue) todavía calcula sobre los precios de $125.500/$280.900/$415.700/$466.700, no sobre los nuevos $199.000/$409.000/$649.000/$799.000. Las comisiones en sí (2,65%+$700 Wompi, 3,59%+$900 Bold) siguen siendo las vigentes — solo los montos recibidos y las diferencias cambian con el precio nuevo. Pídemelo si quieres que la recalcule.

| Plan | Precio | Recibes con Wompi | Recibes con Bold | Diferencia |
|---|---|---|---|---|
| Basic | $125.500 | $120.709 | $120.095 | +$615 a favor de Wompi |
| Startup | $280.900 | $271.209 | $269.916 | +$1.293 a favor de Wompi |
| Pyme | $415.700 | $401.758 | $399.876 | +$1.882 a favor de Wompi |
| Enterprise | $466.700 | $451.150 | $449.045 | +$2.104 a favor de Wompi |

Proyectado a 10/100/500 clientes en el mismo plan (una mezcla real de planes cae entre estas cifras) — diferencia mensual total (Wompi menos Bold):

| Plan | 10 clientes | 100 clientes | 500 clientes |
|---|---|---|---|
| Basic | $6.148 | $61.481 | $307.405 |
| Startup | $12.931 | $129.313 | $646.565 |
| Pyme | $18.815 | $188.153 | $940.765 |
| Enterprise | $21.042 | $210.415 | $1.052.075 |

Wompi siempre deja un poco más de plata (~0,5% del monto), y la ventaja crece con el volumen pero no cambia de orden de magnitud — no es, por sí sola, razón suficiente para descartar a Bold frente a su ventaja en flexibilidad de desembolso (ver arriba).

Tomado literalmente de la sección "Planes y precios" de este archivo (cargos únicos fuera de la suscripción):

> **Desarrollo específico para un cliente se cobra aparte, fuera de la suscripción.** Si una empresa cabe en la plataforma tal como está — usando `atributos` (JSON) para lo que varía por su tipo de negocio, sin tocar el esquema ni el código — no hay ningún cobro adicional, la suscripción mensual ya lo cubre. Pero si un cliente de verdad necesita algo que requiere código nuevo (una tabla propia, una integración, una función de negocio a la medida — el mismo criterio que ya usa este archivo para decidir cuándo algo amerita tabla propia en vez de `atributos`), ese trabajo se cotiza y se cobra aparte, como un proyecto puntual. **Decidido (2026-11-03): se cobra por horas, a $60.000–$90.000 COP/hora según la complejidad del trabajo** — rango fijado comparando contra el mercado: el piso de costos de un freelance en Colombia ronda los $23.000 COP/hora, y un desarrollador colombiano medio/senior que factura a clientes extranjeros en dólares cobra el equivalente a ~$100.000–$170.000 COP/hora; este rango queda a mitad de camino, pensado para un cliente pyme local pagando en pesos, no un contrato de outsourcing. Sigue sin existir una pantalla ni proceso para cotizar/facturar esto — hoy es solo la cifra de referencia para cuando Andrés cotice un proyecto puntual a mano.

Texto público vigente en Términos y condiciones (`src/app/landing.tsx`, sección "4. Planes, pagos y facturación" del diálogo legal, última actualización ahí indicada: enero de 2026):

> El acceso a Datum se ofrece mediante suscripción mensual o anual, según el plan elegido. Los precios pueden ajustarse con previo aviso razonable. La cancelación no genera reembolsos por periodos ya facturados, salvo que la ley aplicable indique lo contrario.


### 5. Otros datos con implicación legal o tributaria ya definidos en el proyecto
- **Manejo de tarjetas / PCI** (sección "Cobros"): "La tarjeta nunca se guarda en la base de datos de Datum — eso siempre vive en la pasarela de pago, por PCI."
- **Jurisdicción declarada en los Términos y condiciones publicados** (`src/app/landing.tsx`, sección "8. Ley aplicable"): "Estos términos se rigen por las leyes de la República de Colombia."
- **Correo de contacto legal publicado** (`src/app/landing.tsx`, sección "9. Contacto" de Términos y condiciones): `andresp7070@gmail.com`.
- **Última actualización declarada de los Términos y condiciones publicados**: enero de 2026.
- **Descripción del servicio publicada** (`src/app/landing.tsx`, sección "2. Descripción del servicio"): "Datum es una plataforma de gestión para empresas que incluye, según el plan contratado, módulos de ventas, CRM, inventario, estado de resultados, nómina y paneles de control, entre otros. Nos reservamos el derecho de agregar, modificar o retirar funcionalidades para mejorar el servicio."
- **Propiedad de los datos, publicado en Términos y condiciones** (sección "5. Propiedad intelectual"): "El software, el diseño y la marca Datum son propiedad de sus creadores. Los datos que ingreses a la plataforma (ventas, clientes, inventario, etc.) siguen siendo tuyos en todo momento."


### 6. Documentos legales existentes (borradores, pendientes de revisión por abogado)
- **`Contrato_Datum_Prestacion_Servicios_SaaS.docx`** — contrato de prestación de servicios de implementación y licencia de uso de la Plataforma, con el Anexo No. 1 (ficha técnica del plan) integrado en el mismo archivo. Ya incorpora: identificación de EL PRESTADOR como persona natural, condición de No responsable de IVA, el modelo de módulos a elección por plan (sección 1 arriba), el descuento del 15% por pago anual, el Período de Prueba Gratuita de 15 días (sección 1.1 arriba), vigencia inicial de 12 meses con renovación automática, forma de pago por transferencia bancaria (con la pasarela electrónica prevista como opción futura), tratamiento de datos personales (EL CLIENTE como Responsable, Datum como Encargado), y habilitación expresa de firma electrónica conforme a la Ley 527 de 1999 — sin que a la fecha se haya elegido un proveedor de firma electrónica para ejecutarla.
- **Política de Tratamiento de Datos Personales** (`Politica_Tratamiento_Datos_Personales_Datum.docx`) — primer borrador construido sobre la Ley 1581 de 2012 y el Decreto 1377 de 2013. **Confirmado (2026-08-10):** Edgar Andrés Peña López es quien atiende las solicitudes de los titulares, tal como ya lo dejaba el borrador — no hace falta cambiar el texto en ese punto. **Región de hosting, confirmada por Andrés con capturas de los paneles (2026-12-21):** la base de datos de producción (Supabase) está en West US (Oregón, EE. UU., AWS us-west-2) y las funciones de la aplicación (Vercel) se ejecutan en EE. UU. — hasta el 2026-12-21 en Washington D. C. (iad1) y desde entonces en Portland, Oregón (pdx1). La base de pruebas "Datum-test-first" (solo pruebas, sin clientes reales) está en East US (North Virginia, AWS us-east-1), confirmado por Andrés con capturas el 2026-12-22. **Sigue pendiente:** la región de los demás proveedores que reciben datos (Resend, Wompi, Factus, Google); y cerrar con esto la sección de Transferencia y transmisión de datos del borrador — los datos se alojan y procesan fuera de Colombia, y qué implica eso para la Política (transmisión o transferencia internacional) lo define Oficina o el abogado, no el código.
- **Ambos documentos son borradores de uso interno** (así lo indica su propia nota inicial) — falta que un abogado colombiano habilitado los revise antes de usarlos con un cliente real.


### 7. Cláusula de limitación de responsabilidad (actualizada 2026-11-10)
Tomado literalmente de `src/app/aceptar-terminos/contrato.tsx` (Cláusula Décima Tercera):

> 1. Salvo lo previsto en el numeral 2, EL PRESTADOR no estará obligado a pagar a EL CLIENTE ninguna suma de dinero, indemnización ni compensación de ninguna naturaleza, por ninguna reclamación que se derive de este Contrato o del uso de la Plataforma, sea de responsabilidad contractual o extracontractual. Esto incluye, sin limitarse a: (i) lucro cesante; (ii) pérdida de datos, incluso si la pérdida fue causada por EL PRESTADOR; (iii) pérdida de oportunidades de negocio, de clientes o de ingresos; ni (iv) daños indirectos, incidentales, consecuenciales o punitivos.
> 2. Lo dispuesto en el numeral 1 no aplica cuando el daño haya sido causado por dolo de EL PRESTADOR o por su culpa grave. En ese único caso, EL PRESTADOR responde conforme a las reglas generales de la responsabilidad civil y comercial colombiana. Esta excepción existe porque la ley colombiana no permite pactar de antemano que no se responderá por el propio dolo o culpa grave.
> 3. Nada de lo previsto en esta cláusula limita ningún derecho irrenunciable que la ley reconozca a EL CLIENTE, ni su derecho a terminar este Contrato conforme a la Cláusula Décima Cuarta, ni a que se le devuelva la parte del precio pagada por un período de servicio que EL PRESTADOR no haya llegado a prestar.

**Cambio reciente:** hasta el 2026-11-10, esta cláusula topaba la responsabilidad de EL PRESTADOR al valor pagado por EL CLIENTE en los últimos 6 meses, en vez de excluirla por completo (salvo dolo/culpa grave) como queda ahora — es un cambio sustancial, no solo de redacción, confirmado explícitamente por Andrés. Texto preparado por Oficina Datum (Director Legal) y aprobado por Andrés antes de aplicarlo.

Versión en lenguaje simple, publicada en los T&C públicos (`src/app/terminos/page.tsx`, sección "6. Limitación de responsabilidad" — el mismo texto, palabra por palabra, también vive en el diálogo legal de `src/app/landing.tsx`, que se mantiene idéntico a propósito):

> Datum se ofrece "tal cual". Hacemos lo posible por mantener el servicio disponible y seguro, pero no garantizamos que esté libre de interrupciones o errores. Salvo que el daño haya sido causado por dolo o culpa grave de nuestra parte (caso en el que respondemos según las reglas generales, porque la ley no permite excluir eso de antemano), Datum no paga ninguna suma de dinero ni compensación por reclamos derivados del uso de la plataforma — incluyendo lucro cesante, pérdida de datos, pérdida de oportunidades de negocio, ni daños indirectos. Esto no limita ningún derecho irrenunciable que la ley te reconozca.

**Regla general hacia adelante (agregada 2026-11-10):** cualquier cláusula que exista tanto en el contrato (`src/app/aceptar-terminos/contrato.tsx`) como en los T&C públicos (mismo criterio que ya aplicaba solo entre `terminos/page.tsx` y el diálogo de `landing.tsx` — ver el comentario dentro de `terminos/page.tsx`) se mantiene sincronizada en sustancia entre los tres — formal en el contrato, en lenguaje simple para el público en los T&C — aunque la redacción nunca sea idéntica palabra por palabra. **No significa que el contrato completo deba aparecer en los T&C públicos** — Andrés decidió explícitamente no ir por ahí (2026-11-10) — solo los temas que ya se solapan entre ambos hoy: propiedad intelectual, planes y pagos, ley aplicable, y limitación de responsabilidad. Cuando cambie uno de esos temas en cualquiera de los dos documentos, hay que replicar el cambio (en su versión correspondiente) en el otro, y avisarlo explícitamente — nunca asumir que ya quedó sincronizado solo.

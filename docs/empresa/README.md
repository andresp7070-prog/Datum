# Empresa — el negocio

> Diagnóstico personalizado + plataforma propia de gestión para pymes colombianas: ventas, CRM, inventario, estado de pérdidas y ganancias, proyecciones e insights en un solo lugar, sin que la empresa necesite un equipo de BI interno.

Esta carpeta guarda lo que describe **el negocio** (a quién se le vende, a qué precio, bajo qué contrato, qué módulos existen), no el código. Para el código y la técnica, mira [`../plataforma/`](../plataforma/README.md) y [`../modulos/`](../modulos/README.md).

## Qué hay en esta carpeta

| Archivo | Para qué sirve |
|---|---|
| [`planes-y-precios.md`](planes-y-precios.md) | Los cuatro planes, sus precios vigentes, la regla de «el cliente elige sus módulos hasta el límite de su plan», el IVA y cómo se cobra el desarrollo a la medida. |
| [`legal-y-contratos.md`](legal-y-contratos.md) | Todo lo que tiene impacto legal o tributario, listo para copiar y pegar a un asesor: planes y precios, período de prueba, descuento anual, cómo se cobra, términos publicados, documentos legales y la cláusula de limitación de responsabilidad. |
| [`modulos-y-estado.md`](modulos-y-estado.md) | La lista completa de módulos del producto, cuáles están construidos y en qué orden se construyen. |
| [`guion-reunion-cliente.md`](guion-reunion-cliente.md) | Qué preguntar en la reunión con un cliente nuevo para saber exactamente qué activar en su cuenta. |
| [`resumen-empresa-para-abogado.md`](resumen-empresa-para-abogado.md) | Resumen de qué es Datum y cómo funciona comercialmente, para pasárselo a un abogado al redactar el contrato. |
| [`pendientes.md`](pendientes.md) | Cabos sueltos del lado del negocio (documentos legales por revisar, cotización del desarrollo a la medida, IVA). |

## Lo que hay que tener presente

- **Cómo se vende:** suscripción mensual pura, sin cobro inicial de implementación; 15 días de prueba gratuita; el cliente elige sus módulos hasta el límite de su plan; el desarrollo a la medida se cobra aparte, por horas. Las cifras vigentes están **solo** en [`planes-y-precios.md`](planes-y-precios.md): no las copies a otros lados sin avisar.
- **Quién vende:** Datum pertenece a una persona natural (Andrés). Hoy no es responsable de IVA, así que los precios no incluyen IVA; qué pasa si eso cambia está decidido en [`planes-y-precios.md`](planes-y-precios.md).
- **Lo que se rompe si se cambia en un solo lugar:** los planes y precios viven en la landing (`src/app/landing.tsx`), en «Crear cliente» y en el contrato que cada cliente acepta (`src/app/aceptar-terminos/contrato.tsx`); las cláusulas que existen a la vez en el contrato y en los Términos públicos (propiedad intelectual, planes y pagos, ley aplicable, limitación de responsabilidad) se mantienen iguales en sustancia. Si cambias una, cambia la otra y avisa.
- **El contrato y la política de datos son borradores** de uso interno: falta que un abogado colombiano habilitado los revise antes de usarlos con un cliente real. Los `.docx` originales no están en este repositorio; el texto que ve y acepta cada cliente es el de `src/app/aceptar-terminos/contrato.tsx`.

## Lo que vive en otro repositorio (privado, a propósito)

**Oficina-Datum** (`andresp7070-prog/Oficina-Datum`, privado) es la base de conocimiento de los equipos que ayudan a operar el negocio: **marca** (`MARCA.md`, el brand book), **competidores** (`COMPETIDORES.md`), **legal/** (marco legal), **contabilidad/** (marco tributario) y **creativo/** (copy, visual y bench). Su regla: lee este repositorio como fuente de verdad pero **nunca escribe aquí**; lo que produce para el producto lo entrega como archivo a Andrés, y el chat «Datum» lo revisa y lo aplica. Por eso la marca de [`../marca/README.md`](../marca/README.md) solo apunta a ese brand book en vez de copiarlo.

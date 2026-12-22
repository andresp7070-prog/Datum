# Empresa — módulos del producto y su estado

> Texto **movido sin cambios** desde `CLAUDE.md` el 2026-12-22 (secciones: «Los módulos del producto, y su estado», «Orden de construcción»). La lista completa de módulos del producto, cuáles están construidos y en qué orden se construyen.
> Las frases como «ver "Pendientes"» usan los nombres antiguos de las secciones: la tabla «Dónde quedó cada sección de CLAUDE.md» de [`docs/README.md`](../README.md) dice a qué archivo corresponde cada una.

## Los módulos del producto, y su estado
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

## Orden de construcción
1. Cimientos: login + esquema + Row Level Security funcionando, de punta a punta
2. Ventas + CRM (incluye el buscador de clientes y `registrar_venta()`)
3. Inventario + Estado de pérdidas y ganancias (incluye utilidad por producto y por categoría)
4. Proyecciones + Insights
5. Descuentos y promociones
6. Migración de datos (pantalla de importación) — solo al llegar al primer cliente piloto real, no antes
7. Facturación electrónica — pensada originalmente para el final, Andrés decidió explícitamente adelantarla (2026-11-03) con Factus como proveedor. La integración técnica ya no espera a Wompi (desde 2026-11-17); solo cobrarle al cliente por su uso sigue esperando a que Wompi en producción funcione a la perfección. Ver detalle en la tabla de módulos y en "Pendientes".

No adelantes fases sin que yo lo pida. Prefiero un módulo bien hecho que cinco a medias. Dentro de cada fase, primero la lógica y los datos correctos, las gráficas y visualizaciones van al final.

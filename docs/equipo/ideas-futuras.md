# Equipo — ideas futuras (anotadas, no construir todavía)

> Texto **movido sin cambios** desde `CLAUDE.md` el 2026-12-22 (secciones: «Ideas futuras (anotadas, no construir todavía)»). Ideas que se anotaron para no perderlas, pero que no se construyen hasta que haya un caso real.
> Las frases como «ver "Pendientes"» usan los nombres antiguos de las secciones: la tabla «Dónde quedó cada sección de CLAUDE.md» de [`docs/README.md`](../README.md) dice a qué archivo corresponde cada una.

## Ideas futuras (anotadas, no construir todavía)
Mismo criterio que "domicilios" en Ventas: quedan escritas para no perderlas, pero no se construyen hasta que haya un caso real (un cliente que de verdad lo necesite), no antes.

- **App instalable + funcionar sin internet (offline-first) para "Agregar venta".** No como una app de escritorio aparte (eso implicaría mantener dos códigos distintos) — el camino correcto es una PWA: la misma aplicación web de Next.js, instalable desde el navegador (ícono propio, se abre sin la barra de direcciones), sin código ni build aparte. Lo offline de verdad (poder registrar una venta sin señal y que se sincronice sola al volver la conexión) es un proyecto en sí mismo, no un ajuste rápido: requiere guardar localmente el catálogo y clientes recientes, una "bandeja de salida" local para las ventas hechas sin conexión, y un proceso de sincronización que las mande a Supabase al volver el internet — con sus propios casos raros por resolver (ej. dos vendedores sin señal agotando el mismo producto al mismo tiempo). Si algún día se construye, alcance mínimo: solo el formulario de "Agregar venta" funciona offline: el resto de la aplicación (CRM, inventario, P y G, insights) sigue pidiendo conexión sin problema.

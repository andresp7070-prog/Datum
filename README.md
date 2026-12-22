# Datum

Plataforma de gestión para pymes colombianas —ventas, CRM, inventario, estado de pérdidas y ganancias, proyecciones e insights en un solo lugar— más un diagnóstico personalizado. Hecha con Next.js 16, React 19, Tailwind 4, Supabase (base de datos y autenticación) y Vercel (hosting).

## Dónde está todo

| Qué buscas | Dónde |
|---|---|
| **La documentación** (mapa mental, una carpeta por módulo, empresa, marca, plataforma, equipo) | [`docs/`](docs/README.md) |
| **Las reglas de trabajo** que siempre aplican (cómo se publica, qué nunca se rompe) | [`CLAUDE.md`](CLAUDE.md) |
| **¿Primer día en el equipo?** | [`docs/equipo/incorporacion.md`](docs/equipo/incorporacion.md) |
| **Qué revisar si cambias un módulo** | [`docs/mapa-de-impacto.md`](docs/mapa-de-impacto.md) |
| **La base de datos completa** | [`schema.sql`](schema.sql) (los cambios para bases que ya existen están en [`migraciones/`](migraciones/)) |
| **Qué está pendiente** | [`docs/pendientes.md`](docs/pendientes.md) |

## Correrlo en tu computador

```bash
npm install
cp .env.local.example .env.local   # rellénalo con los valores del ambiente de PRUEBAS (te los pasa el dueño; nunca los de producción)
npm run dev                        # http://localhost:3000
```

Antes de subir cualquier cambio deben pasar `npx tsc --noEmit`, `npm run lint` y `npm run build`.

> Esta versión de Next.js (16) tiene cambios respecto a lo que muchos conocen: antes de programar, lee la guía correspondiente en `node_modules/next/dist/docs/` (lo pide [`AGENTS.md`](AGENTS.md)).

## Reglas que no se negocian

- **Cada empresa ve solo sus propios datos** (reglas de seguridad por fila en la base de datos).
- **Todo cambio a `schema.sql` se corre a mano en las dos bases de datos** (pruebas y producción): fusionar a `main` nunca toca una base.
- **Nunca valores de llaves, contraseñas ni tokens en este repositorio: es público.** La documentación solo guarda sus nombres y dónde viven.

El detalle y el porqué de cada una están en [`CLAUDE.md`](CLAUDE.md) y en [`docs/`](docs/README.md).

# Equipo — cómo trabajamos

## Quién es quién

| Quién | Qué hace |
|---|---|
| **Andrés** | Dueño único de Datum (persona natural). **No tiene experiencia técnica**: todo se le explica en español simple, sin jerga. Decide todo lo del negocio y aprueba lo que llega a `main`. |
| **El chat «Datum»** | La sesión de Claude Code que trabaja en este repositorio. **Es el único lugar donde se aplican cambios a `main`** (decidido 2026-12-21). |
| **Oficina Datum** | Repositorio privado (`Oficina-Datum`) con equipos de agentes que ayudan a operar el negocio: **Creativo** (copy, visual, bench), **Legal** y **Contabilidad**. Leen este repositorio como fuente de verdad pero **nunca escriben aquí**: lo que producen para el producto lo entregan como archivo a Andrés y el chat «Datum» lo revisa y lo aplica. |
| **Otra persona de confianza** | Trabajará en Oficina con su propia cuenta de Claude y de GitHub. Cualquier cambio a `main` de Oficina lo aprueba Andrés (regla escrita; hoy GitHub no permite obligarla en un repositorio privado gratuito). No es colaboradora de este repositorio. |

## Acuerdos de trabajo (resumen; el texto completo está en [`../../CLAUDE.md`](../../CLAUDE.md))

- **Sesiones cortas, un objetivo claro cada vez.** Mejor «agrega la tabla de contactos con su formulario de creación» que «construye todo el CRM».
- **Se muestra qué se va a cambiar antes de tocar archivos**, y se pregunta antes de un cambio grande (tabla nueva, dependencia nueva, reestructurar algo existente), explicando el porqué en una frase.
- **Se revisan las conexiones antes de dar un cambio por bueno** y se cuenta qué se revisó, qué se probó de verdad y qué no. Se prefiere siempre el cambio que toque menos cosas.
- **No se asume.** Si algo no está escrito y no se sabe qué decisión tomar, se pregunta.
- **No se adelantan fases.** Un módulo bien hecho vale más que cinco a medias: primero la lógica y los datos correctos, las gráficas al final.

## Qué hay en esta carpeta

| Archivo | Para qué sirve |
|---|---|
| [`incorporacion.md`](incorporacion.md) | Guía para quien llega nuevo: qué leer, qué accesos pedir, cómo correrlo en local, cómo hacer un cambio sin romper nada y un glosario. |
| [`seguridad-de-cuentas.md`](seguridad-de-cuentas.md) | La verificación en dos pasos de cada servicio del proyecto (GitHub, Supabase, Vercel, Claude, Resend, Wompi, Google): dónde se activa, qué guardar y qué cuidar. |
| [`ideas-futuras.md`](ideas-futuras.md) | Ideas anotadas para no perderlas, que **no se construyen** hasta que haya un caso real. |
| [`pendientes.md`](pendientes.md) | Cabos sueltos del equipo (por ejemplo, el repaso general de la plataforma y las plantillas por tipo de negocio). |

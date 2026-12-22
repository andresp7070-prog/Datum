# Herramientas de la documentación

Esta carpeta tiene lo que mantiene ordenada la documentación: un script y un archivo de datos. No hace falta instalar nada (solo Python 3).

## `actualizar_mapas.py` — pone al día lo generado

```bash
python3 docs/herramientas/actualizar_mapas.py              # regenera todo lo generado
python3 docs/herramientas/actualizar_mapas.py --verificar  # no escribe nada: avisa si algo quedó desactualizado o roto
```

Qué hace, en simple:

1. Lee `modulos.json` (quién es dueño de qué).
2. Recorre `src/` y `schema.sql` y detecta, para cada módulo: sus pantallas y rutas, qué tablas, vistas y funciones de la base de datos lee o escribe, qué variables de entorno usa (**solo los nombres**), qué archivos de otros módulos importa y si usa la llave de servicio de Supabase.
3. Lee `git log` y arma el historial de cambios de cada módulo.
4. Reescribe los archivos generados (los que dicen «Archivo generado» arriba): en cada carpeta de módulo `README.md`, `conexiones.md`, `integraciones-y-credenciales.md` y `cambios.md`; además `plataforma/credenciales-y-servicios.md`, `plataforma/cambios.md`, `mapa-de-impacto.md` y las tablas marcadas con `<!-- generado:inicio … -->` dentro de `README.md`, `modulos/README.md` y `pendientes.md`.

**Cuándo correrlo:** después de agregar o quitar una pantalla, una tabla o función, una variable de entorno o un módulo, y antes de dar por terminado un cambio grande. `--verificar` sirve para comprobarlo sin tocar nada (termina con error si algo está desactualizado). El historial de `cambios.md` cambia con cada commit, por eso `--verificar` no lo cuenta como desactualizado.

**Qué revisa de paso** (y te avisa con ⚠):

- Un objeto de `schema.sql` (tabla, vista o función) que no tiene dueño en `modulos.json`.
- Un dueño que ya no existe en `schema.sql`.
- Una variable de entorno que el código usa y `modulos.json` no documenta.
- Un archivo reclamado por dos módulos a la vez.
- Un enlace de la documentación que no lleva a ningún archivo.
- (con `--verificar`) una carpeta de módulo a la que le falta alguno de sus 6 archivos.

> El script **nunca** escribe valores de llaves ni contraseñas: no los conoce. Este repositorio es público.

## `modulos.json` — quién es dueño de qué

Es el único archivo que se edita a mano para cambiar lo generado. Cada módulo tiene:

| Campo | Para qué sirve |
|---|---|
| `slug` | El nombre de su carpeta en `docs/modulos/` (sin tildes ni espacios). |
| `nombre`, `corto`, `una_linea` | Nombre completo, nombre corto (se usa en tablas y en el mapa mental) y una frase de una línea para el índice. |
| `grupo` | Para agruparlo en el índice y en el mapa mental (Vender, Medir y decidir, Personas…). |
| `descripcion`, `estado` | Qué es y en qué punto está. |
| `rutas_prefijos` | Carpetas o archivos de `src/` que son suyos. Gana el prefijo más largo. |
| `rutas_excluir` | Subcarpetas de sus rutas que NO son suyas (por ejemplo, Devoluciones vive dentro de la carpeta de Ventas). |
| `codigo_extra` | Archivos sueltos de `src/lib/` o `src/components/` que son suyos. **Un archivo tiene un solo dueño**; lo que nadie reclama es de la plataforma. |
| `depende_de` / `afecta_a` | Las conexiones con otros módulos que el código no dice solo, con la razón escrita a mano. |
| `cuidado` | Avisos para quien vaya a cambiar algo ahí. |
| `historial_credenciales` | Cómo se han ido usando y configurando los servicios (**sin valores**). |

Además del arreglo `modulos` tiene `propietarios` (cada tabla, vista y función de la base de datos → su módulo), `variables_de_entorno` (cada variable: servicio y dónde vive), `credenciales_en_la_base_de_datos` y `servicios_externos`.

## Cómo agregar un módulo nuevo

1. En `modulos.json`, copia un módulo parecido al arreglo `modulos` y cambia `slug`, `nombre`, `corto`, `grupo`, `descripcion`, `estado` y las rutas.
2. Agrega sus tablas, vistas y funciones a `propietarios`.
3. Corre `python3 docs/herramientas/actualizar_mapas.py`: crea la carpeta `docs/modulos/<slug>/` con sus archivos.
4. Escribe `reglas.md` (lo que se decidió y por qué) y, si hay cabos sueltos, `pendientes.md`.
5. Corre el script otra vez con `--verificar` y confirma que no avisa nada.

## Qué pasó con el `CLAUDE.md` de antes

Hasta el 2026-12-22 casi todo estaba en un solo `CLAUDE.md` de ~400 KB. Se dividió **sin cambiar ni una palabra**: cada sección pasó al archivo de su módulo (la tabla «Dónde quedó cada sección de CLAUDE.md» de [`../README.md`](../README.md) lo dice). Si algún día hace falta ver cómo era, está en el historial de git (`git log --follow -- CLAUDE.md`).

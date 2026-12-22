#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
actualizar_mapas.py — mantiene al día la parte "generada" de la carpeta docs/.

No instala nada: solo Python 3. Qué hace:

  1. Lee docs/herramientas/modulos.json (qué módulo es dueño de qué código, tabla
     o función, y las notas escritas a mano sobre cómo se conectan).
  2. Recorre src/ y schema.sql y detecta, por módulo: pantallas y rutas, tablas,
     vistas y funciones que usa, variables de entorno (SOLO los nombres), imports
     entre módulos y usos de la llave de servicio de Supabase.
  3. Lee `git log` y arma el historial de cambios de cada módulo.
  4. Reescribe: docs/modulos/<módulo>/{README,conexiones,integraciones-y-credenciales,
     cambios}.md, docs/plataforma/{credenciales-y-servicios,cambios}.md,
     docs/mapa-de-impacto.md y las tablas marcadas con <!-- generado:inicio X -->
     de docs/README.md y docs/pendientes.md.

Uso:
  python3 docs/herramientas/actualizar_mapas.py              # regenera todo
  python3 docs/herramientas/actualizar_mapas.py --verificar  # no escribe: avisa si algo
                                                             # quedó desactualizado o roto

Regla de oro: aquí NUNCA aparece el valor de una llave o contraseña. El repositorio
es público; este script solo conoce nombres de variables y dónde viven.
"""

import argparse
import json
import os
import posixpath
import re
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ_POR_DEFECTO = AQUI.parent.parent

AVISO_GENERADO = (
    "> Archivo **generado** por `docs/herramientas/actualizar_mapas.py` a partir del código, "
    "`schema.sql`, `git log` y `docs/herramientas/modulos.json`. No lo edites a mano: se pisa la "
    "próxima vez que se corra el script. Para cambiar una nota escrita a mano, edita `modulos.json`."
)
AVISO_SIN_VALORES = (
    "> ⚠️ **Aquí solo van NOMBRES y DÓNDE vive cada cosa — nunca valores.** Este repositorio es "
    "público: una llave, una contraseña o un token escritos en cualquier archivo quedan expuestos."
)
MARCA_NOTAS = "<!-- notas-del-equipo -->"
AREAS = {
    "plataforma": ("Plataforma", "plataforma/README.md"),
    "empresa": ("Empresa", "empresa/README.md"),
}
ARCHIVOS_DE_MODULO = [
    ("README.md", "Esta página: qué es el módulo, con quién se conecta, qué cuidar y qué código tiene."),
    ("reglas.md", "Las reglas y decisiones del módulo, tal como estaban escritas en `CLAUDE.md` (texto movido sin cambios)."),
    ("conexiones.md", "Qué revisar si cambias algo aquí y de qué otros módulos depende. Tablas, vistas y funciones que toca. *Generado.*"),
    ("integraciones-y-credenciales.md", "Servicios externos, variables de entorno (solo nombres) y llaves que usa. *Generado.*"),
    ("cambios.md", "Historial de cambios al código del módulo, sacado de `git log`. *Generado.*"),
    ("pendientes.md", "Cabos sueltos y decisiones abiertas del módulo."),
]
EXT_CODIGO = {".ts", ".tsx", ".css"}

RE_FROM = re.compile(r"\.from\(\s*([\"'`])([a-z_0-9]+)\1\s*\)")
RE_RPC = re.compile(r"\.rpc\(\s*([\"'`])([a-z_0-9]+)\1")
RE_SELECT = re.compile(
    r"\.select\(\s*(`[^`]*`|\"[^\"\\]*(?:\\.[^\"\\]*)*\"|'[^'\\]*(?:\\.[^'\\]*)*')", re.S
)
RE_ENV = re.compile(
    r"process\.env\.([A-Z][A-Z0-9_]*)|process\.env\[\s*[\"']([A-Z][A-Z0-9_]*)[\"']\s*\]"
    r"|variableRequerida\(\s*[\"']([A-Z][A-Z0-9_]*)[\"']\s*\)"
)
RE_IMPORT = re.compile(r"""(?:import|export)\s+(?:[^'"]*?\s+from\s+)?["']([^"']+)["']""")
RE_ADMIN = re.compile(r"createAdminClient\(")
RE_ESCRIBE = re.compile(r"\.(insert|update|upsert|delete)\(")
RE_TABLA = re.compile(r"^\s*create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-z_0-9]+)", re.I | re.M)
RE_VISTA = re.compile(r"^\s*create\s+(?:or\s+replace\s+)?view\s+(?:public\.)?([a-z_0-9]+)", re.I | re.M)
RE_FUNCION = re.compile(r"^\s*create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?([a-z_0-9]+)\s*\(", re.I | re.M)


# ───────────────────────────── utilidades ─────────────────────────────

def leer(path):
    return path.read_text(encoding="utf-8")


def escribir(path, texto, cambios, solo_verificar):
    """Escribe el archivo solo si cambia. Devuelve True si hubo diferencia."""
    texto = texto.rstrip("\n") + "\n"
    actual = leer(path) if path.exists() else None
    if actual == texto:
        return False
    cambios.append(path)
    if not solo_verificar:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(texto, encoding="utf-8")
    return True


def esc(texto):
    """Escapa el | para que no rompa una tabla de markdown."""
    return str(texto).replace("|", "\\|").replace("\n", " ")


def corto(path):
    for pref in ("src/app/(app)/", "src/app/", "src/"):
        if path.startswith(pref):
            return path[len(pref):]
    return path


def lista_corta(items, tope=4, formato="`{}`"):
    items = sorted(items)
    visibles = [formato.format(i) for i in items[:tope]]
    resto = len(items) - tope
    if resto > 0:
        visibles.append(f"y {resto} más")
    return ", ".join(visibles)


def bloque_generado(texto, nombre, contenido):
    ini = f"<!-- generado:inicio {nombre} -->"
    fin = f"<!-- generado:fin {nombre} -->"
    i, j = texto.find(ini), texto.find(fin)
    if i == -1 or j == -1 or j < i:
        raise SystemExit(f"Falta el bloque «{nombre}» (marcas {ini} … {fin}).")
    return texto[: i + len(ini)] + "\n" + contenido.strip("\n") + "\n" + texto[j:]


# ───────────────────────────── configuración ─────────────────────────────

class Config:
    def __init__(self, raiz):
        self.raiz = raiz
        self.datos = json.loads(leer(raiz / "docs/herramientas/modulos.json"))
        self.mods = {m["slug"]: m for m in self.datos["modulos"]}
        self.orden = [m["slug"] for m in self.datos["modulos"]]
        self.propietarios = self.datos["propietarios"]
        self.variables = self.datos["variables_de_entorno"]
        self.servicios = self.datos["servicios_externos"]
        self.cred_bd = self.datos["credenciales_en_la_base_de_datos"]

    def nombre(self, slug):
        if slug in self.mods:
            return self.mods[slug]["nombre"]
        return AREAS[slug][0]

    def corto(self, slug):
        if slug in self.mods:
            return self.mods[slug].get("corto", self.mods[slug]["nombre"])
        return AREAS[slug][0]

    def destino(self, slug):
        """Ruta del README de un módulo o área, relativa a docs/."""
        if slug in self.mods:
            return f"modulos/{slug}/README.md"
        return AREAS[slug][1]

    def enlace(self, slug, desde):
        """Enlace markdown a un módulo/área, desde un archivo (ruta relativa a docs/)."""
        rel = posixpath.relpath(self.destino(slug), start=posixpath.dirname(desde) or ".")
        return f"[{self.nombre(slug)}]({rel})"


def prefijos_de(m):
    return list(m.get("rutas_prefijos", [])) + list(m.get("codigo_extra", []))


def coincide(path, prefijo):
    if prefijo.endswith("/"):
        return path.startswith(prefijo)
    return path == prefijo or path.startswith(prefijo + "/")


def dueno_de(path, cfg):
    mejor, mejor_largo, empate = "plataforma", -1, []
    for slug, m in cfg.mods.items():
        if any(coincide(path, e) for e in m.get("rutas_excluir", [])):
            continue
        for p in prefijos_de(m):
            if coincide(path, p):
                largo = len(p)
                if largo > mejor_largo:
                    mejor, mejor_largo, empate = slug, largo, [slug]
                elif largo == mejor_largo and slug not in empate:
                    empate.append(slug)
    return mejor, empate


# ───────────────────────────── análisis del código ─────────────────────────────

def listar_fuentes(raiz):
    archivos = []
    for dp, dn, fn in os.walk(raiz / "src"):
        dn[:] = [d for d in dn if d not in ("node_modules", ".next")]
        for f in fn:
            if Path(f).suffix in EXT_CODIGO:
                archivos.append(Path(dp, f).relative_to(raiz).as_posix())
    for extra in ("schema.sql", "vercel.json"):
        if (raiz / extra).exists():
            archivos.append(extra)
    if (raiz / "migraciones").exists():
        archivos += sorted(p.relative_to(raiz).as_posix() for p in (raiz / "migraciones").glob("*.sql"))
    return sorted(set(archivos))


def sin_comentarios(texto):
    salida = []
    for linea in texto.splitlines():
        s = linea.strip()
        if s.startswith("//") or s.startswith("*") or s.startswith("/*"):
            continue
        salida.append(linea)
    return "\n".join(salida)


def parsear_schema(texto):
    return {
        "tablas": sorted(set(m.lower() for m in RE_TABLA.findall(texto))),
        "vistas": sorted(set(m.lower() for m in RE_VISTA.findall(texto))),
        "funciones": sorted(set(m.lower() for m in RE_FUNCION.findall(texto))),
    }


def resolver_import(origen, spec, existentes):
    if spec.startswith("@/"):
        base = "src/" + spec[2:]
    elif spec.startswith("."):
        base = posixpath.normpath(posixpath.join(posixpath.dirname(origen), spec))
    else:
        return None
    for cand in (base, base + ".ts", base + ".tsx", base + "/index.ts", base + "/index.tsx"):
        if cand in existentes:
            return cand
    return None


def url_de_ruta(path):
    partes = path.split("/")[2:-1]
    partes = [p for p in partes if not (p.startswith("(") and p.endswith(")"))]
    return "/" + "/".join(partes)


def analizar(raiz, cfg, esquema):
    fuentes = listar_fuentes(raiz)
    existentes = set(fuentes)
    conocidos = set(esquema["tablas"]) | set(esquema["vistas"])
    objetos_propios = conocidos | set(esquema["funciones"])
    nombres_env = set(cfg.variables.keys())

    archivos = {}
    problemas = []
    for path in fuentes:
        if not (path.startswith("src/") and Path(path).suffix in {".ts", ".tsx"}):
            continue
        texto = leer(raiz / path)
        limpio = sin_comentarios(texto)
        dueno, empate = dueno_de(path, cfg)
        if len(empate) > 1:
            problemas.append(f"El archivo `{path}` lo reclaman dos módulos a la vez: {', '.join(empate)}.")

        objetos = {}  # nombre -> {"lee","escribe","llama"} (banderas)
        for m in RE_FROM.finditer(limpio):
            nombre = m.group(2)
            siguiente = RE_FROM.search(limpio, m.end())
            trozo = limpio[m.end(): siguiente.start() if siguiente else m.end() + 800]
            trozo = trozo[:800]
            marca = objetos.setdefault(nombre, set())
            marca.add("escribe" if RE_ESCRIBE.search(trozo) else "lee")
        for m in RE_RPC.finditer(limpio):
            objetos.setdefault(m.group(2), set()).add("llama")
        for m in RE_SELECT.finditer(limpio):
            for n in re.findall(r"\b([a-z_][a-z_0-9]*)\s*(?:![a-z_0-9]+)?\s*\(", m.group(1)[1:-1]):
                if n in conocidos:
                    objetos.setdefault(n, set()).add("lee")

        env = set()
        for m in RE_ENV.finditer(limpio):
            env.add(next(g for g in m.groups() if g))
        for nombre in nombres_env:
            if re.search(r"\b" + re.escape(nombre) + r"\b", limpio):
                env.add(nombre)

        imports = set()
        for m in RE_IMPORT.finditer(limpio):
            destino = resolver_import(path, m.group(1), existentes)
            if destino and destino != path:
                imports.add(destino)

        primeras = [l.strip() for l in texto.splitlines() if l.strip()][:3]
        es_accion = Path(path).name.startswith("actions.") or any(
            l.strip("; ") in ('"use server"', "'use server'") for l in primeras
        )
        nombre_archivo = Path(path).name
        archivos[path] = {
            "dueno": dueno,
            "objetos": {k: v for k, v in objetos.items()},
            "env": env,
            "imports": imports,
            "admin": bool(RE_ADMIN.search(limpio)) and not path.endswith("supabase/admin.ts"),
            "ruta": (url_de_ruta(path), "Pantalla") if nombre_archivo == "page.tsx" else (
                (url_de_ruta(path), "Ruta de servidor") if nombre_archivo == "route.ts" else None
            ),
            "accion": es_accion,
        }
    return archivos, problemas, objetos_propios


# ───────────────────────────── relaciones entre módulos ─────────────────────────────

def dueno_objeto(nombre, cfg):
    return cfg.propietarios.get(nombre)


def calcular_relaciones(cfg, archivos, esquema):
    """
    causa[(A, B)] = {"declarado": [textos], "codigo": [textos]}  →  un cambio en A puede afectar a B.
    También devuelve, por módulo, qué objetos usa (para las tablas de conexiones).
    """
    causa = defaultdict(lambda: {"declarado": [], "codigo": []})
    uso_objetos = defaultdict(lambda: defaultdict(lambda: {"modos": set(), "archivos": set()}))
    uso_codigo = defaultdict(lambda: defaultdict(set))  # modulo -> dueño_ajeno -> {archivos importados}
    plataforma_usada = defaultdict(set)  # modulo -> archivos de plataforma que importa

    for slug, m in cfg.mods.items():
        for d in m.get("depende_de", []):
            if d["como"] not in causa[(d["modulo"], slug)]["declarado"]:
                causa[(d["modulo"], slug)]["declarado"].append(d["como"])
        for a in m.get("afecta_a", []):
            if a["como"] not in causa[(slug, a["modulo"])]["declarado"]:
                causa[(slug, a["modulo"])]["declarado"].append(a["como"])

    for path, a in archivos.items():
        yo = a["dueno"]
        for nombre, modos in a["objetos"].items():
            propio = dueno_objeto(nombre, cfg)
            es_obj = nombre in esquema["tablas"] or nombre in esquema["vistas"] or nombre in esquema["funciones"]
            if not es_obj:
                continue
            reg = uso_objetos[yo][nombre]
            reg["modos"] |= modos
            reg["archivos"].add(path)
            if propio and propio != yo and propio not in AREAS:
                causa[(propio, yo)]["codigo"].append((nombre, tuple(sorted(modos)), path))
        for destino in a["imports"]:
            if destino not in archivos:
                continue
            otro = archivos[destino]["dueno"]
            if otro == yo:
                continue
            if otro == "plataforma":
                plataforma_usada[yo].add(destino)
            else:
                uso_codigo[yo][otro].add(destino)
                causa[(otro, yo)]["codigo"].append(("import", (), destino + "|" + path))
    return causa, uso_objetos, uso_codigo, plataforma_usada


def vecinos_hacia_afuera(slug, causa):
    """Módulos a los que puede afectar un cambio en `slug`."""
    return sorted({b for (a, b) in causa if a == slug and b != slug and b not in AREAS})


def vecinos_hacia_adentro(slug, causa):
    """Módulos de los que depende `slug`."""
    return sorted({a for (a, b) in causa if b == slug and a != slug and a not in AREAS})


def evidencia(cfg, eventos, tope_objetos=4):
    """Texto corto con lo que se detectó en el código para una arista."""
    objetos = defaultdict(lambda: {"modos": set(), "archivos": set()})
    imports = set()
    for nombre, modos, extra in eventos:
        if nombre == "import":
            origen, usado_por = extra.split("|")
            imports.add((origen, usado_por))
        else:
            objetos[nombre]["modos"] |= set(modos)
            objetos[nombre]["archivos"].add(extra)
    partes = []
    for nombre in sorted(objetos)[:tope_objetos]:
        modos = "/".join(sorted(objetos[nombre]["modos"]))
        partes.append(f"`{nombre}` ({modos}) en {lista_corta([corto(a) for a in objetos[nombre]['archivos']], 2)}")
    if len(objetos) > tope_objetos:
        partes.append(f"y {len(objetos) - tope_objetos} objeto(s) más")
    if imports:
        origenes = sorted({corto(o) for o, _ in imports})
        partes.append("importa " + lista_corta(origenes, 3))
    return "; ".join(partes)


# ───────────────────────────── git ─────────────────────────────

def git(raiz, *args):
    try:
        r = subprocess.run(["git", "-C", str(raiz), *args], capture_output=True, text=True, timeout=120)
        return r.stdout if r.returncode == 0 else None
    except Exception:
        return None


def pathspecs(m):
    incluye = [f":(literal){p}" for p in prefijos_de(m)]
    excluye = [f":(exclude,literal){e}" for e in m.get("rutas_excluir", [])]
    return incluye + excluye


def historial(raiz, specs, maximo=40):
    salida = git(raiz, "log", "--no-merges", "--date=short", f"-n{maximo}", "--pretty=format:%ad\t%h\t%s", "--", *specs)
    total = git(raiz, "rev-list", "--count", "--no-merges", "HEAD", "--", *specs)
    if salida is None:
        return None, 0
    filas = [l.split("\t", 2) for l in salida.splitlines() if l.strip()]
    return filas, int((total or "0").strip() or 0)


def tabla_de_cambios(filas, total, specs_texto):
    if filas is None:
        return ["_No se pudo leer el historial de git desde aquí._"]
    if not filas:
        return ["_Todavía no hay cambios registrados para estas rutas._"]
    salida = ["| Fecha | Commit | Qué cambió |", "|---|---|---|"]
    for fecha, h, asunto in filas:
        asunto = asunto if len(asunto) <= 170 else asunto[:167] + "…"
        salida.append(f"| {fecha} | `{h}` | {esc(asunto)} |")
    if total > len(filas):
        salida += ["", f"_Se muestran los {len(filas)} más recientes de {total}. Para ver todos: `git log -- {specs_texto}`._"]
    return salida


# ───────────────────────────── generadores de archivos ─────────────────────────────

def gen_readme(cfg, slug, datos, notas):
    m = cfg.mods[slug]
    desde = f"modulos/{slug}/README.md"
    l = [f"# {m['nombre']}", "", f"> {m['descripcion']}", "",
         f"**Estado:** {m['estado']}", "",
         f"**Grupo:** {m.get('grupo', '—')}", "",
         "## Qué hay en esta carpeta", "", "| Archivo | Para qué sirve |", "|---|---|"]
    for nombre, para in ARCHIVOS_DE_MODULO:
        l.append(f"| [`{nombre}`]({nombre}) | {para} |")

    apoya = vecinos_hacia_adentro(slug, datos["causa"])
    afecta = vecinos_hacia_afuera(slug, datos["causa"])
    l += ["", "## Con quién se conecta (resumen)", ""]
    l.append("**Se apoya en:** " + (", ".join(cfg.enlace(s, desde) for s in apoya) if apoya else "nadie más (módulo independiente)") + ".")
    l.append("")
    l.append("**Un cambio aquí puede afectar a:** " + (", ".join(cfg.enlace(s, desde) for s in afecta) if afecta else "ningún otro módulo") + ".")
    l.append("")
    l.append("Detalle, con la razón de cada conexión y las tablas que toca, en [`conexiones.md`](conexiones.md). "
             "El mapa de todo el producto está en [`mapa-de-impacto.md`](../../mapa-de-impacto.md).")

    if m.get("cuidado"):
        l += ["", "## Cuidado antes de cambiar algo aquí", ""]
        l += [f"- {c}" for c in m["cuidado"]]

    info = datos["por_modulo"][slug]
    l += ["", "## Pantallas, rutas y código", ""]
    if info["rutas"]:
        l += ["| Dirección | Tipo | Archivo |", "|---|---|---|"]
        for url, tipo, path in sorted(info["rutas"]):
            l.append(f"| `{url}` | {tipo} | `{corto(path)}` |")
    else:
        l.append("_Este módulo no tiene pantallas ni rutas propias._")
    if info["acciones"]:
        l += ["", "**Acciones del servidor** (lo que se ejecuta al guardar o enviar algo): " + lista_corta([corto(a) for a in info["acciones"]], 12) + "."]
    apoyo = [a for a in info["archivos"] if a not in info["acciones"] and not any(a == r[2] for r in info["rutas"])]
    if apoyo:
        l += ["", f"<details><summary>Archivos de apoyo ({len(apoyo)}): formularios, componentes y utilidades</summary>", ""]
        l += [f"- `{corto(a)}`" for a in sorted(apoyo)]
        l += ["", "</details>"]
    l += ["", MARCA_NOTAS, "## Notas del equipo", "",
          "_Escribe aquí lo que quieras: el script no toca nada de esta marca hacia abajo._"]
    if notas is not None:
        l = l[: l.index(MARCA_NOTAS)] + [notas.rstrip("\n")]
    return "\n".join(l)


def gen_conexiones(cfg, slug, datos):
    m = cfg.mods[slug]
    desde = f"modulos/{slug}/conexiones.md"
    causa = datos["causa"]
    l = [f"# {m['nombre']} — conexiones con otros módulos", "", AVISO_GENERADO, "",
         "Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Antes de dar por bueno un cambio en este módulo, "
         "revisa los módulos de la primera lista y confirma que siguen funcionando igual.", ""]

    def seccion(titulo, vecinos, hacia_afuera):
        l.append(f"## {titulo}")
        l.append("")
        if not vecinos:
            l.extend(["_Ninguno detectado ni declarado._", ""])
            return
        for v in vecinos:
            clave = (slug, v) if hacia_afuera else (v, slug)
            c = causa[clave]
            l.append(f"- **{cfg.enlace(v, desde)}**")
            for texto in c["declarado"]:
                l.append(f"  - {texto}")
            ev = evidencia(cfg, c["codigo"])
            if ev:
                l.append(f"  - _En el código:_ {ev}.")
            if not c["declarado"]:
                l.append("  - _Detectado en el código; sin nota escrita a mano en `modulos.json`._")
        l.append("")

    seccion("Si cambias algo aquí, revisa también", vecinos_hacia_afuera(slug, causa), True)
    seccion("Este módulo se apoya en", vecinos_hacia_adentro(slug, causa), False)

    for area in ("plataforma", "empresa"):
        declarados = [(d["como"]) for d in m.get("depende_de", []) if d["modulo"] == area]
        declarados_afecta = [(a["como"]) for a in m.get("afecta_a", []) if a["modulo"] == area]
        if declarados or declarados_afecta:
            l.append(f"## Relación con {cfg.nombre(area)}")
            l.append("")
            for t in declarados:
                l.append(f"- Se apoya en {cfg.enlace(area, desde)}: {t}")
            for t in declarados_afecta:
                l.append(f"- Afecta a {cfg.enlace(area, desde)}: {t}")
            l.append("")

    usos = datos["uso_objetos"].get(slug, {})
    propios = sorted(o for o, p in cfg.propietarios.items() if p == slug)
    esq = datos["esquema"]
    def tipo(o):
        return "tabla" if o in esq["tablas"] else ("vista" if o in esq["vistas"] else "función")
    l += ["## Tablas, vistas y funciones", ""]
    if propios:
        l += ["### Propias de este módulo", "", "| Objeto | Tipo | Quién más lo usa en el código |", "|---|---|---|"]
        for o in propios:
            otros = sorted({cfg.nombre(mod) for mod, objs in datos["uso_objetos"].items() if mod != slug and o in objs})
            l.append(f"| `{o}` | {tipo(o)} | {esc(', '.join(otros)) if otros else '—'} |")
        l.append("")
    ajenos = {o: u for o, u in usos.items() if cfg.propietarios.get(o) != slug}
    if ajenos:
        l += ["### Que este módulo usa y son de otros", "", "| Objeto | Tipo | Dueño | Cómo lo usa | Archivos |", "|---|---|---|---|---|"]
        for o in sorted(ajenos):
            u = ajenos[o]
            dueno = cfg.propietarios.get(o)
            nombre_dueno = cfg.nombre(dueno) if dueno else "⚠ sin dueño en modulos.json"
            l.append(f"| `{o}` | {tipo(o)} | {esc(nombre_dueno)} | {'/'.join(sorted(u['modos']))} | {esc(lista_corta([corto(a) for a in u['archivos']], 3))} |")
        l.append("")
    if not propios and not ajenos:
        l += ["_Este módulo no lee ni escribe tablas por su cuenta._", ""]

    uc = datos["uso_codigo"].get(slug, {})
    pu = datos["plataforma_usada"].get(slug, set())
    l += ["## Código compartido que importa", ""]
    if uc:
        for otro in sorted(uc):
            l.append(f"- De {cfg.enlace(otro, desde)}: " + lista_corta([corto(a) for a in uc[otro]], 6) + ".")
    if pu:
        l.append("- De la plataforma (utilidades de todos): " + lista_corta([corto(a) for a in pu], 10) + ".")
    if not uc and not pu:
        l.append("_No importa código de otros módulos._")
    l.append("")
    if m.get("cuidado"):
        l += ["## Cuidado antes de cambiar algo aquí", ""] + [f"- {c}" for c in m["cuidado"]] + [""]
    return "\n".join(l)


def gen_integraciones(cfg, slug, datos):
    m = cfg.mods[slug]
    info = datos["por_modulo"][slug]
    desde = f"modulos/{slug}/integraciones-y-credenciales.md"
    l = [f"# {m['nombre']} — integraciones y credenciales", "", AVISO_SIN_VALORES, "", AVISO_GENERADO, ""]

    servicios = [s for s in cfg.servicios if slug in s.get("modulos", [])]
    l += ["## Servicios externos", ""]
    if servicios:
        l += ["| Servicio | Para qué lo usa la plataforma |", "|---|---|"]
        l += [f"| {esc(s['servicio'])} | {esc(s['para_que'])} |" for s in servicios]
    else:
        l.append("_Este módulo no habla directamente con ningún servicio externo (solo con la base de datos)._")
    l.append("")

    l += ["## Variables de entorno que usa su código (solo nombres)", ""]
    vars_usadas = sorted(info["env"])
    if vars_usadas:
        l += ["| Variable | Servicio | Dónde vive | Archivos de este módulo que la usan |", "|---|---|---|---|"]
        for v in vars_usadas:
            d = cfg.variables.get(v)
            archivos = [corto(p) for p in info["archivos"] if v in datos["archivos"][p]["env"]]
            if d:
                l.append(f"| `{v}` | {esc(d['servicio'])} | {esc(d['donde_vive'])} | {esc(lista_corta(archivos, 3))} |")
            else:
                l.append(f"| `{v}` | ⚠ no documentada en `modulos.json` | — | {esc(lista_corta(archivos, 3))} |")
    else:
        l.append("_Su código no lee variables de entorno propias (usa las de la plataforma a través de `src/lib/supabase/`)._")
    l.append("")

    en_bd = [c for c in cfg.cred_bd if c["modulo"] == slug]
    usadas = [c for c in cfg.cred_bd if c["modulo"] != slug and c["tabla"] in datos["uso_objetos"].get(slug, {})]
    l += ["## Credenciales guardadas en la base de datos", ""]
    if en_bd or usadas:
        l += ["| Tabla | Qué guarda | Quién la puede leer | Relación |", "|---|---|---|---|"]
        for c in en_bd:
            l.append(f"| `{c['tabla']}` | {esc(c['que'])} | {esc(c['quien_lee'])} | Es de este módulo |")
        for c in usadas:
            l.append(f"| `{c['tabla']}` | {esc(c['que'])} | {esc(c['quien_lee'])} | La toca el código de este módulo; es de {esc(cfg.nombre(c['modulo']))} |")
    else:
        l.append("_Este módulo no guarda credenciales en la base de datos._")
    l.append("")

    l += ["## Uso de la llave de servicio de Supabase", ""]
    admin = sorted(corto(p) for p in info["archivos"] if datos["archivos"][p]["admin"])
    if admin:
        l.append("Estos archivos usan `createAdminClient()` — la llave de servicio, que **se salta las reglas de seguridad por empresa**. "
                 "Cada uso legítimo está explicado en `src/lib/supabase/admin.ts`; solo desde código de servidor:")
        l += [""] + [f"- `{a}`" for a in admin]
    else:
        l.append("_Ningún archivo de este módulo usa la llave de servicio (todo corre con la sesión de la persona y sus reglas de seguridad)._")
    l.append("")

    if m.get("historial_credenciales"):
        l += ["## Historial (sin valores)", ""] + [f"- {h}" for h in m["historial_credenciales"]] + [""]
    return "\n".join(l)


def gen_cambios(cfg, slug, datos):
    m = cfg.mods[slug]
    specs = pathspecs(m)
    filas, total = historial(cfg.raiz, specs)
    rutas = ", ".join(f"`{p}`" for p in prefijos_de(m))
    l = [f"# {m['nombre']} — historial de cambios", "", AVISO_GENERADO, "",
         "Cambios (commits) que tocaron el código de este módulo, del más reciente al más antiguo. "
         "El *porqué* de cada decisión está en [`reglas.md`](reglas.md) y en [`pendientes.md`](pendientes.md); "
         "esto es el rastro técnico.", "",
         f"**Rutas que se miran:** {rutas}.", ""]
    l += tabla_de_cambios(filas, total, " ".join(prefijos_de(m)))
    return "\n".join(l)


def gen_plataforma_cambios(cfg, datos):
    specs = [":(literal)schema.sql", ":(literal)migraciones/", ":(literal)vercel.json", ":(literal)src/lib/",
             ":(literal)src/components/", ":(literal)src/proxy.ts", ":(literal)src/app/layout.tsx",
             ":(literal)src/app/globals.css", ":(literal)src/app/(app)/layout.tsx", ":(literal)src/app/(app)/sidebar.tsx"]
    for m in cfg.mods.values():
        for p in m.get("codigo_extra", []):
            specs.append(f":(exclude,literal){p}")
    filas, total = historial(cfg.raiz, specs, 60)
    l = ["# Plataforma — historial de cambios", "", AVISO_GENERADO, "",
         "Cambios al código compartido por todos los módulos: base de datos (`schema.sql`, `migraciones/`), configuración de Vercel, "
         "utilidades de `src/lib/` y `src/components/`, y la estructura de la aplicación (menú, layout). "
         "No incluye el código que pertenece a un solo módulo: ese está en la carpeta de cada módulo.", ""]
    l += tabla_de_cambios(filas, total, "schema.sql migraciones/ vercel.json src/lib/ src/components/")
    return "\n".join(l)


def gen_credenciales_plataforma(cfg, datos):
    desde = "plataforma/credenciales-y-servicios.md"
    l = ["# Credenciales y servicios — mapa de toda la plataforma", "", AVISO_SIN_VALORES, "", AVISO_GENERADO, "",
         "Para ver lo que usa **un** módulo, abre el archivo `integraciones-y-credenciales.md` de su carpeta.", "",
         "## Servicios externos", "", "| Servicio | Para qué | Módulos |", "|---|---|---|"]
    for s in cfg.servicios:
        mods_ = ", ".join(cfg.enlace(x, desde) for x in s.get("modulos", []))
        l.append(f"| {esc(s['servicio'])} | {esc(s['para_que'])} | {mods_} |")
    l += ["", "## Variables de entorno (solo nombres)", "",
          "Se configuran en **Vercel → Settings → Environment Variables**, con un valor distinto por ambiente "
          "(*Production* = lo que ven los clientes; *Preview* = pruebas, con la base «Datum-test-first» y llaves de pruebas). "
          "Para trabajar en tu computador, el archivo `.env.local.example` lista los nombres mínimos.", "",
          "| Variable | Servicio | Dónde vive | Archivos que la leen | Módulos |", "|---|---|---|---|---|"]
    usada_en = defaultdict(set)
    for p, a in datos["archivos"].items():
        for v in a["env"]:
            usada_en[v].add(p)
    todas = sorted(set(cfg.variables) | set(usada_en))
    for v in todas:
        d = cfg.variables.get(v)
        archivos = sorted(usada_en.get(v, []))
        mods_ = sorted({datos["archivos"][p]["dueno"] for p in archivos})
        mods_txt = ", ".join(cfg.enlace(x, desde) if x in cfg.mods or x in AREAS else x for x in mods_) or "—"
        if d:
            l.append(f"| `{v}` | {esc(d['servicio'])} | {esc(d['donde_vive'])} | {esc(lista_corta([corto(a) for a in archivos], 3))} | {mods_txt} |")
        else:
            l.append(f"| `{v}` | ⚠ **no documentada** en `modulos.json` | — | {esc(lista_corta([corto(a) for a in archivos], 3))} | {mods_txt} |")

    l += ["", "## Credenciales guardadas en la base de datos", "",
          "| Tabla | Qué guarda | Quién la puede leer | Módulo |", "|---|---|---|---|"]
    for c in cfg.cred_bd:
        l.append(f"| `{c['tabla']}` | {esc(c['que'])} | {esc(c['quien_lee'])} | {cfg.enlace(c['modulo'], desde)} |")

    l += ["", "## Quién usa la llave de servicio de Supabase (se salta las reglas de seguridad)", "",
          "Detectado con `createAdminClient()` en el código. Cada uso está explicado en `src/lib/supabase/admin.ts`. "
          "Una lista que crece sin que nadie lo decida es una señal de alerta: revisa cualquier archivo nuevo que aparezca aquí.", ""]
    for p in sorted(p for p, a in datos["archivos"].items() if a["admin"]):
        l.append(f"- `{corto(p)}` — {cfg.enlace(datos['archivos'][p]['dueno'], desde)}")

    l += ["", "## Tareas programadas (crons de Vercel)", "", "| Ruta | Horario (UTC) | Módulo |", "|---|---|---|"]
    vercel = cfg.raiz / "vercel.json"
    if vercel.exists():
        for c in json.loads(leer(vercel)).get("crons", []):
            ruta = f"src/app{c['path']}/route.ts"
            dueno = datos["archivos"].get(ruta, {}).get("dueno", "plataforma")
            l.append(f"| `{c['path']}` | `{c['schedule']}` | {cfg.enlace(dueno, desde)} |")
        reg = json.loads(leer(vercel)).get("regions")
        if reg:
            l += ["", f"**Región de las funciones de Vercel:** {', '.join(reg)} (la misma región de AWS que la base de datos de producción)."]
    return "\n".join(l)


def gen_mapa_impacto(cfg, datos):
    desde = "mapa-de-impacto.md"
    causa = datos["causa"]
    slugs = [s for s in cfg.orden]
    sigla = {s: s.replace("-", "")[:3] for s in slugs}
    l = ["# Mapa de impacto — si cambias un módulo, qué más revisar", "", AVISO_GENERADO, "",
         "Una flecha **A → B** significa: *un cambio en A puede afectar a B*. Mezcla las conexiones **escritas a mano** "
         "(`modulos.json`, las que el código no dice solo) con las **detectadas en el código** (tablas que lee o escribe, "
         "funciones que llama, archivos que importa). `●` = declarada a mano · `○` = solo detectada en el código.", "",
         "Regla de trabajo (de `CLAUDE.md`): antes de dar un cambio por bueno, abre la fila del módulo que tocaste, "
         "revisa cada módulo marcado y cuéntale a Andrés qué revisaste.", "", "## Diagrama", "",
         "```mermaid", "flowchart LR"]
    grupos = []
    for s in slugs:
        g = cfg.mods[s].get("grupo", "Otros")
        if g not in grupos:
            grupos.append(g)
    for n, g in enumerate(grupos):
        l.append(f"    subgraph G{n}[\"{g}\"]")
        for s in slugs:
            if cfg.mods[s].get("grupo", "Otros") == g:
                l.append(f"        {s.replace('-', '_')}[\"{cfg.corto(s)}\"]")
        l.append("    end")
    dirigidos = set()
    for (a, b), c in sorted(causa.items()):
        if a in AREAS or b in AREAS or a == b or a not in cfg.mods or b not in cfg.mods:
            continue
        if c["declarado"]:
            dirigidos.add((a, b))
    hechos = set()
    for a, b in sorted(dirigidos):
        if (a, b) in hechos:
            continue
        if (b, a) in dirigidos:
            hechos.add((b, a))
            l.append(f"    {a.replace('-', '_')} <--> {b.replace('-', '_')}")
        else:
            l.append(f"    {a.replace('-', '_')} --> {b.replace('-', '_')}")
        hechos.add((a, b))
    l += ["```", "", "_Solo se dibujan las conexiones escritas a mano, para que el diagrama se pueda leer (una flecha con dos puntas es que se afectan en los dos sentidos); las detectadas en el código están en la tabla y en cada `conexiones.md`._", "",
          "## Tabla: fila = lo que cambias · columna = lo que debes revisar", "",
          "| Si cambias ↓ / revisa → | " + " | ".join(sigla[s] for s in slugs) + " |",
          "|---|" + "|".join(":-:" for _ in slugs) + "|"]
    for a in slugs:
        celdas = []
        for b in slugs:
            c = causa.get((a, b))
            if a == b or not c:
                celdas.append("")
            elif c["declarado"]:
                celdas.append("●")
            elif c["codigo"]:
                celdas.append("○")
            else:
                celdas.append("")
        l.append(f"| **{cfg.corto(a)}** | " + " | ".join(celdas) + " |")
    l += ["", "**Leyenda de las columnas:** " + " · ".join(f"`{sigla[s]}` = {cfg.enlace(s, desde)}" for s in slugs) + ".", "",
          "## Por módulo", ""]
    for a in slugs:
        destinos = vecinos_hacia_afuera(a, causa)
        l.append(f"### {cfg.nombre(a)}")
        l.append("")
        if not destinos:
            l += ["Un cambio aquí no afecta (que sepamos) a ningún otro módulo.", ""]
            continue
        l.append("Revisa también: " + ", ".join(cfg.enlace(b, desde) for b in destinos) + ".")
        l.append("")
    l.append("_Nota: la plataforma (base de datos, seguridad, perfil, utilidades de `src/lib/`) afecta a todos los módulos; "
             "ver [`plataforma/README.md`](plataforma/README.md)._")
    return "\n".join(l)


def gen_mapa_mental(cfg):
    l = ["```mermaid", "mindmap", "  root((Datum))",
         "    Empresa", "      Planes y precios", "      Legal y contratos", "      Módulos y estado",
         "    Marca", "      Brand book en Oficina", "      Colores y tipografías en el código",
         "    Plataforma", "      Arquitectura y stack", "      Base de datos y seguridad", "      Ambientes y flujo de trabajo",
         "      Fechas y horas", "      Velocidad y rendimiento", "      Credenciales y servicios",
         "    Equipo", "      Incorporación", "      Ideas futuras"]
    grupos = []
    for s in cfg.orden:
        g = cfg.mods[s].get("grupo", "Otros")
        if g not in grupos:
            grupos.append(g)
    for g in grupos:
        l.append(f"    {g}")
        for s in cfg.orden:
            if cfg.mods[s].get("grupo", "Otros") == g:
                l.append(f"      {cfg.corto(s)}")
    l.append("```")
    return "\n".join(l)


def contar_pendientes(texto):
    abiertos, resueltos, titulos = 0, 0, []
    for linea in texto.splitlines():
        if not linea.startswith("- "):
            continue
        cuerpo = linea[2:].strip()
        if cuerpo.startswith("~~"):
            resueltos += 1
            continue
        abiertos += 1
        m = re.search(r"\*\*(.+?)\*\*", cuerpo)
        titulo = m.group(1) if m else cuerpo
        titulo = re.sub(r"[`*_~]", "", titulo).strip(" .—:-")
        titulo = titulo if len(titulo) <= 150 else titulo[:147] + "…"
        titulos.append(titulo)
    return abiertos, resueltos, titulos


def archivos_de_pendientes(raiz):
    docs = raiz / "docs"
    ficheros = []
    for p in sorted(docs.rglob("pendientes.md")):
        rel = p.relative_to(docs).as_posix()
        if rel != "pendientes.md":
            ficheros.append(rel)
    return ficheros


def gen_indice_pendientes(cfg, datos):
    raiz = cfg.raiz
    l = []
    total_abiertos = 0
    filas = []
    for rel in archivos_de_pendientes(raiz):
        ab, re_, titulos = contar_pendientes(leer(raiz / "docs" / rel))
        total_abiertos += ab
        partes = rel.split("/")
        if partes[0] == "modulos":
            nombre = cfg.nombre(partes[1])
        else:
            nombre = {"plataforma": "Plataforma", "empresa": "Empresa", "equipo": "Equipo"}.get(partes[0], partes[0])
        filas.append((nombre, rel, ab, re_, titulos))
    l.append(f"**{total_abiertos} pendientes abiertos** en {len(filas)} carpetas. Los tachados (`~~así~~`) ya están resueltos y no se cuentan.")
    l.append("")
    l += ["| Carpeta | Abiertos | Resueltos |", "|---|---:|---:|"]
    for nombre, rel, ab, re_, _ in filas:
        l.append(f"| [{esc(nombre)}]({rel}) | {ab} | {re_} |")
    l.append("")
    for nombre, rel, ab, re_, titulos in filas:
        if not titulos:
            continue
        l.append(f"### {nombre}  ([abrir]({rel}))")
        l.append("")
        l += [f"- {t}" for t in titulos]
        l.append("")
    return "\n".join(l), {rel: (ab, re_) for _, rel, ab, re_, _ in filas}


def gen_tabla_modulos(cfg, conteos, prefijo="modulos/"):
    l = []
    grupos = []
    for s in cfg.orden:
        g = cfg.mods[s].get("grupo", "Otros")
        if g not in grupos:
            grupos.append(g)
    for g in grupos:
        l += [f"**{g}**", "", "| Módulo | Qué es | Pendientes abiertos |", "|---|---|---:|"]
        for s in cfg.orden:
            m = cfg.mods[s]
            if m.get("grupo", "Otros") != g:
                continue
            ab = conteos.get(f"modulos/{s}/pendientes.md", (0, 0))[0]
            desc = m.get("una_linea") or (m["descripcion"].split(". ")[0].rstrip(".") + ".")
            l.append(f"| [{esc(m['nombre'])}]({prefijo}{s}/README.md) | {esc(desc)} | {ab} |")
        l.append("")
    return "\n".join(l)


# ───────────────────────────── verificaciones ─────────────────────────────

RE_ENLACE = re.compile(r"\]\(([^)\s]+)\)")


def revisar_enlaces(raiz):
    problemas = []
    candidatos = sorted((raiz / "docs").rglob("*.md")) + [raiz / "CLAUDE.md", raiz / "README.md"]
    for p in candidatos:
        if not p.exists():
            continue
        texto = leer(p)
        en_codigo = False
        for n, linea in enumerate(texto.splitlines(), 1):
            if linea.strip().startswith("```"):
                en_codigo = not en_codigo
                continue
            if en_codigo:
                continue
            for m in RE_ENLACE.finditer(re.sub(r"`[^`]*`", "", linea)):
                destino = m.group(1).split("#")[0]
                if not destino or re.match(r"^[a-z]+:", destino):
                    continue
                if not (p.parent / destino).resolve().exists():
                    problemas.append(f"{p.relative_to(raiz).as_posix()}:{n}: el enlace «{m.group(1)}» no lleva a ningún archivo.")
    return problemas


def revisar_carpetas(cfg):
    problemas = []
    for s in cfg.orden:
        for nombre, _ in ARCHIVOS_DE_MODULO:
            if not (cfg.raiz / "docs/modulos" / s / nombre).exists():
                problemas.append(f"Falta docs/modulos/{s}/{nombre}.")
    return problemas


def revisar_propietarios(cfg, esquema, archivos):
    problemas = []
    todos = set(esquema["tablas"]) | set(esquema["vistas"]) | set(esquema["funciones"])
    sin_dueno = sorted(o for o in todos if o not in cfg.propietarios)
    if sin_dueno:
        problemas.append("Objetos de `schema.sql` sin dueño en `modulos.json` (sección «propietarios»): " + ", ".join(sin_dueno) + ".")
    sobran = sorted(o for o in cfg.propietarios if o not in todos)
    if sobran:
        problemas.append("`modulos.json` nombra objetos que ya no existen en `schema.sql`: " + ", ".join(sobran) + ".")
    for o, dueno in cfg.propietarios.items():
        if dueno not in cfg.mods and dueno not in AREAS:
            problemas.append(f"El dueño «{dueno}» de `{o}` no es un módulo conocido.")
    usadas = set()
    for a in archivos.values():
        usadas |= a["env"]
    no_doc = sorted(v for v in usadas if v not in cfg.variables)
    if no_doc:
        problemas.append("Variables de entorno que usa el código y `modulos.json` no documenta: " + ", ".join(no_doc) + ".")
    return problemas


# ───────────────────────────── principal ─────────────────────────────

def main():
    ap = argparse.ArgumentParser(description="Regenera la parte generada de docs/.")
    ap.add_argument("--raiz", default=str(RAIZ_POR_DEFECTO), help="Carpeta raíz del repositorio.")
    ap.add_argument("--verificar", action="store_true", help="No escribe nada: avisa si algo está desactualizado o roto.")
    args = ap.parse_args()
    raiz = Path(args.raiz).resolve()
    solo = args.verificar

    cfg = Config(raiz)
    esquema = parsear_schema(leer(raiz / "schema.sql"))
    archivos, problemas, _ = analizar(raiz, cfg, esquema)
    causa, uso_objetos, uso_codigo, plataforma_usada = calcular_relaciones(cfg, archivos, esquema)

    por_modulo = {s: {"archivos": [], "rutas": [], "acciones": [], "env": set()} for s in cfg.orden}
    for path, a in archivos.items():
        d = a["dueno"]
        if d not in por_modulo:
            continue
        por_modulo[d]["archivos"].append(path)
        por_modulo[d]["env"] |= a["env"]
        if a["ruta"]:
            por_modulo[d]["rutas"].append((a["ruta"][0], a["ruta"][1], path))
        if a["accion"]:
            por_modulo[d]["acciones"].append(path)
    for s in por_modulo:
        por_modulo[s]["archivos"].sort()

    datos = {"archivos": archivos, "causa": causa, "uso_objetos": uso_objetos, "uso_codigo": uso_codigo,
             "plataforma_usada": plataforma_usada, "por_modulo": por_modulo, "esquema": esquema}

    cambios = []
    docs = raiz / "docs"
    for s in cfg.orden:
        carpeta = docs / "modulos" / s
        readme = carpeta / "README.md"
        notas = None
        if readme.exists():
            previo = leer(readme)
            if MARCA_NOTAS in previo:
                notas = previo[previo.index(MARCA_NOTAS):]
        escribir(readme, gen_readme(cfg, s, datos, notas), cambios, solo)
        escribir(carpeta / "conexiones.md", gen_conexiones(cfg, s, datos), cambios, solo)
        escribir(carpeta / "integraciones-y-credenciales.md", gen_integraciones(cfg, s, datos), cambios, solo)
        escribir(carpeta / "cambios.md", gen_cambios(cfg, s, datos), cambios, solo)
        for nombre, titulo, relleno in (
            ("reglas.md", "reglas y decisiones", "Este módulo todavía no tiene reglas escritas aparte. Cuando se decida algo que valga la pena recordar, anótalo aquí."),
            ("pendientes.md", "pendientes", "Sin pendientes anotados por ahora."),
        ):
            f = carpeta / nombre
            if not f.exists() and not solo:
                f.write_text(f"# {cfg.nombre(s)} — {titulo}\n\n_{relleno}_\n", encoding="utf-8")
                cambios.append(f)

    escribir(docs / "plataforma/credenciales-y-servicios.md", gen_credenciales_plataforma(cfg, datos), cambios, solo)
    escribir(docs / "plataforma/cambios.md", gen_plataforma_cambios(cfg, datos), cambios, solo)
    escribir(docs / "mapa-de-impacto.md", gen_mapa_impacto(cfg, datos), cambios, solo)

    indice, conteos = gen_indice_pendientes(cfg, datos)
    bloques = (
        ("pendientes.md", "indice", indice),
        ("README.md", "modulos", gen_tabla_modulos(cfg, conteos)),
        ("README.md", "mapa-mental", gen_mapa_mental(cfg)),
        ("modulos/README.md", "modulos", gen_tabla_modulos(cfg, conteos, prefijo="")),
    )
    pendiente_por_archivo = {}
    for archivo, bloque, contenido in bloques:
        pendiente_por_archivo.setdefault(archivo, []).append((bloque, contenido))
    for archivo, lista in pendiente_por_archivo.items():
        f = docs / archivo
        if f.exists():
            nuevo = leer(f)
            for bloque, contenido in lista:
                nuevo = bloque_generado(nuevo, bloque, contenido)
            escribir(f, nuevo, cambios, solo)
        else:
            problemas.append(f"Falta docs/{archivo} (lleva los bloques generados: " + ", ".join(b for b, _ in lista) + ").")

    problemas += revisar_propietarios(cfg, esquema, archivos)
    problemas += revisar_enlaces(raiz)
    if solo:
        problemas += revisar_carpetas(cfg)

    desactualizados = [p for p in cambios if p.name != "cambios.md"]
    if solo:
        for p in desactualizados:
            problemas.append(f"Desactualizado: {p.relative_to(raiz).as_posix()} (corre `python3 docs/herramientas/actualizar_mapas.py`).")
    else:
        print(f"Archivos escritos o actualizados: {len(cambios)}")
        for p in cambios[:40]:
            print("  ·", p.relative_to(raiz).as_posix())
        if len(cambios) > 40:
            print(f"  … y {len(cambios) - 40} más")
    if problemas:
        print(f"\n{len(problemas)} cosa(s) para revisar:")
        for p in problemas:
            print("  ⚠", p)
        if solo:
            sys.exit(1)
    else:
        print("\nTodo en orden." if solo else "\nSin avisos.")


if __name__ == "__main__":
    main()

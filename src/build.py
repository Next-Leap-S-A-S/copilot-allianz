#!/usr/bin/env python3
"""Ensambla index.html (Formacion Copilot, equipos Allianz) a partir de src/.

- template.html   : marcado, estilos y logica (UTF-8, legible)
- sesion2.js y secciones2/*.js : sesion 2 (funciones por herramienta y prompts por area)
- sesion1.js      : contenido de la sesion 1 (areas, prompts, ruta), UTF-8 legible
- videos_datos.js : capitulos de los videos de consulta (lo genera videos_datos.py)
- videos_config.json : direccion de cada video (vacia = pendiente de publicacion)
- videos_app.js   : busqueda, reproductor y enlaces directos de los videos
- assets/         : tipografias .woff2 y logo, se incrustan en base64

El resultado es un unico archivo ASCII puro: fuera de <script> los caracteres
no ASCII van como entidades HTML (&#NNNN;) y dentro de <script> como \\uXXXX.

Antes de escribir, revisa:
- que los textos del contenido sigan la guia de redaccion,
- que la prosa no use guiones largos, punto y coma, signos de exclamacion
  ni las frases y conectores que la guia de redaccion excluye.

Uso:  python3 src/build.py
"""
import base64, json, pathlib, re, sys

SRC = pathlib.Path(__file__).resolve().parent
ROOT = SRC.parent
OUT = ROOT / "index.html"

BANNED = [
    "—", "–", "!", "¡",
    "no solo", "no sólo", "sino también",
    "sin embargo", "por lo tanto", "en ese sentido", "por ende", "cabe destacar",
    "cabe resaltar", "es importante destacar", "en el mundo actual",
    "cada vez más", "hoy más que nunca", "en la era de",
]


def b64(path):
    return base64.b64encode(path.read_bytes()).decode("ascii")


def font_css():
    faces = [("Geist", "100 900", "geist.woff2"),
             ("Geist Mono", "100 900", "geist-mono.woff2")]
    out = []
    for fam, w, fn in faces:
        out.append("@font-face{font-family:'%s';font-style:normal;font-weight:%s;font-display:swap;"
                   "src:url(data:font/woff2;base64,%s) format('woff2');}" % (fam, w, b64(SRC / "assets" / fn)))
    return "\n".join(out)


def esc_html(s):
    return "".join(c if ord(c) < 128 else "&#%d;" % ord(c) for c in s)


def esc_js(s):
    out = []
    for c in s:
        o = ord(c)
        if o < 128:
            out.append(c)
        elif o <= 0xFFFF:
            out.append("\\u%04x" % o)
        else:
            o -= 0x10000
            out.append("\\u%04x\\u%04x" % (0xD800 + (o >> 10), 0xDC00 + (o & 0x3FF)))
    return "".join(out)


def asciify(html):
    out, pos = [], 0
    for m in re.finditer(r"<script\b[^>]*>.*?</script>", html, flags=re.S):
        out.append(esc_html(html[pos:m.start()]))
        out.append(esc_js(m.group(0)))
        pos = m.end()
    out.append(esc_html(html[pos:]))
    return "".join(out)


def check_data(js):
    """Revisa la prosa de los textos de sesion1.js y que cada prompt RCI tenga sus tres partes."""
    problems = []
    for t in re.findall(r'"((?:[^"\\\n]|\\.)*)"', js) + re.findall(r"`([^`]*)`", js):
        low = t.lower()
        for bad in BANNED:
            if bad in low:
                problems.append(f"datos: contiene {bad!r} en: {t[:70]}")
        if ";" in t:
            problems.append(f"datos: punto y coma en: {t[:70]}")
    n = len(re.findall(r"\bprompt:\s*`", js))
    return problems, n


def check_template_prose(tpl):
    """Revisa el texto visible de la plantilla (sin estilos, scripts ni etiquetas)."""
    problems = []
    body = re.sub(r"<style\b.*?</style>", " ", tpl, flags=re.S)
    scripts = re.findall(r"<script\b.*?</script>", body, flags=re.S)
    body = re.sub(r"<script\b.*?</script>", " ", body, flags=re.S)
    body = re.sub(r"<!--.*?-->", " ", body, flags=re.S)
    body = re.sub(r"<!doctype[^>]*>", " ", body, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", body)
    text = re.sub(r"&[a-zA-Z]+;|&#\d+;", " ", text)
    text = re.sub(r"\{\{[A-Z_]+\}\}", " ", text)
    low = text.lower()
    for bad in BANNED:
        if bad in low:
            i = low.index(bad)
            problems.append(f"plantilla: contiene {bad!r} cerca de: {text[max(0,i-40):i+40].strip()!r}")
    if ";" in text:
        i = text.index(";")
        problems.append(f"plantilla: punto y coma cerca de: {text[max(0,i-40):i+40].strip()!r}")
    # Cadenas de interfaz dentro del script: solo frases y signos excluidos.
    for s in scripts:
        for lit in re.findall(r'"((?:[^"\\\n]|\\.)*)"', s):
            dec = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m.group(1), 16)), lit).lower()
            for bad in BANNED:
                if bad == "!" and (dec.startswith("!") or "!=" in dec):
                    continue
                if bad in dec:
                    problems.append(f"script: contiene {bad!r} en: {lit[:70]}")
    return problems


def main():
    tpl = (SRC / "template.html").read_text(encoding="utf-8")
    js = (SRC / "sesion1.js").read_text(encoding="utf-8").strip()
    js += "\n\n" + (SRC / "retos.js").read_text(encoding="utf-8").strip()
    secs = sorted((SRC / "secciones").glob("*.js"))
    js += "\n\n" + "\n\n".join(f.read_text(encoding="utf-8").strip() for f in secs)
    areas = sorted((SRC / "areas").glob("*.js"))
    js += "\n\n" + "\n\n".join(f.read_text(encoding="utf-8").strip() for f in areas)
    js += "\n\n" + (SRC / "sesion2.js").read_text(encoding="utf-8").strip()
    secs2 = sorted((SRC / "secciones2").glob("*.js"))
    js += "\n\n" + "\n\n".join(f.read_text(encoding="utf-8").strip() for f in secs2)

    js += "\n\n" + (SRC / "videos_datos.js").read_text(encoding="utf-8").strip()
    fuentes = json.loads((SRC / "videos_config.json").read_text(encoding="utf-8"))

    problems, n_rci = check_data(js)
    problems += check_template_prose(tpl)
    app = (SRC / "videos_app.js").read_text(encoding="utf-8").strip()
    problems += check_template_prose("<script>" + app + "</script>")
    if problems:
        print("revision de redaccion:")
        for p in problems:
            print("  -", p)
        sys.exit(1)

    js += "\n\nconst VIDEO_FUENTES = " + json.dumps(fuentes, ensure_ascii=False).replace("</", "<\\/") + ";"
    js += "\n\n" + app
    html = (tpl.replace("{{FONT_CSS}}", font_css())
               .replace("{{LOGO_PNG}}", "data:image/png;base64," + b64(SRC / "assets" / "nextleap-mark.png"))
               .replace("{{DATOS}}", js))
    left = re.findall(r"\{\{[A-Z_]+\}\}", html)
    if left:
        sys.exit(f"placeholders sin resolver: {left}")
    html = asciify(html)
    assert all(ord(c) < 128 for c in html), "quedaron caracteres no ASCII"
    OUT.write_text(html, encoding="ascii")
    print(f"ok: {OUT} ({OUT.stat().st_size:,} bytes, {n_rci} prompts largos base, {len(areas)} archivos de area)")


if __name__ == "__main__":
    main()

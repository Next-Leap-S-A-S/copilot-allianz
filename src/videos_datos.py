#!/usr/bin/env python3
"""Genera src/videos_datos.js (biblioteca de videos de consulta) y reconstruye index.html.

Uso:  python3 src/videos_datos.py [carpeta_de_videos]
      Por defecto lee ~/Documents/ALLIANZ.

Lee solo VIDEO{n}/Edicion/Video{n}_indice.json y Video{n}_capitulos.vtt.
Nunca abre los archivos de video y no escribe nada en la carpeta de origen.

El repositorio es publico, asi que:
- la transcripcion nunca pasa a la app,
- los subtitulos (que son la transcripcion) no se copian,
- todo nombre propio que no este en TERMINOS se retira y se informa.

Si un video no se puede leer (reexportacion a medias, archivo en iCloud sin
descargar), se conserva la version que ya estaba en src/videos_datos.js.
"""
import datetime, json, os, pathlib, re, subprocess, sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC / "videos_datos.js"
CONFIG = SRC / "videos_config.json"
PREFIJO = "const VIDEOS = "

# Nombres de producto, rotulos de pantalla y entidades publicas que si pueden aparecer en la app.
# Aqui no va ningun nombre de persona, cliente ni reunion.
TERMINOS = """Allianz Anclar APA Automático BI Biblioteca Bing Calendar Chat Claude Colombia Copilot Drive Excel
Fabric Facilitator Fasecolda Gmail Google GPT IA IQ iPhone Loop M365 Microsoft Notas Office OneDrive
OneNote Opus Outlook Páginas PDF Personalización Planner Power PowerPoint Premium Programado Recuerdos SharePoint Sonnet Superfinanciera Teams
Word Work Zoom""".split()

PALABRA = re.compile(r"[^\W_]+")
CORREO = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
NUMERO_LARGO = re.compile(r"\d[\d .-]{6,}\d")


def propios_de_transcripciones(indices):
    """Palabras que en lo hablado van en mayuscula a mitad de frase y nunca en minuscula.

    Sirve para detectar nombres de personas sin tener que escribirlos en este archivo."""
    texto = " ".join(c.get("transcripcion", "") for d in indices for c in d.get("capitulos", []))
    minusculas = {w for w in PALABRA.findall(texto) if w == w.lower()}
    medio = re.findall(r"(?<=[a-záéíóúñ0-9,] )([A-ZÁÉÍÓÚÑ][^\W\d_]+)", texto)
    permitidos = {t.lower() for t in TERMINOS}
    return {w.lower() for w in medio if w.lower() not in minusculas and w.lower() not in permitidos}


def motivo(texto, propios, estricto):
    """Devuelve por que un texto no puede publicarse, o None.

    estricto: tambien revisa la primera palabra (se usa en palabras clave)."""
    if CORREO.search(texto):
        return "correo electronico"
    if NUMERO_LARGO.search(texto):
        return "numero largo"
    permitidos = set(TERMINOS)
    for m in PALABRA.finditer(texto):
        w = m.group(0)
        if w in permitidos:
            continue
        if w.lower() in propios:
            return "posible nombre: " + w
        if w == w.lower():
            continue
        antes = texto[:m.start()].rstrip()
        inicial = antes == "" or antes[-1] in ".?!:¿¡“\"("
        if estricto or not inicial:
            return "nombre propio sin aprobar: " + w
    return None


def segundos(marca):
    h, m, s = marca.split(":")
    return int(h) * 3600 + int(m) * 60 + float(s)


def revisar_tiempos(carpeta, n, capitulos, avisos):
    ruta = carpeta / ("Video%d_capitulos.vtt" % n)
    try:
        marcas = re.findall(r"^(\d\d:\d\d:\d\d\.\d+) -->", ruta.read_text(encoding="utf-8"), flags=re.M)
    except OSError as e:
        avisos.append("video %d: no se pudo leer %s (%s)" % (n, ruta.name, e))
        return
    if len(marcas) != len(capitulos):
        avisos.append("video %d: el indice tiene %d capitulos y el VTT %d" % (n, len(capitulos), len(marcas)))
        return
    for c, marca in zip(capitulos, marcas):
        if abs(c["inicio"] - segundos(marca)) > 1.5:
            avisos.append("video %d: %s empieza en %ss en el indice y en %s en el VTT" % (n, c["id"], c["inicio"], marca))


def limpiar(d, n, propios, retirados):
    def pasa(texto, campo, estricto=False):
        por = motivo(texto, propios, estricto)
        if por:
            retirados.append("video %d, %s: %r (%s)" % (n, campo, texto, por))
        return not por

    caps = []
    for i, c in enumerate(d["capitulos"], 1):
        titulo = c["titulo"] if pasa(c["titulo"], c["id"] + " titulo") else "Capítulo %d" % i
        caps.append({
            "id": c["id"],
            "titulo": titulo,
            "inicio": int(c["inicio_seg"]),
            "fin": int(c["fin_seg"]),
            "preguntas": [q for q in c.get("preguntas", []) if pasa(q, c["id"] + " pregunta")],
            "claves": [k for k in c.get("palabras_clave", []) if pasa(k, c["id"] + " palabra clave", True)],
        })
    if not caps:
        raise ValueError("sin capitulos")
    titulo = d["titulo"] if pasa(d["titulo"], "titulo del video") else "Video %d" % n
    corte = pathlib.PurePath(d.get("archivo", "")).stem
    return {"n": n, "titulo": titulo, "duracion": int(d["duracion_seg"]), "corte": corte, "capitulos": caps}


def anteriores():
    try:
        s = OUT.read_text(encoding="utf-8")
        return {v["n"]: v for v in json.loads(s[s.index(PREFIJO) + len(PREFIJO):].strip().rstrip(";"))}
    except (OSError, ValueError):
        return {}


def main():
    origen = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/Documents/ALLIANZ"))
    if not origen.is_dir():
        sys.exit("no existe la carpeta de videos: %s" % origen)
    previos = anteriores()
    avisos, retirados, crudos, fechas, sin_editar = [], [], {}, {}, []

    for carpeta in origen.glob("VIDEO*"):
        m = re.fullmatch(r"VIDEO(\d+)", carpeta.name)
        if not m:
            continue
        n = int(m.group(1))
        indice = carpeta / "Edicion" / ("Video%d_indice.json" % n)
        if not indice.exists():
            sin_editar.append(n)
            continue
        try:
            crudos[n] = json.loads(indice.read_text(encoding="utf-8"))
            fechas[n] = datetime.datetime.fromtimestamp(indice.stat().st_mtime).strftime("%Y-%m-%d %H:%M")
        except (OSError, ValueError) as e:
            avisos.append("video %d: no se pudo leer el indice (%s)" % (n, e))

    propios = propios_de_transcripciones(crudos.values())
    videos = {}
    for n, d in crudos.items():
        try:
            videos[n] = limpiar(d, n, propios, retirados)
        except (KeyError, TypeError, ValueError) as e:
            avisos.append("video %d: indice incompleto (%r)" % (n, e))
            continue
        revisar_tiempos(origen / ("VIDEO%d" % n) / "Edicion", n, videos[n]["capitulos"], avisos)
    for n, v in previos.items():
        if n not in videos:
            videos[n] = v
            avisos.append("video %d: se conserva la version anterior" % n)
    if not videos:
        sys.exit("no hay ningun video con indice, no se escribe nada")

    lista = [videos[n] for n in sorted(videos)]
    OUT.write_text("/* Generado por src/videos_datos.py. No editar a mano. */\n" + PREFIJO +
                   json.dumps(lista, ensure_ascii=False, indent=1).replace("</", "<\\/") + ";\n", encoding="utf-8")

    urls = json.loads(CONFIG.read_text(encoding="utf-8")) if CONFIG.exists() else {}
    for v in lista:
        urls.setdefault(str(v["n"]), "")
    CONFIG.write_text(json.dumps({k: urls[k] for k in sorted(urls, key=int)}, ensure_ascii=False, indent=2) + "\n",
                      encoding="utf-8")

    for v in lista:
        n = v["n"]
        estado = "indice del %s" % fechas[n] if n in fechas else "version anterior"
        print("video %d: %d capitulos, %s, %s" % (n, len(v["capitulos"]), v["corte"], estado))
    if sin_editar:
        print("sin editar todavia:", ", ".join(str(n) for n in sorted(sin_editar)))
    if retirados:
        print("retirado de la app (si es un producto, agregalo a TERMINOS y vuelve a correr):")
        for r in retirados:
            print("  -", r)
    if avisos:
        print("avisos:")
        for a in avisos:
            print("  -", a)
    sys.stdout.flush()
    sys.exit(subprocess.call([sys.executable, str(SRC / "build.py")]))


main()

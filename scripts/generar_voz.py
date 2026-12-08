#!/usr/bin/env python3
"""
Genera la voz en off de un video: edge-tts (gratis) o clips de ElevenLabs ya descargados.

  python3 scripts/generar_voz.py                  # video "calentamiento"
  python3 scripts/generar_voz.py --video calentamiento --voz es-ES-AlvaroNeural
  python3 scripts/generar_voz.py --motor elevenlabs    # usa los mp3 de ElevenLabs ya descargados

Lee src/<video>/guion.json y escribe:
  public/audio/<video>/<escena>.mp3      una pista por escena
  src/<video>/voz.generated.json         duración de cada escena, tiempos de cada
                                         palabra, subtítulos y perfil de música
Luego: python3 scripts/generar_audio.py --json src/<video>/voz.generated.json

Requiere: pip install edge-tts. Necesita acceso a speech.platform.bing.com.
Duraciones: voz + margen, redondeadas al beat (0,5 s) para que los cortes caigan
en el ritmo de la música, y el total a un compás (2 s) alargando el cierre.
"""
import argparse
import asyncio
import json
import math
import os
import subprocess


RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BEAT = 0.5
BAR = 2.0
FPS = 30
ENTRADA = 0.15         # s de silencio al inicio de cada escena (gancho y re-gancho empiezan en 0)
MARGEN = 0.35          # s tras la última palabra antes del corte (poco aire = ritmo ágil)
MARGEN_REGANCHO = 0.2
MIN_GANCHO = 3.0
MARGEN_CIERRE = 1.5    # el cierre deja ver el CTA y el puente de bucle sin voz
MAX_CARACTERES = 34    # por bloque de subtítulo (2 líneas a 60 px dentro de la zona segura)
# "regancho": frase corta que reengancha a mitad de video, justo antes del último paso.
ORDEN = ["gancho", "porque", "movilidad", "activacion", "regancho", "aproximacion", "cierre"]
SIN_ENTRADA = ("gancho", "regancho")

p = argparse.ArgumentParser()
p.add_argument("--video", default="calentamiento")
p.add_argument("--motor", choices=["edge", "elevenlabs"], default=None,
               help="edge = edge-tts (gratis, sintetiza aquí). elevenlabs = usa los mp3 ya descargados en "
                    "public/audio/<video>/ y los tiempos de src/<video>/palabras.elevenlabs.json (no gasta nada).")
p.add_argument("--voz", default=None, help="sustituye la voz del guion (p. ej. es-ES-AlvaroNeural)")
p.add_argument("--velocidad", default=None, help="p. ej. +6%%")
args = p.parse_args()

carpeta_src = os.path.join(RAIZ, "src", args.video)
guion = json.load(open(os.path.join(carpeta_src, "guion.json"), encoding="utf-8"))
args.motor = args.motor or guion.get("motor", "edge")  # en guion.json: "edge" (gratis) o "elevenlabs"
VOZ = args.voz or guion["voz"]
VELOCIDAD = args.velocidad or guion["velocidad"]
salida_audio = os.path.join(RAIZ, "public", "audio", args.video)
os.makedirs(salida_audio, exist_ok=True)
PROXY = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")


async def sintetizar(nombre, texto, intentos=5):
    if args.motor == "elevenlabs":
        tiempos = json.load(open(os.path.join(carpeta_src, "palabras.elevenlabs.json"), encoding="utf-8"))
        return os.path.join(salida_audio, f"{nombre}.mp3"), [dict(w) for w in tiempos[nombre]]
    """Pide la voz al servicio; reintenta si corta la conexión (fallo temporal habitual)."""
    import edge_tts
    for n in range(intentos):
        try:
            return await _sintetizar(nombre, texto)
        except edge_tts.exceptions.EdgeTTSException as e:  # noqa: F821
            if n == intentos - 1:
                raise
            print(f"  … reintento {n + 1} ({type(e).__name__})")
            await asyncio.sleep(3 * (n + 1))


async def _sintetizar(nombre, texto):
    com = edge_tts.Communicate(texto, VOZ, rate=VELOCIDAD, boundary="WordBoundary", proxy=PROXY)
    audio = bytearray()
    palabras = []
    async for trozo in com.stream():
        if trozo["type"] == "audio":
            audio.extend(trozo["data"])
        elif trozo["type"] == "WordBoundary":
            ini = trozo["offset"] / 1e7
            palabras.append({"texto": trozo["text"], "inicio": round(ini, 3), "fin": round(ini + trozo["duration"] / 1e7, 3)})
    ruta = os.path.join(salida_audio, f"{nombre}.mp3")
    with open(ruta, "wb") as f:
        f.write(audio)
    return ruta, palabras


def duracion_mp3(ruta):
    r = subprocess.run(["npx", "remotion", "ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "default=nw=1:nk=1", ruta], capture_output=True, text=True, cwd=RAIZ, check=True)
    return float(r.stdout.strip())


def puntuar(texto, palabras):
    """WordBoundary no trae la puntuación: la recupera del texto original."""
    pos = 0
    for w in palabras:
        i = texto.find(w["texto"], pos)
        if i < 0:
            continue
        j = i + len(w["texto"])
        while j < len(texto) and texto[j] not in " ":
            j += 1
        k = i
        while k > 0 and texto[k - 1] in "¿¡":
            k -= 1
        w["texto"] = texto[k:j]
        pos = j
    return palabras


def subtitulos(palabras):
    """Bloques cortos: corta en puntuación fuerte y reparte cada frase en partes parejas."""
    frases, actual = [], []
    for w in palabras:
        actual.append(w)
        if w["texto"][-1] in ".?!":
            frases.append(actual)
            actual = []
    if actual:
        frases.append(actual)
    bloques = []
    for f in frases:
        largo = sum(len(w["texto"]) + 1 for w in f) - 1
        partes = math.ceil(largo / MAX_CARACTERES)
        objetivo = largo / partes
        # Corta cuando el centro de la palabra pasa del siguiente objetivo acumulado.
        actual, acum, corte = [], 0, objetivo
        for w in f:
            centro = acum + len(w["texto"]) / 2
            if actual and centro > corte:
                bloques.append(actual)
                actual = []
                corte += objetivo
            actual.append(w)
            acum += len(w["texto"]) + 1
        bloques.append(actual)
    return [{"inicio": b[0]["inicio"], "fin": b[-1]["fin"], "palabras": b} for b in bloques]


async def main():
    escenas = {}
    for nombre, texto in guion["escenas"].items():
        ruta, palabras = await sintetizar(nombre, texto)
        dur = duracion_mp3(ruta)
        palabras = puntuar(texto, palabras)
        escenas[nombre] = {"texto": texto, "audio": f"audio/{args.video}/{nombre}.mp3", "duracionAudio": round(dur, 3),
                           "palabras": palabras, "subtitulos": subtitulos(palabras)}
        print(f"✔ {nombre}: {dur:.2f} s — {texto}")

    ganchos = sorted(k for k in escenas if k.startswith("gancho"))
    duraciones = {}
    for nombre in ORDEN:
        claves = ganchos if nombre == "gancho" else [nombre]
        voz = max(escenas[k]["duracionAudio"] for k in claves)
        entrada = 0 if nombre in SIN_ENTRADA else ENTRADA
        margen = {"cierre": MARGEN_CIERRE, "regancho": MARGEN_REGANCHO}.get(nombre, MARGEN)
        d = math.ceil((entrada + voz + margen) / BEAT) * BEAT
        if nombre == "gancho":
            d = max(d, MIN_GANCHO)
        duraciones[nombre] = d
    total = sum(duraciones.values())
    duraciones["cierre"] += math.ceil(total / BAR) * BAR - total
    total = sum(duraciones.values())

    t, inicios = 0.0, {}
    for nombre in ORDEN:
        inicios[nombre] = t
        t += duraciones[nombre]
    musica = dict(duracion=total, drop=duraciones["gancho"],
                  a=(inicios["porque"], inicios["movilidad"]),
                  lleno=(inicios["movilidad"], inicios["cierre"]), ligero=(inicios["regancho"], inicios["aproximacion"]),
                  final=(inicios["cierre"], total), salida=f"musica-{args.video}", efectos=False,
                  estilo=guion.get("estiloMusica", "house"))

    if args.motor == "elevenlabs":
        tiempos = json.load(open(os.path.join(carpeta_src, "palabras.elevenlabs.json"), encoding="utf-8"))
        voz_txt = tiempos["_fuente"]
    else:
        voz_txt = VOZ
    datos = {"motor": args.motor, "voz": voz_txt, "velocidad": VELOCIDAD, "fps": FPS, "entrada": ENTRADA,
             "entradas": {n: 0 if n in SIN_ENTRADA else ENTRADA for n in ORDEN}, "orden": ORDEN,
             "duraciones": duraciones, "escenas": escenas, "musica": musica}
    ruta = os.path.join(carpeta_src, "voz.generated.json")
    with open(ruta, "w", encoding="utf-8") as f:
        json.dump(datos, f, ensure_ascii=False, indent=1)
    print(f"✔ {os.path.relpath(ruta, RAIZ)} — total {total:.1f} s", duraciones)


asyncio.run(main())

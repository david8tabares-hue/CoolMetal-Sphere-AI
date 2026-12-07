"""Genera los episodios del podcast en MP3 con edge-tts (voces neuronales de Microsoft).

Uso:  pip install edge-tts
      python generar_podcast.py
Crea audio/episodio-1.mp3 ... episodio-4.mp3 y audio/tiempos.json (inicio de cada línea,
en segundos, para resaltar el guion mientras suena). Requiere internet.
En GitHub lo ejecuta automáticamente el workflow "Podcast de Biología".
"""
import asyncio
import json
from pathlib import Path

import edge_tts

AQUI = Path(__file__).parent
SALIDA = AQUI / "audio"
VOCES = {"A": "es-MX-DaliaNeural", "L": "es-MX-JorgeNeural"}
BYTES_POR_SEG = 48000 / 8  # formato por defecto: mp3 24 kHz, 48 kbit/s, mono


async def linea(texto, voz):
    datos = bytearray()
    com = edge_tts.Communicate(texto, voz, rate="+4%", pitch="+0Hz")
    async for parte in com.stream():
        if parte["type"] == "audio":
            datos += parte["data"]
    return bytes(datos)


async def episodio(ep):
    inicios, audio = [], bytearray()
    for quien, texto in ep["lines"]:
        inicios.append(round(len(audio) / BYTES_POR_SEG, 2))
        audio += await linea(texto, VOCES[quien])
    (SALIDA / f"episodio-{ep['unit']}.mp3").write_bytes(audio)
    print(f"Episodio {ep['unit']}: {len(audio) / BYTES_POR_SEG:.0f} s")
    return {"inicios": inicios, "duracion": round(len(audio) / BYTES_POR_SEG, 2)}


async def main():
    SALIDA.mkdir(exist_ok=True)
    eps = json.loads((AQUI / "podcast.json").read_text(encoding="utf-8"))
    tiempos = {str(ep["unit"]): await episodio(ep) for ep in eps}
    (SALIDA / "tiempos.json").write_text(json.dumps(tiempos, indent=1), encoding="utf-8")


asyncio.run(main())

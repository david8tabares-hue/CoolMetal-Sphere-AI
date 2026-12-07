"""Genera los episodios del podcast en MP3 con edge-tts.

Uso:  pip install edge-tts
      python generar_podcast.py
Crea episodio-1.mp3 ... episodio-4.mp3 junto a este archivo (requiere internet).
"""
import asyncio
import json
from pathlib import Path

import edge_tts

AQUI = Path(__file__).parent
VOCES = {"A": "es-EC-AndreaNeural", "L": "es-EC-LuisNeural"}


async def episodio(ep):
    salida = AQUI / f"episodio-{ep['unit']}.mp3"
    with salida.open("wb") as f:
        for quien, texto in ep["lines"]:
            async for parte in edge_tts.Communicate(texto, VOCES[quien], rate="+0%").stream():
                if parte["type"] == "audio":
                    f.write(parte["data"])
    print("Listo:", salida.name)


async def main():
    for ep in json.loads((AQUI / "podcast.json").read_text(encoding="utf-8")):
        await episodio(ep)


asyncio.run(main())

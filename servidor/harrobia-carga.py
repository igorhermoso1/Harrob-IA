#!/usr/bin/env python3
"""Harrob-IA · prueba de carga contra Ollama (se ejecuta en el propio servidor).

Uso:  harrobia-carga MODELO PETICIONES_SIMULTANEAS
Ej.:  harrobia-carga qwen3.5:9b 8
Ruta en el servidor: /usr/local/bin/harrobia-carga (permisos 755)
"""
import concurrent.futures as cf
import json
import sys
import time
import urllib.request

MODEL = sys.argv[1] if len(sys.argv) > 1 else "qwen3.5:9b"
N = int(sys.argv[2]) if len(sys.argv) > 2 else 4
PROMPT = "Azaldu 150 hitzetan zer den fotosintesia."
URL = "http://127.0.0.1:11434/api/generate"


def una(i):
    body = json.dumps({"model": MODEL, "prompt": PROMPT, "stream": False}).encode()
    req = urllib.request.Request(URL, data=body, headers={"Content-Type": "application/json"})
    t0 = time.time()
    with urllib.request.urlopen(req, timeout=900) as r:
        d = json.load(r)
    total = time.time() - t0
    tps = d["eval_count"] / (d["eval_duration"] / 1e9) if d.get("eval_duration") else 0.0
    return i, total, tps


def valoracion(total, tps):
    if tps > 15 and total < 20:
        return "fluida"
    if tps >= 8 and total <= 45:
        return "aceptable"
    return "insuficiente"


assert valoracion(10, 20) == "fluida" and valoracion(30, 10) == "aceptable" and valoracion(60, 5) == "insuficiente"

print(f"Modelo {MODEL} · {N} peticiones simultáneas")
with cf.ThreadPoolExecutor(max_workers=N) as ex:
    resultados = list(ex.map(una, range(N)))
for i, total, tps in resultados:
    print(f"  petición {i + 1:2d}: {total:6.1f} s en total, {tps:5.1f} tokens/s  -> {valoracion(total, tps)}")
peor = max(r[1] for r in resultados)
media = sum(r[2] for r in resultados) / N
print(f"Peor tiempo: {peor:.1f} s · velocidad media: {media:.1f} tokens/s -> {valoracion(peor, media)}")

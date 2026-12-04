"""Harrob-IA · ejemplo de uso de la API desde el equipo del alumnado.

Requisitos:  pip install openai
Variables de entorno (no escribas la clave en el código):
  HARROBIA_URL      https://harrobia.CENTRO.eus/api
  HARROBIA_API_KEY  clave personal creada en Ajustes > Cuenta > Claves API
  SSL_CERT_FILE     ruta a harrobia-raiz.crt (Python no usa el almacén de Windows)
"""
import os
import sys

from openai import OpenAI

url = os.environ.get("HARROBIA_URL")
clave = os.environ.get("HARROBIA_API_KEY")
if not url or not clave:
    sys.exit("Define HARROBIA_URL y HARROBIA_API_KEY antes de ejecutar el ejemplo.")

cliente = OpenAI(base_url=url, api_key=clave)

# Lista de modelos a los que tu cuenta tiene acceso
for m in cliente.models.list().data:
    print("Modelo disponible:", m.id)

pregunta = " ".join(sys.argv[1:]) or "Explica en tres frases qué es una API REST."
respuesta = cliente.chat.completions.create(
    model="harrobia",
    messages=[{"role": "user", "content": pregunta}],
)
print(respuesta.choices[0].message.content)

# Harrob-IA

Inteligencia artificial local de **Harrobia Ikastola**: un servidor propio con Ubuntu Server, Ollama, Qwen, Open WebUI y Caddy al que el alumnado y el profesorado acceden desde los equipos del centro, por navegador o por API. Ningún dato sale del centro.

- **Manual en la web:** https://igorhermoso1.github.io/Harrob-IA/
- **Manual en PDF:** [descargas/HarrobIA_Guia_despliegue.pdf](descargas/HarrobIA_Guia_despliegue.pdf)
- **Cuaderno de bitácora:** [BITACORA.md](BITACORA.md)

## Contenido del repositorio

| Carpeta / fichero | Qué contiene |
|---|---|
| `index.html`, `assets/` | Plataforma web del manual (identidad visual de harrobia.net) |
| `descargas/` | Manual en PDF, generado a partir de la web |
| `servidor/` | Configuraciones y scripts que se instalan en el servidor (el manual indica dónde va cada uno) |
| `clientes/` | Instalación del certificado en Windows y ejemplo de uso de la API |
| `herramientas/generar-pdf.ps1` | Regenera el PDF tras cambiar la web |
| `BITACORA.md` | Registro de decisiones, cambios y pendientes |

## Mantener el manual

1. Editar `index.html` (y `assets/css/harrobia.css` si hace falta).
2. Regenerar el PDF: `powershell -File herramientas\generar-pdf.ps1`.
3. Anotar el cambio en `BITACORA.md` y en el historial de versiones del manual (anexo B).
4. Confirmar y subir los cambios: la web se actualiza sola.

> El repositorio es público: aquí nunca se guardan contraseñas, el fichero `.env` real, certificados privados ni datos del alumnado.

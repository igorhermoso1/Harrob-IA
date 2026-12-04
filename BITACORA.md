# Cuaderno de bitácora · Harrob-IA

Registro cronológico del proyecto. Cada entrada anota qué se hizo, qué se decidió, por qué y qué queda pendiente. Las entradas nuevas van **al final** con el formato de la plantilla. Antes de cualquier cambio en el servidor se consulta la última entrada; después del cambio se añade la suya.

---

## Contexto del proyecto (se actualiza cuando cambie)

- **Qué:** Harrob-IA, asistente de IA propio de Harrobia Ikastola, 100 % local. Ningún dato de alumnado ni personal sale del centro.
- **Para quién:** alumnado y profesorado, desde los equipos del centro, por navegador (chat) y por API (ciclos de informática).
- **Cómo:** un ordenador dedicado con GPU NVIDIA y Ubuntu Server 24.04 LTS sin escritorio. Pila: Ollama (motor) · Qwen (modelo principal) · bge-m3 (documentos) · Open WebUI (interfaz, cuentas, grupos) · Caddy (HTTPS). Hermes Agent solo para el equipo TIC y fuera del servidor del alumnado.
- **Requisitos fijos:** SSH solo con claves y desde la red de administración; usuarios solo por HTTPS; Ollama nunca expuesto a la red; sin telemetría ni descargas automáticas; RGPD y LOPDGDD con intervención del DPD; euskera evaluado con datos; dimensionado medido con prueba de carga; copias automáticas y restauración comprobada.
- **Dónde está todo:**
  - Manual (web): `index.html` · publicado con GitHub Pages.
  - Manual (PDF): `descargas/HarrobIA_Guia_despliegue.pdf`, generado desde la web con `herramientas/generar-pdf.ps1`.
  - Ficheros del servidor: `servidor/` · ficheros para los equipos del alumnado: `clientes/`.

## Estado actual

| Fase | Estado | Fecha | Responsable |
|---|---|---|---|
| Manual v3.2 y plataforma web | Hecho | 2026-12-04 | TIC |
| Confirmar hardware (GPU, VRAM, RAM, disco) | Pendiente | | TIC |
| IP fija y DNS interno | Pendiente | | TIC + red |
| Reunión con el DPD | Pendiente | | Dirección |
| Fases 1–7 (instalación) | Pendiente | | TIC |
| Fase 8 (configuración) y Fase 9 (acceso desde aulas) | Pendiente | | TIC |
| Prueba de carga y piloto | Pendiente | | TIC + docentes |
| Prueba de euskera | Pendiente | | Dpto. de euskera |
| Apertura por grupos | Pendiente | | Dirección |

## Decisiones tomadas

| # | Decisión | Motivo | Fecha |
|---|---|---|---|
| D1 | Ubuntu Server 24.04 LTS en equipo dedicado, sin virtualización | No existe IA «sin sistema operativo»; un Linux sin escritorio es lo más cercano y lo mejor documentado | 2026-12-03 |
| D2 | Ollama + Open WebUI (opción A); vLLM solo si la prueba de carga falla | Sencillez de gestión; Open WebUI habla con ambos | 2026-12-03 |
| D3 | Ollama y Open WebUI solo en 127.0.0.1; Caddy en 443 | Una sola puerta de entrada cifrada | 2026-12-03 |
| D4 | Administrador inicial por variables de entorno | Nadie puede registrarse antes y hacerse administrador | 2026-12-03 |
| D5 | Hermes Agent fuera del servidor del alumnado, por túnel SSH | Ejecuta comandos y comparte memoria: riesgo con menores | 2026-12-03 |
| D6 | Sesiones de 8 h (`JWT_EXPIRES_IN`) y cookies seguras | Los PC de aula son compartidos; por defecto la sesión dura 4 semanas | 2026-12-04 |
| D7 | API activada en el servidor pero solo por grupo (permiso desactivado por defecto) | Ciclos de informática necesitan programar contra el modelo; el resto no | 2026-12-04 |
| D8 | Repositorio público como fuente única: manual, PDF y ficheros de configuración | Los comandos del manual descargan ficheros revisados, sin copiar y pegar bloques largos | 2026-12-04 |
| D9 | Secretos (`.env`) nunca en el repositorio; solo `env.example` | El repositorio es público | 2026-12-04 |

## Riesgos abiertos

| Riesgo | Mitigación | Estado |
|---|---|---|
| Rendimiento insuficiente con grupos completos | Prueba de carga (Fase 11) antes de abrir; modelo 9B para alumnado | Abierto |
| Calidad del euskera | Prueba ciega Qwen frente a Latxa/Kimu | Abierto |
| Sesión abierta en PC compartido | Sesiones de 8 h + norma de cerrar sesión + perfil de navegador efímero | Mitigado en diseño |
| Saturación por uso de API en clase de programación | API solo para grupos concretos; ventanas horarias; vigilar `ollama ps` | Abierto |
| Licencia de marca de Open WebUI (>50 usuarios) | Mantener visible la marca Open WebUI | Mitigado |
| Modelo elegido con un dato de hardware supuesto (error de memoria al cargar) | VRAM medida con `nvidia-smi` y variable `MODELO` (7.1) | Mitigado en diseño |
| Disco lleno por modelos de prueba o duplicados | Carpeta de modelos fijada antes de descargar; `ollama rm`; revisión mensual | Mitigado en diseño |
| Preguntas enviadas por error a modelos en la nube de Ollama | `OLLAMA_NO_CLOUD=1`; nunca `ollama signin`; `harrobia` avisa si hay modelos `:cloud` | Mitigado |
| GPU de generación antigua sin soporte | Driver 570 o posterior para arquitecturas 5.0–6.2 | Mitigado en diseño |

---

## Registro

<!-- Plantilla de entrada:
### AAAA-MM-DD · Título corto
**Qué:** …
**Por qué:** …
**Resultado / comprobación:** …
**Pendiente:** …
-->

### 2026-12-03 · Guía de despliegue v2.0
**Qué:** Se redacta la guía v2.0 (documento Word) con la pila Ubuntu + Ollama + Qwen + Open WebUI + Caddy y Hermes opcional.
**Por qué:** Sustituir la v1.0, que creaba el administrador a mano, no fijaba versiones ni cifraba el acceso.
**Resultado:** Documento `HarrobIA_Guia_despliegue_v2.docx`.

### 2026-12-04 · Auditoría de la v2.0
**Qué:** Revisión completa del documento contra la documentación oficial y el código fuente de Open WebUI v0.13.5.
**Comprobado en fuentes oficiales este día:**
- Open WebUI última estable: **v0.13.5** (25/11/2026). La v2.0 fijaba v0.13.0.
- Ollama última: v0.40.21 (04/12/2026). Hermes Agent: v0.23.6 (02/12/2026); el script `scripts/install.sh` sigue en su sitio.
- Tamaños en la biblioteca de Ollama: qwen3.5:4b 3,3 GB · qwen3.5:9b 6,6 GB · qwen3.8:27b 18 GB · qwen3.6:35b-a3b 23 GB · bge-m3 1,2 GB.
- Código de Open WebUI v0.13.5: `HOST`/`PORT` se respetan en `start.sh`; `ENABLE_ADMIN_CHAT_ACCESS` y `ENABLE_ADMIN_EXPORT` valen `True` por defecto (hay que ponerlas a `false`); la imagen ya trae telemetría desactivada; `ENABLE_API_KEYS` vale `False` por defecto; `JWT_EXPIRES_IN` vale `4w`; existe `ENABLE_MFA`; la API compatible con OpenAI está en `/api/chat/completions` y `/api/models`.
**Hallazgos y correcciones:**
1. Faltaba toda la parte de **acceso desde los equipos del alumnado**: distribución del certificado raíz (GPO, Linux, Chromebook, móviles), acceso directo, PC compartidos y cierre de sesión. → Nueva Fase 9.
2. Sesión de 4 semanas por defecto en PC compartidos. → `JWT_EXPIRES_IN=8h` y cookies seguras.
3. No se contemplaba **programar contra la IA** (ciclos de informática). → API por grupos con claves personales, ejemplos en Python/curl y nota sobre el certificado en Python (`SSL_CERT_FILE`).
4. La sección «Prompt maestro» no aportaba al lector. → Su contenido pasa a esta bitácora.
5. Versión de Open WebUI desactualizada. → v0.13.5.
6. Falta de lista previa de datos a reunir. → Nuevo capítulo «Antes de empezar».
7. Los bloques largos (compose, Caddyfile, scripts) se copiaban a mano. → Se descargan del repositorio con `curl`.
8. Copia de seguridad sin comprobación del archivo ni copia externa automatizable. → `tar -tzf` y `NAS_DEST` opcional.
9. Sin recomendación de compra de GPU. → Tabla orientativa en el capítulo de hardware.
10. MFA no mencionado para cuentas de administración. → Añadido.
**Resultado:** Manual v3.0.

### 2026-12-04 · Plataforma web y repositorio
**Qué:** Se crea en `github.com/igorhermoso1/Harrob-IA` la plataforma web del manual (HTML/CSS con la identidad de harrobia.net: azul #003F7A, azul claro #A1C9E1, rojo del logotipo #D73738, tipografías Merriweather y Merriweather Sans), el PDF descargable, los ficheros de configuración del servidor y de los clientes, y esta bitácora.
**Resultado / comprobación:** PDF generado desde la propia web; enlaces y descargas revisados en local.
**Pendiente:** ~~Activar GitHub Pages~~ (hecho, ver entrada siguiente).

### 2026-12-04 · Publicación en GitHub Pages
**Qué:** Se activa GitHub Pages (rama `main`, carpeta raíz).
**Resultado / comprobación:** https://igorhermoso1.github.io/Harrob-IA/ responde 200; PDF, hoja de estilos, logotipos y script cargan correctamente; sin errores en la consola del navegador.
**Pendiente:** Confirmar el hardware real y empezar la Fase 1.

### 2026-12-04 · Revisión de estilo de la web y del PDF
**Qué:** Se retira el botón «Repositorio» de la cabecera. Se reescriben en registro técnico neutro los párrafos con tono coloquial (presentación del manual, leyenda de avisos, alternativas, Fase 9, API, euskera, Hermes).
**Resultado / comprobación:** PDF regenerado desde la web.

### 2026-12-04 · Barras de desplazamiento con la identidad del centro
**Qué:** Barras de desplazamiento en rojo corporativo; el tirador es el cubo rojo del logotipo, girado unos grados.
**Resultado / comprobación:** Revisado en Chromium (página e índice lateral). Chrome, Edge y Safari muestran el cubo; Firefox solo admite colores y muestra el tirador rojo liso. No afecta al PDF.

### 2026-12-04 · Asistente de la guía
**Qué:** Asistente integrado en la web: el cubo de Harrobia es la mascota (abajo a la derecha) y abre una ventana de chat con los colores del centro. Busca en todo el texto del manual (por apartados, con sinónimos y raíces en castellano), reconoce los síntomas de la tabla de problemas frecuentes, guarda el avance por fases en el navegador y propone el siguiente paso con su comprobación. Cuando el manual no cubre una pregunta, ofrece búsquedas en la documentación oficial de Ollama y Open WebUI.
**Animación:** hoja de sprites `assets/img/asistente-sprite.webp` (versión normal; la pixel art se descarta por tamaño de detalle a 76 px). Fila 1 reposo (giro), fila 2 pensando (rojo → azul, ida y vuelta), fila 3 hablando (ondas) mientras aparece la respuesta.
**Comandos (5):** `/help` palabras clave · `/igor` contacto (ihermoso@harrobia.net) · `/progreso` en qué punto estoy · `/problema` problemas frecuentes · `/buscar` búsqueda directa en el manual.
**Por qué:** Guiar a quien despliega sin salir de la página. Funciona sin servidor ni modelo (GitHub Pages es estático); no envía nada fuera del navegador.
**Resultado / comprobación:** `herramientas/pruebas-asistente.js`: 76/76 preguntas de prueba correctas. Estados de la mascota verificados; sin errores en consola; móvil a 390 px sin desbordes; texto del usuario tratado siempre como texto (sin inyección de HTML). Se corrige en el manual el valor de `OLLAMA_CONTEXT_LENGTH` en la tabla (16384).
**Limitaciones:** No redacta respuestas nuevas: muestra los fragmentos del manual. Algunas preguntas muy cortas («contexto a 16k») priorizan otro apartado y el correcto aparece como sugerencia.
**Pendiente:** Valorar conectarlo a la API de HarrobIA cuando el servidor esté en marcha.

### 2026-12-04 · Auditoría de la instalación, nombre Harrob-IA y manual v3.1
**Qué:** Revisión de todos los pasos de instalación y de los ficheros del servidor contra la documentación oficial. Nombre del servicio: **Harrob-IA**.
**Hallazgos y correcciones:**
1. Driver NVIDIA: la documentación de Ubuntu Server indica `sudo ubuntu-drivers install --gpgpu` y, aparte, `nvidia-utils-NNN-server`; sin ese paquete no hay `nvidia-smi` y la comprobación de la Fase 2 fallaría. → Corregido en el manual y en la tabla de problemas.
2. Personalización: `WEBUI_NAME` pasa a «Harrob-IA» (Open WebUI muestra «Harrob-IA (Open WebUI)», conforme a la licencia). Nuevo modelo `harrob-ia` en Ollama con la instrucción del centro (7.3), base del modelo de la interfaz, con el cubo como imagen de perfil (`assets/img/harrob-ia-avatar.png`). Tabla de qué se puede y qué no se puede personalizar (8.6): el logotipo de Open WebUI no se toca.
3. Terminal: nuevo comando `servidor/harrobia` (`/usr/local/bin/harrobia`): logotipo del centro en caracteres de color de 24 bits, estado de Ollama, Open WebUI, Caddy, GPU, disco y modelos; `harrobia chat` para conversar con el modelo. El logotipo aparece al entrar por SSH (MOTD). Sin color en la consola física o con `NO_COLOR` (11.5).
4. Colores del documento: contraste WCAG revisado. Todo cumple AA salvo el azul claro sobre el degradado de la portada (3,8:1) → tono #d4e6f2 (5,2:1).
5. Resto de pasos (SSH, Ollama, Docker, compose, Caddy, UFW, copias, prueba de carga) sin cambios: coherentes con la documentación ya contrastada.
**Web:** barra de progreso de lectura, portada con olas animadas, cubos flotantes con paralaje y foco que sigue al ratón, título con brillo, bloques que aparecen al desplazar, números de capítulo con giro. Todo se desactiva con «reducir movimiento» y no afecta al PDF.
**Resultado / comprobación:** Asistente 80/80; sin errores en consola; móvil sin desbordes; `bash -n` y salida del logotipo revisadas; PDF v3.1 regenerado (31 páginas) y revisado.
**Pendiente:** Probar `harrobia` y el MOTD en el servidor real; confirmar el número del paquete `nvidia-utils` con la GPU definitiva.

### 2026-12-04 · Lecciones de otra instalación y manual v3.2
**Qué:** Análisis de los apartados de instalación (0 a 6, problemas, incidencias y mantenimiento) de otro manual de IA local con Ollama, Qwen y Hermes en un portátil con Windows y GPU de 6 GB. Es otro proyecto: no se adopta su arquitectura; solo se trasladan los tropiezos que también pueden ocurrir aquí. La parte de Unity no aplica.
**Incidencias de aquel proyecto y su traslado a Harrob-IA:**
| Allí pasó | Riesgo aquí | Cambio |
|---|---|---|
| Manual pensado para 24 GB en un equipo de 6 GB: error de memoria con qwen3.8:27b | Comprar o recibir un equipo distinto del previsto | Modelo elegido con la VRAM medida; variable `MODELO` en todos los comandos (7.1, 7.3, 14, 17.2); fila de 6 GB en la tabla 2.2 |
| GTX 1060 necesitó driver ≥ 570 | Reutilizar una tarjeta antigua del centro | Aviso en el capítulo 5 y fila en problemas (verificado en docs.ollama.com/gpu) |
| Modelo duplicado de 16,5 GB al cambiar la carpeta de modelos | Mover los modelos a otro disco después de descargar | Aviso en 6.2 y comandos para moverlos sin borrar las claves de `.ollama` |
| Modelos de prueba acumulados | Pruebas del equipo TIC con otros modelos | Aviso en 7.1 y tarea mensual `ollama list` / `ollama rm` |
| Opción de modelos en la nube en Ollama | Preguntas del alumnado fuera del centro | `OLLAMA_NO_CLOUD=1` en `ollama-harrobia.conf`, comprobación en el registro y aviso en `harrobia` (verificado en docs.ollama.com/faq) |
| Hermes «olvidaba» el encargo sin `model.context_length` | Mismo fallo en el Hermes del equipo TIC | 17.3: contexto declarado, `delegation.max_concurrent_children 1`, `checkpoints`, herramientas sobrantes desactivadas, `HERMES_API_TIMEOUT`, prueba de la cadena |
| Hermes como administrador (`client_elevated`) | Instalar con `sudo` o PowerShell elevada | Nota en 17.3, incluida la instalación nativa en Windows |
| Caracteres raros en scripts de PowerShell | `instalar-certificado.ps1` en Windows PowerShell 5.1 | Scripts `.ps1` en UTF-8 con BOM |
| Reparto CPU/GPU al no caber el contexto | Paralelismo alto con 16k | Ya cubierto: `ollama ps` al 100 % GPU (7.1 y 14) |
**Además:** nuevo apartado 3.3 «Errores previstos» que resume los riesgos y remite a cada fase; el asistente de la web lo omite como respuesta y contesta con el apartado detallado (`data-resumen`).
**Resultado / comprobación:** Asistente 86/86; sin errores en consola; `bash -n` del comando `harrobia` y análisis sin errores del `.ps1`; PDF v3.2 regenerado (33 páginas) y revisado.
**Pendiente:** Medir la VRAM del servidor real y fijar `MODELO`; comprobar `OLLAMA_NO_CLOUD` en el registro de Ollama tras la instalación.

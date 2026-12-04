// Harrob-IA · asistente de la guía.
// Funciona íntegramente en el navegador: lee el manual de esta misma página, busca con BM25,
// resuelve problemas con la tabla del capítulo 19 y guarda el progreso en localStorage.
// shortcut: sin modelo de lenguaje (GitHub Pages es estático y una clave de API quedaría pública);
// cuando el servidor Harrob-IA esté en marcha, este asistente podría consultarlo por su API.
(function () {
  'use strict';

  var CONTACTO = 'ihermoso@harrobia.net';
  var CLAVE_PROGRESO = 'harrobia-progreso';
  var UMBRAL = 2.2; // puntuación BM25 mínima para dar una respuesta (calibrada con herramientas/pruebas-asistente.js)
  var REFERENCIA = ['uso', 'c19', 'c20', 'c21', 'c22', 'anexos']; // material de consulta: no se usa como respuesta
  var FASES = ['c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'c12', 'c13', 'c14'];

  function norm(s) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function raiz(t) {
    if (/[_0-9]/.test(t)) return t; // variables y versiones se buscan tal cual
    if (t.length > 4 && /[lnrdzj]es$/.test(t)) t = t.slice(0, -2);
    else if (t.length > 3 && t.slice(-1) === 's') t = t.slice(0, -1);
    return t.length > 6 ? t.slice(0, 6) : t;
  }
  var VACIAS = new Set(('a al algo algun alguna como con cual cuando de del desde donde el ella en entre es esa ese eso esta este esto estoy hay ' +
    'la las le lo los me mi mis muy nos o os para pero por porque que se ser si sin sobre son su sus te tu un una uno unos y ya yo ' +
    'hacer hago hace puedo puede quiero tengo tiene tienen necesito debo deberia seria hay vale bien mas menos todo toda ' +
    'favor dime explica explicame quisiera saber sabes ahora aqui esto esos estas estos cosa quien cuanto cuanta cuantos cuantas').split(' '));
  function tokens(s) {
    var lista = [];
    norm(s).split(/[^a-z0-9_]+/).forEach(function (t) {
      if (t.length < 2 || VACIAS.has(t)) return;
      lista.push(raiz(t));
      var alfa = t.match(/^([a-z]{3,})\d/); // «qwen3» también cuenta como «qwen»
      if (alfa) lista.push(raiz(alfa[1]));
    });
    return lista;
  }

  // Sinónimos: palabras que la gente usa → términos que usa el manual
  var SINONIMOS = {
    'gpu': 'tarjeta grafica nvidia vram', 'tarjeta': 'gpu vram', 'grafica': 'gpu vram', 'vram': 'gpu memoria cabe tarjeta',
    'contexto': 'ollama_context_length num_ctx', 'aceptable': 'valoracion fluida insuficiente carga', 'ip': 'red instalacion',
    'compro': 'comprar hardware tarjeta rango', 'descargar': 'pull ollama', 'gpo': 'directiva dominio windows',
    'lento': 'rendimiento carga paralelo tokens', 'lenta': 'rendimiento carga paralelo', 'tarda': 'lentas rendimiento keep_alive',
    'rapido': 'rendimiento carga', 'rendimiento': 'carga paralelo', 'usuarios': 'simultaneas paralelo cuentas',
    'password': 'contrasena', 'contrasena': 'password admin', 'clave': 'ssh api contrasena',
    'candado': 'certificado https caddy', 'ssl': 'certificado https caddy tls', 'https': 'caddy certificado',
    'certificado': 'raiz caddy https', 'navegador': 'certificado aula', 'aviso': 'certificado',
    'programar': 'api python clave', 'python': 'api ssl_cert_file', 'codigo': 'api continue', 'api': 'clave python curl',
    'backup': 'copia seguridad restaurar', 'respaldo': 'copia seguridad', 'restaurar': 'copia', 'copia': 'backup restaurar',
    'vasco': 'euskera latxa', 'euskera': 'latxa kimu', 'firewall': 'ufw cortafuegos puertos', 'cortafuegos': 'ufw puertos', 'puerto': 'ufw cortafuegos',
    'alumno': 'cuentas grupos alumnado', 'alumnos': 'cuentas grupos alumnado', 'profesor': 'profesorado grupos',
    'documento': 'rag conocimiento embeddings', 'pdf': 'rag documentos', 'rag': 'documentos embeddings bge',
    'qwen': 'modelo', 'llm': 'modelo qwen', 'ia': 'modelo qwen', 'comprar': 'hardware tarjeta rango', 'precio': 'hardware tarjeta rango',
    'privacidad': 'rgpd datos dpd', 'ley': 'rgpd reglamento', 'legal': 'rgpd reglamento dpd', 'familias': 'rgpd informar',
    'actualizar': 'mantenimiento version', 'version': 'actualizar owui_version', 'contenedor': 'docker compose',
    'agente': 'hermes', 'sesion': 'jwt compartidos cerrar', 'compartido': 'sesion jwt', 'driver': 'nvidia ubuntu-drivers',
    'instalar': 'instalacion', 'ubuntu': 'servidor instalacion', 'web': 'open webui navegador', 'chat': 'open webui',
    'administrador': 'admin cuenta', 'admin': 'administrador', 'registro': 'signup cuentas', 'logs': 'registros journalctl'
  };
  var EXPANSION = {};
  Object.keys(SINONIMOS).forEach(function (k) { EXPANSION[raiz(norm(k))] = tokens(SINONIMOS[k]); });

  // ---------------- Índice del manual ----------------
  var trozos = [];
  var problemas = [];
  var df = {};
  var largoMedio = 0;

  function textoDe(n) {
    if (n.tagName === 'PRE') return n.querySelector('code').textContent;
    var c = n.cloneNode(true);
    c.querySelectorAll('.copiar').forEach(function (b) { b.remove(); });
    return c.textContent;
  }
  function tituloCapitulo(sec) {
    var h2 = sec.querySelector('h2');
    var num = h2.querySelector('.num');
    return { num: num ? num.textContent : '', titulo: h2.textContent.replace(num ? num.textContent : '', '').trim() };
  }

  function indexar() {
    document.querySelectorAll('main section[id]').forEach(function (sec) {
      if (REFERENCIA.indexOf(sec.id) >= 0) return;
      var cap = tituloCapitulo(sec);
      var actual = { sec: sec.id, cap: cap, titulo: cap.titulo, ancla: sec.id, nodos: [] };
      var n = 0;
      Array.prototype.forEach.call(sec.children, function (h) {
        if (h.tagName === 'H2') return;
        if (h.tagName === 'H3' || h.tagName === 'H4') {
          if (actual.nodos.length && !actual.omitir) trozos.push(actual);
          if (!h.id) h.id = sec.id + '-' + (++n);
          // data-resumen: tabla que remite a otros apartados; se responde con el apartado, no con el resumen
          actual = { sec: sec.id, cap: cap, titulo: h.textContent.trim(), ancla: h.id, nodos: [], omitir: h.hasAttribute('data-resumen') };
        } else {
          actual.nodos.push(h);
        }
      });
      if (actual.nodos.length && !actual.omitir) trozos.push(actual);
    });

    var total = 0;
    trozos.forEach(function (t, i) {
      t.i = i;
      t.texto = t.nodos.map(textoDe).join(' ');
      var tf = {};
      var suma = function (lista, peso) { lista.forEach(function (k) { tf[k] = (tf[k] || 0) + peso; }); };
      suma(tokens(t.titulo), 3);
      suma(tokens(t.cap.titulo), 1);
      suma(tokens(t.texto), 1);
      // El término que define una tabla (primera columna) pesa como un título
      t.nodos.forEach(function (n) {
        if (n.tagName === 'TABLE') n.querySelectorAll('tbody td:first-child').forEach(function (td) { suma(tokens(td.textContent), 2); });
      });
      t.tf = tf;
      t.largo = Object.keys(tf).reduce(function (a, k) { return a + tf[k]; }, 0);
      total += t.largo;
      Object.keys(tf).forEach(function (k) { df[k] = (df[k] || 0) + 1; });
    });
    largoMedio = total / trozos.length;

    var c19 = document.getElementById('c19');
    if (c19) c19.querySelectorAll('tbody tr').forEach(function (tr) {
      var td = tr.querySelectorAll('td');
      problemas.push({
        sintoma: td[0].textContent.trim(), causa: td[1].textContent.trim(), solucion: td[2],
        claves: tokens(td[0].textContent), extra: tokens(td[1].textContent)
      });
    });
  }

  function puntuar(consulta) {
    var base = tokens(consulta);
    var pesos = {};
    base.forEach(function (k) {
      pesos[k] = Math.max(pesos[k] || 0, 1);
      (EXPANSION[k] || []).forEach(function (s) { pesos[s] = Math.max(pesos[s] || 0, 0.5); });
    });
    var N = trozos.length;
    return trozos.map(function (t) {
      var p = 0;
      Object.keys(pesos).forEach(function (k) {
        var f = t.tf[k];
        if (!f) return;
        var idf = Math.log(1 + (N - df[k] + 0.5) / (df[k] + 0.5));
        p += pesos[k] * idf * (f * 2.2) / (f + 1.2 * (0.5 + 0.5 * t.largo / largoMedio));
      });
      if (t.ancla === t.sec) p *= 1.2; // a igualdad, mejor la introducción del capítulo que un subapartado
      return { t: t, p: p };
    }).sort(function (a, b) { return b.p - a.p; });
  }

  function buscarProblema(consulta) {
    var q = new Set(tokens(consulta));
    var mejor = null;
    problemas.forEach(function (pr) {
      var acierto = pr.claves.filter(function (k) { return q.has(k); }).length;
      var p = acierto / Math.max(2, pr.claves.length) * 2 + pr.extra.filter(function (k) { return q.has(k); }).length * 0.3;
      if (acierto >= 2 || (acierto === 1 && pr.claves.length <= 3)) {
        if (!mejor || p > mejor.p) mejor = { pr: pr, p: p, pleno: acierto >= 2 && acierto / pr.claves.length >= 0.75 };
      }
    });
    return mejor && mejor.p >= 0.8 ? mejor : null;
  }

  // ---------------- Progreso ----------------
  function leerProgreso() {
    try { return JSON.parse(localStorage.getItem(CLAVE_PROGRESO)) || []; } catch (e) { return []; }
  }
  function guardarProgreso(lista) {
    try { localStorage.setItem(CLAVE_PROGRESO, JSON.stringify(lista)); } catch (e) { /* modo privado: el progreso no se guarda */ }
  }
  function faseInfo(id) {
    var sec = document.getElementById(id);
    var cap = tituloCapitulo(sec);
    var comp = sec.querySelector('.comprobacion');
    return { id: id, num: cap.num, titulo: cap.titulo, comprobacion: comp ? textoDe(comp).replace(/^Comprobación\s*/, '') : '' };
  }

  // ---------------- Decidir la respuesta ----------------
  var COMANDOS = ['/help', '/igor', '/progreso', '/problema', '/buscar'];
  var COMO = /\b(como|comando|comandos|instal|configur|ejecut|pasos|paso|hago|pongo|activ|cre[oa])/;

  function responder(entrada) {
    var texto = entrada.replace(/<[^>]*>/g, ' ').trim();
    var n = norm(texto);
    if (!texto) return { tipo: 'vacio' };

    if (texto[0] === '/') {
      var partes = texto.split(/\s+/);
      var cmd = partes[0].toLowerCase();
      var resto = partes.slice(1).join(' ');
      if (cmd === '/help' || cmd === '/ayuda') return { tipo: 'help' };
      if (cmd === '/igor') return { tipo: 'igor' };
      if (cmd === '/progreso') return { tipo: 'progreso' };
      if (cmd === '/problema') return { tipo: 'problema-lista' };
      if (cmd === '/buscar') return resto ? { tipo: 'buscar', q: resto, res: puntuar(resto).filter(function (r) { return r.p > 0; }).slice(0, 5) } : { tipo: 'buscar-uso' };
      return { tipo: 'comando-desconocido', cmd: cmd };
    }

    if (/^(hola|kaixo|buenas|buenos dias|buenas tardes|egun on|hey|hi)\b/.test(n) && tokens(texto).length <= 2) return { tipo: 'saludo' };
    if (/\b(gracias|eskerrik|mila esker|genial|perfecto)\b/.test(n) && tokens(texto).length <= 3) return { tipo: 'gracias' };
    if (/\b(quien eres|que eres|que puedes hacer|para que sirves|como funcionas)\b/.test(n)) return { tipo: 'quien' };
    if (/\b(en que (punto|fase|paso) (estoy|voy|me encuentro)|por donde (voy|sigo|empiezo|empezar|comienzo)|siguiente paso|que me falta|que hago ahora|como empiezo|mi progreso)\b/.test(n)) return { tipo: 'progreso' };
    if (/\b(descargar|bajar).*(pdf|guia|manual)|\b(pdf|guia) en pdf\b/.test(n)) return { tipo: 'pdf' };
    var web = n.match(/\bbusca(?:r)? en (?:la )?(?:web|internet|google)\s*(.*)$/);
    if (web) return { tipo: 'web', q: web[1] || texto };
    if (/\b(contacto|correo|email|responsable|igor)\b/.test(n)) return { tipo: 'igor' };

    var m = buscarProblema(texto);
    var pr = m && m.pr;
    var res = puntuar(texto);
    var top = res[0];
    var esProblema = /\b(problema|error|falla|fallo|no funciona|no va|no carga|no arranca|no aparece|no responde|aviso|lento|lenta|tarda)\b/.test(n);
    if (pr && (m.pleno || esProblema)) return { tipo: 'sintoma', pr: pr };
    var concretas = tokens(texto.replace(/problemas?|errore?s?|fallos?|falla|raro|extraño|extrano|grave|ayuda|funciona|tengo/gi, ''));
    if (esProblema && concretas.length <= 1) return { tipo: 'problema-lista', q: texto };
    if (!top || top.p < UMBRAL) {
      if (esProblema) return { tipo: 'problema-lista', q: texto };
      return { tipo: 'sin-resultado', q: texto, cerca: res.filter(function (r) { return r.p > 0; }).slice(0, 3) };
    }
    var otros = res.slice(1).filter(function (r) { return r.t.ancla !== top.t.ancla && r.p >= UMBRAL * 0.6; }).slice(0, 2);
    return { tipo: 'seccion', t: top.t, q: texto, como: COMO.test(n), otros: otros };
  }

  // ---------------- Interfaz ----------------
  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'texto') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h) e.appendChild(typeof h === 'string' ? document.createTextNode(h) : h); });
    return e;
  }

  var raizUI, panel, registro, entrada, lanzador;
  var ocupado = false;

  function estado(s) { raizUI.setAttribute('data-estado', s); }

  function construir() {
    lanzador = el('button', { type: 'button', class: 'asis-lanzador', 'aria-label': 'Abrir el asistente de la guía', 'aria-expanded': 'false', 'aria-controls': 'asis-panel', onclick: alternar }, [
      el('span', { class: 'asis-cubo', 'aria-hidden': 'true' })
    ]);
    registro = el('div', { class: 'asis-registro', role: 'log', 'aria-live': 'polite' });
    entrada = el('input', { type: 'text', class: 'asis-entrada', placeholder: 'Escribe tu duda o /help', 'aria-label': 'Pregunta para el asistente', maxlength: '300', autocomplete: 'off' });
    var form = el('form', { class: 'asis-form', onsubmit: function (e) { e.preventDefault(); enviar(entrada.value); } }, [
      entrada, el('button', { type: 'submit', class: 'asis-enviar', 'aria-label': 'Enviar' }, ['➤'])
    ]);
    panel = el('section', { id: 'asis-panel', class: 'asis-panel', role: 'dialog', 'aria-label': 'Asistente de la guía Harrob-IA', hidden: '' }, [
      el('header', { class: 'asis-cabecera' }, [
        el('span', { class: 'asis-cubo asis-cubo-cab', 'aria-hidden': 'true' }),
        el('div', {}, [el('strong', { texto: 'Asistente Harrob-IA' }), el('span', { class: 'asis-sub', texto: 'Guía de despliegue paso a paso' })]),
        el('button', { type: 'button', class: 'asis-icono', title: 'Nueva conversación', 'aria-label': 'Nueva conversación', onclick: reiniciar }, ['↺']),
        el('button', { type: 'button', class: 'asis-icono', title: 'Cerrar', 'aria-label': 'Cerrar el asistente', onclick: alternar }, ['✕'])
      ]),
      registro, form
    ]);
    raizUI = el('div', { class: 'asistente', 'data-estado': 'reposo' }, [panel, lanzador]);
    document.body.appendChild(raizUI);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) alternar(); });
  }

  function alternar() {
    var abrir = panel.hidden;
    panel.hidden = !abrir;
    lanzador.setAttribute('aria-expanded', String(abrir));
    raizUI.classList.toggle('abierto', abrir);
    if (abrir) {
      if (!registro.childNodes.length) bienvenida();
      entrada.focus();
    } else {
      lanzador.focus();
    }
  }

  function reiniciar() { registro.textContent = ''; bienvenida(); entrada.focus(); }

  function burbuja(clase, hijos) {
    var b = el('div', { class: 'asis-msg ' + clase }, hijos);
    registro.appendChild(b);
    registro.scrollTop = registro.scrollHeight;
    return b;
  }

  function chips(lista) {
    return el('div', { class: 'asis-chips' }, lista.map(function (c) {
      return el('button', { type: 'button', class: 'asis-chip', onclick: c.accion || function () { enviar(c.q || c.t); } }, [c.t]);
    }));
  }

  function bienvenida() {
    var hechas = leerProgreso().length;
    hablar([
      el('p', { texto: 'Kaixo! Soy el asistente de la guía Harrob-IA. Puedo localizar cualquier paso del manual, ayudarte a resolver problemas y llevar la cuenta de las fases que vas completando.' }),
      hechas ? el('p', { texto: 'Llevas ' + hechas + ' de ' + FASES.length + ' fases marcadas como hechas.' }) : null,
      chips([{ t: hechas ? '¿Por dónde sigo?' : '¿Por dónde empiezo?', q: '/progreso' }, { t: 'Tengo un problema', q: '/problema' }, { t: 'Comandos', q: '/help' }])
    ], true);
  }

  var cola = []; // preguntas escritas mientras el cubo aún habla: se responden en orden al terminar
  function enviar(texto) {
    texto = (texto || '').trim();
    if (!texto) return;
    entrada.value = '';
    if (ocupado) { cola.push(texto); return; }
    burbuja('asis-usuario', [el('p', { texto: texto })]);
    var r = responder(texto);
    ocupado = true;
    estado('pensando');
    setTimeout(function () { hablar(renderizar(r)); }, 650 + Math.min(900, texto.length * 12));
  }

  // Muestra la respuesta pieza a pieza mientras el cubo «habla»
  function hablar(piezas, inmediato) {
    piezas = piezas.filter(Boolean);
    var b = burbuja('asis-bot', []);
    ocupado = true;
    estado('hablando');
    var i = 0;
    (function siguiente() {
      if (i >= piezas.length) {
        setTimeout(function () {
          estado('reposo');
          ocupado = false;
          if (cola.length) enviar(cola.shift());
        }, 450);
        return;
      }
      b.appendChild(piezas[i++]);
      // Mantiene visible el principio de la respuesta aunque sea larga
      registro.scrollTop = Math.min(b.offsetTop - 12, registro.scrollHeight);
      setTimeout(siguiente, inmediato ? 120 : 260);
    })();
  }

  function irA(ancla) {
    var destino = document.getElementById(ancla);
    if (!destino) return;
    if (window.matchMedia('(max-width: 700px)').matches) alternar();
    destino.scrollIntoView({ behavior: 'smooth', block: 'start' });
    destino.classList.add('asis-resaltado');
    setTimeout(function () { destino.classList.remove('asis-resaltado'); }, 2600);
  }

  function enlaceSeccion(t) {
    return el('button', { type: 'button', class: 'asis-enlace', onclick: function () { irA(t.ancla); } }, ['Ir a la sección ›']);
  }

  function etiqueta(t) {
    return (t.cap.num ? 'Cap. ' + t.cap.num + ' · ' : '') + (t.titulo === t.cap.titulo ? t.titulo : t.cap.titulo + ' › ' + t.titulo);
  }

  function frases(t, q) {
    var claves = new Set(tokens(q));
    var lista = [];
    t.nodos.forEach(function (n) {
      if (n.tagName === 'PRE' || n.classList.contains('aviso-caja')) return;
      var partes = n.tagName === 'UL' || n.tagName === 'OL' ? Array.prototype.map.call(n.children, textoDe) : [textoDe(n)];
      partes.forEach(function (p) {
        p.replace(/\s+/g, ' ').split(/(?<=[.:;])\s+(?=[A-ZÁÉÍÓÚ¿«])/).forEach(function (f) {
          if (f.trim().length > 2) lista.push({ f: f.trim(), p: tokens(f).filter(function (k) { return claves.has(k); }).length });
        });
      });
    });
    var buenas = lista.map(function (x, i) { x.i = i; return x; }).filter(function (x) { return x.p > 0; })
      .sort(function (a, b) { return b.p - a.p; }).slice(0, 3).sort(function (a, b) { return a.i - b.i; });
    if (!buenas.length) buenas = lista.slice(0, 2);
    var texto = buenas.map(function (x) { return x.f; }).join(' ');
    return texto.length > 520 ? texto.slice(0, 500).replace(/\s\S*$/, '') + '…' : texto;
  }

  function bloqueCodigo(pre) {
    var c = pre.cloneNode(true);
    c.querySelectorAll('.copiar').forEach(function (b) { b.remove(); });
    c.classList.add('asis-pre');
    var b = el('button', { type: 'button', class: 'copiar', texto: 'Copiar' });
    b.addEventListener('click', function () {
      navigator.clipboard.writeText(c.querySelector('code').innerText).then(function () { b.textContent = 'Copiado'; });
    });
    c.appendChild(b);
    return c;
  }

  function caja(t, clase, rotulo) {
    var n = t.nodos.filter(function (x) { return x.classList && x.classList.contains(clase); })[0];
    if (!n) return null;
    return el('p', { class: 'asis-caja asis-' + clase }, [el('strong', { texto: rotulo + ' ' }), textoDe(n).replace(/^\S+\s*/, '')]);
  }

  function botonFase(sec) {
    if (FASES.indexOf(sec) < 0) return null;
    var hechas = leerProgreso();
    var info = faseInfo(sec);
    if (hechas.indexOf(sec) >= 0) return el('p', { class: 'asis-nota', texto: '✔ Ya tienes marcada esta fase (' + info.titulo + ').' });
    return el('button', { type: 'button', class: 'asis-chip asis-chip-ok', onclick: function () { marcar(sec); } }, ['Marcar «' + info.titulo + '» como hecha']);
  }

  function marcar(sec) {
    var hechas = leerProgreso();
    if (hechas.indexOf(sec) < 0) hechas.push(sec);
    guardarProgreso(hechas);
    enviar('/progreso');
  }

  function renderizar(r) {
    switch (r.tipo) {
      case 'help':
        return [
          el('p', { texto: 'Escribe tu pregunta con tus palabras («cómo instalo el driver», «la web no carga», «qué tarjeta compro») o usa uno de estos comandos:' }),
          el('ul', { class: 'asis-lista' }, [
            el('li', {}, [el('code', { texto: '/help' }), ' esta ayuda']),
            el('li', {}, [el('code', { texto: '/progreso' }), ' en qué fase estás y cuál es el siguiente paso']),
            el('li', {}, [el('code', { texto: '/problema' }), ' asistente de resolución de problemas']),
            el('li', {}, [el('code', { texto: '/buscar texto' }), ' todas las secciones del manual que tratan un tema, y búsqueda en la documentación oficial']),
            el('li', {}, [el('code', { texto: '/igor' }), ' contacto del responsable del proyecto'])
          ]),
          el('p', { class: 'asis-nota', texto: 'Palabras clave útiles: ubuntu, ssh, driver, nvidia, ollama, modelo, qwen, vram, open webui, docker, caddy, certificado, cortafuegos, cuentas, grupos, documentos, api, python, copias, restaurar, prueba de carga, piloto, rgpd, euskera, hermes, actualizar, registros.' }),
          chips([{ t: '/progreso' }, { t: '/problema' }, { t: '/buscar certificado' }])
        ];
      case 'igor':
        return [
          el('p', { texto: 'Responsable del proyecto Harrob-IA: Igor Hermoso.' }),
          el('p', {}, ['Correo: ', el('a', { href: 'mailto:' + CONTACTO, texto: CONTACTO })]),
          el('p', { class: 'asis-nota', texto: 'Al escribir, indica en qué fase estás y el resultado de la última comprobación.' })
        ];
      case 'progreso':
        return renderProgreso();
      case 'problema-lista':
        return [
          el('p', { texto: r.q ? 'No identifico el síntoma exacto. ¿Se parece a alguno de estos?' : '¿Qué está pasando? Elige el síntoma más parecido o descríbelo con tus palabras:' }),
          el('div', { class: 'asis-chips asis-chips-col' }, problemas.map(function (pr) {
            return el('button', { type: 'button', class: 'asis-chip', onclick: function () { enviar(pr.sintoma); } }, [pr.sintoma]);
          })),
          el('p', { class: 'asis-nota', texto: 'Si no aparece, describe qué ves (mensaje de error, en qué paso) o usa /buscar.' })
        ];
      case 'sintoma':
        var sol = r.pr.solucion.cloneNode(true);
        return [
          el('p', {}, [el('strong', { texto: 'Síntoma: ' }), r.pr.sintoma]),
          el('p', {}, [el('strong', { texto: 'Causa probable: ' }), r.pr.causa]),
          el('p', { class: 'asis-caja asis-comprobacion' }, [el('strong', { texto: 'Qué hacer: ' })].concat(Array.prototype.slice.call(sol.childNodes))),
          el('p', { class: 'asis-nota', texto: 'Si sigue fallando, revisa los registros (journalctl -u ollama, docker compose logs, journalctl -u caddy) y anota el error en la bitácora.' }),
          el('div', { class: 'asis-acciones' }, [
            el('button', { type: 'button', class: 'asis-enlace', onclick: function () { irA('c19'); } }, ['Tabla de problemas ›']),
            el('button', { type: 'button', class: 'asis-enlace', onclick: function () {
              var reg = trozos.filter(function (x) { return /registros/i.test(x.titulo); })[0];
              irA(reg ? reg.ancla : 'c18');
            } }, ['Registros ›'])
          ]),
          chips([{ t: 'Sigue sin funcionar', q: '/problema' }])
        ];
      case 'seccion':
        var t = r.t;
        var piezas = [
          el('p', { class: 'asis-titulo', texto: etiqueta(t) }),
          el('p', { texto: frases(t, r.q) })
        ];
        var pre = t.nodos.filter(function (x) { return x.tagName === 'PRE' && !x.classList.contains('diagrama'); })[0];
        if (pre && (r.como || FASES.indexOf(t.sec) >= 0)) piezas.push(bloqueCodigo(pre));
        piezas.push(caja(t, 'aviso', '⚠ Aviso:'));
        piezas.push(caja(t, 'comprobacion', '✔ Comprobación:'));
        var sig = trozos[t.i + 1];
        piezas.push(el('div', { class: 'asis-acciones' }, [enlaceSeccion(t)]));
        piezas.push(botonFase(t.sec));
        var sugerencias = r.otros.filter(function (o) { return !sig || o.t !== sig; })
          .map(function (o) { return { t: o.t.titulo, accion: function () { mostrarTrozo(o.t); } }; });
        if (sig && sig.sec === t.sec) sugerencias.push({ t: 'Siguiente: ' + sig.titulo, accion: function () { mostrarTrozo(sig); } });
        if (sugerencias.length) piezas.push(chips(sugerencias));
        return piezas;
      case 'buscar':
        if (!r.res.length) return [el('p', { texto: 'El manual no trata «' + r.q + '».' }), enlacesWeb(r.q)];
        return [
          el('p', { texto: 'Secciones del manual sobre «' + r.q + '»:' }),
          el('div', { class: 'asis-chips asis-chips-col' }, r.res.map(function (x) {
            return el('button', { type: 'button', class: 'asis-chip', onclick: function () { mostrarTrozo(x.t); } }, [etiqueta(x.t)]);
          })),
          enlacesWeb(r.q)
        ];
      case 'buscar-uso':
        return [el('p', {}, ['Escribe el tema después del comando, por ejemplo ', el('code', { texto: '/buscar copias de seguridad' }), '.'])];
      case 'web':
        return [el('p', { texto: 'Desde esta página no puedo navegar por internet, pero te dejo la búsqueda preparada en las fuentes oficiales que usa el manual:' }), enlacesWeb(r.q)];
      case 'pdf':
        return [el('p', {}, ['La guía completa en PDF: ', el('a', { href: 'descargas/HarrobIA_Guia_despliegue.pdf', download: '', texto: 'descargar' }), '.'])];
      case 'saludo':
        return [el('p', { texto: 'Kaixo! ¿En qué fase estás o qué necesitas resolver?' }), chips([{ t: '/progreso' }, { t: '/problema' }, { t: '/help' }])];
      case 'gracias':
        return [el('p', { texto: 'Ez horregatik. Cuando completes una fase, márcala con /progreso y te indico la siguiente.' })];
      case 'quien':
        return [
          el('p', { texto: 'Soy el asistente de esta guía. Busco en el manual la sección que responde a tu duda, te muestro los comandos y la comprobación de cada paso, te ayudo a diagnosticar problemas y guardo en este navegador las fases que vas completando.' }),
          el('p', { class: 'asis-nota', texto: 'No envío lo que escribes a ningún sitio: todo se procesa en tu navegador.' })
        ];
      case 'comando-desconocido':
        return [el('p', {}, ['No conozco el comando ', el('code', { texto: r.cmd }), '. Los disponibles son: ' + COMANDOS.join(', ') + '.'])];
      case 'sin-resultado':
        var cerca = r.cerca.map(function (x) { return { t: etiqueta(x.t), accion: function () { mostrarTrozo(x.t); } }; });
        return [
          el('p', { texto: 'No encuentro esto en la guía. Solo respondo sobre el despliegue de Harrob-IA.' }),
          cerca.length ? el('p', { class: 'asis-nota', texto: 'Quizá te sirva alguna de estas secciones:' }) : null,
          cerca.length ? chips(cerca) : null,
          enlacesWeb(r.q)
        ];
      default:
        return [el('p', { texto: 'Escribe tu pregunta o /help.' })];
    }
  }

  function mostrarTrozo(t) {
    if (ocupado) return;
    burbuja('asis-usuario', [el('p', { texto: t.titulo })]);
    ocupado = true;
    estado('pensando');
    setTimeout(function () { hablar(renderizar({ tipo: 'seccion', t: t, q: t.titulo, como: true, otros: [] })); }, 600);
  }

  function enlacesWeb(q) {
    var fuentes = [
      ['Documentación de Open WebUI', 'site:docs.openwebui.com '],
      ['Documentación de Ollama', 'site:docs.ollama.com '],
      ['Toda la web', '']
    ];
    return el('div', { class: 'asis-web' }, [el('span', { class: 'asis-nota', texto: 'Buscar fuera del manual:' })].concat(fuentes.map(function (f) {
      return el('a', { href: 'https://duckduckgo.com/?q=' + encodeURIComponent(f[1] + q), target: '_blank', rel: 'noopener noreferrer', class: 'asis-chip', texto: f[0] });
    })));
  }

  function renderProgreso() {
    var hechas = leerProgreso();
    var lista = el('ul', { class: 'asis-progreso' }, FASES.map(function (id) {
      var info = faseInfo(id);
      var cb = el('input', { type: 'checkbox', id: 'asis-f-' + id + '-' + Date.now() });
      cb.checked = hechas.indexOf(id) >= 0;
      cb.addEventListener('change', function () {
        var h = leerProgreso().filter(function (x) { return x !== id; });
        if (cb.checked) h.push(id);
        guardarProgreso(h);
      });
      return el('li', {}, [cb, el('label', { for: cb.id, texto: info.titulo })]);
    }));
    var pendiente = FASES.filter(function (id) { return hechas.indexOf(id) < 0; })[0];
    var piezas = [el('p', { texto: 'Has completado ' + hechas.length + ' de ' + FASES.length + ' fases. Marca las que tengas hechas:' }), lista];
    if (pendiente) {
      var info = faseInfo(pendiente);
      piezas.push(el('p', {}, [el('strong', { texto: 'Siguiente paso: ' }), 'capítulo ' + info.num + ', ' + info.titulo + '.']));
      if (info.comprobacion) piezas.push(el('p', { class: 'asis-caja asis-comprobacion' }, [el('strong', { texto: '✔ Sabrás que está bien cuando: ' }), info.comprobacion]));
      piezas.push(el('div', { class: 'asis-acciones' }, [
        el('button', { type: 'button', class: 'asis-enlace', onclick: function () { irA(pendiente); } }, ['Abrir el capítulo ' + info.num + ' ›'])
      ]));
      if (hechas.length === 0) piezas.push(el('p', { class: 'asis-nota', texto: 'Antes de la Fase 1, reúne los datos del capítulo 3 (IP, DNS, subredes) y pide la reunión con el DPD.' }));
    } else {
      piezas.push(el('p', { texto: 'Todas las fases están completadas. Quedan el mantenimiento periódico (capítulo 18) y la apertura progresiva por grupos.' }));
    }
    return piezas;
  }

  function iniciar() {
    indexar();
    construir();
  }

  // Acceso para las pruebas automáticas (herramientas/pruebas-asistente.js)
  window.HarrobIAAsistente = { responder: responder, puntuar: puntuar, trozos: trozos, UMBRAL: UMBRAL };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();

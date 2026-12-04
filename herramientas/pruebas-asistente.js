// Harrob-IA · pruebas del asistente. Ejecutar en la consola del navegador con la guía abierta:
//   fetch('herramientas/pruebas-asistente.js').then(r => r.text()).then(eval)
// Cada caso: [pregunta, tipo esperado, capítulo esperado (id de sección) o null]
(function () {
  var A = window.HarrobIAAsistente;
  var casos = [
    ['/help', 'help', null], ['/igor', 'igor', null], ['/progreso', 'progreso', null],
    ['/problema', 'problema-lista', null], ['/buscar copias', 'buscar', null], ['/buscar', 'buscar-uso', null],
    ['/foo', 'comando-desconocido', null],
    ['hola', 'saludo', null], ['gracias', 'gracias', null], ['quién eres', 'quien', null],
    ['en qué punto estoy', 'progreso', null], ['¿por dónde empiezo?', 'progreso', null],
    ['quiero descargar el pdf', 'pdf', null], ['busca en internet vllm', 'web', null],
    ['¿por qué no se puede hacer sin sistema operativo?', 'seccion', 'c1'],
    ['qué tarjeta gráfica compro', 'seccion', 'c2'],
    ['cuánta vram necesito para qwen 27b', 'seccion', 'c2'],
    ['cuántos usuarios a la vez aguanta', 'seccion', 'c2'],
    ['qué datos tengo que reunir antes de empezar', 'seccion', 'c3'],
    ['cómo instalo ubuntu server', 'seccion', 'c4'],
    ['cómo configuro las claves ssh', 'seccion', 'c4'],
    ['cómo instalo el driver de nvidia', 'seccion', 'c5'],
    ['secure boot', 'seccion', 'c5'],
    ['cómo instalo ollama', 'seccion', 'c6'],
    ['OLLAMA_NUM_PARALLEL', 'seccion', 'c6'],
    ['cómo descargo el modelo qwen', 'seccion', 'c7'],
    ['modelo de embeddings bge-m3', 'seccion', 'c7'],
    ['cómo instalo docker', 'seccion', 'c8'],
    ['qué pongo en el fichero .env', 'seccion', 'c8'],
    ['licencia de open webui', 'seccion', 'c8'],
    ['cómo configuro https con caddy', 'seccion', 'c9'],
    ['cómo abro los puertos del cortafuegos ufw', 'seccion', 'c10'],
    ['cómo creo las cuentas de los alumnos', 'seccion', 'c11'],
    ['instrucción de sistema del modelo', 'seccion', 'c7'], ['imagen de perfil del modelo', 'seccion', 'c8'],
    ['logotipo en la terminal', 'seccion', 'c11'], ['nvidia-smi command not found', 'seccion', 'c5'], ['se puede cambiar el logotipo de open webui', 'seccion', 'c8'],
    ['cómo subo documentos del centro', 'seccion', 'c11'],
    ['cómo instalo el certificado por GPO', 'seccion', 'c12'],
    ['chromebook certificado', 'seccion', 'c12'],
    ['cómo programo contra la api con python', 'seccion', 'c12'],
    ['equipos compartidos sesión abierta', 'seccion', 'c12'],
    ['cómo restauro una copia de seguridad', 'seccion', 'c13'],
    ['prueba de carga', 'seccion', 'c14'],
    ['piloto con profesores', 'seccion', 'c14'],
    ['rgpd y protección de datos de menores', 'seccion', 'c15'],
    ['reglamento europeo de ia', 'seccion', 'c15'],
    ['funciona bien en euskera', 'seccion', 'c16'],
    ['cómo instalo hermes agent', 'seccion', 'c17'],
    ['cómo actualizo open webui', 'seccion', 'c18'],
    ['la web no carga', 'sintoma', null],
    ['me sale un aviso de certificado en el navegador', 'sintoma', null],
    ['las respuestas son muy lentas', 'sintoma', null],
    ['error 401 en la api', 'sintoma', null],
    ['nvidia-smi falla tras actualizar', 'sintoma', null],
    ['no hay modelos en el desplegable', 'sintoma', null],
    ['tengo un problema raro', 'problema-lista', null],
    ['qué hago si pierdo el acceso ssh', 'seccion', 'c4'], ['cuánta ram y disco necesito', 'seccion', 'c2'],
    ['puedo usar una tarjeta amd', 'seccion', 'c2'],
    ['el modelo se descarga de la gpu cada 5 minutos', 'seccion', 'c6'], ['ollama ps muestra cpu', 'seccion', 'c7'],
    ['dónde guardo el WEBUI_SECRET_KEY', 'seccion', 'c8'], ['por qué no usar el puerto 3000', 'seccion', 'c8'],
    ['cómo hago que no salga el aviso de seguridad en windows', 'sintoma', null],
    ['firefox en linux no acepta el certificado', 'seccion', 'c12'], ['cómo uso harrobia desde vs code', 'seccion', 'c12'],
    ['NODE_EXTRA_CA_CERTS', 'seccion', 'c12'], ['cómo envío las copias al nas', 'seccion', 'c13'],
    ['cuántos tokens por segundo son aceptables', 'seccion', 'c14'], ['hace falta consentimiento de las familias', 'seccion', 'c15'],
    ['latxa o qwen', 'seccion', 'c16'], ['hermes puede ejecutar comandos en el servidor', 'seccion', 'c17'],
    ['cada cuánto actualizo ollama', 'seccion', 'c18'],
    ['cómo hago una copia de seguridad', 'seccion', 'c13'], ['cómo configuro el cortafuegos', 'seccion', 'c10'],
    ['cómo instalo caddy', 'seccion', 'c9'],
    ['modelos en la nube de ollama', 'seccion', 'c6'], ['el disco se llena de modelos', 'seccion', 'c6'],
    ['hermes olvida lo que estaba haciendo', 'seccion', 'c17'], ['gtx 1060 no usa la gpu', 'seccion', 'c5'],
    ['cómo elijo el modelo según la vram', 'seccion', 'c7'], ['error de memoria al cargar el modelo', 'sintoma', null],
    ['receta de tortilla de patatas', 'sin-resultado', null],
    ['quién ganó el mundial', 'sin-resultado', null]
  ];
  var fallos = 0;
  casos.forEach(function (c) {
    var r = A.responder(c[0]);
    var sec = r.t ? r.t.sec : null;
    var ok = r.tipo === c[1] && (!c[2] || sec === c[2]);
    if (!ok) { fallos++; console.warn('FALLO', c[0], '→', r.tipo, sec, r.t ? r.t.titulo : '', '(esperado', c[1], c[2] + ')'); }
  });
  var resumen = (casos.length - fallos) + '/' + casos.length + ' casos correctos';
  console.log(resumen);
  return resumen;
})();

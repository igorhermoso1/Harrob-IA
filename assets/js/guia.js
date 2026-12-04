// Harrob-IA · botones de copiar, índice activo y menú en móvil
document.querySelectorAll('pre').forEach(function (pre) {
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'copiar';
  b.textContent = 'Copiar';
  b.addEventListener('click', function () {
    navigator.clipboard.writeText(pre.querySelector('code').innerText).then(function () {
      b.textContent = 'Copiado';
      setTimeout(function () { b.textContent = 'Copiar'; }, 1500);
    });
  });
  pre.appendChild(b);
});

var enlaces = document.querySelectorAll('.indice a');
var porId = {};
enlaces.forEach(function (a) { porId[a.getAttribute('href').slice(1)] = a; });
var observador = new IntersectionObserver(function (entradas) {
  entradas.forEach(function (e) {
    if (e.isIntersecting && porId[e.target.id]) {
      enlaces.forEach(function (a) { a.classList.remove('activo'); });
      porId[e.target.id].classList.add('activo');
    }
  });
}, { rootMargin: '-80px 0px -70% 0px' });
document.querySelectorAll('main section[id]').forEach(function (s) { observador.observe(s); });

var indice = document.getElementById('indice');
var boton = document.querySelector('.menu-movil');
boton.addEventListener('click', function () {
  boton.setAttribute('aria-expanded', indice.classList.toggle('abierto'));
});
enlaces.forEach(function (a) {
  a.addEventListener('click', function () {
    indice.classList.remove('abierto');
    boton.setAttribute('aria-expanded', 'false');
  });
});

// Efectos: barra de lectura, aparición de bloques al desplazar y paralaje de la portada
var raiz = document.documentElement;
var lectura = document.querySelector('.progreso-lectura');
function avance() { lectura.style.setProperty('--p', (raiz.scrollTop / ((raiz.scrollHeight - raiz.clientHeight) || 1)).toFixed(4)); }
addEventListener('scroll', avance, { passive: true });
avance();
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  raiz.classList.add('anim');
  var aparecer = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('visible'); aparecer.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.contenido h2, .contenido h3, .contenido table, .contenido pre, .aviso-caja').forEach(function (el) {
    el.classList.add('revelar');
    aparecer.observe(el);
  });
  var portada = document.querySelector('.portada');
  portada.addEventListener('pointermove', function (e) {
    var r = portada.getBoundingClientRect();
    portada.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    portada.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    portada.style.setProperty('--cx', (e.clientX - r.left) + 'px');
    portada.style.setProperty('--cy', (e.clientY - r.top) + 'px');
  });
}

// HarrobIA · botones de copiar, índice activo y menú en móvil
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

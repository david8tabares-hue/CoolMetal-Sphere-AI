// Aplica el tema guardado antes de pintar la página (evita el destello claro/oscuro).
(function () {
  var saved = null;
  try { saved = localStorage.getItem('fin-theme'); } catch (e) { /* modo privado */ }
  var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
})();

/* =========================================================================
   Razona STEAM — v2.6 · Primeros planos de los personajes secundarios
   Al entrar en cada sala, la cámara se acerca al guardián (franjas de cine,
   zoom, rayos) y este hace su movimiento propio con efectos:
     Dumbledore  · anillo de estrellas doradas y varita en alto
     McGonagall  · nube mágica, giro de sombrero y números flotando
     Snape       · capa que barre la pantalla, humo verde y burbujas
     Hagrid      · pisotón que sacude la pantalla, polvo y hojas
     Flitwick    · levita dando botes, engranajes y chispas azules
     Luna        · flota entre mariposas y manchas de pintura
     Voldemort   · relámpagos verdes, temblor y serpiente
   Además, en la escena cada guardián repite su gesto propio cada pocos segundos.
   Solo presentación: no cambia la puntuación ni la lógica.
   ========================================================================= */
(function () {
  'use strict';
  var RS = window.RS = window.RS || {};
  function $(id) { return document.getElementById(id); }
  function reduced() { return RS.FX && RS.FX.isReduced && RS.FX.isReduced(); }
  function play(n, d) { setTimeout(function () { try { if (RS.Audio) RS.Audio.play(n); } catch (e) { /* sin audio */ } }, d || 0); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  var CAMEO = {
    dumbledore: { line: '¡Confío en tu mente!', color: '#FFD76A', glyphs: ['⭐', '✨', '🌟', '✦'], sfx: ['crystal', 'star'], shake: 0 },
    mcgonagall: { line: '¡La lógica abre los candados!', color: '#34D399', glyphs: ['π', '√', '∑', '÷', '∞', '🐈'], sfx: ['whoosh', 'pop'], shake: 0 },
    snape: { line: 'Silencio. Observa… y razona.', color: '#22C55E', glyphs: ['🧪', '⚗️', '🫧', '💚'], sfx: ['whoosh', 'curse'], shake: 1 },
    hagrid: { line: '¡Ánimo! ¡A construir!', color: '#F59E0B', glyphs: ['🍃', '🪵', '🍂', '💨'], sfx: ['thunder', 'drum'], shake: 2 },
    flitwick: { line: '¡Programa con precisión!', color: '#38BDF8', glyphs: ['⚙️', '⚡', '💡', '🔧'], sfx: ['zap', 'boing'], shake: 0 },
    luna: { line: '¿Ves las matemáticas en el arte?', color: '#F472B6', glyphs: ['🦋', '🎨', '🌈', '✨'], sfx: ['star', 'pop'], shake: 0 },
    voldemort: { line: 'Nadie recuperará los cristales…', color: '#22C55E', glyphs: ['⚡', '🐍', '💀', '☠️'], sfx: ['curse', 'thunder'], shake: 3 }
  };
  var ROOM_STATES = /^(GREAT_HALL|LIBRARY|POTIONS|FORBIDDEN_FOREST|ROOM_OF_REQUIREMENT|ART_GALLERY|FINAL_BATTLE)$/;

  var live = null, seen = {};
  function guardianOf() {
    var s = RS.Game && RS.Game.session, C = RS.CONFIG;
    if (!s || !C || !C.rooms) return null;
    var r = C.rooms[s.roomIndex];
    return r && r.guardian ? r.guardian : null;
  }

  function closeup(id) {
    var cfg = CAMEO[id];
    if (!cfg || !RS.Characters || !RS.Characters.get(id) || reduced()) return;
    if (live && live.parentNode) live.parentNode.removeChild(live);
    var info = RS.Characters.get(id);
    var wrap = document.createElement('div');
    wrap.className = 'gc gc-' + id;
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.setProperty('--gc', cfg.color);
    wrap.innerHTML = '<div class="gc-bg"></div><div class="gc-rays"></div><div class="gc-fx"></div>' +
      '<div class="gc-bar gc-bar-t"></div><div class="gc-bar gc-bar-b"></div>';
    var cam = document.createElement('div');
    cam.className = 'gc-cam';
    var fig = RS.Characters.figure(id, { facing: 'left' });
    fig.classList.add('gc-fig', 'talking');
    cam.appendChild(fig);
    wrap.appendChild(cam);
    var plate = document.createElement('div');
    plate.className = 'gc-plate';
    var nm = document.createElement('b'); nm.textContent = info.name;
    var ln = document.createElement('span'); ln.textContent = cfg.line;
    plate.appendChild(nm); plate.appendChild(ln);
    wrap.appendChild(plate);
    // partículas propias del personaje
    var fx = wrap.querySelector('.gc-fx');
    for (var i = 0; i < 22; i++) {
      var p = document.createElement('span');
      p.textContent = cfg.glyphs[i % cfg.glyphs.length];
      p.style.left = rnd(4, 96).toFixed(1) + '%';
      p.style.top = rnd(8, 92).toFixed(1) + '%';
      p.style.setProperty('--d', rnd(0, 1.4).toFixed(2) + 's');
      p.style.setProperty('--s', rnd(0.8, 1.9).toFixed(2));
      p.style.setProperty('--dx', rnd(-90, 90).toFixed(0) + 'px');
      p.style.setProperty('--dy', rnd(-160, -40).toFixed(0) + 'px');
      fx.appendChild(p);
    }
    if (id === 'voldemort' || id === 'snape') {
      var bolt = document.createElement('div'); bolt.className = 'gc-bolt'; wrap.appendChild(bolt);
    }
    document.body.appendChild(wrap);
    live = wrap;
    play(cfg.sfx[0], 0); play(cfg.sfx[1], 650);
    if (cfg.shake && RS.FX && RS.FX.quake) setTimeout(function () { RS.FX.quake(cfg.shake); }, id === 'hagrid' ? 700 : 500);
    if (id === 'voldemort' && RS.FX && RS.FX.flash) { setTimeout(function () { RS.FX.flash('#22C55E', 0.5); }, 450); setTimeout(function () { RS.FX.flash('#22C55E', 0.35); }, 1500); }
    var t1 = setTimeout(function () { wrap.classList.add('gc-out'); }, 3000);
    var t2 = setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); if (live === wrap) live = null; }, 3600);
    wrap._end = function () { clearTimeout(t1); clearTimeout(t2); wrap.classList.add('gc-out'); setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 500); };
  }

  /* Si se abre un desafío, el primer plano se retira para no tapar la pregunta */
  function watchChallenges() {
    var center = $('stage-center');
    if (!center || !window.MutationObserver) return;
    new MutationObserver(function () {
      if (live && live._end && center.querySelector('.challenge')) { live._end(); live = null; }
    }).observe(center, { childList: true });
  }

  /* Gesto propio del guardián en la escena, cada pocos segundos */
  var SIG_EMOJI = { dumbledore: '✨', mcgonagall: '🐈', snape: '🫧', hagrid: '💨', flitwick: '⚙️', luna: '🦋', voldemort: '⚡' };
  function sigTick() {
    if (reduced() || document.hidden) return;
    var game = $('screen-game'); if (!game || !game.classList.contains('is-active')) return;
    var gd = $('stage-guardian'); if (!gd || gd.hidden) return;
    var id = guardianOf(); if (!id) return;
    gd.classList.remove('sig'); void gd.offsetWidth; gd.classList.add('sig', 'sig-' + id);
    setTimeout(function () { gd.classList.remove('sig', 'sig-' + id); }, 1600);
    if (RS.Buddies && RS.Buddies.pop) for (var i = 0; i < 4; i++) (function (k) { setTimeout(function () { RS.Buddies.pop(gd, SIG_EMOJI[id] || '✨', { x: 0.2 + Math.random() * 0.6, y: 0.1 + Math.random() * 0.3 }); }, k * 150); })(i);
    if (id === 'hagrid' && RS.FX && RS.FX.quake) setTimeout(function () { RS.FX.quake(1); }, 450);
  }

  function init() {
    watchChallenges();
    if (RS.Events) RS.Events.on('game:start', function () { seen = {}; });
    if (RS.Events) RS.Events.on('state:change', function (e) {
      if (!e || !ROOM_STATES.test(e.to)) return;
      if (e.to === 'GREAT_HALL' && e.from && ROOM_STATES.test(e.from)) return;
      var key = e.to;
      if (seen[key]) return;
      seen[key] = true;
      setTimeout(function () {
        if (!RS.State || RS.State.get() !== e.to) return;
        var c = $('stage-center');
        if (c && c.querySelector('.challenge')) return;
        closeup(guardianOf());
      }, 2700);
    });
    setInterval(sigTick, 8000);
  }

  RS.Cameos = { closeup: closeup };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

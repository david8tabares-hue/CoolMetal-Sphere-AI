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


  /* ---------- v2.7 · «Esencia»: mini escena de cuerpo entero antes del primer plano ---------- */
  function draw(d, col, w, delay, dur, extra) {
    return '<path class="es-draw" d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" pathLength="1" style="animation-delay:' + delay + 's;animation-duration:' + (dur || 0.9) + 's"' + (extra || '') + '/>';
  }
  function motion(path, dur, begin) { return '<animateMotion dur="' + dur + 's" begin="' + (begin || 0) + 's" fill="freeze" rotate="auto" path="' + path + '"/>'; }
  function burst(x, y, col, delay) {
    var s = '<g transform="translate(' + x + ',' + y + ')">';
    for (var i = 0; i < 3; i++) s += '<circle class="es-ring" r="' + (60 + i * 50) + '" fill="none" stroke="' + col + '" stroke-width="' + (14 - i * 4) + '" style="animation-delay:' + (delay + i * 0.12) + 's"/>';
    s += '<circle class="es-core" r="120" fill="' + col + '" style="animation-delay:' + delay + 's"/>';
    return s + '</g>';
  }
  var ESS = {
    dumbledore: function () {   // el fénix cruza el cielo en llamas y Dumbledore aparece en el fuego
      var P = 'M-150 440 C 300 100, 1200 90, 1060 380 S 650 720, 800 560';
      return '<svg class="gc-ess" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' +
        draw(P, '#FF6A00', 34, 0.05, 1.15) + draw(P, '#FFD76A', 14, 0.1, 1.15) +
        '<g class="es-bird">' + motion(P, 1.2) + '<g transform="scale(1.7)">' +
        '<path d="M-40 4 C-120 10 -200 -10 -260 30 M-40 10 C-130 30 -190 40 -250 80 M-40 0 C-110 -20 -190 -40 -240 -20" stroke="#FFB020" stroke-width="12" fill="none" stroke-linecap="round"/>' +
        '<g class="es-wing"><path d="M-10 -8 C -30 -110 -120 -170 -200 -150 C -140 -120 -110 -80 -80 -40 C -110 -70 -150 -80 -180 -70 C -120 -40 -70 -10 -40 0 Z" fill="#FF8A1F" stroke="#7C2D12" stroke-width="5"/></g>' +
        '<ellipse cx="0" cy="0" rx="52" ry="24" fill="#F97316" stroke="#7C2D12" stroke-width="5"/>' +
        '<g class="es-wing es-wing2"><path d="M-6 6 C -20 90 -100 130 -170 120 C -120 96 -90 64 -70 30 Z" fill="#FDBA74" stroke="#7C2D12" stroke-width="5"/></g>' +
        '<circle cx="52" cy="-14" r="22" fill="#FB923C" stroke="#7C2D12" stroke-width="5"/><path d="M70 -18 L100 -8 L72 -4 Z" fill="#FDE047" stroke="#7C2D12" stroke-width="4"/>' +
        '<circle cx="58" cy="-18" r="5" fill="#1a1033"/><path d="M40 -34 C 44 -56 30 -64 24 -70 M50 -36 C 58 -58 50 -70 46 -76" stroke="#FDE047" stroke-width="6" fill="none" stroke-linecap="round"/></g></g>' +
        burst(800, 560, '#FFB020', 1.15) + '</svg>';
    },
    mcgonagall: function () {   // un gato corre, salta y se transforma en McGonagall; tiza con ecuaciones
      var P = 'M-160 780 L 520 780 Q 660 520 800 640';
      return '<svg class="gc-ess" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' +
        '<g class="es-cat">' + motion(P, 1.1) +
        '<g transform="scale(1.6)"><path d="M-60 0 C-60 -40 -20 -50 20 -40 L40 -62 L46 -38 L58 -60 L60 -30 C72 -20 70 0 56 6 L-50 10 Z" fill="#1F2937" stroke="#0b0a14" stroke-width="4"/>' +
        '<path d="M-58 -6 C-90 -20 -100 -60 -80 -80" stroke="#1F2937" stroke-width="10" fill="none" stroke-linecap="round"/>' +
        '<circle cx="48" cy="-30" r="4" fill="#FDE047"/><path d="M-40 8 L-44 26 M-10 8 L-12 26 M20 8 L22 26 M44 6 L48 24" stroke="#1F2937" stroke-width="8" stroke-linecap="round"/></g></g>' +
        burst(800, 600, '#A7F3D0', 1.05) +
        '<g class="es-chalk" font-family="Fredoka, sans-serif" font-size="70" font-weight="700" fill="none" stroke="#ECFDF5" stroke-width="2.5">' +
        '<text x="140" y="240" pathLength="1" class="es-draw-t" style="animation-delay:1.1s">a² + b² = c²</text>' +
        '<text x="1050" y="200" class="es-draw-t" style="animation-delay:1.35s">π ≈ 3,14</text>' +
        '<text x="1120" y="420" class="es-draw-t" style="animation-delay:1.6s">√81 = 9</text></g></svg>';
    },
    snape: function () {   // el caldero hierve, sube humo verde y Snape emerge de él
      var bub = '';
      for (var i = 0; i < 14; i++) bub += '<circle class="es-bub" cx="' + (700 + Math.random() * 200).toFixed(0) + '" cy="690" r="' + (8 + Math.random() * 18).toFixed(0) + '" fill="#4ADE80" fill-opacity=".7" stroke="#14532D" stroke-width="3" style="animation-delay:' + (Math.random() * 1.6).toFixed(2) + 's"/>';
      var smoke = '';
      for (var k = 0; k < 7; k++) smoke += '<circle class="es-smoke" cx="' + (760 + (k % 3) * 40) + '" cy="660" r="' + (90 + k * 14) + '" fill="#22C55E" fill-opacity=".22" style="animation-delay:' + (k * 0.16).toFixed(2) + 's"/>';
      return '<svg class="gc-ess" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' + smoke + bub + '</svg>';
    },
    snapeFront: function () {
      return '<svg class="gc-ess gc-ess-front" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' +
        '<ellipse cx="800" cy="700" rx="230" ry="44" fill="#86EFAC" stroke="#0b0a14" stroke-width="8"/>' +
        '<path d="M570 700 C 560 840 1040 840 1030 700 C 960 740 640 740 570 700 Z" fill="#1F2937" stroke="#0b0a14" stroke-width="8"/>' +
        '<path d="M620 840 L590 900 M980 840 L1010 900" stroke="#0b0a14" stroke-width="16" stroke-linecap="round"/>' +
        '<path d="M520 860 Q800 760 1080 860" stroke="#F97316" stroke-width="18" fill="none" class="es-flame" stroke-linecap="round"/></svg>';
    },
    hagrid: function () {   // pasos gigantes que hacen temblar el bosque
      var trees = '';
      [[90, 1], [260, .8], [1340, .85], [1520, 1.1]].forEach(function (t, i) {
        trees += '<g class="es-tree" style="animation-delay:' + (i * 0.05) + 's" transform="translate(' + t[0] + ',900) scale(' + t[1] + ')"><rect x="-18" y="-220" width="36" height="220" fill="#3F2A1A"/>' +
          '<path d="M0 -620 L150 -260 L-150 -260 Z M0 -520 L170 -170 L-170 -170 Z" fill="#14532D" stroke="#052e16" stroke-width="6"/></g>';
      });
      var steps = '';
      [[420, 860, .25], [620, 800, .55], [760, 860, .85]].forEach(function (f, i) {
        steps += '<ellipse class="es-step" cx="' + f[0] + '" cy="' + f[1] + '" rx="70" ry="26" fill="#2a1a0e" style="animation-delay:' + f[2] + 's"/>';
      });
      return '<svg class="gc-ess" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' + trees + steps +
        '<circle class="es-lantern" cx="1060" cy="520" r="160" fill="#F59E0B" fill-opacity=".25"/>' + burst(800, 840, '#D6B48A', 1.1) + '</svg>';
    },
    flitwick: function () {   // los libros levitan y se apilan; una pluma flota: «¡Wingardium Leviosa!»
      var books = '';
      [['#DC2626', 0.1], ['#2563EB', 0.35], ['#16A34A', 0.6]].forEach(function (b, i) {
        books += '<g class="es-book" style="animation-delay:' + b[1] + 's"><rect x="' + (690 + i * 8) + '" y="' + (720 - i * 62) + '" width="220" height="58" rx="8" fill="' + b[0] + '" stroke="#0b0a14" stroke-width="6"/>' +
          '<rect x="' + (700 + i * 8) + '" y="' + (732 - i * 62) + '" width="200" height="10" fill="#FFF8E7"/></g>';
      });
      var F = 'M300 820 C 380 700 220 600 320 480 S 260 260 380 160';
      return '<svg class="gc-ess" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' + books +
        '<g class="es-feather">' + motion(F, 2) + '<path d="M0 -60 C 30 -30 30 30 0 60 C -30 30 -30 -30 0 -60 Z" fill="#F8FAFC" stroke="#94A3B8" stroke-width="4"/><path d="M0 -60 L0 80" stroke="#94A3B8" stroke-width="4"/></g>' +
        '<text class="es-spell" x="1150" y="230" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="72" fill="#7DD3FC" stroke="#0b0a14" stroke-width="10" paint-order="stroke">¡Wingardium Leviosa!</text></svg>';
    },
    luna: function () {   // la varita pinta un arcoíris y vuelan mariposas
      var cols = ['#EF4444', '#F59E0B', '#FDE047', '#22C55E', '#38BDF8', '#8B5CF6'];
      var arcs = '';
      cols.forEach(function (c, i) { arcs += draw('M' + (140 + i * 26) + ' 860 A ' + (660 - i * 26) + ' ' + (620 - i * 26) + ' 0 0 1 ' + (1460 - i * 26) + ' 860', c, 24, 0.1 + i * 0.08, 1.2); });
      var splats = '';
      [[260, 300, '#F472B6'], [1350, 260, '#38BDF8'], [1250, 640, '#FDE047'], [380, 640, '#8B5CF6']].forEach(function (p, i) {
        splats += '<path class="es-splat" style="animation-delay:' + (0.9 + i * 0.15) + 's" transform="translate(' + p[0] + ',' + p[1] + ')" d="M0 -60 C40 -70 50 -20 70 -10 C100 10 60 40 40 60 C20 90 -20 70 -40 60 C-80 50 -70 10 -60 -10 C-60 -40 -30 -55 0 -60 Z" fill="' + p[2] + '" stroke="#0b0a14" stroke-width="5"/>';
      });
      var flies = '';
      ['M100 700 C 400 300 700 600 900 200', 'M1500 760 C 1200 400 1000 700 800 300', 'M200 200 C 600 100 900 400 1300 150'].forEach(function (d, i) {
        flies += '<text font-size="80" class="es-fly">🦋' + motion(d, 2.2, i * 0.2) + '</text>';
      });
      return '<svg class="gc-ess" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' + arcs + splats + flies + '</svg>';
    },
    voldemort: function () {   // la Marca Tenebrosa en el cielo y la serpiente reptando
      return '<svg class="gc-ess" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' +
        '<g class="es-mark" transform="translate(800,250)">' +
        '<circle r="150" fill="#16A34A" fill-opacity=".15"/>' +
        draw('M-90 -20 C-90 -110 90 -110 90 -20 C90 30 60 50 50 80 L-50 80 C-60 50 -90 30 -90 -20 Z', '#4ADE80', 12, 0.2, 0.9) +
        '<circle class="es-eye" cx="-38" cy="-20" r="22" fill="#4ADE80"/><circle class="es-eye" cx="38" cy="-20" r="22" fill="#4ADE80"/>' +
        draw('M0 80 C 30 140 -40 170 0 220 C 40 270 -40 300 10 340', '#4ADE80', 14, 0.7, 0.9) + '</g>' +
        draw('M-50 820 C 150 760 250 880 450 820 S 750 760 950 820 S 1250 880 1650 800', '#15803D', 46, 0.3, 1.4, ' class="es-draw es-snake"') +
        draw('M-50 820 C 150 760 250 880 450 820 S 750 760 950 820 S 1250 880 1650 800', '#86EFAC', 10, 0.3, 1.4) +
        draw('M1240 90 L1180 260 L1250 250 L1170 450', '#BBF7D0', 10, 0.5, 0.3) + draw('M330 60 L380 220 L320 230 L390 380', '#BBF7D0', 8, 1.2, 0.3) +
        '</svg>';
    }
  };
  var BEATS = {   // sonidos y sacudidas sincronizados con cada esencia
    dumbledore: [[0, 'whoosh'], [1150, 'crystal'], [1250, 'fanfare']],
    mcgonagall: [[0, 'whoosh'], [700, 'boing'], [1050, 'star'], [1200, 'pop']],
    snape: [[0, 'curse'], [500, 'pop'], [900, 'pop'], [1100, 'whoosh']],
    hagrid: [[250, 'drum', 1], [550, 'drum', 1], [850, 'drum', 2], [1150, 'thunder', 2]],
    flitwick: [[100, 'pop'], [350, 'pop'], [600, 'pop'], [900, 'star'], [1100, 'boing']],
    luna: [[100, 'star'], [600, 'pop'], [900, 'pop'], [1200, 'crystal']],
    voldemort: [[0, 'curse'], [500, 'thunder', 2], [1200, 'thunder', 3]]
  };
  var ESS_MS = 3600;   // v2.8: escenas más largas

  /* v2.8 · El juego ESPERA a que termine la escena: la pregunta, el diálogo y la caminata
     quedan en cola y el reloj se pausa mientras dura. */
  var pending = false, queue = [], safety = null;
  function busy() { return pending || !!(live && live.isConnected && !live.classList.contains('gc-out')); }
  function after(fn) { if (busy()) queue.push(fn); else fn(); }
  function hold() {
    pending = true;
    if (RS.Clock && RS.Clock.pause) RS.Clock.pause();
    clearTimeout(safety);
    safety = setTimeout(release, 16000);   // por seguridad, nunca bloquea el juego
  }
  function release() {
    clearTimeout(safety);
    if (!pending && !queue.length) return;
    pending = false;
    if (RS.Clock && RS.Clock.resume) RS.Clock.resume();
    var q = queue; queue = [];
    q.forEach(function (f) { try { f(); } catch (e) { /* sigue */ } });
  }


  /* Mueve por una trayectoria los elementos que traen <animateMotion> (con JS: funciona en todos los navegadores) */
  function driveMotion(root) {
    var NS = 'http://www.w3.org/2000/svg';
    Array.prototype.forEach.call(root.querySelectorAll('animateMotion'), function (am) {
      var el = am.parentNode, d = am.getAttribute('path'), dur = parseFloat(am.getAttribute('dur')) * 1000, beg = parseFloat(am.getAttribute('begin') || 0) * 1000;
      am.parentNode.removeChild(am);
      var guide = document.createElementNS(NS, 'path'); guide.setAttribute('d', d);
      var len = 0; try { len = guide.getTotalLength(); } catch (e) { return; }
      var t0 = null;
      function at(t) {
        var k = Math.max(0, Math.min(1, t));
        var p1 = guide.getPointAtLength(len * k), p2 = guide.getPointAtLength(Math.min(len, len * k + 2));
        var ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
        el.setAttribute('transform', 'translate(' + p1.x.toFixed(1) + ',' + p1.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
      }
      at(0);
      function step(ts) {
        if (!el.isConnected) return;
        if (t0 === null) t0 = ts + beg;
        var t = (ts - t0) / dur;
        at(t);
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  function closeup(id) {
    var cfg = CAMEO[id];
    if (!cfg || !RS.Characters || !RS.Characters.get(id) || reduced()) { release(); return; }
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
    // Parte 1: escena de cuerpo entero con la «esencia» del personaje
    if (ESS[id]) {
      wrap.classList.add('gc-seq');
      var scene = document.createElement('div');
      scene.className = 'gc-scene';
      scene.innerHTML = ESS[id]();
      var full = RS.Characters.figure(id, { facing: 'left' });
      full.classList.add('gc-full');
      scene.appendChild(full);
      if (ESS[id + 'Front']) scene.insertAdjacentHTML('beforeend', ESS[id + 'Front']());
      wrap.insertBefore(scene, cam);
    }
    var needDrive = true;
    document.body.appendChild(wrap);
    if (needDrive) driveMotion(wrap);
    live = wrap;
    var off = ESS[id] ? ESS_MS : 0;
    (BEATS[id] || []).forEach(function (b) {
      setTimeout(function () {
        if (!wrap.isConnected) return;
        play(b[1]);
        if (b[2] && RS.FX && RS.FX.quake) RS.FX.quake(b[2]);
      }, b[0]);
    });
    if (id === 'voldemort' && RS.FX && RS.FX.flash) { setTimeout(function () { RS.FX.flash('#22C55E', 0.5); }, 500); setTimeout(function () { RS.FX.flash('#22C55E', 0.4); }, 1200); }
    setTimeout(function () { if (wrap.isConnected) { play(cfg.sfx[0]); play(cfg.sfx[1], 650); if (cfg.shake && RS.FX && RS.FX.quake) RS.FX.quake(cfg.shake); } }, off);
    var t1 = setTimeout(function () { wrap.classList.add('gc-out'); release(); }, (off ? 3900 : 3000) + off);
    var t2 = setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); if (live === wrap) live = null; }, (off ? 4500 : 3600) + off);
    wrap._end = function () { clearTimeout(t1); clearTimeout(t2); wrap.classList.add('gc-out'); release(); setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 500); };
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
      if (reduced() || !CAMEO[guardianOf()]) return;
      hold();   // desde ya: nada se abre hasta que termine la escena
      setTimeout(function () {
        if (!RS.State || RS.State.get() !== e.to) { release(); return; }
        closeup(guardianOf());
      }, 2600);
    });
    setInterval(sigTick, 8000);
  }

  RS.Cameos = { closeup: closeup, busy: busy, after: after };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

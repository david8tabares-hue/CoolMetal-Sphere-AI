/* =========================================================================
   RAZONA STEAM — epic.js (v2.0)
   Ideas de juegos premiados aplicadas al razonamiento STEAM:
   - «Juice» (Jonasson & Purho; Pichlmair & Johansen): cada acción tiene una
     respuesta exagerada y rápida: congelado de impacto, vibración, sonido
     que sube de tono con el combo.
   - Aprender dentro de la mecánica (DragonBox): la respuesta se ARRASTRA
     al portal; el duelo final es un pulso de rayos que se mueve según
     razonas.
   - Colección con contenido real: cartas holográficas de figuras de la
     ciencia, la tecnología, la ingeniería, el arte y las matemáticas.
   Todo con transform/opacity y Web Audio: sin bibliotecas externas.
   ========================================================================= */
(function (RS) {
  'use strict';

  var C = RS.CONFIG;
  function $(id) { return document.getElementById(id); }
  function reduced() { return RS.FX && RS.FX.isReduced && RS.FX.isReduced(); }
  function auto() { return document.documentElement.classList.contains('mode-auto'); }

  /* ---------- Cartas de figuras STEAM (una por cristal + una de victoria) ---------- */
  var HEROES = {
    mathematics: { name: 'Hipatia de Alejandría', years: 'c. 360 – 415', icon: '📐', fact: 'Enseñó matemáticas y astronomía en Alejandría.' },
    science: { name: 'Marie Curie', years: '1867 – 1934', icon: '⚛️', fact: 'Ganó el Nobel en dos ciencias: Física y Química.' },
    engineering: { name: 'Nikola Tesla', years: '1856 – 1943', icon: '⚡', fact: 'Impulsó la corriente alterna que hoy llega a tu casa.' },
    technology: { name: 'Ada Lovelace', years: '1815 – 1852', icon: '💻', fact: 'Escribió el primer algoritmo pensado para una máquina.' },
    arts: { name: 'Leonardo da Vinci', years: '1452 – 1519', icon: '🎨', fact: 'Unió arte y ciencia: pintó y diseñó máquinas voladoras.' },
    final: { name: 'Pedro Vicente Maldonado', years: '1704 – 1748', icon: '🗺️', fact: 'Riobambeño que midió y cartografió el actual Ecuador.' }
  };
  function cardMarkup(cat, opts) {
    var hr = HEROES[cat]; if (!hr) return '';
    var col = (C.crystals[cat] || {}).color || '#FFC93C';
    return '<div class="hero-card' + (opts && opts.small ? ' small' : '') + '" style="--hc:' + col + '"><div class="hc-inner">' +
      '<div class="hc-front"><span class="hc-ico">' + hr.icon + '</span><b class="hc-name"></b><span class="hc-years"></span><p class="hc-fact"></p><span class="hc-tag"></span></div>' +
      '<div class="hc-back"><span>✦</span></div></div></div>';
  }
  function cardEl(cat, opts) {
    var hr = HEROES[cat]; if (!hr) return null;
    var wrap = document.createElement('div'); wrap.innerHTML = cardMarkup(cat, opts);
    var el = wrap.firstChild;
    el.querySelector('.hc-name').textContent = hr.name;
    el.querySelector('.hc-years').textContent = hr.years;
    el.querySelector('.hc-fact').textContent = hr.fact;
    el.querySelector('.hc-tag').textContent = cat === 'final' ? 'Carta legendaria' : (C.categories[cat] || {}).label;
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', 'Carta de ' + hr.name + ': ' + hr.fact);
    // brillo holográfico que sigue al dedo o al ratón
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      el.style.setProperty('--rx', (((e.clientY - r.top) / r.height - 0.5) * -14).toFixed(1) + 'deg');
      el.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 14).toFixed(1) + 'deg');
    });
    el.addEventListener('pointerleave', function () { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
    return el;
  }

  /* ---------- Juice: congelado de impacto y vibración ---------- */
  function hitstop(ms) {
    if (reduced()) return;
    var app = $('app'); if (!app) return;
    app.classList.add('hitstop');
    setTimeout(function () { app.classList.remove('hitstop'); }, ms || 90);
  }
  function vibrate(p) { try { if (navigator.vibrate && !reduced()) navigator.vibrate(p); } catch (e) { /* sin vibración */ } }

  /* ---------- Duelo de rayos contra Voldemort ----------
     Tras cada respuesta del combate final, el panel se aparta y los dos
     rayos chocan: el punto de choque avanza hacia Voldemort con cada
     acierto y retrocede con cada error. */
  var clash = 0.5;
  function wandPoint(sel, fallbackX) {
    var el = document.querySelector(sel);
    if (el) { var r = el.getBoundingClientRect(); if (r.width) return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    return { x: window.innerWidth * fallbackX, y: window.innerHeight * 0.55 };
  }
  function duel(ok, final) {
    var stage = $('stage'); if (!stage || reduced()) return 0;
    var from = clash;
    clash = final && ok ? 1.02 : Math.max(0.12, Math.min(0.9, clash + (ok ? 0.2 : -0.16)));
    stage.classList.add('duel-cine');
    var a = wandPoint('#stage-player .wand-tip', 0.2), b = wandPoint('#stage-guardian .wand-tip', 0.8);
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'duel-svg'); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', window.innerWidth); svg.setAttribute('height', window.innerHeight);
    // brillo con trazos anchos semitransparentes (sin filtros: rápido y visible en móviles)
    function mk(tag, cls) { var n = document.createElementNS(NS, tag); n.setAttribute('class', cls); svg.appendChild(n); return n; }
    var greenGlow = mk('path', 'beam beam-green-glow'), goldGlow = mk('path', 'beam beam-gold-glow');
    var green = mk('path', 'beam beam-green'), gold = mk('path', 'beam beam-gold');
    var halo = mk('circle', 'clash-halo'), orb = mk('circle', 'clash-orb');
    $('fx-layer').appendChild(svg);
    if (RS.Audio) { RS.Audio.play('zap'); setTimeout(function () { RS.Audio.play('zap'); }, 120); }
    // v2.1: pulso interactivo — cada toque empuja tu rayo (solo espectáculo: no cambia la puntuación)
    var push = 0, taps = 0, prompt = null;
    var interactive = ok;
    function onTap(e) {
      if (e.target && e.target.closest && e.target.closest('dialog, .hud, button:not(.rune-option)')) return;
      taps++; push = Math.min(0.12, push + 0.018);
      if (RS.FX) RS.FX.burst(lastX, lastY, ['#FFF', '#FFD76A'], 10, 4);
      if (RS.Audio) RS.Audio.play('tick');
      vibrate(12);
      if (prompt) { prompt.querySelector('b').textContent = '×' + taps; prompt.classList.remove('bump'); void prompt.offsetWidth; prompt.classList.add('bump'); }
    }
    var lastX = 0, lastY = 0;
    if (interactive) {
      prompt = document.createElement('div');
      prompt.className = 'duel-prompt'; prompt.setAttribute('aria-hidden', 'true');
      prompt.innerHTML = '<span>👆 ¡TOCA RÁPIDO!</span><b>×0</b>';
      $('fx-layer').appendChild(prompt);
      window.addEventListener('pointerdown', onTap, true);
    }
    var t0 = performance.now(), dur = interactive ? 3200 : 2100;
    function jag(x0, y0, x1, y1) {
      var d = 'M' + x0.toFixed(0) + ' ' + y0.toFixed(0), n = 9;
      for (var i = 1; i < n; i++) {
        var k = i / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k + (Math.random() - 0.5) * 22;
        d += ' L' + x.toFixed(0) + ' ' + y.toFixed(0);
      }
      return d + ' L' + x1.toFixed(0) + ' ' + y1.toFixed(0);
    }
    (function frame(now) {
      var k = Math.min(1, (now - t0) / dur);
      var e = k < 0.35 ? 0 : Math.min(1, (k - 0.35) / 0.45);
      push = Math.max(0, push - 0.0025);   // el empuje se desvanece si dejas de tocar
      var p = from + (clash - from) * (1 - Math.pow(1 - e, 3)) + push + Math.sin(now / 60) * 0.008;
      var cx = a.x + (b.x - a.x) * Math.min(1, p), cy = a.y + (b.y - a.y) * Math.min(1, p) - 18;
      lastX = cx; lastY = cy;
      var dg = jag(a.x, a.y, cx, cy), dv = jag(b.x, b.y, cx, cy);
      gold.setAttribute('d', dg); goldGlow.setAttribute('d', dg);
      green.setAttribute('d', dv); greenGlow.setAttribute('d', dv);
      var r = 22 + Math.sin(now / 45) * 6;
      orb.setAttribute('cx', cx.toFixed(0)); orb.setAttribute('cy', cy.toFixed(0)); orb.setAttribute('r', r.toFixed(1));
      halo.setAttribute('cx', cx.toFixed(0)); halo.setAttribute('cy', cy.toFixed(0)); halo.setAttribute('r', (r * 2.4).toFixed(1));
      if (Math.random() < 0.35 && RS.FX) RS.FX.burst(cx, cy, ['#FFF', '#FFD76A', '#4ADE80'], 3, 3);
      if (k < 1) requestAnimationFrame(frame);
      else {
        if (svg.parentNode) svg.parentNode.removeChild(svg);
        if (prompt) { window.removeEventListener('pointerdown', onTap, true); if (prompt.parentNode) prompt.parentNode.removeChild(prompt); }
        if (taps >= 8 && RS.FX) RS.FX.stamp('¡FUERZA MÁXIMA!', 'combo', taps + ' toques');
        stage.classList.remove('duel-cine');
        if (RS.FX) { RS.FX.flash(ok ? '#FFD76A' : '#22C55E', 0.6); RS.FX.quake(final && ok ? 3 : 2); }
        hitstop(140); vibrate(ok ? [40, 30, 80] : [90]);
        if (RS.Audio) RS.Audio.play(ok ? 'impact' : 'curse');
      }
    })(t0);
    return dur;
  }

  /* ---------- Portal: arrastra la respuesta (o tócala) ---------- */
  function portal(article) {
    if (!article || !auto()) return;
    var arena = article.querySelector('.rune-group'); if (!arena) return;
    var gate = document.createElement('div');
    gate.className = 'answer-portal'; gate.setAttribute('aria-hidden', 'true');
    gate.innerHTML = '<span></span><span></span><span></span>';
    arena.appendChild(gate);
    Array.prototype.forEach.call(arena.querySelectorAll('.rune-option'), function (opt) {
      var sx = 0, sy = 0, dragging = false, moved = false, pid = null;
      opt.addEventListener('pointerdown', function (e) {
        if (opt.disabled) return;
        dragging = true; moved = false; sx = e.clientX; sy = e.clientY; pid = e.pointerId;
        try { opt.setPointerCapture(pid); } catch (err) { /* nada */ }
        opt.classList.add('grabbing');
      });
      opt.addEventListener('pointermove', function (e) {
        if (!dragging || e.pointerId !== pid) return;
        var dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
        opt.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.08)';
        var g = gate.getBoundingClientRect();
        gate.classList.toggle('hot', e.clientX > g.left && e.clientX < g.right && e.clientY > g.top && e.clientY < g.bottom);
      });
      function release(e) {
        if (!dragging) return;
        dragging = false; opt.classList.remove('grabbing');
        var hot = gate.classList.contains('hot'); gate.classList.remove('hot');
        if (moved) {
          e.preventDefault();
          if (hot) {
            gate.classList.add('swallow'); opt.classList.add('into-portal');
            if (RS.Audio) RS.Audio.play('whoosh');
            setTimeout(function () { opt.style.transform = ''; opt.classList.remove('into-portal'); opt.click(); }, 380);
          } else { opt.style.transform = ''; }
          opt.dataset.dragged = '1';
          setTimeout(function () { delete opt.dataset.dragged; }, 50);
        } else opt.style.transform = '';
      }
      opt.addEventListener('pointerup', release);
      opt.addEventListener('pointercancel', release);
      // un arrastre que no llega al portal no cuenta como toque
      opt.addEventListener('click', function (e) { if (opt.dataset.dragged) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    });
  }

  /* ---------- Eventos ---------- */
  RS.Events.on('game:start', function () { clash = 0.5; });
  RS.Events.on('answer:correct', function (e) {
    var st = RS.Game.session ? RS.Game.session.streak : 0;
    if (RS.Audio && RS.Audio.combo) RS.Audio.combo(st);
    vibrate(st >= 3 ? [30, 30, 30, 30, 60] : [35]);
    hitstop(110);
    if (e.question && e.question.category === 'final') setTimeout(function () { duel(true, RS.Game.session.voldemortHp <= 0); }, 300);
  });
  RS.Events.on('answer:wrong', function (e) {
    vibrate([70, 40, 70]);
    hitstop(80);
    if (e.question && e.question.category === 'final' && !(RS.Game.session && RS.Game.session.finishedAt)) setTimeout(function () { duel(false, false); }, 300);
  });
  RS.Events.on('energy:depleted', function () { vibrate([200, 100, 300]); });

  RS.Epic = {
    heroes: HEROES, card: cardEl, hitstop: hitstop, vibrate: vibrate, portal: portal, duel: duel,
    duelMs: function () { return reduced() ? 0 : 3500; }
  };
})(window.RS = window.RS || {});

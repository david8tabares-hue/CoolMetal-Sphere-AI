/* =========================================================================
   RAZONA STEM — animations.js
   RS.FX        : partículas en Canvas (ambiente, destellos, haces de
                  hechizo), textos flotantes, parallax, relámpagos suaves,
                  sacudidas. Presupuesto de partículas según la calidad
                  gráfica y reducción automática si bajan los FPS.
   RS.Cinematic : línea de tiempo simple para cinemáticas omitibles.
   Respeta prefers-reduced-motion y la opción «Movimiento reducido».
   Nada de esto bloquea la interacción: los efectos son decorativos.
   ========================================================================= */
(function (RS) {
  'use strict';

  var C = RS.CONFIG;
  var canvas, ctx2d, dpr = 1, W = 0, H = 0;
  var particles = [];
  var beams = [];
  var ambientMode = null;
  var running = false;
  var rafId = null;
  var budget = C.particleBudget.high;
  var budgetFactor = 1;
  var reduced = false;
  var lastT = 0, slowFrames = 0, frameCount = 0, autoReduced = false;
  var fxLayer = null;

  var AMBIENT = {
    dust:      { color: ['#FFD76A', '#F5E6C8'], speed: 0.12, size: [0.8, 2.2], rise: -0.08, glow: 0.6 },
    candles:   { color: ['#FFD76A', '#FFB347'], speed: 0.1,  size: [0.8, 2.0], rise: -0.12, glow: 0.7 },
    fireflies: { color: ['#D9F99D', '#FDE68A'], speed: 0.35, size: [1.2, 2.6], rise: 0, glow: 1, wander: true },
    sparks:    { color: ['#38BDF8', '#A78BFA'], speed: 0.25, size: [0.8, 2.0], rise: -0.15, glow: 0.8 },
    bubbles:   { color: ['#6EE7B7', '#10B981'], speed: 0.2,  size: [1.2, 3.2], rise: -0.35, glow: 0.5 },
    spores:    { color: ['#22C55E', '#14532D', '#86EFAC'], speed: 0.2, size: [1, 3], rise: -0.06, glow: 0.7, wander: true }
  };

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function ambientCount() {
    if (!ambientMode || reduced) return 0;
    return Math.round(budget * budgetFactor);
  }

  function spawnAmbient() {
    var cfg = AMBIENT[ambientMode];
    if (!cfg) return;
    particles.push({
      kind: 'amb', x: rand(0, W), y: rand(0, H), vx: rand(-cfg.speed, cfg.speed), vy: rand(-cfg.speed, cfg.speed) + cfg.rise,
      r: rand(cfg.size[0], cfg.size[1]), color: pick(cfg.color), life: rand(6, 14), age: 0, glow: cfg.glow, wander: cfg.wander, phase: Math.random() * 6.28
    });
  }

  function loop(t) {
    rafId = null;
    if (!running) return;
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    // control de rendimiento
    if (lastT) {
      frameCount++;
      if (t - lastT > 1000 / C.fpsFloor) slowFrames++;
      if (frameCount >= 120) {
        if (slowFrames > 60 && budgetFactor > 0.25) {
          budgetFactor = Math.max(0.25, budgetFactor * 0.5);
          if (!autoReduced) { autoReduced = true; RS.Events && RS.Events.emit('fx:auto-reduced', {}); }
        }
        frameCount = 0; slowFrames = 0;
      }
    }
    lastT = t;
    ctx2d.clearRect(0, 0, W, H);
    var ambNeeded = ambientCount();
    var ambNow = 0;
    for (var k = 0; k < particles.length; k++) if (particles[k].kind === 'amb') ambNow++;
    while (ambNow < ambNeeded) { spawnAmbient(); ambNow++; }

    ctx2d.globalCompositeOperation = 'lighter';
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.age += dt;
      if (p.age >= p.life || (p.kind === 'amb' && ambNow > ambNeeded)) {
        if (p.kind === 'amb') ambNow--;
        particles.splice(i, 1);
        continue;
      }
      if (p.wander) { p.phase += dt * 1.5; p.vx += Math.cos(p.phase) * 0.01; p.vy += Math.sin(p.phase * 1.3) * 0.01; }
      if (p.gravity) p.vy += p.gravity * dt * 60;
      p.x += p.vx * dt * 60; p.y += p.vy * dt * 60;
      if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; }
      if (p.kind === 'amb') {
        if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10;
      }
      var fade = p.kind === 'amb' ? Math.sin(Math.PI * (p.age / p.life)) : 1 - p.age / p.life;
      var a = Math.max(0, fade) * (p.alpha || 0.9);
      ctx2d.globalAlpha = a * 0.35 * (p.glow || 0.6);
      ctx2d.fillStyle = p.color;
      ctx2d.beginPath(); ctx2d.arc(p.x, p.y, p.r * 3.2, 0, 6.283); ctx2d.fill();
      ctx2d.globalAlpha = a;
      ctx2d.beginPath(); ctx2d.arc(p.x, p.y, p.r, 0, 6.283); ctx2d.fill();
    }
    // haces de hechizo
    for (var b = beams.length - 1; b >= 0; b--) {
      var bm = beams[b];
      bm.t += dt / bm.dur;
      var tt = Math.min(1, bm.t);
      var e = tt < 0.5 ? 2 * tt * tt : 1 - Math.pow(-2 * tt + 2, 2) / 2;
      var x = bm.x0 + (bm.x1 - bm.x0) * e;
      var y = bm.y0 + (bm.y1 - bm.y0) * e - Math.sin(Math.PI * e) * bm.arc;
      bm.trail.push({ x: x, y: y });
      if (bm.trail.length > 16) bm.trail.shift();
      ctx2d.strokeStyle = bm.color; ctx2d.lineCap = 'round';
      for (var j = 1; j < bm.trail.length; j++) {
        ctx2d.globalAlpha = j / bm.trail.length;
        ctx2d.lineWidth = 2 + j * 0.6;
        ctx2d.beginPath(); ctx2d.moveTo(bm.trail[j - 1].x, bm.trail[j - 1].y); ctx2d.lineTo(bm.trail[j].x, bm.trail[j].y); ctx2d.stroke();
      }
      ctx2d.globalAlpha = 1; ctx2d.fillStyle = '#FFFFFF';
      ctx2d.beginPath(); ctx2d.arc(x, y, 6, 0, 6.283); ctx2d.fill();
      if (!reduced && Math.random() < 0.8) burst(x, y, bm.color, 2, 1.2);
      if (tt >= 1) {
        beams.splice(b, 1);
        burst(bm.x1, bm.y1, bm.color, reduced ? 8 : 40, 4);
        if (bm.onHit) { try { bm.onHit(); } catch (err) { /* nada */ } }
      }
    }
    ctx2d.globalAlpha = 1;
    ctx2d.globalCompositeOperation = 'source-over';
    // Un único fotograma pendiente: burst() puede haber llamado a kick() durante este ciclo.
    if (particles.length || beams.length || ambNeeded) { if (rafId === null) rafId = requestAnimationFrame(loop); }
    else if (rafId === null) { running = false; lastT = 0; }
  }

  function kick() {
    if (!canvas) return;
    if (!running) { running = true; lastT = 0; }
    if (rafId === null) rafId = requestAnimationFrame(loop);
  }

  function burst(x, y, color, n, speed) {
    if (!canvas) return;
    var count = Math.max(1, Math.round(n * (reduced ? 0.3 : budgetFactor)));
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * 6.283, sp = rand(0.4, speed || 3);
      particles.push({ kind: 'burst', x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: rand(1, 2.8), color: Array.isArray(color) ? pick(color) : color,
        life: rand(0.5, 1.3), age: 0, glow: 1, drag: 0.95, gravity: 0.02, alpha: 1 });
    }
    kick();
  }

  function center(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  RS.FX = {
    init: function () {
      canvas = document.getElementById('fx-canvas');
      fxLayer = document.getElementById('fx-layer');
      if (!canvas || !canvas.getContext) { canvas = null; return; }
      ctx2d = canvas.getContext('2d');
      resize();
      window.addEventListener('resize', resize);
    },
    configure: function (prefs) {
      reduced = !!prefs.reducedMotion || RS.util.prefersReducedMotion();
      budget = Math.round((C.particleBudget[prefs.quality] || C.particleBudget.high) * prefs.particles);
      document.documentElement.classList.toggle('reduced-motion', reduced);
      document.documentElement.dataset.quality = prefs.quality;
      kick();
    },
    isReduced: function () { return reduced; },
    setAmbient: function (mode) { ambientMode = AMBIENT[mode] ? mode : null; kick(); },
    burst: burst,
    burstAt: function (el, color, n) { if (!el) return; var c = center(el); burst(c.x, c.y, color, n || 30, 3.5); },
    beam: function (fromEl, toEl, color, onHit) {
      if (!canvas || !fromEl || !toEl) { if (onHit) onHit(); return; }
      var a = center(fromEl), b = center(toEl);
      beams.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, color: color, t: 0, dur: reduced ? 0.25 : 0.7, arc: reduced ? 0 : 60, trail: [], onHit: onHit });
      kick();
    },
    floatText: function (el, text, cls) {
      if (!fxLayer || !el) return;
      var c = center(el);
      var n = RS.util.h('div', { className: 'float-text ' + (cls || ''), text: text, 'aria-hidden': 'true' });
      n.style.left = c.x + 'px'; n.style.top = c.y + 'px';
      fxLayer.appendChild(n);
      setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 1600);
    },
    spellLabel: function (name, color) {
      if (!fxLayer) return;
      var n = RS.util.h('div', { className: 'spell-label', text: name, 'aria-hidden': 'true' });
      n.style.setProperty('--spell-color', color || '#FFD76A');
      fxLayer.appendChild(n);
      setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 1700);
    },
    shake: function (el) {
      if (!el || reduced) return;
      el.classList.remove('fx-shake'); void el.offsetWidth; el.classList.add('fx-shake');
      setTimeout(function () { el.classList.remove('fx-shake'); }, 500);
    },
    pulse: function (el, cls) {
      if (!el) return;
      cls = cls || 'fx-pulse';
      el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
      setTimeout(function () { el.classList.remove(cls); }, 1200);
    },
    clearBursts: function () { particles = particles.filter(function (p) { return p.kind === 'amb'; }); beams = []; }
  };

  /* ---------- Parallax según el puntero ---------- */
  var plxTarget = null, plxX = 0, plxY = 0, plxPending = false, plxCamera = false;
  function applyParallax() {
    plxPending = false;
    if (!plxTarget || reduced) return;
    var layers = plxTarget.querySelectorAll('.layer');
    for (var i = 0; i < layers.length; i++) {
      var d = parseFloat(layers[i].getAttribute('data-depth')) || 0;
      layers[i].setAttribute('transform', 'translate(' + (-plxX * d * 60).toFixed(1) + ',' + (-plxY * d * 30).toFixed(1) + ')');
    }
  }
  window.addEventListener('pointermove', function (e) {
    if (!plxTarget || reduced || plxCamera || document.documentElement.classList.contains('mode-auto')) return;
    plxX = (e.clientX / window.innerWidth - 0.5) * 2;
    plxY = (e.clientY / window.innerHeight - 0.5) * 2;
    if (!plxPending) { plxPending = true; requestAnimationFrame(applyParallax); }
  }, { passive: true });
  RS.FX.setParallaxTarget = function (el) { plxTarget = el; plxX = 0; plxY = 0; plxCamera = false; applyParallax(); };
  /* Cámara de exploración: el fondo se desplaza según la posición del personaje. */
  RS.FX.cameraParallax = function (x, y) {
    plxCamera = true;
    plxX = x * 0.55; plxY = y * 0.5;
    if (!plxPending) { plxPending = true; requestAnimationFrame(applyParallax); }
  };

  /* ======================================================================
     v1.4 · EFECTOS DE IMPACTO
     Destello de pantalla, sello de texto gigante, temblor, onda expansiva y
     confeti. Todo con transform/opacity (GPU). Con «movimiento reducido»
     no hay temblor ni confeti y los destellos son suaves.
     ====================================================================== */
  function fxRoot() { return fxLayer || document.getElementById('fx-layer') || document.body; }
  function tempNode(cls, ms, parent) {
    var n = document.createElement('div');
    n.className = cls; n.setAttribute('aria-hidden', 'true');
    (parent || fxRoot()).appendChild(n);
    setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, ms);
    return n;
  }
  /* Destello de color a pantalla completa */
  RS.FX.flash = function (color, strength) {
    var n = tempNode('fx-flash', 700);
    n.style.setProperty('--flash', color || '#FFFFFF');
    n.style.setProperty('--flash-a', String(reduced ? 0.18 : (strength || 0.55)));
  };
  /* Texto gigante que entra con rebote: «¡CORRECTO!», «¡RACHA x3!», «¡KO!»… */
  RS.FX.stamp = function (text, kind, sub) {
    if (RS.Audio) RS.Audio.play(kind === 'bad' ? 'boing' : 'fanfare');
    var n = tempNode('fx-stamp fx-stamp-' + (kind || 'good'), 1500);
    var t = document.createElement('span'); t.className = 'fx-stamp-text'; t.textContent = text; n.appendChild(t);
    if (sub) { var s2 = document.createElement('span'); s2.className = 'fx-stamp-sub'; s2.textContent = sub; n.appendChild(s2); }
  };
  /* Temblor de cámara (1 = golpe, 2 = fuerte, 3 = derrota) */
  RS.FX.quake = function (level) {
    if (reduced) return;
    var el = document.getElementById('app');
    if (!el) return;
    var cls = 'fx-quake-' + (level || 1);
    el.classList.remove('fx-quake-1', 'fx-quake-2', 'fx-quake-3'); void el.offsetWidth; el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, level === 3 ? 1100 : 520);
  };
  /* Onda expansiva desde un elemento */
  RS.FX.shockwave = function (el, color) {
    if (!el) return;
    var c = center(el);
    var n = tempNode('fx-shock', 800);
    n.style.left = c.x + 'px'; n.style.top = c.y + 'px';
    n.style.setProperty('--shock', color || '#FFD76A');
    burst(c.x, c.y, [color || '#FFD76A', '#FFFFFF'], 46, 5.5);
  };
  /* Confeti de colores que cae desde arriba */
  var CONFETTI = ['#FFC93C', '#38BDF8', '#8B5CF6', '#10B981', '#F472B6', '#FFFFFF', '#F87171'];
  RS.FX.confetti = function (n, colors) {
    if (reduced) return;
    var box = tempNode('fx-confetti', 4200);
    var count = Math.round((n || 70) * Math.max(0.4, budgetFactor));
    var pal = colors || CONFETTI;
    for (var i = 0; i < count; i++) {
      var p = document.createElement('i');
      p.style.left = (Math.random() * 100).toFixed(1) + '%';
      p.style.background = pal[i % pal.length];
      p.style.setProperty('--dx', (rand(-120, 120)).toFixed(0) + 'px');
      p.style.setProperty('--rot', (rand(360, 1080) * (Math.random() < 0.5 ? -1 : 1)).toFixed(0) + 'deg');
      p.style.animationDelay = (Math.random() * 0.7).toFixed(2) + 's';
      p.style.animationDuration = rand(1.8, 3.2).toFixed(2) + 's';
      if (Math.random() < 0.35) p.className = 'round';
      box.appendChild(p);
    }
  };
  /* Combo para los momentos grandes */
  RS.FX.celebrate = function (el, color, text, sub) {
    RS.FX.flash(color || '#FFD76A', 0.45);
    if (el) RS.FX.shockwave(el, color);
    if (text) RS.FX.stamp(text, 'good', sub);
    RS.FX.confetti(60);
  };
  /* Viñeta roja que late cuando queda poca energía */
  var heartTimer = null;
  RS.FX.danger = function (on) {
    var el = document.getElementById('app');
    if (el) el.classList.toggle('fx-danger', !!on);
    if (on && !heartTimer) {   // v1.12: latido audible mientras la energía está baja
      heartTimer = setInterval(function () { if (RS.Audio) RS.Audio.play('heartbeat'); }, 1100);
      if (RS.Audio) RS.Audio.play('heartbeat');
    } else if (!on && heartTimer) { clearInterval(heartTimer); heartTimer = null; }
  };
  /* v1.12: monedas/estrellas que vuelan desde un elemento hasta otro (p. ej., al marcador) */
  RS.FX.flyTo = function (fromEl, toEl, n, glyph) {
    if (!fromEl || !toEl || reduced) return;
    var a = center(fromEl), b = center(toEl);
    for (var i = 0; i < (n || 6); i++) {
      (function (k) {
        var c = tempNode('fx-coin', 1400);
        c.textContent = glyph || '🪙';
        c.style.left = (a.x + rand(-30, 30)) + 'px'; c.style.top = (a.y + rand(-14, 14)) + 'px';
        setTimeout(function () {
          c.style.transform = 'translate(' + (b.x - a.x) + 'px,' + (b.y - a.y) + 'px) scale(.5)'; c.style.opacity = '.2';
          setTimeout(function () { if (RS.Audio) RS.Audio.play('coin'); }, 600);
        }, 60 + k * 70);
      })(i);
    }
  };

  /* ---------- Relámpagos suaves (sin destellos rápidos) ---------- */
  var lightningTimer = null;
  RS.FX.lightning = function (enabled) {
    if (lightningTimer) { clearTimeout(lightningTimer); lightningTimer = null; }
    if (!enabled) return;
    (function schedule() {
      lightningTimer = setTimeout(function () {
        if (!reduced) {
          var el = document.getElementById('lightning');
          if (el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
          if (RS.Audio) setTimeout(function () { RS.Audio.play('thunder'); }, 400);
        }
        schedule();
      }, rand(11000, 19000));
    })();
  };

  /* ======================================================================
     Cinemáticas: lista de pasos temporizados, omitibles en cualquier momento.
     ====================================================================== */
  RS.Cinematic = {
    run: function (steps, total, onEnd) {
      var timers = [];
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        timers.forEach(clearTimeout);
        if (onEnd) onEnd();
      }
      steps.forEach(function (st) {
        timers.push(setTimeout(function () { if (!done) { try { st.fn(); } catch (e) { /* continuar */ } } }, st.at));
      });
      timers.push(setTimeout(finish, total));
      return { skip: finish, isDone: function () { return done; } };
    }
  };
})(window.RS = window.RS || {});

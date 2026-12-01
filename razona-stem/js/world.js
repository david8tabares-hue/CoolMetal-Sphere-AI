/* =========================================================================
   RAZONA STEM — world.js
   Exploración: el personaje camina por cada sala.

   Coordenadas del mundo:
     x ∈ [0, 1]  posición horizontal (proporción del ancho del escenario)
     y ∈ [0, 1]  profundidad (0 = primer plano, 1 = fondo de la sala)
   Los actores se escalan con la profundidad (perspectiva 2.5D).

   Controles:
     · Teclado: flechas o WASD para caminar; E, Enter o Espacio para
       interactuar con el punto cercano. Los puntos interactivos son botones:
       también se alcanzan con Tab (el personaje camina solo hasta ellos).
     · Ratón / táctil: tocar el suelo para caminar hasta ese punto; tocar un
       punto interactivo para ir y usarlo.
     · Táctil: joystick virtual y botón de acción.
   El bucle de animación solo corre mientras el personaje se mueve.
   ========================================================================= */
(function (RS) {
  'use strict';

  var h = RS.util.h;
  var FLOOR_BOTTOM = 2;    // % de la altura del escenario donde empieza el suelo
  var FLOOR_DEPTH = 25;    // % de altura que ocupa la profundidad del suelo
  var SPEED_X = 0.30;      // ancho de escenario por segundo
  var SPEED_Y = 0.62;      // profundidad por segundo
  var NEAR = 0.085;        // distancia para poder interactuar
  var MIN_X = 0.05, MAX_X = 0.95;

  var W = {
    stage: null, layer: null, player: null, guardian: null,
    x: 0.15, y: 0.3, facing: 1,
    target: null,           // { x, y, hotspot }
    keys: {}, joy: { x: 0, y: 0 },
    enabled: false, hotspots: [], near: null,
    raf: null, last: 0, walking: false,
    guardianPos: null, objectiveEl: null, actionBtn: null, joyEl: null, bubble: null,
    // entidades vivas (v1.3)
    villains: [], orbs: [], bolts: [], ent: null, lastSpell: 0, lastSpellReal: 0, cdTimer: 0, lastTouch: 0, clock: 0, spellBtn: null
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function depthScale(y) { return 1 - 0.3 * y; }

  function place(el, x, y, extraScale) {
    if (!el) return;
    el.style.left = (x * 100).toFixed(3) + '%';
    el.style.bottom = (FLOOR_BOTTOM + y * FLOOR_DEPTH).toFixed(3) + '%';
    el.style.setProperty('--depth-scale', (depthScale(y) * (extraScale || 1)).toFixed(3));
    el.style.zIndex = String(20 + Math.round((1 - y) * 60));
  }

  /* v1.4: lo que se mueve en cada fotograma (personaje y villanos) se coloca
     con la propiedad `translate` en píxeles en lugar de left/bottom en %.
     Así el navegador solo recompone la capa (GPU) y no recalcula el diseño. */
  function placeFast(el, x, y) {
    if (!el) return;
    var p = el.parentElement, w = p ? p.clientWidth : 0, h = p ? p.clientHeight : 0;
    if (!w || !h) { place(el, x, y); return; }
    if (el.style.left !== '0px') { el.style.left = '0px'; el.style.bottom = '0px'; }
    el.style.translate = 'calc(-50% + ' + (x * w).toFixed(1) + 'px) ' + (-(FLOOR_BOTTOM + y * FLOOR_DEPTH) / 100 * h).toFixed(1) + 'px';
    el.style.setProperty('--depth-scale', depthScale(y).toFixed(3));
    el.style.zIndex = String(20 + Math.round((1 - y) * 60));
  }

  /* ---------- Distancias (la profundidad cuenta menos que el ancho) ---------- */
  function dist(ax, ay, bx, by) { var dx = ax - bx, dy = (ay - by) * 0.45; return Math.sqrt(dx * dx + dy * dy); }

  /* ---------- Bucle de movimiento ---------- */
  function schedule() {
    if (W.raf !== null) return;
    if (!W.last) W.last = performance.now(); // el primer fotograma también usa el tiempo real
    W.raf = requestAnimationFrame(tick);
  }

  function tick(t) {
    W.raf = null;
    // Movimiento basado en tiempo real: misma velocidad con 60 o con 10 fotogramas por segundo
    // (solo se limita un salto enorme, p. ej. al volver de otra pestaña).
    var dt = W.last ? Math.min(0.25, Math.max(0, (t - W.last) / 1000)) : 0.016;
    W.last = t;
    var vx = 0, vy = 0;
    if (W.enabled && !W.autopilot) {   // v1.6: con piloto automático se ignoran teclado y joystick
      vx = (W.keys.right ? 1 : 0) - (W.keys.left ? 1 : 0) + W.joy.x;
      vy = (W.keys.up ? 1 : 0) - (W.keys.down ? 1 : 0) + W.joy.y;
    }
    var manual = Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05;
    if (manual) W.target = null;
    else if (W.target) {
      var dx = W.target.x - W.x, dy = W.target.y - W.y;
      // tiempo que necesita cada eje; ambos llegan a la vez (trayectoria recta)
      var T = Math.max(Math.abs(dx) / SPEED_X, Math.abs(dy) / SPEED_Y);
      if (T <= dt) {
        var tg = W.target; W.target = null;
        W.x = tg.x; W.y = tg.y; vx = vy = 0;
        render();
        if (tg.hotspot) { faceTowards(tg.hotspot.x); arrive(tg.hotspot); }
      } else {
        vx = dx / SPEED_X / T;
        vy = dy / SPEED_Y / T;
        if (Math.abs(dx) > 0.002) setFacing(dx > 0 ? 1 : -1);
      }
    }
    var mag = Math.sqrt(vx * vx + vy * vy);
    if (manual && mag > 1) { vx /= mag; vy /= mag; }
    // v1.4: arranque y frenado suaves (inercia breve) para que el paso se sienta natural
    var k = Math.min(1, dt * (manual || W.target ? 14 : 18));
    W.svx = (W.svx || 0) + (vx - (W.svx || 0)) * k;
    W.svy = (W.svy || 0) + (vy - (W.svy || 0)) * k;
    if (W.target) { W.svx = vx; W.svy = vy; } // las rutas automáticas llegan exactas
    vx = W.svx; vy = W.svy;
    if (Math.abs(vx) < 0.02 && Math.abs(vy) < 0.02) { W.svx = W.svy = 0; }
    var moving = Math.abs(vx) > 0.02 || Math.abs(vy) > 0.02;
    if (moving) {
      W.x = clamp(W.x + vx * SPEED_X * dt, MIN_X, maxX());
      W.y = clamp(W.y + vy * SPEED_Y * dt, 0, 1);
      if (Math.abs(vx) > 0.08) setFacing(vx > 0 ? 1 : -1);
    }
    setWalking(moving);
    render();
    // v1.9: nubecitas de polvo y chispas bajo los pies al caminar
    if (moving && W.player && RS.FX && RS.FX.burst) {
      W.dustT = (W.dustT || 0) + dt;
      if (W.dustT > 0.14) {
        W.dustT = 0;
        var pr = W.player.getBoundingClientRect();
        RS.FX.burst(pr.left + pr.width * (W.facing < 0 ? 0.62 : 0.38), pr.bottom - pr.height * 0.03, ['#C9B79C', '#8B7A66', '#FFD76A'], 5, 1.2);
      }
    }
    updateNear();
    var alive = updateEntities(dt);
    // continúa el mismo bucle (sin reiniciar el reloj) mientras haya movimiento o entidades activas
    if (moving || W.target || manual || alive) { if (W.raf === null) W.raf = requestAnimationFrame(tick); }
    else W.last = 0;
  }

  /* ---------- Entidades: villanos, gemas y hechizos ---------- */
  var VC = (RS.CONFIG && RS.CONFIG.villain) || { hp: 2, speed: 0.07, touchCooldownMs: 1600, spellCooldownMs: 550 };
  function updateEntities(dt) {
    if (!W.enabled) return false;
    W.clock += dt;
    var any = false, now = W.clock * 1000;
    // gemas: se recogen al pasar por encima
    W.orbs.forEach(function (o) {
      if (o.taken) return;
      if (dist(W.x, W.y, o.x, o.y) < 0.055) {
        o.taken = true;
        o.el.classList.add('taken');
        setTimeout(function () { if (o.el.parentNode) o.el.parentNode.removeChild(o.el); }, 600);
        if (W.ent && W.ent.onOrb) W.ent.onOrb(o);
      }
    });
    // villanos: patrullan y persiguen si el personaje está cerca
    W.villains.forEach(function (v) {
      if (v.dead) return;
      any = true;
      var d = dist(W.x, W.y, v.x, v.y);
      var chase = d < 0.22;
      var speed = VC.speed * (chase ? 1.35 : 1);
      if (chase) {
        var dx = W.x - v.x, dy = W.y - v.y, m = Math.sqrt(dx * dx + dy * dy) || 1;
        v.x = clamp(v.x + dx / m * speed * dt, v.x0 - v.range * 1.6, v.x0 + v.range * 1.6);
        v.y = clamp(v.y + dy / m * speed * 1.6 * dt, Math.max(0, v.y0 - 0.25), Math.min(1, v.y0 + 0.25));
        v.dir = dx >= 0 ? 1 : -1;
      } else {
        v.x += v.dir * speed * dt;
        if (v.x > v.x0 + v.range) { v.x = v.x0 + v.range; v.dir = -1; }
        if (v.x < v.x0 - v.range) { v.x = v.x0 - v.range; v.dir = 1; }
        v.y += (v.y0 - v.y) * Math.min(1, dt * 0.8);
      }
      placeFast(v.el, v.x, v.y);
      v.el.classList.toggle('face-left', v.dir < 0);
      v.el.classList.toggle('chasing', chase);
      // contacto: quita energía (con enfriamiento) y empuja al personaje
      if (d < 0.06 && now - W.lastTouch > VC.touchCooldownMs) {
        W.lastTouch = now;
        var push = W.x >= v.x ? 1 : -1;
        W.x = clamp(W.x + push * 0.07, MIN_X, maxX()); // el destino se conserva: el personaje retoma el camino
        render();
        if (W.player) { W.player.classList.remove('hurt'); void W.player.offsetWidth; W.player.classList.add('hurt'); }
        if (W.ent && W.ent.onTouch) W.ent.onTouch(v);
      }
    });
    // hechizos en vuelo
    for (var i = W.bolts.length - 1; i >= 0; i--) {
      var b = W.bolts[i];
      var px = b.x;
      b.x += b.dir * 0.95 * dt;
      b.life -= dt;
      // colisión por barrido: se comprueba todo el tramo recorrido en este fotograma,
      // así un fotograma lento (rayo que avanza mucho) no atraviesa al villano
      var lo = Math.min(px, b.x) - 0.045, hi = Math.max(px, b.x) + 0.045;
      var hit = null;
      W.villains.forEach(function (v) {
        if (v.dead || Math.abs(v.y - b.y) >= 0.2 || v.x < lo || v.x > hi) return;
        if (!hit || Math.abs(v.x - px) < Math.abs(hit.x - px)) hit = v; // el más cercano en la trayectoria
      });
      if (hit) b.x = hit.x;
      place(b.el, b.x, b.y);
      if (hit || b.life <= 0 || b.x < 0 || b.x > 1) {
        if (hit) hitVillain(hit);
        b.el.classList.add('pop');
        (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300); })(b.el);
        W.bolts.splice(i, 1);
      }
      any = true;
    }
    return any;
  }

  function hitVillain(v) {
    v.hp -= 1;
    v.el.classList.remove('hit'); void v.el.offsetWidth; v.el.classList.add('hit');
    var bar = v.el.querySelector('.v-hp span');
    if (bar) bar.style.width = Math.max(0, v.hp / v.maxHp * 100) + '%';
    v.el.setAttribute('data-hp', Math.max(0, v.hp));
    // número flotante «−1» sobre el villano
    var dmg = h('span', { className: 'v-dmg', 'aria-hidden': 'true', text: '−1' });
    v.el.appendChild(dmg);
    setTimeout(function () { if (dmg.parentNode) dmg.parentNode.removeChild(dmg); }, 800);
    if (W.ent && W.ent.onHit) W.ent.onHit(v);
    if (v.hp <= 0) {
      v.dead = true;
      if (W.spellBtn && !W.villains.some(function (o) { return !o.dead; })) W.spellBtn.hidden = true;
      v.el.classList.add('defeated');
      setTimeout(function () { if (v.el.parentNode) v.el.parentNode.removeChild(v.el); }, 900);
      if (W.ent && W.ent.onDefeat) W.ent.onDefeat(v);
    }
  }

  /* Desmaius: lanza un rayo en la dirección en la que mira el personaje. */
  function castSpell() {
    if (!W.enabled || !W.layer) return false;
    // La recarga se mide con el reloj del mundo y con el tiempo real: si el bucle
    // está parado (sin villanos vivos) el reloj del mundo no avanza, pero el real sí.
    var now = W.clock * 1000, real = performance.now();
    var ready = !W.lastSpell || now - W.lastSpell >= VC.spellCooldownMs || real - W.lastSpellReal >= VC.spellCooldownMs;
    if (!ready) return false;
    W.lastSpell = now || 1; W.lastSpellReal = real;
    if (W.spellBtn) {
      var btn = W.spellBtn;
      btn.style.setProperty('--cd', VC.spellCooldownMs + 'ms');
      btn.classList.remove('recharging'); void btn.offsetWidth; btn.classList.add('recharging');
      clearTimeout(W.cdTimer);
      W.cdTimer = setTimeout(function () { btn.classList.remove('recharging'); }, VC.spellCooldownMs);
    }
    var el = h('span', { className: 'bolt' + (W.facing < 0 ? ' left' : ''), 'aria-hidden': 'true' });
    var b = { x: W.x + W.facing * 0.04, y: W.y, dir: W.facing, life: 0.75, el: el };
    place(el, b.x, b.y);
    W.layer.appendChild(el);
    W.bolts.push(b);
    if (W.player) { W.player.classList.remove('casting'); void W.player.offsetWidth; W.player.classList.add('casting'); setTimeout(function () { W.player.classList.remove('casting'); }, 700); }
    if (W.ent && W.ent.onCast) W.ent.onCast();
    schedule();
    return true;
  }

  function clearEntities() {
    W.villains.forEach(function (v) { if (v.el.parentNode) v.el.parentNode.removeChild(v.el); });
    W.orbs.forEach(function (o) { if (o.el.parentNode) o.el.parentNode.removeChild(o.el); });
    W.bolts.forEach(function (b) { if (b.el.parentNode) b.el.parentNode.removeChild(b.el); });
    W.villains = []; W.orbs = []; W.bolts = []; W.ent = null;
    if (W.spellBtn) W.spellBtn.hidden = true;
  }

  /* El personaje no atraviesa al guardián. */
  function maxX() {
    if (!W.guardianPos) return MAX_X;
    var dy = Math.abs(W.y - W.guardianPos.y);
    return dy < 0.4 ? Math.min(MAX_X, W.guardianPos.x - 0.11) : MAX_X;
  }

  function render() {
    placeFast(W.player, W.x, W.y);
    if (RS.FX && RS.FX.cameraParallax) RS.FX.cameraParallax((W.x - 0.5) * 2, (0.5 - W.y) * 0.6);
  }
  // las posiciones en píxeles se recalculan al cambiar el tamaño de la ventana
  window.addEventListener('resize', function () { if (W.player && W.player.isConnected) render(); });

  function setFacing(f) {
    if (f === W.facing) return;
    W.facing = f;
    if (W.player) W.player.classList.toggle('face-left', f < 0);
  }
  function faceTowards(x) { setFacing(x >= W.x ? 1 : -1); }

  function setWalking(on) {
    if (on === W.walking) return;
    W.walking = on;
    if (W.player) W.player.classList.toggle('walking', on);
    if (on && RS.Audio) stepSound();
  }
  var stepTimer = null;
  function stepSound() {
    if (stepTimer) return;
    stepTimer = setInterval(function () {
      if (!W.walking) { clearInterval(stepTimer); stepTimer = null; return; }
      RS.Audio.play('step');
    }, 300);
  }

  /* ---------- Puntos interactivos ---------- */
  function hotspotEl(hs) {
    var b = h('button', { type: 'button', className: 'hotspot hs-' + (hs.kind || 'rune'), dataset: { id: hs.id } }, [
      h('span', { className: 'hs-floor', 'aria-hidden': 'true' }),
      h('span', { className: 'hs-beam', 'aria-hidden': 'true' }),
      h('span', { className: 'hs-icon', 'aria-hidden': 'true', html: hs.icon || '' }),
      h('span', { className: 'hs-label' }, [h('span', { className: 'hs-title' }), h('span', { className: 'hs-prompt', 'aria-hidden': 'true' })])
    ]);
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!W.enabled) return;
      approach(hs.id);
    });
    return b;
  }

  function syncHotspot(hs) {
    var b = hs.el;
    b.classList.remove('is-active', 'is-locked', 'is-done', 'is-open');
    b.classList.add('is-' + (hs.state || 'active'));
    b.querySelector('.hs-title').textContent = hs.label || '';
    var stateText = { active: '', locked: ' (bloqueado)', done: ' (completado)', open: '' }[hs.state || 'active'] || '';
    b.setAttribute('aria-label', (hs.label || '') + stateText + (hs.state === 'locked' ? '' : '. Pulsa para ir y ' + (hs.verb || 'examinar') + '.'));
    b.hidden = hs.state === 'hidden';
    place(b, hs.x, hs.y, hs.scale || 1);
  }

  function get(id) { for (var i = 0; i < W.hotspots.length; i++) if (W.hotspots[i].id === id) return W.hotspots[i]; return null; }

  /* Lugar donde se detiene el personaje para usar un punto. */
  function standPoint(hs) {
    var side = hs.standSide || (W.x <= hs.x ? -1 : 1);
    var off = hs.standOffset === undefined ? 0.07 : hs.standOffset;
    var x = clamp(hs.x + side * off, MIN_X, MAX_X);
    if (W.guardianPos && x > W.guardianPos.x - 0.11 && Math.abs(hs.y - W.guardianPos.y) < 0.4) x = hs.x - off;
    return { x: x, y: clamp(hs.standY === undefined ? hs.y : hs.standY, 0, 1) };
  }

  function approach(id) {
    var hs = get(id);
    if (!hs || hs.state === 'hidden') return;
    if (hs.state === 'locked') { if (hs.onLocked) hs.onLocked(); return; }
    if (hs.state === 'done') { if (hs.onDone) hs.onDone(); return; }
    var p = standPoint(hs);
    if (dist(W.x, W.y, hs.x, hs.y) <= NEAR + 0.02) { faceTowards(hs.x); arrive(hs); return; }
    W.target = { x: p.x, y: p.y, hotspot: hs };
    showMarker(p.x, p.y);
    schedule();
  }

  function arrive(hs) {
    setWalking(false);
    updateNear();
    if (hs.state === 'locked') { if (hs.onLocked) hs.onLocked(); return; }
    if (hs.onUse && W.enabled) {
      if (W.player) { W.player.classList.remove('interact'); void W.player.offsetWidth; W.player.classList.add('interact'); }
      hs.onUse(hs);
    }
  }

  function updateNear() {
    var best = null, bd = 1e9;
    W.hotspots.forEach(function (hs) {
      if (hs.state === 'hidden' || hs.state === 'locked' || hs.state === 'done') return;
      var d = dist(W.x, W.y, hs.x, hs.y);
      if (d < bd) { bd = d; best = hs; }
    });
    var near = best && bd <= NEAR + 0.03 ? best : null;
    if (near !== W.near) {
      if (W.near && W.near.el) W.near.el.classList.remove('is-near');
      W.near = near;
      if (near) {
        near.el.classList.add('is-near');
        near.el.querySelector('.hs-prompt').textContent = (isTouch() ? 'Toca para ' : 'E · ') + (near.verb || 'examinar');
      }
    }
    // el botón táctil de acción se actualiza siempre (también al reactivar el control)
    if (W.actionBtn) {
      W.actionBtn.hidden = !(near && W.enabled);
      if (near) W.actionBtn.setAttribute('aria-label', (near.verb || 'Examinar') + ': ' + near.label);
    }
  }

  function interactNear() {
    if (!W.enabled || !W.near) return false;
    approach(W.near.id);
    return true;
  }

  /* ---------- Marcador de destino ---------- */
  function showMarker(x, y) {
    if (!W.layer) return;
    var m = h('span', { className: 'tap-marker', 'aria-hidden': 'true' });
    place(m, x, y);
    W.layer.appendChild(m);
    setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 700);
  }

  /* ---------- Entrada ---------- */
  var KEYMAP = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' };
  function typingTarget(e) {
    var tag = (e.target.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target.isContentEditable);
  }
  function onKeyDown(e) {
    if (!W.enabled || typingTarget(e) || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = KEYMAP[e.key.toLowerCase()];
    if (k) {
      // Las flechas no deben mover el foco ni desplazar la página mientras se camina.
      if (e.target.closest && e.target.closest('.rune-group, .stage-center')) return;
      e.preventDefault();
      if (!W.keys[k]) { W.keys[k] = true; schedule(); }
      return;
    }
    var key = e.key.toLowerCase();
    var onButton = e.target.closest && e.target.closest('button, a, [role="button"]');
    if (key === 'f' && W.villains.length) { if (castSpell()) e.preventDefault(); return; }
    if (key === 'e' || ((key === 'enter' || key === ' ') && !onButton)) {
      if (interactNear()) e.preventDefault();
    }
  }
  function onKeyUp(e) {
    var k = KEYMAP[(e.key || '').toLowerCase()];
    if (k) W.keys[k] = false;
  }
  function releaseAll() { W.keys = {}; W.joy.x = 0; W.joy.y = 0; if (W.joyEl) W.joyEl.classList.remove('active'); }

  function onStagePointer(e) {
    if (!W.enabled || W.autopilot || e.button > 0) return;
    // solo el suelo/escenario: no paneles, botones, HUD ni joystick
    if (e.target.closest('.stage-center > *, .hotspot, .joystick, .world-action, .world-spell, .villain, button, a, input, .enemy-bar')) return;
    var r = W.stage.getBoundingClientRect();
    var fromBottom = (r.bottom - e.clientY) / r.height * 100;
    var y = clamp((fromBottom - FLOOR_BOTTOM) / FLOOR_DEPTH, 0, 1);
    var x = clamp((e.clientX - r.left) / r.width, MIN_X, MAX_X);
    W.target = { x: x, y: y, hotspot: null };
    showMarker(x, y);
    schedule();
  }

  /* ---------- Joystick virtual (táctil) ---------- */
  function buildJoystick() {
    var knob = h('span', { className: 'joy-knob' });
    var joy = h('div', { className: 'joystick', 'aria-hidden': 'true' }, [h('span', { className: 'joy-ring' }), knob]);
    var pid = null;
    function move(e) {
      var r = joy.getBoundingClientRect(), R = r.width / 2;
      var dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
      var m = Math.sqrt(dx * dx + dy * dy), lim = R * 0.62;
      if (m > lim) { dx = dx / m * lim; dy = dy / m * lim; }
      knob.style.translate = dx.toFixed(1) + 'px ' + dy.toFixed(1) + 'px';
      W.joy.x = Math.abs(dx) / lim < 0.18 ? 0 : dx / lim;
      W.joy.y = Math.abs(dy) / lim < 0.18 ? 0 : -dy / lim;
      schedule();
    }
    joy.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (!W.enabled) return;
      pid = e.pointerId; joy.setPointerCapture(pid); joy.classList.add('active'); W.target = null; move(e);
    });
    joy.addEventListener('pointermove', function (e) { if (e.pointerId === pid) move(e); });
    function end(e) { if (e.pointerId !== pid) return; pid = null; knob.style.translate = '0 0'; W.joy.x = 0; W.joy.y = 0; joy.classList.remove('active'); }
    joy.addEventListener('pointerup', end);
    joy.addEventListener('pointercancel', end);
    return joy;
  }

  function isTouch() {
    return document.documentElement.classList.contains('touch') ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  }

  /* ---------- Globo de diálogo sobre un actor ---------- */
  function say(actorEl, text, ms) {
    if (!W.layer || !actorEl) return;
    if (W.bubble && W.bubble.parentNode) W.bubble.parentNode.removeChild(W.bubble);
    var b = h('div', { className: 'speech-bubble', role: 'status' }, [h('p', { text: text })]);
    W.bubble = b;
    W.layer.appendChild(b);
    var r = actorEl.getBoundingClientRect(), sr = W.stage.getBoundingClientRect();
    var cx = (r.left + r.width / 2 - sr.left) / sr.width * 100;
    b.style.left = clamp(cx, 14, 86) + '%';
    b.style.bottom = ((sr.bottom - r.top) / sr.height * 100 + 1).toFixed(2) + '%';
    setTimeout(function () { b.classList.add('out'); setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 400); }, ms || 4200);
  }

  /* ======================================================================
     API pública
     ====================================================================== */
  RS.World = {
    /* Se llama una vez al arrancar. */
    mount: function (opts) {
      W.stage = opts.stage; W.layer = opts.layer; W.player = opts.player; W.guardian = opts.guardian;
      W.actionBtn = h('button', { type: 'button', className: 'world-action', hidden: true }, [h('span', { className: 'wa-icon', 'aria-hidden': 'true', text: '✦' }), h('span', { className: 'wa-text', text: 'Usar' })]);
      W.actionBtn.addEventListener('click', function (e) { e.stopPropagation(); interactNear(); });
      W.joyEl = buildJoystick();
      W.spellBtn = h('button', { type: 'button', className: 'world-spell', hidden: true, 'aria-label': 'Lanzar Desmaius (tecla F)' }, [h('span', { className: 'ws-icon', 'aria-hidden': 'true', text: 'ϟ' }), h('span', { className: 'ws-text', text: 'Desmaius' })]);
      W.spellBtn.addEventListener('click', function (e) { e.stopPropagation(); castSpell(); });
      W.objectiveEl = h('div', { className: 'objective', role: 'status', 'aria-live': 'polite', hidden: true }, [
        h('span', { className: 'obj-tag', text: 'Objetivo' }), h('span', { className: 'obj-text' }),
        h('span', { className: 'obj-help', 'aria-hidden': 'true' })
      ]);
      W.stage.appendChild(W.objectiveEl);
      W.stage.appendChild(W.joyEl);
      W.stage.appendChild(W.actionBtn);
      W.stage.appendChild(W.spellBtn);
      document.addEventListener('keydown', onKeyDown);
      document.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', releaseAll);
      W.stage.addEventListener('pointerdown', onStagePointer);
      // Detecta el primer toque para mostrar los controles táctiles.
      window.addEventListener('touchstart', function () { document.documentElement.classList.add('touch'); }, { passive: true, once: true });
    },

    /* Configura una sala: posición inicial, guardián y puntos interactivos. */
    setup: function (cfg) {
      this.clear();
      W.x = cfg.start ? cfg.start.x : 0.15;
      W.y = cfg.start ? cfg.start.y : 0.3;
      // En pantallas táctiles el personaje empieza fuera de la zona del joystick (esquina inferior izquierda).
      var sr = W.stage.getBoundingClientRect();
      if (sr.width && isTouch()) W.x = Math.max(W.x, Math.min(0.34, 170 / sr.width));
      W.facing = 1; if (W.player) W.player.classList.remove('face-left');
      W.guardianPos = cfg.guardian || null;
      if (W.guardian) {
        W.guardian.hidden = !cfg.guardian;
        if (cfg.guardian) place(W.guardian, cfg.guardian.x, cfg.guardian.y);
      }
      (cfg.hotspots || []).forEach(function (hs) {
        hs.el = hotspotEl(hs);
        W.hotspots.push(hs);
        W.layer.appendChild(hs.el);
        syncHotspot(hs);
      });
      render();
      updateNear();
    },

    hotspot: function (id, patch) {
      var hs = get(id);
      if (!hs) return null;
      if (patch) { for (var k in patch) hs[k] = patch[k]; syncHotspot(hs); updateNear(); }
      return hs;
    },

    clear: function () {
      W.hotspots.forEach(function (hs) { if (hs.el && hs.el.parentNode) hs.el.parentNode.removeChild(hs.el); });
      W.hotspots = []; W.near = null; W.target = null;
      clearEntities();
      if (W.bubble && W.bubble.parentNode) W.bubble.parentNode.removeChild(W.bubble);
      releaseAll(); setWalking(false);
      if (W.actionBtn) W.actionBtn.hidden = true;
      this.objective(null);
    },

    /* Activa o desactiva el control del personaje (p. ej., con un panel abierto). */
    enable: function (on) {
      W.enabled = !!on;
      if (!on) {
        releaseAll(); W.target = null; setWalking(false);
        if (W.bubble && W.bubble.parentNode) W.bubble.parentNode.removeChild(W.bubble);
      }
      if (W.stage) W.stage.classList.toggle('exploring', W.enabled);
      if (W.spellBtn) W.spellBtn.hidden = !(on && W.villains.some(function (v) { return !v.dead; }));
      updateNear();
      if (on && W.villains.length) schedule();
      if (W.actionBtn && !on) W.actionBtn.hidden = true;
    },
    isEnabled: function () { return W.enabled; },
    /* v1.6: el personaje se mueve solo (modo Automático) */
    autopilot: function (on) { W.autopilot = !!on; if (on) releaseAll(); },

    objective: function (text) {
      if (!W.objectiveEl) return;
      W.objectiveEl.hidden = !text;
      W.objectiveEl.querySelector('.obj-text').textContent = text || '';
      var vil = W.villains.some(function (v) { return !v.dead; });
      W.objectiveEl.querySelector('.obj-help').textContent = isTouch() ? 'Toca el suelo o usa el joystick' + (vil ? ' · toca a un villano para atacar' : '') : 'Flechas / WASD · E interactuar' + (vil ? ' · F Desmaius' : '');
      if (text) { W.objectiveEl.classList.remove('pop'); void W.objectiveEl.offsetWidth; W.objectiveEl.classList.add('pop'); }
    },

    /* Hace caminar al personaje hasta un punto y luego usa el punto interactivo. */
    approach: approach,
    walkTo: function (x, y, cb) {
      W.target = { x: clamp(x, MIN_X, MAX_X), y: clamp(y, 0, 1), hotspot: cb ? { x: x, y: y, onUse: cb, state: 'active' } : null };
      schedule();
    },
    interact: interactNear,
    /* Entidades de la sala: { villains:[{id,kind,x,y,range}], orbs:[{id,x,y}], onTouch, onOrb, onHit, onDefeat, onCast } */
    setEntities: function (cfg) {
      clearEntities();
      W.ent = cfg;
      (cfg.orbs || []).forEach(function (o) {
        var el = h('span', { className: 'orb', 'aria-hidden': 'true' }, [h('span', { className: 'orb-core' })]);
        var ob = { id: o.id, x: o.x, y: o.y, el: el, taken: false };
        place(el, o.x, o.y);
        W.layer.appendChild(el);
        W.orbs.push(ob);
      });
      (cfg.villains || []).forEach(function (v) {
        var el = RS.Villains ? RS.Villains.element(v.kind) : h('div', { className: 'villain' });
        var vl = { id: v.id, kind: v.kind, x: v.x, y: v.y, x0: v.x, y0: v.y, range: v.range || 0.12, dir: 1, hp: VC.hp, maxHp: VC.hp, el: el, dead: false };
        place(el, v.x, v.y);
        el.addEventListener('pointerdown', function (e) { e.stopPropagation(); if (!W.enabled || vl.dead) return; setFacing(vl.x >= W.x ? 1 : -1); castSpell(); });
        W.layer.appendChild(el);
        W.villains.push(vl);
      });
      if (W.spellBtn) W.spellBtn.hidden = !(W.enabled && W.villains.length);
      if (W.enabled) schedule();
    },
    castSpell: castSpell,
    villains: function () { return W.villains.map(function (v) { return { id: v.id, kind: v.kind, x: v.x, y: v.y, hp: v.hp, dead: v.dead }; }); },
    orbs: function () { return W.orbs.map(function (o) { return { id: o.id, x: o.x, y: o.y, taken: o.taken }; }); },
    face: function (dir) { setFacing(dir < 0 ? -1 : 1); },
    say: say,
    position: function () { return { x: W.x, y: W.y, facing: W.facing }; },
    /* Coloca al personaje sin animación (p. ej., al volver de un panel). */
    teleport: function (x, y) { W.x = clamp(x, MIN_X, MAX_X); W.y = clamp(y, 0, 1); render(); updateNear(); },
    nearId: function () { return W.near ? W.near.id : null; },
    isTouch: isTouch,
    /* Solo para pruebas automáticas: simula `ms` milisegundos de juego en pasos de `step` ms
       (permite comprobar que la velocidad no depende de los fotogramas por segundo). */
    _simulate: function (ms, step) {
      step = step || 16;
      var t = 1000;
      W.last = t;
      for (var e = 0; e < ms; e += step) {
        if (W.raf !== null) { cancelAnimationFrame(W.raf); W.raf = null; }
        t += step;
        tick(t);
      }
      if (W.raf !== null) { cancelAnimationFrame(W.raf); W.raf = null; }
      W.last = 0;
    },
    _press: function (dir, on) { W.keys[dir] = !!on; },
    _state: W
  };
})(window.RS = window.RS || {});

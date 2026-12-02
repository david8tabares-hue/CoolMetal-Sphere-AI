/* =========================================================================
   Razona STEAM — v2.3 · Personajes vivos e interactivos
   - Compañero en cada desafío: piensa, celebra, se lamenta y reacciona al tocarlo.
   - Tocar al personaje o al guardián dispara animaciones, emojis y sonidos.
   - Animaciones «de espera» (saltito, mirar, girar la varita, saludar).
   No modifica la puntuación ni la lógica de juego: solo presentación.
   ========================================================================= */
(function () {
  'use strict';
  var RS = window.RS = window.RS || {};

  function $(id) { return document.getElementById(id); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function reduced() { return RS.FX && RS.FX.isReduced && RS.FX.isReduced(); }
  function play(n) { try { if (RS.Audio) RS.Audio.play(n); } catch (e) { /* sin audio */ } }
  function inGame() { var a = $('screen-game'); return !!(a && a.classList.contains('is-active')); }
  function pulse(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, ms || 1200);
  }

  /* Emoji que salta desde un elemento */
  function popEmoji(el, emoji, opts) {
    if (!el || reduced()) return;
    opts = opts || {};
    var r = el.getBoundingClientRect();
    var n = document.createElement('span');
    n.className = 'bd-pop';
    n.setAttribute('aria-hidden', 'true');
    n.textContent = emoji;
    n.style.left = (r.left + r.width * (opts.x != null ? opts.x : 0.5)) + 'px';
    n.style.top = (r.top + r.height * (opts.y != null ? opts.y : 0.15)) + 'px';
    n.style.setProperty('--dx', ((Math.random() - 0.5) * 80).toFixed(0) + 'px');
    document.body.appendChild(n);
    setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 1300);
  }
  function popMany(el, list, n) { for (var i = 0; i < n; i++) (function (k) { setTimeout(function () { popEmoji(el, pick(list), { x: 0.3 + Math.random() * 0.4 }); }, k * 110); })(i); }

  /* ---------------- Compañero dentro del panel del desafío ---------------- */
  var THINK = ['🤔', '💭', '🧐', '💡'];
  var CHEER = ['🎉', '⭐', '✨', '🙌', '🥳'];
  var OOPS = ['😵', '😅', '🙈'];
  var TAPS = ['💪', '✨', '🧠', '😄', '🚀', '🎨', '⚡'];

  function buddyFor(article) {
    if (!article || article.querySelector('.ch-buddy')) return;
    var s = RS.Game && RS.Game.session;
    if (!s || !RS.Characters || !RS.Characters.portrait) return;
    var b = document.createElement('div');
    b.className = 'ch-buddy is-thinking';
    b.setAttribute('aria-hidden', 'true');
    var face = document.createElement('span');
    face.className = 'chb-face';
    try { face.appendChild(RS.Characters.portrait(s.characterId)); } catch (e) { return; }
    var bubble = document.createElement('span');
    bubble.className = 'chb-bubble';
    bubble.setAttribute('aria-hidden', 'true');
    bubble.textContent = pick(THINK);
    b.appendChild(face); b.appendChild(bubble);
    b.addEventListener('click', function (ev) {
      ev.stopPropagation();
      pulse(b, 'is-tapped', 700);
      bubble.textContent = pick(TAPS);
      popEmoji(b, pick(TAPS), { y: 0 });
      play(pick(['boing', 'pop']));
    });
    article.appendChild(b);
    // cambia de «pensamiento» mientras espera la respuesta
    var t = setInterval(function () {
      if (!b.isConnected) { clearInterval(t); return; }
      if (b.classList.contains('is-thinking')) bubble.textContent = pick(THINK);
    }, 2600);
  }

  function buddyMood(kind) {
    var b = document.querySelector('#stage-center .ch-buddy');
    if (!b) return;
    var bubble = b.querySelector('.chb-bubble');
    b.classList.remove('is-thinking', 'is-yay', 'is-oops');
    void b.offsetWidth;
    b.classList.add(kind === 'ok' ? 'is-yay' : 'is-oops');
    if (bubble) bubble.textContent = pick(kind === 'ok' ? CHEER : OOPS);
    if (kind === 'ok') popMany(b, CHEER, 4);
    setTimeout(function () {
      if (!b.isConnected) return;
      b.classList.remove('is-yay', 'is-oops');
      b.classList.add('is-thinking');
    }, 1800);
  }

  /* ---------------- Tocar a los personajes del escenario ---------------- */
  var PLAYER_MOVES = ['tap-jump', 'tap-twirl', 'tap-dance'];
  var PLAYER_EMOJI = { 'tap-jump': ['⭐', '✨'], 'tap-twirl': ['🌀', '✨', '💫'], 'tap-dance': ['🎵', '🎶', '💃'] };
  var GUARD_LINES = ['¡Tú puedes!', '¡Piensa paso a paso!', '¡Qué buen equipo!', '¡La ciencia es magia!', '¡Sigue así!', '¡Me encanta tu curiosidad!'];

  function onStageTap(ev) {
    if (!inGame()) return;
    var pl = ev.target.closest && ev.target.closest('#stage-player');
    var gd = ev.target.closest && ev.target.closest('#stage-guardian');
    if (pl) {
      var mv = pick(PLAYER_MOVES);
      pulse(pl, mv, 1100);
      popMany(pl, PLAYER_EMOJI[mv], 3);
      play(mv === 'tap-dance' ? 'coin' : (mv === 'tap-twirl' ? 'star' : 'boing'));
      if (RS.FX && RS.FX.burstAt && !reduced()) RS.FX.burstAt(pl.querySelector('.figure') || pl, ['#FFC93C', '#FFFFFF', '#F472B6', '#38BDF8'], 18);
      hideTapHint();
    } else if (gd) {
      pulse(gd, 'tap-wave', 1200);
      popEmoji(gd, pick(['👋', '😄', '✨']));
      play('pop');
      if (RS.World && RS.World.say) RS.World.say(gd, pick(GUARD_LINES), 1800);
      hideTapHint();
    }
  }

  /* Pista visual «¡tócame!» la primera vez */
  var hintShown = false, hintEl = null;
  function showTapHint() {
    if (hintShown || reduced()) return;
    var pl = $('stage-player');
    if (!pl || pl.hidden) return;
    hintShown = true;
    hintEl = document.createElement('span');
    hintEl.className = 'bd-tap-hint';
    hintEl.setAttribute('aria-hidden', 'true');
    hintEl.textContent = '👆 ¡Tócame!';
    pl.appendChild(hintEl);
    setTimeout(hideTapHint, 6000);
  }
  function hideTapHint() { if (hintEl && hintEl.parentNode) hintEl.parentNode.removeChild(hintEl); hintEl = null; }

  /* ---------------- Animaciones de espera ---------------- */
  var IDLE_PLAYER = ['idle-hop', 'idle-look', 'idle-wand'];
  function idleTick() {
    if (!inGame() || reduced() || document.hidden) return;
    var pl = $('stage-player'), gd = $('stage-guardian');
    if (pl && !pl.hidden && !pl.classList.contains('walking') && !pl.classList.contains('cheer') && !pl.classList.contains('sad')) {
      var mv = pick(IDLE_PLAYER);
      pulse(pl, mv, 1400);
      if (mv === 'idle-wand') popEmoji(pl, '✨', { x: 0.85, y: 0.45 });
    }
    if (gd && !gd.hidden && Math.random() < 0.5) pulse(gd, pick(['idle-wave', 'idle-hop']), 1400);
  }


  /* ---------------- v2.4 · Momentos héroe: el personaje en grande ---------------- */
  var heroBusy = null;
  function heroMoment(kind) {
    var s = RS.Game && RS.Game.session;
    if (!s || !RS.Characters || reduced()) return;
    if (heroBusy && heroBusy.parentNode) heroBusy.parentNode.removeChild(heroBusy);
    var wrap = document.createElement('div');
    wrap.className = 'hero-moment hm-' + kind;
    wrap.setAttribute('aria-hidden', 'true');
    var rays = document.createElement('div'); rays.className = 'hm-rays'; wrap.appendChild(rays);
    var me = RS.Characters.figure(s.characterId, { wandGlow: kind === 'bad' ? '#F87171' : '#FFD76A' });
    me.classList.add('hm-fig', 'hm-me');
    wrap.appendChild(me);
    if (kind === 'bad') {
      var ring = document.createElement('div'); ring.className = 'hm-dizzy';
      ['⭐', '💫', '⭐', '💫'].forEach(function (e, i) { var st = document.createElement('span'); st.textContent = e; st.style.setProperty('--k', i); ring.appendChild(st); });
      me.appendChild(ring);
      var drop = document.createElement('span'); drop.className = 'hm-drop'; drop.textContent = '💧'; me.appendChild(drop);
    } else {
      var spark = document.createElement('div'); spark.className = 'hm-spark';
      for (var i = 0; i < 10; i++) { var sp = document.createElement('i'); sp.style.setProperty('--a', (i * 36) + 'deg'); spark.appendChild(sp); }
      me.appendChild(spark);
    }
    if (kind === 'win') {
      var room = RS.CONFIG && RS.CONFIG.rooms ? RS.CONFIG.rooms[s.roomIndex] : null;
      if (room && room.guardian && RS.Characters.get(room.guardian)) {
        var gd = RS.Characters.figure(room.guardian, { facing: 'left' });
        gd.classList.add('hm-fig', 'hm-guard');
        wrap.appendChild(gd);
      }
    }
    document.body.appendChild(wrap);
    heroBusy = wrap;
    if (kind === 'ok') play('zap');
    var life = kind === 'win' ? 2600 : (kind === 'bad' ? 1300 : 1700);
    setTimeout(function () { wrap.classList.add('hm-out'); }, life - 350);
    setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); if (heroBusy === wrap) heroBusy = null; }, life);
  }


  /* ---------------- v2.5 · Expresiones, habla y elenco del menú ---------------- */
  function talk(el, ms) {
    if (!el || reduced()) return;
    el.classList.add('talking');
    clearTimeout(el._talkT);
    el._talkT = setTimeout(function () { el.classList.remove('talking'); }, ms || 1800);
  }
  function wireTalking() {
    // los personajes mueven la boca cuando aparece su globo de texto
    if (RS.World && RS.World.say && !RS.World.say._talk) {
      var orig = RS.World.say;
      RS.World.say = function (actor, text, ms) { talk(actor, Math.min(ms || 2400, 600 + String(text || '').length * 45)); return orig.apply(this, arguments); };
      RS.World.say._talk = true;
    }
    // y los retratos de los diálogos hablan mientras se lee la frase
    var center = $('stage-center');
    if (center && window.MutationObserver) {
      new MutationObserver(function () {
        var pt = center.querySelector('.dlg-portrait:not(.talk-done)');
        if (!pt) return;
        pt.classList.add('talk-done');
        var txt = (center.querySelector('.dlg-text') || {}).textContent || '';
        talk(pt, Math.min(4200, 900 + txt.length * 40));
        var who = pt.querySelector('.portrait');
        var gd = $('stage-guardian');
        if (gd && !gd.hidden) talk(gd, Math.min(4200, 900 + txt.length * 40));
      }).observe(center, { childList: true, subtree: true });
    }
  }
  function hudFace(kind) {
    var hp = $('hud-portrait');
    if (!hp) return;
    var c = kind === 'ok' ? 'expr-happy' : 'expr-sad';
    pulse(hp, c, 1600);
  }
  var EXPR = ['expr-happy', 'expr-wow', 'expr-happy'];
  function exprTick() {
    if (reduced() || document.hidden) return;
    if (inGame()) {
      var gd = $('stage-guardian');
      if (gd && !gd.hidden && Math.random() < 0.6) pulse(gd, pick(EXPR), 1300);
      var pl = $('stage-player');
      if (pl && !pl.hidden && Math.random() < 0.4 && !pl.classList.contains('sad')) pulse(pl, 'expr-happy', 1100);
    }
    var menu = $('screen-menu');
    if (menu && menu.classList.contains('is-active')) {
      var slots = menu.querySelectorAll('.mc-slot');
      if (slots.length) {
        // «ola» del elenco: saltan uno tras otro
        Array.prototype.forEach.call(slots, function (sl, i) { setTimeout(function () { pulse(sl, 'mc-hop', 950); }, i * 140); });
      }
    }
  }
  function onMenuTap(ev) {
    var sl = ev.target.closest && ev.target.closest('.mc-slot');
    if (!sl) return;
    pulse(sl, 'mc-hop', 950);
    popMany(sl, ['✨', '⭐', '🎉', '💫'], 3);
    play(pick(['boing', 'pop', 'star']));
  }

  /* ---------------- Conexión ---------------- */
  function init() {
    var center = $('stage-center');
    if (center && window.MutationObserver) {
      new MutationObserver(function () {
        var art = center.querySelector('.challenge');
        if (art) buddyFor(art);
      }).observe(center, { childList: true });
    }
    var stage = $('stage') || document;
    stage.addEventListener('click', onStageTap);
    if (RS.Events) {
      RS.Events.on('answer:correct', function () { buddyMood('ok'); heroMoment('ok'); hudFace('ok'); pulse($('stage-guardian'), 'expr-happy', 1600); });
      RS.Events.on('answer:wrong', function (e) { buddyMood('bad'); hudFace('bad'); pulse($('stage-guardian'), 'expr-sad', 1400); if (!(RS.Game.session && RS.Game.session.finishedAt)) heroMoment('bad'); });
      RS.Events.on('crystal:obtain', function (e) { if (e && e.state === 'active') setTimeout(function () { heroMoment('win'); }, 300); });
      RS.Events.on('state:change', function (e) {
        if (e && e.to === 'GREAT_HALL') setTimeout(showTapHint, 2500);
      });
    }
    setInterval(idleTick, 5200);
    setInterval(exprTick, 4300);
    wireTalking();
    document.addEventListener('click', onMenuTap);
  }

  RS.Buddies = { pop: popEmoji, mood: buddyMood, hero: heroMoment };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

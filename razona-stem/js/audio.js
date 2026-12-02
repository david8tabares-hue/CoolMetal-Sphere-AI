/* =========================================================================
   RAZONA STEM — audio.js
   Identidad sonora 100 % original sintetizada con Web Audio API (no se usa
   la banda sonora oficial ni archivos externos). El audio solo se inicia
   después de una interacción del usuario. Controles independientes:
   volumen general, música, efectos y silencio total.
   El sonido nunca es indispensable para comprender un desafío.
   ========================================================================= */
(function (RS) {
  'use strict';

  var ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
  var prefs = null;
  var musicMode = null, musicTimer = null, musicStep = 0;

  function hz(semi) { return 440 * Math.pow(2, (semi - 69) / 12); } // número MIDI → Hz

  function ensure() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.connect(master);
      // búfer de ruido para viento, puertas y truenos
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      applyPrefs();
      return true;
    } catch (e) { ctx = null; return false; }
  }

  function applyPrefs() {
    if (!ctx || !prefs) return;
    var t = ctx.currentTime;
    master.gain.setTargetAtTime(prefs.muted ? 0 : prefs.masterVolume, t, 0.05);
    musicBus.gain.setTargetAtTime(prefs.musicOn ? prefs.musicVolume * 0.55 : 0, t, 0.1);
    sfxBus.gain.setTargetAtTime(prefs.sfxOn ? prefs.sfxVolume : 0, t, 0.05);
  }

  /* ---------- Primitivas de síntesis ---------- */
  /* Solo se sintetiza con el contexto en marcha: así no se acumulan sonidos
     mientras el navegador lo mantiene suspendido por falta de gesto. */
  function running() { return !!ctx && ctx.state === 'running'; }

  function tone(o) {
    if (!running()) return;
    var t = ctx.currentTime + (o.delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.dur || 0.3));
    if (o.detune) osc.detune.value = o.detune;
    var a = o.attack || 0.01, dur = o.dur || 0.3, vol = o.vol === undefined ? 0.2 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var node = g;
    if (o.filter) {
      var f = ctx.createBiquadFilter();
      f.type = o.filter.type || 'lowpass';
      f.frequency.value = o.filter.freq || 1200;
      f.Q.value = o.filter.q || 0.7;
      osc.connect(f); f.connect(g);
    } else osc.connect(g);
    node.connect(o.bus || sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.05);
    return osc;
  }

  function noise(o) {
    if (!running()) return;
    var t = ctx.currentTime + (o.delay || 0);
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var f = ctx.createBiquadFilter();
    f.type = o.ftype || 'bandpass';
    f.frequency.setValueAtTime(o.freq || 800, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + (o.dur || 0.5));
    f.Q.value = o.q || 1;
    var g = ctx.createGain();
    var dur = o.dur || 0.5, vol = o.vol || 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  /* ---------- Efectos sonoros ---------- */
  var SFX = {
    click: function () { tone({ freq: 880, to: 660, dur: 0.08, vol: 0.06, type: 'triangle' }); },
    hover: function () { tone({ freq: 1320, dur: 0.06, vol: 0.025, type: 'sine' }); },
    // paso suave sobre piedra (ruido filtrado muy corto)
    step: function () { noise({ freq: 420 + Math.random() * 120, to: 160, dur: 0.07, vol: 0.05, q: 1.4, ftype: 'lowpass' }); },
    // destello al acercarse a un punto interactivo
    sparkle: function () { tone({ freq: hz(88), dur: 0.25, vol: 0.03 }); tone({ freq: hz(95), dur: 0.3, vol: 0.02, delay: 0.06 }); },
    door: function () {
      noise({ freq: 300, to: 120, dur: 1.1, vol: 0.18, q: 3 });
      tone({ freq: 90, to: 60, dur: 0.9, vol: 0.12, type: 'sawtooth', filter: { freq: 400 } });
    },
    unlock: function () {
      tone({ freq: 1200, dur: 0.06, vol: 0.12, type: 'square', filter: { freq: 3000 } });
      tone({ freq: 800, dur: 0.08, vol: 0.12, type: 'square', delay: 0.08, filter: { freq: 2500 } });
      SFX.door();
    },
    spell: function () {
      tone({ freq: 400, to: 1600, dur: 0.45, vol: 0.12, type: 'sine' });
      [0, 0.06, 0.12, 0.18].forEach(function (d, i) { tone({ freq: 1800 + i * 300, dur: 0.25, vol: 0.05, delay: d + 0.15 }); });
    },
    attack: function () {
      noise({ freq: 2000, to: 400, dur: 0.5, vol: 0.2, q: 0.8 });
      tone({ freq: 220, to: 880, dur: 0.35, vol: 0.14, type: 'sawtooth', filter: { freq: 2400 } });
      tone({ freq: 70, dur: 0.6, vol: 0.2, delay: 0.3, type: 'sine' });
    },
    crystal: function () {
      [72, 79, 84, 91].forEach(function (n, i) { tone({ freq: hz(n), dur: 1.2, vol: 0.08, delay: i * 0.09, type: 'sine' }); tone({ freq: hz(n) * 2.01, dur: 0.8, vol: 0.03, delay: i * 0.09 }); });
    },
    bubble: function () {
      for (var i = 0; i < 6; i++) tone({ freq: 300 + Math.random() * 500, to: 900 + Math.random() * 600, dur: 0.09, vol: 0.05, delay: i * 0.08 + Math.random() * 0.05 });
    },
    mechanism: function () {
      for (var i = 0; i < 5; i++) noise({ freq: 2500, dur: 0.05, vol: 0.12, q: 6, delay: i * 0.11 });
      tone({ freq: 110, to: 160, dur: 0.6, vol: 0.08, type: 'square', filter: { freq: 500 } });
    },
    correct: function () {
      [67, 71, 74, 79].forEach(function (n, i) { tone({ freq: hz(n), dur: 0.5, vol: 0.09, delay: i * 0.07, type: 'triangle' }); });
    },
    error: function () {
      tone({ freq: 196, to: 165, dur: 0.45, vol: 0.08, type: 'triangle' });
      noise({ freq: 400, to: 200, dur: 0.6, vol: 0.05, q: 0.5 });
    },
    hint: function () { tone({ freq: hz(81), dur: 0.6, vol: 0.06 }); tone({ freq: hz(88), dur: 0.6, vol: 0.04, delay: 0.1 }); },
    achievement: function () {
      [76, 79, 83, 88].forEach(function (n, i) { tone({ freq: hz(n), dur: 0.7, vol: 0.07, delay: i * 0.1, type: 'triangle' }); });
    },
    victory: function () {
      [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79]].forEach(function (ch, i) {
        ch.forEach(function (n) { tone({ freq: hz(n), dur: 1.1, vol: 0.06, delay: i * 0.45, type: 'triangle' }); });
      });
    },
    thunder: function () {
      noise({ freq: 180, to: 60, dur: 2.4, vol: 0.25, q: 0.6, ftype: 'lowpass', attack: 0.05 });
    },
    whoosh: function () { noise({ freq: 600, to: 2400, dur: 0.6, vol: 0.12, q: 1.2 }); },
    curse: function () {
      tone({ freq: 140, to: 70, dur: 1.4, vol: 0.14, type: 'sawtooth', filter: { freq: 700 } });
      noise({ freq: 900, to: 200, dur: 1.2, vol: 0.12, q: 2 });
    },
    shatter: function () {
      for (var i = 0; i < 10; i++) tone({ freq: 2000 + Math.random() * 3000, dur: 0.3, vol: 0.04, delay: Math.random() * 0.4 });
      noise({ freq: 3000, to: 800, dur: 0.6, vol: 0.12, q: 0.7 });
    },
    shield: function () { tone({ freq: 300, to: 900, dur: 0.6, vol: 0.1, type: 'sine' }); tone({ freq: 450, to: 1350, dur: 0.6, vol: 0.05, delay: 0.05 }); },
    heal: function () { [64, 67, 71, 76].forEach(function (n, i) { tone({ freq: hz(n), dur: 0.6, vol: 0.06, delay: i * 0.12, type: 'sine' }); }); },
    weak: function () { tone({ freq: 220, to: 110, dur: 1.2, vol: 0.08, type: 'triangle' }); },
    /* v1.12 · más sonidos */
    zap: function () { tone({ freq: 300, to: 2400, dur: 0.32, vol: 0.09, type: 'sawtooth', filter: { freq: 3000 } }); noise({ freq: 1500, to: 5000, dur: 0.3, vol: 0.05, q: 2 }); },
    impact: function () { tone({ freq: 180, to: 60, dur: 0.25, vol: 0.18, type: 'sine' }); noise({ freq: 2500, to: 600, dur: 0.25, vol: 0.1, q: 0.8 }); },
    pop: function () { tone({ freq: 500 + Math.random() * 200, to: 1200, dur: 0.09, vol: 0.06, type: 'sine' }); },
    boing: function () { tone({ freq: 330, to: 110, dur: 0.45, vol: 0.1, type: 'triangle' }); tone({ freq: 160, to: 230, dur: 0.25, vol: 0.06, type: 'sine', delay: 0.18 }); },
    fanfare: function () {
      [[72, 0], [76, 0.1], [79, 0.2], [84, 0.32]].forEach(function (n) { tone({ freq: hz(n[0]), dur: 0.45, vol: 0.08, delay: n[1], type: 'square', filter: { freq: 2600 } }); });
      tone({ freq: hz(84), dur: 0.9, vol: 0.05, delay: 0.32, type: 'triangle' });
    },
    coin: function () { tone({ freq: hz(88), dur: 0.08, vol: 0.06, type: 'square', filter: { freq: 4000 } }); tone({ freq: hz(93), dur: 0.25, vol: 0.06, delay: 0.07, type: 'square', filter: { freq: 4000 } }); },
    star: function () { [84, 88, 91, 96].forEach(function (n, i) { tone({ freq: hz(n), dur: 0.35, vol: 0.06, delay: i * 0.05, type: 'triangle' }); }); },
    tick: function () { tone({ freq: 1800, dur: 0.03, vol: 0.03, type: 'square', filter: { freq: 3500 } }); },
    heartbeat: function () { tone({ freq: 70, to: 50, dur: 0.16, vol: 0.2, type: 'sine' }); tone({ freq: 65, to: 45, dur: 0.18, vol: 0.16, type: 'sine', delay: 0.22 }); },
    drum: function () { tone({ freq: 120, to: 50, dur: 0.3, vol: 0.2, type: 'sine' }); noise({ freq: 200, to: 80, dur: 0.25, vol: 0.12, q: 0.6, ftype: 'lowpass' }); tone({ freq: 120, to: 50, dur: 0.3, vol: 0.16, type: 'sine', delay: 0.16 }); },
    laugh: function () { for (var i = 0; i < 5; i++) { tone({ freq: 210 - i * 12, to: 150 - i * 10, dur: 0.16, vol: 0.09, type: 'sawtooth', delay: i * 0.2, filter: { freq: 900, q: 4 } }); } }
  };

  /* ---------- Música ambiental generativa ---------- */
  var PROGRESSIONS = {
    ambient: { chords: [[50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 53, 57], [48, 55, 60, 64]], beat: 4.2, arp: true, cutoff: 900 },
    battle: { chords: [[45, 52, 57, 60], [44, 51, 56, 59], [41, 48, 53, 56], [43, 50, 55, 58]], beat: 2.4, arp: false, pulse: true, cutoff: 700 },
    victory: { chords: [[48, 55, 60, 64], [53, 60, 65, 69], [55, 62, 67, 71], [48, 55, 60, 67]], beat: 3, arp: true, cutoff: 1600, drums: 'march', lead: true },
    // v2.1: banda sonora con ritmo — aventura (salas) y épica (duelo final)
    adventure: { chords: [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61]], beat: 2.4, arp: true, cutoff: 1400, drums: 'groove', lead: true, bass: true },
    epic: { chords: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 56]], beat: 1.9, arp: false, pulse: true, cutoff: 1100, drums: 'epic', lead: true, bass: true }
  };
  /* Batería sintetizada: bombo, caja y platillo con ruido filtrado */
  function kick(d) { tone({ freq: 140, to: 42, dur: 0.32, vol: 0.22, type: 'sine', delay: d, bus: musicBus }); }
  function snare(d) { noise({ freq: 1800, to: 900, dur: 0.18, vol: 0.09, q: 0.7, delay: d, bus: musicBus }); tone({ freq: 210, to: 160, dur: 0.1, vol: 0.05, type: 'triangle', delay: d, bus: musicBus }); }
  function hat(d, v) { noise({ freq: 8000, dur: 0.05, vol: v || 0.025, q: 1.5, ftype: 'highpass', delay: d, bus: musicBus }); }
  var LEAD_STEPS = [0, 2, 4, 2, 5, 4, 2, 0];

  function musicTick() {
    if (!running() || !musicMode) return;
    var p = PROGRESSIONS[musicMode];
    var chord = p.chords[musicStep % p.chords.length];
    chord.forEach(function (n, i) {
      tone({ freq: hz(n), dur: p.beat * 1.15, vol: 0.045, attack: p.beat * 0.35, type: i === 0 ? 'triangle' : 'sawtooth',
        detune: (i % 2 ? 6 : -6), filter: { freq: p.cutoff }, bus: musicBus });
    });
    if (p.arp) {
      for (var k = 0; k < 4; k++) {
        if (Math.random() < 0.65) tone({ freq: hz(chord[k % chord.length] + 24), dur: 1.4, vol: 0.022, delay: k * p.beat / 4, bus: musicBus });
      }
    }
    if (p.pulse) {
      for (var j = 0; j < 4; j++) tone({ freq: hz(chord[0] - 12), dur: 0.35, vol: 0.07, delay: j * p.beat / 4, type: 'triangle', filter: { freq: 300 }, bus: musicBus });
    }
    if (musicMode === 'ambient' && Math.random() < 0.15) noise({ freq: 500, to: 900, dur: 3, vol: 0.02, q: 0.4, bus: musicBus, attack: 1.2 });
    var e8 = p.beat / 8;
    if (p.drums) {
      for (var s8 = 0; s8 < 8; s8++) {
        var d = s8 * e8;
        if (p.drums === 'groove') { if (s8 === 0 || s8 === 5) kick(d); if (s8 === 2 || s8 === 6) snare(d); hat(d, s8 % 2 ? 0.015 : 0.025); }
        else if (p.drums === 'epic') { if (s8 % 2 === 0) kick(d); if (s8 === 2 || s8 === 6) snare(d); if (s8 === 7) snare(d + e8 / 2); hat(d, 0.03); }
        else if (p.drums === 'march') { if (s8 === 0 || s8 === 4) kick(d); if (s8 === 2 || s8 === 6 || s8 === 7) snare(d); }
      }
    }
    if (p.bass) {
      for (var b4 = 0; b4 < 4; b4++) tone({ freq: hz(chord[0] - 12 + (b4 === 3 ? 7 : 0)), dur: e8 * 1.8, vol: 0.09, delay: b4 * e8 * 2, type: 'sawtooth', filter: { freq: 420 }, bus: musicBus });
    }
    if (p.lead) {   // melodía: un motivo que cambia con cada acorde
      var scale = [chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[3] + 12, chord[0] + 24, chord[1] + 24];
      for (var l = 0; l < 8; l++) {
        if ((musicStep + l) % 3 === 2 && Math.random() < 0.5) continue;
        var n = scale[(LEAD_STEPS[l] + musicStep) % scale.length];
        tone({ freq: hz(n), dur: e8 * 0.9, vol: 0.035, delay: l * e8, type: 'square', filter: { freq: 2200 }, bus: musicBus });
      }
    }
    musicStep += 1;
  }

  RS.Audio = {
    init: function (p) { prefs = p; },
    /* Debe llamarse dentro de un gesto del usuario (clic, tecla, toque). */
    unlock: function () {
      if (!ensure()) return false;
      if (ctx.state === 'suspended') {
        try { ctx.resume().then(function () { if (musicMode) musicTick(); }).catch(function () { /* sin gesto válido */ }); } catch (e) { /* nada */ }
      }
      return true;
    },
    isReady: function () { return !!ctx; },
    setPrefs: function (p) { prefs = p; applyPrefs(); },
    /* v2.0: arpegio que sube de tono con cada acierto seguido (combo) */
    combo: function (n) {
      if (!running() || !prefs || prefs.muted || !prefs.sfxOn) return;
      var base = 72 + Math.min(12, Math.max(0, (n || 1) - 1) * 2);
      [0, 4, 7, 12].forEach(function (s, i) { tone({ freq: hz(base + s), dur: 0.22, vol: 0.06, delay: i * 0.05, type: 'triangle' }); });
    },
    play: function (name) {
      if (!running() || !prefs || prefs.muted || !prefs.sfxOn) return;
      var fn = SFX[name];
      if (fn) { try { fn(); } catch (e) { /* ignorar */ } }
    },
    music: function (mode) {
      if (mode === musicMode) return;
      musicMode = mode || null;
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
      if (!ctx || !musicMode) return;
      musicStep = 0;
      musicTick();
      musicTimer = setInterval(musicTick, PROGRESSIONS[musicMode].beat * 1000);
    },
    currentMusic: function () { return musicMode; }
  };
})(window.RS = window.RS || {});

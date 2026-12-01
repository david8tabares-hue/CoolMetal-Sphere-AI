/* =========================================================================
   RAZONA STEM — game-state.js
   1) RS.Events : bus de eventos internos.
   2) RS.State  : máquina de estados centralizada (sección 49).
   3) RS.Game   : motor de la partida (selección de preguntas, intentos,
                  energía, cristales, habilidades, batalla final, desenlaces).
   Toda modificación del estado de la partida pasa por RS.Game para evitar
   variables contradictorias entre archivos. La interfaz solo lee y reacciona.
   ========================================================================= */
(function (RS) {
  'use strict';

  var C = RS.CONFIG;
  var U = RS.util;

  /* ======================================================================
     1. Bus de eventos
     ====================================================================== */
  var listeners = {};
  RS.Events = {
    on: function (name, fn) { (listeners[name] = listeners[name] || []).push(fn); return fn; },
    off: function (name, fn) {
      if (!listeners[name]) return;
      listeners[name] = listeners[name].filter(function (f) { return f !== fn; });
    },
    emit: function (name, data) {
      (listeners[name] || []).slice().forEach(function (fn) {
        try { fn(data); } catch (e) { if (window.console) console.error('[RS evento ' + name + ']', e); }
      });
    },
    /* Nombres de eventos internos documentados (sección 49). */
    NAMES: ['game:start', 'scene:change', 'question:present', 'answer:confirm', 'answer:correct', 'answer:wrong',
      'hint:use', 'ability:use', 'crystal:obtain', 'achievement:unlock', 'game:finish', 'energy:change', 'energy:depleted']
  };

  /* ======================================================================
     2. Máquina de estados
     ====================================================================== */
  var MAIN = ['BOOT', 'MAIN_MENU', 'PLAYER_SETUP', 'CHARACTER_SELECTION', 'INTRO', 'GREAT_HALL', 'LIBRARY', 'POTIONS',
    'FORBIDDEN_FOREST', 'ROOM_OF_REQUIREMENT', 'ART_GALLERY', 'FINAL_BATTLE', 'ENDING', 'RESULTS', 'TEACHER_MODE', 'EXPIRED', 'DEFEATED'];
  var COMPLEMENTARY = ['SETTINGS', 'HELP', 'MAP', 'LEADERBOARD', 'CREDITS'];
  var PLAY = ['INTRO', 'GREAT_HALL', 'LIBRARY', 'POTIONS', 'FORBIDDEN_FOREST', 'ROOM_OF_REQUIREMENT', 'ART_GALLERY', 'FINAL_BATTLE'];

  var TRANSITIONS = {
    BOOT: ['MAIN_MENU', 'RESULTS'],
    MAIN_MENU: ['PLAYER_SETUP', 'CHARACTER_SELECTION', 'TEACHER_MODE', 'RESULTS', 'EXPIRED'].concat(PLAY),
    PLAYER_SETUP: ['CHARACTER_SELECTION', 'MAIN_MENU', 'INTRO'],   // v1.8: modo automático empieza directo
    CHARACTER_SELECTION: ['INTRO', 'PLAYER_SETUP', 'MAIN_MENU'],
    INTRO: ['GREAT_HALL', 'EXPIRED', 'DEFEATED', 'MAIN_MENU'],
    GREAT_HALL: ['LIBRARY', 'EXPIRED', 'DEFEATED', 'MAIN_MENU'],
    LIBRARY: ['POTIONS', 'EXPIRED', 'DEFEATED', 'MAIN_MENU'],
    POTIONS: ['FORBIDDEN_FOREST', 'EXPIRED', 'DEFEATED', 'MAIN_MENU'],
    FORBIDDEN_FOREST: ['ROOM_OF_REQUIREMENT', 'EXPIRED', 'DEFEATED', 'MAIN_MENU'],
    ROOM_OF_REQUIREMENT: ['ART_GALLERY', 'EXPIRED', 'DEFEATED', 'MAIN_MENU'],
    ART_GALLERY: ['FINAL_BATTLE', 'EXPIRED', 'DEFEATED', 'MAIN_MENU'],   // v1.13: sala de Artes (STEAM)
    FINAL_BATTLE: ['ENDING', 'EXPIRED', 'DEFEATED', 'MAIN_MENU'],
    ENDING: ['RESULTS'],
    EXPIRED: ['RESULTS'],
    DEFEATED: ['RESULTS', 'INTRO', 'MAIN_MENU'],   // v1.4: energía agotada = partida perdida
    RESULTS: ['MAIN_MENU', 'PLAYER_SETUP', 'TEACHER_MODE'],
    TEACHER_MODE: ['MAIN_MENU', 'INTRO', 'RESULTS']
  };

  var current = 'BOOT';
  var overlays = [];

  RS.State = {
    MAIN: MAIN, COMPLEMENTARY: COMPLEMENTARY, PLAY: PLAY, TRANSITIONS: TRANSITIONS,
    get: function () { return current; },
    overlays: function () { return overlays.slice(); },
    isPlaying: function () { return PLAY.indexOf(current) !== -1; },
    canGo: function (next) { return (TRANSITIONS[current] || []).indexOf(next) !== -1; },
    go: function (next, data) {
      if (MAIN.indexOf(next) === -1) throw new Error('Estado desconocido: ' + next);
      if (next === current) return true;
      if (!this.canGo(next)) {
        if (window.console) console.warn('Transición inválida bloqueada: ' + current + ' → ' + next);
        return false;
      }
      var prev = current;
      current = next;
      RS.Events.emit('state:change', { from: prev, to: next, data: data });
      return true;
    },
    openOverlay: function (name) {
      if (COMPLEMENTARY.indexOf(name) === -1 || current === 'BOOT') return false;
      if (overlays.indexOf(name) === -1) overlays.push(name);
      RS.Events.emit('overlay:open', { name: name });
      return true;
    },
    closeOverlay: function (name) {
      overlays = overlays.filter(function (o) { return o !== name; });
      RS.Events.emit('overlay:close', { name: name });
    },
    _reset: function () { current = 'BOOT'; overlays = []; } // usado por las pruebas
  };

  /* ======================================================================
     3. Motor de la partida
     ====================================================================== */
  var submitting = false;

  function now() { return Date.now(); }

  function newProgress() {
    return { status: 'pending', attempts: 0, answers: [], helped: false, hintShown: false, extraShown: false,
      eliminated: [], lastPenalty: 0, helps: [] };
  }

  /* Selecciona 2 preguntas por categoría del curso, sin repetir, en el orden
     de las salas: matemáticas, ciencia, ingeniería, tecnología, final. */
  function selectQuestions(grade, rng) {
    var ids = [];
    C.categoryOrder.forEach(function (cat) {
      var pool = RS.QuestionBank.byGradeAndCategory(grade, cat);
      var picked = U.shuffle(pool, rng).slice(0, C.challengesPerCategory);
      picked.forEach(function (q) { ids.push(q.id); });
    });
    return ids;
  }

  function optionOrders(ids, rng) {
    var orders = {};
    ids.forEach(function (id) {
      var q = RS.QuestionBank.get(id);
      if (!q.options || !q.options.length || q.type === 'toggles') return;
      var base = q.options.map(function (o) { return o.id; });
      var order = q.shuffleOptions ? U.shuffle(base, rng) : base;
      // En ordenamiento, nunca presentar la secuencia ya resuelta.
      if (q.type === 'ordering') {
        var guard = 0;
        while (order.join('|') === q.correctAnswer.join('|') && guard++ < 20) order = U.shuffle(base, rng);
      }
      orders[id] = order;
    });
    return orders;
  }

  /* Completa los campos añadidos en v1.3 en partidas guardadas antes. */
  function migrate(s) {
    if (!s) return s;
    if (typeof s.gems !== 'number' || !isFinite(s.gems)) s.gems = C.rewards.startGems;
    s.gems = U.clamp(Math.floor(s.gems), 0, C.rewards.maxGems);
    if (typeof s.gemsEarned !== 'number' || !isFinite(s.gemsEarned)) s.gemsEarned = 0;
    if (!s.powerUses || typeof s.powerUses !== 'object' || Array.isArray(s.powerUses)) s.powerUses = {};
    s.amulet = !!s.amulet;
    if (typeof s.pausedAt !== 'number' || !isFinite(s.pausedAt)) s.pausedAt = null;
    if (typeof s.villainsDefeated !== 'number' || !isFinite(s.villainsDefeated)) s.villainsDefeated = 0;
    if (!s.rooms || typeof s.rooms !== 'object' || Array.isArray(s.rooms)) s.rooms = {};
    return s;
  }

  var Game = {
    migrate: migrate,
    session: null,

    /* ---------- Ciclo de vida ---------- */
    create: function (opts, rng) {
      rng = rng || Math.random;
      var grade = Number(opts.grade);
      if (!U.gradeById(grade)) throw new Error('Curso no válido');
      if (!RS.Characters.isPlayable(opts.characterId)) throw new Error('Personaje no válido');
      var ids = selectQuestions(grade, rng);
      var progress = {};
      ids.forEach(function (id) { progress[id] = newProgress(); });
      var crystals = {};
      C.crystalOrder.forEach(function (c) { crystals[c] = null; });
      var t = now();
      var timerEnabled = opts.mode === 'practice' ? !!opts.timerEnabled : true;
      return {
        schemaVersion: C.schemaVersion,
        id: U.uid(),
        mode: opts.mode === 'practice' ? 'practice' : 'normal',
        timerEnabled: timerEnabled,
        alias: String(opts.alias).slice(0, C.aliasMaxLength),
        grade: grade,
        characterId: opts.characterId,
        startedAt: t,
        endAt: timerEnabled ? t + C.gameDurationMs : null,
        pausedAt: null,        // v1.4: reloj congelado durante diálogos
        finishedAt: null,
        expired: false,
        questionIds: ids,
        optionOrders: optionOrders(ids, rng),
        progress: progress,
        currentIndex: 0,
        roomIndex: 0,
        roomPhase: 'intro',
        introDone: false,
        tutorialDone: false,
        energy: C.energy.start,
        crystals: crystals,
        ability: { used: false, armed: false, kind: null },
        voldemortHp: C.voldemort.hp,
        achievements: [],
        streak: 0,
        outcome: null,
        resultSaved: false,
        // v1.3: recompensas, poderes y exploración
        gems: C.rewards.startGems,
        gemsEarned: 0,
        powerUses: {},
        amulet: false,
        villainsDefeated: 0,
        rooms: {}
      };
    },

    start: function (opts, rng) {
      this.session = this.create(opts, rng);
      submitting = false;
      this.save();
      RS.Events.emit('game:start', { session: this.session });
      return this.session;
    },

    restore: function (s) {
      migrate(s);
      this.session = s;
      submitting = false;
      return s;
    },

    save: function () {
      if (this.session) RS.Storage.saveSession(this.session);
    },

    clear: function () {
      this.session = null;
      submitting = false;
      RS.Storage.clearSession();
    },

    /* ---------- Consultas ---------- */
    question: function (index) {
      var s = this.session;
      if (!s || index < 0 || index >= s.questionIds.length) return null;
      return RS.QuestionBank.get(s.questionIds[index]);
    },
    currentQuestion: function () { return this.session ? this.question(this.session.currentIndex) : null; },
    progressOf: function (id) { return this.session ? this.session.progress[id] : null; },
    optionOrder: function (id) {
      var s = this.session, q = RS.QuestionBank.get(id);
      if (s && s.optionOrders && s.optionOrders[id]) return s.optionOrders[id].slice();
      return q && q.options ? q.options.map(function (o) { return o.id; }) : [];
    },
    remainingMs: function () {
      var s = this.session;
      if (!s || !s.timerEnabled) return Infinity;
      return Math.max(0, s.endAt - (s.pausedAt || now()));
    },
    isExpired: function () {
      var s = this.session;
      return !!s && s.timerEnabled && !s.finishedAt && (s.pausedAt || now()) >= s.endAt;
    },
    isLocked: function () {
      var s = this.session;
      return !s || !!s.finishedAt || s.expired || this.isExpired();
    },
    activeCrystals: function () {
      var s = this.session, n = 0;
      if (!s) return 0;
      C.crystalOrder.forEach(function (c) { if (s.crystals[c] === 'active') n++; });
      return n;
    },
    roomQuestionIndexes: function (roomIndex) {
      if (roomIndex < 1) return [];
      var start = (roomIndex - 1) * C.challengesPerCategory;
      return [start, start + 1];
    },
    roomStatus: function (i) {
      var s = this.session;
      if (!s) return 'locked';
      if (i < s.roomIndex) return 'completed';
      if (i === s.roomIndex) return s.roomPhase === 'complete' ? 'completed' : 'available';
      if (i === s.roomIndex + 1 && s.roomPhase === 'complete') return 'available';
      return 'locked';
    },
    finalCorrect: function () {
      var s = this.session, n = 0;
      if (!s) return 0;
      s.questionIds.forEach(function (id) {
        var q = RS.QuestionBank.get(id);
        if (q.category === 'final' && s.progress[id].status === 'correct') n++;
      });
      return n;
    },

    /* ---------- Energía ---------- */
    changeEnergy: function (delta, reason) {
      var s = this.session;
      var prev = s.energy;
      s.energy = U.clamp(prev + delta, C.energy.min, C.energy.max);
      var applied = s.energy - prev;
      RS.Events.emit('energy:change', { prev: prev, value: s.energy, delta: applied, reason: reason });
      if (s.energy === 0 && prev > 0) RS.Events.emit('energy:depleted', {});
      return applied;
    },

    /* ---------- Navegación de salas ---------- */
    enterRoom: function (index) {
      var s = this.session;
      if (!s || this.isLocked()) return false;
      // Solo se puede entrar a la sala actual o a la siguiente si la actual está completa.
      if (index === s.roomIndex) return true;
      if (index === s.roomIndex + 1 && s.roomPhase === 'complete') {
        s.roomIndex = index;
        s.roomPhase = 'intro';
        this.save();
        RS.Events.emit('scene:change', { room: C.rooms[index].id });
        return true;
      }
      return false;
    },
    setRoomPhase: function (phase) {
      if (!this.session) return;
      this.session.roomPhase = phase;
      this.save();
    },
    markIntroDone: function () { if (this.session) { this.session.introDone = true; this.save(); } },
    markTutorialDone: function () {
      var s = this.session;
      if (!s) return;
      s.tutorialDone = true;
      if (s.roomIndex === 0) s.roomPhase = 'complete';
      this.save();
    },

    /* ---------- Desafíos ---------- */
    presentQuestion: function () {
      var q = this.currentQuestion();
      if (q) RS.Events.emit('question:present', { question: q, index: this.session.currentIndex });
      return q;
    },

    submit: function (answer) {
      var s = this.session;
      var q = this.currentQuestion();
      if (!s || !q) return { ok: false, reason: 'no-question' };
      if (this.isLocked()) return { ok: false, reason: 'locked' };
      var p = s.progress[q.id];
      if (p.status !== 'pending') return { ok: false, reason: 'already-resolved' };
      if (submitting) return { ok: false, reason: 'busy' };
      if (!RS.Scoring.isAnswerComplete(q, answer)) return { ok: false, reason: 'incomplete' };
      submitting = true;
      try {
        RS.Events.emit('answer:confirm', { question: q, answer: answer });
        var correct = RS.Scoring.evaluate(q, answer);
        p.attempts += 1;
        p.answers.push(RS.QuestionBank.answerText(q, q.type === 'numeric' ? RS.Scoring.parseNumber(answer) : answer));
        var result = { ok: true, correct: correct, attempt: p.attempts, final: false, energyDelta: 0, shielded: false, unlocked: [] };
        if (correct) {
          p.status = 'correct';
          p.lastPenalty = 0;
          s.streak += 1;
          result.final = true;
          result.energyDelta = this.changeEnergy(C.energy.correct, 'correct');
          if (q.category === 'final') s.voldemortHp = Math.max(0, C.voldemort.hp - C.voldemort.damagePerCorrect * this.finalCorrect());
          result.points = RS.Scoring.questionScore(p);
          result.gems = this.addGems(p.attempts === 1 ? C.rewards.firstAttempt : C.rewards.secondAttempt, 'correct');
          if (s.streak > 0 && s.streak % 3 === 0) { result.streakBonus = this.addGems(C.rewards.streakBonus, 'streak'); }
          RS.Events.emit('answer:correct', { question: q, attempt: p.attempts, points: result.points });
        } else {
          s.streak = 0;
          if (s.ability.armed) {
            s.ability.armed = false;
            result.shielded = true;
            p.lastPenalty = 0;
            RS.Events.emit('ability:shield-used', { characterId: s.characterId });
          } else if (s.amulet) {
            s.amulet = false;
            result.shielded = true;
            p.lastPenalty = 0;
            RS.Events.emit('power:amulet-used', {});
          } else {
            result.energyDelta = this.changeEnergy(C.energy.wrong, 'wrong');
            p.lastPenalty = -result.energyDelta;
          }
          if (p.attempts >= C.maxAttempts) {
            p.status = 'failed';
            p.revealed = true;
            result.final = true;
          }
          RS.Events.emit('answer:wrong', { question: q, attempt: p.attempts, final: result.final });
        }
        result.unlocked = this.checkAchievements();
        this.save();
        return result;
      } finally {
        submitting = false;
      }
    },

    /* Avanza al siguiente desafío (solo si el actual ya se resolvió). */
    advance: function () {
      var s = this.session;
      var q = this.currentQuestion();
      if (!s || !q) return false;
      if (s.progress[q.id].status === 'pending') return false;
      s.currentIndex = Math.min(C.totalChallenges, s.currentIndex + 1);
      this.save();
      return true;
    },

    /* Pista general: −5 de energía y −15 puntos en la pregunta (una sola vez). */
    hint: function () {
      var s = this.session, q = this.currentQuestion();
      if (!s || !q || this.isLocked()) return { ok: false, reason: 'locked' };
      var p = s.progress[q.id];
      if (p.status !== 'pending') return { ok: false, reason: 'resolved' };
      if (p.hintShown) return { ok: true, text: q.hint, repeated: true };
      p.hintShown = true;
      p.helped = true;
      p.helps.push('pista');
      var d = this.changeEnergy(C.energy.hint, 'hint');
      RS.Events.emit('hint:use', { question: q });
      this.save();
      return { ok: true, text: q.hint, energyDelta: d };
    },

    /* ---------- Habilidad especial (una por partida) ---------- */
    abilityStatus: function () {
      var s = this.session;
      if (!s) return { ok: false, reason: 'Sin partida.' };
      var ch = RS.Characters.get(s.characterId);
      var kind = ch.ability.kind;
      if (s.ability.used) return { ok: false, reason: s.ability.armed ? 'Protección activa: se usará en tu próximo error.' : 'Ya utilizaste tu habilidad en esta partida.', kind: kind };
      if (this.isLocked()) return { ok: false, reason: 'La partida ha terminado.', kind: kind };
      var q = this.currentQuestion();
      var p = q ? s.progress[q.id] : null;
      var inChallenge = s.roomPhase === 'challenges' && q && p && p.status === 'pending';
      if (kind === 'heal') {
        if (s.energy >= C.energy.max) return { ok: false, reason: 'Tu energía ya está completa.', kind: kind };
        return { ok: true, kind: kind };
      }
      if (kind === 'shield') return { ok: true, kind: kind };
      if (!inChallenge) return { ok: false, reason: 'Disponible durante un desafío sin resolver.', kind: kind };
      if (kind === 'refund' && !(p.lastPenalty > 0)) return { ok: false, reason: 'Disponible después de un error en el desafío actual.', kind: kind };
      return { ok: true, kind: kind };
    },

    useAbility: function () {
      var st = this.abilityStatus();
      if (!st.ok) return st;
      var s = this.session, q = this.currentQuestion();
      var p = q ? s.progress[q.id] : null;
      var res = { ok: true, kind: st.kind };
      s.ability.used = true;
      s.ability.kind = st.kind;
      switch (st.kind) {
        case 'shield':
          s.ability.armed = true;
          break;
        case 'refund':
          res.energyDelta = this.changeEnergy(p.lastPenalty, 'protego');
          p.lastPenalty = 0;
          break;
        case 'heal':
          res.energyDelta = this.changeEnergy(C.energy.herbivicus, 'herbivicus');
          break;
        case 'reveal':
          p.extraShown = true; p.helped = true; p.helps.push('Revelio');
          res.text = q.extraHint;
          break;
        case 'eliminate':
          p.helped = true; p.helps.push('Lumos');
          if ((q.type === 'choice' || q.type === 'multi') && q.options.length >= 3) {
            var correctSet = q.type === 'choice' ? [q.correctAnswer] : q.correctAnswer;
            var order = this.optionOrder(q.id);
            var wrong = order.filter(function (id) { return correctSet.indexOf(id) === -1 && p.eliminated.indexOf(id) === -1; });
            var pick = wrong[Math.floor(Math.random() * wrong.length)];
            p.eliminated.push(pick);
            res.eliminated = pick;
          } else {
            p.extraShown = true;
            res.text = q.extraHint;
          }
          break;
      }
      RS.Events.emit('ability:use', { characterId: s.characterId, kind: st.kind, result: res });
      res.unlocked = this.checkAchievements();
      this.save();
      return res;
    },

    /* ---------- Gemas de poder (recompensas) ---------- */
    addGems: function (n, reason) {
      var s = this.session;
      if (!s || !n) return 0;
      var prev = s.gems;
      s.gems = U.clamp(prev + n, 0, C.rewards.maxGems);
      var applied = s.gems - prev;
      if (applied > 0) s.gemsEarned += applied;
      RS.Events.emit('gems:change', { prev: prev, value: s.gems, delta: applied, reason: reason });
      return applied;
    },
    power: function (id) {
      for (var i = 0; i < C.powers.length; i++) if (C.powers[i].id === id) return C.powers[i];
      return null;
    },
    powerStatus: function (id) {
      var s = this.session, pw = this.power(id);
      if (!s || !pw) return { ok: false, reason: 'Poder desconocido.' };
      if (this.isLocked()) return { ok: false, reason: 'La partida ha terminado.' };
      var used = s.powerUses[id] || 0;
      if (pw.limit && used >= pw.limit) return { ok: false, reason: 'Ya usaste ' + pw.name + ' ' + pw.limit + ' veces en esta partida.' };
      if (s.gems < pw.cost) return { ok: false, reason: 'Necesitas ' + pw.cost + ' gemas (tienes ' + s.gems + ').' };
      var q = this.currentQuestion(), p = q ? s.progress[q.id] : null;
      var inChallenge = s.roomPhase === 'challenges' && q && p && p.status === 'pending';
      if (id === 'potion' && s.energy >= C.energy.max) return { ok: false, reason: 'Tu energía ya está completa.' };
      if (id === 'amulet' && (s.amulet || s.ability.armed)) return { ok: false, reason: 'Ya tienes una protección activa.' };
      if (pw.when === 'challenge' && !inChallenge) return { ok: false, reason: 'Disponible con un desafío abierto y sin resolver.' };
      if (id === 'oracle') {
        var order = this.optionOrder(q.id);
        var left = order.filter(function (o) { return o !== q.correctAnswer && p.eliminated.indexOf(o) === -1; });
        if (left.length < 2) return { ok: false, reason: 'Ya quedan muy pocas alternativas.' };
      }
      if (id === 'skip' && q.category === 'final') return { ok: false, reason: 'En el duelo final no se puede saltar: ¡enfréntalo!' };
      return { ok: true };
    },
    usePower: function (id) {
      var st = this.powerStatus(id);
      if (!st.ok) return st;
      var s = this.session, pw = this.power(id), q = this.currentQuestion(), p = q ? s.progress[q.id] : null;
      s.gems -= pw.cost;
      s.powerUses[id] = (s.powerUses[id] || 0) + 1;
      var res = { ok: true, id: id };
      switch (id) {
        case 'potion': res.energyDelta = this.changeEnergy(25, 'potion'); break;
        case 'amulet': s.amulet = true; break;
        case 'oracle': {
          var order = this.optionOrder(q.id);
          var wrong = order.filter(function (o) { return o !== q.correctAnswer && p.eliminated.indexOf(o) === -1; });
          var pick = wrong[Math.floor(Math.random() * wrong.length)];
          p.eliminated.push(pick);
          p.helped = true; p.helps.push('Oráculo');
          res.eliminated = pick;
          break;
        }
        case 'skip':
          p.status = 'failed'; p.skipped = true; p.revealed = true;
          s.streak = 0;
          break;
      }
      RS.Events.emit('gems:change', { prev: s.gems + pw.cost, value: s.gems, delta: -pw.cost, reason: 'power' });
      RS.Events.emit('power:use', { id: id, result: res });
      res.unlocked = this.checkAchievements();
      this.save();
      return res;
    },

    /* ---------- Exploración: gemas de sala y villanos ---------- */
    roomState: function (roomId) {
      var s = this.session;
      if (!s) return { orbs: [], villains: [] };
      if (!s.rooms[roomId]) s.rooms[roomId] = { orbs: [], villains: [] };
      return s.rooms[roomId];
    },
    collectOrb: function (roomId, i) {
      if (!this.session || this.isLocked()) return { ok: false, gems: 0 };
      var r = this.roomState(roomId);
      if (r.orbs.indexOf(i) !== -1) return { ok: false, gems: 0 };
      r.orbs.push(i);
      var g = this.addGems(C.rewards.orb, 'orb');
      this.checkAchievements(); this.save();
      return { ok: true, gems: g };
    },
    defeatVillain: function (roomId, i) {
      var s = this.session;
      if (!s || this.isLocked()) return { ok: false, gems: 0 };
      var r = this.roomState(roomId);
      if (r.villains.indexOf(i) !== -1) return { ok: false, gems: 0 };
      r.villains.push(i);
      s.villainsDefeated += 1;
      var g = this.addGems(C.rewards.villain, 'villain');
      RS.Events.emit('villain:defeated', { room: roomId, index: i });
      this.checkAchievements(); this.save();
      return { ok: true, gems: g };
    },
    /* Un villano toca al personaje: −5 de energía, salvo protección activa. */
    villainTouch: function () {
      var s = this.session;
      if (!s || this.isLocked()) return { ok: false };
      if (s.amulet) { s.amulet = false; this.save(); RS.Events.emit('power:amulet-used', {}); return { ok: true, shielded: true, energyDelta: 0 }; }
      var d = this.changeEnergy(C.villain.touchDamage, 'villain');
      this.save();
      return { ok: true, shielded: false, energyDelta: d };
    },

    /* ---------- Cristales ---------- */
    /* Completa la sala actual: entrega el cristal (activo si se resolvió al menos un desafío). */
    completeRoom: function () {
      var s = this.session;
      if (!s) return null;
      var room = C.rooms[s.roomIndex];
      var out = { room: room.id, category: room.category, state: null, energyDelta: 0, unlocked: [] };
      if (room.category && s.crystals.hasOwnProperty(room.category)) {
        if (s.crystals[room.category] === null) {
          var self = this;
          var solved = this.roomQuestionIndexes(s.roomIndex).some(function (i) {
            return s.progress[s.questionIds[i]].status === 'correct';
          });
          s.crystals[room.category] = solved ? 'active' : 'inactive';
          if (solved) { out.energyDelta = self.changeEnergy(C.energy.activeCrystal, 'crystal'); out.gems = self.addGems(C.rewards.activeCrystal, 'crystal'); }
          RS.Events.emit('crystal:obtain', { category: room.category, state: s.crystals[room.category] });
        }
        out.state = s.crystals[room.category];
      }
      s.roomPhase = 'complete';
      out.unlocked = this.checkAchievements();
      this.save();
      return out;
    },

    /* ---------- Logros ---------- */
    checkAchievements: function () {
      var s = this.session;
      if (!s || !RS.Achievements) return [];
      var fresh = RS.Achievements.evaluate(s);
      fresh.forEach(function (id) {
        s.achievements.push(id);
        RS.Events.emit('achievement:unlock', { id: id });
      });
      return fresh;
    },

    /* ---------- Desenlace ---------- */
    outcome: function () {
      var s = this.session;
      var defeated = this.finalCorrect() === C.challengesPerCategory && s.voldemortHp <= 0;
      if (defeated && this.activeCrystals() === C.crystalOrder.length) return 'victory';
      if (defeated) return 'partial';
      return 'pending';
    },

    /* Finaliza la partida, guarda el resultado una sola vez y lo devuelve. */
    finish: function (reason) {
      var s = this.session;
      if (!s) return null;
      if (!s.finishedAt) {
        s.finishedAt = s.timerEnabled ? Math.min(now(), s.endAt) : now();
        s.expired = reason === 'expired';
        s.outcome = reason === 'defeated' ? 'defeated' : (s.expired && this.finalCorrect() < C.challengesPerCategory ? 'pending' : this.outcome());
        this.checkAchievements();
      }
      var record = this.buildRecord();
      if (!s.resultSaved) {
        RS.Storage.addResult(record);
        if (s.mode === 'normal') RS.Storage.addBadges(s.achievements);
        s.resultSaved = true;
        RS.Events.emit('game:finish', { record: record, reason: reason });
      }
      this.save();
      return record;
    },

    buildRecord: function () {
      var s = this.session;
      var t = RS.Scoring.totals(s);
      var cats = {};
      C.categoryOrder.forEach(function (c) { cats[c] = Math.round(100 * t.byCategory[c].earned / Math.max(1, t.byCategory[c].max)); });
      return {
        id: s.id, alias: s.alias, grade: s.grade, characterId: s.characterId, mode: s.mode,
        score: t.score, rank: RS.Scoring.scoreRank(t.score), date: s.finishedAt || now(),
        timeUsedMs: (s.finishedAt || now()) - s.startedAt,
        correct: t.correct, firstTryIndependent: t.firstTryIndependent, withHelp: t.withHelp,
        secondAttempt: t.secondAttempt, errors: t.errors, pending: t.pending, hintsUsed: t.hintsUsed,
        activeCrystals: this.activeCrystals(), outcome: s.outcome || this.outcome(), expired: !!s.expired,
        achievements: s.achievements.slice(), categoryScores: cats,
        crystalStates: JSON.parse(JSON.stringify(s.crystals)),
        gemsEarned: s.gemsEarned || 0, villainsDefeated: s.villainsDefeated || 0,
        skipped: s.questionIds.filter(function (id) { return s.progress[id].skipped; }).length,
        review: s.questionIds.map(function (id) {
          var p = s.progress[id];
          return { id: id, status: p.status, attempts: p.attempts, helped: p.helped, skipped: !!p.skipped, helps: (p.helps || []).slice(),
            answer: p.answers.length ? p.answers[p.answers.length - 1] : '', score: RS.Scoring.questionScore(p) };
        })
      };
    }
  };

  RS.Game = Game;
})(window.RS = window.RS || {});

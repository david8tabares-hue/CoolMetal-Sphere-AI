/* =========================================================================
   RAZONA STEM — storage.js
   Persistencia local con LocalStorage y respaldo en memoria.
   - Versión de esquema (schemaVersion: 1) en todo lo guardado.
   - Validación estricta antes de restaurar (datos corruptos se descartan
     sin bloquear el juego).
   - Política de conservación: máximo 100 resultados; al superarse se
     eliminan los más antiguos (documentado en README y docs/game-design.md).
   El almacenamiento local puede ser borrado por el navegador o el usuario:
   no se promete conservación permanente.
   ========================================================================= */
(function (RS) {
  'use strict';

  var C = RS.CONFIG;
  var memory = {};
  var available = (function () {
    try {
      var k = '__rs_test__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return true;
    } catch (e) { return false; }
  })();

  function rawGet(key) {
    if (available) {
      try { return window.localStorage.getItem(key); } catch (e) { /* cae a memoria */ }
    }
    return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
  }
  function rawSet(key, value) {
    if (available) {
      try { window.localStorage.setItem(key, value); return true; } catch (e) { /* cuota llena u otro error */ }
    }
    memory[key] = value;
    return false;
  }
  function rawRemove(key) {
    if (available) { try { window.localStorage.removeItem(key); } catch (e) { /* nada */ } }
    delete memory[key];
  }
  function getJSON(key) {
    var raw = rawGet(key);
    if (raw === null || raw === undefined) return null;
    try { return JSON.parse(raw); } catch (e) { return { __corrupt: true }; }
  }
  function setJSON(key, obj) {
    try { return rawSet(key, JSON.stringify(obj)); } catch (e) { return false; }
  }

  /* ---------- Validadores ---------- */
  function isObj(o) { return o !== null && typeof o === 'object' && !Array.isArray(o); }
  function isNum(n) { return typeof n === 'number' && isFinite(n); }
  function isStr(s, max) { return typeof s === 'string' && s.length <= (max || 200); }

  function validateSession(s) {
    if (!isObj(s) || s.__corrupt) return false;
    if (s.schemaVersion !== C.schemaVersion) return false;
    if (!isStr(s.id, 60) || !isStr(s.alias, C.aliasMaxLength) || s.alias.length < 1) return false;
    if ([1, 2, 3].indexOf(s.grade) === -1) return false;
    if (!RS.Characters.isPlayable(s.characterId)) return false;
    if (s.mode !== 'normal' && s.mode !== 'practice') return false;
    if (!Array.isArray(s.questionIds) || s.questionIds.length !== C.totalChallenges) return false;
    var seen = {};
    for (var i = 0; i < s.questionIds.length; i++) {
      var q = RS.QuestionBank.get(s.questionIds[i]);
      if (!q || q.grade !== s.grade || seen[q.id]) return false;
      seen[q.id] = true;
    }
    if (!isObj(s.progress)) return false;
    for (var id in s.progress) {
      if (!seen[id]) return false;
      var p = s.progress[id];
      if (!isObj(p) || !isNum(p.attempts) || p.attempts < 0 || p.attempts > C.maxAttempts) return false;
      if (['pending', 'correct', 'failed'].indexOf(p.status) === -1) return false;
    }
    if (!isNum(s.energy) || s.energy < 0 || s.energy > C.energy.max) return false;
    if (!isNum(s.currentIndex) || s.currentIndex < 0 || s.currentIndex > C.totalChallenges) return false;
    if (!isNum(s.startedAt)) return false;
    if (s.timerEnabled && !isNum(s.endAt)) return false;
    if (!isObj(s.crystals)) return false;
    if (!isNum(s.roomIndex) || s.roomIndex < 0 || s.roomIndex >= C.rooms.length) return false;
    // campos de v1.3 (opcionales: las partidas anteriores se migran al restaurarlas)
    if (s.gems !== undefined && (!isNum(s.gems) || s.gems < 0 || s.gems > C.rewards.maxGems)) return false;
    if (s.rooms !== undefined && !isObj(s.rooms)) return false;
    if (s.powerUses !== undefined && !isObj(s.powerUses)) return false;
    return true;
  }

  function validateResult(r) {
    if (!isObj(r)) return false;
    if (!isStr(r.id, 80) || !isStr(r.alias, C.aliasMaxLength) || r.alias.trim().length < 1) return false;
    if ([1, 2, 3].indexOf(r.grade) === -1) return false;
    if (!isStr(r.characterId, 30)) return false;
    if (!isNum(r.score) || r.score < 0 || r.score > C.scoring.maxScore) return false;
    if (!isNum(r.date)) return false;
    if (r.mode !== 'normal' && r.mode !== 'practice') return false;
    if (!isNum(r.firstTryIndependent) || r.firstTryIndependent < 0 || r.firstTryIndependent > 10) return false;
    if (!isNum(r.hintsUsed) || r.hintsUsed < 0 || r.hintsUsed > 10) return false;
    if (!isNum(r.correct) || r.correct < 0 || r.correct > 10) return false;
    if (['victory', 'partial', 'pending', 'defeated'].indexOf(r.outcome) === -1) return false;
    return true;
  }

  /* Copia limpia con solo los campos conocidos (evita inyectar datos extraños). */
  function sanitizeResult(r) {
    var out = {
      id: String(r.id), alias: String(r.alias).slice(0, C.aliasMaxLength), grade: r.grade,
      characterId: String(r.characterId).slice(0, 30), score: Math.round(r.score), date: r.date, mode: r.mode,
      firstTryIndependent: r.firstTryIndependent, hintsUsed: r.hintsUsed, correct: r.correct, outcome: r.outcome,
      withHelp: isNum(r.withHelp) ? r.withHelp : 0, secondAttempt: isNum(r.secondAttempt) ? r.secondAttempt : 0,
      errors: isNum(r.errors) ? r.errors : 0, pending: isNum(r.pending) ? r.pending : 0,
      timeUsedMs: isNum(r.timeUsedMs) ? r.timeUsedMs : 0, activeCrystals: isNum(r.activeCrystals) ? r.activeCrystals : 0,
      rank: isStr(r.rank, 60) ? r.rank : '', achievements: Array.isArray(r.achievements) ? r.achievements.filter(function (a) { return isStr(a, 40); }).slice(0, 20) : [],
      categoryScores: {},
      crystalStates: {},
      expired: !!r.expired,
      gemsEarned: isNum(r.gemsEarned) ? Math.max(0, Math.min(999, Math.round(r.gemsEarned))) : 0,
      villainsDefeated: isNum(r.villainsDefeated) ? Math.max(0, Math.min(99, Math.round(r.villainsDefeated))) : 0,
      skipped: isNum(r.skipped) ? Math.max(0, Math.min(10, Math.round(r.skipped))) : 0
    };
    RS.CONFIG.categoryOrder.forEach(function (c) {
      var v = isObj(r.categoryScores) ? r.categoryScores[c] : 0;
      out.categoryScores[c] = isNum(v) ? Math.max(0, Math.min(100, Math.round(v))) : 0;
    });
    RS.CONFIG.crystalOrder.forEach(function (c) {
      var v = isObj(r.crystalStates) ? r.crystalStates[c] : null;
      out.crystalStates[c] = v === 'active' || v === 'inactive' ? v : null;
    });
    if (Array.isArray(r.review)) {
      out.review = r.review.slice(0, 10).filter(isObj).map(function (it) {
        return { id: String(it.id).slice(0, 12), status: String(it.status).slice(0, 10), attempts: isNum(it.attempts) ? it.attempts : 0,
          helped: !!it.helped, skipped: !!it.skipped, helps: Array.isArray(it.helps) ? it.helps.filter(function (x) { return isStr(x, 20); }).slice(0, 4) : [],
          answer: isStr(it.answer, 300) ? it.answer : '', score: isNum(it.score) ? it.score : 0 };
      });
    }
    return out;
  }

  RS.Storage = {
    available: available,
    validateSession: validateSession,
    validateResult: validateResult,
    sanitizeResult: sanitizeResult,

    /* Preferencias */
    loadPrefs: function () {
      var p = getJSON(C.storageKeys.prefs);
      var out = {};
      for (var k in C.defaultPrefs) out[k] = C.defaultPrefs[k];
      if (isObj(p) && !p.__corrupt && p.schemaVersion === C.schemaVersion) {
        for (var key in C.defaultPrefs) {
          if (Object.prototype.hasOwnProperty.call(p, key) && typeof p[key] === typeof C.defaultPrefs[key]) out[key] = p[key];
        }
      }
      out.masterVolume = RS.util.clamp(out.masterVolume, 0, 1);
      out.musicVolume = RS.util.clamp(out.musicVolume, 0, 1);
      out.sfxVolume = RS.util.clamp(out.sfxVolume, 0, 1);
      if (['high', 'medium', 'low'].indexOf(out.quality) === -1) out.quality = 'high';
      if ([0, 0.5, 1].indexOf(out.particles) === -1) out.particles = 1;
      if (['normal', 'large', 'xlarge'].indexOf(out.textSize) === -1) out.textSize = 'normal';
      return out;
    },
    savePrefs: function (prefs) {
      var copy = { schemaVersion: C.schemaVersion };
      for (var k in C.defaultPrefs) copy[k] = prefs[k];
      return setJSON(C.storageKeys.prefs, copy);
    },

    /* Partida actual */
    loadSession: function () {
      var s = getJSON(C.storageKeys.session);
      if (s === null) return { session: null, corrupt: false };
      if (!validateSession(s)) { rawRemove(C.storageKeys.session); return { session: null, corrupt: true }; }
      return { session: s, corrupt: false };
    },
    saveSession: function (s) { return setJSON(C.storageKeys.session, s); },
    clearSession: function () { rawRemove(C.storageKeys.session); },

    /* Resultados históricos (máximo 100, se descartan los más antiguos) */
    loadResults: function () {
      var r = getJSON(C.storageKeys.results);
      if (!Array.isArray(r)) return [];
      return r.filter(validateResult).map(sanitizeResult);
    },
    saveResults: function (list) {
      var sorted = list.slice().sort(function (a, b) { return a.date - b.date; });
      if (sorted.length > C.maxStoredResults) sorted = sorted.slice(sorted.length - C.maxStoredResults);
      setJSON(C.storageKeys.results, sorted);
      return sorted;
    },
    addResult: function (record) {
      var list = this.loadResults();
      if (list.some(function (r) { return r.id === record.id; })) return list; // sin duplicados
      list.push(sanitizeResult(record));
      return this.saveResults(list);
    },
    clearResults: function () { rawRemove(C.storageKeys.results); },

    /* Insignias globales */
    loadBadges: function () {
      var b = getJSON(C.storageKeys.badges);
      return Array.isArray(b) ? b.filter(function (x) { return typeof x === 'string'; }) : [];
    },
    addBadges: function (ids) {
      var b = this.loadBadges();
      ids.forEach(function (id) { if (b.indexOf(id) === -1) b.push(id); });
      setJSON(C.storageKeys.badges, b);
      return b;
    },

    /* Personaje favorito (botón «Seleccionar personaje» del menú) */
    loadFavorite: function () {
      var f = rawGet(C.storageKeys.favorite);
      return f && RS.Characters.isPlayable(f) ? f : null;
    },
    saveFavorite: function (id) { rawSet(C.storageKeys.favorite, id); },

    /* Importación de resultados desde JSON (modo docente) */
    importResults: function (text) {
      if (typeof text !== 'string' || text.length > C.importMaxBytes) return { ok: false, error: 'El archivo supera el tamaño máximo permitido (1 MB).' };
      var data;
      try { data = JSON.parse(text); } catch (e) { return { ok: false, error: 'El archivo no contiene JSON válido.' }; }
      var list = Array.isArray(data) ? data : (isObj(data) && Array.isArray(data.results) ? data.results : null);
      if (!list) return { ok: false, error: 'Formato no reconocido: se esperaba una lista de resultados o un respaldo de RAZONA STEM.' };
      if (list.length > C.importMaxRecords) return { ok: false, error: 'El archivo contiene demasiados registros.' };
      var valid = list.filter(validateResult).map(sanitizeResult);
      var current = this.loadResults();
      var ids = {};
      current.forEach(function (r) { ids[r.id] = true; });
      var added = 0;
      valid.forEach(function (r) { if (!ids[r.id]) { current.push(r); ids[r.id] = true; added++; } });
      var saved = this.saveResults(current);
      return { ok: true, added: added, rejected: list.length - valid.length, total: saved.length };
    },

    /* Respaldo completo en JSON */
    exportBackup: function () {
      return JSON.stringify({
        app: 'RAZONA STEM', schemaVersion: C.schemaVersion, exportedAt: Date.now(),
        results: this.loadResults(), badges: this.loadBadges(), prefs: this.loadPrefs()
      }, null, 2);
    }
  };
})(window.RS = window.RS || {});

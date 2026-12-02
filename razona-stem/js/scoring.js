/* =========================================================================
   RAZONA STEM — scoring.js
   Evaluación de respuestas y cálculo determinista de la puntuación.
   - Sin eval(): los números se interpretan con una expresión regular.
   - Acepta decimales con coma o punto (7,5 y 7.5) y unidades opcionales.
   - Puntuación máxima: 1.200 (12 desafíos × 100; STEAM).
   - La puntuación se DERIVA del progreso guardado: recargar la página no
     puede duplicarla.
   ========================================================================= */
(function (RS) {
  'use strict';

  var S = RS.CONFIG.scoring;

  /* Convierte la entrada del estudiante en número o NaN. */
  function parseNumber(input) {
    if (typeof input === 'number') return isFinite(input) ? input : NaN;
    if (typeof input !== 'string') return NaN;
    var s = input.trim().replace(/−/g, '-'); // signo menos tipográfico
    if (!s) return NaN;
    // número (con coma o punto decimal) seguido opcionalmente de una unidad:
    // palabras («ml», «m/s», «g/100 ml», «unidades de C», «%», «Ω»). Una unidad nunca
    // empieza por dígito ni admite operadores, así que «1e5», «2+2» o «4*4» se rechazan.
    var m = s.match(/^([+-]?)(\d{1,9}(?:[.,]\d{1,6})?|[.,]\d{1,6})\s*((?:[a-zA-ZáéíóúñÁÉÍÓÚÑΩµ%°²³]+\.?)(?:\s+[a-zA-ZáéíóúñÁÉÍÓÚÑ]+\.?){0,3}(?:\s*\/\s*\d{0,4}\s*[a-zA-ZáéíóúñΩ]{0,6})?)?$/);
    if (!m) return NaN;
    var num = m[2].replace(',', '.');
    if (num.charAt(0) === '.') num = '0' + num;
    var v = parseFloat(num);
    if (!isFinite(v)) return NaN;
    return m[1] === '-' ? -v : v;
  }

  function sameSet(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    var sa = a.slice().sort(), sb = b.slice().sort();
    for (var i = 0; i < sa.length; i++) if (sa[i] !== sb[i]) return false;
    return true;
  }

  /* Evalúa una respuesta contra la pregunta. Devuelve true/false. */
  function evaluate(q, answer) {
    if (!q) return false;
    switch (q.type) {
      case 'numeric': {
        var v = parseNumber(answer);
        if (isNaN(v)) return false;
        var tol = typeof q.acceptedTolerance === 'number' ? q.acceptedTolerance : 0;
        return Math.abs(v - q.correctAnswer) <= tol + 1e-9;
      }
      case 'choice':
        return typeof answer === 'string' && answer === q.correctAnswer;
      case 'multi':
        return sameSet(answer, q.correctAnswer);
      case 'ordering':
        if (!Array.isArray(answer) || answer.length !== q.correctAnswer.length) return false;
        for (var i = 0; i < answer.length; i++) if (answer[i] !== q.correctAnswer[i]) return false;
        return true;
      case 'toggles':
        if (!answer || typeof answer !== 'object') return false;
        for (var k in q.correctAnswer) if (!!answer[k] !== !!q.correctAnswer[k]) return false;
        return true;
      default:
        return false;
    }
  }

  /* ¿La respuesta tiene un formato válido para poder confirmarse? */
  function isAnswerComplete(q, answer) {
    switch (q.type) {
      case 'numeric': return !isNaN(parseNumber(answer));
      case 'choice': return typeof answer === 'string' && answer.length > 0;
      case 'multi': return Array.isArray(answer) && answer.length > 0;
      case 'ordering': return Array.isArray(answer) && answer.length === (q.options || []).length;
      case 'toggles': return !!answer && typeof answer === 'object';
      default: return false;
    }
  }

  /* Puntos obtenidos en una pregunta a partir de su progreso. */
  function questionScore(p) {
    if (!p || p.status !== 'correct') return 0;
    var base = p.attempts <= 1 ? S.firstAttempt : S.secondAttempt;
    if (p.helped) base -= S.helpPenalty; // un único descuento por pregunta
    return Math.max(0, base);
  }

  /* Resumen completo de una sesión. */
  function totals(session) {
    var t = {
      score: 0, correct: 0, firstTryIndependent: 0, withHelp: 0, secondAttempt: 0,
      errors: 0, pending: 0, hintsUsed: 0, answered: 0,
      byCategory: {}
    };
    RS.CONFIG.categoryOrder.forEach(function (c) { t.byCategory[c] = { earned: 0, max: 0, correct: 0, total: 0 }; });
    (session.questionIds || []).forEach(function (id) {
      var q = RS.QuestionBank.get(id);
      var p = session.progress[id] || { status: 'pending', attempts: 0 };
      var pts = questionScore(p);
      t.score += pts;
      var bc = t.byCategory[q.category];
      bc.earned += pts; bc.max += S.firstAttempt; bc.total += 1;
      if (p.helped) t.hintsUsed += 1;
      if (p.status === 'correct') {
        t.correct += 1; bc.correct += 1; t.answered += 1;
        if (p.helped) t.withHelp += 1;
        else if (p.attempts <= 1) t.firstTryIndependent += 1;
        else t.secondAttempt += 1;
      } else if (p.status === 'failed') {
        t.errors += 1; t.answered += 1;
      } else {
        t.pending += 1;
      }
    });
    t.score = Math.max(0, Math.min(S.maxScore, t.score));
    return t;
  }

  function scoreRank(score) {
    var ranks = RS.CONFIG.scoreRanks;
    var norm = score * 1000 / RS.CONFIG.scoring.maxScore;   // v1.13: umbrales sobre 1000, proporcionales al máximo real
    for (var i = 0; i < ranks.length; i++) if (norm >= ranks[i].min) return ranks[i].name;
    return ranks[ranks.length - 1].name;
  }

  function progressionRank(activeCrystals, fullVictory) {
    if (fullVictory) return RS.CONFIG.victoryRank;
    var list = RS.CONFIG.progressionRanks;
    return list[Math.max(0, Math.min(list.length - 1, activeCrystals))];
  }

  RS.Scoring = {
    parseNumber: parseNumber,
    evaluate: evaluate,
    isAnswerComplete: isAnswerComplete,
    questionScore: questionScore,
    totals: totals,
    scoreRank: scoreRank,
    progressionRank: progressionRank
  };
})(window.RS = window.RS || {});

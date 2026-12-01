/* =========================================================================
   RAZONA STEM — results.js
   - RS.Results : informe visual de resultados (sección 40), gráfico de
                  competencias, revisión por pregunta, exportación CSV,
                  diploma imprimible (sección 41) y salón de la fama (42).
   - RS.Teacher : modo docente local (sección 43). No es un sistema de
                  autenticación seguro y no finge serlo.
   Todo texto introducido por usuarios se inserta con textContent.
   ========================================================================= */
(function (RS) {
  'use strict';

  var C = RS.CONFIG, U = RS.util, h = U.h;

  function gradeName(id) { var g = U.gradeById(id); return g ? g.name : '—'; }
  function charName(id) { var c = RS.Characters.get(id); return c ? c.name : id; }
  function charHouse(id) { var c = RS.Characters.get(id); return c && c.house ? c.house : '—'; }
  function outcomeText(o) { return { victory: 'Victoria completa', partial: 'Restauración parcial', pending: 'Misión pendiente', defeated: 'Derrota: energía agotada' }[o] || '—'; }
  function statusText(s) { return { correct: 'Resuelto', failed: 'No resuelto', pending: 'Pendiente' }[s] || s; }

  /* ---------- Gráfico de barras de competencias (SVG accesible) ---------- */
  function chart(cats) {
    var labels = { mathematics: 'Matemáticas', science: 'Ciencia', engineering: 'Ingeniería', technology: 'Tecnología', arts: 'Artes', final: 'Razonamiento integrado' };
    var rows = '';
    var desc = [];
    C.categoryOrder.forEach(function (c, i) {
      var v = Math.max(0, Math.min(100, cats[c] || 0));
      var y = 14 + i * 40;
      rows += '<text x="0" y="' + (y + 15) + '" class="ch-label">' + labels[c] + '</text>' +
        '<rect x="190" y="' + y + '" width="300" height="20" rx="10" class="ch-track"/>' +
        '<rect x="190" y="' + y + '" width="' + (v * 3) + '" height="20" rx="10" fill="' + C.categories[c].color + '" class="ch-bar" style="--w:' + (v * 3) + 'px"/>' +
        '<text x="' + (200 + v * 3) + '" y="' + (y + 15) + '" class="ch-value">' + v + ' %</text>';
      desc.push(labels[c] + ' ' + v + ' por ciento');
    });
    var wrap = h('figure', { className: 'results-chart' });
    var svgBox = h('div', { role: 'img', 'aria-label': 'Desempeño por competencia: ' + desc.join(', ') + '.' });
    svgBox.innerHTML = '<svg viewBox="0 0 560 210" aria-hidden="true">' + rows + '</svg>';
    wrap.appendChild(svgBox);
    wrap.appendChild(h('figcaption', { text: 'Porcentaje de puntos obtenidos en cada competencia (100 % = ambos desafíos resueltos al primer intento sin ayuda).' }));
    return wrap;
  }

  /* ---------- Revisión individual de preguntas ---------- */
  function reviewList(record) {
    var list = h('div', { className: 'review-list', id: 'review-list' });
    (record.review || []).forEach(function (it, i) {
      var q = RS.QuestionBank.get(it.id);
      if (!q) return;
      var cls = 'review-item status-' + it.status;
      var body = h('div', { className: 'review-body' }, [
        h('p', { className: 'review-q' }, [h('strong', { text: 'Enunciado: ' }), q.question]),
        q.code ? h('pre', { className: 'code-block' }, h('code', { text: q.code })) : null,
        h('dl', { className: 'review-grid' }, [
          h('dt', { text: 'Tu respuesta' }), h('dd', { text: it.answer || '— (sin responder)' }),
          h('dt', { text: 'Respuesta correcta' }), h('dd', { text: RS.QuestionBank.correctAnswerText(q) }),
          h('dt', { text: 'Intentos' }), h('dd', { text: String(it.attempts) + ' de ' + C.maxAttempts }),
          h('dt', { text: 'Ayudas utilizadas' }), h('dd', { text: it.helped ? ((it.helps && it.helps.length) ? it.helps.join(', ') : 'Sí') : 'Ninguna' }),
          h('dt', { text: 'Puntos' }), h('dd', { text: String(it.score) }),
          h('dt', { text: 'Competencia evaluada' }), h('dd', { text: q.competency + ' (' + C.categories[q.category].label + ')' }),
          h('dt', { text: 'Concepto aplicado' }), h('dd', { text: q.concept })
        ]),
        h('p', { className: 'review-expl' }, [h('strong', { text: 'Explicación: ' }), q.explanation])
      ]);
      var det = h('details', { className: cls }, [
        h('summary', null, [h('span', { className: 'review-n', text: String(i + 1) }), h('span', { className: 'review-title', text: q.title }),
          h('span', { className: 'review-status', text: it.skipped ? 'Saltado (Giratiempo)' : statusText(it.status) })]),
        body
      ]);
      list.appendChild(det);
    });
    return list;
  }

  /* ---------- CSV (punto y coma, UTF-8 con BOM, protegido contra fórmulas) ---------- */
  function csvCell(v) {
    var s = v === null || v === undefined ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    if (/[;"\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  var CSV_HEAD = ['fecha', 'alias', 'curso', 'personaje', 'modo', 'puntuacion', 'rango', 'resultado_mision', 'correctas', 'primer_intento_sin_ayuda',
    'aciertos_con_ayuda', 'aciertos_segundo_intento', 'errores', 'pendientes', 'preguntas_con_ayuda', 'cristales_activos', 'tiempo_utilizado',
    'matematicas_pct', 'ciencia_pct', 'ingenieria_pct', 'tecnologia_pct', 'integrado_pct', 'tiempo_agotado'];
  function csvRow(r) {
    var cs = r.categoryScores || {};
    return [U.formatDate(r.date), r.alias, gradeName(r.grade), charName(r.characterId), r.mode === 'practice' ? 'práctica' : 'normal', r.score, r.rank,
      outcomeText(r.outcome), r.correct, r.firstTryIndependent, r.withHelp, r.secondAttempt, r.errors, r.pending, r.hintsUsed, r.activeCrystals,
      U.formatTime(r.timeUsedMs), cs.mathematics, cs.science, cs.engineering, cs.technology, cs.final, r.expired ? 'sí' : 'no'].map(csvCell).join(';');
  }
  function csvForRecords(records) {
    return [CSV_HEAD.join(';')].concat(records.map(csvRow)).join('\r\n');
  }
  function csvForRecord(r) {
    var lines = [CSV_HEAD.join(';'), csvRow(r), '', ['n', 'id', 'pregunta', 'competencia', 'estado', 'intentos', 'ayuda', 'respuesta_estudiante', 'respuesta_correcta', 'puntos'].join(';')];
    (r.review || []).forEach(function (it, i) {
      var q = RS.QuestionBank.get(it.id);
      if (!q) return;
      lines.push([i + 1, it.id, q.title, q.competency, (it.skipped ? 'Saltado' : statusText(it.status)), it.attempts, it.helped ? 'sí' : 'no', it.answer, RS.QuestionBank.correctAnswerText(q), it.score].map(csvCell).join(';'));
    });
    return lines.join('\r\n');
  }
  function download(filename, text, mime) {
    try {
      var blob = new Blob(['﻿' + text], { type: (mime || 'text/csv') + ';charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = h('a', { href: url, download: filename });
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 500);
      return true;
    } catch (e) { return false; }
  }
  function safeName(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 30) || 'jugador'; }

  /* ---------- Diploma imprimible (A4 horizontal) ---------- */
  function buildDiploma(r) {
    var root = document.getElementById('diploma-print');
    U.clear(root);
    var crystals = h('div', { className: 'dip-crystals' });
    C.crystalOrder.forEach(function (c, i) {
      var active = i < 4 && r.crystalStates ? r.crystalStates[c] === 'active' : null;
      var span = h('span', { className: 'dip-crystal' });
      span.innerHTML = RS.Art.crystalIcon(C.crystals[c].color, active === null ? (i < r.activeCrystals ? 'active' : 'inactive') : (active ? 'active' : 'inactive'));
      span.appendChild(h('small', { text: C.crystals[c].name.replace('Cristal de ', '').replace('la ', '').replace('las ', '') }));
      crystals.appendChild(span);
    });
    var logo = h('img', { src: 'assets/icons/logo.svg', alt: 'RAZONA STEM', className: 'dip-logo' });
    var sheet = h('div', { className: 'diploma-sheet' }, [
      h('div', { className: 'dip-border', 'aria-hidden': 'true' }),
      logo,
      h('h1', { className: 'dip-title', text: 'RECONOCIMIENTO RAZONA STEM' }),
      h('p', { className: 'dip-pre', text: 'Se otorga a' }),
      h('p', { className: 'dip-name', text: r.alias }),
      h('p', { className: 'dip-text', text: '«Por su participación y desempeño en la aventura El misterio de los cristales de Hogwarts (STEAM)».' }),
      h('div', { className: 'dip-data' }, [
        h('div', null, [h('span', { text: 'Nivel académico' }), h('strong', { text: gradeName(r.grade) })]),
        h('div', null, [h('span', { text: 'Personaje' }), h('strong', { text: charName(r.characterId) })]),
        h('div', null, [h('span', { text: 'Puntuación' }), h('strong', { text: U.formatNumber(r.score) + ' / ' + U.formatNumber(C.scoring.maxScore) })]),
        h('div', null, [h('span', { text: 'Rango' }), h('strong', { text: r.rank })]),
        h('div', null, [h('span', { text: 'Fecha' }), h('strong', { text: new Date(r.date).toLocaleDateString('es-EC', { year: 'numeric', month: 'long', day: 'numeric' }) })])
      ]),
      h('p', { className: 'dip-crystals-title', text: 'Cristales recuperados: ' + r.activeCrystals + ' de ' + C.crystalOrder.length + ' activos' }),
      crystals,
      h('p', { className: 'dip-note', text: 'Reconocimiento lúdico de un proyecto educativo no oficial. No constituye una certificación académica acreditada ni una calificación oficial.' })
    ]);
    root.appendChild(sheet);
  }

  /* ---------- Salón de la fama ---------- */
  function rankSort(a, b) {
    if (b.score !== a.score) return b.score - a.score;
    if (b.firstTryIndependent !== a.firstTryIndependent) return b.firstTryIndependent - a.firstTryIndependent;
    if (a.hintsUsed !== b.hintsUsed) return a.hintsUsed - b.hintsUsed;
    return a.date - b.date; // a igualdad, el resultado más antiguo primero (no se premia la velocidad)
  }
  function leaderboard(grade) {
    return RS.Storage.loadResults().filter(function (r) { return r.mode === 'normal' && r.grade === grade; }).sort(rankSort);
  }

  function leaderboardTable(grade, highlightId) {
    var rows = leaderboard(grade);
    if (!rows.length) return h('p', { className: 'empty-note', text: 'Todavía no hay resultados registrados en ' + gradeName(grade) + ' en este navegador.' });
    var tbody = h('tbody');
    rows.forEach(function (r, i) {
      var tr = h('tr', { className: r.id === highlightId ? 'is-me' : '' }, [
        h('td', { className: 'pos', text: String(i + 1) }), h('td', { text: r.alias }), h('td', { text: gradeName(r.grade) }),
        h('td', { text: charName(r.characterId) }), h('td', { className: 'num', text: U.formatNumber(r.score) }),
        h('td', { className: 'num', text: String(r.firstTryIndependent) }), h('td', { text: U.formatDate(r.date) })
      ]);
      tbody.appendChild(tr);
    });
    return h('div', { className: 'table-wrap' }, h('table', { className: 'magic-table' }, [
      h('caption', { className: 'sr-only', text: 'Salón de la fama de ' + gradeName(grade) }),
      h('thead', null, h('tr', null, ['Posición', 'Alias', 'Curso', 'Personaje', 'Puntuación', 'Aciertos independientes', 'Fecha'].map(function (t) { return h('th', { scope: 'col', text: t }); }))),
      tbody]));
  }

  /* ---------- Informe principal ---------- */
  function renderResults(container, record, opts) {
    opts = opts || {};
    U.clear(container);
    var heading, lead;
    if (record.outcome === 'defeated') { heading = 'HAS PERDIDO… ESTA VEZ'; lead = 'Tu energía mágica se agotó antes de terminar la misión. Revisa las explicaciones y vuelve a intentarlo: cada error es una pista para la próxima partida.'; }
    else if (record.outcome === 'victory') { heading = '¡HOGWARTS HA SIDO RESTAURADO!'; lead = 'Has demostrado que el conocimiento y el razonamiento pueden superar incluso la magia más poderosa.'; }
    else if (record.outcome === 'partial') {
      heading = 'Restauración parcial de Hogwarts';
      var weak = C.crystalOrder.filter(function (c) { return record.crystalStates ? record.crystalStates[c] !== 'active' : false; })
        .map(function (c) { return C.categories[c].label; });
      lead = 'Voldemort ha sido derrotado, pero algunos cristales permanecen inactivos.' + (weak.length ? ' Conocimientos por reforzar: ' + weak.join(', ') + '.' : ' Revisa las competencias con menor porcentaje.');
    } else {
      heading = 'Misión pendiente';
      lead = (record.expired ? 'El tiempo se agotó antes de completar la misión. ' : 'Voldemort conserva parte de su energía. ') +
        'Tus avances quedan registrados: revisa las explicaciones y vuelve a intentarlo; cada intento fortalece tu razonamiento.';
    }
    var t = record;
    var data = [
      ['Alias', t.alias], ['Curso', gradeName(t.grade)], ['Personaje', charName(t.characterId)], ['Casa de Hogwarts', charHouse(t.characterId)],
      ['Puntuación total', U.formatNumber(t.score) + ' / ' + U.formatNumber(C.scoring.maxScore)], ['Tiempo utilizado', U.formatTime(t.timeUsedMs)],
      ['Respuestas correctas', t.correct + ' de ' + C.totalChallenges], ['Aciertos en primer intento (sin ayuda)', String(t.firstTryIndependent)],
      ['Aciertos con pistas o habilidades', String(t.withHelp)], ['Aciertos en segundo intento', String(t.secondAttempt)],
      ['Errores (desafíos no resueltos)', String(t.errors)], ['Preguntas pendientes', String(t.pending)],
      ['Desafíos saltados con el Giratiempo', String(t.skipped || 0)],
      ['Gemas de poder ganadas', String(t.gemsEarned || 0)], ['Villanos derrotados', String(t.villainsDefeated || 0)],
      ['Cristales activos', t.activeCrystals + ' de ' + C.crystalOrder.length], ['Rango alcanzado', t.rank], ['Resultado de la misión', outcomeText(t.outcome)],
      ['Modo', t.mode === 'practice' ? 'Práctica (no ingresa al salón de la fama)' : 'Normal']
    ];
    var dl = h('dl', { className: 'results-data' });
    data.forEach(function (d) { dl.appendChild(h('div', { className: 'rd-item' }, [h('dt', { text: d[0] }), h('dd', { text: d[1] })])); });

    var badges = h('ul', { className: 'badge-list', 'aria-label': 'Logros obtenidos' });
    if (!t.achievements.length) badges.appendChild(h('li', { className: 'empty-note', text: 'Aún no hay insignias en esta partida.' }));
    t.achievements.forEach(function (id) {
      var a = RS.Achievements.get(id);
      if (!a) return;
      var li = h('li', { className: 'badge-item' });
      var art = h('span', { className: 'badge-art', 'aria-hidden': 'true' }); art.innerHTML = RS.Achievements.badgeMarkup(id, false);
      li.appendChild(art); li.appendChild(h('span', null, [h('strong', { text: a.name }), h('small', { text: a.desc })]));
      badges.appendChild(li);
    });

    var actions = h('div', { className: 'results-actions' }, [
      h('button', { type: 'button', className: 'btn-magic', dataset: { action: 'results-review' }, text: 'Revisar respuestas' }),
      h('button', { type: 'button', className: 'btn-magic', dataset: { action: 'results-csv' }, text: 'Descargar resultados en CSV' }),
      h('button', { type: 'button', className: 'btn-magic', dataset: { action: 'results-diploma' }, text: 'Imprimir diploma' }),
      opts.fromTeacher ? h('button', { type: 'button', className: 'btn-magic', dataset: { action: 'teacher' }, text: 'Volver al modo docente' })
        : h('button', { type: 'button', className: 'btn-magic btn-primary', dataset: { action: 'play-again' }, text: 'Jugar nuevamente' }),
      h('button', { type: 'button', className: 'btn-magic', dataset: { action: 'menu' }, text: 'Regresar al menú' })
    ]);

    // v1.11 · Resumen visual (modo automático): estrellas, puntos, cristales y barras por materia
    if (document.documentElement.classList.contains('mode-auto')) {
      var pct = t.score / C.scoring.maxScore, stars = pct >= 0.85 ? 3 : (pct >= 0.55 ? 2 : (pct >= 0.25 ? 1 : 0));
      var starRow = h('div', { className: 'rh-stars', 'aria-label': stars + ' de 3 estrellas' });
      for (var si = 0; si < 3; si++) { var st = h('span', { className: 'rh-star' + (si < stars ? ' on' : ''), text: '★' }); st.style.animationDelay = (0.5 + si * 0.35) + 's'; starRow.appendChild(st); }
      var crow = h('div', { className: 'rh-crystals' });
      C.crystalOrder.forEach(function (c, i) {
        var on = t.crystalStates ? t.crystalStates[c] === 'active' : i < t.activeCrystals;
        var ci = h('span', { className: 'rh-crystal' + (on ? ' on' : ''), html: RS.Art.crystalIcon(C.crystals[c].color, on ? 'active' : 'inactive') });
        ci.style.animationDelay = (1.6 + i * 0.2) + 's'; crow.appendChild(ci);
      });
      var num = h('span', { className: 'rh-score', text: '0' });
      container.appendChild(h('section', { className: 'results-hero' }, [
        starRow,
        h('p', { className: 'rh-score-line' }, [num, h('span', { className: 'rh-of', text: ' / ' + C.scoring.maxScore })]),
        h('p', { className: 'rh-correct', text: '✔ ' + t.correct + ' de ' + C.totalChallenges }),
        crow
      ]));
      var t0 = null;
      (function step(now) { if (!t0) t0 = now; var k = Math.min(1, (now - t0) / 1600); num.textContent = U.formatNumber(Math.round(t.score * (1 - Math.pow(1 - k, 3)))); if (k < 1 && num.isConnected) requestAnimationFrame(step); })(performance.now());
      if (stars >= 2 && RS.FX && RS.FX.confetti) setTimeout(function () { RS.FX.confetti(stars === 3 ? 160 : 80); }, 1500);
      for (var ss = 0; ss < stars; ss++) (function (k) { setTimeout(function () { RS.Audio.play('star'); }, 700 + k * 350); })(ss);
      for (var tk = 0; tk < 14; tk++) (function (k) { setTimeout(function () { if (num.isConnected) RS.Audio.play('tick'); }, k * 110); })(tk);
      setTimeout(function () { RS.Audio.play('victory'); }, 1700);
      // el personaje celebra en los resultados
      var dancer = h('div', { className: 'rh-dancer' + (stars >= 2 ? ' happy' : '') }, RS.Characters.figure(t.characterId, {}));
      container.lastChild.appendChild(dancer);
    }
    container.appendChild(h('header', { className: 'results-head outcome-' + t.outcome }, [
      h('p', { className: 'eyebrow', text: 'Informe de la misión' }),
      h('h2', { id: 'results-title', className: 'results-title', text: heading }),
      h('p', { className: 'results-lead', text: lead }),
      h('p', { className: 'score-big' }, [h('span', { className: 'score-num', text: U.formatNumber(t.score) }), h('span', { className: 'score-of', text: ' / ' + U.formatNumber(C.scoring.maxScore) + ' · ' + t.rank })])
    ]));
    container.appendChild(actions);
    container.appendChild(h('div', { className: 'results-grid' }, [
      h('section', { className: 'panel-ornate', 'aria-labelledby': 'rd-h' }, [h('h3', { id: 'rd-h', text: 'Datos de la partida' }), dl]),
      h('section', { className: 'panel-ornate', 'aria-labelledby': 'rc-h' }, [h('h3', { id: 'rc-h', text: 'Competencias' }), chart(t.categoryScores || {}),
        h('h3', { text: 'Insignias' }), badges])
    ]));
    container.appendChild(h('p', { className: 'disclaimer', text: 'Estos resultados corresponden a una sola partida de diez desafíos. No son una calificación oficial ni un diagnóstico de inteligencia o capacidad académica. La clasificación por cursos es una propuesta pedagógica inicial sin validación curricular oficial.' }));
    container.appendChild(h('section', { className: 'panel-ornate review-section', 'aria-labelledby': 'rv-h' }, [
      h('h3', { id: 'rv-h', text: 'Revisión de las preguntas' }),
      h('p', { className: 'field-note', text: 'Abre cada desafío para ver el enunciado, tu respuesta, la respuesta correcta y la explicación.' }),
      reviewList(t)
    ]));
  }

  RS.Results = {
    render: renderResults,
    chart: chart,
    csvForRecords: csvForRecords,
    csvForRecord: csvForRecord,
    download: download,
    safeName: safeName,
    buildDiploma: buildDiploma,
    leaderboard: leaderboard,
    leaderboardTable: leaderboardTable,
    rankSort: rankSort,
    outcomeText: outcomeText,
    gradeName: gradeName,
    charName: charName
  };

  /* ======================================================================
     MODO DOCENTE
     ====================================================================== */
  var teacherState = { tab: 'bank', bankGrade: 1, bankCat: 'all', resGrade: 'all', resMode: 'all', resText: '' };

  function tabButton(id, label) {
    return h('button', { type: 'button', role: 'tab', id: 'tt-' + id, className: 'tab-btn', 'aria-selected': teacherState.tab === id ? 'true' : 'false',
      'aria-controls': 'tp-' + id, tabindex: teacherState.tab === id ? '0' : '-1', dataset: { tab: id }, text: label });
  }

  function selectEl(id, label, options, value, onChange) {
    var sel = h('select', { id: id, className: 'magic-select' });
    options.forEach(function (o) { var op = h('option', { value: String(o[0]), text: o[1] }); if (String(o[0]) === String(value)) op.selected = true; sel.appendChild(op); });
    sel.addEventListener('change', function () { onChange(sel.value); });
    return h('div', { className: 'field' }, [h('label', { 'for': id, text: label }), sel]);
  }

  function bankPanel() {
    var qs = RS.QuestionBank.byGrade(teacherState.bankGrade).filter(function (q) { return teacherState.bankCat === 'all' || q.category === teacherState.bankCat; });
    var filters = h('div', { className: 'filters' }, [
      selectEl('tb-grade', 'Curso', C.grades.map(function (g) { return [g.id, g.name]; }), teacherState.bankGrade, function (v) { teacherState.bankGrade = Number(v); RS.Teacher.refresh(); }),
      selectEl('tb-cat', 'Categoría', [['all', 'Todas']].concat(C.categoryOrder.map(function (c) { return [c, C.categories[c].label]; })), teacherState.bankCat, function (v) { teacherState.bankCat = v; RS.Teacher.refresh(); })
    ]);
    var list = h('div', { className: 'bank-list' });
    qs.forEach(function (q) {
      var opts = null;
      if (q.options && q.options.length) {
        opts = h('ul', { className: 'bank-options' });
        q.options.forEach(function (o) {
          var isC = q.type === 'choice' ? o.id === q.correctAnswer : (Array.isArray(q.correctAnswer) && q.type === 'multi' ? q.correctAnswer.indexOf(o.id) !== -1 : false);
          opts.appendChild(h('li', { className: isC ? 'is-correct' : '', text: o.text + (isC ? '  ✓ correcta' : '') }));
        });
      }
      list.appendChild(h('details', { className: 'bank-item' }, [
        h('summary', null, [h('code', { text: q.id }), ' ', h('strong', { text: q.title }), h('span', { className: 'tag', text: C.categories[q.category].label }),
          h('span', { className: 'tag tag-soft', text: componentLabel(q.component) })]),
        h('div', { className: 'bank-body' }, [
          h('p', { text: q.question }),
          q.code ? h('pre', { className: 'code-block' }, h('code', { text: q.code })) : null,
          opts,
          h('dl', { className: 'review-grid' }, [
            h('dt', { text: 'Respuesta correcta' }), h('dd', { text: RS.QuestionBank.correctAnswerText(q) }),
            h('dt', { text: 'Pista general' }), h('dd', { text: q.hint }),
            h('dt', { text: 'Pista adicional (Revelio/Lumos)' }), h('dd', { text: q.extraHint }),
            h('dt', { text: 'Concepto' }), h('dd', { text: q.concept }),
            h('dt', { text: 'Explicación' }), h('dd', { text: q.explanation }),
            h('dt', { text: 'Competencia' }), h('dd', { text: q.competency }),
            h('dt', { text: 'Tipo de razonamiento' }), h('dd', { text: q.reasoning }),
            h('dt', { text: 'Dificultad' }), h('dd', { text: String(q.difficulty) + ' de 3' })
          ])
        ])
      ]));
    });
    return h('div', null, [filters, h('p', { className: 'field-note', text: qs.length + ' preguntas. Cada partida selecciona al azar 2 de las 3 preguntas de cada categoría del curso.' }), list]);
  }

  function componentLabel(c) {
    return { lock: 'A · Cerradura numérica', runes: 'B · Runas de selección', ordering: 'C · Ordenamiento', lab: 'D · Laboratorio virtual', balance: 'E · Balanza mágica',
      circuit: 'F · Circuito mágico', maze: 'G · Laberinto', graph: 'H · Interpretación gráfica', multi: 'J · Selección múltiple', numeric: 'Entrada numérica', slider: 'Mecanismo (poleas)' }[c] || c;
  }

  function filteredResults() {
    var t = teacherState;
    var txt = t.resText.trim().toLowerCase();
    return RS.Storage.loadResults().filter(function (r) {
      if (t.resGrade !== 'all' && r.grade !== Number(t.resGrade)) return false;
      if (t.resMode !== 'all' && r.mode !== t.resMode) return false;
      if (txt && r.alias.toLowerCase().indexOf(txt) === -1) return false;
      return true;
    }).sort(function (a, b) { return b.date - a.date; });
  }

  function resultsPanel() {
    var t = teacherState;
    var search = h('input', { id: 'tr-text', className: 'magic-input', type: 'search', maxlength: '24', value: t.resText, placeholder: 'Buscar alias' });
    search.addEventListener('input', function () { t.resText = search.value; RS.Teacher.refreshTable(); });
    var filters = h('div', { className: 'filters' }, [
      selectEl('tr-grade', 'Curso', [['all', 'Todos']].concat(C.grades.map(function (g) { return [g.id, g.name]; })), t.resGrade, function (v) { t.resGrade = v; RS.Teacher.refreshTable(); }),
      selectEl('tr-mode', 'Modo', [['all', 'Todos'], ['normal', 'Normal'], ['practice', 'Práctica']], t.resMode, function (v) { t.resMode = v; RS.Teacher.refreshTable(); }),
      h('div', { className: 'field' }, [h('label', { 'for': 'tr-text', text: 'Alias' }), search])
    ]);
    var fileInput = h('input', { type: 'file', id: 'tr-import', accept: '.json,application/json', className: 'sr-only' });
    fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) return;
      if (f.size > C.importMaxBytes) { RS.UI.toast('El archivo supera el límite de 1 MB.', 'error'); fileInput.value = ''; return; }
      var reader = new FileReader();
      reader.onload = function () {
        var res = RS.Storage.importResults(String(reader.result));
        if (res.ok) RS.UI.toast('Importación completada: ' + res.added + ' resultados nuevos, ' + res.rejected + ' descartados por no ser válidos.', 'ok');
        else RS.UI.toast(res.error, 'error');
        fileInput.value = '';
        RS.Teacher.refreshTable();
      };
      reader.onerror = function () { RS.UI.toast('No se pudo leer el archivo.', 'error'); };
      reader.readAsText(f);
    });
    var btns = h('div', { className: 'teacher-actions' }, [
      h('button', { type: 'button', className: 'btn-magic', text: 'Exportar resultados (CSV)', onclick: function () {
        var rows = filteredResults();
        if (!rows.length) { RS.UI.toast('No hay resultados para exportar con estos filtros.', 'info'); return; }
        download('razona-stem-resultados.csv', csvForRecords(rows));
      } }),
      h('button', { type: 'button', className: 'btn-magic', text: 'Exportar respaldo (JSON)', onclick: function () { download('razona-stem-respaldo.json', RS.Storage.exportBackup(), 'application/json'); } }),
      h('label', { className: 'btn-magic', 'for': 'tr-import', tabindex: '0', role: 'button', text: 'Importar resultados (JSON)', onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } } }),
      fileInput,
      h('button', { type: 'button', className: 'btn-magic btn-danger', text: 'Eliminar todos los resultados', onclick: function () {
        RS.UI.confirm('¿Eliminar TODOS los resultados guardados en este navegador? Esta acción no se puede deshacer. Exporta un respaldo antes si lo necesitas.', 'Eliminar definitivamente', function () {
          RS.Storage.clearResults(); RS.UI.toast('Resultados eliminados.', 'ok'); RS.Teacher.refreshTable();
        });
      } })
    ]);
    return h('div', null, [filters, btns, h('div', { id: 'teacher-table' })]);
  }

  function resultsTable() {
    var rows = filteredResults();
    if (!rows.length) return h('p', { className: 'empty-note', text: 'No hay resultados almacenados en este dispositivo con los filtros actuales.' });
    var tbody = h('tbody');
    rows.forEach(function (r) {
      var view = h('button', { type: 'button', className: 'mini-btn', text: 'Ver informe', 'aria-label': 'Ver informe de ' + r.alias });
      view.addEventListener('click', function () { RS.UI.showStoredResult(r); });
      tbody.appendChild(h('tr', null, [
        h('td', { text: U.formatDate(r.date) }), h('td', { text: r.alias }), h('td', { text: gradeName(r.grade) }), h('td', { text: charName(r.characterId) }),
        h('td', { text: r.mode === 'practice' ? 'Práctica' : 'Normal' }), h('td', { className: 'num', text: String(r.score) }), h('td', { className: 'num', text: String(r.correct) }),
        h('td', { className: 'num', text: String(r.firstTryIndependent) }), h('td', { className: 'num', text: String(r.hintsUsed) }), h('td', { className: 'num', text: r.activeCrystals + '/4' }),
        h('td', { text: outcomeText(r.outcome) }), h('td', null, view)
      ]));
    });
    return h('div', { className: 'table-wrap' }, h('table', { className: 'magic-table' }, [
      h('caption', { text: rows.length + ' resultado(s) guardados localmente (máximo ' + C.maxStoredResults + '; al superarse se eliminan los más antiguos).' }),
      h('thead', null, h('tr', null, ['Fecha', 'Alias', 'Curso', 'Personaje', 'Modo', 'Puntos', 'Correctas', 'Indep.', 'Con ayuda', 'Cristales', 'Resultado', ''].map(function (x) { return h('th', { scope: 'col', text: x }); }))),
      tbody]));
  }

  function practicePanel() {
    var alias = h('input', { id: 'tp-alias', className: 'magic-input', maxlength: String(C.aliasMaxLength), value: 'Práctica', autocomplete: 'off' });
    var grade = h('select', { id: 'tp-grade', className: 'magic-select' });
    C.grades.forEach(function (g) { grade.appendChild(h('option', { value: String(g.id), text: g.name })); });
    var ch = h('select', { id: 'tp-char', className: 'magic-select' });
    RS.Characters.playable.forEach(function (c) { ch.appendChild(h('option', { value: c.id, text: c.name + ' — ' + c.ability.name })); });
    var timer = h('input', { id: 'tp-timer', type: 'checkbox', className: 'magic-check' });
    var start = h('button', { type: 'button', className: 'btn-magic btn-primary', text: 'Iniciar partida de práctica' });
    start.addEventListener('click', function () {
      RS.UI.startPractice({ alias: alias.value, grade: Number(grade.value), characterId: ch.value, timerEnabled: timer.checked });
    });
    return h('div', { className: 'practice-form' }, [
      h('p', { text: 'La partida de práctica usa el mismo banco de preguntas del curso elegido. Sus resultados se guardan marcados como «práctica» y no ingresan al salón de la fama.' }),
      h('div', { className: 'field' }, [h('label', { 'for': 'tp-alias', text: 'Alias de la sesión' }), alias]),
      h('div', { className: 'field' }, [h('label', { 'for': 'tp-grade', text: 'Curso' }), grade]),
      h('div', { className: 'field' }, [h('label', { 'for': 'tp-char', text: 'Personaje' }), ch]),
      h('div', { className: 'field field-inline' }, [timer, h('label', { 'for': 'tp-timer', text: 'Activar temporizador de 15 minutos en la práctica' })]),
      start
    ]);
  }

  function a11yPanel() {
    var p = RS.UI.prefs();
    function check(id, key, label) {
      var cb = h('input', { id: id, type: 'checkbox', className: 'magic-check' });
      cb.checked = !!p[key];
      cb.addEventListener('change', function () { RS.UI.setPref(key, cb.checked); });
      return h('div', { className: 'field field-inline' }, [cb, h('label', { 'for': id, text: label })]);
    }
    return h('div', null, [
      h('p', { text: 'Adaptaciones que se aplican de inmediato en este dispositivo (también disponibles en Configuración):' }),
      check('ta-motion', 'reducedMotion', 'Movimiento reducido (sin parallax, relámpagos ni animaciones intensas)'),
      check('ta-contrast', 'highContrast', 'Contraste elevado'),
      check('ta-subs', 'subtitles', 'Subtítulos en la introducción'),
      selectEl('ta-size', 'Tamaño del texto', [['normal', 'Normal'], ['large', 'Grande'], ['xlarge', 'Muy grande']], p.textSize, function (v) { RS.UI.setPref('textSize', v); }),
      h('p', { className: 'field-note', text: 'Para estudiantes que necesiten más tiempo, use una partida de práctica con el temporizador desactivado.' })
    ]);
  }

  /* Laboratorio de componentes: demostración del componente G (laberinto). */
  function labPanel() {
    var demo = { id: 'DEMO-G', type: 'maze', component: 'maze', maze: { size: 5, start: [4, 0], goal: [0, 4], walls: [[3, 0], [3, 1], [1, 1], [1, 2], [1, 3], [3, 3], [2, 3]], maxSteps: 12 } };
    var feedback = h('p', { className: 'feedback-line', role: 'status' });
    var cmp = RS.Interactions.render(demo, { order: [], onChange: function () { feedback.textContent = ''; } });
    var run = h('button', { type: 'button', className: 'btn-magic btn-primary', text: 'Ejecutar programa' });
    run.addEventListener('click', function () {
      var res = RS.Interactions.simulateMaze(demo.maze, cmp.getAnswer());
      cmp.markResult(res.reached);
      feedback.textContent = res.reached ? 'La varita llegó a la meta: el algoritmo es correcto.' : (res.blocked ? 'El programa choca contra un muro. Revisa la secuencia.' : 'El programa termina antes de llegar a la meta.');
    });
    return h('div', null, [
      h('p', { text: 'Componente G — Laberinto de instrucciones. Programa la secuencia de movimientos para llevar la varita desde la esquina inferior izquierda hasta la meta dorada. Es un componente reutilizable disponible para ampliar el banco de preguntas (ver docs/question-guide.md); esta demostración no suma puntos.' }),
      cmp.el, run, feedback
    ]);
  }

  RS.Teacher = {
    state: teacherState,
    render: function (root) {
      U.clear(root);
      var tabs = h('div', { className: 'tabs', role: 'tablist', 'aria-label': 'Secciones del modo docente' }, [
        tabButton('bank', 'Banco de preguntas'), tabButton('results', 'Resultados'), tabButton('practice', 'Partida de práctica'),
        tabButton('a11y', 'Accesibilidad'), tabButton('lab', 'Laboratorio de componentes')
      ]);
      tabs.addEventListener('click', function (e) {
        var b = e.target.closest('[data-tab]');
        if (!b) return;
        teacherState.tab = b.dataset.tab; RS.Teacher.refresh();
        var nb = document.getElementById('tt-' + teacherState.tab); if (nb) nb.focus();
      });
      tabs.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var ids = ['bank', 'results', 'practice', 'a11y', 'lab'];
        var i = ids.indexOf(teacherState.tab) + (e.key === 'ArrowRight' ? 1 : -1);
        teacherState.tab = ids[(i + ids.length) % ids.length]; RS.Teacher.refresh();
        var nb = document.getElementById('tt-' + teacherState.tab); if (nb) nb.focus();
      });
      var panel = h('div', { className: 'tab-panel', role: 'tabpanel', id: 'tp-' + teacherState.tab, 'aria-labelledby': 'tt-' + teacherState.tab });
      var content = { bank: bankPanel, results: resultsPanel, practice: practicePanel, a11y: a11yPanel, lab: labPanel }[teacherState.tab]();
      panel.appendChild(content);
      root.appendChild(tabs);
      root.appendChild(panel);
      if (teacherState.tab === 'results') RS.Teacher.refreshTable();
    },
    refresh: function () { var r = document.getElementById('teacher-root'); if (r) this.render(r); },
    refreshTable: function () { var t = document.getElementById('teacher-table'); if (t) { U.clear(t); t.appendChild(resultsTable()); } }
  };
})(window.RS = window.RS || {});

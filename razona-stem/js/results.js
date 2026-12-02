/* =========================================================================
   RAZONA STEM — results.js
   - RS.Results : informe visual de resultados (sección 40), gráfico de
                  competencias, revisión por pregunta, exportación CSV,
                  diploma imprimible (sección 41) y salón de la fama (42).
   - (v1.14: el modo docente se eliminó)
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
      h('button', { type: 'button', className: 'btn-magic btn-primary', dataset: { action: 'play-again' }, text: 'Jugar nuevamente' }),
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
      // v2.0: álbum de cartas coleccionadas
      if (RS.Epic) {
        var album = h('div', { className: 'rh-album', 'aria-label': 'Cartas coleccionadas' });
        var got = C.crystalOrder.filter(function (c) { return t.crystalStates ? t.crystalStates[c] === 'active' : false; });
        if (t.outcome === 'victory') got.push('final');
        C.crystalOrder.concat(['final']).forEach(function (c, i) {
          var card = got.indexOf(c) !== -1 ? RS.Epic.card(c, { small: true }) : h('div', { className: 'hero-card small locked', 'aria-label': 'Carta bloqueada' }, h('div', { className: 'hc-inner' }, h('div', { className: 'hc-back' }, h('span', { text: '?' }))));
          card.style.animationDelay = (2.2 + i * 0.18) + 's';
          album.appendChild(card);
        });
        container.lastChild.appendChild(h('p', { className: 'rh-album-title', text: 'Tu colección: ' + got.length + ' de ' + (C.crystalOrder.length + 1) + ' cartas' }));
        container.lastChild.appendChild(album);
      }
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

})(window.RS = window.RS || {});

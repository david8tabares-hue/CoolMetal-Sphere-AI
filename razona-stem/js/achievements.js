/* =========================================================================
   RAZONA STEM — achievements.js
   Insignias desbloqueables (sección 28). Cada una tiene un diseño original
   (escudo heráldico + glifo) y una condición evaluada sobre la partida.
   Las notificaciones de desbloqueo nunca cubren la pregunta.
   ========================================================================= */
(function (RS) {
  'use strict';

  function solvedIn(s, cat) {
    var ids = s.questionIds.filter(function (id) { return RS.QuestionBank.get(id).category === cat; });
    return ids.length > 0 && ids.every(function (id) { return s.progress[id].status === 'correct'; });
  }
  function all(s, fn) { return s.questionIds.every(function (id) { return fn(s.progress[id]); }); }

  var LIST = [
    { id: 'first-spell', name: 'Primer hechizo', desc: 'Primera respuesta correcta.', glyph: 'ᚨ', color: '#FFD76A',
      test: function (s) { return s.questionIds.some(function (id) { return s.progress[id].status === 'correct'; }); } },
    { id: 'bright-mind', name: 'Mente brillante', desc: 'Tres aciertos consecutivos.', glyph: '✦', color: '#FDE68A',
      test: function (s) { return s.streak >= 3; } },
    { id: 'potions-master', name: 'Maestro de pociones', desc: 'Resolver ambos desafíos científicos.', glyph: '⚗', color: '#10B981',
      test: function (s) { return solvedIn(s, 'science'); } },
    { id: 'hogwarts-mathematician', name: 'Matemático de Hogwarts', desc: 'Resolver ambos desafíos matemáticos.', glyph: 'π', color: '#FFD76A',
      test: function (s) { return solvedIn(s, 'mathematics'); } },
    { id: 'magic-engineer', name: 'Ingeniero mágico', desc: 'Resolver ambos desafíos de ingeniería.', glyph: '⚙', color: '#8B5CF6',
      test: function (s) { return solvedIn(s, 'engineering'); } },
    { id: 'arcane-programmer', name: 'Programador arcano', desc: 'Resolver ambos desafíos tecnológicos.', glyph: '⌘', color: '#38BDF8',
      test: function (s) { return solvedIn(s, 'technology'); } },
    { id: 'crystal-guardian', name: 'Guardián de los cristales', desc: 'Activar los cuatro cristales.', glyph: '◆', color: '#A78BFA',
      test: function (s) { return RS.CONFIG.crystalOrder.every(function (c) { return s.crystals[c] === 'active'; }); } },
    { id: 'no-help', name: 'Sin ayuda', desc: 'Resolver los diez desafíos sin pistas.', glyph: '☉', color: '#F5E6C8',
      test: function (s) { return all(s, function (p) { return p.status === 'correct' && !p.helped; }); } },
    { id: 'perfect-reasoning', name: 'Razonamiento perfecto', desc: 'Diez respuestas correctas en primer intento y sin ayuda.', glyph: '∞', color: '#FFD76A',
      test: function (s) { return all(s, function (p) { return p.status === 'correct' && !p.helped && p.attempts === 1; }); } },
    { id: 'voldemort-vanquisher', name: 'Vencedor de Voldemort', desc: 'Completar ambos desafíos finales correctamente.', glyph: 'ϟ', color: '#4ADE80',
      test: function (s) { return solvedIn(s, 'final'); } },
    { id: 'stem-legend', name: 'Leyenda STEM', desc: 'Obtener al menos 950 puntos.', glyph: '♛', color: '#D4AF37',
      test: function (s) { return RS.Scoring.totals(s).score >= 950; } },
    // Logros de exploración (v1.3): no dependen de los desafíos
    { id: 'villain-hunter', name: 'Cazador de villanos', desc: 'Derrotar tres villanos con Desmaius.', glyph: '⚔', color: '#F87171', explore: true,
      test: function (s) { return (s.villainsDefeated || 0) >= 3; } },
    { id: 'gem-collector', name: 'Coleccionista de gemas', desc: 'Reunir 15 gemas de poder en una partida.', glyph: '◈', color: '#22D3EE', explore: true,
      test: function (s) { return (s.gemsEarned || 0) >= 15; } }
  ];

  var byId = {};
  LIST.forEach(function (a) { byId[a.id] = a; });

  RS.Achievements = {
    list: LIST,
    get: function (id) { return byId[id] || null; },
    /* Devuelve los ids recién desbloqueados (no incluidos aún en la partida). */
    evaluate: function (session) {
      var fresh = [];
      LIST.forEach(function (a) {
        if (session.achievements.indexOf(a.id) !== -1) return;
        try { if (a.test(session)) fresh.push(a.id); } catch (e) { /* condición no evaluable aún */ }
      });
      return fresh;
    },
    badgeMarkup: function (id, locked) {
      var a = byId[id];
      return a ? RS.Art.badge(a.glyph, a.color, locked) : '';
    }
  };
})(window.RS = window.RS || {});

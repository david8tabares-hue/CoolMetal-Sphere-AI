/* =========================================================================
   RAZONA STEM — characters.js
   Personajes jugables y secundarios. Las ilustraciones son SVG originales y
   estilizados generados por código (no se usan fotografías ni imágenes de
   películas). Para sustituirlas por ilustraciones autorizadas, basta con
   asignar una ruta local en `portraitSrc` / `figureSrc` (ver docs/asset-licenses.md).
   ========================================================================= */
(function (RS) {
  'use strict';

  var uidCounter = 0;
  function nid(p) { uidCounter += 1; return p + uidCounter; }

  /* ---------- Datos de los personajes jugables ---------- */
  var PLAYABLE = [
    {
      id: 'harry', name: 'Harry Potter', house: 'Gryffindor',
      personality: ['Valiente', 'Decidido', 'Estratégico', 'Perseverante'],
      specialty: 'Razonamiento deductivo y resolución de problemas bajo presión.',
      description: 'Mantiene la calma cuando todo se complica y encuentra el camino lógico incluso bajo presión.',
      ability: {
        spell: 'expecto-patronum', name: 'Expecto Patronum', kind: 'shield',
        description: 'Invoca un patronus que te protege de la pérdida de energía de tu próxima respuesta incorrecta.',
        effectText: 'Protección preventiva: la siguiente penalización por error queda anulada.'
      },
      colors: { primary: '#B91C1C', secondary: '#D4AF37' },
      art: { skin: '#E8C4A0', hair: '#1B1410', hairStyle: 'messy', eyes: '#2F8F4E', glasses: 'round', scar: true,
        robe: '#16121C', scarf: ['#9B1C1C', '#D4AF37'], mouth: 'smile' },
      portraitSrc: null, figureSrc: null
    },
    {
      id: 'hermione', name: 'Hermione Granger', house: 'Gryffindor',
      personality: ['Inteligente', 'Analítica', 'Organizada', 'Observadora'],
      specialty: 'Razonamiento matemático, científico y lógico.',
      description: 'Lee cada enunciado dos veces y convierte cualquier dato en una pista útil.',
      ability: {
        spell: 'revelio', name: 'Revelio', kind: 'reveal',
        description: 'Revela una pista adicional preparada para el desafío actual, sin entregar la solución.',
        effectText: 'Muestra la pista adicional del desafío (cuenta como ayuda: −15 puntos en esa pregunta).'
      },
      colors: { primary: '#D4AF37', secondary: '#38BDF8' },
      art: { skin: '#EBC9A6', hair: '#6B4226', hairStyle: 'bushy', eyes: '#6B4226', robe: '#16121C', lashes: true,
        scarf: ['#9B1C1C', '#D4AF37'], mouth: 'smile' },
      portraitSrc: null, figureSrc: null
    },
    {
      id: 'ron', name: 'Ron Weasley', house: 'Gryffindor',
      personality: ['Leal', 'Creativo', 'Estratégico', 'Ingenioso'],
      specialty: 'Razonamiento espacial y estrategia.',
      description: 'Ve el tablero completo como en una partida de ajedrez mágico y anticipa cada movimiento.',
      ability: {
        spell: 'protego', name: 'Protego', kind: 'refund',
        description: 'Después de cometer un error, levanta un escudo que recupera la energía perdida por esa penalización.',
        effectText: 'Protección reactiva: devuelve los 10 puntos de energía del último error del desafío actual.'
      },
      colors: { primary: '#EA580C', secondary: '#D4AF37' },
      art: { skin: '#F0CDB0', hair: '#C2501F', hairStyle: 'redshort', eyes: '#3A6EA5', freckles: true, robe: '#16121C',
        scarf: ['#9B1C1C', '#D4AF37'], mouth: 'grin' },
      portraitSrc: null, figureSrc: null
    },
    {
      id: 'luna', name: 'Luna Lovegood', house: 'Ravenclaw',
      personality: ['Creativa', 'Intuitiva', 'Curiosa', 'Original'],
      specialty: 'Pensamiento lateral, patrones y razonamiento abstracto.',
      description: 'Descubre patrones donde otros solo ven ruido y se atreve a mirar los problemas de lado.',
      ability: {
        spell: 'lumos', name: 'Lumos', kind: 'eliminate',
        description: 'Ilumina el desafío: elimina una alternativa incorrecta en preguntas de selección; en otros desafíos muestra una pista equivalente.',
        effectText: 'Elimina una opción incorrecta o revela una pista equivalente (−15 puntos en esa pregunta).'
      },
      colors: { primary: '#38BDF8', secondary: '#C0C7D6' },
      art: { skin: '#F3D9C2', hair: '#E9D79A', hairStyle: 'longblond', eyes: '#7FB2D9', earrings: true, lashes: true, robe: '#141A2E',
        scarf: ['#1E3A8A', '#B08D57'], mouth: 'soft' },
      portraitSrc: null, figureSrc: null
    },
    {
      id: 'neville', name: 'Neville Longbottom', house: 'Gryffindor',
      personality: ['Perseverante', 'Observador', 'Responsable', 'Valiente'],
      specialty: 'Biología, ciencias naturales y razonamiento experimental.',
      description: 'Paciente como un buen experimento: observa, prueba y nunca se rinde.',
      ability: {
        spell: 'herbivicus', name: 'Herbivicus', kind: 'heal',
        description: 'Hace crecer plantas mágicas que te devuelven hasta 20 puntos de energía.',
        effectText: 'Recupera hasta 20 puntos de energía mágica (no altera la puntuación).'
      },
      colors: { primary: '#10B981', secondary: '#D4AF37' },
      art: { skin: '#EBC4A2', hair: '#4A3222', hairStyle: 'roundshort', eyes: '#5B4636', robe: '#16121C',
        scarf: ['#9B1C1C', '#D4AF37'], mouth: 'smile', round: true },
      portraitSrc: null, figureSrc: null
    },
    {
      id: 'draco', name: 'Draco Malfoy', house: 'Slytherin',
      personality: ['Competitivo', 'Astuto', 'Analítico', 'Ambicioso'],
      specialty: 'Deducción, estrategia y resolución de problemas complejos.',
      description: 'Calcula cada jugada con frialdad y aprovecha cualquier ventaja que ofrezca la lógica.',
      ability: {
        spell: 'expelliarmus', name: 'Expelliarmus', kind: 'shield',
        description: 'Desarma el próximo obstáculo mágico: neutraliza la penalización de energía de tu siguiente error.',
        effectText: 'Protección preventiva: la siguiente penalización por error queda neutralizada.'
      },
      colors: { primary: '#15803D', secondary: '#C0C7D6' },
      art: { skin: '#F2D7C4', hair: '#E8E0C0', hairStyle: 'slick', eyes: '#8E9AAF', robe: '#11161A',
        scarf: ['#14532D', '#C0C7D6'], mouth: 'smirk', sharp: true },
      portraitSrc: null, figureSrc: null
    }
  ];

  /* ---------- Personajes secundarios ---------- */
  var SECONDARY = {
    dumbledore: { id: 'dumbledore', name: 'Albus Dumbledore', role: 'Director de la misión',
      art: { skin: '#EAC8AE', hair: '#ECEAE6', hairStyle: 'longwhite', eyes: '#5D8FC9', glasses: 'halfmoon',
        robe: '#4C1D95', robeTrim: '#D4AF37', hat: 'wizard', hatColor: '#4C1D95', beard: 'long', mouth: 'soft', age: true, stars: true } },
    mcgonagall: { id: 'mcgonagall', name: 'Minerva McGonagall', role: 'Guardiana del Cristal de las Matemáticas',
      art: { skin: '#EBCDB5', hair: '#3B3B3B', hairStyle: 'bun', eyes: '#3E6B4E', glasses: 'square',
        robe: '#14532D', robeTrim: '#0B3B20', hat: 'witch', hatColor: '#0F3D22', mouth: 'firm', sharp: true, lashes: true, age: true } },
    snape: { id: 'snape', name: 'Severus Snape', role: 'Guardián del Cristal de la Ciencia',
      art: { skin: '#E3CDB8', hair: '#0D0D10', hairStyle: 'longblack', eyes: '#1A1A1A', robe: '#0A0A0E',
        robeTrim: '#1F1F27', mouth: 'firm', hooked: true, sharp: true, buttons: true } },
    hagrid: { id: 'hagrid', name: 'Rubeus Hagrid', role: 'Guardián del Bosque Prohibido',
      art: { skin: '#D9A982', hair: '#2E1F14', hairStyle: 'huge', eyes: '#1F1408', robe: '#5B3A1E',
        robeTrim: null, beard: 'bushy', mouth: 'grin', big: true, belt: true } },
    flitwick: { id: 'flitwick', name: 'Filius Flitwick', role: 'Guardián del Cristal de la Tecnología',
      art: { skin: '#EAC9A9', hair: '#F2F2EE', hairStyle: 'smallwhite', eyes: '#4A3B2A', robe: '#1E3A8A',
        robeTrim: '#B08D57', mustache: true, mouth: 'grin', small: true, age: true } },
    voldemort: { id: 'voldemort', name: 'Lord Voldemort', role: 'Antagonista',
      art: { skin: '#DCE3E0', hair: null, hairStyle: 'bald', eyes: '#B91C1C', robe: '#050608',
        robeTrim: null, mouth: 'thin', slitNose: true, sharp: true, tattered: true } }
  };

  /* ======================================================================
     Generación de arte SVG (estilo ilustración)
     La cabeza se dibuja en un sistema local centrado en la cara
     (x ∈ [-30, 30], ojos en y = 0, barbilla en y ≈ 41) y se reutiliza en
     el retrato y en la figura de cuerpo entero. Luz principal desde arriba a
     la izquierda: degradados de volumen, sombra lateral, luz de contorno.
     ====================================================================== */

  function clampC(v) { return Math.max(0, Math.min(255, Math.round(v))); }
  function shift(hex, amt) {
    if (!hex || hex.charAt(0) !== '#' || hex.length !== 7) return hex;
    var n = parseInt(hex.slice(1), 16);
    return '#' + ((1 << 24) + (clampC((n >> 16) + amt) << 16) + (clampC(((n >> 8) & 255) + amt) << 8) + clampC((n & 255) + amt)).toString(16).slice(1);
  }
  function lighten(hex, amt) { return shift(hex, amt); }
  function darken(hex, amt) { return shift(hex, -amt); }
  function stops(list) { return list.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] !== undefined ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join(''); }
  function lg(id, x1, y1, x2, y2, list) { return '<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + stops(list) + '</linearGradient>'; }
  function rg(id, cx, cy, r, list) { return '<radialGradient id="' + id + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '">' + stops(list) + '</radialGradient>'; }

  function defs(a, g) {
    var hair = a.hair || '#2A2A2A', robe = a.robe;
    var lining = a.scarf ? a.scarf[0] : (a.robeTrim || darken(robe, 10));
    return '<defs>' +
      rg(g + 'skin', '40%', '32%', '78%', [[0, lighten(a.skin, 20)], [0.55, a.skin], [1, darken(a.skin, 26)]]) +
      lg(g + 'shade', 0, 0, 1, 0, [[0, '#000', 0], [0.52, '#000', 0], [1, '#4A1E10', 0.32]]) +
      lg(g + 'neck', 0, 0, 0, 1, [[0, darken(a.skin, 45)], [0.5, darken(a.skin, 15)], [1, a.skin]]) +
      lg(g + 'hair', 0, 0, 0, 1, [[0, lighten(hair, 34)], [0.4, hair], [1, darken(hair, 18)]]) +
      lg(g + 'hairS', 0, 0, 1, 0, [[0, lighten(hair, 22)], [0.45, hair], [1, darken(hair, 22)]]) +
      rg(g + 'iris', '45%', '40%', '60%', [[0, lighten(a.eyes, 40)], [0.7, a.eyes], [1, darken(a.eyes, 30)]]) +
      rg(g + 'blush', '50%', '50%', '50%', [[0, '#E46F62', a.slitNose ? 0 : 0.38], [1, '#E46F62', 0]]) +
      lg(g + 'robe', 0, 0, 1, 0, [[0, darken(robe, 6)], [0.22, lighten(robe, 26)], [0.55, robe], [1, darken(robe, 14)]]) +
      lg(g + 'robeV', 0, 0, 0, 1, [[0, '#FFFFFF', 0.06], [0.55, '#000', 0], [1, '#000', 0.42]]) +
      lg(g + 'robeBack', 0, 0, 0, 1, [[0, darken(robe, 8)], [1, darken(robe, 22)]]) +
      lg(g + 'lining', 0, 0, 0, 1, [[0, lighten(lining, 18)], [1, darken(lining, 18)]]) +
      lg(g + 'sweater', 0, 0, 1, 0, [[0, '#5A5F6B'], [0.5, '#474B55'], [1, '#33363E']]) +
      rg(g + 'hand', '40%', '35%', '70%', [[0, lighten(a.skin, 16)], [1, darken(a.skin, 22)]]) +
      lg(g + 'boot', 0, 0, 0, 1, [[0, '#3A2A1C'], [1, '#120C07']]) +
      lg(g + 'wand', 0, 0, 1, 0, [[0, '#7A5230'], [1, '#3B2412']]) +
      rg(g + 'bg', '50%', '38%', '72%', [[0, '#26345F'], [0.6, '#121A38'], [1, '#060A18']]) +
      rg(g + 'rim', '30%', '20%', '80%', [[0, '#FFE7B0', 0.35], [1, '#FFE7B0', 0]]) +
      '</defs>';
  }

  /* ---------- Cabello (capas trasera y delantera) ---------- */
  function strands(list, color, w, op) {
    return '<g fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round" opacity="' + op + '">' +
      list.map(function (d) { return '<path d="' + d + '"/>'; }).join('') + '</g>';
  }
  function cloud(cx, cy, rx, ry, n, r, fill, seed) {
    var s = '';
    for (var i = 0; i < n; i++) {
      var t = i / n * Math.PI * 2, k = (Math.sin(i * 12.9898 + seed) * 43758.5453) % 1;
      var rr = r * (0.8 + Math.abs(k) * 0.45);
      s += '<circle cx="' + (cx + Math.cos(t) * rx).toFixed(1) + '" cy="' + (cy + Math.sin(t) * ry).toFixed(1) + '" r="' + rr.toFixed(1) + '"/>';
    }
    return '<g fill="' + fill + '">' + s + '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '"/></g>';
  }

  function hairLayers(a, g) {
    var H = 'url(#' + g + 'hair)', HS = 'url(#' + g + 'hairS)', dk = darken(a.hair || '#000', 30), lt = lighten(a.hair || '#000', 45);
    switch (a.hairStyle) {
      case 'messy': return {
        back: '<path fill="' + HS + '" d="M-33 2 C-38 -30 -20 -54 2 -53 C26 -54 40 -32 34 2 Z"/>',
        front: '<path fill="' + H + '" d="M-32 -4 C-35 -34 -18 -50 2 -50 C22 -50 36 -36 33 -4 L29 -14 L26 -6 L22 -21 L17 -11 L12 -25 L6 -14 L1 -27 L-4 -13 L-9 -25 L-14 -12 L-19 -23 L-23 -9 L-28 -17 Z"/>' +
          strands(['M-20 -44 Q-10 -36 -12 -24', 'M4 -48 Q10 -38 6 -26', 'M20 -42 Q28 -32 24 -18'], lt, 1.2, 0.35) };
      case 'bushy': return {
        back: cloud(0, -2, 40, 46, 16, 15, HS, 3) + cloud(0, 30, 44, 22, 10, 13, darken(a.hair, 12), 7),
        front: '<path fill="' + H + '" d="M-31 -2 C-35 -40 -10 -53 4 -51 C24 -50 37 -36 32 -4 C27 -24 15 -34 -1 -33 C-14 -31 -25 -20 -31 -2 Z"/>' +
          strands(['M-24 -36 q6 4 2 10 q-4 6 2 10', 'M-8 -46 q6 4 2 10', 'M14 -44 q6 4 2 10 q-4 6 2 10', 'M-40 10 q6 4 2 10 q-4 6 2 10', 'M38 6 q-6 4 -2 10 q4 6 -2 10'], dk, 1.4, 0.5) +
          strands(['M-18 -42 q5 3 2 8', 'M6 -46 q5 3 2 8'], lt, 1.2, 0.4) };
      case 'redshort': return {
        back: '<path fill="' + HS + '" d="M-33 0 C-37 -34 -16 -52 2 -52 C24 -52 38 -34 33 0 Z"/>',
        front: '<path fill="' + H + '" d="M-32 -6 C-33 -38 -14 -50 4 -49 C24 -48 36 -36 32 -6 C28 -24 16 -32 5 -31 L-1 -24 L-5 -31 C-18 -30 -27 -21 -32 -6 Z"/>' +
          strands(['M-22 -40 Q-14 -34 -16 -26', 'M10 -46 Q18 -40 16 -32', 'M24 -36 Q30 -28 28 -20'], lt, 1.2, 0.45) };
      case 'longblond': return {
        back: '<path fill="' + HS + '" d="M-34 -4 C-40 -44 -14 -55 2 -55 C22 -55 42 -42 35 -4 L42 72 C32 82 22 76 17 62 L-17 62 C-22 76 -32 82 -42 72 Z"/>' +
          strands(['M-36 10 Q-38 40 -36 70', 'M-28 20 Q-30 46 -26 66', 'M36 10 Q38 40 36 70', 'M28 20 Q30 46 26 66'], dk, 1.3, 0.35),
        front: '<path fill="' + H + '" d="M-32 0 C-33 -36 -14 -51 0 -51 C16 -51 33 -36 32 0 C27 -24 14 -40 1 -42 C-12 -40 -26 -24 -32 0 Z"/>' +
          strands(['M-4 -48 Q-16 -36 -24 -14', 'M4 -48 Q16 -36 24 -14'], lt, 1.2, 0.5) };
      case 'roundshort': return {
        back: '<path fill="' + HS + '" d="M-33 0 C-36 -36 -16 -52 2 -52 C22 -52 37 -36 33 0 Z"/>',
        front: '<path fill="' + H + '" d="M-32 -6 C-33 -40 -12 -51 2 -51 C20 -51 35 -38 32 -6 C25 -20 12 -27 0 -27 C-12 -27 -25 -20 -32 -6 Z"/>' +
          strands(['M-16 -44 Q-8 -36 -10 -28', 'M10 -46 Q16 -38 14 -30'], lt, 1.1, 0.4) };
      case 'slick': return {
        back: '<path fill="' + HS + '" d="M-32 -2 C-35 -42 -12 -53 4 -53 C24 -53 37 -38 32 -2 Z"/>',
        front: '<path fill="' + H + '" d="M-31 -8 C-31 -38 -10 -49 6 -48 C25 -47 35 -34 32 -8 C27 -27 10 -35 -6 -33 C-19 -31 -27 -21 -31 -8 Z"/>' +
          strands(['M-22 -36 Q0 -46 26 -34', 'M-26 -26 Q0 -40 30 -26', 'M-18 -42 Q4 -50 22 -42'], lt, 1.3, 0.55) };
      case 'longwhite': return {
        back: '<path fill="' + HS + '" d="M-35 -8 C-39 -36 -18 -48 0 -48 C18 -48 39 -36 35 -8 L44 96 L-44 96 Z"/>' +
          strands(['M-38 10 Q-40 50 -36 90', 'M-30 20 Q-32 60 -28 92', 'M38 10 Q40 50 36 90', 'M30 20 Q32 60 28 92'], darken(a.hair, 40), 1.2, 0.35),
        front: '<path fill="' + H + '" d="M-31 2 C-31 -22 -20 -30 -12 -30 L-24 10 Z M31 2 C31 -22 20 -30 12 -30 L24 10 Z"/>' };
      case 'bun': return {
        back: '<circle cx="0" cy="-52" r="13" fill="' + H + '"/>' + strands(['M-8 -56 Q0 -62 8 -56', 'M-9 -50 Q0 -44 9 -50'], dk, 1.2, 0.5),
        front: '<path fill="' + H + '" d="M-32 -2 C-33 -38 -14 -49 0 -49 C14 -49 33 -38 32 -2 C27 -26 14 -36 0 -36 C-14 -36 -27 -26 -32 -2 Z"/>' +
          '<path d="M0 -49 L0 -37" stroke="' + dk + '" stroke-width="1.2" opacity=".6"/>' + strands(['M-4 -46 Q-20 -40 -28 -14', 'M4 -46 Q20 -40 28 -14'], lt, 1, 0.45) };
      case 'longblack': return {
        back: '<path fill="' + HS + '" d="M-34 -4 C-37 -43 -14 -53 0 -53 C14 -53 37 -43 34 -4 L38 52 L24 54 L22 0 L-22 0 L-24 54 L-38 52 Z"/>',
        front: '<path fill="' + H + '" d="M-32 8 C-34 -37 -14 -49 0 -49 C14 -49 34 -37 32 8 C29 -14 18 -30 2 -32 L0 -26 L-2 -32 C-18 -30 -29 -14 -32 8 Z"/>' +
          '<path fill="' + H + '" d="M-32 6 L-31 44 L-24 42 L-25 2 Z M32 6 L31 44 L24 42 L25 2 Z"/>' +
          strands(['M-6 -46 Q-20 -36 -28 -4', 'M6 -46 Q20 -36 28 -4', 'M-28 10 Q-29 28 -28 40', 'M28 10 Q29 28 28 40'], lt, 1, 0.3) };
      case 'huge': return {
        back: cloud(0, 6, 44, 50, 18, 17, HS, 11),
        front: '<path fill="' + H + '" d="M-34 0 C-39 -46 -12 -58 4 -56 C26 -56 43 -42 35 0 C29 -24 15 -35 0 -35 C-16 -35 -28 -24 -34 0 Z"/>' +
          strands(['M-26 -40 q6 4 2 10 q-4 6 2 10', 'M-4 -50 q6 4 2 10', 'M18 -46 q6 4 2 10 q-4 6 2 10'], dk, 1.6, 0.55) };
      case 'smallwhite': return {
        back: '',
        front: cloud(-31, -6, 4, 5, 6, 6, H, 2) + cloud(31, -6, 4, 5, 6, 6, H, 5) +
          '<path fill="' + H + '" d="M-20 -34 Q0 -44 20 -34 Q10 -38 0 -37 Q-10 -38 -20 -34 Z"/>' };
      default: return { back: '', front: '' };
    }
  }

  /* ---------- Rostro ---------- */
  function eye(x, a, g, side) {
    var narrow = a.sharp ? 0.8 : 1;
    var s = '<g transform="translate(' + x + ',0)">';
    if (a.slitNose) {
      s += '<path d="M-7 0 Q0 -4.4 7 0 Q0 3.6 -7 0 Z" fill="#E8E2D2"/><ellipse cx="0" cy="0" rx="3.2" ry="3.2" fill="' + a.eyes + '"/><ellipse cx="0" cy="0" rx=".9" ry="3" fill="#120404"/>' +
        '<path d="M-7.5 .3 Q0 -5 7.5 -.5" stroke="#5E6B66" stroke-width="1.3" fill="none"/>';
      return s + '</g>';
    }
    s += '<path d="M-7.2 0.4 Q0 ' + (-5.2 * narrow) + ' 7.2 0 Q0 ' + (4 * narrow) + ' -7.2 0.4 Z" fill="#FBF6EE"/>';
    s += '<clipPath id="' + g + 'ec' + side + '"><path d="M-7.2 0.4 Q0 ' + (-5.2 * narrow) + ' 7.2 0 Q0 ' + (4 * narrow) + ' -7.2 0.4 Z"/></clipPath>';
    s += '<g clip-path="url(#' + g + 'ec' + side + ')"><circle cx="0.4" cy="0" r="3.7" fill="url(#' + g + 'iris)"/><circle cx="0.4" cy="0" r="1.8" fill="#0D0A08"/>' +
      '<path d="M-8 -3 Q0 -6 8 -3 L8 -1 Q0 -4 -8 -1 Z" fill="#000" opacity=".18"/></g>';
    s += '<circle cx="1.8" cy="-1.3" r="1.1" fill="#fff"/><circle cx="-0.8" cy="1.2" r=".5" fill="#fff" opacity=".7"/>';
    s += '<path d="M-7.8 0.6 Q-1 ' + (-6.2 * narrow) + ' 7.6 -0.4" stroke="#2A1A12" stroke-width="1.5" fill="none" stroke-linecap="round"/>';
    if (a.lashes) s += '<path d="M' + (side < 0 ? '-7.6 0.2 l-2.2 -1.6 M-6 -2 l-1.6 -2' : '7.4 -0.4 l2.2 -1.6 M5.8 -2.4 l1.6 -2') + '" stroke="#2A1A12" stroke-width="1.1" stroke-linecap="round"/>';
    s += '<path d="M-5 3.4 Q0 ' + (4.6 * narrow) + ' 5 3" stroke="' + darken(a.skin, 50) + '" stroke-width=".7" fill="none" opacity=".5"/>';
    return s + '</g>';
  }

  function brow(x, a, side) {
    var col = a.browColor || (a.hair && a.hairStyle !== 'longwhite' && a.hairStyle !== 'smallwhite' && a.hairStyle !== 'slick' ? darken(a.hair, 10) : (a.hairStyle === 'slick' ? '#B8AF90' : '#A8A6A0'));
    if (a.slitNose) col = darken(a.skin, 30);
    var tilt = a.sharp ? 2.6 : (a.mouth === 'grin' ? -1 : 0);
    var y = -9.5;
    var d = side < 0
      ? 'M' + (x - 8) + ' ' + (y + 1 + tilt) + ' Q' + (x - 1) + ' ' + (y - 4) + ' ' + (x + 7) + ' ' + (y + 0.5 - tilt * .3) + ' Q' + (x - 1) + ' ' + (y - 1.8) + ' ' + (x - 8) + ' ' + (y + 2.6 + tilt) + ' Z'
      : 'M' + (x + 8) + ' ' + (y + 1 + tilt) + ' Q' + (x + 1) + ' ' + (y - 4) + ' ' + (x - 7) + ' ' + (y + 0.5 - tilt * .3) + ' Q' + (x + 1) + ' ' + (y - 1.8) + ' ' + (x + 8) + ' ' + (y + 2.6 + tilt) + ' Z';
    return '<path d="' + d + '" fill="' + col + '"/>';
  }

  function mouth(a) {
    var lipLine = a.slitNose ? '#6F7A75' : darken(a.skin, 75), lip = a.slitNose ? '#B9C2BE' : shift('#C0675A', 0);
    switch (a.mouth) {
      case 'smile': return '<path d="M-8.5 23 Q0 28.5 8.5 23" stroke="' + lipLine + '" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M-5 25.6 Q0 30 5 25.6 Q0 27.4 -5 25.6 Z" fill="' + lip + '" opacity=".85"/>';
      case 'grin': return '<path d="M-10 22 Q0 33 10 22 Q0 25 -10 22 Z" fill="#5E1E1A"/><path d="M-8 22.8 Q0 25.4 8 22.8 L7.4 24.4 Q0 26.6 -7.4 24.4 Z" fill="#F7F1E6"/><path d="M-10 22 Q0 33 10 22" stroke="' + lipLine + '" stroke-width="1.3" fill="none"/>';
      case 'smirk': return '<path d="M-7 25 Q2 27 9 21.5" stroke="' + lipLine + '" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M-3 26.4 Q2 28.6 6 25.6" stroke="' + lip + '" stroke-width="1.6" fill="none" opacity=".7"/>';
      case 'firm': return '<path d="M-8 25 Q0 24 8 25" stroke="' + lipLine + '" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M-4.5 26.6 Q0 28 4.5 26.6" stroke="' + lip + '" stroke-width="1.4" fill="none" opacity=".6"/>';
      case 'thin': return '<path d="M-9 25 Q0 23.4 9 25" stroke="' + lipLine + '" stroke-width="1.3" fill="none" stroke-linecap="round"/>';
      default: return '<path d="M-6.5 24.5 Q0 27.5 6.5 24.5" stroke="' + lipLine + '" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M-4 26 Q0 28.6 4 26 Q0 27 -4 26 Z" fill="' + lip + '" opacity=".75"/>';
    }
  }

  function headSVG(a, g) {
    var w = a.round ? 31 : (a.sharp ? 27 : 29);
    var jaw = a.sharp ? 0.38 : (a.round ? 0.55 : 0.46);
    var facePath = 'M0 -41 C' + (w * 0.78) + ' -41 ' + w + ' -28 ' + w + ' -7 C' + w + ' 10 ' + (w * 0.84) + ' 24 ' + (w * jaw) + ' 34 C9 39.5 4.5 41.5 0 41.5 C-4.5 41.5 -9 39.5 ' + (-w * jaw) + ' 34 C' + (-w * 0.84) + ' 24 ' + (-w) + ' 10 ' + (-w) + ' -7 C' + (-w) + ' -28 ' + (-w * 0.78) + ' -41 0 -41 Z';
    var hl = hairLayers(a, g);
    var s = hl.back;
    // cuello con sombra bajo la barbilla
    s += '<path d="M-11.5 26 L-13 56 Q0 62 13 56 L11.5 26 Z" fill="url(#' + g + 'neck)"/>';
    // orejas
    [-1, 1].forEach(function (k) {
      s += '<path d="M' + (k * (w - 1)) + ' -6 C' + (k * (w + 8)) + ' -10 ' + (k * (w + 8)) + ' 14 ' + (k * (w - 1)) + ' 12 Z" fill="' + (k < 0 ? lighten(a.skin, 4) : darken(a.skin, 14)) + '"/>' +
        '<path d="M' + (k * (w + 1)) + ' -3 C' + (k * (w + 5)) + ' -4 ' + (k * (w + 5)) + ' 8 ' + (k * (w + 1)) + ' 8" stroke="' + darken(a.skin, 40) + '" stroke-width="1" fill="none" opacity=".6"/>';
    });
    s += '<path d="' + facePath + '" fill="url(#' + g + 'skin)"/>';
    s += '<path d="' + facePath + '" fill="url(#' + g + 'shade)"/>';
    // mejillas, cuencas y modelado
    s += '<ellipse cx="-16" cy="12" rx="8" ry="5.5" fill="url(#' + g + 'blush)"/><ellipse cx="16" cy="12" rx="8" ry="5.5" fill="url(#' + g + 'blush)"/>';
    s += '<path d="M-19 -5 Q-11 -9 -3 -5 M3 -5 Q11 -9 19 -5" stroke="' + darken(a.skin, 30) + '" stroke-width="2.4" fill="none" opacity=".18"/>';
    if (a.hairStyle === 'bald') s += '<ellipse cx="-8" cy="-30" rx="12" ry="6" fill="#fff" opacity=".18"/>';
    if (a.age) s += strands(['M-22 -20 Q-12 -23 -2 -21', 'M2 -21 Q12 -23 22 -20', 'M-24 4 Q-21 8 -22 12', 'M24 4 Q21 8 22 12', 'M-12 20 Q-15 26 -12 30', 'M12 20 Q15 26 12 30'], darken(a.skin, 45), 0.8, 0.45);
    s += brow(-11, a, -1) + brow(11, a, 1);
    s += eye(-11, a, g, -1) + eye(11, a, g, 1);
    // nariz
    if (a.slitNose) s += '<path d="M-2.4 10 L-1 14 M2.4 10 L1 14" stroke="#6F7A75" stroke-width="1.4" stroke-linecap="round"/><path d="M-4 4 Q0 2 4 4" stroke="#B0BAB6" stroke-width="1" fill="none" opacity=".6"/>';
    else if (a.hooked) s += '<path d="M1 -2 Q6 8 5.5 14 Q2 17 -3 15" stroke="' + darken(a.skin, 55) + '" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M1 -2 Q5 8 5 13 L2 13 Z" fill="' + darken(a.skin, 20) + '" opacity=".5"/>';
    else s += '<path d="M1.5 0 Q3.6 9 4.4 12.5 Q2 15.6 -1.4 14.8" stroke="' + darken(a.skin, 48) + '" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M-4 14.2 Q-5.4 13 -4 11.8" stroke="' + darken(a.skin, 48) + '" stroke-width="1" fill="none" opacity=".7"/><ellipse cx="-1" cy="8" rx="1.6" ry="4" fill="#fff" opacity=".22"/>';
    s += mouth(a);
    // pecas, cicatriz, pendientes
    if (a.freckles) s += '<g fill="#B8683F" opacity=".55">' + [[-19, 8], [-15, 11], [-21, 12], [-11, 9], [19, 8], [15, 11], [21, 12], [11, 9], [-2, 6], [2, 7]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r=".9"/>'; }).join('') + '</g>';
    if (a.scar) s += '<path d="M-6 -36 L-2 -30 L-6 -29 L-1 -22" stroke="#A8453A" stroke-width="1.5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>';
    if (a.earrings) s += [-1, 1].map(function (k) {
      return '<g transform="translate(' + (k * (w + 3)) + ',18)"><path d="M0 0 L0 4" stroke="#C9A64B" stroke-width=".8"/><path d="M-3.2 6 Q0 2 3.2 6 Q3 12 0 14 Q-3 12 -3.2 6 Z" fill="#D9486B"/><path d="M0 2.6 L-2.4 -2 M0 2.6 L2.2 -2.4" stroke="#3E9B4F" stroke-width="1.2"/></g>';
    }).join('');
    // barba y bigote
    if (a.beard === 'long') {
      s += '<path fill="url(#' + g + 'hair)" d="M-27 12 C-22 32 -10 38 0 38 C10 38 22 32 27 12 C34 52 26 112 0 156 C-26 112 -34 52 -27 12 Z"/>' +
        strands(['M-10 44 Q-8 90 -2 140', 'M6 44 Q6 92 2 140', 'M-18 40 Q-20 76 -10 112', 'M18 40 Q20 76 10 112'], darken(a.hair, 45), 1, 0.4) +
        '<path fill="' + lighten(a.hair, 4) + '" d="M-15 21 Q-7 15 0 20 Q7 15 15 21 Q9 28 0 24.5 Q-9 28 -15 21 Z"/>';
    }
    if (a.beard === 'bushy') {
      s += cloud(0, 50, 26, 14, 12, 10, 'url(#' + g + 'hair)', 4) +
        '<path fill="url(#' + g + 'hair)" d="M-33 -2 C-34 30 -20 40 0 41 C20 40 34 30 33 -2 C38 34 30 60 0 66 C-30 60 -38 34 -33 -2 Z"/>' +
        '<path d="M-9 24 Q0 31 9 24 Q0 27 -9 24 Z" fill="#5E1E1A"/>' +
        strands(['M-24 30 q4 4 0 8', 'M-8 46 q4 4 0 8', 'M12 44 q4 4 0 8', 'M24 28 q4 4 0 8'], darken(a.hair, 25), 1.3, 0.6) +
        '<path fill="url(#' + g + 'hair)" d="M-15 20 Q-7 15 0 19 Q7 15 15 20 Q8 24 0 22.5 Q-8 24 -15 20 Z"/>';
    }
    if (a.mustache) s += '<path fill="url(#' + g + 'hair)" d="M-14 20 Q-7 14 0 19 Q7 14 14 20 Q9 25 0 22 Q-9 25 -14 20 Z"/>';
    s += hl.front;
    // gafas
    if (a.glasses === 'round') s += '<g fill="rgba(200,225,255,.08)" stroke="#1A1612" stroke-width="1.6"><circle cx="-11" cy="0" r="8.6"/><circle cx="11" cy="0" r="8.6"/></g><path d="M-2.4 -1 Q0 -3 2.4 -1 M-19.6 -1 L-' + (w + 2) + ' -4 M19.6 -1 L' + (w + 2) + ' -4" stroke="#1A1612" stroke-width="1.5" fill="none"/><path d="M-16 -4 Q-13 -6 -10 -6" stroke="#fff" stroke-width=".9" opacity=".5" fill="none"/>';
    if (a.glasses === 'halfmoon') s += '<g fill="rgba(200,225,255,.12)" stroke="#C9A64B" stroke-width="1.3"><path d="M-19.5 2 L-3 2 Q-3.5 10 -11 10 Q-19 10 -19.5 2 Z"/><path d="M3 2 L19.5 2 Q19 10 11 10 Q3.5 10 3 2 Z"/></g><path d="M-3 2.5 Q0 1 3 2.5" stroke="#C9A64B" stroke-width="1.2" fill="none"/>';
    if (a.glasses === 'square') s += '<g fill="rgba(200,225,255,.08)" stroke="#2A2622" stroke-width="1.4"><rect x="-19.5" y="-5.5" width="16" height="11" rx="2"/><rect x="3.5" y="-5.5" width="16" height="11" rx="2"/></g><path d="M-3.5 -1 L3.5 -1" stroke="#2A2622" stroke-width="1.3"/>';
    s += hat(a, g);
    // luz de contorno (izquierda)
    s += '<path d="M-' + (w - 1) + ' -14 C-' + (w - 1) + ' 6 -' + (w * 0.8) + ' 22 -' + (w * 0.5) + ' 31" stroke="' + lighten(a.skin, 40) + '" stroke-width="1.4" fill="none" opacity=".55"/>';
    return s;
  }

  function hat(a, g) {
    var c = a.hatColor;
    if (a.hat === 'wizard') {
      return '<path d="M-29 -38 C-22 -66 -8 -98 16 -124 C10 -98 18 -68 31 -38 Z" fill="' + c + '"/><path d="M-29 -38 C-22 -66 -8 -98 16 -124 C2 -96 -8 -66 -10 -38 Z" fill="#fff" opacity=".1"/>' +
        '<ellipse cx="1" cy="-38" rx="47" ry="10" fill="' + darken(c, 12) + '"/><path d="M-46 -38 Q1 -48 48 -38" stroke="' + lighten(c, 30) + '" stroke-width="1.2" fill="none" opacity=".6"/>' +
        '<path d="M-27 -44 Q1 -52 29 -44 L30 -38 Q1 -46 -28 -38 Z" fill="#C9A64B"/>' +
        '<g fill="#FFD76A"><path d="M4 -86 l2 5 5 .6 -3.8 3.4 1 5 -4.2 -2.6 -4.2 2.6 1 -5 -3.8 -3.4 5 -.6z"/><circle cx="-8" cy="-60" r="1.6"/><circle cx="16" cy="-66" r="1.3"/><circle cx="10" cy="-104" r="1.1"/></g>';
    }
    if (a.hat === 'witch') {
      return '<path d="M-27 -40 C-18 -70 0 -100 22 -118 L30 -110 C18 -96 22 -70 29 -40 Z" fill="' + c + '"/><path d="M-27 -40 C-18 -70 0 -100 22 -118 C4 -96 -6 -70 -8 -40 Z" fill="#fff" opacity=".08"/>' +
        '<ellipse cx="0" cy="-39" rx="53" ry="10" fill="' + darken(c, 10) + '"/><path d="M-26 -46 Q0 -53 28 -46 L29 -40 Q0 -47 -27 -40 Z" fill="' + darken(c, 22) + '"/>' +
        '<path d="M-52 -39 Q0 -50 53 -39" stroke="' + lighten(c, 30) + '" stroke-width="1" fill="none" opacity=".5"/>';
    }
    return '';
  }

  /* ---------- Manos ---------- */
  function hand(x, y, a, g, flip) {
    var k = flip ? -1 : 1;
    return '<g transform="translate(' + x + ',' + y + ') scale(' + k + ',1)">' +
      '<path d="M-7 -6 C-9 2 -7 10 -1 12 C5 13 9 8 8 0 C7.5 -5 5 -8 0 -8 C-3 -8 -6 -8 -7 -6 Z" fill="url(#' + g + 'hand)"/>' +
      '<path d="M7 -2 C11 0 11 5 8 7" fill="' + darken(a.skin, 6) + '"/>' +
      '<path d="M-5 4 Q-2 6 1 5 M-5 7.6 Q-2 9.4 1 8.6" stroke="' + darken(a.skin, 50) + '" stroke-width=".7" fill="none" opacity=".55"/></g>';
  }

  /* ---------- Torso (compartido entre retrato y figura) ---------- */
  function studentFront(a, g, top, bottom) {
    // jersey gris, camisa blanca y corbata de la casa
    var sc = a.scarf;
    return '<path d="M74 ' + top + ' L126 ' + top + ' L132 ' + bottom + ' L68 ' + bottom + ' Z" fill="url(#' + g + 'sweater)"/>' +
      '<path d="M84 ' + top + ' L100 ' + (top + 34) + ' L116 ' + top + ' Z" fill="#EFEAE0"/>' +
      '<path d="M84 ' + top + ' L94 ' + (top + 12) + ' L100 ' + (top + 6) + ' Z M116 ' + top + ' L106 ' + (top + 12) + ' L100 ' + (top + 6) + ' Z" fill="#FFFFFF"/>' +
      '<path d="M97 ' + (top + 8) + ' L103 ' + (top + 8) + ' L106 ' + (top + 48) + ' L100 ' + (top + 56) + ' L94 ' + (top + 48) + ' Z" fill="' + sc[0] + '"/>' +
      '<path d="M95.6 ' + (top + 20) + ' L104.6 ' + (top + 16) + ' M95 ' + (top + 32) + ' L105.4 ' + (top + 28) + ' M95 ' + (top + 44) + ' L105.6 ' + (top + 40) + '" stroke="' + sc[1] + '" stroke-width="2.2"/>' +
      '<path d="M84 ' + top + ' L100 ' + (top + 34) + ' L116 ' + top + '" stroke="#2C2F36" stroke-width="3" fill="none"/>';
  }
  function scarfSVG(a, top) {
    var sc = a.scarf, d = '', i;
    for (i = 0; i < 4; i++) d += '<path d="M' + (114 + i * 0.6) + ' ' + (top + 26 + i * 22) + ' L' + (127 + i * 0.8) + ' ' + (top + 24 + i * 22) + ' L' + (128 + i * 0.8) + ' ' + (top + 32 + i * 22) + ' L' + (115 + i * 0.6) + ' ' + (top + 34 + i * 22) + ' Z" fill="' + sc[1] + '"/>';
    var fr = '';
    for (i = 0; i < 6; i++) fr += '<path d="M' + (117 + i * 2.4) + ' ' + (top + 112) + ' l0 7" stroke="' + sc[0] + '" stroke-width="1.4"/>';
    return '<path d="M72 ' + (top - 6) + ' Q100 ' + (top + 12) + ' 128 ' + (top - 6) + ' L131 ' + (top + 8) + ' Q100 ' + (top + 28) + ' 69 ' + (top + 8) + ' Z" fill="' + sc[0] + '"/>' +
      '<path d="M76 ' + (top - 1) + ' L79 ' + (top + 11) + ' M90 ' + (top + 4) + ' L91 ' + (top + 16) + ' M110 ' + (top + 4) + ' L109 ' + (top + 16) + ' M124 ' + (top - 1) + ' L121 ' + (top + 11) + '" stroke="' + sc[1] + '" stroke-width="3.4"/>' +
      '<path d="M112 ' + (top + 14) + ' L129 ' + (top + 12) + ' L132 ' + (top + 112) + ' L115 ' + (top + 114) + ' Z" fill="' + sc[0] + '"/>' + d + fr +
      '<path d="M72 ' + (top - 6) + ' Q100 ' + (top + 12) + ' 128 ' + (top - 6) + '" stroke="#000" stroke-width="1" fill="none" opacity=".25"/>';
  }

  /* ---------- Retrato de busto (viewBox 200×240) ---------- */
  function portraitSVG(art, opts) {
    opts = opts || {};
    var g = nid('p');
    var bg = opts.noBg ? '' : '<rect width="200" height="240" fill="url(#' + g + 'bg)"/><circle cx="100" cy="96" r="88" fill="url(#' + g + 'rim)"/>' +
      '<circle cx="100" cy="100" r="86" fill="none" stroke="' + (opts.ring || '#D4AF37') + '" stroke-opacity=".28" stroke-width="1.5"/>';
    var hs = art.hat ? 1.05 : (art.hairStyle === 'huge' || art.beard === 'bushy' ? 1.05 : 1.22);
    var hy = art.hat ? 122 : 104;
    var body = '<path d="M14 240 C18 200 54 176 100 174 C146 176 182 200 186 240 Z" fill="url(#' + g + 'robe)"/>' +
      '<path d="M14 240 C18 200 54 176 100 174 C146 176 182 200 186 240 Z" fill="url(#' + g + 'robeV)"/>';
    if (art.scarf) body += studentFront(art, g, 186, 240).replace(/L132 240 L68 240/, 'L136 240 L64 240') + scarfSVG(art, 184) +
      '<path d="M60 186 Q74 180 84 188 L74 240 L46 240 Z M140 186 Q126 180 116 188 L126 240 L154 240 Z" fill="url(#' + g + 'robe)"/>';
    else body += '<path d="M84 180 L100 220 L116 180" fill="' + (art.robeTrim || darken(art.robe, 20)) + '"/>' + (art.robeTrim ? '<path d="M56 194 Q100 228 144 194" stroke="' + art.robeTrim + '" stroke-width="3" fill="none" opacity=".7"/>' : '');
    return '<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" focusable="false">' + defs(art, g) + bg +
      '<g class="pt-body">' + body + '<g transform="translate(100,' + hy + ') scale(' + hs + ')">' + headSVG(art, g) + '</g></g></svg>';
  }

  /* ---------- Figura de cuerpo entero (viewBox 200×420) ---------- */
  function robeBody(a, g) {
    var R = 'url(#' + g + 'robe)', RV = 'url(#' + g + 'robeV)', L = 'url(#' + g + 'lining)';
    var dk = darken(a.robe, 30), lt = lighten(a.robe, 45);
    var hem = a.tattered ? 'L176 404 L166 396 L158 410 L146 398 L134 412 L122 400 L110 412 L98 400 L86 412 L74 398 L62 410 L50 398 L38 410 L28 400 L24 404' : 'Q150 412 100 406 Q50 412 24 404';
    var s = '';
    // capa trasera
    s += '<path d="M50 128 C40 200 32 300 22 404 L178 404 C168 300 160 200 150 128 Z" fill="url(#' + g + 'robeBack)"/>';
    // capucha / cuello
    s += '<path d="M62 120 Q100 104 138 120 Q132 134 100 136 Q68 134 62 120 Z" fill="' + darken(a.robe, 14) + '"/>';
    if (a.scarf) {
      s += studentFront(a, g, 124, 300);
      // paneles delanteros abiertos con forro de color
      s += '<path d="M56 124 C68 118 80 120 86 126 L92 260 C88 320 82 370 80 406 L24 404 C34 320 44 220 56 124 Z" fill="' + R + '"/>' +
        '<path d="M144 124 C132 118 120 120 114 126 L108 260 C112 320 118 370 120 406 L176 404 C166 320 156 220 144 124 Z" fill="' + R + '"/>' +
        '<path d="M86 126 L92 260 C88 320 82 370 80 406 L86 406 C88 370 94 320 97 262 L90 126 Z" fill="' + L + '"/>' +
        '<path d="M114 126 L108 260 C112 320 118 370 120 406 L114 406 C112 370 106 320 103 262 L110 126 Z" fill="' + L + '"/>';
      s += '<path d="M24 404 C34 320 44 220 56 124 C68 118 80 120 86 126 L92 260 C88 320 82 370 80 406 Z" fill="' + RV + '"/>' +
        '<path d="M176 404 C166 320 156 220 144 124 C132 118 120 120 114 126 L108 260 C112 320 118 370 120 406 Z" fill="' + RV + '"/>';
      s += scarfSVG(a, 120);
    } else {
      s += '<path d="M56 124 C70 118 130 118 144 124 C156 220 166 320 176 404 ' + hem + ' C34 320 44 220 56 124 Z" fill="' + R + '"/>';
      s += '<path d="M56 124 C70 118 130 118 144 124 C156 220 166 320 176 404 ' + hem + ' C34 320 44 220 56 124 Z" fill="' + RV + '"/>';
      if (a.robeTrim) s += '<path d="M100 132 L100 406" stroke="' + a.robeTrim + '" stroke-width="5"/><path d="M78 124 L100 164 L122 124" stroke="' + a.robeTrim + '" stroke-width="4" fill="none"/>';
      if (a.buttons) { for (var b = 0; b < 12; b++) s += '<circle cx="100" cy="' + (140 + b * 11) + '" r="2" fill="#2E2E38"/><circle cx="99.4" cy="' + (139.4 + b * 11) + '" r=".7" fill="#9AA0B4"/>'; }
      if (a.stars) { for (var st = 0; st < 9; st++) s += '<path transform="translate(' + (st % 2 ? 128 - (st % 3) * 10 : 70 + (st % 3) * 9) + ',' + (190 + st * 22) + ') scale(.7)" d="M0 -6 l1.8 4.2 4.5 .4 -3.4 3 1 4.4 -3.9 -2.3 -3.9 2.3 1 -4.4 -3.4 -3 4.5 -.4z" fill="' + (a.robeTrim || '#D4AF37') + '" opacity=".75"/>'; }
      if (a.belt) s += '<path d="M58 248 Q100 256 142 248 L142 258 Q100 266 58 258 Z" fill="#3A2412"/><rect x="92" y="248" width="16" height="12" rx="2" fill="none" stroke="#C9A64B" stroke-width="2"/>';
    }
    // pliegues (sombras y brillos)
    s += strands(['M72 200 Q66 300 56 400', 'M128 200 Q134 300 144 400', 'M88 300 Q86 360 84 402', 'M112 300 Q114 360 116 402', 'M60 160 Q52 260 42 398'], dk, 2.2, 0.35);
    s += strands(['M66 170 Q58 270 48 396', 'M80 250 Q76 330 70 402'], lt, 1.4, 0.16);
    // dobladillo y hombros
    s += '<path d="M24 404 ' + hem + '" stroke="' + darken(a.robe, 40) + '" stroke-width="2" fill="none" opacity=".6"/>';
    s += '<path d="M56 126 Q60 122 70 121" stroke="' + lt + '" stroke-width="1.6" fill="none" opacity=".35"/>';
    return s;
  }

  function sleeve(a, g, side) {
    var R = 'url(#' + g + 'robe)', cuff = a.scarf ? darken(a.robe, 12) : (a.robeTrim || darken(a.robe, 16));
    if (side < 0) {
      return '<path d="M58 124 C42 150 36 200 40 246 L64 248 C64 206 66 168 74 136 Z" fill="' + R + '"/>' +
        '<path d="M40 246 L64 248 L66 256 L38 254 Z" fill="' + cuff + '"/>' +
        '<path d="M50 150 Q44 190 46 236" stroke="' + darken(a.robe, 30) + '" stroke-width="1.6" fill="none" opacity=".4"/>' + hand(52, 266, a, g, false);
    }
    return '<path d="M142 124 C156 150 166 196 164 238 L140 240 C140 200 136 166 126 136 Z" fill="' + R + '"/>' +
      '<path d="M140 240 L164 238 L166 246 L138 248 Z" fill="' + cuff + '"/>' +
      '<path d="M152 150 Q160 190 156 230" stroke="' + darken(a.robe, 30) + '" stroke-width="1.6" fill="none" opacity=".4"/>';
  }

  function figureSVG(art, opts) {
    opts = opts || {};
    var g = nid('f');
    var wandColor = opts.wandGlow || '#FFD76A';
    var facing = opts.facing === 'left' ? 'scale(-1,1) translate(-200,0)' : '';
    var scale = art.big ? 1.16 : (art.small ? 0.74 : 1);
    var ty = 420 - 420 * scale, tx = 100 - 100 * scale;
    var headY = art.big ? 72 : 66, headS = art.big ? 0.92 : (art.small ? 1.1 : 0.95);
    var s = '<svg viewBox="0 0 200 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="figure-svg">' + defs(art, g) +
      '<radialGradient id="' + g + 'aura" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="' + wandColor + '" stop-opacity=".45"/><stop offset="1" stop-color="' + wandColor + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + g + 'gsh" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '<g transform="' + facing + '">' +
      '<ellipse class="fig-aura" cx="100" cy="250" rx="98" ry="170" fill="url(#' + g + 'aura)"/>' +
      '<ellipse cx="100" cy="410" rx="74" ry="11" fill="url(#' + g + 'gsh)"/>' +
      '<g class="fig-body" transform="translate(' + tx + ',' + ty + ') scale(' + scale + ')">' +
      '<g class="fig-feet"><ellipse class="foot foot-l" cx="80" cy="408" rx="17" ry="7" fill="url(#' + g + 'boot)"/><ellipse class="foot foot-r" cx="120" cy="408" rx="17" ry="7" fill="url(#' + g + 'boot)"/></g>' +
      robeBody(art, g) +
      '<g class="free-arm" style="transform-origin:62px 130px">' + sleeve(art, g, -1) + '</g>' +
      '<g transform="translate(100,' + headY + ') scale(' + headS + ')">' + headSVG(art, g) + '</g>' +
      '<g class="wand-arm" style="transform-origin:140px 130px">' + sleeve(art, g, 1) +
      '<path d="M152 254 L190 200" stroke="url(#' + g + 'wand)" stroke-width="4.2" stroke-linecap="round"/><path d="M150 257 L157 247" stroke="#2A170A" stroke-width="6" stroke-linecap="round"/>' +
      hand(152, 256, art, g, true) +
      '<circle class="wand-tip" cx="190" cy="200" r="4.5" fill="' + wandColor + '"/></g>' +
      '</g>' +
      '<g class="fig-crystals"></g>' +
      '</g></svg>';
    return s;
  }

  /* ---------- API pública ---------- */
  var byId = {};
  PLAYABLE.forEach(function (c) { byId[c.id] = c; });

  RS.Characters = {
    playable: PLAYABLE,
    secondary: SECONDARY,
    get: function (id) { return byId[id] || SECONDARY[id] || null; },
    isPlayable: function (id) { return !!byId[id]; },
    /* Devuelve un elemento DOM con el retrato (img si hay recurso autorizado, SVG si no). */
    portrait: function (id, opts) {
      var c = this.get(id);
      var wrap = document.createElement('div');
      wrap.className = 'portrait portrait-' + id;
      if (!c) return wrap;
      if (c.portraitSrc) {
        var img = document.createElement('img');
        img.src = c.portraitSrc; img.alt = ''; img.loading = 'lazy';
        wrap.appendChild(img);
      } else {
        wrap.innerHTML = portraitSVG(c.art, opts);
      }
      return wrap;
    },
    portraitMarkup: function (id, opts) {
      var c = this.get(id);
      return c ? portraitSVG(c.art, opts) : '';
    },
    figure: function (id, opts) {
      var c = this.get(id);
      var wrap = document.createElement('div');
      wrap.className = 'figure figure-' + id;
      if (!c) return wrap;
      if (c.figureSrc) {
        var img = document.createElement('img');
        img.src = c.figureSrc; img.alt = '';
        wrap.appendChild(img);
      } else {
        var glow = (opts && opts.wandGlow) || (c.colors ? c.colors.secondary : (id === 'voldemort' ? '#22C55E' : '#FFD76A'));
        wrap.innerHTML = figureSVG(c.art, { wandGlow: glow, facing: opts && opts.facing });
      }
      return wrap;
    }
  };
})(window.RS = window.RS || {});

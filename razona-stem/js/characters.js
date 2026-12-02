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
     Generación de arte SVG — ESTILO CARICATURA (v1.4)
     Proporciones «chibi» (cabeza grande, cuerpo corto), contorno grueso,
     colores planos con una sola sombra de celda y ojos grandes con brillo.
     Sin filtros ni degradados costosos: se dibuja rápido y se anima fluido.
     La cabeza usa un sistema local centrado en la cara: x ∈ [-46, 46],
     ojos en y ≈ 4, barbilla en y ≈ 46, coronilla en y ≈ -50.
     ====================================================================== */

  var INK = '#22182E';          // color del contorno
  var LW = 3.2;                 // grosor del contorno

  function clampC(v) { return Math.max(0, Math.min(255, Math.round(v))); }
  function shift(hex, amt) {
    if (!hex || hex.charAt(0) !== '#' || hex.length !== 7) return hex;
    var n = parseInt(hex.slice(1), 16);
    return '#' + ((1 << 24) + (clampC((n >> 16) + amt) << 16) + (clampC(((n >> 8) & 255) + amt) << 8) + clampC((n & 255) + amt)).toString(16).slice(1);
  }
  function lighten(hex, amt) { return shift(hex, amt); }
  function darken(hex, amt) { return shift(hex, -amt); }
  function P(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="' + LW + '" stroke-linejoin="round" stroke-linecap="round"' + (extra || '') + '/>'; }
  function Pn(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function line(d, w, col, extra) { return '<path d="' + d + '" fill="none" stroke="' + (col || INK) + '" stroke-width="' + (w || LW) + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '/>'; }
  function circ(cx, cy, r, fill, stroke) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' + (stroke ? ' stroke="' + INK + '" stroke-width="' + LW + '"' : '') + '/>'; }
  function ell(cx, cy, rx, ry, fill, stroke, extra) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (stroke ? ' stroke="' + INK + '" stroke-width="' + LW + '"' : '') + (extra || '') + '/>'; }

  /* Forma de la cara según el personaje */
  function faceD(a) {
    if (a.sharp) return 'M-40 -14 C-42 -44 -20 -52 0 -52 C20 -52 42 -44 40 -14 C40 14 30 38 0 48 C-30 38 -40 14 -40 -14 Z';
    if (a.round || a.big) return 'M-46 -6 C-46 -40 -24 -50 0 -50 C24 -50 46 -40 46 -6 C46 26 28 46 0 46 C-28 46 -46 26 -46 -6 Z';
    return 'M-43 -10 C-43 -42 -22 -51 0 -51 C22 -51 43 -42 43 -10 C43 20 28 44 0 46 C-28 44 -43 20 -43 -10 Z';
  }

  /* ---------- Pelo (detrás de la cabeza y flequillo) ---------- */
  function hairParts(a) {
    var H = a.hair || '#2A2A2A', HD = darken(H, 28);
    switch (a.hairStyle) {
      case 'messy': return {
        back: P('M-46 -4 C-52 -40 -30 -62 0 -62 C30 -62 52 -40 46 -4 L40 -2 L36 -24 L-36 -24 L-40 -2 Z', H),
        front: P('M-44 -12 L-40 -40 L-30 -50 L-24 -64 L-14 -52 L-4 -68 L4 -54 L16 -66 L20 -50 L32 -58 L32 -44 L44 -40 L42 -16 L34 -26 L30 -18 L22 -30 L14 -20 L6 -32 L-2 -22 L-10 -32 L-18 -20 L-24 -30 L-32 -18 Z', H) };
      case 'bushy': return {
        back: P('M-56 30 C-74 0 -64 -52 -30 -66 C-6 -78 22 -76 44 -60 C70 -40 76 0 58 30 C66 52 50 70 34 62 L-34 62 C-52 70 -66 52 -56 30 Z', H) +
          line('M-50 20 q8 6 2 16 M52 14 q-8 8 -2 18 M-40 46 q6 6 0 12 M44 44 q-6 6 0 12', 2.2, HD),
        front: P('M-46 -6 C-50 -36 -30 -58 -4 -58 C22 -60 48 -44 46 -8 C40 -24 30 -34 16 -36 C10 -26 -4 -24 -10 -32 C-20 -24 -34 -22 -46 -6 Z', H) };
      case 'redshort': return {
        back: P('M-45 0 C-50 -38 -28 -58 0 -58 C28 -58 50 -38 45 0 L38 -8 L-38 -8 Z', H),
        front: P('M-44 -8 C-46 -40 -24 -58 2 -58 C28 -58 46 -42 44 -10 C38 -22 30 -28 20 -26 L16 -36 L8 -26 L-2 -36 L-8 -26 L-18 -34 L-22 -24 C-32 -26 -40 -18 -44 -8 Z', H) };
      case 'longblond': return {
        back: P('M-48 -10 C-50 -48 -24 -62 0 -62 C24 -62 50 -48 48 -10 L54 76 C40 84 26 80 22 72 L-22 72 C-26 80 -40 84 -54 76 Z', H) +
          line('M-40 10 L-44 70 M40 10 L44 70 M-30 30 L-32 66 M30 30 L32 66', 2, HD),
        front: P('M-46 -4 C-48 -42 -24 -58 0 -58 C24 -58 48 -42 46 -4 C40 -26 24 -40 4 -40 C-2 -30 -18 -30 -24 -36 C-34 -28 -42 -18 -46 -4 Z', H) };
      case 'roundshort': return {
        back: '',
        front: P('M-46 -4 C-50 -42 -26 -60 0 -60 C26 -60 50 -42 46 -4 C40 -18 34 -26 26 -28 C14 -22 -14 -22 -26 -28 C-34 -26 -40 -18 -46 -4 Z', H) };
      case 'slick': return {
        back: '',
        front: P('M-42 -8 C-46 -42 -20 -58 4 -58 C30 -58 46 -42 42 -10 C36 -24 26 -32 10 -34 C-6 -36 -26 -32 -42 -8 Z', H) +
          line('M-28 -40 C-10 -50 14 -50 32 -38 M-20 -48 C0 -54 18 -52 30 -46', 1.8, darken(H, 40)) };
      case 'longwhite': return {
        back: P('M-50 -10 C-54 -50 -26 -60 0 -60 C26 -60 54 -50 50 -10 L56 70 C44 80 30 78 26 70 L-26 70 C-30 78 -44 80 -56 70 Z', H),
        front: '' };
      case 'bun': return {
        back: circ(0, -66, 16, H, true) + P('M-44 -2 C-48 -42 -24 -56 0 -56 C24 -56 48 -42 44 -2 L38 -8 L-38 -8 Z', H),
        front: P('M-44 -8 C-44 -40 -22 -54 0 -54 C22 -54 44 -40 44 -8 C36 -30 20 -38 0 -38 C-20 -38 -36 -30 -44 -8 Z', H) };
      case 'longblack': return {
        back: P('M-48 -8 C-52 -48 -26 -60 0 -60 C26 -60 52 -48 48 -8 L52 60 C42 66 32 64 28 58 L-28 58 C-32 64 -42 66 -52 60 Z', H),
        front: P('M-44 0 C-46 -42 -22 -56 0 -56 C22 -56 46 -42 44 0 C40 -20 30 -36 4 -38 L2 -26 L-2 -38 C-28 -36 -40 -20 -44 0 Z', H) };
      case 'huge': return {
        back: P('M-62 20 C-80 -20 -60 -72 -10 -76 C40 -80 76 -44 64 14 C74 40 58 62 40 56 L-40 56 C-60 64 -74 44 -62 20 Z', H) +
          line('M-58 0 q10 6 4 18 M60 -6 q-10 8 -4 20', 2.2, HD),
        front: P('M-48 -6 C-52 -42 -28 -62 2 -62 C30 -62 52 -44 48 -8 C40 -26 26 -34 10 -32 C0 -40 -14 -38 -22 -30 C-32 -28 -42 -18 -48 -6 Z', H) };
      case 'smallwhite': return {
        back: P('M-50 -6 C-62 -14 -60 -32 -48 -34 L-40 -20 Z M50 -6 C62 -14 60 -32 48 -34 L40 -20 Z', H),
        front: P('M-34 -42 C-24 -54 -8 -52 0 -48 C10 -54 26 -54 34 -42 C24 -46 12 -44 0 -40 C-12 -44 -24 -46 -34 -42 Z', H) };
      default: return { back: '', front: '' }; // calvo
    }
  }

  function hatSVG(a) {
    var c = a.hatColor || '#4C1D95', cd = darken(c, 30);
    if (a.hat === 'wizard') {
      var s = P('M-64 -30 C-30 -46 30 -46 64 -30 C44 -18 -44 -18 -64 -30 Z', c) +
        P('M-40 -38 C-30 -70 -14 -110 6 -136 C10 -124 12 -112 20 -104 L40 -38 C14 -46 -14 -46 -40 -38 Z', c) +
        line('M-38 -40 C-12 -48 14 -48 38 -40', 4, '#D4AF37');
      if (a.stars) s += Pn('M-6 -86 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1 z', '#FFD76A') + Pn('M14 -64 l2 4 4 .6 -3 3 .7 4 -3.7 -2 -3.7 2 .7 -4 -3 -3 4 -.6 z', '#FFD76A');
      return s;
    }
    if (a.hat === 'witch') {
      return P('M-62 -34 C-30 -48 30 -48 62 -34 C42 -22 -42 -22 -62 -34 Z', c) +
        P('M-34 -42 L-6 -118 C-2 -122 4 -120 6 -114 L34 -42 C12 -48 -12 -48 -34 -42 Z', c) +
        line('M-32 -44 C-10 -50 10 -50 32 -44', 5, cd);
    }
    return '';
  }

  function eyesSVG(a) {
    var s = '<g class="toon-eyes">';
    var ry = a.sharp ? 8.5 : 11, rx = a.sharp ? 9 : 9.5, y = 4;
    [-17, 17].forEach(function (x) {
      if (a.slitNose) { // ojos de serpiente
        s += ell(x, y, 10, 6.5, '#F2E36B', true) + ell(x, y, 1.8, 5.5, '#120404') ;
        return;
      }
      s += ell(x, y, rx, ry, '#FFFFFF', true) + '<g class="toon-pupil">' +
        circ(x + 1.5, y + 1.5, 6.4, a.eyes || '#3A2A1A') + circ(x + 1.5, y + 1.5, 3.4, '#140E1C') +
        circ(x + 3.8, y - 1.6, 2.2, '#FFFFFF') + circ(x - 0.6, y + 4, 1, '#FFFFFF') + '</g>';
      if (a.lashes) s += line('M' + (x + (x < 0 ? -9 : 9)) + ' ' + (y - 5) + ' l' + (x < 0 ? -4 : 4) + ' -4', 2.4);
    });
    // párpados de parpadeo (se animan por CSS)
    // ocultos por defecto (scaleY 0); la animación «blink» de CSS los cierra un instante
    s += '<g class="toon-lids" style="transform-box:fill-box;transform-origin:50% 0;transform:scaleY(0)">' +
      ell(-17, y, rx + 1.6, ry + 1.6, a.skin) + ell(17, y, rx + 1.6, ry + 1.6, a.skin) +
      line('M-27 ' + (y + 1) + ' Q-17 ' + (y + 5) + ' -7 ' + (y + 1) + ' M7 ' + (y + 1) + ' Q17 ' + (y + 5) + ' 27 ' + (y + 1), 2.4) + '</g>';
    if (!a.slitNose) s += '<g class="toon-happyeyes" opacity="0">' + ell(-17, y, rx + 1.8, ry + 1.8, a.skin) + ell(17, y, rx + 1.8, ry + 1.8, a.skin) +
      line('M-26 ' + (y + 3) + ' Q-17 ' + (y - 8) + ' -8 ' + (y + 3) + ' M8 ' + (y + 3) + ' Q17 ' + (y - 8) + ' 26 ' + (y + 3), 3.4) + '</g>';
    if (a.age) s += line('M-30 ' + (y + 12) + ' q4 3 8 1 M22 ' + (y + 13) + ' q4 2 8 -1', 1.6, darken(a.skin, 60));
    return s + '</g>';
  }

  function browsSVG(a) {
    var col = a.hairStyle === 'bald' ? darken(a.skin, 50) :
      (a.hairStyle === 'longwhite' || a.hairStyle === 'smallwhite' ? '#BDBAB2' : (a.hairStyle === 'slick' ? '#B8AF90' : darken(a.hair || '#333', 10)));
    var t = a.sharp ? 5 : (a.mouth === 'grin' ? -2 : 0);
    return '<g class="toon-brows"><g class="tb-l">' + line('M-27 ' + (-12 + t) + ' Q-18 ' + (-18) + ' -8 ' + (-12 - t / 2), 4.4, col) + '</g><g class="tb-r">' +
      line('M8 ' + (-12 - t / 2) + ' Q18 ' + (-18) + ' 27 ' + (-12 + t), 4.4, col) + '</g></g>';
  }

  function noseSVG(a) {
    if (a.slitNose) return line('M-3 16 l-1 6 M3 16 l1 6', 2.2);
    if (a.hooked) return P('M-2 6 C2 14 8 22 6 28 C2 30 -4 28 -6 26', darken(a.skin, 6));
    if (a.big) return ell(0, 20, 7, 5.5, darken(a.skin, 14), true);
    return line('M-3 21 Q0 24 3 21', 2.6, darken(a.skin, 70));
  }

  function mouthSVG(a) {
    var lip = '#7A2E36';
    var alt = '<g class="tm-happy" opacity="0">' + P('M-15 28 Q0 50 15 28 Z', lip) + Pn('M-11 30 Q0 34 11 30 L10 33 Q0 36 -10 33 Z', '#FFFFFF') + Pn('M-7 40 Q0 46 7 40 Q0 37 -7 40 Z', '#E86A7A') + '</g>' +
      '<g class="tm-sad" opacity="0">' + line('M-11 38 Q0 29 11 38', 3) + '</g>' +
      '<g class="tm-wow" opacity="0">' + ell(0, 35, 6.5, 8.5, lip, true) + '</g>' +
      '<g class="tm-talk" opacity="0">' + ell(0, 34, 9, 5.5, lip, true) + Pn('M-5 37 Q0 40 5 37 Q0 35 -5 37 Z', '#E86A7A') + '</g>';
    return '<g class="toon-mouth"><g class="tm-base">' + mouthBase(a, lip) + '</g>' + alt + '</g>';
  }
  function mouthBase(a, lip) {
    switch (a.mouth) {
      case 'grin': return P('M-14 30 Q0 46 14 30 Q0 34 -14 30 Z', lip) + Pn('M-11 31.5 Q0 35 11 31.5 L10 34 Q0 37 -10 34 Z', '#FFFFFF');
      case 'smirk': return line('M-10 34 Q2 36 13 28', 3);
      case 'firm': return line('M-10 34 L10 34', 3);
      case 'thin': return line('M-12 34 Q0 31 12 34', 2.4);
      case 'soft': return line('M-8 33 Q0 38 8 33', 2.8);
      default: return line('M-12 31 Q0 42 12 31', 3);
    }
  }

  function glassesSVG(a) {
    var g = '#3A2C1E';
    if (a.glasses === 'round') return '<g fill="none" stroke="' + g + '" stroke-width="3">' + circ(-17, 4, 13, 'none') + circ(17, 4, 13, 'none') + '</g>' + line('M-4 3 Q0 0 4 3', 3, g) + line('M-30 2 L-42 -2 M30 2 L42 -2', 3, g);
    if (a.glasses === 'square') return '<g fill="none" stroke="' + g + '" stroke-width="3"><rect x="-30" y="-6" width="24" height="18" rx="4"/><rect x="6" y="-6" width="24" height="18" rx="4"/></g>' + line('M-6 2 L6 2', 3, g);
    if (a.glasses === 'halfmoon') return line('M-30 6 Q-17 18 -4 6 M4 6 Q17 18 30 6', 3, '#C9A23A') + line('M-4 6 Q0 3 4 6', 2.4, '#C9A23A');
    return '';
  }

  function beardSVG(a) {
    if (a.beard === 'long') return P('M-36 14 C-40 60 -20 116 0 128 C20 116 40 60 36 14 C26 30 14 34 0 34 C-14 34 -26 30 -36 14 Z', a.hair) +
      line('M-12 60 Q-8 90 -2 110 M10 56 Q8 90 4 112', 2, darken(a.hair, 50)) + P('M-16 26 Q-8 20 0 25 Q8 20 16 26 Q8 33 0 29 Q-8 33 -16 26 Z', lighten(a.hair, 4));
    if (a.beard === 'bushy') return P('M-50 0 C-58 40 -36 76 0 78 C36 76 58 40 50 0 C40 22 22 30 0 30 C-22 30 -40 22 -50 0 Z', a.hair) +
      line('M-30 40 q4 5 0 10 M0 52 q4 5 0 10 M26 40 q4 5 0 10', 2, darken(a.hair, 30));
    return '';
  }

  /* Cabeza completa en el sistema local */
  function headSVG(a) {
    var hp = hairParts(a), skinD = darken(a.skin, 22);
    var s = '<g class="toon-head">';
    s += '<g class="toon-hair-back">' + hp.back + '</g>';
    // orejas
    if (a.hairStyle !== 'longblond' && a.hairStyle !== 'longblack' && a.hairStyle !== 'longwhite' && a.hairStyle !== 'bushy')
      s += ell(-44, 6, 8, 10, a.skin, true) + ell(44, 6, 8, 10, a.skin, true);
    s += P(faceD(a), a.skin);
    // sombra de celda (lado derecho)
    s += Pn('M18 -46 C40 -38 46 -16 44 -4 C42 22 28 42 4 46 C26 32 36 8 30 -16 C28 -30 22 -40 18 -46 Z', skinD, ' opacity=".45"');
    if (!a.slitNose) s += ell(-26, 22, 8, 5, '#F08A8A', false, ' opacity=".5"') + ell(26, 22, 8, 5, '#F08A8A', false, ' opacity=".5"');
    if (a.freckles) s += '<g fill="' + darken(a.skin, 70) + '" opacity=".6">' + circ(-28, 16, 1.4, 'inherit') + circ(-23, 20, 1.2, 'inherit') + circ(-31, 21, 1.1, 'inherit') + circ(28, 16, 1.4, 'inherit') + circ(23, 20, 1.2, 'inherit') + circ(31, 21, 1.1, 'inherit') + '</g>';
    if (a.age) s += line('M-14 -28 q14 -4 28 0', 1.6, darken(a.skin, 50));
    s += eyesSVG(a) + browsSVG(a) + noseSVG(a);
    if (a.beard) s += beardSVG(a);
    s += mouthSVG(a);
    if (a.mustache) s += P('M-16 26 Q-8 20 0 25 Q8 20 16 26 Q10 32 0 28 Q-10 32 -16 26 Z', a.hair);
    if (a.scar) s += line('M-6 -42 L2 -34 L-4 -32 L4 -24', 2.6, '#B5413A');
    s += '<g class="toon-hair">' + hp.front + '</g>';
    if (a.earrings) s += P('M-46 18 l-4 8 4 8 4 -8 Z', '#F08A4B') + P('M46 18 l-4 8 4 8 4 -8 Z', '#F08A4B');
    s += glassesSVG(a);
    s += '<g class="toon-hat">' + hatSVG(a) + '</g>';
    return s + '</g>';
  }

  /* Bufanda escolar con rayas */
  function scarfSVG(a, y) {
    var c1 = a.scarf[0], c2 = a.scarf[1];
    return P('M-30 ' + (y - 6) + ' C-10 ' + (y + 6) + ' 10 ' + (y + 6) + ' 30 ' + (y - 6) + ' L32 ' + (y + 6) + ' C10 ' + (y + 18) + ' -10 ' + (y + 18) + ' -32 ' + (y + 6) + ' Z', c1) +
      P('M8 ' + (y + 8) + ' L20 ' + (y + 8) + ' L24 ' + (y + 60) + ' L10 ' + (y + 62) + ' Z', c1) +
      Pn('M9 ' + (y + 22) + ' L21 ' + (y + 21) + ' L22 ' + (y + 29) + ' L10 ' + (y + 30) + ' Z M10 ' + (y + 40) + ' L23 ' + (y + 39) + ' L23.5 ' + (y + 47) + ' L11 ' + (y + 48) + ' Z', c2) +
      line('M-20 ' + (y - 1) + ' l0 10 M-6 ' + (y + 2) + ' l0 10', 5, c2);
  }

  /* ---------- Retrato (viewBox 200×240) ---------- */
  function portraitSVG(art, opts) {
    opts = opts || {};
    var g = nid('p');
    var ring = opts.ring || '#D4AF37';
    var bg = opts.noBg ? '' : '<defs><radialGradient id="' + g + 'bg" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#3B3F7A"/><stop offset="1" stop-color="#151832"/></radialGradient></defs>' +
      '<rect width="200" height="240" rx="28" fill="url(#' + g + 'bg)"/>' + circ(100, 104, 84, 'none') +
      '<circle cx="100" cy="104" r="84" fill="none" stroke="' + ring + '" stroke-opacity=".5" stroke-width="4"/>';
    var robe = art.robe;
    var body = P('M24 244 C26 200 58 180 100 180 C142 180 174 200 176 244 Z', robe);
    if (art.robeTrim) body += line('M100 186 L100 244', 5, art.robeTrim);
    var hs = art.hat ? 0.92 : (art.hairStyle === 'huge' || art.beard ? 0.98 : 1.08);
    var hy = art.hat ? 120 : 104;
    // la bufanda usa coordenadas centradas: se traslada al centro del retrato
    var bodyG = art.scarf ? P('M24 244 C26 200 58 180 100 180 C142 180 174 200 176 244 Z', robe) + Pn('M84 182 L100 214 L116 182 Z', '#F2EEE6') +
      '<g transform="translate(100,0)">' + scarfSVG(art, 188) + '</g>' : body;
    return '<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" focusable="false" class="toon">' + bg +
      '<g class="pt-body">' + bodyG + '<g transform="translate(100,' + hy + ') scale(' + hs + ')">' + headSVG(art) + '</g></g></svg>';
  }

  /* ---------- Figura de cuerpo entero (viewBox 200×420, estilo chibi) ---------- */
  function robeBody(a) {
    var R = a.robe, s = '';
    var hem = a.tattered ? 'L40 384 L50 394 L62 382 L74 396 L86 384 L98 396 L110 384 L122 396 L134 382 L146 394 L156 380 L166 388' : 'C60 400 140 400 166 388';
    // túnica: hombro izquierdo → dobladillo → hombro derecho
    s += Pn('M92 196 L108 196 L108 214 L92 214 Z', darken(a.skin, 25)); // cuello
    s += P('M62 210 C54 260 42 330 34 388 ' + hem + ' C158 330 146 260 138 210 C120 200 80 200 62 210 Z', R);
    if (a.scarf) {
      s += Pn('M86 212 L100 250 L114 212 Z', '#F2EEE6') + P('M95 222 L105 222 L104 268 L96 268 Z', a.scarf[0]);
      s += '<g transform="translate(100,0)">' + scarfSVG(a, 214) + '</g>';
    }
    if (a.robeTrim) s += line('M100 216 L100 392', 5, a.robeTrim) + line('M84 212 L100 238 L116 212', 4, a.robeTrim);
    if (a.buttons) { for (var b = 0; b < 9; b++) s += circ(100, 228 + b * 17, 2.6, '#3A3A48'); }
    if (a.belt) s += P('M52 296 C80 306 120 306 148 296 L150 312 C120 322 80 322 50 312 Z', '#3A2414') + P('M90 298 L110 298 L110 318 L90 318 Z', '#C9A23A');
    if (a.stars) s += Pn('M70 300 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1 z M130 340 l2.4 5 5 .8 -3.6 3.4 .9 5 -4.7 -2.4 -4.7 2.4 .9 -5 -3.6 -3.4 5 -.8 z', '#FFD76A', ' opacity=".85"');
    // pliegues
    s += line('M72 300 Q68 340 62 380 M128 300 Q132 340 138 380', 2.2, darken(R, 40), ' opacity=".7"');
    return s;
  }

  function figureSVG(art, opts) {
    opts = opts || {};
    var g = nid('f');
    var wandColor = opts.wandGlow || '#FFD76A';
    var facing = opts.facing === 'left' ? 'scale(-1,1) translate(-200,0)' : '';
    var scale = art.big ? 1.12 : (art.small ? 0.78 : 1);
    var ty = 420 - 420 * scale, tx = 100 - 100 * scale;
    var R = art.robe, cuff = art.robeTrim || darken(R, 20), shoe = '#2A1E1A';
    var headS = art.big ? 1.05 : 1.12;
    var s = '<svg viewBox="0 0 200 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="figure-svg toon">' +
      '<defs><radialGradient id="' + g + 'aura" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="' + wandColor + '" stop-opacity=".5"/><stop offset="1" stop-color="' + wandColor + '" stop-opacity="0"/></radialGradient></defs>' +
      '<g transform="' + facing + '">' +
      '<ellipse class="fig-aura" cx="100" cy="260" rx="98" ry="160" fill="url(#' + g + 'aura)"/>' +
      ell(100, 404, 60, 10, '#000', false, ' opacity=".35"') +
      '<g class="fig-body" transform="translate(' + tx + ',' + ty + ') scale(' + scale + ')">' +
      '<g class="fig-feet">' + P('M66 386 C62 404 84 408 94 402 L92 386 Z', shoe, ' class="foot foot-l"') + P('M108 386 L106 402 C116 408 138 404 134 386 Z', shoe, ' class="foot foot-r"') + '</g>' +
      '<g class="fig-breathe"><g class="fig-robe">' + robeBody(art) + '</g>' +
      '<g class="free-arm" style="transform-origin:66px 222px">' +
        P('M66 218 C48 240 40 280 44 316 L66 318 C66 288 70 256 80 232 Z', R) + P('M44 314 L66 316 L66 326 L42 324 Z', cuff) + circ(54, 334, 11, art.skin, true) + '</g>' +
      '<g class="wand-arm" style="transform-origin:134px 222px">' +
        P('M134 218 C154 236 164 262 166 290 L146 296 C144 270 136 250 122 234 Z', R) + P('M146 294 L166 288 L169 298 L148 305 Z', cuff) +
        line('M162 306 L196 250', 5, '#5A3A1E') + line('M162 306 L170 294', 7, '#2A170A') + circ(160, 308, 11, art.skin, true) +
        '<circle class="wand-tip" cx="196" cy="250" r="5" fill="' + wandColor + '" style="color:' + wandColor + '"/></g>' +
      '<g class="fig-head"><g transform="translate(100,' + (art.hat ? 160 : 150) + ') scale(' + headS + ')">' + headSVG(art) + '</g></g>' +
      '</g></g>' +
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

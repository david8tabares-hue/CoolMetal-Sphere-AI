/* =========================================================================
   RAZONA STEM — scenes.js
   Arte vectorial original de escenarios (capas con parallax), logotipo,
   iconos de interfaz, cristales e insignias. También define el guion de cada
   habitación (diálogos originales) y sus reacciones visuales a los aciertos.
   Todo el SVG se genera con datos internos de confianza (nunca con texto
   introducido por el usuario).
   ========================================================================= */
(function (RS) {
  'use strict';

  var rnd = RS.util.seeded;
  var idc = 0;
  function gid(p) { idc += 1; return 'sc' + p + idc; }

  /* ---------------------------------------------------------------------
     Piezas reutilizables
     --------------------------------------------------------------------- */
  function stars(seed, n, w, h, maxR) {
    var r = rnd(seed), s = '<g class="stars">';
    for (var i = 0; i < n; i++) {
      var x = (r() * w).toFixed(1), y = (r() * h).toFixed(1), rad = (0.4 + r() * (maxR || 1.6)).toFixed(2);
      var tw = r() < 0.25 ? ' class="twinkle" style="animation-delay:' + (r() * 6).toFixed(2) + 's"' : '';
      s += '<circle cx="' + x + '" cy="' + y + '" r="' + rad + '" fill="#F5E6C8" opacity="' + (0.35 + r() * 0.6).toFixed(2) + '"' + tw + '/>';
    }
    return s + '</g>';
  }

  function candle(x, y, delay) {
    return '<g class="candle" style="animation-delay:' + delay + 's" transform="translate(' + x + ',' + y + ')">' +
      '<rect x="-4" y="0" width="8" height="26" rx="2" fill="#F3E9D2"/>' +
      '<ellipse class="flame" cx="0" cy="-6" rx="4" ry="8" fill="#FFD76A"/>' +
      '<circle cx="0" cy="-6" r="16" fill="#FFD76A" opacity=".18"/></g>';
  }

  function towerShape(x, baseY, w, h, roofH, litSeed, cls) {
    var r = rnd(litSeed);
    var s = '<g class="' + (cls || '') + '"><rect x="' + x + '" y="' + (baseY - h) + '" width="' + w + '" height="' + h + '" />' +
      '<path d="M' + (x - 6) + ' ' + (baseY - h) + ' L' + (x + w / 2) + ' ' + (baseY - h - roofH) + ' L' + (x + w + 6) + ' ' + (baseY - h) + ' Z"/>';
    var rows = Math.floor(h / 58);
    var cols = w > 60 ? [0.32, 0.68] : [0.5];
    for (var i = 0; i < rows; i++) {
      cols.forEach(function (cx) {
        if (r() < 0.32) {
          var wx = x + w * cx - 3, wy = baseY - h + 30 + i * 56 + r() * 10;
          s += '<path class="win" style="animation-delay:' + (r() * 5).toFixed(2) + 's" d="M' + wx.toFixed(1) + ' ' + (wy + 10).toFixed(1) + ' l0 -6 q3 -5 6 0 l0 6 z" fill="#FFC857" opacity=".85"/>';
        }
      });
    }
    return s + '</g>';
  }

  function castle(x, y, sc, opts) {
    opts = opts || {};
    var fill = opts.fill || '#0B1230';
    var s = '<g class="castle" transform="translate(' + x + ',' + y + ') scale(' + sc + ')" fill="' + fill + '">';
    s += '<path d="M-260 0 L-260 -120 L260 -120 L260 0 Z"/>';
    var towers = [[-250, 60, 260, 70], [-180, 46, 200, 50], [-110, 70, 360, 90], [-30, 54, 300, 74], [40, 80, 440, 120],
      [130, 50, 280, 66], [190, 64, 340, 88], [250, 44, 210, 58]];
    towers.forEach(function (t, i) { s += towerShape(t[0], 0, t[1], t[2], t[3], 77 + i * 13, ''); });
    // almenas
    for (var k = -260; k < 260; k += 22) s += '<rect x="' + k + '" y="-132" width="12" height="14"/>';
    // ventanas largas iluminadas del gran salón
    for (var j = 0; j < 6; j++) s += '<path class="win" style="animation-delay:' + (j * 0.7) + 's" d="M' + (-150 + j * 50) + ' -40 l0 -40 q8 -12 16 0 l0 40 z" fill="#FFC857"/>';
    return s + '</g>';
  }

  function mountains(seed, y, h, color, w) {
    var r = rnd(seed), d = 'M0 ' + (y + h) + ' L0 ' + y;
    for (var x = 0; x <= (w || 1600); x += 80) d += ' L' + x + ' ' + (y + r() * h * 0.8).toFixed(0);
    d += ' L' + (w || 1600) + ' ' + (y + h) + ' Z';
    return '<path d="' + d + '" fill="' + color + '"/>';
  }

  function tree(x, y, s, color) {
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="' + color + '">' +
      '<path d="M-14 0 L-8 -220 L8 -220 L14 0 Z"/>' +
      '<path d="M-90 -150 L0 -330 L90 -150 Z"/><path d="M-110 -80 L0 -260 L110 -80 Z"/><path d="M-120 -10 L0 -190 L120 -10 Z"/></g>';
  }

  function bigTree(x, y, s, color) {
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="' + color + '">' +
      '<path d="M-40 0 C-30 -120 -36 -260 -20 -420 L20 -420 C34 -260 30 -120 46 0 Z"/>' +
      '<path d="M-20 -300 C-80 -330 -120 -380 -150 -420 M20 -340 C80 -360 120 -420 150 -470" stroke="' + color + '" stroke-width="18" fill="none"/>' +
      '<circle cx="-120" cy="-470" r="110"/><circle cx="40" cy="-540" r="140"/><circle cx="170" cy="-470" r="100"/><circle cx="-10" cy="-430" r="90"/></g>';
  }

  function gear(cx, cy, r, teeth, color, cls) {
    var d = '';
    for (var i = 0; i < teeth; i++) {
      var a0 = (i / teeth) * Math.PI * 2, a1 = a0 + Math.PI / teeth * 0.5, a2 = a0 + Math.PI / teeth, a3 = a2 + Math.PI / teeth * 0.5;
      var ro = r * 1.18;
      d += (i === 0 ? 'M' : 'L') + (Math.cos(a0) * r).toFixed(1) + ' ' + (Math.sin(a0) * r).toFixed(1) +
        ' L' + (Math.cos(a1) * ro).toFixed(1) + ' ' + (Math.sin(a1) * ro).toFixed(1) +
        ' L' + (Math.cos(a2) * ro).toFixed(1) + ' ' + (Math.sin(a2) * ro).toFixed(1) +
        ' L' + (Math.cos(a3) * r).toFixed(1) + ' ' + (Math.sin(a3) * r).toFixed(1);
    }
    d += ' Z';
    return '<g transform="translate(' + cx + ',' + cy + ')"><g class="gear ' + (cls || '') + '"><path d="' + d + '" fill="' + color + '"/>' +
      '<circle r="' + (r * 0.55) + '" fill="#080D20" opacity=".55"/><circle r="' + (r * 0.18) + '" fill="' + color + '"/></g></g>';
  }

  function bookRow(seed, x, y, w, h) {
    var r = rnd(seed), s = '', cx = x;
    var palette = ['#5B1A1A', '#1E3A5F', '#2E4B2A', '#5A4320', '#3B2756', '#6B2D1A', '#24324A'];
    while (cx < x + w - 8) {
      var bw = 8 + r() * 12, bh = h * (0.7 + r() * 0.3);
      s += '<rect x="' + cx.toFixed(1) + '" y="' + (y + h - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + palette[Math.floor(r() * palette.length)] + '"/>';
      if (r() < 0.3) s += '<rect x="' + cx.toFixed(1) + '" y="' + (y + h - bh + 6).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="2" fill="#D4AF37" opacity=".5"/>';
      cx += bw + 1.5;
    }
    return s;
  }

  function shelf(seed, x, y, w, h, rows) {
    var s = '<g class="shelf"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#2A1A10"/>';
    var rh = h / rows;
    for (var i = 0; i < rows; i++) {
      s += bookRow(seed + i, x + 8, y + i * rh + 8, w - 16, rh - 14);
      s += '<rect x="' + x + '" y="' + (y + (i + 1) * rh - 6) + '" width="' + w + '" height="6" fill="#3E2716"/>';
    }
    return s + '</g>';
  }

  function banner(x, y, c1, c2, emblem) {
    var e = {
      lion: '<path d="M0 20 L10 44 L-10 44 Z M-12 14 L12 14 L0 -4 Z" fill="' + c2 + '"/>',
      serpent: '<path d="M-12 40 C-12 20 12 30 12 10 C12 0 -6 0 -6 8" stroke="' + c2 + '" stroke-width="5" fill="none"/>',
      eagle: '<path d="M-18 24 L0 6 L18 24 L0 44 Z" fill="none" stroke="' + c2 + '" stroke-width="4"/>',
      badger: '<circle cx="0" cy="24" r="14" fill="none" stroke="' + c2 + '" stroke-width="4"/><circle cx="0" cy="24" r="4" fill="' + c2 + '"/>'
    }[emblem];
    return '<g class="banner" transform="translate(' + x + ',' + y + ')"><path d="M-34 0 L34 0 L34 150 L0 128 L-34 150 Z" fill="' + c1 + '"/>' +
      '<path d="M-34 0 L34 0 L34 10 L-34 10 Z" fill="' + c2 + '"/><g transform="translate(0,40)">' + e + '</g></g>';
  }

  function gothicWindow(x, y, w, h) {
    return '<g transform="translate(' + x + ',' + y + ')"><path d="M0 ' + h + ' L0 ' + (w / 2) + ' Q0 0 ' + (w / 2) + ' 0 Q' + w + ' 0 ' + w + ' ' + (w / 2) + ' L' + w + ' ' + h + ' Z" fill="#1B2D5C"/>' +
      '<path d="M' + (w / 2) + ' 6 L' + (w / 2) + ' ' + h + ' M0 ' + (h * 0.55) + ' L' + w + ' ' + (h * 0.55) + '" stroke="#0B1230" stroke-width="5"/>' +
      '<path d="M0 ' + h + ' L0 ' + (w / 2) + ' Q0 0 ' + (w / 2) + ' 0 Q' + w + ' 0 ' + w + ' ' + (w / 2) + ' L' + w + ' ' + h + ' Z" fill="#7FB2FF" opacity=".12"/></g>';
  }

  function flask(x, y, color, s) {
    return '<g transform="translate(' + x + ',' + y + ') scale(' + (s || 1) + ')"><path d="M-6 -40 L6 -40 L6 -22 L20 6 Q22 14 14 14 L-14 14 Q-22 14 -20 6 L-6 -22 Z" fill="rgba(200,230,255,.12)" stroke="#9FB4C8" stroke-width="2"/>' +
      '<path d="M-16 0 L16 0 L20 6 Q22 14 14 14 L-14 14 Q-22 14 -20 6 Z" fill="' + color + '" opacity=".85"/></g>';
  }

  function runeCircle(cx, cy, r, color, cls) {
    var glyphs = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ';
    var s = '<g class="rune-circle" transform="translate(' + cx + ',' + cy + ')"><g class="rc-inner ' + (cls || '') + '"><circle r="' + r + '" fill="none" stroke="' + color + '" stroke-width="2" opacity=".6"/>' +
      '<circle r="' + (r * 0.8) + '" fill="none" stroke="' + color + '" stroke-width="1" opacity=".4"/>';
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * Math.PI * 2;
      s += '<text x="' + (Math.cos(a) * r * 0.9).toFixed(1) + '" y="' + (Math.sin(a) * r * 0.9 + 5).toFixed(1) + '" fill="' + color + '" font-size="' + (r * 0.14).toFixed(0) + '" text-anchor="middle">' + glyphs[i] + '</text>';
    }
    return s + '</g></g>';
  }

  function crystalShape(color, extra) {
    return '<g ' + (extra || '') + '><path d="M0 -30 L16 -10 L10 28 L-10 28 L-16 -10 Z" fill="' + color + '" opacity=".9"/>' +
      '<path d="M0 -30 L6 -10 L0 28 L-6 -10 Z" fill="#fff" opacity=".35"/><path d="M-16 -10 L16 -10" stroke="#fff" stroke-opacity=".4"/></g>';
  }

  function layer(depth, content, cls) {
    return '<g class="layer ' + (cls || '') + '" data-depth="' + depth + '">' + content + '</g>';
  }

  function wrap(content, defs, cls) {
    return '<svg class="scene-svg ' + (cls || '') + '" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      '<defs>' + (defs || '') + '</defs>' + content + '</svg>';
  }

  /* ---------------------------------------------------------------------
     Escenarios
     --------------------------------------------------------------------- */
  var BUILDERS = {};

  BUILDERS.menu = function () {
    var g = gid('m');
    var defs = '<linearGradient id="' + g + 'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050814"/><stop offset=".5" stop-color="#16214A"/><stop offset=".72" stop-color="#2B3B7A"/><stop offset="1" stop-color="#1F2A5A"/></linearGradient>' +
      '<radialGradient id="' + g + 'moon" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF6D8"/><stop offset=".25" stop-color="#F5E6C8" stop-opacity=".7"/><stop offset="1" stop-color="#F5E6C8" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + g + 'lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16224A"/><stop offset="1" stop-color="#050814"/></linearGradient>';
    var c = '<rect width="1600" height="900" fill="url(#' + g + 'sky)"/>';
    c += layer(0.05, stars(11, 220, 1600, 560, 1.7) + '<circle cx="1240" cy="160" r="160" fill="url(#' + g + 'moon)"/><circle cx="1240" cy="160" r="46" fill="#FFF3D1"/>');
    c += layer(0.12, mountains(3, 470, 160, '#0D1638'));
    c += layer(0.22, castle(800, 610, 0.95, { fill: '#03061A' }));
    c += layer(0.3, '<rect y="610" width="1600" height="290" fill="url(#' + g + 'lake)"/>' +
      '<g opacity=".18" transform="translate(0,1220) scale(1,-1)">' + castle(800, 610, 0.95, { fill: '#1B2B66' }) + '</g>' +
      '<path d="M0 640 Q400 620 800 646 T1600 636" stroke="#7FB2FF" stroke-opacity=".15" fill="none" stroke-width="2"/>');
    c += layer(0.45, tree(80, 900, 1.1, '#03050C') + tree(220, 920, 0.8, '#03050C') + tree(1500, 900, 1.2, '#03050C') + tree(1380, 930, 0.85, '#03050C'));
    return wrap(c, defs, 'scene-menu');
  };

  BUILDERS['great-hall'] = function () {
    var g = gid('gh');
    var defs = '<linearGradient id="' + g + 'wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A1028"/><stop offset=".45" stop-color="#1C1730"/><stop offset="1" stop-color="#2B1C18"/></linearGradient>' +
      '<radialGradient id="' + g + 'fire" cx="50%" cy="80%" r="60%"><stop offset="0" stop-color="#FFB347" stop-opacity=".9"/><stop offset="1" stop-color="#FF6B1A" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + g + 'floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A1A12"/><stop offset="1" stop-color="#120A06"/></linearGradient>';
    var c = '<rect width="1600" height="900" fill="url(#' + g + 'wall)"/>';
    // techo estrellado
    c += layer(0.04, '<rect width="1600" height="260" fill="#070B1E"/>' + stars(21, 160, 1600, 250, 1.4));
    // ventanales
    var wins = '';
    for (var i = 0; i < 6; i++) wins += gothicWindow(150 + i * 230, 250, 90, 260);
    c += layer(0.1, wins);
    // banderas de las casas
    c += layer(0.14, banner(330, 300, '#7F1D1D', '#D4AF37', 'lion') + banner(620, 300, '#14532D', '#C0C7D6', 'serpent') +
      banner(980, 300, '#1E3A8A', '#B08D57', 'eagle') + banner(1270, 300, '#A16207', '#111', 'badger'));
    // puerta del fondo (tutorial Alohomora)
    c += layer(0.16, '<g id="scene-door" class="door" transform="translate(800,560)">' +
      '<path d="M-90 0 L-90 -170 Q0 -260 90 -170 L90 0 Z" fill="#1A0F08" stroke="#6B4A2A" stroke-width="8"/>' +
      '<g class="door-left"><path d="M-84 0 L-84 -168 Q-42 -222 0 -226 L0 0 Z" fill="#4A2E18"/><circle cx="-14" cy="-90" r="6" fill="#D4AF37"/></g>' +
      '<g class="door-right"><path d="M84 0 L84 -168 Q42 -222 0 -226 L0 0 Z" fill="#4A2E18"/><circle cx="14" cy="-90" r="6" fill="#D4AF37"/></g>' +
      '<g class="door-seal"><circle cy="-110" r="26" fill="none" stroke="#8B5CF6" stroke-width="3"/><text y="-102" text-anchor="middle" font-size="24" fill="#C4B5FD">ᛟ</text></g>' +
      '<path class="door-light" d="M-84 0 L-84 -168 Q0 -240 84 -168 L84 0 Z" fill="#FFD76A" opacity="0"/></g>');
    // chimeneas
    c += layer(0.2, '<g transform="translate(70,640)"><rect x="-10" y="-200" width="160" height="200" fill="#2E2420"/><rect x="20" y="-120" width="100" height="120" fill="#0B0705"/><ellipse class="fire" cx="70" cy="-10" rx="60" ry="70" fill="url(#' + g + 'fire)"/></g>' +
      '<g transform="translate(1390,640)"><rect x="-10" y="-200" width="160" height="200" fill="#2E2420"/><rect x="20" y="-120" width="100" height="120" fill="#0B0705"/><ellipse class="fire" cx="70" cy="-10" rx="60" ry="70" fill="url(#' + g + 'fire)"/></g>');
    // suelo y mesas
    c += layer(0.28, '<rect y="600" width="1600" height="300" fill="url(#' + g + 'floor)"/>' +
      '<path d="M260 900 L560 600 L600 600 L360 900 Z" fill="#4A2E18"/><path d="M640 900 L720 600 L760 600 L740 900 Z" fill="#4A2E18"/>' +
      '<path d="M960 900 L840 600 L880 600 L1060 900 Z" fill="#4A2E18"/><path d="M1340 900 L1000 600 L1040 600 L1440 900 Z" fill="#4A2E18"/>' +
      '<g fill="#D4AF37" opacity=".7"><circle cx="420" cy="780" r="6"/><circle cx="500" cy="700" r="5"/><circle cx="730" cy="760" r="6"/><circle cx="930" cy="720" r="5"/><circle cx="1220" cy="790" r="6"/></g>');
    // velas flotantes
    var cs = '', r = rnd(5);
    for (var k = 0; k < 26; k++) cs += candle((60 + r() * 1480).toFixed(0), (90 + r() * 260).toFixed(0), (r() * 4).toFixed(2));
    c += layer(0.32, cs);
    return wrap(c, defs, 'scene-great-hall');
  };

  BUILDERS.library = function () {
    var g = gid('lb');
    var defs = '<linearGradient id="' + g + 'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070B1E"/><stop offset="1" stop-color="#1D1410"/></linearGradient>' +
      '<radialGradient id="' + g + 'glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFD76A" stop-opacity=".55"/><stop offset="1" stop-color="#FFD76A" stop-opacity="0"/></radialGradient>';
    var c = '<rect width="1600" height="900" fill="url(#' + g + 'bg)"/>';
    c += layer(0.05, shelf(31, 40, 60, 300, 820, 9) + shelf(41, 1260, 60, 300, 820, 9) + shelf(51, 380, 160, 220, 700, 7) + shelf(61, 1000, 160, 220, 700, 7));
    // reloj antiguo
    c += layer(0.1, '<g transform="translate(800,170)"><circle r="78" fill="#1B140C" stroke="#B08D57" stroke-width="6"/>' +
      '<g fill="#B08D57" font-size="16" text-anchor="middle"><text y="-50">XII</text><text x="56" y="6">III</text><text y="62">VI</text><text x="-56" y="6">IX</text></g>' +
      '<g class="clock-hand"><path d="M0 0 L0 -54" stroke="#F5E6C8" stroke-width="4" stroke-linecap="round"/></g><path d="M0 0 L32 14" stroke="#F5E6C8" stroke-width="5" stroke-linecap="round"/><circle r="6" fill="#D4AF37"/></g>');
    // escalera (reacción: cambia de dirección)
    var steps = '';
    for (var i = 0; i < 8; i++) steps += '<rect x="' + (i * 34) + '" y="' + (-i * 30) + '" width="40" height="12" fill="#4A2E18"/>';
    c += layer(0.14, '<g class="react react-stair" transform="translate(620,760)"><g class="stair-inner">' + steps + '<path d="M0 6 L272 -234" stroke="#6B4A2A" stroke-width="5"/></g></g>');
    // runas (reacción) y candado (reacción)
    c += layer(0.18, '<g class="react react-rune">' + runeCircle(1100, 700, 70, '#FFD76A', '') + '</g>' +
      '<g class="react react-lock" transform="translate(470,640)"><path class="lock-shackle" d="M-22 0 L-22 -26 Q0 -54 22 -26 L22 0" stroke="#B08D57" stroke-width="9" fill="none"/>' +
      '<rect x="-34" y="-4" width="68" height="56" rx="8" fill="#8B6A2E"/><circle cy="20" r="7" fill="#1B140C"/><rect x="-3" y="22" width="6" height="16" fill="#1B140C"/></g>');
    // libros flotantes (uno reacciona iluminándose)
    var books = '', r = rnd(9);
    for (var k = 0; k < 9; k++) {
      var bx = (420 + r() * 760).toFixed(0), by = (300 + r() * 260).toFixed(0);
      books += '<g class="float-book" style="animation-delay:' + (r() * 5).toFixed(2) + 's" transform="translate(' + bx + ',' + by + ') rotate(' + (r() * 40 - 20).toFixed(0) + ')">' +
        '<path d="M-26 -16 L0 -10 L26 -16 L26 14 L0 20 L-26 14 Z" fill="#F5E6C8"/><path d="M0 -10 L0 20" stroke="#8B6A2E" stroke-width="2"/><path d="M-20 -6 L-6 -3 M-20 2 L-6 5 M6 -3 L20 -6 M6 5 L20 2" stroke="#8B6A2E" stroke-width="1.2"/></g>';
    }
    c += layer(0.22, books + '<g class="react react-book" transform="translate(800,470)"><circle r="90" fill="url(#' + g + 'glow)" class="react-glow"/>' +
      '<path d="M-44 -26 L0 -16 L44 -26 L44 24 L0 34 L-44 24 Z" fill="#F5E6C8"/><path d="M0 -16 L0 34" stroke="#8B6A2E" stroke-width="3"/>' +
      '<text x="-22" y="8" font-size="18" fill="#5B3A1F" text-anchor="middle">π</text><text x="22" y="8" font-size="18" fill="#5B3A1F" text-anchor="middle">Σ</text></g>');
    // símbolos matemáticos
    var syms = ['π', '√', 'Σ', '∞', '∫', 'Δ', 'φ', '≥', 'x²', '÷'], ss = '', r2 = rnd(13);
    syms.forEach(function (sy, i) {
      ss += '<text class="float-sym" style="animation-delay:' + (i * 0.6).toFixed(1) + 's" x="' + (200 + r2() * 1200).toFixed(0) + '" y="' + (120 + r2() * 500).toFixed(0) + '" font-size="' + (26 + r2() * 26).toFixed(0) + '" fill="#FFD76A" opacity=".22" font-family="Georgia,serif">' + sy + '</text>';
    });
    c += layer(0.3, ss + '<g transform="translate(240,820)"><path d="M0 0 Q40 -20 90 0 L90 40 Q40 20 0 40 Z" fill="#E9D8B0"/><circle cx="0" cy="20" r="10" fill="#C9B48A"/></g>');
    return wrap(c, defs, 'scene-library');
  };

  BUILDERS.potions = function () {
    var g = gid('po');
    var defs = '<linearGradient id="' + g + 'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#040A0A"/><stop offset="1" stop-color="#0E1A14"/></linearGradient>' +
      '<radialGradient id="' + g + 'liq" cx="50%" cy="40%" r="60%"><stop offset="0" style="stop-color:var(--potion-light, #6EE7B7)"/><stop offset="1" style="stop-color:var(--potion, #10B981)"/></radialGradient>';
    var c = '<rect width="1600" height="900" fill="url(#' + g + 'bg)"/>';
    // arcos de mazmorra
    var arches = '';
    for (var i = 0; i < 5; i++) arches += '<path d="M' + (i * 340 - 40) + ' 900 L' + (i * 340 - 40) + ' 300 Q' + (i * 340 + 130) + ' 120 ' + (i * 340 + 300) + ' 300 L' + (i * 340 + 300) + ' 900" fill="none" stroke="#16201C" stroke-width="40"/>';
    c += layer(0.05, arches + '<g opacity=".5">' + bookRow(77, 80, 230, 260, 40) + '</g>');
    // estantes con frascos
    var fl = '', colors = ['#10B981', '#8B5CF6', '#38BDF8', '#F59E0B', '#DC2626', '#34D399'], r = rnd(19);
    for (var k = 0; k < 14; k++) fl += flask(100 + (k % 7) * 60 + (k > 6 ? 1080 : 0), 300 + (k % 2) * 90, colors[Math.floor(r() * colors.length)], 0.9);
    c += layer(0.12, '<rect x="70" y="316" width="440" height="10" fill="#3E2716"/><rect x="70" y="406" width="440" height="10" fill="#3E2716"/>' +
      '<rect x="1150" y="316" width="440" height="10" fill="#3E2716"/><rect x="1150" y="406" width="440" height="10" fill="#3E2716"/>' + fl);
    // mesas e instrumentos
    c += layer(0.18, '<rect x="80" y="640" width="420" height="24" fill="#3E2716"/><rect x="100" y="664" width="20" height="200" fill="#2A1A10"/><rect x="460" y="664" width="20" height="200" fill="#2A1A10"/>' +
      '<rect x="1100" y="640" width="420" height="24" fill="#3E2716"/><rect x="1120" y="664" width="20" height="200" fill="#2A1A10"/><rect x="1480" y="664" width="20" height="200" fill="#2A1A10"/>' +
      '<g transform="translate(220,640)"><path d="M-40 0 L40 0 L30 -30 L-30 -30 Z" fill="#555"/><path d="M0 -30 L0 -90 M-50 -90 L50 -90" stroke="#B08D57" stroke-width="4"/><path d="M-50 -90 L-62 -60 L-38 -60 Z M50 -90 L38 -60 L62 -60 Z" fill="#B08D57"/></g>' +
      flask(400, 626, '#8B5CF6', 1.1) + flask(1200, 626, '#38BDF8', 1.1) + flask(1300, 626, '#F59E0B', 0.9) +
      '<g transform="translate(1420,640)"><path d="M-30 0 Q-34 -40 0 -44 Q34 -40 30 0 Z" fill="#6B6B6B"/><path d="M10 -40 L40 -80" stroke="#8A7A5A" stroke-width="8" stroke-linecap="round"/></g>');
    // caldero central
    c += layer(0.24, '<g class="cauldron" transform="translate(800,720)">' +
      '<ellipse cx="0" cy="130" rx="190" ry="26" fill="#000" opacity=".5"/>' +
      '<path d="M-60 120 L-80 160 M60 120 L80 160" stroke="#222" stroke-width="14"/>' +
      '<g class="cauldron-fire"><ellipse cx="0" cy="120" rx="90" ry="22" fill="#FF7A1A" opacity=".55"/></g>' +
      '<path d="M-150 -20 Q-160 120 0 130 Q160 120 150 -20 Z" fill="#1C1C22" stroke="#3A3A44" stroke-width="6"/>' +
      '<ellipse cx="0" cy="-20" rx="150" ry="34" fill="#2A2A33"/>' +
      '<ellipse class="liquid" cx="0" cy="-16" rx="136" ry="26" fill="url(#' + g + 'liq)"/>' +
      '<g class="bubbles"><circle cx="-40" cy="-20" r="8"/><circle cx="30" cy="-14" r="6"/><circle cx="70" cy="-22" r="5"/><circle cx="-80" cy="-12" r="5"/></g>' +
      '<g class="vapor"><ellipse cx="-30" cy="-70" rx="40" ry="26"/><ellipse cx="40" cy="-110" rx="50" ry="30"/><ellipse cx="-10" cy="-160" rx="56" ry="32"/></g>' +
      '<g class="smoke-dark"><ellipse cx="-20" cy="-80" rx="60" ry="36"/><ellipse cx="40" cy="-130" rx="70" ry="40"/></g>' +
      '<g class="reaction-glow"><circle cx="0" cy="-30" r="180" style="fill:var(--potion-light, #6EE7B7)" opacity=".25"/></g></g>');
    return wrap(c, defs, 'scene-potions');
  };

  BUILDERS.forest = function () {
    var g = gid('fo');
    var defs = '<linearGradient id="' + g + 'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03080C"/><stop offset=".6" stop-color="#0B1A1A"/><stop offset="1" stop-color="#050A08"/></linearGradient>' +
      '<linearGradient id="' + g + 'chasm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#0B1A1A"/></linearGradient>';
    var c = '<rect width="1600" height="900" fill="url(#' + g + 'bg)"/>';
    c += layer(0.04, stars(41, 90, 1600, 300, 1.2) + '<circle cx="300" cy="140" r="40" fill="#F5E6C8" opacity=".75"/>');
    var far = '';
    for (var i = 0; i < 14; i++) far += tree(i * 120 + 20, 640, 0.9 + (i % 3) * 0.15, '#0A1814');
    c += layer(0.1, far);
    // sombras en movimiento y ojos de criaturas
    c += layer(0.14, '<ellipse class="moving-shadow" cx="400" cy="560" rx="160" ry="40" fill="#000" opacity=".5"/>' +
      '<g class="creature-eyes" style="animation-delay:1s"><circle cx="260" cy="560" r="4" fill="#FDE68A"/><circle cx="276" cy="560" r="4" fill="#FDE68A"/></g>' +
      '<g class="creature-eyes" style="animation-delay:3.5s"><circle cx="1340" cy="520" r="4" fill="#A7F3D0"/><circle cx="1356" cy="520" r="4" fill="#A7F3D0"/></g>' +
      '<g class="creature" transform="translate(1180,600)"><path d="M0 0 Q30 -60 80 -50 Q110 -80 140 -60 L130 -40 Q150 -10 120 0 Z" fill="#081210"/><circle cx="128" cy="-58" r="3" fill="#FDE68A"/></g>');
    // abismo y puente (reacción: se estabiliza)
    var planks = '';
    for (var p = 0; p < 9; p++) planks += '<rect class="plank" style="transition-delay:' + (p * 0.06) + 's" x="' + (560 + p * 54) + '" y="680" width="46" height="16" rx="3" fill="#6B4A2A"/>';
    c += layer(0.2, '<path d="M0 700 L540 700 L560 900 L0 900 Z" fill="#0A1410"/><path d="M1060 700 L1600 700 L1600 900 L1040 900 Z" fill="#0A1410"/>' +
      '<rect x="540" y="700" width="520" height="200" fill="url(#' + g + 'chasm)"/>' +
      '<g class="react react-bridge"><path class="rope" d="M548 650 Q800 720 1052 650" stroke="#8A6A3A" stroke-width="4" fill="none"/>' + planks + '</g>' +
      '<path d="M540 700 L540 640 M1060 700 L1060 640" stroke="#4A2E18" stroke-width="12"/>' +
      '<path d="M60 900 Q300 760 540 700" stroke="#2A3A2A" stroke-width="30" fill="none" opacity=".6"/>' +
      '<g fill="#1A2420"><ellipse cx="160" cy="760" rx="70" ry="34"/><ellipse cx="1300" cy="770" rx="90" ry="40"/><ellipse cx="1460" cy="740" rx="50" ry="26"/></g>');
    c += layer(0.32, bigTree(80, 920, 1.25, '#020504') + bigTree(1560, 940, 1.35, '#020504'));
    return wrap(c, defs, 'scene-forest');
  };

  BUILDERS.room = function () {
    var g = gid('rr');
    var defs = '<radialGradient id="' + g + 'bg" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#151C3E"/><stop offset="1" stop-color="#050814"/></radialGradient>' +
      '<radialGradient id="' + g + 'portal" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#38BDF8" stop-opacity=".0"/><stop offset=".7" stop-color="#38BDF8" stop-opacity=".25"/><stop offset="1" stop-color="#8B5CF6" stop-opacity=".7"/></radialGradient>';
    var c = '<rect width="1600" height="900" fill="url(#' + g + 'bg)"/>';
    // circuitos
    var circ = '', r = rnd(29);
    for (var i = 0; i < 18; i++) {
      var x = (r() * 1600).toFixed(0), y = (r() * 900).toFixed(0), l = (60 + r() * 200).toFixed(0);
      circ += '<path class="circuit" style="animation-delay:' + (r() * 4).toFixed(1) + 's" d="M' + x + ' ' + y + ' h' + l + ' v' + (r() < 0.5 ? '-' : '') + (40 + r() * 80).toFixed(0) + ' h' + (40 + r() * 80).toFixed(0) + '" stroke="#38BDF8" stroke-width="2" fill="none"/><circle cx="' + x + '" cy="' + y + '" r="4" fill="#38BDF8"/>';
    }
    c += layer(0.04, '<g class="react react-circuits" opacity=".55">' + circ + '</g>');
    // símbolos tecnológicos
    var syms = ['01', '{ }', '</>', 'if', '&&', '1011', '∑', 'for', '⊕', '≡'], ss = '';
    syms.forEach(function (sy, k) { ss += '<text class="float-sym" style="animation-delay:' + (k * 0.5) + 's" x="' + (100 + (k * 151) % 1400) + '" y="' + (120 + (k * 97) % 360) + '" fill="#7DD3FC" opacity=".25" font-size="30" font-family="Consolas,monospace">' + sy + '</text>'; });
    c += layer(0.08, ss);
    // engranajes
    c += layer(0.12, gear(200, 220, 90, 14, '#3B3F5C', 'spin-slow') + gear(330, 340, 56, 10, '#4C4F70', 'spin-rev') + gear(1400, 260, 110, 16, '#3B3F5C', 'spin-slow') +
      gear(1250, 410, 60, 10, '#55597A', 'spin-rev') + gear(1460, 700, 80, 12, '#3B3F5C', 'spin-slow'));
    // portal
    c += layer(0.16, '<g class="portal" transform="translate(800,380)"><ellipse rx="170" ry="230" fill="url(#' + g + 'portal)"/><ellipse rx="170" ry="230" fill="none" stroke="#8B5CF6" stroke-width="6"/>' +
      runeCircle(0, 0, 150, '#7DD3FC', 'spin-slow') + '</g>');
    // máquina mágica (reacción: ejecuta instrucciones)
    c += layer(0.22, '<g class="react react-machine" transform="translate(300,620)">' +
      '<rect x="-120" y="-80" width="240" height="180" rx="12" fill="#1E2240" stroke="#B08D57" stroke-width="4"/>' +
      '<rect x="-96" y="-56" width="120" height="70" rx="6" fill="#050814"/><text class="machine-screen" x="-36" y="-12" text-anchor="middle" fill="#38BDF8" font-family="Consolas,monospace" font-size="20">&gt;_</text>' +
      gear(70, -20, 26, 8, '#B08D57', 'machine-gear') + '<circle class="machine-led" cx="60" cy="50" r="8" fill="#DC2626"/><circle class="machine-led2" cx="86" cy="50" r="8" fill="#14532D"/>' +
      '<path d="M-120 60 L-220 60 L-220 220" stroke="#B08D57" stroke-width="8" fill="none"/></g>' +
      '<g transform="translate(1300,640)"><rect x="-90" y="-120" width="180" height="220" rx="10" fill="#1E2240" stroke="#8B5CF6" stroke-width="3"/>' +
      '<g transform="translate(0,-30)"><circle r="56" fill="#0B1230" stroke="#B08D57" stroke-width="4"/><path class="clock-hand" d="M0 0 L0 -44" stroke="#F5E6C8" stroke-width="4"/></g>' +
      crystalShape('#38BDF8', 'transform="translate(0,70) scale(.8)" class="room-crystal"') + '</g>');
    return wrap(c, defs, 'scene-room');
  };

  /* v1.13 · Galería de los Retratos (Artes · STEAM) */
  BUILDERS.gallery = function () {
    var g = gid('ga');
    var defs = '<linearGradient id="' + g + 'wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A1640"/><stop offset=".6" stop-color="#3B1D4F"/><stop offset="1" stop-color="#1C0F2A"/></linearGradient>' +
      '<linearGradient id="' + g + 'floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A2318"/><stop offset="1" stop-color="#160C08"/></linearGradient>';
    var c = '<rect width="1600" height="900" fill="url(#' + g + 'wall)"/>';
    // molduras de pared
    c += layer(0.03, '<g opacity=".35" stroke="#C084FC" stroke-width="3" fill="none"><path d="M0 120 H1600"/><path d="M0 610 H1600"/></g>');
    // cuadros (proporción, simetría, color)
    function frame(x, y, w, hgt, inner, cls) {
      return '<g class="' + (cls || 'painting') + '" transform="translate(' + x + ',' + y + ')"><rect x="-12" y="-12" width="' + (w + 24) + '" height="' + (hgt + 24) + '" rx="6" fill="#C9A23A"/>' +
        '<rect width="' + w + '" height="' + hgt + '" fill="#F5E9D6"/>' + inner + '</g>';
    }
    var golden = '<rect x="0" y="0" width="160" height="160" fill="#FDE68A"/><rect x="160" y="0" width="100" height="100" fill="#F9A8D4"/><rect x="160" y="100" width="100" height="60" fill="#93C5FD"/>' +
      '<path d="M160 160 A160 160 0 0 1 0 0" fill="none" stroke="#1A1424" stroke-width="4"/><path d="M160 0 A100 100 0 0 1 260 100" fill="none" stroke="#1A1424" stroke-width="4"/>';
    var mandala = '<g transform="translate(90,90)">' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { return '<ellipse rx="16" ry="60" fill="#F472B6" opacity=".75" transform="rotate(' + a + ')"/>'; }).join('') + '<circle r="20" fill="#FFC93C"/></g>';
    var mondrian = '<rect width="200" height="230" fill="#F5E9D6"/><rect x="0" y="0" width="120" height="120" fill="#DC2626"/><rect x="130" y="130" width="70" height="100" fill="#2563EB"/><rect x="0" y="180" width="60" height="50" fill="#FACC15"/>' +
      '<path d="M120 0 V230 M0 120 H200 M130 120 V230 M60 120 V230 M0 180 H120" stroke="#1A1424" stroke-width="8"/>';
    c += layer(0.08, frame(120, 200, 260, 160, golden) + frame(1180, 180, 180, 180, mandala) + frame(700, 150, 200, 230, mondrian));
    // notas musicales flotantes
    var notes = '';
    ['♪', '♫', '♩', '♬', '♪', '♫'].forEach(function (n, i) {
      notes += '<text class="float-sym note" style="animation-delay:' + (i * 0.7) + 's" x="' + (420 + i * 140) + '" y="' + (470 + (i % 2) * 60) + '" font-size="46" fill="#F9A8D4" opacity=".75">' + n + '</text>';
    });
    c += layer(0.12, '<g class="react react-music">' + notes + '</g>');
    // suelo
    c += '<rect y="610" width="1600" height="290" fill="url(#' + g + 'floor)"/>';
    // caballete con lienzo y rueda de colores
    var wheel = '<g transform="translate(1390,700)">' + ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#8B5CF6'].map(function (col, i) {
      var a0 = i * 60 * Math.PI / 180, a1 = (i + 1) * 60 * Math.PI / 180;
      return '<path d="M0 0 L' + (70 * Math.cos(a0)).toFixed(1) + ' ' + (70 * Math.sin(a0)).toFixed(1) + ' A70 70 0 0 1 ' + (70 * Math.cos(a1)).toFixed(1) + ' ' + (70 * Math.sin(a1)).toFixed(1) + ' Z" fill="' + col + '"/>';
    }).join('') + '<circle r="16" fill="#F5E9D6"/></g>';
    var easel = '<g transform="translate(250,560)"><path d="M40 0 L-10 300 M140 0 L190 300 M90 0 L90 300" stroke="#6B3E1E" stroke-width="12"/>' +
      '<rect class="canvas-art" x="0" y="20" width="180" height="140" fill="#F5E9D6"/><path class="react react-paint" d="M20 130 Q60 40 100 100 T170 50" fill="none" stroke="#8B5CF6" stroke-width="10"/></g>';
    c += layer(0.2, easel + '<g class="color-wheel">' + wheel + '</g>');
    return wrap(c, defs, 'scene-gallery');
  };

  BUILDERS.chamber = function () {
    var g = gid('ch');
    var defs = '<linearGradient id="' + g + 'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#020604"/><stop offset=".6" stop-color="#071710"/><stop offset="1" stop-color="#03110B"/></linearGradient>' +
      '<linearGradient id="' + g + 'water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B2A1E"/><stop offset="1" stop-color="#020805"/></linearGradient>' +
      '<radialGradient id="' + g + 'dark" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#14532D" stop-opacity=".8"/><stop offset="1" stop-color="#14532D" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + g + 'light" cx="50%" cy="30%" r="70%"><stop offset="0" stop-color="#FFD76A" stop-opacity=".55"/><stop offset="1" stop-color="#38BDF8" stop-opacity="0"/></radialGradient>';
    var c = '<rect width="1600" height="900" fill="url(#' + g + 'bg)"/>';
    // estatua antigua gigante
    c += layer(0.05, '<g transform="translate(800,520)" fill="#142019"><path d="M-220 0 L-180 -300 Q0 -420 180 -300 L220 0 Z"/>' +
      '<path d="M-120 -220 L-60 -200 M120 -220 L60 -200" stroke="#0A120D" stroke-width="10"/><path d="M-50 -110 Q0 -80 50 -110" stroke="#0A120D" stroke-width="8" fill="none"/>' +
      '<rect x="-60" y="-60" width="120" height="60" fill="#0A120D"/></g>');
    // columnas gigantes
    var cols = '';
    [120, 380, 1220, 1480].forEach(function (x, i) {
      cols += '<g transform="translate(' + x + ',0)"><rect x="-50" y="60" width="100" height="720" fill="#13251C"/>';
      for (var k = 0; k < 9; k++) cols += '<path d="M-50 ' + (120 + k * 76) + ' Q0 ' + (100 + k * 76) + ' 50 ' + (120 + k * 76) + '" stroke="#0B1611" stroke-width="10" fill="none"/>';
      cols += '<rect x="-64" y="40" width="128" height="30" fill="#1A3326"/><rect x="-64" y="770" width="128" height="30" fill="#1A3326"/></g>';
    });
    c += layer(0.12, cols);
    // agua con reflejos
    c += layer(0.18, '<rect y="760" width="1600" height="140" fill="url(#' + g + 'water)"/>' +
      '<g class="ripples" stroke="#34D399" stroke-opacity=".25" fill="none"><path d="M100 800 Q400 790 700 802 T1500 798"/><path d="M0 840 Q500 830 900 842 T1600 836"/><path d="M200 875 Q600 866 1000 878 T1600 870"/></g>');
    // runas en el suelo y cristales flotantes
    c += layer(0.22, '<g transform="translate(800,800) scale(1,.3)">' + runeCircle(0, 0, 260, '#22C55E', 'spin-slow chamber-runes') + '</g>' +
      '<g class="chamber-crystals">' +
      crystalShape('#FFD76A', 'class="cc cc-mathematics" transform="translate(560,300)"') + crystalShape('#10B981', 'class="cc cc-science" transform="translate(680,240)"') +
      crystalShape('#8B5CF6', 'class="cc cc-engineering" transform="translate(920,240)"') + crystalShape('#38BDF8', 'class="cc cc-technology" transform="translate(1040,300)"') + crystalShape('#F472B6', 'class="cc cc-arts" transform="translate(800,190)"') + '</g>');
    // energía oscura y luz de restauración
    c += layer(0.26, '<g class="dark-energy"><circle cx="1180" cy="420" r="300" fill="url(#' + g + 'dark)"/><circle cx="1000" cy="200" r="220" fill="url(#' + g + 'dark)"/></g>' +
      '<g class="restore-light"><rect width="1600" height="900" fill="url(#' + g + 'light)"/></g>');
    return wrap(c, defs, 'scene-chamber');
  };

  /* Escenario de la cinemática introductoria (elementos con clases para la línea de tiempo). */
  BUILDERS.intro = function () {
    var g = gid('in');
    var defs = '<linearGradient id="' + g + 'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#020409"/><stop offset="1" stop-color="#1A2350"/></linearGradient>' +
      '<radialGradient id="' + g + 'core" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF6D8"/><stop offset=".4" stop-color="#FFD76A" stop-opacity=".8"/><stop offset="1" stop-color="#8B5CF6" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + g + 'curse" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#86EFAC"/><stop offset="1" stop-color="#14532D" stop-opacity="0"/></radialGradient>';
    var c = '<rect width="1600" height="900" fill="url(#' + g + 'sky)"/>';
    c += '<g class="i-stars">' + stars(91, 200, 1600, 600, 1.6) + '</g>';
    defs += '<linearGradient id="' + g + 'cas" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2B3577"/><stop offset=".55" stop-color="#121944"/><stop offset="1" stop-color="#060920"/></linearGradient>' +
      '<radialGradient id="' + g + 'moon" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF4C9" stop-opacity=".55"/><stop offset="1" stop-color="#FFF4C9" stop-opacity="0"/></radialGradient>';
    c += '<g class="i-moon"><circle cx="1290" cy="170" r="210" fill="url(#' + g + 'moon)"/><circle cx="1290" cy="170" r="70" fill="#FFF1C4"/><circle cx="1268" cy="150" r="12" fill="#EADBA8"/><circle cx="1310" cy="190" r="8" fill="#EADBA8"/></g>';
    c += '<g class="i-castle">' + mountains(7, 520, 140, '#18245E') + castle(800, 700, 1.15, { fill: 'url(#' + g + 'cas)' }) +
      '<path d="M0 760 Q300 700 620 742 T1200 730 T1600 750 V900 H0 Z" fill="#0A1030"/><path d="M0 820 Q400 780 800 812 T1600 800 V900 H0 Z" fill="#060A22"/></g>';
    c += '<g class="i-darkness"><rect width="1600" height="900" fill="#020409"/></g>';
    c += '<g class="i-core" transform="translate(800,330)"><circle r="160" fill="url(#' + g + 'core)"/>' +
      '<g class="i-core-crystals">' + crystalShape('#FFD76A', 'class="i-cr i-cr1" transform="translate(-40,-30)"') + crystalShape('#10B981', 'class="i-cr i-cr2" transform="translate(40,-30)"') +
      crystalShape('#8B5CF6', 'class="i-cr i-cr3" transform="translate(-40,40)"') + crystalShape('#38BDF8', 'class="i-cr i-cr4" transform="translate(40,40)"') + crystalShape('#F472B6', 'class="i-cr i-cr5" transform="translate(0,5) scale(.9)"') + '</g>' +
      '<circle r="110" fill="none" stroke="#D4AF37" stroke-width="3" class="i-core-ring"/>' +
      '<g class="i-cracks" stroke="#E2FFE9" stroke-width="3" fill="none"><path d="M0 -100 L12 -40 L-10 0 L14 60 L0 100"/><path d="M-100 0 L-30 10 L0 -6 L50 12 L100 0"/></g></g>';
    c += '<g class="i-curse"><path class="i-curse-beam" d="M1500 160 Q1200 260 820 330" stroke="#22C55E" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="820" cy="330" r="90" fill="url(#' + g + 'curse)"/></g>';
    return wrap(c, defs, 'scene-intro');
  };

  /* ---------------------------------------------------------------------
     Logotipo original (no reproduce el logotipo cinematográfico)
     --------------------------------------------------------------------- */
  function logo(opts) {
    opts = opts || {};
    var g = gid('lg');
    var sym = ['π', 'Σ', '√', '∞', 'Δ', '∫', 'ᚱ', 'ᛉ', 'ᚨ', 'ᛟ', 'φ', '≡'];
    var ring = '';
    sym.forEach(function (s, i) {
      var a = i / sym.length * Math.PI * 2 - Math.PI / 2;
      ring += '<text x="' + (450 + Math.cos(a) * 330).toFixed(1) + '" y="' + (205 + Math.sin(a) * 150 + 6).toFixed(1) + '" text-anchor="middle" font-size="20" fill="#8B5CF6" opacity=".55" font-family="Georgia,serif">' + s + '</text>';
    });
    return '<svg class="logo-svg" viewBox="0 0 900 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="' + g + 't">' +
      '<title id="' + g + 't">RAZONA STEM</title><defs>' +
      '<linearGradient id="' + g + 'gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4C2"/><stop offset=".35" stop-color="#FFD76A"/><stop offset=".55" stop-color="#B8892A"/><stop offset=".75" stop-color="#F2CF6B"/><stop offset="1" stop-color="#8A6418"/></linearGradient>' +
      '<linearGradient id="' + g + 'stem" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#38BDF8"/><stop offset=".5" stop-color="#A78BFA"/><stop offset="1" stop-color="#10B981"/></linearGradient>' +
      '<filter id="' + g + 'glow" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<radialGradient id="' + g + 'halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#8B5CF6" stop-opacity=".35"/><stop offset=".6" stop-color="#38BDF8" stop-opacity=".12"/><stop offset="1" stop-color="#38BDF8" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<ellipse cx="450" cy="205" rx="430" ry="200" fill="url(#' + g + 'halo)"/>' +
      '<g class="logo-ring"><ellipse cx="450" cy="205" rx="330" ry="150" fill="none" stroke="#D4AF37" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="4 10"/>' + ring + '</g>' +
      '<g class="logo-geo" fill="none" stroke="#D4AF37" stroke-opacity=".5"><path d="M450 40 L560 100 L560 230 L450 290 L340 230 L340 100 Z"/><path d="M450 40 L450 290 M340 100 L560 230 M560 100 L340 230" stroke-opacity=".18"/></g>' +
      crystalShape('#38BDF8', 'class="logo-crystal lc1" transform="translate(110,190) scale(1.6)"') +
      crystalShape('#8B5CF6', 'class="logo-crystal lc2" transform="translate(790,190) scale(1.6)"') +
      crystalShape('#FFD76A', 'class="logo-crystal lc3" transform="translate(180,90) scale(.9)"') +
      crystalShape('#10B981', 'class="logo-crystal lc4" transform="translate(720,90) scale(.9)"') +
      crystalShape('#F472B6', 'class="logo-crystal lc5" transform="translate(450,40) scale(.8)"') +
      '<text class="logo-razona" x="450" y="205" text-anchor="middle" font-family="Fredoka,Nunito,sans-serif" font-weight="700" font-size="140" letter-spacing="8" fill="url(#' + g + 'gold)" stroke="#5A3E0E" stroke-width="2" filter="url(#' + g + 'glow)">RAZONA</text>' +
      '<g class="logo-stem"><path d="M300 236 L380 236 M520 236 L600 236" stroke="url(#' + g + 'stem)" stroke-width="2"/>' +
      '<text x="450" y="262" text-anchor="middle" font-family="Fredoka,Nunito,sans-serif" font-weight="700" font-size="58" letter-spacing="22" fill="url(#' + g + 'stem)" filter="url(#' + g + 'glow)">STEAM</text></g>' +
      '<g class="logo-sub"><path d="M330 306 L432 306 M468 306 L570 306" stroke="#D4AF37" stroke-opacity=".7" stroke-width="1.5"/><path d="M450 296 L460 306 L450 316 L440 306 Z" fill="#FFD76A"/><circle cx="326" cy="306" r="2.5" fill="#D4AF37"/><circle cx="574" cy="306" r="2.5" fill="#D4AF37"/></g>' +
      '<g class="logo-sparks" fill="#FFF6D8"><path d="M250 120 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3z"/><path d="M660 300 l2 7 7 2 -7 2 -2 7 -2 -7 -7 -2 7 -2z"/><path d="M640 70 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z"/><circle cx="300" cy="320" r="2"/><circle cx="600" cy="140" r="2"/></g>' +
      (opts.subtitle ? '<text x="450" y="370" text-anchor="middle" font-family="Fredoka,Nunito,sans-serif" font-size="22" fill="#D4AF37">El misterio de los cinco cristales de Hogwarts</text>' : '') +
      '</svg>';
  }

  /* ---------------------------------------------------------------------
     Iconos (SVG en línea, sin emojis)
     --------------------------------------------------------------------- */
  var ICONS = {
    gear: '<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm8.2 4.7-1.7 1 .1 1.9-1.9 1.9-1.9-.1-1 1.7h-2.6l-1-1.7-1.9.1-1.9-1.9.1-1.9-1.7-1v-2.6l1.7-1-.1-1.9 1.9-1.9 1.9.1 1-1.7h2.6l1 1.7 1.9-.1 1.9 1.9-.1 1.9 1.7 1Z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    soundOn: '<path d="M4 9h4l5-4v14l-5-4H4Z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    soundOff: '<path d="M4 9h4l5-4v14l-5-4H4Z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    book: '<path d="M3 5.5C6 4 9 4 12 6c3-2 6-2 9-.5v13c-3-1.5-6-1.5-9 .5-3-2-6-2-9-.5Z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 6v13.5" stroke="currentColor" stroke-width="1.5"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="1.5"/>',
    hint: '<path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3Z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9.5 19h5M10.5 21.5h3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    help: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7v.5" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round"/><circle cx="12" cy="17" r="1.1" fill="currentColor"/>',
    wand: '<path d="M4 20 16 8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M18 2l.8 2.2L21 5l-2.2.8L18 8l-.8-2.2L15 5l2.2-.8Z" fill="currentColor"/>',
    close: '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    star: '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8Z" fill="currentColor"/>',
    clock: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round"/>',
    trophy: '<path d="M7 4h10v4a5 5 0 0 1-10 0Z M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    gem: '<path d="M7 3h10l4 6-9 12L3 9Z" fill="currentColor" opacity=".9"/><path d="M3 9h18M7 3l5 18M17 3l-5 18M7 3 9 9l3-6 3 6 2-6" stroke="#0B1230" stroke-width="1" fill="none" opacity=".55"/>',
    potion: '<path d="M9 3h6M10 3v5L5.5 17a3 3 0 0 0 2.7 4h7.6a3 3 0 0 0 2.7-4L14 8V3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7.5 14h9l1.5 3.2a1.6 1.6 0 0 1-1.5 2.3h-9A1.6 1.6 0 0 1 6 17.2Z" fill="currentColor" opacity=".6"/>',
    shield: '<path d="M12 3 20 6v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 7v10M8 11h8" stroke="currentColor" stroke-width="1.5"/>',
    eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M9 19h6l-3-3Z" fill="currentColor"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7Z" fill="currentColor"/>',
    powers: '<path d="M12 2l2.2 6.3L21 9l-5.2 4.2L17.6 20 12 16.4 6.4 20l1.8-6.8L3 9l6.8-.7Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="11.5" r="2.4" fill="currentColor"/>'
  };
  function icon(name, cls) {
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }

  /* Iconos de hechizos (glifos originales). */
  var SPELL_GLYPHS = {
    alohomora: '<path d="M20 30a8 8 0 1 1 8-8M26 26l14 14M34 34l4-4M38 38l4-4" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>',
    lumos: '<circle cx="24" cy="24" r="7" fill="currentColor"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    revelio: '<path d="M4 24s8-12 20-12 20 12 20 12-8 12-20 12S4 24 4 24Z" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="6" fill="currentColor"/>',
    accio: '<path d="M8 24h22M22 14l10 10-10 10" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 14l4 10-4 10-4-10Z" fill="currentColor"/>',
    protego: '<path d="M24 5l15 6v11c0 10-7 17-15 21-8-4-15-11-15-21V11Z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 12v26" stroke="currentColor" stroke-width="2"/>',
    'wingardium-leviosa': '<path d="M10 40C18 24 30 12 40 8c-2 10-12 24-28 30" fill="none" stroke="currentColor" stroke-width="3"/><path d="M16 34l10-12" stroke="currentColor" stroke-width="2"/><path d="M8 18l3 3M14 10l2 4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    reparo: '<path d="M8 36h12V24H8Zm20 0h12V24H28ZM18 22h12V10H18Z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M20 30h8" stroke="currentColor" stroke-width="3"/>',
    herbivicus: '<path d="M24 42V22M24 30c-10 0-14-8-14-14 8 0 14 4 14 14Zm0-6c0-10 6-16 14-16 0 8-4 16-14 16Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
    expelliarmus: '<path d="M28 4 12 26h11l-4 18 17-24H25Z" fill="currentColor"/>',
    'expecto-patronum': '<path d="M14 40c2-8 4-14 10-16 6 2 8 8 10 16M24 24v-6M18 8c0 6 2 8 6 10M30 8c0 6-2 8-6 10M14 6c-2 4 0 6 4 6M34 6c2 4 0 6-4 6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="21" cy="28" r="1.6" fill="currentColor"/><circle cx="27" cy="28" r="1.6" fill="currentColor"/>'
  };
  function spellIcon(id) {
    return '<svg class="spell-glyph" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + (SPELL_GLYPHS[id] || SPELL_GLYPHS.lumos) + '</svg>';
  }

  function crystalIcon(color, state) {
    var fill = state === 'active' ? color : (state === 'inactive' ? '#4B5563' : 'none');
    var stroke = state === 'none' || !state ? '#D4AF37' : color;
    return '<svg class="crystal-icon is-' + (state || 'none') + '" viewBox="-20 -34 40 66" aria-hidden="true" focusable="false">' +
      '<path d="M0 -30 L16 -10 L10 28 L-10 28 L-16 -10 Z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.5" stroke-dasharray="' + (state ? '0' : '4 3') + '"/>' +
      (state === 'active' ? '<path d="M0 -30 L6 -10 L0 28 L-6 -10 Z" fill="#fff" opacity=".4"/>' : '') + '</svg>';
  }

  /* Insignias: forma heráldica original con glifo. */
  function badge(glyph, color, locked) {
    var c = locked ? '#3A3F55' : color;
    return '<svg class="badge-svg" viewBox="0 0 80 90" aria-hidden="true" focusable="false">' +
      '<path d="M40 4 L72 16 L72 46 C72 66 56 80 40 86 C24 80 8 66 8 46 L8 16 Z" fill="#0B1230" stroke="' + c + '" stroke-width="4"/>' +
      '<path d="M40 12 L64 21 L64 46 C64 61 52 72 40 77 C28 72 16 61 16 46 L16 21 Z" fill="' + c + '" opacity="' + (locked ? '.15' : '.22') + '"/>' +
      '<text x="40" y="56" text-anchor="middle" font-size="30" fill="' + (locked ? '#5B6178' : '#F5E6C8') + '" font-family="Fredoka,Nunito,sans-serif">' + glyph + '</text></svg>';
  }

  /* ---------------------------------------------------------------------
     Guion de las habitaciones (diálogos originales)
     --------------------------------------------------------------------- */
  var SCRIPTS = {
    'great-hall': {
      intro: [
        { who: 'dumbledore', text: 'Las puertas de Hogwarts han sido selladas. Solo aquellos que demuestren su capacidad de razonar podrán recuperar los cristales.' },
        { who: 'dumbledore', text: 'Antes de partir, recibe lo que necesitarás: una varita, un libro de hechizos, el mapa del castillo, tu energía mágica y un espacio para los cinco cristales.' }
      ]
    },
    library: {
      intro: [{ who: 'mcgonagall', text: 'Bienvenido a la Biblioteca Prohibida. Los libros han perdido sus fórmulas y los candados solo obedecen a la lógica. Concéntrate.' }],
      outroActive: 'Excelente trabajo. El Cristal de las Matemáticas vuelve a brillar gracias a su razonamiento.',
      outroInactive: 'El cristal permanece apagado, pero cada explicación que lea hoy le hará más fuerte. Continúe.'
    },
    potions: {
      intro: [{ who: 'snape', text: 'Aula de Pociones. Aquí no se agita la varita a ciegas: se mide, se observa y se razona. Demuestre que sabe controlar sus variables.' }],
      outroActive: 'Aceptable… más que aceptable. El Cristal de la Ciencia emerge de la poción. Lléveselo.',
      outroInactive: 'La poción no alcanzó su punto, pero los errores bien analizados también enseñan. Lleve el cristal y estudie las explicaciones.'
    },
    forest: {
      intro: [{ who: 'hagrid', text: '¡Cuidado por dónde pisas! El Bosque Prohibido está alterado. Necesito una mente de ingeniero para reconstruir el paso.' }],
      outroActive: '¡Lo sabía! Con ese razonamiento hasta Buckbeak cruzaría tranquilo. Aquí tienes el Cristal de la Ingeniería.',
      outroInactive: 'No pasa nada, a todos nos cuesta al principio. Toma el cristal; las explicaciones te ayudarán a encenderlo.'
    },
    room: {
      intro: [{ who: 'flitwick', text: '¡La Sala de los Menesteres se ha convertido en un taller de máquinas mágicas! Programe bien sus instrucciones y los artefactos le obedecerán.' }],
      outroActive: '¡Maravilloso! ¡Las máquinas ejecutan su algoritmo a la perfección! El Cristal de la Tecnología es suyo.',
      outroInactive: 'Un algoritmo se depura paso a paso. Toma el cristal y revisa las explicaciones con calma.'
    },
    gallery: {
      intro: [{ who: 'luna', text: 'En la Galería de los Retratos el arte esconde matemáticas: proporción, simetría, color y ritmo. ¿Las ves?' }],
      outroActive: '¡Precioso! Ciencia y arte son la misma curiosidad. El Cristal de las Artes es tuyo.',
      outroInactive: 'El arte también se aprende mirando con calma. Toma el cristal y repasa las explicaciones.'
    },
    chamber: {
      intro: [
        { who: 'voldemort', text: 'Crees que el conocimiento puede vencerme. Demuéstrame que tu razonamiento es más poderoso que mi magia.' }
      ]
    }
  };

  /* Susurros progresivos de Voldemort entre habitaciones. */
  var WHISPERS = [
    'Una voz fría recorre los pasillos: «Los libros no te protegerán por mucho tiempo…»',
    'La niebla verde se espesa: «¿Crees que unas pociones bastarán para detenerme?»',
    'Las sombras del bosque susurran: «Cada cristal que recuperas me acerca a ti…»',
    'Los engranajes chirrían al unísono: «Ningún algoritmo te salvará…»',
    'Los retratos se apagan uno a uno: «Te espero en la Cámara. Ven, si te atreves a pensar.»'
  ];

  /* Reacciones visuales por sala al acertar (índice del desafío dentro de la sala). */
  var REACTIONS = {
    library: [['react-book', 'react-rune'], ['react-stair', 'react-lock']],
    potions: [['react-potion'], ['react-potion']],
    forest: [['react-bridge-half'], ['react-bridge']],
    room: [['react-circuits', 'react-machine'], ['react-machine', 'react-circuits']],
    gallery: [['react-paint'], ['react-music']],
    chamber: [['restored-1'], ['restored-2']]
  };

  RS.Art = {
    scene: function (id) { return (BUILDERS[id] || BUILDERS.menu)(); },
    logo: logo,
    icon: icon,
    spellIcon: spellIcon,
    crystalIcon: crystalIcon,
    crystalShape: crystalShape,
    badge: badge,
    gear: gear
  };

  RS.Scenes = {
    scripts: SCRIPTS,
    whispers: WHISPERS,
    reactions: REACTIONS,
    /* Aplica la reacción visual de un acierto en la sala actual. */
    react: function (sceneRoot, roomId, index) {
      var list = (REACTIONS[roomId] || [])[index] || [];
      if (!sceneRoot) return;
      list.forEach(function (cls) { sceneRoot.classList.add(cls); });
    },
    reset: function (sceneRoot) {
      if (!sceneRoot) return;
      Object.keys(REACTIONS).forEach(function (k) {
        REACTIONS[k].forEach(function (arr) { arr.forEach(function (c) { sceneRoot.classList.remove(c); }); });
      });
    }
  };
})(window.RS = window.RS || {});

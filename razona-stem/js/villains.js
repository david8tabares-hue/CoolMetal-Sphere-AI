/* =========================================================================
   RAZONA STEM — villains.js
   Villanos de la exploración: datos e ilustraciones SVG originales
   generadas por código (mismo estilo que characters.js: volumen por
   degradados, luz de contorno, sombra de contacto).
   Cada villano patrulla su sala; tocarlo quita energía y se derrota con
   dos impactos de Desmaius (ver js/world.js y js/main.js).
   ========================================================================= */
(function (RS) {
  'use strict';

  var n = 0;
  function gid(p) { n += 1; return 'v' + p + n; }

  var KINDS = {
    dementor: { name: 'Dementor', aspect: 200 / 340, height: 0.5, floats: true, color: '#94A3B8',
      taunt: 'Un frío intenso llena la sala…' },
    deatheater: { name: 'Mortífago', aspect: 200 / 420, height: 0.48, color: '#4ADE80',
      taunt: '¡No llegarás a los cristales!' },
    spider: { name: 'Acromántula', aspect: 300 / 190, height: 0.27, color: '#F87171',
      taunt: 'Clic, clic… las patas se acercan.' },
    snake: { name: 'Serpiente de Voldemort', aspect: 300 / 200, height: 0.26, color: '#4ADE80',
      taunt: 'Ssss… protege la cámara.' }
  };

  function dementor() {
    var g = gid('d');
    return '<svg viewBox="0 0 200 340" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="' + g + 'c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1A1E28"/><stop offset=".35" stop-color="#3A4252"/><stop offset=".7" stop-color="#1C212C"/><stop offset="1" stop-color="#0B0D12"/></linearGradient>' +
      '<linearGradient id="' + g + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="1"/></linearGradient>' +
      '<mask id="' + g + 'm"><rect width="200" height="340" fill="#fff"/><rect width="200" height="340" fill="url(#' + g + 'f)"/></mask>' +
      '<radialGradient id="' + g + 'v" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#11151D"/></radialGradient>' +
      '<radialGradient id="' + g + 'a" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#9FB4D8" stop-opacity=".35"/><stop offset="1" stop-color="#9FB4D8" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="100" cy="170" rx="100" ry="160" fill="url(#' + g + 'a)"/>' +
      '<g mask="url(#' + g + 'm)">' +
      // túnica deshilachada
      '<path d="M100 30 C140 30 160 70 158 120 C170 170 176 240 168 300 L156 270 L150 320 L136 282 L128 336 L114 290 L100 338 L88 290 L74 334 L66 284 L52 322 L46 272 L34 304 C26 240 30 170 42 120 C40 70 60 30 100 30 Z" fill="url(#' + g + 'c)"/>' +
      '<path d="M70 150 Q62 230 58 300 M130 150 Q138 230 142 300 M100 120 L100 320" stroke="#000" stroke-opacity=".35" stroke-width="3" fill="none"/>' +
      '<path d="M48 130 C40 180 38 240 44 290" stroke="#7B8AA6" stroke-opacity=".25" stroke-width="2" fill="none"/></g>' +
      // capucha y vacío
      '<path d="M100 22 C134 22 150 52 148 88 C138 76 122 70 100 70 C78 70 62 76 52 88 C50 52 66 22 100 22 Z" fill="#2B3240"/>' +
      '<ellipse cx="100" cy="94" rx="34" ry="30" fill="url(#' + g + 'v)"/>' +
      '<path d="M66 92 C70 112 84 124 100 124 C116 124 130 112 134 92" stroke="#3A4252" stroke-width="3" fill="none"/>' +
      // brazos y manos esqueléticas
      '<path d="M46 130 C30 150 22 172 26 196" stroke="#262C38" stroke-width="20" stroke-linecap="round" fill="none"/>' +
      '<path d="M154 130 C170 150 178 172 174 196" stroke="#262C38" stroke-width="20" stroke-linecap="round" fill="none"/>' +
      '<g stroke="#8E9488" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M24 198 l-8 14 M28 200 l-4 18 M32 200 l2 17 M36 198 l7 13"/>' +
      '<path d="M176 198 l8 14 M172 200 l4 18 M168 200 l-2 17 M164 198 l-7 13"/></g>' +
      '</svg>';
  }

  function deatheater() {
    var g = gid('m');
    return '<svg viewBox="0 0 200 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="' + g + 'r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0B0B10"/><stop offset=".25" stop-color="#2A2A36"/><stop offset=".6" stop-color="#121218"/><stop offset="1" stop-color="#050507"/></linearGradient>' +
      '<linearGradient id="' + g + 'k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F6FA"/><stop offset=".5" stop-color="#B9C0CC"/><stop offset="1" stop-color="#6B7280"/></linearGradient>' +
      '<radialGradient id="' + g + 's" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="100" cy="410" rx="72" ry="10" fill="url(#' + g + 's)"/>' +
      '<path d="M50 130 C38 220 30 320 22 406 L178 406 C170 320 162 220 150 130 Z" fill="url(#' + g + 'r)"/>' +
      '<path d="M66 200 Q60 300 52 400 M134 200 Q140 300 148 400 M100 150 L100 404" stroke="#000" stroke-opacity=".5" stroke-width="2.4" fill="none"/>' +
      '<path d="M54 140 C48 220 42 320 36 400" stroke="#5B5B72" stroke-opacity=".35" stroke-width="1.6" fill="none"/>' +
      // capucha
      '<path d="M100 26 C140 26 160 62 156 112 L150 136 C130 128 70 128 50 136 L44 112 C40 62 60 26 100 26 Z" fill="#17171F"/>' +
      '<ellipse cx="100" cy="86" rx="31" ry="36" fill="#050507"/>' +
      // máscara plateada con filigrana
      '<path d="M100 54 C120 54 128 70 127 90 C126 108 116 120 100 124 C84 120 74 108 73 90 C72 70 80 54 100 54 Z" fill="url(#' + g + 'k)"/>' +
      '<path d="M84 84 Q90 78 96 84 Q90 89 84 84 Z M104 84 Q110 78 116 84 Q110 89 104 84 Z" fill="#050507"/>' +
      '<path d="M100 60 C96 70 92 74 86 74 M100 60 C104 70 108 74 114 74 M88 100 Q100 106 112 100 M92 110 Q100 114 108 110 M100 88 L100 98" stroke="#4B5563" stroke-width="1.2" fill="none"/>' +
      '<path d="M78 72 Q84 64 92 64" stroke="#fff" stroke-width="1.4" opacity=".6" fill="none"/>' +
      // brazo con varita
      '<path d="M148 140 C162 168 166 206 160 236" stroke="#1C1C26" stroke-width="24" stroke-linecap="round" fill="none"/>' +
      '<circle cx="160" cy="244" r="8" fill="#C9CED6"/><path d="M160 244 L192 196" stroke="#2A170A" stroke-width="4" stroke-linecap="round"/>' +
      '<circle class="v-wand" cx="192" cy="196" r="5" fill="#4ADE80"/>' +
      '<path d="M52 140 C40 168 36 206 42 236" stroke="#1C1C26" stroke-width="24" stroke-linecap="round" fill="none"/><circle cx="42" cy="244" r="8" fill="#C9CED6"/>' +
      '</svg>';
  }

  function spider() {
    var g = gid('s'), legs = '';
    [[-1, 0], [-1, 1], [-1, 2], [-1, 3], [1, 0], [1, 1], [1, 2], [1, 3]].forEach(function (l) {
      var k = l[0], i = l[1], bx = 150 + k * (18 + i * 4), by = 96 + i * 8;
      var kx = 150 + k * (64 + i * 14), ky = 46 + i * 12, fx = 150 + k * (100 + i * 12), fy = 176;
      legs += '<path class="sp-leg sp-leg-' + i + '" d="M' + bx + ' ' + by + ' Q' + kx + ' ' + (ky - 20) + ' ' + kx + ' ' + ky + ' L' + fx + ' ' + fy + '" stroke="#1B1412" stroke-width="' + (9 - i) + '" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
        '<path d="M' + kx + ' ' + ky + ' L' + fx + ' ' + fy + '" stroke="#5A463C" stroke-width="1.4" fill="none" opacity=".5"/>';
    });
    var eyes = '';
    [[-14, 0, 5], [14, 0, 5], [-26, -6, 3.4], [26, -6, 3.4], [-6, -10, 3], [6, -10, 3], [-20, 8, 2.6], [20, 8, 2.6]].forEach(function (e) {
      eyes += '<circle cx="' + (150 + e[0]) + '" cy="' + (124 + e[1]) + '" r="' + e[2] + '" fill="#DC2626"/><circle cx="' + (150 + e[0] - e[2] / 3) + '" cy="' + (124 + e[1] - e[2] / 3) + '" r="' + (e[2] / 3) + '" fill="#FECACA"/>';
    });
    return '<svg viewBox="0 0 300 190" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>' +
      '<radialGradient id="' + g + 'b" cx="40%" cy="30%" r="70%"><stop offset="0" stop-color="#5A463C"/><stop offset=".6" stop-color="#2A1E19"/><stop offset="1" stop-color="#0F0A08"/></radialGradient>' +
      '<radialGradient id="' + g + 's" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="150" cy="180" rx="130" ry="9" fill="url(#' + g + 's)"/>' + legs +
      '<ellipse cx="150" cy="78" rx="52" ry="44" fill="url(#' + g + 'b)"/>' +
      '<path d="M120 60 Q150 44 180 60 M116 80 Q150 64 184 80" stroke="#7C5E50" stroke-width="2" fill="none" opacity=".5"/>' +
      '<ellipse cx="150" cy="124" rx="34" ry="26" fill="url(#' + g + 'b)"/>' + eyes +
      '<path d="M140 146 Q136 158 142 162 M160 146 Q164 158 158 162" stroke="#C9B8A8" stroke-width="3" stroke-linecap="round" fill="none"/>' +
      '</svg>';
  }

  function snake() {
    var g = gid('n');
    return '<svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="' + g + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4D7C4A"/><stop offset=".5" stop-color="#25452A"/><stop offset="1" stop-color="#0F1F12"/></linearGradient>' +
      '<pattern id="' + g + 'p" width="14" height="10" patternUnits="userSpaceOnUse"><path d="M0 5 Q7 0 14 5 Q7 10 0 5 Z" fill="#0F1F12" opacity=".35"/></pattern>' +
      '<radialGradient id="' + g + 's" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="150" cy="188" rx="130" ry="10" fill="url(#' + g + 's)"/>' +
      '<g class="sn-body"><path d="M40 176 C20 150 70 128 120 146 C170 164 230 160 250 136 C270 112 240 92 214 100 C196 106 190 124 200 134" stroke="url(#' + g + 'b)" stroke-width="30" stroke-linecap="round" fill="none"/>' +
      '<path d="M40 176 C20 150 70 128 120 146 C170 164 230 160 250 136 C270 112 240 92 214 100 C196 106 190 124 200 134" stroke="url(#' + g + 'p)" stroke-width="30" stroke-linecap="round" fill="none"/>' +
      '<path d="M60 150 C90 138 110 140 130 148" stroke="#A3C99A" stroke-width="3" opacity=".35" fill="none"/></g>' +
      '<g class="sn-head"><path d="M200 134 C196 110 190 70 206 46 C214 34 236 30 250 40 C262 50 258 64 246 68 C232 72 222 66 218 80 C214 96 220 120 222 136 Z" fill="url(#' + g + 'b)"/>' +
      '<path d="M206 46 C214 34 236 30 250 40 C262 50 258 64 246 68 C236 70 226 64 214 66 Z" fill="#3E6B3B"/>' +
      '<ellipse cx="232" cy="46" rx="5" ry="3.2" fill="#FACC15"/><ellipse cx="232" cy="46" rx="1.2" ry="3" fill="#111"/>' +
      '<path class="sn-tongue" d="M256 58 L272 60 M272 60 l6 -4 M272 60 l6 4" stroke="#DC2626" stroke-width="2" stroke-linecap="round" fill="none"/></g>' +
      '</svg>';
  }

  var BUILD = { dementor: dementor, deatheater: deatheater, spider: spider, snake: snake };

  RS.Villains = {
    kinds: KINDS,
    get: function (kind) { return KINDS[kind] || null; },
    markup: function (kind) { return BUILD[kind] ? BUILD[kind]() : ''; },
    /* Elemento DOM del villano (contenedor + ilustración + barra de vida). */
    element: function (kind) {
      var k = KINDS[kind];
      var el = document.createElement('div');
      el.className = 'villain villain-' + kind + (k && k.floats ? ' floats' : '');
      el.setAttribute('aria-hidden', 'true');
      el.style.setProperty('--v-aspect', String(k ? k.aspect : 0.5));
      el.style.setProperty('--v-height', (k ? k.height * 100 : 45) + '%');
      el.innerHTML = '<div class="v-art">' + (BUILD[kind] ? BUILD[kind]() : '') + '</div><div class="v-hp"><span></span></div>';
      return el;
    }
  };
})(window.RS = window.RS || {});

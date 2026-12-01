/* =========================================================================
   RAZONA STEM — villains.js
   Villanos de la exploración: datos e ilustraciones SVG originales
   generadas por código en estilo caricatura (mismo estilo que characters.js).
   Cada villano patrulla su sala; tocarlo quita energía y se derrota con
   dos impactos de Desmaius (ver js/world.js y js/main.js).
   ========================================================================= */
(function (RS) {
  'use strict';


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

  /* ---------- Estilo caricatura (v1.4): contorno grueso y colores planos ---------- */
  var INK = '#1A1424';
  function P(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"' + (extra || '') + '/>'; }
  function L(d, w, col) { return '<path d="' + d + '" fill="none" stroke="' + (col || INK) + '" stroke-width="' + (w || 3.4) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function E(cx, cy, rx, ry, fill, ink, extra) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (ink ? ' stroke="' + INK + '" stroke-width="3"' : '') + (extra || '') + '/>'; }
  function angryEyes(x1, x2, y, r, iris) {
    return E(x1, y, r, r * 0.8, '#FFF', true) + E(x2, y, r, r * 0.8, '#FFF', true) +
      E(x1 + 1, y + 1, r * 0.45, r * 0.45, iris) + E(x2 - 1, y + 1, r * 0.45, r * 0.45, iris) +
      L('M' + (x1 - r - 2) + ' ' + (y - r) + ' L' + (x1 + r) + ' ' + (y - r * 0.4) + ' M' + (x2 + r + 2) + ' ' + (y - r) + ' L' + (x2 - r) + ' ' + (y - r * 0.4), 4);
  }
  function svg(vb, inner) { return '<svg viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="toon">' + inner + '</svg>'; }

  function dementor() {
    return svg('0 0 200 340',
      E(100, 330, 60, 8, '#000', false, ' opacity=".3"') +
      P('M100 26 C146 26 162 70 158 122 C168 180 172 250 164 300 L150 276 L140 318 L124 284 L112 330 L100 290 L88 330 L76 284 L60 318 L50 276 L36 300 C28 250 32 180 42 122 C38 70 54 26 100 26 Z', '#3B4254') +
      L('M72 160 Q64 230 60 290 M128 160 Q136 230 140 290', 2.6, '#22283A') +
      P('M100 30 C134 30 148 58 146 92 C134 82 118 76 100 76 C82 76 66 82 54 92 C52 58 66 30 100 30 Z', '#2A3040') +
      E(100, 100, 34, 30, '#0C0E16', true) +
      E(86, 96, 6, 4, '#9FB4D8', false, ' opacity=".9"') + E(114, 96, 6, 4, '#9FB4D8', false, ' opacity=".9"') +
      L('M88 114 Q100 120 112 114', 3, '#556')  +
      P('M46 132 C26 150 18 176 22 200 L36 200 C36 180 42 162 58 148 Z', '#3B4254') +
      P('M154 132 C174 150 182 176 178 200 L164 200 C164 180 158 162 142 148 Z', '#3B4254') +
      L('M22 202 l-8 14 M28 204 l-3 16 M34 204 l3 15', 3, '#A7AFA0') + L('M178 202 l8 14 M172 204 l3 16 M166 204 l-3 15', 3, '#A7AFA0'));
  }

  function deatheater() {
    return svg('0 0 200 420',
      E(100, 410, 64, 9, '#000', false, ' opacity=".35"') +
      P('M70 390 C66 404 86 408 94 402 L92 388 Z M108 388 L106 402 C114 408 134 404 130 390 Z', '#151318') +
      P('M62 204 C52 260 42 330 34 390 C60 402 140 402 166 390 C158 330 148 260 138 204 C120 194 80 194 62 204 Z', '#1E1C26') +
      L('M72 300 Q68 340 62 380 M128 300 Q132 340 138 380 M100 210 L100 396', 2.4, '#0A090E') +
      P('M100 38 C150 38 164 84 160 134 C160 170 146 196 100 200 C54 196 40 170 40 134 C36 84 50 38 100 38 Z', '#1E1C26') +
      P('M100 70 C126 70 134 92 132 116 C130 140 118 158 100 162 C82 158 70 140 68 116 C66 92 74 70 100 70 Z', '#D8DDE4') +
      L('M78 92 Q100 82 122 92 M100 70 L100 86 M84 140 Q100 132 116 140', 2.2, '#8A93A3') +
      P('M78 108 Q88 100 96 110 Q88 116 78 108 Z M104 110 Q112 100 122 108 Q112 116 104 110 Z', '#0A0A10') +
      P('M136 214 C156 232 164 258 166 286 L146 292 C144 266 136 246 122 230 Z', '#1E1C26') +
      L('M160 304 L194 246', 5, '#4A2E18') + E(158, 304, 11, 11, '#D8DDE4', true) +
      P('M64 214 C46 236 38 276 42 312 L62 314 C62 284 68 252 78 228 Z', '#1E1C26') + E(52, 326, 11, 11, '#D8DDE4', true));
  }

  function spider() {
    var legs = '';
    [[-1, 0], [-1, 1], [-1, 2], [-1, 3], [1, 0], [1, 1], [1, 2], [1, 3]].forEach(function (l) {
      var side = l[0], i = l[1];
      var bx = 150 + side * 30, by = 84 + i * 12, kx = 150 + side * (62 + i * 18), ky = 30 + i * 14, fx = 150 + side * (78 + i * 22), fy = 172 - (i === 0 ? 30 : 0);
      legs += '<path class="sp-leg sp-leg-' + i + '" d="M' + bx + ' ' + by + ' Q' + kx + ' ' + (ky - 20) + ' ' + kx + ' ' + ky + ' L' + fx + ' ' + fy + '" stroke="' + INK + '" stroke-width="' + (11 - i) + '" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
        '<path d="M' + bx + ' ' + by + ' Q' + kx + ' ' + (ky - 20) + ' ' + kx + ' ' + ky + ' L' + fx + ' ' + fy + '" stroke="#4A3328" stroke-width="' + (5 - i * 0.6) + '" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
    });
    return svg('0 0 300 190',
      E(150, 178, 110, 9, '#000', false, ' opacity=".3"') + legs +
      P('M150 40 C196 40 214 76 206 104 C198 130 176 140 150 140 C124 140 102 130 94 104 C86 76 104 40 150 40 Z', '#4A3328') +
      E(132, 66, 10, 6, '#6B4A3A', false, ' opacity=".8"') +
      P('M150 92 C176 92 188 110 186 128 C182 148 166 156 150 156 C134 156 118 148 114 128 C112 110 124 92 150 92 Z', '#5E4134') +
      angryEyes(136, 164, 118, 9, '#D7263D') +
      E(126, 104, 3, 3, '#D7263D') + E(174, 104, 3, 3, '#D7263D') +
      P('M140 146 Q136 160 144 164 M160 146 Q164 160 156 164', '#F2E6D8'));
  }

  function snake() {
    return svg('0 0 300 200',
      E(150, 188, 130, 9, '#000', false, ' opacity=".3"') +
      '<g class="sn-body">' +
      L('M40 176 C20 150 70 128 120 146 C170 164 230 160 250 136 C270 112 240 92 214 100 C196 106 190 124 200 134', 34, INK) +
      L('M40 176 C20 150 70 128 120 146 C170 164 230 160 250 136 C270 112 240 92 214 100 C196 106 190 124 200 134', 27, '#3E8A4A') +
      L('M44 170 C34 152 74 138 118 152 C168 170 226 166 246 140', 7, '#B8D98A') +
      '<g class="sn-head">' + P('M200 134 C194 108 190 72 206 48 C216 32 240 28 254 40 C266 52 260 68 246 72 C232 76 224 70 220 84 C216 98 220 120 222 136 Z', '#3E8A4A') +
      E(234, 46, 7, 6, '#FACC15', true) + E(235, 46, 1.8, 4.6, '#111') +
      L('M226 36 L244 42', 3.6) +
      '<path class="sn-tongue" d="M258 60 L274 62 M274 62 l6 -5 M274 62 l6 5" stroke="#E11D48" stroke-width="3" stroke-linecap="round" fill="none"/></g></g>');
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

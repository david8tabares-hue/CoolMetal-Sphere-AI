/* =========================================================================
   RAZONA STEM — config.js
   Configuración central del juego. Todos los valores ajustables viven aquí
   para que el motor no tenga números "mágicos" repartidos por los archivos.
   Se carga como script clásico (sin ES Modules) para funcionar con file://.
   ========================================================================= */
(function (RS) {
  'use strict';

  var CONFIG = {
    version: '1.13.0',
    schemaVersion: 1,

    /* ---------- Tiempo ---------- */
    gameDurationMs: 15 * 60 * 1000,      // 15 minutos, temporizador global único
    introMaxMs: 20000,                    // introducción cinematográfica (máximo 20 s)
    timerWarnMs: 5 * 60 * 1000,           // < 5 min: naranja
    timerDangerMs: 2 * 60 * 1000,         // < 2 min: rojo
    timerFinalMs: 30 * 1000,              // últimos 30 s: advertencia discreta
    timerTickMs: 250,

    /* ---------- Desafíos ---------- */
    maxAttempts: 2,
    challengesPerCategory: 2,
    totalChallenges: 12,   // v1.13 STEAM: 6 categorías × 2

    /* ---------- Energía mágica (sección 24) ---------- */
    energy: {
      start: 100,
      max: 100,
      min: 0,
      correct: 5,
      wrong: -10,
      hint: -5,
      activeCrystal: 10,
      herbivicus: 20
    },

    /* ---------- Puntuación (sección 27) ---------- */
    scoring: {
      firstAttempt: 100,
      secondAttempt: 30,     // v1.4: 60→30 para que adivinar no dé rango (azar ≈ 325 pts)
      helpPenalty: 15,      // un único descuento por pregunta
      maxScore: 1200       // 12 desafíos × 100
    },

    /* ---------- Batalla final ---------- */
    voldemort: { hp: 100, damagePerCorrect: 50 },

    /* ---------- Recompensas: gemas de poder ----------
       Se ganan razonando bien y explorando; se gastan en poderes.
       Nunca suman puntos: la puntuación sigue dependiendo solo de los desafíos. */
    rewards: {
      startGems: 2,
      firstAttempt: 2,      // acierto al primer intento
      secondAttempt: 1,     // acierto al segundo intento
      streakBonus: 1,       // cada 3 aciertos seguidos
      activeCrystal: 2,
      orb: 1,               // gema recogida en una sala
      villain: 2,           // villano derrotado
      maxGems: 99
    },

    /* ---------- Poderes (se compran con gemas) ---------- */
    powers: [
      { id: 'potion', name: 'Poción revitalizante', icon: 'potion', cost: 2, key: '1',
        description: 'Recupera 25 puntos de energía mágica.', when: 'any' },
      { id: 'amulet', name: 'Amuleto protector', icon: 'shield', cost: 2, key: '2',
        description: 'Tu próximo error (o el próximo golpe de un villano) no te quita energía.', when: 'any' },
      { id: 'oracle', name: 'Ojo del oráculo', icon: 'eye', cost: 3, key: '3',
        description: 'Descarta una alternativa incorrecta del desafío abierto. Cuenta como ayuda (−15 puntos en esa pregunta).', when: 'challenge' },
      { id: 'skip', name: 'Giratiempo', icon: 'hourglass', cost: 5, key: '4', limit: 2,
        description: 'Salta el desafío abierto sin perder energía: no suma puntos y se muestra la explicación. Máximo 2 por partida; no se puede usar en el duelo final.', when: 'challenge' }
    ],

    /* ---------- Villanos y gemas de las salas (exploración) ---------- */
    villain: { hp: 2, touchDamage: -5, speed: 0.07, touchCooldownMs: 1600, spellCooldownMs: 550 },
    roomEntities: {
      library: { villains: [{ kind: 'dementor', x: 0.5, y: 0.5, range: 0.16 }], orbs: [{ x: 0.24, y: 0.75 }, { x: 0.72, y: 0.3 }, { x: 0.47, y: 0.06 }] },
      potions: { villains: [{ kind: 'deatheater', x: 0.52, y: 0.75, range: 0.14 }], orbs: [{ x: 0.2, y: 0.6 }, { x: 0.52, y: 0.95 }, { x: 0.78, y: 0.05 }] },
      forest: { villains: [{ kind: 'spider', x: 0.5, y: 0.45, range: 0.18 }, { kind: 'dementor', x: 0.6, y: 0.9, range: 0.1 }], orbs: [{ x: 0.22, y: 0.1 }, { x: 0.48, y: 0.9 }, { x: 0.76, y: 0.55 }] },
      room: { villains: [{ kind: 'deatheater', x: 0.5, y: 0.45, range: 0.16 }, { kind: 'dementor', x: 0.3, y: 0.85, range: 0.1 }], orbs: [{ x: 0.24, y: 0.55 }, { x: 0.5, y: 0.05 }, { x: 0.75, y: 0.3 }] },
      chamber: { villains: [{ kind: 'snake', x: 0.5, y: 0.12, range: 0.2 }, { kind: 'deatheater', x: 0.5, y: 0.88, range: 0.12 }], orbs: [{ x: 0.26, y: 0.75 }, { x: 0.48, y: 0.5 }, { x: 0.72, y: 0.15 }] }
    },

    /* ---------- Cursos (sección 03) ---------- */
    grades: [
      { id: 1, name: 'Primero BGU', short: '1.º BGU', difficulty: 'Básica-intermedia',
        competencies: 'Patrones, lógica, proporciones, geometría y ciencia aplicada.' },
      { id: 2, name: 'Segundo BGU', short: '2.º BGU', difficulty: 'Intermedia',
        competencies: 'Álgebra, probabilidad, física, algoritmos y análisis de variables.' },
      { id: 3, name: 'Tercero BGU', short: '3.º BGU', difficulty: 'Avanzada',
        competencies: 'Optimización, probabilidad condicionada, deducción formal, funciones y análisis integrado.' }
    ],

    /* ---------- Categorías STEM ---------- */
    categories: {
      mathematics: { label: 'Matemáticas', short: 'Mat.', color: '#FFD76A' },
      science:     { label: 'Ciencia',     short: 'Cien.', color: '#10B981' },
      engineering: { label: 'Ingeniería',  short: 'Ing.', color: '#8B5CF6' },
      technology:  { label: 'Tecnología',  short: 'Tec.', color: '#38BDF8' },
      arts:        { label: 'Artes',       short: 'Art.', color: '#F472B6' },
      final:       { label: 'Razonamiento integrado', short: 'Integ.', color: '#F5E6C8' }
    },
    categoryOrder: ['mathematics', 'science', 'engineering', 'technology', 'arts', 'final'],

    /* ---------- Cristales del Núcleo STEM ---------- */
    crystals: {
      mathematics: { name: 'Cristal de las Matemáticas', color: '#FFD76A', glow: '#D4AF37', colorName: 'dorado' },
      science:     { name: 'Cristal de la Ciencia',      color: '#10B981', glow: '#34D399', colorName: 'verde esmeralda' },
      engineering: { name: 'Cristal de la Ingeniería',   color: '#8B5CF6', glow: '#A78BFA', colorName: 'púrpura' },
      technology:  { name: 'Cristal de la Tecnología',   color: '#38BDF8', glow: '#7DD3FC', colorName: 'azul eléctrico' },
      arts:        { name: 'Cristal de las Artes',       color: '#F472B6', glow: '#F9A8D4', colorName: 'rosa' }
    },
    crystalOrder: ['mathematics', 'science', 'engineering', 'technology', 'arts'],

    /* ---------- Habitaciones (secciones 14 a 21) ---------- */
    rooms: [
      { id: 'great-hall', state: 'GREAT_HALL', name: 'Gran Comedor', category: null,
        guardian: 'dumbledore', guideTime: '30 s', mapPos: { x: 250, y: 470 } },
      { id: 'library', state: 'LIBRARY', name: 'Biblioteca Prohibida', category: 'mathematics',
        guardian: 'mcgonagall', guideTime: '2 min 30 s', mapPos: { x: 470, y: 250 } },
      { id: 'potions', state: 'POTIONS', name: 'Aula de Pociones', category: 'science',
        guardian: 'snape', guideTime: '2 min 30 s', mapPos: { x: 720, y: 420 } },
      { id: 'forest', state: 'FORBIDDEN_FOREST', name: 'Bosque Prohibido', category: 'engineering',
        guardian: 'hagrid', guideTime: '2 min 30 s', mapPos: { x: 930, y: 190 } },
      { id: 'room', state: 'ROOM_OF_REQUIREMENT', name: 'Sala de los Menesteres', category: 'technology',
        guardian: 'flitwick', guideTime: '2 min', mapPos: { x: 1060, y: 440 } },
      { id: 'gallery', state: 'ART_GALLERY', name: 'Galería de los Retratos', category: 'arts',
        guardian: 'luna', guideTime: '2 min', mapPos: { x: 1170, y: 200 } },
      { id: 'chamber', state: 'FINAL_BATTLE', name: 'Cámara de los Secretos', category: 'final',
        guardian: 'voldemort', guideTime: '3 min', mapPos: { x: 1330, y: 420 } }
    ],

    /* ---------- Rangos por puntuación (sección 27) ---------- */
    scoreRanks: [
      { min: 950, name: 'Leyenda de Hogwarts' },
      { min: 800, name: 'Maestro STEM' },
      { min: 600, name: 'Hechicero STEM' },
      { min: 400, name: 'Explorador del conocimiento' },
      { min: 0,   name: 'Aprendiz STEM' }
    ],

    /* ---------- Rangos de progresión (sección 26) ---------- */
    progressionRanks: [
      'Aprendiz STEM',              // 0 cristales activos
      'Estudiante de Hogwarts',     // 1
      'Hechicero del conocimiento', // 2
      'Maestro del razonamiento',   // 3
      'Guardián STEM'               // 4
    ],
    victoryRank: 'Gran Mago STEM',

    /* ---------- Límites y seguridad ---------- */
    aliasMaxLength: 24,
    aliasMinLength: 2,
    maxStoredResults: 100,
    importMaxBytes: 1024 * 1024,   // 1 MB
    importMaxRecords: 500,

    /* ---------- Almacenamiento ---------- */
    storageKeys: {
      prefs: 'razonaStem.v1.prefs',
      session: 'razonaStem.v1.session',
      results: 'razonaStem.v1.results',
      badges: 'razonaStem.v1.badges',
      favorite: 'razonaStem.v1.favoriteCharacter'
    },

    /* ---------- Preferencias por defecto (sección 45) ---------- */
    defaultPrefs: {
      playMode: 'auto',       // v1.6: auto (el personaje camina solo) | simple (desafíos seguidos) | adventure (exploración completa)
      masterVolume: 0.8,
      musicVolume: 0.5,
      sfxVolume: 0.8,
      musicOn: true,
      sfxOn: true,
      muted: false,
      quality: 'high',        // high | medium | low
      particles: 1,           // 0 | 0.5 | 1
      reducedMotion: false,
      highContrast: false,
      textSize: 'normal',     // normal | large | xlarge
      subtitles: true
    },

    /* ---------- Efectos ---------- */
    particleBudget: { high: 110, medium: 60, low: 24 },
    fpsFloor: 28   // si los FPS caen por debajo durante varios segundos se reducen los efectos
  };

  RS.CONFIG = CONFIG;

  /* Utilidades compartidas mínimas (sin dependencias). */
  RS.util = {
    clamp: function (v, min, max) { return Math.max(min, Math.min(max, v)); },
    /* Generador pseudoaleatorio con semilla (mulberry32): determinista para el arte. */
    seeded: function (seed) {
      var a = seed >>> 0;
      return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        var t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    shuffle: function (arr, rng) {
      var a = arr.slice();
      var r = rng || Math.random;
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(r() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    },
    uid: function () {
      return 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    },
    formatTime: function (ms) {
      var total = Math.max(0, Math.ceil(ms / 1000));
      var m = Math.floor(total / 60);
      var s = total % 60;
      return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    },
    formatDate: function (ts) {
      try {
        return new Date(ts).toLocaleString('es-EC', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
      } catch (e) { return new Date(ts).toISOString(); }
    },
    formatNumber: function (n) {
      // Formato español: coma decimal, punto de miles para enteros grandes.
      if (typeof n !== 'number' || !isFinite(n)) return String(n);
      var s = (Math.round(n * 100) / 100).toString();
      var parts = s.split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      return parts.join(',');
    },
    gradeById: function (id) {
      for (var i = 0; i < CONFIG.grades.length; i++) if (CONFIG.grades[i].id === id) return CONFIG.grades[i];
      return null;
    },
    roomById: function (id) {
      for (var i = 0; i < CONFIG.rooms.length; i++) if (CONFIG.rooms[i].id === id) return CONFIG.rooms[i];
      return null;
    },
    roomByCategory: function (cat) {
      for (var i = 0; i < CONFIG.rooms.length; i++) if (CONFIG.rooms[i].category === cat) return CONFIG.rooms[i];
      return null;
    },
    /* Creación segura de nodos DOM: el texto siempre se asigna con textContent. */
    h: function (tag, attrs, children) {
      var el = document.createElement(tag);
      if (attrs) {
        for (var k in attrs) {
          if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
          var v = attrs[k];
          if (v === null || v === undefined || v === false) continue;
          if (k === 'text') el.textContent = v;
          else if (k === 'className') el.className = v;
          else if (k === 'html') el.innerHTML = v; // SOLO para SVG estático generado por el propio juego
          else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2), v);
          else if (k === 'dataset') { for (var d in v) el.dataset[d] = v[d]; }
          else if (k === 'style' && typeof v === 'object') { for (var s in v) el.style.setProperty(s, v[s]); }
          else el.setAttribute(k, v === true ? '' : v);
        }
      }
      if (children !== undefined && children !== null) {
        if (!Array.isArray(children)) children = [children];
        children.forEach(function (c) {
          if (c === null || c === undefined || c === false) return;
          el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
        });
      }
      return el;
    },
    clear: function (el) { while (el && el.firstChild) el.removeChild(el.firstChild); return el; },
    prefersReducedMotion: function () {
      try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
    }
  };
})(window.RS = window.RS || {});

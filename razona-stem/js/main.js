/* =========================================================================
   RAZONA STEM — main.js
   Controlador de la interfaz. Escucha la máquina de estados (RS.State) y
   el motor (RS.Game) y construye cada pantalla: menú, registro, personajes,
   introducción, salas, HUD, mapa, libro de hechizos, batalla final,
   desenlaces, resultados y modo docente. No modifica el estado del juego
   directamente: siempre lo hace a través de RS.Game.
   ========================================================================= */
(function (RS) {
  'use strict';

  var C = RS.CONFIG, U = RS.util, h = U.h, G = RS.Game;
  function $(id) { return document.getElementById(id); }

  var prefs = null;
  var ui = {
    comp: null, compQuestion: null, busy: false, selectedGrade: null, selectedChar: null, charMode: 'game',
    alias: '', lastRecord: null, resumable: false, intro: null, endingTimers: [], tutorialDoor: false,
    lastRank: null, announced: {}, fromTeacher: false, weakenedShown: false, openerStack: [], tauntShown: {}
  };

  var SCREEN = {
    BOOT: 'screen-boot', MAIN_MENU: 'screen-menu', PLAYER_SETUP: 'screen-setup', CHARACTER_SELECTION: 'screen-characters',
    INTRO: 'screen-intro', GREAT_HALL: 'screen-game', LIBRARY: 'screen-game', POTIONS: 'screen-game', FORBIDDEN_FOREST: 'screen-game',
    ROOM_OF_REQUIREMENT: 'screen-game', ART_GALLERY: 'screen-game', FINAL_BATTLE: 'screen-game', ENDING: 'screen-ending', EXPIRED: 'screen-expired', DEFEATED: 'screen-defeat',
    RESULTS: 'screen-results'
  };
  var ROOM_SCENE = { GREAT_HALL: 'great-hall', LIBRARY: 'library', POTIONS: 'potions', FORBIDDEN_FOREST: 'forest', ROOM_OF_REQUIREMENT: 'room', ART_GALLERY: 'gallery', FINAL_BATTLE: 'chamber' };
  var AMBIENT = { menu: 'dust', 'great-hall': 'candles', library: 'dust', potions: 'bubbles', forest: 'fireflies', room: 'sparks', chamber: 'spores' };
  var GUARDIAN_LINES = {
    dumbledore: { ok: 'Espléndido. Así se piensa con claridad.', bad: 'Cada error puede mostrarte una nueva forma de comprender el problema.' },
    mcgonagall: { ok: 'Impecable. Así se razona.', bad: 'Revisa la relación entre los datos antes de decidir.' },
    snape: { ok: 'Correcto. La precisión tiene su recompensa.', bad: 'La precisión importa. Observa de nuevo las cantidades.' },
    hagrid: { ok: '¡Eso es! ¡Sabía que podías!', bad: 'Casi, casi. Mira otra vez cómo encajan las piezas.' },
    flitwick: { ok: '¡Espléndido! ¡La máquina obedece!', bad: 'Ejecuta el algoritmo paso a paso, con calma.' },
    luna: { ok: '¡Precioso! El arte también es razonamiento.', bad: 'Mira el cuadro otra vez: la proporción está ahí.' },
    voldemort: { ok: '¡Imposible…! ¿Cómo puede tu razonamiento atravesar mi magia?', bad: 'Tu razonamiento flaquea… y mi poder crece.' }
  };
  var SELF_TALK = {
    harry: 'Respira. Incluso bajo presión se puede pensar con orden.',
    hermione: 'Revisa qué relación existe entre los números antes de decidir.',
    ron: 'Como en el ajedrez: mira todo el tablero antes de mover.',
    luna: 'Quizá el patrón está escondido justo donde nadie mira.',
    neville: 'Paso a paso, como cuidar una planta. Inténtalo otra vez.',
    draco: 'Un error no decide la partida. Analiza de nuevo.'
  };
  /* Distribución de cada sala para la exploración (coordenadas del mundo:
     x = 0..1 de izquierda a derecha, y = 0..1 del primer plano al fondo). */
  var LAYOUTS = {
    'great-hall': { start: { x: 0.14, y: 0.18 }, guardian: { x: 0.84, y: 0.42 }, door: { x: 0.5, y: 1 } },
    library: { start: { x: 0.12, y: 0.3 }, guardian: { x: 0.86, y: 0.5 }, spots: [{ x: 0.36, y: 0.24 }, { x: 0.6, y: 0.78 }] },
    potions: { start: { x: 0.12, y: 0.22 }, guardian: { x: 0.86, y: 0.55 }, spots: [{ x: 0.3, y: 0.3 }, { x: 0.7, y: 0.18 }] },
    forest: { start: { x: 0.12, y: 0.4 }, guardian: { x: 0.85, y: 0.35 }, spots: [{ x: 0.35, y: 0.72 }, { x: 0.62, y: 0.64 }] },
    room: { start: { x: 0.12, y: 0.25 }, guardian: { x: 0.86, y: 0.5 }, spots: [{ x: 0.38, y: 0.2 }, { x: 0.62, y: 0.7 }] },
    gallery: { start: { x: 0.12, y: 0.3 }, guardian: { x: 0.86, y: 0.45 }, spots: [{ x: 0.36, y: 0.62 }, { x: 0.62, y: 0.26 }] },
    chamber: { start: { x: 0.12, y: 0.35 }, guardian: { x: 0.84, y: 0.55 }, spots: [{ x: 0.38, y: 0.3 }, { x: 0.6, y: 0.68 }] }
  };
  /* Lo que dice cada guardián si el estudiante se acerca a hablar. */
  var TALK = {
    dumbledore: 'Camina hasta la puerta sellada del fondo. Allí podrás usar tu libro de hechizos.',
    mcgonagall: 'Las runas brillantes guardan mis acertijos. Acércate y examínalas.',
    snape: 'Los calderos no se vigilan solos. Examine la runa que brilla.',
    hagrid: '¡Las runas del bosque te esperan! No te alejes del sendero.',
    flitwick: '¡Las máquinas responden en los círculos rúnicos! ¡Adelante!',
    luna: 'Los cuadros guardan números escondidos. Míralos con otros ojos.',
    voldemort: 'Acércate, si te atreves. Tu lógica no podrá salvarte.'
  };
  var COMPONENT_HELP = {
    lock: 'Cerradura numérica: escribe la combinación con tu teclado o con los botones de la cerradura y pulsa Confirmar (o Enter).',
    numeric: 'Entrada numérica: escribe un número. Puedes usar coma o punto decimal y añadir la unidad si quieres.',
    runes: 'Opción múltiple: elige la alternativa A, B, C o D con clic, toque, las flechas o los números 1–4, y confirma.',
    multi: 'Selección múltiple: marca todas las opciones necesarias (clic, toque o números 1–9) y confirma.',
    ordering: 'Ordenamiento: arrastra los bloques por el asa ⠿ o usa los botones ▲ ▼ hasta formar el algoritmo y confirma.',
    lab: 'Laboratorio virtual: ajusta la cantidad con el deslizador, los botones − y + o las flechas del teclado y confirma.',
    slider: 'Mecanismo: ajusta la fuerza con el deslizador o los botones − y + y confirma para probar el sistema.',
    balance: 'Balanza mágica: elige el peso que colocarás en el extremo de la palanca y confirma para liberarla.',
    circuit: 'Circuito mágico: enciende o apaga los interruptores (clic, toque o números 1–2) y confirma para probar la lámpara.',
    graph: 'Interpretación gráfica: mueve el marcador sobre la curva con el deslizador, las flechas o tocando la gráfica, y confirma.'
  };

  /* ======================================================================
     Utilidades de interfaz
     ====================================================================== */
  function announce(text) {
    var el = $('sr-live');
    el.textContent = '';
    setTimeout(function () { el.textContent = text; }, 30);
  }

  function toast(msg, type, extraNode) {
    var root = $('toast-root');
    while (root.children.length >= 3) root.removeChild(root.firstChild);
    var t = h('div', { className: 'toast toast-' + (type || 'info'), role: 'status' }, [extraNode || null, h('span', { text: msg })]);
    root.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, 4800);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 5400);
  }

  function confirmDialog(msg, okLabel, onOk) {
    var dlg = $('dlg-confirm');
    $('confirm-msg').textContent = msg;
    var ok = $('confirm-ok'), cancel = $('confirm-cancel');
    ok.textContent = okLabel || 'Aceptar';
    var fresh = ok.cloneNode(true); ok.parentNode.replaceChild(fresh, ok);
    fresh.addEventListener('click', function () { dlg.close(); if (onOk) onOk(); });
    cancel.onclick = function () { dlg.close(); };
    openDialogEl(dlg);
    cancel.focus();
  }

  function anchor(el, fallback) {
    if (el) { var r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0) return el; }
    return fallback || $('stage-center');
  }

  function iconFill(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (n) { n.innerHTML = RS.Art.icon(n.getAttribute('data-icon')); });
  }

  function gradeName(id) { var g = U.gradeById(id); return g ? g.name : ''; }

  /* ======================================================================
     Preferencias
     ====================================================================== */
  function applyPrefs() {
    var root = document.documentElement;
    root.classList.toggle('high-contrast', !!prefs.highContrast);
    root.dataset.textSize = prefs.textSize;
    if (['auto', 'simple', 'adventure'].indexOf(prefs.playMode) === -1) prefs.playMode = 'auto';
    root.classList.toggle('mode-simple', prefs.playMode !== 'adventure');
    root.classList.toggle('mode-auto', prefs.playMode === 'auto');
    if (RS.World && RS.World.autopilot) RS.World.autopilot(prefs.playMode === 'auto');
    root.classList.toggle('low-quality', prefs.quality === 'low');
    RS.FX.configure(prefs);
    RS.Audio.setPrefs(prefs);
    var on = !prefs.muted;
    [$('hud-sound')].forEach(function (b) {
      if (!b) return;
      b.innerHTML = RS.Art.icon(on ? 'soundOn' : 'soundOff');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? 'Sonido activado (pulsar para silenciar)' : 'Sonido silenciado (pulsar para activar)');
    });
    var is = $('intro-sound');
    if (is) { is.textContent = on ? 'Sonido: activado' : 'Sonido: silenciado'; is.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    syncSettingsForm();
  }
  function setPref(key, value) {
    prefs[key] = value;
    RS.Storage.savePrefs(prefs);
    applyPrefs();
    if (key === 'musicOn' || key === 'muted') updateMusic();
    // Cambio de modo durante la exploración: la sala se reanuda en el modo nuevo
    if (key === 'playMode' && G.session && !G.session.finishedAt && RS.State.isPlaying() && RS.State.get() !== 'INTRO' && !$('stage').dataset.panel) {
      closeAllDialogs(); renderRoom();
    }
  }
  function syncSettingsForm() {
    if (!$('set-master')) return;
    $('set-muted').checked = prefs.muted;
    $('set-master').value = prefs.masterVolume;
    $('set-music-on').checked = prefs.musicOn;
    $('set-music').value = prefs.musicVolume;
    $('set-sfx-on').checked = prefs.sfxOn;
    $('set-sfx').value = prefs.sfxVolume;
    $('set-quality').value = prefs.quality;
    $('set-particles').value = String(prefs.particles);
    $('set-motion').checked = prefs.reducedMotion;
    $('set-contrast').checked = prefs.highContrast;
    $('set-text').value = prefs.textSize;
    $('set-subtitles').checked = prefs.subtitles;
    $('set-playmode').value = prefs.playMode;
  }
  function bindSettings() {
    $('settings-form').addEventListener('submit', function (e) { e.preventDefault(); });
    var map = [
      ['set-muted', 'muted', 'check'], ['set-master', 'masterVolume', 'num'], ['set-music-on', 'musicOn', 'check'], ['set-music', 'musicVolume', 'num'],
      ['set-sfx-on', 'sfxOn', 'check'], ['set-sfx', 'sfxVolume', 'num'], ['set-quality', 'quality', 'str'], ['set-particles', 'particles', 'num'],
      ['set-motion', 'reducedMotion', 'check'], ['set-contrast', 'highContrast', 'check'], ['set-text', 'textSize', 'str'], ['set-subtitles', 'subtitles', 'check'], ['set-playmode', 'playMode', 'str']
    ];
    map.forEach(function (m) {
      var el = $(m[0]);
      el.addEventListener(m[2] === 'num' && el.type === 'range' ? 'input' : 'change', function () {
        var v = m[2] === 'check' ? el.checked : (m[2] === 'num' ? parseFloat(el.value) : el.value);
        setPref(m[1], v);
        if (m[1] === 'sfxVolume' || m[1] === 'sfxOn') RS.Audio.play('click');
      });
    });
    var fs = $('set-fullscreen');
    var supported = !!(document.documentElement.requestFullscreen);
    if (!supported) { fs.disabled = true; $('fullscreen-note').textContent = 'Este navegador no permite pantalla completa.'; }
    fs.addEventListener('click', function () {
      if (!supported) return;
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(function () { toast('No se pudo activar la pantalla completa.', 'error'); });
    });
    document.addEventListener('fullscreenchange', function () { fs.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'; });
    $('btn-exit-to-menu').addEventListener('click', function () {
      $('dlg-settings').close();
      exitToMenu();
    });
  }

  function updateMusic() {
    if (!RS.Audio.isReady()) return;
    var st = RS.State.get();
    if (st === 'FINAL_BATTLE') RS.Audio.music('epic');
    else if (/GREAT_HALL|LIBRARY|POTIONS|FOREST|ROOM_OF|GALLERY/.test(st)) RS.Audio.music('adventure');
    else if (st === 'ENDING' && G.session && G.session.outcome !== 'pending') RS.Audio.music('victory');
    else if (st === 'BOOT') RS.Audio.music(null);
    else RS.Audio.music('ambient');
  }

  /* ======================================================================
     Pantallas y escenarios
     ====================================================================== */
  var currentScene = null;
  function setScene(id) {
    if (id === currentScene) return;
    currentScene = id;
    var bg = $('scene-bg');
    bg.innerHTML = RS.Art.scene(id);
    bg.className = 'scene-bg scene-' + id;
    bg.style.removeProperty('--potion'); bg.style.removeProperty('--potion-light');
    if (id === 'potions') { bg.style.setProperty('--potion', '#52525B'); bg.style.setProperty('--potion-light', '#A1A1AA'); }
    RS.FX.setParallaxTarget(bg.querySelector('svg'));
    RS.FX.setAmbient(AMBIENT[id] || 'dust');
    RS.FX.lightning(id === 'menu' || id === 'forest' || id === 'chamber');
    document.body.dataset.scene = id;
  }

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(function (s) {
      var on = s.id === id;
      s.classList.toggle('is-active', on);
      s.hidden = !on;
    });
  }

  function focusFirst(container) {
    var el = container && container.querySelector('h2, [autofocus], button:not([disabled]), input, select');
    if (el) { if (/^H\d$/.test(el.tagName)) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: false }); }
  }

  /* v1.12 · corrección: la viñeta roja de poca energía solo existe durante una
     partida en curso; se recalcula en cada cambio de pantalla y al empezar. */
  function syncDanger() {
    var s = G.session;
    RS.FX.danger(!!s && !s.finishedAt && RS.State.isPlaying() && s.energy > 0 && s.energy <= 25);
  }
  RS.Events.on('game:start', function () { RS.FX.danger(false); $('app').classList.remove('fx-dying'); });

  RS.Events.on('state:change', function (e) {
    var st = e.to;
    syncDanger();
    closeAllDialogs();
    if (!ROOM_SCENE[st] && RS.World) { RS.World.enable(false); RS.World.clear(); }
    $('btn-exit-to-menu').hidden = !RS.State.isPlaying();
    if (ROOM_SCENE[st]) { enterGameState(st); updateMusic(); return; }
    showScreen(SCREEN[st]);
    switch (st) {
      case 'MAIN_MENU': setScene('menu'); renderMenu(); break;
      case 'PLAYER_SETUP': setScene('menu'); renderSetup(); break;
      case 'CHARACTER_SELECTION': setScene('menu'); renderCharacters(); break;
      case 'INTRO': playIntro(); break;
      case 'ENDING': break;
      case 'EXPIRED': setScene('menu'); break;
      case 'DEFEATED': renderDefeat(); break;
      case 'RESULTS': setScene('menu'); break;
    }
    updateMusic();
  });

  /* ======================================================================
     Menú principal
     ====================================================================== */
  /* v2.1: el elenco saluda en el menú */
  function renderMenuCast() {
    var cast = $('menu-cast'); if (!cast || cast.childNodes.length) return;
    RS.Characters.playable.forEach(function (c, i) {
      var f = RS.Characters.figure(c.id, { wandGlow: c.colors.secondary });
      var slot = h('div', { className: 'mc-slot' }, f);
      slot.style.setProperty('--i', String(i));
      cast.appendChild(slot);
    });
  }
  function renderMenu() {
    renderMenuCast();
    var btn = $('btn-continue'), info = $('continue-info');
    var res = RS.Storage.loadSession();
    ui.resumable = false;
    if (res.session && !res.session.finishedAt) {
      var s = res.session;
      var remaining = s.timerEnabled ? Math.max(0, s.endAt - (s.pausedAt || Date.now())) : null;
      if (remaining === 0) {
        G.restore(s); ui.lastRecord = G.finish('expired');
        btn.disabled = false; btn.textContent = 'Ver resultado de la última partida';
        info.textContent = 'Tu partida guardada había vencido y se finalizó correctamente.';
      } else {
        ui.resumable = true;
        btn.disabled = false; btn.textContent = 'Continuar partida';
        info.textContent = 'Partida guardada: ' + s.alias + ' · ' + gradeName(s.grade) + ' · ' + RS.Characters.get(s.characterId).name + ' · ' +
          C.rooms[s.roomIndex].name + (remaining !== null ? ' · quedan ' + U.formatTime(remaining) : ' · práctica sin tiempo');
      }
    } else if (res.session && res.session.finishedAt) {
      G.restore(res.session); ui.lastRecord = G.buildRecord();
      btn.disabled = false; btn.textContent = 'Ver resultado de la última partida';
      info.textContent = 'Tu última partida terminó. Puedes revisar sus resultados.';
    } else if (ui.lastRecord) {
      btn.disabled = false; btn.textContent = 'Ver resultado de la última partida'; info.textContent = '';
    } else {
      btn.disabled = true; btn.textContent = 'Continuar partida';
      info.textContent = res.corrupt ? 'Se encontró una partida guardada dañada y se descartó de forma segura.' : 'No hay ninguna partida guardada en este navegador.';
    }
    setTimeout(function () { var b = document.querySelector('#screen-menu .btn-primary'); if (b) b.focus(); }, 50);
  }

  function continueGame() {
    if (!ui.resumable) {
      if (ui.lastRecord) showResults(ui.lastRecord, false);
      return;
    }
    var res = RS.Storage.loadSession();
    if (!res.session) { toast('No se encontró la partida guardada.', 'error'); renderMenu(); return; }
    G.restore(res.session);
    if (G.isExpired()) { ui.lastRecord = G.finish('expired'); showResults(ui.lastRecord, false); toast('La partida guardada había vencido: se finalizó y se muestran sus resultados.', 'info'); return; }
    startTimer();
    var s = G.session;
    RS.State.go(s.introDone ? C.rooms[s.roomIndex].state : 'INTRO');
  }

  function exitToMenu() {
    RS.Timer.stop();
    RS.State.go('MAIN_MENU');
    toast('Partida guardada. El cronómetro sigue avanzando en tiempo real aunque estés en el menú.', 'info');
  }

  /* ======================================================================
     Registro (PLAYER_SETUP)
     ====================================================================== */
  function renderSetup() {
    var box = $('grade-options');
    if (!box.children.length) {
      C.grades.forEach(function (g) {
        var id = 'grade-' + g.id;
        var input = h('input', { type: 'radio', name: 'grade', id: id, value: String(g.id), className: 'grade-radio' });
        input.addEventListener('change', function () { ui.selectedGrade = g.id; $('grade-error').textContent = ''; });
        box.appendChild(h('div', { className: 'grade-card' }, [input, h('label', { 'for': id }, [
          h('span', { className: 'grade-name', text: g.name }), h('span', { className: 'grade-diff', text: 'Dificultad ' + g.difficulty.toLowerCase() }),
          h('span', { className: 'grade-comp', text: g.competencies })])]));
      });
    }
    $('alias').value = ui.alias || '';
    box.querySelectorAll('input').forEach(function (i) { i.checked = Number(i.value) === ui.selectedGrade; });
    $('alias-error').textContent = ''; $('grade-error').textContent = '';
    setTimeout(function () { $('alias').focus(); }, 50);
  }

  function validateAlias(raw) {
    var a = String(raw || '').replace(/\s+/g, ' ').trim();
    if (a.length < C.aliasMinLength) return { ok: false, msg: 'Escribe un nombre o alias de al menos ' + C.aliasMinLength + ' caracteres.' };
    if (a.length > C.aliasMaxLength) return { ok: false, msg: 'El alias puede tener como máximo ' + C.aliasMaxLength + ' caracteres.' };
    if (/@/.test(a) || /\d{7,}/.test(a.replace(/[\s.-]/g, ''))) return { ok: false, msg: 'Por privacidad, no escribas correos, números de teléfono ni de identificación. Usa un alias.' };
    var okChars;
    try { okChars = new RegExp('^[\\p{L}\\p{N} ._\'-]+$', 'u').test(a); } catch (e) { okChars = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ._'-]+$/.test(a); }
    if (!okChars) return { ok: false, msg: 'Usa solo letras, números, espacios y los signos . _ \' -' };
    return { ok: true, value: a };
  }

  function bindSetup() {
    $('setup-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = validateAlias($('alias').value);
      var ok = true;
      if (!v.ok) { $('alias-error').textContent = v.msg; ok = false; $('alias').focus(); }
      else $('alias-error').textContent = '';
      if (!ui.selectedGrade) { $('grade-error').textContent = 'Elige tu curso académico.'; if (ok) { var r = document.querySelector('.grade-radio'); if (r) r.focus(); } ok = false; }
      if (!ok) return;
      ui.alias = v.value;
      ui.charMode = 'game';
      if (auto()) {   // v1.8: sin pasos extra; personaje favorito (o Harry) y a jugar
        ui.selectedChar = ui.selectedChar || RS.Storage.loadFavorite() || 'harry';
        startNormalGame();
        return;
      }
      RS.State.go('CHARACTER_SELECTION');
    });
  }

  /* ======================================================================
     Selección de personaje y resumen previo
     ====================================================================== */
  function renderCharacters() {
    showScreen('screen-characters');
    var grid = $('character-grid');
    U.clear(grid);
    var browse = ui.charMode === 'browse';
    $('chars-eyebrow').textContent = browse ? 'Galería de personajes' : 'Paso 2 de 3';
    $('btn-chars-next').textContent = browse ? 'Guardar como favorito' : 'Continuar';
    if (!ui.selectedChar) ui.selectedChar = RS.Storage.loadFavorite() || 'harry';
    var btns = [];
    RS.Characters.playable.forEach(function (c, i) {
      var b = h('button', { type: 'button', className: 'char-card', role: 'radio', 'aria-checked': c.id === ui.selectedChar ? 'true' : 'false',
        tabindex: c.id === ui.selectedChar ? '0' : '-1', dataset: { id: c.id }, style: { '--c1': c.colors.primary, '--c2': c.colors.secondary } }, [
        RS.Characters.portrait(c.id, { ring: c.colors.secondary }),
        h('span', { className: 'char-name', text: c.name }), h('span', { className: 'char-house', text: c.house }),
        h('span', { className: 'char-ability' }, [h('span', { className: 'mini-glyph', html: RS.Art.spellIcon(c.ability.spell) }), c.ability.name])
      ]);
      b.addEventListener('click', function () { pick(c.id); });
      b.addEventListener('keydown', function (e) {
        var idx = btns.indexOf(b), n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (idx + 1) % btns.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (idx - 1 + btns.length) % btns.length;
        if (n !== null) { e.preventDefault(); btns[n].focus(); pick(btns[n].dataset.id); }
      });
      btns.push(b); grid.appendChild(b);
    });
    function pick(id) {
      ui.selectedChar = id;
      btns.forEach(function (b) { var on = b.dataset.id === id; b.setAttribute('aria-checked', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; b.classList.toggle('appear', on); });
      renderCharDetail(id);
      RS.Audio.play('hover');
    }
    renderCharDetail(ui.selectedChar);
    setTimeout(function () { var sel = grid.querySelector('[aria-checked="true"]'); if (sel) sel.focus(); }, 60);
  }

  function renderCharDetail(id) {
    var c = RS.Characters.get(id), d = $('character-detail');
    U.clear(d);
    var fig = RS.Characters.figure(id, { wandGlow: c.colors.secondary });
    fig.classList.add('detail-figure', 'appear');
    d.appendChild(fig);
    d.appendChild(h('div', { className: 'detail-text' }, [
      h('h3', { text: c.name }), h('p', { className: 'tag-line', text: 'Casa ' + c.house + ' · ' + c.personality.join(' · ') }),
      h('p', { text: c.description }),
      h('p', null, [h('strong', { text: 'Especialidad: ' }), c.specialty]),
      h('div', { className: 'ability-box', style: { '--c1': c.colors.primary } }, [
        h('span', { className: 'ability-glyph', html: RS.Art.spellIcon(c.ability.spell) }),
        h('div', null, [h('strong', { text: 'Habilidad especial: ' + c.ability.name }), h('p', { text: c.ability.description }), h('p', { className: 'field-note', text: c.ability.effectText + ' Una vez por partida.' })])
      ])
    ]));
  }

  function bindCharacters() {
    $('btn-chars-back').addEventListener('click', function () {
      if (ui.charMode === 'browse') RS.State.go('MAIN_MENU'); else RS.State.go('PLAYER_SETUP');
    });
    $('btn-chars-next').addEventListener('click', function () {
      if (ui.charMode === 'browse') {
        RS.Storage.saveFavorite(ui.selectedChar);
        toast(RS.Characters.get(ui.selectedChar).name + ' quedó como personaje preseleccionado.', 'ok');
        RS.State.go('MAIN_MENU');
        return;
      }
      renderBriefing();
    });
    $('btn-brief-back').addEventListener('click', function () { renderCharacters(); });
    $('btn-brief-start').addEventListener('click', startNormalGame);
  }

  function renderBriefing() {
    showScreen('screen-briefing');
    var c = RS.Characters.get(ui.selectedChar), g = U.gradeById(ui.selectedGrade);
    var box = $('briefing-content');
    U.clear(box);
    var rows = [
      ['Aprendiz', ui.alias], ['Nivel académico', g.name + ' — dificultad ' + g.difficulty.toLowerCase()], ['Personaje', c.name + ' (' + c.house + ')'],
      ['Habilidad especial', c.ability.name + ': ' + c.ability.description], ['Duración máxima', '15:00 minutos (un único cronómetro global)'],
      ['Número de desafíos', '10: 2 de matemáticas, 2 de ciencia, 2 de ingeniería, 2 de tecnología y 2 integradores finales'],
      ['Objetivo de la misión', 'Recuperar los cinco cristales del Núcleo STEAM y vencer a Voldemort en la Cámara de los Secretos con tu razonamiento.']
    ];
    var dl = h('dl', { className: 'brief-list' });
    rows.forEach(function (r) { dl.appendChild(h('div', null, [h('dt', { text: r[0] }), h('dd', { text: r[1] })])); });
    box.appendChild(h('div', { className: 'brief-grid' }, [RS.Characters.portrait(c.id, { ring: c.colors.secondary }), dl]));
    setTimeout(function () { $('btn-brief-start').focus(); }, 50);
  }

  function startNormalGame() {
    ui.lastRecord = null;
    G.start({ alias: ui.alias, grade: ui.selectedGrade, characterId: ui.selectedChar, mode: 'normal' });
    ui.lastRank = null; ui.announced = {}; ui.weakenedShown = false;
    startTimer(); // el cronómetro comienza solo al confirmar el inicio
    RS.Audio.play('spell');
    RS.State.go('INTRO');
  }

  function startPractice(opts) {
    var v = validateAlias(opts.alias);
    var alias = v.ok ? v.value : 'Práctica';
    ui.alias = alias; ui.selectedGrade = opts.grade; ui.selectedChar = opts.characterId;
    G.start({ alias: alias, grade: opts.grade, characterId: opts.characterId, mode: 'practice', timerEnabled: !!opts.timerEnabled });
    ui.lastRank = null; ui.announced = {}; ui.weakenedShown = false; ui.lastRecord = null;
    startTimer();
    RS.State.go('INTRO');
  }

  /* ======================================================================
     Temporizador
     ====================================================================== */
  /* El reloj se congela durante la introducción y los diálogos narrativos:
     los 15 minutos son solo para razonar. Al reanudar se desplaza la fecha
     de finalización exactamente lo que duró la pausa (también tras recargar). */
  function pauseClock() {
    var s = G.session;
    if (!s || !s.timerEnabled || s.pausedAt || s.finishedAt || G.isLocked()) return;
    s.pausedAt = Date.now();
    G.save();
    RS.Timer.stop();
    var el = $('hud-timer'); el.dataset.paused = 'true'; el.title = 'Reloj en pausa durante el diálogo';
  }
  RS.Clock = { pause: function () { pauseClock(); }, resume: function () { resumeClock(); } };
  function resumeClock() {
    var s = G.session;
    if (!s || !s.pausedAt) return;
    s.endAt += Math.max(0, Date.now() - s.pausedAt);
    s.pausedAt = null;
    G.save();
    var el = $('hud-timer'); delete el.dataset.paused; el.title = '';
    startTimer();
  }

  function startTimer() {
    var s = G.session;
    if (s.pausedAt) { // partida restaurada en pausa: se muestra el tiempo congelado
      var left = Math.max(0, s.endAt - s.pausedAt);
      onTick({ remaining: left, elapsed: 0, text: U.formatTime(left), state: RS.Timer.stateFor(left) });
      return;
    }
    RS.Timer.start({ endAt: s.timerEnabled ? s.endAt : null, startedAt: s.startedAt, onTick: onTick, onExpire: handleExpire });
  }
  function onTick(t) {
    var el = $('hud-timer');
    el.textContent = t.state === 'practice' ? 'Práctica ' + t.text : t.text;
    el.dataset.state = t.state;
    $('intro-timer').textContent = t.state === 'practice' ? 'sin límite' : t.text;
    if (t.state !== 'practice') {
      el.setAttribute('aria-label', 'Tiempo restante: ' + t.text);
      [[300000, 'Quedan 5 minutos.'], [120000, 'Quedan 2 minutos.'], [30000, 'Quedan 30 segundos.']].forEach(function (m) {
        if (t.remaining <= m[0] && t.remaining > m[0] - 2000 && !ui.announced[m[0]]) { ui.announced[m[0]] = true; if (RS.State.isPlaying()) announce(m[1]); }
      });
    }
  }
  function handleExpire() {
    var s = G.session;
    if (!s || s.finishedAt) return;
    if (!RS.State.isPlaying()) { G.finish('expired'); return; } // en el menú: se finaliza sin cambiar de pantalla
    if (ui.comp) ui.comp.setDisabled(true);
    var record = G.finish('expired'); // primero se bloquea la partida…
    if (ui.intro) { var it = ui.intro; ui.intro = null; it.skip(); } // …y luego se corta la intro
    ui.lastRecord = record;
    var list = $('expired-pending');
    U.clear(list);
    s.questionIds.forEach(function (id, i) {
      var p = s.progress[id];
      if (p.status === 'pending') list.appendChild(h('li', { text: 'Desafío ' + (i + 1) + ': ' + RS.QuestionBank.get(id).title }));
    });
    if (!list.children.length) list.appendChild(h('li', { text: 'Ninguno: respondiste todos los desafíos.' }));
    RS.State.go('EXPIRED');
    RS.Audio.play('weak');
    announce('El tiempo se ha agotado. Tus resultados se han guardado.');
    setTimeout(function () { focusFirst($('screen-expired')); }, 60);
  }

  /* ======================================================================
     Introducción cinematográfica (≤ 20 s, omitible)
     ====================================================================== */
  function playIntro() {
    setScene('menu');
    RS.FX.setAmbient(null);
    RS.FX.lightning(false);
    var stage = $('intro-stage');
    stage.className = 'cine-stage';
    stage.innerHTML = RS.Art.scene('intro');
    var vold = RS.Characters.figure('voldemort', { facing: 'left', wandGlow: '#22C55E' });
    vold.classList.add('i-voldemort');
    var dumb = RS.Characters.figure('dumbledore', { wandGlow: '#FFD76A' });
    dumb.classList.add('i-dumbledore');
    var logo = h('div', { className: 'i-logo', html: RS.Art.logo({ subtitle: true }) });
    stage.appendChild(vold); stage.appendChild(dumb); stage.appendChild(logo);
    var mission = $('intro-mission');
    U.clear(mission);
    mission.className = 'intro-mission';
    mission.appendChild(h('p', { className: 'eyebrow', text: 'Misión' }));
    mission.appendChild(h('p', { text: 'Recupera los cinco cristales del Núcleo STEAM y enfrenta a Voldemort en la Cámara de los Secretos. Tienes 15 minutos.' }));
    var sub = $('intro-subtitle');
    sub.textContent = '';
    function cls(n) { stage.classList.add('i-' + n); }
    function say(t) { sub.textContent = prefs.subtitles && !auto() ? t : ''; }
    var capEl = $('intro-caption');
    function cap(t) {   // v2.2: rótulos cinematográficos cortos (modo automático)
      if (!capEl) return;
      capEl.classList.remove('show'); void capEl.offsetWidth;
      capEl.textContent = t; if (t) capEl.classList.add('show');
    }
    if (capEl) cap('');
    var steps = [
      { at: 0, fn: function () { cls(1); say('Hogwarts, medianoche.'); cap('Medianoche en el castillo…'); } },
      { at: 1000, fn: function () { cls(2); } },
      { at: 2500, fn: function () { cls(3); } },
      { at: 3600, fn: function () { cls(4); RS.Audio.play('thunder'); } },
      { at: 4800, fn: function () { cls(5); cap('El Núcleo STEAM brilla'); say('El Núcleo STEAM protege el conocimiento del castillo.'); RS.Audio.play('crystal'); } },
      { at: 6500, fn: function () { cls(6); cap('¡Una maldición!'); say('Lord Voldemort lanza una poderosa maldición…'); RS.Audio.play('curse'); } },
      { at: 7900, fn: function () { cls(7); RS.Audio.play('shatter'); } },
      { at: 8700, fn: function () { cls(8); cap('¡5 cristales perdidos!'); say('…y los cinco cristales se dispersan por Hogwarts.'); RS.Audio.play('whoosh'); } },
      { at: 9700, fn: function () { cls(9); } },
      { at: 10600, fn: function () { cls(10); cap('Solo tu mente puede salvarlos'); say('Dumbledore: «Una poderosa maldición amenaza con destruir el conocimiento de Hogwarts. Los cinco cristales del Núcleo STEM han desaparecido.»'); } },
      { at: 13600, fn: function () { cls(11); mission.classList.add('show'); say('Dumbledore: «Ningún hechizo podrá recuperarlos sin inteligencia. Tu capacidad de razonar será tu mayor arma.»'); } },
      { at: 16300, fn: function () { say('Dumbledore: «Hogwarts necesita de ti.»'); } },
      { at: 17500, fn: function () { cls(12); cap('¡Tu misión empieza!'); mission.classList.remove('show'); RS.Audio.play('crystal'); } }
    ];
    pauseClock();
    ui.intro = RS.Cinematic.run(steps, C.introMaxMs, function () {
      ui.intro = null;
      resumeClock();
      if (RS.State.get() !== 'INTRO' || G.isLocked()) return;
      G.markIntroDone();
      RS.State.go('GREAT_HALL');
    });
    setTimeout(function () { $('intro-skip').focus(); }, 60);
  }

  /* ======================================================================
     Partida: HUD
     ====================================================================== */
  function setupHUD() {
    var s = G.session, c = RS.Characters.get(s.characterId);
    var p = $('hud-portrait'); U.clear(p); p.appendChild(RS.Characters.portrait(c.id, { ring: c.colors.secondary }));
    $('hud-alias').textContent = s.alias;
    $('hud-grade').textContent = (C.grades[s.grade - 1] ? C.grades[s.grade - 1].short : gradeName(s.grade)) + (s.mode === 'practice' ? ' · práctica' : '');
    $('hud-settings').innerHTML = RS.Art.icon('gear');
    var prog = $('hud-progress'); U.clear(prog);
    s.questionIds.forEach(function (id, i) {
      var q = RS.QuestionBank.get(id);
      prog.appendChild(h('li', { className: 'pdot cat-' + q.category, dataset: { i: String(i) } }, h('span', { className: 'sr-only' })));
    });
    var inv = $('hud-inventory'); U.clear(inv);
    C.crystalOrder.forEach(function (cat) {
      inv.appendChild(h('div', { className: 'inv-slot', role: 'listitem', id: 'inv-' + cat, dataset: { cat: cat } }));
    });
    updateHUD();
  }

  function updateHUD() {
    var s = G.session;
    if (!s) return;
    var e = s.energy;
    $('hud-energy-fill').style.width = e + '%';
    $('hud-energy-text').textContent = String(e);
    var meter = $('hud-energy');
    meter.setAttribute('aria-valuenow', String(e));
    meter.setAttribute('aria-valuetext', e + ' de 100 puntos de energía');
    meter.dataset.level = e <= 0 ? 'empty' : (e < 30 ? 'low' : (e < 60 ? 'mid' : 'high'));
    var t = RS.Scoring.totals(s);
    countUp($('hud-score'), t.score);
    $('hud-crystal-count').textContent = G.activeCrystals() + '/' + C.crystalOrder.length;
    // progreso
    var lis = $('hud-progress').children;
    for (var i = 0; i < lis.length; i++) {
      var q = RS.QuestionBank.get(s.questionIds[i]);
      var p = s.progress[q.id];
      lis[i].className = 'pdot cat-' + q.category + ' st-' + p.status + (i === s.currentIndex && s.roomIndex > 0 && p.status === 'pending' ? ' current' : '');
      lis[i].firstChild.textContent = 'Desafío ' + (i + 1) + ' (' + C.categories[q.category].label + '): ' + ({ pending: 'pendiente', correct: 'resuelto', failed: 'no resuelto' }[p.status]);
    }
    // inventario
    C.crystalOrder.forEach(function (cat) {
      var slot = $('inv-' + cat);
      if (!slot) return;
      var st = s.crystals[cat];
      slot.innerHTML = RS.Art.crystalIcon(C.crystals[cat].color, st);
      slot.className = 'inv-slot is-' + (st || 'none');
      slot.setAttribute('aria-label', C.crystals[cat].name + ': ' + (st === 'active' ? 'activo' : (st === 'inactive' ? 'inactivo' : 'por recuperar')));
      slot.title = slot.getAttribute('aria-label');
    });
    // rango de progresión
    var rank = RS.Scoring.progressionRank(G.activeCrystals(), s.outcome === 'victory');
    $('hud-rank').textContent = rank;
    if (ui.lastRank && ui.lastRank !== rank) {
      toast('Nuevo rango: ' + rank, 'rank');
      RS.FX.pulse($('hud-rank'));
    }
    ui.lastRank = rank;
    var player = $('stage-player');
    var keep = ['casting', 'face-left', 'walking', 'interact'].filter(function (c) { return player.classList.contains(c); });
    player.className = 'stage-actor stage-player rank-' + G.activeCrystals() + (s.energy === 0 ? ' weakened' : '') + (s.ability.armed || s.amulet ? ' shield-active' : '') +
      (keep.length ? ' ' + keep.join(' ') : '');
    $('hud-gems').textContent = String(s.gems || 0);
    $('hud-amulet').hidden = !s.amulet;
    var pb = $('btn-powers');
    if (pb) pb.classList.toggle('can-buy', C.powers.some(function (pw) { return G.powerStatus(pw.id).ok; }));
    updateFigureCrystals();
    updateAbilityButton();
    updateHintButton();
  }

  function updateFigureCrystals() {
    var s = G.session, g = $('stage-player').querySelector('.fig-crystals');
    if (!g) return;
    var m = '';
    C.crystalOrder.forEach(function (cat, i) {
      if (s.crystals[cat] !== 'active') return;
      m += '<g class="orbit orbit-' + i + '"><g transform="translate(' + (20 + i * 52) + ',150) scale(.38)">' + RS.Art.crystalShape(C.crystals[cat].color) + '</g></g>';
    });
    g.innerHTML = m;
  }

  function updateAbilityButton() {
    var s = G.session, c = RS.Characters.get(s.characterId), b = $('btn-ability');
    var st = G.abilityStatus();
    U.clear(b);
    b.appendChild(h('span', { className: 'tool-icon spell-tool', html: RS.Art.spellIcon(c.ability.spell) }));
    b.appendChild(h('span', { className: 'tool-label', text: c.ability.name }));
    b.appendChild(h('span', { className: 'tool-sub', text: s.ability.used ? (s.ability.armed ? 'activa' : 'usada') : '1 uso' }));
    b.appendChild(h('kbd', { text: 'K' }));
    b.setAttribute('aria-disabled', st.ok ? 'false' : 'true');
    b.setAttribute('aria-label', 'Habilidad especial ' + c.ability.name + '. ' + (st.ok ? c.ability.effectText : st.reason));
    b.title = st.ok ? c.ability.description : st.reason;
    b.classList.toggle('is-used', !!s.ability.used);
  }

  function updateHintButton() {
    var b = $('btn-hint'), q = G.currentQuestion(), s = G.session;
    var p = q ? s.progress[q.id] : null;
    var ok = !!(q && p && p.status === 'pending' && s.roomPhase === 'challenges' && !G.isLocked());
    b.setAttribute('aria-disabled', ok ? 'false' : 'true');
    var label = b.querySelector('.tool-label');
    label.textContent = p && p.hintShown ? 'Ver pista' : 'Pista';
    b.setAttribute('aria-label', ok ? (p.hintShown ? 'Ver de nuevo la pista' : 'Pedir pista: cuesta 5 de energía y descuenta 15 puntos en esta pregunta') : 'Pista disponible durante un desafío sin resolver');
  }

  RS.Events.on('energy:change', function (e) {
    if (!G.session) return;
    updateHUD();
    if (e.delta) RS.FX.floatText($('hud-energy'), (e.delta > 0 ? '+' : '') + e.delta + ' energía', e.delta > 0 ? 'gain' : 'loss');
    if (e.value > 0) { $('stage-player').classList.remove('weakened'); }
    if (e.delta) RS.FX.pulse($('hud-energy'), 'fx-hit');
    syncDanger();
    if (e.delta < 0 && e.reason === 'villain' && e.value > 0) { RS.FX.flash('#FF2D2D', 0.45); RS.FX.quake(1); RS.FX.burstAt($('stage-player'), ['#F87171', '#FFFFFF'], 30); }
    if (e.delta >= 20) { RS.FX.flash('#34D399', 0.35); RS.FX.shockwave($('stage-player'), '#34D399'); }
  });
  RS.Events.on('gems:change', function (e) {
    if (!G.session) return;
    updateHUD();
    if (e.delta > 0) {
      RS.FX.floatText($('hud-gems'), '+' + e.delta + (e.delta === 1 ? ' gema' : ' gemas'), 'gem');
      RS.FX.pulse($('hud-gems').parentNode);
      RS.Audio.play('sparkle');
    }
  });
  RS.Events.on('power:amulet-used', function () { toast('El amuleto protector absorbió el golpe.', 'ok'); });
  /* v1.9: el número del marcador sube contando, no salta */
  function countUp(el, to) {
    var from = Number(el.dataset.v || 0);
    el.dataset.v = String(to);
    if (from === to || RS.FX.isReduced()) { el.textContent = U.formatNumber(to); return; }
    var t0 = performance.now(), dur = 700;
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = U.formatNumber(Math.round(from + (to - from) * e));
      if (k < 1 && el.dataset.v === String(to)) requestAnimationFrame(step);
    })(t0);
  }

  /* v2.1: resalta números (con su unidad) dentro del enunciado, sin innerHTML */
  function highlightData(el) {
    var text = el.textContent, re = /(\d+(?:[.,]\d+)?(?:\s?(?:%|°|Hz|ml|cm|m²|m\/s²|m\/s|m|g\/ml|g|kg|N|J|W|V|A|Ω|s|h|min|mol|unidades|monedas)(?![A-Za-zÁÉÍÓÚáéíóúñÑ]))?)/g;
    var parts = text.split(re);
    if (parts.length < 2) return;
    el.textContent = '';
    parts.forEach(function (t, i) {
      if (!t) return;
      el.appendChild(i % 2 ? h('span', { className: 'num-hl', text: t }) : document.createTextNode(t));
    });
  }

  /* v1.14 · Minijuegos de respuesta (modo automático).
     Las mismas 4 opciones, presentadas como juego según lo que quepa:
     burbujas que flotan (respuestas cortas), blancos que se mueven
     (medianas) o cartas que se voltean (largas). En el duelo final,
     siempre blancos: el hechizo apunta a Voldemort. */
  function playStyle(q, index) {
    var longest = Math.max.apply(null, (q.options || []).map(function (o) { return String(o.text).length; }));
    if (q.category === 'final' && longest <= 26) return { kind: 'targets', tip: '🎯 ¡Apunta tu hechizo al blanco correcto!' };
    if (longest <= 12) return index % 2 ? { kind: 'bubbles', tip: '🫧 ¡Revienta la burbuja correcta!' } : { kind: 'targets', tip: '🎯 ¡Dale al blanco correcto!' };
    if (longest <= 26) return { kind: 'targets', tip: '🎯 ¡Dale al blanco correcto!' };
    return { kind: 'cards', tip: '🃏 ¡Elige la carta mágica correcta!' };
  }

  /* v1.11 · Enseñanza visual (modo automático): en lugar de párrafos,
     una idea clave (💡), una pista corta o la solución en pasos numerados
     que aparecen uno a uno. Solo lo esencial. */
  function steps(text) {
    return String(text || '').split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ0-9¿¡(])/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4);
  }
  function shortSteps(q) { return (RS.ShortSteps && RS.ShortSteps[q.id]) || steps(q.explanation).slice(0, 2); }
  function learnCard(kind, q) {
    var card = h('div', { className: 'learn learn-' + kind, 'aria-live': 'polite' });
    if (kind === 'ok') {
      card.appendChild(h('p', { className: 'learn-idea' }, [h('span', { className: 'li-ico', text: '💡' }), h('span', { text: q.concept.replace(/\.$/, '') })]));
    } else if (kind === 'hint') {
      card.appendChild(h('p', { className: 'learn-idea' }, [h('span', { className: 'li-ico', text: '🔎' }), h('span', { text: q.hint })]));
    } else {
      var ol = h('ol', { className: 'learn-steps' });
      shortSteps(q).forEach(function (t, i) {
        var li = h('li', null, [h('b', { text: String(i + 1) }), h('span', { text: t })]);
        li.style.animationDelay = (0.5 + i * 1.1) + 's';
        setTimeout(function () { if (li.isConnected) RS.Audio.play('pop'); }, 500 + i * 1100);
        ol.appendChild(li);
      });
      card.appendChild(ol);
    }
    return card;
  }
  function addLearn(kind, q) {
    if (!auto()) return;
    var fb = $('ch-feedback'); if (!fb) return;
    var old = fb.querySelector('.learn'); if (old) old.parentNode.removeChild(old);
    var card = learnCard(kind, q);
    var cont = fb.querySelector('.btn-continue');
    fb.insertBefore(card, fb.firstChild);
    fb.classList.add('has-learn');
    if (kind === 'fail') { var opt = document.querySelector('#stage-center .rune-option.is-solution, #stage-center .rune-option.is-right'); if (opt) RS.FX.shockwave(opt, '#34D399'); }
    setTimeout(function () { if (card.isConnected) card.scrollIntoView({ block: 'nearest', behavior: RS.FX.isReduced() ? 'auto' : 'smooth' }); }, 120);
    if (kind === 'fail') shortSteps(q).forEach(function (_, i) { setTimeout(function () { if (card.isConnected) card.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, 700 + i * 1100); });
    return card;
  }

  /* v1.10: un rayo mágico sale de la varita (o del borde) y golpea la respuesta elegida */
  function spellTo(target, done) {
    if (!target || RS.FX.isReduced()) { setTimeout(done, 150); return; }
    var wand = document.querySelector('#stage-player .wand-tip');
    var a = wand && wand.getBoundingClientRect().width ? wand.getBoundingClientRect() : { left: 40, top: window.innerHeight - 120, width: 0, height: 0 };
    var b = target.getBoundingClientRect();
    var x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + 44, y1 = b.top + b.height / 2;
    var bolt = h('div', { className: 'fx-bolt', 'aria-hidden': 'true' });
    bolt.style.left = x0 + 'px'; bolt.style.top = y0 + 'px';
    $('fx-layer').appendChild(bolt);
    castPose(); RS.Audio.play('zap');
    requestAnimationFrame(function () { requestAnimationFrame(function () { bolt.style.transform = 'translate(' + (x1 - x0) + 'px,' + (y1 - y0) + 'px) scale(1.4)'; }); });
    setTimeout(function () {
      if (bolt.parentNode) bolt.parentNode.removeChild(bolt);
      RS.FX.shockwave(target, '#C4B5FD');
      RS.Audio.play('impact');
      if (RS.Epic) RS.Epic.hitstop(90);
      react(target, 'fx-zap', 500);
      done();
    }, 380);
  }

  /* v1.10: fueguito de racha junto al nombre de la sala */
  function showStreak(n) {
    var chip = $('streak-chip');
    if (!chip) { chip = h('span', { id: 'streak-chip', className: 'streak-chip', 'aria-hidden': 'true' }); $('hud-room').appendChild(chip); }
    if (n >= 2) { chip.hidden = false; chip.innerHTML = '<span class="fl">🔥</span>x' + n; chip.style.animation = 'none'; void chip.offsetWidth; chip.style.animation = ''; }
    else chip.hidden = true;
  }

  /* v1.9: reacciones de los personajes */
  function react(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, ms || 1200);
  }

  /* v1.9: cartel animado con el nombre de la sala al entrar */
  function roomBanner(room) {
    var col = room.category && C.crystals[room.category] ? C.crystals[room.category].color : '#FFC93C';
    var sub = room.category ? (C.categories[room.category] || {}).label : 'Comienza la aventura';
    var n = h('div', { className: 'room-banner', 'aria-hidden': 'true' }, [
      h('span', { className: 'rb-gem', html: room.category && room.category !== 'final' ? RS.Art.crystalIcon(col, 'active') : '' }),
      h('span', { className: 'rb-title', text: room.name }),
      h('span', { className: 'rb-sub', text: sub })
    ]);
    n.style.setProperty('--rb', col);
    $('fx-layer').appendChild(n);
    setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 2600);
    RS.Audio.play('whoosh'); setTimeout(function () { RS.Audio.play('drum'); }, 450);
  }

  /* ---------- v1.4 · Efectos de impacto en los momentos clave ---------- */
  var PRAISE = ['¡CORRECTO!', '¡GENIAL!', '¡BRILLANTE!', '¡EXACTO!', '¡MAGISTRAL!'];
  RS.Events.on('answer:correct', function (e) {
    setTimeout(function () {
      var opt = document.querySelector('#stage-center .rune-option.is-right') || document.querySelector('#stage-center .challenge');
      var st = G.session ? G.session.streak : 0;
      var first = e.attempt <= 1;
      RS.FX.flash(first ? '#FFC93C' : '#34D399', first ? 0.5 : 0.35);
      if (opt) RS.FX.shockwave(opt, first ? '#FFC93C' : '#34D399');
      if (st >= 3 && st % 3 === 0) { RS.FX.stamp('¡RACHA x' + st + '!', 'combo', '+1 gema de bonificación'); RS.FX.confetti(90); }
      else RS.FX.stamp(first ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : '¡BIEN!', 'good', '+' + e.points + ' puntos');
      if (first) RS.FX.confetti(40);
      var sc = $('hud-score'); if (sc) RS.FX.pulse(sc, 'fx-bump');
      react($('stage-player'), 'cheer', 1300); react($('stage-guardian'), 'clap', 1300);
      showStreak(st);
      if (opt) RS.FX.flyTo(opt, $('hud-score'), first ? 8 : 4, '🪙');
      RS.FX.burstAt($('stage-player'), ['#FFC93C', '#FFFFFF', '#38BDF8'], 40);
    }, 40);
  });
  RS.Events.on('answer:wrong', function (e) {
    setTimeout(function () {
      var panel = document.querySelector('#stage-center .challenge');
      RS.FX.flash('#FF2D2D', e.final ? 0.6 : 0.45);
      RS.FX.quake(e.final ? 2 : 1);
      if (panel) RS.FX.pulse(panel, 'fx-wrong');
      var bad = document.querySelector('#stage-center .rune-option.is-wrong');
      if (bad) RS.FX.burstAt(bad, ['#F87171', '#1A1424'], 26);
      if (!G.session || G.session.finishedAt) return; // la derrota tiene su propio sello
      react($('stage-player'), 'sad', 1300); react($('stage-guardian'), 'nope', 1100);
      showStreak(0);
      RS.FX.stamp(e.final ? '¡OH, NO!' : '¡CASI!', 'bad', e.final ? 'Mira la explicación' : 'Te queda otro intento');
    }, 40);
  });
  RS.Events.on('crystal:obtain', function (e) {
    var col = (C.crystals[e.category] || {}).color || '#C4B5FD';
    setTimeout(function () {
      RS.FX.flash(col, 0.6);
      RS.FX.stamp(e.state === 'active' ? '¡CRISTAL!' : 'Cristal apagado', e.state === 'active' ? 'crystal' : 'bad', (C.crystals[e.category] || {}).name);
      if (e.state === 'active') { RS.FX.confetti(110, [col, '#FFFFFF', '#FFC93C']); RS.FX.shockwave($('hud-inventory'), col); RS.FX.quake(1); }
    }, 200);
  });
  RS.Events.on('villain:defeated', function () {
    RS.FX.stamp('¡K.O.!', 'ko', '+2 gemas');
    RS.FX.flash('#A3E635', 0.35);
    RS.FX.quake(1);
  });
  RS.Events.on('game:finish', function (e) {
    if (e.record && e.record.outcome === 'victory') setTimeout(function () { RS.FX.confetti(160); RS.FX.flash('#FFC93C', 0.6); }, 1200);
    else if (e.record && e.record.outcome === 'partial') setTimeout(function () { RS.FX.confetti(80); }, 1200);
  });

  /* v1.4: energía en cero = partida perdida, con secuencia dramática */
  RS.Events.on('energy:depleted', function () { handleDefeat(); });

  function handleDefeat() {
    var s = G.session;
    if (!s || s.finishedAt || ui.defeating || !RS.State.isPlaying()) return;
    ui.defeating = true;
    if (ui.comp) ui.comp.setDisabled(true);
    if (RS.World) RS.World.enable(false);
    var record = G.finish('defeated');   // se guarda el resultado de inmediato
    RS.Timer.stop();
    ui.lastRecord = record;
    var app = $('app'), pl = $('stage-player');
    RS.FX.danger(false);
    RS.Audio.play('curse');
    RS.FX.flash('#FF1A1A', 0.8);
    RS.FX.quake(3);
    app.classList.add('fx-dying');
    if (pl) { pl.classList.add('ko'); RS.FX.burstAt(pl, ['#7F1D1D', '#F87171', '#1A1424'], 60); }
    setTimeout(function () { RS.FX.stamp('¡K.O.!', 'bad', 'Energía agotada'); RS.Audio.play('shatter'); }, 450);
    setTimeout(function () {
      app.classList.remove('fx-dying');
      ui.defeating = false;
      if (pl) pl.classList.remove('ko');
      if (ui.intro) { var it = ui.intro; ui.intro = null; it.skip(); }
      RS.State.go('DEFEATED');
    }, 2300);
  }

  function renderDefeat() {
    setScene('menu');
    var record = ui.lastRecord, s = G.session;
    // título letra a letra
    var title = $('defeat-title'); U.clear(title);
    var li = 0;
    ['¡HAS', 'PERDIDO!'].forEach(function (word) {   // cada palabra no se parte al cambiar de línea
      var w = h('span', { className: 'dw', 'aria-hidden': 'true' });
      word.split('').forEach(function (ch) {
        var sp = h('span', { className: 'dl', text: ch });
        sp.style.animationDelay = (li * 0.07).toFixed(2) + 's, ' + (1 + li * 0.07).toFixed(2) + 's';
        li++;
        w.appendChild(sp);
      });
      title.appendChild(w);
    });
    // escena: Voldemort ríe, el personaje cae, los cristales se rompen
    var art = $('defeat-art'); U.clear(art);
    for (var k = 0; k < 4; k++) {
      var sm = h('span', { className: 'd-smoke' }); sm.style.left = (10 + k * 24) + '%'; sm.style.animationDelay = (k * 0.9) + 's'; art.appendChild(sm);
    }
    var vw = h('div', { className: 'd-villain' }, RS.Characters.figure('voldemort', { facing: 'left', wandGlow: '#22C55E' }));
    var pw = h('div', { className: 'd-player' }, RS.Characters.figure(record ? record.characterId : (s && s.characterId) || 'harry', { wandGlow: '#555' }));
    art.appendChild(vw); art.appendChild(pw);
    C.crystalOrder.forEach(function (cat, i) {
      var sh = h('div', { className: 'd-shard', html: RS.Art.crystalIcon(C.crystals[cat].color, 'inactive') });
      sh.style.left = (30 + i * 9) + '%'; sh.style.animationDelay = (0.6 + i * 0.18) + 's'; sh.style.setProperty('--r', (i % 2 ? -1 : 1) * (30 + i * 20) + 'deg');
      art.appendChild(sh);
    });
    // estadísticas con aparición escalonada
    var st = $('defeat-stats'); U.clear(st);
    if (record) {
      [[record.score, 'puntos'], [record.correct + '/' + C.totalChallenges, 'aciertos'], [record.activeCrystals + '/' + C.crystalOrder.length, 'cristales']].forEach(function (d, i) {
        var box = h('div', { className: 'ds' }, [h('b', { text: String(d[0]) }), h('span', { text: d[1] })]);
        box.style.animationDelay = (1.6 + i * 0.15) + 's';
        st.appendChild(box);
      });
    }
    RS.Audio.play('thunder');
    setTimeout(function () { RS.Audio.play('laugh'); }, 1800);
    setTimeout(function () { RS.FX.burstAt($('defeat-title'), ['#FF4D4D', '#FFC93C', '#1A1424'], 80); RS.FX.quake(2); }, 900);
    setTimeout(function () { var b = $('btn-defeat-retry'); if (b) b.focus(); }, 2300);
    announce('Has perdido: tu energía llegó a cero. Puedes pedir la revancha o ver tus resultados.');
  }

  function retryAfterDefeat() {
    var s = G.session;
    if (!s) { RS.State.go('MAIN_MENU'); return; }
    ui.alias = s.alias; ui.selectedGrade = s.grade; ui.selectedChar = s.characterId;
    if (s.mode === 'practice') startPractice({ alias: s.alias, grade: s.grade, characterId: s.characterId, timerEnabled: s.timerEnabled });
    else startNormalGame();
  }
  RS.Events.on('achievement:unlock', function (e) {
    var a = RS.Achievements.get(e.id);
    if (!a) return;
    var art = h('span', { className: 'toast-badge', html: RS.Achievements.badgeMarkup(e.id, false) });
    setTimeout(function () { RS.Audio.play('achievement'); toast('Insignia desbloqueada: ' + a.name + ' — ' + a.desc, 'achievement', art); }, 900);
  });
  RS.Events.on('ability:shield-used', function () {
    $('stage-player').classList.remove('shield-active');
    RS.Audio.play('shield');
    toast('Tu protección absorbió la penalización de energía de este error.', 'ok');
  });
  RS.Events.on('fx:auto-reduced', function () {
    // equipo lento: además de reducir partículas, se apagan los haces de luz, el grano y los desenfoques
    document.documentElement.classList.add('perf-low');
    toast('Se redujeron los efectos visuales para mantener la fluidez en este equipo.', 'info');
  });

  /* ======================================================================
     Partida: escenarios y flujo de salas
     ====================================================================== */
  function enterGameState(st) {
    showScreen('screen-game');
    var s = G.session;
    if (!s) { RS.State.go('MAIN_MENU'); return; }
    var sceneId = ROOM_SCENE[st];
    currentScene = null;
    setScene(sceneId);
    setupHUD();
    var room = C.rooms[s.roomIndex];
    $('hud-room').textContent = room.name;
    // actores
    var c = RS.Characters.get(s.characterId);
    var pl = $('stage-player'); U.clear(pl);
    var fig = RS.Characters.figure(c.id, { wandGlow: c.colors.secondary });
    fig.classList.add('appear');
    pl.appendChild(fig);
    var gd = $('stage-guardian'); U.clear(gd);
    var gfig = RS.Characters.figure(room.guardian, { facing: 'left' });
    gfig.classList.add('appear');
    gd.appendChild(gfig);
    gd.dataset.guardian = room.guardian;
    setupWorld(room);
    // la presencia de Voldemort se intensifica progresivamente
    $('screen-game').dataset.threat = String(s.roomIndex);
    $('enemy-bar').hidden = room.id !== 'chamber';
    if (room.id === 'chamber') updateEnemyBar();
    // reacciones visuales ya ganadas en esta sala (tras recargar)
    replayRoomReactions();
    updateHUD();
    if (ui.lastBannerRoom !== s.roomIndex + ':' + s.id) { ui.lastBannerRoom = s.roomIndex + ':' + s.id; roomBanner(room); }
    renderRoom();
  }

  function replayRoomReactions() {
    var s = G.session, room = C.rooms[s.roomIndex];
    var root = $('scene-bg');
    var k = 0;
    G.roomQuestionIndexes(s.roomIndex).forEach(function (qi) {
      var p = s.progress[s.questionIds[qi]];
      if (p.status === 'correct') { applyCorrectScene(room.id, k, true); k++; }
    });
    if (room.id === 'great-hall' && s.tutorialDone) root.classList.add('door-open');
  }

  function renderRoom() {
    var s = G.session, room = C.rooms[s.roomIndex];
    closePanel();
    ui.comp = null;
    if (room.id === 'great-hall') {
      if (s.tutorialDone) { if (simple()) goNextRoom(false); else exploreHall(); }
      else runGreatHall();
      return;
    }
    if (s.roomPhase === 'intro') {
      var lines = RS.Scenes.scripts[room.id].intro.slice();
      var start = function () { G.setRoomPhase('challenges'); nextStep(); };
      if (room.id === 'chamber') showCrystalsBeforeBattle(function () { showDialogue(lines, start); });
      else showDialogue(lines, start);
      return;
    }
    if (s.roomPhase === 'challenges') {
      var idx = G.roomQuestionIndexes(s.roomIndex);
      if (s.currentIndex > idx[1]) { finishRoom(); return; }
      // Un desafío ya empezado (intentos, pistas o resuelto) se reabre directamente tras recargar.
      var cq = G.currentQuestion(), cp = cq ? s.progress[cq.id] : null;
      if (cp && (cp.status !== 'pending' || cp.attempts > 0 || cp.hintShown || cp.extraShown)) presentChallenge();
      else nextStep();
      return;
    }
    // fase completa
    if (room.id === 'chamber') { goEnding(); return; }
    showRoomComplete();
  }

  /* ---------- Paneles sobre el escenario ----------
     Mientras hay un panel (diálogo, desafío, tarjeta) el personaje no se mueve. */
  function openPanel(kind) {
    var center = $('stage-center');
    U.clear(center);
    $('stage').dataset.panel = kind || 'card';
    if (RS.World) RS.World.enable(false);
    return center;
  }
  function closePanel() {
    U.clear($('stage-center'));
    delete $('stage').dataset.panel;
  }

  /* ---------- Exploración ---------- */
  function setupWorld(room) {
    var L = LAYOUTS[room.id] || LAYOUTS.library;
    var s = G.session, guardian = RS.Characters.get(room.guardian);
    var hs = [];
    hs.push({ id: 'npc', kind: 'npc', x: L.guardian.x, y: L.guardian.y, label: (room.id === 'chamber' ? 'Enfrentar a ' : 'Hablar con ') + guardian.name.split(' ').slice(-1)[0],
      verb: room.id === 'chamber' ? 'escuchar' : 'hablar', standSide: -1, standOffset: 0.13, scale: 1.15,
      onUse: function () { RS.World.say($('stage-guardian'), TALK[room.guardian] || ''); RS.Audio.play('hover'); } });
    if (room.id === 'great-hall') {
      hs.push({ id: 'door', kind: 'door', x: L.door.x, y: L.door.y, standY: 0.86, standOffset: 0, label: 'Puerta sellada', verb: 'lanzar Alohomora', state: 'locked',
        icon: '<svg viewBox="-24 -24 48 48"><circle r="20" fill="none" stroke="#C4B5FD" stroke-width="3"/><path d="M-6 6 L6 -6 M-2 -8 L8 -8 L8 2" stroke="#FFD76A" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
        onLocked: function () { toast('Escucha primero a Dumbledore.', 'info'); }, onUse: useDoor });
    } else {
      var idx = G.roomQuestionIndexes(s.roomIndex);
      var color = room.category && C.crystals[room.category] ? C.crystals[room.category].color : '#FFD76A';
      idx.forEach(function (qi, k) {
        hs.push({ id: 'c' + k, kind: room.id === 'chamber' ? 'duel' : 'rune', x: L.spots[k].x, y: L.spots[k].y, state: 'locked',
          label: '', verb: room.id === 'chamber' ? 'iniciar el duelo' : 'examinar', qi: qi,
          icon: '<svg viewBox="-22 -36 44 70">' + RS.Art.crystalShape(color) + '</svg>',
          onLocked: function () { RS.World.say($('stage-guardian'), 'Primero resuelve el desafío anterior.', 2600); },
          onDone: function () { toast('Ya completaste este desafío. Busca la runa que brilla.', 'info'); },
          onUse: function () { RS.Audio.play('sparkle'); presentChallenge(); } });
      });
    }
    RS.World.setup({ start: L.start, guardian: L.guardian, hotspots: hs });
    setupEntities(room);
  }

  /* Villanos y gemas de la sala (exploración). Los derrotados y recogidos se guardan. */
  function setupEntities(room) {
    var E = C.roomEntities[room.id];
    if (!E || simple()) { RS.World.setEntities({ villains: [], orbs: [] }); return; }
    var st = G.roomState(room.id);
    var villains = [], orbs = [];
    E.villains.forEach(function (v, i) { if (st.villains.indexOf(i) === -1) villains.push({ id: i, kind: v.kind, x: v.x, y: v.y, range: v.range }); });
    E.orbs.forEach(function (o, i) { if (st.orbs.indexOf(i) === -1) orbs.push({ id: i, x: o.x, y: o.y }); });
    RS.World.setEntities({
      villains: villains, orbs: orbs,
      onOrb: function (o) {
        var r = G.collectOrb(room.id, o.id);
        if (r.ok) announce('Gema de poder recogida.');
      },
      onTouch: function (v) {
        var r = G.villainTouch();
        if (!r.ok) return;
        RS.Audio.play(r.shielded ? 'shield' : 'error');
        RS.FX.shake($('stage'));
        if (!r.shielded) announce('Un ' + RS.Villains.get(v.kind).name + ' te alcanzó: pierdes energía. Lanza Desmaius con la tecla F.');
        updateHUD();
      },
      onCast: function () { RS.Audio.play('spell'); },
      onHit: function (v) {
        RS.Audio.play('attack');
        RS.FX.burstAt(anchor(v.el), '#F87171', 18);
      },
      onDefeat: function (v) {
        var r = G.defeatVillain(room.id, v.id);
        var name = RS.Villains.get(v.kind).name;
        RS.FX.burstAt(anchor(v.el), '#FFD76A', 34);
        RS.Audio.play('shatter');
        if (r.ok) toast('¡Derrotaste a: ' + name + '! +' + C.rewards.villain + ' gemas de poder.', 'ok');
      }
    });
    // el primer villano se presenta con un aviso
    if (villains.length && !ui.tauntShown[room.id]) {
      ui.tauntShown[room.id] = true;
      setTimeout(function () {
        var el = document.querySelector('.villain');
        if (el && RS.World.isEnabled()) RS.World.say(el, RS.Villains.get(villains[0].kind).taunt + ' (F o toca al villano para lanzar Desmaius)', 3800);
      }, 900);
    }
  }

  /* Activa la exploración de la sala con el siguiente desafío disponible. */
  function explore() {
    var s = G.session, room = C.rooms[s.roomIndex];
    closePanel();
    ui.comp = null; ui.compQuestion = null;
    var idx = G.roomQuestionIndexes(s.roomIndex), active = null;
    idx.forEach(function (qi, k) {
      var q = G.question(qi), p = s.progress[q.id];
      var stt = p.status !== 'pending' ? 'done' : (qi === s.currentIndex ? 'active' : 'locked');
      var name = room.id === 'chamber' ? 'Duelo ' + (k + 1) : 'Desafío ' + (qi + 1) + ' · ' + C.categories[q.category].label;
      var hsp = RS.World.hotspot('c' + k, { state: stt, label: name + (stt === 'done' ? (p.status === 'correct' ? ' ✓' : ' · revisado') : '') });
      if (stt === 'active') active = hsp;
    });
    RS.World.objective(active ? (room.id === 'chamber' ? 'Entra en el círculo de duelo y enfrenta a Voldemort' : 'Camina hasta la runa brillante: ' + active.label) : null);
    RS.World.enable(true);
    updateHUD();
    if (active && active.el) setTimeout(function () { if (RS.World.isEnabled()) active.el.focus({ preventScroll: true }); }, 80);
  }

  /* Gran Comedor: caminar hasta la puerta. */
  function exploreHall() {
    var s = G.session;
    closePanel();
    if (s.tutorialDone) {
      $('scene-bg').classList.add('door-open');
      RS.World.hotspot('door', { state: 'open', label: 'Salida · Mapa de Hogwarts', verb: 'abrir el mapa' });
      RS.World.objective('Cruza la puerta abierta o pulsa M para abrir el mapa');
    } else {
      RS.World.hotspot('door', { state: 'active', label: 'Puerta sellada', verb: 'lanzar Alohomora' });
      RS.World.objective('Camina hasta la puerta sellada del fondo del Gran Comedor');
    }
    RS.World.enable(true);
    var d = RS.World.hotspot('door');
    if (d && d.el) setTimeout(function () { if (RS.World.isEnabled()) d.el.focus({ preventScroll: true }); }, 80);
  }

  function useDoor() {
    if (G.session.tutorialDone) { openMap(true); return; }
    ui.tutorialDoor = true;
    RS.World.say($('stage-player'), '¡La puerta está sellada! Abriré mi libro de hechizos.', 2400);
    RS.FX.pulse($('btn-spellbook'), 'fx-highlight');
    setTimeout(function () { openDialog('spellbook'); }, 350);
  }

  /* ---------- Diálogos ---------- */
  /* v1.9: el texto aparece letra a letra (lectores de pantalla reciben el texto completo) */
  function typewriter(el) {
    if (!el || RS.FX.isReduced()) return;
    var full = el.textContent;
    el.setAttribute('aria-label', full);
    var span = h('span', { 'aria-hidden': 'true' }); el.textContent = ''; el.appendChild(span);
    var i = 0;
    var iv = setInterval(function () {
      i += 2; span.textContent = full.slice(0, i);
      if (i >= full.length || !el.isConnected) { clearInterval(iv); span.textContent = full; }
    }, 22);
  }

  /* v1.10: en automático, solo la primera frase de las dos primeras líneas */
  function firstSentence(t) { var m = String(t).match(/^.*?[.!?…»](\s|$)/); return m ? m[0].trim() : String(t); }
  function showDialogue(lines, onDone, onShow) {
    if (RS.Cameos && RS.Cameos.busy()) { RS.Cameos.after(function () { showDialogue(lines, onDone, onShow); }); return; }
    // v1.11: en automático no hay diálogos de relleno; el cartel de la sala da el contexto
    if (auto()) { closePanel(); setTimeout(onDone, 350); return; }
    var center = $('stage-center');
    var i = 0;
    pauseClock();
    function render() {
      openPanel('dialogue');
      var line = lines[i];
      var who = RS.Characters.get(line.who);
      var btn = h('button', { type: 'button', className: 'btn-magic btn-primary', text: i < lines.length - 1 ? 'Continuar' : 'Continuar' });
      var box = h('article', { className: 'dialogue panel-ornate appear', 'aria-live': 'polite' }, [
        h('div', { className: 'dlg-portrait' }, RS.Characters.portrait(line.who)),
        h('div', { className: 'dlg-body' }, [h('p', { className: 'dlg-name', text: who ? who.name : '' }), h('p', { className: 'dlg-text', text: '«' + line.text + '»' }), btn])
      ]);
      typewriter(box.querySelector('.dlg-text'));
      var speaker = line.who === G.session.characterId ? $('stage-player') : $('stage-guardian');
      react(speaker, 'talking', Math.min(4000, 900 + line.text.length * 30));
      btn.addEventListener('click', function () {
        RS.Audio.play('click');
        i++;
        if (i < lines.length) render(); else { resumeClock(); onDone(); }
      });
      center.appendChild(box);
      if (onShow) onShow(i, box);
      setTimeout(function () { btn.focus(); }, 40);
      autoAdvance(btn, readSecs(line.text));
    }
    render();
  }

  /* ---------- Gran Comedor: entrega de objetos y tutorial Alohomora ---------- */
  /* v1.5 · Modo sencillo: sin caminar, villanos, gemas ni mapa.
     Los desafíos aparecen uno tras otro y se viaja solo a la siguiente sala. */
  function simple() { return prefs.playMode !== 'adventure'; }
  function auto() { return prefs.playMode === 'auto'; }

  function runGreatHall() {
    var lines = RS.Scenes.scripts['great-hall'].intro;
    if (simple()) { showDialogue(lines, simpleCard); return; }
    showDialogue(lines, controlsCard, function (i) { if (i === 1) giveItems(); });
  }

  function simpleCard() {
    if (RS.Cameos && RS.Cameos.busy()) { RS.Cameos.after(simpleCard); return; }
    var center = openPanel('card');
    var ok = h('button', { type: 'button', className: 'btn-magic btn-primary', text: '¡Vamos!' });
    center.appendChild(h('article', { className: 'tutorial simple-card panel-ornate appear', 'aria-labelledby': 'tut-h' }, [
      h('h2', { id: 'tut-h', text: '¡A jugar!' }),
      h('ol', { className: 'simple-steps tiles' }, [
        h('li', null, [h('span', { className: 'ss-ico', text: '👆' }), h('span', { text: 'Toca la respuesta' })]),
        h('li', null, [h('span', { className: 'ss-ico', text: '✌️' }), h('span', { text: '2 intentos' })]),
        h('li', null, [h('span', { className: 'ss-ico', text: '❤️' }), h('span', { text: 'Cuida tu energía' })]),
        h('li', null, [h('span', { className: 'ss-ico', text: '💎' }), h('span', { text: 'Gana 5 cristales' })])
      ]),
      ok
    ]));
    function openDoor() {
      G.markTutorialDone();
      var door = $('scene-door');
      castPose();
      RS.Spells.cast('alohomora', { from: anchor($('stage-player').querySelector('.wand-tip')), to: anchor(door), onHit: function () {
        $('scene-bg').classList.add('door-open'); RS.Audio.play('door');
      } });
      setTimeout(function () { goNextRoom(false); }, 1300);
    }
    ok.addEventListener('click', function () {
      ok.disabled = true;
      if (auto()) {
        closePanel();
        RS.World.enable(true);
        RS.World.say($('stage-player'), '¡Voy a abrir la puerta!', 1800);
        var L = LAYOUTS['great-hall'];
        RS.World.walkTo(L.door.x, 0.86, function () { RS.World.face(1); openDoor(); });
      } else openDoor();
    });
    setTimeout(function () { ok.focus(); }, 40);
    autoAdvance(ok, 5);
  }

  /* Sigue a la siguiente sala (modo sencillo/automático) o abre el mapa (modo aventura).
     En modo automático el personaje camina primero hacia el fondo de la sala. */
  function goNextRoom(walk) {
    if (!simple()) { openMap(true); return; }
    var go = function () { travelTo(G.session.roomIndex + 1); };
    if (walk && auto() && !RS.FX.isReduced()) {
      closePanel();
      RS.World.enable(true);
      RS.World.say($('stage-player'), '¡A la siguiente sala!', 1600);
      RS.World.walkTo(0.5, 1, go);
      return;
    }
    go();
  }

  /* Siguiente paso dentro de la sala:
     automático → el personaje camina solo hasta la runa y abre el desafío;
     sencillo → el desafío se abre directamente; aventura → exploración libre. */
  function nextStep() {
    if (auto()) { autoWalkToChallenge(); return; }
    if (simple()) presentChallenge(); else explore();
  }

  function autoWalkToChallenge() {
    if (RS.Cameos && RS.Cameos.busy()) { RS.Cameos.after(autoWalkToChallenge); return; }
    var s = G.session;
    explore();
    RS.World.objective(null);
    var k = G.roomQuestionIndexes(s.roomIndex).indexOf(s.currentIndex);
    if (k < 0) { presentChallenge(); return; }
    setTimeout(function () {
      if (!RS.World.isEnabled() || G.isLocked()) return;
      RS.World.approach('c' + k);
    }, 450);
  }

  /* Avance automático: el botón se pulsa solo tras una cuenta atrás visible.
     «Esperar» la detiene para leer con calma. No avanza con una ventana abierta. */
  /* v1.8 · Modo automático SIN botones: el botón se oculta y en su lugar
     aparece una barra de tiempo; al llenarse, el juego sigue solo.
     Tocar el panel adelanta el paso (no hace falta buscar ningún botón). */
  function autoAdvance(btn, secs) {
    if (!auto() || !btn) return;
    if (RS.FX.isReduced()) secs = Math.round(secs * 1.5);
    btn.classList.add('auto-hidden');
    btn.setAttribute('tabindex', '-1');
    var bar = h('div', { className: 'auto-bar', 'aria-hidden': 'true' });
    bar.style.setProperty('--auto-dur', secs + 's');
    if (btn.parentNode) btn.parentNode.insertBefore(bar, btn.nextSibling);
    var timer = null, done = false;
    function go() {
      if (done || !btn.isConnected || btn.disabled) return;
      done = true; clearTimeout(timer);
      if (panel) panel.removeEventListener('click', onTap);
      btn.click();
    }
    function fire() {
      if (document.querySelector('dialog[open]')) { timer = setTimeout(fire, 700); return; }
      go();
    }
    var panel = btn.closest('.ch-feedback, article');
    function onTap(e) { if (e.target.closest('a, input, select, .rune-option, details, summary')) return; go(); }
    if (panel) panel.addEventListener('click', onTap);
    timer = setTimeout(fire, secs * 1000);
  }
  function readSecs(text, base) { return Math.min(6, (base || 1.6) + String(text || '').length * 0.04); }

  function giveItems() {
    var seq = [
      [$('stage-player'), 'Una varita'], [$('btn-spellbook'), 'Un libro de hechizos'], [$('btn-map'), 'Un mapa de Hogwarts'],
      [$('hud-energy'), 'Una barra de energía mágica'], [$('hud-inventory'), 'Un inventario para cinco cristales']
    ];
    seq.forEach(function (it, k) {
      setTimeout(function () {
        RS.FX.pulse(it[0], 'fx-highlight');
        RS.FX.floatText(anchor(it[0]), it[1], 'item');
        RS.FX.burstAt(anchor(it[0]), '#FFD76A', 18);
        RS.Audio.play('hover');
      }, 300 + k * 650);
    });
  }

  function controlsCard() {
    var center = openPanel('card');
    var ok = h('button', { type: 'button', className: 'btn-magic btn-primary', text: 'Entendido' });
    center.appendChild(h('article', { className: 'tutorial panel-ornate appear', 'aria-labelledby': 'tut-h' }, [
      h('p', { className: 'eyebrow', text: 'Tutorial breve' }),
      h('h2', { id: 'tut-h', text: 'Tus controles' }),
      h('ul', { className: 'tut-list' }, [
        h('li', { text: 'Camina con las flechas o WASD, tocando el suelo o con el joystick (en tabletas y teléfonos). Acércate a las runas brillantes y pulsa E o tócalas.' }),
        h('li', { text: 'Cada desafío es de opción múltiple: elige una alternativa (A, B, C o D) y pulsa «Confirmar» (o Enter). Tienes dos intentos.' }),
        h('li', { text: 'Recoge las gemas de poder que flotan en las salas y derrota villanos con Desmaius (tecla F o tocándolos). Gasta las gemas en Poderes (P): poción, amuleto, oráculo o Giratiempo para saltar un desafío.' }),
        h('li', { text: 'Pista (H): cuesta 5 de energía y descuenta 15 puntos en esa pregunta.' }),
        h('li', { text: 'Habilidad especial (K): una vez por partida.' }),
        h('li', { text: 'Mapa (M) y libro de hechizos (L). Números 1–9 para elegir alternativas.' }),
        h('li', { text: 'El cronómetro no se detiene. No hay premio por rapidez: razona con calma.' })
      ]),
      ok
    ]));
    ok.addEventListener('click', exploreHall);
    setTimeout(function () { ok.focus(); }, 40);
  }

  function castAlohomora() {
    ui.tutorialDoor = false;
    closeAllDialogs();
    var door = $('scene-door');
    RS.Spells.cast('alohomora', { from: anchor($('stage-player').querySelector('.wand-tip')), to: anchor(door), onHit: function () {
      $('scene-bg').classList.add('door-open');
      RS.Audio.play('door');
    } });
    castPose();
    G.markTutorialDone();
    setTimeout(function () {
      showDialogue([{ who: 'dumbledore', text: 'La puerta se abre ante quien razona. Sigue el mapa hasta la Biblioteca Prohibida: la profesora McGonagall custodia allí el primer cristal.' }],
        function () { exploreHall(); openMap(true); });
    }, 1100);
  }

  function castPose() {
    var pl = $('stage-player');
    pl.classList.remove('casting'); void pl.offsetWidth; pl.classList.add('casting');
    setTimeout(function () { pl.classList.remove('casting'); }, 900);
  }

  /* ---------- Cristales antes de la batalla ---------- */
  function showCrystalsBeforeBattle(next) {
    if (RS.Cameos && RS.Cameos.busy()) { RS.Cameos.after(function () { showCrystalsBeforeBattle(next); }); return; }
    var s = G.session, center = openPanel('card');
    var row = h('div', { className: 'crystal-row' });
    C.crystalOrder.forEach(function (cat) {
      var st = s.crystals[cat] || 'inactive';
      row.appendChild(h('div', { className: 'crystal-show is-' + st }, [h('span', { html: RS.Art.crystalIcon(C.crystals[cat].color, st) }),
        h('span', { text: C.crystals[cat].name }), h('small', { text: st === 'active' ? 'Activo' : 'Inactivo' })]));
    });
    var btn = h('button', { type: 'button', className: 'btn-magic btn-primary', text: 'Enfrentar a Voldemort' });
    btn.addEventListener('click', function () { btn.disabled = true; next(); });
    center.appendChild(h('article', { className: 'panel-ornate battle-intro appear' }, [
      h('p', { className: 'eyebrow', text: 'Cámara de los Secretos' }),
      h('h2', { text: 'Los cristales recuperados' }), row,
      h('p', { text: 'Voldemort tiene 100 puntos de energía. Cada desafío final que resuelvas lanzará un hechizo que le restará 50. Un error no termina el combate.' }),
      btn
    ]));
    // cristales flotantes en el escenario según su estado
    C.crystalOrder.forEach(function (cat) {
      var el = $('scene-bg').querySelector('.cc-' + cat);
      if (el) el.classList.add(s.crystals[cat] === 'active' ? 'lit' : 'dim');
    });
    setTimeout(function () { btn.focus(); }, 40);
    autoAdvance(btn, 6);
  }

  /* ---------- Presentación de desafíos ---------- */
  function presentChallenge() {
    if (RS.Cameos && RS.Cameos.busy()) { RS.Cameos.after(presentChallenge); return; }
    var s = G.session;
    var q = G.presentQuestion();
    if (!q) return;
    var p = s.progress[q.id];
    var center = openPanel('challenge');
    RS.World.objective(null);
    var room = C.rooms[s.roomIndex];
    var isFinal = q.category === 'final';
    var qid = 'ch-q-' + q.id;
    // En la Cámara, Dumbledore guía cada desafío final (Voldemort es el rival, no el narrador).
    var speakerId = isFinal ? 'dumbledore' : room.guardian;
    var guardian = RS.Characters.get(speakerId);
    var feedback = h('div', { className: 'ch-feedback', id: 'ch-feedback', role: 'status', 'aria-live': 'polite' });
    var helpBox = h('div', { className: 'ch-help', id: 'ch-help', 'aria-live': 'polite' });
    var attemptsEl = h('p', { className: 'ch-attempts', id: 'ch-attempts' });
    var confirm = h('button', { type: 'button', className: 'btn-magic btn-primary btn-confirm', id: 'btn-confirm', text: isFinal ? 'Lanzar hechizo' : 'Confirmar respuesta' });
    var comp = RS.Interactions.render(q, {
      order: G.optionOrder(q.id), eliminated: p.eliminated.slice(), describedBy: qid,
      onChange: function () {
        $('ch-feedback').classList.remove('nudge');
        // en pantallas bajas (teléfonos), al elegir una alternativa se muestra el botón Confirmar
        var cb = $('btn-confirm');
        if (cb && !cb.hidden && window.innerHeight < 760) cb.scrollIntoView({ block: 'nearest', behavior: RS.FX.isReduced() ? 'auto' : 'smooth' });
      },
      onSubmit: function () { onConfirm(); },
      onPick: function (id) { if (auto() && !ui.busy) { ui.busy = true; spellTo(comp.el.querySelector('.rune-option[data-id="' + id + '"]'), function () { ui.busy = false; if (ui.comp === comp) onConfirm(); }); } }
    });
    ui.comp = comp; ui.compQuestion = q.id;
    // v1.14: en automático la respuesta es un minijuego, no un examen
    var play = auto() ? playStyle(q, s.currentIndex) : null;
    if (auto()) [0, 1, 2, 3].forEach(function (i) { setTimeout(function () { RS.Audio.play('pop'); }, 250 + i * 90); });
    var visual = RS.Visuals.render(q);
    var article = h('article', { className: 'challenge panel-ornate appear' + (isFinal ? ' combat' : '') + ' cat-' + q.category + ((q.question || q.text || '').length > 150 ? ' long-q' : ''), 'aria-labelledby': 'ch-title' }, [
      h('header', { className: 'ch-head' }, [
        h('p', { className: 'ch-meta', text: 'Desafío ' + (s.currentIndex + 1) + ' de ' + C.totalChallenges + ' · ' + C.categories[q.category].label + (isFinal ? ' · Combate intelectual' : '') }),
        h('h2', { id: 'ch-title', className: 'ch-title', text: q.title })
      ]),
      h('div', { className: 'guardian-line' }, [h('div', { className: 'gl-portrait' }, RS.Characters.portrait(speakerId, { noBg: false })),
        h('p', null, [h('strong', { text: guardian.name + ': ' }), '«' + q.context + '»'])]),
      h('p', { id: qid, className: 'ch-question', text: q.question }),
      q.code ? h('pre', { className: 'code-block', 'aria-label': 'Código' }, h('code', { text: q.code })) : null,
      visual ? h('div', { className: 'ch-visual' }, visual) : null,
      helpBox,
      h('div', { className: 'ch-answer' }, comp.el),
      h('div', { className: 'ch-actions' }, [attemptsEl, confirm]),
      feedback
    ]);
    if (auto()) {   // v2.1: datos de la pregunta resaltados y emblema de la materia
      var qp = article.querySelector('.ch-question');
      if (qp) highlightData(qp);
      var col = (C.crystals[q.category] || {}).color || '#FFC93C';
      article.style.setProperty('--cat', col);
      var chip = h('div', { className: 'ch-emblem', 'aria-hidden': 'true' }, [h('span', { className: 'che-ico', html: q.category !== 'final' ? RS.Art.crystalIcon(col, 'active') : '⚡' }), h('span', { text: C.categories[q.category].label })]);
      article.insertBefore(chip, article.firstChild);
    }
    if (play) {
      if (play.kind === 'bubbles') play.tip = '🌀 ¡Arrastra la burbuja correcta al portal… o tócala!';
      article.classList.add('play-' + play.kind);
      var ans = article.querySelector('.ch-answer');
      if (ans) ans.insertBefore(h('p', { className: 'play-tip', 'aria-hidden': 'true', text: play.tip }), ans.firstChild);
      if (play.kind === 'bubbles' && RS.Epic) RS.Epic.portal(article);
      // v2.1: que las respuestas queden siempre a la vista
      // v2.3: nunca desplazar tanto que la pregunta quede escondida bajo el marcador
      setTimeout(function () {
        var ga = article.querySelector('.ch-answer'), box = article.parentNode;
        if (!ga || !ga.isConnected || !box) return;
        var cb = box.getBoundingClientRect(), ab = ga.getBoundingClientRect(), qb = article.getBoundingClientRect();
        var need = ab.bottom - cb.bottom + 8, room = qb.top - cb.top - 4;
        if (need > 0 && room > 0) box.scrollBy({ top: Math.min(need, room), behavior: RS.FX.isReduced() ? 'auto' : 'smooth' });
      }, 700);
    }
    center.appendChild(article);
    confirm.addEventListener('click', onConfirm);
    // restaurar ayudas ya usadas (tras recargar)
    if (p.hintShown) showHelp('hint', q.hint);
    if (p.extraShown) showHelp('extra', q.extraHint);
    if (p.status !== 'pending') { showResolved(q, p, comp); }
    else {
      updateAttempts(p);
      if (p.attempts > 0) showFirstErrorFeedback(q, false);
      // el foco va a las alternativas sin desplazar el panel: el enunciado queda a la vista
      setTimeout(function () { comp.focus({ preventScroll: true }); center.scrollTop = 0; }, 60);
    }
    updateHUD();
    center.scrollTop = 0;
  }

  function updateAttempts(p) {
    var el = $('ch-attempts');
    if (el) el.textContent = 'Intento ' + Math.min(C.maxAttempts, p.attempts + 1) + ' de ' + C.maxAttempts;
  }

  function showHelp(kind, text) {
    var box = $('ch-help');
    if (!box || box.querySelector('.help-' + kind)) return;
    var title = kind === 'hint' ? 'Pista del guardián' : (G.session.characterId === 'luna' ? 'Lumos ilumina una pista' : 'Revelio revela');
    box.appendChild(h('div', { className: 'help-card help-' + kind }, [h('strong', { text: title + ': ' }), text]));
  }

  function onConfirm() {
    if (ui.busy || !ui.comp) return;
    var q = G.currentQuestion();
    if (!q || q.id !== ui.compQuestion) return;
    var ans = ui.comp.getAnswer();
    var fb = $('ch-feedback');
    if (!RS.Scoring.isAnswerComplete(q, ans)) {
      fb.className = 'ch-feedback nudge';
      fb.textContent = q.type === 'numeric' ? 'Escribe o ajusta un valor numérico válido antes de confirmar.' : 'Completa tu respuesta antes de confirmar.';
      return;
    }
    ui.busy = true;
    $('btn-confirm').disabled = true;
    ui.comp.setDisabled(true);
    var res = G.submit(ans);
    if (!res.ok) {
      ui.busy = false;
      if (res.reason === 'locked') handleExpire();
      else { $('btn-confirm').disabled = false; ui.comp.setDisabled(false); }
      return;
    }
    var p = G.session.progress[q.id];
    if (res.correct) onCorrect(q, p, res);
    else if (!res.final) onWrongFirst(q, p, res);
    else onFailed(q, p, res);
    updateHUD();
  }

  function onCorrect(q, p, res) {
    var s = G.session, room = C.rooms[s.roomIndex];
    ui.comp.markResult(true, q.correctAnswer);
    var cb = $('btn-confirm'); if (cb) cb.hidden = true;
    RS.Audio.play('correct');
    var idxInRoom = G.roomQuestionIndexes(s.roomIndex).filter(function (qi) { return s.progress[s.questionIds[qi]].status === 'correct'; }).length - 1;
    var target = anchor(document.querySelector('.ch-visual') || document.querySelector('.ch-answer'));
    if (q.category === 'final') attackVoldemort(idxInRoom);
    else {
      castPose();
      var spellId = RS.Spells.idFromName(q.spell) || 'lumos';
      RS.Spells.cast(spellId, { from: anchor($('stage-player').querySelector('.wand-tip')), to: target });
      setTimeout(function () { applyCorrectScene(room.id, idxInRoom, false); }, 500);
    }
    var gl = GUARDIAN_LINES[room.guardian];
    var fb = $('ch-feedback');
    U.clear(fb);
    fb.className = 'ch-feedback is-correct';
    fb.appendChild(h('p', { className: 'fb-title', text: (res.attempt === 1 ? '¡Correcto al primer intento!' : '¡Correcto en el segundo intento!') + ' +' + res.points + ' puntos' + (p.helped ? ' (con ayuda: −15)' : '') }));
    fb.appendChild(h('p', { className: 'fb-voice', text: RS.Characters.get(room.guardian).name + ': «' + gl.ok + '»' }));
    fb.appendChild(h('p', null, [h('strong', { text: 'Concepto: ' }), q.concept]));
    fb.appendChild(h('p', null, [h('strong', { text: 'Razonamiento: ' }), q.explanation]));
    addContinue(fb);
    addLearn('ok', q);
    announce('Respuesta correcta. ' + res.points + ' puntos.');
  }

  function onWrongFirst(q, p, res) {
    var s = G.session, room = C.rooms[s.roomIndex];
    ui.comp.markResult(false);
    RS.Audio.play('error');
    applyWrongScene(room.id);
    showFirstErrorFeedback(q, res.shielded);
    updateAttempts(p);
    setTimeout(function () {
      ui.busy = false;
      if (!ui.comp) return;
      ui.comp.setDisabled(false);
      if (ui.comp.clearMarks) ui.comp.clearMarks();
      var b = $('btn-confirm'); if (b) b.disabled = false;
      ui.comp.focus();
      // tras enfocar el mecanismo, asegura que la pista conceptual y el botón queden a la vista
      var fbEl = $('ch-feedback');
      if (fbEl) fbEl.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }, 700);
    announce('Respuesta incorrecta. Te queda un intento. Lee la pista conceptual.');
  }

  function showFirstErrorFeedback(q, shielded) {
    var s = G.session, room = C.rooms[s.roomIndex];
    var gl = GUARDIAN_LINES[room.guardian];
    var fb = $('ch-feedback');
    U.clear(fb);
    fb.className = 'ch-feedback is-wrong';
    fb.appendChild(h('p', { className: 'fb-title', text: 'Aún no. Te queda un intento.' + (shielded ? ' Tu protección evitó la pérdida de energía.' : '') }));
    fb.appendChild(h('p', { className: 'fb-voice', text: RS.Characters.get(room.guardian).name + ': «' + gl.bad + '»' }));
    fb.appendChild(h('p', null, [h('strong', { text: 'Pista conceptual: ' }), q.concept]));
    fb.appendChild(h('p', { className: 'fb-self', text: RS.Characters.get(s.characterId).name.split(' ')[0] + ' piensa: «' + SELF_TALK[s.characterId] + '»' }));
    if (q.category === 'final') fb.appendChild(h('p', { className: 'fb-voice', text: 'Dumbledore: «Cada error puede mostrarte una nueva forma de comprender el problema.»' }));
    addLearn('hint', q);
  }

  function onFailed(q, p, res) {
    var s = G.session, room = C.rooms[s.roomIndex];
    ui.comp.markResult(false, q.type === 'choice' ? q.correctAnswer : null);
    RS.Audio.play('error');
    applyWrongScene(room.id);
    showResolved(q, p, ui.comp, true);
    announce('Desafío no resuelto. Se muestra la respuesta correcta y la explicación.');
  }

  /* Muestra un desafío ya resuelto (también tras recargar la página). */
  function showResolved(q, p, comp, fresh) {
    comp.setDisabled(true);
    var b = $('btn-confirm'); if (b) { b.disabled = true; b.hidden = true; }
    var at = $('ch-attempts'); if (at) at.textContent = 'Intentos usados: ' + p.attempts + ' de ' + C.maxAttempts;
    var fb = $('ch-feedback');
    if (!fresh && p.status === 'correct') {
      U.clear(fb); fb.className = 'ch-feedback is-correct';
      fb.appendChild(h('p', { className: 'fb-title', text: 'Desafío resuelto. +' + RS.Scoring.questionScore(p) + ' puntos.' }));
      fb.appendChild(h('p', null, [h('strong', { text: 'Razonamiento: ' }), q.explanation]));
      addContinue(fb);
      return;
    }
    U.clear(fb);
    fb.className = 'ch-feedback is-failed';
    fb.appendChild(h('p', { className: 'fb-title', text: p.skipped ? 'Usaste el Giratiempo: el desafío queda atrás (sin puntos ni pérdida de energía).' : 'Este desafío no se resolvió, pero puedes aprender de él.' }));
    fb.appendChild(h('p', null, [h('strong', { text: 'Respuesta correcta: ' }), RS.QuestionBank.correctAnswerText(q)]));
    fb.appendChild(h('p', null, [h('strong', { text: 'Procedimiento: ' }), q.explanation]));
    fb.appendChild(h('p', null, [h('strong', { text: 'Concepto aplicado: ' }), q.concept]));
    fb.appendChild(h('p', { className: 'fb-voice', text: 'Dumbledore: «Cada error puede mostrarte una nueva forma de comprender el problema.»' }));
    if (q.category === 'final' && fresh) counterAttack();
    addContinue(fb);
    addLearn('fail', q);
  }

  function addContinue(fb) {
    var cont = h('button', { type: 'button', className: 'btn-magic btn-primary btn-continue', text: 'Continuar' });
    cont.addEventListener('click', onContinue);
    fb.appendChild(cont);
    var cq = G.currentQuestion();
    // fallo: tiempo para ver cada paso de la solución; acierto: lo justo para leer la idea clave
    var duelExtra = cq && cq.category === 'final' && RS.Epic ? RS.Epic.duelMs() / 1000 : 0;   // v2.0: tiempo para ver el duelo de rayos
    autoAdvance(cont, duelExtra + (/is-failed/.test(fb.className) ? Math.min(10, 3 + (cq ? shortSteps(cq).length : 2) * 1.8) : 3.6));
    ui.busy = false;
    setTimeout(function () { cont.focus({ preventScroll: true }); cont.scrollIntoView({ block: 'nearest', behavior: RS.FX.isReduced() ? 'auto' : 'smooth' }); }, 120);
  }

  function onContinue() {
    if (ui.busy) return;
    var s = G.session;
    if (G.isLocked() && !s.finishedAt) { handleExpire(); return; }
    var idx = G.roomQuestionIndexes(s.roomIndex);
    if (!G.advance()) return;
    RS.Audio.play('click');
    if (s.currentIndex > idx[1]) finishRoom();
    else nextStep();
  }

  /* ---------- Consecuencias visuales en el escenario ---------- */
  var POTION_COLORS = [['#8B5CF6', '#C4B5FD'], ['#10B981', '#6EE7B7']];
  function applyCorrectScene(roomId, k, silent) {
    var bg = $('scene-bg');
    RS.Scenes.react(bg, roomId, k);
    if (roomId === 'potions') {
      var col = POTION_COLORS[Math.min(k, 1)];
      bg.style.setProperty('--potion', col[0]); bg.style.setProperty('--potion-light', col[1]);
      if (!silent) { bg.classList.remove('potion-react'); void bg.offsetWidth; bg.classList.add('potion-react'); RS.Audio.play('bubble'); }
    }
    if (silent) return;
    if (roomId === 'library') RS.Audio.play('unlock');
    if (roomId === 'forest' || roomId === 'room') RS.Audio.play('mechanism');
    if (roomId === 'gallery') RS.Audio.play(k ? 'fanfare' : 'crystal');
  }
  function applyWrongScene(roomId) {
    var bg = $('scene-bg');
    var cls = { library: 'book-flicker', potions: 'potion-smoke', forest: 'bridge-wobble', room: 'machine-error', 'great-hall': '' }[roomId];
    if (roomId === 'chamber') { counterAttack(); return; }
    if (!cls) return;
    bg.classList.remove(cls); void bg.offsetWidth; bg.classList.add(cls);
    setTimeout(function () { bg.classList.remove(cls); }, 1800);
  }

  /* ---------- Batalla final ---------- */
  function updateEnemyBar() {
    var hp = G.session.voldemortHp;
    $('enemy-fill').style.width = hp + '%';
    $('enemy-text').textContent = String(hp);
    $('enemy-meter').setAttribute('aria-valuenow', String(hp));
  }
  function attackVoldemort(k) {
    castPose();
    var gd = $('stage-guardian');
    RS.Spells.cast('expelliarmus', { from: anchor($('stage-player').querySelector('.wand-tip')), to: anchor(gd.querySelector('.figure'), $('enemy-bar')), onHit: function () {
      gd.classList.remove('hit'); void gd.offsetWidth; gd.classList.add('hit');
      updateEnemyBar();
      RS.FX.shake($('stage'));
      RS.Scenes.react($('scene-bg'), 'chamber', k);
      RS.FX.flash('#FFFFFF', 0.7); RS.FX.quake(2); RS.FX.shockwave(gd.querySelector('.figure') || gd, '#FFC93C');
      if (G.session.voldemortHp <= 0) { gd.classList.add('defeated'); RS.FX.stamp('¡VOLDEMORT VENCIDO!', 'ko'); RS.FX.confetti(140); }
      else RS.FX.stamp('¡IMPACTO!', 'good', 'Voldemort: ' + G.session.voldemortHp + ' de energía');
    } });
  }
  function counterAttack() {
    var gd = $('stage-guardian');
    RS.FX.beam(anchor(gd.querySelector('.wand-tip'), $('enemy-bar')), anchor($('stage-player').querySelector('.figure'), $('hud-energy')), '#22C55E', function () {
      var pl = $('stage-player');
      pl.classList.remove('hurt'); void pl.offsetWidth; pl.classList.add('hurt');
      RS.FX.flash('#22C55E', 0.5); RS.FX.quake(2);
      RS.Audio.play('curse');
    });
  }

  /* ---------- Fin de sala y entrega de cristales ---------- */
  function finishRoom() {
    var s = G.session, room = C.rooms[s.roomIndex];
    if (room.id === 'chamber') { G.completeRoom(); goEnding(); return; }
    var out = G.completeRoom();
    updateHUD();
    showCrystalAward(out, true);
  }

  function showCrystalAward(out, animate) {
    var s = G.session, room = C.rooms[s.roomIndex];
    var cat = room.category, cr = C.crystals[cat], st = s.crystals[cat];
    var center = openPanel('card');
    RS.World.objective(null);
    var big = h('div', { className: 'crystal-big is-' + st, html: RS.Art.crystalIcon(cr.color, st) });
    var script = RS.Scenes.scripts[room.id];
    var guardian = RS.Characters.get(room.guardian);
    var btn = h('button', { type: 'button', className: 'btn-magic btn-primary', text: simple() ? 'Siguiente sala' : 'Abrir el mapa y continuar' });
    btn.addEventListener('click', function () { btn.disabled = true; goNextRoom(true); });
    var expl = null;
    if (st === 'inactive') {
      expl = h('details', { className: 'room-expl', open: true }, [h('summary', { text: 'Explicaciones de los desafíos de esta sala' })]);
      G.roomQuestionIndexes(s.roomIndex).forEach(function (qi) {
        var q = G.question(qi);
        expl.appendChild(h('p', null, [h('strong', { text: q.title + ': ' }), q.explanation]));
      });
    }
    center.appendChild(h('article', { className: 'crystal-award panel-ornate appear', style: { '--crystal': cr.color } }, [
      big,
      h('p', { className: 'eyebrow', text: 'Accio · Cristal recuperado' }),
      h('h2', { text: st === 'active' ? '¡' + cr.name + '!' : cr.name + ' (apagado)' }),
      h('p', { text: st === 'active' ? 'Brilla con luz ' + cr.colorName + '. Recuperas 10 puntos de energía.' : 'Llega apagado porque no se resolvió ningún desafío de la sala. Revisa las explicaciones: el conocimiento también se recupera.' }),
      h('p', { className: 'fb-voice', text: guardian.name + ': «' + (st === 'active' ? script.outroActive : script.outroInactive) + '»' }),
      expl, btn
    ]));
    if (animate) {
      var from = room.id === 'potions' ? anchor($('scene-bg').querySelector('.cauldron'), big) : big;
      setTimeout(function () { RS.Spells.cast('accio', { from: anchor(from), to: anchor($('inv-' + cat)), onHit: function () { RS.FX.pulse($('inv-' + cat), 'fx-highlight'); } }); }, 500);
      announce(cr.name + ' recuperado, ' + (st === 'active' ? 'activo' : 'inactivo') + '.');
    }
    setTimeout(function () { btn.focus({ preventScroll: true }); }, 60);
    var heroCard = st === 'active' && RS.Epic ? RS.Epic.card(cat) : null;
    if (heroCard) {   // v2.0: carta coleccionable de una figura real de STEAM
      heroCard.classList.add('reveal');
      var art = center.querySelector('.crystal-award');
      art.insertBefore(h('p', { className: 'hc-unlock', text: '¡Nueva carta para tu colección!' }), btn);
      art.insertBefore(heroCard, btn);
      setTimeout(function () { RS.Audio.play('star'); RS.FX.shockwave(heroCard, cr.color); }, 900);
    }
    autoAdvance(btn, st === 'inactive' ? 8 : (heroCard ? 6.5 : 3.5));
  }

  function showRoomComplete() {
    var s = G.session, room = C.rooms[s.roomIndex];
    if (room.category && room.category !== 'final') { showCrystalAward(null, false); return; }
    var center = openPanel('card');
    var btn = h('button', { type: 'button', className: 'btn-magic btn-primary', text: simple() ? 'Siguiente sala' : 'Abrir el mapa y continuar' });
    btn.addEventListener('click', function () { btn.disabled = true; goNextRoom(true); });
    center.appendChild(h('article', { className: 'tutorial panel-ornate appear' }, [h('h2', { text: room.name + ': completado' }),
      h('p', { text: 'La puerta está abierta. Usa el mapa para dirigirte a la siguiente habitación.' }), btn]));
    setTimeout(function () { btn.focus(); }, 60);
    autoAdvance(btn, 5);
  }

  /* ======================================================================
     Mapa interactivo de Hogwarts
     ====================================================================== */
  function openMap(travel) {
    ui.mapTravel = !!travel;
    openDialog('map');
  }

  function renderMap() {
    var s = G.session, root = $('map-root'), actions = $('map-actions');
    U.clear(root); U.clear(actions);
    var rooms = C.rooms;
    var statuses = rooms.map(function (r, i) { return s ? G.roomStatus(i) : 'locked'; });
    var nextIdx = s && s.roomPhase === 'complete' && s.roomIndex + 1 < rooms.length ? s.roomIndex + 1 : -1;
    // SVG del pergamino
    var svg = '<svg viewBox="0 0 1460 620" class="map-svg" aria-hidden="true"><defs><filter id="mapRough"><feTurbulence baseFrequency=".02" numOctaves="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="6"/></filter></defs>' +
      '<rect x="10" y="10" width="1440" height="600" rx="24" class="map-paper"/>' +
      '<path d="M120 560 L120 120 L300 70 L560 110 L820 60 L1100 110 L1380 80 L1380 560 Z" class="map-castle" filter="url(#mapRough)"/>';
    for (var i = 0; i < rooms.length - 1; i++) {
      var a = rooms[i].mapPos, b = rooms[i + 1].mapPos;
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 60;
      var d = 'M' + a.x + ' ' + a.y + ' Q' + mx + ' ' + my + ' ' + b.x + ' ' + b.y;
      var done = statuses[i + 1] === 'completed' || (statuses[i + 1] === 'available' && i + 1 <= (s ? s.roomIndex : -1));
      var isNext = i + 1 === nextIdx;
      svg += '<path d="' + d + '" class="map-path' + (done ? ' done' : '') + (isNext ? ' next' : '') + '"/>';
      if (isNext || done) {
        for (var f = 1; f < 8; f++) {
          var t = f / 8, x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mx + t * t * b.x, y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * my + t * t * b.y;
          svg += '<ellipse class="footprint' + (isNext ? ' anim' : '') + '" style="animation-delay:' + (f * 0.25) + 's" cx="' + x.toFixed(0) + '" cy="' + (y + (f % 2 ? 6 : -6)).toFixed(0) + '" rx="6" ry="9"/>';
        }
      }
    }
    rooms.forEach(function (r, i) {
      var st = statuses[i], pos = r.mapPos;
      var isCurrent = s && i === s.roomIndex;
      svg += '<g class="map-node st-' + st + (isCurrent ? ' current' : '') + (i === nextIdx ? ' next' : '') + '" transform="translate(' + pos.x + ',' + pos.y + ')">';
      if (i === nextIdx) svg += '<circle r="56" class="portal-ring"/>';
      svg += '<circle r="40" class="node-bg"/>';
      if (st === 'locked') svg += '<g class="seal"><circle r="22" fill="#7F1D1D"/><text y="8" text-anchor="middle" font-size="22" fill="#FCA5A5">ᛟ</text></g>';
      else svg += '<text y="9" text-anchor="middle" class="node-num">' + (i + 1) + '</text>';
      if (isCurrent) svg += '<circle r="48" class="you-are-here"/>';
      if (r.category && C.crystals[r.category] && s && s.crystals[r.category]) {
        svg += '<g transform="translate(34,-34) scale(.6)">' + RS.Art.crystalShape(s.crystals[r.category] === 'active' ? C.crystals[r.category].color : '#4B5563') + '</g>';
      }
      svg += '<text y="72" text-anchor="middle" class="node-label">' + r.name + '</text></g>';
    });
    svg += '</svg>';
    root.appendChild(h('div', { className: 'map-art', html: svg }));
    // lista accesible de ubicaciones
    var list = h('ol', { className: 'map-list' });
    rooms.forEach(function (r, i) {
      var st = statuses[i];
      var label = { locked: 'Bloqueada', available: 'Disponible', completed: 'Completada' }[st];
      var extra = s && i === s.roomIndex ? ' · Ubicación actual' : '';
      var crystal = r.category && C.crystals[r.category] && s && s.crystals[r.category] ? ' · Cristal ' + (s.crystals[r.category] === 'active' ? 'activo' : 'inactivo') : '';
      list.appendChild(h('li', { className: 'st-' + st }, [h('strong', { text: r.name }), h('span', { text: ' — ' + label + extra + crystal })]));
    });
    root.appendChild(list);
    // susurros de Voldemort y botón de viaje
    var wh = $('map-whisper');
    wh.textContent = ui.mapTravel && s && s.roomIndex >= 1 && RS.Scenes.whispers[s.roomIndex - 1] ? RS.Scenes.whispers[s.roomIndex - 1] : '';
    if (ui.mapTravel && nextIdx > 0) {
      var go = h('button', { type: 'button', className: 'btn-magic btn-primary', text: 'Viajar a: ' + rooms[nextIdx].name });
      go.addEventListener('click', function () { travelTo(nextIdx); });
      actions.appendChild(go);
      setTimeout(function () { go.focus(); }, 60);
    }
    actions.appendChild(h('button', { type: 'button', className: 'btn-magic', 'data-close': '', text: 'Cerrar mapa' }));
  }

  function travelTo(i) {
    var veil = $('transition');
    $('dlg-map').close();
    veil.classList.add('on');
    RS.Audio.play('whoosh');
    setTimeout(function () {
      if (G.enterRoom(i)) RS.State.go(C.rooms[i].state);
      setTimeout(function () { veil.classList.remove('on'); }, 80);
    }, RS.FX.isReduced() ? 50 : 650);
  }

  /* ======================================================================
     Libro de hechizos
     ====================================================================== */
  function renderSpellbook() {
    var s = G.session, root = $('spellbook-root');
    U.clear(root);
    var rank = s ? RS.Scoring.progressionRank(G.activeCrystals(), s.outcome === 'victory') : 'Aprendiz STEM';
    $('spellbook-rank').textContent = 'Rango: ' + rank + ' · Páginas iluminadas: ' + (s ? G.activeCrystals() : 0) + ' de ' + C.crystalOrder.length;
    $('dlg-spellbook').dataset.rank = String(s ? G.activeCrystals() : 0);
    RS.Spells.list.forEach(function (sp) {
      var st = RS.Spells.status(sp.id, s);
      var card = h('article', { className: 'spell-card' + (st.available ? '' : ' is-locked'), style: { '--spell': sp.color } }, [
        h('span', { className: 'spell-icon', html: RS.Art.spellIcon(sp.id) }),
        h('div', { className: 'spell-info' }, [
          h('h3', { text: sp.name }), h('p', { className: 'spell-fn', text: sp.fn }), h('p', { text: sp.description }),
          h('p', { className: 'spell-meta', text: st.label + ' · ' + (st.available ? 'Disponible' : 'Bloqueado') + ' · Usos: ' + st.uses })
        ])
      ]);
      if (sp.id === 'alohomora' && ui.tutorialDoor) {
        var cast = h('button', { type: 'button', className: 'btn-magic btn-primary', text: 'Lanzar Alohomora sobre la puerta' });
        cast.addEventListener('click', castAlohomora);
        card.querySelector('.spell-info').appendChild(cast);
        setTimeout(function () { cast.focus(); }, 80);
      }
      root.appendChild(card);
    });
  }

  /* ======================================================================
     Poderes (se compran con gemas)
     ====================================================================== */
  function renderPowers() {
    var s = G.session, root = $('powers-root');
    U.clear(root);
    $('powers-gems').textContent = String(s.gems);
    var first = null;
    C.powers.forEach(function (pw) {
      var st = G.powerStatus(pw.id);
      var used = s.powerUses[pw.id] || 0;
      var btn = h('button', { type: 'button', className: 'btn-magic ' + (st.ok ? 'btn-primary' : ''), disabled: st.ok ? null : true,
        'aria-describedby': 'pw-why-' + pw.id }, [h('span', { className: 'gem-ico', html: RS.Art.icon('gem') }), ' ' + pw.cost + ' · Usar']);
      btn.addEventListener('click', function () { usePower(pw.id); });
      if (st.ok && !first) first = btn;
      root.appendChild(h('article', { className: 'power-card' + (st.ok ? ' is-ready' : '') }, [
        h('span', { className: 'power-icon', html: RS.Art.icon(pw.icon) }),
        h('div', { className: 'power-info' }, [
          h('h3', { text: pw.name }),
          h('p', { text: pw.description }),
          h('p', { className: 'power-why', id: 'pw-why-' + pw.id, text: st.ok ? (pw.limit ? 'Usos: ' + used + ' de ' + pw.limit : 'Disponible') : st.reason })
        ]),
        btn
      ]));
    });
    setTimeout(function () { (first || $('dlg-powers').querySelector('.dialog-close')).focus(); }, 60);
  }

  function usePower(id) {
    var res = G.usePower(id);
    if (!res.ok) { toast(res.reason, 'info'); renderPowers(); return; }
    var pl = $('stage-player'), pw = G.power(id);
    $('dlg-powers').close();
    castPose();
    switch (id) {
      case 'potion':
        RS.Audio.play('heal'); RS.FX.burstAt(anchor(pl), '#4ADE80', 30);
        toast(pw.name + ': recuperas energía.', 'ok');
        break;
      case 'amulet':
        RS.Audio.play('shield'); RS.FX.burstAt(anchor(pl), '#BAE6FD', 30);
        toast(pw.name + ': tu próximo error o golpe no te quitará energía.', 'ok');
        break;
      case 'oracle':
        RS.Audio.play('hint');
        if (ui.comp && ui.comp.eliminate) { ui.comp.eliminate(res.eliminated); RS.FX.burstAt(anchor(document.querySelector('.ch-answer')), '#C4B5FD', 24); }
        toast(pw.name + ': se descartó una alternativa incorrecta (cuenta como ayuda).', 'ok');
        break;
      case 'skip': {
        RS.Audio.play('whoosh');
        var q = G.currentQuestion(), p = G.session.progress[q.id];
        $('screen-game').classList.add('time-warp');
        setTimeout(function () { $('screen-game').classList.remove('time-warp'); }, 900);
        if (ui.comp) { ui.comp.markResult(false, q.correctAnswer); showResolved(q, p, ui.comp, true); }
        announce('Desafío saltado. Se muestra la respuesta correcta y la explicación.');
        break;
      }
    }
    updateHUD();
  }

  /* ======================================================================
     Pista y habilidad especial
     ====================================================================== */
  function onHint() {
    if (!G.session || !RS.State.isPlaying()) return;
    if (!ui.comp) { toast('Acércate a la runa brillante y abre el desafío para pedir una pista.', 'info'); return; }
    var r = G.hint();
    if (!r.ok) { toast('La pista está disponible durante un desafío sin resolver.', 'info'); return; }
    RS.Audio.play('hint');
    showHelp('hint', r.text);
    if (!r.repeated) RS.FX.burstAt(anchor($('ch-help')), '#FFD76A', 16);
    updateHUD();
    announce('Pista: ' + r.text);
  }

  function onAbility() {
    if (!G.session || !RS.State.isPlaying()) return;
    var st = G.abilityStatus();
    if (!st.ok) { toast(st.reason, 'info'); return; }
    var kind = RS.Characters.get(G.session.characterId).ability.kind;
    if (!ui.comp && (kind === 'reveal' || kind === 'eliminate')) { toast('Abre un desafío para usar esta habilidad.', 'info'); return; }
    var res = G.useAbility();
    var s = G.session, ch = RS.Characters.get(s.characterId);
    var pl = $('stage-player');
    castPose();
    switch (res.kind) {
      case 'shield':
        RS.Spells.cast(ch.ability.spell, { at: anchor(pl) });
        RS.Audio.play('shield');
        pl.classList.add('shield-active', 'ability-' + s.characterId);
        toast(ch.ability.name + ': tu próxima respuesta incorrecta no restará energía.', 'ok');
        break;
      case 'refund':
        RS.Spells.cast('protego', { at: anchor(pl) });
        RS.Audio.play('shield');
        pl.classList.add('ability-ron');
        toast('Protego: recuperas la energía perdida por tu error.', 'ok');
        break;
      case 'heal':
        RS.Spells.cast('herbivicus', { at: anchor(pl) });
        RS.Audio.play('heal');
        pl.classList.add('ability-neville');
        toast('Herbivicus: las plantas mágicas te devuelven energía.', 'ok');
        break;
      case 'reveal':
        RS.Spells.cast('revelio', { at: anchor($('ch-help')) });
        showHelp('extra', res.text);
        $('screen-game').classList.add('revelio-fx');
        setTimeout(function () { $('screen-game').classList.remove('revelio-fx'); }, 2500);
        break;
      case 'eliminate':
        RS.Spells.cast('lumos', { at: anchor(document.querySelector('.ch-answer')) });
        if (res.eliminated && ui.comp && ui.comp.eliminate) { ui.comp.eliminate(res.eliminated); toast('Lumos descartó una alternativa incorrecta.', 'ok'); }
        else if (res.text) showHelp('extra', res.text);
        break;
    }
    setTimeout(function () { pl.classList.remove('ability-ron', 'ability-neville'); }, 2200);
    updateHUD();
  }

  /* ======================================================================
     Desenlaces
     ====================================================================== */
  function goEnding() {
    var record = G.finish('complete');
    ui.lastRecord = record;
    RS.Timer.stop();
    if (!RS.State.go('ENDING')) return;
    renderEnding(record);
  }

  function renderEnding(record) {
    var stage = $('ending-stage');
    U.clear(stage);
    ui.endingTimers.forEach(clearTimeout); ui.endingTimers = [];
    var o = record.outcome;
    setScene('chamber');
    var bg = $('scene-bg');
    if (o !== 'pending') bg.classList.add('restored-1', 'restored-2');
    stage.className = 'ending-stage outcome-' + o;
    var vold = RS.Characters.figure('voldemort', { facing: 'left', wandGlow: '#22C55E' }); vold.classList.add('e-voldemort');
    var ring = h('div', { className: 'e-ring' });
    var s = G.session;
    C.crystalOrder.forEach(function (cat, i) {
      ring.appendChild(h('span', { className: 'e-crystal ec-' + i + ' is-' + (s.crystals[cat] || 'inactive'), html: RS.Art.crystalIcon(C.crystals[cat].color, s.crystals[cat] === 'active' ? 'active' : 'inactive') }));
    });
    var core = h('div', { className: 'e-core' });
    var dumb = h('div', { className: 'e-dumbledore' }, RS.Characters.portrait('dumbledore'));
    var badgeId = record.achievements.indexOf('voldemort-vanquisher') !== -1 ? 'voldemort-vanquisher' : (record.achievements[0] || null);
    var badge = h('div', { className: 'e-badge', html: badgeId ? RS.Achievements.badgeMarkup(badgeId, false) : RS.Art.badge('✦', '#D4AF37', false) });
    var player = RS.Characters.figure(record.characterId, { wandGlow: '#FFD76A' }); player.classList.add('e-player');
    stage.appendChild(vold); stage.appendChild(player); stage.appendChild(ring); stage.appendChild(core); stage.appendChild(dumb); stage.appendChild(badge);
    var title = $('ending-title'), lead = $('ending-lead');
    title.textContent = ''; lead.textContent = '';
    var texts = {
      victory: ['¡HOGWARTS HA SIDO RESTAURADO!', '«Has demostrado que el conocimiento y el razonamiento pueden superar incluso la magia más poderosa».'],
      partial: ['Hogwarts ha sido restaurado parcialmente', 'Voldemort ha sido derrotado, pero algunos cristales permanecen inactivos. El informe te mostrará qué conocimientos reforzar.'],
      pending: ['Misión pendiente', 'Voldemort se retira a las sombras conservando parte de su energía. Tus avances quedan registrados: revisa las explicaciones y vuelve a intentarlo.']
    }[o];
    var seq = o === 'pending'
      ? [[0, 'e-1'], [1200, 'e-retreat'], [2600, 'e-5'], [3600, 'e-6']]
      : [[0, 'e-1'], [1100, 'e-2'], [2200, 'e-3'], [3100, 'e-4'], [3900, 'e-5'], [4800, 'e-6']];
    seq.forEach(function (st) {
      ui.endingTimers.push(setTimeout(function () {
        stage.classList.add(st[1]);
        if (st[1] === 'e-2') RS.Audio.play('crystal');
        if (st[1] === 'e-4') { bg.classList.add('fully-restored'); setScene('menu'); $('scene-bg').classList.add('castle-restored'); if (o === 'victory') RS.Audio.play('victory'); }
        if (st[1] === 'e-6') { title.textContent = texts[0]; lead.textContent = texts[1]; announce(texts[0]); }
      }, RS.FX.isReduced() ? 0 : st[0]));
    });
    if (o !== 'pending') RS.FX.burst(window.innerWidth / 2, window.innerHeight / 2, ['#FFD76A', '#10B981', '#8B5CF6', '#38BDF8', '#F472B6'], 60, 4);
    updateMusic();
    setTimeout(function () { $('btn-ending-results').focus(); }, 80);
    var eb = $('btn-ending-results'); eb.classList.remove('auto-hidden'); eb.removeAttribute('tabindex');
    Array.prototype.forEach.call(eb.parentNode.querySelectorAll('.auto-bar'), function (n) { n.parentNode.removeChild(n); });
    autoAdvance(eb, 12);
  }

  /* ======================================================================
     Resultados
     ====================================================================== */
  function showResults(record, fromTeacher) {
    document.body.classList.remove('show-review');
    ui.fromTeacher = !!fromTeacher;
    ui.viewRecord = record;
    RS.Results.render($('results-content'), record, { fromTeacher: fromTeacher });
    if (RS.State.go('RESULTS')) {
      $('screen-results').scrollTop = 0;
      setTimeout(function () { var t = $('results-title'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); $('screen-results').scrollTop = 0; } }, 60);
    }
  }

  /* ======================================================================
     Diálogos (estados complementarios)
     ====================================================================== */
  var DIALOGS = { settings: ['dlg-settings', 'SETTINGS'], help: ['dlg-help', 'HELP'], map: ['dlg-map', 'MAP'], leaderboard: ['dlg-leaderboard', 'LEADERBOARD'],
    credits: ['dlg-credits', 'CREDITS'], spellbook: ['dlg-spellbook', null], powers: ['dlg-powers', null] };

  function openDialogEl(dlg) {
    if (dlg.open) return;
    ui.openerStack.push(document.activeElement);
    try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
    RS.Audio.play('click');
  }
  function openDialog(name) {
    var d = DIALOGS[name];
    if (!d) return;
    var dlg = $(d[0]);
    if (name === 'settings') syncSettingsForm();
    if (name === 'help') renderHelpContext();
    if (name === 'map') { if (!G.session || !RS.State.isPlaying()) { toast('El mapa está disponible durante la aventura.', 'info'); return; } renderMap(); }
    if (name === 'spellbook') renderSpellbook();
    if (name === 'powers') renderPowers();
    if (name === 'leaderboard') renderLeaderboard(ui.lbGrade || 1);
    if (d[1]) RS.State.openOverlay(d[1]);
    openDialogEl(dlg);
    if (name !== 'map' && name !== 'spellbook') { var f = dlg.querySelector('.dialog-close'); if (f) f.focus(); }
  }
  function closeAllDialogs() {
    document.querySelectorAll('dialog[open]').forEach(function (d) { d.close(); });
  }
  function bindDialogs() {
    document.querySelectorAll('dialog').forEach(function (dlg) {
      dlg.addEventListener('click', function (e) {
        if (e.target.closest('[data-close]')) { dlg.close(); return; }
        if (e.target === dlg && dlg.id !== 'dlg-confirm') dlg.close(); // clic en el fondo
      });
      dlg.addEventListener('close', function () {
        for (var k in DIALOGS) if (DIALOGS[k][0] === dlg.id && DIALOGS[k][1]) RS.State.closeOverlay(DIALOGS[k][1]);
        if (dlg.id === 'dlg-spellbook' && ui.tutorialDoor) { /* el tutorial continúa esperando el hechizo */ }
        var opener = ui.openerStack.pop();
        if (opener && document.contains(opener) && typeof opener.focus === 'function') { try { opener.focus({ preventScroll: true }); } catch (e) { /* nada */ } }
      });
    });
    document.querySelectorAll('.dialog-close').forEach(function (b) { b.innerHTML = RS.Art.icon('close'); });
  }

  function renderHelpContext() {
    var box = $('help-context');
    U.clear(box);
    var q = G.session && RS.State.isPlaying() ? G.currentQuestion() : null;
    if (!q || G.session.roomPhase !== 'challenges') { box.hidden = true; return; }
    box.hidden = false;
    var ch = RS.Characters.get(G.session.characterId);
    var st = G.abilityStatus();
    box.appendChild(h('h3', { text: 'Ayuda contextual: «' + q.title + '»' }));
    box.appendChild(h('p', { text: COMPONENT_HELP[q.component] || COMPONENT_HELP.numeric }));
    if (q.category === 'final') box.appendChild(h('p', { text: 'Combate intelectual: cada respuesta correcta lanza Expelliarmus y resta 50 puntos de energía a Voldemort. Un error no termina el combate.' }));
    box.appendChild(h('p', { text: 'Tu habilidad ' + ch.ability.name + ': ' + (st.ok ? 'disponible. ' + ch.ability.effectText : st.reason) }));
  }

  function renderLeaderboard(grade) {
    ui.lbGrade = grade;
    var tabs = $('lb-tabs');
    U.clear(tabs);
    C.grades.forEach(function (g) {
      var b = h('button', { type: 'button', role: 'tab', className: 'tab-btn', 'aria-selected': g.id === grade ? 'true' : 'false', tabindex: g.id === grade ? '0' : '-1', text: g.name });
      b.addEventListener('click', function () { renderLeaderboard(g.id); b.focus(); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var n = ((grade - 1 + (e.key === 'ArrowRight' ? 1 : -1)) + 3) % 3 + 1; renderLeaderboard(n); tabs.children[n - 1].focus(); }
      });
      tabs.appendChild(b);
    });
    var root = $('lb-root');
    U.clear(root);
    root.appendChild(RS.Results.leaderboardTable(grade, ui.lastRecord && ui.lastRecord.id));
  }

  /* ======================================================================
     Acciones globales y teclado
     ====================================================================== */
  function handleAction(action) {
    switch (action) {
      case 'new-game':
        var res = RS.Storage.loadSession();
        var proceed = function () { ui.charMode = 'game'; RS.State.go('PLAYER_SETUP'); };
        if (res.session && !res.session.finishedAt && ui.resumable) confirmDialog('Ya tienes una partida guardada en curso. Si comienzas una nueva aventura, esa partida se perderá. ¿Deseas continuar?', 'Comenzar nueva aventura', proceed);
        else proceed();
        break;
      case 'continue': continueGame(); break;
      case 'choose-character': ui.charMode = 'browse'; RS.State.go('CHARACTER_SELECTION'); break;
      case 'help': openDialog('help'); break;
      case 'leaderboard': openDialog('leaderboard'); break;
      case 'settings': openDialog('settings'); break;
      case 'credits': openDialog('credits'); break;
      case 'menu': RS.State.go('MAIN_MENU'); break;
      case 'map': openMap(G.session && G.session.roomPhase === 'complete'); break;
      case 'spellbook': if (G.session && RS.State.isPlaying()) openDialog('spellbook'); break;
      case 'powers': if (G.session && RS.State.isPlaying()) openDialog('powers'); else toast('Los poderes están disponibles durante la aventura.', 'info'); break;
      case 'results-review':
        document.body.classList.add('show-review');
        var list = $('review-list');
        if (list) { list.querySelectorAll('details').forEach(function (d) { d.open = true; }); list.scrollIntoView({ behavior: RS.FX.isReduced() ? 'auto' : 'smooth' }); var f = list.querySelector('summary'); if (f) f.focus({ preventScroll: true }); }
        break;
      case 'results-csv':
        if (ui.viewRecord) {
          var ok = RS.Results.download('razona-stem-' + RS.Results.safeName(ui.viewRecord.alias) + '.csv', RS.Results.csvForRecord(ui.viewRecord));
          toast(ok ? 'Se descargó el archivo CSV con los resultados.' : 'No se pudo generar la descarga en este navegador.', ok ? 'ok' : 'error');
        }
        break;
      case 'results-diploma':
        if (ui.viewRecord) { RS.Results.buildDiploma(ui.viewRecord); setTimeout(function () { window.print(); }, 60); }
        break;
      case 'play-again':
        if (ui.viewRecord) { ui.alias = ui.viewRecord.alias; ui.selectedGrade = ui.viewRecord.grade; ui.selectedChar = ui.viewRecord.characterId; }
        ui.charMode = 'game';
        RS.State.go('PLAYER_SETUP');
        break;
    }
  }

  function bindGlobal() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-action]');
      if (t && !t.disabled) {
        e.preventDefault();
        if (e.isTrusted) RS.Audio.unlock(); // el audio solo se habilita con un gesto real
        handleAction(t.dataset.action);
      }
    });
    // primer gesto: habilita el audio (restricción de los navegadores).
    // En pantallas táctiles el gesto válido es el final del toque (pointerup), no su inicio.
    var unlockOnce = function (e) {
      if (!e.isTrusted) return;
      if (e.type === 'keydown' && (e.key === 'Escape' || e.key === 'Tab' || e.key === 'Shift')) return;
      if (RS.Audio.unlock()) updateMusic();
      document.removeEventListener('pointerup', unlockOnce);
      document.removeEventListener('keydown', unlockOnce);
    };
    document.addEventListener('pointerup', unlockOnce);
    document.addEventListener('keydown', unlockOnce);
    document.addEventListener('mouseover', function (e) {
      var b = e.target.closest('.btn-magic, .tool-btn, .rune-option, .char-card');
      if (b && b !== ui.lastHover) { ui.lastHover = b; RS.Audio.play('hover'); }
    });
    $('btn-hint').addEventListener('click', onHint);
    $('btn-ability').addEventListener('click', onAbility);
    $('hud-sound').addEventListener('click', function (e) { if (e.isTrusted) RS.Audio.unlock(); setPref('muted', !prefs.muted); });
    $('intro-sound').addEventListener('click', function (e) { if (e.isTrusted) RS.Audio.unlock(); setPref('muted', !prefs.muted); });
    $('intro-skip').addEventListener('click', function () { if (ui.intro) ui.intro.skip(); });
    $('btn-ending-results').addEventListener('click', function () {
      ui.endingTimers.forEach(clearTimeout);
      if (ui.lastRecord) showResults(ui.lastRecord, false);
    });
    $('btn-expired-results').addEventListener('click', function () { if (ui.lastRecord) showResults(ui.lastRecord, false); });
    $('btn-defeat-retry').addEventListener('click', function () { RS.Audio.play('spell'); retryAfterDefeat(); });
    $('btn-defeat-results').addEventListener('click', function () { if (ui.lastRecord) showResults(ui.lastRecord, false); });
    $('btn-defeat-menu').addEventListener('click', function () { RS.State.go('MAIN_MENU'); });
    $('lb-clear').addEventListener('click', function () {
      var g = ui.lbGrade || 1;
      confirmDialog('¿Eliminar todos los resultados de ' + gradeName(g) + ' del salón de la fama de este navegador? Esta acción no se puede deshacer.', 'Eliminar', function () {
        var keep = RS.Storage.loadResults().filter(function (r) { return !(r.grade === g && r.mode === 'normal'); });
        RS.Storage.clearResults(); RS.Storage.saveResults(keep);
        renderLeaderboard(g);
        toast('Resultados de ' + gradeName(g) + ' eliminados.', 'ok');
      });
    });
    document.addEventListener('keydown', function (e) {
      if (document.querySelector('dialog[open]')) return;
      var tag = (e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      var st = RS.State.get();
      if (st === 'INTRO' && e.key === 'Escape') { if (ui.intro) ui.intro.skip(); return; }
      if (!RS.State.isPlaying() || st === 'INTRO' || typing || e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key.toLowerCase();
      if (k === 'h') { e.preventDefault(); onHint(); }
      else if (k === 'k') { e.preventDefault(); onAbility(); }
      else if (k === 'm') { e.preventDefault(); handleAction('map'); }
      else if (k === 'l') { e.preventDefault(); handleAction('spellbook'); }
      else if (k === 'p') { e.preventDefault(); handleAction('powers'); }
      else if (/^[1-9]$/.test(e.key) && ui.comp && ui.comp.selectByIndex && !ui.busy) {
        var q = G.currentQuestion();
        if (q && G.session.progress[q.id].status === 'pending') { e.preventDefault(); ui.comp.selectByIndex(Number(e.key) - 1); }
      }
    });
    try {
      window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', applyPrefs);
    } catch (err) { /* navegadores antiguos */ }
  }

  /* ======================================================================
     API pública para otros módulos
     ====================================================================== */
  RS.UI = {
    toast: toast,
    confirm: confirmDialog,
    announce: announce,
    prefs: function () { return prefs; },
    setPref: setPref,
    showStoredResult: function (r) { showResults(r, true); },
    startPractice: startPractice,
    _ui: ui
  };

  /* ======================================================================
     Arranque
     ====================================================================== */
  function boot() {
    prefs = RS.Storage.loadPrefs();
    RS.Audio.init(prefs);
    RS.FX.init();
    applyPrefs();
    iconFill();
    $('menu-logo').innerHTML = RS.Art.logo();
    $('credits-version').textContent = C.version;
    $('storage-warning').hidden = RS.Storage.available;
    bindSettings(); bindSetup(); bindCharacters(); bindDialogs(); bindGlobal();
    RS.World.mount({ stage: $('stage'), layer: $('world-layer'), player: $('stage-player'), guardian: $('stage-guardian') });
    document.querySelectorAll('.screen').forEach(function (s) { if (!s.classList.contains('is-active')) s.hidden = true; });
    document.body.classList.remove('is-booting');
    // v1.4: juego instalable y jugable sin conexión (solo por http/https, no con file://)
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      var hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('sw.js').catch(function () { /* sin caché sin conexión: el juego sigue funcionando */ });
      // Versión nueva instalada: se recarga una vez si no hay una partida en curso
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadController || ui.reloadedForUpdate) return;
        ui.reloadedForUpdate = true;
        if (!RS.State.isPlaying()) location.reload();
      });
    }
    RS.State.go('MAIN_MENU');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.RS = window.RS || {});

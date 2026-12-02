/* =========================================================================
   RAZONA STEM — interactions.js
   Componentes interactivos reutilizables (sección 23):
     A lock      Cerradura numérica (teclado en pantalla + campo accesible)
     B runes     Runas de selección (radiogroup con flechas y números)
     C ordering  Ordenamiento de instrucciones (arrastrar y soltar con
                 puntero + botones subir/bajar como alternativa)
     D lab       Laboratorio virtual (deslizador, botones ±, vaso que se llena)
     E balance   Balanza / palanca mágica (elegir pesos)
     F circuit   Circuitos mágicos (interruptores)
     G maze      Laberinto de instrucciones (programar movimientos)
     H graph     Interpretación gráfica (marcador sobre una función)
     I combate   Envoltorio del modo batalla (lo aplica main.js)
     J multi     Selección múltiple de razonamientos
   También: numeric (entrada numérica) y slider (mecanismo de poleas).
   Todos funcionan con ratón, teclado y pantalla táctil.

   RS.Visuals.render(q): ilustración funcional del problema (no decorativa).
   ========================================================================= */
(function (RS) {
  'use strict';

  var h = RS.util.h;
  var RUNES = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ'];
  var LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  var uidN = 0;
  function uid(p) { uidN += 1; return (p || 'c') + '-' + uidN; }

  function svgEl(markup, cls) {
    var d = h('div', { className: 'mech-svg ' + (cls || ''), 'aria-hidden': 'true' });
    d.innerHTML = markup; // SVG generado por el propio juego con datos internos
    return d;
  }

  function optText(q, id) {
    for (var i = 0; i < q.options.length; i++) if (q.options[i].id === id) return q.options[i];
    return { id: id, text: id };
  }

  /* ======================================================================
     Componentes de respuesta
     ====================================================================== */
  var COMPONENTS = {};

  /* ---------- Entrada numérica ---------- */
  function numericField(q, ctx, opts) {
    opts = opts || {};
    var id = uid('num');
    var input = h('input', { id: id, className: 'rune-input', type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false',
      maxlength: '16', 'aria-describedby': ctx.describedBy || null, placeholder: opts.placeholder || 'Escribe tu respuesta' });
    input.addEventListener('input', function () { ctx.onChange && ctx.onChange(); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); ctx.onSubmit && ctx.onSubmit(); } });
    var label = h('label', { className: 'field-label', 'for': id, text: opts.label || 'Tu respuesta' });
    var unit = q.unit ? h('span', { className: 'unit-tag', text: q.unit }) : null;
    var row = h('div', { className: 'numeric-row' }, [input, unit]);
    var note = h('p', { className: 'field-note', text: 'Puedes usar coma o punto decimal (7,5 o 7.5).' });
    return { el: h('div', { className: 'numeric-field' }, [label, row, note]), input: input };
  }

  COMPONENTS.numeric = function (q, ctx) {
    var f = numericField(q, ctx);
    return {
      el: h('div', { className: 'cmp cmp-numeric' }, f.el),
      getAnswer: function () { return f.input.value; },
      setDisabled: function (d) { f.input.disabled = d; },
      focus: function () { f.input.focus(); },
      markResult: function () {}
    };
  };

  /* ---------- A. Cerradura numérica ---------- */
  COMPONENTS.lock = function (q, ctx) {
    var f = numericField(q, ctx, { label: 'Combinación de la cerradura', placeholder: '?' });
    var lockSvg = svgEl('<svg viewBox="0 0 120 130"><path class="lock-shackle" d="M30 60 L30 36 Q60 -4 90 36 L90 60" stroke="#B08D57" stroke-width="12" fill="none"/>' +
      '<rect x="14" y="56" width="92" height="70" rx="12" fill="#8B6A2E" stroke="#D4AF37" stroke-width="3"/>' +
      '<circle cx="60" cy="86" r="10" fill="#1B140C"/><rect x="56" y="90" width="8" height="22" fill="#1B140C"/>' +
      '<g class="lock-runes" fill="#FFD76A" font-size="12" text-anchor="middle"><text x="30" y="120">ᚠ</text><text x="90" y="120">ᛟ</text></g></svg>', 'lock-svg');
    var display = h('output', { className: 'lock-display', 'aria-hidden': 'true', text: '—' });
    function sync() { display.textContent = f.input.value || '—'; }
    f.input.addEventListener('input', sync);
    var keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', ',', '0', '⌫'];
    var pad = h('div', { className: 'keypad', role: 'group', 'aria-label': 'Teclado de la cerradura' });
    var buttons = [];
    keys.forEach(function (k) {
      var b = h('button', { type: 'button', className: 'key', text: k, 'aria-label': k === '⌫' ? 'Borrar' : (k === ',' ? 'Coma decimal' : 'Dígito ' + k) });
      b.addEventListener('click', function () {
        if (f.input.disabled) return;
        if (k === '⌫') f.input.value = f.input.value.slice(0, -1);
        else if (f.input.value.length < 12) f.input.value += k;
        sync();
        if (RS.Audio) RS.Audio.play('click');
        ctx.onChange && ctx.onChange();
      });
      buttons.push(b); pad.appendChild(b);
    });
    var root = h('div', { className: 'cmp cmp-lock' }, [h('div', { className: 'lock-visual' }, [lockSvg, display]), h('div', { className: 'lock-controls' }, [f.el, pad])]);
    return {
      el: root,
      getAnswer: function () { return f.input.value; },
      setDisabled: function (d) { f.input.disabled = d; buttons.forEach(function (b) { b.disabled = d; }); },
      focus: function () { f.input.focus(); },
      markResult: function (ok) { root.classList.toggle('unlocked', !!ok); }
    };
  };

  /* ---------- B. Runas de selección ---------- */
  COMPONENTS.runes = function (q, ctx) {
    var order = ctx.order;
    var selected = null;
    var isList = q.layout === 'list';
    var group = h('div', { className: 'rune-group' + (isList ? ' rune-list' : ''), role: 'radiogroup', 'aria-label': 'Alternativas', 'aria-describedby': ctx.describedBy || null });
    var items = [];
    order.forEach(function (id, i) {
      var o = optText(q, id);
      // Letra de la alternativa (A, B, C, D) dentro de una runa; el número indica la tecla rápida.
      var glyph = h('span', { className: 'rune-glyph', 'aria-hidden': 'true' }, [
        h('span', { className: 'rg-rune', text: RUNES[i % RUNES.length] }), h('span', { className: 'rg-letter', text: LETTERS[i] || String(i + 1) })]);
      var num = h('span', { className: 'rune-key', 'aria-hidden': 'true', text: String(i + 1) });
      var txt = h(o.code ? 'code' : 'span', { className: 'rune-text', text: o.text });
      var b = h('button', { type: 'button', className: 'rune-option', role: 'radio', 'aria-checked': 'false', 'aria-label': 'Alternativa ' + (LETTERS[i] || i + 1) + ': ' + o.text,
        tabindex: i === 0 ? '0' : '-1', dataset: { id: id }, style: '--i:' + i }, [glyph, txt, num]);
      b.addEventListener('click', function () { choose(id); if (selected === id && ctx.onPick) ctx.onPick(id); });
      b.addEventListener('keydown', function (e) {
        var idx = items.indexOf(b), next = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = idx + 1;
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = idx - 1;
        if (next !== null) {
          e.preventDefault();
          var n = (next + items.length) % items.length, guard = 0;
          while (items[n].disabled && guard++ < items.length) n = (n + (next > idx ? 1 : -1) + items.length) % items.length;
          items[n].focus(); choose(items[n].dataset.id);
        }
        if (e.key === 'Enter' && selected) { e.preventDefault(); ctx.onSubmit && ctx.onSubmit(); }
      });
      items.push(b); group.appendChild(b);
    });
    function choose(id) {
      var target = null;
      items.forEach(function (b) {
        var on = b.dataset.id === id && !b.disabled;
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
        if (on) target = b;
      });
      if (!target) return;
      selected = id;
      if (RS.Audio) RS.Audio.play('click');
      ctx.onChange && ctx.onChange();
    }
    (ctx.eliminated || []).forEach(function (id) { eliminate(id); });
    function eliminate(id) {
      items.forEach(function (b) {
        if (b.dataset.id === id) {
          b.disabled = true; b.classList.add('eliminated'); b.setAttribute('aria-checked', 'false');
          b.setAttribute('aria-label', optText(q, id).text + ' (descartada por Lumos)');
          if (selected === id) selected = null;
        }
      });
      if (!items.some(function (b) { return b.tabIndex === 0 && !b.disabled; })) {
        var first = items.filter(function (b) { return !b.disabled; })[0];
        if (first) first.tabIndex = 0;
      }
    }
    return {
      el: h('div', { className: 'cmp cmp-runes' }, group),
      getAnswer: function () { return selected; },
      selectByIndex: function (i) { if (items[i] && !items[i].disabled) { items[i].focus(); choose(items[i].dataset.id); } },
      setDisabled: function (d) { items.forEach(function (b) { if (!b.classList.contains('eliminated')) b.disabled = d; }); },
      eliminate: eliminate,
      focus: function (opts) { var f = items.filter(function (b) { return b.tabIndex === 0; })[0] || items[0]; if (f) f.focus(opts); },
      markResult: function (ok, correctId) {
        items.forEach(function (b) {
          if (b.dataset.id === selected) b.classList.add(ok ? 'is-right' : 'is-wrong');
          if (correctId && !ok && b.dataset.id === correctId) b.classList.add('is-solution');
        });
      },
      clearMarks: function () { items.forEach(function (b) { b.classList.remove('is-right', 'is-wrong'); }); }
    };
  };

  /* ---------- J. Selección múltiple ---------- */
  COMPONENTS.multi = function (q, ctx) {
    var sel = {};
    var group = h('div', { className: 'multi-group', role: 'group', 'aria-label': 'Selecciona todas las alternativas necesarias', 'aria-describedby': ctx.describedBy || null });
    var items = [];
    ctx.order.forEach(function (id, i) {
      var o = optText(q, id);
      var gem = svgEl('<svg viewBox="-20 -34 40 66"><path d="M0 -30 L16 -10 L10 28 L-10 28 L-16 -10 Z" fill="' + (o.color || '#D4AF37') + '"/><path d="M0 -30 L6 -10 L0 28 L-6 -10 Z" fill="#fff" opacity=".35"/></svg>', 'gem');
      var b = h('button', { type: 'button', className: 'multi-option', role: 'checkbox', 'aria-checked': 'false', dataset: { id: id } },
        [h('span', { className: 'rune-key', 'aria-hidden': 'true', text: String(i + 1) }), gem, h('span', { className: 'rune-text', text: o.text }), h('span', { className: 'check', 'aria-hidden': 'true' })]);
      b.addEventListener('click', function () { toggle(id); });
      items.push(b); group.appendChild(b);
    });
    function toggle(id) {
      sel[id] = !sel[id];
      items.forEach(function (b) { if (b.dataset.id === id) b.setAttribute('aria-checked', sel[id] ? 'true' : 'false'); });
      if (RS.Audio) RS.Audio.play('click');
      ctx.onChange && ctx.onChange();
    }
    function eliminate(id) {
      items.forEach(function (b) { if (b.dataset.id === id) { b.disabled = true; b.classList.add('eliminated'); sel[id] = false; b.setAttribute('aria-checked', 'false'); } });
    }
    (ctx.eliminated || []).forEach(eliminate);
    return {
      el: h('div', { className: 'cmp cmp-multi' }, [h('p', { className: 'field-note', text: 'Puedes marcar varias opciones. Pulsa de nuevo para desmarcar.' }), group]),
      getAnswer: function () { return Object.keys(sel).filter(function (k) { return sel[k]; }); },
      selectByIndex: function (i) { if (items[i] && !items[i].disabled) { items[i].focus(); toggle(items[i].dataset.id); } },
      setDisabled: function (d) { items.forEach(function (b) { if (!b.classList.contains('eliminated')) b.disabled = d; }); },
      eliminate: eliminate,
      focus: function () { if (items[0]) items[0].focus(); },
      markResult: function (ok) { group.classList.add(ok ? 'is-right' : 'is-wrong'); setTimeout(function () { group.classList.remove('is-wrong'); }, 900); }
    };
  };

  /* ---------- C. Ordenamiento de instrucciones ---------- */
  COMPONENTS.ordering = function (q, ctx) {
    var order = ctx.order.slice();
    var list = h('ol', { className: 'order-list', 'aria-label': 'Instrucciones del algoritmo (usa los botones para reordenar)', 'aria-describedby': ctx.describedBy || null });
    var live = h('p', { className: 'sr-only', 'aria-live': 'polite' });
    var disabled = false;
    var machine = svgEl(RS.Art.gear(40, 40, 26, 10, '#B08D57', 'order-gear').replace('<g transform', '<svg viewBox="0 0 80 80"><g transform') + '</svg>', 'order-machine');

    function render(focusId, focusWhich) {
      RS.util.clear(list);
      order.forEach(function (id, i) {
        var o = optText(q, id);
        var up = h('button', { type: 'button', className: 'mini-btn', 'aria-label': 'Subir: ' + o.text, text: '▲', disabled: disabled || i === 0 });
        var down = h('button', { type: 'button', className: 'mini-btn', 'aria-label': 'Bajar: ' + o.text, text: '▼', disabled: disabled || i === order.length - 1 });
        up.addEventListener('click', function () { move(i, -1, 'up'); });
        down.addEventListener('click', function () { move(i, 1, 'down'); });
        var handle = h('span', { className: 'drag-handle', 'aria-hidden': 'true', title: 'Arrastra para mover', text: '⠿' });
        var li = h('li', { className: 'order-item', dataset: { id: id } },
          [handle, h('span', { className: 'order-num', 'aria-hidden': 'true', text: String(i + 1) }), h('span', { className: 'order-text', text: o.text }), h('span', { className: 'order-btns' }, [up, down])]);
        attachDrag(li, handle);
        list.appendChild(li);
        if (focusId === id) setTimeout(function () { (focusWhich === 'up' && !up.disabled ? up : (!down.disabled ? down : up)).focus(); }, 0);
      });
    }
    function move(i, dir, which) {
      var j = i + dir;
      if (j < 0 || j >= order.length || disabled) return;
      var t = order[i]; order[i] = order[j]; order[j] = t;
      live.textContent = optText(q, t).text + ' ahora está en la posición ' + (j + 1) + '.';
      if (RS.Audio) RS.Audio.play('click');
      render(t, which);
      ctx.onChange && ctx.onChange();
    }
    // Arrastrar y soltar con eventos de puntero (ratón y táctil).
    function attachDrag(li, handle) {
      handle.addEventListener('pointerdown', function (e) {
        if (disabled) return;
        e.preventDefault();
        var id = li.dataset.id;
        li.classList.add('dragging');
        handle.setPointerCapture && handle.setPointerCapture(e.pointerId);
        function onMove(ev) {
          var y = ev.clientY;
          var others = Array.prototype.slice.call(list.children);
          var from = order.indexOf(id), to = from;
          others.forEach(function (n, idx) {
            var r = n.getBoundingClientRect();
            if (y > r.top && y < r.bottom) to = idx;
          });
          if (to !== from) {
            order.splice(from, 1); order.splice(to, 0, id);
            render();
            var nli = list.querySelector('[data-id="' + id + '"]');
            if (nli) nli.classList.add('dragging');
          }
        }
        function onUp() {
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onUp);
          handle.removeEventListener('pointercancel', onUp);
          render();
          ctx.onChange && ctx.onChange();
        }
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onUp);
      });
    }
    render();
    var root = h('div', { className: 'cmp cmp-ordering' }, [h('p', { className: 'field-note', text: 'Arrastra los bloques por el asa ⠿ o usa los botones ▲ ▼.' }), list, machine, live]);
    return {
      el: root,
      getAnswer: function () { return order.slice(); },
      setDisabled: function (d) { disabled = d; render(); },
      focus: function () { var b = list.querySelector('button:not([disabled])'); if (b) b.focus(); },
      markResult: function (ok) {
        if (!ok) { RS.FX && RS.FX.shake(list); return; }
        // la máquina ejecuta visualmente las instrucciones, una por una
        root.classList.add('executing');
        Array.prototype.forEach.call(list.children, function (li, i) {
          setTimeout(function () { li.classList.add('exec'); if (RS.Audio) RS.Audio.play('mechanism'); }, 250 + i * 420);
        });
      }
    };
  };

  /* ---------- D. Laboratorio virtual ---------- */
  COMPONENTS.lab = function (q, ctx) {
    var cfg = q.lab || { min: 0, max: 20, step: 1, label: 'Cantidad', unit: q.unit };
    var value = cfg.min;
    var touched = false;
    var id = uid('lab');
    var beaker = svgEl('<svg viewBox="0 0 120 160"><defs><clipPath id="' + id + 'clip"><path d="M24 20 L96 20 L96 140 Q96 150 86 150 L34 150 Q24 150 24 140 Z"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + 'clip)"><rect class="lab-liquid" x="20" y="150" width="80" height="0" fill="var(--potion, #10B981)"/></g>' +
      '<path d="M18 16 L102 16 M24 20 L24 140 Q24 150 34 150 L86 150 Q96 150 96 140 L96 20" fill="none" stroke="#BFD6EA" stroke-width="3"/>' +
      '<g stroke="#BFD6EA" stroke-width="1.5" opacity=".6"><path d="M24 50 L36 50 M24 80 L36 80 M24 110 L36 110"/></g></svg>', 'beaker');
    var liquid = beaker.querySelector('.lab-liquid');
    var out = h('output', { className: 'lab-value', 'for': id, text: '—' });
    var range = h('input', { id: id, type: 'range', className: 'magic-range', min: String(cfg.min), max: String(cfg.max), step: String(cfg.step), value: String(cfg.min), 'aria-label': cfg.label + ' (' + cfg.unit + ')' });
    var minus = h('button', { type: 'button', className: 'step-btn', 'aria-label': 'Disminuir', text: '−' });
    var plus = h('button', { type: 'button', className: 'step-btn', 'aria-label': 'Aumentar', text: '+' });
    function set(v) {
      value = RS.util.clamp(Math.round(v / cfg.step) * cfg.step, cfg.min, cfg.max);
      range.value = String(value);
      touched = true;
      out.textContent = RS.util.formatNumber(value) + ' ' + cfg.unit;
      var frac = (value - cfg.min) / (cfg.max - cfg.min || 1);
      liquid.setAttribute('y', String(150 - frac * 128));
      liquid.setAttribute('height', String(frac * 128));
      ctx.onChange && ctx.onChange();
    }
    range.addEventListener('input', function () { set(parseFloat(range.value)); });
    range.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); ctx.onSubmit && ctx.onSubmit(); } });
    minus.addEventListener('click', function () { set(value - cfg.step); if (RS.Audio) RS.Audio.play('bubble'); });
    plus.addEventListener('click', function () { set(value + cfg.step); if (RS.Audio) RS.Audio.play('bubble'); });
    var root = h('div', { className: 'cmp cmp-lab' }, [beaker, h('div', { className: 'lab-controls' }, [
      h('label', { className: 'field-label', 'for': id, text: cfg.label }), h('div', { className: 'stepper' }, [minus, range, plus]), out])]);
    return {
      el: root,
      getAnswer: function () { return touched ? String(value) : ''; },
      setDisabled: function (d) { range.disabled = d; minus.disabled = d; plus.disabled = d; },
      focus: function () { range.focus(); },
      markResult: function (ok) { root.classList.add(ok ? 'is-right' : 'is-wrong'); setTimeout(function () { root.classList.remove('is-wrong'); }, 1200); }
    };
  };

  /* ---------- Deslizador de mecanismo (poleas) ---------- */
  COMPONENTS.slider = function (q, ctx) {
    var cfg = q.slider;
    var value = cfg.min, touched = false;
    var id = uid('sl');
    var vis = svgEl('<svg viewBox="0 0 220 200">' +
      '<rect x="20" y="8" width="180" height="10" fill="#4A2E18"/>' +
      '<circle cx="110" cy="44" r="20" fill="#2A2F4A" stroke="#B08D57" stroke-width="4"/><path d="M110 18 L110 24" stroke="#B08D57" stroke-width="4"/>' +
      '<circle class="pulley-low" cx="110" cy="120" r="16" fill="#2A2F4A" stroke="#B08D57" stroke-width="4"/>' +
      '<g class="rope" stroke="#E9D8B0" stroke-width="3"><path d="M90 44 L94 120"/><path d="M130 44 L126 120"/><path d="M90 44 L90 18"/></g>' +
      '<g class="pulley-load"><path d="M110 136 L110 150" stroke="#E9D8B0" stroke-width="3"/><rect x="76" y="150" width="68" height="40" rx="6" fill="#5B3A1E" stroke="#D4AF37" stroke-width="2"/>' +
      '<text x="110" y="176" text-anchor="middle" fill="#F5E6C8" font-size="15">' + (cfg.load || 200) + ' N</text></g>' +
      '<g class="force-arrow"><path class="force-line" d="M160 44 L160 60" stroke="#38BDF8" stroke-width="5"/><path class="force-head" d="M152 60 L168 60 L160 72 Z" fill="#38BDF8"/></g>' +
      '<path d="M130 44 Q150 30 160 44" stroke="#E9D8B0" stroke-width="3" fill="none"/></svg>', 'pulley-svg');
    var line = vis.querySelector('.force-line'), head = vis.querySelector('.force-head');
    var out = h('output', { className: 'lab-value', 'for': id, text: '—' });
    var range = h('input', { id: id, type: 'range', className: 'magic-range', min: String(cfg.min), max: String(cfg.max), step: String(cfg.step), value: String(cfg.min), 'aria-label': cfg.label + ' en ' + cfg.unit });
    var minus = h('button', { type: 'button', className: 'step-btn', 'aria-label': 'Disminuir fuerza', text: '−' });
    var plus = h('button', { type: 'button', className: 'step-btn', 'aria-label': 'Aumentar fuerza', text: '+' });
    function set(v) {
      value = RS.util.clamp(v, cfg.min, cfg.max);
      range.value = String(value); touched = true;
      out.textContent = RS.util.formatNumber(value) + ' ' + cfg.unit;
      var len = 16 + (value / cfg.max) * 100;
      line.setAttribute('d', 'M160 44 L160 ' + (44 + len));
      head.setAttribute('d', 'M152 ' + (44 + len) + ' L168 ' + (44 + len) + ' L160 ' + (56 + len) + ' Z');
      ctx.onChange && ctx.onChange();
    }
    range.addEventListener('input', function () { set(parseFloat(range.value)); });
    range.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); ctx.onSubmit && ctx.onSubmit(); } });
    minus.addEventListener('click', function () { set(value - cfg.step); });
    plus.addEventListener('click', function () { set(value + cfg.step); });
    var root = h('div', { className: 'cmp cmp-slider' }, [vis, h('div', { className: 'lab-controls' }, [
      h('label', { className: 'field-label', 'for': id, text: cfg.label }), h('div', { className: 'stepper' }, [minus, range, plus]), out])]);
    return {
      el: root,
      getAnswer: function () { return touched ? String(value) : ''; },
      setDisabled: function (d) { range.disabled = d; minus.disabled = d; plus.disabled = d; },
      focus: function () { range.focus(); },
      markResult: function (ok) {
        root.classList.remove('lift', 'slip'); void root.offsetWidth;
        root.classList.add(ok ? 'lift' : 'slip');
      }
    };
  };

  /* ---------- E. Balanza mágica ---------- */
  COMPONENTS.balance = function (q, ctx) {
    var b = q.balance;
    var chosen = null;
    var vis = svgEl('<svg viewBox="0 0 320 170">' +
      '<path d="M160 120 L140 160 L180 160 Z" fill="#B08D57"/>' +
      '<g class="beam" style="transform-origin:160px 118px">' +
      '<rect x="20" y="112" width="280" height="10" rx="4" fill="#6B4A2A"/>' +
      [1, 2, 3, 4].map(function (m) { return '<path d="M' + (160 - m * 32) + ' 112 L' + (160 - m * 32) + ' 104 M' + (160 + m * 32) + ' 112 L' + (160 + m * 32) + ' 104" stroke="#F5E6C8" stroke-width="2"/>' +
        '<text x="' + (160 - m * 32) + '" y="138" fill="#F5E6C8" font-size="10" text-anchor="middle">' + m + ' m</text><text x="' + (160 + m * 32) + '" y="138" fill="#F5E6C8" font-size="10" text-anchor="middle">' + m + ' m</text>'; }).join('') +
      '<g transform="translate(' + (160 - b.left.distance * 32) + ',112)"><rect x="-20" y="-40" width="40" height="40" rx="4" fill="#8B5CF6"/><text y="-15" text-anchor="middle" fill="#fff" font-size="12">' + b.left.force + ' N</text></g>' +
      '<g class="right-weight" transform="translate(' + (160 + b.rightDistance * 32) + ',112)"><rect x="-18" y="-36" width="36" height="36" rx="18" fill="#38BDF8" opacity=".25" stroke="#38BDF8" stroke-dasharray="4 3"/><text class="rw-label" y="-13" text-anchor="middle" fill="#F5E6C8" font-size="12">?</text></g>' +
      '</g><text class="beam-lock" x="160" y="22" text-anchor="middle" fill="#A78BFA" font-size="12">Palanca bloqueada hasta confirmar</text></svg>', 'balance-svg');
    var beam = vis.querySelector('.beam');
    var rwLabel = vis.querySelector('.rw-label');
    var group = h('div', { className: 'weight-group', role: 'radiogroup', 'aria-label': 'Fuerza a colocar a ' + b.rightDistance + ' metros' });
    var items = [];
    b.weights.forEach(function (w, i) {
      var btn = h('button', { type: 'button', className: 'weight-btn', role: 'radio', 'aria-checked': 'false', tabindex: i === 0 ? '0' : '-1', dataset: { w: String(w) } },
        [h('span', { className: 'rune-key', 'aria-hidden': 'true', text: String(i + 1) }), h('span', { text: w + ' N' })]);
      btn.addEventListener('click', function () { choose(w); });
      btn.addEventListener('keydown', function (e) {
        var idx = items.indexOf(btn), n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (idx + 1) % items.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (idx - 1 + items.length) % items.length;
        if (n !== null) { e.preventDefault(); items[n].focus(); choose(b.weights[n]); }
        if (e.key === 'Enter' && chosen !== null) { e.preventDefault(); ctx.onSubmit && ctx.onSubmit(); }
      });
      items.push(btn); group.appendChild(btn);
    });
    function choose(w) {
      chosen = w;
      items.forEach(function (x) { var on = Number(x.dataset.w) === w; x.setAttribute('aria-checked', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1; });
      rwLabel.textContent = w + ' N';
      if (RS.Audio) RS.Audio.play('click');
      ctx.onChange && ctx.onChange();
    }
    var root = h('div', { className: 'cmp cmp-balance' }, [vis, h('p', { className: 'field-label', text: 'Elige el peso que colocarás a ' + b.rightDistance + ' m del apoyo:' }), group]);
    return {
      el: root,
      getAnswer: function () { return chosen === null ? '' : String(chosen); },
      selectByIndex: function (i) { if (items[i]) { items[i].focus(); choose(b.weights[i]); } },
      setDisabled: function (d) { items.forEach(function (x) { x.disabled = d; }); },
      focus: function () { (items.filter(function (x) { return x.tabIndex === 0; })[0] || items[0]).focus(); },
      markResult: function (ok) {
        var tl = b.left.force * b.left.distance, tr = (chosen || 0) * b.rightDistance;
        var ang = ok ? 0 : (tl > tr ? -10 : 10);
        root.classList.add('released');
        beam.style.transform = 'rotate(' + ang + 'deg)';
        root.classList.toggle('is-right', !!ok);
      }
    };
  };

  /* ---------- F. Circuitos mágicos ---------- */
  COMPONENTS.circuit = function (q, ctx) {
    var state = {};
    q.switches.forEach(function (s) { state[s.id] = false; });
    var vis = svgEl('<svg viewBox="0 0 320 140">' +
      '<path d="M20 70 L80 70 M140 70 L180 70 M240 70 L270 70 L270 120 L20 120 L20 70" stroke="#B08D57" stroke-width="4" fill="none"/>' +
      '<rect x="8" y="84" width="24" height="30" fill="#2A2F4A" stroke="#D4AF37"/><text x="20" y="104" text-anchor="middle" fill="#FFD76A" font-size="12">+</text>' +
      '<g class="sw sw-A"><circle cx="80" cy="70" r="5" fill="#D4AF37"/><circle cx="140" cy="70" r="5" fill="#D4AF37"/><path class="sw-lever" d="M80 70 L134 46" stroke="#F5E6C8" stroke-width="5" stroke-linecap="round"/><text x="110" y="98" text-anchor="middle" fill="#F5E6C8" font-size="14">A</text></g>' +
      '<g class="sw sw-B"><circle cx="180" cy="70" r="5" fill="#D4AF37"/><circle cx="240" cy="70" r="5" fill="#D4AF37"/><path class="sw-lever" d="M180 70 L234 46" stroke="#F5E6C8" stroke-width="5" stroke-linecap="round"/><text x="210" y="98" text-anchor="middle" fill="#F5E6C8" font-size="14">B</text></g>' +
      '<g class="lamp" transform="translate(270,46)"><circle class="lamp-glow" r="30" fill="#FFD76A" opacity="0"/><circle r="16" fill="#3A3F55" stroke="#D4AF37" stroke-width="3" class="lamp-bulb"/><path d="M-6 0 Q0 -8 6 0" stroke="#D4AF37" fill="none"/></g></svg>', 'circuit-svg');
    var group = h('div', { className: 'switch-group', role: 'group', 'aria-label': 'Interruptores del circuito' });
    var btns = [];
    q.switches.forEach(function (s, i) {
      var b = h('button', { type: 'button', className: 'switch-btn', role: 'switch', 'aria-checked': 'false', dataset: { id: s.id } },
        [h('span', { className: 'rune-key', 'aria-hidden': 'true', text: String(i + 1) }), h('span', { className: 'switch-track', 'aria-hidden': 'true' }, h('span', { className: 'switch-thumb' })),
          h('span', { className: 'switch-label', text: s.label }), h('span', { className: 'switch-state', text: 'Apagado' })]);
      b.addEventListener('click', function () { toggle(s.id); });
      btns.push(b); group.appendChild(b);
    });
    function toggle(id) {
      state[id] = !state[id];
      btns.forEach(function (b) {
        if (b.dataset.id !== id) return;
        b.setAttribute('aria-checked', state[id] ? 'true' : 'false');
        b.querySelector('.switch-state').textContent = state[id] ? 'Encendido' : 'Apagado';
      });
      var lever = vis.querySelector('.sw-' + id + ' .sw-lever');
      if (lever) lever.setAttribute('d', state[id] ? (id === 'A' ? 'M80 70 L140 70' : 'M180 70 L240 70') : (id === 'A' ? 'M80 70 L134 46' : 'M180 70 L234 46'));
      if (RS.Audio) RS.Audio.play('click');
      ctx.onChange && ctx.onChange();
    }
    var root = h('div', { className: 'cmp cmp-circuit' }, [vis, h('p', { className: 'field-note', text: 'La lámpara se probará cuando confirmes tu configuración.' }), group]);
    return {
      el: root,
      getAnswer: function () { var o = {}; for (var k in state) o[k] = state[k]; return o; },
      selectByIndex: function (i) { if (btns[i]) { btns[i].focus(); toggle(btns[i].dataset.id); } },
      setDisabled: function (d) { btns.forEach(function (b) { b.disabled = d; }); },
      focus: function () { if (btns[0]) btns[0].focus(); },
      markResult: function (ok) { root.classList.toggle('lamp-on', !!ok); if (!ok) { root.classList.add('lamp-fail'); setTimeout(function () { root.classList.remove('lamp-fail'); }, 900); } }
    };
  };

  /* ---------- H. Interpretación gráfica ---------- */
  COMPONENTS.graph = function (q, ctx) {
    var g = q.graph;
    var x = g.xMin, touched = false;
    var id = uid('gr');
    function E(v) { return g.a * v * v + g.b * v + g.c; }
    var maxE = 0;
    for (var t = g.xMin; t <= g.xMax; t += 0.25) maxE = Math.max(maxE, E(t));
    var W = 320, Hh = 200, pad = 30;
    function sx(v) { return pad + (v - g.xMin) / (g.xMax - g.xMin) * (W - pad * 2); }
    function sy(v) { return Hh - pad - v / (maxE * 1.15) * (Hh - pad * 2); }
    var path = '';
    for (var k = 0; k <= 64; k++) { var xv = g.xMin + (g.xMax - g.xMin) * k / 64; path += (k ? 'L' : 'M') + sx(xv).toFixed(1) + ' ' + sy(E(xv)).toFixed(1) + ' '; }
    var ticks = '';
    for (var i = g.xMin; i <= g.xMax; i++) ticks += '<path d="M' + sx(i) + ' ' + (Hh - pad) + ' L' + sx(i) + ' ' + (Hh - pad + 5) + '" stroke="#F5E6C8"/><text x="' + sx(i) + '" y="' + (Hh - pad + 18) + '" fill="#F5E6C8" font-size="11" text-anchor="middle">' + i + '</text>';
    var vis = svgEl('<svg viewBox="0 0 ' + W + ' ' + Hh + '">' +
      '<path d="M' + pad + ' ' + (Hh - pad) + ' L' + (W - pad + 8) + ' ' + (Hh - pad) + ' M' + pad + ' ' + (Hh - pad) + ' L' + pad + ' ' + (pad - 10) + '" stroke="#F5E6C8" stroke-width="1.5"/>' + ticks +
      '<text x="' + (W - pad + 4) + '" y="' + (Hh - pad - 6) + '" fill="#F5E6C8" font-size="12">x</text><text x="' + (pad + 6) + '" y="' + (pad - 12) + '" fill="#F5E6C8" font-size="12">E(x)</text>' +
      '<path d="' + path + '" stroke="#FFD76A" stroke-width="3" fill="none"/>' +
      '<g class="g-marker"><path class="g-drop" stroke="#38BDF8" stroke-dasharray="4 3"/><circle class="g-dot" r="7" fill="#38BDF8" stroke="#fff" stroke-width="2"/></g>' +
      '<text x="' + (W / 2) + '" y="16" fill="#A78BFA" font-size="12" text-anchor="middle">E(x) = −x² + 8x</text></svg>', 'graph-svg');
    var dot = vis.querySelector('.g-dot'), drop = vis.querySelector('.g-drop');
    var out = h('output', { className: 'lab-value', 'for': id, text: '—' });
    var range = h('input', { id: id, type: 'range', className: 'magic-range', min: String(g.xMin), max: String(g.xMax), step: String(g.step), value: String(g.xMin), 'aria-label': 'Valor de x del marcador' });
    function set(v) {
      x = RS.util.clamp(v, g.xMin, g.xMax); touched = true; range.value = String(x);
      out.textContent = 'x = ' + RS.util.formatNumber(x);
      dot.setAttribute('cx', sx(x)); dot.setAttribute('cy', sy(E(x)));
      drop.setAttribute('d', 'M' + sx(x) + ' ' + sy(E(x)) + ' L' + sx(x) + ' ' + (Hh - pad));
      ctx.onChange && ctx.onChange();
    }
    range.addEventListener('input', function () { set(parseFloat(range.value)); });
    range.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); ctx.onSubmit && ctx.onSubmit(); } });
    // también se puede arrastrar/tocar directamente sobre la gráfica
    vis.addEventListener('pointerdown', function (e) {
      if (range.disabled) return;
      var svg = vis.querySelector('svg');
      function at(ev) {
        var r = svg.getBoundingClientRect();
        var px = (ev.clientX - r.left) / r.width * W;
        var v = g.xMin + (px - pad) / (W - pad * 2) * (g.xMax - g.xMin);
        set(Math.round(v / g.step) * g.step);
      }
      at(e);
      function mv(ev) { at(ev); }
      function up() { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
    set(g.xMin); touched = false; out.textContent = 'x = —';
    var root = h('div', { className: 'cmp cmp-graph' }, [vis, h('div', { className: 'lab-controls' }, [h('label', { className: 'field-label', 'for': id, text: 'Mueve el marcador sobre la curva' }), range, out])]);
    return {
      el: root,
      getAnswer: function () { return touched ? String(x) : ''; },
      setDisabled: function (d) { range.disabled = d; },
      focus: function () { range.focus(); },
      markResult: function (ok) { root.classList.add(ok ? 'is-right' : 'is-wrong'); setTimeout(function () { root.classList.remove('is-wrong'); }, 1000); }
    };
  };

  /* ---------- G. Laberinto de instrucciones ---------- */
  COMPONENTS.maze = function (q, ctx) {
    var m = q.maze; // { size, start:[r,c], goal:[r,c], walls:[[r,c]...], maxSteps }
    var program = [];
    var grid = h('div', { className: 'maze-grid', style: { '--n': String(m.size) }, role: 'img', 'aria-label': 'Laberinto de ' + m.size + ' por ' + m.size + '. Inicio en fila ' + (m.start[0] + 1) + ', columna ' + (m.start[1] + 1) + '; meta en fila ' + (m.goal[0] + 1) + ', columna ' + (m.goal[1] + 1) + '.' });
    var cells = [];
    for (var r = 0; r < m.size; r++) for (var c = 0; c < m.size; c++) {
      var wall = m.walls.some(function (w) { return w[0] === r && w[1] === c; });
      var cls = 'maze-cell' + (wall ? ' wall' : '') + (r === m.goal[0] && c === m.goal[1] ? ' goal' : '');
      var cell = h('div', { className: cls });
      cells.push(cell); grid.appendChild(cell);
    }
    var token = h('div', { className: 'maze-token', 'aria-hidden': 'true' });
    grid.appendChild(token);
    function place(pos) { token.style.setProperty('--r', pos[0]); token.style.setProperty('--c', pos[1]); }
    place(m.start);
    var progList = h('ol', { className: 'maze-program', 'aria-label': 'Programa de movimientos' });
    var DIRS = { up: ['↑', 'Arriba'], down: ['↓', 'Abajo'], left: ['←', 'Izquierda'], right: ['→', 'Derecha'] };
    function renderProgram() {
      RS.util.clear(progList);
      program.forEach(function (d) { progList.appendChild(h('li', { text: DIRS[d][0], 'aria-label': DIRS[d][1] })); });
      ctx.onChange && ctx.onChange();
    }
    var ctrls = h('div', { className: 'maze-controls', role: 'group', 'aria-label': 'Añadir movimientos' });
    var btns = [];
    Object.keys(DIRS).forEach(function (d) {
      var b = h('button', { type: 'button', className: 'mini-btn maze-btn', 'aria-label': 'Añadir movimiento ' + DIRS[d][1], text: DIRS[d][0] });
      b.addEventListener('click', function () { if (program.length < (m.maxSteps || 12)) { program.push(d); renderProgram(); } });
      btns.push(b); ctrls.appendChild(b);
    });
    var undo = h('button', { type: 'button', className: 'mini-btn', text: 'Deshacer' });
    undo.addEventListener('click', function () { program.pop(); renderProgram(); });
    var clearB = h('button', { type: 'button', className: 'mini-btn', text: 'Borrar todo' });
    clearB.addEventListener('click', function () { program = []; place(m.start); renderProgram(); });
    btns.push(undo, clearB); ctrls.appendChild(undo); ctrls.appendChild(clearB);
    var root = h('div', { className: 'cmp cmp-maze' }, [grid, h('div', { className: 'maze-side' }, [ctrls, h('p', { className: 'field-label', text: 'Programa:' }), progList])]);
    return {
      el: root,
      getAnswer: function () { return program.slice(); },
      setDisabled: function (d) { btns.forEach(function (b) { b.disabled = d; }); },
      focus: function () { btns[0].focus(); },
      markResult: function (ok) {
        // ejecuta el programa paso a paso
        var path = RS.Interactions.simulateMaze(m, program).path;
        path.forEach(function (p, i) { setTimeout(function () { place(p); }, i * 260); });
        setTimeout(function () { root.classList.add(ok ? 'is-right' : 'is-wrong'); }, path.length * 260);
      }
    };
  };

  /* ======================================================================
     Ilustraciones funcionales (RS.Visuals)
     ====================================================================== */
  function chip(text, cls) { return '<g class="' + (cls || '') + '">' + text + '</g>'; }
  function runeStone(x, y, label, cls) {
    return '<g class="vis-stone ' + (cls || '') + '" transform="translate(' + x + ',' + y + ')"><path d="M-24 -26 L24 -26 L30 0 L24 26 L-24 26 L-30 0 Z" fill="#1E2A52" stroke="#D4AF37" stroke-width="2"/>' +
      '<text y="7" text-anchor="middle" fill="#FFD76A" font-size="20" font-family="Georgia,serif">' + label + '</text></g>';
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  var VIS = {};
  VIS.sequence = function (v) {
    var n = v.items.length + 1, w = n * 70 + 20, s = '';
    v.items.forEach(function (it, i) { s += runeStone(40 + i * 70, 40, it); });
    s += runeStone(40 + v.items.length * 70, 40, '?', 'vis-unknown');
    return '<svg viewBox="0 0 ' + w + ' 80">' + s + '</svg>';
  };
  VIS['binary-seq'] = function (v) {
    var s = '';
    v.items.concat(['?']).forEach(function (b, i) {
      var on = b === 1;
      s += '<g transform="translate(' + (36 + i * 52) + ',40)"><path d="M0 -24 L14 -8 L9 22 L-9 22 L-14 -8 Z" fill="' + (b === '?' ? 'none' : (on ? '#38BDF8' : '#1E2A52')) + '" stroke="#38BDF8" stroke-width="2"' + (b === '?' ? ' stroke-dasharray="4 3"' : '') + '/>' +
        '<text y="44" text-anchor="middle" fill="#F5E6C8" font-size="14">' + b + '</text></g>';
    });
    return '<svg viewBox="0 0 ' + (60 + 7 * 52) + ' 96">' + s + '</svg>';
  };
  VIS['binary-bits'] = function (v) {
    var s = '', vals = [8, 4, 2, 1];
    v.bits.forEach(function (b, i) {
      s += '<g transform="translate(' + (50 + i * 70) + ',44)"><path d="M0 -28 L16 -9 L10 26 L-10 26 L-16 -9 Z" fill="' + (b ? '#38BDF8' : '#1E2A52') + '" stroke="#38BDF8" stroke-width="2"/>' +
        '<text y="6" text-anchor="middle" fill="' + (b ? '#050814' : '#7DD3FC') + '" font-size="18" font-weight="700">' + b + '</text><text y="50" text-anchor="middle" fill="#A78BFA" font-size="11">posición ' + (3 - i) + '</text></g>';
    });
    return '<svg viewBox="0 0 330 104">' + s + '</svg>';
  };
  VIS.books = function (v) {
    var s = '';
    for (var i = 0; i < v.count; i++) s += '<g class="vis-float" style="animation-delay:' + (i * 0.4) + 's" transform="translate(' + (60 + i * 90) + ',50)"><path d="M-32 -22 L0 -14 L32 -22 L32 20 L0 28 L-32 20 Z" fill="#F5E6C8"/><path d="M0 -14 L0 28" stroke="#8B6A2E" stroke-width="3"/><text x="0" y="48" text-anchor="middle" fill="#FFD76A" font-size="14">?</text></g>';
    return '<svg viewBox="0 0 ' + (40 + v.count * 90) + ' 132">' + s + '<text x="' + (20 + v.count * 45) + '" y="126" text-anchor="middle" fill="#A78BFA" font-size="14">Total: ' + v.total + ' unidades</text></svg>';
  };
  VIS.syllogism = function (v) {
    return '<svg viewBox="0 0 360 120"><circle cx="150" cy="60" r="54" fill="#8B5CF6" opacity=".22" stroke="#A78BFA"/><text x="122" y="30" fill="#C4B5FD" font-size="11">Estantería</text>' +
      '<text x="122" y="44" fill="#C4B5FD" font-size="11">(encantados)</text><g transform="translate(160,74)"><path d="M-14 -10 L0 -6 L14 -10 L14 10 L0 14 L-14 10 Z" fill="#F5E6C8"/></g>' +
      '<text x="220" y="70" fill="#FFD76A" font-size="12">← libro de Hermione</text></svg>';
  };
  VIS['ratio-flasks'] = function (v) {
    function fl(x, lab, parts, val, col) {
      var s = '<g transform="translate(' + x + ',20)"><path d="M-14 0 L14 0 L14 30 L36 80 Q38 92 26 92 L-26 92 Q-38 92 -36 80 L-14 30 Z" fill="rgba(200,230,255,.1)" stroke="#BFD6EA" stroke-width="2"/>' +
        '<path d="M-30 64 L30 64 L36 80 Q38 92 26 92 L-26 92 Q-38 92 -36 80 Z" fill="' + col + '" opacity=".8"/>';
      for (var i = 0; i < parts; i++) s += '<rect x="' + (-30 + i * 22) + '" y="104" width="18" height="10" fill="' + col + '"/>';
      return s + '<text y="134" text-anchor="middle" fill="#F5E6C8" font-size="13">' + lab + ': ' + parts + ' partes</text><text y="152" text-anchor="middle" fill="#FFD76A" font-size="14">' + val + '</text></g>';
    }
    return '<svg viewBox="0 0 320 170">' + fl(90, v.a.label, v.a.parts, v.a.value, '#38BDF8') + '<text x="160" y="80" text-anchor="middle" fill="#D4AF37" font-size="22">:</text>' + fl(230, v.b.label, v.b.parts, v.b.value, '#10B981') + '</svg>';
  };
  VIS.plants = function () {
    var s = '';
    [['Luz', '#FFD76A'], ['Agua', '#38BDF8'], ['Tierra', '#8B6A2E'], ['Maceta', '#A78BFA']].forEach(function (p, i) {
      s += '<g transform="translate(' + (50 + i * 80) + ',30)"><circle r="18" fill="' + p[1] + '" opacity=".25" stroke="' + p[1] + '"/><text y="5" text-anchor="middle" fill="#F5E6C8" font-size="11">' + p[0] + '</text></g>';
    });
    s += '<g transform="translate(170,110)"><path d="M-22 0 L22 0 L16 30 L-16 30 Z" fill="#8B4513"/><path d="M0 0 C0 -30 -20 -40 -30 -36 C-24 -24 -10 -18 0 -14 M0 -6 C0 -36 20 -46 30 -40 C24 -28 10 -20 0 -16" stroke="#22C55E" stroke-width="4" fill="#16A34A"/><text x="60" y="10" fill="#A7F3D0" font-size="12">Crecimiento = ?</text></g>';
    return '<svg viewBox="0 0 340 150">' + s + '</svg>';
  };
  VIS['heat-cauldron'] = function () {
    return '<svg viewBox="0 0 300 140"><path d="M60 40 Q50 120 130 124 Q210 120 200 40 Z" fill="#2A2A33" stroke="#555" stroke-width="3"/>' +
      '<path d="M200 60 L260 50" stroke="url(#hgrad)" stroke-width="10" stroke-linecap="round"/>' +
      '<defs><linearGradient id="hgrad"><stop offset="0" stop-color="#DC2626"/><stop offset="1" stop-color="#FDE68A"/></linearGradient></defs>' +
      '<path d="M80 130 Q100 110 90 96 M130 134 Q150 114 140 98 M180 130 Q200 110 190 96" stroke="#F97316" stroke-width="5" fill="none"/>' +
      '<g fill="#FDE68A"><circle class="heat-dot" cx="214" cy="58" r="3"/><circle class="heat-dot" style="animation-delay:.3s" cx="232" cy="55" r="3"/><circle class="heat-dot" style="animation-delay:.6s" cx="250" cy="52" r="3"/></g>' +
      '<text x="235" y="80" text-anchor="middle" fill="#F5E6C8" font-size="12">mango</text></svg>';
  };
  VIS['bridge-modules'] = function (v) {
    var s = '';
    for (var i = 0; i < v.count; i++) s += '<g transform="translate(' + (30 + i * 54) + ',50)"><rect width="50" height="16" rx="3" fill="#8B6A2E" stroke="#D4AF37"/><text x="25" y="36" text-anchor="middle" fill="#F5E6C8" font-size="11">' + v.length + '</text></g>';
    return '<svg viewBox="0 0 320 100"><path d="M20 66 L20 100 M300 66 L300 100" stroke="#4A2E18" stroke-width="8"/>' + s +
      '<path d="M30 22 L300 22" stroke="#A78BFA" stroke-dasharray="5 4"/><text x="165" y="16" text-anchor="middle" fill="#C4B5FD" font-size="12">Longitud total = ?</text></svg>';
  };
  VIS.routes = function (v) {
    var paths = ['M30 120 C90 20 200 20 290 60', 'M30 120 C110 110 200 90 290 60', 'M30 120 C60 200 240 190 290 60'];
    var s = '<circle cx="30" cy="120" r="9" fill="#FFD76A"/><circle cx="290" cy="60" r="11" fill="#10B981"/><text x="290" y="40" text-anchor="middle" fill="#A7F3D0" font-size="11">Claro</text>';
    v.routes.forEach(function (r, i) {
      s += '<path class="route route-' + r.id + '" d="' + paths[i] + '" stroke="#D4AF37" stroke-width="4" fill="none" stroke-dasharray="8 6"/>';
    });
    s += '<text x="150" y="38" fill="#F5E6C8" font-size="13">A · ' + v.routes[0].meters + ' m</text><text x="150" y="112" fill="#F5E6C8" font-size="13">B · ' + v.routes[1].meters + ' m</text><text x="140" y="186" fill="#F5E6C8" font-size="13">C · ' + v.routes[2].meters + ' m</text>';
    return '<svg viewBox="0 0 320 200">' + s + '</svg>';
  };
  VIS.deposits = function (v) {
    var s = '';
    for (var i = 0; i < v.count; i++) s += '<g transform="translate(' + (40 + i * 70) + ',20)"><rect width="44" height="70" rx="6" fill="#0B1230" stroke="#38BDF8" stroke-width="2"/><rect x="4" y="12" width="36" height="54" rx="4" fill="#38BDF8" opacity=".6"/><text x="22" y="90" text-anchor="middle" fill="#F5E6C8" font-size="12">' + v.each + '</text></g>';
    return '<svg viewBox="0 0 340 130">' + s + '<path d="M300 50 Q320 20 336 40" stroke="#22C55E" stroke-width="3" fill="none"/><text x="170" y="124" text-anchor="middle" fill="#86EFAC" font-size="13">Voldemort absorbe ' + v.drained + ' unidades</text></svg>';
  };
  VIS.wands = function (v) {
    function wands(x, n, label) {
      var s = '<g transform="translate(' + x + ',20)">';
      for (var i = 0; i < n; i++) s += '<path d="M' + (i * 16) + ' 70 L' + (i * 16 + 10) + ' 10" stroke="#8B6A2E" stroke-width="5" stroke-linecap="round"/><circle cx="' + (i * 16 + 10) + '" cy="10" r="4" fill="#FFD76A"/>';
      return s + '<text x="' + (n * 8) + '" y="96" text-anchor="middle" fill="#F5E6C8" font-size="13">' + label + '</text></g>';
    }
    return '<svg viewBox="0 0 320 130">' + wands(30, v.known, v.known + ' varitas = ' + v.knownValue) + '<text x="150" y="60" fill="#D4AF37" font-size="24">→</text>' + wands(200, v.target, v.target + ' varitas = ?') + '</svg>';
  };
  VIS.equation = function (v) {
    return '<svg viewBox="0 0 320 90"><g transform="translate(80,46)"><path d="M-60 -10 L60 -10" stroke="#D4AF37" stroke-width="6"/><path d="M0 -10 L0 30 M-20 30 L20 30" stroke="#B08D57" stroke-width="5"/>' +
      '<text y="-20" text-anchor="middle" fill="#FFD76A" font-size="16">3x + 7</text></g><text x="160" y="50" text-anchor="middle" fill="#F5E6C8" font-size="28">=</text>' +
      '<g transform="translate(240,46)"><path d="M-60 -10 L60 -10" stroke="#D4AF37" stroke-width="6"/><path d="M0 -10 L0 30 M-20 30 L20 30" stroke="#B08D57" stroke-width="5"/><text y="-20" text-anchor="middle" fill="#FFD76A" font-size="16">31</text></g></svg>';
  };
  VIS.chest = function (v) {
    var s = '<path d="M40 70 L280 70 L270 150 L50 150 Z" fill="#5B3A1E" stroke="#D4AF37" stroke-width="3"/><path d="M40 70 Q160 20 280 70" fill="#6B4A2A" stroke="#D4AF37" stroke-width="3"/>';
    var x = 70, legend = '';
    v.groups.forEach(function (g, gi) {
      for (var i = 0; i < g.n; i++) { s += '<path transform="translate(' + x + ',112)" d="M0 -14 L8 -4 L5 12 L-5 12 L-8 -4 Z" fill="' + g.color + '"/>'; x += 20; }
      x += 8;
      legend += '<text x="' + (60 + gi * 90) + '" y="178" fill="' + g.color + '" font-size="12">' + g.n + ' ' + g.name + '</text>';
    });
    if (v.removed) s += '<g transform="translate(300,40)"><path d="M0 -14 L8 -4 L5 12 L-5 12 L-8 -4 Z" fill="' + v.removed.color + '"/><text y="30" text-anchor="middle" fill="#F5E6C8" font-size="11">fuera</text></g>';
    return '<svg viewBox="0 0 330 190">' + s + legend + '</svg>';
  };
  VIS.dilution = function () {
    function bk(x, h1, lab, sol) {
      return '<g transform="translate(' + x + ',10)"><path d="M0 0 L0 120 Q0 130 10 130 L70 130 Q80 130 80 120 L80 0" stroke="#BFD6EA" stroke-width="2.5" fill="none"/>' +
        '<rect x="2" y="' + (128 - h1) + '" width="76" height="' + h1 + '" fill="#10B981" opacity="' + (sol ? '.85' : '.45') + '"/><text x="40" y="150" text-anchor="middle" fill="#F5E6C8" font-size="12">' + lab + '</text></g>';
    }
    return '<svg viewBox="0 0 320 160">' + bk(30, 50, '20 g en 100 ml', true) + '<text x="160" y="80" text-anchor="middle" fill="#38BDF8" font-size="13">+ agua →</text>' + bk(210, 100, '20 g en 200 ml', false) + '</svg>';
  };
  VIS.broom = function (v) {
    return '<svg viewBox="0 0 320 110"><path d="M20 80 L300 80" stroke="#D4AF37" stroke-dasharray="6 5"/><text x="160" y="104" text-anchor="middle" fill="#F5E6C8" font-size="13">' + v.distance + ' en ' + v.time + '</text>' +
      '<g class="vis-fly"><path d="M40 60 L110 52" stroke="#8B6A2E" stroke-width="6" stroke-linecap="round"/><path d="M24 50 L44 60 L22 70 Z" fill="#C9A15B"/></g></svg>';
  };
  VIS.thermo = function () {
    var s = '';
    [20, 40, 60].forEach(function (t, i) {
      s += '<g transform="translate(' + (60 + i * 100) + ',20)"><rect x="-6" y="0" width="12" height="80" rx="6" fill="#1E2A52" stroke="#F5E6C8"/><rect x="-3" y="' + (76 - t) + '" width="6" height="' + t + '" fill="#DC2626"/><circle cy="86" r="10" fill="#DC2626"/>' +
        '<text y="118" text-anchor="middle" fill="#F5E6C8" font-size="12">Prueba ' + (i + 1) + '</text></g>';
    });
    return '<svg viewBox="0 0 320 130">' + s + '</svg>';
  };
  VIS.kinetic = function (v) {
    return '<svg viewBox="0 0 320 100"><path d="M10 80 L310 80" stroke="#4A2E18" stroke-width="4"/>' +
      '<g class="vis-roll"><path d="M70 40 L86 58 L80 78 L60 78 L54 58 Z" fill="#8B5CF6"/></g><path d="M110 60 L170 60 M160 52 L172 60 L160 68" stroke="#38BDF8" stroke-width="3" fill="none"/>' +
      '<text x="70" y="24" text-anchor="middle" fill="#F5E6C8" font-size="13">m = ' + v.mass + '</text><text x="190" y="64" fill="#7DD3FC" font-size="13">v = ' + v.speed + '</text></svg>';
  };
  VIS.machines = function (v) {
    var s = '';
    v.machines.forEach(function (m, i) {
      var y = 20 + i * 60;
      s += '<text x="10" y="' + (y + 22) + '" fill="#FFD76A" font-size="16">' + m.label + '</text>' +
        '<rect x="34" y="' + y + '" width="' + (m.input * 1.6) + '" height="14" fill="#38BDF8" opacity=".35"/><text x="' + (40 + m.input * 1.6) + '" y="' + (y + 12) + '" fill="#7DD3FC" font-size="11">recibe ' + m.input + ' J</text>' +
        '<rect x="34" y="' + (y + 18) + '" width="' + (m.output * 1.6) + '" height="14" fill="#10B981"/><text x="' + (40 + m.output * 1.6) + '" y="' + (y + 30) + '" fill="#6EE7B7" font-size="11">útil ' + m.output + ' J</text>';
    });
    return '<svg viewBox="0 0 340 140">' + s + '</svg>';
  };
  VIS.machines4 = function (v) {
    var s = '<path d="M' + (40 + v.need * 1.2) + ' 6 L' + (40 + v.need * 1.2) + ' 150" stroke="#DC2626" stroke-dasharray="4 3"/><text x="' + (44 + v.need * 1.2) + '" y="14" fill="#FCA5A5" font-size="10">mínimo ' + v.need + '</text>';
    v.machines.forEach(function (m, i) {
      var y = 22 + i * 32;
      s += '<text x="10" y="' + (y + 13) + '" fill="#FFD76A" font-size="15">' + m.label + '</text><rect x="40" y="' + y + '" width="' + (m.input * 1.2) + '" height="18" fill="#38BDF8" opacity=".25"/>' +
        '<text x="' + (44 + m.input * 1.2) + '" y="' + (y + 13) + '" fill="#7DD3FC" font-size="11">' + m.input + ' u · ' + m.eff + ' %</text>';
    });
    return '<svg viewBox="0 0 360 156">' + s + '</svg>';
  };
  VIS.shield = function (v) {
    return '<svg viewBox="0 0 320 110"><path d="M40 55 L120 55" stroke="#38BDF8" stroke-width="10"/><text x="80" y="40" text-anchor="middle" fill="#7DD3FC" font-size="13">' + v.input + '</text>' +
      '<path d="M160 20 L196 32 L196 58 C196 78 178 92 160 98 C142 92 124 78 124 58 L124 32 Z" fill="#1E2A52" stroke="#FFD76A" stroke-width="3"/><text x="160" y="64" text-anchor="middle" fill="#FFD76A" font-size="14">' + v.efficiency + '</text>' +
      '<path d="M200 55 L290 55" stroke="#10B981" stroke-width="8"/><text x="250" y="40" text-anchor="middle" fill="#6EE7B7" font-size="13">útil = ?</text></svg>';
  };
  VIS.symbols = function (v) {
    var s = '';
    v.first.forEach(function (a, i) { s += runeStone(60, 30 + i * 60, a); });
    v.second.forEach(function (b, i) { s += runeStone(260, 20 + i * 48, b); });
    s += '<path d="M96 30 L222 20 M96 30 L222 68 M96 30 L222 116 M96 30 L222 164" stroke="#A78BFA" stroke-opacity=".6"/><text x="160" y="196" text-anchor="middle" fill="#C4B5FD" font-size="12">1.ª posición → 2.ª posición</text>';
    return '<svg viewBox="0 0 320 206">' + s + '</svg>';
  };
  VIS['logic-panel'] = function (v) {
    var s = '';
    v.rows.forEach(function (r, i) {
      s += '<text x="16" y="' + (30 + i * 30) + '" fill="#A78BFA" font-size="13">' + esc(r[0]) + ':</text><text x="130" y="' + (30 + i * 30) + '" fill="#F5E6C8" font-size="13">' + esc(r[1]) + '</text>';
    });
    return '<svg viewBox="0 0 360 ' + (20 + v.rows.length * 30) + '"><rect x="4" y="6" width="352" height="' + (8 + v.rows.length * 30) + '" rx="8" fill="#0B1230" stroke="#D4AF37" stroke-opacity=".5"/>' + s + '</svg>';
  };
  VIS.exponential = function (v) {
    var s = '';
    for (var i = 0; i <= v.minutes; i++) {
      s += '<g transform="translate(' + (30 + i * 64) + ',70)"><circle r="' + (8 + i * 4) + '" fill="#8B5CF6" opacity="' + (0.3 + i * 0.12) + '" stroke="#C4B5FD"/><text y="54" text-anchor="middle" fill="#F5E6C8" font-size="11">min ' + i + '</text>' +
        '<text y="5" text-anchor="middle" fill="#fff" font-size="12">' + (i === 0 ? v.start : '?') + '</text></g>';
      if (i < v.minutes) s += '<text x="' + (62 + i * 64) + '" y="40" text-anchor="middle" fill="#FFD76A" font-size="12">×2</text>';
    }
    return '<svg viewBox="0 0 330 140">' + s + '</svg>';
  };
  VIS.reaction = function (v) {
    var s = '';
    for (var i = 0; i < v.a; i++) s += '<circle cx="' + (24 + (i % 3) * 22) + '" cy="' + (40 + Math.floor(i / 3) * 22) + '" r="9" fill="#38BDF8"/>';
    for (var j = 0; j < v.b; j++) s += '<rect x="' + (112 + (j % 2) * 22) + '" y="' + (30 + Math.floor(j / 2) * 22) + '" width="16" height="16" fill="#F59E0B"/>';
    return '<svg viewBox="0 0 320 120">' + s + '<text x="44" y="104" text-anchor="middle" fill="#7DD3FC" font-size="12">' + v.a + ' A</text><text x="132" y="104" text-anchor="middle" fill="#FCD34D" font-size="12">' + v.b + ' B</text>' +
      '<text x="240" y="50" text-anchor="middle" fill="#F5E6C8" font-size="16">2A + B → C</text><text x="240" y="80" text-anchor="middle" fill="#A78BFA" font-size="13">C máximo = ?</text></svg>';
  };
  VIS['bars-before-after'] = function () {
    return '<svg viewBox="0 0 320 130"><path d="M40 110 L300 110" stroke="#F5E6C8"/><rect x="80" y="60" width="50" height="50" fill="#64748B"/><rect x="190" y="30" width="50" height="80" fill="#10B981"/>' +
      '<text x="105" y="126" text-anchor="middle" fill="#F5E6C8" font-size="12">Antes</text><text x="215" y="126" text-anchor="middle" fill="#F5E6C8" font-size="12">Después de la poción</text>' +
      '<text x="160" y="16" text-anchor="middle" fill="#FCA5A5" font-size="12">Sin grupo de comparación</text></svg>';
  };
  VIS.ohm = function (v) {
    return '<svg viewBox="0 0 320 120"><path d="M40 30 L280 30 L280 100 L40 100 Z" stroke="#B08D57" stroke-width="3" fill="none"/>' +
      '<rect x="20" y="50" width="40" height="30" fill="#1E2A52" stroke="#FFD76A"/><text x="40" y="70" text-anchor="middle" fill="#FFD76A" font-size="12">' + v.v + '</text>' +
      '<path d="M140 30 l8 -10 l8 20 l8 -20 l8 20 l8 -20 l8 10" stroke="#F5E6C8" stroke-width="3" fill="#050814"/><text x="168" y="56" text-anchor="middle" fill="#F5E6C8" font-size="13">' + v.r + '</text>' +
      '<text x="200" y="92" fill="#38BDF8" font-size="13">I = ?</text><g class="vis-current" fill="#38BDF8"><circle cx="100" cy="100" r="3"/><circle cx="200" cy="30" r="3"/></g></svg>';
  };
  VIS.designs = function (v) {
    var s = '<text x="10" y="16" fill="#FCA5A5" font-size="11">Requisito: al menos ' + v.need + ' kg</text>';
    v.designs.forEach(function (d, i) {
      var x = 20 + i * 76;
      s += '<g transform="translate(' + x + ',30)"><path d="M0 60 Q32 ' + (60 - d.cap / 20) + ' 64 60" stroke="#B08D57" stroke-width="4" fill="none"/><path d="M0 60 L64 60" stroke="#8B6A2E" stroke-width="6"/>' +
        '<text x="32" y="86" text-anchor="middle" fill="#FFD76A" font-size="15">' + d.id + '</text><text x="32" y="104" text-anchor="middle" fill="#F5E6C8" font-size="10">' + d.cap + ' kg</text><text x="32" y="118" text-anchor="middle" fill="#A78BFA" font-size="10">' + d.cost + ' mon.</text></g>';
    });
    return '<svg viewBox="0 0 330 160">' + s + '</svg>';
  };
  VIS.power = function (v) {
    return '<svg viewBox="0 0 320 120">' + RS.Art.gear(80, 60, 34, 10, '#8B5CF6', 'spin-slow') + '<text x="170" y="50" fill="#F5E6C8" font-size="14">Trabajo: ' + v.work + '</text><text x="170" y="74" fill="#F5E6C8" font-size="14">Tiempo: ' + v.time + '</text><text x="170" y="98" fill="#FFD76A" font-size="14">Potencia: ?</text></svg>';
  };
  VIS.chain = function (v) {
    return '<svg viewBox="0 0 340 110"><path d="M10 55 L60 55" stroke="#38BDF8" stroke-width="8"/><text x="34" y="40" text-anchor="middle" fill="#7DD3FC" font-size="11">entrada</text>' +
      '<rect x="60" y="30" width="80" height="50" rx="8" fill="#1E2240" stroke="#B08D57"/><text x="100" y="60" text-anchor="middle" fill="#FFD76A" font-size="15">' + v.stages[0] + '</text>' +
      '<path d="M140 55 L190 55" stroke="#38BDF8" stroke-width="6"/>' +
      '<rect x="190" y="30" width="80" height="50" rx="8" fill="#1E2240" stroke="#B08D57"/><text x="230" y="60" text-anchor="middle" fill="#FFD76A" font-size="15">' + v.stages[1] + '</text>' +
      '<path d="M270 55 L330 55" stroke="#10B981" stroke-width="4"/><text x="300" y="40" text-anchor="middle" fill="#6EE7B7" font-size="11">salida ?</text></svg>';
  };
  VIS['logic-circuit'] = function (v) {
    function inp(y, name, val) {
      return '<g><rect x="10" y="' + (y - 12) + '" width="52" height="24" rx="5" fill="' + (val ? '#10B981' : '#3A3F55') + '"/><text x="36" y="' + (y + 5) + '" text-anchor="middle" fill="#fff" font-size="12">' + name + '=' + (val ? 'V' : 'F') + '</text></g>';
    }
    return '<svg viewBox="0 0 340 140">' + inp(30, 'A', v.a) + inp(70, 'B', v.b) + inp(115, 'C', v.c) +
      '<path d="M62 30 L120 30 L120 42 M62 70 L120 70 L120 58" stroke="#B08D57" stroke-width="2" fill="none"/><path d="M120 34 L150 34 Q172 50 150 66 L120 66 Z" fill="#1E2240" stroke="#FFD76A"/><text x="142" y="54" text-anchor="middle" fill="#FFD76A" font-size="10">AND</text>' +
      '<path d="M166 50 L210 50 L210 66 M62 115 L210 115 L210 92" stroke="#B08D57" stroke-width="2" fill="none"/><path d="M200 62 Q240 62 262 80 Q240 98 200 98 Q214 80 200 62 Z" fill="#1E2240" stroke="#38BDF8"/><text x="230" y="84" text-anchor="middle" fill="#38BDF8" font-size="10">OR</text>' +
      '<path d="M262 80 L296 80" stroke="#B08D57" stroke-width="2"/><circle cx="310" cy="80" r="14" fill="#3A3F55" stroke="#D4AF37"/><text x="310" y="85" text-anchor="middle" fill="#FFD76A" font-size="13">?</text></svg>';
  };
  VIS.pulses = function (v) {
    var d = 'M10 60';
    for (var i = 0; i < 12; i++) d += ' L' + (20 + i * 24) + ' 60 L' + (24 + i * 24) + ' 24 L' + (32 + i * 24) + ' 96 L' + (36 + i * 24) + ' 60';
    return '<svg viewBox="0 0 320 120"><path class="vis-wave" d="' + d + '" stroke="#4ADE80" stroke-width="2.5" fill="none"/><text x="160" y="114" text-anchor="middle" fill="#F5E6C8" font-size="13">' + v.n + ' pulsaciones en ' + v.t + '</text></svg>';
  };
  VIS.code = function () { return null; }; // el código se muestra como texto (ver main.js)
  VIS.lever = function (v) {
    // palanca: apoyo en el centro, distancias a escala
    var cx = 170, u = 30;
    return '<svg viewBox="0 0 340 150"><path d="M' + (cx - 14) + ' 120 L' + cx + ' 92 L' + (cx + 14) + ' 120 Z" fill="#B08D57"/>' +
      '<rect x="' + (cx - v.dr * u - 20) + '" y="84" width="' + ((v.dl + v.dr) * u + 40) + '" height="8" rx="3" fill="#8B6A2E" stroke="#D4AF37"/>' +
      '<g transform="translate(' + (cx - v.dl * u) + ',84)"><rect x="-18" y="-34" width="36" height="34" rx="4" fill="#475569" stroke="#94A3B8"/><text y="-12" text-anchor="middle" fill="#fff" font-size="13">' + v.left + ' N</text></g>' +
      '<g transform="translate(' + (cx + v.dr * u) + ',84)"><path d="M-16 0 L-16 -30 L16 -30 L16 0 Z" fill="none" stroke="#FFD76A" stroke-dasharray="4 3"/><text y="-10" text-anchor="middle" fill="#FFD76A" font-size="15">F ?</text></g>' +
      '<path d="M' + (cx - v.dl * u) + ' 104 L' + cx + ' 104" stroke="#7DD3FC" stroke-width="2"/><text x="' + (cx - v.dl * u / 2) + '" y="140" text-anchor="middle" fill="#7DD3FC" font-size="12">' + v.dl + ' m</text>' +
      '<path d="M' + cx + ' 104 L' + (cx + v.dr * u) + ' 104" stroke="#A78BFA" stroke-width="2"/><text x="' + (cx + v.dr * u / 2) + '" y="140" text-anchor="middle" fill="#C4B5FD" font-size="12">' + v.dr + ' m</text></svg>';
  };
  VIS.pulley = function (v) {
    return '<svg viewBox="0 0 320 170"><path d="M60 14 L260 14" stroke="#8B6A2E" stroke-width="8"/>' +
      '<path d="M120 14 L120 96 M200 14 L200 96" stroke="#E7D3A1" stroke-width="3"/>' +
      '<circle cx="160" cy="100" r="40" fill="none" stroke="#D4AF37" stroke-width="3"/><circle cx="160" cy="100" r="6" fill="#D4AF37"/>' +
      '<path d="M160 106 L160 128" stroke="#B08D57" stroke-width="4"/><rect x="128" y="128" width="64" height="34" rx="5" fill="#475569" stroke="#94A3B8"/>' +
      '<text x="160" y="150" text-anchor="middle" fill="#fff" font-size="14">' + v.load + ' N</text>' +
      '<text x="96" y="60" text-anchor="end" fill="#7DD3FC" font-size="12">tramo 1</text><text x="224" y="60" fill="#7DD3FC" font-size="12">tramo 2</text>' +
      '<text x="270" y="150" text-anchor="middle" fill="#FFD76A" font-size="13">F = ?</text></svg>';
  };
  VIS.parabola = function () {
    var d = '', i;
    for (i = 0; i <= 32; i++) { var x = i / 4, y = -x * x + 8 * x; d += (i ? ' L' : 'M') + (30 + x * 34).toFixed(1) + ' ' + (150 - y * 7.5).toFixed(1); }
    var ticks = '';
    for (i = 0; i <= 8; i += 2) ticks += '<text x="' + (30 + i * 34) + '" y="166" text-anchor="middle" fill="#94A3B8" font-size="11">' + i + '</text>';
    return '<svg viewBox="0 0 330 172"><path d="M30 150 L310 150 M30 150 L30 10" stroke="#64748B"/>' + ticks +
      '<path d="' + d + '" stroke="#A78BFA" stroke-width="3" fill="none"/><text x="250" y="40" fill="#C4B5FD" font-size="13">E(x) = −x² + 8x</text>' +
      '<circle cx="166" cy="30" r="7" fill="none" stroke="#FFD76A" stroke-width="2" stroke-dasharray="3 2"/><text x="180" y="24" fill="#FFD76A" font-size="13">¿máximo?</text></svg>';
  };
  VIS.algorithm = function () {
    var s = '', labels = ['Girar', 'Introducir', 'Empujar', 'Tomar'];
    labels.forEach(function (l, i) {
      s += '<g transform="translate(' + (14 + i * 78) + ',30)"><rect width="70" height="44" rx="8" fill="#1E2240" stroke="#38BDF8" stroke-opacity=".7"/><text x="35" y="27" text-anchor="middle" fill="#E0F2FE" font-size="12">' + l + '</text></g>';
    });
    return '<svg viewBox="0 0 330 100">' + s + '<text x="165" y="94" text-anchor="middle" fill="#94A3B8" font-size="12">Instrucciones desordenadas · ¿cuál es la secuencia correcta?</text></svg>';
  };
  VIS['series-circuit'] = function () {
    return '<svg viewBox="0 0 330 130"><path d="M40 30 L290 30 L290 100 L40 100 Z" stroke="#B08D57" stroke-width="3" fill="none"/>' +
      '<rect x="22" y="50" width="36" height="30" rx="4" fill="#1E2A52" stroke="#FFD76A"/><text x="40" y="70" text-anchor="middle" fill="#FFD76A" font-size="12">⚡</text>' +
      '<g transform="translate(120,30)"><circle r="5" fill="#D4AF37"/><path d="M0 0 L30 -16" stroke="#F5E6C8" stroke-width="3"/><circle cx="40" r="5" fill="#D4AF37"/><text x="20" y="24" text-anchor="middle" fill="#F5E6C8" font-size="13">A</text></g>' +
      '<g transform="translate(200,30)"><circle r="5" fill="#D4AF37"/><path d="M0 0 L30 -16" stroke="#F5E6C8" stroke-width="3"/><circle cx="40" r="5" fill="#D4AF37"/><text x="20" y="24" text-anchor="middle" fill="#F5E6C8" font-size="13">B</text></g>' +
      '<circle cx="165" cy="100" r="16" fill="#3A3F55" stroke="#D4AF37" stroke-width="2"/><text x="165" y="105" text-anchor="middle" fill="#FFD76A" font-size="13">?</text></svg>';
  };
  VIS.crystals4 = function () {
    var s = '';
    [['#DC2626', 'rojo'], ['#38BDF8', 'azul'], ['#FFD76A', 'dorado'], ['#10B981', 'verde']].forEach(function (c, i) {
      s += '<g transform="translate(' + (50 + i * 76) + ',50)"><path d="M0 -30 L18 -8 L11 28 L-11 28 L-18 -8 Z" fill="' + c[0] + '" opacity=".85" stroke="#fff" stroke-opacity=".4"/><text y="52" text-anchor="middle" fill="#F5E6C8" font-size="12">' + c[1] + '</text></g>';
    });
    return '<svg viewBox="0 0 330 112">' + s + '</svg>';
  };
  VIS['sorted-list'] = function (v) {
    var s = '', n = v.items.length;
    v.items.forEach(function (it, i) {
      s += '<g transform="translate(' + (24 + i * 44) + ',40)"><rect x="-18" y="-18" width="36" height="36" rx="6" fill="#1E2240" stroke="#38BDF8" stroke-opacity=".7"/><text y="5" text-anchor="middle" fill="#E0F2FE" font-size="14">' + it + '</text>' +
        '<text y="36" text-anchor="middle" fill="#64748B" font-size="10">' + (i + 1) + '</text></g>';
    });
    return '<svg viewBox="0 0 ' + (n * 44 + 8) + ' 86">' + s + '</svg>';
  };

  RS.Visuals = {
    render: function (q) {
      if (!q.visual || !VIS[q.visual.kind]) return null;
      var markup = VIS[q.visual.kind](q.visual);
      if (!markup) return null;
      return svgEl(markup, 'vis vis-' + q.visual.kind);
    }
  };

  /* ======================================================================
     API pública de componentes
     ====================================================================== */
  RS.Interactions = {
    components: COMPONENTS,
    /* ctx: { order, eliminated, onChange, onSubmit, describedBy } */
    render: function (q, ctx) {
      var factory = COMPONENTS[q.component] || (q.type === 'choice' ? COMPONENTS.runes : COMPONENTS.numeric);
      return factory(q, ctx);
    },
    simulateMaze: function (m, program) {
      var pos = m.start.slice(), path = [pos.slice()], blocked = false;
      var D = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
      for (var i = 0; i < program.length; i++) {
        var d = D[program[i]];
        if (!d) continue;
        var nr = pos[0] + d[0], nc = pos[1] + d[1];
        var wall = nr < 0 || nc < 0 || nr >= m.size || nc >= m.size || m.walls.some(function (w) { return w[0] === nr && w[1] === nc; });
        if (wall) { blocked = true; break; }
        pos = [nr, nc]; path.push(pos.slice());
      }
      return { path: path, end: pos, blocked: blocked, reached: !blocked && pos[0] === m.goal[0] && pos[1] === m.goal[1] };
    }
  };
})(window.RS = window.RS || {});

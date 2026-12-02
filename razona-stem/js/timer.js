/* =========================================================================
   RAZONA STEM — timer.js
   Temporizador global único de 15 minutos (sección 34).
   El tiempo restante SIEMPRE se calcula como (fecha de finalización absoluta
   − Date.now()); setInterval solo refresca la pantalla. Así el reloj sigue
   siendo exacto si el navegador pierde el foco, se cambia de pestaña, se
   minimiza la ventana, se reduce la frecuencia de ejecución o se recarga la
   página (la fecha de finalización se guarda con la partida).
   ========================================================================= */
(function (RS) {
  'use strict';

  var C = RS.CONFIG;
  var handle = null;
  var endAt = null;
  var startedAt = null;
  var onTick = null;
  var onExpire = null;
  var expiredFired = false;

  function stateFor(ms) {
    if (ms <= C.timerFinalMs) return 'final';
    if (ms <= C.timerDangerMs) return 'danger';
    if (ms <= C.timerWarnMs) return 'warn';
    return 'ok';
  }

  function tick() {
    if (endAt === null) {
      // Modo práctica sin temporizador: muestra el tiempo transcurrido.
      if (onTick) onTick({ remaining: Infinity, elapsed: Date.now() - startedAt, text: RS.util.formatTime(Date.now() - startedAt), state: 'practice' });
      return;
    }
    var remaining = Math.max(0, endAt - Date.now());
    if (onTick) onTick({ remaining: remaining, elapsed: Date.now() - startedAt, text: RS.util.formatTime(remaining), state: stateFor(remaining) });
    if (remaining <= 0 && !expiredFired) {
      expiredFired = true;
      stop();
      if (onExpire) onExpire();
    }
  }

  function stop() {
    if (handle !== null) { clearInterval(handle); handle = null; }
  }

  function onVisibility() { if (!document.hidden && handle !== null) tick(); }
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('focus', function () { if (handle !== null) tick(); });

  RS.Timer = {
    /* end: fecha absoluta de finalización (ms) o null si no hay límite (práctica). */
    start: function (opts) {
      stop();
      endAt = opts.endAt === null || opts.endAt === undefined ? null : opts.endAt;
      startedAt = opts.startedAt || Date.now();
      onTick = opts.onTick || null;
      onExpire = opts.onExpire || null;
      expiredFired = false;
      handle = setInterval(tick, C.timerTickMs);
      tick();
    },
    stop: stop,
    isRunning: function () { return handle !== null; },
    remaining: function () { return endAt === null ? Infinity : Math.max(0, endAt - Date.now()); },
    stateFor: stateFor
  };
})(window.RS = window.RS || {});

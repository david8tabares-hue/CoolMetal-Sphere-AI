/* =========================================================================
   RAZONA STEM — spells.js
   Sistema de hechizos (sección 25). Se distinguen:
   - Hechizos NARRATIVOS automáticos: se lanzan solos como consecuencia de
     una acción (abrir puertas, recuperar cristales, reparar estructuras…).
   - HABILIDADES ESPECIALES consumibles: una por partida, según el personaje.
   Ningún hechizo resuelve automáticamente una pregunta académica.
   ========================================================================= */
(function (RS) {
  'use strict';

  var SPELLS = [
    { id: 'alohomora', name: 'Alohomora', fn: 'Desbloquear puertas.', color: '#FFD76A', type: 'narrative',
      description: 'Se lanza automáticamente al abrir puertas y cerraduras. En el Gran Comedor lo lanzarás tú para aprender los controles.' },
    { id: 'lumos', name: 'Lumos', fn: 'Iluminar pistas.', color: '#BAE6FD', type: 'ability', owner: 'luna',
      description: 'Habilidad de Luna: elimina una alternativa incorrecta o ilumina una pista equivalente.' },
    { id: 'revelio', name: 'Revelio', fn: 'Revelar información adicional.', color: '#FDE68A', type: 'ability', owner: 'hermione',
      description: 'Habilidad de Hermione: revela una pista adicional preparada para el desafío actual.' },
    { id: 'accio', name: 'Accio', fn: 'Recuperar objetos mágicos.', color: '#F5E6C8', type: 'narrative',
      description: 'Se lanza automáticamente para atraer cada cristal recuperado a tu inventario.' },
    { id: 'protego', name: 'Protego', fn: 'Proteger energía.', color: '#FB923C', type: 'ability', owner: 'ron',
      description: 'Habilidad de Ron: después de un error, recupera la energía perdida por esa penalización.' },
    { id: 'wingardium-leviosa', name: 'Wingardium Leviosa', fn: 'Elevar objetos y resolver mecanismos.', color: '#C4B5FD', type: 'narrative',
      description: 'Se lanza automáticamente cuando un mecanismo resuelto eleva libros, cargas o piezas.' },
    { id: 'reparo', name: 'Reparo', fn: 'Reconstruir estructuras.', color: '#A78BFA', type: 'narrative',
      description: 'Se lanza automáticamente al reconstruir puentes, máquinas y circuitos con un razonamiento correcto.' },
    { id: 'herbivicus', name: 'Herbivicus', fn: 'Recuperar energía vegetal.', color: '#34D399', type: 'ability', owner: 'neville',
      description: 'Habilidad de Neville: hace crecer plantas que devuelven hasta 20 puntos de energía.' },
    { id: 'expelliarmus', name: 'Expelliarmus', fn: 'Neutralizar obstáculos y atacar al enemigo.', color: '#4ADE80', type: 'both', owner: 'draco',
      description: 'Narrativo: es tu ataque en la batalla final cada vez que resuelves un desafío. Habilidad de Draco: neutraliza la penalización del siguiente error.' },
    { id: 'expecto-patronum', name: 'Expecto Patronum', fn: 'Activar defensa especial.', color: '#E0F2FE', type: 'ability', owner: 'harry',
      description: 'Habilidad de Harry: un patronus protege tu energía de la próxima respuesta incorrecta.' }
  ];

  var byId = {};
  SPELLS.forEach(function (s) { byId[s.id] = s; });

  /* Mapa del nombre del hechizo en el banco de preguntas a su id. */
  function idFromName(name) {
    if (!name) return null;
    var n = String(name).toLowerCase().replace(/\s+/g, '-');
    return byId[n] ? n : null;
  }

  RS.Spells = {
    list: SPELLS,
    get: function (id) { return byId[id] || null; },
    idFromName: idFromName,

    /* Estado de un hechizo para el libro: disponible / bloqueado y usos. */
    status: function (id, session) {
      var sp = byId[id];
      if (!sp) return null;
      var st = { available: false, uses: '', label: '' };
      var owner = sp.owner;
      var mine = session && owner === session.characterId;
      if (sp.type === 'narrative') {
        st.available = true; st.uses = 'Ilimitado'; st.label = 'Narrativo automático';
      } else if (sp.type === 'both') {
        st.available = true;
        st.label = mine ? 'Narrativo + habilidad especial' : 'Narrativo (ataque final)';
        st.uses = mine ? (session.ability.used ? 'Habilidad: 0 de 1' : 'Habilidad: 1 de 1') : 'Ilimitado en batalla';
      } else {
        st.label = 'Habilidad especial consumible';
        if (mine) { st.available = !session.ability.used; st.uses = session.ability.used ? '0 de 1' : '1 de 1'; }
        else { st.available = false; st.uses = 'Bloqueado (pertenece a otro personaje)'; }
      }
      return st;
    },

    /* Efecto visual + sonoro de un hechizo sobre un elemento destino. */
    cast: function (id, opts) {
      opts = opts || {};
      var sp = byId[id];
      if (!sp) return;
      if (RS.Audio) RS.Audio.play(id === 'expelliarmus' ? 'attack' : (id === 'accio' ? 'crystal' : 'spell'));
      if (RS.FX) {
        RS.FX.spellLabel(sp.name, sp.color);
        if (opts.from && opts.to) RS.FX.beam(opts.from, opts.to, sp.color, opts.onHit);
        else if (opts.at) RS.FX.burstAt(opts.at, sp.color, 36);
      }
      if (RS.Events) RS.Events.emit('spell:cast', { id: id });
    }
  };
})(window.RS = window.RS || {});

/* =========================================================================
   RAZONA STEM — question-bank.js
   Banco de 90 preguntas (30 por curso, 5 por categoría STEAM; v1.4 añadió 30 y v1.13 las 15 de Artes).
   Se incorpora como datos JavaScript locales (sin fetch) para funcionar
   abriendo index.html directamente desde el disco.

   Estructura de cada pregunta (sección 32):
     id, grade, category, scene, type, component, difficulty, title,
     context (diálogo narrativo del guardián), question, correctAnswer,
     acceptedTolerance, unit, options [{id,text}], shuffleOptions,
     hint (pista general), extraHint (pista adicional de Revelio / Lumos),
     concept (concepto aplicado), explanation (procedimiento),
     competency (competencia evaluada), reasoning, points, spell,
     visualEffect, visual (ilustración funcional del problema).

   Todas las preguntas se presentan como OPCIÓN MÚLTIPLE (type 'choice',
   componente 'runes'): una sola alternativa correcta entre cuatro.
   Las de cálculo se escriben con su valor exacto y una lista `choices`
   (respuesta + distractores); al final del archivo se convierten
   automáticamente en alternativas A–D (ver «Conversión a opción múltiple»).
   Los demás componentes (lock, ordering, lab, balance, circuit, maze, graph,
   multi, slider) siguen disponibles en interactions.js para ampliaciones.
   ========================================================================= */
(function (RS) {
  'use strict';

  var Q = [];
  function add(q) { q.points = 100; Q.push(q); }

  /* =======================================================================
     PRIMERO BGU
     ======================================================================= */

  /* ---------- Matemáticas y lógica ---------- */
  add({
    id: 'P1-M01', grade: 1, category: 'mathematics', scene: 'library',
    type: 'numeric', component: 'lock', difficulty: 1,
    title: 'El código de la biblioteca',
    context: 'Esta cerradura solo responde a quien descubre el patrón de sus runas. Observa con calma antes de girar el dial.',
    question: 'Una secuencia de runas contiene los números: 2, 6, 12, 20, 30. ¿Qué número debe aparecer después?',
    correctAnswer: 42, acceptedTolerance: 0, unit: '',
    choices: [36, 40, 42, 44], // alternativas: respuesta + errores típicos
    hint: 'Observa cuánto aumenta la secuencia de un número al siguiente.',
    extraHint: 'Escribe debajo de la secuencia las diferencias entre runas vecinas. Esas diferencias también siguen un patrón propio.',
    concept: 'Sucesiones y diferencias sucesivas.',
    explanation: 'Las diferencias son 4, 6, 8 y 10: aumentan de dos en dos. La siguiente diferencia es 12, por lo tanto 30 + 12 = 42.',
    competency: 'Reconocimiento de patrones', reasoning: 'Inductivo',
    spell: 'Alohomora', visualEffect: 'unlock-door',
    visual: { kind: 'sequence', items: [2, 6, 12, 20, 30] }
  });
  add({
    id: 'P1-M02', grade: 1, category: 'mathematics', scene: 'library',
    type: 'numeric', component: 'numeric', difficulty: 1,
    title: 'Los libros encantados',
    context: 'Tres libros flotan sobre el atril y reparten su energía por igual. Calcula cuánta guarda cada uno.',
    question: 'Tres libros mágicos tienen el mismo valor. Si juntos representan 45 unidades de energía, ¿cuánto representa cada libro?',
    correctAnswer: 15, acceptedTolerance: 0, unit: 'unidades',
    choices: [12, 15, 42, 135], // alternativas: respuesta + errores típicos
    hint: 'Si todos tienen el mismo valor, la energía total se reparte en partes iguales.',
    extraHint: 'Piensa en la operación inversa de "tres veces un valor da 45".',
    concept: 'División como reparto equitativo.',
    explanation: '45 dividido para 3 es 15. Comprobación: 15 + 15 + 15 = 45.',
    competency: 'Razonamiento aritmético', reasoning: 'Matemático',
    spell: 'Wingardium Leviosa', visualEffect: 'book-glow',
    visual: { kind: 'books', count: 3, total: 45 }
  });
  add({
    id: 'P1-M03', grade: 1, category: 'mathematics', scene: 'library',
    type: 'choice', component: 'runes', difficulty: 1,
    title: 'El acertijo de McGonagall',
    context: 'Un buen razonamiento no supone nada que no esté escrito. Lee las dos premisas con precisión.',
    question: 'Todos los libros de una estantería están encantados. El libro que sostiene Hermione pertenece a esa estantería. ¿Qué conclusión es necesariamente verdadera?',
    options: [
      { id: 'a', text: 'Todos los libros de Hogwarts están encantados.' },
      { id: 'b', text: 'El libro de Hermione está encantado.' },
      { id: 'c', text: 'Hermione encantó el libro.' },
      { id: 'd', text: 'Ningún libro puede abrirse.' }
    ],
    shuffleOptions: true, correctAnswer: 'b',
    hint: 'Una conclusión necesaria solo puede usar la información de las premisas.',
    extraHint: 'Las premisas hablan de una sola estantería, no de todo Hogwarts, ni de quién lanzó el encantamiento.',
    concept: 'Deducción con conjuntos (silogismo).',
    explanation: 'Si todos los elementos de un conjunto tienen una propiedad y el libro pertenece a ese conjunto, el libro comparte la propiedad: está encantado. Las demás opciones afirman más de lo que dicen las premisas.',
    competency: 'Deducción lógica', reasoning: 'Deductivo',
    spell: 'Alohomora', visualEffect: 'rune-activate',
    visual: { kind: 'syllogism', premises: ['Todos los libros de la estantería están encantados.', 'El libro de Hermione pertenece a esa estantería.'] }
  });

  /* ---------- Ciencia ---------- */
  add({
    id: 'P1-C01', grade: 1, category: 'science', scene: 'potions',
    type: 'numeric', component: 'lab', difficulty: 1,
    title: 'La poción de Snape',
    context: 'Una poción mal proporcionada es una poción inútil. Mide la esencia exacta.',
    question: 'Una poción requiere 2 partes de agua mágica por cada 3 partes de esencia. Si se utilizan 8 ml de agua, ¿cuántos mililitros de esencia se necesitan?',
    correctAnswer: 12, acceptedTolerance: 0, unit: 'ml',
    choices: [9, 12, 16, 24], // alternativas: respuesta + errores típicos
    lab: { min: 0, max: 30, step: 1, label: 'Esencia a verter', unit: 'ml' },
    hint: 'La relación agua : esencia debe mantenerse en 2 : 3.',
    extraHint: '¿Cuántas veces cabe la cantidad "2" en los 8 ml de agua? Esa misma cantidad de veces debes multiplicar las partes de esencia.',
    concept: 'Proporcionalidad directa (razones equivalentes).',
    explanation: '2/3 = 8/x, por lo tanto x = 8 × 3 / 2 = 12 ml. Si el agua se multiplica por 4, la esencia también: 3 × 4 = 12.',
    competency: 'Proporcionalidad aplicada a mezclas', reasoning: 'Científico',
    spell: 'Accio', visualEffect: 'potion-color',
    visual: { kind: 'ratio-flasks', a: { label: 'Agua', parts: 2, value: '8 ml' }, b: { label: 'Esencia', parts: 3, value: '? ml' } }
  });
  add({
    id: 'P1-C02', grade: 1, category: 'science', scene: 'potions',
    type: 'choice', component: 'runes', difficulty: 1,
    title: 'Las plantas mágicas',
    context: 'Longbottom investiga sus mandrágoras de luz. Un experimento serio cambia una sola cosa a la vez.',
    question: 'Neville desea investigar si la cantidad de luz afecta el crecimiento de una planta. ¿Qué variable debe modificar intencionalmente?',
    options: [
      { id: 'a', text: 'Cantidad de agua.' },
      { id: 'b', text: 'Tipo de tierra.' },
      { id: 'c', text: 'Cantidad de luz.' },
      { id: 'd', text: 'Tamaño de la maceta.' }
    ],
    shuffleOptions: true, correctAnswer: 'c',
    hint: 'La variable que se modifica a propósito es la que se sospecha que causa el efecto.',
    extraHint: 'El crecimiento es lo que se mide. ¿Qué factor menciona la pregunta de investigación como posible causa?',
    concept: 'Variable independiente y variables controladas.',
    explanation: 'La cantidad de luz es la variable independiente: se modifica intencionalmente. El crecimiento es la variable dependiente, y el agua, la tierra y la maceta deben mantenerse comparables (variables controladas).',
    competency: 'Diseño experimental', reasoning: 'Científico',
    spell: 'Herbivicus', visualEffect: 'plant-grow',
    visual: { kind: 'plants' }
  });
  add({
    id: 'P1-C03', grade: 1, category: 'science', scene: 'potions',
    type: 'choice', component: 'runes', difficulty: 1,
    title: 'El caldero caliente',
    context: 'Quien toca un mango ardiente sin pensar aprende rápido. Tú aprenderás pensando.',
    question: 'Un caldero metálico transmite calor hacia su mango por contacto directo. ¿Qué mecanismo explica principalmente este fenómeno?',
    options: [
      { id: 'a', text: 'Evaporación.' },
      { id: 'b', text: 'Conducción.' },
      { id: 'c', text: 'Condensación.' },
      { id: 'd', text: 'Reflexión.' }
    ],
    shuffleOptions: true, correctAnswer: 'b',
    hint: 'Fíjate en que el calor viaja a través de un sólido, de partícula en partícula.',
    extraHint: 'Evaporación y condensación son cambios de estado; la reflexión es propia de ondas como la luz. Ninguno describe calor que avanza por el metal.',
    concept: 'Transferencia de calor: conducción, convección y radiación.',
    explanation: 'La energía térmica se transmite a través del material por conducción: las partículas más calientes transfieren energía a sus vecinas por contacto directo.',
    competency: 'Ciencia aplicada (energía térmica)', reasoning: 'Científico',
    spell: 'Accio', visualEffect: 'heat-flow',
    visual: { kind: 'heat-cauldron' }
  });

  /* ---------- Ingeniería ---------- */
  add({
    id: 'P1-I01', grade: 1, category: 'engineering', scene: 'forest',
    type: 'numeric', component: 'numeric', difficulty: 1,
    title: 'El puente de Hagrid',
    context: '¡Este barranco no se cruza de un salto! Necesito saber cuánto mide el puente antes de tender las cuerdas.',
    question: 'Un puente está formado por cinco módulos iguales de 1,5 metros de longitud. ¿Cuál es su longitud total?',
    correctAnswer: 7.5, acceptedTolerance: 0, unit: 'metros',
    choices: [6.5, 7.5, 9, 75], // alternativas: respuesta + errores típicos
    hint: 'Todos los módulos miden lo mismo: piensa en una suma repetida.',
    extraHint: 'Puedes calcular primero dos módulos (3 m) y luego completar los cinco.',
    concept: 'Multiplicación con decimales (longitudes).',
    explanation: '5 × 1,5 = 7,5 metros. También: 1,5 + 1,5 + 1,5 + 1,5 + 1,5 = 7,5.',
    competency: 'Medición y cálculo de longitudes', reasoning: 'Espacial',
    spell: 'Reparo', visualEffect: 'bridge-build',
    visual: { kind: 'bridge-modules', count: 5, length: '1,5 m' }
  });
  add({
    id: 'P1-I02', grade: 1, category: 'engineering', scene: 'forest',
    type: 'numeric', component: 'balance', difficulty: 2,
    title: 'La palanca encantada',
    context: 'Esta palanca sostiene la pasarela. Si la equilibramos, la piedra se levanta sola. Elige bien el peso.',
    question: 'Un objeto de 20 N está a 2 metros del punto de apoyo. ¿Qué fuerza debe colocarse a 4 metros del lado contrario para equilibrarlo, despreciando el peso de la barra?',
    correctAnswer: 10, acceptedTolerance: 0, unit: 'N',
    choices: [5, 10, 20, 40], // alternativas: respuesta + errores típicos
    balance: { left: { force: 20, distance: 2 }, rightDistance: 4, weights: [5, 10, 15, 20, 40] },
    hint: 'En una palanca equilibrada, fuerza × distancia es igual a ambos lados.',
    extraHint: 'Calcula el momento del lado izquierdo (20 N × 2 m). El lado derecho debe producir el mismo momento con el doble de distancia.',
    concept: 'Ley de la palanca (equilibrio de momentos).',
    explanation: '20 × 2 = F × 4, entonces 40 = 4F y F = 10 N. A mayor distancia del apoyo, se necesita menos fuerza.',
    competency: 'Equilibrio de fuerzas', reasoning: 'Espacial y matemático',
    spell: 'Wingardium Leviosa', visualEffect: 'lever-balance',
    visual: { kind: 'lever', left: 20, dl: 2, dr: 4 }
  });
  add({
    id: 'P1-I03', grade: 1, category: 'engineering', scene: 'forest',
    type: 'choice', component: 'runes', difficulty: 1,
    title: 'El camino del bosque',
    context: 'Tres senderos llegan al claro. Todos son igual de seguros… esta vez. Escoge el que ahorre más pasos.',
    question: 'Tres caminos permiten llegar al mismo punto: Camino A: 120 metros. Camino B: 90 metros. Camino C: 150 metros. Si todos son igual de seguros y el objetivo es minimizar la distancia, ¿cuál debes seleccionar?',
    options: [
      { id: 'a', text: 'Camino A (120 m).' },
      { id: 'b', text: 'Camino B (90 m).' },
      { id: 'c', text: 'Camino C (150 m).' }
    ],
    shuffleOptions: true, correctAnswer: 'b',
    hint: 'Minimizar significa elegir el valor más pequeño del criterio indicado.',
    extraHint: 'Como la seguridad es igual, el único criterio que importa es la distancia.',
    concept: 'Optimización con un solo criterio.',
    explanation: '90 metros es la menor distancia; por eso el camino B es la mejor elección.',
    competency: 'Toma de decisiones y optimización', reasoning: 'Toma de decisiones',
    spell: 'Lumos', visualEffect: 'route-light',
    visual: { kind: 'routes', routes: [{ id: 'a', label: 'A', meters: 120 }, { id: 'b', label: 'B', meters: 90 }, { id: 'c', label: 'C', meters: 150 }] }
  });

  /* ---------- Tecnología ---------- */
  add({
    id: 'P1-T01', grade: 1, category: 'technology', scene: 'room',
    type: 'choice', component: 'runes', difficulty: 1,
    title: 'El algoritmo de la puerta',
    context: '¡Las máquinas de esta sala obedecen instrucciones al pie de la letra! Elige el orden que abre la puerta.',
    question: 'Para abrir la puerta hay cuatro instrucciones: girar la llave, introducir la llave, empujar la puerta y tomar la llave. ¿En qué orden deben ejecutarse?',
    options: [
      { id: 'a', text: 'Tomar la llave → Introducir la llave → Girar la llave → Empujar la puerta.' },
      { id: 'b', text: 'Introducir la llave → Tomar la llave → Girar la llave → Empujar la puerta.' },
      { id: 'c', text: 'Tomar la llave → Girar la llave → Introducir la llave → Empujar la puerta.' },
      { id: 'd', text: 'Tomar la llave → Introducir la llave → Empujar la puerta → Girar la llave.' }
    ],
    shuffleOptions: true, correctAnswer: 'a',
    hint: 'Cada instrucción necesita que la anterior ya se haya cumplido.',
    extraHint: '¿Qué instrucción no depende de ninguna otra? Empieza por ella; la puerta solo se empuja cuando ya está desbloqueada.',
    concept: 'Algoritmos y dependencias entre instrucciones.',
    explanation: 'Orden correcto: 1) Tomar la llave, 2) Introducir la llave, 3) Girar la llave, 4) Empujar la puerta. Un algoritmo ordena las instrucciones según sus dependencias.',
    competency: 'Pensamiento computacional (secuenciación)', reasoning: 'Computacional',
    spell: 'Alohomora', visualEffect: 'machine-run',
    visual: { kind: 'algorithm' }
  });
  add({
    id: 'P1-T02', grade: 1, category: 'technology', scene: 'room',
    type: 'choice', component: 'runes', difficulty: 1,
    title: 'El circuito mágico',
    context: 'Esta lámpara rúnica ilumina la salida. Elige la configuración de los interruptores y pon a prueba tu razonamiento.',
    question: 'Una lámpara se activa únicamente cuando los interruptores A y B están encendidos. ¿Qué configuración enciende la lámpara?',
    shuffleOptions: false, correctAnswer: 'd',
    options: [
      { id: 'a', text: 'A apagado y B apagado.' },
      { id: 'b', text: 'A encendido y B apagado.' },
      { id: 'c', text: 'A apagado y B encendido.' },
      { id: 'd', text: 'A encendido y B encendido.' }
    ],
    hint: 'La palabra "únicamente" indica que deben cumplirse ambas condiciones a la vez.',
    extraHint: 'En un circuito en serie la corriente debe atravesar los dos interruptores. Si uno está abierto, ¿puede pasar?',
    concept: 'Operación lógica AND (conjunción).',
    explanation: 'Configuración correcta: A encendido y B encendido. Corresponde a una operación lógica AND: el resultado es verdadero solo si ambas entradas son verdaderas.',
    competency: 'Lógica booleana', reasoning: 'Lógico',
    spell: 'Lumos', visualEffect: 'lamp-on',
    visual: { kind: 'series-circuit' }
  });
  add({
    id: 'P1-T03', grade: 1, category: 'technology', scene: 'room',
    type: 'choice', component: 'runes', difficulty: 1,
    title: 'Los cristales binarios',
    context: 'La máquina parpadea con un ritmo. Anticipa su siguiente señal.',
    question: 'Una máquina utiliza la secuencia: 1, 0, 1, 0, 1, 0. ¿Cuál es el siguiente valor si continúa el patrón?',
    options: [
      { id: 'a', text: '0' }, { id: 'b', text: '1' }, { id: 'c', text: '2' }, { id: 'd', text: '10' }
    ],
    shuffleOptions: false, correctAnswer: 'b',
    hint: 'Observa qué valor sigue siempre a cada 0.',
    extraHint: 'La secuencia binaria solo usa dos símbolos; descarta lo que no sea uno de ellos.',
    concept: 'Patrones alternantes y sistema binario.',
    explanation: 'Los valores 1 y 0 se alternan. Después de un 0 siempre aparece un 1, por lo tanto el siguiente valor es 1.',
    competency: 'Reconocimiento de patrones', reasoning: 'Inductivo',
    spell: 'Lumos', visualEffect: 'crystal-blink',
    visual: { kind: 'binary-seq', items: [1, 0, 1, 0, 1, 0] }
  });

  /* ---------- Batalla final ---------- */
  add({
    id: 'P1-F01', grade: 1, category: 'final', scene: 'chamber',
    type: 'numeric', component: 'numeric', difficulty: 2,
    title: 'Los fragmentos perdidos',
    context: 'Voldemort drena los depósitos de energía. Calcula cuánta queda para lanzar tu hechizo.',
    question: 'Hay cuatro depósitos con 12 unidades de energía cada uno. Voldemort absorbe 15 unidades en total. ¿Cuánta energía permanece disponible?',
    correctAnswer: 33, acceptedTolerance: 0, unit: 'unidades',
    choices: [27, 33, 48, 63], // alternativas: respuesta + errores típicos
    hint: 'Primero calcula la energía total; después considera lo que se pierde.',
    extraHint: 'Cuatro depósitos iguales forman una multiplicación; la absorción de Voldemort es una resta sobre ese total.',
    concept: 'Operaciones combinadas (multiplicación y resta).',
    explanation: '4 × 12 = 48 unidades en total. 48 − 15 = 33 unidades disponibles.',
    competency: 'Razonamiento aritmético integrado', reasoning: 'Matemático',
    spell: 'Expelliarmus', visualEffect: 'spell-beam',
    visual: { kind: 'deposits', count: 4, each: 12, drained: 15 }
  });
  add({
    id: 'P1-F02', grade: 1, category: 'final', scene: 'chamber',
    type: 'choice', component: 'runes', difficulty: 1,
    title: 'La puerta de los elementos',
    context: 'Para reflejar la maldición necesitas activar exactamente los cristales correctos.',
    question: 'Para abrir una puerta se requieren exactamente dos cristales activos: uno azul y uno verde. Los cristales disponibles son rojo, azul, dorado y verde. ¿Qué combinación abre la puerta?',
    options: [
      { id: 'a', text: 'Activar el cristal azul y el cristal verde.' },
      { id: 'b', text: 'Activar el cristal rojo y el cristal verde.' },
      { id: 'c', text: 'Activar los cristales azul, verde y dorado.' },
      { id: 'd', text: 'Activar los cuatro cristales.' }
    ],
    shuffleOptions: true, correctAnswer: 'a',
    hint: 'La condición exige dos cristales concretos al mismo tiempo; ni más ni menos.',
    extraHint: 'Relee los colores que menciona la condición y comprueba que tu selección no incluya ninguno adicional.',
    concept: 'Condiciones simultáneas (conjunción).',
    explanation: 'Los cristales correctos son el azul y el verde: ambos cumplen la condición de forma simultánea y no se añade ningún otro.',
    competency: 'Interpretación de condiciones', reasoning: 'Lógico',
    spell: 'Expelliarmus', visualEffect: 'spell-beam',
    visual: { kind: 'crystals4' }
  });
  add({
    id: 'P1-F03', grade: 1, category: 'final', scene: 'chamber',
    type: 'numeric', component: 'numeric', difficulty: 1,
    title: 'El hechizo proporcional',
    context: 'Cada varita que se une a ti amplifica tu hechizo. ¿Cuánta energía reunirán cinco?',
    question: 'Tres varitas generan 18 unidades de energía cuando todas producen la misma cantidad. ¿Cuántas unidades generarán cinco varitas idénticas?',
    correctAnswer: 30, acceptedTolerance: 0, unit: 'unidades',
    choices: [20, 30, 36, 90], // alternativas: respuesta + errores típicos
    hint: 'Averigua primero cuánto produce una sola varita.',
    extraHint: 'Este es un problema de reducción a la unidad: divide y luego multiplica.',
    concept: 'Proporcionalidad directa (reducción a la unidad).',
    explanation: 'Cada varita genera 18 / 3 = 6 unidades. Cinco varitas generan 5 × 6 = 30 unidades.',
    competency: 'Proporcionalidad', reasoning: 'Matemático',
    spell: 'Expelliarmus', visualEffect: 'spell-beam',
    visual: { kind: 'wands', known: 3, knownValue: 18, target: 5 }
  });

  /* =======================================================================
     SEGUNDO BGU
     ======================================================================= */

  /* ---------- Matemáticas y lógica ---------- */
  add({
    id: 'P2-M01', grade: 2, category: 'mathematics', scene: 'library',
    type: 'numeric', component: 'lock', difficulty: 2,
    title: 'La ecuación encantada',
    context: 'La cerradura está grabada con una ecuación. El valor de la incógnita es la combinación.',
    question: 'Resuelve: 3x + 7 = 31. ¿Cuál es el valor de x?',
    correctAnswer: 8, acceptedTolerance: 0, unit: '',
    choices: [6, 8, 10, 24], // alternativas: respuesta + errores típicos
    hint: 'Aísla la x deshaciendo las operaciones en orden inverso.',
    extraHint: 'Primero elimina el término independiente de ambos lados; después reparte entre el coeficiente de x.',
    concept: 'Ecuaciones lineales de primer grado.',
    explanation: '3x + 7 = 31 → 3x = 31 − 7 = 24 → x = 24 / 3 = 8. Comprobación: 3 × 8 + 7 = 31.',
    competency: 'Álgebra', reasoning: 'Matemático',
    spell: 'Alohomora', visualEffect: 'unlock-door',
    visual: { kind: 'equation', text: '3x + 7 = 31' }
  });
  add({
    id: 'P2-M02', grade: 2, category: 'mathematics', scene: 'library',
    type: 'numeric', component: 'numeric', difficulty: 1,
    title: 'Los números invisibles',
    context: 'Las páginas de este libro perdieron un número. Restáuralo y el libro recuperará su fórmula.',
    question: 'Completa la secuencia: 1, 4, 9, 16, 25, …',
    correctAnswer: 36, acceptedTolerance: 0, unit: '',
    choices: [30, 34, 36, 49], // alternativas: respuesta + errores típicos
    hint: 'Relaciona cada número con su posición en la secuencia.',
    extraHint: 'Prueba a multiplicar cada posición por sí misma: 1×1, 2×2, …',
    concept: 'Números cuadrados (patrones).',
    explanation: 'Son los cuadrados de los números naturales: 1², 2², 3², 4², 5². El siguiente es 6² = 36.',
    competency: 'Reconocimiento de patrones', reasoning: 'Inductivo',
    spell: 'Revelio', visualEffect: 'book-glow',
    visual: { kind: 'sequence', items: [1, 4, 9, 16, 25] }
  });
  add({
    id: 'P2-M03', grade: 2, category: 'mathematics', scene: 'library',
    type: 'choice', component: 'runes', difficulty: 2,
    title: 'El cofre probabilístico',
    context: 'Un cofre hechizado entrega un cristal al azar. Calcula sus posibilidades antes de abrirlo.',
    question: 'Un cofre contiene cuatro cristales azules, tres verdes y tres rojos. Todos tienen la misma probabilidad de ser extraídos. ¿Cuál es la probabilidad de extraer un cristal azul?',
    options: [
      { id: 'a', text: '30 %' }, { id: 'b', text: '40 %' }, { id: 'c', text: '60 %' }, { id: 'd', text: '70 %' }
    ],
    shuffleOptions: false, correctAnswer: 'b',
    hint: 'Probabilidad = casos favorables / casos posibles.',
    extraHint: 'Cuenta primero cuántos cristales hay en total en el cofre.',
    concept: 'Probabilidad clásica (regla de Laplace).',
    explanation: 'Hay 4 + 3 + 3 = 10 cristales. P(azul) = 4/10 = 0,4 = 40 %.',
    competency: 'Probabilidad', reasoning: 'Matemático',
    spell: 'Accio', visualEffect: 'chest-open',
    visual: { kind: 'chest', groups: [{ color: '#38BDF8', name: 'azules', n: 4 }, { color: '#10B981', name: 'verdes', n: 3 }, { color: '#DC2626', name: 'rojos', n: 3 }] }
  });

  /* ---------- Ciencia ---------- */
  add({
    id: 'P2-C01', grade: 2, category: 'science', scene: 'potions',
    type: 'numeric', component: 'lab', difficulty: 2,
    title: 'La dilución mágica',
    context: 'Una solución demasiado concentrada es peligrosa. Calcula su nueva concentración después de diluirla.',
    question: 'Una solución contiene 20 gramos de soluto en 100 ml de volumen total. Se añade agua hasta alcanzar 200 ml de volumen total, sin perder soluto. ¿Cuál es la concentración final en gramos por cada 100 ml?',
    correctAnswer: 10, acceptedTolerance: 0, unit: 'g/100 ml',
    choices: [5, 10, 20, 40], // alternativas: respuesta + errores típicos
    lab: { min: 0, max: 40, step: 1, label: 'Concentración final', unit: 'g/100 ml' },
    hint: 'Al añadir agua, la cantidad de soluto no cambia; solo cambia el volumen.',
    extraHint: 'Si el volumen se multiplica por un factor, ¿qué le ocurre a la cantidad de soluto que hay en cada 100 ml?',
    concept: 'Dilución: conservación del soluto (C₁V₁ = C₂V₂).',
    explanation: 'El soluto permanece constante (20 g) y el volumen se duplica (de 100 a 200 ml). Hay 20 g en 200 ml, es decir, 10 g por cada 100 ml.',
    competency: 'Interpretación de concentraciones', reasoning: 'Científico',
    spell: 'Accio', visualEffect: 'potion-color',
    visual: { kind: 'dilution' }
  });
  add({
    id: 'P2-C02', grade: 2, category: 'science', scene: 'potions',
    type: 'numeric', component: 'numeric', difficulty: 1,
    title: 'El objeto en movimiento',
    context: 'Una escoba atraviesa el aula a velocidad constante. Determina su rapidez.',
    question: 'Una escoba recorre 120 metros en 8 segundos a velocidad constante. ¿Cuál es su velocidad?',
    correctAnswer: 15, acceptedTolerance: 0, unit: 'm/s',
    choices: [10, 15, 112, 960], // alternativas: respuesta + errores típicos
    hint: 'La velocidad indica cuántos metros se recorren en cada segundo.',
    extraHint: 'Relaciona la distancia total con el tiempo total mediante una división.',
    concept: 'Movimiento rectilíneo uniforme (v = d / t).',
    explanation: 'velocidad = distancia / tiempo = 120 m / 8 s = 15 m/s.',
    competency: 'Física (cinemática)', reasoning: 'Científico',
    spell: 'Wingardium Leviosa', visualEffect: 'broom-fly',
    visual: { kind: 'broom', distance: '120 m', time: '8 s' }
  });
  add({
    id: 'P2-C03', grade: 2, category: 'science', scene: 'potions',
    type: 'choice', component: 'runes', difficulty: 2,
    title: 'El experimento de Hermione',
    context: 'Granger diseñó un experimento sobre la temperatura. Elige el diseño que permite conclusiones válidas.',
    question: 'Se estudia cómo la temperatura afecta la velocidad de una reacción química. ¿Qué diseño experimental permite evaluar mejor esta relación?',
    options: [
      { id: 'a', text: 'Cambiar simultáneamente la temperatura y la cantidad de reactivo.' },
      { id: 'b', text: 'Mantener todas las condiciones iguales y variar únicamente la temperatura.' },
      { id: 'c', text: 'Utilizar reactivos diferentes en cada prueba.' },
      { id: 'd', text: 'Realizar una sola medición sin registrar temperatura.' }
    ],
    shuffleOptions: true, correctAnswer: 'b',
    hint: 'Si cambian varias cosas a la vez, ¿cómo sabrías cuál produjo el efecto?',
    extraHint: 'Busca el diseño que controle todas las variables excepto la que se quiere estudiar.',
    concept: 'Control de variables en el diseño experimental.',
    explanation: 'Mantener todas las condiciones iguales y variar únicamente la temperatura permite atribuir los cambios en la velocidad de reacción a la temperatura.',
    competency: 'Diseño experimental', reasoning: 'Científico',
    spell: 'Revelio', visualEffect: 'potion-color',
    visual: { kind: 'thermo' }
  });

  /* ---------- Ingeniería ---------- */
  add({
    id: 'P2-I01', grade: 2, category: 'engineering', scene: 'forest',
    type: 'numeric', component: 'slider', difficulty: 2,
    title: 'La máquina de poleas',
    context: 'Esta carga de troncos bloquea el sendero. Con la polea correcta, ni siquiera yo tendría que sudar.',
    question: 'Una polea ideal distribuye una carga de 200 N entre dos segmentos verticales de cuerda que soportan la carga. ¿Qué fuerza se requiere para mantenerla en equilibrio?',
    correctAnswer: 100, acceptedTolerance: 0, unit: 'N',
    choices: [50, 100, 200, 400], // alternativas: respuesta + errores típicos
    slider: { min: 0, max: 200, step: 10, label: 'Fuerza aplicada', unit: 'N', load: 200 },
    hint: 'En un sistema ideal, cada segmento de cuerda que sostiene la carga soporta la misma tensión.',
    extraHint: 'Cuenta los segmentos que sostienen la carga y reparte el peso entre ellos.',
    concept: 'Ventaja mecánica de las poleas.',
    explanation: 'En el sistema ideal la carga se reparte entre dos segmentos: 200 N / 2 = 100 N.',
    competency: 'Máquinas simples', reasoning: 'Ingenieril',
    spell: 'Wingardium Leviosa', visualEffect: 'pulley-lift',
    visual: { kind: 'pulley', load: 200 }
  });
  add({
    id: 'P2-I02', grade: 2, category: 'engineering', scene: 'forest',
    type: 'numeric', component: 'numeric', difficulty: 2,
    title: 'La energía del cristal',
    context: 'Un cristal rueda por la pendiente del bosque. Calcula la energía que lleva antes de que choque con el puente.',
    question: 'Un objeto de 4 kg se mueve a 5 m/s. ¿Cuál es su energía cinética?',
    correctAnswer: 50, acceptedTolerance: 0, unit: 'J',
    choices: [10, 20, 50, 100], // alternativas: respuesta + errores típicos
    hint: 'La energía cinética depende de la masa y del cuadrado de la velocidad.',
    extraHint: 'Recuerda la fórmula Ec = ½ · m · v². Eleva primero la velocidad al cuadrado.',
    concept: 'Energía cinética.',
    explanation: 'Ec = ½ × 4 × 5² = ½ × 4 × 25 = 50 J.',
    competency: 'Energía y trabajo', reasoning: 'Científico-matemático',
    spell: 'Reparo', visualEffect: 'energy-wave',
    visual: { kind: 'kinetic', mass: '4 kg', speed: '5 m/s' }
  });
  add({
    id: 'P2-I03', grade: 2, category: 'engineering', scene: 'forest',
    type: 'choice', component: 'runes', difficulty: 2,
    title: 'El mecanismo más eficiente',
    context: 'Dos máquinas pueden mover el portón del bosque. Quedémonos con la que menos energía desperdicia.',
    question: 'Una máquina A recibe 100 J y entrega 80 J de energía útil. Una máquina B recibe 150 J y entrega 105 J. ¿Cuál es más eficiente?',
    options: [
      { id: 'a', text: 'Máquina A.' }, { id: 'b', text: 'Máquina B.' },
      { id: 'c', text: 'Ambas son iguales.' }, { id: 'd', text: 'No puede determinarse.' }
    ],
    shuffleOptions: false, correctAnswer: 'a',
    hint: 'Eficiencia = energía útil / energía recibida. Compara porcentajes, no cantidades absolutas.',
    extraHint: 'La máquina B entrega más julios, pero también recibe más. Calcula qué fracción aprovecha cada una.',
    concept: 'Eficiencia energética.',
    explanation: 'A: 80/100 = 80 %. B: 105/150 = 70 %. La máquina A es más eficiente.',
    competency: 'Análisis de variables', reasoning: 'Crítico',
    spell: 'Reparo', visualEffect: 'gear-spin',
    visual: { kind: 'machines', machines: [{ label: 'A', input: 100, output: 80 }, { label: 'B', input: 150, output: 105 }] }
  });

  /* ---------- Tecnología ---------- */
  add({
    id: 'P2-T01', grade: 2, category: 'technology', scene: 'room',
    type: 'numeric', component: 'numeric', difficulty: 2,
    title: 'El hechizo programado',
    context: '¡Esta máquina ejecuta un hechizo programado! Simula su código mentalmente, paso a paso.',
    question: 'Una máquina ejecuta el código mostrado. ¿Cuál es el valor final de energia?',
    code: 'let energia = 0;\nfor (let i = 0; i < 5; i++) {\n  energia += 3;\n}',
    correctAnswer: 15, acceptedTolerance: 0, unit: '',
    choices: [5, 12, 15, 18], // alternativas: respuesta + errores típicos
    hint: 'Cuenta cuántas veces se repite el ciclo y qué ocurre en cada repetición.',
    extraHint: 'i toma los valores 0, 1, 2, 3 y 4. En cada vuelta, energia aumenta en la misma cantidad.',
    concept: 'Ciclos (bucle for) y acumuladores.',
    explanation: 'El ciclo realiza cinco iteraciones (i = 0 a 4) y en cada una suma 3: 0 + 3 × 5 = 15.',
    competency: 'Pensamiento computacional (seguimiento de código)', reasoning: 'Computacional',
    spell: 'Wingardium Leviosa', visualEffect: 'machine-run',
    visual: { kind: 'code' }
  });
  add({
    id: 'P2-T02', grade: 2, category: 'technology', scene: 'room',
    type: 'choice', component: 'runes', difficulty: 2,
    title: 'El algoritmo defectuoso',
    context: 'Alguien saboteó la condición de esta puerta. Elige la condición correcta para repararla.',
    question: 'Una puerta debe abrirse cuando la energía sea mayor o igual a 50. ¿Cuál es la condición correcta?',
    options: [
      { id: 'a', text: 'energia > 50', code: true },
      { id: 'b', text: 'energia < 50', code: true },
      { id: 'c', text: 'energia >= 50', code: true },
      { id: 'd', text: 'energia === 0', code: true }
    ],
    shuffleOptions: true, correctAnswer: 'c',
    hint: 'Piensa en qué ocurre exactamente cuando la energía vale 50.',
    extraHint: 'Una de las condiciones deja fuera el valor 50, aunque acepta los mayores.',
    concept: 'Operadores relacionales y condiciones de borde.',
    explanation: 'energia >= 50 incluye tanto el valor 50 como los valores superiores. "energia > 50" excluye el 50.',
    competency: 'Depuración de algoritmos', reasoning: 'Computacional',
    spell: 'Reparo', visualEffect: 'machine-run',
    visual: null
  });
  add({
    id: 'P2-T03', grade: 2, category: 'technology', scene: 'room',
    type: 'numeric', component: 'numeric', difficulty: 2,
    title: 'El número binario',
    context: 'Cuatro cristales encendidos y apagados forman un número. Tradúcelo al sistema decimal.',
    question: '¿Qué número decimal corresponde al número binario 1011?',
    correctAnswer: 11, acceptedTolerance: 0, unit: '',
    choices: [3, 9, 11, 13], // alternativas: respuesta + errores típicos
    hint: 'Cada posición binaria vale el doble que la de su derecha.',
    extraHint: 'De derecha a izquierda, las posiciones valen 1, 2, 4 y 8. Suma solo las posiciones con 1.',
    concept: 'Sistema de numeración binario.',
    explanation: '1011₂ = 1×8 + 0×4 + 1×2 + 1×1 = 8 + 0 + 2 + 1 = 11.',
    competency: 'Representación de datos', reasoning: 'Computacional',
    spell: 'Lumos', visualEffect: 'crystal-blink',
    visual: { kind: 'binary-bits', bits: [1, 0, 1, 1] }
  });

  /* ---------- Batalla final ---------- */
  add({
    id: 'P2-F01', grade: 2, category: 'final', scene: 'chamber',
    type: 'numeric', component: 'numeric', difficulty: 2,
    title: 'El escudo de energía',
    context: 'Tu escudo convierte energía en protección, pero no toda se aprovecha. Calcula su potencia real.',
    question: 'Un mecanismo utiliza 250 J de energía y tiene una eficiencia del 80 %. ¿Cuánta energía útil genera?',
    correctAnswer: 200, acceptedTolerance: 0, unit: 'J',
    choices: [50, 200, 312.5, 330], // alternativas: respuesta + errores típicos
    hint: 'La eficiencia indica qué porcentaje de la energía recibida se convierte en energía útil.',
    extraHint: 'Expresa el 80 % como número decimal y aplícalo sobre la energía recibida.',
    concept: 'Eficiencia y porcentajes.',
    explanation: 'Energía útil = 250 × 0,80 = 200 J.',
    competency: 'Análisis integrado (energía)', reasoning: 'Matemático-científico',
    spell: 'Expelliarmus', visualEffect: 'spell-beam',
    visual: { kind: 'shield', input: '250 J', efficiency: '80 %' }
  });
  add({
    id: 'P2-F02', grade: 2, category: 'final', scene: 'chamber',
    type: 'numeric', component: 'numeric', difficulty: 2,
    title: 'Las puertas de Voldemort',
    context: 'Voldemort sella la cámara con símbolos combinados. Si sabes cuántas combinaciones existen, puedes deshacer el sello.',
    question: 'Existen tres símbolos disponibles para una primera posición y cuatro para una segunda posición. Cada símbolo inicial puede combinarse con cualquiera de los cuatro símbolos finales. ¿Cuántas combinaciones distintas pueden formarse?',
    correctAnswer: 12, acceptedTolerance: 0, unit: 'combinaciones',
    choices: [7, 12, 24, 64], // alternativas: respuesta + errores típicos
    hint: 'Por cada símbolo inicial hay varias opciones para el segundo.',
    extraHint: 'Puedes dibujar un diagrama de árbol: tres ramas iniciales y, de cada una, cuatro ramas.',
    concept: 'Principio multiplicativo (conteo).',
    explanation: 'Principio multiplicativo: 3 × 4 = 12 combinaciones distintas.',
    competency: 'Combinatoria', reasoning: 'Matemático',
    spell: 'Expelliarmus', visualEffect: 'spell-beam',
    visual: { kind: 'symbols', first: ['ᚠ', 'ᚢ', 'ᚦ'], second: ['△', '○', '□', '◇'] }
  });
  add({
    id: 'P2-F03', grade: 2, category: 'final', scene: 'chamber',
    type: 'choice', component: 'runes', difficulty: 2,
    title: 'La protección del castillo',
    context: 'El sistema de defensa de Hogwarts puede despertar. Comprueba sus condiciones con precisión.',
    question: 'El sistema de defensa se activa si el cristal está activo Y la energía es mayor o igual a 40. Si el cristal está activo y la energía es exactamente 40, ¿qué sucede?',
    options: [
      { id: 'a', text: 'El sistema se activa.' }, { id: 'b', text: 'El sistema no se activa.' },
      { id: 'c', text: 'El cristal se destruye.' }, { id: 'd', text: 'El resultado es indeterminado.' }
    ],
    shuffleOptions: true, correctAnswer: 'a',
    hint: 'Evalúa cada condición por separado y luego combínalas con Y.',
    extraHint: '"Mayor o igual a 40" incluye el propio 40.',
    concept: 'Conjunción lógica y desigualdades no estrictas.',
    explanation: 'El cristal está activo (verdadero) y 40 ≥ 40 (verdadero). Verdadero Y verdadero es verdadero: el sistema se activa.',
    competency: 'Lógica condicional', reasoning: 'Deductivo',
    spell: 'Expelliarmus', visualEffect: 'spell-beam',
    visual: { kind: 'logic-panel', rows: [['Cristal activo', 'Sí'], ['Energía', '40'], ['Regla', 'activo Y energía ≥ 40']] }
  });

  /* =======================================================================
     TERCERO BGU
     ======================================================================= */

  /* ---------- Matemáticas y lógica ---------- */
  add({
    id: 'P3-M01', grade: 3, category: 'mathematics', scene: 'library',
    type: 'numeric', component: 'numeric', difficulty: 2,
    title: 'El portal exponencial',
    context: 'El portal de la sección prohibida crece en poder cada minuto. Predice su energía antes de cruzarlo.',
    question: 'La energía inicial de un cristal es 5 unidades y se duplica cada minuto. ¿Cuánta energía tendrá después de cuatro minutos?',
    correctAnswer: 80, acceptedTolerance: 0, unit: 'unidades',
    choices: [13, 40, 80, 160], // alternativas: respuesta + errores típicos
    hint: 'Duplicar repetidamente es multiplicar por 2 una y otra vez.',
    extraHint: 'Modelo exponencial: E(t) = E₀ · 2ᵗ. Sustituye t = 4.',
    concept: 'Crecimiento exponencial.',
    explanation: 'E = 5 × 2⁴ = 5 × 16 = 80 unidades (5 → 10 → 20 → 40 → 80).',
    competency: 'Funciones exponenciales', reasoning: 'Matemático',
    spell: 'Revelio', visualEffect: 'portal-open',
    visual: { kind: 'exponential', start: 5, minutes: 4 }
  });
  add({
    id: 'P3-M02', grade: 3, category: 'mathematics', scene: 'library',
    type: 'numeric', component: 'graph', difficulty: 3,
    title: 'La función de optimización',
    context: 'El reloj astronómico alcanza su máxima energía en un único punto. Encuéntralo en la gráfica.',
    question: 'La energía de un mecanismo está representada por E(x) = −x² + 8x. ¿Para qué valor de x se obtiene la energía máxima?',
    correctAnswer: 4, acceptedTolerance: 0, unit: '',
    choices: [2, 4, 8, 16], // alternativas: respuesta + errores típicos
    graph: { a: -1, b: 8, c: 0, xMin: 0, xMax: 8, step: 0.5 },
    hint: 'La gráfica es una parábola que abre hacia abajo: su punto más alto es el vértice.',
    extraHint: 'El vértice de ax² + bx + c está en x = −b / (2a). También puedes usar la simetría: la parábola corta el eje x en 0 y en 8.',
    concept: 'Vértice de una función cuadrática (optimización).',
    explanation: 'Con a = −1 y b = 8: x = −b / (2a) = −8 / (−2) = 4. Además, por simetría, el vértice está a mitad de camino entre las raíces 0 y 8. E(4) = 16.',
    competency: 'Funciones y optimización', reasoning: 'Matemático',
    spell: 'Revelio', visualEffect: 'clock-align',
    visual: { kind: 'parabola' }
  });
  add({
    id: 'P3-M03', grade: 3, category: 'mathematics', scene: 'library',
    type: 'choice', component: 'runes', difficulty: 3,
    title: 'El cofre de probabilidad condicionada',
    context: 'Lo que ya ocurrió cambia lo que puede ocurrir. Ten en cuenta la extracción anterior.',
    question: 'Un cofre contiene cinco cristales: dos azules y tres verdes. Se extrae un cristal azul y no se devuelve al cofre. ¿Cuál es la probabilidad de que el siguiente cristal sea verde?',
    options: [
      { id: 'a', text: '1/5' }, { id: 'b', text: '2/5' }, { id: 'c', text: '3/4' }, { id: 'd', text: '1/2' }
    ],
    shuffleOptions: false, correctAnswer: 'c',
    hint: 'Después de la primera extracción, el cofre ya no tiene cinco cristales.',
    extraHint: 'Cuenta cuántos cristales quedan y cuántos de ellos son verdes tras retirar el azul.',
    concept: 'Probabilidad condicionada (extracción sin reposición).',
    explanation: 'Quedan cuatro cristales: uno azul y tres verdes. P(verde | se extrajo un azul) = 3/4.',
    competency: 'Probabilidad condicionada', reasoning: 'Matemático',
    spell: 'Accio', visualEffect: 'chest-open',
    visual: { kind: 'chest', groups: [{ color: '#38BDF8', name: 'azules', n: 2 }, { color: '#10B981', name: 'verdes', n: 3 }], removed: { color: '#38BDF8', name: 'azul' } }
  });

  /* ---------- Ciencia ---------- */
  add({
    id: 'P3-C01', grade: 3, category: 'science', scene: 'potions',
    type: 'numeric', component: 'lab', difficulty: 3,
    title: 'La reacción de los cristales',
    context: 'Una reacción solo produce lo que su reactivo más escaso permite. Identifica cuál es.',
    question: 'Una reacción sigue la proporción 2A + B → C. Si dispones de seis unidades de A y cuatro unidades de B, ¿cuántas unidades máximas de C pueden obtenerse?',
    correctAnswer: 3, acceptedTolerance: 0, unit: 'unidades de C',
    choices: [2, 3, 4, 6], // alternativas: respuesta + errores típicos
    lab: { min: 0, max: 8, step: 1, label: 'Unidades de C a producir', unit: 'C' },
    hint: 'Calcula cuántas unidades de C permite cada reactivo por separado.',
    extraHint: 'Cada C consume 2 de A y 1 de B. El reactivo que se agota primero limita la producción.',
    concept: 'Estequiometría y reactivo limitante.',
    explanation: 'Seis unidades de A alcanzan para 6 / 2 = 3 unidades de C; cuatro de B alcanzarían para 4. A es el reactivo limitante: se obtienen como máximo 3 unidades de C (sobra 1 unidad de B).',
    competency: 'Química (proporciones de reacción)', reasoning: 'Científico',
    spell: 'Accio', visualEffect: 'potion-color',
    visual: { kind: 'reaction', a: 6, b: 4 }
  });
  add({
    id: 'P3-C02', grade: 3, category: 'science', scene: 'potions',
    type: 'choice', component: 'runes', difficulty: 3,
    title: 'El experimento de Hogwarts',
    context: 'Un estudio sin grupo de comparación es una tentación peligrosa. ¿Qué afirmaría un científico riguroso?',
    question: 'Un grupo de estudiantes toma una poción y obtiene mejores resultados en una prueba. No existe grupo de comparación y tampoco se controlan otras variables. ¿Cuál es la conclusión científicamente más adecuada?',
    options: [
      { id: 'a', text: 'La poción produjo definitivamente la mejora.' },
      { id: 'b', text: 'La poción funciona en todas las personas.' },
      { id: 'c', text: 'Existe una mejoría observada, pero no puede atribuirse con certeza a la poción.' },
      { id: 'd', text: 'La poción no tiene ningún efecto.' }
    ],
    shuffleOptions: true, correctAnswer: 'c',
    hint: 'Distingue entre observar un cambio y demostrar qué lo causó.',
    extraHint: 'Sin grupo de control no sabemos qué habría pasado sin la poción; tampoco hay datos para negar que tuvo efecto.',
    concept: 'Correlación frente a causalidad; grupo de control.',
    explanation: 'Sin un diseño adecuado (grupo de comparación y control de variables) no puede establecerse causalidad: solo se puede afirmar que se observó una mejoría.',
    competency: 'Pensamiento crítico científico', reasoning: 'Crítico',
    spell: 'Revelio', visualEffect: 'potion-color',
    visual: { kind: 'bars-before-after' }
  });
  add({
    id: 'P3-C03', grade: 3, category: 'science', scene: 'potions',
    type: 'numeric', component: 'numeric', difficulty: 2,
    title: 'La electricidad del laboratorio',
    context: 'Este alambique funciona con corriente rúnica. Calcula la intensidad antes de conectarlo.',
    question: 'Un mecanismo funciona con un voltaje de 12 V y una resistencia de 4 Ω. ¿Cuál es la corriente eléctrica?',
    correctAnswer: 3, acceptedTolerance: 0, unit: 'A',
    choices: [0.33, 3, 8, 48], // alternativas: respuesta + errores típicos
    hint: 'Relaciona voltaje, corriente y resistencia con la ley de Ohm.',
    extraHint: 'V = I · R. Despeja la corriente.',
    concept: 'Ley de Ohm.',
    explanation: 'I = V / R = 12 V / 4 Ω = 3 A.',
    competency: 'Electricidad', reasoning: 'Científico',
    spell: 'Lumos', visualEffect: 'energy-wave',
    visual: { kind: 'ohm', v: '12 V', r: '4 Ω' }
  });

  /* ---------- Ingeniería ---------- */
  add({
    id: 'P3-I01', grade: 3, category: 'engineering', scene: 'forest',
    type: 'choice', component: 'runes', difficulty: 3,
    title: 'El puente óptimo',
    context: 'Necesitamos un puente para Buckbeak y compañía. Que aguante, pero sin gastar todas las monedas.',
    question: 'Se necesita construir un puente capaz de soportar al menos 500 kg. Diseños: A: 450 kg, 100 monedas. B: 600 kg, 180 monedas. C: 550 kg, 150 monedas. D: 800 kg, 250 monedas. ¿Cuál cumple el requisito de capacidad al menor costo?',
    options: [
      { id: 'a', text: 'Diseño A (450 kg; 100 monedas).' },
      { id: 'b', text: 'Diseño B (600 kg; 180 monedas).' },
      { id: 'c', text: 'Diseño C (550 kg; 150 monedas).' },
      { id: 'd', text: 'Diseño D (800 kg; 250 monedas).' }
    ],
    shuffleOptions: true, correctAnswer: 'c',
    hint: 'Primero descarta los diseños que no cumplen la restricción; después optimiza el costo.',
    extraHint: 'El diseño más barato de todos no soporta 500 kg. Compara solo los que sí lo hacen.',
    concept: 'Optimización con restricciones.',
    explanation: 'Cumplen la capacidad B, C y D. Entre ellos, C tiene el menor costo (150 monedas).',
    competency: 'Optimización de recursos', reasoning: 'Toma de decisiones',
    spell: 'Reparo', visualEffect: 'bridge-build',
    visual: { kind: 'designs', designs: [{ id: 'A', cap: 450, cost: 100 }, { id: 'B', cap: 600, cost: 180 }, { id: 'C', cap: 550, cost: 150 }, { id: 'D', cap: 800, cost: 250 }], need: 500 }
  });
  add({
    id: 'P3-I02', grade: 3, category: 'engineering', scene: 'forest',
    type: 'numeric', component: 'numeric', difficulty: 2,
    title: 'El mecanismo de potencia',
    context: 'Este molino rúnico mueve el agua del lago hasta mi cabaña. ¿Qué potencia desarrolla?',
    question: 'Una máquina realiza 1.200 J de trabajo en 15 segundos. ¿Cuál es su potencia media?',
    correctAnswer: 80, acceptedTolerance: 0, unit: 'W',
    choices: [8, 80, 800, 18000], // alternativas: respuesta + errores típicos
    hint: 'La potencia mide cuánto trabajo se realiza en cada segundo.',
    extraHint: 'P = W / t. Divide el trabajo total entre el tiempo empleado.',
    concept: 'Potencia mecánica.',
    explanation: 'P = W / t = 1.200 J / 15 s = 80 W.',
    competency: 'Trabajo y potencia', reasoning: 'Científico-matemático',
    spell: 'Reparo', visualEffect: 'gear-spin',
    visual: { kind: 'power', work: '1.200 J', time: '15 s' }
  });
  add({
    id: 'P3-I03', grade: 3, category: 'engineering', scene: 'forest',
    type: 'numeric', component: 'numeric', difficulty: 3,
    title: 'Las máquinas conectadas',
    context: 'Dos mecanismos en cadena mueven el puente levadizo. Cada uno pierde un poco de energía.',
    question: 'Una máquina entrega el 90 % de la energía que recibe. Esa energía alimenta una segunda máquina con eficiencia del 80 %. ¿Cuál es la eficiencia total del sistema, expresada como porcentaje?',
    correctAnswer: 72, acceptedTolerance: 0, unit: '%',
    choices: [10, 72, 85, 170], // alternativas: respuesta + errores típicos
    hint: 'La segunda máquina solo trabaja con lo que le entrega la primera.',
    extraHint: 'Supón que entran 100 J a la primera máquina y sigue la energía por la cadena.',
    concept: 'Eficiencia de sistemas en serie (producto de eficiencias).',
    explanation: 'Eficiencia total = 0,90 × 0,80 = 0,72 = 72 %. Con 100 J: la primera entrega 90 J y la segunda, 72 J.',
    competency: 'Análisis de sistemas', reasoning: 'Ingenieril',
    spell: 'Reparo', visualEffect: 'gear-spin',
    visual: { kind: 'chain', stages: ['90 %', '80 %'] }
  });

  /* ---------- Tecnología ---------- */
  add({
    id: 'P3-T01', grade: 3, category: 'technology', scene: 'room',
    type: 'numeric', component: 'numeric', difficulty: 3,
    title: 'El algoritmo recursivo',
    context: '¡Un hechizo que se invoca a sí mismo! Sigue cada llamada hasta su caso base.',
    question: '¿Cuál es el resultado de hechizo(4) según el código mostrado?',
    code: 'function hechizo(n) {\n  if (n <= 1) return 1;\n  return n * hechizo(n - 1);\n}',
    correctAnswer: 24, acceptedTolerance: 0, unit: '',
    choices: [4, 10, 12, 24], // alternativas: respuesta + errores típicos
    hint: 'Cada llamada espera el resultado de la llamada con n − 1 hasta llegar a n ≤ 1.',
    extraHint: 'Escribe la cadena: hechizo(4) = 4 × hechizo(3), hechizo(3) = 3 × hechizo(2)… y resuelve de abajo hacia arriba.',
    concept: 'Recursividad (factorial).',
    explanation: 'hechizo(4) = 4 × 3 × 2 × 1 = 24. Es la función factorial: 4! = 24.',
    competency: 'Pensamiento computacional (recursividad)', reasoning: 'Computacional',
    spell: 'Wingardium Leviosa', visualEffect: 'machine-run',
    visual: { kind: 'code' }
  });
  add({
    id: 'P3-T02', grade: 3, category: 'technology', scene: 'room',
    type: 'choice', component: 'runes', difficulty: 2,
    title: 'La búsqueda del cristal',
    context: 'Los cristales de esta vitrina están ordenados. Un buscador eficiente empieza por el centro.',
    question: 'Una lista contiene los números 2, 5, 8, 11, 14, 17, 20. Para buscar el número 14 mediante búsqueda binaria, primero se revisa el número central. ¿Qué número se revisa primero?',
    options: [
      { id: 'n5', text: '5' }, { id: 'n8', text: '8' }, { id: 'n11', text: '11' }, { id: 'n14', text: '14' }
    ],
    shuffleOptions: false, correctAnswer: 'n11',
    hint: 'La búsqueda binaria no empieza por el número buscado, sino por la posición central de la lista.',
    extraHint: 'Con siete elementos, la posición central deja tres elementos a cada lado.',
    concept: 'Búsqueda binaria en listas ordenadas.',
    explanation: 'La posición central de siete elementos es la cuarta: el número 11. Como 14 > 11, la búsqueda continuaría en la mitad derecha.',
    competency: 'Algoritmos de búsqueda', reasoning: 'Computacional',
    spell: 'Accio', visualEffect: 'crystal-blink',
    visual: { kind: 'sorted-list', items: [2, 5, 8, 11, 14, 17, 20] }
  });
  add({
    id: 'P3-T03', grade: 3, category: 'technology', scene: 'room',
    type: 'choice', component: 'runes', difficulty: 2,
    title: 'La lógica de protección',
    context: 'El circuito protector combina compuertas. Observa el estado de cada interruptor y deduce la salida.',
    question: 'Un sistema utiliza la condición (A AND B) OR C. Si A es verdadero, B es falso y C es verdadero, ¿cuál es el resultado?',
    options: [
      { id: 'a', text: 'Verdadero.' }, { id: 'b', text: 'Falso.' }, { id: 'c', text: 'Indefinido.' }, { id: 'd', text: 'Error.' }
    ],
    shuffleOptions: false, correctAnswer: 'a',
    hint: 'Resuelve primero el paréntesis y después aplica OR.',
    extraHint: 'OR solo necesita que una de sus entradas sea verdadera.',
    concept: 'Compuertas lógicas AND y OR (precedencia).',
    explanation: 'A AND B = verdadero AND falso = falso. Falso OR C = falso OR verdadero = verdadero.',
    competency: 'Lógica booleana', reasoning: 'Lógico',
    spell: 'Lumos', visualEffect: 'lamp-on',
    visual: { kind: 'logic-circuit', a: true, b: false, c: true }
  });

  /* ---------- Batalla final ---------- */
  add({
    id: 'P3-F01', grade: 3, category: 'final', scene: 'chamber',
    type: 'numeric', component: 'numeric', difficulty: 2,
    title: 'La frecuencia del hechizo',
    context: 'Para contrarrestar la maldición, tu hechizo debe vibrar a la misma frecuencia que ella.',
    question: 'Un mecanismo genera 120 pulsaciones en 30 segundos. ¿Cuál es su frecuencia en hercios?',
    correctAnswer: 4, acceptedTolerance: 0, unit: 'Hz',
    choices: [0.25, 4, 90, 3600], // alternativas: respuesta + errores típicos
    hint: 'Un hercio equivale a una pulsación por segundo.',
    extraHint: 'Divide el número de pulsaciones entre el tiempo en segundos.',
    concept: 'Frecuencia (f = n / t).',
    explanation: 'f = 120 pulsaciones / 30 s = 4 pulsaciones por segundo = 4 Hz.',
    competency: 'Ondas y fenómenos periódicos', reasoning: 'Científico',
    spell: 'Expelliarmus', visualEffect: 'spell-beam',
    visual: { kind: 'pulses', n: 120, t: '30 s' }
  });
  add({
    id: 'P3-F02', grade: 3, category: 'final', scene: 'chamber',
    type: 'choice', component: 'runes', difficulty: 3,
    title: 'La deducción definitiva',
    context: 'Voldemort intenta confundirte con falsas conclusiones. Solo la deducción válida rompe su escudo.',
    question: 'Se sabe que si el cristal está activo, la puerta se ilumina. La puerta no está iluminada. ¿Qué conclusión puede obtenerse necesariamente, si la regla anterior siempre se cumple?',
    options: [
      { id: 'a', text: 'El cristal no está activo.' }, { id: 'b', text: 'El cristal está activo.' },
      { id: 'c', text: 'La puerta está abierta.' }, { id: 'd', text: 'Voldemort ha destruido la puerta.' }
    ],
    shuffleOptions: true, correctAnswer: 'a',
    hint: 'Si la consecuencia de una regla no ocurrió, ¿qué podemos decir de su causa?',
    extraHint: 'Regla: activo → iluminada. Si el cristal estuviera activo, la puerta tendría que estar iluminada.',
    concept: 'Inferencia lógica: modus tollens.',
    explanation: 'Si P → Q y no Q, entonces no P. Como la puerta no está iluminada, el cristal no está activo (modus tollens). Las otras opciones no se deducen de la información.',
    competency: 'Deducción formal', reasoning: 'Deductivo',
    spell: 'Expelliarmus', visualEffect: 'spell-beam',
    visual: { kind: 'logic-panel', rows: [['Regla', 'Cristal activo → Puerta iluminada'], ['Observación', 'La puerta NO está iluminada']] }
  });
  add({
    id: 'P3-F03', grade: 3, category: 'final', scene: 'chamber',
    type: 'choice', component: 'runes', difficulty: 3,
    title: 'La optimización energética de Hogwarts',
    context: 'El castillo necesita energía para resistir. Elige el mecanismo que cumple el objetivo gastando lo mínimo.',
    question: 'El castillo necesita al menos 100 unidades de energía útil. A: consume 200 unidades, 60 % de eficiencia. B: consume 150, 80 %. C: consume 100, 90 %. D: consume 130, 75 %. ¿Cuál cumple el objetivo con el menor consumo energético?',
    options: [
      { id: 'a', text: 'Mecanismo A.' }, { id: 'b', text: 'Mecanismo B.' },
      { id: 'c', text: 'Mecanismo C.' }, { id: 'd', text: 'Mecanismo D.' }
    ],
    shuffleOptions: false, correctAnswer: 'b',
    hint: 'Calcula la energía útil de cada mecanismo (consumo × eficiencia) antes de comparar consumos.',
    extraHint: 'El mecanismo con mayor eficiencia no siempre alcanza el mínimo requerido. Descarta los que no llegan a 100.',
    concept: 'Optimización con restricciones y eficiencia.',
    explanation: 'A entrega 120 unidades; B entrega 120; C entrega 90; D entrega 97,5. Solo A y B cumplen el objetivo, y B consume menos (150 frente a 200).',
    competency: 'Análisis integrado y optimización', reasoning: 'Toma de decisiones',
    spell: 'Expelliarmus', visualEffect: 'spell-beam',
    visual: { kind: 'machines4', machines: [{ label: 'A', input: 200, eff: 60 }, { label: 'B', input: 150, eff: 80 }, { label: 'C', input: 100, eff: 90 }, { label: 'D', input: 130, eff: 75 }], need: 100 }
  });

  /* =======================================================================
     AMPLIACIÓN v1.4 — 30 preguntas nuevas (2 por categoría y curso).
     Con 5 preguntas por categoría, cada partida usa 2: un estudiante ve
     el 40 % del banco de su curso en lugar del 67 %, y las partidas se
     repiten mucho menos.
     ======================================================================= */
  var SCENE = { mathematics: 'library', science: 'potions', engineering: 'forest', technology: 'room', arts: 'gallery', final: 'chamber' };
  function more(q) {
    q.scene = SCENE[q.category];
    if (q.choices) { q.type = 'numeric'; q.component = 'numeric'; q.acceptedTolerance = 0; q.unit = q.unit || ''; }
    else { q.type = 'choice'; q.component = 'runes'; q.shuffleOptions = q.shuffleOptions !== false; }
    add(q);
  }
  function opts(a, b, c, d) { return [{ id: 'a', text: a }, { id: 'b', text: b }, { id: 'c', text: c }, { id: 'd', text: d }]; }

  /* ---------- Primero BGU ---------- */
  more({ id: 'P1-M04', grade: 1, category: 'mathematics', difficulty: 1, title: 'Plumas a buen precio',
    context: 'En el Callejón Diagon los precios son proporcionales. Calcula sin dejarte engañar.',
    question: 'Si 4 plumas cuestan 10 sickles, ¿cuánto cuestan 6 plumas al mismo precio?',
    correctAnswer: 15, unit: 'sickles', choices: [12, 15, 16, 24],
    hint: 'Primero averigua cuánto cuesta una sola pluma.', extraHint: '10 ÷ 4 = 2,5 sickles por pluma.',
    concept: 'Proporcionalidad directa.', explanation: 'Una pluma cuesta 10 ÷ 4 = 2,5 sickles. Seis plumas cuestan 6 × 2,5 = 15 sickles.',
    competency: 'Razonamiento proporcional', reasoning: 'Matemático', spell: 'Accio', visualEffect: 'book-glow' });
  more({ id: 'P1-M05', grade: 1, category: 'mathematics', difficulty: 1, title: 'El tapiz dorado',
    context: 'Este tapiz necesita un borde de cinta dorada. No compres de más.',
    question: 'Un tapiz rectangular mide 3 m de alto y 5 m de ancho. ¿Cuántos metros de cinta se necesitan para rodear todo su borde?',
    correctAnswer: 16, unit: 'm', choices: [8, 15, 16, 30],
    hint: 'Rodear el borde es recorrer los cuatro lados.', extraHint: 'Un rectángulo tiene dos lados de 3 m y dos de 5 m.',
    concept: 'Perímetro de un rectángulo.', explanation: 'Perímetro = 2 × (3 + 5) = 16 m. 15 sería el área (3 × 5), que mide superficie, no borde.',
    competency: 'Geometría aplicada', reasoning: 'Espacial', spell: 'Reparo', visualEffect: 'rune-activate' });
  more({ id: 'P1-C04', grade: 1, category: 'science', difficulty: 1, title: 'El caldero que no se calienta más',
    context: 'Un buen pocionista sabe lo que pasa cuando el agua hierve. Piensa antes de avivar el fuego.',
    question: 'Al nivel del mar, el agua hierve a 100 °C. Si sigues calentando el caldero mientras el agua hierve, ¿qué ocurre con su temperatura?',
    options: opts('Sube sin límite mientras haya fuego.', 'Se mantiene en unos 100 °C mientras quede agua líquida.', 'Baja, porque el agua se evapora.', 'Sube hasta 200 °C y luego se detiene.'),
    correctAnswer: 'b',
    hint: 'La energía que entra durante la ebullición se usa para algo distinto de subir la temperatura.', extraHint: 'Piensa en el cambio de estado: de líquido a vapor.',
    concept: 'Cambios de estado y calor latente.', explanation: 'Durante la ebullición, la energía se usa para convertir el líquido en vapor (calor latente), por eso la temperatura del agua se mantiene en unos 100 °C hasta que se evapora.',
    competency: 'Interpretación de fenómenos', reasoning: 'Científico', spell: 'Lumos', visualEffect: 'heat-flow' });
  more({ id: 'P1-C05', grade: 1, category: 'science', difficulty: 2, title: 'La poción más densa',
    context: 'Para saber si una poción flotará sobre otra, necesitas su densidad.',
    question: 'Un frasco contiene 200 ml de poción con una masa de 300 g. ¿Cuál es su densidad?',
    correctAnswer: 1.5, unit: 'g/ml', choices: [0.67, 1.5, 100, 500],
    hint: 'La densidad es masa dividida para volumen.', extraHint: 'Divide 300 g para 200 ml.',
    concept: 'Densidad.', explanation: 'Densidad = masa ÷ volumen = 300 g ÷ 200 ml = 1,5 g/ml. 0,67 aparece si se invierte la división.',
    competency: 'Cálculo de magnitudes', reasoning: 'Cuantitativo', spell: 'Revelio', visualEffect: 'potion-color' });
  more({ id: 'P1-I04', grade: 1, category: 'engineering', difficulty: 1, title: 'La rampa de Buckbeak',
    context: 'Buckbeak no sube rampas demasiado empinadas. Revisa la pendiente antes de construirla.',
    question: 'Una rampa sube 2 m de altura a lo largo de 10 m de distancia horizontal. ¿Cuál es su pendiente?',
    correctAnswer: 20, unit: '%', choices: [5, 10, 20, 50],
    hint: 'La pendiente compara cuánto sube con cuánto avanza.', extraHint: 'Pendiente = altura ÷ distancia horizontal, y luego × 100.',
    concept: 'Pendiente como razón.', explanation: '2 ÷ 10 = 0,2, es decir, 20 %. Por cada 100 m de avance, la rampa sube 20 m.',
    competency: 'Diseño con restricciones', reasoning: 'Matemático', spell: 'Reparo', visualEffect: 'bridge-build' });
  more({ id: 'P1-I05', grade: 1, category: 'engineering', difficulty: 1, title: 'El puente que no se tuerce',
    context: 'Mis puentes de madera siempre se doblaban, hasta que aprendí qué forma usar.',
    question: '¿Qué forma conviene repetir en la estructura de un puente de madera para que no se deforme con el peso?',
    options: opts('Cuadrados, porque tienen lados iguales.', 'Triángulos, porque no cambian de forma si sus lados no cambian.', 'Círculos, porque reparten el peso.', 'Rectángulos largos, porque usan menos piezas.'),
    correctAnswer: 'b',
    hint: 'Imagina empujar una esquina de un marco cuadrado y de uno triangular.', extraHint: 'Un cuadrado con uniones que giran se aplasta como un rombo; un triángulo no puede.',
    concept: 'Triangulación y rigidez estructural.', explanation: 'Un triángulo queda completamente definido por sus tres lados, así que no puede deformarse sin romperlos. Por eso las cerchas de puentes y techos usan triángulos.',
    competency: 'Análisis estructural', reasoning: 'Espacial', spell: 'Reparo', visualEffect: 'bridge-build' });
  more({ id: 'P1-T04', grade: 1, category: 'technology', difficulty: 2, title: 'El bucle encantado',
    context: '¡Este hechizo se repite solo! Sigue cada vuelta con cuidado.',
    question: 'Un programa empieza con x = 1 y repite 3 veces la instrucción «x = x × 2 + 1». ¿Cuánto vale x al final?',
    correctAnswer: 15, choices: [7, 9, 15, 31],
    hint: 'Haz una tabla con el valor de x después de cada repetición.', extraHint: 'Primera vuelta: 1 × 2 + 1 = 3.',
    concept: 'Bucles y seguimiento de variables.', explanation: '1 → 3 → 7 → 15. Tras tres repeticiones, x = 15. 31 sería una cuarta repetición.',
    competency: 'Pensamiento algorítmico', reasoning: 'Secuencial', spell: 'Lumos', visualEffect: 'machine-run',
    visual: { kind: 'sequence', items: [1, 3, 7] } });
  more({ id: 'P1-T05', grade: 1, category: 'technology', difficulty: 1, title: 'La contraseña binaria',
    context: 'La puerta solo acepta contraseñas hechas con ceros y unos. ¿Cuántas debería probar un intruso?',
    question: 'Una contraseña tiene 3 dígitos y cada dígito puede ser 0 o 1. ¿Cuántas contraseñas distintas existen?',
    correctAnswer: 8, choices: [3, 6, 8, 9],
    hint: 'Cada dígito tiene 2 opciones, y las opciones se combinan.', extraHint: 'Multiplica las opciones de cada posición: 2 × 2 × 2.',
    concept: 'Principio multiplicativo y sistema binario.', explanation: '2 × 2 × 2 = 2³ = 8 contraseñas: 000, 001, 010, 011, 100, 101, 110 y 111.',
    competency: 'Razonamiento combinatorio', reasoning: 'Matemático', spell: 'Alohomora', visualEffect: 'crystal-blink' });
  more({ id: 'P1-F04', grade: 1, category: 'final', difficulty: 2, title: 'El escudo y la maldición',
    context: 'Voldemort se ríe: «Tu escudo es inútil». Razona antes de creerle.',
    question: 'Regla: «Si el escudo está activo, la maldición no te alcanza». Sabemos que la maldición te alcanzó. ¿Qué es necesariamente cierto?',
    options: opts('El escudo no estaba activo.', 'El escudo estaba activo.', 'Voldemort es más fuerte que cualquier escudo.', 'No se puede concluir nada.'),
    correctAnswer: 'a',
    hint: 'Si el escudo hubiera estado activo, ¿qué habría pasado?', extraHint: 'Si «A implica B» y B es falso, entonces A también es falso.',
    concept: 'Modus tollens.', explanation: 'Si el escudo activo impide que la maldición te alcance, y la maldición sí te alcanzó, el escudo no podía estar activo. Es una deducción válida (modus tollens).',
    competency: 'Deducción lógica', reasoning: 'Deductivo', spell: 'Expelliarmus', visualEffect: 'spell-beam' });
  more({ id: 'P1-F05', grade: 1, category: 'final', difficulty: 2, title: 'Energía para el duelo',
    context: 'Necesitarás todos tus cristales para resistir. Calcula cuántos.',
    question: 'Para resistir el duelo necesitas 120 unidades de energía. Tienes 45 y cada cristal activo aporta 25. ¿Cuántos cristales activos necesitas como mínimo?',
    correctAnswer: 3, choices: [2, 3, 4, 5],
    hint: 'Calcula primero cuánta energía te falta.', extraHint: 'Te faltan 120 − 45 = 75 unidades.',
    concept: 'Planteamiento y resolución de ecuaciones.', explanation: 'Faltan 120 − 45 = 75. Como 75 ÷ 25 = 3, necesitas 3 cristales activos.',
    competency: 'Resolución de problemas', reasoning: 'Matemático', spell: 'Expelliarmus', visualEffect: 'energy-wave' });

  /* ---------- Segundo BGU ---------- */
  more({ id: 'P2-M04', grade: 2, category: 'mathematics', difficulty: 2, title: 'Las dos runas ocultas',
    context: 'Dos números se esconden tras las runas. Sus pistas forman un sistema.',
    question: 'Dos números cumplen x + y = 12 y x − y = 4. ¿Cuánto vale x?',
    correctAnswer: 8, choices: [4, 6, 8, 16],
    hint: '¿Qué pasa si sumas las dos ecuaciones?', extraHint: 'Al sumarlas, la y desaparece: 2x = 16.',
    concept: 'Sistemas de ecuaciones lineales.', explanation: 'Sumando: 2x = 16, así que x = 8 (y = 4). Comprobación: 8 + 4 = 12 y 8 − 4 = 4.',
    competency: 'Razonamiento algebraico', reasoning: 'Deductivo', spell: 'Alohomora', visualEffect: 'unlock-door' });
  more({ id: 'P2-M05', grade: 2, category: 'mathematics', difficulty: 2, title: 'Los dados de la biblioteca',
    context: 'Dos dados encantados deciden qué estante se abre. Solo el siete abre el cristal.',
    question: 'Se lanzan dos dados normales de 6 caras. ¿Cuál es la probabilidad de que la suma sea 7?',
    options: opts('1/6', '1/12', '7/36', '1/36'), correctAnswer: 'a',
    hint: 'Cuenta todos los resultados posibles y luego los que suman 7.', extraHint: 'Hay 6 × 6 = 36 resultados. ¿Cuántos pares suman 7?',
    concept: 'Probabilidad clásica (Laplace).', explanation: 'Los pares (1,6), (2,5), (3,4), (4,3), (5,2), (6,1) suman 7: son 6 de 36. 6/36 = 1/6.',
    competency: 'Razonamiento probabilístico', reasoning: 'Matemático', spell: 'Revelio', visualEffect: 'chest-open' });
  more({ id: 'P2-C04', grade: 2, category: 'science', difficulty: 2, title: 'La escoba que acelera',
    context: 'Una escoba de carreras arranca desde el reposo. ¿Qué tan rápido irá?',
    question: 'Una escoba parte del reposo y acelera de forma constante a 2 m/s² durante 5 s. ¿Qué velocidad alcanza?',
    correctAnswer: 10, unit: 'm/s', choices: [2.5, 7, 10, 25],
    hint: 'La aceleración indica cuánto aumenta la velocidad cada segundo.', extraHint: 'v = v₀ + a·t, con v₀ = 0.',
    concept: 'Movimiento rectilíneo uniformemente acelerado.', explanation: 'v = 0 + 2 × 5 = 10 m/s. 25 sería la distancia recorrida (½·a·t²), no la velocidad.',
    competency: 'Modelación física', reasoning: 'Cuantitativo', spell: 'Wingardium Leviosa', visualEffect: 'broom-fly' });
  more({ id: 'P2-C05', grade: 2, category: 'science', difficulty: 2, title: 'Moles de agua',
    context: 'Para esta receta debes medir el agua en moles, no en gramos.',
    question: '¿Cuántos moles hay en 36 g de agua (H₂O), si su masa molar es 18 g/mol?',
    correctAnswer: 2, unit: 'mol', choices: [0.5, 2, 18, 648],
    hint: 'La masa molar dice cuántos gramos tiene un mol.', extraHint: 'n = masa ÷ masa molar.',
    concept: 'Cantidad de sustancia (mol).', explanation: 'n = 36 g ÷ 18 g/mol = 2 mol. 0,5 aparece al dividir al revés.',
    competency: 'Cálculo estequiométrico', reasoning: 'Cuantitativo', spell: 'Revelio', visualEffect: 'potion-color' });
  more({ id: 'P2-I04', grade: 2, category: 'engineering', difficulty: 2, title: 'Engranajes del portón',
    context: 'Este portón se abre con dos engranajes. Necesito saber cuánto gira el pequeño.',
    question: 'Un engranaje de 40 dientes mueve a otro de 10 dientes. Si el grande da 3 vueltas, ¿cuántas vueltas da el pequeño?',
    correctAnswer: 12, unit: 'vueltas', choices: [0.75, 3, 12, 30],
    hint: 'Los dientes que pasan por el punto de contacto son los mismos para ambos engranajes.', extraHint: 'El grande hace pasar 3 × 40 = 120 dientes.',
    concept: 'Relación de transmisión.', explanation: '3 × 40 = 120 dientes. El pequeño necesita 10 dientes por vuelta: 120 ÷ 10 = 12 vueltas.',
    competency: 'Análisis de mecanismos', reasoning: 'Proporcional', spell: 'Reparo', visualEffect: 'gear-spin' });
  more({ id: 'P2-I05', grade: 2, category: 'engineering', difficulty: 2, title: 'Margen de seguridad',
    context: 'Una viga que trabaja al límite es una viga peligrosa. Diseña con margen.',
    question: 'Una viga resiste como máximo 800 N. Si se diseña con un factor de seguridad de 2, ¿cuál es la carga máxima que se le debe poner?',
    correctAnswer: 400, unit: 'N', choices: [400, 798, 802, 1600],
    hint: 'El factor de seguridad divide la resistencia real.', extraHint: 'Carga de diseño = resistencia ÷ factor de seguridad.',
    concept: 'Factor de seguridad.', explanation: '800 N ÷ 2 = 400 N. Así la viga trabaja a la mitad de su capacidad y absorbe imprevistos.',
    competency: 'Diseño seguro', reasoning: 'Toma de decisiones', spell: 'Reparo', visualEffect: 'bridge-build' });
  more({ id: 'P2-T04', grade: 2, category: 'technology', difficulty: 2, title: 'Buscar partiendo a la mitad',
    context: 'Los 64 libros están ordenados. Un buscador inteligente descarta la mitad en cada paso.',
    question: 'Tienes 64 libros ordenados y en cada paso descartas la mitad de los que quedan. ¿Cuántos pasos hacen falta hasta que quede un solo libro?',
    correctAnswer: 6, unit: 'pasos', choices: [6, 8, 32, 64],
    hint: 'Ve dividiendo: 64, 32, 16…', extraHint: '¿Cuántas veces hay que dividir 64 para 2 hasta llegar a 1?',
    concept: 'Búsqueda binaria y logaritmos.', explanation: '64 → 32 → 16 → 8 → 4 → 2 → 1: seis pasos, porque 2⁶ = 64.',
    competency: 'Eficiencia algorítmica', reasoning: 'Secuencial', spell: 'Lumos', visualEffect: 'book-glow',
    visual: { kind: 'sequence', items: [64, 32, 16, 8] } });
  more({ id: 'P2-T05', grade: 2, category: 'technology', difficulty: 2, title: 'La condición correcta',
    context: 'El programa del castillo revisa variables antes de abrir la puerta. Evalúa cada condición.',
    question: 'En un programa, escudo = verdadero y energia = 40. ¿Cuál de estas condiciones es VERDADERA?',
    options: opts('escudo Y energia > 50', 'NO escudo O energia < 30', 'escudo Y energia >= 40', 'NO escudo'),
    correctAnswer: 'c',
    hint: 'Evalúa cada parte por separado y luego combínalas.', extraHint: '«Y» necesita las dos partes verdaderas; «O» necesita al menos una.',
    concept: 'Operadores lógicos y comparaciones.', explanation: 'escudo es verdadero y 40 >= 40 es verdadero, así que «escudo Y energia >= 40» es verdadera. En las demás falla al menos una parte necesaria.',
    competency: 'Lógica de programación', reasoning: 'Deductivo', spell: 'Alohomora', visualEffect: 'lamp-on' });
  more({ id: 'P2-F04', grade: 2, category: 'final', difficulty: 2, title: 'El cristal que se apaga',
    context: 'Voldemort drena tus cristales poco a poco. ¿Cuánta energía te quedará?',
    question: 'Un cristal pierde el 10 % de su energía cada hora. Si empieza con 200 unidades, ¿cuántas tiene después de 2 horas?',
    correctAnswer: 162, unit: 'unidades', choices: [160, 162, 170, 180],
    hint: 'Cada hora pierde el 10 % de lo que tiene en ese momento, no de lo inicial.', extraHint: 'Después de la primera hora quedan 180.',
    concept: 'Decrecimiento porcentual compuesto.', explanation: '200 × 0,9 = 180; 180 × 0,9 = 162. Restar 20 dos veces (160) supone que siempre pierde lo mismo, y no es así.',
    competency: 'Modelación de cambios', reasoning: 'Cuantitativo', spell: 'Expelliarmus', visualEffect: 'energy-wave' });
  more({ id: 'P2-F05', grade: 2, category: 'final', difficulty: 2, title: 'Dos hechizos seguidos',
    context: 'Debes acertar dos hechizos seguidos para romper el escudo de Voldemort.',
    question: 'La probabilidad de que tu hechizo falle es 0,2. Si lo lanzas dos veces de forma independiente, ¿cuál es la probabilidad de que ambos acierten?',
    options: opts('0,64', '0,8', '0,6', '0,04'), correctAnswer: 'a',
    hint: 'Primero calcula la probabilidad de que UN hechizo acierte.', extraHint: 'Si los eventos son independientes, sus probabilidades se multiplican.',
    concept: 'Probabilidad de eventos independientes.', explanation: 'Cada hechizo acierta con 1 − 0,2 = 0,8. Ambos: 0,8 × 0,8 = 0,64. 0,04 es la probabilidad de que fallen ambos.',
    competency: 'Razonamiento probabilístico', reasoning: 'Matemático', spell: 'Expelliarmus', visualEffect: 'spell-beam' });

  /* ---------- Tercero BGU ---------- */
  more({ id: 'P3-M04', grade: 3, category: 'mathematics', difficulty: 3, title: 'El punto más bajo',
    context: 'La energía de este portal sigue una parábola. Encuentra dónde es mínima.',
    question: 'La función f(x) = 2x² − 8x + 3 describe la energía de un portal. ¿Para qué valor de x es mínima?',
    correctAnswer: 2, choices: [-2, 2, 3, 4],
    hint: 'En una parábola que abre hacia arriba, el mínimo está en el vértice.', extraHint: 'x del vértice = −b ÷ (2a).',
    concept: 'Vértice de una función cuadrática.', explanation: 'x = −(−8) ÷ (2 × 2) = 8 ÷ 4 = 2. Como a = 2 > 0, la parábola abre hacia arriba y ese punto es un mínimo.',
    competency: 'Análisis de funciones', reasoning: 'Matemático', spell: 'Revelio', visualEffect: 'clock-align' });
  more({ id: 'P3-M05', grade: 3, category: 'mathematics', difficulty: 3, title: 'Luciérnagas que se duplican',
    context: 'Estas luciérnagas mágicas iluminan la biblioteca. Calcula cuándo habrá suficientes.',
    question: 'Una colonia de luciérnagas se duplica cada 3 horas. Si empieza con 50, ¿cuántas horas tardará en llegar a 800?',
    correctAnswer: 12, unit: 'h', choices: [4, 12, 16, 48],
    hint: '¿Cuántas veces tiene que duplicarse 50 para llegar a 800?', extraHint: '800 ÷ 50 = 16, y 16 = 2⁴.',
    concept: 'Crecimiento exponencial.', explanation: 'Necesita 4 duplicaciones (50 → 100 → 200 → 400 → 800). 4 × 3 h = 12 h. 4 es el número de duplicaciones, no de horas.',
    competency: 'Modelación exponencial', reasoning: 'Cuantitativo', spell: 'Lumos', visualEffect: 'book-glow',
    visual: { kind: 'sequence', items: [50, 100, 200, 400] } });
  more({ id: 'P3-C04', grade: 3, category: 'science', difficulty: 3, title: 'El frasco lanzado',
    context: 'Un frasco sale disparado hacia arriba. ¿Llegará al techo de la mazmorra?',
    question: 'Un frasco se lanza verticalmente hacia arriba a 20 m/s. Si g = 10 m/s² y no hay rozamiento, ¿qué altura máxima alcanza?',
    correctAnswer: 20, unit: 'm', choices: [2, 10, 20, 40],
    hint: 'En el punto más alto, la velocidad es cero.', extraHint: 'Usa v² = v₀² − 2·g·h con v = 0.',
    concept: 'Tiro vertical.', explanation: '0 = 20² − 2 × 10 × h, así que h = 400 ÷ 20 = 20 m. También: la energía cinética ½mv² se convierte en potencial mgh.',
    competency: 'Modelación física', reasoning: 'Cuantitativo', spell: 'Wingardium Leviosa', visualEffect: 'energy-wave' });
  more({ id: 'P3-C05', grade: 3, category: 'science', difficulty: 2, title: 'La acidez de la poción',
    context: 'Una poción demasiado ácida corroe el caldero. Mide su pH.',
    question: 'Una poción tiene una concentración de iones H⁺ de 10⁻³ mol/L. ¿Cuál es su pH?',
    correctAnswer: 3, choices: [-3, 3, 7, 11],
    hint: 'pH = −log[H⁺].', extraHint: 'log(10⁻³) = −3.',
    concept: 'Escala de pH y logaritmos.', explanation: 'pH = −log(10⁻³) = 3: es una solución ácida. 11 sería el pOH en lugar del pH.',
    competency: 'Interpretación química', reasoning: 'Cuantitativo', spell: 'Revelio', visualEffect: 'potion-color' });
  more({ id: 'P3-I04', grade: 3, category: 'engineering', difficulty: 3, title: 'El corral más grande',
    context: 'Tengo 40 metros de cerca para los escregutos. Quiero el corral más grande posible.',
    question: 'Con 40 m de cerca debes rodear un corral rectangular. ¿Cuál es el área máxima que puedes encerrar?',
    correctAnswer: 100, unit: 'm²', choices: [80, 100, 160, 400],
    hint: 'Con perímetro fijo, prueba varios rectángulos y compara su área.', extraHint: 'Si un lado mide x, el otro mide 20 − x. Maximiza x(20 − x).',
    concept: 'Optimización con restricción.', explanation: 'A(x) = x(20 − x) es máxima en x = 10: un cuadrado de 10 × 10 = 100 m². Por ejemplo, 8 × 12 da solo 96 m².',
    competency: 'Optimización', reasoning: 'Toma de decisiones', spell: 'Reparo', visualEffect: 'plant-grow' });
  more({ id: 'P3-I05', grade: 3, category: 'engineering', difficulty: 3, title: 'Mecanismos en serie',
    context: 'El puente levadizo solo funciona si sus dos mecanismos funcionan a la vez.',
    question: 'Un sistema tiene dos componentes en serie (ambos deben funcionar). Sus fiabilidades son 0,9 y 0,8, y fallan de forma independiente. ¿Cuál es la fiabilidad del sistema?',
    correctAnswer: 0.72, choices: [0.72, 0.8, 0.85, 1.7],
    hint: 'El sistema funciona solo si funciona el primero Y el segundo.', extraHint: 'Para eventos independientes, «Y» se calcula multiplicando.',
    concept: 'Fiabilidad de sistemas en serie.', explanation: '0,9 × 0,8 = 0,72. Un sistema en serie siempre es menos fiable que su componente más débil (0,8).',
    competency: 'Análisis de sistemas', reasoning: 'Probabilístico', spell: 'Reparo', visualEffect: 'gear-spin' });
  more({ id: 'P3-T04', grade: 3, category: 'technology', difficulty: 3, title: 'Comparar todos con todos',
    context: 'Este programa compara cada cristal con todos los demás. ¿Escalará si llegan más?',
    question: 'Un algoritmo compara cada par de elementos de una lista. Si la lista pasa de 1000 a 2000 elementos, ¿aproximadamente cuánto aumenta su tiempo de ejecución?',
    options: opts('Se duplica.', 'Se multiplica por cuatro.', 'No cambia.', 'Se multiplica por ocho.'),
    correctAnswer: 'b',
    hint: 'El número de pares crece aproximadamente con el cuadrado del tamaño.', extraHint: 'Si n se duplica, n² se multiplica por 2² = 4.',
    concept: 'Complejidad cuadrática O(n²).', explanation: 'Los pares son n(n − 1)/2 ≈ n²/2. Al duplicar n, el número de comparaciones se multiplica aproximadamente por 4.',
    competency: 'Eficiencia algorítmica', reasoning: 'Abstracto', spell: 'Lumos', visualEffect: 'machine-run' });
  more({ id: 'P3-T05', grade: 3, category: 'technology', difficulty: 2, title: 'El hechizo triplicador',
    context: '¡Un hechizo que se llama a sí mismo! Baja hasta el caso base y vuelve a subir.',
    question: 'La función hechizo(n) devuelve 1 si n = 0, y 3 × hechizo(n − 1) en otro caso. ¿Cuánto vale hechizo(4)?',
    correctAnswer: 81, choices: [12, 27, 64, 81],
    hint: 'Calcula hechizo(0), hechizo(1), hechizo(2)… en orden.', extraHint: 'hechizo(1) = 3 × 1 = 3.',
    concept: 'Recursión.', explanation: '1 → 3 → 9 → 27 → 81. hechizo(n) = 3ⁿ, así que hechizo(4) = 81. 27 es hechizo(3).',
    competency: 'Pensamiento recursivo', reasoning: 'Secuencial', spell: 'Lumos', visualEffect: 'machine-run',
    visual: { kind: 'sequence', items: [1, 3, 9, 27] } });
  more({ id: 'P3-F04', grade: 3, category: 'final', difficulty: 3, title: 'El detector de maldiciones',
    context: 'Voldemort quiere que desconfíes de todo. Un detector suena… ¿cuánto debes creerle?',
    question: 'El 1 % de los objetos del castillo están malditos. Un detector suena con el 90 % de los objetos malditos y, por error, con el 10 % de los que no lo están. Si el detector suena, ¿cuál es aproximadamente la probabilidad de que el objeto esté maldito?',
    correctAnswer: 8, unit: '%', choices: [1, 8, 50, 90],
    hint: 'Imagina 1000 objetos y cuenta cuántas veces suena el detector en total.', extraHint: 'De 1000 objetos: 10 malditos (suena con 9) y 990 normales (suena con 99).',
    concept: 'Probabilidad condicionada (teorema de Bayes).', explanation: 'Suena 9 + 99 = 108 veces, y solo 9 corresponden a objetos malditos: 9 ÷ 108 ≈ 0,083, es decir, unos 8 %. El 90 % es la sensibilidad del detector, no la respuesta.',
    competency: 'Razonamiento probabilístico', reasoning: 'Crítico', spell: 'Expelliarmus', visualEffect: 'spell-beam' });
  more({ id: 'P3-F05', grade: 3, category: 'final', difficulty: 3, title: 'La cadena de implicaciones',
    context: 'El sello final es una cadena lógica. Un solo paso inválido y el hechizo rebota.',
    question: 'Se sabe que: «Si P, entonces Q», «Si Q, entonces R» y «R es falso». ¿Qué se puede concluir con certeza?',
    options: opts('P es falso.', 'P es verdadero.', 'Q es verdadero.', 'No se puede concluir nada sobre P.'),
    correctAnswer: 'a',
    hint: 'Encadena las dos reglas: ¿qué implica P directamente sobre R?', extraHint: 'Si P implicara R y R es falso, P no puede ser verdadero.',
    concept: 'Silogismo hipotético y modus tollens.', explanation: 'De P → Q y Q → R se obtiene P → R. Como R es falso, por modus tollens P es falso (y también Q).',
    competency: 'Deducción formal', reasoning: 'Deductivo', spell: 'Expelliarmus', visualEffect: 'spell-beam' });

  /* =======================================================================
     v1.13 · ARTES (STEAM) — 5 preguntas por curso.
     El arte como razonamiento: simetría, proporción, color, ritmo,
     frecuencias, perspectiva y teselados.
     ======================================================================= */
  // Primero BGU
  more({ id: 'P1-A01', grade: 1, category: 'arts', difficulty: 1, title: 'El cuadrado simétrico',
    context: 'Dobla el cuadro por la mitad: si las dos partes coinciden, encontraste un eje.',
    question: '¿Cuántos ejes de simetría tiene un cuadrado?',
    correctAnswer: 4, choices: [1, 2, 4, 8],
    hint: 'Cuenta los dobleces por la mitad: horizontales, verticales… y diagonales.', extraHint: 'Además de los dos ejes por el centro de los lados, hay dos por las esquinas.',
    concept: 'Simetría axial.', explanation: 'Un cuadrado tiene 2 ejes que pasan por el centro de los lados y 2 por las diagonales: 4 en total.',
    competency: 'Razonamiento espacial', reasoning: 'Visual', spell: 'Lumos', visualEffect: 'rune-activate' });
  more({ id: 'P1-A02', grade: 1, category: 'arts', difficulty: 1, title: 'La paleta de Luna',
    context: 'Con pocos colores se pintan muchos: solo hay que saber mezclarlos.',
    question: 'En pintura, ¿qué color se obtiene al mezclar azul y amarillo?',
    options: opts('Verde', 'Morado', 'Naranja', 'Marrón'), correctAnswer: 'a',
    hint: 'Piensa en la hierba: ¿qué colores primarios la forman?', extraHint: 'Azul + rojo da morado; rojo + amarillo da naranja.',
    concept: 'Mezcla sustractiva de colores (pigmentos).', explanation: 'Los pigmentos azul y amarillo absorben la luz roja; lo que reflejan juntos es verde.',
    competency: 'Pensamiento creativo', reasoning: 'Científico', spell: 'Lumos', visualEffect: 'potion-color' });
  more({ id: 'P1-A03', grade: 1, category: 'arts', difficulty: 1, title: 'El retrato ampliado',
    context: 'Un retrato ampliado no debe deformarse: todo crece en la misma proporción.',
    question: 'Un retrato mide 20 cm de ancho y 30 cm de alto. Si se amplía al doble sin deformarlo, ¿cuánto medirá de alto?',
    correctAnswer: 60, unit: 'cm', choices: [32, 40, 50, 60],
    hint: 'Ampliar al doble significa multiplicar cada medida por 2.', extraHint: 'No se suman 2 cm ni 20 cm: se multiplica.',
    concept: 'Proporcionalidad y escala.', explanation: 'Al doble: alto 30 × 2 = 60 cm (y ancho 20 × 2 = 40 cm).',
    competency: 'Razonamiento proporcional', reasoning: 'Matemático', spell: 'Wingardium Leviosa', visualEffect: 'book-glow' });
  more({ id: 'P1-A04', grade: 1, category: 'arts', difficulty: 1, title: 'El ritmo de la canción',
    context: 'La música también se cuenta: cada compás tiene su medida exacta.',
    question: 'Un compás de 4/4 dura lo mismo que 4 negras. Si una negra equivale a 2 corcheas, ¿cuántas corcheas caben en un compás?',
    correctAnswer: 8, unit: 'corcheas', choices: [4, 6, 8, 16],
    hint: 'Cambia cada negra por las corcheas que vale.', extraHint: '4 negras, y cada una vale 2 corcheas.',
    concept: 'Fracciones en el ritmo musical.', explanation: '4 negras × 2 corcheas = 8 corcheas por compás.',
    competency: 'Razonamiento numérico', reasoning: 'Matemático', spell: 'Lumos', visualEffect: 'crystal-blink' });
  more({ id: 'P1-A05', grade: 1, category: 'arts', difficulty: 2, title: 'El mosaico sin huecos',
    context: 'Los mosaicos del castillo cubren el suelo sin dejar huecos. No cualquier forma lo logra.',
    question: '¿Cuál de estos polígonos regulares NO puede cubrir un suelo por sí solo sin dejar huecos?',
    options: opts('Triángulo', 'Cuadrado', 'Hexágono', 'Pentágono'), correctAnswer: 'd',
    hint: 'Alrededor de cada vértice, los ángulos deben sumar exactamente 360°.', extraHint: 'El ángulo de un pentágono regular es 108°. ¿360 ÷ 108 es exacto?',
    concept: 'Teselados y ángulos.', explanation: '360 ÷ 60 = 6, 360 ÷ 90 = 4 y 360 ÷ 120 = 3 son exactos; 360 ÷ 108 no lo es: el pentágono deja huecos.',
    competency: 'Razonamiento geométrico', reasoning: 'Deductivo', spell: 'Reparo', visualEffect: 'rune-activate' });
  // Segundo BGU
  more({ id: 'P2-A01', grade: 2, category: 'arts', difficulty: 2, title: 'El lienzo áureo',
    context: 'Muchos artistas usan la proporción áurea: el lado largo es unas 1,6 veces el corto.',
    question: 'Un lienzo con proporción áurea (≈ 1,6) mide 50 cm de alto, que es su lado corto. ¿Cuánto mide aproximadamente de ancho?',
    correctAnswer: 80, unit: 'cm', choices: [31, 50, 80, 100],
    hint: 'El lado largo es 1,6 veces el corto.', extraHint: 'Multiplica 50 por 1,6.',
    concept: 'Proporción áurea (φ ≈ 1,618).', explanation: '50 × 1,6 = 80 cm. 31 aparece si se divide en lugar de multiplicar.',
    competency: 'Razonamiento proporcional', reasoning: 'Matemático', spell: 'Wingardium Leviosa', visualEffect: 'book-glow' });
  more({ id: 'P2-A02', grade: 2, category: 'arts', difficulty: 2, title: 'Colores de luz',
    context: 'En las pantallas no se mezcla pintura: se mezcla luz, y las reglas cambian.',
    question: 'En una pantalla (mezcla de luz), ¿qué color se ve al encender juntos el rojo y el verde?',
    options: opts('Amarillo', 'Marrón', 'Azul', 'Negro'), correctAnswer: 'a',
    hint: 'Con luz, los colores se suman y el resultado es más claro, no más oscuro.', extraHint: 'Rojo + verde + azul da blanco.',
    concept: 'Mezcla aditiva de la luz (RGB).', explanation: 'En la mezcla aditiva, rojo + verde = amarillo; con pintura saldría un color oscuro.',
    competency: 'Pensamiento científico', reasoning: 'Científico', spell: 'Lumos', visualEffect: 'lamp-on' });
  more({ id: 'P2-A03', grade: 2, category: 'arts', difficulty: 2, title: 'La octava mágica',
    context: 'Dos notas iguales en distinta altura suenan "igual pero más agudo". La física lo explica.',
    question: 'La nota La vibra a 440 Hz. ¿A qué frecuencia vibra la misma nota una octava más aguda?',
    correctAnswer: 880, unit: 'Hz', choices: [220, 440, 660, 880],
    hint: 'Subir una octava multiplica la frecuencia por un número entero pequeño.', extraHint: 'Una octava más grave sería 220 Hz.',
    concept: 'Octava: frecuencia × 2.', explanation: '440 × 2 = 880 Hz. Bajar una octava la divide para 2 (220 Hz).',
    competency: 'Relación física-música', reasoning: 'Cuantitativo', spell: 'Lumos', visualEffect: 'energy-wave' });
  more({ id: 'P2-A04', grade: 2, category: 'arts', difficulty: 2, title: 'El punto de fuga',
    context: 'Un pasillo pintado en perspectiva parece profundo. ¿Qué truco geométrico lo consigue?',
    question: 'En un dibujo en perspectiva con un punto de fuga, ¿qué pasa con las líneas paralelas que se alejan del observador?',
    options: opts('Convergen en el punto de fuga.', 'Siguen siempre separadas.', 'Se curvan hacia arriba.', 'Desaparecen sin unirse.'), correctAnswer: 'a',
    hint: 'Piensa en los rieles de un tren vistos a lo lejos.', extraHint: 'Lo que está lejos se dibuja más pequeño.',
    concept: 'Perspectiva lineal.', explanation: 'Las paralelas que se alejan se dibujan convergiendo en el punto de fuga, sobre la línea del horizonte.',
    competency: 'Razonamiento espacial', reasoning: 'Visual', spell: 'Revelio', visualEffect: 'route-light' });
  more({ id: 'P2-A05', grade: 2, category: 'arts', difficulty: 2, title: 'La maqueta de la estatua',
    context: 'Antes de esculpir, se hace una maqueta a escala.',
    question: 'Una escultura medirá 2 m de alto. Su maqueta se hace a escala 1:20. ¿Cuánto mide la maqueta?',
    correctAnswer: 10, unit: 'cm', choices: [1, 10, 20, 40],
    hint: 'Pasa los 2 m a centímetros y divide para 20.', extraHint: '2 m = 200 cm.',
    concept: 'Escalas.', explanation: '200 cm ÷ 20 = 10 cm.',
    competency: 'Razonamiento proporcional', reasoning: 'Matemático', spell: 'Reparo', visualEffect: 'gear-spin' });
  // Tercero BGU
  more({ id: 'P3-A01', grade: 3, category: 'arts', difficulty: 3, title: 'Fibonacci en el lienzo',
    context: 'La espiral de muchos cuadros sigue la sucesión de Fibonacci: 1, 1, 2, 3, 5, 8, 13…',
    question: 'En la sucesión de Fibonacci, el cociente entre un término y el anterior (13/8, 21/13…) se acerca a un número. ¿Cuál?',
    options: opts('1,618', '1,5', '2', '3,14'), correctAnswer: 'a',
    hint: 'Calcula 13 ÷ 8 y 21 ÷ 13.', extraHint: '13 ÷ 8 = 1,625 y 21 ÷ 13 ≈ 1,615.',
    concept: 'Sucesión de Fibonacci y número áureo.', explanation: 'Los cocientes 1,625; 1,615; 1,619… se acercan a φ ≈ 1,618, la proporción áurea.',
    competency: 'Análisis de patrones', reasoning: 'Inductivo', spell: 'Revelio', visualEffect: 'clock-align' });
  more({ id: 'P3-A02', grade: 3, category: 'arts', difficulty: 2, title: 'El rosetón',
    context: 'El rosetón de la galería se ve igual al girarlo. ¿Cuánto hay que girarlo como mínimo?',
    question: 'Un rosetón tiene simetría rotacional de orden 8 (se ve igual en 8 posiciones al girar). ¿Cuál es el menor ángulo de giro que lo deja igual?',
    correctAnswer: 45, unit: '°', choices: [8, 22.5, 45, 90],
    hint: 'Una vuelta completa son 360°, repartidos en partes iguales.', extraHint: 'Divide 360 para 8.',
    concept: 'Simetría rotacional.', explanation: '360° ÷ 8 = 45°.',
    competency: 'Razonamiento geométrico', reasoning: 'Matemático', spell: 'Lumos', visualEffect: 'rune-activate' });
  more({ id: 'P3-A03', grade: 3, category: 'arts', difficulty: 3, title: 'La quinta perfecta',
    context: 'Pitágoras descubrió que los sonidos agradables siguen razones simples.',
    question: 'Una quinta justa corresponde a frecuencias en razón 3:2. Si una nota vibra a 200 Hz, ¿a qué frecuencia vibra su quinta superior?',
    correctAnswer: 300, unit: 'Hz', choices: [133, 250, 300, 400],
    hint: 'La nota más aguda es 3/2 de la más grave.', extraHint: '200 × 3 ÷ 2.',
    concept: 'Razones de frecuencia en los intervalos musicales.', explanation: '200 × 3/2 = 300 Hz. 133 aparece si se usa 2/3.',
    competency: 'Relación física-música', reasoning: 'Proporcional', spell: 'Lumos', visualEffect: 'energy-wave' });
  more({ id: 'P3-A04', grade: 3, category: 'arts', difficulty: 3, title: 'Arte digital',
    context: 'Cada píxel de una pintura digital guarda su color con números.',
    question: 'Una imagen usa 8 bits para cada canal de color (rojo, verde y azul). ¿Cuántos tonos distintos tiene cada canal?',
    correctAnswer: 256, unit: 'tonos', choices: [8, 24, 255, 256],
    hint: 'Con n bits hay 2ⁿ combinaciones.', extraHint: '2⁸ = ?',
    concept: 'Codificación binaria del color.', explanation: '2⁸ = 256 tonos (de 0 a 255). 255 es el valor máximo, no la cantidad.',
    competency: 'Pensamiento computacional', reasoning: 'Matemático', spell: 'Lumos', visualEffect: 'crystal-blink' });
  more({ id: 'P3-A05', grade: 3, category: 'arts', difficulty: 2, title: 'El panal de hexágonos',
    context: 'Las abejas y los artistas de mosaicos eligen hexágonos. ¿Cuántos caben en cada vértice?',
    question: 'En un mosaico de hexágonos regulares (ángulo interior de 120°), ¿cuántos hexágonos se encuentran en cada vértice?',
    correctAnswer: 3, choices: [2, 3, 4, 6],
    hint: 'Alrededor de un punto hay 360°.', extraHint: '360 ÷ 120.',
    concept: 'Teselados y ángulos.', explanation: '360° ÷ 120° = 3 hexágonos por vértice.',
    competency: 'Razonamiento geométrico', reasoning: 'Deductivo', spell: 'Reparo', visualEffect: 'rune-activate' });

  /* ---------- Conversión a opción múltiple ----------
     Todas las preguntas se presentan como opción múltiple (A, B, C, D).
     Las preguntas de cálculo declaran en `choices` la respuesta exacta y
     tres distractores que representan errores típicos (sumar en lugar de
     multiplicar, olvidar un paso, invertir una razón…). Se barajan en cada
     partida para que la posición de la respuesta no sea predecible, y la
     respuesta exacta se conserva en `answerValue` para que las pruebas la recalculen. */
  var LETTERS = ['a', 'b', 'c', 'd', 'e', 'f'];
  Q.forEach(function (q) {
    if (q.type !== 'numeric') return;
    var vals = (q.choices || []).slice().sort(function (x, y) { return x - y; });
    var k = vals.indexOf(q.correctAnswer);
    if (k === -1 || vals.length < 3) throw new Error('Alternativas inválidas en ' + q.id);
    q.answerValue = q.correctAnswer;
    q.options = vals.map(function (v, i) {
      var t = RS.util.formatNumber(v);
      return { id: LETTERS[i], text: q.unit ? t + ' ' + q.unit : t };
    });
    q.correctAnswer = LETTERS[k];
    q.type = 'choice';
    q.component = 'runes';
    q.shuffleOptions = true; // se barajan en cada partida: la letra correcta no es predecible
    q.fromCalculation = true;
    delete q.choices;
  });

  /* ---------- API del banco ---------- */
  var byId = {};
  Q.forEach(function (q) { byId[q.id] = q; });

  RS.QuestionBank = {
    all: function () { return Q.slice(); },
    get: function (id) { return byId[id] || null; },
    byGrade: function (grade) { return Q.filter(function (q) { return q.grade === grade; }); },
    byGradeAndCategory: function (grade, category) {
      return Q.filter(function (q) { return q.grade === grade && q.category === category; });
    },
    /* Texto legible de la respuesta correcta (para revisión y modo docente). */
    correctAnswerText: function (q) { return RS.QuestionBank.answerText(q, q.correctAnswer); },
    answerText: function (q, ans) {
      if (ans === null || ans === undefined || ans === '') return '—';
      var optText = function (id) {
        for (var i = 0; i < (q.options || []).length; i++) if (q.options[i].id === id) return q.options[i].text;
        return String(id);
      };
      switch (q.type) {
        case 'numeric':
          var n = typeof ans === 'number' ? RS.util.formatNumber(ans) : String(ans);
          return q.unit ? n + ' ' + q.unit : n;
        case 'choice': return optText(ans);
        case 'multi': return Array.isArray(ans) ? ans.map(optText).join(' + ') : '—';
        case 'ordering': return Array.isArray(ans) ? ans.map(function (id, i) { return (i + 1) + ') ' + optText(id); }).join('  ') : '—';
        case 'toggles':
          if (typeof ans !== 'object') return '—';
          return (q.switches || []).map(function (s) { return s.id + ' ' + (ans[s.id] ? 'encendido' : 'apagado'); }).join(' y ');
        default: return String(ans);
      }
    }
  };
})(window.RS = window.RS || {});

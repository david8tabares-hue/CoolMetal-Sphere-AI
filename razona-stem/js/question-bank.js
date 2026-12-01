/* =========================================================================
   RAZONA STEM — question-bank.js
   Banco inicial de 45 preguntas (15 por curso, 3 por categoría).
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
    context: 'Esta cerradura solo responde a quien descubre el patrón de sus runas. Observe con calma antes de girar el dial.',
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
    context: 'Tres libros flotan sobre el atril y reparten su energía por igual. Calcule cuánta guarda cada uno.',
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
    context: 'Un buen razonamiento no supone nada que no esté escrito. Lea las dos premisas con precisión.',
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
    context: 'Una poción mal proporcionada es una poción inútil. Mida la esencia exacta.',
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
    context: 'Quien toca un mango ardiente sin pensar aprende rápido. Usted aprenderá pensando.',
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
    context: '¡Las máquinas de esta sala obedecen instrucciones al pie de la letra! Elija el orden que abre la puerta.',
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
    context: 'Esta lámpara rúnica ilumina la salida. Elija la configuración de los interruptores y pruebe su razonamiento.',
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
    context: 'La máquina parpadea con un ritmo. Anticipe su siguiente señal.',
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
    context: 'Las páginas de este libro perdieron un número. Restáurelo y el libro recuperará su fórmula.',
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
    context: 'Un cofre hechizado entrega un cristal al azar. Calcule sus posibilidades antes de abrirlo.',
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
    context: 'Una solución demasiado concentrada es peligrosa. Calcule su nueva concentración después de diluirla.',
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
    context: 'Una escoba atraviesa el aula a velocidad constante. Determine su rapidez.',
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
    context: 'Granger diseñó un experimento sobre la temperatura. Elija el diseño que permite conclusiones válidas.',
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
    context: '¡Esta máquina ejecuta un hechizo programado! Simule su código mentalmente, paso a paso.',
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
    context: 'Alguien saboteó la condición de esta puerta. Elija la condición correcta para repararla.',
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
    context: 'Cuatro cristales encendidos y apagados forman un número. Tradúzcalo al sistema decimal.',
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
    context: 'El portal de la sección prohibida crece en poder cada minuto. Prediga su energía antes de cruzarlo.',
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
    context: 'El reloj astronómico alcanza su máxima energía en un único punto. Encuéntrelo en la gráfica.',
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
    context: 'Lo que ya ocurrió cambia lo que puede ocurrir. Tenga en cuenta la extracción anterior.',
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
    context: 'Una reacción solo produce lo que su reactivo más escaso permite. Identifique cuál es.',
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
    context: 'Este alambique funciona con corriente rúnica. Calcule la intensidad antes de conectarlo.',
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
    context: '¡Un hechizo que se invoca a sí mismo! Siga cada llamada hasta su caso base.',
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
    context: 'El circuito protector combina compuertas. Observe el estado de cada interruptor y deduzca la salida.',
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

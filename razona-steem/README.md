# RAZONA STEEM — HISTORY PROTOCOL

**El pasado esconde la verdad. Tu razonamiento puede descubrirla.**
*History hides the truth. Reasoning reveals it.*

Videojuego educativo **2D ilustrado** (vista cenital 3/4, estilo moderno) de investigación histórica para
Bachillerato (BGU), ambientado en una reconstrucción del **Colegio Educar 2000** (Ecuador) en el año 2045. El estudiante no responde
cuestionarios: recorre el colegio, escanea evidencias, detecta manipulaciones de la anomalía NULL,
conecta evidencias e hipótesis en un tablero y resuelve desafíos de razonamiento adaptativos.

| | |
|---|---|
| ![Menú](docs/img/menu.jpg) | ![Exploración con el escáner](docs/img/exploracion.jpg) |
| ![Evidencia alterada por NULL](docs/img/evidencia-null.jpg) | ![Tablero de hipótesis](docs/img/tablero.jpg) |
| ![Desafío de razonamiento](docs/img/desafio.jpg) | ![Reconstrucción holográfica](docs/img/reconstruccion.jpg) |
| ![Resultados](docs/img/resultados.jpg) | ![Mapa holográfico](docs/img/mapa.jpg) |

*Capturas tomadas en el entorno de pruebas automatizadas.*

> **Versión 0.13.0 — PUERTAS DE RAZONAMIENTO: para pasar de nivel hay que acertar una pregunta; mapa 2D plano visto desde arriba (sin sombras ni relieve) y una historia por NIVELES-ESCENA (9 niveles; cada lugar del colegio es una escena cerrada, con pantalla entre niveles y tareas en orden); conversa con Lumi (menú con 6 opciones), muchas animaciones; Lumi, la guía que te acompaña; pistas repartidas por todo el colegio con instrucciones claras en cada tarea. Primera investigación completamente jugable.**
> Ver [Limitaciones](docs/LIMITACIONES.md) para saber con precisión qué está terminado y qué no.

---

## Instalación y ejecución

Requisitos: Node.js 18+ y cualquier navegador moderno (Chrome, Edge, Firefox, Safari 15+). No necesita tarjeta gráfica.

```bash
cd razona-steem
npm install
npm run dev          # desarrollo → http://localhost:5173
npm run build        # versión de producción en dist/ (TypeScript estricto + Vite)
npm run preview      # sirve dist/ en http://localhost:4173
npm test             # pruebas unitarias y de contenido (Vitest)
npm run e2e          # prueba de extremo a extremo (requiere `npm run dev` y Playwright)
```

La carpeta `dist/` es estática: puede copiarse a cualquier servidor web o abrirse con
`npm run preview`. Tras la primera carga, el *service worker* guarda los recursos para
funcionar **sin conexión** (útil en el concurso).

Parámetros de URL útiles: `?skipintro` (omite la introducción), `?lang=es|en`,
`?gfx=performance|balanced|cinematic`.

---

## Manual de usuario

### Menú principal
Un solo botón grande **JUGAR** (empieza o continúa la investigación) y accesos pequeños a
Nueva partida, Entrenamiento, Modo concurso, Configuración e idioma. Perfil, expedientes, archivo y
personalización están en el menú de pausa (**Esc**) para no estorbar al jugar.

### La historia (en orden)
1. **Prólogo:** 2045, HISTORY PROTOCOL; el virus NULL altera la reconstrucción de una aldea antigua; tu misión.
2. **Capítulo 1 · La alarma:** llega a las canchas.
3. **Capítulo 2 · Las pistas:** NULL dispersó las 7 pistas por todo el colegio (canchas, domos, edificio lateral, jardín, archivo y cancha de fútbol). Lumi y la flecha dicen a dónde ir; las ocultas se marcan con «?» y se revelan con Q.
4. **Capítulo 3 · La verdad:** une las pistas en el tablero (Tab).
5. **Capítulo 4 · El desafío de NULL:** responde las preguntas.
6. **Epílogo:** la aldea reconstruida y la línea de tiempo de lo que realmente pasó.

### Lumi, tu guía
Esfera holográfica que te acompaña desde el principio: se presenta al empezar, **va delante con una flecha**
cuando el objetivo está lejos, repite la tarea en un globo cada vez que cambia, celebra las pistas, avisa de las
criaturas y de los personajes que quieren hablarte, y comenta lo que te dicen.

**Hablar con Lumi:** pulsa **H**, haz clic/toca sobre ella o el botón «✦ Lumi». Se abre su menú (teclas 1–6):
1. **¿Qué hago ahora?** — instrucciones paso a paso del momento actual.
2. **Muéstrame dónde** — vuela hasta el objetivo y la cámara lo enseña.
3. **Resumen de la historia** — lo que ha pasado hasta ahora, en orden.
4. **¿Quién es quién?** — los personajes del colegio y quién tiene algo nuevo; luego te lleva al más cercano.
5. **¡Chócala!** — chocan los cinco con confeti.
6. **¡Haz un truco!** — Lumi hace un rizo con notas musicales y tu personaje baila.

Tocarla tres veces seguidas le hace cosquillas. Si te quedas quieto mucho rato, Lumi te llama la atención.

### Qué hay que hacer en cada tarea
- **Pistas:** al examinar una, un recuadro «PISTA GUARDADA» explica qué leer y que puedes marcar el dato clave (opcional).
- **Informe ARCH-7:** recuadro «TU TAREA» con contador 0/3: toca las 3 frases falsas y pulsa «⚠ Contradicción».
- **Tablero:** recuadro «TU TAREA · CÓMO SE USA» con los 4 pasos (pista → hipótesis → tipo de relación → comprobar).
- La barra de arriba y el letrero bajo la flecha indican siempre el lugar (p. ej. «Domos · Laboratorio Beta · 35 m»).

### Criaturas NULL
Distorsiones que representan información falsa: patrullan la zona de la anomalía, te persiguen y te
restan **integridad**. Rondan la pista que estás buscando. Purifícalas con el escáner (**Q** o botón «Escáner»):
- La **onda** alcanza todo lo que esté dentro del círculo punteado cian (8 m) que aparece a tu alrededor cuando hay criaturas cerca.
- Si no hay ninguna dentro, el escáner lanza un **rayo automático** a la más cercana (hasta 15 m), marcada con corchetes.
- La recarga (0,55 s) se ve como un arco bajo tu personaje; si pulsas antes, la pulsación se guarda y se dispara sola.
- Antes de embestir, la criatura se encoge y aparece un **círculo rojo con flecha**: es el momento de pulsar Q o apartarse.
  Tras embestir o recibir un impacto queda **aturdida** (estrellas) unos instantes.
- El **coloso** necesita tres impactos (barra siempre visible).

Si tu integridad llega a cero vuelves a un punto seguro sin perder pistas. Pueden ponerse en modo pasivo o desactivarse en Configuración.

### Personajes del colegio
Cinco personajes con nombre, cada uno en su lugar y con su animación, que se giran hacia ti y cuentan algo
distinto en cada capítulo (un «!» naranja indica que tienen algo nuevo). Acércate y pulsa **E**:
- **Dra. Elena Quishpe**, directora de HISTORY PROTOCOL (Central de Operaciones): la misión y qué hacer.
- **Mateo Andrade**, técnico del escáner (camino a las canchas): trucos contra las criaturas.
- **Prof. Andrés Cevallos**, profesor de Historia (Archivo Histórico): cómo razona un historiador.
- **Valeria Ortiz**, club de debate (Centro de Entrenamiento): cómo detectar afirmaciones exageradas.
- **Don Luis**, conserje (patio de entrada): la mirada de la comunidad.

Sus consejos son de razonamiento, nunca dan las respuestas.

### Ayudas para jugar sin perderse
- Pantalla **«Cómo se juega»** (4 pasos) al empezar; se puede volver a ver desde **Esc**.
- **Lista de pasos** siempre visible con contadores (pistas 3/7, preguntas 2/5) y anuncio al completar cada paso.
- **Aviso grande** abajo que dice qué tecla pulsar en cada momento.
- **Flecha naranja** que apunta siempre al siguiente objetivo, con la distancia.
- Las evidencias **se guardan solas** al examinarlas.
- El recuadro del objetivo (arriba a la izquierda) **es clicable**: abre el tablero o el desafío cuando toca.
- Los diálogos de IRIS **avanzan solos** y no bloquean el movimiento (Enter los adelanta).

### Controles (PC, reasignables en Configuración → Controles)

| Acción | Tecla |
|---|---|
| Moverse | W A S D (o flechas) |
| Caminar hasta un punto | Clic en el mapa (o toque en pantalla) |
| Zoom | Rueda del ratón |
| Correr | Shift |
| Saltar | Espacio |
| Agacharse / esquivar | Ctrl (mantener = agacharse; pulsar mientras corres = esquivar) |
| Interactuar / examinar | E |
| STEEM SCANNER | Q |
| Tablero de hipótesis | Tab |
| Mapa holográfico | M |
| Expedientes | J |
| Inventario | I |
| Pausa | Esc |
| Ayuda de Lumi | H (o clic sobre Lumi) |
| Avanzar diálogo de IRIS | Enter o botón «Siguiente» |

**Mando:** stick izq. mover · A saltar · X interactuar · Y escáner ·
B agacharse · Select tablero · Start pausa. **Móvil/tablet:** joystick virtual a la izquierda,
tocar el mapa para caminar hasta ese punto, botones táctiles para escáner, interacción, salto,
correr, agacharse, tablero, mapa y pausa.

### Investigación 01 — «El asentamiento desaparecido» (Expediente Alpha)
1. **Expediente:** IRIS explica la misión.
2. **Localiza la anomalía** en el Laboratorio Alpha (canchas; marcador naranja del minimapa).
3. **Explora** y **examina** cada objeto con **E**: rota y amplía el dibujo, lee sus fragmentos,
   márcalos como *dato clave* o *contradicción*, **compara** fuentes y **guarda** la evidencia.
4. Usa el **escáner (Q)**: revela dos evidencias ocultas (columna de polen y restos de fauna).
5. En el **informe ARCH-7** (alterado por NULL) marca las tres afirmaciones manipuladas.
6. Abre el **tablero (Tab)**: conecta evidencias, hipótesis y procesos con relaciones tipadas.
   Los criterios de evaluación son visibles; hay configuraciones alternativas válidas.
7. **Desafío de razonamiento:** preguntas adaptativas sin límite de tiempo, pistas progresivas,
   explicación de cada alternativa, reintento y pregunta equivalente.
8. **Reconstrucción holográfica:** completa si el razonamiento es sólido; incompleta (con
   explicación y ronda de consolidación) si no lo es.
9. **Recuperación** del fragmento ALPHA-1 y **resultados** con gráfico de habilidades.

### Sectores del colegio (según la fotografía satelital)
01 Central de Operaciones (edificio central en «Y») · 02 Laboratorio Alpha (canchas y áreas
verdes) · 03 Laboratorio Beta (domos superiores) · 04 Laboratorio Omega (edificios laterales) ·
05 Archivo Histórico (edificio largo inferior) · 06 Centro de Entrenamiento · 07 Núcleo NULL
(domo blanco aislado, bloqueado hasta reunir los tres códigos).

### Modo concurso (INTERNATIONAL SHOWCASE)
Recorrido de 5 minutos con las mecánicas reales: presentación → exploración → escáner →
tablero → reconstrucción → aprendizaje adaptativo → perfil académico. Cronómetro visible,
botón **Reiniciar demostración** y botón **Paso ▸** (asistencia de demo que aplica la solución
de referencia del paso actual y lo indica en pantalla). Usa un estado temporal: **no modifica
el expediente guardado del estudiante**.

### Privacidad
Sin cuentas, sin publicidad, sin rastreo, sin microtransacciones. El progreso se guarda solo en
el dispositivo (IndexedDB con suma de verificación y copia de respaldo). El alias es opcional.
El informe académico se exporta como archivo local.

---

## Documentación

- [Manual técnico](docs/MANUAL_TECNICO.md)
- [Matriz curricular (validación pendiente)](docs/MATRIZ_CURRICULAR.md)
- [Informe de pruebas y de rendimiento](docs/INFORME_PRUEBAS.md)
- [Registro de errores y limitaciones](docs/LIMITACIONES.md)

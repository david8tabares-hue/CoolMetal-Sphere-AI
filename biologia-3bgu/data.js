/* Contenido del repaso: unidades, diagramas, explicaciones, resúmenes y flashcards */
const U=[
{n:"Ecosistemas",t:"Ecosistemas, cadenas tróficas y relaciones interespecíficas"},
{n:"Biodiversidad",t:"Biodiversidad del Ecuador y Antropoceno"},
{n:"Sistema nervioso",t:"Organización y funcionamiento del sistema nervioso"},
{n:"Integradoras",t:"Preguntas integradoras de análisis"}];

const PICS=[
`<h3 style="margin-top:0">Pirámide de energía (regla del 10 %)</h3>
${[["Terciarios","50 kJ",30,"var(--coral)"],["Secundarios","500 kJ",50,"color-mix(in srgb,var(--leaf) 55%,var(--coral))"],["Primarios","5 000 kJ",72,"color-mix(in srgb,var(--leaf) 80%,var(--coral))"],["Productores","50 000 kJ",100,"var(--leaf)"]].map(r=>`<div class="lvl"><div style="width:${r[2]}%;background:${r[3]}">${r[0]} · ${r[1]}</div></div>`).join('')}
<figcaption>Cada nivel recibe ≈10 % del anterior; el 90 % se pierde como calor, movimiento y restos no consumidos.</figcaption>`,
`<h3 style="margin-top:0">Inventario: 40 individuos, 3 especies</h3>
${[["Iguanas",12],["Pinzones",18],["Lagartijas",10]].map(r=>`<div class="bar"><span>${r[0]}</span><i style="width:${r[1]/18*100}%;${r[0]=="Pinzones"?"background:var(--coral)":""}"></i><b>${r[1]}</b></div>`).join('')}
<p style="margin-top:14px"><b>Abundancia relativa de pinzones</b> = 18 ÷ 40 × 100 = <span class="ans">45 %</span></p>
<figcaption>Abundancia total = 12 + 18 + 10 = 40 · Riqueza = 3 especies.</figcaption>`,
`<h3 style="margin-top:0">Arco reflejo ante el dolor</h3><div class="fig" id="arc"></div>
<figcaption>Recibe, sube, integra, baja, actúa: la médula responde antes de que el cerebro sienta el dolor.</figcaption>`,
`<h3 style="margin-top:0">Humedal contaminado: efecto en cascada</h3>
${[["Plantas acuáticas","−50 %",100,"var(--leaf)"],["Peces herbívoros, patos","menos energía",60,"color-mix(in srgb,var(--leaf) 60%,var(--coral))"],["Garzas, aves rapaces","aún menos",30,"var(--coral)"]].map(r=>`<div class="bar" style="grid-template-columns:9em minmax(0,1fr) 6.5em"><span>${r[0]}</span><i style="width:${r[2]}%;background:${r[3]}"></i><b style="font-weight:600">${r[1]}</b></div>`).join('')}
<figcaption>Valores ilustrativos: si falla la base, la falta de energía se arrastra hacia arriba.</figcaption>`];

const EXP=[
`<h2>Ecosistemas y energía</h2>
<h3>Cadena trófica vs. red trófica</h3>
<p>Una <b>cadena trófica</b> es una secuencia lineal de quién se alimenta de quién: pasto → saltamontes → rana → serpiente. Una <b>red trófica</b> une muchas cadenas que se cruzan, porque casi todos los organismos tienen varias fuentes de alimento.</p>
<p><b>Cuándo la red explica mejor:</b> si en el páramo disminuye el conejo, la cadena hace pensar que el lobo de páramo desaparece; la red muestra que también come ratones y aves, así que sobrevive pero presiona más a esas presas.</p>
<h3>Regla del 10 % (pregunta 2)</h3>
<div class="scroll"><table><tr><th>Nivel trófico</th><th>Operación</th><th>Energía (kJ)</th></tr>
<tr><td>Productores</td><td>dato</td><td>50 000</td></tr><tr><td>Consumidores primarios</td><td>50 000 × 0,10</td><td class="ans">5 000</td></tr>
<tr><td>Consumidores secundarios</td><td>5 000 × 0,10</td><td class="ans">500</td></tr><tr><td>Consumidores terciarios</td><td>500 × 0,10</td><td class="ans">50</td></tr></table></div>
<h3>¿Por qué disminuye la energía?</h3>
<p>En cada paso cerca del 90 % se pierde: se libera como <b>calor</b> en la respiración celular, se gasta en <b>movimiento</b> y mantenimiento, y queda en partes <b>no consumidas o no digeridas</b> (raíces, huesos, heces). Por eso la pirámide energética tiene la <b>base ancha</b>: los productores concentran la mayor energía y cada nivel superior es menor. Nunca se invierte.</p>
<h3>Relaciones interespecíficas (pregunta 4)</h3>
<div class="scroll"><table><tr><th>Situación</th><th>Relación</th><th>Efecto</th></tr>
<tr><td>Mariposa toma néctar y transporta polen</td><td class="ans">Mutualismo</td><td>+ / +</td></tr>
<tr><td>Helecho sobre el tronco sin quitarle nutrientes</td><td class="ans">Comensalismo</td><td>+ / 0</td></tr>
<tr><td>Hongo extrae nutrientes de un árbol vivo</td><td class="ans">Parasitismo</td><td>+ / −</td></tr>
<tr><td>Dos aves usan el mismo alimento escaso</td><td class="ans">Competencia</td><td>− / −</td></tr>
<tr><td>Mantis captura una mosca</td><td class="ans">Depredación</td><td>+ / −, la presa muere</td></tr></table></div>
<h3>Especie clave (pregunta 5)</h3>
<p>Una <b>especie clave</b> tiene un efecto sobre el ecosistema mucho mayor que su abundancia. La estrella de mar depreda a los moluscos y evita que monopolicen el espacio; cuando desaparece, los moluscos lo ocupan casi todo, desplazan a otras especies y <b>la diversidad cae</b>. Su presencia mantiene el equilibrio de toda la comunidad.</p>`,
`<h2>Biodiversidad y Antropoceno</h2>
<h3>Los tres niveles</h3>
<div class="scroll"><table><tr><th>Nivel</th><th>Qué es</th><th>Ejemplo</th></tr>
<tr><td>Genética</td><td>Variedad de genes dentro de una especie</td><td>Cientos de variedades de papa o de maíz andino</td></tr>
<tr><td>De especies</td><td>Número y variedad de especies en un lugar</td><td>Las más de 130 especies de colibríes del Ecuador</td></tr>
<tr><td>De ecosistemas</td><td>Variedad de ambientes y comunidades</td><td>Páramo, manglar, bosque amazónico, arrecifes de Galápagos</td></tr></table></div>
<p class="note">La guía pide ejemplos propios: usa estos como modelo y busca otros de tu entorno.</p>
<h3>Cálculos del inventario (pregunta 6)</h3>
<p><b>Abundancia total</b>: suma de individuos = 12 + 18 + 10 = <span class="ans">40</span>. <b>Riqueza de especies</b>: número de especies = <span class="ans">3</span>. <b>Abundancia relativa</b> de pinzones = 18 ÷ 40 × 100 = <span class="ans">45 %</span>.</p>
<h3>¿Por qué Ecuador es megadiverso? (pregunta 7)</h3>
<p>1) <b>Ubicación ecuatorial</b>: radiación solar intensa y constante todo el año. 2) <b>Cordillera de los Andes</b>: crea muchos pisos climáticos y hábitats en poca distancia. 3) <b>Corrientes marinas</b> (fría de Humboldt y cálida de Panamá) e <b>islas aisladas</b> como Galápagos, que favorecen especies endémicas. También suma la Amazonía, con alta humedad y lluvias.</p>
<h3>Antropoceno (pregunta 8)</h3>
<p>Época geológica propuesta en la que las <b>actividades humanas</b> son la principal fuerza que transforma la Tierra. Evidencias: aumento del CO₂ atmosférico por quema de combustibles fósiles; plásticos y microplásticos en suelos y océanos; deforestación masiva; extinción acelerada de especies.</p>
<h3>Actividad humana → consecuencia (pregunta 9)</h3>
<div class="scroll"><table><tr><th>Actividad</th><th>Consecuencia posible</th></tr>
<tr><td>Vertido de residuos en un río</td><td>Contaminación, baja el oxígeno disuelto, mueren peces e invertebrados</td></tr>
<tr><td>Especie exótica invasora</td><td>Compite o depreda a especies nativas sin enemigos naturales; pueden extinguirse</td></tr>
<tr><td>Tala para ampliar cultivos</td><td>Pérdida y fragmentación del hábitat, erosión del suelo, desplazamiento de fauna</td></tr></table></div>`,
`<h2>Sistema nervioso</h2>
<h3>SNC y SNP (pregunta 10)</h3>
<div class="scroll"><table><tr><th>Estructura</th><th>División</th></tr><tr><td>Encéfalo</td><td class="ans">SNC</td></tr><tr><td>Médula espinal</td><td class="ans">SNC</td></tr><tr><td>Nervios craneales</td><td class="ans">SNP</td></tr><tr><td>Nervios espinales</td><td class="ans">SNP</td></tr></table></div>
<p>El <b>SNC</b> recibe, procesa y decide; el <b>SNP</b> son los nervios que llevan la información entre el SNC y el resto del cuerpo.</p>
<h3>Partes del encéfalo (pregunta 11)</h3>
<div class="scroll"><table><tr><th>Función</th><th>Estructura</th></tr><tr><td>Memoria, lenguaje, razonamiento, movimientos voluntarios</td><td class="ans">Cerebro</td></tr><tr><td>Equilibrio y precisión de movimientos</td><td class="ans">Cerebelo</td></tr><tr><td>Funciones vitales automáticas (respiración)</td><td class="ans">Tronco encefálico</td></tr></table></div>
<h3>Aprender una canción (pregunta 12)</h3>
<p>Se activan la <b>audición</b> (lóbulo temporal) para escucharla, la <b>memoria</b> para guardar la letra y la melodía, el <b>lenguaje</b> para comprenderla, el <b>razonamiento y la toma de decisiones</b> (lóbulo frontal) al decidir cantarla y el control de <b>movimientos voluntarios</b> de labios, lengua y cuerdas vocales. El cerebelo afina la coordinación.</p>
<h3>Somático o autónomo (pregunta 13)</h3>
<div class="scroll"><table><tr><th>Acción</th><th>Predomina</th></tr><tr><td>Escribir con un lápiz</td><td class="ans">Somático</td></tr><tr><td>Regular la frecuencia cardíaca en reposo</td><td class="ans">Autónomo</td></tr><tr><td>Saltar un obstáculo</td><td class="ans">Somático</td></tr><tr><td>Actividad del estómago tras comer</td><td class="ans">Autónomo</td></tr></table></div>
<h3>Simpático vs. parasimpático (pregunta 14)</h3>
<div class="scroll"><table><tr><th></th><th>Alarma: simpático</th><th>Descanso: parasimpático</th></tr><tr><td>Corazón</td><td>Se acelera</td><td>Se desacelera</td></tr><tr><td>Respiración</td><td>Más rápida, bronquios dilatados</td><td>Más lenta</td></tr><tr><td>Pupilas</td><td>Se dilatan</td><td>Se contraen</td></tr><tr><td>Digestión</td><td>Se frena</td><td>Se activa</td></tr><tr><td>Idea</td><td>Lucha o huida</td><td>Reposo y digestión</td></tr></table></div>
<h3>Arco reflejo (pregunta 15)</h3>
<p>1 <b>Receptor</b> → 2 <b>Neurona sensitiva</b> → 3 <b>Centro integrador en la médula espinal</b> → 4 <b>Neurona motora</b> → 5 <b>Efector (músculo)</b>.</p>
<h3>Enfermedades (pregunta 16)</h3>
<p>Elige las expuestas en clase. Ejemplos: <b>Alzheimer</b>, pérdida progresiva de memoria; <b>Parkinson</b>, temblor en reposo y rigidez; <b>epilepsia</b>, convulsiones por descargas eléctricas anormales; <b>esclerosis múltiple</b>, daño a la mielina con debilidad y hormigueo.</p>`,
`<h2>Preguntas integradoras</h2>
<h3>El humedal contaminado (pregunta 17)</h3>
<p>Las plantas acuáticas son los <b>productores</b>, la base de la pirámide de energía. Si disminuyen:</p>
<p><b>1.</b> Los <b>consumidores primarios</b> (peces herbívoros, patos, caracoles) tienen menos alimento y energía disponible: su población disminuye o migra.</p>
<p><b>2.</b> Como cada nivel recibe solo ≈10 % del anterior, la pérdida se <b>propaga hacia arriba</b>: los consumidores secundarios y terciarios (garzas, peces carnívoros) quedan con aún menos energía, bajan sus poblaciones y la red trófica se simplifica.</p>
<h3>La superficie caliente (pregunta 18)</h3>
<p><b>Respuesta refleja:</b> retirar la mano de inmediato. Es un <b>arco reflejo</b> integrado en la médula espinal, involuntario y más rápido que la percepción consciente del dolor.</p>
<p><b>Corazón acelerado:</b> lo produce la división <b>simpática</b> del sistema nervioso autónomo, que ante el peligro o el susto prepara al cuerpo para reaccionar (lucha o huida).</p>
<h3>Cómo responder preguntas de análisis</h3>
<p><b>Concepto</b> (nombra la idea: productor, 10 %, reflejo) → <b>mecanismo</b> (explica cómo ocurre) → <b>consecuencia</b> (predice qué pasa). Usa ejemplos propios, como pide la guía.</p>`];

const SUM=[
[["Cadenas y redes","Cadena: secuencia lineal.|Red: muchas cadenas conectadas, más realista.|La red permite predecir efectos de perder una especie."],["Energía","Solo ≈10 % pasa al siguiente nivel.|50 000 → 5 000 → 500 → 50 kJ.|El 90 % se pierde como calor, movimiento y restos.|Pirámide energética: base ancha, nunca invertida."],["Relaciones","Mutualismo + / +|Comensalismo + / 0|Parasitismo + / −|Competencia − / −|Depredación + / −"],["Especie clave","Efecto grande aunque sea poco abundante.|Estrella de mar controla moluscos; sin ella baja la diversidad."]],
[["Niveles","Genética: variedad de genes en una especie.|Especies: cuántas especies hay.|Ecosistemas: variedad de ambientes."],["Fórmulas","Abundancia total = suma de individuos.|Riqueza = número de especies.|Abundancia relativa = individuos de la especie ÷ total × 100.|Inventario: 40 · 3 · pinzones 45 %."],["Ecuador megadiverso","Línea ecuatorial: sol constante.|Andes: muchos pisos climáticos.|Corrientes de Humboldt y Panamá; Galápagos y Amazonía."],["Antropoceno","Época en que el ser humano transforma el planeta.|Evidencias: CO₂, plásticos, deforestación.|Residuos → contaminación; invasoras → desplazan nativas; tala → pérdida de hábitat."]],
[["Organización","SNC: encéfalo y médula espinal.|SNP: nervios craneales y espinales."],["Encéfalo","Cerebro: memoria, lenguaje, razonamiento, voluntario.|Cerebelo: equilibrio y precisión.|Tronco encefálico: respiración, latido."],["Somático y autónomo","Somático: voluntario (escribir, saltar).|Autónomo: involuntario (corazón, estómago).|Simpático: alarma, lucha o huida.|Parasimpático: reposo y digestión."],["Arco reflejo","Receptor → neurona sensitiva → médula → neurona motora → músculo.|Enfermedades: Alzheimer, Parkinson, epilepsia, esclerosis múltiple."]],
[["Humedal","Menos productores = menos energía en toda la red.|Primarios bajan primero; secundarios y terciarios sufren más."],["Superficie caliente","Retirar la mano = arco reflejo medular.|Corazón rápido = autónomo simpático."],["Método","Concepto → mecanismo → consecuencia.|Justifica y usa ejemplos propios."]]];

const FC=[
[0,"¿Qué diferencia una cadena trófica de una red trófica?","La cadena es una secuencia lineal de alimentación; la red es un conjunto de cadenas interconectadas, más realista."],
[0,"Productores con 50 000 kJ: ¿cuánta energía llega a consumidores primarios, secundarios y terciarios?","5 000 kJ → 500 kJ → 50 kJ (regla del 10 %)."],
[0,"¿A dónde va el 90 % de energía que no pasa al siguiente nivel?","Se pierde como calor en la respiración celular, en movimiento y mantenimiento, y en restos no consumidos o no digeridos."],
[0,"¿Por qué la pirámide energética tiene base ancha?","Porque los productores almacenan la mayor cantidad de energía y cada nivel superior recibe solo ≈10 %."],
[0,"Mariposa toma néctar y transporta polen","Mutualismo (+ / +)"],
[0,"Helecho crece sobre un árbol sin quitarle nutrientes","Comensalismo (+ / 0)"],
[0,"Hongo extrae nutrientes de un árbol vivo","Parasitismo (+ / −)"],
[0,"Dos aves usan el mismo alimento escaso","Competencia (− / −)"],
[0,"Mantis captura y come una mosca","Depredación"],
[0,"¿Qué es una especie clave?","Una especie cuyo efecto en el ecosistema es mucho mayor que su abundancia; si desaparece, la comunidad se desequilibra (ej. estrella de mar)."],
[1,"Biodiversidad genética","Variedad de genes dentro de una misma especie. Ej.: variedades de papa andina."],
[1,"Biodiversidad de especies","Número y variedad de especies en un lugar. Ej.: colibríes del Ecuador."],
[1,"Biodiversidad de ecosistemas","Variedad de ambientes. Ej.: páramo, manglar, Amazonía, Galápagos."],
[1,"12 iguanas, 18 pinzones, 10 lagartijas: abundancia total y riqueza","Abundancia total = 40 individuos; riqueza = 3 especies."],
[1,"Abundancia relativa de los pinzones (18 de 40)","18 ÷ 40 × 100 = 45 %"],
[1,"Tres factores de la biodiversidad del Ecuador","Ubicación ecuatorial, cordillera de los Andes, corrientes marinas (Humboldt y Panamá)."],
[1,"¿Qué es el Antropoceno?","Época geológica propuesta en que la actividad humana es la principal fuerza que transforma el planeta."],
[1,"Dos evidencias del Antropoceno","Aumento del CO₂ atmosférico; plásticos en océanos y sedimentos; deforestación masiva."],
[1,"Vertido de residuos en un río →","Contaminación, baja el oxígeno, mueren peces e invertebrados."],
[1,"Especie exótica invasora →","Compite o depreda a especies nativas y puede extinguirlas."],
[1,"Tala para ampliar cultivos →","Pérdida y fragmentación del hábitat, erosión, desplazamiento de fauna."],
[2,"Encéfalo y médula espinal: ¿SNC o SNP?","SNC (sistema nervioso central)."],
[2,"Nervios craneales y espinales: ¿SNC o SNP?","SNP (sistema nervioso periférico)."],
[2,"Función del cerebro","Memoria, lenguaje, razonamiento y movimientos voluntarios."],
[2,"Función del cerebelo","Coordinar el equilibrio y la precisión de los movimientos."],
[2,"Función del tronco encefálico","Funciones vitales automáticas: respiración, frecuencia cardíaca."],
[2,"Escribir con un lápiz: ¿somático o autónomo?","Somático (voluntario)."],
[2,"Regular el corazón en reposo: ¿somático o autónomo?","Autónomo (involuntario)."],
[2,"Sistema simpático","Alarma, lucha o huida: acelera el corazón, dilata pupilas, frena la digestión."],
[2,"Sistema parasimpático","Reposo y digestión: baja la frecuencia cardíaca, activa la digestión."],
[2,"Orden del arco reflejo","Receptor → neurona sensitiva → centro integrador (médula) → neurona motora → efector (músculo)."],
[2,"Funciones del cerebro al aprender y cantar una canción","Audición, memoria, lenguaje, toma de decisiones (lóbulo frontal) y movimientos voluntarios."],
[2,"Alzheimer y Parkinson: una característica de cada uno","Alzheimer: pérdida progresiva de memoria. Parkinson: temblor en reposo y rigidez."],
[3,"Disminuyen las plantas de un humedal: efecto en consumidores primarios","Tienen menos alimento y energía; su población disminuye o migra."],
[3,"Disminuyen las plantas de un humedal: efecto en niveles superiores","La falta de energía se propaga hacia arriba; secundarios y terciarios se reducen aún más."],
[3,"Retirar la mano de algo caliente es…","Una respuesta refleja: arco reflejo integrado en la médula espinal."],
[3,"¿Qué división acelera el corazón tras el susto?","El sistema nervioso autónomo simpático."]];

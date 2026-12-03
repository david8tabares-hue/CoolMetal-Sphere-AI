/** Pantallas: menú principal, expedientes, central de operaciones, archivo, entrenamiento, perfil, ajustes, pausa, inventario, personalización. */
import type { Game } from '../core/Game';
import { L, t, i18n, SKILL_NAMES, PHASES, DIFF_NAMES, type TKey } from '../systems/I18n';
import { DEFAULT_KEYS, keyLabel, saveSettings, type Action, type GfxProfile } from '../systems/Settings';
import { RANKS, rankIndex, type AnswerRecord } from '../systems/GameState';
import { masteryLabel, overallTheta, targetDifficulty, weakestSkills } from '../systems/Adaptive';
import { SKILLS, type Skill } from '../systems/types';
import { runChallenge } from './Challenge';
import { h, Modal, download, escapeHtml } from './dom';
import { radarChart, lineChart, legend, dataTable } from './Charts';
import { SKIN_TONES, HAIR_COLORS, JACKETS, ACCENTS, HAIR_STYLES, ACCESSORIES } from '../player/Player2D';
import { Showcase } from './Showcase';
import { CHAPTERS } from './Hud';

const es = () => i18n.lang === 'es';

// ————————————————— Menú principal —————————————————
export function mainMenu(g: Game) {
  const hasSave = Object.keys(g.state.missions).length > 0;
  const go = (fn: () => void) => () => { g.audio.unlock(); g.audio.click(); fn(); };
  const play = h('button', { class: 'play-btn', on: { click: go(() => (hasSave ? g.continueGame() : g.newGame())) } },
    h('span', { class: 'play-ico', 'aria-hidden': 'true' }, '▶'),
    h('span', null, h('b', null, es() ? 'JUGAR' : 'PLAY'),
      h('small', null, hasSave ? (es() ? 'Continuar investigación' : 'Continue investigation') : (es() ? 'Investigación 01 · El asentamiento desaparecido' : 'Investigation 01 · The Vanished Settlement'))));
  const small = (label: string, fn: () => void) => h('button', { class: 'chip', on: { click: go(fn) } }, label);
  const chips = h('div', { class: 'chips' },
    hasSave ? small(es() ? 'Nueva partida' : 'New game', () => g.newGame()) : null,
    small(t('showcase'), () => Showcase.start(g)),
    small(t('settings'), () => g.setModal(openSettings(g))),
    small(i18n.lang === 'es' ? 'EN' : 'ES', () => g.setLang(i18n.lang === 'es' ? 'en' : 'es')));
  const el = h('div', { id: 'menu', class: 'layer' },
    h('div', { class: 'menu-card' },
      h('div', { class: 'logo' }, h('div', { class: 'l1' }, 'RAZONA ', h('span', null, 'STEEM')), h('div', { class: 'l2' }, 'HISTORY PROTOCOL')),
      h('p', { class: 'tagline' }, t('tagline')),
      play, chips),
    h('div', { class: 'bottom' }, h('span', null, `v${g.version} · Colegio Educar 2000`), h('button', { class: 'chip ghost', on: { click: go(() => g.playIntro()) } }, es() ? 'Ver introducción' : 'Watch intro')));
  document.getElementById('ui')!.appendChild(el);
  setTimeout(() => play.focus(), 50);
  return el;
}

export function confirm(g: Game, msg: string, ok: () => void) {
  const m = new Modal('narrow', t('confirm'));
  m.panel.append(h('p', null, msg), h('div', { class: 'row', style: 'justify-content:flex-end' },
    h('button', { class: 'btn', on: { click: () => m.close() } }, t('cancel')),
    h('button', { class: 'btn primary', on: { click: () => { m.close(); ok(); } } }, t('confirm'))));
  g.audio.click(); m.focusFirst();
}

function head(m: Modal, title: string, sub = '') {
  m.panel.append(h('div', { class: 'panel-head' }, h('div', null, h('h2', null, title), sub ? h('div', { class: 'meta' }, sub) : null),
    h('button', { class: 'btn ghost', 'aria-label': t('close'), on: { click: () => m.close() } }, '✕')));
}
function closeHook(g: Game, m: Modal) { m.onClose = () => g.clearModal(); return m; }

// ————————————————— Expedientes (selección de curso) —————————————————
export function openCourses(g: Game) {
  const m = closeHook(g, new Modal('wide', t('selectCourse')));
  head(m, es() ? 'EXPEDIENTES HISTÓRICOS' : 'HISTORICAL CASE FILES', es() ? 'Selecciona un expediente para ver sus investigaciones' : 'Select a case file to see its investigations');
  const grid = h('div', { class: 'files3d' });
  for (const c of g.catalog.courses) {
    const missions = c.missions as any[];
    const done = missions.filter(x => g.state.missions[x.id]?.completed).length;
    const playable = missions.filter(x => x.status === 'playable').length;
    const answers = missions.flatMap(x => g.state.missions[x.id]?.answers ?? []) as AnswerRecord[];
    const skillsEval = new Set(answers.map(a => a.skill));
    const theta = answers.length ? overallTheta(g.state.skills) : null;
    const codeOk = g.state.rewards.codes.includes(c.code);
    const card = h('div', { class: 'file3d panel', tabindex: 0, role: 'button', style: `--c:${c.color}`, 'aria-label': `${c.code} ${L(c.grade)}` },
      h('div', { class: 'code' }, `${c.code}`), h('div', { style: 'font-weight:700' }, `${es() ? 'EXPEDIENTE' : 'FILE'} ${c.code} — ${L(c.grade)}`),
      h('div', { class: 'muted' }, L(c.name)),
      h('div', { class: 'bar', 'aria-label': t('progress') }, h('i', { style: `width:${(done / missions.length) * 100}%` })),
      h('div', { class: 'stat' }, h('span', null, t('progress')), h('span', null, `${Math.round((done / missions.length) * 100)}%`)),
      h('div', { class: 'stat' }, h('span', null, t('missionsAvail')), h('span', null, `${playable}/${missions.length}`)),
      h('div', { class: 'stat' }, h('span', null, t('completed')), h('span', null, `${done}`)),
      h('div', { class: 'stat' }, h('span', null, t('skillsEval')), h('span', null, `${skillsEval.size || '—'}`)),
      h('div', { class: 'stat' }, h('span', null, t('mastery')), h('span', null, theta === null ? '—' : masteryLabel(theta, i18n.lang))),
      h('div', { class: 'stat' }, h('span', null, `${t('code')} ${c.code}`), h('span', null, codeOk ? '✔ ' + t('recovered2') : t('pending'))),
      h('ul', { class: 'mission-list' }, ...missions.map(x => {
        const pr = g.state.missions[x.id];
        const st = pr?.completed ? '✔' : x.status === 'playable' ? '▶' : '·';
        return h('li', null, h('span', { class: 'st' }, st), h('span', { style: x.status === 'playable' ? '' : 'opacity:.55' }, `${x.id} ${L(x.title)}`));
      })),
      h('div', { class: 'meta', style: 'margin-top:auto' }, playable ? t('playable') + ': ' + missions.filter(x => x.status === 'playable').map(x => x.id).join(', ') : t('planned')));
    const go = () => {
      const pl = missions.find(x => x.status === 'playable');
      if (!pl) { g.toast(t('courseLocked'), 'warn'); return; }
      m.close();
      g.restorePlayer();
      g.startMission(pl.id);
    };
    card.addEventListener('click', go); card.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    grid.appendChild(card);
  }
  m.panel.append(grid, h('p', { class: 'notice' }, es()
    ? 'Los expedientes Beta y Omega y las investigaciones A02–A06 están planificados. Sus temas son propuestas que se producirán solo después de validarlos con el currículo oficial del Ministerio de Educación (no fue posible acceder a educacion.gob.ec desde el entorno de desarrollo).'
    : 'The Beta and Omega files and investigations A02–A06 are planned. Their topics are proposals and will be produced only after validation against the official Ministry of Education curriculum (educacion.gob.ec was not reachable from the development environment).'));
  m.focusFirst();
  return m;
}

// ————————————————— Central de operaciones —————————————————
export function openOps(g: Game) {
  const m = closeHook(g, new Modal('', t('opsTerminal')));
  head(m, 'SECTOR 01 · ' + t('opsTerminal').toUpperCase(), RANKS[rankIndex(g.state)][i18n.lang]);
  const cur = g.mission;
  const btn = (label: string, fn: () => void, primary = false) => h('button', { class: `btn ${primary ? 'primary' : ''}`, style: 'text-align:left', on: { click: fn } }, label);
  const resume = cur && !cur.prog.completed && cur.prog.phase === 7
    ? btn('▶ ' + (es() ? 'Continuar desafío de razonamiento' : 'Continue reasoning challenge'), () => { m.close(); g.startChallenge(); }, true) : null;
  m.panel.append(
    h('div', { class: 'grid2' },
      h('div', null, h('h3', { style: 'margin-top:0' }, t('missionSelect')),
        h('div', { style: 'display:flex;flex-direction:column;gap:8px' },
          resume,
          btn('▤ ' + t('selectCourse'), () => { m.close(); g.openCourses(); }, !resume),
          btn('⟳ ' + (es() ? 'Repetir investigación A01 desde el inicio' : 'Replay investigation A01 from the start'), () => confirm(g, es() ? '¿Reiniciar A01? Tus respuestas anteriores se conservan en el perfil.' : 'Restart A01? Your previous answers are kept in the profile.', () => {
            const keep = g.state.missions['A01']?.answers ?? [];
            g.state.training.push(...keep); // el historial de respuestas se conserva en el perfil
            delete g.state.missions['A01']; m.close(); g.startMission('A01');
          })),
          btn('◉ ' + t('profile'), () => { m.close(); g.setModal(openProfile(g)); }),
          btn('✦ ' + t('customize'), () => { m.close(); openCustomize(g); }),
          btn('💾 ' + t('saveNow'), async () => { const ok = await g.persist(); g.toast(ok ? t('saved') : 'Error', ok ? 'good' : 'warn'); }))),
      h('div', null, h('h3', { style: 'margin-top:0' }, t('comms')),
        h('div', { class: 'panel', style: 'padding:12px;font-size:.9em' },
          cur ? h('div', null, h('div', { class: 'mono', style: 'color:var(--alpha)' }, `${cur.def.id} · ${t('phase')} ${cur.prog.phase}/10 · ${L(PHASES[Math.min(9, cur.prog.phase - 1)])}`),
            h('p', null, L(cur.def.title)),
            h('button', { class: 'btn', on: { click: () => { m.close(); g.say(cur.def.briefing[i18n.lang]); } } }, es() ? '↺ Repetir informe de Lumi' : '↺ Replay Lumi briefing'))
            : h('p', null, es() ? 'Sin investigación activa.' : 'No active investigation.'),
          h('p', { class: 'muted', style: 'margin-bottom:0' }, `${t('points')}: ${g.state.rewards.points} · ${t('credits')}: ${g.state.rewards.credits} · ${t('badges')}: ${g.state.rewards.badges.length}`)))),
  );
  m.focusFirst();
  return m;
}

// ————————————————— Archivo histórico —————————————————
export function openArchive(g: Game) {
  const m = closeHook(g, new Modal('wide', t('archive')));
  head(m, 'SECTOR 05 · ' + t('archive').toUpperCase(), es() ? 'Herramienta de estudio independiente' : 'Standalone study tool');
  const search = h('input', { type: 'text', placeholder: t('searchArchive'), 'aria-label': t('searchArchive'), style: 'flex:1;min-width:200px;background:var(--panel-solid);color:var(--ice);border:1px solid var(--line);padding:9px' });
  const fCourse = h('select', { 'aria-label': t('filterCourse'), style: 'background:var(--panel-solid);color:var(--ice);border:1px solid var(--line);padding:9px' }, h('option', { value: '' }, `${t('filterCourse')}: ${t('all')}`), h('option', { value: 'alpha' }, 'Alpha · 1.º BGU'), h('option', { value: 'beta' }, 'Beta · 2.º BGU'), h('option', { value: 'omega' }, 'Omega · 3.º BGU'));
  const fSkill = h('select', { 'aria-label': t('filterSkill'), style: 'background:var(--panel-solid);color:var(--ice);border:1px solid var(--line);padding:9px' }, h('option', { value: '' }, `${t('filterSkill')}: ${t('all')}`), ...SKILLS.map(s => h('option', { value: s }, L(SKILL_NAMES[s]))));
  const list = h('div');
  type Entry = { course: string; unit: string; topic: string; event: string; skills: string[]; title: string; body: HTMLElement; text: string };
  const entries: Entry[] = [];
  for (const [id, def] of g.missionDefs) {
    const pr = g.state.missions[id];
    if (!pr) continue;
    const topic = L(def.curriculum.proposedTopic);
    for (const ev of def.evidences) {
      if (!pr.collected.includes(ev.id)) continue;
      const frs = ev.fragments.map(f => (i18n.lang === 'es' ? f.es : f.en) + (f.kind === 'manipulated' && f.correction ? `  ⟶ ${L(f.correction)}` : ''));
      entries.push({ course: def.course, unit: es() ? 'Unidad: validación pendiente' : 'Unit: validation pending', topic, event: L(def.title), skills: ev.manipulated ? ['contradiction', 'critical'] : ['documentary', 'hypothesis'], title: `${ev.id} · ${L(ev.title)}`,
        body: h('div', null, ...frs.map(f => h('p', { style: 'margin:4px 0;font-size:.9em' }, '• ' + f))), text: frs.join(' ') });
    }
    if (pr.completed) {
      const rel = def.board.validLinks.filter(l => pr.links.some(x => x.from === l.from && x.to === l.to && x.type === l.type));
      entries.push({ course: def.course, unit: '', topic, event: L(def.title), skills: ['causal', 'argument'], title: es() ? `Reconstrucción ${def.id}: red de evidencias verificada` : `Reconstruction ${def.id}: verified evidence network`,
        body: h('div', null, ...rel.map(l => h('p', { style: 'margin:4px 0;font-size:.88em' }, `${l.from} —${t(('lt_' + l.type) as TKey)}→ ${l.to}${l.note ? ' · ' + L(l.note) : ''}`)), h('p', { class: 'notice' }, L(def.reconstruction.disclaimer))), text: rel.map(l => l.from + l.to).join(' ') });
      entries.push({ course: def.course, unit: '', topic, event: L(def.title), skills: ['comparison', 'causal'], title: es() ? 'Línea temporal del proceso (Sitio A, estratos 1→4)' : 'Process timeline (Site A, layers 1→4)',
        body: h('ol', { style: 'font-size:.9em' }, ...(es() ? ['Estrato 1: cosecha de gramíneas (lustre en hojas de sílex).', 'Estrato 2: almacenamiento y viviendas reconstruidas en el mismo lugar.', 'Estrato 3: aumento del polen de cereal y retroceso del bosque.', 'Estrato 4: semillas con rasgos de domesticación.'] : ['Layer 1: grass harvesting (gloss on flint blades).', 'Layer 2: storage and dwellings rebuilt in the same place.', 'Layer 3: cereal pollen rises and forest declines.', 'Layer 4: seeds with domestication traits.']).map(x => h('li', null, x)), h('p', { class: 'muted', style: 'font-size:.8em' }, L(def.fictionNotice))), text: 'timeline estrato layer' });
    }
  }
  const sources = h('details', { class: 'panel', style: 'padding:12px;margin-top:14px' }, h('summary', { style: 'cursor:pointer' }, '⚖ ' + t('sources')),
    h('p', { style: 'font-size:.88em' }, es() ? 'Fuentes oficiales de referencia para la validación curricular (pendiente):' : 'Official reference sources for curriculum validation (pending):'),
    h('ul', { style: 'font-size:.88em' }, h('li', null, 'https://educacion.gob.ec/'), h('li', null, 'https://recursos.educacion.gob.ec/')),
    h('p', { style: 'font-size:.88em' }, es() ? 'Estado: no fue posible consultar estas fuentes desde el entorno de desarrollo. Ningún código de destreza, indicador, unidad o página se presenta como verificado. Los contenidos de la Investigación 01 usan yacimientos ficticios con tipos de evidencia arqueológica reales y requieren revisión docente.' : 'Status: these sources could not be consulted from the development environment. No skill code, indicator, unit or page is presented as verified. Investigation 01 uses fictional sites with real types of archaeological evidence and requires teacher review.'));
  const render = () => {
    list.innerHTML = '';
    const q = search.value.toLowerCase();
    const shown = entries.filter(e => (!fCourse.value || e.course === fCourse.value) && (!fSkill.value || e.skills.includes(fSkill.value)) && (!q || (e.title + e.text + e.topic + e.event).toLowerCase().includes(q)));
    if (!shown.length) list.appendChild(h('p', { class: 'muted' }, entries.length ? (es() ? 'Sin resultados.' : 'No results.') : t('archiveEmpty')));
    for (const e of shown) list.appendChild(h('details', { class: 'panel', style: 'padding:10px 14px;margin-bottom:8px' },
      h('summary', { style: 'cursor:pointer' }, h('strong', null, e.title), h('span', { class: 'meta', style: 'margin-left:10px' }, `${e.course.toUpperCase()} · ${e.topic} · ${e.skills.map(s => L(SKILL_NAMES[s])).join(', ')}`)), e.body));
  };
  [search, fCourse, fSkill].forEach(x => x.addEventListener('input', render));
  m.panel.append(h('div', { class: 'row', style: 'margin-bottom:12px' }, search, fCourse, fSkill), list, sources);
  render();
  m.focusFirst();
  return m;
}

// ————————————————— Entrenamiento —————————————————
export function openTraining(g: Game) {
  const m = closeHook(g, new Modal('', t('training')));
  head(m, 'SECTOR 06 · ' + t('trainingTitle'), t('trainingPick'));
  const weak = weakestSkills(g.state.skills);
  const start = (skill: Skill | null) => {
    const pool = g.questions.all.filter(q => !skill || (SKILLS.includes(skill) && (q.reasoning === skill || (skill === 'causal' && q.reasoning === 'process') || (skill === 'hypothesis' && q.reasoning === 'decision') || (skill === 'comparison' && q.reasoning === 'continuity') || (skill === 'documentary' && q.reasoning === 'map'))));
    const seen = new Set(g.state.training.map(a => a.qid));
    if (!pool.some(q => !seen.has(q.id))) seen.clear(); // banco agotado → permitir repaso
    if (!pool.length) { g.toast(t('noMoreQuestions'), 'warn'); return; }
    m.close();
    g.setModal(runChallenge(g.questions, {
      title: t('trainingTitle'), pool, count: Math.min(5, pool.length), skills: g.state.skills, helped: g.state.helpedSkills, seen, context: 'training',
      onAnswer: r => { g.state.training.push(r); g.state.rewards.points += r.firstCorrect ? 20 : 8; g.persist(); },
      onHint: () => g.audio.click(), onFeedbackSound: ok => (ok ? g.audio.success() : g.audio.error()),
      onDone: recs => { g.clearModal(); if (recs.length) g.setModal(openProfile(g)); },
    }));
  };
  m.panel.append(
    h('button', { class: 'btn primary', style: 'width:100%', on: { click: () => start(null) } }, `◎ ${t('adaptivePick')} · ${es() ? 'dificultad objetivo' : 'target difficulty'}: ${L(DIFF_NAMES[targetDifficulty(overallTheta(g.state.skills))])}`),
    weak.length ? h('p', { class: 'muted', style: 'font-size:.85em' }, `${t('reinforce')}: ${weak.map(s => L(SKILL_NAMES[s])).join(', ')}`) : '',
    h('h3', null, es() ? 'Practicar una habilidad' : 'Practise a skill'),
    h('div', { class: 'grid2' }, ...SKILLS.map(s => {
      const st = g.state.skills[s];
      const n = g.questions.all.filter(q => q.reasoning === s || ({ process: 'causal', decision: 'hypothesis', continuity: 'comparison', map: 'documentary' } as any)[q.reasoning] === s).length;
      return h('button', { class: 'btn', style: 'text-align:left', disabled: !n, on: { click: () => start(s) } }, h('div', null, L(SKILL_NAMES[s])), h('div', { class: 'meta' }, `${n} ${es() ? 'preguntas' : 'questions'} · ${st.attempts ? masteryLabel(st.theta, i18n.lang) : '—'}`));
    })),
    h('p', { class: 'muted', style: 'font-size:.8em' }, es() ? `Banco actual: ${g.questions.all.length} preguntas verificadas internamente (objetivo del proyecto: 600). Se amplía añadiendo archivos JSON en /data/questions sin modificar el código.` : `Current bank: ${g.questions.all.length} internally verified questions (project target: 600). It grows by adding JSON files to /data/questions without changing code.`));
  m.focusFirst();
  return m;
}

// ————————————————— Perfil / resultados —————————————————
function allAnswers(g: Game): AnswerRecord[] {
  return [...Object.values(g.state.missions).flatMap(x => x.answers), ...g.state.training].sort((a, b) => a.t - b.t);
}

export function openResults(g: Game) {
  const p = g.mission!.prog, def = g.mission!.def;
  const m = closeHook(g, new Modal('', t('results')));
  head(m, t('results'), `${def.id} · ${L(def.title)}`);
  const ans = p.answers;
  const init = ans.length ? ans.filter(a => a.firstCorrect).length / ans.length : 0;
  const tiles: [string, string][] = [
    [`${Math.round(init * 100)}%`, t('accInitial')], [`${ans.length ? Math.round((ans.filter(a => a.firstCorrect || a.solvedAfterHelp).length / ans.length) * 100) : 0}%`, t('accAfter')],
    [`${p.examined.length}/${def.evidences.length}`, t('evidencesAnalyzed')], [`${p.boardSolved ? 3 : 0}/3`, t('hypothesesOk')],
    [`${p.hintsUsed}`, t('hintsUsed')], [`${Math.round(p.timeMs / 60000)} min`, t('time')], [`+${def.rewards.points}`, t('points')], [def.rewards.fragment, es() ? 'Fragmento recuperado' : 'Fragment recovered'],
  ];
  m.panel.append(h('div', { class: 'stats' }, ...tiles.map(([v, k]) => h('div', { class: 'stat-tile' }, h('div', { class: 'v' }, v), h('div', { class: 'k' }, k)))),
    h('p', { class: 'muted', style: 'font-size:.85em' }, es() ? `Conexiones sin sustento intentadas en el tablero: ${p.invalidAttempts}. Cada una recibió una pregunta orientadora de Lumi.` : `Unsupported connections attempted on the board: ${p.invalidAttempts}. Each one received a guiding question from Lumi.`),
    skillsBlock(g),
    h('div', { class: 'row', style: 'justify-content:flex-end;margin-top:14px' },
      h('button', { class: 'btn', on: { click: () => exportReport(g) } }, '⇩ ' + t('exportReport')),
      h('button', { class: 'btn', on: { click: () => m.close() } }, t('viewReconstruction')),
      h('button', { class: 'btn primary', on: { click: () => { m.close(); g.fastTravel('S01'); } } }, t('returnOps'))));
  m.focusFirst();
  return m;
}

function skillsBlock(g: Game) {
  const ans = allAnswers(g);
  const per = (s: Skill, after: boolean) => { const a = ans.filter(x => x.skill === s); return a.length ? a.filter(x => x.firstCorrect || (after && x.solvedAfterHelp)).length / a.length : 0; };
  const used = SKILLS.filter(s => ans.some(a => a.skill === s));
  const names: [string, string] = [t('accInitial'), t('accAfter')];
  let cumA = 0, cumB = 0;
  const pts = ans.map((a, i) => { cumA += a.firstCorrect ? 1 : 0; cumB += a.firstCorrect || a.solvedAfterHelp ? 1 : 0; return { label: String(i + 1), a: cumA / (i + 1), b: cumB / (i + 1) }; });
  const half = Math.floor(ans.length / 2);
  const accOf = (xs: AnswerRecord[]) => xs.length ? Math.round((xs.filter(x => x.firstCorrect).length / xs.length) * 100) : 0;
  return h('div', null,
    h('div', { class: 'grid2', style: 'margin-top:14px' },
      h('div', null, h('h3', null, es() ? 'Gráfico de razonamiento' : 'Reasoning chart'),
        ans.length ? radarChart(SKILLS.map(s => L(SKILL_NAMES[s])), [{ name: names[0], values: SKILLS.map(s => per(s, false)) }, { name: names[1], values: SKILLS.map(s => per(s, true)) }]) : h('p', { class: 'muted' }, '—'),
        legend(names),
        dataTable([es() ? 'Habilidad' : 'Skill', names[0], names[1], es() ? 'Intentos' : 'Attempts', t('mastery')], SKILLS.map(s => [L(SKILL_NAMES[s]), Math.round(per(s, false) * 100) + '%', Math.round(per(s, true) * 100) + '%', g.state.skills[s].attempts, g.state.skills[s].attempts ? masteryLabel(g.state.skills[s].theta, i18n.lang) : '—']))),
      h('div', null, h('h3', null, t('evolution')),
        pts.length > 1 ? lineChart(pts, names) : h('p', { class: 'muted' }, es() ? 'Responde más preguntas para ver la evolución.' : 'Answer more questions to see the progression.'),
        pts.length > 1 ? legend(names) : null,
        ans.length >= 4 ? h('p', { style: 'font-size:.88em' }, es() ? `Primera mitad: ${accOf(ans.slice(0, half))}% · Segunda mitad: ${accOf(ans.slice(half))}% (precisión inicial)` : `First half: ${accOf(ans.slice(0, half))}% · Second half: ${accOf(ans.slice(half))}% (initial accuracy)`) : null,
        h('p', { style: 'font-size:.88em' }, `${t('dominated')}: ${used.filter(s => g.state.skills[s].theta >= 1).map(s => L(SKILL_NAMES[s])).join(', ') || '—'}`),
        h('p', { style: 'font-size:.88em' }, `${t('reinforce')}: ${weakestSkills(g.state.skills).filter(s => g.state.skills[s].theta < 1).map(s => L(SKILL_NAMES[s])).join(', ') || '—'}`),
        h('p', { style: 'font-size:.88em' }, `${t('difficultyReached')}: ${ans.length ? L(DIFF_NAMES[ans.reduce((mx, a) => (['basic', 'intermediate', 'advanced', 'expert'].indexOf(a.difficulty) > ['basic', 'intermediate', 'advanced', 'expert'].indexOf(mx) && a.firstCorrect ? a.difficulty : mx), 'basic')]) : '—'}`))),
    h('p', { class: 'muted', style: 'font-size:.78em;margin-top:12px' }, t('metricsDisclaimer')));
}

export function openProfile(g: Game) {
  const m = closeHook(g, new Modal('', t('profile')));
  const ri = rankIndex(g.state);
  head(m, t('profile').toUpperCase(), `${g.state.alias || (es() ? 'Investigador' : 'Investigator')} · ${t('rank')}: ${RANKS[ri][i18n.lang]} (${ri + 1}/6)`);
  const ans = allAnswers(g);
  const done = Object.values(g.state.missions).filter(x => x.completed).length;
  const hints = Object.values(g.state.missions).reduce((a, x) => a + x.hintsUsed, 0) + ans.filter(a => a.context === 'training').reduce((a, x) => a + x.hintsUsed, 0);
  const tiles: [string, string][] = [
    [g.state.course.toUpperCase(), es() ? 'Curso seleccionado' : 'Selected course'], [`${done}/18`, t('completed')],
    [ans.length ? Math.round((ans.filter(a => a.firstCorrect).length / ans.length) * 100) + '%' : '—', t('accInitial')],
    [ans.length ? Math.round((ans.filter(a => a.firstCorrect || a.solvedAfterHelp).length / ans.length) * 100) + '%' : '—', t('accAfter')],
    [String(g.state.stats.evidencesAnalyzed), t('evidencesAnalyzed')], [String(g.state.stats.hypothesesCorrect), t('hypothesesOk')],
    [String(hints), t('hintsUsed')], [`${Math.round(g.state.stats.playTimeMs / 60000)} min`, t('time')],
    [`${done ? Math.round((done / 18) * 100) : 0}%`, t('curriculum')], [String(g.state.rewards.points), t('points')],
  ];
  m.panel.append(h('div', { class: 'stats' }, ...tiles.map(([v, k]) => h('div', { class: 'stat-tile' }, h('div', { class: 'v' }, v), h('div', { class: 'k' }, k)))), skillsBlock(g),
    h('div', { class: 'row', style: 'justify-content:flex-end;margin-top:12px' }, h('button', { class: 'btn', on: { click: () => exportReport(g) } }, '⇩ ' + t('exportReport'))));
  m.focusFirst();
  return m;
}

export function exportReport(g: Game) {
  const ans = allAnswers(g);
  const rows = SKILLS.map(s => { const a = ans.filter(x => x.skill === s); return `<tr><td>${escapeHtml(L(SKILL_NAMES[s]))}</td><td>${a.length}</td><td>${a.length ? Math.round(a.filter(x => x.firstCorrect).length / a.length * 100) : 0}%</td><td>${a.length ? Math.round(a.filter(x => x.firstCorrect || x.solvedAfterHelp).length / a.length * 100) : 0}%</td></tr>`; }).join('');
  const html = `<!doctype html><meta charset="utf-8"><title>RAZONA STEEM – Informe</title><style>body{font-family:system-ui;max-width:800px;margin:2em auto;color:#10141B}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccd;padding:6px;text-align:left}</style>
<h1>RAZONA STEEM — HISTORY PROTOCOL</h1><p>${es() ? 'Informe académico local' : 'Local academic report'} · ${new Date().toLocaleString(i18n.lang)} · ${escapeHtml(g.state.alias || 'Alias —')}</p>
<p>${t('rank')}: ${RANKS[rankIndex(g.state)][i18n.lang]} · ${t('completed')}: ${Object.values(g.state.missions).filter(x => x.completed).length} · ${t('points')}: ${g.state.rewards.points}</p>
<table><tr><th>${es() ? 'Habilidad' : 'Skill'}</th><th>n</th><th>${t('accInitial')}</th><th>${t('accAfter')}</th></tr>${rows}</table>
<h2>${es() ? 'Respuestas' : 'Answers'}</h2><table><tr><th>ID</th><th>${es() ? 'Contexto' : 'Context'}</th><th>${es() ? 'Primer intento' : 'First attempt'}</th><th>${t('hintsUsed')}</th><th>${es() ? 'Intentos' : 'Attempts'}</th></tr>${ans.map(a => `<tr><td>${a.qid}</td><td>${a.context}</td><td>${a.firstCorrect ? '✔' : '✖'}</td><td>${a.hintsUsed}</td><td>${a.attempts}</td></tr>`).join('')}</table>
<p><small>${escapeHtml(t('metricsDisclaimer'))} ${es() ? 'Generado localmente; no se envía a ningún servidor.' : 'Generated locally; not sent to any server.'}</small></p>`;
  download(`razona-steem-informe-${new Date().toISOString().slice(0, 10)}.html`, html, 'text/html');
}

// ————————————————— Configuración —————————————————
export function openSettings(g: Game) {
  const m = closeHook(g, new Modal('', t('settings')));
  head(m, t('settings').toUpperCase());
  const S = g.settings;
  const content = h('div');
  const commit = () => { saveSettings(S); g.audio.applyVolumes(); g.applyAccessibility(); };
  const tabs: [string, () => HTMLElement[]][] = [
    [t('language'), () => [field(t('language'), select([['es', 'Español'], ['en', 'English']], S.lang, v => { g.setLang(v as any); m.close(); g.setModal(openSettings(g)); }))]],
    [t('graphics'), () => [
      field(t('graphics'), select((['performance', 'balanced', 'cinematic'] as GfxProfile[]).map(p => [p, t(('gfx_' + p) as TKey) + (p === g.recommended.profile ? ' ★' : '')]), S.gfx, v => { S.gfx = v as GfxProfile; g.v.applyProfile(S.gfx); g.cache.clear(); commit(); })),
      h('p', { class: 'muted', style: 'font-size:.82em' }, `★ ${t('recommended')}: ${t(('gfx_' + g.recommended.profile) as TKey)} (${g.recommended.reason})`),
      field(t('showFps'), check(S.showFps, v => { S.showFps = v; commit(); })),
      h('p', { style: 'font-size:.85em' }, `${t('perfReal')}: ${g.perf.fps.toFixed(1)} FPS · p95 ${g.perf.p95Ms.toFixed(1)} ms · ${es() ? 'carga' : 'load'} ${Math.round(g.perf.loadMs)} ms`),
      h('button', { class: 'btn', on: { click: () => download('razona-steem-rendimiento.json', JSON.stringify(g.perf.report(), null, 2)) } }, '⇩ ' + (es() ? 'Exportar informe de rendimiento (medido)' : 'Export performance report (measured)')),
    ]],
    [t('audio'), () => (['master', 'music', 'voice', 'ambient', 'sfx'] as const).map(k => field(t(('vol_' + k) as TKey), range(S.volume[k], 0, 1, 0.05, v => { S.volume[k] = v; commit(); }))).concat([field(t('ttsVoice'), check(S.ttsVoice, v => { S.ttsVoice = v; commit(); }))])],
    [t('access'), () => [
      field(t('subtitles'), check(S.subtitles, v => { S.subtitles = v; commit(); })),
      field(t('textScale'), range(S.textScale, 0.85, 1.5, 0.05, v => { S.textScale = v; commit(); })),
      field(t('highContrast'), check(S.highContrast, v => { S.highContrast = v; commit(); })),
      field(t('reduceMotion'), check(S.reduceMotion, v => { S.reduceMotion = v; commit(); })),
      field(t('reduceFlashes'), check(S.reduceFlashes, v => { S.reduceFlashes = v; commit(); })),
      field(es() ? 'Criaturas NULL' : 'NULL creatures', select([['normal', es() ? 'Normales (persiguen y restan integridad)' : 'Normal (chase and drain integrity)'], ['passive', es() ? 'Pasivas (no atacan)' : 'Passive (do not attack)'], ['off', es() ? 'Desactivadas' : 'Off']], S.mobs, v => { S.mobs = v as any; commit(); })),
      field(t('camSensitivity'), range(S.camSensitivity, 0.2, 2, 0.1, v => { S.camSensitivity = v; commit(); })),
      field(t('invertY'), check(S.invertY, v => { S.invertY = v; commit(); })),
      h('p', { class: 'muted', style: 'font-size:.82em' }, es() ? 'Los desafíos académicos no tienen límite de tiempo y no exigen habilidades motrices: todo puede completarse con teclado, ratón o pantalla táctil.' : 'Academic challenges have no time limit and require no motor skills: everything can be completed with keyboard, mouse or touch.'),
    ]],
    [t('controls'), () => [
      ...(Object.keys(DEFAULT_KEYS) as Action[]).map(a => {
        const b = h('button', { class: 'keycap' }, keyLabel(S.keys[a]));
        b.onclick = () => { b.textContent = t('rebind'); g.input.captureNext = code => { S.keys[a] = code; b.textContent = keyLabel(code); commit(); g.hud.rebuild(); }; };
        return field(actionName(a), b);
      }),
      h('button', { class: 'btn', style: 'margin-top:10px', on: { click: () => { S.keys = { ...DEFAULT_KEYS }; commit(); g.hud.rebuild(); m.close(); g.setModal(openSettings(g)); } } }, t('resetKeys')),
      h('p', { class: 'muted', style: 'font-size:.82em' }, es() ? 'Mando: stick izq. mover · stick der. cámara · A saltar · X interactuar · Y escáner · B agacharse · Select tablero · Start pausa.' : 'Gamepad: left stick move · right stick camera · A jump · X interact · Y scanner · B crouch · Select board · Start pause.'),
    ]],
    [es() ? 'Datos' : 'Data', () => [
      h('p', { style: 'font-size:.88em' }, es() ? 'El progreso se guarda solo en este dispositivo (IndexedDB) con verificación de integridad y copia de respaldo. No se recopilan datos personales ni se usan servicios externos.' : 'Progress is saved only on this device (IndexedDB) with integrity checks and a backup copy. No personal data is collected and no external services are used.'),
      h('button', { class: 'btn danger', on: { click: () => confirm(g, t('eraseConfirm'), async () => { await g.save.erase(); location.reload(); }) } }, t('eraseSave')),
    ]],
  ];
  const tabBox = h('div', { class: 'tabs', role: 'tablist' });
  const show = (i: number) => { content.innerHTML = ''; content.append(...tabs[i][1]()); tabBox.querySelectorAll('button').forEach((b, j) => { b.classList.toggle('on', i === j); b.setAttribute('aria-selected', String(i === j)); }); };
  tabs.forEach(([n], i) => tabBox.appendChild(h('button', { role: 'tab', on: { click: () => show(i) } }, n)));
  m.panel.append(h('div', { class: 'settings-grid' }, tabBox, content));
  show(0);
  m.focusFirst();
  return m;
}
function actionName(a: Action) {
  const n: Record<Action, [string, string]> = { forward: ['Avanzar', 'Forward'], back: ['Retroceder', 'Back'], left: ['Izquierda', 'Left'], right: ['Derecha', 'Right'], run: ['Correr', 'Run'], jump: ['Saltar', 'Jump'], crouch: ['Agacharse / esquivar', 'Crouch / dodge'], interact: ['Interactuar', 'Interact'], scan: ['STEEM SCANNER', 'STEEM SCANNER'], board: ['Tablero', 'Board'], map: ['Mapa', 'Map'], files: ['Expedientes', 'Case files'], inventory: ['Inventario', 'Inventory'], pause: ['Pausa', 'Pause'], help: ['Ayuda de Lumi', 'Lumi help'] };
  return n[a][es() ? 0 : 1];
}
function field(label: string, control: HTMLElement) { const id = 'f' + Math.random().toString(36).slice(2, 8); control.id = id; return h('div', { class: 'field' }, h('label', { for: id }, label), control); }
function select(opts: [string, string][], v: string, on: (v: string) => void) { const s = h('select', null, ...opts.map(([k, l]) => h('option', { value: k, selected: k === v }, l))); s.onchange = () => on(s.value); return s; }
function check(v: boolean, on: (v: boolean) => void) { const c = h('input', { type: 'checkbox', checked: v }); c.onchange = () => on(c.checked); return c; }
function range(v: number, min: number, max: number, step: number, on: (v: number) => void) { const r = h('input', { type: 'range', min, max, step, value: String(v) }); r.oninput = () => on(parseFloat(r.value)); return r; }

// ————————————————— Pausa —————————————————
export function openPause(g: Game) {
  const m = closeHook(g, new Modal('narrow pause', t('paused')));
  head(m, t('paused'));
  const b = (l: string, fn: () => void, cls = '') => h('button', { class: `btn ${cls}`, on: { click: fn } }, l);
  m.panel.append(h('nav', null,
    b(t('resume'), () => m.close(), 'primary'),
    b(es() ? 'Diario de la investigación' : 'Investigation journal', () => { m.close(); g.setModal(openJournal(g)); }),
    b(t('training'), () => { m.close(); g.setModal(openTraining(g)); }),
    b(t('settings'), () => { m.close(); g.setModal(openSettings(g)); }),
    b(t('mainMenu'), async () => { await g.persist(); m.close(); g.showMenu(); })),
    h('button', { class: 'btn ghost', style: 'margin-top:10px;width:100%;font-size:.8em', on: { click: () => { g.player.recover(g.campus.collision); m.close(); } } }, t('unstuck')));
  m.focusFirst();
  return m;
}

// ————————————————— Inventario —————————————————
export function openInventory(g: Game) {
  const m = closeHook(g, new Modal('', t('inventoryTitle')));
  head(m, t('inventoryTitle'));
  const R = g.state.rewards;
  const ev = g.mission ? g.mission.def.evidences.filter(e => g.mission!.prog.collected.includes(e.id)) : [];
  m.panel.append(
    h('h3', { style: 'margin-top:0' }, t('devices')),
    h('div', { class: 'grid2' },
      h('div', { class: 'panel', style: 'padding:12px' }, h('strong', null, 'STEEM SCANNER v1'), h('p', { class: 'muted', style: 'font-size:.85em' }, es() ? 'Revela evidencias ocultas (radio 22 m) y resalta objetos investigables. No interpreta: tú decides qué significan.' : 'Reveals hidden evidence (22 m radius) and highlights investigable objects. It does not interpret: you decide what they mean.')),
      h('div', { class: 'panel', style: 'padding:12px' }, h('strong', null, 'Lumi'), h('p', { class: 'muted', style: 'font-size:.85em' }, es() ? 'Asistente holográfico. Ofrece preguntas orientadoras y pistas progresivas, nunca la respuesta directa.' : 'Holographic assistant. Offers guiding questions and progressive hints, never the direct answer.'))),
    h('h3', null, t('evidenceLbl')),
    ev.length ? h('div', null, ...ev.map(e => h('button', { class: 'btn', style: 'margin:0 6px 6px 0', on: { click: () => { m.close(); g.openEvidence(e.id); } } }, `${e.id} · ${L(e.title)}`))) : h('p', { class: 'muted' }, '—'),
    h('h3', null, es() ? 'Recompensas' : 'Rewards'),
    h('p', null, `${t('points')}: ${R.points} · ${t('credits')}: ${R.credits} · ${t('badges')}: ${R.badges.join(', ') || '—'} · ${es() ? 'Fragmentos' : 'Fragments'}: ${R.fragments.join(', ') || '—'} · ${es() ? 'Códigos' : 'Codes'}: ${R.codes.join(', ') || '—'}`),
    h('p', { class: 'muted', style: 'font-size:.8em' }, es() ? 'Sin publicidad, apuestas, cajas de recompensas ni microtransacciones.' : 'No ads, gambling, loot boxes or microtransactions.'));
  m.focusFirst();
  return m;
}

// ————————————————— Personalización —————————————————
export function openCustomize(g: Game) {
  const prevMode = g.mode;
  g.mode = 'custom'; g.hud.show(false); g.v.tint = 'day';
  const A = g.state.appearance;
  const panel = h('div', { class: 'panel', style: 'position:fixed;right:16px;top:16px;bottom:16px;width:min(360px,calc(100% - 32px));overflow:auto;padding:18px;z-index:20' });
  const sw = (label: string, colors: string[], key: keyof typeof A, unlockedFrom = 0) => h('div', { class: 'field' }, h('span', null, label), h('div', { class: 'swatches' }, ...colors.map((c, i) => {
    const locked = key === 'jacket' && i >= 4 && !g.state.rewards.cosmetics.includes('jacket-' + i) && i >= unlockedFrom;
    const b = h('button', { class: A[key] === i ? 'on' : '', style: `background:${c};${locked ? 'opacity:.25' : ''}`, 'aria-label': `${label} ${i + 1}${locked ? ' 🔒' : ''}`, disabled: locked });
    b.onclick = () => { A[key] = i; g.player.applyAppearance(A); panel.querySelectorAll('.swatches').forEach(() => {}); rerender(); };
    return b;
  })));
  const step = (label: string, n: number, key: keyof typeof A, names: string[]) => h('div', { class: 'field' }, h('span', null, label), h('div', { class: 'row', style: 'justify-content:flex-end' },
    h('button', { class: 'btn', 'aria-label': '◀', on: { click: () => { A[key] = (A[key] + n - 1) % n; g.player.applyAppearance(A); rerender(); } } }, '◀'),
    h('span', { class: 'mono', style: 'min-width:90px;text-align:center' }, names[A[key] % n]),
    h('button', { class: 'btn', 'aria-label': '▶', on: { click: () => { A[key] = (A[key] + 1) % n; g.player.applyAppearance(A); rerender(); } } }, '▶')));
  const rerender = () => {
    panel.innerHTML = '';
    const alias = h('input', { type: 'text', value: g.state.alias, maxlength: 20, 'aria-label': t('alias') });
    alias.oninput = () => { g.state.alias = alias.value.replace(/[<>]/g, ''); };
    panel.append(h('h2', null, t('customize').toUpperCase()),
      field(t('alias'), alias),
      sw(t('skin'), SKIN_TONES, 'skin'),
      step(t('hair'), HAIR_STYLES, 'hair', es() ? ['Corto', 'Coleta', 'Rizado', 'Rapado'] : ['Short', 'Ponytail', 'Curly', 'Buzz']),
      sw(t('hairColor'), HAIR_COLORS, 'hairColor'),
      sw(t('jacket'), JACKETS, 'jacket'),
      sw(t('accent'), ACCENTS, 'accent'),
      step(t('accessory'), ACCESSORIES, 'accessory', es() ? ['Ninguno', 'Visor AR', 'Auriculares'] : ['None', 'AR visor', 'Headphones']),
      h('p', { class: 'muted', style: 'font-size:.8em' }, es() ? 'Algunas chaquetas se desbloquean completando investigaciones.' : 'Some jackets unlock by completing investigations.'),
      h('button', { class: 'btn primary', style: 'width:100%;margin-top:10px', on: { click: done } }, t('confirm')));
  };
  const done = () => { panel.remove(); g.persist(); g.mode = prevMode === 'menu' ? 'menu' : 'play'; if (g.mode === 'play') { g.hud.show(true); g.v.cam.zoom = 1.9; } else { g.v.tint = 'sunset'; } };
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') done(); });
  rerender();
  document.getElementById('ui')!.appendChild(panel);
  (panel.querySelector('input') as HTMLElement)?.focus();
}

// ————————————————— Cómo se juega —————————————————
export function openHowTo(g: Game, onClose?: () => void) {
  const m = new Modal('howto', es() ? 'Cómo se juega' : 'How to play');
  m.onClose = () => { g.clearModal(); onClose?.(); };
  const card = (n: string, title: string, text: string, keys: string[]) => h('div', { class: 'how-card' },
    h('div', { class: 'how-n' }, n), h('div', { class: 'how-t' }, title), h('p', null, text), h('div', { class: 'how-keys' }, ...keys.map(k => h('kbd', null, k))));
  m.panel.append(
    h('div', { class: 'how-head' }, h('div', { class: 'how-eyebrow' }, es() ? 'MISIÓN 01 · EL ASENTAMIENTO DESAPARECIDO' : 'MISSION 01 · THE VANISHED SETTLEMENT'),
      h('h2', null, es() ? 'Eres un investigador. NULL alteró la historia: descubre la verdad.' : 'You are an investigator. NULL altered history: uncover the truth.')),
    h('div', { class: 'how-grid' },
      card('1', es() ? 'Ve a la anomalía' : 'Go to the anomaly', es() ? 'Sigue la flecha naranja hasta las canchas del colegio.' : 'Follow the orange arrow to the school courts.', ['W A S D', es() ? 'clic' : 'click']),
      card('2', es() ? 'Encuentra 7 pistas' : 'Find 7 clues', es() ? 'Acércate a cada objeto y examínalo. Algunas pistas están ocultas: escanea.' : 'Walk up to each object and examine it. Some clues are hidden: scan.', ['E', 'Q']),
      card('3', es() ? 'Conecta las pistas' : 'Connect the clues', es() ? 'En el tablero, une cada pista con la hipótesis que respalda o contradice.' : 'On the board, link each clue to the hypothesis it supports or contradicts.', ['Tab']),
      card('4', es() ? 'Demuestra tu razonamiento' : 'Prove your reasoning', es() ? 'Responde 5 preguntas. Si fallas, Lumi te da pistas. ¡Luego verás la historia reconstruida!' : 'Answer 5 questions. If you miss, IRIS gives hints. Then watch history rebuilt!', ['1-4'])),
    h('button', { class: 'play-btn how-go', on: { click: () => m.close() }, autofocus: true }, h('span', { class: 'play-ico' }, '▶'), h('span', null, h('b', null, es() ? '¡A JUGAR!' : "LET'S PLAY!"))));
  g.setModal(m); m.focusFirst();
  return m;
}

// ————————————————— Epílogo: lo que pasó, en orden cronológico —————————————————
export function openTimeline(g: Game, onClose?: () => void) {
  const m = new Modal('timeline', es() ? 'Lo que realmente pasó' : 'What really happened');
  m.onClose = () => { g.clearModal(); onClose?.(); };
  const steps = es() ? [
    ['Hace más tiempo', 'Recolectaban cereales silvestres', 'Las hojas de sílex con brillo muestran que cortaban tallos de gramíneas.', 'E1'],
    ['Después', 'Guardaban comida y se quedaron a vivir', 'Vasijas pesadas para almacenar y casas reconstruidas una y otra vez en el mismo lugar.', 'E2 · E3'],
    ['Más tarde', 'Los campos crecen, el bosque retrocede', 'El polen muestra más cereal y menos árboles.', 'E7'],
    ['Al final', 'Una aldea agrícola, no un imperio', 'Nueve casas de tamaño parecido: ningún palacio, ningún ejército.', 'E3'],
  ] : [
    ['Earliest', 'They gathered wild cereals', 'Glossy flint blades show they cut grass stems.', 'E1'],
    ['Then', 'They stored food and settled', 'Heavy storage jars and houses rebuilt again and again in the same spot.', 'E2 · E3'],
    ['Later', 'Fields grow, the forest shrinks', 'The pollen shows more cereal and fewer trees.', 'E7'],
    ['In the end', 'A farming village, not an empire', 'Nine houses of similar size: no palace, no army.', 'E3'],
  ];
  m.panel.append(
    h('div', { class: 'tl-eyebrow' }, es() ? 'EPÍLOGO · SITIO A' : 'EPILOGUE · SITE A'),
    h('h2', null, es() ? 'Lo que realmente pasó' : 'What really happened'),
    h('ol', { class: 'tl' }, ...steps.map(([when, title, text, ev], i) => h('li', { style: `animation-delay:${0.15 + i * 0.18}s` },
      h('div', { class: 'tl-when' }, when), h('div', { class: 'tl-title' }, title), h('p', null, text), h('span', { class: 'tl-ev' }, (es() ? 'Pistas: ' : 'Clues: ') + ev)))),
    h('div', { class: 'tl-side' },
      h('div', null, h('b', null, es() ? 'Mientras tanto, en el Sitio B: ' : 'Meanwhile, at Site B: '), es() ? 'un grupo de cazadores, pescadores y recolectores acampaba por temporadas (E4, E5).' : 'a group of hunters, fishers and gatherers camped seasonally (E4, E5).'),
      h('div', { class: 'tl-null' }, h('b', null, es() ? 'Lo que NULL inventó: ' : 'What NULL invented: '), es() ? 'un palacio, un rey y un imperio, sin ninguna evidencia (E6).' : 'a palace, a king and an empire, with no evidence at all (E6).')),
    h('p', { class: 'muted', style: 'font-size:.78em;margin:10px 0 0' }, es() ? 'Los Sitios A y B son yacimientos ficticios creados para aprender; los tipos de evidencia son reales.' : 'Sites A and B are fictional sites made for learning; the kinds of evidence are real.'),
    h('div', { class: 'row', style: 'justify-content:flex-end;margin-top:14px' }, h('button', { class: 'btn primary', autofocus: true, on: { click: () => m.close() } }, es() ? 'Ver mis resultados ▸' : 'See my results ▸')));
  g.setModal(m); m.focusFirst();
  return m;
}

// ————————————————— Diario: la historia hasta ahora —————————————————
export function openJournal(g: Game) {
  const m = closeHook(g, new Modal('narrow', es() ? 'Diario' : 'Journal'));
  head(m, es() ? 'DIARIO DE LA INVESTIGACIÓN' : 'INVESTIGATION JOURNAL', es() ? 'Misión 01 · El asentamiento desaparecido' : 'Mission 01 · The Vanished Settlement');
  const ci = g.hud.chapterIndex();
  const chapters = CHAPTERS;
  m.panel.append(
    h('ol', { class: 'journal' }, ...chapters.map((c, i) => h('li', { class: i < ci || (i === 4 && g.mission?.prog.completed) ? 'done' : i === ci ? 'now' : '' },
      h('span', { class: 'j-dot' }, i < ci ? '✓' : String(c.n)), h('div', null, h('b', null, c.title[i18n.lang]), h('p', null, c.story[i18n.lang]))))),
    h('div', { class: 'row', style: 'margin-top:12px' },
      h('button', { class: 'btn', on: { click: () => { m.close(); g.setModal(openProfile(g)); } } }, t('profile')),
      h('button', { class: 'btn', on: { click: () => { m.close(); g.setModal(openArchive(g)); } } }, t('archive')),
      h('button', { class: 'btn', on: { click: () => { m.close(); openCustomize(g); } } }, t('customize'))));
  m.focusFirst();
  return m;
}

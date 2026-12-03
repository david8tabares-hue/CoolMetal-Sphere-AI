/**
 * Prueba E2E: recorre la Investigación 01 completa usando la interfaz real.
 * Uso: npm run dev (en otra terminal)  →  npm run e2e   [URL opcional: E2E_URL]
 * Requiere Playwright con Chromium instalado.
 */
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }

const URL = process.env.E2E_URL || 'http://localhost:5173/?skipintro&lang=es&mobs=off';
const SHOTS = process.env.E2E_SHOTS || null;
const log = (...a) => console.log('[e2e]', ...a);
const fail = m => { console.error('[e2e] FAIL:', m); process.exitCode = 1; };

const b = await chromium.launch({ args: [] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
p.on('pageerror', e => errors.push(e.message));
p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const shot = async n => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${n}.png` }); };
const G = (fn, arg) => p.evaluate(fn, arg);
// Con el puntero capturado (pointer lock) el jugador avanza el diálogo con Enter, como en el juego real.
const advanceDialog = async () => {
  for (let i = 0; i < 12; i++) {
    if (await p.$('.lvlcard')) { await p.click('.lvlcard .btn.primary'); await p.waitForTimeout(250); continue; } // pantalla entre niveles
    if (!(await p.$('#dialog'))) return; await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  }
};
const level = () => G(() => document.querySelector('.ob-chap')?.textContent);
/** Hablar de verdad con un personaje (acercarse + E). */
const talk = async id => {
  await G(id => { const g = window.__game; const n = g.npcs.list.find(x => x.def.id === id); const f = g.campus.collision.nearestFree(n.pos.x + 1.2, n.pos.z + 0.4, 0.4, 3); g.player.setPosition(f.x, f.z); }, id);
  await p.waitForTimeout(200); await p.keyboard.press('KeyE'); await p.waitForTimeout(200); await advanceDialog(); await p.waitForTimeout(300); await advanceDialog();
};

try {
  await p.goto(URL);
  await p.waitForSelector('#menu', { timeout: 90000 });
  log('menú cargado');
  await shot('01-menu');
  await p.click('.play-btn'); // JUGAR
  for (let i = 0; i < 3; i++) { await p.waitForSelector('.pr-actions .btn.primary', { timeout: 10000 }); await p.click('.pr-actions .btn.primary'); await p.waitForTimeout(200); } // prólogo narrado
  await shot('02-briefing');
  await advanceDialog();
  if ((await G(() => window.__game.mission.prog.phase)) !== 2) fail('fase 2 no alcanzada tras el informe');

  // Movimiento real con teclado + colisiones
  const before = await G(() => [window.__game.player.pos.x, window.__game.player.pos.z]);
  await p.keyboard.down('KeyW'); await p.waitForTimeout(1500); await p.keyboard.up('KeyW');
  const after = await G(() => [window.__game.player.pos.x, window.__game.player.pos.z]);
  if (Math.hypot(after[0] - before[0], after[1] - before[1]) < 0.5) fail('el jugador no se desplazó'); else log('movimiento OK');

  // Viajar a la anomalía (viaje rápido real al Sector 02)
  await G(() => window.__game.fastTravel('S02'));
  await p.waitForTimeout(400);
  await advanceDialog();
  log('fase', await G(() => window.__game.mission.prog.phase));

  // Niveles en orden: cada lugar es un nivel; las pistas de niveles futuros siguen escondidas
  const collect = async id => {
    await G(id => { const g = window.__game; const e = g.mission.evidences.find(x => x.def.id === id); const pos = g.campus.collision.nearestFree(e.pos.x + 1.2, e.pos.z, 0.4, 3); g.player.setPosition(pos.x, pos.z); }, id);
    await p.waitForTimeout(250);
    await p.keyboard.press('KeyE');
    await p.waitForSelector('.modal .fragment', { timeout: 5000 });
    if (id === 'E6') {
      // marcar las 3 alteraciones (contradicción) desde la interfaz
      const n = await p.$$eval('.modal .fragment', els => els.length);
      const kinds = await G(() => window.__game.mission.def.evidences.find(e => e.id === 'E6').fragments.map(f => f.kind));
      for (let i = 0; i < n; i++) if (kinds[i] === 'manipulated') { await p.locator('.modal .fragment').nth(i).click(); await p.click('.modal .btn.danger'); }
      await shot('04-evidence-null');
    }
    await p.waitForTimeout(400); // la evidencia se guarda sola al examinarla
    await p.keyboard.press('Escape');
    await p.waitForTimeout(250);
    await advanceDialog();
  };
  const scan = async id => {
    await G(id => { const g = window.__game; const e = g.mission.evidences.find(x => x.def.id === id); g.player.setPosition(e.pos.x + 3, e.pos.z + 3); }, id);
    await p.waitForTimeout(200); await p.keyboard.press('KeyQ'); await p.waitForTimeout(1100); await advanceDialog();
  };
  /** Puerta de razonamiento al final de cada nivel: hay que acertar para avanzar. */
  const gate = async () => {
    await p.waitForTimeout(2200); await advanceDialog();
    if (!(await p.$('.challenge .opt'))) await p.keyboard.press('KeyE');
    await p.waitForSelector('.challenge .opt', { timeout: 6000 });
    const qid = (await p.textContent('.modal .panel')).match(/A01-Q\d\d/)?.[0];
    const correct = await G(id => { const q = window.__game.questions.byId(id); return q.es.options[q.answer]; }, qid);
    await p.locator('.challenge .opt:not([disabled])', { hasText: correct }).first().click();
    await p.click('.challenge .btn.primary'); await p.waitForTimeout(200);
    await p.click('.challenge .btn.primary'); await p.waitForTimeout(400);
    await advanceDialog();
  };
  const hiddenEarly = await G(() => window.__game.mission.evidences.filter(e => ['E1', 'E2', 'E4'].includes(e.def.id) && e.visible).length);
  if (hiddenEarly) fail('pistas de niveles futuros visibles en el nivel 2'); else log('pistas futuras ocultas OK');
  await talk('quishpe'); await advanceDialog(); log('nivel', await level());
  await talk('mateo');
  await collect('E3'); await collect('E6');
  const lockedLv = await level(); if (!lockedLv?.includes('NIVEL 2')) fail('se avanzó sin la puerta de razonamiento: ' + lockedLv);
  await gate(); log('nivel', await level());
  await collect('E1'); await gate(); await collect('E2'); await gate();
  await talk('valeria'); await scan('E7'); await collect('E7'); await gate();
  await talk('cevallos'); await collect('E4'); await gate();
  await scan('E5'); await collect('E5'); await gate();
  const gates = await G(() => window.__game.mission.prog.gates || []); if (gates.length !== 6) fail('puertas superadas: ' + gates); else log('puertas de razonamiento OK', gates.join(','));
  const revealed = await G(() => window.__game.mission.prog.revealed);
  if (revealed.length !== 2) fail('el escáner no reveló E5 y E7: ' + revealed); else log('escáner OK', revealed);
  await shot('03-scan');
  const ids = await G(() => window.__game.mission.def.evidences.map(e => e.id));
  const lv = await level(); log('nivel', lv);
  if (!lv?.includes('NIVEL 8')) fail('no se llegó al nivel 8: ' + lv);
  await advanceDialog();
  const prog = await G(() => window.__game.mission.prog);
  log('evidencias', prog.collected.join(','), 'fase', prog.phase);
  if (prog.collected.length !== ids.length) fail('no se recogieron todas las evidencias');

  // Tablero: conexiones con la interfaz (clic origen → clic destino → tipo)
  await p.keyboard.press('Tab');
  await p.waitForSelector('.board .node', { timeout: 5000 });
  const link = async (from, to, typeLabel) => {
    await p.locator('.board .node', { hasText: from + ' ·' }).first().click({ position: { x: 20, y: 10 } });
    await p.locator('.board .node', { hasText: to + ' ·' }).first().click({ position: { x: 20, y: 10 } });
    await p.locator('.type-picker .btn', { hasText: typeLabel }).first().click();
  };
  // primero una conexión errónea para comprobar la retroalimentación
  await link('E4', 'H1', 'Contradicción');
  const fbText = await p.textContent('.side .fb');
  if (!fbText || !fbText.includes('Lumi')) fail('sin retroalimentación ante conexión incorrecta'); else log('feedback incorrecto OK');
  await p.locator('.link-list button').first().click(); // eliminar desde la lista accesible
  await link('E1', 'H1', 'Evidencia'); await link('E3', 'H1', 'Evidencia'); await link('E4', 'H2', 'Evidencia');
  await link('E3', 'H3', 'Contradicción'); await link('P1', 'P2', 'Causa');
  await shot('05-board');
  await p.click('.side .btn.primary');
  await p.waitForTimeout(1500);
  if (!(await G(() => window.__game.mission.prog.boardSolved))) fail('tablero no resuelto: ' + (await p.textContent('.side')) + JSON.stringify(await G(() => [window.__game.mission.prog.links, window.__game.mission.prog.flagged]))); else log('tablero OK');
  await advanceDialog();
  await gate();

  // Desafío: responder (primero una respuesta incorrecta para probar la ayuda)
  await p.waitForSelector('.challenge .opt', { timeout: 15000 });
  let first = true, guard = 0;
  while ((await p.$('.challenge .opt')) && guard++ < 20) {
    const qid = (await p.textContent('.modal .panel')).match(/A01-Q\d\d/)?.[0];
    const correct = await G(id => { const q = window.__game.questions.byId(id); return q.es.options[q.answer]; }, qid);
    const opts = p.locator('.challenge .opt:not([disabled])');
    const n = await opts.count();
    if (first) {
      for (let i = 0; i < n; i++) if (!(await opts.nth(i).textContent()).includes(correct)) { await opts.nth(i).click(); break; }
      await p.click('.challenge .btn.primary'); first = false;
      await shot('06-challenge-wrong');
    }
    await p.locator('.challenge .opt:not([disabled])', { hasText: correct }).click();
    await p.click('.challenge .btn.primary');
    await p.waitForTimeout(150);
    await p.click('.challenge .btn.primary'); // siguiente
    await p.waitForTimeout(200);
  }
  await p.waitForTimeout(600);
  const answers = await G(() => window.__game.mission.prog.answers);
  log('respuestas', answers.length, 'primer intento correctas', answers.filter(a => a.firstCorrect).length, 'equivalentes', answers.length - 5);
  await shot('07-reconstruction');
  await advanceDialog();
  await advanceDialog();
  const fin = await G(() => ({ phase: window.__game.mission.prog.phase, rec: window.__game.mission.prog.reconstruction, done: window.__game.mission.prog.completed }));
  log('final', JSON.stringify(fin));
  if (!fin.done) {
    // reconstrucción parcial → ronda de preguntas equivalentes
    while ((await p.$('.challenge .opt')) && guard++ < 40) {
      const qid = (await p.textContent('.modal .panel')).match(/A01-Q\d\d/)?.[0];
      const correct = await G(id => { const q = window.__game.questions.byId(id); return q.es.options[q.answer]; }, qid);
      await p.locator('.challenge .opt:not([disabled])', { hasText: correct }).click();
      await p.click('.challenge .btn.primary'); await p.waitForTimeout(100); await p.click('.challenge .btn.primary'); await p.waitForTimeout(150);
    }
    await advanceDialog(); await advanceDialog();
  }
  const fin2 = await G(() => ({ phase: window.__game.mission.prog.phase, rec: window.__game.mission.prog.reconstruction, done: window.__game.mission.prog.completed }));
  if (!fin2.done || fin2.rec !== 'full') fail('misión no completada: ' + JSON.stringify(fin2)); else log('misión completada OK');
  await p.waitForTimeout(500);
  await shot('08-results');

  // Guardado: recargar y verificar persistencia
  await G(() => window.__game.persist());
  await p.reload();
  await p.waitForSelector('#menu', { timeout: 90000 });
  const persisted = await G(() => ({ done: window.__game.state.missions.A01?.completed, pts: window.__game.state.rewards.points }));
  if (!persisted.done) fail('el progreso no persistió'); else log('guardado OK', JSON.stringify(persisted));

  // Mapa y perfil
  await p.click('.play-btn'); await p.waitForTimeout(800);
  await advanceDialog();
  await p.keyboard.press('KeyM'); await p.waitForTimeout(800); await shot('09-map');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const perf = await G(() => window.__game.perf.report());
  log('rendimiento (entorno de prueba, GPU por software):', JSON.stringify({ load: perf.loadMs, avgFps: perf.avgFps, p95: perf.avgP95FrameMs, n: perf.samples }));
} catch (e) { fail((e.message || '').split('\n')[0]); console.error('[e2e] modales abiertos:', await p.$$eval('.modal h2', els => els.map(x => x.textContent)).catch(() => '?')); await shot('99-fail'); }
if (errors.length) { console.error('[e2e] errores de consola:\n' + errors.slice(0, 15).join('\n')); process.exitCode = 1; }
await b.close();
log(process.exitCode ? 'RESULTADO: FALLÓ' : 'RESULTADO: OK');

/**
 * Game Engine — bucle principal, estados y orquestación de todos los sistemas (versión 2D caricatura).
 */
import { View, recommendProfile } from '../render/View';
import { T, INK } from '../render/Toon';
import { Input } from './Input';
import { Campus2D, type Entity, type Interactable } from '../world/Campus2D';
import { SECTORS, SPAWN_PX, TREES, toWorld, type SectorId } from '../world/CampusLayout';
import { Ambient } from '../world/Ambient';
import { Npcs } from '../world/Npcs';
import { Lumi } from '../world/Lumi';
import { Mobs, PULSE_R, ZAP_R } from '../world/Mobs';
import { DrawCache } from '../render/Cache';
import { drawLights, type Light } from '../render/Glow';
import { Player2D } from '../player/Player2D';
import { drawIris } from '../world/Sprites';
import { AudioSystem } from '../systems/Audio';
import { PerfMonitor } from '../systems/Perf';
import { SaveSystem } from '../systems/Save';
import { loadSettings, saveSettings, type Settings } from '../systems/Settings';
import { i18n, t, L } from '../systems/I18n';
import { QuestionEngine } from '../systems/QuestionEngine';
import { newGameState, newMissionProgress, type GameState, type MissionProgress } from '../systems/GameState';
import { MissionRuntime } from '../systems/MissionRuntime';
import type { Lang, Loc, MissionDef } from '../systems/types';
import { Hud, CHAPTERS } from '../ui/Hud';
import { CLUE_LEVEL, LEVELS, currentTask, levelIndex, levelScene, taskTarget } from '../systems/Levels';
import { openLevelCard } from '../ui/LevelCard';
import { openEvidencePanel } from '../ui/EvidencePanel';
import { openBoard } from '../ui/Board';
import { runChallenge } from '../ui/Challenge';
import * as Screens from '../ui/Screens';
import { MapView } from '../ui/MapView';
import { Intro } from '../cinematic/Intro';
import { Showcase } from '../ui/Showcase';
import { Prologue } from '../cinematic/Prologue';
import type { Modal } from '../ui/dom';

export type GameMode = 'loading' | 'intro' | 'menu' | 'play' | 'map' | 'custom' | 'story';
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

export class Game {
  settings: Settings = loadSettings();
  v!: View;
  input!: Input;
  campus!: Campus2D;
  ambient!: Ambient;
  cache = new DrawCache();
  private staticSet = new WeakSet<Entity>();
  player!: Player2D;
  iris = { x: 0, z: 0, h: 2.4 };
  audio!: AudioSystem;
  perf = new PerfMonitor();
  save = new SaveSystem();
  questions = new QuestionEngine();
  state: GameState = newGameState();
  catalog: any;
  missionDefs = new Map<string, MissionDef>();
  mission: MissionRuntime | null = null;
  hud!: Hud;
  mapView!: MapView;
  showcase: Showcase | null = null;
  mode: GameMode = 'loading';
  intro: Intro | null = null;
  prologue: Prologue | null = null;
  modal: Modal | null = null;
  menuEl: HTMLElement | null = null;
  private last = performance.now();
  elapsed = 0;
  nearest: Interactable | null = null;
  irisTalking = 0;
  private menuCamT = 0;
  private autosaveT = 0;
  private seenQuestions = new Set<string>();
  userZoom = 1.9;
  private moveTime = 0;
  private saveWarnT = -999;
  mobs!: Mobs;
  npcs!: Npcs;
  lumi = new Lumi();
  private pendingCheer = 0;
  private lumiIdleT = 0;
  private lastCi = -1;
  private npcPointed = new Set<string>();
  private scanQueued = false;
  private idleT = 0;
  integrity = 100;
  private invuln = 0;
  private lastHit = -99;
  private scanCd = 0;
  private noticeT = 0;
  private camFocus: { x: number; z: number; zoom: number; until: number } | null = null;
  private clickMark: { x: number; z: number; t: number } | null = null;
  recommended = { profile: 'balanced' as Settings['gfx'], reason: '' };
  version = '0.13.0';

  async boot(onProgress: (p: number, msg: string) => void) {
    const t0 = performance.now();
    i18n.lang = this.settings.lang;
    this.applyAccessibility();
    const canvas = document.getElementById('game') as HTMLCanvasElement;
    onProgress(0.1, 'Canvas 2D');
    this.v = new View(canvas, this.settings.gfx);
    this.recommended = recommendProfile();
    onProgress(0.25, 'Campus');
    this.campus = new Campus2D();
    for (const e of this.campus.entities) if (!e.dynamic) this.staticSet.add(e);
    this.mobs = new Mobs(this.campus.collision);
    this.mobs.onHit = (dmg, from) => this.hurt(dmg, from);
    this.mobs.onKill = (m, msg) => {
      const pts = m.kind === 'brute' ? 30 : 10;
      this.state.rewards.points += pts;
      this.ambient.sparks(m.x, m.z, 1.4, '#ff2d55', 18); this.ambient.sparks(m.x, m.z, 1.4, '#00E5FF', 14);
      this.ambient.floatText(m.x, m.z, 0.5, `+${pts} · ${L(msg)}`, '#7ff3ff');
      this.audio.reveal();
      this.ambient.burst(m.x, m.z, 1.2, '#ffffff', m.kind === 'brute' ? 2.2 : 1.4);
      this.ambient.ring(m.x, m.z, '#ff2d55', m.kind === 'brute' ? 3 : 2, 0.45);
      if (m.kind === 'brute') this.player.play('cheer', 1.3);
      this.lumi.setMood('happy', 1);
    };
    this.mobs.onDamage = m => {
      this.ambient.sparks(m.x, m.z, 1.4, '#00E5FF', 12); this.ambient.burst(m.x, m.z, 1.4, '#7ff3ff', 1.6);
      this.ambient.floatText(m.x, m.z, 1.2, i18n.lang === 'es' ? `¡Impacto! ${m.hp} más` : `Hit! ${m.hp} more`, '#7ff3ff');
      this.audio.click();
    };
    this.mobs.onNotice = () => { if (this.elapsed - this.noticeT > 4) { this.noticeT = this.elapsed; this.audio.glitch(); this.lumi.setMood('alert', 1.5); this.lumi.sayOnce(i18n.lang === 'es' ? '¡Cuidado, una criatura NULL! Pulsa Q.' : 'Careful, a NULL creature! Press Q.'); } };
    this.ambient = new Ambient(TREES.map(([x, y]) => toWorld(x, y)), () => this.v.P.details || this.v.profile === 'performance');
    this.input = new Input(canvas, this.settings);
    this.audio = new AudioSystem(this.settings);
    onProgress(0.45, 'Data');
    await this.save.init();
    await this.questions.loadAll();
    this.catalog = await (await fetch('./data/missions/catalog.json')).json();
    const a01: MissionDef = await (await fetch('./data/missions/A01.json')).json();
    this.missionDefs.set(a01.id, a01);
    onProgress(0.7, 'Save');
    const loaded = await this.save.load();
    if (loaded.state) { this.state = loaded.state; if (loaded.recovered) setTimeout(() => this.toast(t('recovered'), 'warn'), 1500); }
    this.state.lang = this.settings.lang;
    onProgress(0.8, 'Player');
    this.player = new Player2D(this.state.appearance);
    this.player.onFootstep = run => { this.audio.footstep(run); if (run || !this.player.grounded) this.ambient.dust(this.player.pos.x, this.player.pos.z + 0.1, run ? 3 : 6); };
    this.player.onRecover = () => this.toast(i18n.lang === 'es' ? 'Posición recuperada' : 'Position recovered');
    const sp = toWorld(SPAWN_PX.x, SPAWN_PX.y);
    this.player.setPosition(sp.x, sp.z, Math.PI);
    this.iris = { x: sp.x - 1, z: sp.z - 0.5, h: 2.4 };
    this.v.cam.x = sp.x; this.v.cam.z = sp.z;
    this.hud = new Hud(this);
    {
      const term = (k: string) => this.campus.interactables.find(i => i.kind === k)!.pos;
      const an = toWorld(...a01.anomaly.px), ops = term('ops'), arch = term('archive'), trn = term('training');
      this.npcs = new Npcs(this.campus.collision, {
        quishpe: { x: ops.x + 2.4, z: ops.z - 0.6 },
        cevallos: { x: arch.x - 2.6, z: arch.z + 0.6 },
        valeria: { x: trn.x - 2.6, z: trn.z + 3 },
        mateo: { x: an.x - 7, z: an.z + 9 },
        luis: { x: sp.x + 5, z: sp.z + 4 },
      });
    }
    this.mapView = new MapView(this);
    this.campus.setNullUnlocked(this.state.rewards.codes.length >= 3);
    this.bindGlobalKeys();
    onProgress(1, 'OK');
    this.perf.loadMs = performance.now() - t0;
    const loop = () => { this.frame(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  // ——————————————————— Ciclo principal ———————————————————
  frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.elapsed += dt;
    this.perf.tick();
    this.input.update();
    if (this.mission) { this.mission.reduceFlashes = this.settings.reduceFlashes; this.mission.update(dt); }
    switch (this.mode) {
      case 'intro': this.intro?.update(dt); break;
      case 'menu': this.updateMenuCamera(dt); break;
      case 'play': this.updatePlay(dt); break;
      case 'map': this.mapView.update(dt); break;
      case 'custom': this.updateCustomCamera(dt); break;
      case 'story': this.prologue?.update(dt); break;
    }
    if (this.mode !== 'loading') { this.ambient.update(dt, this.player.pos); this.npcs?.update(dt, this.player.pos); }
    this.updateIris(dt);
    this.v.shake = Math.max(0, this.v.shake - dt);
    this.render();
    this.perf.sample({ calls: this.v.drawn, triangles: 0 }, this.v.profile, this.v.scale);
    this.hud.updatePerf(this.perf, this.v);
    this.showcase?.update(dt);
  }

  /** Dibuja el mundo 2D: suelo → efectos de suelo → entidades ordenadas por profundidad → etiquetas. */
  render() {
    const v = this.v, ctx = v.ctx, tt = this.elapsed;
    T.px = 1 / v.ppm; T.t = tt;
    v.clear('#6cc04c');
    this.cache.updateScale(v, tt);
    v.worldTransform();
    this.cache.drawGround(ctx, v, (g, fake) => this.campus.drawGround(g, fake, 0));
    this.campus.drawGroundFx(ctx, tt);
    this.mission?.drawGroundFx(ctx);
    if (this.mode === 'play') this.drawCombatFx(ctx, tt);
    if (this.clickMark && tt - this.clickMark.t < 0.6) {
      const a = 1 - (tt - this.clickMark.t) / 0.6;
      ctx.strokeStyle = `rgba(0,229,255,${a})`; ctx.lineWidth = 3 * T.px; ctx.beginPath(); ctx.ellipse(this.clickMark.x, this.clickMark.z, 0.6 + (1 - a), 0.45 + (1 - a) * 0.7, 0, 0, Math.PI * 2); ctx.stroke();
    }
    const vis = v.visible(10);
    const ents: Entity[] = [];
    const pushVis = (list: Entity[]) => { for (const e of list) if (e.x + e.r > vis.x0 && e.x - e.r < vis.x1 && e.z + e.r > vis.z0 && e.z - e.r < vis.z1) ents.push(e); };
    pushVis(this.campus.entities);
    pushVis(this.ambient.entities());
    if (this.npcs) pushVis(this.npcs.entities(this.hud.chapterIndex()));
    if (this.mode === 'play' || this.mode === 'map') pushVis(this.mobs.entities());
    if (this.mission) pushVis(this.mission.allEntities());
    if (this.intro) pushVis(this.intro.entities());
    const showPlayer = this.mode !== 'menu';
    if (showPlayer) ents.push({ x: this.player.pos.x, z: this.player.pos.z + 0.01, r: 2, draw: (c, t2) => this.player.draw(c, t2, 1.55) });
    if (showPlayer && this.mode !== 'map') ents.push({ x: this.iris.x, z: this.iris.z, r: 2, draw: (c, t2) => drawIris(c, this.iris.x, this.iris.z - this.iris.h * 0.62, t2, this.irisTalking > 0 || !!this.lumi.bubble, Math.sign(this.player.pos.x - this.iris.x), this.lumi.mood, this.lumi.leading || this.lumi.mood === 'point' ? this.lumi.pointAng : null) });
    ents.sort((a, b) => a.z - b.z);
    const pp = this.player.pos;
    for (const e of ents) {
      if (e.tree) {
        const tr = e.tree, sk = this.settings.reduceMotion ? 0 : Math.sin(tt * 0.9 + tr.phase) * 0.03;
        const behind = this.mode !== 'menu' && Math.abs(pp.x - e.x) < tr.R * 1.1 && pp.z < e.z && pp.z > tr.cz - tr.R * 1.2;
        ctx.save(); if (behind) ctx.globalAlpha = 0.4; ctx.transform(1, 0, sk, 1, -sk * e.z, 0); this.cache.drawEntity(ctx, e, v); ctx.restore();
      } else if (this.staticSet.has(e)) this.cache.drawEntity(ctx, e, v);
      else e.draw(ctx, tt, v);
    }
    v.drawn = ents.length;
    this.ambient.drawParticles(ctx);
    if (this.mode === 'play') this.lumi.drawTrail(ctx);
    // capa de luz (resplandores aditivos)
    const lights: Light[] = this.campus.lights.slice();
    if (this.mode !== 'menu') lights.push({ x: this.iris.x, z: this.iris.z, h: this.iris.h, color: '#00E5FF', r: 2.6, pulse: 1, a: 0.7 });
    const ms = this.mission;
    if (ms) {
      if (ms.prog.reconstruction !== 'full') lights.push({ x: ms.anomalyPos.x, z: ms.anomalyPos.z, h: 1.5, color: '#ff2d55', r: 4.5, pulse: 1.5, a: 0.5 });
      for (const e of ms.evidences) if (e.visible && !ms.prog.collected.includes(e.def.id)) lights.push({ x: e.pos.x, z: e.pos.z, h: 0.8, color: e.def.manipulated ? '#ff2d55' : '#F2A33A', r: 2.4, pulse: 1.2, a: 0.6 });
      if (ms.recon.active) { const c = ms.recon.center; lights.push({ x: c.x, z: c.z + 12, h: 0.6, color: '#FF8A34', r: 5, pulse: 2, a: 0.6 }); }
    }
    if (this.mode === 'play') for (const m of this.mobs.list) lights.push({ x: m.x, z: m.z, h: m.kind === 'brute' ? 2 : 1.4, color: '#ff2d55', r: m.kind === 'brute' ? 3.6 : 2.2, pulse: 2, a: 0.65 });
    if (this.player.action === 'scan') lights.push({ x: this.player.pos.x, z: this.player.pos.z, h: 1.4, color: '#00E5FF', r: 4, a: 0.8 });
    if (v.profile !== 'performance') drawLights(ctx, v, lights, tt, 1);
    this.drawSceneMask(ctx);
    if (this.mode === 'map') this.mapView.drawWorld(ctx);
    // etiqueta de la reconstrucción (pantalla)
    v.screenTransform();
    this.ambient.drawOverlay(ctx, v, tt);
    if (this.mode === 'play' && !this.modal) { this.drawWaypoint(ctx); this.lumi.drawBubble(ctx, v); }
    const rc = this.mission?.recon;
    if (rc?.active && this.mode !== 'map') {
      const p = rc.labelPos(), s = v.toScreen(p.x, p.z, 4);
      if (s.x > -200 && s.x < v.W + 200 && s.y > -60 && s.y < v.H + 60) {
        ctx.font = '700 14px "Fredoka", system-ui, sans-serif';
        const lines = wrap(ctx, rc.disclaimer, 380);
        const w = 400, h = lines.length * 18 + 18;
        ctx.fillStyle = 'rgba(255,250,240,0.95)'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(s.x - w / 2, s.y - h / 2, w, h, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = rc.quality === 'full' ? '#a15c00' : '#c2410c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        lines.forEach((l, i) => ctx.fillText(l, s.x, s.y - h / 2 + 18 + i * 18));
      }
    }
    if (this.mode === 'menu') { /* el logotipo lo pinta el DOM */ }
    if (this.mode === 'play' && this.nearest && !this.modal) {
      const s = v.toScreen(this.nearest.pos.x, this.nearest.pos.z, this.nearest.kind === 'evidence' ? 4.4 : 5.4);
      const label = L(this.nearest.label);
      ctx.font = '600 14px "Inter", system-ui, sans-serif';
      const w = ctx.measureText(label).width + 46, y = s.y - 14 + Math.sin(tt * 3) * 2;
      ctx.fillStyle = 'rgba(12,16,28,0.88)'; ctx.beginPath(); ctx.roundRect(s.x - w / 2, y - 15, w, 30, 15); ctx.fill();
      ctx.strokeStyle = 'rgba(0,229,255,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#00E5FF'; ctx.beginPath(); ctx.roundRect(s.x - w / 2 + 6, y - 10, 22, 20, 5); ctx.fill();
      ctx.fillStyle = '#0b1020'; ctx.font = '700 13px "Inter", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('E', s.x - w / 2 + 17, y + 1);
      ctx.fillStyle = '#F0F6FF'; ctx.font = '600 14px "Inter", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(label, s.x - w / 2 + 36, y + 1);
    }
    v.overlay();
  }

  /** Modo historia por niveles (no en el modo concurso). */
  get levelsOn() { return !!this.mission && !this.showcase; }
  private lastLevel = -1;
  /** Escena activa: solo se ve y se recorre el lugar del nivel actual. */
  scene: { x: number; z: number; r: number; li: number } | null = null;
  enterScene(li: number, teleport = true) {
    const sc = levelScene(this, li); if (!sc) { this.scene = null; return; }
    this.scene = { ...sc, li };
    const p = this.player.pos;
    if (teleport || Math.hypot(p.x - sc.x, p.z - sc.z) > sc.r - 1) {
      const e = this.campus.collision.nearestFree(sc.x, sc.z + sc.r * 0.6, 0.5, 12) ?? this.campus.collision.nearestFree(sc.x, sc.z, 0.5, 20) ?? sc;
      this.fadeIn();
      this.player.setPosition(e.x, e.z, Math.PI);
      this.v.cam.x = e.x; this.v.cam.z = e.z;
      this.lumi.x = e.x - 1; this.lumi.z = e.z - 0.5;
      this.ambient.ring(e.x, e.z, '#00E5FF'); this.ambient.sparks(e.x, e.z, 1, '#00E5FF', 16);
    }
  }
  /** Mantiene al jugador dentro de la escena del nivel. */
  private confineToScene() {
    const sc = this.scene; if (!sc || !this.levelsOn) return;
    const p = this.player.pos, dx = p.x - sc.x, dz = p.z - sc.z, d = Math.hypot(dx, dz), lim = sc.r - 1.2;
    if (d > lim) {
      const k = lim / d, nx = sc.x + dx * k, nz = sc.z + dz * k;
      const q = this.campus.collision.resolve(nx, nz, 0.4); this.player.setPosition(q.x, q.z, this.player.facing);
      if (this.elapsed - this.edgeT > 4) { this.edgeT = this.elapsed; this.lumi.say(i18n.lang === 'es' ? 'Ese es el borde de esta escena. Termina las tareas del nivel para pasar al siguiente lugar.' : 'That is the edge of this scene. Finish this level’s tasks to move on to the next place.', 3); }
    }
  }
  private edgeT = -10;
  private gateAsked = new Set<string>();
  private gateWait = 0;
  /** Puerta de razonamiento del nivel: pregunta del banco que hay que acertar para avanzar. */
  openGate() {
    const m = this.mission; if (!m || !this.levelsOn) return false;
    const ct = currentTask(this); const tk = ct?.task; if (!tk || tk.kind !== 'quiz') return false;
    const prog = m.prog, es = i18n.lang === 'es';
    this.gateAsked.add(tk.ref!);
    for (const a of prog.gateAnswers ?? []) this.seenQuestions.add(a.qid);
    const forced = tk.qid && !this.seenQuestions.has(tk.qid) ? [tk.qid] : undefined;
    this.player.play('look', 1.2); this.lumi.setMood('show', 1.5);
    this.setModal(runChallenge(this.questions, {
      title: es ? `Puerta de razonamiento · Nivel ${ct!.level.n}` : `Reasoning gate · Level ${ct!.level.n}`,
      pool: this.questions.bank(m.def.challenge.bank), count: 1,
      skills: this.state.skills, helped: this.state.helpedSkills, seen: this.seenQuestions, context: 'mission', forced,
      onAnswer: rec => { (prog.gateAnswers ??= []).push(rec); this.state.rewards.points += rec.firstCorrect ? 30 : 5; this.persist(); },
      onHint: () => { prog.hintsUsed++; this.audio.click(); },
      onFeedbackSound: ok => (ok ? this.audio.success() : this.audio.error()),
      onDone: recs => {
        this.clearModal();
        if (recs.some(r => r.firstCorrect)) {
          (prog.gates ??= []).push(tk.ref!); this.persist();
          this.player.play('cheer', 1.2); this.lumi.setMood('happy', 1.6); this.ambient.confetti(this.player.pos.x, this.player.pos.z, 3, 40);
          this.lumi.say(es ? '¡Razonaste muy bien! La puerta se abre: ¡al siguiente nivel!' : 'Great reasoning! The gate opens: on to the next level!', 3);
        } else {
          this.lumi.setMood('sad', 1.5);
          this.say(recs.length
            ? [es ? 'Casi. Para pasar de nivel tienes que acertar A LA PRIMERA.' : 'Almost. To move on you must get it right on the FIRST try.',
               es ? 'Vuelve a leer la evidencia: ¿qué permite afirmar y qué NO? Cuando estés listo, pulsa E (o «Usar») y te pondré otra pregunta parecida.' : 'Re-read the evidence: what does it allow you to claim, and what NOT? When ready, press E (or «Use») and I will give you a similar question.']
            : [es ? 'La puerta sigue cerrada. Pulsa E (o «Usar») cuando quieras responder.' : 'The gate is still closed. Press E (or «Use») when you want to answer.']);
        }
      },
    }));
    return true;
  }
  /** Oscurece todo lo que está fuera de la escena del nivel. */
  private drawSceneMask(ctx: CanvasRenderingContext2D) {
    const sc = this.scene; if (!sc || !this.levelsOn || this.mode !== 'play') return;
    const vis = this.v.visible(40);
    ctx.save();
    ctx.beginPath(); ctx.rect(vis.x0, vis.z0, vis.x1 - vis.x0, vis.z1 - vis.z0); ctx.arc(sc.x, sc.z, sc.r, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(10,14,30,0.86)'; ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(0,229,255,0.85)'; ctx.lineWidth = 4 * T.px; ctx.setLineDash([1.2, 0.8]); ctx.lineDashOffset = -this.elapsed;
    ctx.beginPath(); ctx.arc(sc.x, sc.z, sc.r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }
  /** Detecta el paso de nivel: actualiza qué pistas se ven y muestra la pantalla entre niveles. */
  private levelTick(blocked: boolean) {
    const m = this.mission; if (!m || !this.levelsOn) return;
    const li = levelIndex(this);
    if (li !== this.lastLevel) { this.lastLevel = li; m.syncVisibility(); }
    if (li >= LEVELS.length) this.scene = null;
    else if ((m.prog.levelShown ?? -1) >= li && this.scene?.li !== li && !blocked) this.enterScene(li, false); // partida reanudada
    if (li >= LEVELS.length || blocked || this.mode !== 'play' || document.getElementById('dialog')) return;
    const ctq = currentTask(this)?.task;
    if (ctq?.kind === 'quiz' && !this.gateAsked.has(ctq.ref!)) {
      if ((this.gateWait += 1 / 60) > 1.6) { this.gateWait = 0; const es = i18n.lang === 'es'; this.say([es ? '¡Tareas del lugar completas! Antes de pasar, la PUERTA DE RAZONAMIENTO: responde bien una pregunta usando la evidencia.' : 'Place tasks complete! Before moving on, the REASONING GATE: answer a question correctly using the evidence.'], () => this.openGate()); this.gateAsked.add(ctq.ref!); }
      return;
    }
    const shown = m.prog.levelShown ?? -1;
    if (li > shown) {
      m.prog.levelShown = li; this.persist();
      if (li > 0) { this.player.play('cheer', 1.2); this.lumi.setMood('trick', 2); this.ambient.confetti(this.player.pos.x, this.player.pos.z, 4, 50); }
      this.setModal(openLevelCard(this, li, li > 0 && shown >= 0, () => {
        this.clearModal();
        this.enterScene(li, li > 0);
        if (li === 0) setTimeout(() => this.lumiIntro(), 500);
        else if (LEVELS[li].tasks[0].kind === 'challenge' && m.prog.phase === 7 && !m.prog.completed) this.startChallenge();
        else { const tg = this.objectiveTarget(); if (tg) { this.lumi.setMood('point', 2); this.lumi.lookAt(tg, 3); } }
      }));
    }
  }

  private updatePlay(dt: number) {
    const blocked = !!this.modal;
    const look = this.input.consumeLook();
    if (!blocked && look.wheel) this.userZoom = Math.max(0.9, Math.min(2.8, this.userZoom * (1 - look.wheel * 0.1)));
    const click = this.input.consumeClick();
    const ls = this.v.toScreen(this.lumi.x, this.lumi.z, this.lumi.h);
    if (click && !blocked && Math.hypot(click.x - ls.x, click.y - ls.y) < 38) { if (this.lumi.poke()) this.lumiGiggle(); else this.lumiMenu(); } // tocar a Lumi = hablar con ella
    else if (click && !blocked) {
      const w = this.v.toWorld(click.x, click.y);
      const hit = this.findInteractableAt(w.x, w.z);
      this.player.target = hit ? { x: hit.pos.x + (this.player.pos.x > hit.pos.x ? 1.2 : -1.2), z: hit.pos.z + 0.8 } : w;
      this.clickMark = { x: w.x, z: w.z, t: this.elapsed };
    }
    const mv = { x: this.input.moveX, z: -this.input.moveY };
    const run = this.input.held('run');
    const jump = !blocked && this.input.pressed('jump');
    const crouchTap = !blocked && this.input.pressed('crouch');
    this.player.update(dt, mv, run, jump, this.input.held('crouch'), crouchTap, this.campus.collision, blocked);
    this.confineToScene();
    if (jump) { this.audio.jump(); this.ambient.dust(this.player.pos.x, this.player.pos.z + 0.1, 5); if (this.lumi.mood === 'idle') this.lumi.setMood('happy', 0.5); }
    this.followCamera(dt);
    this.state.stats.playTimeMs += dt * 1000;
    if (this.mission && !this.mission.prog.completed) this.mission.prog.timeMs += dt * 1000;

    this.nearest = this.findInteractable();
    if (!blocked) {
      if (this.input.pressed('interact')) { const quiz = this.levelsOn && currentTask(this)?.task?.kind === 'quiz'; if (quiz && (!this.nearest || this.nearest.kind !== 'npc')) this.openGate(); else if (this.nearest) this.interact(this.nearest); }
      if (this.input.pressed('scan')) this.useScanner();
      if (this.input.pressed('board')) this.openBoard();
      if (this.input.pressed('map')) this.openMap();
      if (this.input.pressed('files')) this.openCourses();
      if (this.input.pressed('inventory')) this.openInventory();
      if (this.input.pressed('pause')) this.openPause();
      if (this.input.pressed('help')) this.lumiMenu();
      this.lumiWatchNpcs();
    } else this.input.clearPressed();
    if (!this.hud.moved && Math.hypot(this.player.vel.x, this.player.vel.z) > 1) this.moveTime += dt;
    if (this.moveTime > 0.8) this.hud.moved = true;
    this.updateMobs(dt, blocked);
    // celebración al cerrar el panel de una pista recién guardada
    if (this.pendingCheer && !blocked) {
      const n = this.pendingCheer, total = this.mission?.def.evidences.length ?? 7, es = i18n.lang === 'es'; this.pendingCheer = 0;
      const p = this.player.pos;
      this.player.play('cheer', 1.1); this.lumi.setMood('happy', 1.6);
      this.ambient.confetti(p.x, p.z, 3, n === total ? 60 : 22);
      this.lumi.say(n === total ? (es ? '¡LAS 7 PISTAS! ¡Eres increíble! Ahora a pensar…' : 'ALL 7 CLUES! You are amazing! Now let’s think…') : (es ? [`¡${n} de ${total}! ¡Vamos por la siguiente!`, `¡Bien visto! Llevas ${n} de ${total}.`, `¡Otra más! ${n}/${total}.`][n % 3] : [`${n} of ${total}! On to the next one!`, `Well spotted! ${n} of ${total}.`, `Another one! ${n}/${total}.`][n % 3]), 2.6);
    }
    // cambio de capítulo: Lumi lo celebra
    const ciNow = this.mission ? this.hud.chapterIndex() : -1;
    if (ciNow !== this.lastCi) { if (this.lastCi >= 0 && ciNow > this.lastCi && !blocked) { this.lumi.setMood('trick', 2); this.ambient.confetti(this.player.pos.x, this.player.pos.z, 4, 40); } this.lastCi = ciNow; }
    // si el jugador se queda quieto mucho rato, Lumi hace algo para llamar la atención
    if (this.player.speed < 0.1 && !blocked && !document.getElementById('dialog')) {
      this.lumiIdleT += dt;
      if (this.lumiIdleT > 14) {
        this.lumiIdleT = 0; const es = i18n.lang === 'es';
        const r = Math.random();
        if (r < 0.4) { this.lumi.setMood('trick', 2.2); this.lumi.say(es ? '¿Seguimos? Pulsa H si quieres que te ayude.' : 'Shall we go on? Press H if you want help.'); }
        else if (r < 0.7) this.lumiShow();
        else { this.lumi.setMood('hello', 1.5); this.lumi.say(es ? '¡Psst! Tócame o pulsa H para hablar conmigo.' : 'Psst! Tap me or press H to talk to me.'); }
      }
    } else this.lumiIdleT = 0;
    // variedad en reposo: mira su escáner de vez en cuando
    if (this.player.speed < 0.1 && this.player.action === 'none' && !blocked) { this.idleT += dt; if (this.idleT > 7) { this.idleT = 0; const r = Math.random(); this.player.play(r < 0.45 ? 'look' : r < 0.8 ? 'stretch' : 'wave', r < 0.45 ? 1.6 : 1.4); } } else this.idleT = 0;
    this.missionTick();
    this.levelTick(blocked);
    this.hud.update(dt);
    this.hud.updateHint();
    this.autosaveT += dt;
    if (this.autosaveT > 45) { this.autosaveT = 0; this.persist(); }
  }

  // ——————————————————— Criaturas NULL ———————————————————
  private updateMobs(dt: number, blocked: boolean) {
    this.invuln = Math.max(0, this.invuln - dt); this.scanCd = Math.max(0, this.scanCd - dt);
    if (this.scanQueued && this.scanCd <= 0 && !blocked) { this.scanQueued = false; this.useScanner(); }
    const m = this.mission, p = m?.prog;
    this.mobs.mode = this.settings.mobs;
    this.mobs.active = !!(m && p && !p.completed && !p.boardSolved && p.phase >= 2);
    this.mobs.home = m ? (p && p.phase === 4 ? this.nextClue()?.e.pos ?? m.anomalyPos : m.anomalyPos) : null; // las criaturas rondan la pista que buscas
    if (!blocked) this.mobs.update(dt, { x: this.player.pos.x, z: this.player.pos.z, y: this.player.y }, this.invuln > 0 || this.player.dodgeT > 0);
    if (this.elapsed - this.lastHit > 3 && this.integrity < 100) this.integrity = Math.min(100, this.integrity + 8 * dt);
    this.hud.setIntegrity(this.integrity, this.mobs.active && this.settings.mobs !== 'off');
  }

  private hurt(dmg: number, from: { x: number; z: number }) {
    if (this.showcase) dmg = Math.round(dmg / 2);
    this.integrity = Math.max(this.showcase ? 15 : 0, this.integrity - dmg);
    this.lastHit = this.elapsed; this.invuln = 1.2;
    this.player.play('hurt', 0.5);
    this.lumi.setMood('sad', 1.2); this.lumi.sayOnce(i18n.lang === 'es' ? '¡Ay! Pulsa Q para purificarlas antes de que lleguen.' : 'Ouch! Press Q to purify them before they reach you.');
    const dx = this.player.pos.x - from.x, dz = this.player.pos.z - from.z, d = Math.hypot(dx, dz) || 1;
    this.player.vel.x = dx / d * 9; this.player.vel.z = dz / d * 9;
    this.v.shake = this.settings.reduceMotion ? 0 : 0.35;
    this.audio.error(); this.hud.hurtFlash();
    this.ambient.floatText(this.player.pos.x, this.player.pos.z, 0.5, `−${dmg}`, '#ff5a7a');
    if (this.integrity <= 0) {
      const es = i18n.lang === 'es';
      this.fadeIn();
      const safe = toWorld(560, 640); // borde del Laboratorio Alpha
      const free = this.campus.collision.nearestFree(safe.x, safe.z, 0.5, 20) ?? safe;
      this.player.setPosition(free.x, free.z, Math.PI);
      this.mobs.reset(); this.integrity = 100; this.invuln = 2;
      this.say([es ? 'Tu integridad llegó a cero y te devolví a un punto seguro. No perdiste ninguna pista. Usa Q para purificar a las criaturas NULL antes de que te alcancen.' : 'Your integrity hit zero, so I brought you back to a safe point. You lost no clues. Use Q to purify NULL creatures before they reach you.']);
    }
  }

  /** Alcance del escáner, recarga y criatura objetivo: solo cuando hay criaturas cerca. */
  private drawCombatFx(ctx: CanvasRenderingContext2D, tt: number) {
    if (!this.mobs.active || this.settings.mobs === 'off') return;
    const p = this.player.pos;
    const near = this.mobs.list.some(m => m.state !== 'dying' && Math.hypot(m.x - p.x, m.z - p.z) < ZAP_R + 3);
    if (!near) return;
    const px = T.px;
    // círculo de alcance de la onda (exactamente PULSE_R)
    ctx.save();
    ctx.strokeStyle = 'rgba(0,229,255,0.45)'; ctx.lineWidth = 2 * px; ctx.setLineDash([10 * px, 8 * px]); ctx.lineDashOffset = -tt * 20 * px;
    ctx.beginPath(); ctx.arc(p.x, p.z, PULSE_R, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    // recarga: arco que se completa bajo el jugador
    const ready = this.scanCd <= 0;
    ctx.lineWidth = 4 * px; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(10,14,30,0.35)'; ctx.beginPath(); ctx.arc(p.x, p.z, 0.95, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = ready ? '#00E5FF' : '#7f8aa8';
    ctx.beginPath(); ctx.arc(p.x, p.z, 0.95, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (ready ? 1 : 1 - this.scanCd / 0.55)); ctx.stroke();
    // marcadores: dentro de la onda (cian) o el objetivo del rayo (corchetes)
    const tgt = this.mobs.nearest(p.x, p.z);
    for (const m of this.mobs.list) {
      if (m.state === 'dying' || m.state === 'spawn') continue;
      const d = Math.hypot(m.x - p.x, m.z - p.z);
      const R = m.kind === 'brute' ? 1.3 : 0.9;
      if (m.state === 'windup' || m.state === 'lunge') continue; // el aviso rojo manda
      if (d <= PULSE_R) { ctx.strokeStyle = 'rgba(0,229,255,0.85)'; ctx.lineWidth = 3 * px; ctx.beginPath(); ctx.arc(m.x, m.z, R, 0, Math.PI * 2); ctx.stroke(); }
      else if (m === tgt) {
        const r = R + 0.3 + Math.sin(tt * 8) * 0.1; ctx.strokeStyle = '#7ff3ff'; ctx.lineWidth = 3 * px;
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4 + tt; ctx.beginPath(); ctx.arc(m.x, m.z, r, a - 0.35, a + 0.35); ctx.stroke(); }
      }
    }
    ctx.restore();
  }

  /** Presentación de Lumi al empezar: vuela alrededor del jugador, saluda y explica cómo ayuda. */
  lumiIntro() {
    if (this.mode !== 'play' || this.showcase) return;
    const es = i18n.lang === 'es', touch = this.input.usingTouch;
    this.lumi.setMood('hello', 2.4); this.player.play('wave', 1.6); this.audio.reveal();
    this.ambient.sparks(this.player.pos.x, this.player.pos.z, 3.5, '#7ff3ff', 16);
    const q = this.npcs?.list.find(n => n.def.id === 'quishpe');
    this.say([
      es ? '¡Hola! Soy Lumi, tu guía holográfica. Te acompaño en toda la investigación.' : "Hi! I'm Lumi, your holographic guide. I'll be with you for the whole investigation.",
      es ? 'Cuando el objetivo esté lejos, iré DELANTE de ti con una flecha: solo sígueme.' : "When the goal is far away, I'll fly AHEAD of you with an arrow: just follow me.",
      es ? (touch ? 'Toca el botón «✦ Lumi» o tócame para hablar conmigo: te digo qué hacer, te enseño el camino… ¡y hasta hago trucos!' : 'Pulsa H o haz clic sobre mí para hablar conmigo: te digo qué hacer, te enseño el camino… ¡y hasta hago trucos!') : (touch ? 'Tap the «✦ Lumi» button or tap me to talk: I’ll tell you what to do, show you the way… and even do tricks!' : 'Press H or click me to talk: I’ll tell you what to do, show you the way… and even do tricks!'),
      es ? 'Las personas con un «!» naranja tienen algo que contarte. ¡La Dra. Quishpe está aquí al lado!' : 'People with an orange «!» have something to tell you. Dr. Quishpe is right next to us!',
    ], () => { if (q) { this.lumi.lookAt(q.pos, 3); this.lumi.say(es ? 'Habla con ella (E) o ve directo a las canchas.' : 'Talk to her (E) or head straight to the courts.'); } }, true);
  }

  /** Menú de conversación con Lumi (H, tocarla o botón «Lumi»). */
  lumiMenu() {
    const es = i18n.lang === 'es';
    this.lumi.setMood('hello', 0.8); this.audio.click();
    this.hud.lumiMenu([
      { icon: '🧭', label: es ? '¿Qué hago ahora?' : 'What do I do now?', fn: () => this.lumiHelp() },
      { icon: '📍', label: es ? 'Muéstrame dónde' : 'Show me where', fn: () => this.lumiShow() },
      { icon: '📖', label: es ? 'Resumen de la historia' : 'Story so far', fn: () => this.lumiRecap() },
      { icon: '👥', label: es ? '¿Quién es quién?' : "Who's who?", fn: () => this.lumiPeople() },
      { icon: '✋', label: es ? '¡Chócala!' : 'High five!', fn: () => this.lumiHighFive() },
      { icon: '✨', label: es ? '¡Haz un truco!' : 'Do a trick!', fn: () => this.lumiTrick() },
    ]);
  }
  /** Lumi vuela hasta el objetivo y la cámara lo enseña. */
  lumiShow(p?: { x: number; z: number }, label?: string) {
    const es = i18n.lang === 'es';
    const tg = p ?? this.objectiveTarget();
    if (!tg) { this.lumi.say(es ? 'Ahora no hay que ir a ningún sitio: ¡mira la barra de arriba!' : "There's nowhere to go right now: check the top bar!"); return; }
    const pl = this.player.pos, d = dist(tg, pl);
    const zoom = Math.max(0.55, Math.min(this.userZoom, this.v.W / (16 * (d + 18))));
    this.camFocus = { x: (tg.x + pl.x) / 2, z: (tg.z + pl.z) / 2 - 1, zoom, until: this.elapsed + 3.2 };
    this.lumi.showMe(tg, 3.2); this.audio.reveal();
    this.ambient.ring(tg.x, tg.z, '#FF8A34', 3, 1.2);
    const place = label ?? this.objectivePlace();
    this.lumi.say(es ? `¡Es aquí${place ? ': ' + place : ''}! A ${Math.round(d)} m. Sigue mi flecha.` : `It's here${place ? ': ' + place : ''}! ${Math.round(d)} m away. Follow my arrow.`, 3.4);
  }
  lumiRecap() {
    const es = i18n.lang === 'es', m = this.mission, ci = this.hud.chapterIndex();
    const L1 = es ? 'Estamos en 2045. HISTORY PROTOCOL reconstruye el pasado, pero el virus NULL alteró la historia de una aldea antigua.' : "It's 2045. HISTORY PROTOCOL rebuilds the past, but the NULL virus altered the history of an ancient village.";
    const lines = [L1];
    if (!m) lines.push(es ? 'Elige una investigación en la Central de Operaciones.' : 'Pick an investigation at the Operations Centre.');
    else {
      if (ci >= 1) lines.push(es ? `Llegamos a las canchas y NULL había dispersado las pistas por el colegio. Llevas ${m.prog.collected.length} de 7.` : `We reached the courts and NULL had scattered the clues across the school. You have ${m.prog.collected.length} of 7.`);
      if (ci >= 2) lines.push(es ? 'Con las pistas, toca demostrar qué pasó de verdad en el tablero y desenmascarar las frases falsas de NULL.' : "With the clues, it's time to prove what really happened on the board and unmask NULL's false statements.");
      if (ci >= 3) lines.push(es ? 'NULL se resiste: ahora te pone a prueba con preguntas de razonamiento.' : 'NULL resists: now it tests you with reasoning questions.');
      if (ci >= 4) lines.push(es ? '¡Y lo venciste! La aldea quedó reconstruida con lo que las evidencias permiten afirmar.' : 'And you beat it! The village is rebuilt with what the evidence allows us to claim.');
      lines.push(es ? `Ahora: ${CHAPTERS_GOAL(ci, 'es')}` : `Now: ${CHAPTERS_GOAL(ci, 'en')}`);
    }
    this.lumi.setMood('point', 1.5); this.say(lines);
  }
  lumiPeople() {
    const es = i18n.lang === 'es';
    if (!this.npcs) return;
    const ci = this.hud.chapterIndex();
    const lines = this.npcs.list.map(n => `${n.def.name[i18n.lang]} — ${n.def.role[i18n.lang]}${this.npcs.hasNews(n, ci) ? (es ? ' (tiene algo nuevo «!»)' : ' (has news «!»)') : ''}`);
    const news = this.npcs.list.filter(n => this.npcs.hasNews(n, ci)).sort((a, b) => dist(a.pos, this.player.pos) - dist(b.pos, this.player.pos))[0];
    this.say([es ? 'Estas son las personas del colegio que nos ayudan:' : 'These are the people at school who help us:', ...lines], () => { if (news) this.lumiShow(news.pos, news.def.name[i18n.lang]); });
  }
  lumiHighFive() {
    const es = i18n.lang === 'es';
    this.player.play('highfive', 1.1); this.lumi.setMood('highfive', 1.1);
    setTimeout(() => {
      const p = this.player.pos;
      this.ambient.burst(p.x, p.z, 3.2, '#ffffff', 1.4); this.ambient.confetti(p.x, p.z, 3.2, 26); this.ambient.ring(p.x, p.z, '#7ff3ff', 3, 0.5);
      this.audio.pickup(); this.v.shake = this.settings.reduceMotion ? 0 : 0.12;
      this.lumi.say(es ? ['¡Choca esos cinco!', '¡Equipo imparable!', '¡Eso es trabajo en equipo!'][Math.floor(Math.random() * 3)] : ['High five!', 'Unstoppable team!', "That's teamwork!"][Math.floor(Math.random() * 3)], 2.2);
    }, 480);
  }
  lumiTrick() {
    const es = i18n.lang === 'es';
    this.lumi.setMood('trick', 2.6); this.player.play('dance', 2.6); this.audio.reveal();
    this.lumi.say(es ? '¡Mira esto! ♪ ¡Baila conmigo!' : 'Watch this! ♪ Dance with me!', 2.6);
    setTimeout(() => { const p = this.player.pos; this.ambient.confetti(p.x, p.z, 4, 34); this.audio.pickup(); }, 2300);
  }
  lumiGiggle() {
    const es = i18n.lang === 'es';
    this.lumi.say(es ? ['¡Jiji! ¡Me haces cosquillas!', '¡Eh, que soy un holograma! Jaja', '¡Para, para! ¡Jijiji!'][Math.floor(Math.random() * 3)] : ['Hehe! That tickles!', "Hey, I'm a hologram! Haha", 'Stop, stop! Hehehe!'][Math.floor(Math.random() * 3)], 2);
    this.ambient.sparks(this.lumi.x, this.lumi.z, this.lumi.h, '#ff9ec0', 12);
  }

  /** Ayuda de Lumi: qué hacer ahora, paso a paso. */
  lumiHelp() {
    const es = i18n.lang === 'es', touch = this.input.usingTouch, m = this.mission;
    const E = touch ? (es ? 'el botón «Usar»' : 'the «Use» button') : 'E', Q = touch ? (es ? 'el botón «Escáner»' : 'the «Scan» button') : 'Q', TAB = touch ? (es ? 'el botón «Tablero»' : 'the «Board» button') : 'Tab';
    this.lumi.setMood('point', 2.5);
    let lines: string[];
    if (!m) lines = [es ? 'Ve a la Central de Operaciones (sigue mi flecha) y elige una investigación.' : 'Go to the Operations Centre (follow my arrow) and pick an investigation.'];
    else {
      const p = m.prog;
      const ct = this.levelsOn && !p.completed ? currentTask(this) : null;
      if (ct?.task) {
        const k = ct.task.kind;
        lines = [es ? `Nivel ${ct.level.n}: ${ct.level.title.es} (${ct.level.place.es}).` : `Level ${ct.level.n}: ${ct.level.title.en} (${ct.level.place.en}).`, ct.level.story[i18n.lang],
          (es ? 'Tarea ahora: ' : 'Task now: ') + ct.task.text[i18n.lang] + ` (${ct.done + 1}/${ct.level.tasks.length}).`];
        if (k === 'talk') lines.push(es ? `Sigue mi flecha hasta la persona con «!» naranja y pulsa ${E}.` : `Follow my arrow to the person with the orange «!» and press ${E}.`);
        if (k === 'go') lines.push(es ? 'Yo voy delante: sígueme hasta la luz roja.' : 'I fly ahead: follow me to the red light.');
        if (k === 'collect') lines.push(es ? `Sigue la flecha, acércate a la pista brillante y pulsa ${E}. Lee las frases: se guarda sola.` : `Follow the arrow, get close to the glowing clue and press ${E}. Read the sentences: it saves itself.`);
        if (k === 'reveal') lines.push(es ? `Ve al círculo punteado con «?» y pulsa ${Q} (escáner) dentro de él.` : `Go to the dotted circle with «?» and press ${Q} (scanner) inside it.`);
        if (k === 'flags') lines.push(es ? `Abre el Informe ARCH-7 con ${E}. Toca cada frase que ninguna pista respalde y pulsa «⚠ Contradicción». Llevas ${this.reportFlags()} de 3.` : `Open the ARCH-7 report with ${E}. Tap each sentence no clue supports and press «⚠ Contradiction». You have ${this.reportFlags()} of 3.`);
        if (k === 'board') lines.push(es ? `Abre el tablero con ${TAB}: toca una pista, luego una hipótesis y elige la relación. Cuando todo esté en verde, pulsa «Comprobar».` : `Open the board with ${TAB}: tap a clue, then a hypothesis, and choose the relation. When everything is green, press «Check».`);
        if (k === 'quiz') lines.push(es ? `Pulsa ${E}: te haré una pregunta de razonamiento. Lee el contexto y la evidencia y elige la conclusión que MEJOR respaldan. Para pasar de nivel hay que acertar a la primera (si fallas, te pongo otra parecida).` : `Press ${E}: I'll ask you a reasoning question. Read the context and evidence and pick the conclusion they BEST support. To move on you must get it right first time (if you miss, you get a similar one).`);
        if (k === 'challenge') lines.push(es ? `Vuelve al Informe ARCH-7 y pulsa ${E} para empezar. No hay límite de tiempo.` : `Go back to the ARCH-7 report and press ${E} to start. There is no time limit.`);
      }
      else if (p.completed) lines = [es ? '¡Investigación completa! Puedes recorrer la aldea reconstruida, hablar con todos o entrenar en el Centro de Entrenamiento.' : 'Investigation complete! Walk through the rebuilt village, talk to everyone or train at the Training Centre.'];
      else if (p.phase <= 3) lines = [
        es ? 'Paso 1: ve a las canchas, donde está la anomalía roja. Yo voy delante: sígueme.' : 'Step 1: go to the courts, where the red anomaly is. I fly ahead: follow me.',
        es ? `Por el camino, si una criatura roja te persigue, pulsa ${Q}.` : `On the way, if a red creature chases you, press ${Q}.`];
      else if (p.phase === 4) {
        const nc = this.nextClue(); const place = nc?.e.def.place ? L(nc.e.def.place) : '';
        lines = [es ? `Paso 2: reúne las 7 pistas. Llevas ${p.collected.length} de 7.` : `Step 2: gather the 7 clues. You have ${p.collected.length} of 7.`];
        if (nc?.hidden) lines.push(es ? `La siguiente está OCULTA en ${place}. Ve hasta el círculo con «?» y pulsa ${Q}.` : `The next one is HIDDEN at ${place}. Go to the circle with «?» and press ${Q}.`);
        else if (nc) lines.push(es ? `La siguiente está en ${place}. Acércate y pulsa ${E} para examinarla.` : `The next one is at ${place}. Get close and press ${E} to examine it.`);
        lines.push(es ? 'Al examinar: lee las frases. Se guarda sola. Si una frase te parece clave, tócala y márcala «Dato clave».' : 'When examining: read the sentences. It saves itself. If a sentence seems key, tap it and mark «Key fact».');
        lines.push(es ? 'Puedes viajar rápido abriendo el mapa (M).' : 'You can fast-travel by opening the map (M).');
      } else if ((p.phase === 5 || p.phase === 6) && this.reportFlags() < 3) lines = [
        es ? `Paso 3a: abre el Informe ARCH-7 (junto a la anomalía) con ${E}.` : `Step 3a: open the ARCH-7 report (next to the anomaly) with ${E}.`,
        es ? 'NULL metió 3 frases FALSAS. Toca cada frase que ninguna pista material respalde y pulsa «⚠ Contradicción».' : 'NULL slipped in 3 FALSE statements. Tap each one no material clue supports and press «⚠ Contradiction».',
        es ? `Llevas ${this.reportFlags()} de 3.` : `You have ${this.reportFlags()} of 3.`];
      else if (p.phase === 5 || p.phase === 6) lines = [
        es ? `Paso 3b: abre el tablero con ${TAB}.` : `Step 3b: open the board with ${TAB}.`,
        es ? 'Toca una pista, luego una hipótesis, y elige qué relación tienen (Evidencia, Contradicción, Causa…).' : 'Tap a clue, then a hypothesis, and choose how they relate (Evidence, Contradiction, Cause…).',
        es ? 'A la derecha ves la lista de requisitos: se ponen en verde cuando los cumples. Luego pulsa «Comprobar».' : 'On the right you see the requirements list: they turn green when met. Then press «Check».'];
      else if (p.phase === 7) lines = [es ? `Paso 4: vuelve al Informe ARCH-7 y pulsa ${E} para empezar el desafío de NULL. No hay límite de tiempo.` : `Step 4: go back to the ARCH-7 report and press ${E} to start NULL's challenge. There is no time limit.`];
      else lines = [es ? 'Observa la reconstrucción: es lo que las evidencias permiten afirmar.' : 'Watch the reconstruction: it is what the evidence allows us to claim.'];
    }
    this.say(lines, undefined, true);
  }

  /** Lumi avisa cuando un personaje con novedades está cerca. */
  private lumiWatchNpcs() {
    if (!this.npcs || this.irisTalking > 0 || document.getElementById('dialog')) return;
    const ci = this.hud.chapterIndex();
    for (const n of this.npcs.list) {
      const key = n.def.id + ':' + ci;
      if (this.npcPointed.has(key) || !this.npcs.hasNews(n, ci)) continue;
      if (Math.hypot(n.pos.x - this.player.pos.x, n.pos.z - this.player.pos.z) < 10) {
        this.npcPointed.add(key);
        this.lumi.lookAt(n.pos, 3.5); this.lumi.setMood('point', 2);
        this.lumi.say(i18n.lang === 'es' ? `¡Mira! ${n.def.name.es} quiere hablarte. Acércate y pulsa E.` : `Look! ${n.def.name.en} wants to talk to you. Get close and press E.`);
        n.greetT = 1.6;
        break;
      }
    }
  }

  /** Pista pendiente más cercana (visible u oculta) y su distancia. */
  nextClue() {
    const m = this.mission; if (!m) return null;
    let best: (typeof m.evidences)[number] | null = null, bd = Infinity;
    for (const e of m.evidences) if (!m.prog.collected.includes(e.def.id) && m.allowed(e.def.id)) { const d = dist(e.pos, this.player.pos); if (d < bd) { bd = d; best = e; } }
    return best ? { e: best, d: bd, hidden: !best.visible } : null;
  }
  /** Frases falsas del informe ARCH-7 ya marcadas como contradicción (0–3). */
  reportFlags() {
    const m = this.mission; if (!m) return 0;
    const ev = m.def.evidences.find(e => e.id === 'E6'); if (!ev) return 3;
    return ev.fragments.filter(f => f.kind === 'manipulated' && m.prog.flagged[f.id] === 'contra').length;
  }
  /** Nombre del lugar hacia el que apunta la flecha. */
  objectivePlace(): string {
    const m = this.mission; if (!m) return '';
    const p = m.prog;
    if (this.levelsOn && !p.completed) { const ct = currentTask(this); if (ct?.task?.kind === 'talk') return this.npcs?.list.find(n => n.def.id === ct.task!.ref)?.def.name[i18n.lang] ?? ''; if (ct) return L(ct.level.place); }
    if (p.phase <= 3) return i18n.lang === 'es' ? 'Canchas · anomalía' : 'Courts · anomaly';
    if (p.phase === 4) { const nc = this.nextClue(); return nc?.e.def.place ? L(nc.e.def.place) : ''; }
    if (p.phase === 5 || p.phase === 6 || p.phase === 7) return i18n.lang === 'es' ? 'Informe ARCH-7' : 'ARCH-7 report';
    return '';
  }

  /** Punto al que debe ir el jugador ahora mismo (o null si la siguiente acción no es caminar). */
  objectiveTarget(): { x: number; z: number } | null {
    const m = this.mission;
    const ops = this.campus.interactables.find(i => i.kind === 'ops')!.pos;
    if (!m) return ops;
    const p = m.prog;
    if (p.completed) return p.phase >= 10 ? ops : null;
    if (this.levelsOn) { const ct = currentTask(this); return ct?.task ? taskTarget(this, ct.task) : null; }
    if (p.phase <= 3) return m.anomalyPos;
    if (p.phase === 4) return this.nextClue()?.e.pos ?? m.anomalyPos;
    if ((p.phase === 5 || p.phase === 6) && this.reportFlags() < 3) return m.evidences.find(e => e.def.id === 'E6')!.pos;
    if (p.phase === 7) return m.evidences.find(e => e.def.id === 'E6')!.pos;
    return null;
  }

  private drawWaypoint(ctx: CanvasRenderingContext2D) {
    const tg = this.objectiveTarget(); if (!tg) return;
    const v = this.v, s = v.toScreen(tg.x, tg.z, 1), tt = this.elapsed;
    const d = Math.round(dist(tg, this.player.pos));
    if (d < 3) return;
    const m = 70, inside = s.x > m && s.x < v.W - m && s.y > m && s.y < v.H - m;
    let x = s.x, y = s.y, ang = Math.PI / 2;
    if (!inside) {
      const cx = v.W / 2, cy = v.H / 2, dx = s.x - cx, dy = s.y - cy;
      const k = Math.min((v.W / 2 - m) / Math.abs(dx || 1), (v.H / 2 - m) / Math.abs(dy || 1));
      x = cx + dx * k; y = cy + dy * k; ang = Math.atan2(dy, dx);
    } else { y -= 54 + Math.sin(tt * 4) * 5; }
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(12,16,28,0.85)'; ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FF8A34'; ctx.lineWidth = 2; ctx.stroke();
    ctx.rotate(ang); ctx.fillStyle = '#FF8A34'; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font = '600 12px "Inter", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const place = this.objectivePlace();
    const label = place ? `${place} · ${d} m` : `${d} m`;
    ctx.font = '600 12px "Inter", system-ui, sans-serif';
    const lw2 = ctx.measureText(label).width + 16;
    const lx = Math.max(lw2 / 2 + 6, Math.min(v.W - lw2 / 2 - 6, x));
    ctx.fillStyle = 'rgba(12,16,28,0.85)'; ctx.beginPath(); ctx.roundRect(lx - lw2 / 2, y + 24, lw2, 20, 10); ctx.fill();
    ctx.fillStyle = '#FFD2A8'; ctx.fillText(label, lx, y + 34.5);
  }

  private followCamera(dt: number) {
    const c = this.v.cam, p = this.player.pos;
    let tx = p.x + this.player.vel.x * 0.35, tz = p.z + this.player.vel.z * 0.35 - 1, tzoom = this.userZoom;
    // plano cinematográfico breve (p. ej. al aparecer la reconstrucción)
    if (this.camFocus && this.elapsed < this.camFocus.until && Math.hypot(this.player.vel.x, this.player.vel.z) < 0.5) { tx = this.camFocus.x; tz = this.camFocus.z; tzoom = this.camFocus.zoom; }
    else if (this.camFocus && this.elapsed >= this.camFocus.until) this.camFocus = null;
    const k = 1 - Math.exp(-(this.settings.reduceMotion ? 12 : 3.5) * dt);
    c.x += (tx - c.x) * k; c.z += (tz - c.z) * k; c.zoom += (tzoom - c.zoom) * k;
  }

  private updateIris(dt: number) {
    this.irisTalking = Math.max(0, this.irisTalking - dt);
    const pl = this.player;
    const tgt = this.mode === 'play' ? this.objectiveTarget() : null;
    this.lumi.update(dt, { x: pl.pos.x, z: pl.pos.z, y: pl.y, facing: pl.facing }, tgt, this.irisTalking > 0 || !!this.modal, this.settings.reduceMotion);
    this.iris.x = this.lumi.x; this.iris.z = this.lumi.z; this.iris.h = this.lumi.h;
  }

  private updateMenuCamera(dt: number) {
    this.menuCamT += dt * (this.settings.reduceMotion ? 0.01 : 0.05);
    const a = this.menuCamT, c = this.campus.center;
    this.v.cam.x = c.x + Math.cos(a) * 28 + 12; this.v.cam.z = c.z + Math.sin(a * 0.8) * 30;
    this.v.cam.zoom = 1.0;
  }

  private updateCustomCamera(_dt: number) {
    const p = this.player.pos;
    this.v.cam.zoom = 4.2;
    this.v.cam.x = p.x + (window.innerWidth > 700 ? 2.2 : 0); this.v.cam.z = p.z - 1.2;
    this.player.facing = 0;
    this.player.update(0.016, { x: 0, z: 0 }, false, false, false, false, this.campus.collision, true);
  }

  // ——————————————————— Interacción ———————————————————
  private allInteractables() { return [...this.campus.interactables.filter(i => i.enabled), ...(this.mission?.interactables() ?? []), ...(this.npcs?.interactables() ?? [])]; }
  private findInteractableAt(x: number, z: number): Interactable | null {
    let best: Interactable | null = null, bd = 2.2;
    for (const it of this.allInteractables()) { const d = Math.hypot(it.pos.x - x, it.pos.z - z + 1); if (d < bd) { bd = d; best = it; } }
    return best;
  }
  private findInteractable(): Interactable | null {
    const list = this.allInteractables();
    let best: Interactable | null = null, bd = Infinity;
    for (const it of list) {
      const d = Math.hypot(it.pos.x - this.player.pos.x, it.pos.z - this.player.pos.z);
      if (d < it.radius && d < bd) { bd = d; best = it; }
    }
    return best;
  }

  interact(it: Interactable) {
    this.audio.click();
    switch (it.kind) {
      case 'evidence':
        if (it.id === 'E6' && this.mission && this.mission.prog.phase === 7 && !this.mission.prog.completed) { this.player.play('terminal'); this.startChallenge(); break; }
        this.player.play(it.id === 'E6' ? 'terminal' : 'examine'); this.openEvidence(it.id); break;
      case 'ops': this.player.play('terminal'); Screens.openOps(this); break;
      case 'training': this.player.play('terminal'); Screens.openTraining(this); break;
      case 'archive': this.player.play('terminal'); Screens.openArchive(this); break;
      case 'npc': {
        const r = this.npcs.talk(it.id, this.hud.chapterIndex(), i18n.lang);
        if (r && this.mission) { const pr = this.mission.prog; pr.talked ??= []; if (!pr.talked.includes(it.id)) { pr.talked.push(it.id); this.persist(); } }
        if (r) {
          this.player.play('talk', 2.2); this.lumi.lookAt(it.pos, 2);
          this.hud.dialog(r.lines, () => { this.lumi.setMood('happy', 1); this.lumi.say(lumiComment(it.id, i18n.lang)); }, { name: r.name, role: r.role, id: it.id });
        }
        break;
      }
      case 'nullGate':
        this.audio.error();
        this.say([t('nullLocked'), i18n.lang === 'es' ? 'Cuando recuperes los tres códigos, aquí comenzará el Protocolo Omega.' : 'Once you recover all three codes, the Omega Protocol will begin here.']);
        break;
    }
  }

  /** Escáner (Q): onda que purifica criaturas en PULSE_R m; si no hay ninguna dentro, rayo a la más cercana (ZAP_R m). */
  useScanner() {
    if (this.scanCd > 0) { if (this.scanCd < 0.4) this.scanQueued = true; return; } // la pulsación se guarda: nunca se pierde
    this.scanCd = 0.55;
    const px = this.player.pos.x, pz = this.player.pos.z;
    const tgt = this.mobs.nearest(px, pz);
    if (tgt) this.player.facing = Math.atan2(tgt.x - px, tgt.z - pz); // se gira hacia la criatura
    this.player.play('cast', 0.5);
    const hits = this.mobs.pulse(px, pz, PULSE_R);
    const zapped = hits ? null : this.mobs.zap(px, pz, ZAP_R);
    if (zapped) this.ambient.bolt(px, pz, 2.2, zapped.x, zapped.z, zapped.h);
    if (hits || zapped) this.v.shake = this.settings.reduceMotion ? 0 : 0.18;
    const combat = hits > 0 || !!zapped || this.mobs.list.some(m => Math.hypot(m.x - px, m.z - pz) < 18);
    this.ambient.ring(px, pz, '#00E5FF', PULSE_R, 0.45); this.ambient.sparks(px, pz, 1.6, '#00E5FF', 10);
    this.ambient.ring(this.lumi.x, this.lumi.z, '#7ff3ff', 1.6, 0.35); this.lumi.setMood(combat ? 'alert' : 'point', 0.6); // Lumi escanea contigo
    this.audio.scan();
    this.hud.scanFx();
    if (!this.mission) { this.toast(i18n.lang === 'es' ? 'Sin anomalías activas en el rango del escáner' : 'No active anomalies in scanner range'); return; }
    const res = this.mission.scan(this.player.pos);
    if (res.revealed.length) {
      this.audio.reveal();
      res.revealed.forEach(e => { this.toast(`${t('hiddenRevealed')}: ${L(e.title)}`, 'good'); const o = this.mission!.evidences.find(x => x.def.id === e.id)!; this.ambient.sparks(o.pos.x, o.pos.z, 1, '#00E5FF', 24); this.ambient.ring(o.pos.x, o.pos.z, '#00E5FF'); });
      this.say([i18n.lang === 'es' ? 'El escáner reveló algo que no se veía a simple vista. ¿Qué podría aportar a tu hipótesis?' : 'The scanner revealed something invisible to the naked eye. What could it add to your hypothesis?']);
      this.persist();
    } else if (combat) {
      // en combate no se muestran avisos del escáner: solo distraen
    } else if (res.nearby.length) {
      this.toast(i18n.lang === 'es' ? `${res.nearby.length} objetos investigables en rango` : `${res.nearby.length} investigable objects in range`);
    } else {
      const d = dist(this.mission.anomalyPos, this.player.pos);
      this.toast(i18n.lang === 'es' ? `Señal de anomalía a ${Math.round(d)} m` : `Anomaly signal ${Math.round(d)} m away`);
    }
  }

  openEvidence(id: string) {
    if (!this.mission) return;
    const def = this.mission.def, prog = this.mission.prog;
    const ev = def.evidences.find(e => e.id === id)!;
    if (!prog.examined.includes(id)) { prog.examined.push(id); this.state.stats.evidencesAnalyzed++; }
    this.setModal(openEvidencePanel(def, ev, prog, {
      onCollect: eid => {
        if (!prog.collected.includes(eid)) {
          prog.collected.push(eid); this.audio.pickup(); this.player.play('pickup'); this.lumi.setMood('happy', 1.4);
          this.pendingCheer = prog.collected.length; this.state.rewards.points += 20; this.mission!.syncVisibility(); this.persist();
          const e = this.mission!.evidences.find(x => x.def.id === eid)!;
          const sp = this.v.toScreen(e.pos.x, e.pos.z, 1.2);
          setTimeout(() => this.hud.flyToMission(sp.x, sp.y, `${eid} · ${L(e.def.title)}`), 350);
          this.ambient.sparks(e.pos.x, e.pos.z, 1, '#F2A33A'); this.ambient.floatText(this.player.pos.x, this.player.pos.z, 0, `+20 · ${eid}`, '#F2A33A');
        }
      },
      onFlag: (fid, mark) => { if (mark) prog.flagged[fid] = mark; else delete prog.flagged[fid]; this.persist(); },
      onMisflag: () => this.say([i18n.lang === 'es' ? '¿Esa afirmación contradice alguna evidencia material? Que no te guste un dato no lo convierte en una contradicción.' : 'Does that statement contradict any material evidence? Disliking a fact does not make it a contradiction.']),
      onClose: () => this.clearModal(),
    }));
  }

  openBoard() {
    if (!this.mission) { this.toast(i18n.lang === 'es' ? 'No hay una investigación activa' : 'No active investigation', 'warn'); return; }
    const prog = this.mission.prog;
    if (this.levelsOn && levelIndex(this) < 7) { const es = i18n.lang === 'es'; this.lumi.setMood('point', 1.5); this.say([es ? 'El tablero se abre en el NIVEL 8, cuando tengas las 7 pistas. Ahora termina las tareas de este nivel (mira la barra de arriba).' : 'The board opens at LEVEL 8, once you have all 7 clues. Finish this level’s tasks first (see the top bar).']); return; }
    if (!prog.collected.length) { this.say([i18n.lang === 'es' ? 'El tablero está vacío. Primero necesitas evidencias: no se construye una hipótesis sin datos.' : 'The board is empty. You need evidence first: hypotheses are not built without data.']); return; }
    if (prog.phase < 6) prog.phase = 6;
    this.setModal(openBoard(this.mission.def, prog, {
      onLinksChanged: (links, ok) => {
        prog.links = links;
        if (ok === false) { prog.invalidAttempts++; this.audio.link(false); }
        if (ok === true) this.audio.link(true);
        this.persist();
      },
      onSolved: () => {
        prog.boardSolved = true; this.state.stats.hypothesesCorrect += 2; this.state.rewards.points += 150;
        this.ambient.sparks(this.mission!.anomalyPos.x, this.mission!.anomalyPos.z, 2, '#3ddc97', 30); this.ambient.floatText(this.player.pos.x, this.player.pos.z, 0, '+150', '#3ddc97');
        this.audio.success(); this.persist();
        prog.phase = 7;
        if (this.showcase) { this.showcase.goStep(4); return; }
        // la tarjeta del capítulo 4 cuenta la historia y luego comienza el desafío (ver Hud.chapterCard)
      },
      onClose: () => this.clearModal(),
    }));
  }

  startChallenge(extraRound = false) {
    if (!this.mission) return;
    const m = this.mission.def, prog = this.mission.prog;
    const pool = this.questions.bank(m.challenge.bank);
    for (const a of prog.answers) this.seenQuestions.add(a.qid);
    const forced = undefined;
    this.setModal(runChallenge(this.questions, {
      title: t('challengeTitle'), pool, count: this.showcase ? 3 : extraRound ? 3 : m.challenge.count,
      skills: this.state.skills, helped: this.state.helpedSkills, seen: this.seenQuestions, context: this.showcase ? 'showcase' : 'mission', forced,
      onAnswer: rec => { prog.answers.push(rec); prog.challengeIds.push(rec.qid); this.state.rewards.points += rec.firstCorrect ? 40 : 15; this.persist(); },
      onHint: () => { prog.hintsUsed++; this.audio.click(); },
      onFeedbackSound: ok => (ok ? this.audio.success() : this.audio.error()),
      onDone: recs => {
        this.clearModal();
        if (!recs.length) return;
        const all = prog.answers;
        const acc = all.filter(a => a.firstCorrect).length / Math.max(1, all.length);
        const recentAcc = recs.filter(a => a.firstCorrect).length / recs.length;
        if (this.showcase) { this.showcase.goStep(6); return; }
        const pass = acc >= m.challenge.passAccuracy || (extraRound && recentAcc >= m.challenge.passAccuracy);
        this.reconstruct(pass ? 'full' : 'partial');
      },
    }));
  }

  reconstruct(q: 'full' | 'partial') {
    if (!this.mission) return;
    const prog = this.mission.prog;
    prog.phase = 8; prog.reconstruction = q;
    this.audio.build();
    this.mission.recon.build(q);
    const rc = this.mission.recon.center; this.ambient.sparks(rc.x, rc.z, 2, q === 'full' ? '#F2A33A' : '#FF8A34', 40);
    this.camFocus = { x: rc.x, z: rc.z - 6, zoom: 1.05, until: this.elapsed + 6 };
    this.mission.syncVisibility();
    this.v.shake = this.settings.reduceMotion ? 0 : 0.4;
    if (q === 'partial') {
      this.say([
        i18n.lang === 'es' ? 'La reconstrucción está incompleta: algunas viviendas y actividades parpadean porque la simulación no tiene suficiente respaldo.' : 'The reconstruction is incomplete: some dwellings and activities flicker because the simulation lacks enough support.',
        i18n.lang === 'es' ? 'No es un fracaso: revisa las explicaciones y resuelve una ronda de preguntas equivalentes para estabilizarla.' : 'This is not failure: review the explanations and solve a round of equivalent questions to stabilize it.',
      ], () => this.startChallenge(true));
    } else {
      prog.phase = 9;
      const rw = this.mission.def.rewards;
      if (!prog.completed) {
        prog.completed = true;
        this.state.rewards.points += rw.points; this.state.rewards.credits += rw.credits;
        if (!this.state.rewards.badges.includes(rw.badge)) this.state.rewards.badges.push(rw.badge);
        if (!this.state.rewards.fragments.includes(rw.fragment)) this.state.rewards.fragments.push(rw.fragment);
        if (!this.state.rewards.cosmetics.includes('accent-alpha')) this.state.rewards.cosmetics.push('accent-alpha', 'jacket-4');
      }
      this.persist();
      if (this.showcase) { setTimeout(() => { prog.phase = 10; this.showcase?.goStep(5); }, 4500); return; }
      // epílogo: tarjeta del capítulo, la aldea aparece y luego la línea de tiempo de lo que pasó de verdad
      setTimeout(() => { prog.phase = 10; this.persist(); Screens.openTimeline(this, () => this.setModal(Screens.openResults(this))); }, 7500);
    }
  }

  private missionTick() {
    const m = this.mission; if (!m) return;
    const p = m.prog;
    if (p.phase === 2 && dist(m.anomalyPos, this.player.pos) < 30) {
      p.phase = 3; this.audio.glitch();
      if (!this.showcase && !this.levelsOn && m.def.evidences.some(e => e.spot)) {
        const es = i18n.lang === 'es';
        this.say([es ? 'La anomalía está aquí… pero NULL dispersó los 7 fragmentos de la excavación por TODO el colegio.' : 'The anomaly is here… but NULL scattered the 7 dig fragments across the WHOLE school.',
          es ? 'Sigue la flecha naranja: te lleva a la pista más cercana y te dice dónde está. Las que tienen «?» están ocultas: acércate y pulsa Q.' : 'Follow the orange arrow: it leads to the nearest clue and tells you where it is. Those marked «?» are hidden: get close and press Q.',
          es ? 'Puedes viajar rápido con el mapa (M).' : 'You can fast-travel with the map (M).']);
      }

      this.audio.setMood('investigate');
    }
    if (p.phase === 3 && p.collected.length > 0) p.phase = 4;
    if (p.phase === 4 && m.essentialCollected()) {
      p.phase = 5;

    }
    if (p.phase === 4 && !this.levelsOn && p.collected.length >= 5 && !p.revealed.length && !this.hintedScan) {
      this.hintedScan = true;
      this.say([i18n.lang === 'es' ? 'Faltan evidencias que no se ven a simple vista. ¿Probaste el STEEM SCANNER (Q) cerca de las zonas de excavación?' : 'Some evidence is not visible to the naked eye. Have you tried the STEEM SCANNER (Q) near the dig areas?']);
    }
  }
  private hintedScan = false;

  // ——————————————————— Misiones ———————————————————
  startMission(id: string) {
    const def = this.missionDefs.get(id);
    if (!def) return;
    this.mission?.dispose();
    const prog: MissionProgress = this.state.missions[id] ?? (this.state.missions[id] = newMissionProgress());
    this.state.activeMission = id;
    this.mission = new MissionRuntime(def, this.campus, prog, i18n.lang, !this.showcase);
    if (!this.showcase) this.mission.gate = id => (CLUE_LEVEL[id] ?? 0) <= levelIndex(this) + 1;
    this.lastLevel = -1;
    this.enterPlay();
    if (prog.phase <= 1) {
      if (this.showcase) { prog.phase = 2; this.persist(); }
      else {
        this.mode = 'story'; this.hud.show(false);
        this.prologue = new Prologue(this, () => { this.prologue = null; prog.phase = 2; this.persist(); this.mode = 'play'; this.hud.show(true); });
      }
    } else if (prog.phase === 7 && !prog.completed) {
      setTimeout(() => this.startChallenge(), 400);
    }
    this.audio.setMood(prog.phase >= 3 ? 'investigate' : 'explore');
    this.persist();
  }

  /** Transición: aparece desde negro. */
  fadeIn() {
    const el = document.getElementById('fade'); if (!el) return;
    el.style.transition = 'none'; el.classList.add('on'); void el.offsetWidth; el.style.transition = ''; el.classList.remove('on');
  }

  enterPlay() {
    this.fadeIn();
    this.closeMenu();
    this.mode = 'play';
    this.v.tint = 'day'; this.v.cam.zoom = 1.9;
    this.v.cam.x = this.player.pos.x; this.v.cam.z = this.player.pos.z;
    this.hud.show(true);
    this.audio.setMood(this.mission ? 'investigate' : 'explore');
  }

  restorePlayer() {
    if (this.state.player && this.campus.collision.isFree(this.state.player.x, this.state.player.z, 0.4)) this.player.setPosition(this.state.player.x, this.state.player.z, this.state.player.rot);
    else { const sp = toWorld(SPAWN_PX.x, SPAWN_PX.y); this.player.setPosition(sp.x, sp.z, Math.PI); }
  }

  continueGame() {
    this.restorePlayer();
    if (this.state.activeMission && this.missionDefs.has(this.state.activeMission)) this.startMission(this.state.activeMission);
    else this.enterPlay();
  }

  newGame() {
    const keepLang = this.settings.lang;
    const appearance = this.state.appearance, alias = this.state.alias;
    const hadSave = Object.keys(this.state.missions).length > 0;
    const go = () => {
      this.state = newGameState(keepLang); this.state.appearance = appearance; this.state.alias = alias; this.state.introSeen = true;
      this.seenQuestions.clear();
      this.mission?.dispose(); this.mission = null;
      const sp = toWorld(SPAWN_PX.x, SPAWN_PX.y); this.player.setPosition(sp.x, sp.z, Math.PI);
      this.startMission('A01');
    };
    if (hadSave) Screens.confirm(this, i18n.lang === 'es' ? 'Ya existe un expediente guardado. ¿Comenzar una investigación nueva? (Tu progreso anterior se conservará como copia de respaldo.)' : 'A saved case file already exists. Start a new investigation? (Your previous progress will be kept as a backup copy.)', go);
    else go();
  }

  fastTravel(id: SectorId) {
    if (this.levelsOn && this.scene) { this.toast(i18n.lang === 'es' ? 'Modo niveles: avanzas escena por escena. Termina las tareas de este nivel.' : 'Level mode: you move scene by scene. Finish this level’s tasks.', 'warn'); return false; }
    const s = SECTORS.find(x => x.id === id)!;
    if (s.lockedUntil && this.state.rewards.codes.length < 3) { this.toast(t('nullLocked'), 'warn'); return false; }
    const w = toWorld(s.cx, s.cy);
    const p = this.campus.collision.nearestFree(w.x, w.z, 0.5, 30);
    if (!p) return false;
    this.fadeIn();
    this.player.setPosition(p.x, p.z, this.player.facing);
    this.v.cam.x = p.x; this.v.cam.z = p.z;
    this.audio.build();
    this.ambient.ring(p.x, p.z, '#00E5FF'); this.ambient.sparks(p.x, p.z, 1, '#00E5FF', 16);
    return true;
  }

  // ——————————————————— Interfaz ———————————————————
  say(lines: string[], done?: () => void, _lumi = false) { this.hud.dialog(lines, done); }
  speak(line: string) { this.irisTalking = Math.min(6, line.length * 0.05); this.audio.iris(line, i18n.lang); }
  toast(msg: string, kind: 'info' | 'good' | 'warn' = 'info') { this.hud.toast(msg, kind); }
  setModal(m: Modal) { this.modal?.close(); this.modal = m; this.player.target = null; }
  clearModal() { this.modal = null; }

  openMap() { if (this.mode !== 'play') return; this.mode = 'map'; this.hud.show(false); this.mapView.open(); }
  closeMap() { this.mapView.close(); this.mode = 'play'; this.hud.show(true); }
  openCourses() { this.setModal(Screens.openCourses(this)); }
  openInventory() { this.setModal(Screens.openInventory(this)); }
  openPause() { this.setModal(Screens.openPause(this)); }

  showMenu() {
    this.fadeIn();
    this.mode = 'menu';
    this.hud.show(false);
    this.v.tint = 'sunset';
    this.audio.setMood('menu');
    this.menuEl = Screens.mainMenu(this);
  }
  closeMenu() { this.menuEl?.remove(); this.menuEl = null; }

  playIntro(short = false, done?: () => void) {
    this.closeMenu();
    this.mode = 'intro';
    this.hud.show(false);
    this.intro = new Intro(this, short, () => { this.intro = null; this.state.introSeen = true; this.persist(); done ? done() : this.showMenu(); });
  }

  setLang(l: Lang) {
    this.settings.lang = l; i18n.lang = l; this.state.lang = l; saveSettings(this.settings);
    this.hud.rebuild();
    if (this.mode === 'menu') { this.closeMenu(); this.menuEl = Screens.mainMenu(this); }
  }

  applyAccessibility() {
    const root = document.documentElement;
    root.style.setProperty('--scale', String(this.settings.textScale));
    root.classList.toggle('hc', this.settings.highContrast);
    root.classList.toggle('reduce-motion', this.settings.reduceMotion);
  }

  async persist() {
    if (this.showcase) return; // el modo concurso nunca sobrescribe el expediente real
    this.state.player = { x: this.player.lastSafe.x, z: this.player.lastSafe.z, rot: this.player.facing };
    const ok = await this.save.save(this.state);
    if (!ok) {
      console.warn('[save]', this.save.lastError);
      if (this.elapsed - this.saveWarnT > 60) { this.saveWarnT = this.elapsed; this.toast(i18n.lang === 'es' ? 'No se pudo guardar en este dispositivo; se reintentará automáticamente' : 'Could not save on this device; retrying automatically', 'warn'); }
    }
    return ok;
  }

  private bindGlobalKeys() {
    window.addEventListener('keydown', e => {
      if (this.mode === 'map' && (e.code === this.settings.keys.map || e.code === 'Escape')) { e.preventDefault(); this.closeMap(); }
    });
    document.getElementById('game')!.addEventListener('click', () => this.audio.unlock());
    window.addEventListener('pointerdown', () => this.audio.unlock(), { once: true });
    window.addEventListener('keydown', () => this.audio.unlock(), { once: true });
    window.addEventListener('beforeunload', () => { if (this.mode === 'play') this.persist(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && this.mode === 'play') this.persist(); });
  }

  locText(x: Loc) { return L(x); }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(' '); const out: string[] = []; let cur = '';
  for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > max && cur) { out.push(cur); cur = w; } else cur = tt; }
  if (cur) out.push(cur); return out;
}

/** Comentario de Lumi después de hablar con cada personaje. */
function lumiComment(id: string, lang: 'es' | 'en') {
  const c: Record<string, [string, string]> = {
    quishpe: ['La Dra. Quishpe confía en ti. ¡Vamos!', 'Dr. Quishpe trusts you. Let’s go!'],
    mateo: ['Mateo sabe de escáneres. Recuerda: círculo rojo = pulsa Q.', 'Mateo knows scanners. Remember: red circle = press Q.'],
    cevallos: ['«¿Cómo sabemos que pasó?» Me encanta esa pregunta.', '"How do we know it happened?" I love that question.'],
    valeria: ['Valeria tiene razón: lo espectacular necesita pruebas.', 'Valeria is right: spectacular claims need proof.'],
    luis: ['Don Luis conoce el colegio mejor que nadie.', 'Don Luis knows the school better than anyone.'],
  };
  const v = c[id] ?? ['¡Sigamos!', 'Let’s keep going!'];
  return lang === 'es' ? v[0] : v[1];
}

function CHAPTERS_GOAL(ci: number, lang: 'es' | 'en') { return CHAPTERS[Math.min(ci, CHAPTERS.length - 1)].goal[lang].toLowerCase(); }

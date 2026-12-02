/**
 * Game Engine — bucle principal, estados y orquestación de todos los sistemas (versión 2D caricatura).
 */
import { View, recommendProfile } from '../render/View';
import { T, INK } from '../render/Toon';
import { Input } from './Input';
import { Campus2D, type Entity, type Interactable } from '../world/Campus2D';
import { SECTORS, SPAWN_PX, TREES, toWorld, type SectorId } from '../world/CampusLayout';
import { Ambient } from '../world/Ambient';
import { Mobs } from '../world/Mobs';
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
import { Hud } from '../ui/Hud';
import { openEvidencePanel } from '../ui/EvidencePanel';
import { openBoard } from '../ui/Board';
import { runChallenge } from '../ui/Challenge';
import * as Screens from '../ui/Screens';
import { MapView } from '../ui/MapView';
import { Intro } from '../cinematic/Intro';
import { Showcase } from '../ui/Showcase';
import type { Modal } from '../ui/dom';

export type GameMode = 'loading' | 'intro' | 'menu' | 'play' | 'map' | 'custom';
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
  integrity = 100;
  private invuln = 0;
  private lastHit = -99;
  private scanCd = 0;
  private noticeT = 0;
  private camFocus: { x: number; z: number; zoom: number; until: number } | null = null;
  private clickMark: { x: number; z: number; t: number } | null = null;
  recommended = { profile: 'balanced' as Settings['gfx'], reason: '' };
  version = '0.6.0';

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
    };
    this.mobs.onNotice = () => { if (this.elapsed - this.noticeT > 4) { this.noticeT = this.elapsed; this.audio.glitch(); } };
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
    }
    if (this.mode !== 'loading') this.ambient.update(dt, this.player.pos);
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
    if (this.clickMark && tt - this.clickMark.t < 0.6) {
      const a = 1 - (tt - this.clickMark.t) / 0.6;
      ctx.strokeStyle = `rgba(0,229,255,${a})`; ctx.lineWidth = 3 * T.px; ctx.beginPath(); ctx.ellipse(this.clickMark.x, this.clickMark.z, 0.6 + (1 - a), 0.45 + (1 - a) * 0.7, 0, 0, Math.PI * 2); ctx.stroke();
    }
    const vis = v.visible(10);
    const ents: Entity[] = [];
    const pushVis = (list: Entity[]) => { for (const e of list) if (e.x + e.r > vis.x0 && e.x - e.r < vis.x1 && e.z + e.r > vis.z0 && e.z - e.r < vis.z1) ents.push(e); };
    pushVis(this.campus.entities);
    pushVis(this.ambient.entities());
    if (this.mode === 'play' || this.mode === 'map') pushVis(this.mobs.entities());
    if (this.mission) pushVis(this.mission.allEntities());
    if (this.intro) pushVis(this.intro.entities());
    const showPlayer = this.mode !== 'menu';
    if (showPlayer) ents.push({ x: this.player.pos.x, z: this.player.pos.z + 0.01, r: 2, draw: (c, t2) => this.player.draw(c, t2, 1.55) });
    if (showPlayer && this.mode !== 'map') ents.push({ x: this.iris.x, z: this.iris.z, r: 2, draw: (c, t2) => drawIris(c, this.iris.x, this.iris.z - this.iris.h * 0.62, t2, this.irisTalking > 0, Math.sign(this.player.pos.x - this.iris.x)) });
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
    if (this.mode === 'map') this.mapView.drawWorld(ctx);
    // etiqueta de la reconstrucción (pantalla)
    v.screenTransform();
    this.ambient.drawOverlay(ctx, v, tt);
    if (this.mode === 'play' && !this.modal) this.drawWaypoint(ctx);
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

  private updatePlay(dt: number) {
    const blocked = !!this.modal;
    const look = this.input.consumeLook();
    if (!blocked && look.wheel) this.userZoom = Math.max(0.9, Math.min(2.8, this.userZoom * (1 - look.wheel * 0.1)));
    const click = this.input.consumeClick();
    if (click && !blocked) {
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
    if (jump) { this.audio.jump(); this.ambient.dust(this.player.pos.x, this.player.pos.z + 0.1, 5); }
    this.followCamera(dt);
    this.state.stats.playTimeMs += dt * 1000;
    if (this.mission && !this.mission.prog.completed) this.mission.prog.timeMs += dt * 1000;

    this.nearest = this.findInteractable();
    if (!blocked) {
      if (this.input.pressed('interact') && this.nearest) this.interact(this.nearest);
      if (this.input.pressed('scan')) this.useScanner();
      if (this.input.pressed('board')) this.openBoard();
      if (this.input.pressed('map')) this.openMap();
      if (this.input.pressed('files')) this.openCourses();
      if (this.input.pressed('inventory')) this.openInventory();
      if (this.input.pressed('pause')) this.openPause();
    } else this.input.clearPressed();
    if (!this.hud.moved && Math.hypot(this.player.vel.x, this.player.vel.z) > 1) this.moveTime += dt;
    if (this.moveTime > 0.8) this.hud.moved = true;
    this.updateMobs(dt, blocked);
    this.missionTick();
    this.hud.update(dt);
    this.hud.updateHint();
    this.autosaveT += dt;
    if (this.autosaveT > 45) { this.autosaveT = 0; this.persist(); }
  }

  // ——————————————————— Criaturas NULL ———————————————————
  private updateMobs(dt: number, blocked: boolean) {
    this.invuln = Math.max(0, this.invuln - dt); this.scanCd = Math.max(0, this.scanCd - dt);
    const m = this.mission, p = m?.prog;
    this.mobs.mode = this.settings.mobs;
    this.mobs.active = !!(m && p && !p.completed && !p.boardSolved && p.phase >= 2);
    this.mobs.home = m ? m.anomalyPos : null;
    if (!blocked) this.mobs.update(dt, { x: this.player.pos.x, z: this.player.pos.z, y: this.player.y }, this.invuln > 0 || this.player.dodgeT > 0);
    if (this.elapsed - this.lastHit > 3 && this.integrity < 100) this.integrity = Math.min(100, this.integrity + 8 * dt);
    this.hud.setIntegrity(this.integrity, this.mobs.active && this.settings.mobs !== 'off');
  }

  private hurt(dmg: number, from: { x: number; z: number }) {
    if (this.showcase) dmg = Math.round(dmg / 2);
    this.integrity = Math.max(this.showcase ? 15 : 0, this.integrity - dmg);
    this.lastHit = this.elapsed; this.invuln = 1.2;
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

  /** Punto al que debe ir el jugador ahora mismo (o null si la siguiente acción no es caminar). */
  objectiveTarget(): { x: number; z: number } | null {
    const m = this.mission;
    const ops = this.campus.interactables.find(i => i.kind === 'ops')!.pos;
    if (!m) return ops;
    const p = m.prog;
    if (p.completed) return p.phase >= 10 ? ops : null;
    if (p.phase <= 3) return m.anomalyPos;
    if (p.phase === 4) {
      let best: { x: number; z: number } | null = null, bd = Infinity;
      for (const e of m.evidences) if (e.visible && !p.collected.includes(e.def.id)) { const d = dist(e.pos, this.player.pos); if (d < bd) { bd = d; best = e.pos; } }
      return best ?? m.anomalyPos;
    }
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
    ctx.fillStyle = '#F0F6FF'; ctx.fillText(`${d} m`, x, y + 33);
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
    const p = this.player.pos;
    const side = Math.sin(this.player.facing) >= 0 ? -1 : 1;
    const tx = p.x + side * 1.1, tz = p.z - 0.4;
    const k = 1 - Math.exp(-3.5 * dt);
    this.iris.x += (tx - this.iris.x) * k; this.iris.z += (tz - this.iris.z) * k;
    this.iris.h = 3.8 + Math.sin(this.elapsed * 1.6) * 0.15 + this.player.y;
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
  private allInteractables() { return [...this.campus.interactables.filter(i => i.enabled), ...(this.mission?.interactables() ?? [])]; }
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
      case 'nullGate':
        this.audio.error();
        this.say([t('nullLocked'), i18n.lang === 'es' ? 'Cuando recuperes los tres códigos, aquí comenzará el Protocolo Omega.' : 'Once you recover all three codes, the Omega Protocol will begin here.']);
        break;
    }
  }

  useScanner() {
    if (this.scanCd > 0) return;
    this.scanCd = 0.9;
    this.player.play('scan', 1.1);
    if (this.mobs.pulse(this.player.pos.x, this.player.pos.z, 7) > 0) this.v.shake = this.settings.reduceMotion ? 0 : 0.15;
    this.ambient.ring(this.player.pos.x, this.player.pos.z, '#00E5FF'); this.ambient.sparks(this.player.pos.x, this.player.pos.z, 1.6, '#00E5FF', 10);
    this.audio.scan();
    this.hud.scanFx();
    if (!this.mission) { this.toast(i18n.lang === 'es' ? 'Sin anomalías activas en el rango del escáner' : 'No active anomalies in scanner range'); return; }
    const res = this.mission.scan(this.player.pos);
    if (res.revealed.length) {
      this.audio.reveal();
      res.revealed.forEach(e => { this.toast(`${t('hiddenRevealed')}: ${L(e.title)}`, 'good'); const o = this.mission!.evidences.find(x => x.def.id === e.id)!; this.ambient.sparks(o.pos.x, o.pos.z, 1, '#00E5FF', 24); this.ambient.ring(o.pos.x, o.pos.z, '#00E5FF'); });
      this.say([i18n.lang === 'es' ? 'El escáner reveló algo que no se veía a simple vista. ¿Qué podría aportar a tu hipótesis?' : 'The scanner revealed something invisible to the naked eye. What could it add to your hypothesis?']);
      this.persist();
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
          prog.collected.push(eid); this.audio.pickup(); this.player.play('pickup'); this.state.rewards.points += 20; this.mission!.syncVisibility(); this.persist();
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
        this.say([i18n.lang === 'es' ? 'Excelente. Tu red de evidencias es coherente y la afirmación de NULL quedó refutada.' : 'Excellent. Your evidence network is coherent and NULL\'s claim has been refuted.',
          i18n.lang === 'es' ? 'Antes de reconstruir, el comité quiere comprobar tu razonamiento. Abre el desafío en el núcleo de la anomalía (E) o en la terminal.' : 'Before rebuilding, the committee wants to test your reasoning. Open the challenge at the anomaly core (E) or the terminal.'],
          () => this.startChallenge());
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
      this.say([
        i18n.lang === 'es' ? 'Reconstrucción estabilizada. Puedes recorrerla: recuerda que es una recreación interpretativa, no una fotografía del pasado.' : 'Reconstruction stabilized. You can walk through it: remember it is an interpretive recreation, not a photograph of the past.',
        i18n.lang === 'es' ? `Fragmento de archivo ${rw.fragment} recuperado. Nuevos documentos disponibles en el Archivo Histórico.` : `Archive fragment ${rw.fragment} recovered. New documents available in the Historical Archive.`,
      ], () => { prog.phase = 10; this.persist(); if (this.showcase) this.showcase.goStep(5); else this.setModal(Screens.openResults(this)); });
    }
  }

  private missionTick() {
    const m = this.mission; if (!m) return;
    const p = m.prog;
    if (p.phase === 2 && dist(m.anomalyPos, this.player.pos) < 30) {
      p.phase = 3; this.audio.glitch();
      this.say([i18n.lang === 'es' ? 'Ahí está la anomalía. NULL alteró la reconstrucción del Laboratorio Alpha. Explora y examina cada objeto con E.' : 'There\'s the anomaly. NULL altered Laboratory Alpha\'s reconstruction. Explore and examine each object with E.']);
      this.audio.setMood('investigate');
    }
    if (p.phase === 3 && p.collected.length > 0) p.phase = 4;
    if (p.phase === 4 && m.essentialCollected()) {
      p.phase = 5;
      this.say([i18n.lang === 'es' ? 'Tienes todas las evidencias esenciales. ¿Qué evidencia respalda directamente cada conclusión? Abre el tablero con Tab.' : 'You have all the essential evidence. Which evidence directly supports each conclusion? Open the board with Tab.']);
    }
    if (p.phase === 4 && p.collected.length >= 5 && !p.revealed.length && !this.hintedScan) {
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
    this.mission = new MissionRuntime(def, this.campus, prog, i18n.lang);
    this.enterPlay();
    if (prog.phase <= 1) {
      const brief = () => { prog.phase = 2; this.persist(); this.say(def.briefing[i18n.lang]); };
      if (this.showcase) brief(); else { Screens.openHowTo(this, brief); }
    } else if (prog.phase === 7 && !prog.completed) {
      this.say([i18n.lang === 'es' ? 'Tu tablero ya está resuelto. Continuemos con el desafío de razonamiento.' : 'Your board is already solved. Let\'s continue with the reasoning challenge.'], () => this.startChallenge());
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
  say(lines: string[], done?: () => void) { this.hud.dialog(lines, done); }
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

/**
 * Game Engine — bucle principal, estados y orquestación de todos los sistemas.
 */
import * as THREE from 'three';
import { Renderer, recommendProfile } from './Renderer';
import { Input } from './Input';
import { CameraRig } from './CameraRig';
import { Campus, type Interactable } from '../world/CampusBuilder';
import { SECTORS, SPAWN_PX, toWorld, type SectorId } from '../world/CampusLayout';
import { Player } from '../player/Player';
import { createIris } from '../world/Props';
import { AudioSystem } from '../systems/Audio';
import { PerfMonitor } from '../systems/Perf';
import { SaveSystem } from '../systems/Save';
import { loadSettings, saveSettings, type Settings } from '../systems/Settings';
import { i18n, t, L, PHASES } from '../systems/I18n';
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

export class Game {
  settings: Settings = loadSettings();
  r!: Renderer;
  input!: Input;
  cam!: CameraRig;
  campus!: Campus;
  player!: Player;
  iris!: ReturnType<typeof createIris>;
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
  clock = new THREE.Clock();
  elapsed = 0;
  nearest: Interactable | null = null;
  irisTalking = 0;
  private menuCamT = 0;
  private autosaveT = 0;
  private seenQuestions = new Set<string>();
  recommended = { profile: 'balanced' as Settings['gfx'], reason: '' };
  version = '0.1.0';

  async boot(onProgress: (p: number, msg: string) => void) {
    const t0 = performance.now();
    i18n.lang = this.settings.lang;
    this.applyAccessibility();
    const canvas = document.getElementById('game') as HTMLCanvasElement;
    onProgress(0.1, 'WebGL');
    this.r = new Renderer(canvas, this.settings.gfx);
    this.recommended = recommendProfile(this.r.gl);
    onProgress(0.25, 'Campus');
    this.campus = new Campus({ shadows: true, treeDetail: this.settings.gfx === 'performance' ? 0 : 1 });
    this.r.scene.add(this.campus.root);
    this.input = new Input(canvas, this.settings);
    this.input.canLock = () => this.mode === 'play' && !this.modal && !document.querySelector('.modal');
    this.cam = new CameraRig(this.r.camera);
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
    this.player = new Player(this.state.appearance);
    this.r.scene.add(this.player.root);
    this.player.onFootstep = run => this.audio.footstep(run);
    this.player.onRecover = () => this.toast(i18n.lang === 'es' ? 'Posición recuperada' : 'Position recovered');
    const sp = toWorld(SPAWN_PX.x, SPAWN_PX.y);
    this.player.setPosition(sp.x, sp.z, Math.PI);
    this.iris = createIris();
    this.r.scene.add(this.iris.group);
    this.hud = new Hud(this);
    this.mapView = new MapView(this);
    this.campus.setNullUnlocked(this.state.rewards.codes.length >= 3);
    this.bindGlobalKeys();
    this.r.renderer.compile(this.r.scene, this.r.camera);
    onProgress(1, 'OK');
    this.perf.loadMs = performance.now() - t0;
    this.r.renderer.setAnimationLoop(() => this.frame());
  }

  // ——————————————————— Ciclo principal ———————————————————
  private frame() {
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;
    this.perf.tick();
    this.input.update();
    this.campus.update(this.elapsed);
    this.mission?.update(dt, this.elapsed);
    switch (this.mode) {
      case 'intro': this.intro?.update(dt); break;
      case 'menu': this.updateMenuCamera(dt); break;
      case 'play': this.updatePlay(dt); break;
      case 'map': this.mapView.update(dt); break;
      case 'custom': this.updateCustomCamera(dt); break;
    }
    this.updateIris(dt);
    this.r.followShadow(this.player.pos.x, this.player.pos.z);
    this.r.render();
    this.perf.sample(this.r.renderer.info.render, this.r.profile, this.r.scale);
    if (this.perf.samples.length && this.elapsed % 2 < dt) this.r.adaptResolution(this.perf.avgMs);
    this.hud.updatePerf(this.perf, this.r);
    this.showcase?.update(dt);
  }

  private updatePlay(dt: number) {
    const blocked = !!this.modal;
    const look = this.input.consumeLook();
    if (!blocked) this.cam.look(look.dx, look.dy, look.wheel);
    const { f, r } = this.cam.basis();
    const mv = new THREE.Vector2(f.x * this.input.moveY + r.x * this.input.moveX, f.y * this.input.moveY + r.y * this.input.moveX);
    const run = this.input.held('run');
    const jump = !blocked && this.input.pressed('jump');
    const crouchTap = !blocked && this.input.pressed('crouch');
    this.player.update(dt, mv, run, jump, this.input.held('crouch'), crouchTap, this.campus.collision, blocked);
    if (jump) this.audio.jump();
    this.cam.update(dt, this.player.pos, this.player.y, this.campus.collision, this.player.crouching);
    this.state.stats.playTimeMs += dt * 1000;
    if (this.mission && !this.mission.prog.completed) this.mission.prog.timeMs += dt * 1000;

    // interacción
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
    this.missionTick();
    this.hud.update(dt);
    this.autosaveT += dt;
    if (this.autosaveT > 45) { this.autosaveT = 0; this.persist(); }
  }

  private updateIris(dt: number) {
    this.irisTalking = Math.max(0, this.irisTalking - dt);
    const p = this.player.pos;
    const off = new THREE.Vector3(-0.9, 2.2 + Math.sin(this.elapsed * 1.6) * 0.12, -0.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.player.facing);
    const target = new THREE.Vector3(p.x + off.x, this.player.y + off.y, p.z + off.z);
    this.iris.group.position.lerp(target, 1 - Math.exp(-4 * dt));
    this.iris.update(this.elapsed, this.irisTalking > 0);
    this.iris.group.visible = this.mode === 'play' || this.mode === 'custom' || this.mode === 'intro';
  }

  private menuAnchor = new THREE.Vector3();
  private updateMenuCamera(dt: number) {
    this.menuCamT += dt * (this.settings.reduceMotion ? 0.01 : 0.04);
    const a = this.menuCamT, R = 95;
    this.r.camera.position.set(Math.cos(a) * R, 48 + Math.sin(a * 0.7) * 6, Math.sin(a) * R + 10);
    this.menuAnchor.set(Math.cos(a * 0.5) * 8, 0, 4);
    this.r.camera.lookAt(this.menuAnchor);
  }

  private updateCustomCamera(_dt: number) {
    const p = this.player.pos;
    const f = this.player.facing;
    this.r.camera.position.set(p.x + Math.sin(f) * 3.2 + Math.cos(f) * 0.9, 1.6, p.z + Math.cos(f) * 3.2 - Math.sin(f) * 0.9);
    this.r.camera.lookAt(p.x, 1.05, p.z);
    this.player.update(0.016, new THREE.Vector2(), false, false, false, false, this.campus.collision, true);
  }

  // ——————————————————— Interacción ———————————————————
  private findInteractable(): Interactable | null {
    const list = [...this.campus.interactables.filter(i => i.enabled), ...(this.mission?.interactables() ?? [])];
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
    this.player.play('scan', 1.1);
    this.audio.scan();
    this.hud.scanFx();
    if (!this.mission) { this.toast(i18n.lang === 'es' ? 'Sin anomalías activas en el rango del escáner' : 'No active anomalies in scanner range'); return; }
    const res = this.mission.scan(this.player.pos);
    if (res.revealed.length) {
      this.audio.reveal();
      res.revealed.forEach(e => this.toast(`${t('hiddenRevealed')}: ${L(e.title)}`, 'good'));
      this.say([i18n.lang === 'es' ? 'El escáner reveló algo que no se veía a simple vista. ¿Qué podría aportar a tu hipótesis?' : 'The scanner revealed something invisible to the naked eye. What could it add to your hypothesis?']);
      this.persist();
    } else if (res.nearby.length) {
      this.toast(i18n.lang === 'es' ? `${res.nearby.length} objetos investigables en rango` : `${res.nearby.length} investigable objects in range`);
    } else {
      const d = this.mission.anomalyPos.distanceTo(this.player.pos);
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
        if (!prog.collected.includes(eid)) { prog.collected.push(eid); this.audio.pickup(); this.player.play('pickup'); this.toast(`${t('collected')}: ${eid}`, 'good'); this.state.rewards.points += 20; this.mission!.syncVisibility(); this.persist(); }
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
    this.mission.syncVisibility();
    this.cam.shake = this.settings.reduceMotion ? 0 : 0.4;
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
    if (p.phase === 2 && m.anomalyPos.distanceTo(this.player.pos) < 30) {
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
    this.r.scene.add(this.mission.root);
    this.enterPlay();
    if (prog.phase <= 1) {
      this.say(def.briefing[i18n.lang], () => { prog.phase = 2; this.persist(); this.toast(L(PHASES[1]), 'good'); });
    } else if (prog.phase === 7 && !prog.completed) {
      this.say([i18n.lang === 'es' ? 'Tu tablero ya está resuelto. Continuemos con el desafío de razonamiento.' : 'Your board is already solved. Let\'s continue with the reasoning challenge.'], () => this.startChallenge());
    }
    this.audio.setMood(prog.phase >= 3 ? 'investigate' : 'explore');
    this.persist();
  }

  enterPlay() {
    this.closeMenu();
    this.mode = 'play';
    this.cam.mode = 'follow';
    this.r.setTimeOfDay('day');
    this.hud.show(true);
    this.cam.snapBehind(this.player.facing);
    this.input.requestLock();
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
    this.player.setPosition(p.x, p.z, this.player.facing);
    this.audio.build();
    return true;
  }

  // ——————————————————— Interfaz ———————————————————
  say(lines: string[], done?: () => void) { this.hud.dialog(lines, done); }
  speak(line: string) { this.irisTalking = Math.min(6, line.length * 0.05); this.audio.iris(line, i18n.lang); }
  toast(msg: string, kind: 'info' | 'good' | 'warn' = 'info') { this.hud.toast(msg, kind); }
  setModal(m: Modal) { this.modal?.close(); this.modal = m; this.input.releaseLock(); }
  clearModal() { this.modal = null; if (this.mode === 'play') setTimeout(() => { if (!this.modal) this.input.requestLock(); }, 50); }

  openMap() { if (this.mode !== 'play') return; this.mode = 'map'; this.hud.show(false); this.input.releaseLock(); this.mapView.open(); }
  closeMap() { this.mapView.close(); this.mode = 'play'; this.hud.show(true); this.input.requestLock(); }
  openCourses() { this.setModal(Screens.openCourses(this)); }
  openInventory() { this.setModal(Screens.openInventory(this)); }
  openPause() { this.setModal(Screens.openPause(this)); }

  showMenu() {
    this.mode = 'menu';
    this.hud.show(false);
    this.input.releaseLock();
    this.r.setTimeOfDay('sunset');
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
    if (this.r) this.r.setBloomStrength(this.settings.reduceFlashes ? 0.25 : 0.55);
  }

  async persist() {
    if (this.showcase) return; // el modo concurso nunca sobrescribe el expediente real
    this.state.player = { x: this.player.lastSafe.x, z: this.player.lastSafe.z, rot: this.player.facing };
    const ok = await this.save.save(this.state);
    if (!ok) this.toast('Error de guardado: ' + this.save.lastError, 'warn');
    return ok;
  }

  private bindGlobalKeys() {
    window.addEventListener('keydown', e => {
      if (this.mode === 'map' && (e.code === this.settings.keys.map || e.code === 'Escape')) { e.preventDefault(); this.closeMap(); }
    });
    document.getElementById('game')!.addEventListener('click', () => { this.audio.unlock(); if (this.mode === 'play' && !this.modal) this.input.requestLock(); });
    window.addEventListener('pointerdown', () => this.audio.unlock(), { once: true });
    window.addEventListener('keydown', () => this.audio.unlock(), { once: true });
    window.addEventListener('beforeunload', () => { if (this.mode === 'play') this.persist(); });
  }

  locText(x: Loc) { return L(x); }
}

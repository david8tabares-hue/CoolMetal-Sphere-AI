/**
 * Mission Manager / Investigation Engine — objetos de la misión en el mundo,
 * fases 1–10, escáner y consecuencias visibles de las decisiones.
 */
import * as THREE from 'three';
import { COURT, toWorld } from '../world/CampusLayout';
import type { Campus, Interactable } from '../world/CampusBuilder';
import { addOutline, createAnomaly, digSquare, evidenceModel } from '../world/Props';
import { PALETTE } from '../world/Materials';
import { Reconstruction } from '../world/Reconstruction';
import type { EvidenceDef, MissionDef } from './types';
import type { MissionProgress } from './GameState';

export interface EvidenceObj { def: EvidenceDef; group: THREE.Group; outline: { set: (v: boolean) => void }; inter: Interactable; beacon: THREE.Mesh }

export class MissionRuntime {
  root = new THREE.Group();
  evidences: EvidenceObj[] = [];
  anomaly: ReturnType<typeof createAnomaly>;
  anomalyPos: THREE.Vector3;
  recon: Reconstruction;
  scanT = 0;
  private scanRing: THREE.Mesh;
  private scanOrigin = new THREE.Vector3();

  constructor(public def: MissionDef, private campus: Campus, public prog: MissionProgress, lang: 'es' | 'en') {
    const a = toWorld(...def.anomaly.px);
    this.anomalyPos = new THREE.Vector3(a.x, 0, a.z);
    this.anomaly = createAnomaly();
    this.anomaly.group.position.copy(this.anomalyPos);
    this.root.add(this.anomaly.group);
    const courtRot = -THREE.MathUtils.degToRad(COURT.rot);
    const cc = toWorld(COURT.cx, COURT.cy);
    this.recon = new Reconstruction(new THREE.Vector3(cc.x, 0.12, cc.z), courtRot, def.reconstruction.disclaimer[lang]);
    this.root.add(this.recon.group);

    for (const ev of def.evidences) {
      const w = toWorld(...ev.px);
      const g = new THREE.Group(); g.position.set(w.x, 0.12, w.z);
      const model = evidenceModel(ev.model);
      if (ev.model !== 'postholes' && ev.model !== 'document') model.position.y += 0.35;
      g.add(model);
      if (ev.model !== 'document') g.add(digSquare(ev.site === 'B' ? 0x7fe0d2 : PALETTE.alpha, ev.model === 'postholes' ? 8 : 1.6));
      if (ev.model !== 'postholes' && ev.model !== 'document') {
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0x1b2433, metalness: 0.6, roughness: 0.4 }));
        ped.position.y = 0.15; g.add(ped);
      }
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4, 6, 1, true), new THREE.MeshBasicMaterial({ color: ev.manipulated ? PALETTE.nullRed : PALETTE.alpha, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
      beacon.position.y = 2.6; g.add(beacon);
      const outline = addOutline(model, ev.manipulated ? PALETTE.nullRed : PALETTE.cyan);
      this.root.add(g);
      const inter: Interactable = { id: ev.id, kind: 'evidence', pos: g.position.clone(), radius: ev.model === 'postholes' ? 3 : 2.2, label: ev.title, enabled: true, object: g };
      this.evidences.push({ def: ev, group: g, outline, inter, beacon });
      if (ev.model !== 'postholes') campus.collision.add({ type: 'circle', x: w.x, z: w.z, r: ev.model === 'document' ? 0.45 : 0.5, tag: 'mission' });
    }
    this.scanRing = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64), new THREE.MeshBasicMaterial({ color: PALETTE.cyan, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.scanRing.rotation.x = -Math.PI / 2; this.scanRing.visible = false; this.root.add(this.scanRing);
    this.syncVisibility();
    if (prog.reconstruction !== 'none') this.recon.build(prog.reconstruction === 'full' ? 'full' : 'partial');
  }

  isVisible(ev: EvidenceDef) { return !ev.hidden || this.prog.revealed.includes(ev.id); }

  syncVisibility() {
    for (const e of this.evidences) {
      const vis = this.isVisible(e.def);
      e.group.visible = vis && !(this.prog.reconstruction === 'full');
      e.inter.enabled = vis;
      e.beacon.visible = vis && !this.prog.collected.includes(e.def.id);
    }
    this.anomaly.group.visible = this.prog.reconstruction !== 'full';
  }

  interactables(): Interactable[] { return this.evidences.filter(e => e.inter.enabled && e.group.visible).map(e => e.inter); }

  /** Activa el escáner: revela evidencias ocultas cercanas y resalta objetos relevantes. */
  scan(origin: THREE.Vector3): { revealed: EvidenceDef[]; nearby: EvidenceDef[] } {
    this.scanT = 6; this.scanOrigin.copy(origin);
    this.scanRing.position.set(origin.x, 0.2, origin.z); this.scanRing.visible = true;
    const revealed: EvidenceDef[] = [], nearby: EvidenceDef[] = [];
    for (const e of this.evidences) {
      const d = e.group.position.distanceTo(origin);
      if (d > 22) continue;
      if (e.def.hidden && !this.prog.revealed.includes(e.def.id)) { this.prog.revealed.push(e.def.id); revealed.push(e.def); }
      nearby.push(e.def);
    }
    this.syncVisibility();
    return { revealed, nearby };
  }

  update(dt: number, t: number) {
    this.anomaly.update(t, this.prog.boardSolved);
    if (this.scanT > 0) {
      this.scanT -= dt;
      const age = 6 - this.scanT;
      const r = Math.min(22, age * 26);
      this.scanRing.scale.setScalar(r); this.scanRing.visible = age < 1.2;
      (this.scanRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.8 - age * 0.6);
      for (const e of this.evidences) e.outline.set(e.group.visible && e.group.position.distanceTo(this.scanOrigin) < r);
      if (this.scanT <= 0) this.evidences.forEach(e => e.outline.set(false));
    }
    for (const e of this.evidences) { e.beacon.rotation.y = t; (e.beacon.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(t * 3) * 0.15; }
    if (this.def.evidences.find(e => e.model === 'document')) {
      const doc = this.evidences.find(e => e.def.model === 'document');
      const holo = doc?.group.children[0]?.userData.holo as THREE.ShaderMaterial | undefined;
      if (holo) holo.uniforms.uTime.value = t;
    }
    this.recon.update(dt);
  }

  essentialCollected() { return this.def.evidences.filter(e => e.essential).every(e => this.prog.collected.includes(e.id)); }

  dispose() {
    this.root.removeFromParent();
    this.campus.collision.colliders = this.campus.collision.colliders.filter(c => c.tag !== 'mission');
  }
}

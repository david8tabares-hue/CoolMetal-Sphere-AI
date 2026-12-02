/**
 * Historical Simulation Manager — reconstrucción holográfica progresiva.
 * Las estructuras aparecen de abajo hacia arriba (uReveal); NPCs holográficos realizan
 * actividades. Siempre se muestra una advertencia de "recreación interpretativa".
 */
import * as THREE from 'three';
import { holoMaterial, PALETTE } from './Materials';
import { textSprite } from './Props';

interface Npc { g: THREE.Group; kind: 'grind' | 'carry' | 'fire' | 'herd' | 'hunt'; base: THREE.Vector3; phase: number }

export class Reconstruction {
  group = new THREE.Group();
  private mats: THREE.ShaderMaterial[] = [];
  private npcs: Npc[] = [];
  private t = 0;
  private buildT = 0;
  quality: 'full' | 'partial' = 'full';
  active = false;
  private glitchMeshes: THREE.Object3D[] = [];

  constructor(private center: THREE.Vector3, private rotY: number, private disclaimer: string) {
    this.group.position.copy(center); this.group.rotation.y = rotY; this.group.visible = false;
  }

  private mat(color: number, op = 0.65) { const m = holoMaterial(color, Math.min(1, op * 1.3 + 0.25), true); m.uniforms.uReveal.value = -1; this.mats.push(m); return m; }

  build(quality: 'full' | 'partial') {
    this.quality = quality;
    this.group.clear(); this.mats = []; this.npcs = []; this.glitchMeshes = [];
    const amber = PALETTE.alpha, ice = PALETTE.ice;
    // —— Sitio A: aldea agrícola (norte del Laboratorio Alpha, z negativo) ——
    const hutMat = this.mat(amber, 0.7), roofMat = this.mat(0xffd28a, 0.55);
    for (let h = 0; h < 9; h++) {
      const x = ((h % 3) - 1) * 6, z = -14 + (Math.floor(h / 3) - 1) * 5.5;
      const missing = quality === 'partial' && h % 2 === 1;
      const hut = new THREE.Group(); hut.position.set(x, 0, z);
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.9, 1.8, 14, 1, true), hutMat); wall.position.y = 0.9; hut.add(wall);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.8, 14, 1, true), roofMat); roof.position.y = 2.7; hut.add(roof);
      if (missing) { hut.scale.y = 0.3; this.glitchMeshes.push(hut); }
      this.group.add(hut);
    }
    // Granero / vasijas
    const jarMat = this.mat(0xffb070, 0.8);
    for (let i = 0; i < 6; i++) { const j = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), jarMat); j.scale.y = 1.3; j.position.set(10 + (i % 3) * 1, 0.5, -16 + Math.floor(i / 3) * 1); this.group.add(j); }
    // Campos de cultivo (franjas)
    const fieldMat = this.mat(0x9be07a, 0.5);
    if (quality === 'full') for (let r = 0; r < 10; r++) {
      const row = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, 9), fieldMat); row.position.set(-12 + r * 0.9, 0.3, -14); this.group.add(row);
    }
    // Corral
    const penMat = this.mat(ice, 0.5);
    const pen = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.06, 4, 24), penMat); pen.rotation.x = Math.PI / 2; pen.position.set(10, 0.6, -10); this.group.add(pen);
    // —— Sitio B: campamento estacional (sur, z positivo) ——
    const tentMat = this.mat(0x7fe0d2, 0.6);
    for (let i = 0; i < 3; i++) {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.4, 5, 1, true), tentMat); tent.position.set(-5 + i * 5, 1.2, 14 + (i % 2) * 2); this.group.add(tent);
    }
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 6), this.mat(PALETTE.alert, 0.9)); fire.position.set(0, 0.45, 12); this.group.add(fire);
    // —— NPCs holográficos ——
    const npcMat = this.mat(ice, 0.8);
    const spawn = (kind: Npc['kind'], x: number, z: number) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.8, 4, 8), npcMat); body.position.y = 0.75; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), npcMat); head.position.y = 1.5; g.add(head);
      if (kind === 'carry') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.3), jarMat); b.position.set(0, 1.85, 0); g.add(b); }
      if (kind === 'hunt') { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.8), npcMat); sp.position.set(0.3, 1, 0); sp.rotation.z = 0.2; g.add(sp); }
      g.position.set(x, 0, z); this.group.add(g);
      this.npcs.push({ g, kind, base: new THREE.Vector3(x, 0, z), phase: Math.random() * 6 });
    };
    spawn('grind', 2.5, -11); spawn('carry', -3, -18); spawn('herd', 10, -10); spawn('grind', -7, -12.5);
    spawn('carry', 7, -17); spawn('fire', 1, 11); spawn('hunt', -6, 17); spawn('hunt', 6, 18);
    if (quality === 'partial') this.npcs.splice(1, 4).forEach(n => this.group.remove(n.g));
    // Advertencia permanente
    const label = textSprite(this.disclaimer, quality === 'full' ? '#F2A33A' : '#FF8A34');
    label.position.set(0, 7, 0); this.group.add(label);
    const label2 = textSprite(this.disclaimer, quality === 'full' ? '#F2A33A' : '#FF8A34');
    label2.position.set(0, 6, 22); label2.scale.multiplyScalar(0.8); this.group.add(label2);
    this.buildT = 0; this.active = true; this.group.visible = true;
  }

  clear() { this.active = false; this.group.visible = false; }

  update(dt: number) {
    if (!this.active) return;
    this.t += dt; this.buildT += dt;
    const reveal = Math.min(9, -1 + this.buildT * 2.2);
    for (const m of this.mats) { m.uniforms.uTime.value = this.t; m.uniforms.uReveal.value = reveal; }
    for (const n of this.npcs) {
      const p = this.t + n.phase;
      switch (n.kind) {
        case 'grind': n.g.rotation.x = Math.sin(p * 3) * 0.25; break;
        case 'carry': n.g.position.set(n.base.x + Math.sin(p * 0.4) * 4, 0, n.base.z + Math.cos(p * 0.4) * 1.5); n.g.rotation.y = Math.cos(p * 0.4) > 0 ? Math.PI / 2 : -Math.PI / 2; n.g.position.y = Math.abs(Math.sin(p * 4)) * 0.05; break;
        case 'fire': n.g.rotation.y = p * 0.3; n.g.scale.y = 0.85 + Math.sin(p) * 0.03; break;
        case 'herd': n.g.position.set(n.base.x + Math.cos(p * 0.5) * 2.6, 0, n.base.z + Math.sin(p * 0.5) * 2.6); n.g.rotation.y = -p * 0.5; break;
        case 'hunt': n.g.position.x = n.base.x + Math.sin(p * 0.3) * 3; n.g.rotation.y = Math.sin(p * 0.3) > 0 ? 1.4 : -1.4; break;
      }
    }
    if (this.quality === 'partial') for (const gm of this.glitchMeshes) gm.visible = Math.sin(this.t * 9 + gm.position.x) > -0.3;
  }

  get worldCenter() { return this.center; }
  get rotation() { return this.rotY; }
}

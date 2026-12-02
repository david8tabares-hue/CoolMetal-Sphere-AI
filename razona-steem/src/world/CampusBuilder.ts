/**
 * Campus Manager — construye el Colegio Educar 2000 (versión 2045) a partir de CampusLayout.
 * Modelos 100 % procedurales y originales (no se usa la foto como textura).
 */
import * as THREE from 'three';
import {
  BUILDINGS, COURT, DOMES, FIELD, HUB, KIOSKS, PARKING, PATHS, PERIMETER_PX, SECTORS, TREES, m, toWorld,
  type BoxBuilding, type SectorId,
} from './CampusLayout';
import { CollisionWorld } from './Collision';
import { canvasTexture, holoMaterial, makeMaterials, PALETTE, type Mats } from './Materials';

export interface Interactable {
  id: string; kind: 'ops' | 'training' | 'archive' | 'nullGate' | 'evidence' | 'anomaly' | 'beacon';
  pos: THREE.Vector3; radius: number; label: { es: string; en: string }; sector?: SectorId; enabled: boolean;
  object?: THREE.Object3D;
}

const DOME_COLORS: Record<string, number> = { blue: 0x5d8fc9, yellow: 0xe3d49a, black: 0x2a2e36, pink: 0xc48b97, green: 0x8db898, white: 0xe4e7ea };

export class Campus {
  root = new THREE.Group();
  collision = new CollisionWorld();
  interactables: Interactable[] = [];
  animated: { update: (t: number) => void }[] = [];
  holoMats: THREE.ShaderMaterial[] = [];
  nullBarrier!: THREE.Mesh;
  mats: Mats;
  sectorBeacons = new Map<SectorId, THREE.Group>();
  bounds = new THREE.Box3();

  constructor(private quality: { shadows: boolean; treeDetail: number }) {
    this.mats = makeMaterials();
    this.build();
  }

  private build() {
    this.buildGround();
    this.buildSurroundings();
    this.buildPerimeter();
    this.buildPaths();
    this.buildCourt();
    this.buildField();
    for (const b of BUILDINGS) this.buildBox(b);
    this.buildHub();
    for (const d of DOMES) this.buildDome(d);
    this.buildKiosks();
    this.buildParking();
    this.buildTrees();
    this.buildTech();
    this.root.traverse(o => {
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        if (mesh.userData.noShadow) return;
        mesh.castShadow = this.quality.shadows && !mesh.userData.noCast;
        mesh.receiveShadow = this.quality.shadows;
      }
    });
    this.bounds.setFromObject(this.root);
  }

  // ——— Terreno ———
  private buildGround() {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), this.mats.grass);
    g.rotation.x = -Math.PI / 2; g.position.set(0, 0, 0); g.receiveShadow = true;
    this.root.add(g);
    // perímetro como polígono → zona de césped interna un poco más clara
    const shape = new THREE.Shape(PERIMETER_PX.map(([x, y]) => { const w = toWorld(x, y); return new THREE.Vector2(w.x, -w.z); }));
    const inner = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ map: (this.mats.grass.map as THREE.Texture).clone(), color: 0xc8e0b0, roughness: 0.95 }));
    (inner.material as THREE.MeshStandardMaterial).map!.repeat.set(0.25, 0.25);
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.01;
    this.root.add(inner);
    this.collision.setPerimeter(PERIMETER_PX.map(([x, y]) => toWorld(x, y)));
  }

  /** Contexto urbano exterior de baja densidad (no jugable). */
  private buildSurroundings() {
    const road = new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.9 });
    const roads: [number, number, number, number, number][] = [
      [600, 170, 1400, 60, -2], [1185, 800, 60, 1300, 3], [600, 1480, 1400, 50, -8], [-20, 760, 1300, 30, 0],
    ];
    for (const [cx, cy, w, h, rot] of roads) {
      const p = toWorld(cx, cy);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(m(w), m(h)), road);
      mesh.rotation.set(-Math.PI / 2, 0, -THREE.MathUtils.degToRad(rot)); mesh.position.set(p.x, 0.015, p.z);
      this.root.add(mesh);
    }
    // casas vecinas con techo naranja (oeste) y bodegas (norte) — volumetría simple
    const roofOrange = new THREE.MeshStandardMaterial({ color: 0xc8643c, roughness: 0.8 });
    const houses: [number, number, number, number][] = [[200, 240, 90, 80], [330, 270, 80, 60], [100, 360, 80, 70], [210, 370, 80, 80], [330, 380, 80, 80], [70, 540, 70, 80], [50, 690, 70, 70], [330, 500, 90, 70]];
    for (const [x, y, w, h] of houses) {
      const p = toWorld(x, y);
      const body = new THREE.Mesh(new THREE.BoxGeometry(m(w), 4, m(h)), this.mats.wallPlain);
      body.position.set(p.x, 2, p.z); this.root.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(m(w), m(h)) * 0.75, 2.2, 4), roofOrange);
      roof.position.set(p.x, 5.1, p.z); roof.rotation.y = Math.PI / 4; roof.scale.set(m(w) / Math.max(m(w), m(h)), 1, m(h) / Math.max(m(w), m(h)));
      this.root.add(roof);
    }
    const ware: [number, number, number, number][] = [[860, 60, 150, 90], [1100, 60, 140, 120], [500, 60, 260, 80]];
    for (const [x, y, w, h] of ware) {
      const p = toWorld(x, y);
      const b = new THREE.Mesh(new THREE.BoxGeometry(m(w), 6, m(h)), this.mats.concrete);
      b.position.set(p.x, 3, p.z); this.root.add(b);
    }
  }

  private buildPerimeter() {
    const pts = PERIMETER_PX.map(([x, y]) => toWorld(x, y));
    const postGeo = new THREE.BoxGeometry(0.18, 2.2, 0.18);
    const posts: THREE.Matrix4[] = [];
    const barrierMat = new THREE.MeshBasicMaterial({ color: PALETTE.cyan, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false });
    const railMat = this.mats.glowCyan;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b.x - a.x, b.z - a.z), ang = Math.atan2(b.z - a.z, b.x - a.x);
      const n = Math.max(1, Math.round(len / 5));
      for (let k = 0; k < n; k++) {
        const t = k / n; posts.push(new THREE.Matrix4().makeTranslation(a.x + (b.x - a.x) * t, 1.1, a.z + (b.z - a.z) * t));
      }
      const mid = new THREE.Vector3((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.2), barrierMat);
      panel.position.set(mid.x, 1.1, mid.z); panel.rotation.y = -ang; panel.userData.noShadow = true;
      this.root.add(panel);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), railMat);
      rail.position.set(mid.x, 2.2, mid.z); rail.rotation.y = -ang; rail.userData.noShadow = true;
      this.root.add(rail);
      const low = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.12), this.mats.fence);
      low.position.set(mid.x, 0.5, mid.z); low.rotation.y = -ang; this.root.add(low);
    }
    const inst = new THREE.InstancedMesh(postGeo, this.mats.fence, posts.length);
    posts.forEach((mm, i) => inst.setMatrixAt(i, mm));
    this.root.add(inst);
  }

  private ribbon(pts: [number, number][], width: number, mat: THREE.Material, y: number) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = toWorld(...pts[i]), b = toWorld(...pts[i + 1]);
      const len = Math.hypot(b.x - a.x, b.z - a.z) + m(width) * 0.5;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, m(width)), mat);
      mesh.rotation.set(-Math.PI / 2, 0, -Math.atan2(b.z - a.z, b.x - a.x));
      mesh.position.set((a.x + b.x) / 2, y, (a.z + b.z) / 2); mesh.renderOrder = 1;
      this.root.add(mesh);
      const j = new THREE.Mesh(new THREE.CircleGeometry(m(width) / 2, 16), mat);
      j.rotation.x = -Math.PI / 2; j.position.set(b.x, y, b.z); j.renderOrder = 1; this.root.add(j);
    }
  }
  private buildPaths() {
    for (const mtl of [this.mats.dirt, this.mats.paved]) { mtl.polygonOffset = true; mtl.polygonOffsetFactor = -2; mtl.polygonOffsetUnits = -2; mtl.depthWrite = false; }
    for (const p of PATHS) this.ribbon(p.pts, p.width, p.kind === 'dirt' ? this.mats.dirt : this.mats.paved, p.kind === 'dirt' ? 0.02 : 0.03);
  }

  private buildCourt() {
    const c = toWorld(COURT.cx, COURT.cy), W = m(COURT.w), H = m(COURT.h);
    const tex = canvasTexture(512, 900, g => {
      g.fillStyle = '#8e8a84'; g.fillRect(0, 0, 512, 900);
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${120 + Math.random() * 60 | 0},${118 + Math.random() * 50 | 0},${110 + Math.random() * 40 | 0},0.35)`; g.fillRect(Math.random() * 512, Math.random() * 900, 2, 2); }
      // franjas de colores visibles en la foto (norte)
      ['#d9c24a', '#d9c24a', '#c9b245'].forEach((col, i) => { g.fillStyle = col; g.fillRect(120 + i * 34, 60, 24, 120); });
      // canchas
      const court = (x: number, y: number, w: number, h: number, col: string, line: string) => {
        g.fillStyle = col; g.fillRect(x, y, w, h); g.strokeStyle = line; g.lineWidth = 4; g.strokeRect(x, y, w, h);
        g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
        g.beginPath(); g.arc(x + w / 2, y + h / 2, 30, 0, Math.PI * 2); g.stroke();
      };
      court(90, 240, 300, 260, '#6f8fa8', '#f0f6ff');
      court(70, 540, 340, 300, '#a87070', '#f0f6ff');
      // patrón holográfico de excavación (Laboratorio Alpha)
      g.strokeStyle = 'rgba(242,163,58,0.55)'; g.lineWidth = 2;
      for (let x = 20; x < 512; x += 40) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, 890); g.stroke(); }
      for (let y = 10; y < 900; y += 40) { g.beginPath(); g.moveTo(10, y); g.lineTo(502, y); g.stroke(); }
    });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, H), [this.mats.concrete, this.mats.concrete, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), this.mats.concrete, this.mats.concrete, this.mats.concrete]);
    slab.position.set(c.x, 0.06, c.z); slab.rotation.y = -THREE.MathUtils.degToRad(COURT.rot);
    this.root.add(slab);
    // aros de baloncesto (colisionadores pequeños)
    for (const dz of [-H * 0.36, H * 0.36]) {
      const pole = new THREE.Group();
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2), this.mats.trim); p.position.y = 1.6; pole.add(p);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.06), new THREE.MeshStandardMaterial({ color: 0xf0f6ff, transparent: true, opacity: 0.6 })); board.position.set(0, 3.2, 0.25); pole.add(board);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.02, 6, 16), this.mats.glowAlert); ring.rotation.x = Math.PI / 2; ring.position.set(0, 2.9, 0.5); pole.add(ring);
      const local = new THREE.Vector3(0, 0, dz).applyAxisAngle(new THREE.Vector3(0, 1, 0), slab.rotation.y);
      pole.position.set(c.x + local.x, 0, c.z + local.z);
      pole.rotation.y = slab.rotation.y + (dz > 0 ? Math.PI : 0);
      this.root.add(pole);
      this.collision.add({ type: 'circle', x: pole.position.x, z: pole.position.z, r: 0.2 });
    }
  }

  private buildField() {
    const c = toWorld(FIELD.cx, FIELD.cy);
    const tex = canvasTexture(512, 340, g => {
      g.fillStyle = '#4f8a3c'; g.fillRect(0, 0, 512, 340);
      for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, 0, 32, 340); }
      g.strokeStyle = 'rgba(240,246,255,0.8)'; g.lineWidth = 4; g.strokeRect(12, 12, 488, 316);
      g.beginPath(); g.moveTo(256, 12); g.lineTo(256, 328); g.stroke(); g.beginPath(); g.arc(256, 170, 40, 0, Math.PI * 2); g.stroke();
      g.strokeRect(12, 100, 60, 140); g.strokeRect(440, 100, 60, 140);
    });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(m(FIELD.w), m(FIELD.h)), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
    f.rotation.set(-Math.PI / 2, 0, -THREE.MathUtils.degToRad(FIELD.rot)); f.position.set(c.x, 0.02, c.z); this.root.add(f);
    for (const s of [-1, 1]) {
      const goal = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: 0xf0f6ff });
      for (const zz of [-1.8, 1.8]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2), mat); post.position.set(0, 1, zz); goal.add(post); }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6), mat); bar.rotation.x = Math.PI / 2; bar.position.y = 2; goal.add(bar);
      const local = new THREE.Vector3(s * m(FIELD.w) / 2 * 0.95, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), -THREE.MathUtils.degToRad(FIELD.rot));
      goal.position.set(c.x + local.x, 0, c.z + local.z); goal.rotation.y = -THREE.MathUtils.degToRad(FIELD.rot);
      this.root.add(goal);
      for (const zz of [-1.8, 1.8]) {
        const pp = new THREE.Vector3(0, 0, zz).applyAxisAngle(new THREE.Vector3(0, 1, 0), goal.rotation.y).add(goal.position);
        this.collision.add({ type: 'circle', x: pp.x, z: pp.z, r: 0.15 });
      }
    }
  }

  private gableGeo(w: number, d: number, h: number) {
    // prisma triangular: cumbrera a lo largo de Z (d)
    const s = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.4, 0), new THREE.Vector2(w / 2 + 0.4, 0), new THREE.Vector2(0, h)]);
    const geo = new THREE.ExtrudeGeometry(s, { depth: d + 0.8, bevelEnabled: false });
    geo.translate(0, 0, -(d + 0.8) / 2);
    return geo;
  }

  private buildBox(b: BoxBuilding) {
    const c = toWorld(b.cx, b.cy), W = m(b.w), D = m(b.h), rot = -THREE.MathUtils.degToRad(b.rot ?? 0);
    const g = new THREE.Group(); g.position.set(c.x, 0, c.z); g.rotation.y = rot;
    const longX = W > D;
    const wallTex = (this.mats.wall.map as THREE.Texture).clone(); wallTex.needsUpdate = true;
    wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(Math.max(1, Math.round(Math.max(W, D) / 6)), 1);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, b.height, D), wallMat);
    body.position.y = b.height / 2; g.add(body);
    // base oscura + franja LED (2045)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, 0.5, D + 0.1), this.mats.trim); plinth.position.y = 0.25; g.add(plinth);
    const sectorColor = b.sector ? new THREE.Color(SECTORS.find(s => s.id === b.sector)!.color) : new THREE.Color(PALETTE.cyan);
    const led = new THREE.Mesh(new THREE.BoxGeometry(W + 0.14, 0.07, D + 0.14), new THREE.MeshBasicMaterial({ color: sectorColor }));
    led.position.y = b.height - 0.2; led.userData.noShadow = true; g.add(led);
    if (b.roof === 'gable') {
      const roof = new THREE.Mesh(this.gableGeo(longX ? D : W, longX ? W : D, 2.2), this.mats.roof);
      roof.position.y = b.height; if (longX) roof.rotation.y = Math.PI / 2; g.add(roof);
      // paneles solares
      const panelMat = new THREE.MeshStandardMaterial({ color: 0x14233d, metalness: 0.8, roughness: 0.25, emissive: 0x0a1a33 });
      const panel = new THREE.Mesh(new THREE.BoxGeometry((longX ? D : W) * 0.35, 0.05, (longX ? W : D) * 0.7), panelMat);
      panel.position.set(-(longX ? D : W) * 0.22, b.height + 1.1, 0); panel.rotation.z = Math.atan2(2.2, (longX ? D : W) / 2);
      const pg = new THREE.Group(); pg.add(panel); if (longX) pg.rotation.y = Math.PI / 2; g.add(pg);
    } else {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.3, D + 0.3), this.mats.trim); cap.position.y = b.height + 0.15; g.add(cap);
    }
    this.root.add(g);
    this.collision.add({ type: 'box', x: c.x, z: c.z, hw: W / 2 + 0.05, hd: D / 2 + 0.05, rot: -rot, tag: b.id });
  }

  private buildHub() {
    const c = toWorld(HUB.cx, HUB.cy), L = m(HUB.armLength), Wd = m(HUB.armWidth), H = HUB.height;
    const g = new THREE.Group(); g.position.set(c.x, 0, c.z);
    const angles = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]; // norte, sureste, suroeste (ángulos en XZ)
    for (const a of angles) {
      const arm = new THREE.Group(); arm.rotation.y = -a;
      const body = new THREE.Mesh(new THREE.BoxGeometry(L, H, Wd), this.mats.wall); body.position.set(L / 2, H / 2, 0); arm.add(body);
      const roof = new THREE.Mesh(this.gableGeo(Wd, L, 1.8), this.mats.roof); roof.rotation.y = Math.PI / 2; roof.position.set(L / 2, H, 0); arm.add(roof);
      const led = new THREE.Mesh(new THREE.BoxGeometry(L, 0.08, Wd + 0.12), this.mats.glowCyan); led.position.set(L / 2, H - 0.25, 0); led.userData.noShadow = true; arm.add(led);
      g.add(arm);
      const cx = c.x + Math.cos(a) * L / 2, cz = c.z + Math.sin(a) * L / 2;
      this.collision.add({ type: 'box', x: cx, z: cz, hw: L / 2, hd: Wd / 2, rot: a, tag: 'hub' });
    }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(Wd * 0.75, Wd * 0.75, H + 1.5, 6), this.mats.wallPlain); core.position.y = (H + 1.5) / 2; g.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(Wd * 0.78, 0.08, 6, 6), this.mats.glowCyan); ring.rotation.x = Math.PI / 2; ring.position.y = H + 1.4; g.add(ring);
    // holograma: globo del archivo histórico
    const holo = holoMaterial(PALETTE.cyan, 0.7); this.holoMats.push(holo);
    const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 2), holo); globe.position.y = H + 5; globe.userData.noShadow = true; g.add(globe);
    const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.25, 1)), new THREE.LineBasicMaterial({ color: PALETTE.cyan, transparent: true, opacity: 0.5 }));
    wire.position.y = H + 5; g.add(wire);
    this.animated.push({ update: t => { globe.rotation.y = t * 0.3; wire.rotation.y = -t * 0.2; globe.position.y = wire.position.y = H + 5 + Math.sin(t) * 0.25; } });
    this.root.add(g);
    this.collision.add({ type: 'circle', x: c.x, z: c.z, r: Wd * 0.75 });
    // Terminal de operaciones (Sector 01) frente al ala norte
    const tpos = toWorld(HUB.cx - 40, HUB.cy - 78);
    this.addTerminal('ops', new THREE.Vector3(tpos.x, 0, tpos.z), PALETTE.cyan, { es: 'Central de Operaciones', en: 'Operations Centre' }, 'S01', Math.PI * 0.1);
  }

  private buildDome(d: (typeof DOMES)[number]) {
    const c = toWorld(d.cx, d.cy), R = m(d.r);
    const col = DOME_COLORS[d.tint];
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, metalness: 0.15, flatShading: true });
    const g = new THREE.Group(); g.position.set(c.x, 0, c.z);
    if (d.sides) {
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 2.6, d.sides), this.mats.wallPlain); wall.position.y = 1.3; g.add(wall);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(R * 1.08, R * 0.55, d.sides), mat); roof.position.y = 2.6 + R * 0.275; g.add(roof);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.18, R * 0.18, 0.4, d.sides), this.mats.trim); cap.position.y = 2.6 + R * 0.55; g.add(cap);
    } else {
      const lod = new THREE.LOD();
      const hi = new THREE.Mesh(new THREE.SphereGeometry(R, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), mat);
      const lo = new THREE.Mesh(new THREE.SphereGeometry(R, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat);
      lod.addLevel(hi, 0); lod.addLevel(lo, 70); lod.position.y = 0.6; g.add(lod);
      // estructura geodésica
      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.SphereGeometry(R * 1.005, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2)), new THREE.LineBasicMaterial({ color: 0x1b2433, transparent: true, opacity: 0.35 }));
      wire.position.y = 0.6; g.add(wire);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.6, 20), this.mats.trim); base.position.y = 0.3; g.add(base);
    }
    const sectorCol = d.sector ? SECTORS.find(s => s.id === d.sector)!.color : '#00E5FF';
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.05, 0.05, 4, 32), new THREE.MeshBasicMaterial({ color: sectorCol }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.62; ring.userData.noShadow = true; g.add(ring);
    // puerta luminosa orientada al centro del racimo
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2), new THREE.MeshBasicMaterial({ color: sectorCol, transparent: true, opacity: 0.6 }));
    door.position.set(0, 1.1, R + 0.02); door.userData.noShadow = true;
    const doorG = new THREE.Group(); doorG.add(door);
    doorG.rotation.y = Math.atan2(-(c.x), -(c.z)) ; g.add(doorG);
    this.root.add(g);
    this.collision.add({ type: 'circle', x: c.x, z: c.z, r: R + 0.1, tag: d.id === 'null' ? 'nullDome' : undefined });
    if (d.id === 'null') this.buildNullCore(c.x, c.z, R);
  }

  private buildNullCore(x: number, z: number, R: number) {
    // Barrera NULL: cilindro rojo distorsionado alrededor del domo blanco (zona restringida)
    const holo = holoMaterial(PALETTE.nullRed, 0.9); this.holoMats.push(holo);
    const barrier = new THREE.Mesh(new THREE.CylinderGeometry(R + 4, R + 4, 9, 32, 1, true), holo);
    barrier.position.set(x, 4.5, z); barrier.userData.noShadow = true;
    this.root.add(barrier); this.nullBarrier = barrier;
    this.collision.add({ type: 'circle', x, z, r: R + 4, tag: 'nullBarrier' });
    const shards = new THREE.Group();
    for (let i = 0; i < 18; i++) {
      const s = new THREE.Mesh(new THREE.TetrahedronGeometry(0.3 + Math.random() * 0.5), this.mats.glowNull);
      const a = Math.random() * Math.PI * 2, r = R + 1 + Math.random() * 2.5;
      s.position.set(Math.cos(a) * r, 1 + Math.random() * 6, Math.sin(a) * r); shards.add(s);
    }
    shards.position.set(x, 0, z); this.root.add(shards);
    this.animated.push({ update: t => { shards.rotation.y = t * 0.15; shards.children.forEach((c, i) => { c.rotation.x = t + i; c.position.y += Math.sin(t * 2 + i) * 0.004; }); } });
    const gatePos = new THREE.Vector3(x + R + 5.5, 0, z - 1);
    this.interactables.push({ id: 'nullGate', kind: 'nullGate', pos: gatePos, radius: 3, label: { es: 'Núcleo NULL', en: 'NULL Core' }, sector: 'S07', enabled: true });
  }

  addTerminal(id: string, pos: THREE.Vector3, color: number, label: { es: string; en: string }, sector: SectorId, rotY = 0) {
    const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 1.1, 8), this.mats.trim); base.position.y = 0.55; g.add(base);
    const holo = holoMaterial(color, 0.9); this.holoMats.push(holo);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), holo); screen.position.set(0, 1.8, 0); screen.userData.noShadow = true; g.add(screen);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.35, 0.8, 12, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
    beam.position.y = 1.2; beam.userData.noShadow = true; g.add(beam);
    const light = new THREE.PointLight(color, 3, 7, 2); light.position.y = 1.8; g.add(light);
    this.animated.push({ update: t => { screen.rotation.y = Math.sin(t * 0.6) * 0.15; } });
    this.root.add(g);
    this.collision.add({ type: 'circle', x: pos.x, z: pos.z, r: 0.6 });
    const kind = id as Interactable['kind'];
    this.interactables.push({ id, kind, pos: pos.clone(), radius: 2.4, label, sector, enabled: true, object: g });
    return g;
  }

  private buildKiosks() {
    const canopy = new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.6, side: THREE.DoubleSide });
    for (const k of KIOSKS) {
      const c = toWorld(k.cx, k.cy), S = m(k.size);
      const g = new THREE.Group(); g.position.set(c.x, 0, c.z); g.rotation.y = 0.3;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(S * 0.75, 1.2, 4, 1, true), canopy); roof.rotation.y = Math.PI / 4; roof.position.y = 3; g.add(roof);
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5), this.mats.trim); p.position.set(dx * S * 0.45, 1.25, dz * S * 0.45); g.add(p);
        const wp = new THREE.Vector3(dx * S * 0.45, 0, dz * S * 0.45).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.3).add(g.position);
        this.collision.add({ type: 'circle', x: wp.x, z: wp.z, r: 0.12 });
      }
      this.root.add(g);
    }
  }

  private buildParking() {
    const c = toWorld(PARKING.cx, PARKING.cy);
    const tex = canvasTexture(512, 90, g => {
      g.fillStyle = '#4a4e56'; g.fillRect(0, 0, 512, 90);
      g.strokeStyle = '#f0f6ff'; g.lineWidth = 3;
      for (let x = 10; x < 512; x += 36) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 60); g.stroke(); }
      g.fillStyle = '#00E5FF'; for (let x = 22; x < 500; x += 108) g.fillRect(x, 66, 14, 14);
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(m(PARKING.w), m(PARKING.h)), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    p.rotation.set(-Math.PI / 2, 0, -THREE.MathUtils.degToRad(PARKING.rot)); p.position.set(c.x, 0.03, c.z); this.root.add(p);
    // cargadores eléctricos 2045
    for (let i = 0; i < 4; i++) {
      const lx = -m(PARKING.w) / 2 + 3 + i * (m(PARKING.w) - 6) / 3;
      const pos = new THREE.Vector3(lx, 0, m(PARKING.h) / 2 - 0.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), -THREE.MathUtils.degToRad(PARKING.rot)).add(new THREE.Vector3(c.x, 0, c.z));
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 0.3), this.mats.trim); ch.position.set(pos.x, 0.7, pos.z); this.root.add(ch);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.32), this.mats.glowCyan); glow.position.set(pos.x, 1.2, pos.z); this.root.add(glow);
      this.collision.add({ type: 'circle', x: pos.x, z: pos.z, r: 0.3 });
    }
  }

  private buildTrees() {
    const n = TREES.length;
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.6, 6); trunkGeo.translate(0, 1.3, 0);
    const crownGeo = new THREE.IcosahedronGeometry(2.4, this.quality.treeDetail); crownGeo.translate(0, 4.2, 0);
    const crown2Geo = new THREE.IcosahedronGeometry(1.8, this.quality.treeDetail); crown2Geo.translate(0.8, 5.4, 0.4);
    const trunks = new THREE.InstancedMesh(trunkGeo, this.mats.trunk, n);
    const crowns = new THREE.InstancedMesh(crownGeo, this.mats.leaves, n);
    const crowns2 = new THREE.InstancedMesh(crown2Geo, this.mats.leavesDark, n);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    TREES.forEach(([x, y, sc], i) => {
      const w = toWorld(x, y);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (i * 2.39) % (Math.PI * 2));
      s.set(sc, sc * (0.9 + ((i * 37) % 10) / 40), sc); p.set(w.x, 0, w.z);
      mtx.compose(p, q, s);
      trunks.setMatrixAt(i, mtx); crowns.setMatrixAt(i, mtx); crowns2.setMatrixAt(i, mtx);
      this.collision.add({ type: 'circle', x: w.x, z: w.z, r: 0.35 * sc });
    });
    this.root.add(trunks, crowns, crowns2);
    // arbustos/hierba alta instanciados para dar densidad (sin colisión)
    const bushGeo = new THREE.IcosahedronGeometry(0.6, 0);
    const bushes = new THREE.InstancedMesh(bushGeo, this.mats.leavesDark, 140);
    let k = 0, guard = 0;
    while (k < 140 && guard++ < 4000) {
      const px = 20 + Math.random() * 1120, py = 230 + Math.random() * 1190;
      const w = toWorld(px, py);
      if (!this.collision.isFree(w.x, w.z, 1.2)) continue;
      const cc = toWorld(COURT.cx, COURT.cy);
      if (Math.abs(w.x - cc.x) < m(COURT.w) / 2 + 2 && Math.abs(w.z - cc.z) < m(COURT.h) / 2 + 2) continue;
      const ff = toWorld(FIELD.cx, FIELD.cy);
      if (Math.abs(w.x - ff.x) < m(FIELD.w) / 2 && Math.abs(w.z - ff.z) < m(FIELD.h) / 2) continue;
      const sc = 0.5 + Math.random() * 0.8;
      mtx.compose(p.set(w.x, 0.3 * sc, w.z), q.identity(), s.set(sc, sc * 0.7, sc));
      bushes.setMatrixAt(k++, mtx);
    }
    bushes.count = k; bushes.userData.noCast = true;
    this.root.add(bushes);
  }

  /** Elementos tecnológicos 2045: pantallas holográficas, pilares de luz, balizas de sector. */
  private buildTech() {
    // Terminal del Centro de Entrenamiento (S06)
    const tr = toWorld(838, 690);
    this.addTerminal('training', new THREE.Vector3(tr.x, 0, tr.z), 0xf0f6ff, { es: 'Centro de Entrenamiento', en: 'Training Centre' }, 'S06', Math.PI / 2);
    // Terminal del Archivo Histórico (S05)
    const ar = toWorld(628, 1020);
    this.addTerminal('archive', new THREE.Vector3(ar.x, 0, ar.z), 0x7fe0d2, { es: 'Archivo Histórico', en: 'Historical Archive' }, 'S05', -0.4);
    // Balizas de sector
    for (const s of SECTORS) {
      if (s.id === 'S07' || s.id === 'S01') continue;
      const p = toWorld(s.cx, s.cy);
      const col = new THREE.Color(s.color);
      const g = new THREE.Group(); g.position.set(p.x, 0, p.z);
      if (s.id === 'S02') g.position.set(toWorld(560, 640).x, 0, toWorld(560, 640).z);
      if (s.id === 'S03') g.position.set(toWorld(985, 560).x, 0, toWorld(985, 560).z);
      if (s.id === 'S04') g.position.set(toWorld(975, 800).x, 0, toWorld(975, 800).z);
      if (s.id === 'S05') g.position.set(toWorld(612, 1060).x, 0, toWorld(612, 1060).z);
      if (s.id === 'S06') g.position.set(toWorld(840, 640).x, 0, toWorld(840, 640).z);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.4, 8), this.mats.trim); pillar.position.y = 1.7; g.add(pillar);
      const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshBasicMaterial({ color: col })); top.position.y = 3.8; g.add(top);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 30, 6, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
      beam.position.y = 18; beam.userData.noShadow = true; g.add(beam);
      this.animated.push({ update: t => { top.rotation.y = t; top.position.y = 3.8 + Math.sin(t * 2) * 0.1; } });
      this.root.add(g); this.sectorBeacons.set(s.id, g);
      this.collision.add({ type: 'circle', x: g.position.x, z: g.position.z, r: 0.2 });
    }
    // Pantallas holográficas en el Laboratorio Beta y Omega (decorado ambiental, sin interacción)
    const screens: [number, number, number, number][] = [[960, 600, PALETTE.beta, 0.4], [990, 830, PALETTE.omega, 0], [1000, 960, PALETTE.omegaTeal, 1.5]];
    for (const [x, y, c, r] of screens) {
      const p = toWorld(x, y);
      const tex = canvasTexture(256, 160, g => {
        g.fillStyle = 'rgba(10,20,40,0.6)'; g.fillRect(0, 0, 256, 160);
        g.strokeStyle = '#' + new THREE.Color(c).getHexString(); g.lineWidth = 2; g.strokeRect(4, 4, 248, 152);
        g.font = 'bold 18px monospace'; g.fillStyle = g.strokeStyle; g.fillText('HISTORY PROTOCOL', 20, 34);
        for (let i = 0; i < 6; i++) { g.fillRect(20, 52 + i * 16, 40 + Math.random() * 170, 6); }
      });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.85 }));
      scr.position.set(p.x, 2.4, p.z); scr.rotation.y = r; scr.userData.noShadow = true; this.root.add(scr);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6), this.mats.trim); post.position.set(p.x, 0.8, p.z); this.root.add(post);
      this.collision.add({ type: 'circle', x: p.x, z: p.z, r: 0.2 });
    }
    // Farolas LED en caminos
    const lampPts: [number, number][] = [[470, 400], [460, 560], [560, 728], [760, 660], [820, 900], [790, 1100], [975, 700], [640, 1000], [380, 1150], [220, 900]];
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 4.2, 6), headGeo = new THREE.BoxGeometry(0.9, 0.08, 0.25);
    for (const [x, y] of lampPts) {
      const p = toWorld(x, y);
      if (!this.collision.isFree(p.x, p.z, 0.4)) continue;
      const pole = new THREE.Mesh(poleGeo, this.mats.trim); pole.position.set(p.x, 2.1, p.z);
      const head = new THREE.Mesh(headGeo, this.mats.glowCyan); head.position.set(p.x + 0.3, 4.2, p.z); head.userData.noShadow = true;
      this.root.add(pole, head);
      this.collision.add({ type: 'circle', x: p.x, z: p.z, r: 0.15 });
    }
  }

  setNullUnlocked(unlocked: boolean) {
    if (unlocked) this.collision.disabledTags.add('nullBarrier'); else this.collision.disabledTags.delete('nullBarrier');
    this.nullBarrier.visible = !unlocked;
  }

  update(t: number) {
    for (const a of this.animated) a.update(t);
    for (const h of this.holoMats) h.uniforms.uTime.value = t;
  }
}

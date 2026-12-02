/** Modelos procedurales de evidencias, IRIS, NULL y utilidades visuales. */
import * as THREE from 'three';
import { holoMaterial, PALETTE } from './Materials';

const flint = () => new THREE.MeshStandardMaterial({ color: 0x8a7f72, roughness: 0.35, metalness: 0.05, flatShading: true });
const wood = () => new THREE.MeshStandardMaterial({ color: 0x7a5534, roughness: 0.9 });
const clay = () => new THREE.MeshStandardMaterial({ color: 0xa8643c, roughness: 0.85 });
const bone = () => new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.7 });

export function evidenceModel(kind: string): THREE.Group {
  const g = new THREE.Group();
  switch (kind) {
    case 'sickle': {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 6, 20, Math.PI * 0.9), wood());
      handle.rotation.z = Math.PI * 0.05; g.add(handle);
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * 0.12 + i * 0.16;
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.025), flint());
        b.position.set(Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0); b.rotation.z = a + Math.PI / 2; g.add(b);
        const gloss = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.006, 0.026), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0.4 }));
        gloss.position.copy(b.position).multiplyScalar(0.92); gloss.rotation.copy(b.rotation); g.add(gloss);
      }
      g.rotation.x = -Math.PI / 2.4; g.position.y = 0.05;
      break;
    }
    case 'jar': {
      const pts = [[0, 0], [0.16, 0.01], [0.26, 0.12], [0.3, 0.3], [0.26, 0.5], [0.17, 0.6], [0.15, 0.66], [0.18, 0.7]].map(([x, y]) => new THREE.Vector2(x, y));
      const j = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), clay()); g.add(j);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.012, 4, 24), new THREE.MeshStandardMaterial({ color: 0x3a2418 })); band.rotation.x = Math.PI / 2; band.position.y = 0.35; g.add(band);
      for (let i = 0; i < 18; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 4), new THREE.MeshStandardMaterial({ color: 0x2a1a10 })); s.position.set((Math.random() - 0.5) * 0.4, 0.01, 0.3 + Math.random() * 0.2); g.add(s); }
      break;
    }
    case 'postholes': {
      const dark = new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 1 });
      for (let h = 0; h < 9; h++) {
        const cx = ((h % 3) - 1) * 2.4, cz = (Math.floor(h / 3) - 1) * 2.4;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const hole = new THREE.Mesh(new THREE.CircleGeometry(0.09, 8), dark); hole.rotation.x = -Math.PI / 2; hole.position.set(cx + Math.cos(a) * 0.9, 0.13, cz + Math.sin(a) * 0.9); g.add(hole);
        }
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 0.94, 24), new THREE.MeshBasicMaterial({ color: PALETTE.alpha, transparent: true, opacity: 0.4, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(cx, 0.135, cz); g.add(ring);
      }
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1), wood()); post.position.y = 0.55; g.add(post);
      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, 0.03), new THREE.MeshBasicMaterial({ color: PALETTE.alpha })); tag.position.y = 1.1; g.add(tag);
      break;
    }
    case 'pollen': {
      const cols = [0x6b4a2a, 0x8a6a3a, 0x5a6a3a, 0x9a8a4a, 0xc8b05a];
      cols.forEach((c, i) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })); s.position.y = 0.08 + i * 0.16; g.add(s); });
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.84, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.25, roughness: 0.1 })); tube.position.y = 0.42; g.add(tube);
      break;
    }
    case 'points': {
      for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 4), flint()); p.rotation.z = Math.PI / 2; p.position.set(-0.2 + i * 0.12, 0.03, (i % 2) * 0.1); g.add(p); }
      const stones = new THREE.MeshStandardMaterial({ color: 0x5a5a5a, roughness: 1, flatShading: true });
      for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.07), stones); s.position.set(0.5 + Math.cos(a) * 0.25, 0.05, Math.sin(a) * 0.25); g.add(s); }
      const ember = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12), new THREE.MeshBasicMaterial({ color: 0xff6a20 })); ember.rotation.x = -Math.PI / 2; ember.position.set(0.5, 0.02, 0); g.add(ember);
      break;
    }
    case 'bones': {
      for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.22, 3, 6), bone()); b.rotation.set(Math.PI / 2, 0, i * 0.9); b.position.set((Math.random() - 0.5) * 0.5, 0.03, (Math.random() - 0.5) * 0.4); g.add(b); }
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), bone()); skull.scale.set(1, 0.7, 1.5); skull.position.set(0.2, 0.05, 0.1); g.add(skull);
      const antler = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 4, 10, Math.PI), bone()); antler.position.set(0.2, 0.15, 0.1); g.add(antler);
      break;
    }
    case 'document': {
      const holo = holoMaterial(PALETTE.nullRed, 0.9);
      const tab = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), holo); tab.position.y = 1.3; g.add(tab);
      g.userData.holo = holo;
      for (let i = 0; i < 6; i++) { const line = new THREE.Mesh(new THREE.PlaneGeometry(0.2 + Math.random() * 0.5, 0.04), new THREE.MeshBasicMaterial({ color: i % 2 ? PALETTE.alert : PALETTE.ice, transparent: true, opacity: 0.8 })); line.position.set(-0.1, 1.7 - i * 0.14, 0.01); g.add(line); }
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.6, 6), new THREE.MeshStandardMaterial({ color: 0x1b2433, metalness: 0.6, roughness: 0.4 })); base.position.y = 0.3; g.add(base);
      break;
    }
  }
  return g;
}

/** Contorno luminoso (técnica de casco invertido) para objetos destacados por el escáner. */
export function addOutline(obj: THREE.Object3D, color: number) {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, transparent: true, opacity: 0.9, depthWrite: false });
  const outlines: THREE.Mesh[] = [];
  obj.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !m.userData.isOutline) {
      const out = new THREE.Mesh(m.geometry, mat); out.userData.isOutline = true; out.scale.setScalar(1.08); out.visible = false;
      out.castShadow = false; m.add(out); outlines.push(out);
    }
  });
  return { set: (v: boolean) => outlines.forEach(o => (o.visible = v)), mat };
}

/** Pedestal/área de excavación holográfica bajo cada evidencia. */
export function digSquare(color: number, size = 1.4) {
  const g = new THREE.Group();
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(size, 0.02, size)), new THREE.LineBasicMaterial({ color }));
  frame.position.y = 0.14; g.add(frame);
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.1, depthWrite: false }));
  fill.rotation.x = -Math.PI / 2; fill.position.y = 0.13; g.add(fill);
  return g;
}

/** IRIS: asistente holográfico minimalista (núcleo + anillos). */
export function createIris() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshBasicMaterial({ color: PALETTE.cyan }));
  g.add(core);
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), holoMaterial(PALETTE.cyan, 0.6)); g.add(shell);
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.36 + i * 0.08, 0.008, 4, 48), new THREE.MeshBasicMaterial({ color: i ? PALETTE.electric : PALETTE.ice, transparent: true, opacity: 0.8 }));
    g.add(r); rings.push(r);
  }
  const light = new THREE.PointLight(PALETTE.cyan, 2.5, 6, 2); g.add(light);
  return {
    group: g, shellMat: shell.material as THREE.ShaderMaterial,
    update(t: number, talking: boolean) {
      core.scale.setScalar(1 + (talking ? Math.abs(Math.sin(t * 14)) * 0.25 : Math.sin(t * 2) * 0.05));
      rings[0].rotation.set(t * 0.9, t * 0.5, 0); rings[1].rotation.set(-t * 0.6, 0, t * 0.8);
      shell.rotation.y = t * 0.4;
      (shell.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
    },
  };
}

/** Anomalía NULL: cúmulo de fragmentos rojos con distorsión moderada. */
export function createAnomaly() {
  const g = new THREE.Group();
  const shards: THREE.Mesh[] = [];
  const mat = new THREE.MeshBasicMaterial({ color: PALETTE.nullRed });
  const dark = new THREE.MeshBasicMaterial({ color: 0x10141b });
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.2 + Math.random() * 0.6, 0.05 + Math.random() * 0.3, 0.05), i % 3 ? mat : dark);
    s.position.set((Math.random() - 0.5) * 3, 0.6 + Math.random() * 3.2, (Math.random() - 0.5) * 3);
    s.userData.base = s.position.clone(); shards.push(s); g.add(s);
  }
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 6, 24, 1, true), holoMaterial(PALETTE.nullRed, 0.5)); pillar.position.y = 3; g.add(pillar);
  const light = new THREE.PointLight(PALETTE.nullRed, 4, 12, 2); light.position.y = 2; g.add(light);
  return {
    group: g,
    update(t: number, calm: boolean) {
      (pillar.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
      shards.forEach((s, i) => {
        const b = s.userData.base as THREE.Vector3;
        const jitter = calm ? 0 : (Math.sin(t * 13 + i * 7) > 0.92 ? 0.25 : 0);
        s.position.set(b.x + Math.sin(t + i) * 0.1 + jitter, b.y + Math.sin(t * 1.3 + i) * 0.15, b.z + Math.cos(t + i) * 0.1);
        s.rotation.y = t * 0.5 + i;
      });
    },
  };
}

/** Etiqueta de texto en 3D (sprite con canvas). */
export function textSprite(text: string, color = '#F0F6FF', bg = 'rgba(16,20,27,0.75)', width = 1024) {
  const c = document.createElement('canvas');
  const fs = 34, pad = 22;
  const g0 = c.getContext('2d')!; g0.font = `600 ${fs}px Inter, system-ui, sans-serif`;
  const words = text.split(' '); const lines: string[] = []; let cur = '';
  for (const w of words) { const test = cur ? cur + ' ' + w : w; if (g0.measureText(test).width > width - pad * 2) { lines.push(cur); cur = w; } else cur = test; }
  if (cur) lines.push(cur);
  c.width = width; c.height = lines.length * (fs + 10) + pad * 2;
  const g = c.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = color; g.lineWidth = 3; g.strokeRect(2, 2, c.width - 4, c.height - 4);
  g.font = `600 ${fs}px Inter, system-ui, sans-serif`; g.fillStyle = color; g.textBaseline = 'top';
  lines.forEach((l, i) => g.fillText(l, pad, pad + i * (fs + 10)));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  const scale = 0.006;
  sp.scale.set(c.width * scale, c.height * scale, 1);
  return sp;
}

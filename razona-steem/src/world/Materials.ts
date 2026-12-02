import * as THREE from 'three';

export const PALETTE = {
  graphite: 0x10141b, midnight: 0x111e33, electric: 0x3478ff, cyan: 0x00e5ff, ice: 0xf0f6ff, alert: 0xff8a34,
  alpha: 0xf2a33a, beta: 0x3478ff, omega: 0x9b6bff, omegaTeal: 0x2fd6c8, nullRed: 0xb0182b,
};

/** Textura procedural (canvas) — sin imágenes externas. */
export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!; draw(g);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeat[0], repeat[1]); }
  return tex;
}

function noiseFill(g: CanvasRenderingContext2D, w: number, h: number, base: [number, number, number], amp: number, n = 9000) {
  g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const v = (Math.random() - 0.5) * amp;
    g.fillStyle = `rgba(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v | 0},0.5)`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
}

export function makeMaterials() {
  const grass = canvasTexture(256, 256, g => {
    noiseFill(g, 256, 256, [70, 112, 52], 40, 14000);
    for (let i = 0; i < 600; i++) { g.strokeStyle = `rgba(${90 + Math.random() * 40},${130 + Math.random() * 40},60,0.35)`; g.beginPath(); const x = Math.random() * 256, y = Math.random() * 256; g.moveTo(x, y); g.lineTo(x + Math.random() * 3 - 1.5, y - 4); g.stroke(); }
  }, [60, 60]);
  const dirt = canvasTexture(128, 128, g => noiseFill(g, 128, 128, [128, 96, 72], 30, 5000), [1, 1]);
  const paved = canvasTexture(128, 128, g => {
    noiseFill(g, 128, 128, [150, 152, 158], 18, 3000);
    g.strokeStyle = 'rgba(60,64,72,0.35)'; g.lineWidth = 2;
    for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); }
  }, [1, 1]);
  const concrete = canvasTexture(256, 256, g => noiseFill(g, 256, 256, [168, 166, 160], 22, 8000), [8, 14]);
  const roof = canvasTexture(128, 128, g => {
    noiseFill(g, 128, 128, [150, 152, 150], 16, 2000);
    g.strokeStyle = 'rgba(80,84,90,0.5)'; g.lineWidth = 1.5;
    for (let i = 0; i < 128; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); }
  }, [6, 2]);
  const wall = canvasTexture(256, 128, g => {
    g.fillStyle = '#d9dde3'; g.fillRect(0, 0, 256, 128);
    // ventanas con marco futurista
    for (let x = 12; x < 256; x += 42) {
      g.fillStyle = '#1c2a44'; g.fillRect(x, 34, 28, 44);
      g.fillStyle = 'rgba(0,229,255,0.35)'; g.fillRect(x, 74, 28, 4);
    }
    g.fillStyle = '#9aa3ad'; g.fillRect(0, 118, 256, 10);
  }, [1, 1]);

  return {
    grass: new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95 }),
    dirt: new THREE.MeshStandardMaterial({ map: dirt, roughness: 1 }),
    paved: new THREE.MeshStandardMaterial({ map: paved, roughness: 0.85 }),
    concrete: new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.8 }),
    roof: new THREE.MeshStandardMaterial({ map: roof, roughness: 0.55, metalness: 0.35, color: 0xbfc5cc }),
    wall: new THREE.MeshStandardMaterial({ map: wall, roughness: 0.7 }),
    wallPlain: new THREE.MeshStandardMaterial({ color: 0xd9dde3, roughness: 0.7 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x2a3342, roughness: 0.4, metalness: 0.6 }),
    glowCyan: new THREE.MeshBasicMaterial({ color: PALETTE.cyan }),
    glowBlue: new THREE.MeshBasicMaterial({ color: PALETTE.electric }),
    glowAlert: new THREE.MeshBasicMaterial({ color: PALETTE.alert }),
    glowNull: new THREE.MeshBasicMaterial({ color: PALETTE.nullRed }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 1 }),
    leaves: new THREE.MeshStandardMaterial({ color: 0x2f6b35, roughness: 0.9, flatShading: true }),
    leavesDark: new THREE.MeshStandardMaterial({ color: 0x24522a, roughness: 0.9, flatShading: true }),
    fence: new THREE.MeshStandardMaterial({ color: 0x1b2433, roughness: 0.5, metalness: 0.6 }),
    hologram: new THREE.MeshBasicMaterial({ color: PALETTE.cyan, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
}
export type Mats = ReturnType<typeof makeMaterials>;

/** Material holográfico animado (shader) con líneas de escaneo. */
export function holoMaterial(color: number, opacity = 0.55, solid = false) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uReveal: { value: 9999 } },
    vertexShader: `varying vec3 vPos; varying vec3 vN; varying vec3 vView;
      void main(){ vec4 wp = modelMatrix*vec4(position,1.0); vPos = wp.xyz; vN = normalize(mat3(modelMatrix)*normal);
      vView = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColor; uniform float uOpacity; uniform float uReveal;
      varying vec3 vPos; varying vec3 vN; varying vec3 vView;
      void main(){ float fres = pow(1.0 - abs(dot(normalize(vN), vView)), 2.0);
        float scan = 0.55 + 0.45*sin(vPos.y*18.0 - uTime*3.0);
        float cut = step(vPos.y, uReveal);
        float edge = smoothstep(uReveal-0.15, uReveal, vPos.y)*cut;
        float a = clamp((0.25 + fres*0.9) * scan * uOpacity * cut + edge*0.8, 0.0, 1.0);
        gl_FragColor = vec4(uColor*(1.0+edge*2.0), a); }`,
  });
}

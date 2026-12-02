/**
 * Rendering Engine — Three.js/WebGL2. Perfiles gráficos, cielo procedural, iluminación,
 * sombras, posprocesado (bloom) y resolución dinámica.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { GfxProfile } from '../systems/Settings';

export const PROFILES: Record<GfxProfile, { pixelRatio: number; shadows: boolean; shadowMap: number; bloom: boolean; antialias: boolean; dynamicRes: boolean; treeDetail: number; fogFar: number }> = {
  performance: { pixelRatio: 0.75, shadows: false, shadowMap: 512, bloom: false, antialias: false, dynamicRes: true, treeDetail: 0, fogFar: 170 },
  balanced: { pixelRatio: 1, shadows: true, shadowMap: 1024, bloom: true, antialias: true, dynamicRes: true, treeDetail: 1, fogFar: 240 },
  cinematic: { pixelRatio: 2, shadows: true, shadowMap: 2048, bloom: true, antialias: true, dynamicRes: false, treeDetail: 1, fogFar: 320 },
};

/** Detección de capacidades → recomendación (no se inventan cifras: es heurística declarada). */
export function recommendProfile(gl: WebGL2RenderingContext | null): { profile: GfxProfile; reason: string } {
  if (!gl) return { profile: 'performance', reason: 'WebGL2 no disponible' };
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const cores = navigator.hardwareConcurrency || 4;
  const soft = /SwiftShader|llvmpipe|Software|Basic Render/i.test(name);
  if (soft) return { profile: 'performance', reason: `GPU por software (${name})` };
  if (mobile || cores <= 4) return { profile: 'performance', reason: `${mobile ? 'Dispositivo móvil' : cores + ' núcleos'} · ${name}` };
  if (/RTX|Radeon RX|Apple M[1-9]|Arc/i.test(name) && cores >= 8) return { profile: 'cinematic', reason: name };
  return { profile: 'balanced', reason: name };
}

export class Renderer {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900);
  sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  hemi = new THREE.HemisphereLight(0xbcd7ff, 0x3a4a2a, 0.9);
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;
  private sky!: THREE.Mesh;
  profile: GfxProfile;
  scale = 1;
  extraPasses: ((r: THREE.WebGLRenderer) => void)[] = [];

  constructor(public canvas: HTMLCanvasElement, profile: GfxProfile) {
    this.profile = profile;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: PROFILES[profile].antialias, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.buildSky();
    this.applyProfile(profile);
    this.setTimeOfDay('day');
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  get gl() { return this.renderer.getContext() as WebGL2RenderingContext; }

  private buildSky() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x2a5fae) }, mid: { value: new THREE.Color(0x9cc4ec) }, bottom: { value: new THREE.Color(0xdfe9f2) }, sunDir: { value: new THREE.Vector3(0.4, 0.6, 0.3) }, sunCol: { value: new THREE.Color(0xfff1dc) } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vDir;
        void main(){ float h = vDir.y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.6)) : mix(mid, bottom, min(1.0, -h*4.0));
          float s = max(0.0, dot(normalize(vDir), normalize(sunDir))); c += sunCol * (pow(s, 600.0)*3.0 + pow(s, 8.0)*0.25);
          gl_FragColor = vec4(c, 1.0); }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), mat);
    this.sky.frustumCulled = false;
    this.scene.add(this.sky);
  }

  setTimeOfDay(mode: 'day' | 'sunset' | 'night') {
    const u = (this.sky.material as THREE.ShaderMaterial).uniforms;
    const fog = PROFILES[this.profile].fogFar;
    if (mode === 'day') {
      u.top.value.set(0x2a5fae); u.mid.value.set(0x9cc4ec); u.bottom.value.set(0xdfe9f2); u.sunCol.value.set(0xfff1dc);
      this.sun.color.set(0xfff1dc); this.sun.intensity = 2.6; this.hemi.intensity = 0.9; this.sun.position.set(60, 90, 40);
      this.scene.fog = new THREE.Fog(0xb9d3ea, 60, fog);
    } else if (mode === 'sunset') {
      u.top.value.set(0x111e33); u.mid.value.set(0xd4754a); u.bottom.value.set(0x3a2a3a); u.sunCol.value.set(0xffa860);
      this.sun.color.set(0xffa860); this.sun.intensity = 2.0; this.hemi.intensity = 0.55; this.sun.position.set(-90, 22, 40);
      this.scene.fog = new THREE.Fog(0x7a4a50, 90, fog + 60);
    } else {
      u.top.value.set(0x05070c); u.mid.value.set(0x111e33); u.bottom.value.set(0x10141b); u.sunCol.value.set(0x3478ff);
      this.sun.color.set(0x8fb0ff); this.sun.intensity = 0.5; this.hemi.intensity = 0.25; this.sun.position.set(40, 60, -30);
      this.scene.fog = new THREE.Fog(0x10141b, 30, fog * 0.7);
    }
    u.sunDir.value.copy(this.sun.position).normalize();
  }

  applyProfile(p: GfxProfile) {
    this.profile = p;
    const P = PROFILES[p];
    this.scale = 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, P.pixelRatio * (window.devicePixelRatio > 1 ? 1 : 1)));
    this.renderer.shadowMap.enabled = P.shadows;
    this.sun.castShadow = P.shadows;
    if (P.shadows) {
      this.sun.shadow.mapSize.set(P.shadowMap, P.shadowMap);
      const s = this.sun.shadow.camera; s.left = -45; s.right = 45; s.top = 45; s.bottom = -45; s.near = 10; s.far = 260;
      this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
      this.sun.shadow.map?.dispose(); (this.sun.shadow as any).map = null;
    }
    if (this.scene.fog instanceof THREE.Fog) this.scene.fog.far = P.fogFar;
    this.camera.far = P.fogFar + 600;
    this.camera.updateProjectionMatrix();
    if (P.bloom) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.5, 0.86);
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    } else { this.composer?.dispose(); this.composer = null; this.bloom = null; }
    this.scene.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
    this.resize();
  }

  setBloomStrength(v: number) { if (this.bloom) this.bloom.strength = v; }

  /** Sombra que sigue al jugador (cubre solo el área cercana → mapa de sombras pequeño). */
  followShadow(x: number, z: number) {
    if (!this.sun.castShadow) return;
    const dir = this.sun.position.clone().sub(this.sun.target.position).normalize();
    this.sun.target.position.set(x, 0, z);
    this.sun.position.set(x + dir.x * 120, dir.y * 120, z + dir.z * 120);
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PROFILES[this.profile].pixelRatio) * this.scale);
    this.composer?.setSize(w, h);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  /** Resolución dinámica: ajusta la escala según el tiempo de fotograma medido. */
  adaptResolution(avgFrameMs: number) {
    if (!PROFILES[this.profile].dynamicRes) return;
    let s = this.scale;
    if (avgFrameMs > 22 && s > 0.6) s -= 0.1; else if (avgFrameMs < 13 && s < 1) s += 0.05;
    s = Math.round(s * 100) / 100;
    if (s !== this.scale) { this.scale = s; this.resize(); }
  }

  render() {
    this.renderer.info.autoReset = false;
    this.renderer.info.reset();
    this.sky.position.copy(this.camera.position);
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
    for (const p of this.extraPasses) p(this.renderer);
  }
}

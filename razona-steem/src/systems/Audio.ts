/**
 * Audio System — todo el sonido es SINTETIZADO en tiempo real con Web Audio
 * (composición original, sin muestras de terceros). Buses independientes:
 * música, voz, ambiente y efectos.
 */
import type { Settings } from './Settings';

type Mood = 'menu' | 'explore' | 'investigate' | 'tension' | 'silent';

export class AudioSystem {
  ctx: AudioContext | null = null;
  master!: GainNode; music!: GainNode; voice!: GainNode; ambient!: GainNode; sfx!: GainNode;
  private mood: Mood = 'silent';
  private musicTimer = 0;
  private step = 0;
  private noiseBuf: AudioBuffer | null = null;
  private ambientNode: AudioNode | null = null;
  private lastFoot = 0;
  constructor(private settings: Settings) {}

  /** Debe llamarse tras un gesto del usuario (política de autoplay). */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = (window.AudioContext || (window as any).webkitAudioContext);
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    comp.connect(this.master);
    const mk = () => { const g = ctx.createGain(); g.connect(comp); return g; };
    this.music = mk(); this.voice = mk(); this.ambient = mk(); this.sfx = mk();
    const len = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.applyVolumes();
    this.startAmbient();
    this.musicTimer = window.setInterval(() => this.tick(), 250);
  }

  applyVolumes() {
    if (!this.ctx) return;
    const v = this.settings.volume;
    this.master.gain.value = v.master;
    this.music.gain.value = v.music * 0.5;
    this.voice.gain.value = v.voice;
    this.ambient.gain.value = v.ambient * 0.35;
    this.sfx.gain.value = v.sfx * 0.7;
  }

  setMood(m: Mood) { this.mood = m; }

  private startAmbient() {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const g = ctx.createGain(); g.gain.value = 0.25;
    // viento: modulación lenta del filtro
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoG = ctx.createGain(); lfoG.gain.value = 180;
    lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start();
    src.connect(lp); lp.connect(g); g.connect(this.ambient); src.start();
    this.ambientNode = src;
  }

  // ——— Música generativa original ———
  private chords: Record<Exclude<Mood, 'silent'>, number[][]> = {
    menu: [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 55, 58], [45, 52, 57, 61]],
    explore: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55]],
    investigate: [[48, 55, 60, 63], [44, 51, 56, 60], [46, 53, 58, 62], [43, 50, 55, 58]],
    tension: [[40, 46, 52, 55], [41, 47, 53, 56], [40, 46, 52, 55], [39, 45, 51, 54]],
  };
  private tick() {
    const ctx = this.ctx; if (!ctx || this.mood === 'silent' || ctx.state !== 'running') return;
    const prog = this.chords[this.mood];
    const bar = Math.floor(this.step / 16) % prog.length;
    const chord = prog[bar];
    const t = ctx.currentTime + 0.05;
    if (this.step % 16 === 0) for (const n of chord) this.pad(n, t, 4.2);
    if (this.step % 16 === 0) this.bass(chord[0] - 12, t, 3.8);
    // arpegio: notas tipo flauta (evoca instrumentos andinos/arcaicos) en investigación
    const arpEvery = this.mood === 'tension' ? 2 : 4;
    if (this.step % arpEvery === 2) {
      const n = chord[(this.step / arpEvery | 0) % chord.length] + 12;
      this.mood === 'investigate' || this.mood === 'explore' ? this.flute(n, t) : this.pluck(n, t);
    }
    this.step++;
  }
  private freq(n: number) { return 440 * Math.pow(2, (n - 69) / 12); }
  private pad(n: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 1.2); g.gain.linearRampToValueAtTime(0, t + dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    for (const det of [-7, 7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = this.freq(n); o.detune.value = det;
      o.connect(f); o.start(t); o.stop(t + dur + 0.1);
    }
    f.connect(g); g.connect(this.music);
  }
  private bass(n: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = this.freq(n);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.music); o.start(t); o.stop(t + dur);
  }
  private pluck(n: number, t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = this.freq(n);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g); g.connect(this.music); o.start(t); o.stop(t + 0.7);
  }
  private flute(n: number, t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = this.freq(n);
    const vib = ctx.createOscillator(); vib.frequency.value = 5; const vg = ctx.createGain(); vg.gain.value = 4;
    vib.connect(vg); vg.connect(o.frequency);
    const nz = ctx.createBufferSource(); nz.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = this.freq(n) * 2; bp.Q.value = 8;
    const ng = ctx.createGain(); ng.gain.value = 0.015;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + 0.08); g.gain.linearRampToValueAtTime(0, t + 0.9);
    o.connect(g); nz.connect(bp); bp.connect(ng); ng.connect(g); g.connect(this.music);
    o.start(t); vib.start(t); nz.start(t); o.stop(t + 1); vib.stop(t + 1); nz.stop(t + 1);
  }

  // ——— Efectos ———
  private tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.15, slideTo?: number, bus?: GainNode) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus ?? this.sfx); o.start(t); o.stop(t + dur + 0.02);
  }
  private noise(dur: number, freq: number, vol: number, type: BiquadFilterType = 'bandpass') {
    const ctx = this.ctx; if (!ctx || !this.noiseBuf) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 1.2;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, Math.random()); s.stop(t + dur);
  }
  click() { this.tone(1400, 0.05, 'square', 0.04); }
  hover() { this.tone(2200, 0.03, 'sine', 0.02); }
  scan() { this.tone(300, 0.9, 'sawtooth', 0.05, 1800); this.tone(600, 0.9, 'sine', 0.06, 2400); }
  pickup() { this.tone(660, 0.12, 'triangle', 0.12); setTimeout(() => this.tone(990, 0.2, 'triangle', 0.12), 90); }
  reveal() { this.tone(520, 0.5, 'sine', 0.1, 1040); }
  success() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'triangle', 0.1), i * 110)); }
  error() { this.tone(220, 0.25, 'square', 0.05, 150); }
  alert() { [0, 300, 600].forEach(d => setTimeout(() => this.tone(880, 0.18, 'square', 0.05, 660), d)); }
  glitch() { this.noise(0.25, 3000, 0.15, 'highpass'); this.tone(90, 0.2, 'sawtooth', 0.05, 40); }
  build() { this.tone(200, 1.2, 'sine', 0.06, 800); this.noise(1, 1200, 0.03); }
  link(ok: boolean) { ok ? this.tone(880, 0.12, 'sine', 0.08, 1320) : this.tone(330, 0.15, 'triangle', 0.06, 260); }
  footstep(run: boolean) {
    const now = performance.now(); if (now - this.lastFoot < 120) return; this.lastFoot = now;
    this.noise(run ? 0.09 : 0.07, run ? 900 : 700, run ? 0.12 : 0.08, 'lowpass');
  }
  jump() { this.noise(0.12, 500, 0.08, 'lowpass'); }

  /** Diálogo de IRIS: chirrido suave + voz sintetizada opcional del navegador. */
  iris(text: string, lang: 'es' | 'en') {
    this.tone(1200, 0.08, 'sine', 0.05, 1600, this.voice); setTimeout(() => this.tone(1600, 0.08, 'sine', 0.04, 1300, this.voice), 80);
    if (this.settings.ttsVoice && 'speechSynthesis' in window) {
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === 'es' ? 'es-ES' : 'en-US'; u.rate = 1.04; u.pitch = 1.1;
        u.volume = this.settings.volume.voice * this.settings.volume.master;
        speechSynthesis.speak(u);
      } catch { /* TTS no disponible */ }
    }
  }

  dispose() { clearInterval(this.musicTimer); (this.ambientNode as AudioBufferSourceNode | null)?.stop(); this.ctx?.close(); }
}

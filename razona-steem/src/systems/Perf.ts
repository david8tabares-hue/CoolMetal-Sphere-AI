/** Performance Monitor — mide FPS reales, percentiles de tiempo de fotograma y uso de memoria. */
export class PerfMonitor {
  private frames: number[] = [];
  private last = performance.now();
  fps = 0; avgMs = 0; p95Ms = 0; worstMs = 0;
  samples: { t: number; fps: number; p95: number; calls: number; tris: number; mem: number | null; profile: string; scale: number }[] = [];
  private lastSample = 0;
  loadMs = 0;

  tick() {
    const now = performance.now();
    const dt = now - this.last; this.last = now;
    if (dt > 0 && dt < 1000) this.frames.push(dt);
    if (this.frames.length > 120) this.frames.shift();
  }

  compute() {
    if (!this.frames.length) return;
    const sorted = [...this.frames].sort((a, b) => a - b);
    this.avgMs = this.frames.reduce((a, b) => a + b, 0) / this.frames.length;
    this.fps = 1000 / this.avgMs;
    this.p95Ms = sorted[Math.floor(sorted.length * 0.95)] ?? this.avgMs;
    this.worstMs = sorted[sorted.length - 1];
  }

  sample(info: { calls: number; triangles: number }, profile: string, scale: number) {
    const now = performance.now();
    if (now - this.lastSample < 2000) return;
    this.lastSample = now;
    this.compute();
    const mem = (performance as any).memory?.usedJSHeapSize ?? null;
    this.samples.push({ t: Math.round(now / 1000), fps: +this.fps.toFixed(1), p95: +this.p95Ms.toFixed(1), calls: info.calls, tris: info.triangles, mem: mem ? Math.round(mem / 1048576) : null, profile, scale });
    if (this.samples.length > 600) this.samples.shift();
  }

  report() {
    const s = this.samples;
    const avg = (k: 'fps' | 'p95') => s.length ? +(s.reduce((a, x) => a + x[k], 0) / s.length).toFixed(1) : null;
    return { loadMs: Math.round(this.loadMs), samples: s.length, avgFps: avg('fps'), avgP95FrameMs: avg('p95'), minFps: s.length ? Math.min(...s.map(x => x.fps)) : null, userAgent: navigator.userAgent, data: s };
  }
}

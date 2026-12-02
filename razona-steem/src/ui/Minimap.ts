/** Minimapa holográfico dibujado a partir de la MISMA geometría (CampusLayout) del mundo 3D. */
import { BUILDINGS, COURT, DOMES, FIELD, HUB, PERIMETER_PX, SECTORS, toWorld, m } from '../world/CampusLayout';

export interface MapMarker { x: number; z: number; color: string; kind: 'target' | 'evidence' | 'terminal' | 'locked' }

export class Minimap {
  canvas: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private base: HTMLCanvasElement;
  private size = 220;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = this.size * 2;
    this.g = this.canvas.getContext('2d')!;
    this.base = document.createElement('canvas');
    this.base.width = this.base.height = 900;
    this.drawBase();
  }

  /** Mapa base en coordenadas de mundo (1 px = 0.25 m) centrado en el origen. */
  private drawBase() {
    const g = this.base.getContext('2d')!, S = 4, O = 450;
    const P = (x: number, z: number) => [O + x * S, O + z * S] as const;
    g.fillStyle = 'rgba(10,16,28,1)'; g.fillRect(0, 0, 900, 900);
    g.beginPath();
    PERIMETER_PX.forEach(([px, py], i) => { const w = toWorld(px, py); const [x, y] = P(w.x, w.z); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.closePath(); g.fillStyle = 'rgba(30,60,50,0.55)'; g.fill(); g.strokeStyle = 'rgba(0,229,255,0.9)'; g.lineWidth = 3; g.stroke();
    const rect = (cx: number, cy: number, w: number, hh: number, rot: number, fill: string) => {
      const c = toWorld(cx, cy); const [x, y] = P(c.x, c.z);
      g.save(); g.translate(x, y); g.rotate((rot * Math.PI) / 180); g.fillStyle = fill; g.fillRect(-m(w) * S / 2, -m(hh) * S / 2, m(w) * S, m(hh) * S); g.restore();
    };
    rect(COURT.cx, COURT.cy, COURT.w, COURT.h, COURT.rot, 'rgba(242,163,58,0.25)');
    rect(FIELD.cx, FIELD.cy, FIELD.w, FIELD.h, FIELD.rot, 'rgba(80,160,90,0.3)');
    for (const b of BUILDINGS) {
      const col = b.sector ? SECTORS.find(s => s.id === b.sector)!.color : '#8fa3bf';
      rect(b.cx, b.cy, b.w, b.h, b.rot ?? 0, col + '88');
    }
    for (const d of DOMES) {
      const c = toWorld(d.cx, d.cy); const [x, y] = P(c.x, c.z);
      const col = d.sector ? SECTORS.find(s => s.id === d.sector)!.color : '#8fa3bf';
      g.beginPath(); g.arc(x, y, m(d.r) * S, 0, Math.PI * 2); g.fillStyle = col + '77'; g.fill();
    }
    const hc = toWorld(HUB.cx, HUB.cy); const [hx, hy] = P(hc.x, hc.z);
    g.strokeStyle = '#00E5FF'; g.lineWidth = m(HUB.armWidth) * S; g.lineCap = 'butt';
    for (const a of [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]) { g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(a) * m(HUB.armLength) * S, hy + Math.sin(a) * m(HUB.armLength) * S); g.stroke(); }
    // rejilla holográfica
    g.strokeStyle = 'rgba(0,229,255,0.07)'; g.lineWidth = 1;
    for (let i = 0; i < 900; i += 30) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 900); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(900, i); g.stroke(); }
  }

  draw(px: number, pz: number, facing: number, camYaw: number, markers: MapMarker[], zoom = 1.6) {
    const g = this.g, W = this.canvas.width, C = W / 2;
    g.clearRect(0, 0, W, W);
    g.save();
    g.translate(C, C);
    g.rotate(camYaw); // el mapa gira con la cámara (arriba = hacia donde miras)
    g.scale(zoom, zoom);
    g.translate(-(450 + px * 4), -(450 + pz * 4));
    g.drawImage(this.base, 0, 0);
    for (const mk of markers) {
      const x = 450 + mk.x * 4, y = 450 + mk.z * 4;
      g.beginPath();
      if (mk.kind === 'target') { g.arc(x, y, 10, 0, Math.PI * 2); g.strokeStyle = mk.color; g.lineWidth = 3; g.stroke(); g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fillStyle = mk.color; g.fill(); }
      else if (mk.kind === 'evidence') { g.rect(x - 4, y - 4, 8, 8); g.fillStyle = mk.color; g.fill(); }
      else if (mk.kind === 'locked') { g.arc(x, y, 7, 0, Math.PI * 2); g.fillStyle = mk.color; g.fill(); }
      else { g.moveTo(x, y - 7); g.lineTo(x + 6, y + 5); g.lineTo(x - 6, y + 5); g.closePath(); g.fillStyle = mk.color; g.fill(); }
    }
    g.restore();
    // jugador (siempre en el centro)
    g.save(); g.translate(C, C); g.rotate(Math.PI - facing + camYaw);
    g.beginPath(); g.moveTo(0, -14); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath();
    g.fillStyle = '#F0F6FF'; g.shadowColor = '#00E5FF'; g.shadowBlur = 12; g.fill(); g.restore();
    // anillo
    g.strokeStyle = 'rgba(0,229,255,0.5)'; g.lineWidth = 3; g.beginPath(); g.arc(C, C, C - 3, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#00E5FF'; g.font = 'bold 22px monospace'; g.textAlign = 'center';
    const nx = C + Math.sin(camYaw) * (C - 22), ny = C - Math.cos(camYaw) * (C - 22);
    g.fillText('N', nx, ny + 8);
  }
}

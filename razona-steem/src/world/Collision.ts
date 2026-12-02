/**
 * Collision System — colisiones 2D (plano XZ) entre el jugador (círculo) y
 * obstáculos (cajas orientadas y círculos), más el perímetro poligonal del colegio.
 * Es determinista, sin dependencias de Three.js, y se prueba con Vitest.
 */
import type { Vec2 } from './CampusLayout';

export interface CircleCollider { type: 'circle'; x: number; z: number; r: number; tag?: string; height?: number }
export interface BoxCollider { type: 'box'; x: number; z: number; hw: number; hd: number; rot: number; tag?: string; height?: number }
export type Collider = CircleCollider | BoxCollider;

export class CollisionWorld {
  colliders: Collider[] = [];
  perimeter: Vec2[] = [];
  /** Colisionadores que pueden activarse/desactivarse (p. ej. barrera del Núcleo NULL). */
  disabledTags = new Set<string>();

  add(c: Collider) { this.colliders.push(c); return c; }

  setPerimeter(poly: Vec2[]) { this.perimeter = poly; }

  /** Punto dentro del polígono (ray casting). */
  insidePerimeter(x: number, z: number): boolean {
    return pointInPolygon(x, z, this.perimeter);
  }

  /**
   * Resuelve la posición deseada de un círculo de radio r.
   * Devuelve la posición corregida (empuja fuera de obstáculos y dentro del perímetro).
   * `y` permite saltar sobre obstáculos bajos (height).
   */
  resolve(x: number, z: number, r: number, y = 0): Vec2 {
    let px = x, pz = z;
    for (let iter = 0; iter < 3; iter++) {
      for (const c of this.colliders) {
        if (c.tag && this.disabledTags.has(c.tag)) continue;
        if (c.height !== undefined && y > c.height) continue;
        if (c.type === 'circle') {
          const dx = px - c.x, dz = pz - c.z;
          const d2 = dx * dx + dz * dz, min = c.r + r;
          if (d2 < min * min) {
            const d = Math.sqrt(d2) || 1e-4;
            const push = (min - d);
            px += (dx / d) * push; pz += (dz / d) * push;
          }
        } else {
          const res = pushOutOfBox(px, pz, r, c);
          if (res) { px = res.x; pz = res.z; }
        }
      }
      // Perímetro: si el círculo sobresale, se proyecta hacia dentro.
      const pr = keepInsidePolygon(px, pz, r, this.perimeter);
      px = pr.x; pz = pr.z;
    }
    return { x: px, z: pz };
  }

  /** ¿La posición está libre (sin solaparse con nada y dentro del perímetro)? */
  isFree(x: number, z: number, r: number): boolean {
    if (!this.insidePerimeter(x, z)) return false;
    if (distanceToPolygonEdge(x, z, this.perimeter) < r) return false;
    for (const c of this.colliders) {
      if (c.tag && this.disabledTags.has(c.tag)) continue;
      if (c.type === 'circle') {
        const dx = x - c.x, dz = z - c.z;
        if (dx * dx + dz * dz < (c.r + r) ** 2) return false;
      } else if (pushOutOfBox(x, z, r, c)) return false;
    }
    return true;
  }

  /** Busca la posición libre más cercana (espiral). Se usa para "recuperación automática". */
  nearestFree(x: number, z: number, r: number, maxRadius = 40): Vec2 | null {
    if (this.isFree(x, z, r)) return { x, z };
    for (let rad = 0.5; rad <= maxRadius; rad += 0.5) {
      const steps = Math.max(8, Math.floor(rad * 6));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const cx = x + Math.cos(a) * rad, cz = z + Math.sin(a) * rad;
        if (this.isFree(cx, cz, r)) return { x: cx, z: cz };
      }
    }
    return null;
  }

  /** Raycast 2D simple para la cámara: distancia máxima libre a lo largo de un segmento. */
  segmentClearFraction(ax: number, az: number, bx: number, bz: number, y: number): number {
    let best = 1;
    for (const c of this.colliders) {
      if (c.tag && this.disabledTags.has(c.tag)) continue;
      if (c.height !== undefined && y > c.height + 0.3) continue;
      const t = c.type === 'circle' ? segCircle(ax, az, bx, bz, c) : segBox(ax, az, bx, bz, c);
      if (t !== null && t < best) best = t;
    }
    return best;
  }
}

export function pointInPolygon(x: number, z: number, poly: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, zi = poly[i].z, xj = poly[j].x, zj = poly[j].z;
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function closestOnSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): Vec2 {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz || 1e-9;
  let t = ((px - ax) * dx + (pz - az) * dz) / l2;
  t = Math.max(0, Math.min(1, t));
  return { x: ax + dx * t, z: az + dz * t };
}

export function distanceToPolygonEdge(x: number, z: number, poly: Vec2[]): number {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const c = closestOnSegment(x, z, poly[j].x, poly[j].z, poly[i].x, poly[i].z);
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < best) best = d;
  }
  return best;
}

export function keepInsidePolygon(x: number, z: number, r: number, poly: Vec2[]): Vec2 {
  if (poly.length < 3) return { x, z };
  let best = Infinity, bc: Vec2 = { x, z };
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const c = closestOnSegment(x, z, poly[j].x, poly[j].z, poly[i].x, poly[i].z);
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < best) { best = d; bc = c; }
  }
  const inside = pointInPolygon(x, z, poly);
  if (inside && best >= r) return { x, z };
  // dirección hacia el interior: del punto de borde al centroide aproximado
  let cx = 0, cz = 0;
  for (const p of poly) { cx += p.x; cz += p.z; }
  cx /= poly.length; cz /= poly.length;
  let nx: number, nz: number;
  if (inside) { nx = x - bc.x; nz = z - bc.z; }
  else { nx = cx - bc.x; nz = cz - bc.z; }
  const nl = Math.hypot(nx, nz) || 1;
  nx /= nl; nz /= nl;
  const out = { x: bc.x + nx * (r + 0.01), z: bc.z + nz * (r + 0.01) };
  // Si la normal "hacia el centroide" no deja el punto dentro (polígono cóncavo), se itera.
  if (!pointInPolygon(out.x, out.z, poly)) {
    return { x: bc.x + (cx - bc.x) * 0.02, z: bc.z + (cz - bc.z) * 0.02 };
  }
  return out;
}

function pushOutOfBox(px: number, pz: number, r: number, b: BoxCollider): Vec2 | null {
  const cos = Math.cos(-b.rot), sin = Math.sin(-b.rot);
  const dx = px - b.x, dz = pz - b.z;
  const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
  const cx = Math.max(-b.hw, Math.min(b.hw, lx));
  const cz = Math.max(-b.hd, Math.min(b.hd, lz));
  let ox = lx - cx, oz = lz - cz;
  const d2 = ox * ox + oz * oz;
  if (d2 >= r * r) return null;
  let nlx: number, nlz: number;
  if (d2 > 1e-8) {
    const d = Math.sqrt(d2);
    nlx = cx + (ox / d) * r; nlz = cz + (oz / d) * r;
  } else {
    // centro dentro de la caja → salir por el lado más cercano
    const left = lx + b.hw, right = b.hw - lx, back = lz + b.hd, front = b.hd - lz;
    const mn = Math.min(left, right, back, front);
    nlx = lx; nlz = lz;
    if (mn === left) nlx = -b.hw - r; else if (mn === right) nlx = b.hw + r;
    else if (mn === back) nlz = -b.hd - r; else nlz = b.hd + r;
  }
  const c2 = Math.cos(b.rot), s2 = Math.sin(b.rot);
  return { x: b.x + nlx * c2 - nlz * s2, z: b.z + nlx * s2 + nlz * c2 };
}

function segCircle(ax: number, az: number, bx: number, bz: number, c: CircleCollider): number | null {
  const dx = bx - ax, dz = bz - az, fx = ax - c.x, fz = az - c.z;
  const a = dx * dx + dz * dz, b = 2 * (fx * dx + fz * dz), cc = fx * fx + fz * fz - c.r * c.r;
  const disc = b * b - 4 * a * cc;
  if (disc < 0 || a === 0) return null;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t >= 0 && t <= 1 ? t : null;
}

function segBox(ax: number, az: number, bx: number, bz: number, b: BoxCollider): number | null {
  const cos = Math.cos(-b.rot), sin = Math.sin(-b.rot);
  const tl = (x: number, z: number) => { const dx = x - b.x, dz = z - b.z; return [dx * cos - dz * sin, dx * sin + dz * cos]; };
  const [lax, laz] = tl(ax, az), [lbx, lbz] = tl(bx, bz);
  const dx = lbx - lax, dz = lbz - laz;
  let tmin = 0, tmax = 1;
  for (const [o, d, h] of [[lax, dx, b.hw], [laz, dz, b.hd]] as [number, number, number][]) {
    if (Math.abs(d) < 1e-9) { if (o < -h || o > h) return null; continue; }
    let t1 = (-h - o) / d, t2 = (h - o) / d;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  return tmin;
}

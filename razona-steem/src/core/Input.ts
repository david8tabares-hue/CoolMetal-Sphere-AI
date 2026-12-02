/**
 * Input — teclado (reasignable), ratón (pointer lock), mando (Gamepad API) y táctil.
 * Expone un estado unificado por fotograma.
 */
import type { Action, Settings } from '../systems/Settings';

export class Input {
  private down = new Set<string>();
  private pressedQ = new Set<Action>();
  private touchPressed = new Set<Action>();
  private touchHeld = new Set<Action>();
  lookDX = 0; lookDY = 0; wheel = 0;
  moveX = 0; moveY = 0;
  enabled = true;
  pointerLocked = false;
  usingTouch = false;
  usingGamepad = false;
  joy = { active: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  private camTouch = { id: -1, x: 0, y: 0 };
  private prevPad: boolean[] = [];
  /** Callback para capturar una tecla durante la reasignación. */
  captureNext: ((code: string) => void) | null = null;
  canLock: () => boolean = () => true;

  constructor(private canvas: HTMLElement, private settings: Settings) {
    window.addEventListener('keydown', e => {
      if (this.captureNext) { e.preventDefault(); const cb = this.captureNext; this.captureNext = null; cb(e.code); return; }
      const tgt = e.target as HTMLElement;
      if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT')) return;
      if (e.code === this.settings.keys.board || e.code === 'Tab') e.preventDefault();
      if (!e.repeat) {
        for (const [a, code] of Object.entries(this.settings.keys)) if (code === e.code) this.pressedQ.add(a as Action);
        // alternativos fijos
        if (e.code === 'ControlRight' || e.code === 'KeyC') this.pressedQ.add('crouch');
        if (e.code === 'ShiftRight') this.down.add('ShiftLeft');
      }
      this.down.add(e.code);
      if (e.code === 'Space' && tgt === document.body) e.preventDefault();
    });
    window.addEventListener('keyup', e => { this.down.delete(e.code); if (e.code === 'ShiftRight') this.down.delete('ShiftLeft'); });
    window.addEventListener('blur', () => this.down.clear());
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      // Evita la carrera "bloqueo concedido después de abrir un panel".
      if (this.pointerLocked && !this.canLock()) this.releaseLock();
    });
    window.addEventListener('mousemove', e => {
      if (!this.pointerLocked || !this.enabled) return;
      this.lookDX += e.movementX; this.lookDY += e.movementY;
    });
    canvas.addEventListener('wheel', e => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
    window.addEventListener('gamepadconnected', () => { this.usingGamepad = true; });
    this.setupTouch();
  }

  requestLock() {
    if (this.usingTouch || this.pointerLocked || !this.canLock()) return;
    try { const p = (this.canvas as any).requestPointerLock?.(); if (p && p.catch) p.catch(() => {}); } catch { /* */ }
  }
  releaseLock() { if (document.pointerLockElement) document.exitPointerLock(); }

  held(a: Action): boolean { return this.down.has(this.settings.keys[a]) || this.touchHeld.has(a) || (a === 'crouch' && (this.down.has('ControlRight') || this.down.has('KeyC'))); }
  /** Consume una pulsación (flanco). */
  pressed(a: Action): boolean {
    if (this.pressedQ.has(a)) { this.pressedQ.delete(a); return true; }
    if (this.touchPressed.has(a)) { this.touchPressed.delete(a); return true; }
    return false;
  }
  tap(a: Action) { this.touchPressed.add(a); }
  setTouchHeld(a: Action, v: boolean) { v ? this.touchHeld.add(a) : this.touchHeld.delete(a); }
  clearPressed() { this.pressedQ.clear(); this.touchPressed.clear(); }

  update() {
    // Teclado
    let mx = 0, my = 0;
    if (this.held('forward')) my += 1; if (this.held('back')) my -= 1;
    if (this.held('right')) mx += 1; if (this.held('left')) mx -= 1;
    if (this.down.has('ArrowUp')) my += 1; if (this.down.has('ArrowDown')) my -= 1;
    if (this.down.has('ArrowRight')) mx += 1; if (this.down.has('ArrowLeft')) mx -= 1;
    // Táctil
    if (this.joy.active) { mx += this.joy.x; my += -this.joy.y; }
    // Mando
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && Array.from(pads).find(p => p);
    if (gp) {
      const dz = (v: number) => (Math.abs(v) < 0.15 ? 0 : v);
      mx += dz(gp.axes[0]); my += -dz(gp.axes[1]);
      this.lookDX += dz(gp.axes[2] ?? 0) * 14; this.lookDY += dz(gp.axes[3] ?? 0) * 10;
      const map: [number, Action][] = [[0, 'jump'], [2, 'interact'], [3, 'scan'], [1, 'crouch'], [8, 'board'], [9, 'pause'], [12, 'map'], [13, 'files']];
      for (const [i, a] of map) {
        const b = !!gp.buttons[i]?.pressed;
        if (b && !this.prevPad[i]) this.pressedQ.add(a);
        this.prevPad[i] = b;
      }
      gp.buttons[10]?.pressed || gp.buttons[6]?.pressed ? this.touchHeld.add('run') : (this.usingGamepad && this.touchHeld.delete('run'));
    }
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    this.moveX = mx; this.moveY = my;
  }

  consumeLook() {
    const s = this.settings.camSensitivity;
    const r = { dx: this.lookDX * s, dy: this.lookDY * s * (this.settings.invertY ? -1 : 1), wheel: this.wheel };
    this.lookDX = 0; this.lookDY = 0; this.wheel = 0;
    return r;
  }

  private setupTouch() {
    const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    if (!isTouch) return;
    this.usingTouch = true;
    const el = this.canvas;
    el.addEventListener('touchstart', e => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.clientX < window.innerWidth * 0.4 && !this.joy.active) {
          this.joy = { active: true, id: t.identifier, ox: t.clientX, oy: t.clientY, x: 0, y: 0 };
          document.dispatchEvent(new CustomEvent('joy', { detail: this.joy }));
        } else if (this.camTouch.id < 0) {
          this.camTouch = { id: t.identifier, x: t.clientX, y: t.clientY };
        }
      }
      e.preventDefault();
    }, { passive: false });
    el.addEventListener('touchmove', e => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === this.joy.id) {
          const dx = t.clientX - this.joy.ox, dy = t.clientY - this.joy.oy, R = 55;
          const l = Math.hypot(dx, dy), k = l > R ? R / l : 1;
          this.joy.x = (dx * k) / R; this.joy.y = (dy * k) / R;
          document.dispatchEvent(new CustomEvent('joy', { detail: this.joy }));
        } else if (t.identifier === this.camTouch.id) {
          this.lookDX += (t.clientX - this.camTouch.x) * 1.6; this.lookDY += (t.clientY - this.camTouch.y) * 1.6;
          this.camTouch.x = t.clientX; this.camTouch.y = t.clientY;
        }
      }
      e.preventDefault();
    }, { passive: false });
    const end = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === this.joy.id) { this.joy = { active: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 }; document.dispatchEvent(new CustomEvent('joy', { detail: this.joy })); }
        if (t.identifier === this.camTouch.id) this.camTouch.id = -1;
      }
    };
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  }
}

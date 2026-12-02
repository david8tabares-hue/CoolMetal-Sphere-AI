type Attrs = Record<string, any> & { class?: string; style?: string; on?: Record<string, (e: any) => void> };
type Child = Node | string | number | null | undefined | false | Child[];

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs | null = null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v as Record<string, any>)) el.addEventListener(ev, fn);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.setAttribute('style', v);
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && typeof v !== 'string') (el as any)[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  append(el, children);
  return el;
}
function append(el: Node, c: Child) {
  if (c === null || c === undefined || c === false) return;
  if (Array.isArray(c)) { c.forEach(x => append(el, x)); return; }
  el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
}

export function svg(tag: string, attrs: Record<string, any> = {}, ...children: (SVGElement | string)[]) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) el.setAttribute(k, String(v));
  for (const c of children) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  return el;
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

/** Modal genérico con gestión de foco y cierre por Esc. */
export class Modal {
  static stack: Modal[] = [];
  static {
    // Esc cierra siempre el modal superior, aunque el foco esté fuera de él (y no llega al juego).
    if (typeof window !== 'undefined') window.addEventListener('keydown', e => {
      const top = Modal.stack[Modal.stack.length - 1];
      if (!top) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); top.close(); }
    }, true);
  }
  el: HTMLElement; panel: HTMLElement;
  private prevFocus: Element | null;
  onClose: (() => void) | null = null;
  constructor(cls = '', label = '') {
    this.prevFocus = document.activeElement;
    this.panel = h('div', { class: 'panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': label });
    this.el = h('div', { class: `modal ${cls}` }, this.panel);
    this.el.addEventListener('keydown', e => {
      if (e.key === 'Tab') this.trap(e);
    });
    document.getElementById('ui')!.appendChild(this.el);
    Modal.stack.push(this);
  }
  private trap(e: KeyboardEvent) {
    const f = Array.from(this.panel.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(x => !x.hasAttribute('disabled') && x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  focusFirst() {
    // Nunca enfocar por defecto el botón de cierre (Enter cerraría el panel sin querer).
    this.panel.tabIndex = -1;
    setTimeout(() => (this.panel.querySelector<HTMLElement>('[autofocus], .btn.primary') ?? this.panel).focus(), 30);
  }
  close() {
    if (!this.el.isConnected) return;
    Modal.stack = Modal.stack.filter(m => m !== this);
    this.el.remove();
    (this.prevFocus as HTMLElement | null)?.focus?.();
    this.onClose?.();
  }
}

export function download(name: string, content: string, type = 'application/json') {
  const blob = new Blob([content], { type });
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

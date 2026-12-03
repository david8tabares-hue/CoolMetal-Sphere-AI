import type { Lang } from './types';

export type GfxProfile = 'performance' | 'balanced' | 'cinematic';
export type Action = 'forward' | 'back' | 'left' | 'right' | 'run' | 'jump' | 'crouch' | 'interact' | 'scan' | 'board' | 'map' | 'files' | 'inventory' | 'pause' | 'help';

export const DEFAULT_KEYS: Record<Action, string> = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', run: 'ShiftLeft', jump: 'Space', crouch: 'ControlLeft',
  interact: 'KeyE', scan: 'KeyQ', board: 'Tab', map: 'KeyM', files: 'KeyJ', inventory: 'KeyI', pause: 'Escape', help: 'KeyH',
};

export interface Settings {
  lang: Lang;
  gfx: GfxProfile;
  volume: { master: number; music: number; voice: number; ambient: number; sfx: number };
  ttsVoice: boolean;
  subtitles: boolean;
  textScale: number;       // 0.85 … 1.5
  highContrast: boolean;
  reduceMotion: boolean;
  reduceFlashes: boolean;
  camSensitivity: number;  // 0.2 … 2
  invertY: boolean;
  flexibleTime: boolean;   // sin límites de tiempo en desafíos (siempre activo por defecto)
  mobs: 'normal' | 'passive' | 'off'; // criaturas NULL (accesibilidad)
  showFps: boolean;
  keys: Record<Action, string>;
}

export function defaultSettings(): Settings {
  const nav = typeof navigator !== 'undefined' ? navigator.language : 'es';
  return {
    lang: nav.startsWith('en') ? 'en' : 'es', gfx: 'balanced',
    volume: { master: 0.8, music: 0.5, voice: 0.8, ambient: 0.6, sfx: 0.8 },
    ttsVoice: false, subtitles: true, textScale: 1, highContrast: false, reduceMotion: false, reduceFlashes: false,
    camSensitivity: 1, invertY: false, flexibleTime: true, mobs: 'normal', showFps: false, keys: { ...DEFAULT_KEYS },
  };
}

const KEY = 'razona-steem:settings';
export function loadSettings(): Settings {
  const d = defaultSettings();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return d;
    const s = JSON.parse(raw);
    return { ...d, ...s, volume: { ...d.volume, ...s.volume }, keys: { ...d.keys, ...s.keys } };
  } catch { return d; }
}
export function saveSettings(s: Settings) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* */ } }

export function keyLabel(code: string) {
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace('Left', '').replace('Right', ' R').replace('Escape', 'Esc').replace('Space', '␣ Espacio').replace('Control', 'Ctrl');
}

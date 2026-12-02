import './ui/styles.css';
import { Game } from './core/Game';
import * as THREE from 'three';

const bar = document.getElementById('load-bar') as HTMLElement;
const msg = document.getElementById('load-msg') as HTMLElement;

function webgl2Available() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

async function start() {
  if (!webgl2Available()) {
    msg.textContent = 'Este dispositivo no admite WebGL 2, necesario para el mundo 3D. / This device does not support WebGL 2.';
    return;
  }
  const game = new Game();
  const q = new URLSearchParams(location.search);
  const gfx = q.get('gfx');
  const lang = q.get('lang');
  if (lang === 'es' || lang === 'en') game.settings.lang = lang;
  if (gfx === 'performance' || gfx === 'balanced' || gfx === 'cinematic') game.settings.gfx = gfx;
  (window as any).__game = game; // utilizado por las pruebas automatizadas
  if (import.meta.env.DEV) (window as any).__THREE = THREE;
  try {
    await game.boot((p, m) => { bar.style.width = `${Math.round(p * 100)}%`; msg.textContent = m; });
  } catch (e) {
    console.error(e);
    msg.textContent = 'Error al iniciar: ' + (e as Error).message;
    return;
  }
  document.getElementById('loading')!.remove();
  const params = new URLSearchParams(location.search);
  if (params.has('skipintro') || game.state.introSeen) game.showMenu();
  else game.playIntro();
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
start();

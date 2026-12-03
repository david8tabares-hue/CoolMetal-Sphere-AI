/**
 * Pantalla entre niveles: «✓ Nivel completado» + presentación del siguiente nivel
 * (lugar, mini-historia y lista de tareas en orden).
 */
import type { Game } from '../core/Game';
import { LEVELS, taskDone } from '../systems/Levels';
import { i18n } from '../systems/I18n';
import { Modal, h } from './dom';

export function openLevelCard(g: Game, li: number, afterComplete: boolean, onGo: () => void): Modal {
  const es = i18n.lang === 'es', lv = LEVELS[li], prev = LEVELS[li - 1];
  const md = new Modal('narrow lvlcard', lv.title[i18n.lang]);
  const total = LEVELS.length;
  const dots = h('div', { class: 'lv-dots' }, ...LEVELS.map((_, i) => h('i', { class: i < li ? 'done' : i === li ? 'cur' : '' })));
  md.panel.append(
    afterComplete && prev ? h('div', { class: 'lv-done' }, '✓ ', es ? `Nivel ${prev.n} completado: ${prev.title.es}` : `Level ${prev.n} complete: ${prev.title.en}`) : '',
    dots,
    h('div', { class: 'lv-n' }, `${es ? 'NIVEL' : 'LEVEL'} ${lv.n} / ${total}`),
    h('h2', { class: 'lv-title' }, lv.title[i18n.lang]),
    h('div', { class: 'lv-place' }, '📍 ', lv.place[i18n.lang]),
    h('p', { class: 'lv-story' }, lv.story[i18n.lang]),
    h('div', { class: 'lv-label' }, es ? 'TUS TAREAS (EN ORDEN)' : 'YOUR TASKS (IN ORDER)'),
    h('ol', { class: 'lv-tasks' }, ...lv.tasks.map(t => h('li', { class: taskDone(g, t) ? 'done' : '' }, t.text[i18n.lang]))),
    h('p', { class: 'lv-tip' }, es ? `Lumi vuela delante y la flecha naranja te lleva a cada tarea. Si te pierdes, ${g.input.usingTouch ? 'toca a Lumi o el botón «✦ Lumi»' : 'pulsa H o haz clic en Lumi'}.` : `Lumi flies ahead and the orange arrow leads you to each task. If you get lost, ${g.input.usingTouch ? 'tap Lumi or the «✦ Lumi» button' : 'press H or click Lumi'}.`),
    h('div', { class: 'row', style: 'margin-top:14px;justify-content:flex-end' },
      h('button', { class: 'btn primary', autofocus: true, on: { click: () => md.close() } }, es ? '¡Vamos! ▸' : "Let's go! ▸")));
  md.onClose = onGo;
  if (afterComplete) g.audio.success(); else g.audio.reveal();
  md.focusFirst();
  return md;
}

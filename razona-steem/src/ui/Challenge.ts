/**
 * Desafío de razonamiento: preguntas adaptativas, pistas progresivas, retroalimentación
 * de cada alternativa, reintento y pregunta equivalente. Sin límite de tiempo.
 */
import { pickEquivalent, pickNext, recordFirstAttempt, recordHelped, type SkillModel } from '../systems/Adaptive';
import { L, t, i18n, SKILL_NAMES, DIFF_NAMES } from '../systems/I18n';
import type { QuestionEngine } from '../systems/QuestionEngine';
import { skillOf, type Question } from '../systems/types';
import type { AnswerRecord } from '../systems/GameState';
import { h, Modal } from './dom';

export interface ChallengeOpts {
  title: string;
  pool: Question[];
  count: number;
  skills: SkillModel;
  helped: SkillModel;
  seen: Set<string>;
  context: AnswerRecord['context'];
  onAnswer: (r: AnswerRecord) => void;
  onHint: () => void;
  onDone: (records: AnswerRecord[]) => void;
  onFeedbackSound: (ok: boolean) => void;
  forced?: string[]; // ids fijos (p. ej. modo concurso)
}

const LETTERS = ['A', 'B', 'C', 'D'];

export function runChallenge(engine: QuestionEngine, o: ChallengeOpts) {
  const modal = new Modal('', o.title);
  const records: AnswerRecord[] = [];
  let index = 0;
  let pendingEquivalent: Question | null = null;
  const body = h('div', { class: 'challenge' });
  const head = h('div', { class: 'panel-head' });
  modal.panel.append(head, body);
  let finished = false;
  modal.onClose = () => { if (!finished) { finished = true; o.onDone(records); } };

  const next = () => {
    let q: Question | null = null;
    let eq = false;
    if (pendingEquivalent) { q = pendingEquivalent; pendingEquivalent = null; eq = true; }
    else if (index >= o.count) { finished = true; modal.close(); o.onDone(records); return; }
    else if (o.forced && o.forced[index]) q = engine.byId(o.forced[index]) ?? null;
    if (!q) q = pickNext(o.pool, o.skills, o.seen);
    if (!q) { finished = true; modal.close(); o.onDone(records); return; }
    o.seen.add(q.id);
    show(q, eq);
  };

  const show = (q: Question, isEquivalent: boolean) => {
    const Q = q[i18n.lang];
    const pres = engine.present(q);
    const started = performance.now();
    let attempts = 0, hints = 0, firstCorrect: boolean | null = null, chosen = -1;
    head.innerHTML = '';
    head.append(
      h('div', null, h('h2', null, o.title),
        h('div', { class: 'meta' },
          h('span', null, `${Math.min(index + 1, o.count)}/${o.count}`),
          h('span', null, `${q.id}`),
          h('span', null, L(SKILL_NAMES[skillOf(q.reasoning)])),
          h('span', null, L(DIFF_NAMES[q.difficulty])),
          isEquivalent ? h('span', { style: 'color:var(--cyan)' }, t('equivalent')) : null)),
      h('button', { class: 'btn ghost', 'aria-label': t('close'), on: { click: () => modal.close() } }, '✕'));
    const optsBox = h('div', { role: 'radiogroup', 'aria-label': Q.stem });
    const hintBox = h('div');
    const fbBox = h('div', { role: 'status', 'aria-live': 'polite' });
    const submit = h('button', { class: 'btn primary', disabled: true }, t('submit'));
    const hintBtn = h('button', { class: 'btn' }, `💡 ${t('hint')} (0/${Q.hints.length})`);
    const optBtns: HTMLButtonElement[] = [];
    pres.order.forEach((orig, shown) => {
      const b = h('button', { class: 'opt', role: 'radio', 'aria-checked': 'false' }, h('span', { class: 'letter' }, LETTERS[shown]), h('span', null, Q.options[orig]));
      b.onclick = () => { chosen = shown; optBtns.forEach((x, i) => { x.classList.toggle('chosen', i === shown); x.setAttribute('aria-checked', String(i === shown)); }); submit.removeAttribute('disabled'); };
      optBtns.push(b); optsBox.appendChild(b);
    });
    hintBtn.onclick = () => {
      if (hints >= Q.hints.length) return;
      hintBox.appendChild(h('div', { class: 'hintbox' }, `IRIS · ${t('hint')} ${hints + 1}: ${Q.hints[hints]}`));
      hints++; o.onHint();
      hintBtn.textContent = `💡 ${t('hint')} (${hints}/${Q.hints.length})`;
      if (hints >= Q.hints.length) hintBtn.setAttribute('disabled', '');
    };
    submit.onclick = () => {
      if (chosen < 0) return;
      attempts++;
      const orig = pres.order[chosen];
      const ok = orig === q.answer;
      if (firstCorrect === null) {
        firstCorrect = ok;
        recordFirstAttempt(o.skills, q, ok);
      }
      o.onFeedbackSound(ok);
      fbBox.innerHTML = '';
      if (ok) {
        if (!firstCorrect) recordHelped(o.helped, q);
        optBtns.forEach((b, i) => {
          b.setAttribute('disabled', '');
          const oi = pres.order[i];
          if (oi === q.answer) b.classList.add('right');
          else { b.classList.add('wrong'); b.appendChild(h('span', { class: 'why' }, `${t('whyNot')} ${Q.distractors[String(oi)]}`)); }
        });
        fbBox.appendChild(h('div', { class: 'feedback' }, h('strong', null, '✔ ' + t('correct') + '. '), Q.justification));
        const rec: AnswerRecord = { qid: q.id, skill: skillOf(q.reasoning), difficulty: q.difficulty, firstCorrect: !!firstCorrect, solvedAfterHelp: !firstCorrect, hintsUsed: hints, attempts, ms: Math.round(performance.now() - started), t: Date.now(), context: o.context };
        records.push(rec); o.onAnswer(rec);
        if (!isEquivalent) index++;
        if (!rec.firstCorrect) {
          const eq = pickEquivalent(o.pool, q, o.seen);
          if (eq) pendingEquivalent = eq;
        }
        submit.replaceWith(h('button', { class: 'btn primary', on: { click: next }, autofocus: true }, pendingEquivalent ? t('equivalent') + ' ▸' : t('next') + ' ▸'));
        hintBtn.setAttribute('disabled', '');
        (fbBox.parentElement?.querySelector('.btn.primary') as HTMLElement | null)?.focus();
      } else {
        const b = optBtns[chosen];
        b.classList.add('wrong'); b.setAttribute('disabled', ''); b.classList.remove('chosen');
        b.appendChild(h('span', { class: 'why' }, `${t('whyNot')} ${Q.distractors[String(orig)]}`));
        fbBox.appendChild(h('div', { class: 'feedback bad' }, h('strong', null, t('incorrect') + '. '), i18n.lang === 'es' ? 'Revisa la evidencia y vuelve a intentarlo. Puedes pedir una pista.' : 'Review the evidence and try again. You can ask for a hint.'));
        if (hints === 0) hintBtn.click();
        chosen = -1; submit.setAttribute('disabled', ''); submit.textContent = t('tryAgain');
      }
    };
    body.innerHTML = '';
    body.append(
      h('div', { class: 'context' },
        h('div', { class: 'meta', style: 'margin-bottom:6px' }, t('contextLbl')), h('div', null, Q.context),
        h('div', { class: 'meta', style: 'margin:10px 0 4px' }, t('evidenceLbl')), ...Q.evidence.map(e => h('div', { class: 'ev' }, e))),
      h('div', { class: 'stem', id: 'stem' }, Q.stem), optsBox, hintBox, fbBox,
      h('div', { class: 'row', style: 'margin-top:14px;justify-content:space-between' }, hintBtn, submit),
      h('p', { class: 'meta', style: 'margin-top:12px' }, `${i18n.lang === 'es' ? 'Fuente' : 'Source'}: ${q.source.note}`, q.skillCode ? `· ${q.skillCode}` : `· ${i18n.lang === 'es' ? 'Destreza oficial: validación pendiente' : 'Official skill code: validation pending'}`),
    );
    setTimeout(() => optBtns[0]?.focus(), 30);
  };
  next();
  return modal;
}

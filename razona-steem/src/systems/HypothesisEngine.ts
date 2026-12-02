/**
 * Hypothesis Engine — evalúa las conexiones del tablero con reglas TRANSPARENTES
 * definidas en el archivo de misión. Acepta configuraciones alternativas cuando
 * el expediente declara varias relaciones igualmente sustentadas.
 */
import type { BoardLink, Lang, MissionDef, Requirement } from './types';

export interface LinkResult { link: BoardLink; valid: boolean; message: string }
export interface RequirementResult { req: Requirement; met: boolean; progress: string }
export interface BoardEvaluation { links: LinkResult[]; requirements: RequirementResult[]; solved: boolean; invalidCount: number }

const GENERIC: Record<string, { es: string; en: string }> = {
  evidence: { es: '¿Este elemento respalda DIRECTAMENTE esa afirmación, o solo está relacionado con el tema?', en: 'Does this item DIRECTLY support that claim, or is it just related to the topic?' },
  contradiction: { es: '¿Existe realmente una incompatibilidad? Dos datos distintos no siempre se contradicen.', en: 'Is there really an incompatibility? Two different data points do not always contradict each other.' },
  cause: { es: '¿Puedes explicar el mecanismo por el que uno produce el otro? ¿Ocurre antes?', en: 'Can you explain the mechanism by which one produces the other? Does it happen first?' },
  consequence: { es: '¿Esto ocurre como resultado del otro elemento, o solo aparece junto a él?', en: 'Does this happen as a result of the other item, or does it merely appear alongside it?' },
  continuity: { es: '¿Qué elemento permanece igual a lo largo del tiempo en esta relación?', en: 'Which element stays the same over time in this relationship?' },
  change: { es: '¿Qué se transformó exactamente? ¿Tienes datos de antes y después?', en: 'What exactly was transformed? Do you have before-and-after data?' },
  perspective: { es: '¿De qué grupo o autor es esta perspectiva? ¿Hay alguna fuente que la exprese?', en: 'Whose perspective is this? Is there a source that expresses it?' },
  hypothesis: { es: '¿Esta conexión propone una explicación comprobable? ¿Con qué evidencia la comprobarías?', en: 'Does this connection propose a testable explanation? What evidence would test it?' },
};

export function keyOf(l: BoardLink) { return `${l.from}>${l.to}>${l.type}`; }

export function evaluateLink(m: MissionDef, l: BoardLink, lang: Lang): LinkResult {
  const v = m.board.validLinks.find(x => x.from === l.from && x.to === l.to && x.type === l.type);
  if (v) return { link: l, valid: true, message: v.note ? v.note[lang] : '' };
  const mis = m.board.misconceptions.find(x => x.from === l.from && x.to === l.to && (x.type === '*' || x.type === l.type));
  if (mis) return { link: l, valid: false, message: mis[lang] };
  // ¿Existe una relación válida entre los mismos nodos con otro tipo? → pista dirigida.
  const sameNodes = m.board.validLinks.some(x => (x.from === l.from && x.to === l.to) || (x.from === l.to && x.to === l.from));
  if (sameNodes) {
    return { link: l, valid: false, message: lang === 'es'
      ? 'Estos dos elementos sí están relacionados, pero no de esa forma. Revisa el TIPO de relación o su dirección.'
      : 'These two items are related, but not in that way. Check the TYPE of relationship or its direction.' };
  }
  return { link: l, valid: false, message: GENERIC[l.type][lang] };
}

export function evaluateBoard(m: MissionDef, links: BoardLink[], flagged: Record<string, string>, lang: Lang): BoardEvaluation {
  const results = links.map(l => evaluateLink(m, l, lang));
  const validLinks = results.filter(r => r.valid).map(r => r.link);
  const invalidCount = results.length - validLinks.length;

  const reqs: RequirementResult[] = m.board.requirements.map(req => {
    switch (req.kind) {
      case 'support': {
        const n = validLinks.filter(l => l.to === req.node && l.type === req.type).length;
        return { req, met: n >= (req.min ?? 1), progress: `${Math.min(n, req.min ?? 1)}/${req.min ?? 1}` };
      }
      case 'pair': {
        const ok = validLinks.some(l => ((l.from === req.a && l.to === req.b) || (l.from === req.b && l.to === req.a)) && req.types!.includes(l.type));
        return { req, met: ok, progress: ok ? '1/1' : '0/1' };
      }
      case 'fragments': {
        const ev = m.evidences.find(e => e.id === req.evidence)!;
        const manip = ev.fragments.filter(f => f.kind === 'manipulated');
        const found = manip.filter(f => flagged[f.id] === 'contra').length;
        const wrong = ev.fragments.filter(f => f.kind !== 'manipulated' && flagged[f.id] === 'contra').length;
        return { req, met: found === manip.length && wrong === 0, progress: `${found}/${manip.length}${wrong ? ` (−${wrong})` : ''}` };
      }
      case 'noInvalid':
        return { req, met: invalidCount === 0 && links.length > 0, progress: invalidCount === 0 ? '✓' : `${invalidCount}` };
    }
  });
  return { links: results, requirements: reqs, solved: reqs.every(r => r.met), invalidCount };
}

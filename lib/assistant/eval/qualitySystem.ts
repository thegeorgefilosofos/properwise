// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ SYSTEM ΜΙΑΣ ΕΡΩΤΗΣΗΣ ΤΗΣ ΑΞΙΟΛΟΓΗΣΗΣ, ΟΠΩΣ ΤΟ ΣΤΕΛΝΕΙ Η ΠΑΡΑΓΩΓΗ
// ─────────────────────────────────────────────────────────────────────────
// Ίδια σειρά με το /api/anthropic: γνώση (με cache), προσωπικό μπλοκ από τον
// πελάτη, μπλοκ γλώσσας όταν χρειάζεται, μπλοκ της ημέρας. Το μπλοκ των
// ακινήτων για τα εργαλεία λείπει: η αξιολόγηση δεν δίνει εργαλεία.
// ═══════════════════════════════════════════════════════════════════════════
import { noaSystemBlocks, buildPersonalPrompt, DEFAULT_PREFS } from '@/app/dashboard/components/assistantPersona';
import { freshnessBlock } from '../freshness';
import { noaLanguageBlock } from '../noaLanguage';
import { EVAL_PROPERTY, type QualityCase } from './qualitySet';

export type Block = { type: 'text'; text: string };

/** Τα μπλοκ system για μία ερώτηση· `appLang` η γλώσσα της εφαρμογής του χρήστη. */
export function qualitySystem(c: Pick<QualityCase, 'question'>, appLang: 'el' | 'en', today: string, todayLabel: string): Block[] {
  const messages = [{ role: 'user', content: c.question }];
  const personal = buildPersonalPrompt(DEFAULT_PREFS, EVAL_PROPERTY, undefined, { today: todayLabel });
  const base = noaSystemBlocks(messages, personal);
  if (!base) throw new Error('δεν φτιάχτηκε system');
  const lang = noaLanguageBlock(appLang === 'en' ? 'en' : 'el', messages);
  return [
    ...base.map(b => ({ type: 'text' as const, text: b.text })),
    ...(lang ? [{ type: 'text' as const, text: lang }] : []),
    { type: 'text', text: freshnessBlock(today) },
  ];
}

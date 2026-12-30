'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΠΟΤΕ, ΤΟ ΝΩΡΙΤΕΡΟ;»: ΑΠΟ ΤΗΝ ΗΜΕΡΑ ΤΟΥ ΕΞΩΔΙΚΟΥ ΣΤΗΝ ΠΡΩΤΗ ΗΜΕΡΑ ΚΑΘΕ ΒΗΜΑΤΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης που δεν πληρώνεται ρωτά «πόσο θα πάρει;». Διάρκεια δεν υπόσχεται κανείς· ο νόμος
// όμως ορίζει το κατώτατο όριο κάθε βήματος και αυτό υπολογίζεται (lib/guides/leaseArrears.ts).
// Όλα γίνονται στη συσκευή, τίποτα δεν στέλνεται.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useState } from 'react';
import { T } from '@/components/tokens';
import { grDate } from '@/lib/core/format';
import { parseDate } from '@/lib/core/greek';
import { arrearsDates, maskDate } from '@/lib/guides/leaseArrears';

const CSS = `
.ard{margin-top:14px;padding:${T.sp.xl}px;border:1px solid var(--border-subtle);border-radius:${T.radius.card}px;background:var(--bg-elevated);text-align:center}
.ard label{display:block;margin-bottom:8px;font-size:15px;font-weight:600;color:var(--text-primary);text-wrap:balance}
.ard input{width:100%;max-width:220px;box-sizing:border-box;height:46px;padding:0 14px;font:inherit;font-size:18px;font-weight:600;text-align:center;letter-spacing:.01em;font-variant-numeric:tabular-nums;color:var(--text-primary);background:var(--bg-surface);border:1px solid var(--border-default);border-radius:${T.radius.inner}px}
.ard input::placeholder{color:var(--text-tertiary);opacity:1;font-weight:500}
.ard input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-dim)}
.ard ol{list-style:none;margin:${T.sp.xl}px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${T.sp.md}px}
.ard li{display:flex;flex-direction:column;align-items:center;gap:4px;padding:${T.sp.lg}px ${T.sp.sm}px;border:1px solid var(--border-subtle);border-radius:${T.radius.inner}px;background:var(--bg-surface)}
.ard-k{font-size:13px;font-weight:600;color:var(--text-secondary)}
.ard-v{font-size:22px;font-weight:600;letter-spacing:-.02em;line-height:1.25;color:var(--text-primary);font-variant-numeric:tabular-nums;white-space:nowrap}
.ard-note{margin:${T.sp.lg}px 0 0;font-size:14px;line-height:1.55;color:var(--text-secondary);text-wrap:balance}
@media (max-width:560px){
  .ard{padding:${T.sp.lg}px}
  .ard ol{grid-template-columns:minmax(0,1fr);gap:${T.sp.sm}px}
  .ard li{flex-direction:row;justify-content:space-between;padding:12px ${T.sp.lg}px}
  .ard-v{font-size:18px}
}
`;

const WORDS = {
  el: { ask: 'Πότε επιδόθηκε το εξώδικο;', hint: 'ηη/μμ/εεεε', apply: 'Αίτηση', issue: 'Διαταγή', enforce: 'Εκτέλεση', note: 'Υπολογισμός από τις προθεσμίες του νόμου, όχι πρόβλεψη.' },
  en: { ask: 'When was the notice served?', hint: 'dd/mm/yyyy', apply: 'Application', issue: 'Order', enforce: 'Eviction', note: 'Worked out from the time limits in the law. Not a forecast.' },
} as const;

export function ArrearsDates({ initial, lang = 'el' }: { initial: string; lang?: keyof typeof WORDS }) {
  const w = WORDS[lang];
  const id = useId();
  const [text, setText] = useState(grDate(initial));
  const served = /\d{4}\s*$/.test(text) ? parseDate(text) : null;
  const d = served ? arrearsDates(served) : null;
  const rows = [[w.apply, d?.apply], [w.issue, d?.issue], [w.enforce, d?.enforce]] as const;
  return (
    <div className="ard">
      <style>{CSS}</style>
      <label htmlFor={id}>{w.ask}</label>
      <input id={id} inputMode="numeric" autoComplete="off" placeholder={w.hint} value={text} aria-describedby={`${id}-n`}
        onChange={e => setText(maskDate(e.target.value))} />
      <ol aria-live="polite">
        {rows.map(([k, v]) => <li key={k}><span className="ard-k">{k}</span><span className="ard-v">{v ? grDate(v) : '–'}</span></li>)}
      </ol>
      <p id={`${id}-n`} className="ard-note">{w.note}</p>
    </div>
  );
}

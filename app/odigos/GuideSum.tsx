'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΜΙΚΡΟΣ ΥΠΟΛΟΓΙΣΜΟΣ ΜΕΣΑ ΣΤΟΥΣ ΟΔΗΓΟΥΣ ΕΓΓΥΗΣΗΣ ΚΑΙ ΚΟΙΝΟΧΡΗΣΤΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Δύο ή τρία ποσά και ένα αποτέλεσμα, στη θέση όπου ο αναγνώστης το ρωτά. Οι πράξεις είναι των
// lib/guides/deposit.ts και buildingCharges.ts. Όλα στη συσκευή, τίποτα δεν στέλνεται.
// Φορτώνεται από το app/en/lazy.tsx, ώστε οι άλλες σελίδες του διανομέα να μην το κατεβάζουν.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useState } from 'react';
import { T } from '@/components/tokens';
import { fmtFor } from '@/lib/core/format';
import { parseAmount } from '@/lib/core/greek';
import { depositReturn, DEPOSIT_EXAMPLE as D } from '@/lib/guides/deposit';
import { shareOf, SHARE_EXAMPLE as C } from '@/lib/guides/buildingCharges';

const CSS = `
.gsum{margin-top:14px;padding:${T.sp.xl}px;border:1px solid var(--border-subtle);border-radius:${T.radius.card}px;background:var(--bg-elevated)}
.gsum-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:${T.sp.md}px}
.gsum label{display:block;margin-bottom:6px;font-size:14px;font-weight:600;color:var(--text-primary)}
.gsum-i{position:relative}
.gsum input{width:100%;box-sizing:border-box;height:46px;padding:0 36px 0 14px;font:inherit;font-size:16px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--text-primary);background:var(--bg-surface);border:1px solid var(--border-default);border-radius:${T.radius.inner}px}
.gsum input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-dim)}
.gsum-u{position:absolute;right:14px;top:0;line-height:46px;color:var(--text-tertiary);pointer-events:none}
.gsum-r{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:${T.sp.lg}px 0 0;padding-top:${T.sp.lg}px;border-top:1px solid var(--border-subtle);font-size:15px;font-weight:600;color:var(--text-secondary)}
.gsum-r strong{font-size:24px;font-weight:600;letter-spacing:-.02em;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--text-primary)}
@media (max-width:560px){.gsum{padding:${T.sp.lg}px}.gsum-f{grid-template-columns:minmax(0,1fr)}}
`;

const WORDS = {
  el: {
    deposit: { fields: ['Εγγύηση', 'Ζημιές', 'Απλήρωτα'], back: 'Επιστρέφονται', owed: 'Οφείλονται ακόμη' },
    share: { fields: ['Έξοδο πολυκατοικίας', 'Χιλιοστά'], back: 'Αναλογούν', owed: '' },
  },
  en: {
    deposit: { fields: ['Deposit', 'Damage', 'Unpaid amounts'], back: 'To be returned', owed: 'Still owed' },
    share: { fields: ['Cost for the building', 'Share in thousandths'], back: 'This apartment pays', owed: '' },
  },
} as const;
const START = { deposit: [D.deposit, D.damage, D.unpaid], share: [C.cost, C.permille] } as const;

export function GuideSum({ kind, lang = 'el' }: { kind: 'deposit' | 'share'; lang?: 'el' | 'en' }) {
  const w = WORDS[lang][kind];
  const f = fmtFor(lang);
  const id = useId();
  const [v, setV] = useState<string[]>(() => START[kind].map(n => f.fn(n)));
  const n = v.map(s => parseAmount(s) ?? 0);
  const r = kind === 'deposit' ? depositReturn(n[0], n[1], n[2]) : { back: shareOf(n[0], n[1]), owed: 0 };
  return (
    <div className="gsum">
      <style>{CSS}</style>
      <div className="gsum-f">
        {w.fields.map((label, i) => (
          <div key={label}>
            <label htmlFor={`${id}-${i}`}>{label}</label>
            <div className="gsum-i">
              <input id={`${id}-${i}`} inputMode="decimal" autoComplete="off" value={v[i]}
                onChange={e => setV(x => x.map((s, j) => (j === i ? e.target.value : s)))} />
              <span className="gsum-u" aria-hidden="true">{kind === 'share' && i === 1 ? '‰' : '€'}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="gsum-r" aria-live="polite">{r.owed > 0 ? w.owed : w.back} <strong>{f.fe(r.owed > 0 ? r.owed : r.back)}</strong></p>
    </div>
  );
}

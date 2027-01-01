'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΧΡΗΜΑΤΑ ΤΟΥ ΑΚΙΝΗΤΟΥ, 12 ΜΗΝΕΣ: ΤΙ ΜΠΗΚΕ, ΤΙ ΒΓΗΚΕ ΚΑΙ ΠΟΥ ΠΗΓΕ
// ─────────────────────────────────────────────────────────────────────────
// Η αρχική του ιδιοκτήτη τελείωνε στα τέσσερα ποσά και στο επόμενο βήμα· πώς
// πήγε το ακίνητο φαινόταν μόνο αν άνοιγε «Όλη η εικόνα». Δεν υπολογίζει τίποτα:
// τα ποσά έρχονται από το lib/facts/lastYear.ts. Τα ανείσπρακτα ΔΕΝ γράφονται εδώ:
// τα λέει το «Επόμενο βήμα» από πάνω και δεύτερη λίστα έβγαζε άλλο σύνολο.
// Πάτημα σε μήνα αλλάζει τα τρία ποσά της κορυφής· δεύτερο πάτημα τα επαναφέρει.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useState } from 'react';
import { IconBtn, LinkBtn, fe, feWhole } from '@/components/Theme';
import { feSigned } from '@/lib/core/format';
import { monthNom, monthShort } from '@/lib/core/months';
import type { LastYear } from '@/lib/facts/lastYear';
import { useAppEn } from '@/lib/i18n/appEn';
import { ColumnChart } from './charts/ColumnChart';
import { YEAR_FLOW } from './ownerHomeCopy';

export default function YearFlow({ flow, showIncome, onExpenses }: {
  flow: LastYear;
  /** Χωρίς έσοδα (ιδιοχρησία, κενό) φαίνονται μόνο τα έξοδα. */
  showIncome: boolean;
  onExpenses: () => void;
}) {
  const EO = useAppEn('overview');
  const en = EO?.forecast;
  const C = YEAR_FLOW[en ? 'en' : 'el'];
  const [sel, setSel] = useState<number | null>(null);
  const stepId = useId();
  const last = flow.months.length - 1;
  const nom = (m: number) => (en ? en.month(m - 1) : monthNom(m - 1));
  const at = sel != null ? flow.months[sel] : null;
  const both = showIncome || flow.income > 0;
  const shown = at ? { in: at.in, out: at.out, net: at.in - at.out } : { in: flow.income, out: flow.expenses, net: flow.net };
  return (
    <section className="yf" aria-labelledby="yf-h">
      <div className="yf-head">
        <h2 id="yf-h" className="oh-h">{C.title}</h2>
        {/* Στα 320 η στήλη του μήνα έχει 20 εικονοστοιχεία: τα δύο κουμπιά κάνουν την ίδια δουλειά
            για όποιον δεν τη σημαδεύει (`tapAlt`). Μετά τον τελευταίο μήνα γυρίζει στο σύνολο. */}
        <div className="yf-step" id={stepId}>
          <IconBtn label={C.prev} disabled={sel === 0} onClick={() => setSel(s => (s === null ? last : Math.max(0, s - 1)))}>
            <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </IconBtn>
          <span className="yf-when" aria-live="polite">{at ? `${nom(at.month)} ${at.year}` : C.total}</span>
          <IconBtn label={sel === last ? C.total : C.next} disabled={sel === null} onClick={() => setSel(s => (s === null || s >= last ? null : s + 1))}>
            <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
          </IconBtn>
        </div>
      </div>
      <dl className="yf-sums" data-n={both ? 3 : 1}>
        {both && <div><dt><i className="yf-dot" data-tone="in" aria-hidden="true" />{C.income}</dt><dd>{fe(shown.in)}</dd></div>}
        <div><dt><i className="yf-dot" data-tone="out" aria-hidden="true" />{C.expenses}</dt><dd>{fe(shown.out)}</dd></div>
        {both && <div><dt>{C.net}</dt><dd>{shown.net < 0 ? feSigned(shown.net) : fe(shown.net)}</dd></div>}
      </dl>
      <div className="yf-grid">
        <div className="yf-chart">
          <ColumnChart chart="year-flow" label={C.chart} legend={false}
            series={both ? [{ name: C.income, tone: 'pos' }, { name: C.expenses, tone: 'out' }] : [{ name: C.expenses, tone: 'out' }]}
            columns={flow.months.map(m => ({
              key: m.key, short: en ? en.monthShort(m.month - 1) : `${monthShort(m.month - 1)}.`, year: String(m.year),
              name: `${nom(m.month)} ${m.year}`, values: both ? [m.in, m.out] : [m.out],
            }))}
            format={fe} tick={feWhole} height={176} narrowHeight={144}
            selected={sel} onSelect={i => setSel(s => (s === i ? null : i))} tapAlt={stepId} />
          <p className="fc-source">{C.source}</p>
        </div>
        <div className="yf-side">
          {flow.categories.length > 0 && (
            <div>
              <h3 className="yf-sub">{C.where}</h3>
              <ul className="yf-list">
                {flow.categories.map(c => (
                  <li key={c.label}>
                    <span>{c.raw === null ? C.rest : EO ? EO.category(c.raw) : c.label}</span>
                    <strong>{fe(c.amount)}</strong>
                    <span className="yf-bar" aria-hidden="true"><span style={{ width: `${Math.round(c.share * 1000) / 10}%` }} /></span>
                  </li>
                ))}
              </ul>
              <LinkBtn className="yf-go" onClick={onExpenses}>{C.all}</LinkBtn>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

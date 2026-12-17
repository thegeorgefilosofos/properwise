// npx tsx app/dashboard/components/planComparisonCycle.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ «ΠΑΚΕΤΑ» ΑΝΟΙΓΟΥΝ ΣΤΟΝ ΚΥΚΛΟ ΠΟΥ ΠΛΗΡΩΝΕΙΣ
// ─────────────────────────────────────────────────────────────────────────
// Η σύγκριση άνοιγε πάντα στην «Ετήσια». Ο συνδρομητής του μηνιαίου έβλεπε
// στο δικό του πακέτο τον μήνα της ετήσιας αντί για τη μηνιαία τιμή, δηλαδή
// τιμή που δεν πληρώνει. Με ενεργή συνδρομή η σύγκριση ανοίγει στον κύκλο της
// (`billing_profiles.billing_cycle`)· χωρίς συνδρομή μένει η ετήσια.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import PlanComparison from './PlanComparison';
import { PLANS, annualPerMonth } from '@/lib/billing/plans';
import { fmtFor } from '@/lib/core/format';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('  ✗ ' + n); } };

const html = (props: Record<string, unknown>) => renderToStaticMarkup(createElement(PlanComparison, { profileType: 'individual', currentPlan: 'owner', ...props } as never));
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|[  ]/g, ' ').replace(/\s+/g, ' ');
/** Ποιο κουμπί του διακόπτη κύκλου είναι πατημένο. */
const pressed = (h: string) => /aria-pressed="true"[^>]*>(?:<[^>]+>)*\s*(Ετήσια|Μηνιαία)/.exec(h)?.[1] ?? null;
const fe = (n: number) => fmtFor('el').fe(n).replace(/[  ]/g, ' ');

// Η τιμή του «Ιδιοκτήτης+» σε κάθε κύκλο, όπως τη δείχνει η στήλη.
const MONTHLY = fe(PLANS.owner.priceMonthly);
const ANNUAL_MONTH = fe(annualPerMonth('owner'));
ok('οι δύο τιμές διαφέρουν (αλλιώς ο έλεγχος δεν λέει τίποτα)', MONTHLY !== ANNUAL_MONTH);

{
  const h = html({ paidPlan: 'owner', paidCycle: 'monthly' });
  ok('μηνιαίος συνδρομητής: πατημένο το «Μηνιαία»', pressed(h) === 'Μηνιαία');
  ok('μηνιαίος συνδρομητής: η μηνιαία τιμή', text(h).includes(MONTHLY));
  ok('μηνιαίος συνδρομητής: όχι ο μήνας της ετήσιας', !text(h).includes(ANNUAL_MONTH));
}
{
  const h = html({ paidPlan: 'owner', paidCycle: 'annual' });
  ok('ετήσιος συνδρομητής: πατημένο το «Ετήσια»', pressed(h) === 'Ετήσια');
  ok('ετήσιος συνδρομητής: ο μήνας της ετήσιας', text(h).includes(ANNUAL_MONTH));
}
{
  const h = html({ paidPlan: 'free', currentPlan: 'free' });
  ok('χωρίς συνδρομή: η ετήσια μένει προεπιλογή', pressed(h) === 'Ετήσια');
}
{
  const h = html({ paidPlan: 'free', currentPlan: 'owner', paidCycle: null });
  ok('σε δοκιμή, χωρίς συνδρομή: η ετήσια', pressed(h) === 'Ετήσια');
}
{
  // Ο κύκλος χωρίς πληρωμένο πακέτο δεν μετρά: δεν υπάρχει «δικός σου» κύκλος.
  const h = html({ paidPlan: 'free', currentPlan: 'free', paidCycle: 'monthly' });
  ok('κύκλος χωρίς πληρωμένο πακέτο: η ετήσια', pressed(h) === 'Ετήσια');
}

console.log(fail ? `✗ planComparisonCycle: ${fail} απέτυχαν από ${pass + fail}` : `✓ planComparisonCycle: ${pass} έλεγχοι πέρασαν`);
if (fail) process.exit(1);

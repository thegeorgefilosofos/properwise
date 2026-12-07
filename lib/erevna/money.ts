// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΠΟΣΑ ΤΗΣ ΕΡΕΥΝΑΣ, ΑΠΟ ΤΟΝ ΚΩΔΙΚΑ
// ─────────────────────────────────────────────────────────────────────────
// Δύο ερωτήσεις έχουν ποσά στις επιλογές τους:
//   · «πόσα πλήρωσες πέρσι»: όρια από το `SPEND_BOUNDS` (lib/erevna/answers.ts)·
//   · «πόσα θα έδινες το πολύ τον μήνα»: ένα όριο ανά πληρωμένο πακέτο, με
//     τη μηνιαία τιμή του από το PLANS. Τα ονόματα των πακέτων ΔΕΝ φαίνονται:
//     η ερώτηση ρωτά ποσό, δεν διαφημίζει πακέτο.
// Τρέχει στον διακομιστή (app/erevna/view.tsx) και οι ετικέτες περνούν στη
// σελίδα ως ιδιότητες, ώστε ο πελάτης να μη φορτώνει το PLANS.
// ═══════════════════════════════════════════════════════════════════════════
import { PLANS } from '@/lib/billing/plans';
import { fe, feWhole } from '@/lib/core/format';
import { SPEND_BOUNDS, SPEND_IDS, WTP_PLANS, type Option } from './answers';

export function spendOptions(): Option[] {
  const [a, b, c] = SPEND_BOUNDS.map(feWhole);
  const labels: Record<(typeof SPEND_IDS)[number], string> = {
    zero: 'Τίποτα',
    low: `Έως ${a}`,
    mid: `${a} έως ${b}`,
    high: `${b} έως ${c}`,
    top: `Πάνω από ${c}`,
    unknown: 'Δεν ξέρω',
  };
  return SPEND_IDS.map(id => ({ id, label: labels[id] }));
}

export function wtpOptions(): Option[] {
  const prices = WTP_PLANS.map(id => PLANS[id].priceMonthly);
  const top = prices[prices.length - 1];
  return [
    { id: 'nothing', label: 'Τίποτα, θα συνέχιζα όπως τώρα' },
    ...WTP_PLANS.map((id, i) => ({ id, label: `Έως ${fe(prices[i])}` })),
    { id: 'above', label: `Πάνω από ${fe(top)}` },
  ];
}

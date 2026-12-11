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
import { SPEND_BOUNDS, SPEND_IDS, WTP_PLANS, WTP_SMALL_TOP, type Option } from './answers';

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

/** `small`: για ιδιοκτήτες με 1 έως 3 ακίνητα· η λίστα σταματά στην τιμή του `WTP_SMALL_TOP`. */
export function wtpOptions(small = false): Option[] {
  // ΜΙΑ ΖΩΝΗ ΑΝΑ ΤΙΜΗ (A4): το «owner» έχει την ίδια τιμή εκκίνησης με το «solo» και
  // θα έδειχνε δύο φορές «Έως 4,99€». Το αναγνωριστικό μένει έγκυρο στη βάση και
  // στον έλεγχο απαντήσεων· απλώς δεν προσφέρεται δεύτερη φορά.
  const upTo = small ? WTP_PLANS.slice(0, WTP_PLANS.indexOf(WTP_SMALL_TOP) + 1) : WTP_PLANS;
  const plans = upTo.filter((id, i) => i === 0 || PLANS[id].priceMonthly !== PLANS[upTo[i - 1]].priceMonthly);
  const prices = plans.map(id => PLANS[id].priceMonthly);
  const top = prices[prices.length - 1];
  return [
    { id: 'nothing', label: 'Τίποτα, θα συνέχιζα όπως τώρα' },
    ...plans.map((id, i) => ({ id, label: `Έως ${fe(prices[i])}` })),
    { id: 'above', label: `Πάνω από ${fe(top)}` },
  ];
}

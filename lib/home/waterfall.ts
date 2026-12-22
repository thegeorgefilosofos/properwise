// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΟ ΕΝΟΙΚΙΟ ΣΤΟ ΚΑΘΑΡΟ: Η ΓΕΩΜΕΤΡΙΑ ΤΟΥ ΚΑΤΑΡΡΑΚΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Η κορυφή της Επισκόπησης έγραφε τα μέρη του καθαρού σε λίστα: έσοδα και από
// κάτω κάθε αφαίρεση. Ο αριθμός διαβαζόταν, η αναλογία όχι: ότι ο φόρος παίρνει
// σχεδόν όσο οι δαπάνες ή ότι οι προμήθειες τρώνε το ένα έκτο των εσόδων το
// έβλεπε μόνο όποιος έκανε διαίρεση. Εδώ τα ΙΔΙΑ μέρη (lib/accounting/net.ts,
// όπως τα χτίζει το OverviewTab) γίνονται ράβδοι που κρέμονται η μία από την
// άλλη: τα έσοδα από το μηδέν, κάθε αφαίρεση από εκεί που σταμάτησε η
// προηγούμενη, το καθαρό ξανά από το μηδέν.
//
// ΚΑΝΕΝΑΣ ΥΠΟΛΟΓΙΣΜΟΣ ΦΟΡΟΥ ΕΔΩ. Ο καλών δίνει ποσά που ήδη έχει· εδώ ζουν μόνο
// θέσεις σε ποσοστό του πλάτους. Το καθαρό είναι αυτό του καλούντα, όχι το
// υπόλοιπο που βγαίνει εδώ: ένας αριθμός, μία πηγή.
// ═══════════════════════════════════════════════════════════════════════════

export type WaterfallKind = 'start' | 'minus' | 'total';

export interface WaterfallStep {
  kind: WaterfallKind;
  /** Το ποσό όπως γράφεται: οι αφαιρέσεις θετικές, το καθαρό με το πρόσημό του. */
  amount: number;
  /** Αρχή και πλάτος της ράβδου, σε ποσοστό του πλάτους (0–100). */
  left: number;
  width: number;
  /** Πού σταματά η τιμή μετά από αυτό το βήμα, σε ποσοστό: από εκεί κρέμεται το επόμενο. */
  end: number;
}

export interface Waterfall {
  steps: WaterfallStep[];
  /** Η θέση του μηδενός, σε ποσοστό. Πάνω από 0 μόνο όταν κάτι πέφτει κάτω από το μηδέν. */
  zero: number;
}

const finite = (n: number) => (Number.isFinite(n) ? n : 0);

/**
 * Τα βήματα του καταρράκτη. Αφαιρέσεις μηδενικές ή αρνητικές δεν γίνονται
 * ράβδοι (ο καλών αποφασίζει αν γράφει τη γραμμή τους). Με έσοδα μηδέν και
 * τίποτα άλλο, όλα έχουν πλάτος μηδέν: καμία διαίρεση με το μηδέν.
 */
export function waterfall(income: number, deductions: readonly number[], net: number): Waterfall {
  const start = Math.max(0, finite(income));
  const cuts = deductions.map(d => Math.max(0, finite(d)));
  const total = finite(net);
  const ends: number[] = [];
  let run = start;
  for (const c of cuts) { run -= c; ends.push(run); }
  const lo = Math.min(0, total, ...ends);
  const hi = Math.max(start, total, 0);
  const span = hi - lo;
  const at = (v: number) => (span > 0 ? ((v - lo) / span) * 100 : 0);
  const bar = (a: number, b: number) => {
    const l = at(Math.min(a, b));
    return { left: l, width: at(Math.max(a, b)) - l };
  };
  const steps: WaterfallStep[] = [{ kind: 'start', amount: start, ...bar(0, start), end: at(start) }];
  let from = start;
  cuts.forEach((c, i) => {
    steps.push({ kind: 'minus', amount: c, ...bar(from, ends[i]), end: at(ends[i]) });
    from = ends[i];
  });
  steps.push({ kind: 'total', amount: total, ...bar(0, total), end: at(total) });
  return { steps, zero: at(0) };
}

/**
 * Η ΙΔΙΑ ΠΡΑΞΗ ΣΕ ΜΙΑ ΡΑΒΔΟ, ΓΙΑ ΤΟ ΤΗΛΕΦΩΝΟ (κύμα 2, γύρος 2). Κάτω από τα 480
 * η σκάλα ψήλωνε την κορυφή κατά ~190: εκεί τα έσοδα είναι όλη η ράβδος και
 * κάθε αφαίρεση και το καθαρό ένα κομμάτι της, με τη σειρά τους. Πλάτη σε
 * ποσοστό του μεγαλύτερου από τα έσοδα και το άθροισμα των αφαιρέσεων, ώστε
 * χρονιά με αφαιρέσεις πάνω από τα έσοδα να μη βγαίνει έξω από τη ράβδο. Το
 * αρνητικό καθαρό δεν έχει κομμάτι (πλάτος 0): το λέει το ποσό του.
 */
export function stack(income: number, deductions: readonly number[], net: number): { cuts: number[]; net: number } {
  const cuts = deductions.map(d => Math.max(0, finite(d)));
  const whole = Math.max(Math.max(0, finite(income)), cuts.reduce((s, c) => s + c, 0));
  const at = (v: number) => (whole > 0 ? (v / whole) * 100 : 0);
  return { cuts: cuts.map(at), net: at(Math.max(0, finite(net))) };
}

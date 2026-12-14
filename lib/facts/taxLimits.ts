// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΦΟΡΟΛΟΓΙΚΑ ΟΡΙΑ: ΠΟΤΕ ΤΑ ΕΙΔΕ ΑΝΘΡΩΠΟΣ ΚΑΙ ΑΠΟ ΠΟΥ, ΣΤΗΝ ΟΘΟΝΗ
// ─────────────────────────────────────────────────────────────────────────
// Το μητρώο ισχύος (lib/legal/validity.ts) ξέρει για κάθε κλίμακα, συντελεστή
// και τέλος πότε ελέγχθηκε και από ποια πηγή. Καμία οθόνη δεν το έδειχνε: οι
// δημόσιοι υπολογιστές έγραφαν τον νόμο χωρίς ημερομηνία και η κάρτα της
// κλίμακας στη Λογιστική ούτε τον νόμο. Εδώ δεν αντιγράφεται καμία ημερομηνία·
// διαβάζεται από το μητρώο. Η γραμμή γράφεται με το `asOfLine` του καταλόγου τιμών.
// ═══════════════════════════════════════════════════════════════════════════
import { regulated } from '@/lib/legal/validity';
import { feWhole, fpRate } from '@/lib/core/format';
import type { TaxBracket } from '@/lib/billing/greekTax';
import type { AsOf } from './prices';

/**
 * Τα όρια που εμφανίζει κάθε δημόσιος υπολογιστής και κάθε οθόνη φόρου, ως
 * εγγραφές του μητρώου ισχύος. Η «τελευταία ενημέρωση» μιας ομάδας είναι ο
 * ΠΑΛΑΙΟΤΕΡΟΣ έλεγχος των εγγραφών της: τόσο φρέσκια είναι η σελίδα όσο το
 * πιο παλιό της νούμερο.
 */
export const TAX_LIMIT_GROUPS = {
  rent: ['rental-brackets', 'presumptive-deduction'],
  business: ['business-brackets'],
  enfia: ['enfia-coefficients', 'enfia-thresholds'],
  short: ['climate-levy', 'rental-brackets', 'str-registry'],
  yield: ['rental-brackets', 'presumptive-deduction', 'enfia-coefficients'],
} as const;
export type TaxLimitGroup = keyof typeof TAX_LIMIT_GROUPS;

const GROUP_LABEL: Record<TaxLimitGroup, string> = {
  rent: 'Κλίμακα φόρου ενοικίων και τεκμαρτή έκπτωση',
  business: 'Κλίμακα επιχειρηματικής δραστηριότητας',
  enfia: 'Συντελεστές και όρια ΕΝΦΙΑ',
  short: 'Τέλος ανθεκτικότητας, κλίμακα ενοικίων, μητρώο βραχυχρόνιας',
  yield: 'Κλίμακα ενοικίων, τεκμαρτή έκπτωση, ΕΝΦΙΑ',
};

/**
 * Το όνομα της πηγής όπως το διαβάζει ο άνθρωπος, από τη διεύθυνση του
 * μητρώου. Η οθόνη έγραφε «μητρώο ισχύος της εφαρμογής, με τον νόμο ή την
 * ΑΑΔΕ»: το μητρώο είναι δικό μας εργαλείο, η πηγή είναι ο νόμος ή η ΑΑΔΕ και
 * ο σύνδεσμος πήγαινε ήδη εκεί.
 */
export function sourceName(url: string | undefined): string {
  const r = sourceRef(url);
  // Αδιάσπαστο κενό μετά το «ΦΕΚ» και το τεύχος: δεν σπάει η παραπομπή.
  if (r.kind === 'fek') {
    const issue = ({ '1': 'Α΄', '2': 'Β΄', '4': 'Δ΄' } as Record<string, string>)[r.issue];
    return issue ? `ΦΕΚ\u00a0${issue}\u00a0${r.no}/${r.year}` : `ΦΕΚ\u00a0${r.no}/${r.year}`;
  }
  return r.kind === 'aade' ? 'ΑΑΔΕ' : 'ΑΑΔΕ ή ΦΕΚ';
}

/**
 * Τι είναι η πηγή, χωρίς λέξεις: Εθνικό Τυπογραφείο (τεύχος, αριθμός, έτος), ΑΑΔΕ ή άγνωστη.
 * Το διαβάζουν το `sourceName` και η αγγλική εφαρμογή («Government Gazette
 * B 5590/2026»), ώστε η διεύθυνση να αναλύεται σε ΕΝΑ σημείο.
 */
export type SourceRef = { kind: 'fek'; issue: string; no: string; year: string } | { kind: 'aade' } | { kind: 'unknown' };
export function sourceRef(url: string | undefined): SourceRef {
  if (!url) return { kind: 'unknown' };
  // Η διεύθυνση του Εθνικού Τυπογραφείου: /apiFEK/{τεύχος}/{έτος}/{αριθμός}/pdf.
  const fek = /et\.gr\/apiFEK\/(\d+)\/(\d{4})\/(\d+)/.exec(url);
  if (fek) return { kind: 'fek', issue: fek[1], year: fek[2], no: fek[3] };
  if (/(^|\.)aade\.gr\//.test(url.replace(/^https?:\/\//, ''))) return { kind: 'aade' };
  return { kind: 'unknown' };
}

/**
 * Ό,τι περιμένει το μητρώο για τους κανόνες μιας ομάδας (νόμος ή απόφαση που
 * θα τους αλλάξει), χωρίς διπλά. Η οθόνη το λέει δίπλα στην ημερομηνία ελέγχου
 * αντί να το κρύβει πίσω από ένα «ελέγχθηκε».
 */
export function taxLimitPending(group: TaxLimitGroup): { title: string; href: string; id: string }[] {
  const seen = new Set<string>();
  const out: { title: string; href: string; id: string }[] = [];
  for (const id of TAX_LIMIT_GROUPS[group]) {
    const p = regulated(id).pending;
    if (!p || seen.has(p.title)) continue;
    seen.add(p.title);
    // Το `id` της εγγραφής: με αυτό η αγγλική εφαρμογή βρίσκει τον τίτλο της.
    out.push({ title: p.title, href: p.href, id });
  }
  return out;
}

/** Πότε ελέγχθηκαν τα όρια μιας ομάδας και από πού, από το μητρώο ισχύος. */
export function taxLimitAsOf(group: TaxLimitGroup): AsOf {
  const rows = TAX_LIMIT_GROUPS[group].map(id => regulated(id));
  // Μία εγγραφή χωρίς ανθρώπινο έλεγχο (μόνο `toolReadAt`) κάνει όλη την ομάδα
  // «χωρίς ημερομηνία ελέγχου»: δεν δανείζεται την ημερομηνία των άλλων.
  const oldest = rows.some(r => r.checkedAt === null) ? null : rows.map(r => r.checkedAt as string).sort()[0] ?? null;
  return {
    label: GROUP_LABEL[group],
    checkedAt: oldest,
    source: sourceName(rows[0]?.source),
    url: rows[0]?.source,
    rules: true,
  };
}

/**
 * Η κλίμακα σε μία πρόταση, από τα ίδια κλιμάκια που υπολογίζουν τον φόρο:
 * «15% έως 12.000€, 25% έως 24.000€, 35% έως 36.000€ και 45% πάνω από αυτά».
 * Οθόνη που έγραφε την ίδια φράση με το χέρι θα έμενε στην περσινή κλίμακα την
 * πρώτη φορά που αλλάζει ο νόμος.
 */
export function bracketsSentence(brackets: readonly TaxBracket[]): string {
  const parts = brackets.map(b => (Number.isFinite(b.to)
    ? `${fpRate(b.rate * 100)} έως ${feWhole(b.to)}`
    : `${fpRate(b.rate * 100)} πάνω από αυτά`));
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} και ${parts[parts.length - 1]}` : parts.join('');
}

// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΔΕΙΧΝΕΙ Η ΠΥΛΗ ΚΑΙ ΜΕ ΠΟΙΑ ΣΕΙΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Ο ενοικιαστής ανοίγει τον σύνδεσμο από το κινητό για τρία πράγματα: να δει
// αν χρωστά, να πληρώσει, να στείλει μια βλάβη. Η σελίδα έλεγε πρώτα την
// οφειλή, μετά σε ΑΛΛΗ κάρτα πώς πληρώνει και μόνο στην τρίτη κάρτα ποιο σπίτι
// είναι. Το «Δήλωσα την πληρωμή» ερχόταν ΠΡΙΝ από το «Πληρωμή τώρα».
//
// ΤΩΡΑ: ποιο σπίτι → πόσα και πώς τα πληρώνει (μία κάρτα) → αίτημα → τα
// στοιχεία της μίσθωσης για αναφορά. Τίποτα εδώ δεν διαβάζει νέο πεδίο: ό,τι
// ήδη φέρνει το get_portal_data, σε άλλη σειρά.
// ═══════════════════════════════════════════════════════════════════════════

import { irisFits, irisMobile } from '@/lib/rent/iris'

/**
 * Ο σύνδεσμος πληρωμής γράφεται μόνο αν είναι https. Ο ιδιοκτήτης τον
 * πληκτρολογεί· ένα `javascript:` ή `http:` δεν φτάνει ποτέ σε κουμπί.
 */
export function payLink(link: unknown): string | null {
  return typeof link === 'string' && link.startsWith('https://') ? link : null;
}

/**
 * Ο IBAN σε τετράδες, όπως τυπώνεται στις τράπεζες. Μόνο για ανάγνωση: η
 * αντιγραφή παίρνει την αρχική τιμή. Σπάει σε κενά αντί για τη μέση ενός
 * αριθμού στα 390.
 */
export function groupIban(iban: string): string {
  return iban.replace(/\s+/g, '').replace(/(.{4})(?=.)/g, '$1 ');
}

/** Υπάρχει οφειλή που ζητά ενέργεια; */
export function hasDue(d: { total_due: number; due: readonly unknown[] }): boolean {
  return d.total_due > 0 && d.due.length > 0;
}

/**
 * Το ποσό χωρισμένο σε ψηφίο και μονάδα, για να γραφτεί το «€» μικρότερο και
 * πιο ανοιχτό δίπλα στο ψηφίο, όπως στην αρχική. Το κείμενο έρχεται πάντα από
 * τον μορφοποιητή· εδώ δεν γεννιέται κανένας αριθμός.
 */
export function splitAmount(text: string): { figure: string; unit: string; before: boolean } {
  const t = text.trim();
  if (t.endsWith('€')) return { figure: t.slice(0, -1).trim(), unit: '€', before: false };
  if (t.startsWith('€')) return { figure: t.slice(1).trim(), unit: '€', before: true };
  return { figure: t, unit: '', before: false };
}

export type DueState = 'declared' | 'late' | 'due';

/**
 * Η κατάσταση μιας δόσης. Δηλώθηκε: περιμένει τον ιδιοκτήτη. Καθυστερεί:
 * πέρασε η προθεσμία χωρίς δήλωση. Αλλιώς εκκρεμεί, μέσα στην προθεσμία.
 */
export function dueState(d: { declared: boolean; due_date: string | null }, today: string): DueState {
  if (d.declared) return 'declared';
  return d.due_date && d.due_date < today ? 'late' : 'due';
}

/** Η κατάσταση όλης της οφειλής: μία που καθυστερεί τη χρωματίζει όλη. */
export function overallState(due: readonly { declared: boolean; due_date: string | null }[], today: string): DueState | null {
  if (due.length === 0) return null;
  if (due.some(d => dueState(d, today) === 'late')) return 'late';
  return due.every(d => d.declared) ? 'declared' : 'due';
}

/** Ό,τι δεν έχει δηλωθεί ακόμη: για πληρωμή. */
export function amountsOf(due: readonly { amount: number; declared: boolean }[]): { toPay: number; awaiting: number } {
  // ΟΧΙ ΤΟ `total_due` ΤΗΣ ΒΑΣΗΣ: μετρά και τις δόσεις που ο ενοικιαστής
  // δήλωσε ότι πλήρωσε και περιμένουν τον ιδιοκτήτη. Σε λεπτά, για να μη
  // γράψει ποτέ 0,30000000000000004.
  let toPay = 0, awaiting = 0
  for (const d of due) {
    const c = Math.round((Number(d.amount) || 0) * 100)
    if (d.declared) awaiting += c; else toPay += c
  }
  return { toPay: toPay / 100, awaiting: awaiting / 100 }
}

type DueRow = { amount: number; declared: boolean; month: number; year: number }

/**
 * Η κορυφή της κάρτας «Οφειλή»: το μεγάλο ποσό (ό,τι μένει να πληρωθεί) και η
 * γραμμή από κάτω για όσα δηλώθηκαν. ΜΙΑ ΦΟΡΑ ΣΤΗΝ ΚΑΡΤΑ: η σημείωση ανά μήνα
 * έφυγε, γιατί σε μικτή κατάσταση η ίδια φράση έβγαινε τρεις φορές· τον μήνα
 * τον λέει η ετικέτα «Δηλώθηκε». Με έναν μόνο μήνα, δηλωμένο, η γραμμή παίρνει
 * και τον μήνα, ώστε να μη χρειάζεται δεύτερη γραμμή από κάτω.
 */
export function dueHeadline(due: readonly DueRow[]): {
  amount: number;
  declared: { amount: number; month: { month: number; year: number } | null } | null;
} {
  const a = amountsOf(due)
  if (!(a.awaiting > 0)) return { amount: a.toPay, declared: null }
  const single = due.length === 1 ? { month: due[0].month, year: due[0].year } : null
  return { amount: a.toPay, declared: { amount: a.awaiting, month: single } }
}

/** Ο IBAN σε τετράδες, ως λίστα: η σελίδα δένει κάθε τετράδα και σπάει μόνο ανάμεσά τους. */
export function ibanGroups(iban: string): string[] {
  return groupIban(iban.toUpperCase()).split(' ')
}

/**
 * Ποιος μήνας πληρώνεται στα στοιχεία πληρωμής: ο επιλεγμένος αν δεν έχει
 * δηλωθεί, αλλιώς ο πρώτος αδήλωτος, αλλιώς κανένας. ΠΟΤΕ δηλωμένος: η κάρτα
 * έδειχνε QR 650€ κάτω από κορυφή 0,00€ και μετά το «Πλήρωσα» το QR του μήνα
 * που μόλις δηλώθηκε.
 */
export function payTarget<T extends { id: string; declared: boolean }>(due: readonly T[], payId: string | null): T | null {
  const picked = due.find(d => d.id === payId && !d.declared)
  return picked ?? due.find(d => !d.declared) ?? null
}

/**
 * Η γραμμή «δηλώθηκε» σε κομμάτια: ο μήνας (μόνο με έναν δηλωμένο μήνα), το
 * ποσό και η κατάσταση. Το κείμενο έρχεται με « · » ανάμεσα στα κομμάτια· η
 * σελίδα δένει κάθε κομμάτι και βάζει τις τελείες με CSS (.tp-dots), ώστε
 * τελεία να μη μένει ποτέ στην άκρη της γραμμής.
 */
export function declaredParts(
  d: { amount: number; month: { month: number; year: number } | null },
  money: (n: number) => string,
  monthOf: (m: number, y: number) => string,
  say: string,
): string[] {
  const parts = say.replace('{x}', money(d.amount)).split(' · ')
  return d.month ? [monthOf(d.month.month, d.month.year), ...parts] : parts
}

/** Με ποιον τρόπο ξεκινά η πληρωμή από την κάρτα της οφειλής. */
export type PayWay = 'link' | 'iris' | 'iban'

/**
 * Το πρώτο κουμπί της οφειλής. Ο ενοικιαστής έπρεπε να κατέβει στα στοιχεία, να
 * αντιγράψει, να πληρώσει και να ξανανέβει για το «Πλήρωσα» (29/12/2026). Τώρα
 * το πρώτο πάτημα είναι δίπλα στο ποσό: ο σύνδεσμος του παρόχου αν τον έδωσε ο
 * ιδιοκτήτης, αλλιώς το κινητό για IRIS όταν το ποσό χωρά, αλλιώς ο IBAN.
 */
export function payWay(o: { link: string | null; iris: string | null | undefined; iban: string | null | undefined; amount: number }): PayWay | null {
  if (!(o.amount > 0)) return null
  if (o.link) return 'link'
  if (irisMobile(o.iris) && irisFits(o.amount)) return 'iris'
  return o.iban ? 'iban' : null
}

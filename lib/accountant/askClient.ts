// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΑΙΤΗΜΑ ΤΟΥ ΛΟΓΙΣΤΗ, ΟΠΩΣ ΤΟ ΔΙΑΒΑΖΕΙ Ο ΠΕΛΑΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Η βάση κρατά τη γραμμή του λογιστή, σε τρίτο πρόσωπο («Δεν έχει συμπληρώσει
// ΑΦΜ»). Ο πελάτης τη διάβαζε αυτούσια, χωρίς έτος: έμοιαζε με σχόλιο για κάποιον
// άλλον. Εδώ γίνεται πράξη σε δεύτερο πρόσωπο, με τη χρήση που αφορά.
//
// Το έτος ταξιδεύει μέσα στο κείμενο (`askItemWithYear`). Αίτημα που στάλθηκε πριν
// από αυτό παίρνει τη χρήση που ήταν ανοιχτή τη μέρα του.
// ═══════════════════════════════════════════════════════════════════════════
import { askParts, gapKeyOf } from '@/lib/data/accountant';
import { declarationYear } from '@/lib/core/declarationYear';

const n1 = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

const SAY: Record<string, (y: number, n: number) => string> = {
  no_properties: () => 'Καταχώρησε τα ακίνητά σου',
  no_expenses: y => `Καταχώρησε τις δαπάνες σου του ${y}`,
  uncategorised: (y, n) => `Βάλε κατηγορία σε ${n1(n, 'δαπάνη', 'δαπάνες')} του ${y}`,
  no_supplier_afm: (y, n) => `Συμπλήρωσε το ΑΦΜ του προμηθευτή σε ${n1(n, 'δαπάνη', 'δαπάνες')} του ${y}`,
  stays_no_fee: (y, n) => `Συμπλήρωσε την προμήθεια της πλατφόρμας σε ${n1(n, 'κράτηση', 'κρατήσεις')} του ${y}`,
  rents_unpaid: (y, n) => (n === 1 ? `Σημείωσε αν εισπράχθηκε 1 μίσθωμα του ${y}` : `Σημείωσε αν εισπράχθηκαν ${n} μισθώματα του ${y}`),
  owner_afm: y => `Συμπλήρωσε το ΑΦΜ σου για τη χρήση ${y}`,
  aade_e2: y => `Ανέβασε το προσυμπληρωμένο Ε2 του ${y}`,
  aade_diff: y => `Δες τις διαφορές με το προσυμπληρωμένο Ε2 του ${y}`,
  pack: y => `Στείλε τον φάκελο του ${y} στον λογιστή σου`,
};

/** `en`: η αγγλική φράση για το ίδιο κλειδί, `null` για ελεύθερο κείμενο (μένει όπως γράφτηκε). */
export type AskEn = (key: string, year: number, n: number) => string | null;

export function askForClient(r: { item: string; createdAt: string }, en?: AskEn): string {
  const { text, year } = askParts(r.item);
  const y = year ?? declarationYear(r.createdAt.slice(0, 10));
  const key = gapKeyOf(text);
  const n = Number(/^\d+/.exec(text)?.[0] ?? 1);
  if (!key) return year === null ? text : en ? `${text} · ${y}` : `${text} · χρήση ${y}`;
  return en?.(key, y, n) ?? SAY[key](y, n);
}

/** Ό,τι διαβάζει ο πελάτης όταν απαντά. Τα αγγλικά: ACCOUNTING_EN.dossier. */
export const ANSWER_SAY = {
  done: 'Ο λογιστής βλέπει ότι το έστειλες.',
  dismissed: 'Ο λογιστής βλέπει ότι δεν ισχύει.',
  undo: 'Αναίρεση',
  failed: 'Η απάντηση δεν γράφτηκε. Δοκίμασε ξανά.',
} as const;

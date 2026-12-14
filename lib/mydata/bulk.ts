// ═══════════════════════════════════════════════════════════════════════════
// «ΚΑΤΑΧΩΡΗΣΗ ΟΛΩΝ» ΣΤΟ myDATA
// ─────────────────────────────────────────────────────────────────────────
// Πέντε λογαριασμοί ΔΕΗ ήθελαν πέντε ανοίγματα και πέντε πατήματα. Τώρα ό,τι
// είναι βέβαιο μπαίνει με ένα: γνωστός πάροχος του μητρώου, κατηγορία από τον
// ίδιο τον χρήστη ή από το είδος του παρόχου (όχι από το όνομα του εκδότη) και
// ακίνητο βέβαιο (μόνο ένα, ή ιστορικό σε ένα). Ο,τι θέλει απάντηση (πώς
// πληρώθηκε, ασυνήθιστο ποσό, πιστωτικό) μένει για ένα ένα.
// ═══════════════════════════════════════════════════════════════════════════
import { providerByAfm, providerKind, KIND_CATEGORY } from './providers';
import { asksPayment } from './review';
import { suggestProperty, type PastFiling } from './propertyMatch';
import { BY_SLUG } from '@/lib/expenses/taxonomy';
import { centsLabel, expiringSoon } from './status';
import { MYDATA_PENDING_DAYS, MYDATA_EXPIRY_NOTICE_DAYS } from './retention';

export interface BulkDoc {
  id: string;
  counterpart_afm: string;
  counterpart_name?: string | null;
  category?: string | null;
  is_credit?: boolean | null;
  net_cents?: number | string | null;
  gross_cents?: number | string | null;
  review_reasons?: string[] | null;
  fetched_at?: string | null;
  /** Η βαθμίδα που έβαλε ο ταξινομητής: 'auto' ή 'review'· null στα παλιά. */
  tier?: string | null;
}


/** Η βέβαιη κατηγορία: η επιλογή του χρήστη, μετά το είδος του παρόχου. Ποτέ μαντεψιά από όνομα. */
function confidentSlug(d: BulkDoc): string {
  if (d.category && BY_SLUG[d.category]) return d.category;
  const kind = providerKind(providerByAfm(d.counterpart_afm));
  return kind ? KIND_CATEGORY[kind].slug : '';
}

/** Πόσες καταχωρήσεις του χρήστη χρειάζονται για να θεωρηθεί βέβαιο το ακίνητο. */
export const MIN_HISTORY = 3;

const bareAfm = (a: string | null | undefined) => String(a ?? '').replace(/\s+/g, '').replace(/^EL/i, '');
const filingsTo = (afm: string, propertyId: string, past: readonly PastFiling[]) =>
  past.filter(f => f.propertyId === propertyId && bareAfm(f.afm) === bareAfm(afm)).length;

/** Όσα μπαίνουν με το «Καταχώρηση όλων», με κατηγορία και ακίνητο. */
export function bulkFileable<D extends BulkDoc>(
  docs: readonly D[], properties: readonly { id: string }[], past: readonly PastFiling[],
): { doc: D; slug: string; propertyId: string }[] {
  const out: { doc: D; slug: string; propertyId: string }[] = [];
  for (const d of docs) {
    if (!providerByAfm(d.counterpart_afm) || d.is_credit) continue;
    // ΚΑΝΕΝΑΣ ΛΟΓΟΣ ΕΛΕΓΧΟΥ (αξιολόγηση #748): ούτε «πάροχος χωρίς επαλήθευση»,
    // ούτε «νέος πάροχος», ούτε «είδος παραστατικού». Ο,τι έχει λόγο, ένα ένα.
    if ((d.review_reasons ?? []).length > 0) continue;
    // ΒΑΘΜΙΔΑ ΑΠΟ ΤΟΝ ΤΑΞΙΝΟΜΗΤΗ (R4): το κενό `review_reasons` είναι και η
    // προεπιλογή της στήλης, οπότε μόνο του δεν αποδεικνύει έλεγχο. Μόνο ό,τι ο
    // ταξινομητής έκρινε «auto»· το «review» χωρίς λόγο (αναίρεση αυτόματης,
    // μετακίνηση από τη βάση) και τα παλιά χωρίς βαθμίδα μένουν για ένα ένα.
    if (d.tier !== 'auto') continue;
    const slug = confidentSlug(d);
    if (!slug || asksPayment({ is_credit: d.is_credit ?? null, net_cents: d.net_cents ?? null }, slug)) continue;
    const home = suggestProperty(d.counterpart_afm, properties, past);
    if (!home.propertyId) continue;
    // ΒΕΒΑΙΟ ΑΚΙΝΗΤΟ: το μόνο, ή τουλάχιστον τρεις καταχωρήσεις του χρήστη από
    // τον ίδιο πάροχο στο ίδιο ακίνητο. Μία παλιά καταχώρηση δεν είναι κανόνας.
    if (home.why !== 'only' && filingsTo(d.counterpart_afm, home.propertyId, past) < MIN_HISTORY) continue;
    out.push({ doc: d, slug, propertyId: home.propertyId });
  }
  return out;
}

/** Το κουμπί, ή `null` όταν δεν υπάρχουν τουλάχιστον δύο. */
export const bulkFileLabel = (n: number): string | null => (n >= 2 ? `Καταχώρηση όλων (${n})` : null);

const DAY = 86_400_000;

/**
 * Η ειδοποίηση λήξης, με πάροχο και ποσό του πρώτου που λήγει. «1 παραστατικό
 * σβήνει» δεν έλεγε ΠΟΙΟ· τώρα λέει «ΔΕΗ 124,00€». `null` όταν κανένα δεν λήγει.
 */
export function expiryNotice<D extends BulkDoc>(docs: readonly D[], now: Date, name: (d: D) => string): string | null {
  const life = MYDATA_PENDING_DAYS * DAY;
  const notice = MYDATA_EXPIRY_NOTICE_DAYS * DAY;
  const soon = docs
    .map(d => ({ d, left: Date.parse(d.fetched_at ?? '') + life - now.getTime() }))
    .filter(x => Number.isFinite(x.left) && x.left <= notice)
    .sort((a, b) => a.left - b.left);
  const n = expiringSoon(docs.map(d => d.fetched_at ?? '').filter(Boolean), now);
  if (!soon.length || !n) return null;
  const first = soon[0].d;
  const what = `${name(first)} ${centsLabel(Number(first.gross_cents), !!first.is_credit)}`;
  const days = `${MYDATA_EXPIRY_NOTICE_DAYS} ημέρες`;
  return n === 1
    ? `Το παραστατικό ${what} σβήνει σε ${days} χωρίς απόφαση.`
    : `${n} παραστατικά σβήνουν σε ${days} χωρίς απόφαση, πρώτο το ${what}.`;
}

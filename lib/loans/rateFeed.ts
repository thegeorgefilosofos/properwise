// ═══════════════════════════════════════════════════════════════════════════
// Η ΔΙΑΣΤΑΥΡΩΣΗ ΤΩΝ ΕΠΙΤΟΚΙΩΝ, ΧΩΡΙΣ ΔΙΚΤΥΟ ΚΑΙ ΧΩΡΙΣ ΒΑΣΗ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΕΚΑΝΕ Η ΤΡΟΦΟΔΟΣΙΑ ΠΡΙΝ. Μία φορά τον μήνα ρωτούσε ένα μοντέλο με
// αναζήτηση web και έγραφε ό,τι απαντούσε, αρκεί να ήταν αριθμός ανάμεσα σε
// 0,3 και 8. Ενα λάθος του μοντέλου —μια σελίδα του 2024, ένα επιτόκιο
// καταθέσεων αντί για στεγαστικό— θα έμπαινε στην οθόνη με σημερινή ημερομηνία
// και τη λέξη «επιβεβαιωμένο» δίπλα του. Και όταν αποτύγχανε, δεν άφηνε ίχνος:
// τα δεδομένα έμεναν του Ιουλίου και η οθόνη μετρούσε ημέρες.
//
// ΤΙ ΚΑΝΕΙ ΤΩΡΑ. Κάθε πρόταση συγκρίνεται με ό,τι ισχύει. Μια μικρή μεταβολή
// (ως μία ποσοστιαία μονάδα) είναι ό,τι κάνουν οι τράπεζες όταν αλλάζουν
// τιμολόγιο: εφαρμόζεται. Μια μεγάλη μεταβολή είναι είτε είδηση είτε λάθος:
// ΚΡΑΤΙΕΤΑΙ, γράφεται στο ημερολόγιο αλλαγών και εφαρμόζεται μόνο αν η
// επόμενη ανεξάρτητη εκτέλεση επιστρέψει ΤΗΝ ΙΔΙΑ τιμή. Δύο περάσματα που
// συμφωνούν είναι διασταύρωση· ένα πέρασμα είναι φήμη.
//
// ΓΙΑΤΙ ΕΙΝΑΙ ΚΑΘΑΡΗ ΣΥΝΑΡΤΗΣΗ ΣΕ ΔΙΚΟ ΤΗΣ ΑΡΧΕΙΟ. Την τρέχει η edge function
// στο Deno και τη δοκιμάζει το `tsx` εδώ, με τους ίδιους αριθμούς. Χωρίς
// εισαγωγές `@/`, ώστε να τη φορτώνουν και τα δύο περιβάλλοντα με σχετική
// διαδρομή — όπως κάνει ήδη το `lib/market/ecb.ts` για την τροφοδοσία της ΕΚΤ.
// ═══════════════════════════════════════════════════════════════════════════

// ΤΟ ΜΙΣΟ ΛΕΠΤΟ ΠΡΟΣ ΤΑ ΠΑΝΩ, ΑΝΤΙΓΡΑΦΟ ΤΟΥ lib/core/money `roundHalfUp`. Το
// αρχείο το φορτώνει και η edge function bank-rates-updater (Deno), που δεν
// λύνει το «@/» και θέλει κατάληξη «.ts», ενώ το tsc της εφαρμογής δεν τη
// δέχεται. Ίδιος κώδικας, ίδιο τεστ (rateFeed.test.ts).
function roundHalfUp(n: number, dp = 2): number {
  if (!Number.isFinite(n)) return n;
  const f = 10 ** dp;
  const r = Math.round(Number((Math.abs(n) * f).toPrecision(15))) / f;
  return n < 0 && r !== 0 ? -r : r;
}

/** Τα πεδία που ελέγχονται, με το κατώφλι ΚΡΑΤΗΣΗΣ του καθενός (ποσοστιαίες μονάδες). */
export const RATE_FIELDS = ['fixed_3yr', 'fixed_5yr', 'fixed_10yr', 'fixed_15yr', 'fixed_20yr'] as const;
export const SPREAD_FIELDS = ['variable_spread_min', 'variable_spread_max'] as const;
export type RateField = typeof RATE_FIELDS[number];
export type SpreadField = typeof SPREAD_FIELDS[number];
export type CheckedField = RateField | SpreadField | 'max_ltv';

/** Πάνω από τόσο, η μεταβολή περιμένει δεύτερη επιβεβαίωση. */
export const HOLD_ABOVE: Record<CheckedField, number> = {
  fixed_3yr: 1.0, fixed_5yr: 1.0, fixed_10yr: 1.0, fixed_15yr: 1.0, fixed_20yr: 1.0,
  variable_spread_min: 1.0, variable_spread_max: 1.0,
  max_ltv: 10,
};

/** Η γραμμή όπως ζει στον πίνακα `bank_rates`: τα σταθερά είναι κείμενο («2,40» ή «2.40-4.70»). */
export type CurrentBank = {
  bank_id: string;
  fixed_3yr: string | null; fixed_5yr: string | null; fixed_10yr: string | null;
  fixed_15yr: string | null; fixed_20yr: string | null;
  variable_spread_min: number | null; variable_spread_max: number | null;
  max_ltv: number | null;
  fixed_min?: number | string | null;
};

/** Η πρόταση του μοντέλου, ήδη στενεμένη σε αριθμούς από τον καλούντα. */
export type ProposedBank = Partial<Record<CheckedField, number>>;

export type Change = {
  bank_id: string;
  field: CheckedField;
  /** `null` όταν ο πίνακας δεν είχε τιμή. */
  old: number | null;
  next: number;
  delta: number | null;
};

/**
 * ΤΟ ΝΕΟ fixed_min, Ή null ΟΤΑΝ ΔΕΝ ΠΡΕΠΕΙ ΝΑ ΑΛΛΑΞΕΙ.
 *
 * Ξαναϋπολογιζόταν σε ΚΑΘΕ πέρασμα από τις στήλες 3 έως 20 ετών. Στις
 * 05/10/2026 έγραψε 2,90 πάνω στο 2,70 της Alpha: το σταθερό 1 έτους της Alpha
 * Κατοικία, γραμμένο από το δελτίο, που δεν έχει στήλη. Ο ίδιος κανόνας θα
 * έσβηνε και το 2,50 της Εθνικής. Αλλάζει μόνο όταν το πέρασμα ΕΦΑΡΜΟΣΕ αλλαγή
 * σε στήλη σταθερού.
 *
 * ΚΑΙ ΠΑΛΙ ΕΣΒΗΝΕ (01/01/2027): μια αλλαγή στο 10ετές της Alpha αρκούσε για να
 * χαθεί το 2,70. Οταν το τωρινό `fixed_min` είναι κάτω από κάθε στήλη, ανήκει σε
 * προϊόν χωρίς στήλη και μένει, εκτός αν μια νέα στήλη πέσει ακόμη πιο χαμηλά.
 *
 * @param applied οι αλλαγές που εφαρμόζονται σε αυτό το πέρασμα
 * @param next    οι στήλες σταθερού όπως θα είναι μετά το πέρασμα
 * @param current η γραμμή πριν από το πέρασμα
 */
export function recomputeFixedMin(
  applied: Pick<Change, 'field'>[],
  next: Partial<Record<RateField, unknown>>,
  current?: Partial<Record<RateField, unknown>> & { fixed_min?: number | string | null },
): number | null {
  if (!applied.some(c => (RATE_FIELDS as readonly string[]).includes(c.field))) return null;
  const lowest = (row: Partial<Record<RateField, unknown>>): number | null => {
    const vals = RATE_FIELDS.map(k => parseFloat(String(row[k] ?? ''))).filter(x => Number.isFinite(x));
    return vals.length ? Math.min(...vals) : null;
  };
  const min = lowest(next);
  if (min == null || !current) return min;
  const now = parseFloat(String(current.fixed_min ?? ''));
  const before = lowest(current);
  if (Number.isFinite(now) && before != null && now < before - 0.005 && min > now) return null;
  return min;
}

/**
 * ΤΑ ΣΤΑΘΕΡΑ ΠΟΥ ΔΕΝ ΣΤΕΚΟΥΝ ΩΣ ΤΙΜΟΚΑΤΑΛΟΓΟΣ ΔΕΝ ΓΡΑΦΟΝΤΑΙ (01/01/2027)
 *
 * Δύο λάθη πέρασαν από επίσημη σελίδα, μέσα στα όρια και κάτω από το κατώφλι:
 *   · ΕΘΝΙΚΗ: «σταθερό από 2,90% για 3, 5, 10, 15, 20 χρόνια» έγινε 2,90 σε κάθε
 *     διάρκεια. Το τιμολόγιο έχει 4,30 έως 4,50 στα 20 έτη. Ιδια τιμή σε τρεις ή
 *     περισσότερες διάρκειες είναι το «από» της σελίδας: κρατιέται μόνο στη
 *     μικρότερη διάρκεια, όπου όντως ισχύει.
 *   · CREDIA: 3,30 / 2,90 / 3,40 / 4,60 / 4,70, από τρία διαφορετικά προϊόντα.
 *     Τιμοκατάλογος ενός προϊόντος δεν πέφτει όσο μακραίνει η διάρκεια: αν η
 *     γραμμή που θα προκύψει πέφτει κάπου, δεν γράφεται κανένα σταθερό.
 */
export function coherentFixed(current: CurrentBank, proposed: ProposedBank): { proposed: ProposedBank; dropped: 'flat' | 'mixed' | null } {
  const out: ProposedBank = { ...proposed };
  const given = RATE_FIELDS.filter(f => out[f] != null);
  let dropped: 'flat' | 'mixed' | null = null;
  if (given.length >= 3 && given.every(f => Math.abs(out[f]! - out[given[0]]!) < 0.005)) {
    for (const f of given.slice(1)) delete out[f];
    dropped = 'flat';
  }
  // Κάθε διάρκεια όπως θα φαίνεται μετά. Τιμή ίση με άκρο του δημοσιευμένου
  // εύρους δεν αλλάζει τη στήλη (`diffBank`), οπότε μετρά το «από» της στήλης.
  const after = RATE_FIELDS.map(f => {
    const now = fromRate(current[f]);
    const next = out[f];
    if (next == null) return now;
    return rangeOf(current[f])?.some(end => Math.abs(end - next) < 0.005) ? now : next;
  }).filter((x): x is number => x != null);
  if (after.some((v, i) => i > 0 && v < after[i - 1] - 0.005)) {
    for (const f of RATE_FIELDS) delete out[f];
    return { proposed: out, dropped: 'mixed' };
  }
  return { proposed: out, dropped };
}

/**
 * Το «από» ενός επιτοκίου, όπως γράφεται στον πίνακα: «2.40-4.70» → 2,40,
 * «3,40» → 3,40. Το εύρος κρατά το ΧΑΜΗΛΟΤΕΡΟ, γιατί αυτό δείχνει η οθόνη
 * («από 2,40%») και αυτό συγκρίνεται με ό,τι επιστρέφει η αναζήτηση.
 */
export function fromRate(text: string | number | null | undefined): number | null {
  if (text == null) return null;
  const m = String(text).replace(',', '.').match(/-?\d+(\.\d+)?/);
  if (!m) return null;
  const v = parseFloat(m[0]);
  return Number.isFinite(v) ? roundHalfUp(v, 2) : null;
}

/**
 * Το εύρος ενός επιτοκίου, αν είναι γραμμένο ως εύρος: «2.50-2.90» → [2,50, 2,90].
 * Μονή τιμή ή κενό → null.
 */
export function rangeOf(text: string | number | null | undefined): [number, number] | null {
  if (text == null || typeof text === 'number') return null;
  const m = String(text).replace(/,/g, '.').match(/^\s*(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*$/);
  if (!m) return null;
  const lo = parseFloat(m[1]), hi = parseFloat(m[2]);
  return Number.isFinite(lo) && Number.isFinite(hi) && lo <= hi ? [lo, hi] : null;
}

/**
 * Ποια πεδία της πρότασης διαφέρουν από τη γραμμή. Ισότητα στο εκατοστό.
 *
 * ΤΙΜΗ ΜΕΣΑ ΣΤΟ ΕΥΡΟΣ ΔΕΝ ΕΙΝΑΙ ΑΛΛΑΓΗ (29.09.2026). Η Eurobank είχε από το
 * δελτίο της «2.50-2.90» για το 3ετές: 2,90 βασικό, 2,50 για πρώτη κατοικία.
 * Η αναζήτηση βρήκε 2,90 σε σελίδα συχνών ερωτήσεων, η σύγκριση κοίταξε μόνο
 * το «από» (2,50), είδε +0,40 και έγραψε «2.90» στη θέση του εύρους: το «από
 * 2,50%» χάθηκε, ενώ τίποτα δεν είχε αλλάξει. Αριθμός ίσος με ένα από τα δύο
 * άκρα του δημοσιευμένου εύρους είναι επιβεβαίωση, όχι μεταβολή. Αριθμός
 * ΑΝΑΜΕΣΑ στα άκρα παραμένει αλλαγή: στην Πειραιώς (2,40-4,70) ένα νέο «από»
 * 2,60 σημαίνει ότι το χαμηλότερο ανέβηκε.
 */
export function diffBank(current: CurrentBank, proposed: ProposedBank): Change[] {
  const out: Change[] = [];
  const fields: CheckedField[] = [...RATE_FIELDS, ...SPREAD_FIELDS, 'max_ltv'];
  for (const f of fields) {
    const next = proposed[f];
    if (next == null || !Number.isFinite(next)) continue;
    const raw = current[f];
    const range = rangeOf(raw as string | number | null | undefined);
    if (range && range.some(end => Math.abs(end - next) < 0.005)) continue;
    const old = typeof raw === 'number' ? roundHalfUp(raw, 2) : fromRate(raw);
    if (old != null && Math.abs(old - next) < 0.005) continue;
    out.push({ bank_id: current.bank_id, field: f, old, next, delta: old == null ? null : roundHalfUp((next - old), 2) });
  }
  return out;
}

/** Το κλειδί με το οποίο μια κρατημένη αλλαγή αναγνωρίζει τον εαυτό της στην επόμενη εκτέλεση. */
export const changeKey = (c: { bank_id: string; field: string; next: number }): string =>
  `${c.bank_id}:${c.field}:${c.next.toFixed(2)}`;

export type Decision = { apply: Change[]; hold: Change[] };

/**
 * Τι εφαρμόζεται και τι περιμένει.
 *
 * ΜΙΚΡΗ ΜΕΤΑΒΟΛΗ, Ή ΠΡΩΤΗ ΤΙΜΗ ΣΕ ΚΕΝΟ ΠΕΔΙΟ: εφαρμόζεται. ΜΕΓΑΛΗ ΜΕΤΑΒΟΛΗ:
 * κρατιέται — εκτός αν η ίδια ακριβώς τιμή είχε κρατηθεί σε προηγούμενη,
 * ανεξάρτητη εκτέλεση (`confirmed`), οπότε δύο περάσματα συμφώνησαν και
 * εφαρμόζεται. Μια τιμή που άλλαξε ανάμεσα στα δύο περάσματα ΔΕΝ επιβεβαιώνει
 * τίποτα: ξεκινά από την αρχή.
 */
export function decide(changes: Change[], confirmed: ReadonlySet<string>, holdAbove: Record<CheckedField, number> = HOLD_ABOVE): Decision {
  const apply: Change[] = [], hold: Change[] = [];
  for (const c of changes) {
    const big = c.delta != null && Math.abs(c.delta) > holdAbove[c.field];
    if (!big || confirmed.has(changeKey(c))) apply.push(c); else hold.push(c);
  }
  return { apply, hold };
}

/** Το ελάχιστο πλήθος τραπεζών για να θεωρηθεί ένα πέρασμα αξιόπιστο. */
export const MIN_BANKS = 3;

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ `verified_at` ΣΗΜΑΙΝΕΙ «ΤΟ ΕΙΔΑΜΕ ΣΤΗΝ ΙΔΙΑ ΤΗΝ ΤΡΑΠΕΖΑ»
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΣΦΑΛΜΑ, ΣΤΗ ΓΡΑΜΜΗ ΤΟΥ. Το κείμενο συστήματος του `bank-rates-updater`
// έστελνε το μοντέλο σε «επίσημες σελίδες τραπεζών, vresdaneio.gr,
// e-stegastiko.gr, Τράπεζα Ελλάδος». Δύο από τις τέσσερις πηγές είναι
// συγκριτικοί ιστότοποι τρίτων. Οποια τιμή γύριζε από εκεί έπαιρνε
// `verified_at: σήμερα` σαν να την είχε δει κανείς στην τράπεζα.
//
// ΓΙΑΤΙ ΕΧΕΙ ΣΗΜΑΣΙΑ ΚΑΙ ΔΕΝ ΕΙΝΑΙ ΤΥΠΙΚΟΤΗΤΑ. Ο συγκριτικός ιστότοπος ζει από
// προμήθεια παραπομπής: έχει κίνητρο να δείχνει το ελκυστικότερο νούμερο, όχι
// το ισχύον. Και γερνά — μια τιμή Ιουνίου κάθεται εκεί τον Σεπτέμβριο χωρίς
// ημερομηνία. Ο χρήστης όμως διαβάζει «επιβεβαιωμένο σήμερα» και συγκρίνει
// δάνειο τριάντα ετών πάνω σε αυτό.
//
// Η ΛΥΣΗ ΔΕΝ ΕΙΝΑΙ ΟΔΗΓΙΑ ΣΤΟ ΜΟΝΤΕΛΟ. Η οδηγία «μόνο επίσημες σελίδες» ήδη
// υπήρχε, μισή και το μοντέλο έφερνε ό,τι έβρισκε. Εδώ είναι έλεγχος: η
// διεύθυνση πρέπει να είναι στον τομέα ΤΗΣ ΤΡΑΠΕΖΑΣ. Οτιδήποτε άλλο μπορεί να
// γραφτεί ως πρόταση, ποτέ ως επιβεβαίωση.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Ο τομέας κάθε τράπεζας, με το `bank_id` του πίνακα `bank_rates`.
 *
 * ΓΙΑΤΙ ΤΟΜΕΑΣ ΚΑΙ ΟΧΙ ΠΛΗΡΗΣ ΔΙΕΥΘΥΝΣΗ: οι τράπεζες αναδιοργανώνουν τις
 * σελίδες τους δύο φορές τον χρόνο. Ενας κατάλογος πλήρων διευθύνσεων θα ήταν
 * ξεπερασμένος πριν προλάβει να φυλάξει τίποτα· ο τομέας δεν αλλάζει.
 */
export const BANK_HOSTS: Record<string, readonly string[]> = {
  ethniki: ['nbg.gr'],
  alpha: ['alpha.gr', 'alphabank.gr'],
  eurobank: ['eurobank.gr'],
  piraeus: ['piraeusbank.gr', 'piraeus.gr'],
  optima: ['optimabank.gr'],
  credia: ['crediabank.gr', 'crediabank.com', 'pancretabank.gr'],
};

/**
 * Είναι η διεύθυνση σελίδα της ίδιας της τράπεζας;
 *
 * Δέχεται και υποτομείς (`www.`, `retail.`), όχι όμως τομέα που απλώς ΠΕΡΙΕΧΕΙ
 * το όνομα: το «nbg.gr.example.com» δεν είναι η Εθνική. Γι' αυτό η σύγκριση
 * είναι σε όρια τελείας και όχι `includes`.
 */
export function isOfficialSource(bankId: string, url: string | null | undefined): boolean {
  if (!url) return false;
  let host: string;
  try { const u = new URL(url); if (u.protocol !== 'https:') return false; host = u.hostname.toLowerCase(); }
  catch { return false; }
  const hosts = BANK_HOSTS[bankId];
  if (!hosts) return false;
  if (!hosts.some(h => host === h || host.endsWith('.' + h))) return false;
  // ΣΥΧΝΕΣ ΕΡΩΤΗΣΕΙΣ ΔΕΝ ΕΙΝΑΙ ΔΕΛΤΙΟ, ΑΚΟΜΗ ΚΙ ΑΝ ΖΟΥΝ ΣΤΟ ΣΩΣΤΟ DOMAIN. Εκεί
  // γράφονται παραδείγματα («π.χ. επιτόκιο 2,90%, περιθώριο από 1,45%»), όχι
  // τιμολόγιο με ημερομηνία. Από τέτοια σελίδα η Eurobank «επιβεβαιώθηκε» στις
  // 29.09.2026 με περιθώριο 1,45% αντί για το 0,80% του δελτίου της.
  return !FAQ_PATH.test(new URL(url).pathname);
}

const FAQ_PATH = /(faq|suxnes|syxnes|sychnes|erotiseis|erwtiseis|erotisis)/i;

/**
 * ΠΟΥ ΓΡΑΦΕΙ ΚΑΘΕ ΤΡΑΠΕΖΑ ΤΟΝ ΤΙΜΟΚΑΤΑΛΟΓΟ ΤΗΣ ΚΑΙ ΠΟΙΟ ΕΙΝΑΙ ΤΟ ΒΑΣΙΚΟ ΠΡΟΪΟΝ
 *
 * Χωρίς όνομα προϊόντος η αναζήτηση διάλεγε μόνη της: στην Credia πήρε άλλη
 * διάρκεια από άλλο προϊόν. Τα ονόματα είναι όπως τα τυπώνει το έγγραφο.
 */
export const BANK_LISTS: Record<string, { product: string; url: string }> = {
  ethniki: { product: 'ΕΣΤΙΑ ΣΤΑΘΕΡΟ και ΕΣΤΙΑ ΠΡΟΝΟΜΙΟ κυμαινόμενο', url: 'https://www.nbg.gr/-/jssmedia/Files/Timologio/web_portal_elliniko_epitokia-timologio_daneiwn.pdf' },
  alpha: { product: 'Alpha Κατοικία', url: 'https://www.alpha.gr/-/media/AlphaGr/pdf-files/diafora-sunodeutika-pdf/xrisima-eggrafa/oroi-sunallagon-epitokia-katatheseon-xorigiseon.pdf' },
  eurobank: { product: 'στεγαστικό για αγορά ή ανέγερση', url: 'https://www.eurobank.gr/-/media/eurobank/rates/epitokia-daneiakon-proionton.pdf' },
  piraeus: { product: 'στεγαστικό σταθερού και κυμαινόμενου επιτοκίου', url: 'https://www.piraeusbank.gr/el/support/epitokia-deltia-timwn/' },
  optima: { product: 'στεγαστικό δάνειο', url: 'https://www.optimabank.gr/media/1kgfzcio/anx241_pinakas_epitokion_xorigitikon_proionton.pdf' },
  credia: { product: 'CrediaBank My Home', url: 'https://www.crediabank.com/media/c2jfhgdj/epitokia-katatheseon-horigiseon.pdf' },
};

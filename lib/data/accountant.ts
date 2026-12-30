// ═══════════════════════════════════════════════════════════════════════════
// Ο ΧΩΡΟΣ ΤΟΥ ΛΟΓΙΣΤΗ — ΤΟ ΣΤΡΩΜΑ ΔΕΔΟΜΕΝΩΝ
//
// Ο λογιστής ΔΕΝ έχει δικαίωμα ανάγνωσης στους πίνακες του ιδιοκτήτη. Κάθε
// νούμερο που βλέπει περνά από συνάρτηση της βάσης που ελέγχει τη σύνδεση και
// επιστρέφει ΜΟΝΟ ό,τι της ζητήσαμε ρητά. Εδώ ζει η μία πλευρά αυτής της
// συνομιλίας, ώστε το σχήμα της απάντησης να γράφεται μία φορά.
//
// ΤΟ «ΤΙ ΛΕΙΠΕΙ» ΔΕΝ ΥΠΟΛΟΓΙΖΕΤΑΙ ΣΤΗ ΒΑΣΗ. Η βάση μετρά, η εφαρμογή κρίνει.
// Ο κανόνας του τι λείπει ζει στο lib/accounting/dossier.ts μαζί με τη
// διατύπωση και το ποιος το φέρνει· γραμμένος και σε SQL, θα απέκλινε την
// πρώτη φορά που άλλαζε ο ένας από τους δύο. Εδώ μεταφράζονται οι ωμοί
// αριθμοί σε προτάσεις, με τον ίδιο κανόνα για κάθε πελάτη.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import { grDate } from '@/lib/core/format';

type Db = SupabaseClient;

/** Ό,τι μετρά η βάση για έναν πελάτη, χωρίς καμία κρίση πάνω του. */
export interface ClientCounts {
  ownerId: string;
  name: string;
  afm: string | null;
  linkedAt: string;
  /**
   * Πότε κινήθηκε τελευταία φορά ο φάκελος: η νεότερη καταχώρηση σε δαπάνες,
   * εισπράξεις, διαμονές ή έγγραφα.
   *
   * ΓΙΑΤΙ ΜΕΤΡΑΕΙ. Δύο πελάτες με τα ίδια κενά είναι εντελώς διαφορετική
   * δουλειά όταν ο ένας καταχώρησε χθες και ο άλλος τον Μάρτιο. `null` όταν
   * δεν έχει καταχωρήσει ποτέ τίποτα.
   */
  lastActivity: string | null;
  /**
   * Τα ανοιχτά αιτήματα ΟΛΟΚΛΗΡΑ, όχι σε πλήθος: ένας αριθμός δεν λέει ούτε τι
   * ζητήθηκε ούτε πότε, ούτε επιτρέπει να παρθεί πίσω.
   */
  requests: SentRequest[];
  /** Τι απάντησε ο πελάτης τελευταία, ένα ανά στοιχείο (20261230237000). Λείπει σε παλιότερη γραφή. */
  answered?: AnsweredRequest[];
  /**
   * Μπορώ να ενεργήσω για αυτόν τον πελάτη (αίτημα, Ε2, φάκελος); Ο Συνεργάτης
   * του γραφείου διαβάζει μόνο (20261104120000). Λείπει σε παλιότερη γραφή.
   */
  canAct?: boolean;
  /**
   * Τα στοιχεία επικοινωνίας του πελάτη για το «Ζήτησέ το» με email, WhatsApp,
   * Viber ή SMS. ΔΕΝ ΤΑ ΣΤΕΛΝΕΙ ΑΚΟΜΗ Η ΒΑΣΗ: το `accountant_clients_overview`
   * δίνει μόνο όνομα και ΑΦΜ. Οσο λείπουν, το αίτημα φεύγει μόνο στην εφαρμογή.
   */
  email?: string | null;
  phone?: string | null;
  /** Τα μέλη του γραφείου που έχουν αναλάβει τον πελάτη. */
  assignees?: { userId: string; name: string }[];
  properties: number;
  expenses: number;
  uncategorised: number;
  noSupplierAfm: number;
  rentsUnpaid: number;
  stays: number;
  staysNoFee: number;
  openRequests: number;
  /**
   * Το προσυμπληρωμένο Ε2 και ο φάκελος ανά ΑΦΜ (20261001120000). Πλήθη,
   * ημερομηνίες και η διαδρομή του φακέλου που έστειλε ο ίδιος ο ιδιοκτήτης.
   * Λείπει σε απάντηση παλιότερης γραφής της συνάρτησης.
   */
  e2?: ClientE2;
}

export interface ClientPack {
  ownerAfm: string;
  /** Διαφορές με το προσυμπληρωμένο· null όταν δεν έχει γίνει σύγκριση. */
  differences: number | null;
  checkedAt: string | null;
  missingCount: number;
  missingTop: string[];
  filePath: string | null;
  sizeBytes: number | null;
  sharedAt: string | null;
}

export interface ClientE2 {
  aadeRows: number;
  aadeChangedAt: string | null;
  packs: ClientPack[];
}

/** Η σύγκριση με το προσυμπληρωμένο, σε μία κατάσταση για τη λίστα του λογιστή. */
export type AadeState =
  | { kind: 'not_uploaded' }
  /**
   * `last`: η τελευταία σύγκριση που ΕΧΕΙ γίνει, πριν ανέβουν οι νέες γραμμές.
   * Ζει ήδη στη βάση (`accountant_packs`) και λέγεται, σημασμένη ως παλιά: ο
   * λογιστής δεν περιμένει τον πελάτη για να μάθει τι ίσχυε ως τότε.
   */
  | { kind: 'pending'; uploadedAt?: string | null; last?: { count: number; checkedAt: string } }
  | { kind: 'matches' }
  | { kind: 'differences'; count: number };

/**
 * ΤΙ ΞΕΡΕΙ Ο ΛΟΓΙΣΤΗΣ ΓΙΑ ΤΗ ΣΥΓΚΡΙΣΗ, ΧΩΡΙΣ ΝΑ ΔΕΙ ΤΑ ΔΕΔΟΜΕΝΑ. Η σύγκριση
 * τρέχει στη συσκευή του ιδιοκτήτη, με τα δικά του δεδομένα. Γράφει μόνο
 * το πλήθος των διαφορών. Αν οι γραμμές της ΑΑΔΕ άλλαξαν ΜΕΤΑ (π.χ. τις ανέβασε
 * ο λογιστής), το παλιό πλήθος δεν ισχύει: λέγεται «εκκρεμεί», όχι «συμφωνεί».
 */
export function aadeStateOf(e2: ClientE2 | undefined): AadeState {
  if (!e2 || e2.aadeRows === 0) return { kind: 'not_uploaded' };
  const checked = e2.packs.filter(p => p.checkedAt && p.differences != null);
  if (!checked.length) return { kind: 'pending', uploadedAt: e2.aadeChangedAt };
  const count = checked.reduce((s, p) => s + (p.differences ?? 0), 0);
  if (e2.aadeChangedAt && checked.some(p => (p.checkedAt as string) < (e2.aadeChangedAt as string))) {
    const at = checked.map(p => p.checkedAt as string).sort()[0];
    return { kind: 'pending', uploadedAt: e2.aadeChangedAt, last: { count, checkedAt: at } };
  }
  return count === 0 ? { kind: 'matches' } : { kind: 'differences', count };
}

/** Η φράση της κατάστασης, ίδια σε κάθε σημείο του χώρου του λογιστή. */
export function aadeStateLabel(st: AadeState): string {
  switch (st.kind) {
    case 'not_uploaded': return 'Το προσυμπληρωμένο Ε2 δεν έχει ανέβει';
    case 'pending': {
      // Η ΣΥΓΚΡΙΣΗ ΤΡΕΧΕΙ ΣΤΗ ΣΥΣΚΕΥΗ ΤΟΥ ΠΕΛΑΤΗ, ΟΧΙ ΣΤΗ ΒΑΣΗ. Οι γραμμές της
      // ΑΑΔΕ και τα στοιχεία του πελάτη υπάρχουν στον διακομιστή, ο κανόνας της
      // σύγκρισης όμως ζει στο lib/billing/e2Reconcile.ts και ταιριάζει με ΑΦΜ
      // μισθωτών, που ο λογιστής δεν διαβάζει. Το νέο αποτέλεσμα γράφεται όταν
      // ανοίξει ο πελάτης· ως τότε λέγεται ό,τι ίσχυε, με την ημερομηνία του.
      const up = st.uploadedAt ? ` ${grDate(st.uploadedAt)}` : '';
      const head = `Το προσυμπληρωμένο ανέβηκε${up}· η νέα σύγκριση γίνεται όταν ανοίξει την εφαρμογή ο πελάτης`;
      if (!st.last) return head;
      const n = st.last.count === 0 ? 'καμία διαφορά' : st.last.count === 1 ? 'μία διαφορά' : `${st.last.count} διαφορές`;
      return `${head}. Η προηγούμενη σύγκριση (${grDate(st.last.checkedAt)}) έβρισκε ${n}.`;
    }
    case 'matches': return 'Συμφωνεί με το προσυμπληρωμένο Ε2';
    case 'differences': return `${st.count === 1 ? 'Μία διαφορά' : `${st.count} διαφορές`} με το προσυμπληρωμένο Ε2`;
  }
}

/** Ενα αίτημα που έχει ήδη σταλεί, όπως το βλέπει ο λογιστής στη λίστα του. */
export interface SentRequest {
  id: string;
  item: string;
  /** Η σημείωση που έγραψε ο λογιστής δίπλα του. Κενή όταν δεν έγραψε. */
  note: string | null;
  createdAt: string;
}

/** Αίτημα που απάντησε ο πελάτης: «το έστειλα» (`done`) ή «δεν ισχύει» (`dismissed`). */
export interface AnsweredRequest { item: string; status: 'done' | 'dismissed'; at: string }

/** Μια εκκρεμότητα, όπως θα τη διάβαζε ο ιδιοκτήτης στο τηλέφωνο. */
export interface Gap {
  /** Σταθερό κλειδί, ώστε το ίδιο αίτημα να μη γράφεται δύο φορές. */
  key: string;
  /** Τι λείπει, σε μία φράση που στέκεται μόνη της. */
  item: string;
  /** Πόσο σοβαρό: τα μπλοκαριστικά πρώτα, πάντα. */
  blocking: boolean;
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/**
 * Τι λείπει από έναν πελάτη, από τους αριθμούς που μέτρησε η βάση.
 *
 * ΣΕΙΡΑ ΜΕ ΝΟΗΜΑ. Πρώτα ό,τι εμποδίζει τη δήλωση, μετά ό,τι τη χαλάει χωρίς να
 * τη σταματά. Μέσα σε κάθε ομάδα, το ακριβότερο πρώτο.
 */
export function gapsOf(c: ClientCounts): Gap[] {
  const out: Gap[] = [];

  if (c.properties === 0) {
    out.push({ key: 'no_properties', item: 'Δεν έχει καταχωρήσει κανένα ακίνητο', blocking: true });
    return out;   // Χωρίς ακίνητο, τα υπόλοιπα δεν έχουν νόημα να ειπωθούν.
  }
  if (c.expenses === 0) {
    out.push({ key: 'no_expenses', item: 'Καμία καταχωρημένη δαπάνη για τη χρήση', blocking: true });
  }
  if (c.uncategorised > 0) {
    out.push({
      key: 'uncategorised',
      item: `${c.uncategorised} ${plural(c.uncategorised, 'δαπάνη χωρίς κατηγορία', 'δαπάνες χωρίς κατηγορία')}`,
      blocking: true,
    });
  }
  if (c.noSupplierAfm > 0) {
    out.push({
      key: 'no_supplier_afm',
      item: `${c.noSupplierAfm} ${plural(c.noSupplierAfm, 'δαπάνη χωρίς ΑΦΜ προμηθευτή', 'δαπάνες χωρίς ΑΦΜ προμηθευτή')}`,
      blocking: false,
    });
  }
  if (c.staysNoFee > 0) {
    out.push({
      key: 'stays_no_fee',
      item: `${c.staysNoFee} ${plural(c.staysNoFee, 'κράτηση πλατφόρμας χωρίς προμήθεια', 'κρατήσεις πλατφόρμας χωρίς προμήθεια')}`,
      blocking: false,
    });
  }
  if (c.rentsUnpaid > 0) {
    out.push({
      key: 'rents_unpaid',
      item: `${c.rentsUnpaid} ${plural(c.rentsUnpaid, 'ανείσπρακτο μίσθωμα', 'ανείσπρακτα μισθώματα')}`,
      blocking: false,
    });
  }
  if (!c.afm) {
    out.push({ key: 'owner_afm', item: 'Δεν έχει συμπληρώσει ΑΦΜ', blocking: false });
  }
  // Ο ΠΕΛΑΤΗΣ ΠΟΥ ΕΡΧΕΤΑΙ ΕΤΟΙΜΟΣ: προσυμπληρωμένο που συμφωνεί και φάκελος.
  // Λείπουν από απάντηση παλιότερης γραφής της βάσης: τότε δεν λέγεται τίποτα.
  if (c.e2) {
    const st = aadeStateOf(c.e2);
    if (st.kind === 'not_uploaded') out.push({ key: 'aade_e2', item: 'Δεν έχει ανέβει το προσυμπληρωμένο Ε2', blocking: false });
    if (st.kind === 'differences') out.push({ key: 'aade_diff', item: aadeStateLabel(st), blocking: true });
    if (!c.e2.packs.some(p => p.filePath)) out.push({ key: 'pack', item: 'Δεν έχει στείλει τον φάκελο για τον λογιστή', blocking: false });
  }
  return out;
}

/**
 * Ποια εκκρεμότητα αφορά ένα αίτημα, από το κείμενο που στάλθηκε.
 *
 * ΤΟ ΑΙΤΗΜΑ ΚΡΑΤΑ ΚΕΙΜΕΝΟ, ΟΧΙ ΚΛΕΙΔΙ (`accountant_requests.item`). Η λίστα
 * ταίριαζε αίτημα και γραμμή με ΙΣΟ κείμενο: το «25 δαπάνες χωρίς ΑΦΜ
 * προμηθευτή» που στάλθηκε χθες δεν ήταν πια ίσο με το σημερινό «26 …», οπότε
 * η γραμμή έλεγε «Ζήτησέ το» και το αίτημα έμενε από κάτω, σε δεύτερη λίστα.
 * Εδώ το κείμενο διαβάζεται ως ΣΧΗΜΑ: ίδια φράση, όποιος κι αν είναι ο αριθμός.
 */
const ITEM_KEY: [RegExp, string][] = [
  [/^Δεν έχει καταχωρήσει κανένα ακίνητο$/, 'no_properties'],
  [/^Καμία καταχωρημένη δαπάνη για τη χρήση$/, 'no_expenses'],
  [/^\d+ δαπάν(?:η|ες) χωρίς κατηγορία$/, 'uncategorised'],
  [/^\d+ δαπάν(?:η|ες) χωρίς ΑΦΜ προμηθευτή$/, 'no_supplier_afm'],
  [/^\d+ (?:κράτηση|κρατήσεις) πλατφόρμας χωρίς προμήθεια$/, 'stays_no_fee'],
  [/^\d+ ανείσπρακτ(?:ο μίσθωμα|α μισθώματα)$/, 'rents_unpaid'],
  [/^Δεν έχει συμπληρώσει ΑΦΜ$/, 'owner_afm'],
  [/^Δεν έχει ανέβει το προσυμπληρωμένο Ε2$/, 'aade_e2'],
  [/^(?:Μία διαφορά|\d+ διαφορές) με το προσυμπληρωμένο Ε2$/, 'aade_diff'],
  [/^Δεν έχει στείλει τον φάκελο για τον λογιστή$/, 'pack'],
];

// Η ΧΡΗΣΗ ΤΑΞΙΔΕΥΕΙ ΜΕΣΑ ΣΤΟ ΑΙΤΗΜΑ. Ο πίνακας δεν έχει στήλη για το έτος και ο πελάτης
// δεν ήξερε για ποια χρονιά του ζητούν τον φάκελο.
const YEAR_TAIL = / · χρήση (\d{4})$/;
export const askItemWithYear = (item: string, year: number): string => `${item.trim()} · χρήση ${year}`;
export function askParts(item: string): { text: string; year: number | null } {
  const t = item.trim(), m = YEAR_TAIL.exec(t);
  return m ? { text: t.slice(0, m.index), year: Number(m[1]) } : { text: t, year: null };
}

export function gapKeyOf(item: string): string | null {
  const t = askParts(item).text;
  return ITEM_KEY.find(([re]) => re.test(t))?.[1] ?? null;
}

/** Μία γραμμή της κάρτας: η εκκρεμότητα και τα ανοιχτά αιτήματά της, νεότερο πρώτο. */
export interface GapRow { gap: Gap; requests: SentRequest[] }

/**
 * ΕΝΑ ΓΕΓΟΝΟΣ, ΜΙΑ ΓΡΑΜΜΗ. Η κάρτα είχε δύο πηγές για το «ζητήθηκε»: τη λίστα
 * των εκκρεμοτήτων (με κουμπί «Ζητήθηκε» από τοπική μνήμη της οθόνης ή από
 * ίσο κείμενο) και το «Σε εκκρεμότητα» (από τη βάση). Οταν το αίτημα παιρνόταν
 * πίσω, η τοπική μνήμη κρατούσε το «Ζητήθηκε»· όταν άλλαζε ο αριθμός, το ίδιο
 * αίτημα έβγαινε δύο φορές. Τώρα και τα δύο βγαίνουν ΑΠΟ ΕΔΩ, από τα αιτήματα
 * της βάσης: κάθε αίτημα κάθεται στη γραμμή της εκκρεμότητάς του· μόνο όσα
 * δεν αντιστοιχούν σε καμία σημερινή εκκρεμότητα πάνε στα «άλλα».
 */
export function joinRequests(gaps: readonly Gap[], requests: readonly SentRequest[], year?: number): { rows: GapRow[]; other: SentRequest[] } {
  // Αίτημα άλλης χρήσης δεν κλείνει τη γραμμή αυτής: πάει στα «άλλα», με το έτος του.
  const sameYear = (r: SentRequest) => { const y = askParts(r.item).year; return y === null || year === undefined || y === year; };
  const newest = [...requests].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  const keys = new Set(gaps.map(g => g.key));
  const rows = gaps.map(gap => ({ gap, requests: newest.filter(r => sameYear(r) && gapKeyOf(r.item) === gap.key) }));
  const other = newest.filter(r => { const k = gapKeyOf(r.item); return !k || !keys.has(k) || !sameYear(r); }).reverse();
  return { rows, other };
}

/** Η νεότερη απάντηση του πελάτη για μια εκκρεμότητα που μένει ανοιχτή, ή `null`. */
export function answerFor(key: string, answered: readonly AnsweredRequest[] | undefined, year: number): AnsweredRequest | null {
  const of = (answered ?? []).filter(a => { const y = askParts(a.item).year; return gapKeyOf(a.item) === key && (y === null || y === year); });
  return of.reduce<AnsweredRequest | null>((best, a) => (!best || a.at > best.at ? a : best), null);
}

/** Πόσο έτοιμος είναι ο φάκελός του, σε μία λέξη που δεν κρύβει τίποτα. */
export function readinessOf(gaps: readonly Gap[]): { label: string; blocking: number } {
  const blocking = gaps.filter(g => g.blocking).length;
  if (gaps.length === 0) return { label: 'Έτοιμος', blocking: 0 };
  if (blocking === 0) return { label: 'Σχεδόν έτοιμος', blocking: 0 };
  return { label: 'Με εκκρεμότητες', blocking };
}

// ── ΟΙ ΤΕΣΣΕΡΙΣ ΚΛΗΣΕΙΣ ────────────────────────────────────────────────────

/** Ο λογιστής διεκδικεί σύνδεσμο που του έστειλε ιδιοκτήτης. */
export async function claim(db: Db, token: string): Promise<{ ok: boolean; owner?: string; reason?: string }> {
  const { data, error } = await db.rpc('accountant_claim', { p_token: token.trim() });
  if (error) return { ok: false, reason: 'error' };
  return (data ?? { ok: false, reason: 'error' }) as { ok: boolean; owner?: string; reason?: string };
}

/**
 * Ολοι οι πελάτες που τον εξουσιοδότησαν, με τους αριθμούς της χρήσης.
 *
 * ΤΟ ΣΦΑΛΜΑ ΤΑΞΙΔΕΥΕΙ ΜΑΖΙ ΚΑΙ ΟΧΙ ΓΙΑ ΤΥΠΙΚΟΤΗΤΑ. Εδώ γραφόταν
 * `if (error || !Array.isArray(data)) return []`: η αποτυχία της ανάγνωσης
 * γινόταν άδεια λίστα, δηλαδή η ΙΔΙΑ απάντηση με «δεν σε εξουσιοδότησε κανείς».
 * Λογιστής με ογδόντα πελάτες, με ληγμένη συνεδρία ή στιγμιαία πτώση δικτύου,
 * διάβαζε ότι δεν έχει κανέναν και ότι πρέπει να ζητήσει σύνδεσμο από τον
 * ιδιοκτήτη — για πελάτες που έχει ήδη.
 *
 * Το ίδιο μοτίβο με το `profileOutcome` της χρέωσης: μία ανάγνωση, δύο
 * αποτελέσματα που ΔΕΝ συγχέονται.
 */
/**
 * Η άρνηση της βάσης όταν λείπει το δεύτερο βήμα (`mfa_required`). Τα μέλη
 * γραφείου τη συναντούν σε κάθε κλήση ώσπου να δηλώσουν συσκευή
 * (20261104150000): δεν είναι «δεν διαβάστηκε», είναι «κάνε πρώτα αυτό».
 */
export const secondStepAsked = (error: { message?: string } | null | undefined) =>
  /mfa_required/.test(error?.message ?? '');

export async function clients(db: Db, year: number): Promise<{ rows: ClientCounts[]; failed: boolean; secondStep?: boolean }> {
  const { data, error } = await db.rpc('accountant_clients_overview', { p_year: year });
  if (error) return { rows: [], failed: !secondStepAsked(error), secondStep: secondStepAsked(error) };
  return { rows: Array.isArray(data) ? (data as ClientCounts[]) : [], failed: false };
}

/**
 * Ο φάκελος ενός πελάτη για τον συνδεδεμένο λογιστή ή το μέλος γραφείου.
 *
 * Η ΑΔΕΙΑ ΚΡΙΝΕΤΑΙ ΑΠΟ ΤΟ ΠΡΟΣΩΠΟ, ΣΕ ΚΑΘΕ ΚΛΗΣΗ (`firm_client_data`,
 * 20261104150000). Πριν, ο περιηγητής του μέλους κρατούσε το token του
 * ιδιοκτήτη και το πρώην μέλος διάβαζε ως τη λήξη του. Τώρα η αφαίρεση από το
 * γραφείο ή η ανάκληση κόβουν από την επόμενη κλήση.
 *
 *   data        ο φάκελος
 *   gone        η βάση απάντησε «όχι πια»: ανάκληση, αποχώρηση, ληγμένος σύνδεσμος
 *   secondStep  λείπει το δεύτερο βήμα
 *   failed      δεν πήραμε απάντηση
 */
export async function clientData<T = unknown>(db: Db, ownerId: string, year: number):
  Promise<{ data: T | null; gone: boolean; secondStep: boolean; failed: boolean }> {
  const { data, error } = await db.rpc('firm_client_data', { p_owner: ownerId, p_year: year });
  if (error) return { data: null, gone: false, secondStep: secondStepAsked(error), failed: !secondStepAsked(error) };
  return { data: (data as T) ?? null, gone: data == null, secondStep: false, failed: false };
}

/** «Ζήτησέ το»: γράφει εκκρεμότητα που ο ιδιοκτήτης βλέπει στον πίνακά του. */
export async function request(db: Db, ownerId: string, item: string, note?: string): Promise<boolean> {
  const { data, error } = await db.rpc('accountant_request_item', {
    p_owner: ownerId, p_item: item, p_note: note ?? null,
  });
  if (error) return false;
  return Boolean((data as { ok?: boolean } | null)?.ok);
}

/**
 * ΠΑΙΡΝΕΙ ΠΙΣΩ ΑΙΤΗΜΑ ΠΟΥ ΕΣΤΕΙΛΕ ΚΑΤΑ ΛΑΘΟΣ.
 *
 * Η πολιτική `accountant_requests_withdraw` το επιτρέπει από την πρώτη μέρα
 * και καμία οθόνη δεν το πρόσφερε: ο λογιστής που ζητούσε λάθος πράγμα άφηνε
 * στον ιδιοκτήτη μια εκκρεμότητα που δεν έκλεινε ποτέ.
 */
export async function withdrawRequest(db: Db, id: string): Promise<boolean> {
  const { error } = await db.from('accountant_requests').delete().eq('id', id);
  return !error;
}

/**
 * ΒΓΑΖΕΙ ΠΕΛΑΤΗ ΑΠΟ ΤΗ ΛΙΣΤΑ ΤΟΥ ΛΟΓΙΣΤΗ.
 *
 * ΔΕΝ ΕΙΝΑΙ ΑΝΑΚΛΗΣΗ, ΕΙΝΑΙ ΤΑΚΤΟΠΟΙΗΣΗ. Η ανάκληση ανήκει στον ιδιοκτήτη και
 * μένει δική του. Ομως ο λογιστής που έχασε πελάτη έβλεπε τη γραμμή του για
 * πάντα και μετρούσε στο «δεν κλείνουν»: το εργαλείο του τον χρέωνε δουλειά
 * που δεν έχει. Η ίδια γραμμή ξαναγεννιέται με τον σύνδεσμο, αν χρειαστεί.
 */
export async function dropClient(db: Db, ownerId: string): Promise<boolean> {
  const { error } = await db.from('accountant_clients').delete().eq('owner_id', ownerId);
  return !error;
}

/** Η άλλη πλευρά: ποιος λογιστής βλέπει τα δικά μου. */
export async function myAccountants(db: Db): Promise<{ accountantId: string; name: string; firmName?: string | null; linkedAt: string }[]> {
  const { data, error } = await db.rpc('my_accountants');
  if (error || !Array.isArray(data)) return [];
  return data as { accountantId: string; name: string; firmName?: string | null; linkedAt: string }[];
}

// ── Η ΠΛΕΥΡΑ ΤΟΥ ΙΔΙΟΚΤΗΤΗ ─────────────────────────────────────────────────
// Τα αιτήματα τα διαβάζει απευθείας: η RLS του πίνακα τον περιορίζει ήδη στα
// δικά του. Δεν χρειάζεται συνάρτηση που παρακάμπτει και όπου δεν χρειάζεται,
// δεν μπαίνει.

export interface OpenRequest {
  id: string;
  item: string;
  note: string | null;
  createdAt: string;
  /** Ποιος ζήτησε. Χωρίς όνομα, η ειδοποίηση λέει «κάποιος σου ζήτησε κάτι». */
  from: string;
}

export async function openRequests(db: Db): Promise<OpenRequest[]> {
  const [{ data }, who] = await Promise.all([
    db.from('accountant_requests')
      .select('id,item,note,created_at,accountant_id')
      .eq('status', 'open')
      .order('created_at'),
    myAccountants(db),
  ]);
  // Το γραφείο πρώτα: ο πελάτης ξέρει το γραφείο του, όχι ποιο μέλος πάτησε το κουμπί.
  const nameOf = new Map(who.map(a => [a.accountantId, a.firmName || a.name]));
  return (data ?? []).map(r => ({
    id: r.id as string,
    item: r.item as string,
    note: (r.note ?? null) as string | null,
    createdAt: r.created_at as string,
    from: nameOf.get(r.accountant_id as string) ?? 'Ο λογιστής σου',
  }));
}

/** «Το έστειλα», «δεν ισχύει» ή η αναίρεσή τους (`open`). Το κείμενο του αιτήματος δεν το αγγίζει. */
export async function answerRequest(db: Db, id: string, status: 'done' | 'dismissed' | 'open'): Promise<boolean> {
  const { error } = await db.from('accountant_requests')
    .update({ status, resolved_at: status === 'open' ? null : new Date().toISOString() })
    .eq('id', id);
  return !error;
}

// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΣΟΥ ΟΦΕΙΛΟΥΝ, ΤΙ ΟΦΕΙΛΕΙΣ.
// ─────────────────────────────────────────────────────────────────────────
// Η αρχική οθόνη άνοιγε με «Μηνιαίο ενοίκιο · Μεικτή απόδοση · Καθαρή απόδοση».
// Τρεις αριθμοί που δεν αλλάζουν από μήνα σε μήνα και δεν ζητούν καμία ενέργεια:
// ο ιδιοκτήτης τους ξέρει απ' έξω. Αυτό που ΔΕΝ ξέρει και είναι ο λόγος που
// ανοίγει την εφαρμογή, είναι αν μπήκε το ενοίκιο και τι πρέπει να πληρώσει.
//
// Δύο αριθμοί, όχι κρίση. Το άθροισμα των δύο δεν λέει τίποτα (δεν
// συμψηφίζονται: το ενοίκιο του Ιουλίου δεν πληρώνει τον ΕΝΦΙΑ) και δεν
// εμφανίζεται πουθενά. Καμία χρωματική ετυμηγορία: το «χρωστάω 400€» δεν είναι
// κακό, είναι ο ΕΝΦΙΑ. Η προτεραιότητα λέγεται με μέγεθος και σειρά.
//
// ΚΑΘΑΡΑ ΔΕΔΟΜΕΝΑ, ΚΑΜΙΑ ΕΙΚΑΣΙΑ: μετράει μόνο ό,τι υπάρχει καταχωρημένο —
// περίοδοι ενοικίου, λογαριασμοί και δαπάνες που ΔΕΝ έχουν σημανθεί πληρωμένες.
// Δεν προβλέπει, δεν ετησιοποιεί, δεν συμπληρώνει ενοίκια που δεν έχουν
// προγραμματιστεί. Ό,τι λέει, μπορεί ο χρήστης να το δείξει με τον δάχτυλο.
// ═══════════════════════════════════════════════════════════════════════════

import { fe } from '../core/format';
import { unpaidNote } from '../facts/labels';
import { MONTHS_GEN } from '../core/months';
import { isOverdue } from '../expenses/attention';

/** Περίοδος ενοικίου από το `rent_payments`. Το `paid` είναι η πηγή αλήθειας. */
export interface RentPeriod {
  /** Η γραμμή στη βάση. Χωρίς αυτό η κάρτα μετράει, αλλά δεν μπορεί να γράψει. */
  id: string | null;
  amount: number | null;
  due_date: string | null;
  paid: boolean | null;
  period_year: number | null;
  period_month: number | null;
}

/**
 * Η δόση ενοικίου πίσω από μια γραμμή του ταμείου.
 *
 * ΓΙΑΤΙ ΤΑΞΙΔΕΥΕΙ ΜΕΧΡΙ ΤΗΝ ΚΑΡΤΑ. Το «Σου οφείλουν» έλεγε το ποσό και μετά
 * παρέπεμπε: ο ιδιοκτήτης που είδε το έμβασμα στο κινητό του έπρεπε να ανοίξει
 * τον Ενοικιαστή, να βρει την καρτέλα των χρημάτων, να εντοπίσει τη δόση και
 * μετά να την επιβεβαιώσει. Τέσσερα βήματα πριν φτάσει στην ενέργεια που ήθελε.
 * Η γραμμή ξέρει ήδη ποια δόση είναι — το μόνο που έλειπε ήταν να το πει.
 *
 * Ο μήνας και η χρήση δεν είναι διακόσμηση: κλείνουν και την αντίστοιχη
 * υπενθύμιση του ημερολογίου, ώστε να μη θυμίζει ενοίκιο που εισπράχθηκε.
 */
export interface RentRef {
  id: string;
  year: number | null;
  month: number | null;
  /**
   * Σε ΠΟΙΟ ακίνητο και ΠΟΙΑ μίσθωση ανήκει η δόση.
   *
   * ΚΕΝΑ ΟΤΑΝ Η ΟΘΟΝΗ ΞΕΡΕΙ ΗΔΗ. Η κάρτα της Επισκόπησης μιλά για ΕΝΑ ακίνητο:
   * να τα κουβαλά σε κάθε γραμμή θα ήταν η ίδια πληροφορία γραμμένη δεκαπέντε
   * φορές. Τα γεμίζει το Χαρτοφυλάκιο, όπου οι δόσεις έρχονται από πολλά
   * ακίνητα και η καταχώρηση πρέπει να ξέρει πού να γράψει.
   */
  propertyId?: string | null;
  tenantId?: string | null;
}

/** Λογαριασμός ή δαπάνη — ό,τι φεύγει από την τσέπη του ιδιοκτήτη. */
export interface Payable {
  amount: number | null;
  /** Λογαριασμοί έχουν `due_date`· οι δαπάνες έχουν μόνο `date`. */
  due: string | null;
  paid: boolean | null;
  label: string;
}

/** Μια γραμμή του καθολικού των Δαπανών (lib/expenses/ledger.ts), όσο χρειάζεται εδώ. */
export interface LedgerPayable { amount: number | null; due: string | null; date: string; paid: boolean | null; title: string }

/**
 * Οι γραμμές του καθολικού ως «Οφείλεις» της Επισκόπησης.
 *
 * ΧΩΡΙΣ ΠΤΩΣΗ ΣΤΗΝ ΗΜΕΡΟΜΗΝΙΑ (απόφαση ιδιοκτήτη, 07/12/2026). Ηταν
 * `due ?? date`: η σκέτη δαπάνη με παλιά ημερομηνία μετρούσε ληξιπρόθεσμη στην
 * Επισκόπηση και «μέλλει» στις Δαπάνες, για τα ίδια ποσά. Ένας κανόνας,
 * του lib/expenses/attention.ts: ληξιπρόθεσμη μόνο με προθεσμία που πέρασε.
 */
export function payablesOfLedger(entries: readonly LedgerPayable[]): Payable[] {
  return entries.map(e => ({ amount: e.amount, due: e.due, paid: e.paid, label: e.title }));
}

export interface CashLine {
  label: string;
  amount: number;
  /** ISO ημερομηνία λήξης, ή null όταν δεν υπάρχει προθεσμία. */
  due: string | null;
  /** Αρνητικό = ληξιπρόθεσμο κατά τόσες ημέρες. */
  daysLeft: number | null;
  /** Η δόση ενοικίου πίσω από τη γραμμή, όταν υπάρχει. `null` στις οφειλές. */
  rent: RentRef | null;
}

export interface CashSide {
  total: number;
  count: number;
  /** Πόσο από το σύνολο έχει ήδη ξεπεράσει την προθεσμία του. */
  overdue: number;
  overdueCount: number;
  /** Η πιο πιεστική γραμμή: η αρχαιότερη ληξιπρόθεσμη, αλλιώς η επόμενη. */
  lines: CashLine[];
}

export interface CashPosition {
  owedToMe: CashSide;
  owedByMe: CashSide;
}

const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : 0;
};


/** Ημέρες από σήμερα (ISO «YYYY-MM-DD»). Αρνητικό = πέρασε. */
export function daysFromToday(iso: string | null, today: string): number | null {
  if (!iso) return null;
  const a = Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${today.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((a - b) / 86400000);
}

// Οι γραμμές μπαίνουν σε σειρά ΠΙΕΣΗΣ: πρώτα το πιο βαθιά ληξιπρόθεσμο, μετά η
// πιο κοντινή προθεσμία, τελευταία όσα δεν έχουν ημερομηνία. Σταθερή σειρά με
// τελικό κριτήριο το ποσό, ώστε δύο φορτώσεις να μη δίνουν άλλη διάταξη.
function sortByPressure(lines: CashLine[]): CashLine[] {
  return [...lines].sort((a, b) => {
    const ad = a.daysLeft, bd = b.daysLeft;
    if (ad == null && bd == null) return b.amount - a.amount;
    if (ad == null) return 1;
    if (bd == null) return -1;
    if (ad !== bd) return ad - bd;
    return b.amount - a.amount;
  });
}

function side(lines: CashLine[], today: string): CashSide {
  const sorted = sortByPressure(lines);
  // Το ενοίκιο μπαίνει εδώ μόνο αφού λήξει· για τις δαπάνες κρίνει ο ΕΝΑΣ κανόνας
  // των Δαπανών (`isOverdue`), ώστε οι δύο οθόνες να λένε τα ίδια.
  const overdueLines = sorted.filter(l => l.rent || l.due == null
    ? l.daysLeft != null && l.daysLeft < 0
    : isOverdue({ paid: false, due: l.due }, today));
  return {
    total: sorted.reduce((s, l) => s + l.amount, 0),
    count: sorted.length,
    overdue: overdueLines.reduce((s, l) => s + l.amount, 0),
    overdueCount: overdueLines.length,
    lines: sorted,
  };
}

/**
 * Η ταμειακή θέση του ακινήτου σήμερα.
 *
 * ΕΝΑ ΜΟΝΟ ΣΚΕΛΟΣ ΟΦΕΙΛΩΝ ΚΑΙ ΟΧΙ ΔΥΟ. Εδώ έμπαιναν χωριστά οι λογαριασμοί και
 * οι δαπάνες και προστίθεντο. Ο απλήρωτος λογαριασμός όμως έχει ΚΑΙ δαπάνη από
 * πίσω του όταν τον σάρωσε ο χρήστης: η σάρωση παραστατικού γράφει γραμμή στους
 * λογαριασμούς ΚΑΙ γραμμή στις δαπάνες με `bill_id` και οι δύο απλήρωτες. Ένας
 * λογαριασμός ΔΕΗ 84,50€ διαβαζόταν 169,00€ — στο πρώτο νούμερο που βλέπει ο
 * ιδιοκτήτης όταν ανοίγει το ακίνητο.
 *
 * Ο κανόνας «κάθε ευρώ μία φορά» ζει στο `lib/expenses/ledger.ts`. Αυτή η
 * συνάρτηση δέχεται πλέον ΜΙΑ λίστα, ώστε να μην μπορεί να τη ρωτήσει κανείς με
 * δύο επικαλυπτόμενες.
 *
 * @param today ISO «YYYY-MM-DD» σε ΕΛΛΗΝΙΚΗ ώρα (athensToday()). Με UTC, μια
 *   δόση που λήγει σήμερα εμφανίζεται ληξιπρόθεσμη για δύο ώρες κάθε νύχτα.
 */
export function cashPosition(input: {
  rent: RentPeriod[];
  payables: Payable[];
  today: string;
}): CashPosition {
  const { today } = input;

  // ── ΣΟΥ ΟΦΕΙΛΟΥΝ ─────────────────────────────────────────────────────────
  // ΜΟΝΟ περίοδοι που έχουν ΗΔΗ λήξει. Το ενοίκιο του επόμενου μήνα δεν είναι
  // οφειλή — αν μετρούσε, ο μετρητής θα έδειχνε μόνιμα ένα ενοίκιο παραπάνω και
  // κανείς δεν θα τον πίστευε μετά την πρώτη φορά.
  const rentLines: CashLine[] = [];
  for (const r of input.rent) {
    if (r.paid) continue;
    const amount = num(r.amount);
    if (amount <= 0) continue;
    const daysLeft = daysFromToday(r.due_date, today);
    if (daysLeft == null || daysLeft >= 0) continue;
    const my = r.period_month;
    // ΓΕΝΙΚΗ ΠΤΩΣΗ ΚΑΙ ΔΕΝ ΕΙΝΑΙ ΛΕΠΤΟΜΕΡΕΙΑ. Η γραμμή έλεγε «Ενοίκιο
    // Σεπτέμβριος 2026»· στα ελληνικά το ενοίκιο είναι ΤΟΥ Σεπτεμβρίου. Η λάθος
    // πτώση είναι από τα πιο ορατά λάθη σε ελληνικό προϊόν και αυτή τη γραμμή
    // τη βλέπει ο ιδιοκτήτης στην πρώτη κάρτα κάθε μήνα.
    const label = my && my >= 1 && my <= 12
      ? `Ενοίκιο ${MONTHS_GEN[my - 1]}${r.period_year ? ` ${r.period_year}` : ''}`
      : 'Ενοίκιο';
    rentLines.push({
      label, amount, due: r.due_date, daysLeft,
      rent: r.id ? { id: r.id, year: r.period_year, month: r.period_month } : null,
    });
  }

  // ── ΟΦΕΙΛΕΙΣ ─────────────────────────────────────────────────────────────
  // Εδώ μετράει ΚΑΘΕ απλήρωτο, ληξιπρόθεσμο ή όχι: ο ιδιοκτήτης θέλει να ξέρει
  // τι τον περιμένει, όχι μόνο τι άργησε. Η διάκριση σώζεται στο `overdue`.
  const payLines: CashLine[] = [];
  for (const p of input.payables) {
    if (p.paid !== false) continue;           // null/undefined = δεν το ξέρουμε, δεν το χρεώνουμε
    const amount = num(p.amount);
    if (amount <= 0) continue;
    // ΚΑΜΙΑ ΑΝΑΦΟΡΑ ΣΕ ΔΟΣΗ: η πλευρά «Οφείλεις» συγκεντρώνει λογαριασμούς και
    // δαπάνες από δύο πίνακες με διαφορετική σήμανση πληρωμής. Η εξόφλησή τους
    // ζει στις Δαπάνες και δεν γίνεται με ένα πάτημα από εδώ.
    payLines.push({ label: p.label, amount, due: p.due, daysLeft: daysFromToday(p.due, today), rent: null });
  }

  return { owedToMe: side(rentLines, today), owedByMe: side(payLines, today) };
}

/**
 * Μια φράση για το τι σημαίνει το ποσό — μπαίνει κάτω από τον αριθμό, στη θέση
 * όπου αλλού θα έμπαινε χρώμα. Λέει ΠΟΣΑ και ΑΠΟ ΠΟΤΕ, όχι «προσοχή».
 */
export function cashSideNote(s: CashSide, kind: 'in' | 'out'): string {
  if (s.count === 0) return kind === 'in' ? 'Τίποτα σε καθυστέρηση' : 'Τίποτα ανεξόφλητο';
  const first = s.lines[0];
  const d = first?.daysLeft;
  // ΔΟΣΕΙΣ ΚΑΙ ΑΠΛΗΡΩΤΑ, ΟΧΙ «ΕΚΚΡΕΜΟΤΗΤΕΣ». Η λέξη ανήκει στη λίστα ελέγχου:
  // στην ίδια οθόνη η Νόα έλεγε «3 εκκρεμότητες» και το ταμείο «4», για άλλα
  // πράγματα.
  //
  // ΚΑΙ ΤΟ ΓΕΝΟΣ ΑΚΟΛΟΥΘΕΙ ΤΟ ΟΥΣΙΑΣΤΙΚΟ. Η ουρά έγραφε «η παλαιότερη» και για
  // τις δύο πλευρές: σωστό για τις δόσεις, λάθος δίπλα στα «απλήρωτα». Η πλευρά
  // «Οφείλεις» μετρά λογαριασμούς, με την ίδια λέξη που γράφουν οι Δαπάνες.
  // ΟΙ ΑΝΕΞΟΦΛΗΤΕΣ ΜΕ ΤΙΣ ΛΕΞΕΙΣ ΤΩΝ ΔΑΠΑΝΩΝ (αξιολόγηση «πιο απλό», 29/11/2026).
  // Η πλευρά αυτή έγραφε «4 απλήρωτοι · ο παλαιότερος 324 ημέρες πίσω» για τα
  // ίδια ποσά που οι Δαπάνες λένε «4 δαπάνες, 2 ληξιπρόθεσμες». Μία γραμμή, μία
  // πηγή (`unpaidNote`). Η προθεσμία λέγεται μόνο όταν δεν έχει λήξει τίποτα.
  if (kind === 'out') {
    if (s.overdueCount > 0 || d == null || d < 0) return unpaidNote(s.count, s.overdueCount);
    const head = unpaidNote(s.count, 0);
    return d === 0 ? `${head} · η πρώτη λήγει σήμερα` : `${head} · η πρώτη σε ${d} ${d === 1 ? 'ημέρα' : 'ημέρες'}`;
  }
  const items = `${s.count} ${s.count === 1 ? 'δόση' : 'δόσεις'}`;
  const oldest = 'η παλαιότερη';
  const firstOne = 'η πρώτη';
  if (d != null && d < 0) {
    const late = Math.abs(d);
    // ΤΟ ΛΗΞΙΠΡΟΘΕΣΜΟ ΠΟΣΟ ΛΕΓΕΤΑΙ ΕΔΩ, ΟΧΙ ΑΛΛΟΥ.
    // Το `overdue` και το `overdueCount` υπολογίζονταν και ΔΕΝ τα τύπωνε καμία
    // οθόνη. Την επείγουσα πληροφορία την κουβαλούσε η ατζέντα («3
    // ληξιπρόθεσμοι λογαριασμοί») — χωρίς ποσό, χωρίς προθεσμία στη στήλη της,
    // και ακριβώς από κάτω απο το «Οφείλεις» που έδειχνε το σύνολο χωρίς την
    // επείγουσα διάκριση. Δύο μισές απαντήσεις, η μία κάτω απο την άλλη.
    // Οταν το ληξιπρόθεσμο είναι ΜΕΡΟΣ του συνόλου, το λέμε: αλλιώς ο αριθμός
    // από πάνω θα ήταν ήδη ολόκληρος ληξιπρόθεσμος και η φράση περιττή.
    const tail = `${oldest} ${late} ${late === 1 ? 'ημέρα' : 'ημέρες'} πίσω`;
    return s.overdueCount > 0 && s.overdueCount < s.count
      ? `${items} · ${fe(s.overdue)} ληξιπρόθεσμα, ${tail}`
      : `${items} · ${tail}`;
  }
  if (d != null) {
    if (d === 0) return `${items} · ${firstOne} λήγει σήμερα`;
    return `${items} · ${firstOne} σε ${d} ${d === 1 ? 'ημέρα' : 'ημέρες'}`;
  }
  return items;
}

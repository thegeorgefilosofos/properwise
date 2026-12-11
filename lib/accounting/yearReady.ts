// ═══════════════════════════════════════════════════════════════════════════
// «ΕΤΟΙΜΗ ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ»: ΠΟΣΟ ΑΠΕΧΕΙ Η ΧΡΟΝΙΑ ΤΟΥ ΙΔΙΟΚΤΗΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Η ΥΠΟΣΧΕΣΗ. Η χρονιά του ακινήτου έτοιμη για τον λογιστή, χωρίς
// πληκτρολόγηση. Αυτός ο μετρητής λέει σε μία γραμμή πόσο μακριά είναι και
// τα ΤΡΙΑ το πολύ πράγματα που την κλείνουν, καθένα με τον δρόμο του.
//
// ΤΙ ΜΕΤΡΑ, ΑΠΟ ΔΕΔΟΜΕΝΑ ΠΟΥ ΥΠΑΡΧΟΥΝ ΗΔΗ:
//   · ενοίκια: κάθε μισθωμένο ακίνητο, ανά μήνα της χρήσης, έχει είσπραξη·
//   · δαπάνες: καμία χωρίς κατηγορία (ο ίδιος κανόνας με τη λίστα του λογιστή,
//     `accountant_clients_overview`: κενή κατηγορία)·
//   · Ε9: κάθε ακίνητο έχει ΑΤΑΚ (από το Ε9 ή γραμμένο με το χέρι)·
//   · myDATA: συνδεδεμένο μέσω του λογιστή, μόνο όταν η σημαία είναι ανοιχτή·
//   · δικαιολογητικά: όσα λείπουν από τον φάκελο (lib/facts/completeness).
//
// ΤΙ ΔΕΝ ΚΡΙΝΕΙ. Οτι δεν ξέρουμε, δεν μετρά ούτε υπέρ ούτε κατά: ΑΤΑΚ που δεν
// διαβάστηκε, myDATA με κλειστή σημαία, ακίνητο που δεν μισθώθηκε. Ενας
// μετρητής που χρεώνει κάτι που δεν μπορεί να ξέρει διδάσκει να τον αγνοείς.
//
// ΚΑΝΕΝΑ ΠΟΣΟ. Μετρά ΤΙ λείπει, όχι πόσα χρήματα.
// ═══════════════════════════════════════════════════════════════════════════

/** Πού οδηγεί κάθε βήμα. Η οθόνη το μεταφράζει σε καρτέλα ή φόρμα. */
export type ReadyFix = 'rent' | 'expenses' | 'documents' | 'property' | 'mydata';

export interface ReadyItem {
  /** Σταθερό κλειδί για τη λίστα της οθόνης. */
  key: string;
  /** Τι λείπει, σε μία φράση που στέκεται μόνη της. */
  label: string;
  fix: ReadyFix;
  /** Το ακίνητο του βήματος, όταν αφορά ένα. */
  propertyId?: string;
  /**
   * Η πλήρης φράση, με το όνομα του ακινήτου, όταν η ετικέτα το παραλείπει
   * επειδή το λέει η ομάδα. Για τον αναγνώστη οθόνης, που ακούει το βήμα μόνο του.
   */
  aria?: string;
}

export interface ReadyProperty {
  id: string;
  name: string;
  /** Μισθώθηκε μακροχρόνια μέσα στη χρήση: περιμένουμε ενοίκια. */
  longTerm: boolean;
  /** Οι περίοδοι ενοικίου της χρήσης, όπως τις γεννά η μίσθωση. */
  rent: readonly { month: number; paid: boolean }[];
  /** Το ΑΤΑΚ. `undefined` = δεν διαβάστηκε, οπότε δεν κρίνεται. */
  atak?: string | null;
}

export interface YearReadyInput {
  year: number;
  /** Ο τελευταίος μήνας που μετρά (`throughMonthFor`). */
  throughMonth: number;
  properties: readonly ReadyProperty[];
  /** Οι δαπάνες της χρήσης, όλου του χαρτοφυλακίου. */
  expenses: readonly { category: string | null }[];
  /** myDATA: `true` συνδεδεμένο, `false` όχι, `undefined` δεν μετρά. */
  mydata?: boolean;
  /** Τα δικαιολογητικά του φακέλου που μπλοκάρουν τη δήλωση, με το αν έγιναν. */
  docs: readonly { id: string; title: string; done: boolean }[];
}

export interface YearReady {
  done: number;
  total: number;
  /** 0 ως 1, για τον δακτύλιο. */
  ratio: number;
  ready: boolean;
  /** Το πολύ τρία, με σειρά: ό,τι κοστίζει περισσότερο στον λογιστή πρώτο. */
  items: ReadyItem[];
  /** Η μία γραμμή της οθόνης. */
  headline: string;
  /** Πόσα ακίνητα έχουν κλείσει τα δικά τους βήματα (ενοίκια, ΑΤΑΚ). */
  propsReady: number;
  propsTotal: number;
  /**
   * ΜΟΝΟ με πάνω από ένα ακίνητο: όλα τα βήματα ανά ακίνητο και στο τέλος τα
   * κοινά (δαπάνες, δικαιολογητικά, myDATA) σε ομάδα χωρίς ακίνητο. Οι
   * ετικέτες εδώ δεν ξαναλένε το όνομα του ακινήτου· το λέει η ομάδα.
   */
  groups?: ReadyGroup[];
}

export interface ReadyGroup {
  propertyId?: string;
  name: string;
  items: ReadyItem[];
}

/**
 * Τα αγγλικά του μετρητή (lib/i18n/en/app/accounting.ts). Ίδια βήματα, ίδια
 * σειρά, ίδιος αριθμός· αλλάζει μόνο το κείμενο. Χωρίς αυτά, ελληνικά όπως πριν.
 */
export interface YearReadyEn {
  firstProperty: string;
  addRent: (name: string) => string;
  monthsUnpaid: (name: string, n: number) => string;
  uncategorised: (n: number) => string;
  /** Ο τίτλος ενός δικαιολογητικού από το αναγνωριστικό του. */
  doc: (id: string) => string | undefined;
  e9: (n: number) => string;
  mydata: string;
  ready: (year: number) => string;
  steps: (n: number) => string;
  /** «4 of 6 properties ready for your accountant», με τα κοινά βήματα όταν μένουν. */
  props: (ready: number, total: number, common: number) => string;
  addRentShort: string;
  monthsUnpaidShort: (n: number) => string;
  e9Short: string;
  commonGroup: string;
}

/** Τα βήματα που φαίνονται. Περισσότερα γίνονται λίστα που δεν διαβάζεται. */
export const MAX_ITEMS = 3;

/**
 * Ως ποιον μήνα μετρά η χρήση: δώδεκα για περασμένη, ο τρέχων για τη φετινή,
 * κανένας για μελλοντική. `today` σε ώρα Αθήνας (lib/core/time `athensToday`).
 */
export function throughMonthFor(year: number, today: string): number {
  const y = Number(today.slice(0, 4));
  if (year < y) return 12;
  if (year > y) return 0;
  return Number(today.slice(5, 7));
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const blank = (s: string | null | undefined) => !String(s ?? '').trim();

/**
 * Οι μήνες χωρίς είσπραξη. Η περίοδος γεννιέται από τη μίσθωση, οπότε:
 * λείπει ο μήνας που έχει περίοδο απλήρωτη ή που λείπει ανάμεσα σε δύο
 * περιόδους. Μετά την τελευταία περίοδο η μίσθωση είχε λήξει· πριν από την
 * πρώτη δεν είχε αρχίσει. Μήνας μετά το `through` δεν έχει έρθει ακόμη.
 */
function missingRentMonths(p: ReadyProperty, through: number): number {
  const rows = p.rent.filter(r => r.month >= 1 && r.month <= 12);
  if (!rows.length) return -1;
  const paid = new Set(rows.filter(r => r.paid).map(r => r.month));
  const first = Math.min(...rows.map(r => r.month));
  const last = Math.min(Math.max(...rows.map(r => r.month)), through);
  let n = 0;
  for (let m = first; m <= last; m++) if (!paid.has(m)) n++;
  return n;
}

/** Ο ΑΤΑΚ το κρίνει ο έλεγχος του Ε9· στα δικαιολογητικά δεν μετρά δεύτερη φορά. */
const OWN_CHECKS = new Set(['atak']);

export function yearReady(input: YearReadyInput, en?: YearReadyEn): YearReady {
  const { year, throughMonth, properties } = input;
  if (!properties.length) {
    return {
      done: 0, total: 0, ratio: 0, ready: false, propsReady: 0, propsTotal: 0, headline: en ? en.firstProperty : 'Πρόσθεσε το πρώτο ακίνητο',
      items: [{ key: 'no_properties', label: en ? en.firstProperty : 'Πρόσθεσε το πρώτο ακίνητο', fix: 'property' }],
    };
  }

  let total = 0, done = 0;
  const rentItems: (ReadyItem & { weight: number })[] = [];
  const later: ReadyItem[] = [];
  /** Τα βήματα κάθε ακινήτου, με ετικέτα χωρίς το όνομά του (για τις ομάδες). */
  const own = new Map<string, ReadyItem[]>();
  const ownPush = (id: string, i: ReadyItem) => own.set(id, [...(own.get(id) ?? []), i]);
  const common: ReadyItem[] = [];

  // ── Ενοίκια, ένας έλεγχος ανά μισθωμένο ακίνητο ──────────────────────────
  for (const p of properties) {
    if (!p.longTerm || throughMonth < 1) continue;
    total++;
    const missing = missingRentMonths(p, throughMonth);
    if (missing === 0) { done++; continue; }
    const full = missing < 0
      ? (en ? en.addRent(p.name) : `${p.name}: πρόσθεσε τα ενοίκια`)
      : (en ? en.monthsUnpaid(p.name, missing) : `${p.name}: ${plural(missing, 'μήνας', 'μήνες')} χωρίς είσπραξη`);
    ownPush(p.id, { key: `rent:${p.id}`, fix: 'rent', propertyId: p.id, aria: full, label: missing < 0
      ? (en ? en.addRentShort : 'Πρόσθεσε τα ενοίκια')
      : (en ? en.monthsUnpaidShort(missing) : `${plural(missing, 'μήνας', 'μήνες')} χωρίς είσπραξη`) });
    rentItems.push({ key: `rent:${p.id}`, label: full, fix: 'rent', propertyId: p.id, weight: missing < 0 ? 13 : missing });
  }
  rentItems.sort((a, b) => b.weight - a.weight);

  // ── Δαπάνες χωρίς κατηγορία ─────────────────────────────────────────────
  if (input.expenses.length) {
    total++;
    const n = input.expenses.filter(e => blank(e.category)).length;
    if (n === 0) done++;
    else common.push({ key: 'uncategorised', label: en ? en.uncategorised(n) : plural(n, 'δαπάνη χωρίς κατηγορία', 'δαπάνες χωρίς κατηγορία'), fix: 'expenses' });
    if (n > 0) later.push({ key: 'uncategorised', label: en ? en.uncategorised(n) : plural(n, 'δαπάνη χωρίς κατηγορία', 'δαπάνες χωρίς κατηγορία'), fix: 'expenses' });
  }

  // ── Δικαιολογητικά ──────────────────────────────────────────────────────
  for (const d of input.docs) {
    if (OWN_CHECKS.has(d.id)) continue;
    total++;
    if (d.done) done++;
    else {
      const item: ReadyItem = { key: `doc:${d.id}`, label: (en && en.doc(d.id)) || d.title, fix: 'documents' };
      later.push(item); common.push(item);
    }
  }

  // ── Ε9: ΑΤΑΚ σε κάθε ακίνητο ────────────────────────────────────────────
  if (properties.every(p => p.atak !== undefined)) {
    total++;
    const without = properties.filter(p => blank(p.atak));
    for (const p of without) {
      const label = en ? en.e9Short : 'Φέρε το Ε9: λείπει το ΑΤΑΚ';
      ownPush(p.id, { key: `e9:${p.id}`, label, aria: `${p.name}: ${label}`, fix: 'property', propertyId: p.id });
    }
    if (!without.length) done++;
    else later.push({
      key: 'e9', label: en ? en.e9(without.length) : `Φέρε το Ε9: λείπει το ΑΤΑΚ σε ${plural(without.length, 'ακίνητο', 'ακίνητα')}`,
      fix: 'property', propertyId: without[0].id,
    });
  }

  // ── myDATA ──────────────────────────────────────────────────────────────
  if (input.mydata !== undefined) {
    total++;
    if (input.mydata) done++;
    else {
      const item: ReadyItem = { key: 'mydata', label: en ? en.mydata : 'Σύνδεσε το myDATA μέσω του λογιστή', fix: 'mydata' };
      later.push(item); common.push(item);
    }
  }

  const items = [...rentItems.map(({ weight: _w, ...i }) => i), ...later].slice(0, MAX_ITEMS);
  const ready = total > 0 && done === total;
  const left = total - done;
  const propsTotal = properties.length;
  const propsReady = properties.filter(p => !own.has(p.id)).length;
  // ═══ ΜΕ ΠΟΛΛΑ ΑΚΙΝΗΤΑ Η ΦΡΑΣΗ ΜΕΤΡΑ ΑΚΙΝΗΤΑ (κύμα 1) ═════════════════════
  // Ο πάγκος έξι ακινήτων έγραφε «155 βήματα ως τον λογιστή»: αριθμός που δεν
  // λέει πόσο κοντά είναι η χρονιά και δεν μετριέται με τίποτα που βλέπει ο
  // ιδιοκτήτης. Τα ακίνητα τα ξέρει. Ο δακτύλιος κρατά τα βήματα, όπως πριν.
  const multi = propsTotal > 1;
  const headline = ready
    ? (en ? en.ready(year) : `Η χρονιά ${year} είναι έτοιμη για τον λογιστή`)
    : multi
      ? (en ? en.props(propsReady, propsTotal, common.length)
        : `${propsReady} από ${propsTotal} ακίνητα έτοιμα για τον λογιστή${common.length ? ` · ${plural(common.length, 'κοινό βήμα', 'κοινά βήματα')}` : ''}`)
      : (en ? en.steps(left) : `${plural(left, 'βήμα', 'βήματα')} ως τον λογιστή`);
  const groups: ReadyGroup[] | undefined = multi
    ? [
      ...properties.filter(p => own.has(p.id)).map(p => ({ propertyId: p.id, name: p.name, items: own.get(p.id) as ReadyItem[] })),
      ...(common.length ? [{ name: en ? en.commonGroup : 'Για όλα τα ακίνητα', items: common }] : []),
    ]
    : undefined;
  return {
    done, total, ready, items, headline, propsReady, propsTotal,
    ...(groups ? { groups } : {}),
    ratio: total > 0 ? done / total : 0,
  };
}

/**
 * ΤΑ ΚΕΝΑ ΕΝΟΙΚΙΩΝ ΣΕ ΜΙΑ ΓΡΑΜΜΗ. Τρία ακίνητα έδιναν τρεις ίδιες γραμμές
 * («Ακίνητο 2: 3 μήνες χωρίς είσπραξη», «Ακίνητο 3: …»). Με δύο ή περισσότερα,
 * μία γραμμή με το πλήθος, στη θέση της πρώτης, που ανοίγει το πρώτο ακίνητο.
 */
export function groupRentGaps(items: readonly ReadyItem[], label: (n: number) => string): ReadyItem[] {
  const gaps = items.filter(i => i.fix === 'rent' && i.key.startsWith('rent:') && i.propertyId);
  if (gaps.length < 2) return [...items];
  const out: ReadyItem[] = [];
  let placed = false;
  for (const i of items) {
    if (!gaps.includes(i)) { out.push(i); continue; }
    if (placed) continue;
    placed = true;
    out.push({ key: 'rent:many', label: label(gaps.length), fix: 'rent', propertyId: gaps[0].propertyId });
  }
  return out;
}

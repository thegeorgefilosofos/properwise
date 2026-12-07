// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΗ ΓΡΑΜΜΗ ΤΗΣ ΡΑΑΕΥ ΣΤΟ ΤΙΜΟΛΟΓΙΟ ΤΟΥ ΚΑΤΑΛΟΓΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Ένας δρόμος για όλα: τα τιμολόγια που υπήρχαν ήδη στον κατάλογο και
// ενημερώθηκαν από τον πίνακα του μήνα κουβαλούν `raaey: 'φύλλο:γραμμή'` και
// οι τιμές τους πρέπει να είναι ΑΚΡΙΒΩΣ αυτές που βγάζει το `raaeyPrices` για
// τη γραμμή τους (το raaey.test.ts το ελέγχει ένα προς ένα). Όσα τιμολόγια
// του πίνακα δεν υπήρχαν μπαίνουν από εδώ, με το ίδιο `raaeyPrices`.
//
// ΤΙ ΔΕΝ ΜΠΑΙΝΕΙ:
//   · όσα η ΡΑΑΕΥ γράφει «μη εμπορικά διαθέσιμο»: δεν προστίθενται. Όσα από
//     αυτά υπήρχαν ήδη μένουν, για όποιον τα έχει, αλλά δεν προτείνονται.
//   · γραμμές με τιμή που μοιάζει λάθος της πηγής (`RAAEY_REJECTED`).
//   · δεύτερη ίδια γραμμή: ο πίνακας γράφει μερικά τιμολόγια δύο φορές, με
//     τα ίδια ακριβώς κελιά.
//
// ΜΕΡΙΚΟΣ ΜΗΝΑΣ (Νοέμβριος 2026). Ο πλήρης πίνακας είναι του Οκτωβρίου
// (raaeyData.json). Για τον Νοέμβριο ο ιδιοκτήτης έδωσε την αριθμομηχανή «Το
// φθηνότερο τιμολόγιο για εμένα» (raaeyUpdate.json, scripts/energy/
// raaey-calculator-import.mjs), που δείχνει μόνο τα τιμολόγια που διατίθενται
// σήμερα: περίπου το ένα τρίτο των γραμμών. Ο κατάλογος τη διαβάζει ΠΑΝΩ από
// τον πίνακα:
//   · γραμμή του πίνακα με τον ίδιο πάροχο και το ίδιο όνομα στην αριθμομηχανή
//     παίρνει τα κελιά του Νοεμβρίου και κρατά τον αριθμό της, ώστε τα
//     `raaey: 'φύλλο:γραμμή'` και τα `rx_` να μένουν ίδια
//   · γραμμή του πίνακα που ΔΕΝ είναι στην αριθμομηχανή κρατά τα κελιά του
//     Οκτωβρίου με τον μήνα τους. Είναι κυρίως προϊόντα που δεν διατίθενται
//     πια· φαίνονται για όποιον τα έχει, αλλά δεν κατατάσσονται, γιατί μόνο
//     τιμές του μήνα του καταλόγου μπαίνουν στη σειρά
//   · γραμμή της αριθμομηχανής που δεν υπάρχει στον πίνακα είναι νέο προϊόν
//     ή νέα έκδοση: προστίθεται με αριθμό 1000 + η σειρά της στην επικόλληση.
//     Δεν ταιριάζει ποτέ με παλιά έκδοση από ομοιότητα ονόματος.
// Το raaey.test.ts ελέγχει και τα τρία.
//
// ΔΕΚΕΜΒΡΙΟΣ 2026: Ο ΠΛΗΡΗΣ ΠΙΝΑΚΑΣ ΠΑΝΩ ΑΠΟ ΟΛΑ, ΧΩΡΙΣ ΝΕΑ ΤΙΜΟΛΟΓΙΑ. Οι
// τέσσερις σελίδες του energycost.gr διαβάστηκαν απευθείας (raaeyLatest.json,
// scripts/energy/raaey-table-html-import.mjs). Μπαίνουν ως τρίτο στρώμα:
//   · γραμμή του καταλόγου (του πίνακα ή της αριθμομηχανής) με τον ίδιο πάροχο
//     και το ίδιο όνομα σε ΜΙΑ γραμμή του μήνα, ή σε πολλές με ίδια κελιά,
//     παίρνει τα κελιά του μήνα και κρατά αριθμό και χρώμα
//   · αν η ΡΑΑΕΥ το γράφει πια «μη εμπορικά διαθέσιμο» ενώ πριν δεν το έγραφε
//     (ή ανάποδα), η γραμμή ΔΕΝ αλλάζει: ένα προστιθέμενο τιμολόγιο θα έφευγε
//     από τον κατάλογο. Μένει με τον μήνα του και εκτός σειράς
//   · γραμμή που δεν βρίσκεται κρατά τα κελιά και τον μήνα της
//   · γραμμή του μήνα που δεν υπάρχει στον κατάλογο ΔΕΝ προστίθεται
// ═══════════════════════════════════════════════════════════════════════════
import type { LocalTariff, ProviderGroup } from './catalogue';
import type { GasTariff, GasProvider } from './gas';
import RAAEY_DATA from './raaeyData.json';
import RAAEY_UPDATE from './raaeyUpdate.json';
import RAAEY_LATEST from './raaeyLatest.json';
import {
  RAAEY_BADGE, parseRaaeyDuration, parseRaaeyFixed, parseRaaeyPrice, raaeyMonthGen, raaeyText, type RaaeySheet,
} from './raaey';

// Ο πλήρης πίνακας, όπως τον γράφει το scripts/energy/raaey-import.mjs.
export const RAAEY_BASE_MONTH: string = RAAEY_DATA.month;
export const RAAEY_COLUMNS: readonly string[] = RAAEY_DATA.columns;
const RAAEY_GAS_NOTES: Record<string, string> = RAAEY_DATA.gasNotes;
export const RAAEY_ROWS: Record<string, (string | number)[][]> = RAAEY_DATA.rows;

// Η ενημέρωση του μήνα από την αριθμομηχανή (scripts/energy/raaey-calculator-import.mjs).
export const RAAEY_UPDATE_COLUMNS: readonly string[] = RAAEY_UPDATE.columns;
const RAAEY_UPDATE_GAS_NOTES: Record<string, string> = RAAEY_UPDATE.gasNotes;
export const RAAEY_UPDATE_ROWS: Record<string, (string | number)[][]> = RAAEY_UPDATE.rows;

/** Ο μήνας της αριθμομηχανής. */
export const RAAEY_UPDATE_MONTH: string = RAAEY_UPDATE.month;

// Ο πλήρης πίνακας του τελευταίου μήνα (scripts/energy/raaey-table-html-import.mjs).
export const RAAEY_LATEST_COLUMNS: readonly string[] = RAAEY_LATEST.columns;
const RAAEY_LATEST_GAS_NOTES: Record<string, string> = RAAEY_LATEST.gasNotes;
export const RAAEY_LATEST_ROWS: Record<string, (string | number)[][]> = RAAEY_LATEST.rows;

/** Ο μήνας του καταλόγου: του τελευταίου πίνακα. Μόνο τιμές αυτού του μήνα κατατάσσονται. */
export const RAAEY_MONTH: string = RAAEY_LATEST.month;
/** Η ημέρα της τελευταίας ανάγνωσης της ΡΑΑΕΥ. */
export const RAAEY_READ_AT: string = RAAEY_LATEST.readAt;
/** Οι γραμμές της αριθμομηχανής παίρνουν αριθμό 1000 + η σειρά τους, για να μη συμπέσουν με του πίνακα. */
export const RAAEY_UPDATE_OFFSET = 1000;

/** Ο μήνας του καταλόγου σε γενική: «Νοεμβρίου 2026». */
export const RAAEY_MONTH_GEN = raaeyMonthGen(RAAEY_MONTH);

/** Η γραμμή, με τα κελιά που κρατά η εφαρμογή. */
export interface RaaeyCells {
  sheet: RaaeySheet;
  row: number;
  provider: string;
  name: string;
  fixed: string;
  price: string;
  fixedDiscounted: string;
  fixedCondition: string;
  priceDiscounted: string;
  priceCondition: string;
  duration: string;
  colour: string;
  /** Η ΡΑΑΕΥ το γράφει «μη εμπορικά διαθέσιμο». */
  notAvailable: boolean;
  /** Ο μήνας των κελιών: «2026-10» από τον πίνακα, «2026-11» από την αριθμομηχανή. */
  month: string;
  /** Η γραμμή της αριθμομηχανής από την οποία ήρθαν τα κελιά, όπου ήρθαν. */
  update?: number;
  /** Η γραμμή του τελευταίου πίνακα από την οποία ήρθαν τα κελιά, όπου ήρθαν. */
  latest?: number;
}

const cells = (sheet: RaaeySheet, columns: readonly string[], r: (string | number)[], month: string): RaaeyCells => {
  const o = Object.fromEntries(columns.map((c, i) => [c, r[i]])) as Record<string, string | number>;
  return { ...(o as unknown as Omit<RaaeyCells, 'sheet' | 'notAvailable' | 'month'>), sheet, row: Number(o.row), notAvailable: r[columns.length] === 1, month };
};
/** Οι γραμμές του πλήρους πίνακα, όπως είναι. */
export const raaeyBaseRows = (sheet: RaaeySheet): RaaeyCells[] =>
  (RAAEY_ROWS[sheet] ?? []).map(r => cells(sheet, RAAEY_COLUMNS, r, RAAEY_BASE_MONTH));
/** Οι γραμμές της αριθμομηχανής, όπως είναι, με τον αριθμό τους στην επικόλληση. */
export const raaeyUpdateRows = (sheet: RaaeySheet): RaaeyCells[] =>
  (RAAEY_UPDATE_ROWS[sheet] ?? []).map(r => cells(sheet, RAAEY_UPDATE_COLUMNS, r, RAAEY_UPDATE_MONTH));
/** Οι γραμμές του τελευταίου πίνακα, όπως είναι. */
export const raaeyLatestRows = (sheet: RaaeySheet): RaaeyCells[] =>
  (RAAEY_LATEST_ROWS[sheet] ?? []).map(r => cells(sheet, RAAEY_LATEST_COLUMNS, r, RAAEY_MONTH));

/** Τα κελιά που ορίζουν το τιμολόγιο: δύο γραμμές με τα ίδια είναι η ίδια. */
const LATEST_CELLS = ['fixed', 'price', 'fixedDiscounted', 'fixedCondition', 'priceDiscounted', 'priceCondition', 'duration', 'notAvailable'] as const;
/**
 * Η γραμμή του τελευταίου πίνακα για μια γραμμή του καταλόγου: ίδιος πάροχος
 * και ίδιο όνομα, μία γραμμή ή πολλές με ίδια κελιά, ίδια διαθεσιμότητα.
 * Αλλιώς `null` και ο λόγος.
 */
export function raaeyLatestMatch(r: RaaeyCells): { hit: RaaeyCells | null; why: 'missing' | 'ambiguous' | 'availability' | 'unreadable' | 'unknown' | null } {
  const all = raaeyLatestRows(r.sheet).filter(l => raaeyKey(l) === raaeyKey(r));
  if (!all.length) return { hit: null, why: 'missing' };
  if (new Set(all.map(l => JSON.stringify(LATEST_CELLS.map(c => l[c])))).size > 1) return { hit: null, why: 'ambiguous' };
  if (all[0].notAvailable !== r.notAvailable) return { hit: null, why: 'availability' };
  // ΚΕΛΙ ΠΟΥ ΔΕΝ ΔΙΑΒΑΖΕΤΑΙ ΔΕΝ ΑΝΤΙΚΑΘΙΣΤΑ ΤΙΜΗ: π.χ. κλίμακες «0KWh - 700KWh /
  // … 700KWh + / …» που δεν συνέχονται. Η γραμμή μένει με τον μήνα της.
  let known: boolean;
  try { known = raaeyPrices(all[0]).known; raaeyPrices(all[0], 'base'); parseRaaeyDuration(all[0].duration); } catch { return { hit: null, why: 'unreadable' }; }
  // «Η τιμή δεν είναι ακόμα γνωστή» δεν σβήνει γνωστή τιμή: μένει η προηγούμενη, με τον μήνα της.
  if (!known && raaeyPrices(r).known) return { hit: null, why: 'unknown' };
  return { hit: all[0], why: null };
}

/** Πάροχος και όνομα: η μόνη αντιστοίχιση ανάμεσα στους δύο μήνες. */
export const raaeyKey = (r: Pick<RaaeyCells, 'provider' | 'name'>) => `${r.provider}|${r.name}`;

const MERGED = new Map<RaaeySheet, RaaeyCells[]>();
/**
 * Οι γραμμές του καταλόγου: ο πίνακας, με τα κελιά της αριθμομηχανής πάνω
 * όπου ταιριάζουν και οι νέες γραμμές της αριθμομηχανής στο τέλος.
 */
export function raaeyRows(sheet: RaaeySheet): RaaeyCells[] {
  const hit = MERGED.get(sheet);
  if (hit) return hit;
  const upd = raaeyUpdateRows(sheet);
  const byKey = new Map(upd.map(u => [raaeyKey(u), u]));
  const used = new Set<number>();
  const out = raaeyBaseRows(sheet).map(b => {
    const u = byKey.get(raaeyKey(b));
    if (!u) return b;
    used.add(u.row);
    // Το χρώμα μένει του πίνακα: είναι το ίδιο προϊόν και η αριθμομηχανή δεν το δίνει.
    return { ...u, row: b.row, colour: b.colour, update: u.row };
  });
  for (const u of upd) if (!used.has(u.row)) out.push({ ...u, row: RAAEY_UPDATE_OFFSET + u.row, update: u.row });
  // Ο τελευταίος πίνακας: μόνο πάνω σε γραμμές που υπάρχουν, ποτέ νέα γραμμή.
  const withLatest = out.map(r => {
    const { hit } = raaeyLatestMatch(r);
    return hit ? { ...hit, row: r.row, colour: r.colour, update: r.update, latest: hit.row } : r;
  });
  MERGED.set(sheet, withLatest);
  BEFORE_LATEST.set(sheet, out);
  return withLatest;
}
const BEFORE_LATEST = new Map<RaaeySheet, RaaeyCells[]>();
/**
 * Οι γραμμές του καταλόγου ΠΡΙΝ από τον τελευταίο πίνακα, στην ίδια σειρά με
 * το `raaeyRows`. Από αυτές αποφασίζεται ποια τιμολόγια προστίθενται, ώστε ο
 * νέος μήνας να μην μπορεί να προσθέσει ή να αφαιρέσει τιμολόγιο.
 */
export function raaeyRowsBeforeLatest(sheet: RaaeySheet): RaaeyCells[] {
  raaeyRows(sheet);
  return BEFORE_LATEST.get(sheet)!;
}

/**
 * ΓΡΑΜΜΕΣ ΠΟΥ ΔΕΝ ΠΕΡΝΟΥΝ, ΜΕ ΤΟΝ ΛΟΓΟ ΤΟΥΣ.
 *
 * Η τιμή χωρίς έκπτωση μικρότερη από την τιμή με έκπτωση, ή τιμή αερίου
 * δεκαπλάσια φθηνότερη από κάθε άλλη της αγοράς, δεν είναι προσφορά: είναι
 * ολισθημένο δεκαδικό στην πηγή. Περασμένη, θα έβγαινε πρώτη στη σύγκριση.
 */
export const RAAEY_REJECTED: Record<string, string> = {
  'gas-business:2': 'EFA ENERGY «PLUS GAS EXTRA BUSINESS»: 0,01191 χωρίς έκπτωση και 0,09665 με έκπτωση, δηλαδή η τιμή χωρίς έκπτωση οκτώ φορές μικρότερη. Μοιάζει λάθος της πηγής (οδηγία ιδιοκτήτη 05.10.2026).',
  'gas-business:44': 'ΖΕΝΙΘ «Gas Business Save»: τιμή χωρίς έκπτωση άγνωστη και 0,009 με έκπτωση, δέκα φορές κάτω από κάθε τιμή αερίου του πίνακα. Μοιάζει λάθος της πηγής.',
};

/** Ο πάροχος της ΡΑΑΕΥ με το κλειδί του καταλόγου. */
export const RAAEY_PROVIDER: Record<string, { value: string; label: string; url: string }> = {
  'ΔΕΗ': { value: 'dei', label: 'ΔΕΗ', url: 'https://www.dei.gr' },
  'ΗΡΩΝ': { value: 'heron', label: 'Ήρων', url: 'https://www.heron.gr' },
  'PROTERGIA': { value: 'protergia', label: 'Protergia', url: 'https://www.protergia.gr' },
  'NRG': { value: 'nrg', label: 'NRG', url: 'https://www.nrg.gr' },
  'ΖΕΝΙΘ': { value: 'zenith', label: 'Zenith', url: 'https://www.zenith.gr' },
  'ΕΛΙΝΟΙΛ': { value: 'elin', label: 'Elin', url: 'https://energy.elin.gr' },
  'VOLTON': { value: 'volton', label: 'Volton', url: 'https://volton.gr' },
  'ENERWAVE': { value: 'enerwave', label: 'Enerwave', url: 'https://www.enerwave.gr' },
  'EUNICE': { value: 'eunice', label: 'Eunice Power', url: 'https://eunice-power.gr' },
  'ΦΥΣΙΚΟ ΑΕΡΙΟ ΕΛΛΗΝΙΚΗ ΕΤΑΙΡΙΑ ΕΝΕΡΓΕΙΑΣ': { value: 'fysiko_aerio', label: 'Φυσικό αέριο Ελλάδος', url: 'https://www.fysikoaerioellados.gr' },
  'EFA ENERGY': { value: 'efa', label: 'EFA ENERGY', url: 'https://www.efaenergy.gr' },
  // Δύο πάροχοι υπάρχουν μόνο στον πίνακα της ΡΑΑΕΥ. Η ΡΑΑΕΥ δεν δίνει τη
  // σελίδα τους και δεν τη μαντεύουμε: ο σύνδεσμος οδηγεί στον ίδιο τον πίνακα.
  'OTE ESTATE': { value: 'ote_estate', label: 'OTE ESTATE', url: 'https://energycost.gr/' },
  'SOLAR ENERGY': { value: 'solar_energy', label: 'SOLAR ENERGY', url: 'https://energycost.gr/' },
};

/** Οι τιμές ενέργειας μιας γραμμής, όπως τις κρατά ο κατάλογος του ρεύματος. */
export function raaeyPrices(r: RaaeyCells, use: 'discounted' | 'base' = 'discounted') {
  const base = parseRaaeyPrice(r.price), disc = parseRaaeyPrice(r.priceDiscounted);
  const fb = parseRaaeyFixed(r.fixed), fd = parseRaaeyFixed(r.fixedDiscounted);
  // Η ΣΥΓΚΡΙΣΗ ΤΡΕΧΕΙ ΜΕ ΤΗΝ ΤΙΜΗ ΤΗΣ ΠΡΟΫΠΟΘΕΣΗΣ, όπως σε όλο τον κατάλογο
  // (συνέπεια, πάγια εντολή): η στήλη «με έκπτωση» της ΡΑΑΕΥ. Αν αυτή δεν
  // είναι ακόμη γνωστή ενώ η τιμή χωρίς έκπτωση είναι, μετρά η γνωστή.
  const p = use === 'base' || !disc.known ? base : disc;
  const f = use === 'base' ? fb : fd;
  const known = p.known && !p.moreTiers;
  return {
    kwh_day: known ? p.day : null,
    kwh_night: known && p.hasNight ? p.night : null,
    ...(known && p.tier2 ? { kwh_tier2: p.tier2.price as number, tier2_threshold: p.tier2.threshold, ...(p.tier2.scope === 'all' ? { tier2_scope: 'all' as const } : {}) } : {}),
    fixed: f.fixed,
    ...(f.tier2 ? { fixed_tier2: f.tier2.fixed, fixed_tier2_threshold: f.tier2.threshold } : {}),
    /** Οι τιμές χωρίς τις προϋποθέσεις, για την οθόνη. */
    undiscounted: base.known && !base.moreTiers
      ? { day: base.day as number, ...(base.tier2 ? { tier2: base.tier2.price as number } : {}), ...(base.hasNight ? { night: base.night as number } : {}), fixed: fb.fixed }
      : { day: null, fixed: fb.fixed },
    /** Το κείμενο της ΡΑΑΕΥ, όταν η τιμή δεν γράφεται σε πεδία. */
    priceText: known ? undefined : raaeyText(use === 'base' ? r.price : r.priceDiscounted),
    conditions: {
      ...(r.priceCondition ? { price: raaeyText(r.priceCondition) } : {}),
      ...(r.fixedCondition ? { fixed: raaeyText(r.fixedCondition) } : {}),
      ...(!disc.known && base.known ? { price: 'Η τιμή με έκπτωση δεν είναι ακόμη γνωστή. Μετρά η τιμή χωρίς έκπτωση.' } : {}),
    },
    known,
    moreTiers: p.moreTiers,
  };
}

/** Μια πρόταση χωρίς αριθμούς για το τιμολόγιο, από το χρώμα και τη διάρκεια. */
export function raaeyDesc(r: RaaeyCells): string {
  const months = parseRaaeyDuration(r.duration);
  const span = months ? `Σύμβαση ${months} μηνών.` : 'Αορίστου διάρκειας.';
  if (r.colour === 'blue') return `Σταθερή τιμή. ${span}`;
  if (r.colour === 'green') return `Ειδικό τιμολόγιο, η τιμή ανακοινώνεται κάθε 1η του μήνα. ${span}`;
  return `Κυμαινόμενη τιμή. ${span}`;
}

const segmentOf = (sheet: RaaeySheet) => (sheet.endsWith('business') ? 'business' : 'residential') as 'business' | 'residential';
const idOf = (r: RaaeyCells) => `rx_${r.sheet.replace('power-', 'p').replace('gas-', 'g').replace('residential', 'r').replace('business', 'b')}_${r.row}`;

/** Η «ταυτότητα» μιας γραμμής: δύο γραμμές με ίδια κελιά είναι το ίδιο τιμολόγιο. */
const same = (r: RaaeyCells) => JSON.stringify([r.provider, r.name, r.fixed, r.price, r.fixedDiscounted, r.fixedCondition, r.priceDiscounted, r.priceCondition, r.duration, r.colour]);

/** Οι γραμμές που προστίθενται: όχι συνδεδεμένες, όχι εκτός αγοράς, όχι απορριφθείσες, όχι διπλές. */
export function raaeyAdditions(sheet: RaaeySheet, linked: Set<string>): RaaeyCells[] {
  const seen = new Set<string>(), out: RaaeyCells[] = [];
  // Η ΕΠΙΛΟΓΗ ΓΙΝΕΤΑΙ ΜΕ ΤΙΣ ΓΡΑΜΜΕΣ ΠΡΙΝ ΑΠΟ ΤΟΝ ΤΕΛΕΥΤΑΙΟ ΠΙΝΑΚΑ, οι τιμές
  // βγαίνουν από τις τρέχουσες: δύο γραμμές που ο νέος μήνας έκανε ίδιες δεν
  // γίνονται ένα τιμολόγιο, δηλαδή κανένα τιμολόγιο δεν χάνεται.
  const all = raaeyRowsBeforeLatest(sheet), now = raaeyRows(sheet);
  // Μια γραμμή ίδια με ήδη συνδεδεμένη είναι επίσης ήδη στον κατάλογο.
  for (const r of all) if (linked.has(`${sheet}:${r.row}`)) seen.add(same(r));
  all.forEach((r, i) => {
    const ref = `${sheet}:${r.row}`;
    if (linked.has(ref) || r.notAvailable || RAAEY_REJECTED[ref] || seen.has(same(r))) return;
    seen.add(same(r));
    out.push(now[i]);
  });
  return out;
}

/** Τα νέα τιμολόγια ρεύματος από τον πίνακα, στους παρόχους του καταλόγου. */
export function addRaaeyPower(providers: ProviderGroup[]): ProviderGroup[] {
  const linked = new Set(providers.flatMap(p => p.tariffs.map(t => t.raaey).filter((x): x is string => !!x)));
  for (const sheet of ['power-residential', 'power-business'] as const) {
    for (const r of raaeyAdditions(sheet, linked)) {
      const prov = RAAEY_PROVIDER[r.provider];
      if (!prov) throw new Error(`Άγνωστος πάροχος ΡΑΑΕΥ: ${r.provider}`);
      let g = providers.find(p => p.value === prov.value);
      if (!g) { g = { ...prov, tariffs: [] }; providers.push(g); }
      const { badge, type } = RAAEY_BADGE[r.colour];
      const p = raaeyPrices(r);
      const t: LocalTariff = {
        id: idOf(r), name: r.name, badge, type, segment: segmentOf(sheet), vat: 6,
        kwh_day: p.kwh_day, kwh_night: p.kwh_night,
        ...(p.kwh_tier2 != null ? { kwh_tier2: p.kwh_tier2, tier2_threshold: p.tier2_threshold, ...(p.tier2_scope ? { tier2_scope: p.tier2_scope } : {}) } : {}),
        fixed: p.fixed, fixed_ebill: null,
        ...(p.fixed_tier2 != null ? { fixed_tier2: p.fixed_tier2, fixed_tier2_threshold: p.fixed_tier2_threshold } : {}),
        no_fixed: p.fixed === 0,
        undiscounted: p.undiscounted,
        ...(p.priceText ? { priceText: p.priceText, priceUnsupported: p.moreTiers } : {}),
        ...(Object.keys(p.conditions).length ? { conditions: p.conditions } : {}),
        contract_months: parseRaaeyDuration(r.duration),
        ...(p.known ? { priceStatus: 'verified' as const, priceMonth: raaeyMonthGen(r.month) } : {}),
        // «Student» στο όνομα: απαιτεί φοιτητική ιδιότητα, δεν προτείνεται σε όλους.
        ...(/student/i.test(r.name) ? { studentOnly: true } : {}),
        raaey: `${sheet}:${r.row}`,
        desc: raaeyDesc(r),
      };
      g.tariffs.push(t);
    }
  }
  return providers;
}

/** Οι τιμές αερίου μιας γραμμής, όπως τις κρατά ο κατάλογος του αερίου. */
export function raaeyGasPrices(r: RaaeyCells) {
  const p = raaeyPrices(r);
  return {
    kwh: p.kwh_day,
    fixed: p.fixed,
    undiscounted: { kwh: p.undiscounted.day, fixed: p.undiscounted.fixed },
    ...(Object.keys(p.conditions).length ? { conditions: p.conditions } : {}),
    known: p.known,
  };
}

/** Τα νέα τιμολόγια αερίου από τον πίνακα. */
export function addRaaeyGas(providers: GasProvider[]): GasProvider[] {
  const linked = new Set(providers.flatMap(p => p.tariffs.map(t => t.raaey).filter((x): x is string => !!x)));
  for (const sheet of ['gas-residential', 'gas-business'] as const) {
    for (const r of raaeyAdditions(sheet, linked)) {
      const prov = RAAEY_PROVIDER[r.provider];
      if (!prov) throw new Error(`Άγνωστος πάροχος ΡΑΑΕΥ: ${r.provider}`);
      let g = providers.find(p => p.value === prov.value);
      if (!g) { g = { ...prov, tariffs: [] }; providers.push(g); }
      const { badge, type } = RAAEY_BADGE[r.colour];
      if (badge === 'ΠΡΑΣΙΝΟ') throw new Error(`Πράσινο τιμολόγιο αερίου: ${sheet}:${r.row}`);
      const p = raaeyGasPrices(r);
      const t: GasTariff = {
        id: idOf(r), name: r.name, badge, type, segment: segmentOf(sheet),
        kwh: p.kwh, fixed: p.fixed, undiscounted: p.undiscounted,
        ...(p.conditions ? { conditions: p.conditions } : {}),
        contract_months: parseRaaeyDuration(r.duration) || undefined,
        ...(p.known ? { priceMonth: raaeyMonthGen(r.month) } : {}),
        raaey: `${sheet}:${r.row}`,
        ...(raaeyGasNote(`${sheet}:${r.row}`) ? { desc: raaeyGasNote(`${sheet}:${r.row}`) } : {}),
      };
      g.tariffs.push(t);
    }
  }
  return providers;
}

/** Η σημείωση της ΡΑΑΕΥ για μια γραμμή αερίου, στη γραφή της εφαρμογής: του μήνα των κελιών της. */
export const raaeyGasNote = (ref: string): string | undefined => {
  const [sheet, row] = ref.split(':');
  const r = raaeyRows(sheet as RaaeySheet).find(x => x.row === Number(row));
  const n = r?.latest != null ? RAAEY_LATEST_GAS_NOTES[`${sheet}:${r.latest}`]
    : r?.update != null ? RAAEY_UPDATE_GAS_NOTES[`${sheet}:${r.update}`] : RAAEY_GAS_NOTES[ref];
  return n ? raaeyText(n) : undefined;
};

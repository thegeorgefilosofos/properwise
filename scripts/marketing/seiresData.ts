// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΔΕΔΟΜΕΝΑ ΤΩΝ ΣΕΙΡΩΝ, ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Stories και carousel (seires.ts) και reels (reelSeires.ts) λένε τα ίδια
// νούμερα. Γραμμένα δύο φορές θα διαφωνούσαν στην πρώτη αλλαγή του νόμου.
// Κάθε ποσό βγαίνει από τη συνάρτηση της εφαρμογής· τα παραδείγματα είναι οι
// προεπιλογές των δημόσιων υπολογιστών (spec.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { athensToday } from '../../lib/core/time';
import { compareShortVsLong, netByOccupancy, type ShortVsLongInput } from '../../lib/tools/shortVsLong';
import { SPEC as SVL } from '../../app/vraxyxronia-i-makroxronia/spec';
import { SPEC as RENT } from '../../app/ypologismos-forou-enoikion/spec';
import { rentalIncomeTax, RENTAL_TAX_BRACKETS_2025, RENTAL_TAX_BRACKETS_2026, FIRST_YEAR_NEW_BRACKETS } from '../../lib/billing/greekTax';
import { presumptiveDeductionRateForYear } from '../../lib/billing/presumptive';
import { ENFIA_ZONE_TAX, ENFIA_AGE_BANDS, estimateENFIA, taxableValueArt6, enfiaAgeCoef, enfiaFloorCoef, zoneKeyFromPricePerSqm } from '../../lib/billing/enfia';
import { ENFIA_FLOOR_LABEL, ENFIA_FLOOR_SHORT } from '../../lib/billing/enfiaFloors';
import { enfiaWealthBracketLimit } from '../../lib/tools/enfiaLedger';
import { SPEC as ENFIA } from '../../app/ypologismos-enfia/spec';
import { greekPropertyTaxObligations } from '../../lib/tax/greekTaxCalendar';
import type { SeriesKey } from './seiresKit';

// ── ΠΟΤΕ ΒΓΑΙΝΕΙ ΚΑΘΕ ΣΕΙΡΑ ─────────────────────────────────────────────
// Η πρώτη Τετάρτη από σήμερα ανοίγει τις σειρές. Η Παρασκευή και η Δευτέρα
// ακολουθούν. Η ημερομηνία μετρά: το ΕΝΦΙΑ δείχνει τη δόση που λήγει μετά
// τη μέρα της δημοσίευσης, όχι μετά τη μέρα που τρέχει η μηχανή.
export const WEEKDAY: Record<SeriesKey, number> = { vraxy: 3, foroi: 5, makro: 1 };
export const addDays = (iso: string, d: number) => {
  const t = new Date(`${iso}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10);
};
const nextWeekday = (from: string, wd: number) => {
  for (let k = 1; k <= 7; k++) { const d = addDays(from, k); if (new Date(`${d}T12:00:00Z`).getUTCDay() === wd) return d; }
  throw new Error('nextWeekday');
};
export const START = nextWeekday(athensToday(), WEEKDAY.vraxy);
export const PUBLISH: Record<SeriesKey, string> = {
  vraxy: START,
  foroi: nextWeekday(START, WEEKDAY.foroi),
  makro: nextWeekday(nextWeekday(START, WEEKDAY.foroi), WEEKDAY.makro),
};
export const elDate = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('el-GR', { ...o, timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));

/** Οι δώδεκα δόσεις του ΕΝΦΙΑ του έτους που λήγει ΜΕΤΑ τη μέρα δημοσίευσης. */
const ENFIA_RUN = new Set(['enfia-first', 'enfia-instalment', 'enfia-last']);
export function enfiaRun(after: string) {
  const y = Number(after.slice(0, 4));
  for (const year of [y, y - 1]) {
    const run = greekPropertyTaxObligations(year, 'owner').filter(o => ENFIA_RUN.has(o.kind));
    const next = run.findIndex(o => o.date >= after);
    if (run.length === 12 && next >= 0) return { year, run, next };
  }
  throw new Error(`Το ημερολόγιο δεν έχει εκκαθαριστικό ΕΝΦΙΑ με δώδεκα δόσεις μετά τις ${after}.`);
}


/** Το παράδειγμα της βραχυχρόνιας: οι προεπιλογές του υπολογιστή. */
export const svlInput: ShortVsLongInput = {
  monthlyRent: Number(SVL.enoikio), nightlyPrice: Number(SVL.timi), occupancyPct: Number(SVL.plirotita),
  sqm: Number(SVL.tm), isHouse: (SVL.typos as string) === 'house', platformFeePct: Number(SVL.promitheia),
  costPerNight: Number(SVL.kostos), fixedPerMonth: Number(SVL.pagia), season: (SVL.sezon as string) === 'high' ? 'high' : 'even',
};

/** Βραχυχρόνια ή μακροχρόνια: η σύγκριση, το όριο και η καμπύλη. */
export const OCC_STEPS = [20, 30, 40, 50, 60, 70, 80, 90];
export function vraxyFacts() {
  const r = compareShortVsLong(svlInput);
  if (r.breakEvenPct == null || r.breakEvenNights == null) throw new Error('Η σύγκριση δεν έχει σημείο ισορροπίας.');
  if (r.difference <= 0) throw new Error('Στο παράδειγμα κερδίζει η μακροχρόνια· η γωνία θέλει αλλαγή.');
  if (!OCC_STEPS.includes(svlInput.occupancyPct)) throw new Error('Η πληρότητα του παραδείγματος δεν είναι σημείο της καμπύλης.');
  return { r, bePct: Math.floor(r.breakEvenPct), curve: netByOccupancy(svlInput, OCC_STEPS) };
}

/** Η νέα κλίμακα στα ενοίκια: το όφελος, το όριο έναρξης, το παράδειγμα. */
export function makroFacts() {
  const Y = FIRST_YEAR_NEW_BRACKETS;
  const ded = presumptiveDeductionRateForYear(Y, true);
  const save = (taxable: number) => rentalIncomeTax(taxable, RENTAL_TAX_BRACKETS_2025) - rentalIncomeTax(taxable, RENTAL_TAX_BRACKETS_2026);
  const lastEdge = Math.max(...[...RENTAL_TAX_BRACKETS_2025, ...RENTAL_TAX_BRACKETS_2026].map(b => b.from));
  const maxSave = save(lastEdge);
  if (Math.abs(save(lastEdge * 3) - maxSave) > 0.005) throw new Error('Η διαφορά των κλιμάκων δεν σταθεροποιείται πάνω από το τελευταίο όριο.');
  const firstEdge = RENTAL_TAX_BRACKETS_2026[0].to;
  if (RENTAL_TAX_BRACKETS_2025[0].to !== firstEdge || RENTAL_TAX_BRACKETS_2025[0].rate !== RENTAL_TAX_BRACKETS_2026[0].rate)
    throw new Error('Το πρώτο κλιμάκιο άλλαξε· η γωνία «κάτω από αυτό δεν αλλάζει τίποτα» δεν ισχύει.');
  const m = Number(RENT.enoikio), n = Number(RENT.mines);
  const gross = m * n, taxable = gross * (1 - ded);
  const tax = rentalIncomeTax(taxable, RENTAL_TAX_BRACKETS_2026);
  if (Math.abs(rentalIncomeTax(taxable, RENTAL_TAX_BRACKETS_2025) - tax) > 0.005) throw new Error('Στο παράδειγμα η κλίμακα αλλάζει τον φόρο· η γωνία θέλει αλλαγή.');
  const monthlyOf = (taxableY: number) => taxableY / (1 - ded) / 12;
  return {
    Y, ded, save, lastEdge, maxSave, firstEdge, m, n, gross, taxable, tax, monthlyOf,
    fromMonthly: Math.ceil(monthlyOf(firstEdge)),
    rate0: RENTAL_TAX_BRACKETS_2026[0].rate,
    b25: RENTAL_TAX_BRACKETS_2025, b26: RENTAL_TAX_BRACKETS_2026,
  };
}

/** Η επόμενη δόση του ΕΝΦΙΑ από τη μέρα δημοσίευσης και ο φόρος ανά ζώνη. */
export function foroiFacts(after: string) {
  const { year, run, next } = enfiaRun(after);
  const due = run[next];
  const law = due.notes.match(/ν\. \d+\/\d{4}, άρθρο \d+/)?.[0];
  if (!law) throw new Error(`Η ${due.id} δεν γράφει τη νομική βάση της.`);
  const daysLeft = Math.round((Date.parse(`${due.date}T12:00:00Z`) - Date.parse(`${after}T12:00:00Z`)) / 864e5);
  if (daysLeft > 45) throw new Error(`Η δόση απέχει ${daysLeft} ημέρες· δεν είναι επείγον.`);
  const zones = Object.entries(ENFIA_ZONE_TAX);
  const zMax = Math.max(...zones.map(([, v]) => v)), zMin = Math.min(...zones.map(([, v]) => v));
  const [, mm, dd] = due.date.split('-').map(Number);
  return { year, run, next, due, law, daysLeft, zones, zMax, zMin, mm, dd };
}

/**
 * Ο ΕΝΦΙΑ του παραδείγματος, όπως τον βγάζει ο δημόσιος υπολογιστής με τις
 * προεπιλογές του (ίδια κλήση με το EnfiaCalculator). Το reel δείχνει τον τύπο
 * παράγοντα προς παράγοντα, οπότε η μηχανή ελέγχει ότι το γινόμενο που θα
 * γραφτεί στην οθόνη δίνει ακριβώς τον κύριο φόρο της εφαρμογής και ότι δεν
 * υπάρχει γραμμή (βοηθητικοί χώροι, πρόσθετος φόρος) που ο τύπος δεν δείχνει.
 */
export function enfiaExample() {
  const sqm = Number(ENFIA.tm), price = Number(ENFIA.zoni), own = Number(ENFIA.pososto);
  if (own !== 100) throw new Error('Το παράδειγμα του ΕΝΦΙΑ δεν είναι πλήρης κυριότητα· ο τύπος θέλει και το ποσοστό.');
  const zone = zoneKeyFromPricePerSqm(price);
  if (!zone) throw new Error('Η τιμή ζώνης του παραδείγματος δεν αντιστοιχεί σε ζώνη.');
  const value = taxableValueArt6({ sqm, pricePerSqm: price, floor: ENFIA.orofos, ageKey: ENFIA.palaiotita }), share = value * own / 100;
  const r = estimateENFIA({ sqm, auxSqm: 0, zone, floor: ENFIA.orofos, age: ENFIA.palaiotita, ownership: own, totalValue: share, propertyValue: value });
  if (!r) throw new Error('Ο ΕΝΦΙΑ του παραδείγματος δεν βγαίνει.');
  if (r.auxiliary || r.extra || r.supplementary) throw new Error('Ο ΕΝΦΙΑ του παραδείγματος έχει γραμμή που ο τύπος του reel δεν δείχνει.');
  const zt = ENFIA_ZONE_TAX[zone], fc = enfiaFloorCoef(ENFIA.orofos), ac = enfiaAgeCoef(ENFIA.palaiotita);
  if (Math.abs(Math.round(sqm * zt * fc * ac * 100) / 100 - r.basic) > 0.001) throw new Error('Το γινόμενο του τύπου δεν δίνει τον κύριο φόρο της εφαρμογής.');
  if (Math.abs(r.basic - r.reductionAmount - r.annual) > 0.001) throw new Error('Κύριος φόρος, μείωση και ετήσιο δεν κλείνουν.');
  const age = ENFIA_AGE_BANDS.find(b => b.key === ENFIA.palaiotita);
  if (!age) throw new Error('Άγνωστη παλαιότητα στο παράδειγμα.');
  return {
    sqm, price, zone, zt, fc, ac, r, limit: enfiaWealthBracketLimit(share),
    // Η πλήρης ετικέτα κάθεται μόνη της κάτω από τον συντελεστή του τύπου· η
    // σύντομη πάει δίπλα στο κλειδί «Όροφος» (#398).
    floorLabel: ENFIA_FLOOR_LABEL[ENFIA.orofos as keyof typeof ENFIA_FLOOR_LABEL],
    floorShort: ENFIA_FLOOR_SHORT[ENFIA.orofos as keyof typeof ENFIA_FLOOR_SHORT], ageLabel: age.label,
  };
}

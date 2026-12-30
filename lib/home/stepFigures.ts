// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΤΡΙΑ ΒΗΜΑΤΑ ΤΗΣ ΑΡΧΙΚΗΣ, ΩΣ ΚΟΜΜΑΤΙΑ ΤΟΥ ΠΡΟΪΟΝΤΟΣ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Τα βήματα «Προσθήκη, ΕΝΦΙΑ, Ειδοποίηση» ήταν τρεις παράγραφοι που περιέγραφαν
// το προϊόν. Τώρα το δείχνουν, με το ίδιο ακίνητο του παραδείγματος
// (lib/demo/sample.ts) να περνά από τα τρία:
//   1. η γραμμή του Ε9 όπως την τυπώνει το myAADE (lib/myaade/labels.ts, E9_FORM)·
//   2. ο ΕΝΦΙΑ από τη μηχανή (demoEnfia → lib/billing/enfia.ts), ανάλυση
//      πρώτα και ποσό στο τέλος: το «πώς», όχι ξανά το ποσό του πάνελ·
//   3. η μικρογραφία του email της υπενθύμισης επτά μέρες πριν από την επόμενη
//      δόση: η δόση από τον συγχρονισμό του Ημερολογίου (taxEventsToWrite, με
//      το ποσό του enfiaInstalments), οι λέξεις ίδιες με το
//      supabase/functions/_shared/reminderEmail.ts. Το stepFigures.test.ts
//      αποδίδει το πραγματικό email για την ίδια γραμμή και τα συγκρίνει.
//
// ΚΑΝΕΝΑ ΠΟΣΟ ΓΡΑΜΜΕΝΟ ΕΔΩ. Καθαρές συναρτήσεις, χωρίς React.
// ═══════════════════════════════════════════════════════════════════════════
import { DEMO_PROPERTY, demoEnfia } from '@/lib/demo/sample';
import { taxEventsToWrite } from '@/lib/facts/deadlines';
import { taxEventTitleEn } from '@/lib/i18n/taxTitleEn';
import { daysBetweenIso } from '@/lib/core/time';
import { fmtFor, grUpper } from '@/lib/core/format';

/** Η γραμμή του Πίνακα 1 του Ε9, με τη γραφή του εντύπου. */
export interface E9Line { postcode: string; street: string; floor: string; sqm: string; year: string }

export function e9Line(): E9Line {
  // Η οδός χωρίς αριθμό: το παράδειγμα δεν δείχνει ποτέ το σπίτι κάποιου.
  const street = DEMO_PROPERTY.address.split(',')[0].replace(/\s*\d+\w*$/, '');
  return {
    postcode: DEMO_PROPERTY.postalCode,
    street: grUpper(street),
    floor: String(DEMO_PROPERTY.floor),
    sqm: DEMO_PROPERTY.sqm.toFixed(2).replace('.', ','),
    year: String(DEMO_PROPERTY.yearBuilt),
  };
}

export interface EnfiaStep {
  year: number; annual: number; sqm: number;
  zoneTax: number; floorCoef: number; ageCoef: number; facadeCoef: number; reductionPct: number;
}

/** Ο ΕΝΦΙΑ του παραδείγματος για τη χρονιά, με τους παράγοντες του κύριου φόρου. */
export function enfiaStep(year: number): EnfiaStep {
  const d = demoEnfia(year);
  return {
    year, annual: d.result.annual, sqm: DEMO_PROPERTY.sqm,
    zoneTax: d.zoneTax, floorCoef: d.floorCoef, ageCoef: d.ageCoef, facadeCoef: d.facadeCoef, reductionPct: d.result.reductionPct,
  };
}

/** Οι τιμές της ανάλυσης του βήματος 2, με τη γραφή του υπολογιστή ΕΝΦΙΑ
 *  (app/ypologismos-enfia): τετραγωνικά, βασικός φόρος ζώνης ανά τ.μ., οι τρεις
 *  συντελεστές και η αυτόματη μείωση, όταν υπάρχει. */
export interface EnfiaValues { sqm: string; zoneTax: string; floor: string; age: string; facade: string; reduction: string | null }

export function enfiaValues(s: EnfiaStep, locale: 'el' | 'en'): EnfiaValues {
  const unit = locale === 'el' ? 'τ.μ.' : 'm²';
  // Η γραφή της γλώσσας: «2,80€/τ.μ.» και «1,01» στα ελληνικά, «€2.80/m²» και
  // «1.01» στην αγγλική αρχική (απόφαση ιδιοκτήτη 22/12/2026).
  const f = fmtFor(locale);
  return {
    sqm: `${f.fn(s.sqm)}\u00A0${unit}`,
    zoneTax: `${f.feRate(s.zoneTax)}/${unit}`,
    floor: f.fn(s.floorCoef, 2),
    age: f.fn(s.ageCoef, 2),
    facade: f.fn(s.facadeCoef, 2),
    reduction: s.reductionPct > 0 ? `\u2212${f.fpRate(s.reductionPct)}` : null,
  };
}

/** Οι λέξεις του email υπενθύμισης «σε 7 μέρες» για μία γραμμή (reminderEmail.ts). */
export const REMINDER_WORDS = {
  el: { subject: '1 προθεσμία λήγει σε 7 μέρες', eyebrow: 'Υπενθύμιση', cat: 'Φορολογικά', paid: 'Πλήρωσα', cta: 'Δες τις προθεσμίες', noAmount: 'Χωρίς ποσό', footer: 'Αυτόματη ειδοποίηση ημερολογίου · properwise.gr' },
  en: { subject: '1 deadline is due in 7 days', eyebrow: 'Reminder', cat: 'Tax', paid: 'I paid', cta: 'See your deadlines', noAmount: 'No amount', footer: 'Automatic calendar notification · properwise.gr' },
} as const;

export interface ReminderStep {
  source: string; date: string; amount: number | null;
  titleEl: string; title: { el: string; en: string };
}

const ENFIA_ROW = /^tax:enfia-(first|instalment|last)-/;

/**
 * Η επόμενη δόση ΕΝΦΙΑ του ακινήτου του παραδείγματος για την οποία το email
 * «σε 7 μέρες» δεν έχει φύγει ακόμη: όπως τη γράφει ο συγχρονισμός του
 * Ημερολογίου, με το ποσό της από το σύνολο του εκκαθαριστικού.
 */
export function reminderStep(today: string): ReminderStep | null {
  const y = Number(today.slice(0, 4));
  const enfiaTotals: Record<number, number> = {};
  for (const yr of [y - 1, y, y + 1]) {
    try { enfiaTotals[yr] = demoEnfia(yr).result.annual; } catch { /* χρονιά χωρίς εκτίμηση */ }
  }
  const ev = taxEventsToWrite(today, 'long_term', [], {}, { enfiaTotals })
    .filter(e => ENFIA_ROW.test(String(e.source ?? '')) && daysBetweenIso(today, e.event_date) >= 7)
    .sort((a, b) => a.event_date.localeCompare(b.event_date))[0];
  if (!ev) return null;
  const source = String(ev.source);
  return {
    source, date: ev.event_date, amount: typeof ev.amount === 'number' ? ev.amount : null,
    titleEl: ev.title,
    title: { el: ev.title, en: taxEventTitleEn(source, ev.title) ?? ev.title },
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΔΟΣΕΙΣ ΤΟΥ ΕΝΦΙΑ ΣΕ ΛΕΞΕΙΣ: ΜΙΑ ΔΙΑΤΥΠΩΣΗ ΓΙΑ ΤΟΥΣ ΤΡΕΙΣ ΟΔΗΓΟΥΣ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ (20/10/2026, απόφαση ιδιοκτήτη). Ο οδηγός ΕΝΦΙΑ 2026 έγραφε
// «σε 12 μηνιαίες δόσεις» του νόμου, ο οδηγός προθεσμιών «έως δώδεκα» που
// «ανακοινώνονται κάθε χρόνο από την ΑΑΔΕ» και ο «Πώς υπολογίζεται» ότι το
// πλήθος «ορίζεται κάθε έτος». Τρεις διατυπώσεις για το ίδιο γεγονός. Και καμία
// δεν έλεγε ότι κάθε δόση είναι τουλάχιστον 10€ (lib/tools/enfiaSchedule.ts).
//
// Η μία διατύπωση: έως 12 μηνιαίες δόσεις, με την τελευταία το αργότερο τον
// Φεβρουάριο του επόμενου έτους, όπως ορίζει ο νόμος· καθεμία τουλάχιστον 10€·
// τις ακριβείς ημερομηνίες τις γράφει το εκκαθαριστικό. Οι ημερομηνίες και ο
// μήνας της τελευταίας βγαίνουν από το φορολογικό ημερολόγιο, με τη βεβαιότητά
// του: πριν από την έκδοση ο οδηγός δεν τις λέει «του νόμου».
//
// Χωρίς React και χωρίς 'use client'.
// ═══════════════════════════════════════════════════════════════════════════
import { greekPropertyTaxObligations, lastWorkingDayOfMonth } from '@/lib/tax/greekTaxCalendar';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT, grDateLong } from '@/lib/tools/enfiaSchedule';
import { feWhole } from '@/lib/core/format';
import { monthAcc } from '@/lib/core/months';
import { estimateENFIA, zoneKeyFromPricePerSqm, enfiaAgeKeyFromYears, taxableValueArt6 } from '@/lib/billing/enfia';

/** Η πρώτη και η τελευταία δόση του εκκαθαριστικού της χρονιάς, από το ημερολόγιο. */
function ends(year: number) {
  const obl = greekPropertyTaxObligations(year, 'owner');
  const first = obl.find(o => o.kind === 'enfia-first')!;
  const last = obl.find(o => o.kind === 'enfia-last')!;
  return { first, last, issued: first.confidence === 'statutory' && last.confidence === 'statutory' };
}

/**
 * «έως 12 μηνιαίες δόσεις, με την τελευταία το αργότερο τον Φεβρουάριο του
 * επόμενου έτους, όπως ορίζει ο νόμος. Κάθε δόση πρέπει να είναι τουλάχιστον
 * 10€, οπότε για μικρό ποσό οι δόσεις λιγοστεύουν.» Μπαίνει μετά από «σε».
 */
export function enfiaInstalmentRule(year: number): string {
  const { last } = ends(year);
  return `έως ${ENFIA_INSTALMENTS} μηνιαίες δόσεις, με την τελευταία το αργότερο τον `
    + `${monthAcc(Number(last.date.slice(5, 7)) - 1)} του επόμενου έτους, όπως ορίζει ο νόμος. `
    + `Κάθε δόση πρέπει να είναι τουλάχιστον ${feWhole(ENFIA_MIN_INSTALMENT)}, οπότε για μικρό ποσό οι δόσεις λιγοστεύουν.`;
}

/**
 * «Τις ακριβείς ημερομηνίες τις γράφει το εκκαθαριστικό· για το 2026 είναι από
 * τις 31 Μαρτίου 2026 έως τις 26 Φεβρουαρίου 2027.» Πριν από την έκδοση λέει
 * τον κανόνα του άρθρου 15 παρ. 1 ν. 5219/2025: έκδοση ως τις 15 του μήνα σημαίνει
 * πρώτη δόση στο τέλος του ίδιου μήνα, αλλιώς του επόμενου.
 */
export function enfiaInstalmentDates(year: number): string {
  const { first, last, issued } = ends(year);
  return issued
    ? `Τις ακριβείς ημερομηνίες τις γράφει το εκκαθαριστικό· για το ${year} είναι από τις ${grDateLong(first.date)} έως τις ${grDateLong(last.date)}.`
    : `Για το ${year} δεν έχουν ανακοινωθεί ακόμη ημερομηνίες. Αν τα εκκαθαριστικά βγουν ως τις 15 Μαρτίου, η πρώτη δόση λήγει στις ${grDateLong(first.date)}. Αν βγουν αργότερα, η πρώτη λήγει στις ${grDateLong(lastWorkingDayOfMonth(year, 3))} και οι δόσεις γίνονται έως ${ENFIA_INSTALMENTS - 1}. Η τελευταία λήγει σε κάθε περίπτωση στις ${grDateLong(last.date)}.`;
}

// ── ΤΟ ΔΙΑΜΕΡΙΣΜΑ ΤΩΝ ΠΑΡΑΔΕΙΓΜΑΤΩΝ (27/12/2026) ─────────────────────────────────
// Το πρώτο παράδειγμα του οδηγού «Πώς υπολογίζεται ο ΕΝΦΙΑ», με την ίδια μηχανή:
// όποιος πάει από τον έναν οδηγό στον άλλο βλέπει το ίδιο σπίτι και το ίδιο ποσό.
// Μία πρόσοψη, χωρίς άλλη περιουσία, αξία του άρθρου 6 ΚΦΠερ.
const FLAT = { sqm: 90, price: 2_000, years: 12, floor: 'third' } as const;
const FLAT_VALUE = taxableValueArt6({ sqm: FLAT.sqm, pricePerSqm: FLAT.price, floor: FLAT.floor, ageYears: FLAT.years });
export const ENFIA_FLAT = {
  ...FLAT, value: FLAT_VALUE,
  annual: estimateENFIA({ sqm: FLAT.sqm, zone: zoneKeyFromPricePerSqm(FLAT.price)!, floor: FLAT.floor,
    age: enfiaAgeKeyFromYears(FLAT.years)!, totalValue: FLAT_VALUE, propertyValue: FLAT_VALUE })!.annual,
} as const;

// ── ΟΙ ΔΥΟ ΠΡΟΘΕΣΜΙΕΣ ΔΙΟΡΘΩΣΗΣ ΠΟΥ ΜΕΤΡΟΥΝ ΑΠΟ ΤΗΝ ΕΝΑΡΞΗ ΤΟΥ ΜΙΔΑ (27/12/2026) ───────
// Ε9 ετών 2014 έως 2026: ν. 5355/2026 άρθρο 51 (ΦΕΚ Α΄ 188/13.11.2026, σελ. 8926), ως
// το τέλος του τέταρτου μήνα. Τετραγωνικά στον Δήμο: ν. 5371/2026 άρθρο 63 παρ. 2, 3
// και 5 (ΦΕΚ Α΄ 221/23.12.2026, σελ. 9876), ως το τέλος του έκτου. Η ημέρα έναρξης
// δεν έχει ανακοινωθεί, γι' αυτό εδώ δεν γράφεται ημερομηνία. Ίδιο κείμενο σε όλους
// τους οδηγούς.
export const E9_FIX = {
  el: 'Αν το Ε9 έχει λάθος για κάποιο έτος από το 2014 ως το 2026, διορθώνεται χωρίς φόρο, τόκους και πρόστιμο. Η προθεσμία λήγει στο τέλος του τέταρτου μήνα αφότου ξεκινήσει το νέο μητρώο ακινήτων της ΑΑΔΕ (ΜΙΔΑ, Μητρώο Ιδιοκτησίας και Διαχείρισης Ακινήτων). Εξαίρεση: αν το ακίνητο δεν είχε δηλωθεί ποτέ, ο φόρος οφείλεται.',
  municipalityEl: 'Αν ο Δήμος έχει λάθος τετραγωνικά, η προθεσμία είναι έξι μήνες από την ίδια ημέρα: χωρίς πρόστιμο, με τη διαφορά στα δημοτικά τέλη έως πέντε χρόνια πίσω, σε έως 48 δόσεις. Η ημέρα έναρξης δεν έχει ανακοινωθεί.',
  sourceEl: 'Διόρθωση παλιών λαθών: άρθρο 51 ν. 5355/2026 για το Ε9 (ΦΕΚ Α΄ 188/13.11.2026) και άρθρο 63 ν. 5371/2026 για τα τετραγωνικά στον Δήμο (ΦΕΚ Α΄ 221/23.12.2026).',
  en: 'If form E9 is wrong for any year from 2014 to 2026, you can correct it with no tax, interest or fine, until the end of the fourth month after AADE’s new property register (MIDA) starts. Exception: if the property was never declared, the tax is still due.',
  municipalityEn: 'If the municipality has the wrong floor area, you have six months from the same day: no fine, the difference in municipal charges for up to five years back, in up to 48 installments. The start date has not been announced.',
  sourceEn: 'Correcting old mistakes: Article 51 of Law 5355/2026 for form E9 (Government Gazette A 188/13.11.2026) and Article 63 of Law 5371/2026 for the municipality’s floor area (Government Gazette A 221/23.12.2026).',
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ-ΠΥΛΩΝΑΣ: ΕΝΦΙΑ ΠΩΣ ΥΠΟΛΟΓΙΖΕΤΑΙ — η δημόσια σελίδα
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Ο ιδιοκτήτης ρωτά «πώς βγαίνει ο ΕΝΦΙΑ μου» και βρίσκει πίνακες
// ζώνης χωρίς εξήγηση. Ο οδηγός δείχνει τον τύπο, τους συντελεστές και ένα
// παράδειγμα σε ευρώ με πηγές, τον δένει με τον υπολογιστή.
//
// ΚΑΘΕ ΣΥΝΤΕΛΕΣΤΗΣ ΑΠΟ ΤΟΝ ΠΥΡΗΝΑ, ΟΧΙ ΑΝΤΙΓΡΑΦΟ ΤΟΥ. Οι πίνακες ήταν γραμμένοι
// με το χέρι «αυτούσιοι από lib/billing/enfia.ts» και τίποτα δεν το επέβαλλε:
// μια αλλαγή του νόμου που διόρθωνε τη μηχανή θα άφηνε τον οδηγό πίσω χωρίς να
// κοκκινίσει τίποτα. Οι γραμμές χτίζονται τώρα από τα ENFIA_ZONE_TAX,
// ENFIA_AGE_BANDS, ENFIA_FLOOR_COEF, ENFIA_WEALTH_REDUCTION και τα όρια της
// προσαύξησης και του πρόσθετου φόρου. Νομική βάση: ν. 4223/2013 όπως ισχύει
// με τον ν. 4916/2022.
//
// Server Component για SEO/ταχύτητα. Καμία εξάρτηση από 'use client'.
// ═══════════════════════════════════════════════════════════════════════════
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { fe, feRate, feWhole, fn, fpRate } from '@/lib/core/format';
import {
  ENFIA_ZONE_TAX, ENFIA_AGE_BANDS, ENFIA_FLOOR_COEF, ENFIA_WEALTH_REDUCTION, ENFIA_REDUCTIONS,
  ENFIA_SURCHARGE_THRESHOLD, ENFIA_SURCHARGE_BRACKETS,
  ENFIA_EXTRA_TAX_FREE, ENFIA_EXTRA_WEALTH_THRESHOLD, ENFIA_EXTRA_BRACKETS, enfiaExtraPropertyTax,
  estimateENFIA, zoneKeyFromPricePerSqm, enfiaAgeKeyFromYears, enfiaAgeCoef, settlementPopulationCriteria,
  ENFIA_PRE_YEAR, ENFIA_CENTURY_YEARS, enfiaOldBuildingYears,
} from '@/lib/billing/enfia';
import { athensParts } from '@/lib/core/time';
import { PublicHeader, PublicFooter, JsonLd } from '../../PublicChrome';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt } from '../guides';
import { LAW_5219_PDF, LAW_5246_PDF, ENFIA_CODIFIED } from '../fek';
import {
  GuideMain, GuideUpdated, GuideH2 as H2, GuideToc, GuideTable, GuideSources, GuideCta, GuideFaq,
  GuideQuickAnswer, RelatedGuides, guideJsonLd, LINK_STYLE, type GuideFaqItem, type GlanceFact,
} from '../GuideParts';
import { enfiaInstalmentRule, enfiaInstalmentDates } from '../enfiaText';
import { EnfiaExamples } from '../../ypologismos-enfia/Examples';

const GUIDE = guideAt('/odigos/pos-ypologizetai-o-enfia');
// Η επικεφαλίδα είναι το όνομα του οδηγού στον κατάλογο: ίδιο στην κάρτα του
// κόμβου, στη διαδρομή και στο δομημένο σχήμα. Η χρονιά μπαίνει μόνο στον
// τίτλο της σελίδας αποτελεσμάτων.
const H1 = GUIDE.title;
// Η ΧΡΟΝΙΑ ΤΟΥ ΤΙΤΛΟΥ ΕΙΝΑΙ ΤΗΣ ΣΕΛΙΔΑΣ (13.11.2026). Ήταν «(2026)» με το χέρι,
// ενώ το σώμα παίρνει τη χρονιά από το `athensParts()`. CTR 2% σε θέση 15
// (Search Console, τρίμηνο): ο τίτλος λέει τι βρίσκει ο αναγνώστης.
const titleFor = (year: number) => `${H1} ${year}: βήμα βήμα με παράδειγμα`;
// Κάτω από 155 χαρακτήρες: τόσα δείχνει η σελίδα αποτελεσμάτων πριν κόψει.
// Η επιφύλαξη «ενδεικτικός» μένει στο σώμα της σελίδας.
const DESC =
  'Πώς βγαίνει ο ΕΝΦΙΑ: τιμή ζώνης επί τετραγωνικά, συντελεστές παλαιότητας και ορόφου, '
  + 'μειώσεις και απαλλαγές. Με λυμένο παράδειγμα και υπολογιστή.';
const URL = siteUrl(GUIDE.href);

export function generateMetadata(): Metadata {
  return publicMetadata({ title: titleFor(athensParts().year), description: DESC, url: URL, type: 'article', image: shareImage('odigos-pos-ypologizetai-o-enfia') });
}

const pct = (n: number) => fpRate(n);
const reduction = (key: string) => ENFIA_REDUCTIONS.find(r => r.key === key)!;
const LOW_INCOME = reduction('low_income');
const LARGE_FAMILY = reduction('large_family');
// Τα όρια του άρθρου 7 έρχονται από τα πεδία της γραμμής, με την πηγή τους στο
// lib/billing/enfia.ts. Ως τις 07/10/2026 ήταν γραμμένα με το χέρι στο κείμενο.
const LOW_INCOME_LIMIT = LOW_INCOME.incomeLimit!;
const LOW_INCOME_SQM = LOW_INCOME.maxBuildingSqm!;
// Τα όρια αξίας της μείωσης χαμηλού εισοδήματος: ο υπολογιστής τα εφαρμόζει,
// ο οδηγός τα παρέλειπε (20/10/2026).
const LOW_INCOME_VALUE = LOW_INCOME.valueLimits!;
const LARGE_FAMILY_INCOME = LARGE_FAMILY.incomeLimit!;
const LARGE_FAMILY_SQM = LARGE_FAMILY.maxBuildingSqm!;
const INSURANCE = reduction('insurance');
const INS_OVER = INSURANCE.pctOver!;
const SMALL = reduction('small_settlement_2026');
const ZONE_TAXES = Object.values(ENFIA_ZONE_TAX);

// Οι ερωτήσεις τροφοδοτούν ΚΑΙ την ορατή λίστα ΚΑΙ το δομημένο σχήμα — μία πηγή.
// Θέλουν τη χρονιά: οι ημερομηνίες των δόσεων είναι του εκκαθαριστικού της.
const faqFor = (year: number): GuideFaqItem[] => [
  {
    q: 'Ο ΕΝΦΙΑ εξαρτάται από το εισόδημα;',
    // ΤΟ ΑΠΟΛΥΤΟ «ΟΧΙ» ΔΙΑΨΕΥΔΟΤΑΝ ΣΤΗΝ ΕΝΟΤΗΤΑ 4 (20/10/2026): η μείωση του
    // χαμηλού εισοδήματος και η απαλλαγή των πολυτέκνων έχουν εισοδηματικά όρια.
    a: 'Όχι, ο υπολογισμός δεν εξαρτάται από το εισόδημα. Ο ΕΝΦΙΑ είναι φόρος κατοχής: υπολογίζεται από τα χαρακτηριστικά του ακινήτου '
     + '(τιμή ζώνης, τετραγωνικά, παλαιότητα, όροφος) και τη συνολική αξία της περιουσίας. '
     + 'Το εισόδημα μετρά μόνο σε ορισμένες μειώσεις και απαλλαγές, όπως του '
     + 'χαμηλού εισοδήματος και των πολυτέκνων. Οφείλεται ακόμη και αν το ακίνητο είναι κενό.',
  },
  {
    q: 'Τι είναι η τιμή ζώνης;',
    a: 'Είναι η αντικειμενική αξία ανά τετραγωνικό της περιοχής, όπως την ορίζουν οι πίνακες αντικειμενικών αξιών. '
     + 'Κατατάσσει το ακίνητο σε κλιμάκιο και δίνει τον βασικό φόρο ανά τ.μ. (από '
     + `${feRate(Math.min(...ZONE_TAXES))} έως ${feRate(Math.max(...ZONE_TAXES))}). `
     + 'Αναγράφεται στο συμβόλαιο και στον χάρτη αντικειμενικών αξιών.',
    link: { href: '/odigos/timi-zonis-antikeimeniki-axia', label: 'Πώς βρίσκεις την τιμή ζώνης του ακινήτου σου' },
  },
  {
    // ΤΟ «ΟΧΙ» ΔΙΑΒΑΖΟΤΑΝ ΩΣ ΑΠΑΓΟΡΕΥΣΗ. Η ερώτηση ήταν «Πληρώνεται μονομιάς;»
    // και η απάντηση «Όχι», ενώ η εφάπαξ εξόφληση επιτρέπεται.
    q: 'Σε πόσες δόσεις πληρώνεται ο ΕΝΦΙΑ;',
    // Ο ΟΔΗΓΟΣ ΤΗΣ ΠΛΗΡΩΜΗΣ ΕΧΕΙ ΤΙΣ ΗΜΕΡΟΜΗΝΙΕΣ (20/10/2026). Εδώ έλεγε «ορίζονται
    // κάθε έτος», ο οδηγός ΕΝΦΙΑ 2026 «του νόμου»: ο σύνδεσμος στέλνει εκεί.
    // Η ΙΔΙΑ ΔΙΑΤΥΠΩΣΗ ΚΑΙ ΣΤΟΥΣ ΤΡΕΙΣ ΟΔΗΓΟΥΣ (20/10/2026, ../enfiaText.ts).
    a: `Πληρώνεται εφάπαξ ή σε ${enfiaInstalmentRule(year)} ${enfiaInstalmentDates(year)} `
     + 'Κάθε δόση λήγει την τελευταία εργάσιμη του μήνα της.',
    link: { href: '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko', label: 'ΕΝΦΙΑ 2026: πληρωμή και δόσεις' },
  },
  {
    q: 'Πληρώνω λιγότερο αν το σπίτι είναι ασφαλισμένο;',
    a: 'Ναι, αν η κατοικία ήταν ασφαλισμένη για σεισμό, πυρκαγιά και πλημμύρα για '
     + 'τουλάχιστον 3 μήνες του προηγούμενου έτους. Για ασφάλιση όλου του έτους η μείωση είναι '
     + `${pct(INSURANCE.pct)} (αξία κατοικίας έως ${feWhole(INS_OVER.above)}) ή ${pct(INS_OVER.pct)} `
     + `(πάνω από ${feWhole(INS_OVER.above)}). Για λιγότερους μήνες δίνεται αναλογικά. `
     + 'Χρειάζεται αίτηση στο myPROPERTY της ΑΑΔΕ, μέσα στην προθεσμία που ορίζεται '
     + 'κάθε χρόνο. Είναι μέτρο με συγκεκριμένη διάρκεια· επιβεβαίωσε ότι ισχύει για το τρέχον έτος.',
  },
  {
    q: 'Υπάρχει απαλλαγή για πολύτεκνους ή αναπηρία;',
    a: `Ναι, ${pct(LARGE_FAMILY.pct)} απαλλαγή για τρίτεκνους και πολύτεκνους και για αναπηρία 80% και άνω, `
     + `με εισοδηματικά και περιουσιακά κριτήρια: εισόδημα έως ${feWhole(LARGE_FAMILY_INCOME.base)} (προσαυξημένο ανά μέλος) `
     + `και κτίσματα έως ${LARGE_FAMILY_SQM} τ.μ. Τα κριτήρια ελέγχονται από την ΑΑΔΕ.`,
  },
  {
    q: 'Ο ΕΝΦΙΑ αφαιρείται από τον φόρο ενοικίων;',
    a: 'Όχι. Είναι χωριστός φόρος και δεν εκπίπτει από το εισόδημα από ενοίκια.',
    link: { href: '/odigos/forologia-enoikion-2026', label: 'Η κλίμακα στον οδηγό φορολογίας ενοικίων' },
  },
];

// ── ΟΙ ΠΙΝΑΚΕΣ, ΑΠΟ ΤΗ ΜΗΧΑΝΗ ─────────────────────────────────────────────
// Το κλειδί της ζώνης είναι το εύρος της τιμής ζώνης («1501_2500», «over_5000»).
const zoneRange = (key: string): string => {
  const [a, b] = key.split('_');
  if (a === 'over') return `πάνω από ${feWhole(Number(b))}`;
  if (a === '0') return `έως ${feWhole(Number(b))}`;
  return `${fn(Number(a))} – ${feWhole(Number(b))}`;
};
/** Κεφαλαίο στην αρχή του κελιού, όπως οι άλλοι πίνακες του οδηγού («Έως 4 έτη»). */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const ZONE = Object.entries(ENFIA_ZONE_TAX).map(([k, tax]) => [cap(zoneRange(k)), feRate(tax)] as const);

const AGE = ENFIA_AGE_BANDS.map(b => [b.label, fn(b.coef, 2)] as const);
// Οι δύο κανόνες των παλιών κτιρίων (άρθρο 11 ν. 5219/2025), από τη μηχανή.
const PRE = ENFIA_AGE_BANDS.find(b => b.key === 'pre1930')!;
const OVER = ENFIA_AGE_BANDS.find(b => b.key === 'over100')!;

// ── ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΒΓΑΙΝΕΙ ΑΠΟ ΤΗ ΜΗΧΑΝΗ, ΟΧΙ ΑΠΟ ΤΟ ΧΕΡΙ ───────────────────────
// Ηταν γραμμένο ως κείμενο: «περίπου 386,78€» (το «περίπου» δίπλα σε λεπτά) και
// «περίπου 309€» στο τέλος, δηλαδή δύο ακρίβειες στην ίδια αλυσίδα. Τώρα το
// υπολογίζει η `estimateENFIA` (η ίδια με τον υπολογιστή) και γράφεται στο
// λεπτό από την αρχή ως το τέλος.
const EX = { sqm: 90, price: 2_000, years: 12, floor: 'third' } as const;
const EX_ZONE = zoneKeyFromPricePerSqm(EX.price)!;
const EX_AGE = enfiaAgeKeyFromYears(EX.years)!;
const EX_VALUE = EX.sqm * EX.price;
const EX_RES = estimateENFIA({ sqm: EX.sqm, zone: EX_ZONE, floor: EX.floor, age: EX_AGE, totalValue: EX_VALUE, propertyValue: EX_VALUE })!;
const EX_BRACKET = ENFIA_WEALTH_REDUCTION.find(w => EX_VALUE <= w.limit)!;

// Ο νόμος ορίζει πέντε κλιμάκια ορόφου· η μηχανή κρατά ένα κλειδί ανά επιλογή
// της φόρμας. Εδώ μία γραμμή ανά κλιμάκιο, με τον συντελεστή του κλειδιού της.
const FLOOR_BANDS: [label: string, key: string][] = [
  ['Υπόγειο', 'basement'], ['Ισόγειο και 1ος', 'ground'], ['2ος και 3ος', 'second'],
  ['4ος και 5ος', 'fourth'], ['6ος και άνω', 'fifth_plus'],
];
const FLOOR = FLOOR_BANDS.map(([label, key]) => [label, fn(ENFIA_FLOOR_COEF[key], 2)] as const);

// ── ΔΥΟ ΑΚΟΜΗ ΠΑΡΑΔΕΙΓΜΑΤΑ, ΑΠΟ ΤΗΝ ΙΔΙΑ ΜΗΧΑΝΗ (13/11/2026) ──────────────────
// Ένα διαμέρισμα έδειχνε μία ζώνη, μία παλαιότητα και έναν όροφο. Εδώ δύο
// ακόμη, με άλλη τιμή ζώνης, μέγεθος, ηλικία και όροφο. Γράφονται μόνο τα
// στοιχεία του ακινήτου· κάθε συντελεστής, κλιμάκιο και ποσό βγαίνει από την
// `estimateENFIA` και τους πίνακες της μηχανής, όπως στο πρώτο παράδειγμα.
// Ο όροφος γράφεται με το κλιμάκιο του πίνακα (`FLOOR_BANDS`).
const MORE_EX = [
  { title: 'Παλιό διαμέρισμα στο ισόγειο', sqm: 70, price: 1_200, years: 30, floor: 'ground' },
  { title: 'Καινούργιο διαμέρισμα σε ψηλό όροφο', sqm: 110, price: 3_200, years: 3, floor: 'fifth_plus' },
].map(ex => {
  const zone = zoneKeyFromPricePerSqm(ex.price)!;
  const age = enfiaAgeKeyFromYears(ex.years)!;
  const value = ex.sqm * ex.price;
  const res = estimateENFIA({ sqm: ex.sqm, zone, floor: ex.floor, age, totalValue: value, propertyValue: value })!;
  const bracket = ENFIA_WEALTH_REDUCTION.find(w => value <= w.limit)!;
  const floorBand = FLOOR_BANDS.find(([, key]) => key === ex.floor)![0];
  const zoneTax = ENFIA_ZONE_TAX[zone], ageCoef = enfiaAgeCoef(age), floorCoef = ENFIA_FLOOR_COEF[ex.floor];
  const rows: [string, string][] = [
    ['Βασικός φόρος ζώνης', `${feRate(zoneTax)}/τ.μ.`],
    ['Συντελεστής παλαιότητας', fn(ageCoef, 2)],
    ['Συντελεστής ορόφου', fn(floorCoef, 2)],
    ['Κύριος φόρος κτίσματος', fe(res.basic)],
    [res.reductionPct > 0 ? `Αυτόματη μείωση ${pct(res.reductionPct)}` : 'Αυτόματη μείωση', fe(res.reductionAmount)],
    ['ΕΝΦΙΑ ετησίως', fe(res.annual)],
  ];
  return { ...ex, zone, value, res, bracket, floorBand, zoneTax, ageCoef, floorCoef, rows };
});

const WEALTH = ENFIA_WEALTH_REDUCTION.map((w, i) => [
  w.limit === Infinity ? `Πάνω από ${feWhole(ENFIA_WEALTH_REDUCTION[i - 1].limit)}` : `Έως ${feWhole(w.limit)}`,
  pct(w.pct),
] as const);
const WEALTH_MAX = ENFIA_WEALTH_REDUCTION[0].pct;
const WEALTH_LAST = ENFIA_WEALTH_REDUCTION.filter(w => w.pct > 0).at(-1)!;

// Πρόσθετος φόρος: παράδειγμα ακινήτου 450.000€, από την ίδια συνάρτηση της μηχανής.
const EXTRA_EXAMPLE = 450_000;
const rate = (r: number) => fpRate(r * 100);
const EXTRA_FIRST = rate(ENFIA_EXTRA_BRACKETS[0].rate);
const EXTRA_LAST = rate(ENFIA_EXTRA_BRACKETS.at(-1)!.rate);

// Ο ΕΝΦΙΑ ΚΩΔΙΚΟΠΟΙΗΘΗΚΕ. Ο ν. 5219/2025 (Κώδικας Φορολογίας Περιουσίας)
// κωδικοποίησε τα άρθρα 1 έως 8 του ν. 4223/2013. Η αντιστοίχιση άρθρο προς
// άρθρο δεν διαβάστηκε από πρωτογενές κείμενο (25.09.2026), οπότε οι παραπομπές
// μένουν στα άρθρα του ν. 4223/2013 και η πρώτη γραμμή λέει πού ζουν σήμερα.
// ΟΙ ΝΟΜΟΙ ΜΕ ΣΥΝΔΕΣΜΟ ΣΤΟ ΦΕΚ (13/11/2026). Ο Κώδικας και ο ν. 5246/2025
// γράφονταν ως σκέτο κείμενο. Οι διευθύνσεις ζουν μία φορά στο ../fek.ts, με το
// πώς επαληθεύτηκαν· εδώ μόνο διαβάζονται.
const EXT = { target: '_blank', rel: 'noopener noreferrer', className: 'lp-link', style: LINK_STYLE } as const;
const CODE_LINK = <a href={LAW_5219_PDF} {...EXT}>ν. 5219/2025, ΦΕΚ Α΄ 130/18.07.2025</a>;
const SOURCES: ReactNode[] = [
  <>{'Ο ΕΝΦΙΑ ρυθμίζεται από τον Κώδικα Φορολογίας Περιουσίας ('}{CODE_LINK}{'), που κωδικοποίησε τα άρθρα 1 έως 8 του ν. 4223/2013. Όπου δεν αναφέρεται ρητά ο Κώδικας, οι παραπομπές που ακολουθούν δείχνουν τα άρθρα του ν. 4223/2013 όπως κωδικοποιήθηκαν εκεί.'}</>,
  `Κύριος φόρος (τιμή ζώνης, συντελεστές παλαιότητας και ορόφου): άρθρο 4 ν. 4223/2013, όπως ισχύει με τον ν. 4916/2022, ${ENFIA_CODIFIED}.`,
  <>{`Συντελεστές ${fn(PRE.coef, 2)} για κτίρια πριν από το ${ENFIA_PRE_YEAR} και ${fn(OVER.coef, 2)} για κτίρια άνω των ${ENFIA_CENTURY_YEARS} ετών: άρθρο 11, Ενότητα Α΄, παρ. 2, περ. β΄ του Κώδικα Φορολογίας Περιουσίας (`}{CODE_LINK}{'), ίδιο κείμενο με το άρθρο 4 ν. 4223/2013.'}</>,
  'Τιμές ζώνης: πίνακες αντικειμενικών αξιών της ΑΑΔΕ.',
  'Αυτόματη μείωση ανά συνολική αξία και προσαύξηση μεγάλης περιουσίας: άρθρα 7 και 4 (Ενότητα Ε΄) ν. 4223/2013, όπως ισχύει με τον ν. 4916/2022.',
  `Πρόσθετος φόρος ακινήτων αξίας άνω των ${feWhole(ENFIA_EXTRA_TAX_FREE)}: άρθρο 4 (Ενότητα Γ΄) ν. 4223/2013, όπως ισχύει με τον ν. 4916/2022.`,
  'Μειώσεις και απαλλαγές με κριτήρια (χαμηλό εισόδημα, τρίτεκνοι και πολύτεκνοι, αναπηρία): άρθρο 7 ν. 4223/2013.',
  `Μείωση ασφαλισμένης κατοικίας ${pct(INS_OVER.pct)} ή ${pct(INSURANCE.pct)}: απόφαση ΑΑΔΕ Α.1005/2026.`,
  <>{'Μείωση κύριας κατοικίας σε μικρό οικισμό: άρθρο 10 '}<a href={LAW_5246_PDF} {...EXT}>ν. 5246/2025 (ΦΕΚ Α΄ 198/11.11.2025)</a>{', που πρόσθεσε την παρ. 3 στο άρθρο 17 του Κώδικα Φορολογίας Περιουσίας · εφαρμογή με την απόφαση ΑΑΔΕ Α.1063/2026 (ΦΕΚ Β΄ 1526/17.03.2026).'}</>,
];

// Οι ενότητες τροφοδοτούν ΚΑΙ τις κεφαλίδες ΚΑΙ τα περιεχόμενα — μία πηγή.
/** Οι όροι του τύπου του κύριου φόρου, με τη σειρά που πολλαπλασιάζονται. */
const FORMULA = ['Τετραγωνικά', 'βασικός φόρος ζώνης', 'συντελεστής παλαιότητας', 'συντελεστής ορόφου'];

/** Ο τίτλος κάθε επιπλέον παραδείγματος, όπως οι τίτλοι παραδειγμάτων των άλλων οδηγών. */
const eg: CSSProperties = {
  fontSize: 16, fontWeight: T.weight.bold, letterSpacing: '-0.01em', color: 'var(--text-primary)',
  margin: `${T.sp.xxl}px 0 ${T.sp.xs}px`,
};

// ΕΠΙΚΕΦΑΛΙΔΕΣ ΣΕ ΜΟΡΦΗ ΕΡΩΤΗΣΗΣ (21/12/2026), όπως τις πληκτρολογεί ο
// ιδιοκτήτης· η ενότητα είναι η απάντηση. Τα id μένουν ίδια.
const S = {
  core: { id: 'kyrios-foros', over: '1. Ο τύπος', title: 'Πώς βγαίνει ο κύριος φόρος;' },
  example: { id: 'paradeigma', over: '2. Παραδείγματα', title: 'Πόσος ΕΝΦΙΑ βγαίνει; Πέντε παραδείγματα' },
  wealth: { id: 'aftomati-meiosi', over: '3. Αυτόματη μείωση', title: 'Πόση είναι η αυτόματη μείωση;' },
  relief: { id: 'apallages', over: '4. Απαλλαγές', title: 'Ποιος έχει απαλλαγή ή μείωση;' },
  large: { id: 'megali-periousia', over: '5. Μεγάλη περιουσία', title: 'Πότε μπαίνει προσαύξηση και πρόσθετος φόρος;' },
} as const;

const ZONE_MIN = Math.min(...ZONE_TAXES), ZONE_MAX = Math.max(...ZONE_TAXES);

/** «Με μια ματιά»: οι συντελεστές και τα όρια από το lib/billing/enfia.ts. */
const GLANCE: readonly GlanceFact[] = [
  { k: 'Φόρος ζώνης', v: `${feRate(ZONE_MIN)} έως ${feRate(ZONE_MAX)}/τ.μ.` },
  { k: 'Αυτόματη μείωση', v: `έως ${pct(WEALTH_MAX)}` },
  { k: 'Προσαύξηση', v: `πάνω από ${feWhole(ENFIA_SURCHARGE_THRESHOLD)}` },
];

export default function Page() {
  // Τα έτη ανέγερσης κάθε κανόνα των παλιών κτιρίων αλλάζουν κάθε χρόνο.
  const { year } = athensParts();
  const old = enfiaOldBuildingYears(year);
  const FAQ = faqFor(year);
  const jsonLd = guideJsonLd({
    guide: GUIDE, headline: H1, description: DESC, faq: FAQ,
    about: 'Ενιαίος Φόρος Ιδιοκτησίας Ακινήτων (ΕΝΦΙΑ) και ο υπολογισμός του',
  });

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="odigos" />

      <GuideMain rail={{ sections: Object.values(S), cta: { href: '/ypologismos-enfia', action: 'Υπολογισμός του ΕΝΦΙΑ' }, glance: GLANCE, guide: GUIDE }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {H1}
        </h1>
        <GuideUpdated guide={GUIDE} />
        {/* Η απάντηση στην ερώτηση της αναζήτησης, πριν από το ευρετήριο. Ο τύπος
            είναι ο ίδιος πίνακας όρων με το κουτί της ενότητας 1, τα ποσά του
            πρώτου παραδείγματος από την `estimateENFIA`. */}
        <GuideQuickAnswer>
          {/* ΜΕ ΧΡΟΝΙΑ ΚΑΙ ΝΟΜΙΚΗ ΒΑΣΗ (21/12/2026): η πρόταση που παραθέτει αυτούσια
              ένα μοντέλο λέει για ποιο έτος ισχύει και από ποιον νόμο βγαίνει. */}
          {`Ο ΕΝΦΙΑ ${year} ενός κτίσματος ξεκινά από τον κύριο φόρο: ${FORMULA.map(t => t.toLowerCase()).join(' × ')} (ν. 4223/2013, όπως κωδικοποιήθηκε στον ν. 5219/2025). Από τον κύριο φόρο αφαιρούνται όσες απαλλαγές ισχύουν και μια αυτόματη μείωση έως ${pct(WEALTH_MAX)}, ανάλογα με τη συνολική αξία.`}
        </GuideQuickAnswer>
        {/* Το ευρετήριο ακριβώς κάτω από τη γραμμή της ημερομηνίας: στο κινητό
            ερχόταν μετά από δύο παραγράφους εισαγωγής, μισή οθόνη πιο κάτω. */}
        <GuideToc sections={Object.values(S)} />

        <p className="lg-p">
          {'Ο ΕΝΦΙΑ (Ενιαίος Φόρος Ιδιοκτησίας Ακινήτων) είναι φόρος κατοχής: οφείλεται κάθε χρόνο για όσο το ακίνητο ανήκει στον ιδιοκτήτη, ανεξάρτητα από το αν νοικιάζεται ή μένει κενό. Υπολογίζεται από όσα έχεις δηλώσει στο '}
          <Link href="/odigos/e9-dilosi-stoixeion-akiniton" className="lp-link" style={LINK_STYLE}>Ε9</Link>.
        </p>
        <p className="lg-p">
          {'Ο οδηγός δείχνει τον τύπο, τους συντελεστές και πέντε παραδείγματα σε ευρώ. Επειδή ο πλήρης τύπος περιλαμβάνει και άλλους συντελεστές (πρόσοψης, επιφάνειας), το αποτέλεσμα είναι ενδεικτική εκτίμηση, όχι το επίσημο\u00a0εκκαθαριστικό.'}
        </p>
        {/* ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΗΤΑΝ ΣΤΗ ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ (10/12/2026): στα 390 την έκανε
            τοίχο δεκατριών γραμμών. Τα ποσά από την `estimateENFIA`. */}
        <p className="lg-p">
          {`Για παράδειγμα, ένα διαμέρισμα ${EX.sqm} τ.μ., ${EX.years} ετών, στον 3ο όροφο, με τιμή ζώνης ${feWhole(EX.price)}/τ.μ. και χωρίς άλλο ακίνητο πληρώνει ενδεικτικά ${fe(EX_RES.annual)} τον χρόνο.`}
        </p>

        {/* 1. Ο κύριος φόρος */}
        <H2 {...S.core} />
        <p className="lg-p">
          {'Ο κύριος φόρος κάθε κτίσματος είναι το γινόμενο τεσσάρων\u00a0μεγεθών:'}
        </p>
        {/* Ο ΤΥΠΟΣ ΔΕΝ ΕΙΝΑΙ ΠΑΡΑΓΡΑΦΟΣ (01.10.2026). Στοιχισμένος πέρα πέρα και
            συλλαβισμένος έβγαινε «συ-ντελεστής» και τέντωνε τα κενά γύρω από τα
            «×». Τώρα κάθε όρος μένει ακέραιος (αδιάσπαστα κενά μέσα του) και η
            γραμμή σπάει ΜΟΝΟ πριν από το «×», ώστε κάθε νέα γραμμή να διαβάζεται
            ως «επί τον επόμενο όρο». Στοίχιση αριστερά, χωρίς ενωτικά (`.gd-formula`). */}
        <div className="lg-note lg-note-tip gd-formula" data-nohy="" style={{ marginTop: 12 }}>
          <strong style={{ color: 'var(--text-primary)' }}>
            {FORMULA.map((term, i) => <Fragment key={term}>{i > 0 && ' ×\u00a0'}{term.split(' ').join('\u00a0')}</Fragment>)}
          </strong>
        </div>
        <p className="lg-p" style={{ marginTop: 16 }}>
          {'Ο βασικός φόρος ζώνης βγαίνει από την τιμή ζώνης (αντικειμενική αξία ανά τ.μ.) της περιοχής. Νομική βάση: άρθρο 4 ν. 4223/2013, όπως ισχύει και όπως κωδικοποιήθηκε στον Κώδικα Φορολογίας Περιουσίας (ν. 5219/2025).'}
        </p>
        {/* ΤΡΕΙΣ ΠΙΝΑΚΕΣ ΣΤΗ ΣΕΙΡΑ ΧΩΡΙΣ ΛΕΞΗ ΑΝΑΜΕΣΑ ΤΟΥΣ διαβάζονταν ως ένας
            πίνακας με τρεις τίτλους. Μια γραμμή πριν από τον καθένα λέει ποιον
            όρο του τύπου δίνει. */}
        <p className="lg-p gd-lead">{'Ο βασικός φόρος, ανάλογα με την τιμή ζώνης της περιοχής:'}</p>
        <GuideTable caption="Βασικός φόρος ανά τ.μ."
          head={['Τιμή ζώνης', '€ ανά τ.μ.']} min="280px" rows={ZONE} />
        {/* ΑΠΟ ΤΟ ΕΤΟΣ ΤΗΣ ΑΔΕΙΑΣ, ΟΧΙ ΣΚΕΤΟ «ΤΟ ΕΤΟΣ ΚΑΤΑΣΚΕΥΗΣ» (13.10.2026). Ο νόμος
            μετρά από το έτος της νεότερης οικοδομικής άδειας και μόνο χωρίς
            άδεια από το έτος κατασκευής (άρθρο 11 Ενότητα Α΄ παρ. 1 περ. ε΄
            ν. 5219/2025). Ο πίνακας έχει πλέον και τους δύο κανόνες των παλιών
            κτιρίων, που έλειπαν και από τη μηχανή. Το 0,8 είναι η εξαίρεση: ο
            νόμος το κρίνει με το έτος ανέγερσης («ανεγέρθηκαν προ του 1930»). */}
        <p className="lg-p gd-lead">{'Ο συντελεστής παλαιότητας, από το έτος της νεότερης οικοδομικής άδειας (χωρίς άδεια, από το έτος κατασκευής):'}</p>
        <GuideTable caption="Συντελεστής παλαιότητας κτίσματος"
          head={['Παλαιότητα', 'Συντελεστής']} min="260px" rows={AGE} />
        <p className="lg-p">
          {`Οι δύο τελευταίες γραμμές είναι για τα παλιά κτίρια: όσα ανεγέρθηκαν πριν από το ${ENFIA_PRE_YEAR} έχουν συντελεστή ${fn(PRE.coef, 2)} και όσα έχουν παλαιότητα άνω των ${ENFIA_CENTURY_YEARS} ετών ${fn(OVER.coef, 2)}. Για τον ΕΝΦΙΑ ${year}, ο ${fn(OVER.coef, 2)} ισχύει για τα κτίρια με νεότερη οικοδομική άδεια (ή, χωρίς άδεια, κατασκευή) έως το ${old.over100.to} και ο ${fn(PRE.coef, 2)} για τα υπόλοιπα που ανεγέρθηκαν πριν από το ${ENFIA_PRE_YEAR}, με το έτος ανέγερσης ακόμη κι αν υπάρχει νεότερη άδεια. Ο νόμος δεν ορίζει ποιος υπερισχύει όταν ισχύουν και οι δύο κανόνες· ο υπολογισμός εφαρμόζει τον ${fn(OVER.coef, 2)}, γιατί αλλιώς ο κανόνας των ${ENFIA_CENTURY_YEARS} ετών δεν θα εφαρμοζόταν σε κανένα κτίριο πριν από τον ΕΝΦΙΑ ${ENFIA_PRE_YEAR + ENFIA_CENTURY_YEARS + 1}.`}
        </p>
        <p className="lg-p gd-lead">{'Και ο συντελεστής ορόφου:'}</p>
        <GuideTable caption="Συντελεστής ορόφου"
          head={['Όροφος', 'Συντελεστής']} min="260px" rows={FLOOR} />

        {/* 2. Παράδειγμα */}
        <H2 {...S.example} />
        {/* ΠΕΝΤΕ ΠΑΡΑΔΕΙΓΜΑΤΑ, ΜΙΑ ΑΡΙΘΜΗΣΗ (27/12/2026). Το πρώτο δεν είχε τίτλο, τα
            δύο του υπολογιστή στέκονταν μετά την ενότητα 5 ως «Παράδειγμα 1» και «2»,
            εκτός περιεχομένων: η σελίδα είχε δύο «Παράδειγμα 2». Τα ποσά όπως ήταν. */}
        <h3 style={eg}>{`Παράδειγμα 1: διαμέρισμα ${EX.sqm}\u00a0τ.μ. στον 3ο όροφο`}</h3>
        <p className="lg-p">
          {`Διαμέρισμα ${EX.sqm} τ.μ., σε περιοχή με τιμή ζώνης ${feWhole(EX.price)}/τ.μ. (κλιμάκιο ${zoneRange(EX_ZONE)}, βασικός φόρος ${feRate(ENFIA_ZONE_TAX[EX_ZONE])}/τ.μ.), ${EX.years} ετών (συντελεστής ${fn(enfiaAgeCoef(EX_AGE), 2)}), στον 3ο όροφο (${fn(ENFIA_FLOOR_COEF[EX.floor], 2)}):`}
        </p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Κύριος φόρος:`}</strong>{` ${EX.sqm} × ${fn(ENFIA_ZONE_TAX[EX_ZONE], 2)} × ${fn(enfiaAgeCoef(EX_AGE), 2)} × ${fn(ENFIA_FLOOR_COEF[EX.floor], 2)} = ${fe(EX_RES.basic)}.`}</li>
          <li>{`Αντικειμενική αξία περίπου ${EX.sqm} × ${fn(EX.price)} = ${feWhole(EX_VALUE)}. Ο ιδιοκτήτης ενός μόνο ακινήτου έχει συνολική αξία ίση με αυτή, οπότε δικαιούται αυτόματη μείωση ${pct(EX_RES.reductionPct)} (κλιμάκιο έως ${feWhole(EX_BRACKET.limit)}), δηλαδή ${fe(EX_RES.reductionAmount)}.`}</li>
        </ul>
        {/* Η ΑΠΑΝΤΗΣΗ ΤΟΥ ΠΑΡΑΔΕΙΓΜΑΤΟΣ ΔΕΝ ΕΙΝΑΙ ΑΛΛΗ ΜΙΑ ΚΟΥΚΚΙΔΑ. Ηταν η τρίτη
            γραμμή της λίστας, σε έντονα: τώρα κλείνει την αλυσίδα σε δική της
            γραμμή αποτελέσματος, όπως το σύνολο στον υπολογιστή. */}
        <div className="gd-result">
          <span className="gd-result-k">Τελικός ΕΝΦΙΑ</span>
          <span className="gd-result-v">{`${fe(EX_RES.annual)} τον χρόνο`}</span>
        </div>

        {MORE_EX.map((ex, i) => (
          <Fragment key={ex.title}>
            <h3 style={eg}>{`Παράδειγμα ${i + 2}: ${ex.title.charAt(0).toLowerCase()}${ex.title.slice(1)}`}</h3>
            <p className="lg-p">
              {`Εμβαδόν ${ex.sqm} τ.μ., τιμή ζώνης ${feWhole(ex.price)}/τ.μ. (κλιμάκιο ${zoneRange(ex.zone)}), ${ex.years} ετών, όροφος στο κλιμάκιο «${ex.floorBand}». Ο κύριος φόρος είναι ${ex.sqm} × ${fn(ex.zoneTax, 2)} × ${fn(ex.ageCoef, 2)} × ${fn(ex.floorCoef, 2)} = ${fe(ex.res.basic)}. Με αντικειμενική αξία ${feWhole(ex.value)} και χωρίς άλλο ακίνητο, `}
              {ex.res.reductionPct > 0
                ? `η αυτόματη μείωση είναι ${pct(ex.res.reductionPct)} (κλιμάκιο έως ${feWhole(ex.bracket.limit)}).`
                : 'δεν δικαιούται αυτόματη μείωση.'}
            </p>
            <GuideTable caption={`Παράδειγμα ${i + 2}`} head={['Υπολογισμός', 'Αποτέλεσμα']} min="260px" rows={ex.rows} />
          </Fragment>
        ))}

        {/* Τα δύο παραδείγματα του υπολογιστή, με σύνδεσμο στη φόρμα (10/12/2026). */}
        <EnfiaExamples year={year} first={MORE_EX.length + 2} />

        {/* 3. Αυτόματη μείωση */}
        <H2 {...S.wealth} />
        <p className="lg-p">
          {`Κάθε φυσικό πρόσωπο με συνολική αξία περιουσίας έως ${feWhole(WEALTH_LAST.limit)} παίρνει αυτόματη μείωση του κύριου φόρου, από ${pct(WEALTH_MAX)} έως ${pct(WEALTH_LAST.pct)}, ανάλογα με το κλιμάκιο της συνολικής αξίας. Δεν χρειάζεται αίτηση: εφαρμόζεται στην εκκαθάριση.`}
        </p>
        <GuideTable caption="Αυτόματη μείωση κύριου φόρου"
          head={['Συνολική αξία περιουσίας', 'Μείωση']} min="280px" rows={WEALTH} />

        {/* 4. Απαλλαγές */}
        <H2 {...S.relief} />
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Ασφαλισμένη κατοικία (σεισμός, πυρκαγιά, πλημμύρα):`}</strong>{` μείωση ${pct(INSURANCE.pct)} για αξία κατοικίας έως ${feWhole(INS_OVER.above)} ή ${pct(INS_OVER.pct)} πάνω από αυτό, για ασφάλιση όλου του προηγούμενου έτους. Για 3 έως 11 μήνες δίνεται αναλογικά. Χρειάζεται αίτηση στο myPROPERTY της ΑΑΔΕ, μέσα στην προθεσμία που ορίζεται κάθε χρόνο (απόφαση ΑΑΔΕ Α.1005/2026).`}</li>
          {/* ΕΛΕΙΠΕ, ΕΝΩ Ο ΥΠΟΛΟΓΙΣΜΟΣ ΤΗΝ ΕΦΑΡΜΟΖΕΙ. Οδηγός για το πώς μικραίνει
              ο ΕΝΦΙΑ, χωρίς τη μείωση χαμηλού εισοδήματος. Το ποσοστό έρχεται από
              το ENFIA_REDUCTIONS, τα όρια από τα πεδία της ίδιας γραμμής. */}
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Χαμηλό εισόδημα (κύρια κατοικία):`}</strong>{` μείωση ${pct(LOW_INCOME.pct)} με εισοδηματικά και περιουσιακά κριτήρια: εισόδημα έως ${feWhole(LOW_INCOME_LIMIT.base)} (προσαυξημένο ανά μέλος), κτίσματα έως ${LOW_INCOME_SQM} τ.μ. και συνολική αξία ακίνητης περιουσίας έως ${feWhole(LOW_INCOME_VALUE.single)}, ${feWhole(LOW_INCOME_VALUE.couple)} ή ${feWhole(LOW_INCOME_VALUE.family)}, ανάλογα με την οικογενειακή κατάσταση. Τα κριτήρια ελέγχονται από την ΑΑΔΕ.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Κύρια κατοικία μικρού οικισμού:`}</strong>{` μείωση ${pct(SMALL.pct)} για οικισμούς ${settlementPopulationCriteria(SMALL.population!)}, με αξία κατοικίας έως ${feWhole(SMALL.maxHomeValue!)}. Δεν ισχύει στην Περιφέρεια Αττικής, εκτός από την Περιφερειακή Ενότητα Νήσων. Ισχύει για τον ΕΝΦΙΑ ${SMALL.sinceYear}. Από τον ΕΝΦΙΑ ${SMALL.pctFrom!.year}: πλήρης απαλλαγή σε οικισμούς ${settlementPopulationCriteria(SMALL.populationFrom!.population)}, ίδιο όριο αξίας (ν. 5355/2026).`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Τρίτεκνοι, πολύτεκνοι και αναπηρία 80% και άνω:`}</strong>{` πλήρης απαλλαγή (${pct(LARGE_FAMILY.pct)}) με εισοδηματικά και περιουσιακά κριτήρια.`}</li>
        </ul>
        <p className="lg-p">
          {'Το δικαίωμα σε κάποια από αυτές το επιβεβαιώνει ο λογιστής πριν από την εκκαθάριση. Για την ασφαλισμένη κατοικία χρειάζεται και αίτηση μέσα στην προθεσμία.'}
        </p>

        {/* 5. Μεγάλη περιουσία */}
        <H2 {...S.large} />
        <p className="lg-p">
          {`Για συνολική αξία περιουσίας πάνω από ${feWhole(ENFIA_SURCHARGE_THRESHOLD)}, ο κύριος φόρος προσαυξάνεται κλιμακωτά από ${pct(ENFIA_SURCHARGE_BRACKETS[0].pct)} έως ${pct(ENFIA_SURCHARGE_BRACKETS.at(-1)!.pct)}.`}
        </p>
        {/* ΤΟ «ΕΠΙ ΤΗΣ ΑΞΙΑΣ» ΕΒΓΑΖΕ ΕΝΝΙΑΠΛΑΣΙΟ ΦΟΡΟ. Ο πρόσθετος φόρος πέφτει
            μόνο στο τμήμα πάνω από τις 400.000€ (το enfiaExtraPropertyTax
            ξεκινά από το ENFIA_EXTRA_TAX_FREE). Όποιος διάβαζε «0,2% επί της
            αξίας» έβγαζε για ακίνητο 450.000€ 900€ αντί για 100€. Το παράδειγμα
            βγαίνει από την ίδια συνάρτηση. */}
        <p className="lg-p">
          {`Επιπλέον, για κάθε ακίνητο αξίας πάνω από ${feWhole(ENFIA_EXTRA_TAX_FREE)} επιβάλλεται πρόσθετος φόρος στο τμήμα της αξίας πάνω από τις ${feWhole(ENFIA_EXTRA_TAX_FREE)}, κλιμακωτά από ${EXTRA_FIRST} έως ${EXTRA_LAST}, εφόσον η συνολική περιουσία ξεπερνά τις ${feWhole(ENFIA_EXTRA_WEALTH_THRESHOLD)}. Ένα ακίνητο ${feWhole(EXTRA_EXAMPLE)} πληρώνει ${feWhole(EXTRA_EXAMPLE - ENFIA_EXTRA_TAX_FREE)} × ${EXTRA_FIRST} = ${fe(enfiaExtraPropertyTax(EXTRA_EXAMPLE))}.`}
        </p>

        {/* 6. Πηγές */}
        <GuideSources over="6. Τεκμηρίωση" sources={SOURCES} guide={GUIDE} />

        <GuideCta title="Ο ΕΝΦΙΑ ενός συγκεκριμένου ακινήτου" href="/ypologismos-enfia" action="Υπολογισμός του ΕΝΦΙΑ">
          {'Με τετραγωνικά, τιμή ζώνης, παλαιότητα και όροφο. Ο υπολογισμός γίνεται στη συσκευή. Τη συνολική εικόνα ως ποσοστό της αξίας τη δίνει η '}
          <Link href="/kathari-apodosi" className="lp-link" style={LINK_STYLE}>καθαρή απόδοση</Link>.
        </GuideCta>

        {/* Συχνές ερωτήσεις */}
        <GuideFaq title="Ό,τι ρωτούν για τον ΕΝΦΙΑ" faq={FAQ} />

        <RelatedGuides current={GUIDE} />

        {/* Αποποίηση */}
        <div className="lg-note lg-note-fine" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          {'Ο παρών οδηγός, όπως και κάθε συνδεδεμένος υπολογισμός, είναι ενδεικτικός. Ο πλήρης τύπος του ΕΝΦΙΑ περιλαμβάνει και συντελεστές πρόσοψης και επιφάνειας· επιπλέον, τα προσωρινά μέτρα αλλάζουν από χρονιά σε χρονιά. Δεν αποτελεί επίσημο εκκαθαριστικό της ΑΑΔΕ ούτε υποκαθιστά λογιστή ή φοροτεχνικό.'}
        </div>
      </GuideMain>

      <PublicFooter entry="guide" />
    </div>
  );
}

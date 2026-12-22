// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΔΕΛΤΙΟ ΓΙΑ ΤΑ ΜΕΣΑ: «ΔΙΚΑΙΟΥΜΑΙ ΤΟ ΣΠΙΤΙ ΜΟΥ ΙΙΙ;» (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Γράφει το docs/aio/pr-pitch-spiti3.md από τον κώδικα. Κάθε όριο, άρθρο και
// ημερομηνία έρχεται από το lib/loans/spitiMou3.ts με τις ίδιες συναρτήσεις που
// δείχνει ο υπολογιστής στεγαστικού· στο κείμενο δεν γράφεται ψηφίο με το χέρι
// (skill anartisi). Αν αλλάξει η ΚΥΑ ή ένα όριο, ξανατρέχει και το
// scripts/aio/pitch-spiti3.test.ts κοκκινίζει όσο το αρχείο μένει πίσω.
//
// ΧΡΗΣΗ:  npx tsx scripts/aio/pitch-spiti3.ts
// ═══════════════════════════════════════════════════════════════════════════
import { writeFileSync } from 'node:fs';
import { feWhole } from '@/lib/core/format';
import { siteUrl } from '@/lib/core/site';
import { IDENTITY } from '@/lib/legal/identity';
import { programDateLabel } from '@/lib/loans/programStatus';
import {
  SPITI_MOU_3_KYA, spitiMou3Check, spitiMou3IncomeLimit, spitiMou3Line, spitiMou3TermLines,
  type SpitiMou3Input,
} from '@/lib/loans/spitiMou3';

export const PITCH_FILE = 'docs/aio/pr-pitch-spiti3.md';

/**
 * Το παράδειγμα του δελτίου: ζευγάρι με δύο παιδιά. Είναι στοιχεία ενός
 * υποθετικού νοικοκυριού, όχι όρια· τα όρια τα δίνει η spitiMou3Check.
 */
const EXAMPLE: SpitiMou3Input = {
  household: 'married', children: 2, age: 34, partnerAge: 32, income: 38_000,
  propertyValue: 180_000, amount: 150_000, sqm: 85, builtYear: 2004, ownedHomeSqm: 0, years: 25, firstHome: true,
};

const STATE = { pass: 'Καλύπτεται', fail: 'Δεν καλύπτεται', unknown: 'Προς επιβεβαίωση' } as const;

export function pitchText(): string {
  const tool = siteUrl('/ypologismos-stegastikou-daneiou#spiti-mou-3');
  const guide = siteUrl('/odigos/spiti-mou-3-ti-allazei');
  const blank = spitiMou3Check({ household: 'married', children: 2 });
  const ex = spitiMou3Check(EXAMPLE);
  const terms = new Map(spitiMou3TermLines().map(t => [t.label, t]));
  const pick = ['Εισόδημα, ζευγάρι', 'Αξία ακινήτου', 'Ποσό δανείου', 'Χρηματοδότηση', 'Προθεσμίες']
    .map(l => terms.get(l)).filter((t): t is NonNullable<typeof t> => !!t);
  const limit2 = spitiMou3IncomeLimit('married', 2);
  const subsidy = terms.get('Επιδότηση τόκων');
  const verdict = ex.criteriaMet === true ? 'καλύπτει όλα τα κριτήρια' : ex.criteriaMet === false ? 'δεν καλύπτει όλα τα κριτήρια' : 'έχει κριτήρια προς επιβεβαίωση';

  return [
    '# Δελτίο για τα μέσα: ο έλεγχος «Δικαιούμαι το Σπίτι μου ΙΙΙ;»',
    '',
    '> Παράγεται από το `scripts/aio/pitch-spiti3.ts` με τα όρια του `lib/loans/spitiMou3.ts`.',
    '> Μην το διορθώνεις με το χέρι: άλλαξε τον κώδικα και ξανατρέξε `npx tsx scripts/aio/pitch-spiti3.ts`.',
    '',
    '## Πριν σταλεί (ιδιοκτήτης)',
    '',
    `- Η ΚΥΑ διαβάστηκε από εργαλείο στις ${programDateLabel(SPITI_MOU_3_KYA.toolReadAt)}. Άνοιξε το ΦΕΚ (${SPITI_MOU_3_KYA.url}), έλεγξε τα όρια του πίνακα πιο κάτω και γράψε τον έλεγχο στο \`checkedAt\` της εγγραφής \`spiti-mou-3\` του \`lib/legal/validity.ts\`.`,
    '- Στείλε σε έναν συντάκτη ανά μέσο, με το όνομά του, όχι σε μαζική λίστα.',
    '- Χωρίς συνημμένα: οι σύνδεσμοι αρκούν.',
    '',
    '## Θέμα',
    '',
    '«Σπίτι μου ΙΙΙ: έλεγχος των κριτηρίων της ΚΥΑ, ένα προς ένα, χωρίς εγγραφή»',
    '',
    '## Κείμενο',
    '',
    `Η ${SPITI_MOU_3_KYA.label} ορίζει ποιος μπαίνει στο «Σπίτι μου ΙΙΙ». Το ${IDENTITY.tradeName}, ελληνική εφαρμογή διαχείρισης ακινήτων, πρόσθεσε στον υπολογιστή στεγαστικού του έναν έλεγχο «Δικαιούμαι;»: ο αναγνώστης γράφει τα στοιχεία του νοικοκυριού και του ακινήτου και βλέπει κάθε κριτήριο χωριστά, με το άρθρο της ΚΥΑ δίπλα.`,
    '',
    'Ο έλεγχος είναι ανοιχτός σε όλους, χωρίς εγγραφή: ο υπολογισμός γίνεται στον περιηγητή του αναγνώστη. Τα όρια ζουν σε ένα σημείο του κώδικα και τα ίδια διαβάζουν ο οδηγός, ο υπολογιστής και η εφαρμογή.',
    '',
    '### Τα κριτήρια που ελέγχει',
    '',
    ...blank.checks.map(r => `- ${r.label} (${r.ref})`),
    '',
    '### Τα βασικά όρια της ΚΥΑ',
    '',
    ...pick.map(t => `- **${t.label}:** ${t.text} (${t.ref})`),
    '',
    '### Παράδειγμα',
    '',
    `Ζευγάρι με δύο παιδιά: το ανώτατο οικογενειακό εισόδημα είναι ${feWhole(limit2)}. Με τα στοιχεία του παραδείγματος (εισόδημα ${feWhole(EXAMPLE.income!)}, ακίνητο ${feWhole(EXAMPLE.propertyValue!)}, δάνειο ${feWhole(EXAMPLE.amount!)}) το νοικοκυριό ${verdict}:`,
    '',
    ...ex.checks.map(r => `- ${r.label}: ${STATE[r.state]} (${r.detail})`),
    ...(ex.rateSubsidy || !subsidy ? [] : ['', `Επιδότηση τόκων το νοικοκυριό του παραδείγματος δεν δικαιούται. Ο όρος της ΚΥΑ: ${subsidy.text} (${subsidy.ref})`]),
    '',
    '### Τι δεν λέει ακόμη',
    '',
    spitiMou3Line(),
    '',
    'Το επιτόκιο του μέρους της τράπεζας το δηλώνει κάθε τράπεζα και το δημοσιεύει η ΕΑΤ, οπότε δόση δεν υπολογίζεται πριν από αυτό. Ο έλεγχος δεν είναι έγκριση: την αίτηση την εξετάζει η τράπεζα.',
    '',
    '### Σύνδεσμοι',
    '',
    `- Ο έλεγχος: ${tool}`,
    `- Ο οδηγός με όλους τους όρους: ${guide}`,
    `- Η ΚΥΑ στο Εθνικό Τυπογραφείο: ${SPITI_MOU_3_KYA.url}`,
    `- Στοιχεία για τον Τύπο και λογότυπα: ${siteUrl('/typos')}`,
    '',
    '### Επικοινωνία',
    '',
    `${IDENTITY.supportEmail}`,
    '',
  ].join('\n');
}

if (process.argv[1]?.endsWith('pitch-spiti3.ts')) {
  writeFileSync(PITCH_FILE, pitchText());
  console.log(`✓ ${PITCH_FILE}`);
}

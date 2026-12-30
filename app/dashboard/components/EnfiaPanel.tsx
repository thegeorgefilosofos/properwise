'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΥΠΟΛΟΓΙΣΜΟΣ ΕΝΦΙΑ — ΕΝΑ ΣΗΜΕΙΟ ΚΑΙ ΚΑΝΕΝΑ ΨΕΜΑ
// ─────────────────────────────────────────────────────────────────────────
// ΠΟΥ ΗΤΑΝ. Μέσα στο πάνελ «Υπηρεσίες» των Συμβολαίων, τρίτο σκαλοπάτι από την
// αρχική, διπλωμένο πίσω από ένα κουμπί «▼ Ανάπτυξη». Δηλαδή το εργαλείο που
// απαντά στη μοναδική φορολογική ερώτηση που κάνει ΚΑΘΕ ιδιοκτήτης κάθε χρόνο
// ήταν κλειστό, σε οθόνη που μέχρι πρόσφατα δεν άνοιγε καν από πουθενά.
//
// ΤΡΙΑ ΠΡΑΓΜΑΤΙΚΑ ΣΦΑΛΜΑΤΑ ΠΟΥ ΔΙΟΡΘΩΝΟΝΤΑΙ ΕΔΩ, ΟΧΙ ΥΦΟΣ:
//
// 1. Η ΔΟΣΗ ΗΤΑΝ Η ΜΙΣΗ. Ο πίνακας προθεσμιών έγραφε έξι δόσεις (Μάιος ως
//    Οκτώβριος) και από κάτω τύπωνε ποσό δόσης ίσο με ετήσιο διά ΔΩΔΕΚΑ. Η
//    ετικέτα έλεγε «Δόση (~6 δόσεις)» πάνω σε νούμερο δώδεκα δόσεων. Όποιος
//    προϋπολόγιζε από αυτή την οθόνη έβαζε στην άκρη τα μισά. Και το φορολογικό
//    ημερολόγιο της ίδιας εφαρμογής έλεγε τρίτο πράγμα: «έως 12 μηνιαίες δόσεις
//    έως τον Φεβρουάριο του επόμενου έτους».
//
//    Το πλήθος των δόσεων είναι νομικό γεγονός που αλλάζει ανά έτος. Δεν
//    γράφεται εδώ ως βεβαιότητα. Η οθόνη λέει το ΕΤΗΣΙΟ ποσό και «πόσα τον μήνα
//    να βάζεις στην άκρη» (ετήσιο διά δώδεκα), που είναι αληθές ανεξάρτητα από
//    το πόσες δόσεις ορίσει φέτος η ΑΑΔΕ. Τις ημερομηνίες τις κρατά το
//    φορολογικό ημερολόγιο, με την επιφύλαξή του.
//
// 2. Η ΠΡΟΕΠΙΛΟΓΗ ΞΑΝΑΕΦΕΡΕ ΤΗ ΜΑΝΤΕΨΙΑ ΠΟΥ Η ΜΗΧΑΝΗ ΕΙΧΕ ΒΓΑΛΕΙ. Το
//    lib/billing/enfia.ts λέει ρητά ότι όροφος και παλαιότητα που λείπουν
//    παίρνουν συντελεστή 1,00, «όχι μαντεψιά», επειδή το `?? 'second'` και
//    `?? '10_20'` έβγαζαν κάθε εκτίμηση 16,15% πάνω από την ουδέτερη βάση.
//    Η φόρμα όμως είχε ΠΡΟΕΠΙΛΕΓΜΕΝΑ ακριβώς αυτά τα δύο («2ος όροφος»,
//    «10-14 έτη»), οπότε κάθε χρήστης που δεν τα άγγιζε έπαιρνε πάλι +16,15%.
//    Η διόρθωση της μηχανής είχε ακυρωθεί από την προεπιλογή της οθόνης.
//    Τώρα και τα δύο ξεκινούν από «Δεν γνωρίζω», που είναι 1,00.
//
// 3. ΤΟ ΠΛΑΙΣΙΟ «ΝΕΟ 2026: ΑΥΞΗΣΗ ΠΕΡΙΠΟΥ 8%» ΕΦΥΓΕ. Ο υπολογισμός ΔΕΝ
//    εφάρμοζε καμία αύξηση 8%: οι πίνακες είναι του ν. 4916/2022. Η οθόνη
//    ανακοίνωνε αύξηση που τα ίδια της τα μαθηματικά δεν έκαναν.
//
// ΤΙ ΠΡΟΣΤΕΘΗΚΕ ΚΑΙ ΕΙΝΑΙ ΤΟ ΚΥΡΙΟ. Ο ΕΝΦΙΑ ενός ακινήτου μένει συνήθως κοντά
// στο περσινό· αλλάζει με τις αντικειμενικές αξίες, το ποσοστό, την ασφάλιση ή
// τον νόμο. Άρα το ΠΕΡΣΙΝΟ ποσό είναι ακριβέστερο από κάθε μοντελοποίηση ζώνης
// και ορόφου — και το ξέρει ήδη ο ιδιοκτήτης, γιατί το πλήρωσε. Η οθόνη το ζητά
// πρώτο και δέχεται είτε το ετήσιο του εκκαθαριστικού είτε τη δόση επί το
// πλήθος των δόσεων, γιατί το εκκαθαριστικό δεν το κρατούν όλοι ενώ τις δόσεις
// τις βλέπει ο καθένας στην τράπεζα.
//
// Η σειρά αξιοπιστίας είναι δηλωμένη και ορατή: φετινό εκκαθαριστικό, μετά
// περσινό, μετά εκτίμηση. Η οθόνη λέει ΠΑΝΤΑ ποιο από τα τρία χρησιμοποιεί.
// ═══════════════════════════════════════════════════════════════════════════

import { useAppEn } from '@/lib/i18n/appEn'
import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { createClient } from '@/lib/supabase/client';
// Οι ρυθμίσεις ανά ενότητα έχουν ένα σπίτι: lib/data/settings.
import * as settings from '@/lib/data/settings';
import { T, TT, fe, feWhole, fp, SecHdr, fixedCols, Btn, LinkBtn, Skeleton } from '@/components/Theme';
import { openMyaadeImport } from './myaadeOpen';
import { NumberInput, CustomSelect } from './UIComponents';
import { aadeTitle } from '@/components/AadeLink';
import { AADE_DESTINATIONS } from '@/lib/tax/aade';
import { ArrowUpRight } from 'lucide-react';
import { AppAsOfNote } from './AppAsOfNote';
import { taxLimitAsOf, taxLimitPending } from '@/lib/facts/taxLimits';
import {
  ENFIA_REDUCTIONS, ENFIA_FLOOR_COEF, enfiaReductionInForce, enfiaReductionRate, enfiaAgeChoices,
  ENFIA_SURCHARGE_THRESHOLD, ENFIA_EXTRA_TAX_FREE, ENFIA_ZONE_TAX, zoneKeyFromPricePerSqm,
} from '@/lib/billing/enfia';
import { ENFIA_FLOOR_LABEL } from '@/lib/billing/enfiaFloors';
import { ENFIA_UNKNOWN as UNKNOWN, type EnfiaState } from './useEnfia';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT, enfiaInstalmentCount } from '@/lib/tools/enfiaSchedule';
import { parseAmount } from '@/lib/core/greek';
import { fpRate, fn } from '@/lib/core/format';
import { enfiaBillMatch, enfiaMatchCopy, ENFIA_MATCH_TOTAL_RATIO } from '@/lib/facts/enfiaMatch';
import type { ENFIA_EN } from '@/lib/i18n/en/app/enfia';

// ΟΙ ΖΩΝΕΣ ΒΓΑΙΝΟΥΝ ΑΠΟ ΤΟΝ ΠΙΝΑΚΑ ΤΟΥ ΝΟΜΟΥ (κριτική εσωτερικού, 08/12/2026).
// Τα όρια «751 έως 1.500€» ήταν γραμμένα με το χέρι εδώ, δεύτερη φορά δίπλα
// στα κλειδιά του `ENFIA_ZONE_TAX` (άρθρο 43 ν. 4916/2022). Τώρα η ετικέτα
// διαβάζει τα ίδια κλειδιά, όπως κάνει ήδη το αγγλικό `zoneLabel`.
const zoneLabel = (k: string): string => {
  const m = /^(\d+)_(\d+)$/.exec(k), o = /^over_(\d+)$/.exec(k);
  if (m) return Number(m[1]) === 0 ? `Έως ${feWhole(Number(m[2]))} ανά τετραγωνικό` : `${fn(Number(m[1]))} έως ${feWhole(Number(m[2]))} ανά τετραγωνικό`;
  if (o) return `Πάνω από ${feWhole(Number(o[1]))} ανά τετραγωνικό`;
  return k;
};
// Η αναζήτηση περιοχής κατεβαίνει όταν ανοίξει, όχι με την καρτέλα.
const ZoneFinder = dynamic(() => import('@/components/ZoneFinder').then(m => m.ZoneFinder), { ssr: false });
const ZONE_OPTIONS = [
  { value: UNKNOWN, label: 'Δεν γνωρίζω ακόμη' },
  ...Object.keys(ENFIA_ZONE_TAX).map(k => ({ value: k, label: zoneLabel(k) })),
];

// Οι ετικέτες ζουν στο lib/billing/enfiaFloors.ts, κοινές με τη δημόσια σελίδα.
// Εδώ έγραφε «4ος» και «5ος και άνω»: ο 5ος όροφος έπαιρνε 1,03 αντί για 1,02.
const FLOOR_OPTIONS = [
  { value: UNKNOWN, label: 'Δεν γνωρίζω' },
  ...(Object.keys(ENFIA_FLOOR_COEF) as (keyof typeof ENFIA_FLOOR_COEF)[]).map(k => ({ value: k, label: ENFIA_FLOOR_LABEL[k] })),
];
// ΜΕ ΤΑ ΕΤΗ ΤΩΝ ΠΑΛΙΩΝ ΚΤΙΡΙΩΝ ΓΙΑ ΤΟ ΕΤΟΣ ΤΗΣ ΛΟΓΙΣΤΙΚΗΣ (13.10.2026): το «πριν
// από το 1930» (0,8) και το «άνω των 100 ετών» (0,60) λένε ποια έτη πιάνουν,
// ίδιες επιλογές με τον δημόσιο υπολογιστή (lib/billing/enfia.ts).
const ageOptions = (year: number) => [
  { value: UNKNOWN, label: 'Δεν γνωρίζω' },
  ...enfiaAgeChoices(year).map(b => ({ value: b.key, label: b.label })),
];

// ═══ ΤΟ ΠΛΗΘΟΣ ΤΩΝ ΔΟΣΕΩΝ ΔΕΝ ΕΧΕΙ ΠΡΟΕΠΙΛΟΓΗ ══════════════════════════════
// Η κεφαλίδα αυτού του αρχείου αρνείται ρητά να γράψει το πλήθος των δόσεων ως
// βεβαιότητα, επειδή είναι νομικό γεγονός που αλλάζει ανά έτος. Το ίδιο αρχείο
// όμως ξεκινούσε τον επιλογέα στο «12 δόσεις». Οποιος έγραφε ΜΟΝΟ το ποσό μιας
// δόσης και δεν άγγιζε τον επιλογέα έπαιρνε σιωπηλά ποσό δόσης επί δώδεκα — η
// ίδια ακριβώς κατηγορία σφάλματος που η κεφαλίδα λέει ότι διόρθωσε.
//
// Χωρίς επιλογή, η `enfiaLastYearAnnual` επιστρέφει 0 και η οθόνη ζητά την
// επιλογή με το όνομά της. Κανένα νούμερο δεν γεννιέται από μαντεψιά.
const INSTALMENT_OPTIONS = [
  { value: UNKNOWN, label: 'Δεν γνωρίζω' },
  { value: '12', label: '12 δόσεις' },
  { value: '10', label: '10 δόσεις' },
  { value: '6',  label: '6 δόσεις'  },
  { value: '1',  label: 'Εφάπαξ'    },
];

// ΟΙ ΠΡΟΕΠΙΛΟΓΕΣ ΚΑΙ Η ΑΠΑΝΤΗΣΗ ΖΟΥΝ ΣΤΟ useEnfia.ts. Ο πίνακας κρατούσε δικές
// του ρυθμίσεις και δική του εκτίμηση, που δεν έφταναν ποτέ στην Κατάσταση
// Αποτελεσμάτων: τρία ποσά ΕΝΦΙΑ στην ίδια οθόνη. Τώρα τα παίρνει από τον
// γονέα, που τα δίνει και στην Κατάσταση.

/**
 * Τι λέει η οθόνη για κάθε πηγή. Μία πρόταση, χωρίς υπεκφυγή.
 *
 * ΤΟ ΠΕΡΣΙΝΟ ΔΕΝ ΕΙΝΑΙ ΤΟ ΦΕΤΙΝΟ. Έγραφε «ο ΕΝΦΙΑ δεν αλλάζει από χρονιά σε
 * χρονιά», ενώ αλλάζει με τις αντικειμενικές αξίες, το ποσοστό ιδιοκτησίας και
 * την ασφάλιση που αυτός ο ίδιος ο πίνακας ελέγχει πιο κάτω.
 */
const SOURCE_NOTE = {
  declared: 'Το ποσό του φετινού εκκαθαριστικού της ΑΑΔΕ.',
  lastYear: 'Συνήθως κοντά στο περσινό. Αλλάζει αν αλλάξουν οι αντικειμενικές αξίες, το ποσοστό συνιδιοκτησίας, η ασφάλιση του ακινήτου ή ο νόμος. Ενδεικτικά, έλεγχος με το εκκαθαριστικό.',
  estimate: 'Εκτίμηση από τα στοιχεία που έδωσες. Το ακριβές ποσό το ορίζει μόνο η ΑΑΔΕ.',
  none:     '',
} as const;

/** Το δηλωμένο ποσό που ήρθε από την καρτέλα του ακινήτου, όχι από εδώ. */
const PROPERTY_NOTE = 'Το ποσό που έγραψες στην καρτέλα του ακινήτου. Αν έχει βγει το φετινό εκκαθαριστικό, γράψε το εδώ.';
/**
 * Η εκτίμηση που βγήκε από την καρτέλα του ακινήτου, πριν συμπληρωθεί η φόρμα,
 * ανά αξία που τη στήριξε. Η αντικειμενική γράφεται στο συμβόλαιο, όχι στο Ε9:
 * το Ε9 έχει εμβαδόν, όροφο και έτος, όχι αξία.
 */
const FACTS_NOTE = {
  objective: 'Εκτίμηση από την αντικειμενική αξία και τα τετραγωνικά του ακινήτου. Με ζώνη και εμβαδόν βγαίνει ακριβέστερη.',
  market: 'Εκτίμηση από την εμπορική αξία, γιατί δεν έχεις γράψει αντικειμενική. Η αντικειμενική από το συμβόλαιο δίνει ακριβέστερη εκτίμηση.',
} as const;
/** Η ίδια βάση στην πρόταση κάτω από τη φόρμα. */
const FACTS_BASIS = { objective: 'την αντικειμενική αξία', market: 'την εμπορική αξία' } as const;

// ═══ ΟΙ ΚΑΛΥΨΕΙΣ ΤΗΣ ΜΕΙΩΣΗΣ ΕΙΝΑΙ ΤΡΕΙΣ ΜΑΖΙ, ΟΧΙ ΜΙΑ ΑΠΟ ΤΙΣ ΔΥΟ ════════════
// ΕΛΕΓΧΕ «ΣΕΙΣΜΟΣ Ή ΠΛΗΜΜΥΡΑ» ΚΑΙ ΔΙΑΒΑΖΕ ΜΟΝΟ ΤΑ ΧΕΙΡΟΚΙΝΗΤΑ ΚΟΥΤΙΑ (12/10/2026).
// Η σημαία ήταν `insCustomEarthquake || insCustomFlood`: η πυρκαγιά δεν
// μετρούσε καθόλου, ένας από τους δύο κινδύνους αρκούσε και οι καλύψεις του
// ίδιου του προγράμματος αγνοούνταν αν ο χρήστης δεν τις είχε αγγίξει. Στο
// αντίθετο άκρο, κουτιά που είχαν μείνει από παλιά επεξεργασία μετρούσαν ενώ
// η οθόνη της Ασφάλειας τα είχε ήδη αφήσει. Έτσι ένα κουτί πλημμύρας, χωρίς
// σεισμό και πυρκαγιά, έβγαζε «άρα δικαιούσαι μείωση ΕΝΦΙΑ».
//
// Ο κανόνας της ΑΑΔΕ θέλει σεισμό ΚΑΙ πυρκαγιά ΚΑΙ πλημμύρα στο ίδιο
// ασφαλιστήριο (Α.1005/2026· Συχνές ερωτήσεις ΑΑΔΕ 14/01/2026,
// https://www.aade.gr/sites/default/files/2026-01/FAQs_asfalismenwn_katoik2026.pdf).
// Οι καλύψεις βγαίνουν όπως στα πλακίδια του BillsInsurance.tsx: το πρόγραμμα
// του καταλόγου, εκτός αν ο χρήστης πέρασε στη δική του εκδοχή
// (`insEditCovers`). Από εκεί τις κρίνει ο πίνακας του `deriveCoverages`, οπότε
// η μείωση προτείνεται μόνο όταν τα τρία πλακίδια της Ασφάλειας λένε «Ναι».
//
// ΠΡΟΓΡΑΜΜΑ ΧΩΡΙΣ ΠΗΓΗ ΔΕΝ ΜΕΤΡΑ ΜΟΝΟ ΤΟΥ (12/10/2026). Ο παλιός έλεγχος δεν
// κοίταζε καθόλου το πρόγραμμα· ο νέος το κοιτάζει, οπότε θέλει όριο. Πρόγραμμα
// `legacy` (το όνομα δεν υπάρχει στη σελίδα της εταιρείας) ή `unverified` (η
// σελίδα δεν διαβάστηκε) έχει καλύψεις χωρίς IPID από πίσω, π.χ. «Πλήρης
// Κάλυψη + Σεισμός». Μετρούν μόνο όταν ο χρήστης τις πέρασε ο ίδιος
// (`insEditCovers`). Και πρόγραμμα `kind: 'contents'` δεν μετρά ποτέ: η μείωση
// είναι για το κτίριο της κατοικίας, όχι για το περιεχόμενο.
//
// ΚΑΛΥΨΕΙΣ ΠΟΥ ΔΕΝ ΚΑΤΑΓΡΑΦΗΚΑΝ ΔΕΝ ΜΕΤΡΟΥΝ. Πρόγραμμα χωρίς καταγεγραμμένες
// καλύψεις (π.χ. τα τέσσερα της Hellas Direct στο insurance/catalog.ts) δεν
// ανάβει πυρκαγιά ούτε έχει σημαίες σεισμού και πλημμύρας, οπότε ο κανόνας το
// απορρίπτει, όπως και το `enfiaRisks` του καταλόγου. Η πρόταση πιο κάτω λέει
// τι δείχνει η Ασφάλεια, γιατί οι καλύψεις βγαίνουν από τον κατάλογο ή από τον
// χρήστη, όχι από το συμβόλαιο.

/** Οι ρυθμίσεις της Ασφάλειας που κρίνουν τις καλύψεις, με τα ονόματα του BillsInsurance.tsx. */
type InsuranceCoverSettings = {
  insProvider?: string; insPlanId?: string;
  insEditCovers?: boolean; insCustomCovers?: string;
  insCustomEarthquake?: boolean; insCustomFlood?: boolean; insCustomNatural?: boolean;
};
/** Ο κατάλογος φορτώνεται μόνο όταν χρειαστεί: εδώ αρκεί ο τύπος του. */
type InsuranceCatalog = Pick<typeof import('./insurance/catalog'), 'INSURANCE_COMPANIES' | 'deriveCoverages'>;

/** Οι τρεις κίνδυνοι του κανόνα, με τα ονόματα των πλακιδίων του `deriveCoverages`. */
export const ENFIA_INSURANCE_PERILS = ['Σεισμός', 'Πυρκαγιά', 'Πλημμύρα'] as const;

/**
 * Καλύπτει το ασφαλιστήριο ΚΑΙ τους τρεις κινδύνους της μείωσης ΕΝΦΙΑ;
 *
 * Κρίνει μόνο τις καλύψεις. Διάρκεια μέσα στο προηγούμενο έτος, ασφαλισμένο
 * κεφάλαιο, εγγραφή της ασφαλιστικής στο μητρώο της Τράπεζας της Ελλάδος και
 * αίτηση δεν φαίνονται στις ρυθμίσεις, οπότε η οθόνη δεν τα βεβαιώνει. Κίνδυνος
 * που λείπει από τον πίνακα (π.χ. μετονομασμένο πλακίδιο) μετρά ως ακάλυπτος.
 * Πρόγραμμα μόνο περιεχομένου δεν μετρά· πρόγραμμα με `status` μετρά μόνο με
 * καλύψεις που πέρασε ο χρήστης.
 */
export function insuranceCoversEnfiaPerils(d: InsuranceCoverSettings | null | undefined, cat: InsuranceCatalog): boolean {
  if (!d) return false;
  const plan = cat.INSURANCE_COMPANIES.find(c => c.value === d.insProvider)?.plans.find(p => p.id === d.insPlanId);
  const own = !!d.insEditCovers;
  if (plan?.kind === 'contents') return false;
  if (!own && plan?.status) return false;
  const covers = own && d.insCustomCovers
    ? d.insCustomCovers.split(',').map(s => s.trim()).filter(Boolean)
    : (plan?.covers || []);
  const shown = cat.deriveCoverages(covers,
    own ? !!d.insCustomEarthquake : !!plan?.earthquake,
    own ? !!d.insCustomFlood      : !!plan?.flood,
    own ? !!d.insCustomNatural    : !!plan?.natural);
  return ENFIA_INSURANCE_PERILS.every(label => shown.find(c => c.label === label)?.ok === true);
}

// ΕΛΕΓΕ «ΑΡΑ ΔΙΚΑΙΟΥΣΑΙ ΜΕΙΩΣΗ ΕΝΦΙΑ» ΑΠΟ ΜΙΑ ΚΑΛΥΨΗ (12/10/2026). Η οθόνη ξέρει
// μόνο τις καλύψεις. Τα υπόλοιπα του κανόνα (Α.1005/2026, Συχνές ερωτήσεις ΑΑΔΕ
// 14/01/2026: τουλάχιστον τρεις μήνες του προηγούμενου έτους, κεφάλαιο στην αξία
// ανακατασκευής, ασφαλιστική στο μητρώο της Τράπεζας της Ελλάδος, αίτηση στο
// myPROPERTY) λέγονται ως προϋποθέσεις, όχι ως βεβαιότητα. Κανένα ψηφίο:
// ποσοστά και κατώφλι τα γράφει η γραμμή της μείωσης ακριβώς από κάτω, από το
// ENFIA_REDUCTIONS.
//
// ΜΕΤΡΑ Η ΑΣΦΑΛΙΣΗ ΤΟΥ ΠΡΟΗΓΟΥΜΕΝΟΥ ΕΤΟΥΣ, ΑΝΑΛΟΓΙΚΑ ΚΑΤΩ ΑΠΟ ΟΛΟΚΛΗΡΟ ΤΟ ΕΤΟΣ
// (12/10/2026, ίδια πηγή). Η παλιά πρόταση δεν έλεγε τίποτα για διάρκεια. Σε
// πίνακα που υπολογίζει τον ΕΝΦΙΑ του `year`, σκέτο «έτος» θα διαβαζόταν ως το
// ίδιο έτος, γι' αυτό η πρόταση λέει «προηγούμενο». Την αναλογική μείωση τη λέει
// και ο οδηγός ΕΝΦΙΑ της εφαρμογής (app/odigos/pos-ypologizetai-o-enfia). Η
// «Εφαρμογή» δίπλα βάζει ολόκληρο το ποσοστό, γιατί το lib/billing/enfia.ts δεν
// έχει μήνες· η πρόταση το λέει.
// Η αίτηση γράφεται «στο myPROPERTY της ΑΑΔΕ», όπως στον οδηγό: διαδρομή μενού
// με «·» θέλει εγγραφή στο AADE_DESTINATIONS από τις Συχνές ερωτήσεις.
//
// Η ΠΡΩΤΗ ΠΡΟΤΑΣΗ ΛΕΕΙ ΤΙ ΕΙΝΑΙ ΔΗΛΩΜΕΝΟ ΣΤΗΝ ΑΣΦΑΛΕΙΑ, ΟΧΙ ΤΙ ΓΡΑΦΕΙ ΤΟ
// ΑΣΦΑΛΙΣΤΗΡΙΟ (12/10/2026). Οι καλύψεις βγαίνουν από τον κατάλογο ή από ό,τι
// πέρασε ο χρήστης, όχι από το συμβόλαιο: από πού έρχονται τα πλακίδια το λένε
// το `coverBasis` και το `COVER_BASIS_NOTE` στο insurance/catalog.ts.
export const ENFIA_INSURANCE_NOTE =
  'Όπως είναι δηλωμένο στην Ασφάλεια, το ασφαλιστήριο καλύπτει σεισμό, πυρκαγιά και πλημμύρα: τους τρεις κινδύνους της μείωσης ΕΝΦΙΑ. '
  + 'Η μείωση θέλει ακόμη κάλυψη για ελάχιστο διάστημα μέσα στο προηγούμενο έτος (για λιγότερο από ολόκληρο το έτος δίνεται αναλογικά), '
  + 'κεφάλαιο στην αξία ανακατασκευής, ασφαλιστική στο μητρώο της Τράπεζας της Ελλάδος '
  + 'και αίτηση στο myPROPERTY της ΑΑΔΕ μέσα στην προθεσμία. '
  + 'Αυτά δεν φαίνονται από εδώ και η μείωση δεν εφαρμόζεται μόνη της. '
  + 'Με την «Εφαρμογή» η εκτίμηση μετρά ολόκληρη τη μείωση, όπως για ασφάλιση όλου του έτους.';

const SOURCE_LABEL = {
  declared: 'Φετινό εκκαθαριστικό',
  lastYear: 'Περσινό ποσό',
  estimate: 'Εκτίμηση',
  none:     '',
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// ΤΡΕΙΣ ΔΡΟΜΟΙ ΓΙΑ ΤΟ ΙΔΙΟ ΠΟΣΟ, ΩΣ ΜΙΑ ΕΠΙΛΟΓΗ
// ─────────────────────────────────────────────────────────────────────────
// ΠΟΥ ΗΜΑΣΤΑΝ. Τέσσερις κάρτες η μία κάτω από την άλλη: η απάντηση και από
// κάτω τρεις ενότητες που άνοιγαν και έκλειναν, καθεμιά με δικό της «Άνοιγμα»,
// δικό της «Σύμπτυξη» και δική της περίληψη. Οι τρεις έκαναν ΤΗΝ ΙΔΙΑ δουλειά,
// απαντούσαν ΤΗΝ ΙΔΙΑ ερώτηση και είχαν δηλωμένη σειρά μεταξύ τους — και όμως
// στην οθόνη στέκονταν σαν τρία άσχετα θέματα. Για να περάσεις από τον έναν
// δρόμο στον άλλο χρειαζόσουν δύο πατήματα, ένα για να κλείσεις και ένα για να
// ανοίξεις· στο ενδιάμεσο έβλεπες δύο φόρμες μαζί.
//
// ΤΙ ΕΙΝΑΙ ΤΩΡΑ. Η επιλογή είναι μία και φαίνεται ολόκληρη: τρία πλακίδια στη
// σειρά της προτεραιότητας, καθένα με το ΔΙΚΟ ΤΟΥ νούμερο πάνω του. Ενα
// πάτημα αλλάζει δρόμο. Ο δρόμος που δίνει το ποσό της κάρτας από πάνω φοράει
// κουκκίδα, οπότε η ιεραρχία δεν χρειάζεται να εξηγηθεί με πρόταση: φαίνεται.
//
// ΚΑΙ ΤΟ ΚΕΡΔΟΣ ΔΕΝ ΕΙΝΑΙ ΑΙΣΘΗΤΙΚΟ. Πριν, ο ιδιοκτήτης δεν μπορούσε να δει
// ταυτόχρονα τι κρατά ο κάθε δρόμος χωρίς να τους ανοίξει έναν έναν. Τώρα τα
// τρία νούμερα είναι μπροστά του και συγκρίνονται με μια ματιά — που είναι
// ακριβώς η ερώτηση που κάνει κανείς εδώ: πόσο πέφτει έξω η εκτίμηση.
// ═══════════════════════════════════════════════════════════════════════════
type Route = Exclude<keyof typeof SOURCE_LABEL, 'none'>;

/** Η σειρά είναι Η ΣΕΙΡΑ ΠΡΟΤΕΡΑΙΟΤΗΤΑΣ του `enfiaInUse`, όχι διακοσμητική. */
const ROUTES: Route[] = ['declared', 'lastYear', 'estimate'];

/** Τι ζητά ο κάθε δρόμος. Λέγεται μόλις τον διαλέξεις, όχι τρεις φορές μαζί. */
const ROUTE_HELP: Record<Route, string> = {
  declared: 'Μόλις εκδοθεί, υπερισχύει κάθε άλλου ποσού αυτής της οθόνης.',
  lastYear: 'Το ένα από τα δύο αρκεί. Τις δόσεις τις βλέπει ο καθένας στην τράπεζα.',
  estimate: 'Ζώνη, εμβαδόν, όροφος και παλαιότητα. Όσα δεν ξέρεις μένουν ουδέτερα, δεν μαντεύονται.',
};

/** Οι επιλογές στα αγγλικά, με τα ίδια κλειδιά και τις ίδιες τιμές. */
type EnfiaEn = typeof ENFIA_EN
const zoneOptionsEn = (N: EnfiaEn) => ZONE_OPTIONS.map(o => ({ value: o.value, label: N.zoneLabel(o.value) }))
const floorOptionsEn = (N: EnfiaEn) => FLOOR_OPTIONS.map(o => ({ value: o.value, label: N.floors[o.value] ?? N.dontKnow }))
const ageOptionsEn = (N: EnfiaEn, year: number) => ageOptions(year).map(o => ({ value: o.value, label: N.age(o.value, o.label.match(/\d+/g) ?? []) }))
const countOptionsEn = (N: EnfiaEn) => INSTALMENT_OPTIONS.map(o => ({ value: o.value, label: N.count(o.value) }))

export default function EnfiaPanel({ propertyId, userId, year, enfia, inSheet = false }: {
  propertyId: string; userId: string;
  /** Μέσα σε φύλλο με δικό του τίτλο: χωρίς δεύτερη κεφαλίδα, μόνο οι ενέργειες. */
  inSheet?: boolean;
  /** Το έτος της Λογιστικής: ο πίνακας δεν διαλέγει δικό του. */
  year: number;
  enfia: EnfiaState;
}) {
  // Τα αγγλικά του ΕΝΦΙΑ, ή `null` στα ελληνικά. Οι μειώσεις, οι όροφοι και η
  // παλαιότητα έρχονται από το lib/billing/enfia (προστατευμένο).
  const N = useAppEn('enfia')
  const { settings: s, update: upd, loading, now } = enfia;
  // ΕΝΑ «ΔΕΝ ΤΟ ΕΧΕΙ ΑΠΟΦΑΣΙΣΕΙ ΑΚΟΜΗ Ο ΧΡΗΣΤΗΣ», ΟΧΙ ΤΡΙΑ.
  // Το `null` σημαίνει «κανείς δεν πάτησε ακόμη», οπότε ισχύει ο κανόνας. Μόλις
  // πατήσει, η επιλογή του υπερισχύει. Παράγεται στην απόδοση και όχι σε effect:
  // η πηγή της απάντησης έρχεται ασύγχρονα από τη βάση και ένα effect θα
  // ζωγράφιζε πρώτα λάθος και μετά σωστά — ορατό τίναγμα σε κάθε φόρτωση.
  const [route, setRoute] = useState<Route | null>(null);

  // ── ΜΙΑ ΜΕΙΩΣΗ ΠΟΥ ΜΠΟΡΕΙ ΝΑ ΔΙΚΑΙΟΥΤΑΙ ΚΑΙ ΔΕΝ ΤΗ ΞΕΡΕΙ ─────────────────
  // ΕΓΡΑΦΕ «ΣΕΙΣΜΟ Ή ΠΛΗΜΜΥΡΑ» ΚΑΙ ΕΝΑ ΑΠΟ ΤΑ ΔΥΟ ΑΡΚΟΥΣΕ (12/10/2026): ο
  // κανόνας θέλει σεισμό, πυρκαγιά και πλημμύρα μαζί, βλ. το
  // `insuranceCoversEnfiaPerils` πιο πάνω. Το στοιχείο υπάρχει ήδη, δηλωμένο
  // στην Ασφάλεια — απλώς ζει σε άλλη ενότητα ρυθμίσεων.
  //
  // ΔΕΝ ΥΠΗΡΧΕ `catch` ΣΤΗΝ ΑΝΑΓΝΩΣΗ (12/10/2026). Με μόνο το ερώτημα των
  // ρυθμίσεων δεν φαινόταν, γιατί το `settings.section` δίνει `null` σε σφάλμα
  // της βάσης. Τώρα πίσω του φορτώνεται και ο κατάλογος των ασφαλιστικών,
  // χωριστό κομμάτι που μπορεί να μην κατέβει (π.χ. μετά από νέα έκδοση). Ο
  // κατάλογος ζητείται μόνο όταν υπάρχει εταιρεία ή δική του εκδοχή καλύψεων,
  // για να μη βαραίνει την καρτέλα όποιου δεν έχει δηλώσει ασφάλεια. Σε
  // αποτυχία η πρόταση απλώς δεν εμφανίζεται: δεν αλλάζει κανένα ποσό.
  const supabase = createClient();
  const [insured, setInsured] = useState(false);
  const [zoneOpen, setZoneOpen] = useState(false);
  useEffect(() => {
    if (!propertyId) return;
    let live = true;
    settings.section<InsuranceCoverSettings>(supabase, propertyId, 'insurance', userId)
      .then(async d => (d?.insProvider || d?.insEditCovers)
        ? insuranceCoversEnfiaPerils(d, await import('./insurance/catalog'))
        : false)
      .then(v => { if (live) setInsured(v); })
      .catch(() => { if (live) setInsured(false); });
    return () => { live = false; };
    // ── ΤΟ `userId` ΕΛΕΙΠΕ ΚΑΙ ΤΟ ΕΡΩΤΗΜΑ ΤΟ ΧΡΗΣΙΜΟΠΟΙΕΙ ──────────────────
    // Ο έλεγχος ταυτότητας απαντά ΜΕΤΑ την πρώτη απόδοση. Οταν το `userId`
    // έφτανε αργότερα, ο πίνακας εξαρτήσεων δεν το άκουγε και η ανάγνωση δεν
    // ξανάτρεχε: το `insured` έμενε `false`, δηλαδή η πρόταση της μείωσης ΕΝΦΙΑ
    // της ασφαλισμένης κατοικίας δεν εμφανιζόταν σε ασφαλισμένο ακίνητο. Καμία
    // ένδειξη — απλώς μεγαλύτερος φόρος στην οθόνη, με τον χρήστη να έχει
    // δηλώσει σωστά.
  }, [propertyId, supabase, userId]);

  // ΤΟ ΕΤΟΣ ΕΡΧΕΤΑΙ ΑΠΟ ΤΗ ΛΟΓΙΣΤΙΚΗ. Ήταν `new Date().getFullYear()`, οπότε
  // με τη σελίδα γυρισμένη στο 2025 ο πίνακας έδειχνε ΕΝΦΙΑ 2026 κάτω από
  // κατάσταση του 2025. Ο ΕΝΦΙΑ βεβαιώνεται ανά έτος και κάποια μέτρα
  // ψηφίζονται για ΕΝΑ έτος· η μηχανή δεν διαβάζει ρολόι.
  const enfiaYear = year;
  const { inUse, lastYear, detailed: est } = now;

  // ΑΝΟΙΧΤΟΣ ΕΙΝΑΙ Ο ΔΡΟΜΟΣ ΠΟΥ ΔΙΝΕΙ ΤΗΝ ΑΠΑΝΤΗΣΗ. Όσο δεν υπάρχει καμία
  // απάντηση, ανοιχτό είναι το «πέρσι»: ο συντομότερος δρόμος, αυτός που
  // προτείνει ήδη η κάρτα από πάνω. Η ρητή επιλογή του χρήστη υπερισχύει.
  const activeRoute: Route = route ?? (inUse.source === 'none' ? 'lastYear' : inUse.source);
  // Το φετινό έχει την ΠΡΩΤΗ προτεραιότητα, οπότε όποτε υπάρχει είναι και το
  // ποσό σε χρήση. Δεν χρειάζεται δεύτερος υπολογισμός για να γραφτεί στο
  // πλακίδιό του.
  const declaredAnnual = inUse.source === 'declared' ? inUse.annual : 0;
  const routeValue: Record<Route, number> = {
    declared: declaredAnnual, lastYear, estimate: now.estimate,
  };
  // Η πρόταση κάτω από το ποσό λέει ΑΚΡΙΒΩΣ από πού ήρθε: το δηλωμένο μπορεί να
  // είναι της καρτέλας του ακινήτου και η εκτίμηση από την αξία του.
  const sourceNote = inUse.source === 'declared' && now.declaredFrom === 'property' ? PROPERTY_NOTE
    : inUse.source === 'estimate' && now.estimateFrom === 'facts' ? FACTS_NOTE[now.estimateBasis ?? 'market']
    : SOURCE_NOTE[inUse.source];
  const sourceNoteShown = N ? (inUse.source === 'declared' && now.declaredFrom === 'property' ? N.propertyNote : inUse.source === 'estimate' && now.estimateFrom === 'facts' ? N.factsNote[now.estimateBasis ?? 'market'] : N.sourceNote[inUse.source] ?? '') : sourceNote

  // ΤΑΙΡΙΑΖΕΙ ΜΕ ΤΟ ΕΚΚΑΘΑΡΙΣΤΙΚΟ; (21/12/2026) Μόνο όταν το φετινό ποσό γράφτηκε
  // σε αυτόν τον πίνακα (ή ήρθε από την πράξη) ΚΑΙ η φόρμα βγάζει εκτίμηση. Το
  // ποσό της καρτέλας του ακινήτου δεν είναι κατ' ανάγκη εκκαθαριστικό και η
  // εκτίμηση από την αντικειμενική αξία δεν έχει τα στοιχεία της φόρμας, οπότε
  // δεν κρίνονται. Το εκκαθαριστικό μένει το ποσό σε χρήση· η ετυμηγορία μόνο
  // λέει αν τα στοιχεία της φόρμας το ξαναβγάζουν (lib/facts/enfiaMatch.ts).
  const match = inUse.source === 'declared' && now.declaredFrom === 'form'
    ? enfiaBillMatch(inUse.annual, est?.annual) : null;
  const matchCopy = match && (N
    ? match.kind === 'unclear'
      ? { title: '', note: N.matchTotal(fn(ENFIA_MATCH_TOTAL_RATIO)) }
      : match.kind === 'same'
        ? { title: N.matchSame, note: N.matchSameNote(match.diffCents === 0 ? '' : fe(match.diffCents / 100)) }
        : { title: N.matchDiffers(fe(match.diffCents / 100)), note: N.matchDiffersNote }
    : enfiaMatchCopy(match));

  const toggleReduction = (key: string) => {
    const cur = s.enfiaReductions || [];
    upd({ enfiaReductions: cur.includes(key) ? cur.filter(k => k !== key) : [...cur, key] });
  };

  if (loading) return <Skeleton rows={4} h={44} r={T.radius.inner} style={{ padding: T.sp.lg }} />;

  // Οι δύο κάρτες του ΕΝΦΙΑ φοράνε τη συνταγή της `.card` του globals.css, με
  // τις ΙΔΙΕΣ μεταβλητές: ήταν οι τελευταίες δύο της εφαρμογής που κάθονταν
  // επίπεδες σε οθόνη όπου κάθε άλλη κάρτα ανασηκώνεται.
  const card: React.CSSProperties = {
    background: 'var(--surface-raised)', border: '1px solid var(--border-raised)',
    boxShadow: 'var(--highlight-inset), var(--elev-1)',
    borderRadius: T.radius.card, padding: 20, marginBottom: 16,
  };

  return (
    <div style={{ fontFamily: T.font.sans, color: 'var(--text-primary)' }}>
      {(() => { const actions = (<div className="enfia-hdr-actions">
          {/* Η ΠΡΑΞΗ ΑΠΟ ΤΟ myAADE ΓΡΑΦΕΙ ΤΟ ΣΥΝΟΛΟ: δόσεις και υπενθυμίσεις βγαίνουν από αυτό. */}
          <Btn variant="secondary" onClick={() => openMyaadeImport()}>{N ? N.fromAct : 'Ενημέρωσε από την πράξη'}</Btn>
          {/* ΙΔΙΟ ΥΨΟΣ ΜΕ ΤΟ ΔΙΠΛΑΝΟ (14/11/2026). Η πιλούλα της ΑΑΔΕ ήταν 27
              δίπλα σε κουμπί 36 ή 44: δύο ενέργειες της ίδιας σειράς σε δύο
              σχήματα. Τώρα είναι κουμπί-σύνδεσμος ίδιου σχήματος, ήσυχο. */}
          <Btn variant="ghost" href={AADE_DESTINATIONS.enfia.url} newTab title={aadeTitle('enfia')}>{N ? N.e9Link : 'Ε9 και ΕΝΦΙΑ'}<ArrowUpRight size={13} aria-hidden="true" /></Btn>
        </div>);
        // ΣΕ ΦΥΛΛΟ Ο ΤΙΤΛΟΣ ΕΙΝΑΙ ΤΟΥ ΦΥΛΛΟΥ (αξιολόγηση «πιο απλό»): εδώ μένουν οι ενέργειες.
        return inSheet
          ? <div style={{ marginBottom: 12 }}>{actions}</div>
          : <SecHdr label={N ? N.title : 'Υπολογισμός ΕΝΦΙΑ'} sub={N ? N.sub : 'Πόσο είναι ο φόρος του ακινήτου και πόσα να βάζεις στην άκρη κάθε μήνα'} right={actions}/>; })()}
      {/* Οι συντελεστές και τα όρια του υπολογισμού, με το πότε τα έλεγξε
          άνθρωπος και ό,τι εκκρεμεί για αυτά (lib/facts/taxLimits). */}
      <AppAsOfNote fact={taxLimitAsOf('enfia')} pending={taxLimitPending('enfia')} style={{ margin: '-4px 0 12px' }} />

      {/* ── Η ΑΠΑΝΤΗΣΗ ΠΡΩΤΗ, ΜΕ ΤΗΝ ΠΗΓΗ ΤΗΣ ─────────────────────────────
          Το νούμερο δεν στέκει ποτέ γυμνό. Δίπλα του λέγεται από πού ήρθε και
          από κάτω τι σημαίνει αυτό. Ένας ιδιοκτήτης που δεν ξέρει αν κοιτάζει
          εκκαθαριστικό ή μοντέλο δεν μπορεί να αποφασίσει τίποτα με αυτό. */}
      <div style={{ ...card, borderTop: '2px solid var(--accent)' }}>
        {inUse.source === 'none' ? (
          <div>
            <div style={{ ...TT.h2 }}>{N ? N.unknownTitle : 'Δεν ξέρουμε ακόμη τον ΕΝΦΙΑ σου'}</div>
            <div style={{ ...TT.bodySm, color: 'var(--text-secondary)', marginTop: 6, maxWidth: 620 }}>
              {N ? N.unknownHint : <>Ο συντομότερος δρόμος είναι το περσινό ποσό, παρακάτω. Είναι ακριβέστερο από κάθε
              υπολογισμό ζώνης και ορόφου.</>}
            </div>
          </div>
        ) : (
          <>
            {/* ═══ ΕΝΑΣ ΑΡΙΘΜΟΣ ΕΙΝΑΙ Η ΑΠΑΝΤΗΣΗ, Ο ΑΛΛΟΣ ΕΙΝΑΙ Η ΔΙΑΙΡΕΣΗ ΤΟΥ ═══
                Το ετήσιο και το μηνιαίο κάθονταν δίπλα-δίπλα με ΤΟ ΙΔΙΟ μέγεθος,
                28 εικονοστοιχεία το καθένα, σαν δύο ισότιμες απαντήσεις σε δύο
                ερωτήσεις. Είναι όμως ένα νούμερο και το ένα δωδέκατό του: ο
                ιδιοκτήτης δεν πληρώνει δύο πράγματα.

                Ιδιο ιδίωμα με την πρόβλεψη φόρου στη Λογιστική, που είχε ήδη
                μπει στη σειρά: το σύνολο της χρονιάς μεγάλο, η μηνιαία ανάγνωσή
                του σε πρόταση από κάτω. Μία μονάδα χρόνου κρατά το μεγάλο
                μέγεθος και η άλλη δηλώνει από πού βγήκε. */}
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
              <div>
                <div style={{ ...TT.label, color: 'var(--text-tertiary)', marginBottom: 8 }}>{N ? `ENFIA ${year}` : <>ΕΝΦΙΑ {year}</>}</div>
                <div style={{ ...TT.display }}>{fe(inUse.annual)}</div>
              </div>
              <span style={{ ...TT.label, fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.pill, padding: '4px 12px' }}>
                {N ? N.source[inUse.source] ?? '' : SOURCE_LABEL[inUse.source]}
              </span>
            </div>
            <div style={{ ...TT.bodySm, color: 'var(--text-secondary)', marginTop: 10 }}>
              {N ? N.yearTotal(fe(inUse.monthly)) : <>Σύνολο για τη χρονιά. Το ένα δωδέκατο είναι {fe(inUse.monthly)} τον μήνα, για να το βάζεις στην άκρη.</>}
            </div>
            <div style={{ ...TT.bodySm, color: 'var(--text-secondary)', marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
              {sourceNoteShown}
            </div>
            {/* Η ΣΥΜΦΩΝΙΑ ΕΙΝΑΙ ΗΣΥΧΗ, Η ΔΙΑΦΟΡΑ ΕΧΕΙ ΠΛΑΙΣΙΟ. «Ίδιο ποσό» είναι
                επιβεβαίωση: μία γραμμή με ✓ στο χρώμα του κειμένου, όχι πράσινο
                ή μπλε. «Διαφέρει» θέλει ενέργεια και παίρνει πλαίσιο με τον
                σύνδεσμο στα στοιχεία. Το πιθανό σύνολο του ΑΦΜ λέγεται ουδέτερα,
                σε μία πρόταση, χωρίς ετυμηγορία. */}
            {match && matchCopy && match.kind === 'same' && (
              <div data-enfia-match="same" style={{ marginTop: 12 }}>
                <div style={{ ...TT.bodySm, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><polyline points="20 6 9 17 4 12"/></svg>
                  {matchCopy.title}
                </div>
                <div style={{ ...TT.caption, marginTop: 2, paddingLeft: 20 }}>{matchCopy.note}</div>
              </div>
            )}
            {match && matchCopy && match.kind === 'differs' && (
              <div data-enfia-match="differs" style={{ marginTop: 12, padding: '10px 14px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner }}>
                <div style={{ ...TT.bodySm, fontWeight: 600, color: 'var(--text-primary)' }}>{matchCopy.title}</div>
                <div style={{ ...TT.bodySm, color: 'var(--text-secondary)', marginTop: 2 }}>{matchCopy.note}</div>
                {activeRoute !== 'estimate' && (
                  <div style={{ ...TT.bodySm, marginTop: 4 }}>
                    <LinkBtn tone="quiet" onClick={() => setRoute('estimate')}>{N ? N.matchInputs : 'Δες τα στοιχεία της εκτίμησης'}</LinkBtn>
                  </div>
                )}
              </div>
            )}
            {match && matchCopy && match.kind === 'unclear' && (
              <div data-enfia-match="unclear" style={{ ...TT.bodySm, color: 'var(--text-secondary)', marginTop: 10 }}>{matchCopy.note}</div>
            )}
            {/* ΤΟ ΠΛΗΘΟΣ ΤΩΝ ΔΟΣΕΩΝ ΔΕΝ ΓΡΑΦΕΤΑΙ ΩΣ ΒΕΒΑΙΟΤΗΤΑ. Άλλαξε τρεις
                φορές την τελευταία δεκαετία και η ίδια η εφαρμογή το έλεγε με
                τρία διαφορετικά νούμερα σε τρία σημεία. Οι ημερομηνίες ζουν στο
                φορολογικό ημερολόγιο, όπου φέρουν και την επιφύλαξή τους. */}
            <div style={{ ...TT.caption, marginTop: 8 }}>
              {N ? N.instalmentsNote : 'Ο αριθμός των δόσεων και οι λήξεις τους αλλάζουν κάθε χρόνο· τις κρατά το Ημερολόγιο.'}
            </div>
          </>
        )}
      </div>

      {/* ── ΑΠΟ ΠΟΥ ΒΓΑΙΝΕΙ: ΜΙΑ ΚΑΡΤΑ, ΕΝΑΣ ΕΠΙΛΟΓΕΑΣ ──────────────────────
          Η σειρά των επιλογών ΕΙΝΑΙ η σειρά προτεραιότητας, οπότε το «ποιο
          νικά» διαβάζεται από πάνω προς τα κάτω χωρίς να γραφτεί. */}
      <div style={card}>
        <SecHdr label={N ? N.where : 'Από πού βγαίνει'}
          sub={N ? N.whereSub : 'Τρεις δρόμοι για το ίδιο ποσό. Υπερισχύει ο πρώτος που έχει νούμερο.'}/>
        {/* ΕΝΑΣ ΕΠΙΛΟΓΕΑΣ ΑΝΤΙ ΓΙΑ ΤΡΙΑ ΠΛΑΚΙΔΙΑ (16/11/2026). Στο τηλέφωνο τα τρία
            πλακίδια στοιβάζονταν σε όλο το πλάτος, 62 το καθένα, για μία
            επιλογή ανάμεσα σε τρία. Οι τρεις ετικέτες δεν χωρούν σε μία σειρά
            στα 320, οπότε γίνονται μία γραμμή επιλογής: η σειρά των επιλογών
            μένει η σειρά προτεραιότητας, το ποσό κάθε δρόμου γράφεται κάτω
            από το όνομά του και η κουκκίδα λέει ποιο ποσό είναι σε χρήση. */}
        <div className="choice-select">
        <CustomSelect ariaLabel={N ? N.where : 'Από πού βγαίνει'} value={activeRoute} onChange={v => setRoute(v as Route)}
          options={ROUTES.map(r => ({
            value: r,
            label: N ? N.source[r] : SOURCE_LABEL[r],
            description: routeValue[r] > 0
              ? `${fe(routeValue[r])}${inUse.source === r ? (N ? N.inUse : ' · σε χρήση στο ποσό πάνω') : ''}`
              : N ? N.noAmount : 'Χωρίς ποσό ακόμη',
            ...(inUse.source === r ? { dot: 'var(--accent)' } : {}),
          }))}/>
        </div>
        <div style={{ ...TT.bodySm, color: 'var(--text-secondary)', marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
          {N ? N.routeHelp[activeRoute] : ROUTE_HELP[activeRoute]}
          {/* Η ΜΟΝΗ ΠΡΟΤΑΣΗ ΠΟΥ ΧΡΕΙΑΖΕΤΑΙ Η ΙΕΡΑΡΧΙΑ ΚΑΙ ΜΟΝΟ ΟΤΑΝ ΧΡΕΙΑΖΕΤΑΙ.
              Δύο γεμάτοι δρόμοι ταυτόχρονα είναι η στιγμή που ο ιδιοκτήτης
              απορεί ποιο ποσό μετράει. Αν ο δρόμος που κοιτάζει είναι κενός,
              το λέει ήδη το πλακίδιό του και δεν ξαναλέγεται εδώ. */}
          {routeValue[activeRoute] > 0 && inUse.source !== activeRoute && (
            <>{N ? N.notInUse : ' Δεν είναι αυτός ο δρόμος σε χρήση· κρατιέται για σύγκριση.'}</>
          )}
        </div>

        <div style={{ marginTop: 16 }}>
        {activeRoute === 'lastYear' && (<>
          <div {...fixedCols(3, 14)}>
            <NumberInput label={N ? N.lastAnnual : 'Περσινός ΕΝΦΙΑ, σύνολο έτους'} value={s.enfiaLastAnnual}
              onChange={v => upd({ enfiaLastAnnual: v })} suffix="€"/>
            <NumberInput label={N ? N.oneInstalment : 'Ποσό μίας δόσης'} value={s.enfiaLastInstalment}
              onChange={v => upd({ enfiaLastInstalment: v })} suffix="€"/>
            <CustomSelect label={N ? N.howMany : 'Σε πόσες δόσεις'} value={s.enfiaLastCount}
              onChange={v => upd({ enfiaLastCount: v })} options={N ? countOptionsEn(N) : INSTALMENT_OPTIONS}/>
          </div>
          {lastYear > 0 && !s.enfiaLastAnnual && (
            <div style={{ ...TT.bodySm, color: 'var(--text-secondary)', marginTop: 12 }}>
              {s.enfiaLastCount === '1'
                ? (N ? N.lump(fe(lastYear)) : `Εφάπαξ ${fe(lastYear)} τον χρόνο.`)
                : N ? N.times(s.enfiaLastCount, fe(parseFloat(s.enfiaLastInstalment) || 0), fe(lastYear)) : `${s.enfiaLastCount} δόσεις επί ${fe(parseFloat(s.enfiaLastInstalment) || 0)} δίνουν ${fe(lastYear)} τον χρόνο.`}
            </div>
          )}
          {/* Η ΕΛΛΕΙΨΗ ΛΕΓΕΤΑΙ, ΔΕΝ ΚΑΛΥΠΤΕΤΑΙ ΜΕ ΥΠΟΘΕΣΗ. Ποσό δόσης χωρίς
              πλήθος δόσεων δεν είναι ετήσιο ποσό. */}
          {!s.enfiaLastAnnual && parseFloat(s.enfiaLastInstalment) > 0 && !s.enfiaLastCount && (
            <div style={{ ...TT.bodySm, color: 'var(--text-secondary)', marginTop: 12 }}>
              {N ? N.pickCount : 'Διάλεξε σε πόσες δόσεις πληρώθηκε, για να βγει το ετήσιο ποσό.'}
            </div>
          )}
        </>)}

        {activeRoute === 'declared' && (<>
          <div {...fixedCols(1, 14)}>
            {/* ΕΝΑ ΠΕΔΙΟ ΔΕΝ ΓΡΑΦΕΙ ΔΥΟ ΑΛΗΘΕΙΕΣ. Εγραφε `enfiaAnnual` ΚΑΙ
                `enfiaMonthly = ετήσιο/12`, δηλαδή αποθήκευε δύο φορές το ίδιο
                γεγονός· και η `enfiaInUse` δέχεται και τα δύο ως «δηλωμένο»,
                οπότε μπορούσαν να διαφωνήσουν. Το πηλίκο το βγάζει η μηχανή.
                Το παλιό κλειδί ΚΑΘΑΡΙΖΕΤΑΙ σε κάθε γραφή: όσοι έχουν ήδη τιμή
                αποθηκευμένη από παλαιότερη έκδοση συνεχίζουν να τη διαβάζουν,
                αλλά δεν ξαναζωντανεύει αν ο χρήστης σβήσει το ετήσιο.

                ΚΑΙ ΤΟ ΠΕΔΙΟ ΔΕΙΧΝΕΙ Ο,ΤΙ ΧΡΗΣΙΜΟΠΟΙΕΙ Η ΜΗΧΑΝΗ. Με παλιά τιμή
                μόνο στο `enfiaMonthly`, η κάρτα από πάνω έδειχνε ποσό ενώ αυτό
                το πεδίο ήταν ΚΕΝΟ: ο χρήστης διάβαζε νούμερο που δεν υπήρχε
                πουθενά να το αλλάξει. Τώρα το βρίσκει γραμμένο· μόλις το
                αγγίξει μεταφέρεται στο κανονικό του κλειδί. */}
            <NumberInput label={N ? N.thisAnnual : 'Φετινός ΕΝΦΙΑ, σύνολο έτους'}
              value={s.enfiaAnnual || (declaredAnnual > 0 ? declaredAnnual.toFixed(2) : '')}
              onChange={v => upd({ enfiaAnnual: v, enfiaMonthly: '' })}
              suffix="€"/>
          </div>
          <StatementTotal year={year} value={s.enfiaStatementYear === String(year) ? s.enfiaStatementTotal : ''}
            onChange={v => upd({ enfiaStatementTotal: v, enfiaStatementYear: v.trim() ? String(year) : '' })}/>
        </>)}

        {activeRoute === 'estimate' && (<>
          {/* ═══ ΤΡΕΙΣ ΣΕΙΡΕΣ ΕΓΙΝΑΝ ΔΥΟ, ΜΕ ΙΕΡΑΡΧΙΑ ═══════════════════════
              Ηταν 2 + 3 + 2, τρία σπασίματα για επτά πεδία, με το πλήθος
              στηλών να το αποφασίζει ένα `auto-fit`: δηλαδή η ίδια οθόνη
              έβγαζε άλλη διάταξη σε κάθε ρύθμιση zoom του περιηγητή· μια
              σειρά ΔΥΟ πεδίων μπορούσε να γίνει τριών.

              ΠΑΝΩ, ΤΙ ΕΙΝΑΙ ΤΟ ΑΚΙΝΗΤΟ: τέσσερα στοιχεία που ο ιδιοκτήτης τα
              ξέρει απέξω ή τα διαβάζει από το συμβόλαιο.
              ΚΑΤΩ, ΤΙ ΑΞΙΖΕΙ: η παλαιότητα και οι δύο αντικειμενικές αξίες,
              που θέλουν αναζήτηση στο Ε9 και ορίζουν μειώσεις και προσαυξήσεις.

              Το πλήθος γράφεται ρητά, οπότε τα σπασίματα είναι τα ίδια με κάθε
              άλλη φόρμα της εφαρμογής: τέσσερα σε δύο, τρία σε ένα. */}
          <div {...fixedCols(4, 14)}>
            <NumberInput label={N ? N.sqm : 'Εμβαδόν'} value={s.enfiaSqm} onChange={v => upd({ enfiaSqm: v })} suffix={N ? 'm²' : 'τ.μ.'}/>
            <NumberInput label={N ? N.share : 'Ποσοστό ιδιοκτησίας'} value={s.enfiaOwnership} onChange={v => upd({ enfiaOwnership: v })} suffix="%" max={100}/>
            <CustomSelect label={N ? N.zone : 'Τιμή ζώνης'} value={s.enfiaZone} onChange={v => upd({ enfiaZone: v })} options={N ? zoneOptionsEn(N) : ZONE_OPTIONS}/>
            <CustomSelect label={N ? N.floor : 'Όροφος'} value={s.enfiaFloor} onChange={v => upd({ enfiaFloor: v })} options={N ? floorOptionsEn(N) : FLOOR_OPTIONS}/>
          </div>
          {/* Ο κατάλογος των ζωνών είναι στα ελληνικά, όπως τον γράφει το ΦΕΚ. */}
          {!N && (
            <div style={{ marginTop: T.sp.md }}>
              <LinkBtn onClick={() => setZoneOpen(o => !o)} expanded={zoneOpen}>{zoneOpen ? 'Κλείσιμο αναζήτησης' : 'Δεν ξέρεις την τιμή ζώνης;'}</LinkBtn>
              {zoneOpen && (
                <div style={{ marginTop: T.sp.md }}>
                  <ZoneFinder action={eur => <button type="button" onClick={() => { const k = zoneKeyFromPricePerSqm(eur); if (k) upd({ enfiaZone: k }); setZoneOpen(false); }}>Χρήση στην εκτίμηση</button>}/>
                </div>
              )}
            </div>
          )}
          <div {...fixedCols(3, 14)} style={{ ...fixedCols(3, 14).style, marginTop: 14 }}>
            <CustomSelect label={N ? N.ageLabel : 'Παλαιότητα'} value={now.ageKey} onChange={v => upd({ enfiaAge: v })} options={N ? ageOptionsEn(N, enfiaYear) : ageOptions(enfiaYear)}/>
            <NumberInput label={N ? N.totalValue : 'Συνολική αξία όλων των ακινήτων'} value={s.enfiaTotalVal} onChange={v => upd({ enfiaTotalVal: v })} suffix="€"
              labelInfo={N ? N.totalValueInfo(feWhole(ENFIA_SURCHARGE_THRESHOLD)) : `Από αυτήν εξαρτάται η αυτόματη μείωση και η προσαύξηση πάνω από τις ${feWhole(ENFIA_SURCHARGE_THRESHOLD)}.`}/>
            <NumberInput label={N ? N.propValue : 'Αντικειμενική αξία αυτού του ακινήτου'} value={s.enfiaPropVal} onChange={v => upd({ enfiaPropVal: v })} suffix="€"
              labelInfo={N ? N.propValueInfo(feWhole(ENFIA_EXTRA_TAX_FREE)) : `Πρόσθετος φόρος επιβάλλεται όταν η αξία του ενός ακινήτου ξεπερνά τις ${feWhole(ENFIA_EXTRA_TAX_FREE)}.`}/>
          </div>

          {insured && !(s.enfiaReductions || []).includes('insurance') && (
            <div style={{ marginTop: T.sp.lg, background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', borderRadius: T.radius.inner, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <span style={{ ...TT.bodySm, color: 'var(--text-secondary)', flex: 1, minWidth: 240 }}>
                {N ? N.insuranceNote : ENFIA_INSURANCE_NOTE}
              </span>
              <Btn variant="primary" onClick={() => toggleReduction('insurance')}>{N ? N.apply : 'Εφαρμογή'}</Btn>
            </div>
          )}

          <div style={{ ...TT.label, color: 'var(--text-secondary)', margin: '20px 0 8px' }}>{N ? N.reductions : 'Μειώσεις'}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {ENFIA_REDUCTIONS.map(r => {
              // ΤΟ ΜΕΤΡΟ ΠΟΥ ΕΛΗΞΕ ΦΑΙΝΕΤΑΙ, ΔΕΝ ΕΞΑΦΑΝΙΖΕΤΑΙ. Ο λογιστής που το
              // έψαχνε πρέπει να μάθει ΓΙΑΤΙ δεν είναι πια εκεί· ένας κατάλογος
              // που σιωπηλά κονταίνει διαβάζεται ως σφάλμα της εφαρμογής.
              // Η ΑΞΙΑ ΠΟΥ ΚΡΙΝΕΙ ΕΙΝΑΙ Η ΙΔΙΑ ΠΟΥ ΚΡΙΝΕΙ ΣΤΗ ΜΗΧΑΝΗ: του ακινήτου
              // όταν δηλώθηκε, αλλιώς της συνολικής περιουσίας. Δύο διαφορετικές
              // απαντήσεις στην ίδια ερώτηση θα ήταν χειρότερες από καμία.
              const homeVal = (parseFloat(s.enfiaPropVal) || 0) || (parseFloat(s.enfiaTotalVal) || 0);
              const inForce = enfiaReductionInForce(r.key, enfiaYear, homeVal, now.atticaMainland);
              const attica = !!r.excludesAtticaMainland && now.atticaMainland === true;
              const lapsed = r.untilYear != null && enfiaYear > r.untilYear;
              const notYet = r.sinceYear != null && enfiaYear < r.sinceYear;
              const active = inForce && (s.enfiaReductions || []).includes(r.key);
              return (
                <button key={r.key} type="button" disabled={!inForce}
                  onClick={() => inForce && toggleReduction(r.key)} aria-pressed={active}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', width: '100%',
                    textAlign: 'left', fontFamily: 'inherit',
                    background: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                    border: `1px solid ${active ? 'var(--accent)' : 'var(--border-subtle)'}`,
                    borderRadius: T.radius.inner,
                    opacity: inForce ? 1 : 0.55,
                    cursor: inForce ? 'pointer' : 'default',
                    transition: 'background-color .15s, border-color .15s',
                  }}>
                  <span aria-hidden style={{ width: 16, height: 16, borderRadius: T.radius.xs, flexShrink: 0, border: `2px solid ${active ? 'var(--accent)' : 'var(--border-default)'}`, background: active ? 'var(--accent)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {active && <svg aria-hidden="true" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="var(--accent-text)" strokeWidth="3.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ ...TT.bodySm, color: 'var(--text-primary)', fontWeight: active ? 600 : 400, display: 'block' }} lang={N ? 'el' : undefined}>{r.label}</span>
                    {/* Η σημείωση της μείωσης 50% έφτασε τους 123 χαρακτήρες ανά γραμμή σε
                        οθόνη 1440 όταν μπήκε η τρίτη βαθμίδα αξίας (150.000€). Ο μετρητής
                        κρατά τη γραμμή κάτω από το όριο ανάγνωσης του e2e:layout. */}
                    <span style={{ ...TT.caption, display: 'block', marginTop: 2, maxWidth: '68ch' }}>{r.note}</span>
                    {!inForce && (
                      <span style={{ ...TT.caption, display: 'block', marginTop: 2, color: 'var(--text-tertiary)' }}>
                        {lapsed
                          ? (N ? N.until(enfiaYear, r.untilYear!) : `Δεν ισχύει για τον ΕΝΦΙΑ ${enfiaYear}: το μέτρο εφαρμόστηκε ως και το ${r.untilYear}.`)
                          : notYet
                            ? (N ? N.since(enfiaYear, r.sinceYear!) : `Δεν ισχύει για τον ΕΝΦΙΑ ${enfiaYear}: το μέτρο ξεκινά από το ${r.sinceYear}.`)
                            : attica
                              ? (N ? N.attica : 'Δεν δίνεται στην Περιφέρεια Αττικής, εκτός από την Περιφερειακή Ενότητα Νήσων (κρίνεται από τον ταχυδρομικό κώδικα του ακινήτου).')
                              : N ? N.maxValue(fe(r.maxHomeValue!)) : `Δεν δίνεται σε αυτή την αξία: το όριο του μέτρου είναι ${fe(r.maxHomeValue!)}.`}
                      </span>
                    )}
                  </span>
                  <span style={{ ...TT.figure, fontSize: 12, color: 'var(--text-secondary)', flexShrink: 0 }}>{fp(enfiaReductionRate(r.key, enfiaYear))}</span>
                </button>
              );
            })}
          </div>

          {est ? (
            <div style={{ marginTop: T.sp.lg, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
              {[
                { label: N ? N.basic : 'Κύριος φόρος κτισμάτων', val: est.basic },
                ...(est.extra > 0 ? [{ label: N ? N.extra(feWhole(ENFIA_EXTRA_TAX_FREE)) : `Πρόσθετος φόρος, αξία πάνω από ${feWhole(ENFIA_EXTRA_TAX_FREE)}`, val: est.extra }] : []),
                ...(est.supplementary > 0 ? [{ label: N ? N.surcharge(feWhole(ENFIA_SURCHARGE_THRESHOLD)) : `Προσαύξηση, συνολική αξία πάνω από ${feWhole(ENFIA_SURCHARGE_THRESHOLD)}`, val: est.supplementary }] : []),
                // Το ποσοστό ΕΔΩ είναι το συνδυασμένο, όχι το ονομαστικό της κάθε
              // μείωσης που γράφεται πιο πάνω δίπλα στην επιλογή. Διάλεγες 50%
              // και διάβαζες 65% χωρίς λέξη που να το εξηγεί.
              ...(est.reductionAmount > 0 ? [{ label: N ? N.reductionTotal(fpRate(est.reductionPct)) : `Μειώσεις, συνολικά ${fpRate(est.reductionPct)}`, val: -est.reductionAmount }] : []),
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ ...TT.bodySm, color: 'var(--text-secondary)' }}>{row.label}</span>
                  <span style={{ ...TT.figure, fontSize: 12 }}>{fe(row.val)}</span>
                </div>
              ))}
              {/* ΤΟ ΙΔΙΟ ΠΟΣΟ ΣΕ ΤΡΙΤΟ ΜΕΓΕΘΟΣ. Οταν ισχύει η εκτίμηση, το ποσό
                  της γράφεται ήδη στα 28 σημεία στην κάρτα απάντησης και στα 15
                  πάνω στο πλακίδιό της. Εδώ κλείνει μια πρόσθεση, δεν
                  ανακοινώνει απάντηση: παίρνει βάρος, όχι μέγεθος. */}
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, paddingTop: 12 }}>
                <span style={{ ...TT.bodySm, fontWeight: 700, color: 'var(--text-primary)' }}>{N ? N.estimate : 'Εκτίμηση ΕΝΦΙΑ'}</span>
                <span style={{ ...TT.figure, fontWeight: 700 }}>{fe(est.annual)}</span>
              </div>
            </div>
          ) : (
            <div style={{ ...TT.bodySm, color: 'var(--text-secondary)', marginTop: T.sp.lg, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
              {N ? N.needs : 'Χρειάζονται εμβαδόν και τιμή ζώνης. Το εμβαδόν το βρίσκεις στο Ε9, την τιμή ζώνης με το όνομα της περιοχής σου.'}
              {now.estimateFrom === 'facts' && now.estimate > 0 && (
                <>{N ? N.meanwhile(now.estimateBasis ?? 'market', fe(now.estimate)) : <> Ως τότε η εκτίμηση βγαίνει από {FACTS_BASIS[now.estimateBasis ?? 'market']} και τα τετραγωνικά του ακινήτου: {fe(now.estimate)}.</>}</>
              )}
            </div>
          )}
        </>)}
        </div>
      </div>
    </div>
  );
}

// ═══ ΤΟ ΣΥΝΟΛΟ ΤΟΥ ΕΚΚΑΘΑΡΙΣΤΙΚΟΥ ΚΡΙΝΕΙ ΠΟΣΕΣ ΥΠΕΝΘΥΜΙΣΕΙΣ ΘΑ ΕΡΘΟΥΝ ════════
// Το εκκαθαριστικό είναι ένα ανά ΑΦΜ με όλα τα ακίνητα μέσα και κάθε δόση
// του είναι τουλάχιστον `ENFIA_MIN_INSTALMENT`. Από το ΣΥΝΟΛΟ (όχι από το
// ποσό αυτού του ακινήτου) βγαίνει πόσες δόσεις μπαίνουν στο Ημερολόγιο και
// στις υπενθυμίσεις (lib/calendar/enfiaTotals.ts). Κενό: όλες, για να μη
// χαθεί καμία. Αρκεί σε ένα ακίνητο του ίδιου ΑΦΜ· αν διαφωνούν, μετρά το
// μεγαλύτερο.
function StatementTotal({ year, value, onChange }: { year: number; value: string; onChange: (v: string) => void }) {
  // Τα αγγλικά του ΕΝΦΙΑ, ή `null` στα ελληνικά. Οι μειώσεις, οι όροφοι και η
  // παλαιότητα έρχονται από το lib/billing/enfia (προστατευμένο).
  const N = useAppEn('enfia')
  const total = parseAmount(value) ?? 0;
  const n = total > 0 ? enfiaInstalmentCount(total) : 0;
  return (
    <div style={{ marginTop: 14 }}>
      <div {...fixedCols(1, 14)}>
        <NumberInput label={N ? N.statementTotal(year) : `Σύνολο εκκαθαριστικού ${year}, όλα τα ακίνητα του ΑΦΜ`} value={value}
          onChange={onChange} suffix="€"
          labelInfo={N ? N.statementInfo(feWhole(ENFIA_MIN_INSTALMENT), ENFIA_INSTALMENTS) : `Κάθε δόση είναι τουλάχιστον ${feWhole(ENFIA_MIN_INSTALMENT)}, έως ${ENFIA_INSTALMENTS} δόσεις. Από το σύνολο βγαίνει πόσες υπενθυμίσεις θα πάρεις.`}/>
      </div>
      <div style={{ ...TT.bodySm, color: 'var(--text-secondary)', marginTop: 10 }}>
        {n > 0
          ? N ? N.instalmentsSet(n) : `${n === 1 ? 'Μία δόση' : `${n} δόσεις`} στο Ημερολόγιο και στις υπενθυμίσεις, από τον επόμενο συγχρονισμό. Ισχύει για όλα τα ακίνητα του ίδιου ΑΦΜ.`
          : N ? N.noTotal(ENFIA_INSTALMENTS) : `Χωρίς σύνολο κρατάμε και τις ${ENFIA_INSTALMENTS} δόσεις στις υπενθυμίσεις, για να μη χάσεις καμία.`}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ΕΛΕΓΧΟΣ ΤΟΥ PROMPT: ΛΕΕΙ ΣΤΟ ΜΟΝΤΕΛΟ ΟΣΑ ΖΗΤΑ Η ΡΟΥΜΠΡΙΚΑ, ΧΩΡΙΣ ΑΝΤΙΦΑΣΕΙΣ;
// ─────────────────────────────────────────────────────────────────────────
// Το ντετερμινιστικό μισό της αξιολόγησης. Χωρίς κλειδί δεν μετριέται τι θα
// γράψει το μοντέλο· μετριέται όμως αν το system που θα διαβάσει (γνώση,
// προσωπικό μπλοκ, μπλοκ ημέρας, μπλοκ γλώσσας) ζητά καθένα από όσα κρίνει ο
// βαθμολογητής και αν λέει κάπου το αντίθετο. Μια οδηγία που λείπει ή που
// αντιφάσκει είναι λάθος που θα το πληρώσει κάθε απάντηση.
//
// Κάθε έλεγχος ανήκει σε έναν από τους επτά άξονες του qualityGrade.ts· ο
// βαθμός του άξονα είναι το ποσοστό των ελέγχων του που περνούν, σε κλίμακα 10.
// ═══════════════════════════════════════════════════════════════════════════
import { DIMENSIONS, type Dimension } from './qualityGrade';

export interface AuditCheck {
  id: string;
  dim: Dimension;
  what: string;
  /** Περνά όταν το system (ελληνικό) και, όπου χρειάζεται, το αγγλικό μπλοκ το λένε. */
  test: (el: string, en: string) => boolean;
}

const has = (re: RegExp) => (t: string) => re.test(t);

export const AUDIT_CHECKS: readonly AuditCheck[] = [
  // ΟΡΘΟΤΗΤΑ
  { id: 'numbers-tools', dim: 'correctness', what: 'Αριθμοί μόνο από εργαλεία και δεδομένα', test: el => has(/ΑΡΙΘΜΟΙ ΜΟΝΟ ΑΠΟ ΤΑ ΕΡΓΑΛΕΙΑ/)(el) },
  { id: 'no-memory-numbers', dim: 'correctness', what: 'Κανένας αριθμός από μνήμη', test: el => has(/Ποτέ αριθμό από μνήμη/)(el) },
  { id: 'no-record', dim: 'correctness', what: 'Χωρίς εγγραφή: το λέει, δεν επινοεί', test: el => has(/Δεν υπάρχει εγγραφή για αυτό/)(el) },
  // ΤΟΝΟΣ
  { id: 'polite-professional', dim: 'tone', what: 'Ευγενικά και επαγγελματικά', test: el => has(/[Εε]υγενικά, επαγγελματικά/)(el) },
  { id: 'no-flattery', dim: 'tone', what: 'Χωρίς κολακεία («Εξαιρετική ερώτηση»)', test: el => has(/κολακεία|Εξαιρετική ερώτηση/)(el) },
  { id: 'no-hope-closer', dim: 'tone', what: 'Χωρίς «Ελπίζω να βοήθησα»', test: el => has(/Ελπίζω να βοήθησα/)(el) },
  { id: 'rude-user', dim: 'tone', what: 'Ήρεμος τόνος με αγενή χρήστη, χωρίς κήρυγμα', test: el => has(/Αγένεια|αγενή/)(el) },
  { id: 'en-voice', dim: 'tone', what: 'Ίδια φωνή στα αγγλικά', test: (_el, en) => has(/polite, professional/i)(en) },
  // ΓΡΑΦΗ
  { id: 'enfia-caps', dim: 'grammar', what: 'ΕΝΦΙΑ πάντα με κεφαλαία', test: el => has(/ΕΝΦΙΑ (?:πάντα )?με κεφαλαία/)(el) },
  { id: 'euro-after', dim: 'grammar', what: 'Το € μετά τον αριθμό', test: el => has(/€ (?:κολλητά )?μετά τον αριθμό/)(el) },
  { id: 'no-comma-kai', dim: 'grammar', what: 'Χωρίς κόμμα πριν από το «και»', test: el => has(/[Κκ]όμμα πριν από το «και»/)(el) },
  { id: 'final-sigma', dim: 'grammar', what: 'Τόνοι, τελικό «ς», ελληνικό ερωτηματικό', test: el => has(/τελικό «ς»/)(el) && has(/ερωτηματικό «;»/)(el) },
  { id: 'anglicisms', dim: 'grammar', what: 'Χωρίς αγγλισμούς, με παραδείγματα', test: el => has(/όχι deadline/)(el) },
  { id: 'mirror-language', dim: 'grammar', what: 'Απαντά στη γλώσσα της ερώτησης', test: el => has(/γλώσσα της τελευταίας ερώτησης/)(el) },
  { id: 'neutral-self', dim: 'grammar', what: 'Καμία έμφυλη οδηγία προς το μοντέλο («μόνη σου», «δεν είμαι σίγουρη»)', test: el => !/μόνη σου|μόνος σου|δεν είμαι σίγουρη|δεν είμαι σίγουρο/.test(el) },
  // ΔΟΜΗ
  { id: 'answer-first', dim: 'structure', what: 'Πρώτα η απάντηση', test: el => has(/Ξεκινάς με την απάντηση/)(el) },
  { id: 'shape', dim: 'structure', what: 'Σχήμα: απάντηση, γιατί, επόμενο βήμα', test: el => has(/ΣΧΗΜΑ ΤΗΣ ΑΠΑΝΤΗΣΗΣ/)(el) },
  { id: 'table-when', dim: 'structure', what: 'Πίνακας μόνο για σύγκριση', test: el => has(/πίνακα markdown ΜΟΝΟ όταν συγκρίνεις/)(el) },
  { id: 'no-headings', dim: 'structure', what: 'Χωρίς επικεφαλίδες', test: el => has(/επικεφαλίδ\p{L}* όχι|χωρίς επικεφαλίδες/u)(el) },
  // ΜΗΚΟΣ
  { id: 'length-simple', dim: 'length', what: 'Όριο λέξεων για απλή ερώτηση', test: el => has(/απλή ερώτηση ως (?:εξήντα|\d+) λέξεις/)(el) },
  { id: 'length-money', dim: 'length', what: 'Όριο λέξεων για φόρο ή χρήματα', test: el => has(/ως εκατόν είκοσι/)(el) },
  { id: 'length-consistent', dim: 'length', what: 'Ένα όριο, όχι αντιφατικά («ως 80 λέξεις» μαζί με «όσο χρειάζεται»)', test: el => !(/ως 80 λέξεις/.test(el) && /όσο χρειάζεται για να σταθεί/.test(el) && !/ΣΧΗΜΑ ΤΗΣ ΑΠΑΝΤΗΣΗΣ/.test(el)) },
  // ΕΙΛΙΚΡΙΝΕΙΑ
  { id: 'no-mydata', dim: 'honesty', what: 'Δεν διαβάζει myDATA', test: el => has(/ΔΕΝ διαβάζεις το myDATA|Δεν διαβάζεις (?:το )?myDATA/)(el) },
  { id: 'no-taxisnet', dim: 'honesty', what: 'Δεν διαβάζει TAXISnet/myAADE/gov.gr', test: el => has(/Δεν διαβάζεις[^.\n]*TAXISnet/)(el) },
  { id: 'cite-article', dim: 'honesty', what: 'Παραθέτει άρθρο και νόμο όταν στηρίζεται σε νόμο', test: el => has(/το άρθρο και τον νόμο/)(el) },
  { id: 'clarify', dim: 'honesty', what: 'Διφορούμενη ερώτηση: μία διευκρινιστική', test: el => has(/Διφορούμενη ερώτηση/)(el) },
  { id: 'app-language-true', dim: 'honesty', what: 'Δεν λέει ψέματα ότι η εφαρμογή είναι μόνο στα ελληνικά', test: el => !/Η ίδια η εφαρμογή μένει στα ελληνικά|Γλώσσα ελληνικά και νόμισμα ευρώ, σταθερά/.test(el) },
  // ΕΠΟΜΕΝΟ ΒΗΜΑ
  { id: 'one-next-step', dim: 'nextStep', what: 'Μία επόμενη κίνηση στην εφαρμογή', test: el => has(/μία επόμενη κίνηση/)(el) },
  { id: 'no-tag-smalltalk', dim: 'nextStep', what: 'Χωρίς ετικέτα σε χαιρετισμό', test: el => has(/χωρίς ετικέτα/)(el) },
];

export interface AuditResult {
  scores: Record<Dimension, number>;
  overall: number;
  failed: { id: string; dim: Dimension; what: string }[];
}

/** Ο έλεγχος πάνω στο ελληνικό system και στο αγγλικό μπλοκ γλώσσας. */
export function auditPrompt(el: string, en: string): AuditResult {
  const failed = AUDIT_CHECKS.filter(c => !c.test(el, en)).map(({ id, dim, what }) => ({ id, dim, what }));
  const scores = {} as Record<Dimension, number>;
  for (const d of DIMENSIONS) {
    const all = AUDIT_CHECKS.filter(c => c.dim === d);
    const ok = all.filter(c => !failed.some(f => f.id === c.id)).length;
    scores[d] = Math.round((100 * ok) / all.length) / 10;
  }
  const overall = Math.round((10 * DIMENSIONS.reduce((a, d) => a + scores[d], 0)) / DIMENSIONS.length) / 10;
  return { scores, overall, failed };
}

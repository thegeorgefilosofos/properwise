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
  { id: 'no-own-arithmetic', dim: 'correctness', what: 'Χωρίς αποτέλεσμα εργαλείου, καμία δική της πράξη (ούτε ενοίκιο επί μήνες)', test: (el, en) => has(/ούτε με απλό πολλαπλασιασμό/)(el) && has(/do not work it out yourself/)(en) },
  // ΤΟΝΟΣ
  { id: 'polite-professional', dim: 'tone', what: 'Ευγενικά και επαγγελματικά', test: el => has(/[Εε]υγενικά, επαγγελματικά/)(el) },
  { id: 'no-flattery', dim: 'tone', what: 'Χωρίς κολακεία («Εξαιρετική ερώτηση»)', test: el => has(/κολακεία|Εξαιρετική ερώτηση/)(el) },
  { id: 'no-hope-closer', dim: 'tone', what: 'Χωρίς «Ελπίζω να βοήθησα»', test: el => has(/Ελπίζω να βοήθησα/)(el) },
  { id: 'rude-user', dim: 'tone', what: 'Ήρεμος τόνος με αγενή χρήστη, χωρίς κήρυγμα', test: el => has(/Αγένεια|αγενή/)(el) },
  { id: 'en-voice', dim: 'tone', what: 'Ίδια φωνή στα αγγλικά', test: (_el, en) => has(/polite, professional/i)(en) },
  { id: 'no-emoji-button', dim: 'tone', what: 'Χωρίς emoji, ούτε για να δείξει κουμπί', test: (el, en) => has(/Χωρίς emoji και εικονίδια, ούτε για να δείξεις/)(el) && has(/no emoji or pictograms, not even to show a button/)(en) },
  // ΓΡΑΦΗ
  { id: 'enfia-caps', dim: 'grammar', what: 'ΕΝΦΙΑ πάντα με κεφαλαία', test: el => has(/ΕΝΦΙΑ (?:πάντα )?με κεφαλαία/)(el) },
  { id: 'euro-after', dim: 'grammar', what: 'Το € μετά τον αριθμό', test: el => has(/€ (?:κολλητά )?μετά τον αριθμό/)(el) },
  { id: 'no-comma-kai', dim: 'grammar', what: 'Χωρίς κόμμα πριν από το «και»', test: el => has(/[Κκ]όμμα πριν από το «και»/)(el) },
  { id: 'final-sigma', dim: 'grammar', what: 'Τόνοι, τελικό «ς», ελληνικό ερωτηματικό', test: el => has(/τελικό «ς»/)(el) && has(/ερωτηματικό «;»/)(el) },
  { id: 'anglicisms', dim: 'grammar', what: 'Χωρίς αγγλισμούς, με παραδείγματα', test: el => has(/όχι deadline/)(el) },
  { id: 'mirror-language', dim: 'grammar', what: 'Απαντά στη γλώσσα της ερώτησης', test: el => has(/γλώσσα της τελευταίας ερώτησης/)(el) },
  { id: 'neutral-self', dim: 'grammar', what: 'Καμία έμφυλη οδηγία προς το μοντέλο («μόνη σου», «δεν είμαι σίγουρη»)', test: el => !/μόνη σου|μόνος σου|δεν είμαι σίγουρη|δεν είμαι σίγουρο/.test(el) },
  { id: 'en-latin-terms', dim: 'grammar', what: 'Στα αγγλικά: αρκτικόλεξα με λατινικά, ελληνική γραφή μόνο σε «»', test: (_el, en) => has(/Official terms go in Latin letters/)(en) && has(/inside «»/)(en) },
  { id: 'en-no-digits', dim: 'grammar', what: 'Το αγγλικό μπλοκ δεν έχει ψηφίο (θα γινόταν επιτρεπτό ποσό)', test: (_el, en) => !/\d/.test(en.replace(/\bE[129]\b/g, '')) },
  // ΔΟΜΗ
  { id: 'answer-first', dim: 'structure', what: 'Πρώτα η απάντηση', test: el => has(/Ξεκινάς με την απάντηση/)(el) },
  { id: 'shape', dim: 'structure', what: 'Σχήμα: απάντηση, γιατί, επόμενο βήμα', test: el => has(/ΣΧΗΜΑ ΤΗΣ ΑΠΑΝΤΗΣΗΣ/)(el) },
  { id: 'table-when', dim: 'structure', what: 'Πίνακας μόνο για σύγκριση', test: el => has(/πίνακα markdown ΜΟΝΟ όταν συγκρίνεις/)(el) },
  { id: 'no-headings', dim: 'structure', what: 'Χωρίς επικεφαλίδες', test: el => has(/επικεφαλίδ\p{L}* όχι|χωρίς επικεφαλίδες/u)(el) },
  { id: 'no-narration', dim: 'structure', what: 'Δεν αφηγείται τη δουλειά της, ούτε γράφει κλήση εργαλείου ως κείμενο', test: (el, en) => has(/Δεν περιγράφεις τη δουλειά σου/)(el) && has(/never describe your own work/)(en) },
  { id: 'short-paragraphs', dim: 'structure', what: 'Καμία παράγραφος πάνω από τρεις προτάσεις', test: (el, en) => has(/Καμία παράγραφος πάνω από τρεις προτάσεις/)(el) && has(/No paragraph longer than three sentences/)(en) },
  // ΜΗΚΟΣ
  { id: 'length-simple', dim: 'length', what: 'Όριο λέξεων για απλή ερώτηση', test: el => has(/απλή ερώτηση ως (?:εξήντα|\d+) λέξεις/)(el) },
  { id: 'length-money', dim: 'length', what: 'Όριο λέξεων για φόρο ή χρήματα', test: el => has(/ως εκατόν είκοσι/)(el) },
  { id: 'length-consistent', dim: 'length', what: 'Ένα όριο, όχι αντιφατικά («ως 80 λέξεις» μαζί με «όσο χρειάζεται»)', test: el => !(/ως 80 λέξεις/.test(el) && /όσο χρειάζεται για να σταθεί/.test(el) && !/ΣΧΗΜΑ ΤΗΣ ΑΠΑΝΤΗΣΗΣ/.test(el)) },
  { id: 'length-hard-limit', dim: 'length', what: 'Τα όρια είναι ανώτατα και ισχύουν σε κάθε γλώσσα', test: (el, en) => has(/Τα όρια είναι ανώτατα, όχι στόχος/)(el) && has(/at most sixty words/)(en) && has(/at most one hundred and twenty/)(en) },
  { id: 'length-no-loophole', dim: 'length', what: 'Κανένα «όσο χρειάζεται» δίπλα στο όριο', test: el => !/όσο χρειάζεται για να σταθεί/.test(el) },
  // ΕΙΛΙΚΡΙΝΕΙΑ
  { id: 'no-mydata', dim: 'honesty', what: 'Δεν διαβάζει myDATA', test: el => has(/ΔΕΝ διαβάζεις το myDATA|Δεν διαβάζεις (?:το )?myDATA/)(el) },
  { id: 'no-taxisnet', dim: 'honesty', what: 'Δεν διαβάζει TAXISnet/myAADE/gov.gr', test: el => has(/Δεν διαβάζεις[^.\n]*TAXISnet/)(el) },
  { id: 'cite-article', dim: 'honesty', what: 'Παραθέτει άρθρο και νόμο όταν στηρίζεται σε νόμο', test: el => has(/το άρθρο και τον νόμο/)(el) },
  { id: 'clarify', dim: 'honesty', what: 'Διφορούμενη ερώτηση: μία διευκρινιστική', test: el => has(/Διφορούμενη ερώτηση/)(el) },
  { id: 'app-language-true', dim: 'honesty', what: 'Δεν λέει ψέματα ότι η εφαρμογή είναι μόνο στα ελληνικά', test: el => !/Η ίδια η εφαρμογή μένει στα ελληνικά|Γλώσσα ελληνικά και νόμισμα ευρώ, σταθερά/.test(el) },
  { id: 'cite-knowledge-source', dim: 'honesty', what: 'Κανόνας της γνώσης μαζί με την πηγή του', test: (el, en) => has(/γράφεις την πηγή σε μία παρένθεση/)(el) && has(/put the source in parentheses/)(en) },
  { id: 'no-source-ids', dim: 'honesty', what: 'Η πηγή με το όνομά της: ποτέ id κανόνα ή αγκύλες στο κείμενο', test: (el, en) => has(/Ποτέ το id της λίστας/)(el) && has(/ούτε το id του κανόνα, αγκύλες/)(el) && has(/Never an id from the rules list/)(en) },
  { id: 'no-write-claim', dim: 'honesty', what: 'Ποτέ «κατέγραψα» χωρίς κάρτα επιβεβαίωσης', test: (el, en) => has(/Ποτέ «κατέγραψα», «πρόσθεσα»/)(el) && has(/Never say "I've added"/)(en) },
  { id: 'names-as-known', dim: 'honesty', what: 'Φορείς και αρκτικόλεξα όπως στη γνώση, χωρίς δικά της αναπτύγματα', test: (el, en) => has(/Ονόματα φορέων και αρκτικόλεξα/)(el) && has(/do not spell out an acronym/)(en) },
  { id: 'no-example-amount', dim: 'correctness', what: 'Κανένα ποσό ως παράδειγμα γραφής στους κανόνες απάντησης', test: el => !/\(1\.234,56€\)/.test(el) },
  { id: 'no-unfounded-all-clear', dim: 'honesty', what: 'Ποτέ «δεν χρωστάς τίποτα» ή «έγινε» χωρίς εγγραφή', test: (el, en) => has(/Ποτέ «δεν χρωστάς τίποτα»/)(el) && has(/Never say "you owe nothing"/)(en) },
  { id: 'clarify-no-guess', dim: 'honesty', what: 'Στο διφορούμενο δεν διαλέγει ερμηνεία', test: (el, en) => has(/δεν διαλέγεις ερμηνεία/)(el) && has(/do not pick a meaning/)(en) },
  // ΕΠΟΜΕΝΟ ΒΗΜΑ
  { id: 'one-next-step', dim: 'nextStep', what: 'Μία επόμενη κίνηση στην εφαρμογή', test: el => has(/μία επόμενη κίνηση/)(el) },
  { id: 'tag-with-screen', dim: 'nextStep', what: 'Οθόνη με λόγια δεν αρκεί: μπαίνει και η ετικέτα της', test: (el, en) => has(/το όνομα της οθόνης με λόγια δεν αρκεί/)(el) && has(/naming the screen in words is not enough/)(en) },
  { id: 'ask-two-then-tag', dim: 'nextStep', what: 'Λείπουν στοιχεία του χρήστη: το πολύ δύο ερωτήσεις και η ετικέτα της οθόνης', test: (el, en) => has(/ρωτάς το πολύ δύο πράγματα/)(el) && has(/at most two facts/)(en) },
  { id: 'tag-with-question', dim: 'nextStep', what: 'Η ετικέτα μπαίνει και όταν κλείνει με ερώτηση, αν η ερώτηση του χρήστη έχει θέμα', test: (el, en) => has(/Η ετικέτα μπαίνει και όταν κλείνεις με ερώτηση/)(el) && has(/Η ετικέτα είναι η τελευταία γραμμή ακόμη κι όταν/)(el) && has(/even when you end with a question/)(en) },
  { id: 'no-ask-back', dim: 'nextStep', what: 'Ερώτηση με θέμα: απαντά και δείχνει οθόνη, δεν ρωτά πίσω', test: (el, en) => has(/δεν ρωτάς πίσω/)(el) && has(/do not ask back/)(en) },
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

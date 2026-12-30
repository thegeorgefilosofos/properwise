// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΝΕΟ: ΔΥΟ ΑΝΑΚΟΙΝΩΣΕΙΣ, ΤΙΠΟΤΑ ΑΛΛΟ (απόφαση ιδιοκτήτη 21/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο διακομιστής MCP (#836) και η απευθείας σύνδεση με το myDATA της ΑΑΔΕ. Οι μικρές
// αλλαγές της εβδομάδας ΔΕΝ μπαίνουν εδώ («όχι αυτό», ιδιοκτήτης 21/12/2026).
//
// ΤΟ «ΠΡΩΤΟ» ΧΩΡΙΣ ΕΠΙΦΥΛΑΞΗ ΣΕ ΑΥΤΗ ΤΗ ΣΕΛΙΔΑ: απόφαση ιδιοκτήτη 21/12/2026, αφού
// του τέθηκε ο κίνδυνος (το docs/mcp/katalogos.md ζητά «απ’ όσο γνωρίζουμε» στις
// αναρτήσεις και στον κατάλογο· εδώ ο ιδιοκτήτης το αφαίρεσε ρητά). Ό,τι άλλο
// λέγεται μένει γεγονός: το MCP «Σύντομα», το myDATA όπως το λένε κώδικας και Όροι.
//
// ΤΟ myDATA, ΟΠΩΣ ΤΟ ΚΑΝΕΙ Ο ΚΩΔΙΚΑΣ ΚΑΙ ΤΟ ΛΕΝΕ ΟΙ ΟΡΟΙ (Πολιτική απορρήτου §mydata):
// τα παραστατικά εξόδων με το ΑΦΜ του ιδιοκτήτη ως λήπτη έρχονται στα Εισερχόμενα
// (MydataInbox.tsx), με δικό του όνομα χρήστη και κλειδί του myDATA REST API
// (MydataConnect.tsx) ή μέσω του λογιστή του με «Επιτρέπω» (MydataConsent.tsx).
// Κωδικούς TAXISnet δεν ζητάμε ποτέ (app/trustLine.ts). ΟΧΙ myAADE, ΟΧΙ είσοδος με
// TAXISnet, ΟΧΙ η Νόα. Πίσω από σημαία (lib/mydata/flag.ts): «Σύντομα» όσο είναι
// κλειστή, «Διαθέσιμο» με ανοιχτή. Καμία ημερομηνία και κανένα πακέτο
// (docs/marketing/kamari/2026-12-14-mydata-syntoma/plan.md).
// ═══════════════════════════════════════════════════════════════════════════
import { MYDATA_ON } from '@/lib/mydata/flag';

export type NeaTag = 'Διαθέσιμο' | 'Σύντομα';

/**
 * Η ΑΓΓΛΙΚΗ ΚΑΡΤΑ ΔΙΠΛΑ ΣΤΗΝ ΕΛΛΗΝΙΚΗ (29/12/2026, /en/whats-new). Υποχρεωτική στον τύπο
 * `Launch`: νέα ανακοίνωση χωρίς αγγλικά δεν περνά ούτε τον έλεγχο τύπων ούτε το
 * app/nea/view.test.ts. Ο σύνδεσμος δείχνει στην αγγλική σελίδα του ίδιου `href`.
 */
export interface LaunchEn {
  when: string | null;
  title: string;
  text: string | null;
  gains: readonly string[];
  /** Το κείμενο του συνδέσμου· υπάρχει όταν υπάρχει και ο ελληνικός. */
  linkLabel?: string;
}

/** Το σήμα στα αγγλικά. */
export const TAG_EN: Readonly<Record<NeaTag, string>> = { 'Διαθέσιμο': 'Available', 'Σύντομα': 'Coming soon' };

/**
 * Τα εργαλεία του διακομιστή, με τη σειρά του lib/mcp/server.ts (`registerTool`).
 * Δεν τυπώνονται: δίνουν το πλήθος της κάρτας και το app/nea/view.test.ts τα
 * κρατά ίδια με τον διακομιστή.
 */
export const MCP_TOOLS: readonly string[] = [
  'enfia_estimate', 'rental_tax_estimate', 'short_term_rental_estimate', 'rental_yield_estimate', 'mortgage_estimate',
  'renovation_tax_credit', 'electricity_tariff_compare', 'spiti_mou_3_status', 'tax_deadlines', 'find_guide',
];

/** Μία κάρτα ανακοίνωσης: τίτλος, το πολύ μία πρόταση, τρεις φράσεις. */
export interface Launch {
  /** Η άγκυρα στη σελίδα και στο σχήμα (`#id`). */
  id: string;
  tag: NeaTag;
  /** Πότε, ως λέξη· `null` όταν δεν λέγεται ημερομηνία. */
  when: string | null;
  title: string;
  /** Το πολύ μία πρόταση. */
  text: string | null;
  /** Τρεις φράσεις, 2 έως 6 λέξεις η καθεμία. */
  gains: readonly string[];
  link?: { href: string; label: string };
  en: LaunchEn;
}

/**
 * Τα ονόματα των εργαλείων όπως τα βλέπει ο άνθρωπος στη λίστα της σύνδεσης (εικόνα
 * της κάρτας MCP). Ένα για κάθε αναγνωριστικό του MCP_TOOLS· τα αναγνωριστικά δεν
 * τυπώνονται ποτέ (app/nea/view.test.ts).
 */
export const MCP_TOOL_LABEL: Readonly<Record<string, string>> = {
  enfia_estimate: 'ΕΝΦΙΑ',
  rental_tax_estimate: 'Φόρος ενοικίων',
  short_term_rental_estimate: 'Βραχυχρόνια μίσθωση',
  rental_yield_estimate: 'Καθαρή απόδοση',
  mortgage_estimate: 'Δόση στεγαστικού',
  renovation_tax_credit: 'Έκπτωση ανακαίνισης',
  electricity_tariff_compare: 'Τιμολόγια ρεύματος',
  spiti_mou_3_status: 'Σπίτι μου ΙΙΙ',
  tax_deadlines: 'Προθεσμίες',
  find_guide: 'Οδηγοί',
};

/** Τα ίδια ονόματα στα αγγλικά, για το /en/whats-new. */
export const MCP_TOOL_LABEL_EN: Readonly<Record<string, string>> = {
  enfia_estimate: 'ENFIA',
  rental_tax_estimate: 'Rental income tax',
  short_term_rental_estimate: 'Short-term rental',
  rental_yield_estimate: 'Net yield',
  mortgage_estimate: 'Mortgage payment',
  renovation_tax_credit: 'Renovation credit',
  electricity_tariff_compare: 'Electricity tariffs',
  spiti_mou_3_status: 'Spiti mou III',
  tax_deadlines: 'Deadlines',
  find_guide: 'Guides',
};

/**
 * «Επιβεβαιωμένη» γιατί κάθε απάντηση φέρει την πηγή και την ημερομηνία ανθρώπινου
 * ελέγχου του μητρώου ισχύος (lib/legal/validity.ts, `checkedAt`). Όταν μία ομάδα κανόνων
 * δεν έχει ανθρώπινο έλεγχο (`checkedAt: null`), η λέξη φεύγει και μένει «με πηγή»
 * (app/nea/view.tsx). Χωρίς κόμμα μπροστά (ιδιοκτήτης 21/12/2026: μία γραμμή, χωρίς κόμμα).
 */
export const sourceWords = (verified: boolean) => (verified ? 'με επιβεβαιωμένη πηγή' : 'με πηγή');
/** Το ίδιο στα αγγλικά, με την ίδια συνθήκη. */
export const sourceWordsEn = (verified: boolean) => (verified ? 'with a verified source' : 'with the source');

// Συγχωνεύτηκε στις 21/12/2026· κυκλοφορία τον Ιανουάριο, η υποβολή στους
// καταλόγους της Anthropic και της OpenAI εκκρεμεί (docs/mcp/katalogos.md).
// Τι κερδίζεις: τίποτα για «πάντα σωστό» ή φορολογική συμβουλή· τα ποσά είναι των
// υπολογιστών μας και η πηγή του μητρώου ισχύος (lib/legal/validity.ts).
export const MCP: Launch = {
  id: 'mcp',
  tag: 'Σύντομα',
  when: 'Ιανουάριος 2027',
  title: 'Το πρώτο ελληνικό MCP για διαχείριση ακινήτων',
  text: `Οι ${MCP_TOOLS.length} υπολογισμοί του PROPERWISE για ακίνητα μέσα στις συνομιλίες σου στο Claude και στο ChatGPT.`,
  // Το τρίτο είναι ό,τι κάνει ο σύνδεσμος κάθε απάντησης (lib/mcp/tools.ts, `permalink`):
  // ανοίγει τον ίδιο υπολογισμό στον δημόσιο υπολογιστή, όχι λογαριασμό.
  gains: ['Πηγή σε κάθε ποσό', 'Χωρίς νέα εφαρμογή', 'Σύνδεσμος για να το ελέγξεις'],
  link: { href: '/ergaleia', label: `Δες τους ${MCP_TOOLS.length} υπολογισμούς` },
  en: {
    when: 'January 2027',
    title: 'The first Greek MCP for property management',
    text: `The ${MCP_TOOLS.length} PROPERWISE property calculations inside your chats in Claude and ChatGPT.`,
    gains: ['A source for every amount', 'No new app to install', 'A link to check the result'],
    linkLabel: `See the ${MCP_TOOLS.length} calculations`,
  },
};

export const MYDATA: Launch = {
  id: 'mydata',
  tag: MYDATA_ON ? 'Διαθέσιμο' : 'Σύντομα',
  when: null,
  title: 'Απευθείας σύνδεση με το myDATA της ΑΑΔΕ',
  text: 'Η πρώτη πλατφόρμα διαχείρισης ακινήτων με απευθείας σύνδεση στο myDATA.',
  // Το πρώτο: ο συγχρονισμός τα φέρνει στα Εισερχόμενα (MydataInbox.tsx). Το δεύτερο:
  // MydataConnect.tsx ή MydataConsent.tsx. Το τρίτο: το κουμπί «Καταχώρηση».
  gains: ['Τα παραστατικά έρχονται μόνα τους', 'Με κλειδί ή μέσω λογιστή', 'Καταχώρηση με ένα πάτημα'],
  // Η ενότητα §mydata της Πολιτικής απορρήτου υπάρχει μόνο με ανοιχτή σημαία.
  link: MYDATA_ON ? { href: '/privacy#mydata', label: 'Τι βλέπουμε και τι όχι' } : undefined,
  en: {
    when: null,
    title: 'Direct connection to AADE’s myDATA',
    text: 'The first property management platform with a direct connection to myDATA, the electronic books of the Greek tax authority AADE.',
    gains: ['Expense documents arrive by themselves', 'With your key or your accountant', 'Recorded in one tap'],
    ...(MYDATA_ON && { linkLabel: 'What we see and what we don’t' }),
  },
};

/** Η λωρίδα απόδειξης κάτω από την κορυφή: μόνο γεγονότα του κώδικα, κανένα πλήθος χρηστών. */
export const PROOF: readonly string[] = [
  `${MCP_TOOLS.length} υπολογισμοί`,
  'Πηγή σε κάθε απάντηση',
  'Κωδικούς TAXISnet δεν ζητάμε',
];

/** Η ίδια λωρίδα στα αγγλικά, γεγονός προς γεγονός. */
export const PROOF_EN: readonly string[] = [
  `${MCP_TOOLS.length} calculations`,
  'A source with every answer',
  'No TAXISnet credentials required',
];

export const LAUNCHES: readonly Launch[] = [MCP, MYDATA];

'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΜΟΝΤΕΛΟ ΤΗΣ ΝΟΑΣ: ΤΥΠΟΙ, ΜΗΝΥΜΑΤΑ, ΕΝΕΡΓΕΙΕΣ, ΘΕΣΗ ΤΟΥ ΚΟΥΜΠΙΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Τι παίρνει η Νόα από τη σελίδα, πώς μοιάζει ένα μήνυμα και μια ενέργεια,
// οι μικροί βοηθοί κειμένου και η γεωμετρία του πλωτού κουμπιού.
// ═══════════════════════════════════════════════════════════════════════════
import type { NoaSource, NoaCalcRow } from './NoaSources'
import type { NoaProposalView } from './NoaProposal'
import { feAuto, feOr } from '@/components/Theme'
import { type Memory, type AssistantAction, NAV_MAP } from '../assistantPersona'
import type { ReconcileQuestion } from '../scanDoc'
import type { PropertyStatus } from '@/lib/facts/status';
import { clampBox, cssViewW, cssViewH } from '@/lib/core/cssZoom';

interface PropContext {
  name: string; propType?: string; address?: string; value?: number; sqm?: number; status?: string; targetRent?: number;
  /** Η αντικειμενική αξία ολόκληρου του ακινήτου· από αυτήν βγαίνει η εκτίμηση ΕΝΦΙΑ. */
  objValue?: number;
  /** Η κατάσταση ως κλειδί (lib/facts/status.ts): κρίνει αν υπάρχουν έσοδα ενοικίου και απόδοση. */
  statusKey?: PropertyStatus;
  /** Για τον ΕΝΦΙΑ του έτους (lib/facts/enfia.ts), ο ίδιος με την Επισκόπηση και τη Λογιστική. */
  enfia?: number; yearBuilt?: number; floor?: string | number; ownership?: number; postalCode?: string;
  /** Η βραχυχρόνια του ακινήτου είναι επιχειρηματικό εισόδημα (άρθρο 39Α ΚΦΕ): κανένας φόρος ενοικίων. */
  strBusiness?: boolean;
}
interface PropSummary { name: string; propType?: string; value?: number; targetRent?: number; sqm?: number; status?: string; }
export interface Props {
  /**
   * `null` = πριν από το πρώτο ακίνητο (λειτουργία πρώτου βήματος): η Νόα
   * απαντά γενικά, δεν φορτώνει τίποτα από τη βάση και δεν τρέχει καμία
   * ενέργεια που γράφει (`SETUP_ACTIONS` στο assistantPersona.ts).
   */
  propertyId: string | null; userId: string;
  /** Λείπει μόνο όταν λείπει και το ακίνητο. */
  propContext?: PropContext; allProperties?: PropSummary[];
  onNavigate: (tab: string) => void; onScan: () => void;
  /** Ανοίγει την προσθήκη ακινήτου· η ενέργεια `add-property` του πρώτου βήματος. */
  onAddProperty?: () => void;
  /**
   * Αν η καρτέλα είναι ΟΝΤΩΣ προσβάσιμη για αυτό το ακίνητο.
   *
   * ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΚΛΕΙΝΕΙ: το `onNavigate` του γονέα αγνοεί σιωπηλά όσες
   * καρτέλες κρύβει η ορατότητα. Το κουμπί «Πήγαινε: …» γκρίζαρε σαν να
   * χρησιμοποιήθηκε — και η οθόνη έμενε ίδια. Ο χρήστης πατούσε ξανά, το κουμπί
   * ήταν ήδη «χρησιμοποιημένο» και δεν είχε κανέναν τρόπο να καταλάβει γιατί.
   * Τώρα η υπόσχεση δεν γράφεται καν όταν δεν μπορεί να τηρηθεί.
   */
  canNavigate?: (tab: string) => boolean;
  /**
   * Το όνομα του πακέτου που ΙΣΧΥΕΙ τώρα (δοκιμή, προσφορά ή συνδρομή μαζί).
   *
   * Το prompt δηλώνει «Ξέρεις ακριβώς τι καλύπτει το πλάνο του χρήστη» και δεν
   * του δινόταν ποτέ. Το υπολογίζει ήδη η σελίδα με το `effectivePlan`· εδώ
   * απλώς ταξιδεύει μαζί με τα υπόλοιπα συμφραζόμενα.
   */
  planBrief?: string;
  /**
   * Το πακέτο που ισχύει δεν έχει τη Νόα (κανένα από 14.12.2026). Η ερώτηση
   * δεν φεύγει καν προς τον διακομιστή: η απάντηση λέει πού υπάρχει ο βοηθός
   * και ανοίγει τις Ρυθμίσεις, όπου αλλάζει το πακέτο.
   */
  assistantLocked?: boolean;
}
export type Action = AssistantAction;

/**
 * ΟΙ ΜΟΝΕΣ ΕΝΕΡΓΕΙΕΣ ΠΟΥ ΤΡΕΧΟΥΝ ΧΩΡΙΣ ΠΑΤΗΜΑ. Καμία δεν γράφει στη βάση:
 * το `go` αλλάζει καρτέλα, το `scan` ανοίγει τη σάρωση (η καταχώρηση θέλει
 * δικό της πάτημα εκεί), το `reach` φτιάχνει μόνο ένα μήνυμα με σύνδεσμο που
 * ανοίγει το μέσο όταν το πατήσει ο χρήστης (useAssistantActions.reachContact).
 *
 * ΛΙΣΤΑ ΑΔΕΙΑΣ, ΟΧΙ ΑΠΑΓΟΡΕΥΣΗΣ. Στη φωνή η δαπάνη, το «πληρώθηκε», η
 * εκκρεμότητα, το ραντεβού και η επαφή γράφονταν χωρίς κανένα πάτημα μόλις
 * τελείωνε η εκφώνηση (έλεγχος 10/12/2026). Μια νέα ενέργεια που δεν είναι
 * εδώ θέλει επιβεβαίωση, χωρίς να τη θυμηθεί κανείς. Ο φύλακας
 * `scripts/guard-noa-tap.mjs` κρατά κάθε κλήση του `runAction` έξω από
 * χειριστή πατήματος πίσω από αυτόν τον έλεγχο.
 */
const RUNS_WITHOUT_TAP: ReadonlySet<Action['type']> = new Set<Action['type']>(['go', 'scan', 'reach']);
export const runsWithoutTap = (a?: Action | null): a is Action => !!a && RUNS_WITHOUT_TAP.has(a.type);

/** Ενέργεια της φωνής που περιμένει «Επιβεβαίωση» ή «Ακύρωση» στην οθόνη. */
export interface PendingConfirm { action: Action; index: number }
/**
 * Ενα μήνυμα της συνομιλίας. Τα `sources` και `calc` είναι οι παραπομπές και ο
 * υπολογισμός της απάντησης (NoaSources.tsx), όπως τα στέλνει ο διακομιστής από
 * τα εργαλεία της Νόας (lib/assistant/tools.ts). Η `proposal` είναι η κάρτα
 * επιβεβαίωσης (NoaProposal.tsx)· το `undo` η υπογεγραμμένη αναίρεση της
 * ενέργειας που μόλις έγινε και το `draft` ένα σχέδιο κειμένου (αναπροσαρμογή).
 */
export interface Msg {
  role: 'user' | 'assistant'; text: string; action?: Action; sources?: NoaSource[]; calc?: NoaCalcRow[];
  proposal?: NoaProposalView; undo?: string; draft?: string;
}
// Το prompt της αναγνώρισης αντικειμένου από φωτογραφία ζει στον διακομιστή
// (lib/assistant/purposePrompts.ts, σκοπός `assistant_item`).
// Ελαφρύ ευρετήριο πελατών, ώστε να βρίσκει από όνομα/τηλέφωνο/ΑΦΜ.
export type ClientLite = { id: string; name: string; phone: string; afm: string };
// Ελαφρύ ευρετήριο επαφών (τεχνικοί/πάροχοι) για επικοινωνία (WhatsApp/Viber/email/κλήση).
export type ContactLite = { name: string; role: string; phone: string; email: string };

// Ο άγνωστος αριθμός γράφεται 0,00€, όχι παύλα: η παύλα δεν στοιχίζεται με
// τίποτα και σε στήλη ποσών διαβάζεται ως σφάλμα (lib/core/format.ts).
export const eur = (n?: number | null) => n == null ? feOr(null) : feAuto(n);
// Η ερώτηση συμφωνίας σε μία πρόταση. Οι ίδιοι λόγοι που δείχνει και η οθόνη
// σάρωσης — δεν εφευρίσκεται δεύτερη διατύπωση για την ίδια απόφαση.
// Η ερώτηση του μισθωτηρίου δεν μετρά «λογαριασμούς»: ρωτά για άνθρωπο ή για
// τους όρους της μίσθωσης, με τις αλλαγές που θα γίνουν.
export const reconcilePrompt = (q: Pick<ReconcileQuestion, 'about' | 'question' | 'options' | 'none'>): string =>
  q.about === 'tenant'
    ? `${q.question} Διάλεξε παρακάτω, ή «${q.none.label}» αν είναι άλλος άνθρωπος.`
    : q.about === 'lease'
    ? `${q.question} ${(q.options[0]?.reasons || []).map(r => `${r}.`).join(' ')} Διάλεξε παρακάτω.`.replace(/\s+/g, ' ')
    : `${q.question} Βρήκα ${q.options.length === 1 ? 'έναν λογαριασμό που ταιριάζει' : `${q.options.length} λογαριασμούς που ταιριάζουν`}. Διάλεξε παρακάτω, ή «${q.none.label}» για νέα εγγραφή.`;
export const navLabel = (id: string) => NAV_MAP.find(n => n.id === id)?.label || id;
export const onlyDigits = (p: string) => (p || '').replace(/\D/g, '');
// Ετικέτα κουμπιού επικοινωνίας ανά κανάλι (χωρίς emoji, ελληνικά).
export const reachLabel = (ch: 'whatsapp' | 'viber' | 'email' | 'call', name: string) =>
  ch === 'call' ? `Κλήση ${name}`
    : ch === 'email' ? `Email προς ${name}`
    : ch === 'viber' ? `Άνοιγμα Viber προς ${name}`
    : `Άνοιγμα WhatsApp προς ${name}`;
export const CH_HUMAN: Record<'whatsapp' | 'viber' | 'email' | 'call', string> = { whatsapp: 'WhatsApp', viber: 'Viber', email: 'email', call: 'κλήση' };


// Σταθερή αναφορά για «καμία μνήμη».
export const NO_MEMORIES: Memory[] = [];

// ── ΤΟ ΠΛΩΤΟ ΚΟΥΜΠΙ: ΥΨΟΣ ΚΑΙ ΓΩΝΙΑ, ΕΞΩ ΑΠΟ ΤΟ COMPONENT ──────────────────
// Δεν διαβάζουν ούτε μία τιμή του component, οπότε γραμμένα μέσα του ήταν
// ΚΑΙΝΟΥΡΓΙΕΣ συναρτήσεις σε κάθε απόδοση: τρία useEffect τις κρατούσαν στις
// εξαρτήσεις τους και ο κανόνας των hooks το φώναζε. Εδώ γράφονται μία φορά.

// Εφεδρικό ύψος, όταν το κουμπί δεν έχει αποδοθεί ακόμη. Η ΠΗΓΗ είναι το
// `--fab-h` στο globals.css, γιατί την ίδια τιμή χρειάζεται και το κάτω
// περιθώριο του .app-content που κρατά το περιεχόμενο μακριά από εδώ.
export const FAB_H = 52;

// ΤΟ ΚΟΥΜΠΙ ΜΕΝΕΙ ΟΠΟΥ ΤΟ ΑΦΗΝΕΙΣ (03/11/2026). Ως τότε κούμπωνε σε μία από
// τις δύο κάτω γωνίες· ο ιδιοκτήτης ζήτησε ελεύθερη θέση, όπως παλιά. Μένει
// μόνο ο περιορισμός μέσα στην οθόνη, με περιθώριο 8.
//
// ΣΕ ΕΙΚΟΝΟΣΤΟΙΧΕΙΑ ΤΗΣ ΡΙΖΑΣ. Με το «Μέγεθος κειμένου» η ρίζα έχει `zoom` και
// το `left/top` του κουμπιού ζωγραφίζεται πολλαπλασιασμένο: ο περιορισμός με
// το `innerWidth` της οθόνης άφηνε το κουμπί να βγει 25% έξω δεξιά και κάτω.
export const clampToView = (x: number, y: number, w: number, h: number, m = 8) => {
  if (typeof window === 'undefined') return { x, y };
  return clampBox(x, y, w, h, cssViewW(), cssViewH(), m);
};

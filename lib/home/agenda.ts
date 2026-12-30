// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΛΙΣΤΑ «ΤΙ ΠΡΕΠΕΙ ΝΑ ΚΑΝΩ», ΟΧΙ ΤΕΣΣΕΡΙΣ.
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΡΟΒΛΗΜΑ, ΜΕΤΡΗΜΕΝΟ
// Η Επισκόπηση σέρβιρε τέσσερις ανεξάρτητες μηχανές συμβουλής, τη μία κάτω από
// την άλλη:
//
//   InsightsBoard      (computeInsights)      «Λήγει σύντομα η ασφάλεια»
//   ObligationsPanel   (computeObligations)   «Λήξη ασφάλισης, Interamerican»
//   OnboardingChecklist                       «Συμπλήρωσε αξία & ενοίκιο»
//   SmartSuggestions                          προτάσεις συντήρησης/φόρων
//
// Η λήξη της μίσθωσης εμφανιζόταν ΤΕΣΣΕΡΙΣ φορές στην ίδια οθόνη: ως insight, ως
// υποχρέωση, ως πλακίδιο «Λήξη σύμβασης» στα KPI και ως προθεσμία στο βήμα
// ρύθμισης. Η ασφάλεια δύο. Τα ελλιπή στοιχεία δύο. Ο χρήστης δεν διαβάζει
// τέσσερις λίστες — διαβάζει την πρώτη και θεωρεί τις υπόλοιπες θόρυβο.
//
// Η ΛΥΣΗ: ΘΕΜΑ, ΟΧΙ ΠΗΓΗ
// Κάθε στοιχείο δηλώνει ΘΕΜΑ (`insurance`, `lease`, `bills`…). Δύο στοιχεία με
// το ίδιο θέμα είναι το ίδιο πράγμα ειπωμένο δύο φορές, όσο διαφορετικά κι αν
// είναι γραμμένα. Μένει ένα: αυτό με την πραγματική ημερομηνία (οι υποχρεώσεις
// ξέρουν πότε), δανειζόμενο ό,τι του λείπει από το άλλο (τα insights ξέρουν πού
// να σε πάει). Ό,τι δεν συναντιέται, περνά ανέπαφο.
//
// ΚΑΜΙΑ ΧΡΩΜΑΤΙΚΗ ΕΤΥΜΗΓΟΡΙΑ. Η προτεραιότητα είναι Η ΣΕΙΡΑ: ληξιπρόθεσμο πρώτα,
// μετά η πιο κοντινή προθεσμία, μετά η βαρύτητα. Ίδιος κανόνας με το
// `orderSteps` της ρύθμισης ακινήτου, ώστε δύο λίστες να μη διαφωνούν για το τι
// είναι επείγον.
// ═══════════════════════════════════════════════════════════════════════════

import { navLabel } from '../nav/labels';
import { dueText, taxEventsToWrite } from '../facts/deadlines';
import { type PropertyTaxProfile } from '../tax/greekTaxCalendar';
import { categoryLabel } from '../expenses/taxonomy';
import { monthGen } from '../core/months';
import { instalmentDates } from '../core/monthStep';
import { grDate } from '../core/format';
import type { EventDraft } from '../data/calendar';
import { buildBookingEvents, type StayInput } from '../calendar/bookingEvents';
import { expandRecurring } from '../calendar/recurrence';
import { leaseDeadlineSource } from '../calendar/leaseDeadlines';

export type AgendaOrigin = 'obligation' | 'insight' | 'setup';

export interface AgendaItem {
  /** Το ΘΕΜΑ. Δύο στοιχεία με το ίδιο θέμα συγχωνεύονται. */
  key: string;
  title: string;
  note: string;
  /** ISO «YYYY-MM-DD», ή null όταν δεν υπάρχει προθεσμία. */
  due: string | null;
  /** Αρνητικό = ληξιπρόθεσμο. */
  daysLeft: number | null;
  /** Ήδη εκπρόθεσμο χωρίς δική του ημερομηνία: τα «urgent» των insights
   *  (ληξιπρόθεσμος λογαριασμός, ληγμένη ασφάλεια). Γράφεται «τώρα». */
  pastDue?: boolean;
  action: { label: string; tab: string } | null;
  origin: AgendaOrigin;
  /** Κρίνει μόνο όσα ΔΕΝ έχουν κοντινή προθεσμία. */
  weight: number;
  /** Πόσα ευρώ παίζονται, όταν παίζονται. Σπάει τις ισοπαλίες. */
  stake?: number;
  /** Ποιος το κάνει — μόνο οι υποχρεώσεις το ξέρουν. */
  who?: string;
  /**
   * Το ποσό της πληρωμής, όταν η εφαρμογή το ξέρει ήδη (δόση ΕΝΦΙΑ από την ίδια
   * μηχανή με την πρόβλεψη). `estimate`: δεν βγήκε από εκκαθαριστικό.
   */
  amount?: { value: number; estimate: boolean };
  /**
   * Η προϋπόθεση της προθεσμίας, όπως τη γράφει το ημερολόγιο, όταν η γραμμή
   * δεν ισχύει για όλους (κριτική σχεδίασης r7): η δόση του φόρου εισοδήματος
   * «Αφορά μόνο όσους…». Φαίνεται πάντα, όχι μόνο όπως η σημείωση.
   */
  condition?: string;
}

/** Ό,τι παράγει το `computeInsights`, στο ελάχιστο που χρειάζεται εδώ. */
export interface InsightLike {
  id: string;
  kind: string;
  title: string;
  detail: string;
  metric?: string;
  stake?: number;
  action?: { label: string; tab: string };
}

/** Ό,τι παράγει το `computeObligations`, στο ελάχιστο που χρειάζεται εδώ. */
export interface ObligationLike {
  id: string;
  title: string;
  note: string;
  date: string;
  daysUntil: number;
  priority: string;
  who?: string;
}

// ── ΤΟ ΚΟΥΜΠΙ ΛΕΕΙ ΠΟΥ ΠΑΕΙ ─────────────────────────────────────────────
// Τα βήματα ρύθμισης έγραφαν όλα «Άνοιγμα», ένα ρήμα ανάμεσα σε ονόματα
// καρτελών («Δάνειο», «Δαπάνες», «Εκκρεμότητες») που δεν έλεγε πού οδηγεί. Το
// όνομα έρχεται από το ίδιο μενού με τα ευρήματα· το «edit» δεν είναι καρτέλα
// αλλά η φόρμα του ακινήτου, γι' αυτό έχει δική του λέξη.
const setupActionLabel = (nav: string): string =>
  nav === 'edit' ? 'Στοιχεία ακινήτου' : navLabel(nav === 'tenant-new' ? 'tenant' : nav);

/** Βήμα ρύθμισης ακινήτου (OnboardingChecklist). */
export interface SetupLike {
  key: string;
  label: string;
  hint: string;
  done: boolean;
  due?: string | null;
  weight?: number;
  nav: string;
}

/**
 * Η βλάβη που δήλωσε ο ενοικιαστής. Φαινόταν μόνο μέσα στον φάκελό του: ο ιδιοκτήτης
 * δεν τη μάθαινε (εικονικοί πελάτες, 30/12/2026). Μία γραμμή, με τον τίτλο που έγραψε.
 */
export function faultAgenda(rows: readonly { title: string }[], en?: { title: (n: number) => string; note: (t: string) => string }): AgendaItem[] {
  if (!rows.length) return [];
  const n = rows.length, first = rows[0].title.trim();
  return [{
    key: 'tenant-fault', title: en ? en.title(n) : n === 1 ? 'Βλάβη από τον ενοικιαστή' : `${n} βλάβες από τον ενοικιαστή`,
    note: en ? en.note(first) : first, due: null, daysLeft: null, pastDue: true,
    action: { label: navLabel('tenant'), tab: 'tenant' }, origin: 'insight', weight: 100,
  }];
}

/**
 * Τα ανοιχτά αιτήματα του λογιστή. Φαίνονταν μόνο βαθιά στη Λογιστική και ο πελάτης δεν τα
 * έβρισκε (30/12/2026). `asks`: οι φράσεις για τον πελάτη (lib/accountant/askClient.ts).
 */
export function askAgenda(asks: readonly string[], en?: { title: (n: number) => string }): AgendaItem[] {
  const n = asks.length;
  if (!n) return [];
  return [{
    key: 'accountant-ask', title: en ? en.title(n) : n === 1 ? 'Ζήτησε κάτι ο λογιστής σου' : `Ο λογιστής σου ζήτησε ${n} πράγματα`,
    note: asks[0], due: null, daysLeft: null, pastDue: true,
    action: { label: navLabel('accounting'), tab: 'accounting' }, origin: 'insight', weight: 90,
  }];
}

// ── ΧΑΡΤΟΓΡΑΦΗΣΗ ΣΕ ΘΕΜΑΤΑ ───────────────────────────────────────────────
// Εδώ κρίνεται τι είναι διπλότυπο. Γράφεται ρητά, με ονόματα που υπάρχουν
// πραγματικά στις δύο μηχανές — όχι με ευρετικό ταίριασμα τίτλων, που θα έσπαγε
// στην πρώτη επαναδιατύπωση κειμένου.

const OBLIGATION_SUBJECT: Record<string, string> = {
  insurance: 'insurance',
  lease_end: 'lease',
  lease_decl: 'lease-declaration',
};

const INSIGHT_SUBJECT: Record<string, string> = {
  'insurance-expired': 'insurance',
  'insurance-soon': 'insurance',
  'lease-expired': 'lease',
  'lease-soon': 'lease',
  'bills-overdue': 'bills',
  'bills-unpaid': 'bills',
  'tasks-overdue': 'maintenance-tasks',
  'chk-overdue': 'checklist',
  // Τα δύο παρακάτω ΕΙΝΑΙ βήματα ρύθμισης, διατυπωμένα ως insight.
  'profile-incomplete': 'setup:details',
  'no-expenses': 'setup:expense',
};

export function obligationSubject(id: string): string {
  if (OBLIGATION_SUBJECT[id]) return OBLIGATION_SUBJECT[id];
  if (id.startsWith('maint_')) return `maintenance:${id}`;
  // Η δήλωση λύσης κλείνει με το κλειδί της στο ημερολόγιο. Με το `tax:` από κάτω
  // το «Έγινε» έγραφε πηγή που δεν διάβαζε κανείς και η γραμμή έμενε για πάντα.
  if (id === 'lease_termination') return 'lease-termination';
  if (id.startsWith('lease_termination:')) return leaseDeadlineSource(id.slice('lease_termination:'.length), 'lease_termination');
  return `tax:${id}`;
}

export function insightSubject(id: string): string {
  return INSIGHT_SUBJECT[id] || `insight:${id}`;
}

// ── ΒΑΡΥΤΗΤΑ ΟΤΑΝ ΔΕΝ ΥΠΑΡΧΕΙ ΠΡΟΘΕΣΜΙΑ ──────────────────────────────────
// Το `kind` των insights είναι ήδη ιεραρχία· εδώ γίνεται αριθμός για να μπορεί
// να συγκριθεί με τη βαρύτητα των βημάτων ρύθμισης στην ίδια λίστα.
const KIND_WEIGHT: Record<string, number> = {
  urgent: 9, attention: 7, opportunity: 4, positive: 1,
};
// Το «critical» έλειπε και έπεφτε στο `?? 5` — δηλαδή ΚΑΤΩ από το «medium» (6).
// Μια κρίσιμη υποχρέωση χωρίς κοντινή προθεσμία καθόταν πιο χαμηλά από μια
// μεσαία, ακριβώς επειδή ήταν κρίσιμη.
const PRIORITY_WEIGHT: Record<string, number> = { critical: 12, high: 9, medium: 6, low: 3 };

function toDaysLeft(iso: string | null | undefined, today: string): number | null {
  if (!iso) return null;
  const a = Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${today.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((a - b) / 86400000);
}

// ── ΣΥΓΧΩΝΕΥΣΗ ───────────────────────────────────────────────────────────
// Νικά η υποχρέωση, γιατί κρατά την ΠΡΑΓΜΑΤΙΚΗ ημερομηνία και το ποιος το κάνει.
// Το insight όμως ξέρει ΠΟΥ να σε πάει, οπότε η ενέργειά του επιβιώνει. Έτσι η
// συγχωνευμένη γραμμή είναι καλύτερη και από τις δύο, όχι η μία από τις δύο.
const ORIGIN_RANK: Record<AgendaOrigin, number> = { obligation: 3, insight: 2, setup: 1 };

function merge(a: AgendaItem, b: AgendaItem): AgendaItem {
  const [win, lose] = ORIGIN_RANK[a.origin] >= ORIGIN_RANK[b.origin] ? [a, b] : [b, a];
  return {
    ...win,
    due: win.due ?? lose.due,
    daysLeft: win.due != null ? win.daysLeft : lose.daysLeft,
    action: win.action ?? lose.action,
    weight: Math.max(win.weight, lose.weight),
    // Ιδιος κανόνας με το βάρος: όταν δύο πηγές λένε το ίδιο πράγμα, κρατάμε
    // τη σοβαρότερη εκδοχή του. Δύο «undefined» μένουν undefined.
    stake: win.stake == null ? lose.stake : lose.stake == null ? win.stake : Math.max(win.stake, lose.stake),
    who: win.who ?? lose.who,
    pastDue: win.pastDue || lose.pastDue || undefined,
  };
}

/**
 * Οι τρεις πηγές γίνονται μία λίστα, χωρίς διπλότυπα, σε σειρά πίεσης.
 *
 * @param today ISO «YYYY-MM-DD» σε ΕΛΛΗΝΙΚΗ ώρα (athensToday()).
 * @param limit Πόσα να επιστραφούν. Η αρχική οθόνη δείχνει λίγα· η πλήρης λίστα
 *   ζει στις «Εκκρεμότητες». `0` = όλα.
 */
/**
 * Πόσο μακριά βλέπει η λίστα, σε ημέρες.
 *
 * ΓΙΑΤΙ ΥΠΑΡΧΕΙ ΟΡΙΟ: μια προθεσμία στα 222 ημέρες δεν είναι «τι χρειάζεται
 * τώρα» — είναι ημερολόγιο. Η αρχική οθόνη γέμιζε με δόσεις ΕΝΦΙΑ του επόμενου
 * καλοκαιριού και έσπρωχνε κάτω το εκπρόθεσμο, δηλαδή το μόνο που ζητούσε
 * ενέργεια σήμερα. Ό,τι είναι μακρύτερα ζει στο Ημερολόγιο και στις
 * Εκκρεμότητες, όπου το ψάχνει κανείς επίτηδες.
 *
 * ΤΟ ΕΚΠΡΟΘΕΣΜΟ ΔΕΝ ΚΟΒΕΤΑΙ ΠΟΤΕ, όσο παλιό κι αν είναι: αρνητικές ημέρες
 * περνούν πάντα. Ένα όριο που κρύβει καθυστερήσεις είναι επικίνδυνο.
 */
export const DEFAULT_HORIZON_DAYS = 100;

/**
 * Η ΣΗΜΕΙΩΣΗ ΤΗΣ ΑΡΧΙΚΗΣ ΕΙΝΑΙ ΜΙΑ ΠΡΟΤΑΣΗ, ΟΧΙ ΟΛΟΚΛΗΡΟ ΤΟ ΔΕΛΤΙΟ.
 *
 * Οι υποχρεώσεις φτιάχνουν το κείμενό τους με συνένωση: τίτλος, κόστος, ισχύς,
 * νομική βάση, ποιος το κάνει και δύο ωμά URL για επαλήθευση. Στην καρτέλα
 * Εκκρεμότητες αυτό είναι σωστό — εκεί ψάχνεις λεπτομέρεια. Στην πρώτη οθόνη
 * γινόταν πέντε γραμμές με https:// μέσα στη μέση, δηλαδή τοίχος που κανείς δεν
 * διαβάζει και που έθαβε τις υπόλοιπες εκκρεμότητες.
 *
 * Κρατιέται η ΠΡΩΤΗ πρόταση, χωρίς διευθύνσεις. Η πλήρης εξήγηση δεν χάνεται:
 * ζει ακέραιη στην καρτέλα, που είναι ένα κλικ μακριά.
 */
export function shortNote(text: string | null | undefined, maxChars = 150): string {
  const clean = (text || '')
    .replace(/https?:\/\/\S+/g, '')          // διευθύνσεις: δεν διαβάζονται σε πρόταση
    .replace(/\(\s*\)/g, '')                  // παρενθέσεις που έμειναν άδειες
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!clean) return '';
  // Πρώτη πρόταση: τελεία ακολουθούμενη από κενό και κεφαλαίο, ώστε να μη
  // σπάει σε συντομογραφίες («τ.μ.») ούτε σε δεκαδικά («15,5»).
  const m = /^(.+?[.;!?])(\s+[Α-ΩA-Z«"]|$)/.exec(clean);
  const first = (m ? m[1] : clean).trim();
  if (first.length <= maxChars) return first;
  const cut = first.slice(0, maxChars);
  const sp = cut.lastIndexOf(' ');
  return (sp > 40 ? cut.slice(0, sp) : cut).trim() + '…';
}

export function buildAgenda(input: {
  insights?: InsightLike[];
  obligations?: ObligationLike[];
  setup?: SetupLike[];
  /** Γραμμές που έφτιαξε ήδη άλλη μηχανή (η ληγμένη δήλωση διαμονής, `declarationAgenda`). */
  extra?: AgendaItem[];
  today: string;
  limit?: number;
  /** Ημέρες μπροστά που εμφανίζονται. Προεπιλογή 100· ρυθμίζεται από τον χρήστη. */
  horizonDays?: number;
}): AgendaItem[] {
  const { today } = input;
  const horizon = Number.isFinite(input.horizonDays) && (input.horizonDays as number) > 0
    ? (input.horizonDays as number)
    : DEFAULT_HORIZON_DAYS;
  const bySubject = new Map<string, AgendaItem>();

  const add = (item: AgendaItem) => {
    const prev = bySubject.get(item.key);
    bySubject.set(item.key, prev ? merge(prev, item) : item);
  };

  for (const o of input.obligations || []) {
    const days = Number.isFinite(o.daysUntil) ? o.daysUntil : toDaysLeft(o.date, today);
    // Πέρα από τον ορίζοντα: δεν είναι «τώρα». Το εκπρόθεσμο (αρνητικό) μένει.
    if (days != null && days > horizon) continue;
    add({
      key: obligationSubject(o.id),
      title: o.title, note: shortNote(o.note),
      due: o.date ? o.date.slice(0, 10) : null,
      daysLeft: days,
      action: null, origin: 'obligation',
      weight: PRIORITY_WEIGHT[o.priority] ?? 5,
      who: o.who,
    });
  }

  for (const i of input.insights || []) {
    // Τα «positive» δεν είναι δουλειά — είναι κομπλιμέντο. Δεν έχουν θέση σε
    // λίστα με τίτλο «τι χρειάζεται τώρα»: σπρώχνουν κάτω ό,τι χρειάζεται.
    if (i.kind === 'positive') continue;
    // Η ΔΙΑΠΙΣΤΩΣΗ ΔΕΝ ΕΙΝΑΙ ΠΡΟΘΕΣΜΙΑ (κύμα 1). Το «Η δόση ξεπερνά όσα αφήνει
    // το ακίνητο» καθόταν «Χωρίς ημερομηνία» ανάμεσα σε δόσεις φόρου: δεν
    // κλείνει με κάποια πράξη. Ζει στο πλακίδιο του δανείου (`loanTileNote`).
    if (NOT_A_DEADLINE.has(i.id)) continue;
    add({
      key: insightSubject(i.id),
      title: i.title, note: shortNote(i.detail),
      due: null, daysLeft: null,
      pastDue: i.kind === 'urgent' || undefined,
      action: i.action || null, origin: 'insight',
      weight: KIND_WEIGHT[i.kind] ?? 5,
      stake: i.stake,
    });
  }

  for (const s of input.setup || []) {
    if (s.done) continue;                    // ό,τι έγινε δεν είναι εκκρεμότητα
    add({
      key: `setup:${s.key}`,
      title: s.label, note: s.hint,
      due: s.due ? s.due.slice(0, 10) : null,
      daysLeft: toDaysLeft(s.due, today),
      action: { label: setupActionLabel(s.nav), tab: s.nav }, origin: 'setup',
      weight: s.weight ?? 5,
    });
  }

  for (const x of input.extra || []) add(x);

  // ── ΣΕΙΡΑ ΠΙΕΣΗΣ ───────────────────────────────────────────────────────
  // Ίδιος κανόνας με το orderSteps: προθεσμία ΜΟΝΟ όταν είναι κοντά (≤30 ημ.)
  // παίρνει προβάδισμα. Μια προθεσμία του Δεκεμβρίου δεν προσπερνά μια
  // ληξιπρόθεσμη ασφάλεια επειδή τυχαίνει να έχει ημερομηνία.
  // ═══ ΣΕ ΙΣΟΠΑΛΙΑ ΑΠΟΦΑΣΙΖΟΥΝ ΤΑ ΧΡΗΜΑΤΑ, ΟΧΙ ΤΟ ΑΛΦΑΒΗΤΟ ═══════════════
  // ΤΙ ΕΚΑΝΕ ΠΡΙΝ. Οταν δύο γραμμές είχαν ίδια προθεσμία και ίδιο βάρος, τις
  // ξεχώριζε το `key.localeCompare` — δηλαδή η αλφαβητική σειρά ενός εσωτερικού
  // αναγνωριστικού. Ηταν εκεί για ΣΤΑΘΕΡΟΤΗΤΑ, ώστε η ίδια είσοδος να δίνει την
  // ίδια σειρά — σωστό ζητούμενο. Αλλά η αλφαβητική σειρά δεν λέει
  // τίποτα στον άνθρωπο: ένας λογαριασμός 18€ μπορούσε να κάθεται πάνω από έναν
  // 640€ επειδή το κλειδί του άρχιζε από «b».
  //
  // ΤΙ ΚΑΝΕΙ ΤΩΡΑ. Πρώτο ό,τι κοστίζει περισσότερο. Το αλφάβητο μένει ΠΙΣΩ από
  // το ποσό, οπότε η σταθερότητα δεν χάνεται — απλώς παύει να αποφασίζει.
  //
  // ΤΟ `undefined` ΠΑΕΙ ΤΕΛΕΥΤΑΙΟ ΚΑΙ ΕΙΝΑΙ ΣΩΣΤΟ. Οσα δεν έχουν ποσό δεν
  // είναι «μηδέν ευρώ»: είναι πράγματα που δεν μετριούνται σε ευρώ. Σε ισοβαρή
  // με κάτι που ΞΕΡΟΥΜΕ ότι κοστίζει, προηγείται το μετρημένο — γιατί γι' αυτό
  // μπορούμε να πούμε στον χρήστη πόσο.
  const byStake = (a: AgendaItem, b: AgendaItem) => {
    const sa = a.stake, sb = b.stake;
    if ((sa == null) !== (sb == null)) return sa == null ? 1 : -1;
    if (sa != null && sb != null && sa !== sb) return sb - sa;
    return a.key.localeCompare(b.key);
  };

  const HORIZON = 30;
  const urgent = (x: AgendaItem) => x.daysLeft != null && x.daysLeft <= HORIZON;
  // ═══ ΤΟ ΕΚΠΡΟΘΕΣΜΟ ΠΡΩΤΟ, ΜΑΖΙ ΤΟ ΧΩΡΙΣ ΗΜΕΡΟΜΗΝΙΑ (κύμα 1) ═════════════
  // Ο ληξιπρόθεσμος λογαριασμός (`pastDue`, χωρίς ημερομηνία) έπεφτε κάτω από
  // δόση που λήγει σε έξι ημέρες, επειδή δεν είχε αριθμό να συγκριθεί. Ό,τι
  // έληξε προηγείται πάντα· ανάμεσά τους, το παλαιότερο πρώτο.
  const late = (x: AgendaItem) => (x.daysLeft != null ? x.daysLeft < 0 : !!x.pastDue);
  const sorted = [...bySubject.values()].sort((a, b) => {
    const la = late(a), lb = late(b);
    if (la !== lb) return la ? -1 : 1;
    if (la && lb && (a.daysLeft == null) !== (b.daysLeft == null)) return a.daysLeft != null ? -1 : 1;
    const ua = urgent(a), ub = urgent(b);
    if (ua !== ub) return ua ? -1 : 1;
    if (ua && ub) return (a.daysLeft as number) - (b.daysLeft as number) || byStake(a, b);
    if (a.weight !== b.weight) return b.weight - a.weight;
    // ΕΞΩ ΑΠΟ ΤΟΝ ΟΡΙΖΟΝΤΑ, Η ΗΜΕΡΟΜΗΝΙΑ ΔΕΝ ΕΙΝΑΙ ΕΠΕΙΓΟΝ.
    // Σε ισοβαρή, ό,τι ΔΕΝ έχει προθεσμία πάει πρώτο: ένα ληξιπρόθεσμο τιμολόγιο
    // ή μια ελλιπής καταχώρηση ισχύει ΤΩΡΑ και θα ισχύει και αύριο, ενώ μια
    // προθεσμία του Δεκεμβρίου μπορεί να περιμένει — και θα ανέβει μόνη της όταν
    // μπει στις 30 ημέρες. Ανάμεσα σε δύο με προθεσμία, η κοντινότερη πρώτη.
    const da = a.daysLeft, db = b.daysLeft;
    if ((da == null) !== (db == null)) return da == null ? -1 : 1;
    if (da != null && db != null && da !== db) return da - db;
    return byStake(a, b);
  });

  // ═══ ΚΑΘΕ ΓΡΑΜΜΗ ΕΧΕΙ ΚΑΠΟΥ ΝΑ ΣΕ ΠΑΕΙ ═══════════════════════════════
  // Οι προθεσμίες του νόμου έρχονταν χωρίς ενέργεια: η «ΕΝΦΙΑ, 8η δόση»
  // καθόταν πρώτη, με αριθμό ημερών αριστερά και τίποτα δεξιά, ενώ όλες οι
  // γραμμές από κάτω είχαν κουμπί. Η ενέργεια μπαίνει ΜΕΤΑ τη συγχώνευση,
  // ώστε όπου ένα insight ξέρει καλύτερο προορισμό, να κρατιέται εκείνος.
  const withAction = sorted.map(it => (it.action || it.origin !== 'obligation' ? it
    : { ...it, action: { label: navLabel('calendar'), tab: 'calendar' } }));

  const limit = input.limit ?? 0;
  return limit > 0 ? withAction.slice(0, limit) : withAction;
}

/** Ό,τι χρειάζεται από μια γραμμή της πρόβλεψης για να δώσει ποσό. */
export interface AmountLine { kind: string; date: string | null; amount: number; certainty: 'actual' | 'expected' }

/**
 * Το ποσό κάθε δόσης ΕΝΦΙΑ, από τις ΙΔΙΕΣ γραμμές που δείχνει η κάρτα «Οι
 * επόμενοι 12 μήνες». Κανένας δεύτερος υπολογισμός: ίδια ημερομηνία, ίδιο ποσό.
 * Όπου δεν βρεθεί γραμμή, η ατζέντα δεν μαντεύει.
 */
export function attachAmounts(
  items: AgendaItem[], lines: readonly AmountLine[],
  /** Το τέλος ανθεκτικότητας του μήνα, όπως το υπολογίζει η δήλωση (`declareMonth().levy`). */
  extra: { levy?: { deadline: string; amount: number } | null } = {},
): AgendaItem[] {
  return items.map(it => {
    if (it.amount || !it.due) return it;
    // ═══ ΚΑΘΕ ΓΡΑΜΜΗ ΧΡΗΜΑΤΩΝ ΕΧΕΙ ΠΟΣΟ Ή ΤΟΝ ΔΡΟΜΟ ΠΡΟΣ ΑΥΤΟ (κύμα 1) ═════
    // Η «Φόρος εισοδήματος, 5η δόση» και το «Τέλος ανθεκτικότητας» έμεναν με
    // κενή τη στήλη του ποσού, ενώ η κάρτα «Δηλώσεις του μήνα» λίγο πιο κάτω
    // έγραφε «32,00€ · έως 30/11/2026». Τώρα: το ποσό όπου η εφαρμογή το ξέρει,
    // αλλιώς η ενέργεια «Ποσό από το εκκαθαριστικό». Ποτέ κενό.
    if (CLIMATE_FEE_ROW.test(it.key)) {
      const l = extra.levy;
      // Το τέλος του προηγούμενου μήνα το ξέρουμε· χωρίς νύχτες είναι μηδέν. Του
      // επόμενου δεν έχει κλείσει ακόμη: η ενέργεια πάει στις διαμονές.
      if (l && l.deadline === it.due) return { ...it, amount: { value: l.amount, estimate: false } };
      if (extra.levy === null && it.daysLeft != null && it.daysLeft <= 31) return { ...it, amount: { value: 0, estimate: false } };
      return { ...it, action: { label: navLabel('clients'), tab: 'clients' } };
    }
    if (INCOME_TAX_ROW.test(it.key)) {
      const t = lines.find(x => x.kind === 'income_tax' && x.date === it.due && x.amount > 0);
      return t ? { ...it, amount: { value: t.amount, estimate: t.certainty !== 'actual' } } : { ...it, action: ENFIA_IMPORT_ACTION };
    }
    if (!ENFIA_PAYMENT_ROW.test(it.key)) return it;
    const l = lines.find(x => x.kind === 'enfia' && x.date === it.due && x.amount > 0);
    // ΧΩΡΙΣ ΠΟΣΟ, Η ΓΡΑΜΜΗ ΛΕΕΙ ΠΩΣ ΒΓΑΙΝΕΙ (17/11/2026). Η «ΕΝΦΙΑ, 8η δόση»
    // έμενε με αριθμό ημερών και ένα βέλος προς το Ημερολόγιο, όπου το ποσό
    // έλειπε ξανά. Τώρα η ενέργεια ανοίγει την εισαγωγή του myAADE.
    return l ? { ...it, amount: { value: l.amount, estimate: l.certainty !== 'actual' } } : { ...it, action: ENFIA_IMPORT_ACTION };
  });
}

/** Το τέλος ανθεκτικότητας, ίδιο κλειδί στην ατζέντα και στο Ημερολόγιο (`tax:str-climate-fee-2026-11`). */
const CLIMATE_FEE_ROW = /^tax:str-climate-fee-/;
/** Η δόση φόρου εισοδήματος, ίδιο κλειδί στην ατζέντα και στο Ημερολόγιο (`tax:income-instalment-2026-5`). */
const INCOME_TAX_ROW = /^tax:income-instalment-/;
/** Η γραμμή πληρωμής ΕΝΦΙΑ, ίδιο κλειδί στην ατζέντα και στο Ημερολόγιο (`tax:enfia-instalment-2026-9`). */
export const ENFIA_PAYMENT_ROW = /^tax:enfia-(first|instalment|last)-/;
/** Ο προορισμός «φέρε το ποσό»: όχι καρτέλα, η εισαγωγή του myAADE (ΕΝΦΙΑ και εκκαθαριστικό φόρου). */
export const ENFIA_IMPORT_TAB = 'enfia-import';
export const ENFIA_IMPORT_LABEL = 'Ποσό από το εκκαθαριστικό';
export const ENFIA_IMPORT_ACTION = { label: ENFIA_IMPORT_LABEL, tab: ENFIA_IMPORT_TAB } as const;
/** Γραμμή ΕΝΦΙΑ χωρίς ποσό, ανοιχτή: εκεί η ενέργεια είναι η πράξη, όχι το ημερολόγιο. */
export const enfiaNeedsAmount = (source: string | null | undefined, amount: number | null | undefined): boolean =>
  !!source && ENFIA_PAYMENT_ROW.test(source) && !(Number(amount) > 0);

/** Πόσα από τη λίστα είναι ήδη ληξιπρόθεσμα — ο αριθμός δίπλα στην κεφαλίδα. */
export function overdueCount(items: AgendaItem[]): number {
  return items.filter(i => itemDue(i).overdue).length;
}

/** Η προθεσμία σε λέξεις. Ποτέ «σε -3 ημέρες». */
// Η ΦΡΑΣΗ ΕΙΝΑΙ Η ΜΙΑ ΤΗΣ ΕΦΑΡΜΟΓΗΣ (lib/facts/deadlines, `dueText`): η ίδια
// προθεσμία έγραφε «3 ημέρες πίσω» εδώ, «πριν 3 ημέρες» στο Ημερολόγιο, «3 ημέρες
// πριν» στην εκτύπωση και «έληξε πριν από 3 ημέρες» στις Εκκρεμότητες.
export function dueLabel(daysLeft: number | null): string | null {
  return dueText(daysLeft);
}

// ── Η ΠΡΟΘΕΣΜΙΑ ΩΣ ΣΤΗΛΗ, ΟΧΙ ΩΣ ΦΡΑΣΗ ────────────────────────────────────
// Το `dueLabel` δίνει μία φράση («22 ημέρες πίσω»), που είναι σωστή αλλά
// αστοίχιστη: σε λίστα δέκα γραμμών κάθε φράση έχει άλλο μήκος και ο αριθμός
// κάθεται κάθε φορά αλλού. Το μάτι δεν μπορεί να συγκρίνει κάθετα και το
// «22 πίσω» δεν ξεχωρίζει με τίποτα από το «σε 204».
//
// Εδώ ο αριθμός βγαίνει χωριστά από τη μονάδα, ώστε η οθόνη να τον στοιχίσει σε
// δική του στήλη με ισοπλατή ψηφία — όπως κάθε οικονομική κατάσταση.
interface DueParts {
  /** Ο αριθμός, ή null όταν δεν υπάρχει προθεσμία ή είναι σήμερα/αύριο. */
  value: number | null;
  /** Η μονάδα κάτω από τον αριθμό («ημέρες πίσω», «ημέρες ακόμη»). */
  unit: string;
  /** Λέξη αντί για αριθμό, όταν ο αριθμός δεν προσθέτει τίποτα. */
  word: string | null;
  overdue: boolean;
}

function dueParts(daysLeft: number | null): DueParts {
  if (daysLeft == null) return { value: null, unit: '', word: null, overdue: false };
  if (daysLeft < 0) {
    const n = Math.abs(daysLeft);
    return { value: n, unit: n === 1 ? 'ημέρα πίσω' : 'ημέρες πίσω', word: null, overdue: true };
  }
  // «σήμερα» και «αύριο» διαβάζονται αμέσως· το «0» και το «1» θέλουν μετάφραση.
  if (daysLeft === 0) return { value: null, unit: '', word: 'σήμερα', overdue: false };
  if (daysLeft === 1) return { value: null, unit: '', word: 'αύριο', overdue: false };
  // «ΑΚΟΜΗ», ΟΠΩΣ ΤΟ ΕΚΠΡΟΘΕΣΜΟ ΛΕΕΙ «ΠΙΣΩ» (αξιολόγηση 2, Μ11). Σκέτο «7 ημέρες»
  // δεν έλεγε αν είναι μπροστά ή πίσω· τη διαφορά την έδειχνε μόνο το βάρος.
  return { value: daysLeft, unit: 'ημέρες ακόμη', word: null, overdue: false };
}

// ΤΟ ΕΠΕΙΓΟΝ ΧΩΡΙΣ ΗΜΕΡΟΜΗΝΙΑ ΓΡΑΦΕΤΑΙ «ΤΩΡΑ», ΤΑ ΥΠΟΛΟΙΠΑ ΜΕΝΟΥΝ ΚΕΝΑ. Κάθε
// insight έβγαινε «χωρίς προθεσμία», ακόμη κι ο ληξιπρόθεσμος λογαριασμός:
// η στήλη του χρόνου έλεγε το αντίθετο από τον τίτλο της γραμμής.
function itemDue(it: Pick<AgendaItem, 'daysLeft' | 'pastDue'>): DueParts {
  if (it.daysLeft == null && it.pastDue) return { value: null, unit: '', word: 'τώρα', overdue: true };
  return dueParts(it.daysLeft);
}

// ═══ ΜΙΑ ΕΠΙΚΕΦΑΛΙΔΑ ΑΝΑ ΗΜΕΡΟΜΗΝΙΑ (κριτική σχεδίασης, 10/12/2026) ═════════
// Η στήλη του χρόνου έγραφε τον ίδιο αριθμό ημερών σε τρεις συνεχόμενες γραμμές. Οι
// γραμμές της ίδιας ημέρας μπαίνουν πλέον κάτω από μία επικεφαλίδα και η
// στήλη έφυγε. Η σειρά των ομάδων είναι η σειρά της πρώτης γραμμής τους, άρα η
// προτεραιότητα της λίστας μένει όπως ήταν.
type DueKey = Pick<AgendaItem, 'daysLeft'> & Partial<Pick<AgendaItem, 'pastDue'>>;

export function dueHeading(it: DueKey): string {
  const d = it.daysLeft;
  if (d == null) return it.pastDue ? 'Τώρα' : 'Χωρίς ημερομηνία';
  if (d < 0) return -d === 1 ? 'Πριν από 1\u00a0ημέρα' : `Πριν από ${-d}\u00a0ημέρες`;
  if (d === 0) return 'Σήμερα';
  if (d === 1) return 'Αύριο';
  return `Σε ${d}\u00a0ημέρες`;
}

export interface DueGroup<T> { key: string; late: boolean; items: T[] }

export function groupByDue<T extends DueKey>(items: readonly T[], opts: { lateTogether?: boolean } = {}): DueGroup<T>[] {
  const groups: DueGroup<T>[] = [];
  for (const it of items) {
    const late = it.daysLeft == null ? !!it.pastDue : it.daysLeft < 0;
    // Με `lateTogether` ό,τι έληξε μπαίνει σε ΜΙΑ ομάδα: κάθε γραμμή λέει
    // ήδη την ημερομηνία της («Έληξε 20/11/2026»), η επικεφαλίδα δεν την ξαναλέει.
    const key = opts.lateTogether && late ? 'late' : it.daysLeft == null ? (it.pastDue ? 'now' : 'none') : `d${it.daysLeft}`;
    const g = groups.find(x => x.key === key);
    if (g) g.items.push(it); else groups.push({ key, late, items: [it] });
  }
  return groups;
}

/**
 * Η ΠΡΟΫΠΟΘΕΣΗ ΑΠΟ ΤΗ ΣΗΜΕΙΩΣΗ ΤΟΥ ΗΜΕΡΟΛΟΓΙΟΥ, ΧΩΡΙΣ ΝΕΟ ΚΕΙΜΕΝΟ (κριτική σχεδίασης
 * r7). Η δόση του φόρου εισοδήματος αφορά ολόκληρη τη δήλωση του ιδιοκτήτη και η
 * εφαρμογή δεν ξέρει αν υπάρχει· η γραμμή μένει, με την πρόταση «Αφορά μόνο…» που
 * γράφει ήδη το ημερολόγιο (lib/tax/greekTaxCalendar.ts).
 */
export function withCondition(it: AgendaItem, source: readonly { id: string; note: string }[]): AgendaItem {
  if (!/^tax:income-instalment-/.test(it.key)) return it;
  // Η σημείωση της γραμμής είναι κομμένη (`shortNote`)· η προϋπόθεση διαβάζεται από την πλήρη.
  const full = source.find(o => `tax:${o.id}` === it.key)?.note ?? it.note;
  const m = /Αφορά μόνο[^·.]*/.exec(full);
  return m ? { ...it, condition: `${m[0].trim()}.` } : it;
}

// ═══════════════════════════════════════════════════════════════════════════
// ΚΥΜΑ 1: ΜΙΑ ΠΗΓΗ ΠΡΟΘΕΣΜΙΩΝ ΓΙΑ ΤΗΝ ΑΤΖΕΝΤΑ ΚΑΙ ΤΟ ΗΜΕΡΟΛΟΓΙΟ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΦΑΙΝΟΤΑΝ (πάγκος, 24/11/2026). Η Επισκόπηση έγραφε «ΕΝΦΙΑ, 9η δόση · Σε 6
// ημέρες» και το κελί της 30ής Νοεμβρίου στο Ημερολόγιο ήταν άδειο. Το
// Ημερολόγιο έδειχνε μόνο ό,τι είχε γραφτεί στον πίνακα γεγονότων, δηλαδή ό,τι
// είχε προλάβει να γράψει ο συγχρονισμός ή κάποιο από τα έξι κουμπιά «τράβα».
//
// ΤΙ ΚΑΝΕΙ ΤΩΡΑ. Οι προθεσμίες που βγαίνουν από δεδομένα (φόροι, ενοίκιο,
// δόσεις δανείου, απλήρωτοι λογαριασμοί) παράγονται εδώ, με το ΙΔΙΟ κλειδί
// `source` που γράφει ο συγχρονισμός. Το Ημερολόγιο τις ενώνει με τα
// αποθηκευμένα (`mergeDerived`): όπου υπάρχει αποθηκευμένο γεγονός με το ίδιο
// κλειδί, νικά εκείνο, γιατί κρατά ό,τι άλλαξε ο χρήστης. Το παράγωγο μένει
// μόνο για ανάγνωση ώσπου να το επεξεργαστεί κάποιος· τότε γράφεται.
//
// ΟΙ ΚΡΑΤΗΣΕΙΣ ΠΕΡΝΟΥΝ ΜΟΝΟ ΟΤΑΝ ΔΟΘΟΥΝ: το Ημερολόγιο τις ζωγραφίζει ήδη ζωντανές
// ως μπάρες διαμονής από τον πίνακα των διαμονών.
// ═══════════════════════════════════════════════════════════════════════════

/** Από πού ήρθε ένα γεγονός, σε μία λέξη για την ετικέτα της ημέρας. */
export type SourceTag = 'aade' | 'lease' | 'bill' | 'loan' | 'booking' | 'maintenance';

export const SOURCE_TAG_LABEL: Record<SourceTag, string> = {
  aade: 'ΑΑΔΕ', lease: 'Μίσθωση', bill: 'Λογαριασμός', loan: 'Δάνειο', booking: 'Κράτηση', maintenance: 'Συντήρηση',
};

export function sourceTag(source: string | null | undefined): SourceTag | null {
  const s = String(source ?? '');
  if (s.startsWith('tax:')) return 'aade';
  if (s.startsWith('tenant:') || s.startsWith('rent_payment:')) return 'lease';
  if (s.startsWith('maintenance')) return 'maintenance';
  if (s === 'bills' || s.startsWith('bill:')) return 'bill';
  if (s.startsWith('loan_schedule:') || s === 'loan') return 'loan';
  if (s.startsWith('booking:')) return 'booking';
  return null;
}

export type DerivedEvent = EventDraft & {
  source: string; tag: SourceTag;
  /** Η σειρά που, αν καλύπτει την ίδια ημέρα, είναι ήδη αυτό το γεγονός (εκπρόθεσμο ενοίκιο → `tenant:<id>:rent_due`). */
  series?: string;
};

export interface DerivedInput {
  /** Σήμερα, Αθήνα, «YYYY-MM-DD». */
  today: string;
  profile: PropertyTaxProfile;
  /**
   * Ό,τι διαβάζει ο συγχρονισμός των φορολογικών (lib/calendar/taxSync):
   * οι αποθηκευμένες γραμμές `tax:` (για την κατάστασή τους), οι δόσεις και τα
   * σύνολα των εκκαθαριστικών ΕΝΦΙΑ και τα έτη χωρίς φόρο εισοδήματος. Χωρίς
   * αυτά, το ημερολόγιο θα έδειχνε δόσεις που ο συγχρονισμός δεν γράφει.
   */
  tax?: {
    stored?: readonly { source?: string | null; status?: string | null }[];
    enfiaInstalments?: Readonly<Record<number, number>>;
    enfiaTotals?: Readonly<Record<number, number>>;
    incomeTaxNil?: readonly number[];
  };
  tenants?: readonly { id: string; full_name?: string | null; monthly_rent?: number | null; rent_due_day?: number | null; lease_end?: string | null }[];
  bills?: readonly { id: string; name?: string | null; type?: string | null; category?: string | null; amount?: number | null; paid?: boolean | null; due_date?: string | null }[];
  /** Οι εργασίες συντήρησης με προθεσμία. */
  maintenance?: readonly { id: string; title?: string | null; due_date?: string | null; completed?: boolean | null }[];
  /** Οι περίοδοι ενοικίου: όσες έληξαν απλήρωτες γίνονται εκπρόθεσμες στη δική τους ημέρα. */
  rentPeriods?: readonly { id: string | null; tenant_id?: string | null; amount?: number | null; due_date?: string | null; paid?: boolean | null; period_month?: number | null; period_year?: number | null }[];
  /** Η μηνιαία δόση ήδη υπολογισμένη (`loanInstalment`), όπως στο πλακίδιο «Δόση δανείου». */
  loans?: readonly { bank?: string | null; start_date?: string | null; years?: number | null; monthly: number }[];
  /** Πόσους μήνες μπροστά γράφονται οι δόσεις του δανείου. */
  loanMonths?: number;
  /** Οι κρατήσεις, για όποιον δεν τις ζωγραφίζει ήδη ως μπάρες (ίδια κλειδιά με τον συγχρονισμό). */
  stays?: readonly StayInput[];
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;
const pad2 = (n: number) => String(n).padStart(2, '0');
/** Η επόμενη ημέρα πληρωμής από σήμερα, κλειδωμένη στο τέλος του μήνα. */
function nextDueDay(today: string, day: number): string {
  const y = +today.slice(0, 4), m = +today.slice(5, 7);
  const at = (yy: number, mm: number) => {
    const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
    return `${yy}-${pad2(mm)}-${pad2(Math.min(Math.max(1, day), last))}`;
  };
  const here = at(y, m);
  return here >= today.slice(0, 10) ? here : (m === 12 ? at(y + 1, 1) : at(y, m + 1));
}
const bankSlug = (bank: string | null | undefined) => {
  const b = String(bank ?? '').trim();
  return (b || 'γενικό').toLowerCase().replace(/\s+/g, '_').slice(0, 40);
};

/** Το όνομα του λογαριασμού: ο πάροχος, αλλιώς το είδος του (Ρεύμα, Νερό). */
function billTitle(b: { name?: string | null; type?: string | null; category?: string | null }): string {
  const n = String(b.name ?? '').trim();
  if (n) return n;
  for (const raw of [b.category, b.type]) { const l = raw ? categoryLabel(raw) : ''; if (l && l !== raw) return l; }
  return categoryLabel(b.category || b.type || 'bills');
}

/** Όλες οι προθεσμίες που προκύπτουν από τα δεδομένα του ακινήτου. */
export function derivedDeadlines(input: DerivedInput): DerivedEvent[] {
  const today = String(input.today).slice(0, 10);
  if (!ISO_DAY.test(today)) return [];
  const out: DerivedEvent[] = [];

  // ── Φόροι: Η ΙΔΙΑ ΣΥΝΑΡΤΗΣΗ ΜΕ ΤΟΝ ΣΥΓΧΡΟΝΙΣΜΟ (αξιολόγηση PR 747) ─────────
  // Χωρίς τις δόσεις του εκκαθαριστικού, ένας ΕΝΦΙΑ σε τρεις δόσεις έβγαζε στο
  // ημερολόγιο και την 4η ως την 12η: δόσεις που δεν υπάρχουν. Το `taxEventsToWrite` είναι αυτό που γράφει ο
  // συγχρονισμός, με τα ίδια δεδομένα· δίνει και τα ποσά των δόσεων ΕΝΦΙΑ.
  const tx = input.tax ?? {};
  for (const d of taxEventsToWrite(today, input.profile, tx.stored ?? [],
    { enfiaInstalments: tx.enfiaInstalments ?? {}, incomeTaxNil: tx.incomeTaxNil ?? [] }, { enfiaTotals: tx.enfiaTotals ?? {} })) {
    out.push({ ...d, source: d.source as string, tag: 'aade' });
  }

  // ── Ενοίκιο: μία μηνιαία σειρά, ίδια με τον συγχρονισμό του ενοικιαστή ───
  for (const t of input.tenants || []) {
    if (!t.id || !(Number(t.monthly_rent) > 0)) continue;
    const end = t.lease_end && ISO_DAY.test(t.lease_end) ? t.lease_end.slice(0, 10) : null;
    const first = nextDueDay(today, Number(t.rent_due_day) || 1);
    if (end && first > end) continue;
    out.push({
      source: `tenant:${t.id}:rent_due`, tag: 'lease', category: 'financial',
      title: `Λήξη πληρωμής ενοικίου, ${t.full_name || 'ενοικιαστής'}`,
      event_date: first, amount: Number(t.monthly_rent), priority: 'medium', status: 'pending',
      recurring: true, recurring_interval: 'monthly', recurrence_until: end,
      notes: 'Μηνιαία υπενθύμιση είσπραξης. Η πληρωμή καταγράφεται στους «Ενοικιαστές», ενότητα «Πληρωμές».',
    });
  }
  // ── Λήξη μίσθωσης, με το κλειδί του συγχρονισμού του ενοικιαστή ─────────
  for (const t of input.tenants || []) {
    const end = t.lease_end && ISO_DAY.test(t.lease_end) ? t.lease_end.slice(0, 10) : null;
    if (!t.id || !end || end < today) continue;
    out.push({
      source: `tenant:${t.id}:lease_end`, tag: 'lease', category: 'contract',
      title: `Λήξη μίσθωσης, ${t.full_name || 'ενοικιαστής'}`, event_date: end,
      amount: null, priority: 'high', status: 'pending', notes: null,
    });
  }
  // ── Εκπρόθεσμο ενοίκιο: κάθε περίοδος που έληξε απλήρωτη, στη δική της ημέρα ──
  const tenantName = new Map((input.tenants || []).map(t => [t.id, t.full_name || '']));
  for (const r of input.rentPeriods || []) {
    const due = r.due_date && ISO_DAY.test(r.due_date) ? r.due_date.slice(0, 10) : null;
    if (!r.id || r.paid || !due || due >= today || !(Number(r.amount) > 0)) continue;
    const who = tenantName.get(r.tenant_id ?? '') || '';
    const period = r.period_month ? `Ενοίκιο ${monthGen(r.period_month - 1)}` : 'Ενοίκιο';
    out.push({
      source: `rent_payment:${r.id}`, tag: 'lease', category: 'financial',
      ...(r.tenant_id ? { series: `tenant:${r.tenant_id}:rent_due` } : {}),
      title: who ? `${period}, ${who}` : period, event_date: due,
      amount: Number(r.amount), priority: 'high', status: 'pending', notes: null,
    });
  }
  // ── Συντήρηση: οι ανοιχτές εργασίες με προθεσμία ─────────────────────────
  for (const m of input.maintenance || []) {
    const due = m.due_date && ISO_DAY.test(m.due_date) ? m.due_date.slice(0, 10) : null;
    if (!m.id || m.completed || !due) continue;
    out.push({
      source: `maintenance:${m.id}`, tag: 'maintenance', category: 'maintenance',
      title: m.title || 'Εργασία συντήρησης', event_date: due,
      amount: null, priority: 'medium', status: 'pending', notes: null,
    });
  }

  // ── Απλήρωτοι λογαριασμοί, στη δική τους ημερομηνία ──────────────────────
  for (const b of input.bills || []) {
    if (!b.id || b.paid || !b.due_date || !ISO_DAY.test(b.due_date)) continue;
    out.push({
      source: `bill:${b.id}`, tag: 'bill', category: 'bills',
      // ΠΟΤΕ ΣΚΕΤΟ «ΛΟΓΑΡΙΑΣΜΟΣ»: πέντε όμοιες γραμμές δεν λένε ποια είναι το ρεύμα.
      title: billTitle(b), event_date: b.due_date.slice(0, 10),
      amount: Number(b.amount) > 0 ? Number(b.amount) : null, priority: 'medium', status: 'pending', notes: null,
    });
  }

  // ── Δόσεις δανείου: οι επόμενοι μήνες, από την ημέρα έναρξης ────────────
  const horizon = input.loanMonths ?? 12;
  for (const l of input.loans || []) {
    const start = l.start_date && ISO_DAY.test(l.start_date) ? l.start_date.slice(0, 10) : null;
    const total = Math.round((Number(l.years) || 0) * 12);
    if (!start || !(l.monthly > 0) || total <= 0) continue;
    const bank = String(l.bank ?? '').trim();
    const src = `loan_schedule:${bankSlug(bank)}`;
    const dates = instalmentDates(start, total).filter(d => d >= today).slice(0, horizon);
    for (const d of dates) {
      out.push({
        source: src, tag: 'loan', category: 'financial', title: bank ? `Δόση δανείου, ${bank}` : 'Δόση δανείου',
        event_date: d, amount: l.monthly, priority: 'high', status: 'pending', notes: null,
      });
    }
  }
  // ── Κρατήσεις: άφιξη και αναχώρηση, με τα κλειδιά `booking:<id>:in|out` ────
  for (const b of buildBookingEvents([...(input.stays || [])])) {
    if (b.event_date >= today) out.push({ ...b, source: b.source as string, tag: 'booking' });
  }
  return out;
}

/**
 * Πότε δύο γεγονότα είναι το ίδιο. Οι σειρές που γράφει ο συγχρονισμός με ΕΝΑ
 * κλειδί για πολλές ημέρες (δόσεις δανείου, λογαριασμοί) κρίνονται ανά ημέρα·
 * όλα τα άλλα, από το κλειδί μόνο.
 */
export function dedupeKey(source: string | null | undefined, date: string): string {
  const s = String(source ?? '');
  return s.startsWith('loan_schedule:') || s === 'bills' ? `${s}@${date.slice(0, 10)}` : s;
}

/** Τα αποθηκευμένα πρώτα· τα παράγωγα μόνο όπου δεν υπάρχει ήδη γεγονός. */
type MergeRow = {
  id?: string; source?: string | null; event_date: string; title: string; status?: string | null;
  recurring?: boolean | null; recurring_interval?: string | null; recurrence_until?: string | null;
  recurrence_count?: number | null; recurrence_exdates?: unknown;
};
/** Αν κάποια από τις σειρές πέφτει μέσα στο [from, to], με τις εξαιρέσεις και τη λήξη της. */
function seriesHits(rows: readonly MergeRow[], from: string, to: string): boolean {
  const live = rows.filter(r => r.status !== 'cancelled').map((r, i) => ({ ...r, id: r.id ?? `m${i}` }));
  return expandRecurring(live, from, to).length > 0;
}
const monthEnd = (day: string) => {
  const y = +day.slice(0, 4), m = +day.slice(5, 7);
  return `${day.slice(0, 7)}-${pad2(new Date(Date.UTC(y, m, 0)).getUTCDate())}`;
};

export function mergeDerived<S extends MergeRow>(
  stored: readonly S[], derived: readonly DerivedEvent[],
): (S | (DerivedEvent & { _derived: true }))[] {
  // ΜΙΑ ΗΜΕΡΑ ΤΗΣ ΣΕΙΡΑΣ ΔΕΝ ΕΙΝΑΙ Η ΣΕΙΡΑ (αξιολόγηση PR 747). Μια πληρωμένη
  // ημέρα ενοικίου γραμμένη με το κλειδί της σειράς έσβηνε όλους τους
  // επόμενους μήνες. Τη σειρά την αντικαθιστά μόνο αποθηκευμένη ΣΕΙΡΑ· μια
  // μεμονωμένη ημέρα την εξαιρεί από τη σειρά.
  const recurringDerived = new Set(derived.filter(d => d.recurring).map(d => d.source));
  const keys = new Set<string>();
  const oneOffDays = new Map<string, string[]>();
  for (const e of stored) {
    if (!e.source) continue;
    if (recurringDerived.has(e.source) && !e.recurring) {
      oneOffDays.set(e.source, [...(oneOffDays.get(e.source) ?? []), e.event_date.slice(0, 10)]);
      continue;
    }
    keys.add(dedupeKey(e.source, e.event_date));
  }
  // Ο λογαριασμός που ο παλιός συγχρονισμός έγραψε ως σειρά «bills» (με
  // μετακινημένη ημέρα) ταυτίζεται με τον τίτλο του, ΑΝ η σειρά έχει εμφάνιση
  // στον μήνα του λογαριασμού. Μια παλιά γραμμή με το ίδιο όνομα δεν κρύβει
  // τους πραγματικούς λογαριασμούς των επόμενων μηνών (επαναξιολόγηση PR 747).
  const billRows = (title: string) => stored.filter(e => e.source === 'bills' && e.title.trim().toLowerCase() === title);
  const sameBill = (d: DerivedEvent) => {
    const rows = billRows(d.title.trim().toLowerCase());
    return rows.length > 0 && seriesHits(rows, `${d.event_date.slice(0, 7)}-01`, monthEnd(d.event_date));
  };
  const dayTitle = new Set(stored.map(e => `${e.event_date.slice(0, 10)}|${e.title.trim().toLowerCase()}`));
  const kept = derived
    .filter(d => !keys.has(dedupeKey(d.source, d.event_date))
      && !dayTitle.has(`${d.event_date}|${d.title.trim().toLowerCase()}`)
      && !(d.source.startsWith('bill:') && sameBill(d)))
    .map(d => {
      const ex = oneOffDays.get(d.source);
      return { ...d, ...(ex ? { recurrence_exdates: [...(d.recurrence_exdates ?? []), ...ex] } : {}), _derived: true as const };
    });
  // ΤΟ ΙΔΙΟ ΕΝΟΙΚΙΟ ΜΙΑ ΦΟΡΑ (επαναξιολόγηση PR 747). Η εκπρόθεσμη περίοδος
  // είναι ήδη η εμφάνιση της σειράς του ενοικιαστή στην ίδια ημέρα: η σειρά τη
  // δείχνει ως εκπρόθεσμη (απλήρωτη, με ημέρα που πέρασε). Μένει μόνη της μόνο
  // όταν καμία σειρά, αποθηκευμένη ή παράγωγη, δεν καλύπτει την ημέρα.
  const covering = (key: string): MergeRow[] => [
    ...stored.filter(e => e.source === key && e.recurring),
    ...kept.filter(e => e.source === key && e.recurring),
  ];
  const extra = kept.filter(d => !(d.series && seriesHits(covering(d.series), d.event_date, d.event_date)));
  return [...stored, ...extra];
}

/**
 * Η ολοκλήρωση μιας ημέρας παράγωγης σειράς: η σειρά γράφεται ολόκληρη με
 * την ημέρα εξαιρεμένη και η ημέρα γράφεται χωριστά, πληρωμένη. Ίδια λογική με
 * την εικονική εμφάνιση αποθηκευμένης σειράς στο Ημερολόγιο.
 */
export function completionRows(d: DerivedEvent, occ: string, status: 'paid' | 'pending' = 'paid'): EventDraft[] {
  const base: EventDraft = {
    title: d.title, category: d.category, event_date: d.event_date, amount: d.amount ?? null,
    priority: d.priority, notes: d.notes ?? null, source: d.source,
  };
  return [
    { ...base, status: 'pending', recurring: true, recurring_interval: d.recurring_interval ?? 'monthly', recurrence_until: d.recurrence_until ?? null, recurrence_exdates: [...(d.recurrence_exdates ?? []), occ] },
    { ...base, event_date: occ, status, recurring: false, recurring_interval: null },
  ];
}

// ── Η ΕΤΙΚΕΤΑ ΤΟΥ ΕΚΠΡΟΘΕΣΜΟΥ ─────────────────────────────────────────────
/** «Έληξε 20/11/2026» για ό,τι έληξε με γνωστή ημερομηνία· αλλιώς τίποτα. */
export function overdueTag(it: Pick<AgendaItem, 'due' | 'daysLeft'>): string | null {
  return it.due && it.daysLeft != null && it.daysLeft < 0 ? `Έληξε ${grDate(it.due)}` : null;
}

// ── Η ΛΗΓΜΕΝΗ ΔΗΛΩΣΗ ΔΙΑΜΟΝΗΣ ──────────────────────────────────────────────
// Η κάρτα «Δηλώσεις του μήνα» έγραφε «έληξε 20/11/2026» με κόκκινο, ενώ η
// ατζέντα πάνω από αυτήν είχε μόνο την ΕΠΟΜΕΝΗ δήλωση, «σε 27 ημέρες». Η
// ληγμένη έρχεται από την ίδια μηχανή με την κάρτα (lib/stays/declareMonth).
export function declarationAgenda(
  m: { groups: readonly { deadline: string; overdue: boolean; stays: readonly unknown[] }[]; count?: number; levy?: unknown }, today: string,
): AgendaItem[] {
  const late = m.groups.filter(g => g.overdue);
  if (!late.length) return [];
  // Η ημερομηνία της κάρτας «Δηλώσεις του μήνα» (DeclareMonthCard): η πιο
  // πρόσφατη προθεσμία που έληξε. Δύο οθόνες, μία ημερομηνία.
  const first = [...late].sort((a, b) => b.deadline.localeCompare(a.deadline))[0];
  const n = late.reduce((s, g) => s + g.stays.length, 0);
  return [{
    key: 'stays:declare-overdue',
    title: `Δήλωση βραχυχρόνιας διαμονής, ${n} ${n === 1 ? 'διαμονή' : 'διαμονές'}`,
    note: '', due: first.deadline, daysLeft: toDaysLeft(first.deadline, today),
    action: null, origin: 'obligation', weight: PRIORITY_WEIGHT.critical,
  }];
}

// ── ΔΙΑΠΙΣΤΩΣΕΙΣ ΠΟΥ ΔΕΝ ΕΙΝΑΙ ΠΡΟΘΕΣΜΙΕΣ ─────────────────────────────────
const NOT_A_DEADLINE = new Set(['loan-cash-negative']);

/** Η διαπίστωση του δανείου, για το πλακίδιο «Δόση δανείου» της Επισκόπησης. */
export function loanTileNote(insights: readonly InsightLike[]): { text: string; amount: number | null } | null {
  const i = insights.find(x => x.id === 'loan-cash-negative');
  return i ? { text: i.title, amount: i.stake ?? null } : null;
}

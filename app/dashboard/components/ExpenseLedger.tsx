'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΔΑΠΑΝΕΣ — μία λίστα.
//
// ΤΙ ΑΝΤΙΚΑΘΙΣΤΑ: τρία κουμπιά («Λογαριασμοί», «Λοιπές δαπάνες»,
// «Προϋπολογισμός»), εκ των οποίων το πρώτο έκρυβε άλλες επτά υποκαρτέλες. Ο
// ιδιοκτήτης που ήθελε να γράψει 80 ευρώ έκανε τρία κλικ πριν δει πεδίο και
// διάλεγε ανάμεσα σε δύο φόρμες με διαφορετικά πεδία για το ίδιο πράγμα.
//
// Η ΑΡΧΗ: ο λογαριασμός δεν είναι άλλο πράγμα από τη δαπάνη. Είναι δαπάνη που
// δεν την έχεις πληρώσει ακόμη. Γι' αυτό εδώ υπάρχει ΜΙΑ λίστα, όπου ο
// απλήρωτος λογαριασμός είναι απλώς γραμμή με ημερομηνία λήξης.
//
// ΓΙΑΤΙ ΚΑΤΑ ΜΗΝΑ ΚΑΙ ΟΧΙ ΚΑΤΑ ΚΑΤΗΓΟΡΙΑ: κανείς δεν ρωτά «πόσα έδωσα σε
// συντήρηση» πριν ρωτήσει «πόσα έδωσα τον Ιούλιο». Ο μήνας είναι ο τρόπος που
// σκέφτεται κανείς τα χρήματά του, γιατί μηνιαία μπαίνει το ενοίκιο και
// μηνιαία έρχονται οι λογαριασμοί. Η κατηγορία είναι φίλτρο, όχι σκελετός.
//
// ΤΡΙΑ ΝΟΥΜΕΡΑ, ΟΧΙ ΕΞΙ. Η παλιά οθόνη είχε έξι πλακίδια στην κορυφή, μετά
// άλλες τέσσερις κάρτες με τα ίδια νούμερα αλλιώς και ξανά σύνολα στο τέλος
// του πίνακα. Όταν όλα φωνάζουν, τίποτα δεν ακούγεται.
//
// ΛΕΞΙΛΟΓΙΟ: κανένας λογιστικός όρος στην επιφάνεια. Όχι «καθολικό», όχι
// «εγγραφή», όχι «παραστατικό». Ο ιδιοκτήτης δεν είναι λογιστής και δεν θέλει
// να γίνει.
// ═══════════════════════════════════════════════════════════════════════════

import { Dots } from '@/components/DotRow';
import { teamSay } from '@/lib/core/dbError';
import { useState, useEffect, useCallback, useMemo, useRef, useId, type ReactNode } from 'react';
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events';
import { createClient } from '@/lib/supabase/client';
import * as expenseStore from '@/lib/data/expenses'
import * as billStore from '@/lib/data/bills'
import { ledgerSource } from '@/lib/data/ledgerSource'
import ExpenseCompare from './ExpenseCompare';
import type { Spend } from '@/lib/expenses/compare';
import { T, TT, fe, fn, Btn, LinkBtn, EmptyState, Modal, Skeleton, ABSENT_DATE, Disclosure, Segmented } from '@/components/Theme';
import { Section, Figures, Figure } from '@/components/Paper';

type LedgerSeg = 'open' | 'all' | 'overdue' | 'pending' | 'buckets';
import {
  ChevronRight, Search, Check, CalendarClock, TrendingUp, Pencil, Trash2, Receipt, Zap, Droplet, Flame, Thermometer, Wifi, Building2, ShieldCheck,
  Lock, Repeat, Wrench, Plug, Sparkles, Sprout, ArrowUpDown, Snowflake, Waves, Bug, Hammer, Landmark, Scale,
  Ruler, Handshake, Percent, PaintRoller, Refrigerator, Armchair, type LucideIcon,
} from 'lucide-react';
import { ActionMenu } from '@/components/ActionMenu';
import { notify, notifyError } from '@/components/toastBus';
import { confirmDialog } from '@/components/ConfirmDialog';
import { saved } from '@/components/dbWrite';
import {
  mergeLedger, ledgerTotal, groupByMonth, openMonths, NO_TITLE, entryName,
  type LedgerEntry, type LedgerBill, type LedgerExpense,
} from '@/lib/expenses/ledger';
import { parseExclusions, countsIn, setCounts, type ExclusionMap } from '@/lib/expenses/exclusions';
import * as settings from '@/lib/data/settings';
import { categoryLabel, resolveCategory, BY_SLUG, CATEGORIES } from '@/lib/expenses/taxonomy';
import { missingThisMonth, cadenceLabel } from '@/lib/expenses/expected';
import { priceChanges } from '@/lib/expenses/priceChange';
import { planBillPayment, planUndoPayment, type BillToPay, type PaidRecord } from '@/lib/expenses/pay';
import { TAP_UNDO_MS } from './rentPaid';
import { hintAction } from '@/lib/expenses/hints';
import * as hintStore from '@/lib/data/categoryHints';
import { PAID_BY_OPTIONS, SHARED_SCOPES, DEFAULT_SHARE_PERCENT } from '@/lib/expenses/sharing';
import { CustomSelect, DatePicker, Toggle } from './UIComponents';
import { InfoHint } from './InfoHint';
import { athensToday, athensMonth, daysUntil } from '@/lib/core/time';
import { matchesLedgerFilter, isOverdue, isPendingNotOverdue, type LedgerFilter } from '@/lib/expenses/attention';
import { monthYearLabel, monthNom } from '@/lib/core/months';
import { UNPAID_LABEL, UNPAID_PARTS } from '@/lib/facts/labels';
import { afmDigits, isValidAfm, parseAmount } from '@/lib/core/greek';
import { Dictation } from '@/components/dictation/MicButton';
import { useAppEn } from '@/lib/i18n/appEn';
import { inboxLinkOpen } from '@/lib/nav/inboxLink';
import { openBillsFirst, nextUp, nextUpTile } from '@/lib/expenses/openFirst';
import type { ExpensesEn } from '@/lib/i18n/en/app/expenses';

interface Props {
  propertyId: string;
  userId: string;
  /** Ενεργό πλάνο: ορίζει πόσες γραμμές δέχεται η μαζική καταχώρηση. */
  /** Ανοίγει το υπάρχον παράθυρο σάρωσης της εφαρμογής. */
  onScan?: () => void;
  /**
   * Νόνσο που ανοίγει τη χειροκίνητη φόρμα από έξω. Αλλάζει τιμή, ανοίγει η
   * φόρμα· δεν είναι boolean, γιατί ένα boolean δεν μπορεί να ζητήσει δεύτερο
   * άνοιγμα αφού ο χρήστης κλείσει τη φόρμα με το χέρι.
   */
  openAddNonce?: number;
  /**
   * Το τελευταίο αίτημα που άνοιξε ήδη φόρμα, κρατημένο από τη σελίδα. Χωρίς
   * αυτό, η πρώτη τιμή του μετρητή θεωρείται πάντα ιδωμένη.
   */
  handledAddNonce?: number;
  /** Το καθολικό λέει στη σελίδα ότι το αίτημα άνοιξε φόρμα. */
  onAddHandled?: (nonce: number) => void;
  /**
   * Η ουρά των εισερχομένων, κάτω από τα τρία νούμερα. Ερχόταν ΠΡΙΝ από τον
   * τίτλο της οθόνης: ο τίτλος «Δαπάνες» έπεφτε τρίτος, εφτακόσια
   * εικονοστοιχεία κάτω, κάτω από μια κάρτα email και μια γραμμή τράπεζας.
   */
  inbox?: ReactNode;
  /** Πόσα νέα έχει η ουρά (email + myDATA): μαζί με τα πάγια που λείπουν και
   *  τις χρεώσεις που άλλαξαν γίνονται το «N νέα» της γραμμής «Εισερχόμενα». */
  inboxCount?: number;
  /** Αυξάνεται όταν τα Εισερχόμενα καταχώρησαν γραμμή: ξαναδιαβάζει χωρίς να
   *  ξαναχτιστεί, ώστε η ανοιχτή ουρά να μη κλείνει μετά από κάθε καταχώρηση. */
  reloadNonce?: number;
  /** Η γραμμή φαίνεται και με μηδέν νέα, όταν μέσα της ζει κάτι μόνιμο (τράπεζα). */
  inboxAlways?: boolean;
  /** Αλλάζει όταν κάτι ζητά τα Εισερχόμενα ανοιχτά (σύνδεση myDATA από Επισκόπηση, ⌘K, Ρυθμίσεις). */
  inboxOpenKey?: number;
  /** Η «Νέα δαπάνη» της καρτέλας: κάθεται στη σειρά των φίλτρων, δεξιά, όχι σε δική της σειρά. */
  newAction?: ReactNode;
  /**
   * ΤΟ ΦΙΛΤΡΟ ΕΡΧΕΤΑΙ ΚΑΙ ΑΠΟ ΕΞΩ (13/11/2026). Τα τσιπ «Χρειάζονται εσένα» του
   * Προϋπολογισμού ανοίγουν τη λίστα ήδη φιλτραρισμένη: ληξιπρόθεσμα, εκκρεμή
   * ή οι κατηγορίες σε υπέρβαση. Χωρίς ελεγκτή, το φίλτρο ζει εδώ.
   */
  filter?: LedgerFilter | null;
  onFilterChange?: (f: LedgerFilter | null) => void;
}


// ═══ Η ΧΡΟΝΙΑ ΓΡΑΦΕΤΑΙ ΠΑΝΤΑ ΣΤΗΝ ΚΕΦΑΛΙΔΑ ΤΟΥ ΜΗΝΑ ═══════════════════════
// Η κεφαλίδα έγραφε σκέτο «ΔΕΚΕΜΒΡΙΟΣ» όταν ο μήνας ανήκε στην τρέχουσα χρονιά.
// Με τη λίστα ανοιχτή ως την πρώτη καταχώρηση, δύο «ΔΕΚΕΜΒΡΙΟΣ» κάθονται ο ένας
// κάτω από τον άλλο και δεν ξεχωρίζουν. Η χρονιά μπαίνει ΜΟΝΟ εδώ: η κεφαλίδα
// είναι κολλημένη στην κορυφή όσο κυλάς μέσα στον μήνα της, οπότε φαίνεται σε
// κάθε γραμμή χωρίς να τυπωθεί σε καθεμιά τους.
//
// Και δεν γράφεται δεύτερη φορά εδώ: ο πυρήνας έχει ήδη το «Ιανουάριος 2026»
// από «2026-01», με τα ονόματα των μηνών σε ένα σημείο.

/** «24/07» για φέτος, «24/07/25» για παλιότερα. Η χρονιά μπαίνει μόνο όταν μετρά. */
const shortDate = (d: string): string => {
  if (!d) return ABSENT_DATE;
  const [y, m, day] = d.split('-');
  const sameYear = String(new Date().getFullYear()) === y;
  return sameYear ? `${day}/${m}` : `${day}/${m}/${y.slice(2)}`;
};

/**
 * «σε 4 ημέρες», «σήμερα», «πριν 3 ημέρες». Ο χρήστης μετρά σε ημέρες, όχι σε
 * ημερομηνίες. Ελληνική ημέρα και η λέξη «ημέρες», όπως το ταμείο και η
 * ατζέντα: με την ώρα του περιηγητή, η ίδια προθεσμία έπεφτε μία ημέρα αλλού.
 */
const dueText = (due: string): { text: string; late: boolean } => {
  const days = daysUntil(due) ?? 0;
  if (days < 0) return { text: days === -1 ? 'έληξε χθες' : `έληξε πριν από ${-days} ημέρες`, late: true };
  if (days === 0) return { text: 'λήγει σήμερα', late: true };
  if (days === 1) return { text: 'λήγει αύριο', late: false };
  return { text: `λήγει σε ${days} ημέρες`, late: false };
};

/**
 * Καθαρή ανάγνωση: παίρνει δεδομένα, δεν αγγίζει state.
 *
 * Είναι έξω από το component επίτηδες. Όσο η φόρτωση ζούσε μέσα σε useCallback
 * που καλούσε setState, το effect φαινόταν να ενημερώνει state συγχρόνως και ο
 * React το σημείωνε ως αλυσιδωτό render. Χωρισμένο έτσι, το «τι φέρνω» δεν
 * ξέρει τίποτα για το «πού το βάζω» και δοκιμάζεται χωρίς React.
 */
async function fetchLedger(
  supabase: ReturnType<typeof createClient>, propertyId: string, userId: string,
): Promise<{ bills: LedgerBill[]; expenses: LedgerExpense[] }> {
  // ΜΙΑ ΑΝΑΓΝΩΣΗ ΜΕ ΤΑ ΤΣΙΠ ΤΟΥ ΠΡΟΫΠΟΛΟΓΙΣΜΟΥ (lib/data/ledgerSource): όσα
  // μετρά το «2 εκκρεμούν» είναι ακριβώς όσα δείχνει εδώ το φίλτρο.
  const r = await ledgerSource(supabase, propertyId, userId);
  return { bills: r.bills, expenses: r.expenses };
}

/**
 * ΤΑ ΑΓΓΛΙΚΑ (lib/i18n/en/app/expenses.ts). Τα ποσά και οι ημερομηνίες δεν
 * αλλάζουν: η αγγλική εφαρμογή τα γράφει όπως η ελληνική (lib/i18n/en/app/format.ts).
 * Το όνομα μιας γραμμής μένει ό,τι έγραψε ο χρήστης· μόνο η ετικέτα κατηγορίας
 * της ταξινομίας, όταν μπαίνει στη θέση του, μεταφράζεται.
 */
const nameIn = (E: ExpensesEn | null, e: Parameters<typeof entryName>[0]): string => {
  const n = entryName(e);
  return E && n === categoryLabel(e.category) ? E.categoryEn(e.category) : n;
};
const dueIn = (E: ExpensesEn | null, due: string) => (E ? E.due(daysUntil(due) ?? 0) : dueText(due));

/** «1 ανεξόφλητη», «4 ανεξόφλητες»: η ίδια λέξη με το πλακίδιο, το φίλτρο και τον Προϋπολογισμό. */
const unpaidBillsLabel = (n: number): string =>
  `${n} ${n === 1 ? 'ανεξόφλητη' : 'ανεξόφλητες'}`;

export default function ExpenseLedger({ propertyId, userId, onScan, openAddNonce, handledAddNonce, onAddHandled, inbox, inboxCount = 0, reloadNonce = 0, inboxAlways = false, inboxOpenKey = 0, filter: filterProp, onFilterChange, newAction }: Props) {
  // Μία φορά, στην προσάρτηση: ο σύνδεσμος ζήτησε ανοιχτά Εισερχόμενα (lib/nav/inboxLink.ts).
  const [inboxRequested] = useState(() => typeof window !== 'undefined' && inboxLinkOpen(window.location.search));
  const [ownFilter, setOwnFilter] = useState<LedgerFilter | null>(null);
  const filter = filterProp !== undefined ? filterProp : ownFilter;
  const setFilter = onFilterChange ?? setOwnFilter;
  // «Όλες» ΜΟΝΟ ΜΕ ΡΗΤΗ ΕΠΙΛΟΓΗ. Με ανεξόφλητες, η λίστα ανοίγει στις «Ανοιχτές».
  const [showAll, setShowAll] = useState(false);
  // Οσες πληρώθηκαν σε αυτή την επίσκεψη: μένουν ορατές με «Πληρώθηκε ✓».
  // Κλειδί ο λογαριασμός ή η δαπάνη, γιατί μετά την πληρωμή η γραμμή αλλάζει κλειδί.
  const [justPaid, setJustPaid] = useState<ReadonlySet<string>>(() => new Set());
  const wasJustPaid = useCallback((e: LedgerEntry) =>
    (!!e.billId && justPaid.has(`b:${e.billId}`)) || (!!e.expenseId && justPaid.has(`x:${e.expenseId}`)), [justPaid]);
  // Ένα instance ανά component. Χωρίς useMemo, κάθε render έφτιαχνε νέο client
  // και το κανάλι realtime ξαναδενόταν χωρίς λόγο.
  const supabase = useMemo(() => createClient(), []);
  // Τα αγγλικά των δαπανών, ή `null` στα ελληνικά (lib/i18n/appEn.tsx).
  const E = useAppEn('expenses');
  const unpaidN = (n: number) => (E ? E.unpaid(n) : unpaidBillsLabel(n));
  const [loading, setLoading] = useState(!!propertyId);
  const [bills, setBills] = useState<LedgerBill[]>([]);
  const [expenses, setExpenses] = useState<LedgerExpense[]>([]);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  // ── ΤΟ ΤΕΤΑΡΤΟ ΠΛΑΚΙΔΙΟ ΤΗΣ ΣΑΡΩΣΗΣ («ΧΕΙΡΟΚΙΝΗΤΑ») ΦΤΑΝΕΙ ΩΣ ΕΔΩ ────────
  // Ιδωμένο είναι το τελευταίο αίτημα που άνοιξε ήδη φόρμα, ώστε η φόρμα να
  // μην ανοίγει μόνη της κάθε φορά που φορτώνει η καρτέλα.
  //
  // ΓΙΑΤΙ ΟΧΙ Η ΠΡΩΤΗ ΤΙΜΗ. Ετσι ήταν και το «Γράψε το χειροκίνητα» δεν άνοιγε
  // τίποτα όταν ο χρήστης ερχόταν από άλλη καρτέλα: οι Δαπάνες στήνονταν μαζί
  // με το νέο αίτημα, το έπαιρναν ως ήδη ιδωμένο και έδειχναν τη λίστα.
  //
  // ΓΙΑΤΙ ΟΧΙ ΣΕ useEffect. Ήταν ένα effect που καλούσε `setAdding` και ένα
  // ref για να αγνοηθεί η πρώτη εκτέλεση. Ο κανόνας `set-state-in-effect` το
  // σημείωνε ως ΣΦΑΛΜΑ και είχε δίκιο: το effect τρέχει ΜΕΤΑ τη ζωγραφική,
  // οπότε ο χρήστης έβλεπε μια απόδοση χωρίς τη φόρμα και μετά τη φόρμα να
  // εμφανίζεται. Η προσαρμογή κατάστασης όταν αλλάζει μια ιδιότητα γίνεται
  // στην απόδοση: το React ξαναποδίδει αμέσως, πριν βγει τίποτα στην οθόνη.
  const [seenNonce, setSeenNonce] = useState(handledAddNonce ?? openAddNonce);
  if (openAddNonce !== seenNonce) {
    setSeenNonce(openAddNonce);
    setAdding(true);
  }
  // Η σελίδα μαθαίνει μετά τη ζωγραφική ότι το αίτημα εξυπηρετήθηκε· στην
  // απόδοση θα ήταν ενημέρωση άλλου component και το React το απαγορεύει.
  useEffect(() => {
    if (seenNonce !== undefined && seenNonce !== handledAddNonce) onAddHandled?.(seenNonce);
  }, [seenNonce, handledAddNonce, onAddHandled]);
  // Ο σπόρος της φόρμας, όταν η καταχώρηση ξεκινά από γραμμή που «λείπει».
  const [seed, setSeed] = useState<AddSeed | undefined>(undefined);
  const [busy, setBusy] = useState<string | null>(null);
  // Ποια δαπάνη είναι ανοιχτή για επεξεργασία. Κρατιέται το αναγνωριστικό και
  // όχι αντίγραφο της γραμμής: μετά την αποθήκευση η λίστα ξαναφορτώνεται και
  // ένα αντίγραφο θα έδειχνε τα παλιά δεδομένα αν ο χρήστης ξανάνοιγε αμέσως.
  const [editingId, setEditingId] = useState<string | null>(null);
  /** Ανοιχτό ιστορικό: κλειστό ξεκινά, ανοίγει με το «Περισσότερα» κάτω δεξιά. */
  const [wholeHistory, setWholeHistory] = useState(false);

  // ═══════════════════════════════════════════════════════════════════════
  // Η ΣΥΓΚΡΙΣΗ ΜΗΝΑ ΔΙΑΒΑΖΕΙ ΤΑ ΙΔΙΑ ΔΕΔΟΜΕΝΑ — ΔΕΝ ΞΑΝΑΡΩΤΑ ΤΗ ΒΑΣΗ
  //
  // ΤΙ ΕΙΧΕ ΣΥΜΒΕΙ: η δοκιμασμένη μηχανή (lib/expenses/compare.ts, 55 έλεγχοι)
  // και η οθόνη της (ExpenseCompare) είχαν συνδεθεί στο TabExpenses.tsx — 1.556
  // γραμμές που ΔΕΝ ΤΙΣ ΕΙΣΑΓΕΙ ΚΑΝΕΝΑΣ. Το page.tsx φορτώνει TabFinances, που
  // φορτώνει αυτό το αρχείο. Άρα η απάντηση στην κεντρική ερώτηση του χρήστη
  // («ξόδεψα περισσότερα;») δεν έφτανε σε κανέναν.
  //
  // ΓΙΑΤΙ ΕΔΩ ΚΑΙ ΟΧΙ ΣΤΟ TabFinances: εκεί θα χρειαζόταν δεύτερο ερώτημα στη
  // βάση για τα ίδια ακριβώς έξοδα. Δύο ερωτήματα σημαίνουν δύο πηγές που
  // μπορούν να διαφωνήσουν — και το μοτίβο αυτό είναι η ρίζα των αντιφάσεων που
  // βρήκε ο έλεγχος. Ένα ερώτημα, ένα σύνολο, μία απάντηση.
  //
  // Η ΜΗΧΑΝΗ ΔΕΝ ΕΦΕΥΡΙΣΚΕΙ: αν ο μήνας είναι ημιτελής το λέει με μέρες, αν η
  // βάση σύγκρισης είναι μηδέν δεν δείχνει ποσοστό και όταν δεν υπάρχει τίποτα
  // να πει επιστρέφει κενό — οπότε η κάρτα δεν εμφανίζεται καθόλου.
  // ═══════════════════════════════════════════════════════════════════════
  // ═══ ΤΙ ΜΕΤΡΑ ΣΤΑ ΣΤΑΤΙΣΤΙΚΑ, ΔΙΑΒΑΣΜΕΝΟ ΕΔΩ ══════════════════════════════
  // Ο κανόνας ζει στη ρύθμιση «budgets» του ακινήτου, γιατί εκεί τον έγραφε ως
  // τώρα ο προϋπολογισμός. ΔΕΝ αντιγράφεται σε δεύτερη θέση: η οθόνη διαβάζει
  // το ίδιο αντικείμενο και γράφει πίσω σε αυτό, ώστε οι δύο οθόνες να μη
  // μπορούν ποτέ να διαφωνήσουν για το ποια δαπάνη μετρά.
  //
  // Ολόκληρο το αντικείμενο κρατιέται, όχι μόνο οι εξαιρέσεις: μέσα του ζουν
  // και οι στόχοι ανά κατηγορία. Γράψιμο μόνο του `__excluded` θα έσβηνε τους
  // στόχους του χρήστη χωρίς να το πει κανείς.
  const [budgetsRow, setBudgetsRow] = useState<Record<string, unknown>>({});
  const excl = useMemo<ExclusionMap>(() => parseExclusions(budgetsRow.__excluded), [budgetsRow]);
  const counts = useCallback((e: { billId: string | null; expenseId: string | null }) => countsIn(excl, e), [excl]);

  const load = useCallback(async () => {
    if (!propertyId) return;
    try {
      const [r, b] = await Promise.all([
        fetchLedger(supabase, propertyId, userId),
        settings.section<Record<string, unknown>>(supabase, propertyId, 'budgets', userId),
      ]);
      setBills(r.bills);
      setExpenses(r.expenses);
      setBudgetsRow(b ?? {});
    } catch { /* η οθόνη δείχνει κενή κατάσταση, όχι σφάλμα */ }
    finally { setLoading(false); }
  }, [supabase, propertyId, userId]);

  /**
   * Ο διακόπτης μιας γραμμής, γραμμένος στη βάση.
   *
   * Η ΟΘΟΝΗ ΑΛΛΑΖΕΙ ΑΜΕΣΩΣ ΚΑΙ Η ΓΡΑΦΗ ΑΚΟΛΟΥΘΕΙ. Ο χρήστης πατά έναν διακόπτη:
   * αν περίμενε το δίκτυο για να τον δει να γυρίζει, θα τον πατούσε δεύτερη φορά.
   * Η αποτυχία δεν σιωπά — το κοινό `saved` βγάζει μήνυμα.
   */
  const setEntryCounts = useCallback(async (e: { billId: string | null; expenseId: string | null }, on: boolean) => {
    const next = { ...budgetsRow, __excluded: JSON.stringify(setCounts(excl, e, on)) };
    setBudgetsRow(next);
    await saved('Η αλλαγή δεν αποθηκεύτηκε', settings.put(supabase, propertyId, userId, 'budgets', next));
  }, [budgetsRow, excl, supabase, propertyId, userId]);

  useEffect(() => {
    if (!propertyId) return;
    // alive: αν ο χρήστης αλλάξει ακίνητο όσο τρέχει το αίτημα, η απάντηση του
    // προηγούμενου δεν επιτρέπεται να γράψει πάνω στη λίστα του επόμενου.
    let alive = true;
    Promise.all([
      fetchLedger(supabase, propertyId, userId),
      settings.section<Record<string, unknown>>(supabase, propertyId, 'budgets', userId),
    ])
      .then(([r, b]) => { if (!alive) return; setBills(r.bills); setExpenses(r.expenses); setBudgetsRow(b ?? {}); })
      .catch(() => { /* κενή κατάσταση */ })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [supabase, propertyId, userId]);

  // Σε επόμενο βήμα, όπως η ζωντανή ενημέρωση από κάτω: όχι setState μέσα στο effect.
  useEffect(() => {
    if (reloadNonce === 0) return;
    const t = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(t);
  }, [reloadNonce, load]);

  // Ζωντανή ενημέρωση: μια δαπάνη που μπαίνει από τη σάρωση ή από άλλη οθόνη
  // εμφανίζεται εδώ χωρίς να χρειαστεί ανανέωση.
  useEffect(() => {
    if (!propertyId) return;
    const ch = supabase.channel(`ledger_${propertyId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses', filter: `property_id=eq.${propertyId}` }, () => { void load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bills', filter: `property_id=eq.${propertyId}` }, () => { void load(); })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [supabase, propertyId, load]);

  const { entries, duplicates } = useMemo(() => mergeLedger(bills, expenses), [bills, expenses]);

  // ═══ Η ΣΥΓΚΡΙΣΗ ΕΒΛΕΠΕ ΑΛΛΟ ΣΥΝΟΛΟ ΑΠΟ ΤΗΝ ΙΔΙΑ ΤΗΝ ΟΘΟΝΗ ΠΟΥ ΤΗ ΦΙΛΟΞΕΝΕΙ
  //
  // ΤΟ ΣΦΑΛΜΑ, ΜΕΤΡΗΜΕΝΟ ΣΤΟΝ ΠΑΓΚΟ. Τον Αύγουστο 2026 η κάρτα της σύγκρισης
  // έγραφε 228,00€ σε γράμματα ύψους 28 και τετρακόσια εξήντα εικονοστοιχεία
  // πιο κάτω το πλακίδιο «Μηνιαίες δαπάνες» έγραφε 273,00€, με την κεφαλίδα
  // «ΑΥΓΟΥΣΤΟΣ 2026» της λίστας να συμφωνεί με το δεύτερο. Ιδιος μήνας, ίδια
  // οθόνη, δύο σύνολα. Ο χρήστης δεν έχει τρόπο να μαντέψει ποιο ισχύει.
  //
  // Η ΑΙΤΙΑ. Ο πίνακας χτιζόταν από τις `expenses` και μόνο, ενώ κάθε άλλο
  // νούμερο της οθόνης βγαίνει από τα `entries`, δηλαδή από τη συγχώνευση
  // λογαριασμών και δαπανών. Η διαφορά είναι ακριβώς οι απλήρωτοι λογαριασμοί.
  // Το σχόλιο από πάνω υποσχόταν «ένα ερώτημα, ένα σύνολο, μία απάντηση» και
  // κρατούσε το πρώτο σκέλος: ένα ερώτημα όντως γινόταν. Απλώς μετά η σύγκριση
  // πετούσε τη μισή απάντηση.
  //
  // ΚΑΙ ΔΕΝ ΗΤΑΝ ΜΟΝΟ ΤΟ ΣΥΝΟΛΟ. Οι απλήρωτοι λογαριασμοί δεν έφταναν ποτέ στο
  // «Πού πήγε η διαφορά»: ο λογαριασμός ρεύματος που οφείλεις είναι ακριβώς η
  // γραμμή που εξηγεί γιατί ο μήνας βγήκε ακριβότερος· ήταν η μόνη που δεν
  // μπορούσε να εμφανιστεί εκεί.
  // ΚΑΙ Η ΣΥΓΚΡΙΣΗ ΣΕΒΕΤΑΙ ΤΟΝ ΔΙΑΚΟΠΤΗ. Ο διακόπτης λέει «Μετρά στα στατιστικά»:
  // αν η κάρτα «τι άλλαξε αυτόν τον μήνα» συνέχιζε να μετρά τη γραμμή, η ετικέτα
  // θα ήταν ψέμα και ο χρήστης θα κυνηγούσε μια διαφορά που ο ίδιος είχε βγάλει.
  const spends: Spend[] = useMemo(() => entries
    .filter(e => e.amount > 0 && !!e.date && countsIn(excl, e))
    .map(e => ({
      date: e.date,
      amount: e.amount,
      category: e.category || 'other',
      // Ο μπαλαντέρ ΔΕΝ είναι τίτλος. Περασμένος αυτούσιος, η μηχανή έβγαζε
      // «η αύξηση οφείλεται σε έκτακτη δαπάνη: Χωρίς περιγραφή».
      title: e.title === NO_TITLE ? undefined : e.title,
      recurring: e.recurring,
    })), [entries, excl]);

  // Η γραμμή που επεξεργάζεται, από την ΙΔΙΑ λίστα που δείχνει η οθόνη. Αν η
  // δαπάνη διαγραφεί από άλλη συσκευή όσο το παράθυρο είναι ανοιχτό, το
  // realtime ξαναφορτώνει, η γραμμή δεν βρίσκεται και το παράθυρο κλείνει μόνο
  // του αντί να αποθηκεύσει σε αναγνωριστικό που δεν υπάρχει πια.
  const editingRow = useMemo(
    () => (editingId ? expenses.find(x => x.id === editingId) ?? null : null), [expenses, editingId]);

  const todayIso = athensToday();
  const hasOpen = entries.some(e => !e.paid);
  // Οι «Ανοιχτές» είναι η προεπιλογή όποτε υπάρχουν, χωρίς αναζήτηση ή άλλο φίλτρο.
  const openView = !filter && !showAll && !q.trim() && (hasOpen || justPaid.size > 0);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const base = filter ? entries.filter(e => matchesLedgerFilter(e, filter, todayIso)) : entries;
    if (!needle) return base;
    return base.filter(e =>
      e.title.toLowerCase().includes(needle) ||
      categoryLabel(e.category).toLowerCase().includes(needle) ||
      (e.vendor || '').toLowerCase().includes(needle));
  }, [entries, q, filter, todayIso]);

  const months = useMemo(() => openView
    ? [{ month: 'open', total: 0, entries: openBillsFirst(entries, todayIso, wasJustPaid) }]
    : groupByMonth(filtered), [filtered, openView, entries, todayIso, wasJustPaid]);

  // Ο μήνας έρχεται από την Αθήνα, όχι από το ρολόι του περιηγητή· γράφεται
  // ΜΙΑ φορά: τον διαβάζουν και τα τρία νούμερα της κορυφής και το τι φαίνεται
  // από τη λίστα. Δύο κλήσεις θα ήταν δύο πηγές χρόνου στην ίδια οθόνη.
  const thisMonth = athensMonth();

  // ═══ ΚΑΙ Η ΣΥΓΚΡΙΣΗ ΔΙΑΒΑΖΕΙ ΤΟ ΙΔΙΟ ΡΟΛΟΙ ════════════════════════════════
  // Η κάρτα έπαιρνε το «σήμερα» από το `new Date()` του περιηγητή, ενώ κάθε
  // άλλο νούμερο αυτής της οθόνης το παίρνει από την Αθήνα. Χρήστης σε άλλη
  // ζώνη ώρας, την πρώτη ή την τελευταία μέρα του μήνα, έβλεπε την κάρτα να
  // συγκρίνει ΑΛΛΟΝ μήνα από αυτόν που μετρούσαν τα πλακίδια από κάτω της.
  // Μεσημέρι και όχι μεσάνυχτα: η ώρα δεν χρησιμοποιείται πουθενά, αλλά στα
  // μεσάνυχτα μια αλλαγή θερινής ώρας μπορεί να γυρίσει την ημερομηνία πίσω.
  const athensDay = athensToday();
  const compareToday = useMemo(() => new Date(`${athensDay}T12:00:00`), [athensDay]);

  // ── ΜΠΡΟΣΤΑ Ο ΜΗΝΑΣ ΠΟΥ ΤΡΕΧΕΙ. ΤΟ ΙΣΤΟΡΙΚΟ ΠΙΣΩ ΑΠΟ ΕΝΑ ΠΑΤΗΜΑ ──────────
  //
  // Ο κανόνας για το ΠΟΙΟΙ μήνες ανοίγουν χωρίς πάτημα ζει στον πυρήνα, με τους
  // ελέγχους του: εδώ μένει μόνο το τι κάνει η οθόνη με την απάντηση.
  //
  // ΟΣΟ ΨΑΧΝΕΙ, ΤΙΠΟΤΑ ΔΕΝ ΚΡΥΒΕΤΑΙ. Αναζήτηση που δείχνει μόνο τα ευρήματα του
  // τρέχοντος μήνα απαντά ψέματα στο ερώτημα «πού πήγαν τα λεφτά της ΔΕΗ». Με
  // κείμενο στο πεδίο, η λίστα είναι πάντα ολόκληρη.
  // Με φίλτρο, όπως με αναζήτηση: όλη η λίστα, όχι μόνο ο τρέχων μήνας.
  const searching = q.trim().length > 0 || !!filter || openView;
  const current = useMemo(() => openMonths(months, thisMonth), [months, thisMonth]);
  const shown = wholeHistory || searching ? months : current;
  /** Πόσες δαπάνες μένουν πίσω από το «Περισσότερα». Μηδέν σημαίνει: κανένα κουμπί. */
  const olderCount = useMemo(
    () => months.filter(m => !current.includes(m)).reduce((n, m) => n + m.entries.length, 0),
    [months, current]);

  // ── ΤΑ ΤΡΙΑ ΝΟΥΜΕΡΑ ──────────────────────────────────────────────────────
  // ═══ ΤΑ ΔΥΟ ΣΥΝΟΛΑ ΜΕΤΡΟΥΝ ΟΣΑ ΜΕΤΡΑΝΕ ══════════════════════════════════════
  // Το «Ανεξόφλητα» ΔΕΝ φιλτράρεται και είναι απόφαση: μια εξαιρεμένη γραμμή δεν
  // παύει να είναι λογαριασμός που δεν πληρώθηκε. Η εξαίρεση λέει «μη μου τη
  // μετράς στα στατιστικά», όχι «δεν την οφείλω» — και ένα ποσό που λείπει από
  // τα ανεξόφλητα είναι λογαριασμός που ξεχνιέται.
  // ═══ ΤΑ ΣΥΝΟΛΑ ΕΙΝΑΙ ΧΡΗΜΑΤΑ, Ο ΔΙΑΚΟΠΤΗΣ ΕΙΝΑΙ ΓΙΑ ΤΑ ΣΤΑΤΙΣΤΙΚΑ ══════════
  // Το «Δαπάνες 2026» έβγαζε 10.128,50€ ενώ η Επισκόπηση, οι Αποδόσεις και η
  // Λογιστική έγραφαν 10.159,70€ για το ίδιο ακίνητο: ένας λογαριασμός νερού
  // 31,20€ είχε σημανθεί «εκτός στατιστικών» και έλειπε ΜΟΝΟ από εδώ. Η εξαίρεση
  // λέει «μη μου τη μετράς στις συγκρίσεις», όχι «δεν την πλήρωσα». Τα σύνολα
  // μετρούν κάθε κίνηση· η σύγκριση μηνών και οι μέσοι όροι σέβονται τον
  // διακόπτη. Και το πόσο έμεινε εκτός γράφεται κάτω από το σύνολο.
  const monthTotal = useMemo(
    () => ledgerTotal(entries.filter(e => e.date.startsWith(thisMonth))), [entries, thisMonth]);
  const unpaid = useMemo(() => entries.filter(e => !e.paid), [entries]);
  const upcoming = useMemo(() => nextUp(entries, athensToday()), [entries]);
  const monthUnpaid = useMemo(() => unpaid.filter(e => e.date.startsWith(thisMonth)).length, [unpaid, thisMonth]);
  const unpaidTotal = useMemo(() => ledgerTotal(unpaid), [unpaid]);
  const overdueN = useMemo(() => entries.filter(e => isOverdue(e, todayIso)).length, [entries, todayIso]);
  const pendingN = useMemo(() => entries.filter(e => isPendingNotOverdue(e, todayIso)).length, [entries, todayIso]);
  // ═══ Η ΧΡΟΝΙΑ ΕΒΓΑΙΝΕ ΑΠΟ ΤΟ ΡΟΛΟΙ ΤΟΥ ΠΕΡΙΗΓΗΤΗ, Ο ΜΗΝΑΣ ΑΠΟ ΤΗΝ ΑΘΗΝΑ.
  // Δύο πηγές χρόνου στην ίδια σειρά τριών πλακιδίων. Την παραμονή της
  // Πρωτοχρονιάς, χρήστης σε άλλη ζώνη ώρας έβλεπε μήνα μιας χρονιάς και σύνολο
  // άλλης. Η `athensMonth()` δίνει «2026-08», οπότε η χρονιά είναι τα τέσσερα
  // πρώτα ψηφία της: ίδια πηγή, μία αλήθεια. Και υπολογίζεται μία φορά αντί για
  // κάθε απόδοση, όπως ήδη γίνεται με τα άλλα δύο.
  const yearTotal = useMemo(
    () => ledgerTotal(entries.filter(e => e.date.startsWith(thisMonth.slice(0, 4)))), [entries, thisMonth]);
  const yearExcluded = useMemo(
    () => ledgerTotal(entries.filter(e => e.date.startsWith(thisMonth.slice(0, 4)) && !countsIn(excl, e))), [entries, thisMonth, excl]);

  // ── ΤΙ ΣΥΝΗΘΩΣ ΘΑ ΕΙΧΕ ΕΡΘΕΙ ΚΑΙ ΛΕΙΠΕΙ ──────────────────────────────────
  // Ο πυρήνας το έγραφε ρητά: «καμία αυτόματη ανανέωση δεν υπάρχει». Ο
  // ιδιοκτήτης δήλωνε τη ΔΕΗ πάγιο και μετά την ξαναέγραφε μόνος του κάθε μήνα,
  // ενώ η εφαρμογή ήξερε από το ιστορικό ότι έρχεται. Εδώ της επιτρέπεται να το
  // πει — χωρίς να γράψει τίποτα: μια εγγραφή με ποσό που μαντεύτηκε μολύνει τα
  // ίδια τα νούμερα που πάνε στον λογιστή.
  const missing = useMemo(() => missingThisMonth(entries, new Date()), [entries]);

  // ── ΤΙ ΑΚΡΙΒΥΝΕ ──────────────────────────────────────────────────────────
  // Ζητήθηκε «μία φορά τον μήνα να ελέγχουμε Netflix, Spotify, Disney+ για
  // αλλαγές τιμών». Κατάλογος τιμών της αγοράς θα ήταν το ίδιο λάθος με τα
  // τιμολόγια ρεύματος: τιμές τρίτων που παλιώνουν σιωπηλά και απάντηση σε
  // λάθος ερώτηση. Ο ιδιοκτήτης δεν ρωτά πόσο κάνει το Netflix — ρωτά γιατί
  // χρεώθηκε τρία ευρώ παραπάνω. Αυτό το ξέρουμε από τα ΔΙΚΑ ΤΟΥ δεδομένα και
  // είναι γεγονός, όχι εκτίμηση.
  const changed = useMemo(() => priceChanges(entries, new Date()), [entries]);

  // «Θέλουν ματιά»: διπλές γραμμές και όσες δεν έχουν αναγνωρίσιμη κατηγορία.
  // Δεν είναι σφάλμα του χρήστη και δεν παρουσιάζεται ως τέτοιο: είναι δουλειά
  // πέντε δευτερολέπτων που κάνει τα υπόλοιπα νούμερα να στέκουν.
  const needsEye = useMemo(
    () => [...duplicates, ...entries.filter(e => !resolveCategory(e.category))],
    [duplicates, entries]);

  // ── ΔΙΑΓΡΑΦΗ ΜΙΑΣ ΓΡΑΜΜΗΣ ─────────────────────────────────────────────────
  //
  // Η ΕΡΩΤΗΣΗ ΟΝΟΜΑΖΕΙ ΤΟ ΠΟΣΟ ΚΑΙ ΤΗΝ ΗΜΕΡΟΜΗΝΙΑ. Ενα «Είσαι σίγουρος;» δεν
  // βοηθά κανέναν: ο χρήστης δεν αμφιβάλλει για τη βούλησή του, αμφιβάλλει για
  // το ΠΟΙΑ γραμμή πάτησε. Η επιβεβαίωση απαντά σε αυτό.
  const removeExpense = async (e: LedgerEntry) => {
    if (!e.expenseId) return;
    if (!await confirmDialog(E ? {
      title: E.deleteConfirm.title(e.amount), message: E.deleteConfirm.message(nameIn(E, e), shortDate(e.date)),
      confirmLabel: E.deleteConfirm.confirm, cancelLabel: E.deleteConfirm.cancel, tone: 'negative',
    } : {
      title: `Διαγραφή δαπάνης ${fe(e.amount)};`,
      message: `«${entryName(e)}» της ${shortDate(e.date)}.\nΗ γραμμή φεύγει οριστικά από τον Προϋπολογισμό, τη Λογιστική και τον φάκελο του λογιστή. Δεν αναιρείται.`,
      confirmLabel: 'Διαγραφή',
      tone: 'negative',
    })) return;
    setBusy(e.key);
    const ok = await saved('Η δαπάνη δεν διαγράφηκε', expenseStore.remove(supabase, e.expenseId));
    setBusy('');
    if (!ok) return;
    await load();
    notify(E ? E.deleted : 'Η δαπάνη διαγράφηκε');
  };

  // ── Ο ΛΟΓΑΡΙΑΣΜΟΣ ΕΧΕΙ ΚΙ ΑΥΤΟΣ «⋯» (έλεγχος βαθμολόγησης, 16/12/2026) ──────
  // Στο τηλέφωνο οι γραμμές λογαριασμών (Νερό, Ρεύμα) έμεναν χωρίς «⋯», δίπλα
  // σε δαπάνες που το είχαν. Ο λογαριασμός δεν έχει φόρμα δαπάνης· έχει διαγραφή.
  const removeBill = async (e: LedgerEntry) => {
    if (!e.billId) return;
    if (!await confirmDialog(E ? {
      title: E.billDeleteConfirm.title(e.amount), message: E.billDeleteConfirm.message(nameIn(E, e), shortDate(e.date)),
      confirmLabel: E.deleteConfirm.confirm, cancelLabel: E.deleteConfirm.cancel, tone: 'negative',
    } : {
      title: `Διαγραφή λογαριασμού ${fe(e.amount)};`,
      message: `«${entryName(e)}» της ${shortDate(e.date)}.\nΟ λογαριασμός φεύγει οριστικά. Δεν αναιρείται.`,
      confirmLabel: 'Διαγραφή',
      tone: 'negative',
    })) return;
    setBusy(e.key);
    const ok = await saved('Ο λογαριασμός δεν διαγράφηκε', billStore.remove(supabase, e.billId));
    setBusy('');
    if (!ok) return;
    await load();
    notify(E ? E.billDeleted : 'Ο λογαριασμός διαγράφηκε');
  };

  // Η ΑΝΑΙΡΕΣΗ ΓΥΡΙΖΕΙ ΜΟΝΟ Ο,ΤΙ ΕΓΡΑΨΕ ΤΟ ΠΑΤΗΜΑ (lib/expenses/pay.ts, `planUndoPayment`).
  const undoPaid = async (r: PaidRecord) => {
    const u = planUndoPayment(r);
    try {
      if (u.bill) { const { error } = await billStore.update(supabase, u.bill.id, u.bill.patch); if (error) throw error; }
      if (u.removeExpenseIds.length) { const { error } = await expenseStore.remove(supabase, u.removeExpenseIds); if (error) throw error; }
      for (const id of u.unpayExpenseIds) { const { error } = await expenseStore.update(supabase, id, { paid: false }); if (error) throw error; }
      setJustPaid(prev => { const n = new Set(prev); if (r.billId) n.delete(`b:${r.billId}`); if (r.expenseId) n.delete(`x:${r.expenseId}`); return n; });
    } catch (err) { notifyError(teamSay(err) ?? (E ? E.undoFailed : 'Η αναίρεση δεν έγινε. Δοκίμασε ξανά.')); }
    await load();
  };

  const markPaid = async (e: LedgerEntry) => {
    setBusy(e.key);
    const record: PaidRecord = { billId: e.billId ?? null, expenseId: e.billId ? null : (e.expenseId ?? null), insertedExpenseId: null, linkedBefore: [] };
    try {
      if (e.billId) {
        // ΜΙΑ ΑΠΟΦΑΣΗ, ΚΟΙΝΗ ΜΕ ΤΗΝ ΟΘΟΝΗ ΛΟΓΑΡΙΑΣΜΩΝ (lib/expenses/pay.ts).
        // Εδώ η δαπάνη γραφόταν ΧΩΡΙΣ expense_group — και το isGroupDeductible
        // επιστρέφει false για κενή ομάδα. Ο ίδιος λογαριασμός εξέπιπτε αν τον
        // πλήρωνες από τους Λογαριασμούς και ΔΕΝ εξέπιπτε από εδώ.
        const linkedBefore = await expenseStore.paidOfBill(supabase, e.billId);
        const linked = linkedBefore.length > 0;
        const billRow = await billStore.one<BillToPay>(supabase, e.billId, 'id,name,amount,category,paid_by,share_percent,share_note');
        const plan = planBillPayment(
          billRow ?? { id: e.billId, name: e.title, amount: e.amount, category: e.category },
          { propertyId, userId, nowIso: new Date().toISOString(), hasLinkedExpense: linked },
        );
        const { error: bErr } = await billStore.update(supabase, e.billId, plan.bill);
        if (bErr) throw bErr;
        if (plan.linkedExpenseUpdate) {
          const { error } = await expenseStore.updateByBill(supabase, e.billId, plan.linkedExpenseUpdate);
          if (error) throw error;
        } else if (plan.newExpense) {
          // Με το αναγνωριστικό πίσω: η «Αναίρεση» σβήνει ΑΥΤΗ τη γραμμή, καμία άλλη.
          const { data, error } = await expenseStore.addRow(supabase, plan.newExpense);
          if (error) throw error;
          record.insertedExpenseId = data?.id ?? null;
        }
        record.linkedBefore = linkedBefore;
      } else if (e.expenseId) {
        // Το try/catch από πάνω κάνει τη δουλειά του μόνο αν κάτι ΠΕΤΑΞΕΙ και το
        // Supabase δεν πετά. Χωρίς αυτή τη γραμμή, η δαπάνη έμενε απλήρωτη και η
        // οθόνη έλεγε «Μπήκε ως πληρωμένο».
        const { error } = await expenseStore.update(supabase, e.expenseId, { paid: true });
        if (error) throw error;
      }
      setJustPaid(prev => new Set([...prev, ...(e.billId ? [`b:${e.billId}`] : []), ...(e.expenseId ? [`x:${e.expenseId}`] : [])]));
      // ΜΕ «ΑΝΑΙΡΕΣΗ», ΟΠΩΣ ΤΟ «ΠΛΗΡΩΘΗΚΕ» ΤΗΣ ΕΠΙΣΚΟΠΗΣΗΣ (rentPaid.ts): το ✓
      // είναι ένα πάτημα χωρίς ερώτηση, οπότε το λάθος πάτημα γυρίζει με ένα.
      notify(E ? E.markedPaid : 'Καταχωρήθηκε ως πληρωμένο', {
        duration: TAP_UNDO_MS,
        action: { label: E ? E.undo : 'Αναίρεση', onClick: () => { void undoPaid(record); } },
      });
      await load();
    } catch (err) { notifyError(teamSay(err) ?? (E ? E.notSaved : 'Δεν αποθηκεύτηκε. Δοκίμασε ξανά.')); }
    finally { setBusy(null); }
  };

  return (
    <div className="ds-flow ledger">
      <style>{`
        /* ΤΟ 54 ΗΤΑΝ ΤΑΒΑΝΙ ΚΑΙ ΟΧΙ ΔΑΠΕΔΟ ΚΑΙ ΚΟΒΕ ΤΗΝ ΕΞΑΙΡΕΣΗ. Οι γραμμές
           χωρίς ημέρα γράφουν «Χωρίς ημερομηνία», που θέλει 65 εικονοστοιχεία:
           μετρημένο σε πραγματικό Chromium, κοβόταν κατά 11 σε ΚΑΘΕ πλάτος
           (768, 820, 1024, 1440). Ο κανόνας για στενή οθόνη από κάτω έλεγε ήδη
           το σωστό — «μια κανονική ημερομηνία μένει στενή και μόνο η εξαίρεση
           παίρνει τον χώρο που χρειάζεται» — αλλά ίσχυε μόνο κάτω από 560.
           Με minmax οι δύο κανόνες λένε επιτέλους το ίδιο: οι δεκάδες γραμμές
           με ημερομηνία μένουν στοιχισμένες στα 54 και μόνο η σπάνια εξαίρεση
           ανοίγει όσο χρειάζεται. */
        .exp-row {
          display: grid; grid-template-columns: 66px 32px minmax(0, 1fr) 168px 36px 12ch; gap: 14px; align-items: center;
          padding: 12px 14px; margin: 0 -14px; border-radius: ${T.radius.inner}px;
          border: 1px solid transparent; background: transparent;
          transition: background .15s, border-color .15s;
        }
        @media (hover: hover) {
          .exp-row:hover { background: var(--bg-elevated); border-color: var(--border-subtle); }
        }
        .exp-row:focus-within { border-color: color-mix(in srgb, var(--accent) 45%, transparent); }
        /* Το εικονίδιο της κατηγορίας: απαλό accent, ή τόνος προσοχής όταν η
           γραμμή έχει λήξει. */
        .exp-ico {
          width: 32px; height: 32px; border-radius: 10px; display: flex; align-items: center; justify-content: center;
          background: var(--bg-elevated); color: var(--text-secondary);
        }
        .exp-row[data-late] .exp-ico { background: var(--warning-soft); color: var(--warning); }
        .exp-due { color: var(--text-tertiary); font-weight: 600; }
        .exp-due[data-late] { color: var(--warning-on-container); }
        .exp-date-inline { display: none; }
        /* Η περίληψη κάτω από τον κύριο αριθμό: ετικέτα αριστερά, ποσό δεξιά, στο
           μέγεθος της εξήγησης. Πλάτος μιας στήλης, ώστε στον υπολογιστή το ποσό
           να μη φεύγει χίλια εικονοστοιχεία μακριά από την ετικέτα του. */
        .ledger-sub { display: grid; gap: var(--ds-s1); margin-block: 0; max-width: calc(var(--ds-col) * 2); font-size: var(--ds-fs-meta); }
        .ledger-sub > div { display: flex; justify-content: space-between; align-items: baseline; gap: var(--ds-s2); }
        .ledger-sub dt { color: var(--text-secondary); min-width: 0; }
        .ledger-sub dd { margin-inline: 0; font-weight: 600; color: var(--text-primary); font-variant-numeric: tabular-nums; white-space: nowrap; }
        .ledger-sub-m { color: var(--text-tertiary); }
        .ledger-top { display: grid; gap: var(--ds-s3); }
        @media (min-width: 768px) {
          .ledger-top { grid-template-columns: minmax(0, 1fr) minmax(0, calc(var(--ds-col) * 1.5)); align-items: end; }
          .ledger-sub { max-width: none; }
        }
        /* Η κενή γραμμή περιγραφής δεν πιάνει θέση: αλλιώς το κενό 6 του flex
           έσπρωχνε το «Έληξε…» δεξιά από τον τίτλο. */
        .exp-meta-line:not(:has(.exp-meta-txt)) { display: none; }
        .exp-meta:not(:has(.exp-meta-txt, .exp-due)) { display: none !important; }
        /* «Πληρώθηκε»: η μία ενέργεια της γραμμής, σε απαλό accent, ύψος 32
           (στο δάχτυλο 44 με το δάπεδο αφής της εφαρμογής). */
        .exp-pay { display: flex; justify-content: flex-end; }
        .exp-pay > .exp-pay-btn, .exp-pay > .exp-paid-done { width: 100%; justify-content: center; box-sizing: border-box; }
        .exp-amount { text-align: right; white-space: nowrap; }
        .exp-paid-done { animation: ds-pop var(--ds-draw) cubic-bezier(0.34, 1.56, 0.64, 1) both; display: inline-flex; align-items: center; height: 32px; padding: 0 12px; border-radius: 100px; background: var(--positive-soft); font-size: var(--fs-xs); font-weight: 600; color: var(--positive-on-container); white-space: nowrap; }
        .exp-pay-btn {
          display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; box-sizing: border-box;
          border-radius: ${T.radius.btn}px; border: 1px solid var(--border-default); background: transparent; color: var(--text-primary);
          font-family: inherit; font-size: var(--fs-xs); font-weight: 600; white-space: nowrap; cursor: pointer;
          transition: background .15s, border-color .15s;
        }
        .exp-pay-btn:hover:not(:disabled) { border-color: var(--text-secondary); background: var(--bg-elevated); }
        .exp-pay-btn:disabled { opacity: .6; cursor: default; }
        .exp-pay-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
        .exp-more-cell { display: flex; justify-content: flex-end; }
        /* Οι δύο παρατηρήσεις («τι λείπει», «τι άλλαξε ποσό»): επιφάνεια κάρτας,
           εικονίδιο σε απαλό accent, ουδέτερο κείμενο. */
        .exp-note {
          display: flex; align-items: flex-start; gap: 12px; margin-bottom: ${T.sp.lg}px;
          padding: 12px 14px; border-radius: ${T.radius.card}px;
          background: var(--bg-surface); border: 1px solid var(--border-subtle); box-shadow: var(--shadow-sm);
        }
        .exp-note-ico {
          flex-shrink: 0; width: 28px; height: 28px; border-radius: 8px; display: flex; align-items: center; justify-content: center;
          background: var(--bg-elevated); color: var(--text-secondary);
        }
        .exp-note > div { padding-top: 3px; }
        .exp-meta > .exp-meta-line:has(.exp-meta-txt) ~ .exp-due { flex-basis: 100%; }
        @media (max-width: 560px) { .exp-due { flex-basis: 100%; } }
        /* Η ράγα των φίλτρων έχει το πλάτος του περιεχομένου της στον
           υπολογιστή· στο τηλέφωνο όλο το πλάτος, με ίσα κομμάτια. */
        /* Το πεδίο κάθεται δίπλα στο «Νέα δαπάνη» (T.h.md): ίδιο ύψος. */
        .ledger-search .po-search-input { height: var(--h-lg); }
        .ledger-tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--ds-s2); }
        .ledger-tools:empty { display: none; }
        .ledger-new { order: 3; margin-left: auto; }
        .ledger-search-row { order: 2; }
        @media (max-width: 620px) { .ledger-new { order: 1; } .ledger-search-row { order: 3; } }
        /* ΔΥΟ ΙΣΑ ΚΕΛΙΑ ΣΤΟ ΤΗΛΕΦΩΝΟ (νοικοκύρεμα, 21/12/2026). Το «Ανοιχτές |
           Όλες» και το «Νέα δαπάνη» κάθονταν στις δύο άκρες με το πλάτος τους,
           σε άλλο ύψος, με τρύπα στη μέση. Τώρα μοιράζονται τη σειρά ίσα,
           όπως οι ενέργειες της κεφαλίδας («.act-row»). */
        @media (max-width: 560px) {
          .ledger-tools:has(> .ledger-new) > div:has(> .po-segmented) { flex: 1 1 0; min-width: 0; align-self: stretch; display: flex; }
          .ledger-tools:has(> .ledger-new) > div > .po-segmented { display: flex; flex: 1 1 auto; }
          .ledger-tools:has(> .ledger-new) > div > .po-segmented > .po-chip { flex: 1 1 0; justify-content: center; }
          .ledger-tools:has(> div > .po-segmented) > .ledger-new { flex: 1 1 0; min-width: 0; margin-left: 0; align-self: stretch; display: flex; }
          .ledger-tools:has(> div > .po-segmented) > .ledger-new > * { flex: 1 1 auto; width: 100%; justify-content: center; }
          .ledger-tools:has(> .ledger-new) > .ledger-search-row { flex-basis: 100%; }
        }
        .ledger-search-row { display: flex; gap: var(--ds-s1); flex-wrap: wrap; align-items: center; flex: 1 1 320px; justify-content: flex-end; }
        .ledger-search-row > .ledger-search { flex: 0 1 360px; }
        .ledger-rail { width: fit-content; max-width: 100%; }
        @media (max-width: 600px) { .ledger-rail { width: 100%; } }
        /* Στο τηλέφωνο, όταν υπάρχει το κουμπί της Νόας, η ράγα σταματά πριν από
           τη λωρίδα του (όπως οι μήνες του Αρχείου, «.ad-months»): αλλιώς το
           τελευταίο φίλτρο έπεφτε κάτω από το «Ν» στη μέση της κύλισης. Τα
           κομμάτια παίρνουν πλάτος από το λεκτικό τους. */
        @media (max-width: 768px) {
          :root:has(.pa-fab-wrap) .ledger-rail { width: calc(100% - var(--fab-lane, 64px) + 16px); }
          :root:has(.pa-fab-wrap) .ledger-rail > .po-chip { flex: 1 1 auto; }
        }
        /* Το «⋯» φαίνεται στην αιώρηση ή την εστίαση με ποντίκι, πάντα στο δάχτυλο. */
        @media (hover: hover) {
          .exp-more-cell { opacity: 0; transition: opacity .15s; }
          .exp-row:hover .exp-more-cell, .exp-row:focus-within .exp-more-cell { opacity: 1; }
        }
        /* Η κεφαλίδα μήνα μένει ορατή όσο κυλάς μέσα του: σε λίστα εκατό
           γραμμών, χωρίς αυτό χάνεις σε ποιον μήνα βρίσκεσαι. */
        /* Χωρίς γεμάτη μπάντα: μια τρίχα κάτω και τίποτα άλλο. Η γεμισμένη
           κεφαλίδα έκοβε τη λίστα σε κομμάτια και τραβούσε περισσότερη προσοχή
           από τα ίδια τα ποσά, που είναι το περιεχόμενο. */
        .exp-month {
          position: sticky; top: 0; z-index: 2;
          display: flex; align-items: baseline; justify-content: space-between; gap: 12px;
          padding: 14px 0 8px; margin-top: 10px;
          background: var(--bg-surface); border-bottom: 1px solid var(--border-subtle);
        }
        .exp-month:first-child { margin-top: 0; }
        /* Το σύνολο του μήνα στην ίδια κάθετη με τα ποσά των γραμμών: δεξιά
           τους κάθεται η στήλη του «⋯» (36 και κενό 14). */
        /* ΤΟ «ΠΕΡΙΣΣΟΤΕΡΑ» ΚΑΘΕΤΑΙ ΚΑΤΩ ΔΕΞΙΑ, ΟΠΟΥ ΤΕΛΕΙΩΝΕΙ Η ΑΝΑΓΝΩΣΗ.
           Δεν παίρνει όλο το πλάτος: δεν είναι ενότητα που ανοίγει πάνω από
           περιεχόμενο, είναι η συνέχεια της λίστας που μόλις διάβασες. Μια
           τρίχα από πάνω το χωρίζει από την τελευταία γραμμή χωρίς να μοιάζει
           με κεφαλίδα νέου μήνα. */
        .exp-more {
          display: flex; justify-content: flex-end;
          padding: 4px 10px 2px; border-top: 1px solid var(--border-subtle);
        }
        /* ΣΕ ΣΤΕΝΗ ΟΘΟΝΗ: ΕΙΚΟΝΙΔΙΟ, ΤΙΤΛΟΣ, ΠΟΣΟ ΚΑΙ «⋯» ΣΤΗΝ ΠΡΩΤΗ ΣΕΙΡΑ.
           Η ημερομηνία μπαίνει στη γραμμή περιγραφής κάτω από τον τίτλο και το
           «Πληρώθηκε», όπου υπάρχει, κάθεται κάτω από τον τίτλο, στοιχισμένο
           μαζί του. Το ποσό δεν φεύγει ποτέ από την πρώτη σειρά. */
        @media (max-width: 560px) {
          /* Ο τίτλος και η γραμμή περιγραφής γίνονται κελιά του πλέγματος
             («display: contents»): ο τίτλος μοιράζεται τη σειρά με το ποσό, η
             περιγραφή απλώνεται και κάτω από αυτό, ώστε «28/08 · Επισκευές και
             συντήρηση» να χωρά σε μία σειρά. */
          .exp-row {
            grid-template-columns: 32px minmax(0, 1fr) auto auto; column-gap: 10px; row-gap: 2px;
            align-items: start; padding: 7px 10px; margin: 0 -10px;
          }
          .exp-date { display: none; }
          .exp-date-inline { display: inline; }
          .exp-meta-line:not(:has(.exp-meta-txt)) { display: inline; }
          .exp-date-inline + .exp-meta-txt::before { content: '\\00a0·\\00a0'; }
          .exp-meta:not(:has(.exp-meta-txt, .exp-due)) { display: flex !important; }
          .exp-due { white-space: nowrap; }
          .exp-more-cell:empty { display: none; }
          .exp-main { display: contents; }
          .exp-ico { grid-column: 1; grid-row: 1 / span 2; align-self: center; }
          .exp-title { grid-column: 2; grid-row: 1; }
          .exp-meta { grid-column: 2 / -1; grid-row: 2; margin-top: 0 !important; }
          .exp-amount { grid-column: 3 / -1; grid-row: 1; justify-self: end; line-height: 1.5; }
          .exp-more-cell { grid-column: 3; grid-row: 2; align-self: center; justify-content: center; }
          /* ΤΟ «ΣΗΜΑΝΣΗ ΠΛΗΡΩΜΗΣ» ΧΩΡΙΣ ΤΡΙΤΗ ΣΕΙΡΑ (minimal, 15/12/2026). Κάθε
             ανοιχτή γραμμή είχε από κάτω ένα χάπι με τις ίδιες δύο λέξεις: τέσσερις
             γραμμές, τέσσερις φορές. Στο τηλέφωνο γίνεται κύκλος με ✓ δίπλα στο
             «⋯», ίδιο μέγεθος, κάτω από το ποσό και στη δεξιά του άκρη, ώστε ο
             τίτλος να κρατά όλο το πλάτος της πρώτης σειράς· η λέξη μένει για
             τον αναγνώστη οθόνης και στον υπολογιστή. Ίδιο πάτημα, μισό ύψος. */
          .exp-row:has(.exp-pay-btn, .exp-paid-done, .exp-more-cell:not(:empty)) .exp-meta { grid-column: 2; }
          .exp-pay { grid-column: 4; grid-row: 2; align-self: center; }
          /* Κύκλος 32 σχεδιασμένος, στόχος αφής 44: το κουμπί είναι το 44 και ο
             κύκλος το ::before του. Η δεξιά του άκρη πέφτει στην άκρη του ποσού
             (−6) και από το «⋯» απέχει 16, όχι 10. */
          .exp-pay > .exp-pay-btn { width: 44px; height: 44px; padding-inline: 0; justify-content: center; position: relative; border-color: transparent; background: transparent; margin-inline-end: -6px; }
          .exp-pay > .exp-pay-btn::before { content: ''; position: absolute; inset: 6px; border-radius: 100px; border: 1px solid var(--border-default); transition: border-color .15s, background .15s; }
          .exp-pay > .exp-pay-btn:hover:not(:disabled) { border-color: transparent; background: transparent; }
          .exp-pay > .exp-pay-btn:hover:not(:disabled)::before { border-color: var(--text-secondary); background: var(--bg-elevated); }
          .exp-pay > .exp-pay-btn > svg { position: relative; width: 16px; height: 16px; }
          .exp-pay > .exp-paid-done { width: auto; }
          .exp-pay-txt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
          .exp-pay:empty { display: none; }
        }
        /* ΚΑΤΩ ΑΠΟ ΤΑ 360 Ο ΤΙΤΛΟΣ ΤΥΛΙΓΕΤΑΙ ΑΝΤΙ ΝΑ ΚΟΠΕΙ. Με τη γραμματοσειρά
           του σώματος στα 14 σε δάχτυλο, η «Συντήρηση καυστήρα» θέλει 152
           εικονοστοιχεία και η στήλη δίνει 137 στα 320: έβγαινε «Συντήρηση
           καυστή…». Μια ετικέτα με αποσιωπητικά δεν είναι ετικέτα, γι' αυτό
           άλλωστε ο σαρωτής σταμάτησε να τη συγχωρεί.
           Δύο γραμμές το πολύ, ώστε μια πολύ μεγάλη περιγραφή να μη σπρώξει τη
           λίστα.
           Ο ΚΑΝΟΝΑΣ ΑΝΗΚΕΙ ΣΤΗ ΣΥΣΚΕΥΗ, ΟΧΙ ΣΤΟ ΠΛΑΤΟΣ. Η ταμπλέτα στα 768 είναι
           κι αυτή δάχτυλο, άρα παίρνει το μεγαλύτερο κείμενο — και ταυτόχρονα
           τη ΦΑΡΔΙΑ διάταξη των τεσσάρων στηλών, όπου ο τίτλος στριμώχνεται
           δίπλα στα κουμπιά: μετρημένο, κοβόταν 8 εικονοστοιχεία. Με ποντίκι το
           κείμενο μένει 13 και ο τίτλος χωράει σε μία γραμμή όπως πάντα· το
           line-clamp δεν τυλίγει ό,τι χωράει. */
        @media (max-width: 360px), (pointer: coarse) {
          .exp-title {
            white-space: normal !important;
            overflow-wrap: anywhere;
            display: -webkit-box !important;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
          }
        }
        /* ΣΤΟ ΤΗΛΕΦΩΝΟ Η ΑΝΑΖΗΤΗΣΗ ΠΙΑΝΕΙ ΤΟ ΠΛΑΤΟΣ ΤΩΝ ΚΑΡΤΩΝ. Το ταβάνι των 320
           άφηνε στα 390 μια λωρίδα 46 εικονοστοιχείων δίπλα της.
           ΠΡΩΤΑ Η ΑΝΑΖΗΤΗΣΗ, ΜΕΤΑ ΤΟ ΚΟΥΜΠΙ (16/11/2026): σε δεύτερη σειρά η
           αναζήτηση καθόταν κάτω από τη Νόα (e2e-noa-cover, 48×36 στα 360). Η
           σειρά αυτή είναι πλέον η σειρά του κώδικα, σε κάθε πλάτος. */
        @media (max-width: 620px) {
          .ledger-search { flex-basis: 100% !important; max-width: none !important; }
        }
        @media (max-width: 360px) {
          .exp-row { padding-left: 6px; padding-right: 6px; margin: 0 -6px; column-gap: 10px; }
        }
      `}</style>

      {/* ── Κεφαλίδα ───────────────────────────────────────────────────────────
          Ο ΤΙΤΛΟΣ ΖΕΙ ΣΤΟ TabFinances, ακριβώς κάτω από τη σειρά των καρτελών,
          ως το κοινό `PageTitle`. Εδώ ερχόταν μετά την ουρά των εισερχομένων
          και τη γραμμή της τράπεζας, τρίτος στην οθόνη. */}

      {/* ── Τρία νούμερα ─────────────────────────────────────────────────────
          Χωρίς πλαίσια και χωρίς γεμίσματα. Τρεις στήλες χωρισμένες με μία
          τρίχα, όπως σε τραπεζική κατάσταση. Το κουτί γύρω από νούμερα δεν
          προσθέτει πληροφορία, προσθέτει θόρυβο. */}
      {/* ΤΟ `auto-fit` ΑΦΗΝΕΙ ΟΡΦΑΝΟ ΚΑΙ ΤΟ ΑΦΗΝΕ. Τρεις αριθμοί στα 375 και στα
          430 έβγαιναν 2+1, με τον τρίτο μόνο του και τρύπα δίπλα του. Το κοινό
          `fixedCols` διαλέγει πλήθος στηλών που ΔΙΑΙΡΕΙ το πλήθος των
          πλακιδίων, οπότε καμία σειρά δεν μένει μισή. */}
      {/* ΤΡΙΑ ΝΟΥΜΕΡΑ, ΤΡΕΙΣ ΣΕΙΡΕΣ ΣΤΟ ΤΗΛΕΦΩΝΟ. Το `.fixed-cols` πέφτει σε μία
          στήλη κάτω από τα 420 ως δίχτυ ασφαλείας για φόρμες με μακριές
          ετικέτες. Εδώ όμως τα παιδιά είναι «αυτόν τον μήνα 45,00€»: σε Galaxy
          A έπιαναν 360 εικονοστοιχεία για τρεις αριθμούς.

          Με το ιδίωμα των δεικτών γίνονται 2+1, με το τρίτο απλωμένο σε όλο το
          πλάτος: δύο σειρές αντί για τρεις, χωρίς ορφανό και χωρίς τρύπα. */}
      {/* ΚΑΙ ΣΤΟ ΤΗΛΕΦΩΝΟ ΤΕΛΙΚΑ ΛΩΡΙΔΑ, ΟΧΙ 2+1 (16.11.2026). Το πλατύ τρίτο
          έμοιαζε πιο σημαντικό από τα άλλα δύο και οι υπότιτλοι («4 απλήρωτοι
          λογαριασμοί, 2 ληξιπρόθεσμες») έσπαγαν σε τρεις σειρές σε μισό πλάτος.
          Κάτω από τα 560 οι τρεις αριθμοί γίνονται τρεις γραμμές: ετικέτα και
          υπότιτλος αριστερά, ποσό δεξιά, όπως μια περίληψη λογαριασμού. Ο
          κανόνας ζει στην `.ledger-kpis` του globals.css. */}
      {/* ΕΝΑΣ ΚΥΡΙΟΣ ΑΡΙΘΜΟΣ (minimal, 15/12/2026). Τρία ποσά στο ίδιο μέγεθος
          ζητούσαν την ίδια προσοχή και στα 390 έπιαναν τρεις σειρές των 190.
          Το ανεξόφλητο είναι το μόνο που ζητά κίνηση, οπότε μένει μεγάλο· το
          αναμενόμενο (ή ο μήνας) και η χρονιά γίνονται δύο γραμμές περίληψης
          στο μέγεθος της εξήγησης, ετικέτα αριστερά και ποσό δεξιά. Στον
          υπολογιστή η περίληψη κάθεται δεξιά του αριθμού, στη δεξιά άκρη. */}
      <div className="ledger-top">
      <Figures>
        <Figure label={E ? E.unpaidStat : UNPAID_LABEL} value={loading ? <Skeleton w="60%" h={32} /> : fe(unpaidTotal)}
          // ΜΟΝΟ Η ΕΞΑΙΡΕΣΗ. Το «4 δαπάνες» το λέει ήδη το «Ανοιχτές 4» του
          // φίλτρου από κάτω· μένει ό,τι ζητά κίνηση.
          meta={overdueN ? (E ? E.overdueN(overdueN) : `${overdueN} ${overdueN === 1 ? UNPAID_PARTS.overdueOne : UNPAID_PARTS.overdue}`) : undefined} />
      </Figures>
      <dl className="ledger-sub">
        {!loading && monthTotal <= 0 && upcoming ? (() => { const t = nextUpTile(upcoming, { next: E ? E.nextStat : 'Επόμενη', expected: E ? E.expectedStat : 'Αναμένεται' }, fe); return (
          <div><dt>{t.label}<span className="ledger-sub-m">{'\u00a0·\u00a0'}{nameIn(E, upcoming)} {shortDate(upcoming.date)}</span></dt><dd>{t.value}</dd></div>
        ); })() : (
          <div><dt>{E ? E.monthStat(Number(thisMonth.slice(5, 7)) - 1) : monthNom(Number(thisMonth.slice(5, 7)) - 1)}{monthUnpaid ? <span className="ledger-sub-m">{'\u00a0·\u00a0'}{unpaidN(monthUnpaid)}</span> : null}</dt>
            <dd>{loading ? <Skeleton w={64} h={12} /> : fe(monthTotal)}</dd></div>
        )}
        {/* «Σύνολο 2026», όχι σκέτο «2026» (έλεγχος βαθμολόγησης, 16/12/2026). */}
        <div><dt>{E ? E.yearStat(thisMonth.slice(0, 4)) : `Σύνολο ${thisMonth.slice(0, 4)}`}{yearExcluded > 0 ? <span className="ledger-sub-m">{'\u00a0·\u00a0'}{E ? E.excluded(yearExcluded) : `${fe(yearExcluded)} εκτός στατιστικών`}</span> : null}</dt>
          <dd>{loading ? <Skeleton w={64} h={12} /> : fe(yearTotal)}</dd></div>
      </dl>
      </div>

      {/* ═══ ΜΙΑ ΓΡΑΜΜΗ «ΕΙΣΕΡΧΟΜΕΝΑ · N ΝΕΑ» (αξιολόγηση «πιο απλό», 29/11/2026) ═══
          Πέντε πηγές «νέων» στοιβάζονταν ανάμεσα στα νούμερα και στη λίστα:
          email (με την πρώτη εγγραφή ανοιχτή φόρμα), myDATA, τράπεζα, «ένα πάγιο
          δεν έχει καταχωρηθεί» και «μία χρέωση άλλαξε ποσό». Τώρα είναι μία
          ουρά πίσω από μία γραμμή, κλειστή. Το περιεχόμενο μένει προσαρτημένο
          (Disclosure), οπότε το πλήθος μετρά και πριν ανοίξει. Τίποτα δεν
          ανοίγει μόνο του. */}
      {(() => {
        const newN = (loading ? 0 : missing.length + changed.length) + inboxCount;
        return (
          // Με μηδέν νέα και τίποτα μόνιμο μέσα, η γραμμή κρύβεται· τα παιδιά μένουν
          // προσαρτημένα για να μετρούν (`hidden` = display: none).
          <div className="exp-inbox" hidden={newN === 0 && !inboxAlways}>
            {/* Ανοιχτή όταν ο σύνδεσμος το ζήτησε (`?inbox=open`, εβδομαδιαία σύνοψη). */}
            <Disclosure key={inboxOpenKey} summary={E ? E.inbox : 'Εισερχόμενα'} defaultOpen={inboxRequested || inboxOpenKey > 0}
              meta={newN > 0 ? <span className="exp-inbox-badge">{E ? E.inboxNew(newN) : `${newN} νέα`}</span> : undefined}>
              {inbox}
              {/* ── ΤΙ ΛΕΙΠΕΙ ────────────────────────────────────────────────────────
                  Μία γραμμή, όχι πίνακας. Δεν είναι σφάλμα και δεν παρουσιάζεται ως
                  τέτοιο: είναι παρατήρηση από το ιστορικό, με το τυπικό ποσό δίπλα ώστε
                  ο χρήστης να ξέρει τι ψάχνει. Χωρίς χρώμα προειδοποίησης — ένας
                  λογαριασμός που άργησε τρεις μέρες δεν είναι πρόβλημα. */}
              {!loading && missing.length > 0 && (
                <div className="exp-note">
                  {/* Εικονίδιο σε απαλό accent αντί για γκρι τελεία (17/11/2026): παρατήρηση, όχι προειδοποίηση. */}
                  <span className="exp-note-ico"><CalendarClock size={15} aria-hidden="true" /></span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ ...TT.bodySm, color: 'var(--text-primary)', fontWeight: 600 }}>
                      {E ? E.missingTitle(missing.length) : missing.length === 1 ? 'Ένα πάγιο δεν έχει καταχωρηθεί ακόμη' : `${missing.length} πάγια δεν έχουν καταχωρηθεί ακόμη`}
                    </div>
                    {/* ── ΜΙΑ ΓΡΑΜΜΗ ΑΝΑ ΠΑΓΙΟ, ΜΕ ΤΗΝ ΕΝΕΡΓΕΙΑ ΔΙΠΛΑ ────────────────
                        ΠΡΙΝ ήταν μία πρόταση με τελείες ανάμεσα: ο χρήστης διάβαζε ότι
                        λείπει η ΔΕΗ και μετά πήγαινε να τη γράψει από την αρχή, σαν να
                        μην το είχε πει κανείς. Η γνώση υπήρχε και δεν πήγαινε πουθενά.
                        ΤΩΡΑ το «Καταχώρηση» ανοίγει τη φόρμα με περιγραφή, κατηγορία και
                        ημερομηνία συμπληρωμένες. Το ποσό μένει κενό ΕΠΙΤΗΔΕΣ: είναι το
                        μόνο που δεν το ξέρουμε και το λέμε δίπλα («συνήθως…») ώστε ο
                        χρήστης να ξέρει τι ψάχνει στον λογαριασμό. */}
                    <div style={{ display: 'grid', gap: 6, marginTop: 6 }}>
                      {missing.slice(0, 4).map(m => (
                        // ΣΥΝΔΕΣΜΟΣ ΣΤΗ ΓΡΑΜΜΗ, ΟΧΙ ΚΟΥΜΠΙ ΔΙΠΛΑ ΤΗΣ (20.10.2026). Ηταν
                        // `Btn variant="ghost"` ύψους 36 σε στοίχιση γραμμής βάσης: το
                        // κουτί του έσπρωχνε τη σειρά, ο τίτλος απείχε 43 από το κείμενο
                        // ενώ στη διπλανή ειδοποίηση 31· η κάρτα έβγαινε 84 έναντι 64.
                        // Το `LinkBtn` κάθεται στη γραμμή κειμένου, όπως το «Αλλαγή».
                        <div key={m.key} style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', fontSize: 'var(--fs-xs)', lineHeight: 1.6 }}>
                          <span style={{ ...TT.caption, lineHeight: 1.6, minWidth: 0 }}>
                            <Dots>{E ? E.missingLine(nameIn(E, m), m.typicalAmount, E.cadence(m.everyMonths), shortDate(m.expectedDate)) : <>{entryName(m)}, συνήθως {fe(m.typicalAmount)} {cadenceLabel(m.everyMonths)} · αναμενόταν {shortDate(m.expectedDate)}</>}</Dots>
                          </span>
                          <LinkBtn onClick={() => {
                            setSeed({ id: m.key, what: entryName(m), date: m.expectedDate, slug: resolveCategory(m.category) || '' });
                            setAdding(true);
                          }}>{E ? E.record : 'Καταχώρηση'}</LinkBtn>
                        </div>
                      ))}
                      {missing.length > 4 && (
                        <span style={{ ...TT.caption }}>{E ? E.andMore(missing.length - 4) : <>και άλλα {missing.length - 4}</>}</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ── ΤΙ ΑΛΛΑΞΕ ΤΙΜΗ ─────────────────────────────────────────────────
                  Ίδιο σχήμα με τη γραμμή «τι λείπει» από πάνω: μία παρατήρηση, χωρίς
                  χρώμα προειδοποίησης. Μια αύξηση δεν είναι σφάλμα του χρήστη. */}
              {!loading && changed.length > 0 && (
                <div className="exp-note">
                  <span className="exp-note-ico"><TrendingUp size={15} aria-hidden="true" /></span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ ...TT.bodySm, color: 'var(--text-primary)', fontWeight: 600 }}>
                      {E ? E.changedTitle(changed.length) : changed.length === 1 ? 'Μία χρέωση άλλαξε ποσό' : `${changed.length} χρεώσεις άλλαξαν ποσό`}
                    </div>
                    <div style={{ ...TT.caption, marginTop: 4, lineHeight: 1.6 }}>
                      {changed.slice(0, 3).map(c => (E ? E.changedLine(nameIn(E, c), c.flatRate, c.previous, c.current, c.deltaEur, (c.deltaEur / c.previous) * 100) : c.message)).join(' ')}
                      {changed.length > 3 ? (E ? E.andOthers(changed.length - 3) : ` Και άλλες ${changed.length - 3}.`) : ''}
                    </div>
                  </div>
                </div>
              )}

            </Disclosure>
          </div>
        );
      })()}

      {/* Τα τρία νούμερα πρώτα, μετά η σύγκριση: το ανοιχτό και το ετήσιο
          είναι ό,τι ήρθε να δει ο χρήστης και κάθονταν κάτω από μια κάρτα
          πεντακοσίων εικονοστοιχείων. Η σύγκριση απαντά στο «γιατί». */}

      {/* ── ΜΙΑ ΕΝΕΡΓΕΙΑ, ΣΤΗΝ ΚΟΡΥΦΗ ────────────────────────────────────────
          Ήταν τρία κουμπιά σε σειρά, ΚΑΤΩ από τα νούμερα: «Φωτογραφία» (μπλε),
          «Νέα δαπάνη», «Μαζικά». Τρία προβλήματα μαζί:
          · Η «Φωτογραφία» ήταν το ΙΔΙΟ πράγμα με το «Σάρωσε έγγραφο» της
            πλαϊνής μπάρας — η πιο περίοπτη ενέργεια της εφαρμογής, δεύτερη φορά.
          · Τα «Μαζικά» (επικόλληση πολλών γραμμών) είναι εργαλείο μετανάστευσης
            δεδομένων: κάποιος το χρησιμοποιεί μία φορά στη ζωή του λογαριασμού
            του και μετά ποτέ. Δεν δικαιολογεί μόνιμη θέση δίπλα στην καθημερινή
            ενέργεια.
          · Η πραγματική δουλειά αυτής της οθόνης —«πρόσθεσε δαπάνη»— ήταν το
            ΜΕΣΑΙΟ, ουδέτερο κουμπί, κάτω από τρία νούμερα.

          Τώρα: μία κύρια ενέργεια, πάνω από όλα. Μέσα της διαλέγεις τον δρόμο —
          φωτογραφία, αρχείο ή πληκτρολόγιο — αντί να διαλέγεις από τη γραμμή
          εργαλείων πριν καν ξέρεις τι θέλεις. */}
      {/* ΜΕ ΜΗΔΕΝ ΔΑΠΑΝΕΣ, Η ΓΡΑΜΜΗ ΔΕΝ ΕΧΕΙ ΤΙ ΝΑ ΚΑΝΕΙ. Το «Νέα δαπάνη»
          εμφανιζόταν ΚΑΙ εδώ ΚΑΙ στην κενή κατάσταση από κάτω — δύο πανομοιότυπα
          γεμάτα κουμπιά στην ίδια οθόνη — και δίπλα του ένα πεδίο αναζήτησης που
          θα έψαχνε σε τίποτα. Όσο η φόρμα είναι ανοιχτή η γραμμή μένει, γιατί
          κρατά την «Ακύρωση». */}
      {/* ── ΦΙΛΤΡΑ: ΤΙ ΧΡΕΙΑΖΕΤΑΙ ΚΙΝΗΣΗ ─────────────────────────────────────
          Το ληξιπρόθεσμο ήταν μία κίτρινη γραμμή βαθιά στη λίστα, χωρίς τρόπο
          να το βρεις. Πλακίδια μόνο όταν υπάρχει κάτι απλήρωτο.
          ΔΙΠΛΑ ΣΤΗ ΛΙΣΤΑ ΠΟΥ ΦΙΛΤΡΑΡΟΥΝ (αξιολόγηση 2, Υ7). Κάθονταν τρεις κάρτες
          πιο πάνω: ο χρήστης πατούσε «Ληξιπρόθεσμες» και το αποτέλεσμα ήταν
          900 εικονοστοιχεία πιο κάτω. Η σύγκριση πήγε κάτω από τη λίστα. */}
      <div className="ledger-tools">
      {(unpaid.length > 0 || filter || justPaid.size > 0) && (
        // ΤΟ ΚΟΙΝΟ `Segmented` (αξιολόγηση «πιο απλό»), όχι χειροποίητη ράγα.
        // ΔΥΟ ΕΠΙΛΟΓΕΣ: «Ανοιχτές» (οι ληξιπρόθεσμες πρώτες) και «Όλες». Τα
        // «Ληξιπρόθεσμες» και «Μέλλουν» φαίνονται μόνο όταν τα ζήτησε σύνδεσμος
        // (Προϋπολογισμός): τέσσερα τμήματα δεν χωρούσαν στα 390.
        // «Ληξιπρόθεσμες» και «Μέλλουν»: τα δύο μέρη των «Ανεξόφλητων» με τις
        // λέξεις του lib/facts/labels (UNPAID_PARTS), ίδιες σε κάθε οθόνη.
        <div style={{ maxWidth: '100%', overflowX: 'auto' }}>
          <Segmented<LedgerSeg> label={E ? E.filter : 'Φίλτρο δαπανών'}
            value={filter?.kind === 'overdue' ? 'overdue' : filter?.kind === 'pending' ? 'pending' : filter?.kind === 'buckets' ? 'buckets' : openView ? 'open' : 'all'}
            onChange={v => {
              if (v === 'open') { setShowAll(false); setFilter(null); return; }
              if (v === 'all') { setShowAll(true); setFilter(null); return; }
              setFilter(v === filter?.kind || v === 'buckets' ? null : v === 'overdue' ? { kind: 'overdue' } : { kind: 'pending' });
            }}
            options={[
              ...(openView || unpaid.length > 0 ? [{ value: 'open' as const, label: E ? E.open(unpaid.length) : `Ανοιχτές ${unpaid.length}` }] : []),
              ...((filter?.kind === 'overdue') ? [{ value: 'overdue' as const, label: E ? E.overdue(overdueN) : `${UNPAID_PARTS.overdueChip} ${overdueN}` }] : []),
              ...((filter?.kind === 'pending') ? [{ value: 'pending' as const, label: E ? E.pending(pendingN) : `${UNPAID_PARTS.notDueChip} ${pendingN}` }] : []),
              ...(filter?.kind === 'buckets' ? [{ value: 'buckets' as const, label: E ? E.overBudget(filter.label) : `Σε υπέρβαση: ${filter.label}`, title: E ? E.clearFilter : 'Καθαρισμός φίλτρου' }] : []),
              { value: 'all', label: E ? E.all : 'Όλες' },
            ]} />
        </div>
      )}

      {/* Η «ΝΕΑ ΔΑΠΑΝΗ» ΣΤΗ ΣΕΙΡΑ ΤΩΝ ΦΙΛΤΡΩΝ (minimal, 15/12/2026). Στο τηλέφωνο
          έπιανε μόνη της μια σειρά όλου του πλάτους κάτω από τις καρτέλες. Τώρα
          κάθεται δεξιά του «Ανοιχτές | Όλες»· στον υπολογιστή μετά την αναζήτηση. */}
      {newAction != null && !adding && <div className="ledger-new">{newAction}</div>}
      {/* ΑΝΟΙΧΤΗ ΦΟΡΜΑ: τίτλος αριστερά, «Ακύρωση» δεξιά, χωρίς αναζήτηση (28/12/2026).
          Το πεδίο έψαχνε σε λίστα που δεν κοιτά κανείς όσο γράφει· σε άδειο
          λογαριασμό έψαχνε σε τίποτα. */}
      {adding && <div className="ledger-add-head">
        <h2>{E ? E.newExpense : 'Νέα δαπάνη'}</h2>
        <Btn size="lg" variant="ghost" onClick={() => { setSeed(undefined); setAdding(false); }}>{E ? E.cancel : 'Ακύρωση'}</Btn>
      </div>}
      {entries.length > 0 && !adding && <div className="ledger-search-row">
        {/* ΤΟ ΠΕΔΙΟ ΤΩΝ ΑΛΛΩΝ ΛΙΣΤΩΝ (17/11/2026): εικονίδιο, σχήμα χαπιού,
            εστίαση στο accent, όπως στους Ενοικιαστές και στο Αρχείο (`.po-search`).
            Η υπόδειξη λέει ΤΙ ψάχνεται· το «Αναζήτηση» ζει στην ετικέτα του
            αναγνώστη οθόνης. Δύο λέξεις, γιατί το «Περιγραφή, κατηγορία ή
            πάροχος» κοβόταν σε κάθε iPhone στα 320· η αναζήτηση πιάνει και την
            κατηγορία.

            ΑΡΙΣΤΕΡΑ, ΠΡΩΤΗ ΣΤΗ ΣΕΙΡΑ (feedback χρήστη, 23/11/2026). Ενας
            διαχωριστής την έσπρωχνε στη δεξιά άκρη: το μάτι, που διαβάζει τη
            λίστα από αριστερά, την έβρισκε τελευταία. Τώρα κάθεται εκεί που
            ξεκινούν οι γραμμές από κάτω, όπως ήδη στο τηλέφωνο. */}
        <div className="po-search ledger-search">
          <Search size={15} aria-hidden="true" className="po-search-icon" />
          <input type="search" value={q} onChange={ev => setQ(ev.target.value)}
            placeholder={E ? E.search : 'Αναζήτηση'} className="po-search-input" aria-label={E ? E.searchLabel : 'Αναζήτηση δαπανών'} />
        </div>
        {/* ΜΙΑ «ΝΕΑ ΔΑΠΑΝΗ» ΣΤΗΝ ΟΘΟΝΗ. Όταν η καρτέλα έχει ήδη τη δική της στην
            κεφαλίδα (`onScan`, με τη χειροκίνητη καταχώρηση μέσα), εδώ μένει
            μόνο το πεδίο. Η «Ακύρωση» ζει στην κεφαλίδα της φόρμας. */}
        {!onScan && (
          <Btn size="lg" variant="primary" onClick={() => { setSeed(undefined); setAdding(true); }}>{E ? E.newExpense : 'Νέα δαπάνη'}</Btn>
        )}
      </div>}
      </div>


      {adding && (
        <>
          {/* Ο ΓΡΗΓΟΡΟΣ ΔΡΟΜΟΣ ΠΡΩΤΑ. Το πληκτρολόγιο είναι η εφεδρεία, όχι η
              προεπιλογή: μια δαπάνη έχει σχεδόν πάντα ένα χαρτί από πίσω και
              το χαρτί ξέρει το ποσό, τον πάροχο και την ημερομηνία καλύτερα από
              τη μνήμη. Η ίδια οθόνη σάρωσης δέχεται και φωτογραφία και αρχείο
              (PDF, Excel, CSV) — δεν χρειάζονται δύο κουμπιά. */}
          {onScan && (
            <button type="button" onClick={onScan}
              style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%',
                padding: '14px 16px', marginBottom: T.sp.md, cursor: 'pointer', textAlign: 'left',
                borderRadius: T.radius.inner, border: '1px solid var(--border-default)',
                background: 'var(--bg-elevated)', transition: 'border-color 0.15s, background 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--bg-hover)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.background = 'var(--bg-elevated)'; }}>
              <svg aria-hidden="true" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="var(--text-primary)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.2"/>
              </svg>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontFamily: T.font.sans, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {E ? E.photo : 'Φωτογράφισε ή ανέβασε αρχείο'}
                </span>
                <span style={{ display: 'block', fontFamily: T.font.sans, fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>
                  {E ? E.photoSub : 'Απόδειξη, λογαριασμός ή PDF: συμπληρώνεται μόνο του'}
                </span>
              </span>
            </button>
          )}
          {/* Το `key` ξαναχτίζει τη φόρμα όταν αλλάζει ο σπόρος: τα πεδία
              αρχικοποιούνται μία φορά και χωρίς αυτό η δεύτερη «Καταχώρηση»
              θα άνοιγε τη φόρμα της πρώτης. Το κλειδί είναι το αναγνωριστικό
              ΤΗΣ ΣΕΙΡΑΣ και όχι ο τίτλος: δύο λογαριασμοί ρεύματος από
              διαφορετικούς παρόχους έχουν τον ίδιο τίτλο και άλλη ημερομηνία. */}
          <QuickAdd key={seed?.id ?? 'κενή'} propertyId={propertyId} userId={userId} seed={seed}
            onDone={async () => { setAdding(false); setSeed(undefined); await load(); }} />
        </>
      )}

      {/* ── Θέλουν ματιά ─────────────────────────────────────────────────────
          ΧΩΡΙΣ πορτοκαλί περίγραμμα. Ένα χρωματιστό πλαίσιο γύρω από μια
          παρατήρηση διεκδικεί την ίδια προσοχή με ένα σφάλμα και μετά από δύο
          φορές ο χρήστης το αγνοεί μόνιμα. Μία τελεία φτάνει: το μάτι τη
          βρίσκει και η οθόνη μένει ένα χρώμα. */}
      {!loading && needsEye.length > 0 && (
        <div style={{
          display: 'flex', gap: T.sp.md, alignItems: 'flex-start',
          padding: `${T.sp.md}px ${T.sp.lg}px`, marginBottom: T.sp.lg,
          background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
          borderRadius: T.radius.inner,
        }}>
          <span style={{ width: 6, height: 6, borderRadius: T.radius.pill, background: 'var(--warning)', flexShrink: 0, marginTop: 6 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ ...TT.body, fontWeight: 600, marginBottom: 2 }}>
              {E ? E.needsEye(needsEye.length) : <>{needsEye.length} {needsEye.length === 1 ? 'γραμμή θέλει μια ματιά' : 'γραμμές θέλουν μια ματιά'}</>}
            </div>
            <div style={TT.bodySm}>
              {E ? E.needsEyeSub : 'Είτε δεν έχουν κατηγορία, είτε μοιάζουν διπλές. Δεν χάνεται τίποτα, αλλά μέχρι να τακτοποιηθούν δεν μετρούν σωστά στον Προϋπολογισμό.'}
            </div>
          </div>
        </div>
      )}

      {/* ── Η λίστα ────────────────────────────────────────────────────────── */}
      {loading ? (
        <div className="exp-list" aria-busy="true">
          {[0, 1, 2, 3].map(i => (
            <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '13px 14px' }}>
              <Skeleton w={40} h={12} /><Skeleton w="45%" h={13} /><div style={{ flex: 1 }} /><Skeleton w={70} h={13} />
            </div>
          ))}
        </div>
      ) : entries.length === 0 ? (
        /* ΚΕΝΗ ΚΑΤΑΣΤΑΣΗ: όχι εικονίδιο και σλόγκαν, αλλά η πρώτη ενέργεια σε
           φυσικό μέγεθος. Ο χρήστης δεν θέλει να του πουν ότι είναι άδειο.
           Το σχόλιο αυτό ίσχυε ήδη, αλλά από κάτω του υπήρχε ακριβώς σλόγκαν:
           «Τράβα μια φωτογραφία ενός λογαριασμού και μπαίνει μόνος του. Η
           γράψ' τον με το χέρι, θέλει πέντε δευτερόλεπτα.» Δύο προτάσεις που
           διαφήμιζαν το κουμπί που ήταν από κάτω τους.

           Και η ΤΡΙΤΗ φορά που λεγόταν το ίδιο πράγμα: οι τρεις μετρητές από
           πάνω γράφουν ήδη 0,00€ ο καθένας. Ενα άδειο βιβλίο δαπανών δεν
           χρειάζεται να ανακοινωθεί τρεις φορές.

           Η σάρωση έφυγε από εδώ και ανέβηκε στη σειρά των καρτελών, όπου
           φαίνεται πάντα. Εδώ μένει η χειροκίνητη καταχώρηση, που είναι ο
           άλλος δρόμος, μία γραμμή, χωρίς διαφήμιση. */
        /* ΚΑΙ ΤΟ ΤΕΛΕΥΤΑΙΟ ΚΟΥΜΠΙ ΕΦΥΓΕ ΑΠΟ ΕΔΩ. Η κύρια ενέργεια ζει πλέον
           πάνω δεξιά, στη σειρά των καρτελών, όπου φαίνεται ΠΑΝΤΑ: με άδεια
           λίστα και με γεμάτη. Ενα δεύτερο κουμπί στο κέντρο της οθόνης, που
           κάνει το ίδιο πράγμα και εξαφανίζεται μόλις μπει η πρώτη δαπάνη,
           ρωτούσε τον χρήστη ποιο από τα δύο είναι το σωστό. */
        adding ? null : <EmptyState title={E ? E.none : 'Καμία δαπάνη ακόμη'} />
      // Ο τίτλος λέει ήδη ότι δεν βρέθηκε τίποτα. Ο υπότιτλος έλεγε το ίδιο με
      // άλλα λόγια· τώρα λέει ΤΙ αναζητήθηκε, που είναι το χρήσιμο.
      ) : months.length === 0 ? (
        <EmptyState title={E ? E.noMatch : 'Δεν βρέθηκαν δαπάνες'} hint={E ? (q.trim() ? E.noMatchQ(q) : E.noMatchFilter) : q.trim() ? `Καμία εγγραφή δεν ταιριάζει με «${q}».` : 'Καμία εγγραφή δεν ταιριάζει με το φίλτρο.'}
          action={<Btn variant="secondary" onClick={() => { setQ(''); setFilter(null); }}>{E ? E.clear : 'Εκκαθάριση'}</Btn>} />
      ) : (
        <div className="exp-list">
          {shown.map(m => (
            <div key={m.month}>
              {/* ΣΥΝΟΛΟ ΜΙΑΣ ΓΡΑΜΜΗΣ ΕΙΝΑΙ Η ΓΡΑΜΜΗ. Ο μήνας με μία δαπάνη έγραφε
                  «69,00€» στην κεφαλίδα και «69,00€» πενήντα πέντε
                  εικονοστοιχεία πιο κάτω, στη μοναδική του σειρά, με το δεύτερο
                  να παριστάνει άθροισμα. Χρειάζονται δύο προσθετέοι για να
                  υπάρχει άθροισμα· ο ίδιος κανόνας ισχύει ήδη για τον μέσο όρο
                  του δωδεκαμήνου στη σύγκριση και για τη σειρά των παγίων. */}
              {/* ΧΩΡΙΣ ΚΕΦΑΛΙΔΑ ΣΤΙΣ ΑΝΟΙΧΤΕΣ (minimal, 15/12/2026). Το «Ανοιχτές,
                  οι ληξιπρόθεσμες πρώτες» ξανάλεγε το ενεργό «Ανοιχτές 4» του
                  φίλτρου ακριβώς από πάνω· τη σειρά τη δείχνουν οι γραμμές. */}
              {m.month !== 'open' && <div className="exp-month">
                <span className="ds-label">{E ? E.monthYear(m.month) : monthYearLabel(m.month)}</span>
                {/* ΤΟ ΑΘΡΟΙΣΜΑ ΕΙΝΑΙ ΟΣΩΝ ΜΕΤΡΑΝΕ, ΟΠΩΣ ΚΑΙ ΤΟ ΠΛΑΚΙΔΙΟ ΑΠΟ ΠΑΝΩ.
                    Μια εξαιρεμένη γραμμή φαίνεται στη λίστα με διαγραμμένο ποσό:
                    αν μετρούσε εδώ, η κεφαλίδα του μήνα θα διαφωνούσε με το
                    «Δαπάνες μήνα» της κορυφής και ο χρήστης δεν έχει τρόπο να
                    μαντέψει ποιο από τα δύο ισχύει. */}
                {m.entries.length > 1 && (
                  <span style={{ ...TT.figure, fontWeight: 700, color: 'var(--text-secondary)' }}>
                    {fe(ledgerTotal(m.entries.filter(counts)))}
                  </span>
                )}
              </div>}
              <div style={{ padding: '4px 0' }}>
                {m.entries.map(e => (
                  <Row key={e.key} e={e} busy={busy === e.key} counts={counts(e)} onPaid={() => markPaid(e)} justPaid={wasJustPaid(e)}
                    onEdit={e.expenseId ? () => setEditingId(e.expenseId) : null}
                    onDelete={e.expenseId ? () => removeExpense(e) : e.billId ? () => removeBill(e) : null} />
                ))}
              </div>
            </div>
          ))}
          {/* ΤΟ ΚΟΥΜΠΙ ΛΕΕΙ ΤΙ ΑΝΟΙΓΕΙ, ΟΧΙ ΣΚΕΤΟ «ΠΕΡΙΣΣΟΤΕΡΑ».
              Το πλήθος είναι η μόνη πληροφορία που χρειάζεται ο χρήστης για να
              αποφασίσει αν αξίζει το πάτημα: τρεις παλιότερες δαπάνες είναι
              άλλο πράγμα από τριακόσιες. Ο μήνας της πρώτης καταχώρησης δεν
              γράφεται εδώ, γιατί μόλις ανοίξει η λίστα τον λέει η τελευταία
              κεφαλίδα, με τη χρονιά της. */}
          {!searching && olderCount > 0 && (
            <div className="exp-more">
              <button type="button" className="acc-toggle" onClick={() => setWholeHistory(v => !v)}
                aria-expanded={wholeHistory}
                style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44, padding: '0 4px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font.sans }}>
                <span style={{ ...TT.label, fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)' }}>
                  {E ? (wholeHistory ? E.less : E.more) : wholeHistory ? 'Λιγότερα' : 'Περισσότερα'}
                </span>
                <span style={{ ...TT.caption, color: 'var(--text-tertiary)', fontVariantNumeric: 'tabular-nums' }}>
                  {E ? E.older(fn(olderCount)) : <>{fn(olderCount)} παλιότερες</>}
                </span>
                <ChevronRight aria-hidden size={15} style={{ flexShrink: 0, color: 'var(--text-tertiary)', transform: wholeHistory ? 'rotate(-90deg)' : 'rotate(90deg)', transition: 'transform .18s' }} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Η ΑΝΑΛΥΣΗ ΜΕΤΑ ΤΗ ΛΙΣΤΑ: απαντά στο «γιατί», όχι στο «τι πληρώνω». */}
      {!filter && <ExpenseCompare spends={spends} today={compareToday} />}

      {editingRow && (
        <EditExpense row={editingRow} userId={userId}
          counts={counts({ billId: editingRow.bill_id ?? null, expenseId: editingRow.id })}
          onCountsChange={on => setEntryCounts({ billId: editingRow.bill_id ?? null, expenseId: editingRow.id }, on)}
          onClose={() => setEditingId(null)} onSaved={load} />
      )}
    </div>
  );
}

// ── Ένα νούμερο ───────────────────────────────────────────────────────────
/**
 * Ένα νούμερο με την ετικέτα του.
 *
 * Η ΕΤΙΚΕΤΑ ΠΑΝΩ, ΤΟ ΝΟΥΜΕΡΟ ΚΑΤΩ. Ο χρήστης σαρώνει πρώτα «τι είναι αυτό» και
 * μετά διαβάζει το ποσό· ανάποδα, διαβάζει τρία ποσά χωρίς να ξέρει τι μετρούν
 * και επιστρέφει πάνω.
 *
 * ΚΑΝΕΝΑ ΝΟΥΜΕΡΟ ΔΕΝ ΕΙΝΑΙ ΚΟΚΚΙΝΟ. Το «απλήρωτο» ήταν βαμμένο μόνιμα:
 * κάθε δαπάνη που δεν έχει εξοφληθεί ακόμη — δηλαδή η ΚΑΝΟΝΙΚΗ κατάσταση ενός
 * λογαριασμού που δεν έληξε — έβγαινε ως συναγερμός. Ενα κόκκινο που ανάβει
 * δώδεκα μήνες τον χρόνο παύει να σημαίνει οτιδήποτε και μαζί του χάνεται και
 * η δυνατότητα να επισημανθεί κάτι που ΟΝΤΩΣ τρέχει.
 *
 * Η διάκριση που μετράει δεν είναι «πληρώθηκε ή όχι» — είναι «πέρασε η
 * προθεσμία ή όχι» και τη λέει η ίδια η γραμμή με λέξεις, στη σειρά της.
 */
// ΤΕΤΑΡΤΗ ΓΡΑΦΗ ΤΟΥ ΙΔΙΟΥ ΠΡΑΓΜΑΤΟΣ. Ετικέτα και μεγάλος αριθμός, με δικό της
// μέγεθος 20 αντί για την κοινή κλίμακα και χωρίς όσα ξέρει ο κοινός αριθμός:
// μέχρι πριν λίγο κανένας από τους τέσσερις τρόπους δεν κοίταζε πόσα ψηφία
// ζητήθηκε να χωρέσει, οπότε στα 320 το «1.278,00€» δούλευε μόνο κατά τύχη.
// Ενα σημείο γράφει τον αριθμό· εδώ μένει η σκάλα της φόρτωσης, που είναι το
// μόνο δικό της.
// ── Μία γραμμή ────────────────────────────────────────────────────────────
/** Κανονικοποίηση για σύγκριση ετικέτας με τίτλο: πεζά, χωρίς τόνους. */
const bare = (s: string): string =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/**
 * ΕΝΑ ΕΙΚΟΝΙΔΙΟ ΑΝΑ ΚΑΤΗΓΟΡΙΑ (17/11/2026). Η λίστα ήταν ημερομηνία, λέξη και
 * ποσό, ίδια σε κάθε γραμμή: για να βρεις τα κοινόχρηστα διάβαζες λέξεις. Το
 * εικονίδιο κάθεται σε απαλό accent· η ληξιπρόθεσμη γραμμή παίρνει τον τόνο
 * προσοχής, που είναι η μόνη κατάσταση της λίστας που ζητά κίνηση.
 */
const CAT_ICON: Record<string, LucideIcon> = {
  electricity: Zap, water: Droplet, gas: Flame, heating: Thermometer, internet: Wifi,
  common: Building2, insurance: ShieldCheck, security: Lock, subscription: Repeat,
  plumber: Wrench, electrician: Plug, cleaning: Sparkles, garden: Sprout, elevator: ArrowUpDown,
  ac_service: Snowflake, pool: Waves, pest: Bug, repair: Hammer,
  enfia: Landmark, municipal: Landmark, notary: Scale, engineer: Ruler, broker_fee: Handshake,
  platform_fee: Percent, renovation: PaintRoller, appliance: Refrigerator, furniture: Armchair,
};

/** Το εικονίδιο ως στοιχείο, όχι ως συστατικό που διαλέγεται στην απόδοση. */
function catIcon(slug: string | null): ReactNode {
  const Icon = (slug && CAT_ICON[slug]) || Receipt;
  return <Icon size={16} aria-hidden="true" />;
}

function Row({ e, busy, counts, onPaid, onEdit, onDelete, justPaid = false }: { e: LedgerEntry; busy: boolean; counts: boolean; onPaid: () => void; onEdit: (() => void) | null; onDelete: (() => void) | null; justPaid?: boolean }) {
  const E = useAppEn('expenses');
  const cat = E ? E.categoryEn(e.category) : categoryLabel(e.category);
  const due = e.due ? dueIn(E, e.due) : null;
  const name = nameIn(E, e);
  const showCat = cat && bare(cat) !== bare(name);
  const meta = [showCat ? cat : '', e.recurring ? (E ? E.recurring : 'πάγιο') : '', counts ? '' : (E ? E.outOfStats : 'εκτός στατιστικών')].filter(Boolean).join(' · ');
  const slug = resolveCategory(e.category);
  const date = shortDate(e.date);

  return (
    <div className="exp-row" data-late={due?.late ? '' : undefined}>
      <span className="exp-date" style={{ ...TT.caption, fontVariantNumeric: 'tabular-nums' }}>
        {date}
      </span>
      <span className="exp-ico">{catIcon(slug)}</span>
      <span className="exp-main" style={{ minWidth: 0 }}>
        {/* ΣΕ ΠΟΛΥ ΣΤΕΝΗ ΟΘΟΝΗ Ο ΤΙΤΛΟΣ ΤΥΛΙΓΕΤΑΙ ΑΝΤΙ ΝΑ ΚΟΠΕΙ: μια ετικέτα με
            αποσιωπητικά δεν είναι ετικέτα. Πάνω από τα 360 τίποτα δεν αλλάζει. */}
        <span className="exp-title" style={{ ...TT.body, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {name}
        </span>
        <span className="exp-meta" style={{ ...TT.caption, display: 'flex', alignItems: 'center', gap: 6, marginTop: 2, flexWrap: 'wrap' }}>
          {/* Στο τηλέφωνο η στήλη της ημερομηνίας φεύγει και η ημερομηνία
              μπαίνει εδώ, πρώτη στη γραμμή περιγραφής. */}
          {/* Ημερομηνία και περιγραφή σε ΕΝΑ κομμάτι κειμένου: το «·» κολλά με
              αδιάσπαστα κενά και στις δύο μεριές, οπότε δεν αρχίζει ούτε
              τελειώνει ποτέ γραμμή. */}
          <span className="exp-meta-line">
            <span className="exp-date-inline" style={{ fontVariantNumeric: 'tabular-nums' }}>{date}</span>
            {meta && <span className="exp-meta-txt">{meta}</span>}
          </span>
          {/* Η ΠΡΟΘΕΣΜΙΑ ΕΙΝΑΙ ΥΠΕΝΘΥΜΙΣΗ, ΟΧΙ ΣΦΑΛΜΑ. Το ληξιπρόθεσμο κρατά
              τόνο επειδή είναι εξαίρεση και ζητά κίνηση· η επερχόμενη
              προθεσμία δεν ζητά τίποτα ακόμη και μένει ουδέτερη. */}
          {due && (
            <span className="exp-due" data-late={due.late ? '' : undefined}>
              {due.text.charAt(0).toUpperCase() + due.text.slice(1)}
            </span>
          )}
        </span>
      </span>
      {/* ΜΙΑ ΟΡΑΤΗ ΕΝΕΡΓΕΙΑ ΑΝΑ ΓΡΑΜΜΗ, ΟΙ ΑΛΛΕΣ ΣΤΟ «⋯» (17/11/2026). Στο
          τηλέφωνο κάθε γραμμή είχε από κάτω μια δεύτερη σειρά με «Επεξεργασία»
          και «Διαγραφή» σε γράμματα: δεκαεπτά γραμμές, δεκαεπτά σειρές
          κουμπιών και η λίστα διπλάσια σε ύψος. Η επεξεργασία και η διαγραφή
          είναι σπάνιες· ζουν στο «⋯», όπως στους Ενοικιαστές και στους Πελάτες.
          Η διαγραφή μένει κόκκινη μέσα στο μενού και ζητά επιβεβαίωση όπως
          πριν. Το «Πληρώθηκε» είναι η ενέργεια της γραμμής και μένει ορατό,
          μόνο όπου κάτι είναι απλήρωτο. Ο απλήρωτος λογαριασμός δεν είναι
          δαπάνη ακόμη: το «⋯» του έχει μόνο τη διαγραφή του λογαριασμού. */}
      {!e.paid ? (
        <span className="exp-pay">
          <button type="button" className="exp-pay-btn" onClick={onPaid} disabled={busy}
            aria-label={E ? `${E.markPaid}: ${name}, ${fe(e.amount)}` : `Σήμανση πληρωμής: ${name}, ${fe(e.amount)}`}>
            <Check size={14} aria-hidden="true" /><span className="exp-pay-txt">{E ? (busy ? E.working : E.markPaid) : busy ? 'Γίνεται…' : 'Σήμανση πληρωμής'}</span>
          </button>
        </span>
      ) : justPaid ? (
        // Η ΚΑΤΑΣΤΑΣΗ ΜΕΤΑ ΤΗΝ ΕΝΕΡΓΕΙΑ. Το κουμπί έλεγε «Πληρώθηκε» πριν
        // πληρωθεί τίποτα· τώρα η ενέργεια λέγεται «Σήμανση πληρωμής» και η
        // κατάσταση «Πληρώθηκε ✓» φαίνεται αφού γίνει.
        <span className="exp-pay exp-paid-done" role="status">{E ? E.paidDone : 'Πληρώθηκε ✓'}</span>
      ) : <span className="exp-pay" aria-hidden="true" />}
      {/* ── ΤΟ ΠΟΣΟ ΕΙΝΑΙ ΔΙΚΟ ΤΟΥ ΚΕΛΙ ─────────────────────────────────────
          Ζούσε μέσα στο ίδιο span με τα κουμπιά και στα 375 έβγαινε 136
          εικονοστοιχεία εκτός οθόνης. Κρατά τη δική του θέση στην πρώτη σειρά
          σε κάθε πλάτος. Το ποσό είναι ποσό, όχι κρίση: δεν βάφεται. */}
      <span className="exp-more-cell">
        {(onEdit || onDelete) && (
          <ActionMenu iconOnly label={E ? E.actionsFor(name, e.amount) : `Ενέργειες για ${name}, ${fe(e.amount)}`} items={[
            ...(onEdit ? [{ key: 'edit', label: E ? E.edit : 'Επεξεργασία', icon: <Pencil size={15} aria-hidden="true" />, onClick: onEdit }] : []),
            ...(onDelete ? [{ key: 'del', label: e.expenseId ? (E ? E.delete : 'Διαγραφή δαπάνης') : (E ? E.deleteBill : 'Διαγραφή λογαριασμού'), description: `${name} · ${fe(e.amount)}`, danger: true, icon: <Trash2 size={15} aria-hidden="true" />, onClick: onDelete }] : []),
          ]} />
        )}
      </span>
      <span className="exp-amount" style={{ fontSize: 14, fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: counts ? 'var(--text-primary)' : 'var(--text-tertiary)', textDecoration: counts ? 'none' : 'line-through', textDecorationColor: 'var(--border-default)', whiteSpace: 'nowrap' }}>
        {fe(e.amount)}
      </span>
    </div>
  );
}

const FIELD: React.CSSProperties = {
  height: T.h.lg, padding: '0 14px', borderRadius: T.radius.inner,
  border: '1px solid var(--border-default)', background: 'var(--bg-surface)',
  color: 'var(--text-primary)', fontSize: 14, fontFamily: T.font.sans, outline: 'none', width: '100%', boxSizing: 'border-box',
};
const LAB: React.CSSProperties = { display: 'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 };

// ── ΤΟ ΑΦΜ ΤΟΥ ΠΡΟΜΗΘΕΥΤΗ ─────────────────────────────────────────────────
/**
 * ΤΙ ΕΛΕΙΠΕ: η στήλη `supplier_afm` υπάρχει, ο φάκελος του λογιστή μετρά τις
 * δαπάνες που δεν την έχουν και η εξαγωγή έχει στήλη γι' αυτήν — αλλά η μόνη
 * διαδρομή που την ΕΓΡΑΦΕ ήταν η σάρωση παραστατικού. Ο,τι γραφόταν με το χέρι
 * έφτανε στον λογιστή χωρίς ΑΦΜ και το ταίριασμα γινόταν με το όνομα: τρεις
 * διαφορετικοί «Συντήρηση Παπαδόπουλος» είναι τρία διαφορετικά τιμολόγια.
 *
 * Ο ΕΛΕΓΧΟΣ ΕΙΝΑΙ Ο ΥΠΑΡΧΩΝ, ένας για όλη την εφαρμογή (lib/core/greek.ts):
 * εννέα ψηφία με άθροισμα ελέγχου και δέχεται τα κενά του εκκαθαριστικού
 * («094 014 201»). Στη βάση γράφονται μόνο τα ψηφία, γιατί ο περιορισμός της
 * στήλης είναι `^[0-9]{9}$`.
 */
function AfmField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const bad = value.trim() !== '' && !isValidAfm(value);
  const id = useId();
  const A = useAppEn('expenses')?.afm;
  return (
    // ΠΑΙΡΝΕΙ ΤΟ ΠΛΑΤΟΣ ΤΟΥ ΚΕΛΙΟΥ ΤΟΥ, ΔΕΝ ΤΟ ΟΡΙΖΕΙ ΜΟΝΟ ΤΟΥ. Το πεδίο
    // κουβαλούσε δικό του `flex: 0 1 190px`, οπότε σε όποιο πλέγμα κι αν
    // έμπαινε στεκόταν 190 εικονοστοιχεία μέσα σε στήλη άλλου πλάτους και το
    // δεξί του άκρο δεν έπεφτε σε καμία κάθετη της φόρμας. Το πόσο φαρδύ είναι
    // ένα πεδίο το αποφασίζει η στήλη· εδώ μένει μόνο τι γράφει.
    <div style={{ minWidth: 0 }}>
      {/* Η ΟΔΗΓΙΑ ΠΙΣΩ ΑΠΟ ΤΟ ΚΥΚΛΑΚΙ. Διαβάζεται μία φορά στη ζωή του
          χρήστη: γιατί ζητείται ένα προαιρετικό πεδίο. Μόνιμα ορατή, έπιανε
          240 εικονοστοιχεία δίπλα σε κάθε καταχώρηση δαπάνης και έλεγε στον
          εκατοστό λογαριασμό ό,τι είχε πει στον πρώτο. */}
      <span style={{ ...LAB, display: 'flex', alignItems: 'center' }}>
        <label htmlFor={id}>{A ? A.label : 'ΑΦΜ προμηθευτή'}</label>
        <InfoHint label={A ? A.why : 'Γιατί ζητείται το ΑΦΜ'}>{A ? A.hint : 'Προαιρετικό. Χωρίς αυτό, ο λογιστής ταιριάζει τα παραστατικά με το όνομα.'}</InfoHint>
      </span>
      <input id={id} value={value} onChange={e => onChange(e.target.value)} inputMode="numeric" maxLength={13}
        aria-invalid={bad || undefined}
        style={{ ...FIELD, fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}
        placeholder={A ? A.placeholder : 'Εννέα ψηφία'} />
      {/* Το λάθος ΦΑΙΝΕΤΑΙ, δεν κρύβεται πουθενά: κάθεται κάτω από το πεδίο που
          το γέννησε, εκεί που το ψάχνει το μάτι μετά την πληκτρολόγηση. Είναι η
          τελευταία σειρά της φόρμας, οπότε τίποτα δεν μετακινείται από κάτω. */}
      {bad && (
        <span style={{ ...TT.caption, display: 'block', marginTop: 6, lineHeight: 1.5 }}>
          {A ? A.bad : 'Δεν είναι έγκυρο ΑΦΜ. Εννέα ψηφία, όπως στο παραστατικό.'}
        </span>
      )}
    </div>
  );
}

// ── ΕΠΕΞΕΡΓΑΣΙΑ ΥΠΑΡΧΟΥΣΑΣ ΔΑΠΑΝΗΣ ────────────────────────────────────────
/**
 * ΤΙ ΔΕΝ ΥΠΗΡΧΕ: καμία οθόνη δεν άλλαζε δαπάνη που είχε ήδη γραφτεί. Ενα λάθος
 * ποσό ή μια λάθος κατηγορία διορθωνόταν μόνο με διαγραφή και ξαναγράψιμο —
 * και η διαγραφή δεν προσφέρεται καν για πληρωμένη δαπάνη (removeIfUnpaid).
 *
 * Η ΚΑΤΗΓΟΡΙΑ ΣΕΡΝΕΙ ΤΗΝ ΟΜΑΔΑ ΜΑΖΙ ΤΗΣ. Το `expense_group` κρίνει την
 * έκπτωση και μια ενημέρωση που άλλαζε μόνο την κατηγορία θα άφηνε γραμμή
 * «ΕΝΦΙΑ» με ομάδα «fixed», δηλαδή μη εκπεστέα δαπάνη δηλωμένη ως εκπεστέα. Η
 * ομάδα ξαναπαράγεται εδώ από την ταξινομία, όπως και στην καταχώρηση.
 */
function EditExpense({ row, userId, counts, onCountsChange, onClose, onSaved }: {
  row: LedgerExpense; userId: string;
  /** Μετρά η δαπάνη στα στατιστικά; Ο κανόνας ζει στη ρύθμιση του ακινήτου. */
  counts: boolean;
  onCountsChange: (on: boolean) => Promise<void>;
  onClose: () => void; onSaved: () => Promise<void>;
}) {
  const supabase = useMemo(() => createClient(), []);
  const EX = useAppEn('expenses');
  const F = EX?.form;
  const [what, setWhat] = useState((row.description || '').trim());
  // ═══ ΔΕΥΤΕΡΟΣ ΜΟΡΦΟΠΟΙΗΤΗΣ ΠΟΣΟΥ, ΣΤΟ ΙΔΙΟ ΑΡΧΕΙΟ, ΜΕ ΑΛΛΗ ΕΞΟΔΟ ═══════════
  // Εδώ ζούσε ένα `n.toFixed(2).replace('.', ',')`, δηλαδή ποσό χωρίς τελεία
  // χιλιάδων. Δαπάνη 1.234,50€ γραφόταν «1.234,50€» στη γραμμή της λίστας,
  // «1.234,50€» στην επιβεβαίωση διαγραφής της ίδιας γραμμής και «1234,50»
  // μέσα στο πεδίο που ανοίγει από εκείνη τη γραμμή. Το ίδιο ποσό, τρεις
  // θέσεις, δύο γραφές.
  //
  // Ο κύκλος κλείνει: ο κοινός `fn` γράφει «1.234,50» και το `parseAmount`
  // διαβάζει ρητά αυτή τη μορφή πίσω, οπότε ό,τι φαίνεται στο πεδίο
  // ξαναδιαβάζεται σωστά στην αποθήκευση.
  const [amount, setAmount] = useState(fn(Number(row.amount) || 0, 2));
  const [date, setDate] = useState(String(row.date || '').slice(0, 10) || athensToday());
  // ΚΕΝΟ ΣΗΜΑΙΝΕΙ «ΔΕΝ ΤΗΝ ΞΕΡΟΥΜΕ», ΟΧΙ «ΑΛΛΟ». Το κείμενο της βάσης μπορεί να
  // μην είναι στην ταξινομία — αυτές ακριβώς είναι οι γραμμές που «θέλουν μια
  // ματιά» και για τις οποίες ανοίγει η οθόνη. Προεπιλογή «Άλλο» θα έδειχνε
  // κατηγορία που κανείς δεν διάλεξε και ένα αφηρημένο πάτημα θα την έγραφε.
  const [slug, setSlug] = useState(resolveCategory(row.category) || '');
  // Η ΑΡΧΙΚΗ ΕΠΙΛΟΓΗ ΚΡΑΤΙΕΤΑΙ ΓΙΑ ΝΑ ΞΕΡΟΥΜΕ ΑΝ ΕΓΙΝΕ ΔΙΟΡΘΩΣΗ. Οποιος
  // ανοίγει τη φόρμα για να αλλάξει ποσό δεν διδάσκει τίποτα για τις
  // κατηγορίες και δεν πρέπει να γράφεται κανόνας στο όνομά του.
  const initialSlug = useMemo(() => resolveCategory(row.category) || '', [row.category]);
  const [afm, setAfm] = useState(row.supplier_afm || '');
  // Ο ΔΙΑΚΟΠΤΗΣ ΑΚΟΛΟΥΘΕΙ ΤΟ «ΑΚΥΡΩΣΗ» ΤΟΥ ΠΑΡΑΘΥΡΟΥ. Γραμμένος κατευθείαν στη
  // βάση θα ήταν το μόνο πράγμα εδώ μέσα που η ακύρωση δεν θα ανέτρεπε.
  const [countsDraft, setCountsDraft] = useState(counts);
  const [saving, setSaving] = useState(false);

  const amt = parseAmount(amount);
  const afmOk = afm.trim() === '' || isValidAfm(afm);
  // Το ΑΦΜ λέει μόνο του τι του φταίει, δίπλα στο πεδίο. Εδώ μένει ό,τι δεν
  // φαίνεται αλλού, ώστε το κλειδωμένο κουμπί να μην είναι ποτέ ανεξήγητο.
  // Η ημερομηνία είναι NOT NULL στη βάση και ο επιλογέας έχει «Εκκαθάριση»:
  // το '' γύριζε «Δεν αποθηκεύτηκε» χωρίς να λέει γιατί (22007).
  const missing = !what.trim() ? (F ? F.needWhat : 'Θέλει περιγραφή.')
    : (amt === null || amt <= 0) ? (F ? F.needAmount : 'Θέλει ποσό μεγαλύτερο από μηδέν.')
    : !date ? (F ? F.needDate : 'Θέλει ημερομηνία.')
    : null;
  const ready = !missing && afmOk;

  const save = async () => {
    if (!ready || amt === null) return;
    setSaving(true);
    try {
      const cat = slug ? BY_SLUG[slug] : null;
      const { error } = await expenseStore.update(supabase, row.id, {
        description: what.trim(),
        amount: amt,
        date,
        // Χωρίς επιλογή, η κατηγορία της βάσης μένει ακριβώς όπως είναι: η
        // ενημέρωση διορθώνει ό,τι άγγιξε ο χρήστης και τίποτα άλλο.
        ...(cat ? { category: cat.label, expense_group: expenseStore.groupOf(cat.label) } : {}),
        supplier_afm: afm.trim() ? afmDigits(afm) : null,
      });
      if (error) throw error;
      // Η ΔΙΟΡΘΩΣΗ ΤΗΣ ΚΑΤΗΓΟΡΙΑΣ ΔΕΝ ΧΑΝΕΤΑΙ. Οταν ο ιδιοκτήτης αλλάζει την
      // κατηγορία ενός παρόχου, ο κανόνας γράφεται στο ΟΝΟΜΑ του παρόχου και
      // ισχύει από την επόμενη φορά: δώδεκα ίδιες διορθώσεις τον χρόνο γίνονται
      // μία. Η αποτυχία της εγγραφής ΔΕΝ ακυρώνει την αποθήκευση της δαπάνης
      // και δεν εμφανίζεται: η δαπάνη είναι το ζητούμενο, ο κανόνας το επιπλέον.
      // Ο κανόνας «μετρά ή όχι» ζει σε άλλη ρύθμιση, όχι στη γραμμή της δαπάνης:
      // γράφεται μόνο αν άλλαξε, ώστε ένα άνοιγμα και κλείσιμο να μην ξαναγράφει
      // ολόκληρο το αντικείμενο των προϋπολογισμών χωρίς λόγο.
      if (countsDraft !== counts) await onCountsChange(countsDraft);
      if (slug !== initialSlug && cat) {
        const action = hintAction(row.store_vendor, what, cat.label);
        if (action && 'forget' in action) await hintStore.forget(supabase, userId, action.key);
        else if (action) await hintStore.learn(supabase, userId, action.key, action.category);
      }
      notify(EX ? EX.savedOk : 'Αποθηκεύτηκε');
      onClose();
      await onSaved();
    } catch (err) { notifyError(teamSay(err) ?? (EX ? EX.notSaved : 'Δεν αποθηκεύτηκε. Δοκίμασε ξανά.')); }
    finally { setSaving(false); }
  };

  return (
    // Η ΔΙΑΓΡΑΦΗ ΔΕΝ ΕΙΝΑΙ ΕΔΩ ΚΑΙ ΕΙΝΑΙ ΑΠΟΦΑΣΗ. Ζει στη ΓΡΑΜΜΗ, όπου φτάνει
    // με ένα πάτημα: η πιο κοινή διόρθωση δεν πρέπει να περνά από φόρμα που ο
    // χρήστης δεν ήθελε να ανοίξει. Και δεν προσφέρεται και στα δύο σημεία —
    // δύο δρόμοι για την ίδια οριστική ενέργεια είναι δύο ευκαιρίες να πατηθεί
    // κατά λάθος.
    // ΤΟ ΠΛΑΤΟΣ ΒΓΑΙΝΕΙ ΑΠΟ ΤΟ ΠΛΕΓΜΑ, ΟΧΙ ΑΝΑΠΟΔΑ. Πέντε πεδία σε μία σειρά
    // ζητούν 104+154+186+128 για τα τέσσερα γνωστού μήκους, συν 48 για τα
    // τέσσερα κενά, δηλαδή 620· στο «lg» (760, άρα 712 περιεχόμενο) θα έμεναν
    // 92 για την περιγραφή. Στο «xl» μένουν 312, που είναι πλάτος περιγραφής.
    <Modal open onClose={onClose} title={F ? F.editTitle : 'Επεξεργασία δαπάνης'} size="xl"
      footerInfo={missing ?? undefined}
      footer={<>
        <Btn variant="secondary" onClick={onClose}>{EX ? EX.cancel : 'Ακύρωση'}</Btn>
        <Btn variant="primary" onClick={save} disabled={saving || !ready}>
          {F && EX ? (saving ? EX.working : F.save) : saving ? 'Γίνεται…' : 'Αποθήκευση'}
        </Btn>
      </>}>
      {/* ═══ ΜΙΑ ΣΕΙΡΑ, ΟΧΙ ΤΕΣΣΕΡΙΣ ═════════════════════════════════════════
          Τα πέντε πεδία κάθονταν σε τέσσερα επίπεδα: η περιγραφή μόνη της σε όλο
          το πλάτος, το ζευγάρι ποσό και ημερομηνία, η κατηγορία μόνη της, το ΑΦΜ
          μόνο του. Τέσσερα ξεκινήματα, τέσσερα τέλη, καμία κάθετη κοινή.

          Και τα πέντε είναι ΜΙΚΡΑ και ΓΝΩΣΤΑ: μια λέξη, ένα ποσό, μια ημερομηνία,
          μια επιλογή, εννέα ψηφία. Κανένα δεν χρειάζεται δική του σειρά. Ο λόγος
          που ανοίγει αυτό το παράθυρο είναι σχεδόν πάντα ΕΝΑ λάθος πεδίο: όσο
          πιο γρήγορα το βρίσκει το μάτι, τόσο πιο σύντομα κλείνει.

          ΠΛΗΡΗΣ ΚΑΤΑΛΟΓΟΣ ΚΑΤΗΓΟΡΙΩΝ, ΟΧΙ ΠΡΟΤΑΣΕΙΣ. Στην καταχώρηση τα πλακίδια
          μαντεύουν από την περιγραφή, γιατί εκεί δεν υπάρχει ακόμη κατηγορία. Εδώ
          υπάρχει και ο λόγος που άνοιξε η οθόνη είναι συχνά ότι είναι λάθος: μια
          λίστα με ΟΛΕΣ τις κατηγορίες απαντά σε αυτό, έξι πλακίδια όχι. */}
      <div className="exp-edit">
        <label className="exp-edit-wide" style={{ minWidth: 0 }}>
          <span style={LAB}>{F ? F.what : 'Περιγραφή'}</span>
          <Dictation value={what} onChange={setWhat}>
            <input aria-label={F ? F.what : 'Περιγραφή'} value={what} onChange={e => setWhat(e.target.value)} style={FIELD}
              placeholder={F ? F.whatPlaceholder : 'λογαριασμός ΔΕΗ, υδραυλικός'} />
          </Dictation>
        </label>
        {/* Ίδια γεωμετρία με την καταχώρηση: το ευρώ μέσα στο πεδίο, δεξιά. */}
        <label style={{ minWidth: 0, position: 'relative' }}>
          <span style={LAB}>{F ? F.amount : 'Ποσό'}</span>
          {/* Το δεξί περιθώριο του πεδίου (14) συν 20 για το «€» που κάθεται πάνω του. */}
          <input value={amount} onChange={e => setAmount(e.target.value)} inputMode="decimal"
            style={{ ...FIELD, paddingRight: 14 + T.sp.xl, textAlign: 'right', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}
            placeholder="0,00" />
          <span aria-hidden style={{ position: 'absolute', right: 14, bottom: 0, height: T.h.lg, display: 'flex', alignItems: 'center', fontSize: 14, color: 'var(--text-tertiary)', pointerEvents: 'none' }}>€</span>
        </label>
        <div style={{ minWidth: 0 }}>
          <span style={LAB}>{F ? F.date : 'Ημερομηνία'}</span>
          <DatePicker value={date} onChange={setDate} />
        </div>
        <div style={{ minWidth: 0 }}>
          <span style={LAB}>{F ? F.category : 'Κατηγορία'}</span>
          <CustomSelect value={slug} onChange={setSlug} ariaLabel={F ? F.categoryLabel : 'Κατηγορία δαπάνης'}
            placeholder={F ? F.noCategory : 'Χωρίς κατηγορία'}
            options={CATEGORIES.map(c => ({ value: c.slug, label: EX ? EX.categories[c.slug] ?? c.label : c.label }))} />
        </div>
        <AfmField value={afm} onChange={setAfm} />
      </div>
      {/* ═══ Η ΕΞΑΙΡΕΣΗ ΕΓΙΝΕ ΔΙΑΚΟΠΤΗΣ ΚΑΙ ΗΡΘΕ ΕΔΩ ═══════════════════════
          ΠΟΥ ΗΤΑΝ: σε άλλη καρτέλα, μέσα στον προϋπολογισμό, σε λίστα που
          χτιζόταν ΜΟΝΟ από τον τρέχοντα μήνα. Για να μη μετρά μια δαπάνη ο
          χρήστης την έβλεπε εδώ, άλλαζε καρτέλα, την ξαναέβρισκε και την
          έσβηνε εκεί — και τον Ιούλιο δεν μπορούσε καθόλου.

          ΓΙΑΤΙ ΣΤΟ ΠΑΡΑΘΥΡΟ ΚΑΙ ΟΧΙ ΠΑΝΩ ΣΤΗ ΓΡΑΜΜΗ. Η γραμμή κουβαλά ήδη
          τρεις ενέργειες που εμφανίζονται στην αιώρηση· τέταρτο χειριστήριο
          δίπλα τους, σε κάθε μία από δεκάδες σειρές, είναι θόρυβος σε μια
          λίστα που διαβάζεται. Η γραμμή ΔΕΙΧΝΕΙ την κατάσταση (διαγραμμένο
          ποσό, «εκτός στατιστικών») και το παράθυρο, ένα πάτημα μακριά, την
          αλλάζει: εκεί ζει ήδη κάθε άλλη ιδιότητα της δαπάνης.

          ΟΛΟ ΤΟ ΠΛΑΤΟΣ ΚΑΙ ΟΧΙ ΕΚΤΟ ΚΕΛΙ ΤΟΥ ΠΛΕΓΜΑΤΟΣ: δεν είναι πεδίο της
          δαπάνης, είναι κανόνας γι' αυτήν. Και ως έκτο κελί θα άνοιγε δεύτερη
          σειρά με τέσσερα κενά δίπλα του. */}
      <div className="exp-count">
        <span style={{ minWidth: 0 }}>
          <span style={{ ...TT.body, display: 'block' }}>{F ? F.counts : 'Μετρά στα στατιστικά'}</span>
          <span style={{ ...TT.caption, display: 'block', marginTop: 2 }}>
            {F ? F.countsHint : 'Μετρά στο σύνολο της χρονιάς, μένει έξω από τη σύγκριση μηνών και τους μέσους όρους.'}
          </span>
        </span>
        <Toggle on={countsDraft} onChange={setCountsDraft} ariaLabel={F ? F.counts : 'Μετρά στα στατιστικά'} />
      </div>
    </Modal>
  );
}

/**
 * Τι ξέρουμε ΗΔΗ για μια δαπάνη που περιμέναμε και δεν ήρθε.
 *
 * ΤΟ ΠΟΣΟ ΛΕΙΠΕΙ ΕΠΙΤΗΔΕΣ. Ολα τα άλλα τα ξέρει το ιστορικό με βεβαιότητα:
 * ποιος στέλνει, τι κατηγορία είναι, πότε το περιμέναμε. Το ποσό ΟΧΙ — αλλάζει
 * κάθε φορά. Προσυμπληρωμένο «70», ένα βιαστικό πάτημα θα έγραφε στα βιβλία
 * νούμερο που δεν είδε ποτέ κανείς σε λογαριασμό. Το τυπικό ποσό λέγεται στη
 * γραμμή από πάνω, ώστε ο χρήστης να ξέρει τι ψάχνει.
 */
interface AddSeed {
  /** Ποια σειρά το γέννησε. Κάνει τη φόρμα να ξαναχτίζεται σε ΚΑΘΕ αλλαγή. */
  id: string;
  what: string;
  date: string;
  slug: string;
}

function QuickAdd({ propertyId, userId, seed, onDone }: { propertyId: string; userId: string; seed?: AddSeed; onDone: () => void }) {
  const supabase = createClient();
  const EX = useAppEn('expenses');
  const F = EX?.form;
  const today = athensToday();
  const [what, setWhat] = useState(seed?.what ?? '');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(seed?.date || today);
  const [picked, setPicked] = useState<string>(seed?.slug ?? '');
  // Η κατηγορία του σπόρου έρχεται από το ιστορικό της σειράς, όχι από μαντεψιά
  // πάνω στην περιγραφή: δεν την ξαναγράφει ο αυτόματος χαρακτηρισμός.
  const [touched, setTouched] = useState(!!seed?.slug);
  const [paid, setPaid] = useState(true);
  const [due, setDue] = useState('');
  // ── ΠΟΙΟΣ ΠΛΗΡΩΝΕΙ ────────────────────────────────────────────────────────
  // Το μοντέλο διαμοιρασμού (lib/expenses/sharing.ts) διαβάζεται σε όλη την
  // εφαρμογή — προϋπολογισμός, εξόφληση λογαριασμού, λογιστική — αλλά ΓΡΑΦΟΤΑΝ
  // μόνο από τη φόρμα των «Συμβολαίων», δηλαδή από τη δεύτερη φόρμα δαπάνης που
  // δεν έπρεπε να υπάρχει. Ζει τώρα εδώ, στη μία φόρμα.
  const [paidBy, setPaidBy] = useState('owner');
  /** «Περισσότερα»: ΚΛΕΙΣΤΟ εξ ορισμού. Κλειδωμένο δεν είναι, μόνο μαζεμένο. */
  const [moreOpen, setMoreOpen] = useState(false);
  const [sharePct, setSharePct] = useState('');
  // ΑΦΜ προμηθευτή: το πεδίο που ζητά ο φάκελος του λογιστή και δεν υπήρχε
  // πουθενά στη χειροκίνητη καταχώρηση. Βλ. AfmField παραπάνω.
  const [afm, setAfm] = useState('');
  const [saving, setSaving] = useState(false);
  // Ένα αναγνωριστικό ανά άνοιγμα της φόρμας: αν χαθεί η απάντηση, το δεύτερο
  // πάτημα γράφει στην ίδια γραμμή και δεν φτιάχνει δεύτερη δαπάνη.
  const [rowId] = useState(() => crypto.randomUUID());
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => { first.current?.focus(); }, []);

  // Η κατηγορία μαντεύεται από την περιγραφή, μέχρι ο χρήστης να τη διορθώσει.
  // Μόλις την αγγίξει, σταματάμε να μαντεύουμε: τίποτα πιο εκνευριστικό από
  // πεδίο που αλλάζει μόνο του αφού το διόρθωσες.
  const slug = touched ? picked : (resolveCategory(what) || '');
  const afmOk = afm.trim() === '' || isValidAfm(afm);

  const save = async () => {
    // ΕΝΑΣ ΑΝΑΓΝΩΣΤΗΣ ΠΟΣΟΥ ΓΙΑ ΟΛΗ ΤΗΝ ΕΦΑΡΜΟΓΗ. Ηταν
    // `parseFloat(amount.replace(',', '.'))`: το «1.234,56» γινόταν «1.234.56»
    // και μετά 1,23 ευρώ — τρεις τάξεις μεγέθους λάθος, σιωπηλά, στη μία φόρμα
    // καταχώρησης. Το `parseAmount` κρίνει από το τελευταίο σύμβολο και το
    // διαβάζει σωστά και στις δύο γραφές, με 19 ελέγχους από πίσω.
    const amt = parseAmount(amount);
    if (!what.trim() || amt === null || amt <= 0 || !afmOk) return;
    // Η ΗΜΕΡΟΜΗΝΙΑ ΛΕΓΕΤΑΙ, ΔΕΝ ΑΠΟΡΡΙΠΤΕΤΑΙ ΑΠΟ ΤΗ ΒΑΣΗ. Ο επιλογέας έχει
    // «Εκκαθάριση»· το '' έφτανε στη στήλη (date, NOT NULL) και ο χρήστης έβλεπε
    // «Δεν αποθηκεύτηκε. Δοκίμασε ξανά.», που δεν θα πετύχαινε ποτέ.
    if (!(paid ? date : (due || date))) { notifyError(F ? F.fillDate : 'Συμπλήρωσε ημερομηνία.'); return; }
    setSaving(true);
    try {
      // Ο SUPABASE ΔΕΝ ΠΕΤΑΕΙ ΕΞΑΙΡΕΣΗ ΣΕ ΣΦΑΛΜΑ ΒΑΣΗΣ — ΕΠΙΣΤΡΕΦΕΙ { error }.
      //
      // Χωρίς αποδόμηση του `error`, η κλήση «πετύχαινε» πάντα: το catch από
      // κάτω δεν ενεργοποιούνταν ποτέ, ο χρήστης έπαιρνε «Καταχωρήθηκε» και το
      // onDone() έκλεινε τη φόρμα. Η δαπάνη είχε χαθεί και εκείνος το αγνοούσε.
      // Παραβίαση RLS, περιορισμός στήλης ή πεσμένο δίκτυο έδιναν όλα το ίδιο:
      // ψεύτικη επιβεβαίωση.
      const cat = slug ? BY_SLUG[slug] : null;
      // Το ποσοστό έχει νόημα μόνο στις μοιρασμένες περιπτώσεις· αλλιώς μένει
      // κενό, ώστε να μη γραφτεί «50%» σε δαπάνη που πληρώνει ολόκληρη ο ίδιος.
      const pct = SHARED_SCOPES.has(paidBy) ? parseInt(sharePct, 10) : NaN;
      const sharing = {
        paid_by: paidBy,
        share_percent: Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : null,
      };

      if (!paid) {
        // ΤΟ ΑΠΛΗΡΩΤΟ ΕΙΝΑΙ ΥΠΟΧΡΕΩΣΗ, ΟΧΙ ΔΑΠΑΝΗ ΠΟΥ ΕΓΙΝΕ.
        //
        // Πριν, η «ημερομηνία λήξης» γραφόταν στη στήλη `date` μιας δαπάνης —
        // δηλαδή στη στήλη που σημαίνει «πότε ΕΓΙΝΕ», όχι «πότε ΛΗΓΕΙ». Τρία
        // πράγματα χάνονταν μαζί: ο χρήστης δεν έβλεπε ποτέ «λήγει σε 3 μέρες»
        // (η προθεσμία στον πυρήνα έρχεται από τον λογαριασμό), η υποχρέωση δεν
        // εμφανιζόταν στους Λογαριασμούς ούτε στα ληξιπρόθεσμα και το ποσό
        // μετρούσε σε ΜΕΛΛΟΝΤΙΚΟ μήνα.
        //
        // Ο πυρήνας (lib/expenses/ledger.ts) ήδη ξέρει τι είναι: απλήρωτος
        // λογαριασμός που μετράει στην ημερομηνία λήξης του.
        const { error } = await billStore.addOnce(supabase, propertyId, userId, {
          name: what.trim(),
          amount: amt,
          category: slug || 'other',
          due_date: due || date,
          paid: false,
          recurring: false,
          ...sharing,
        }, rowId);
        if (error) throw error;
      } else {
        // Η ΟΜΑΔΑ ΕΙΝΑΙ ΤΟ ΠΕΔΙΟ ΠΟΥ ΚΡΙΝΕΙ ΤΗΝ ΕΚΠΤΩΣΗ ΚΑΙ ΔΕΝ ΓΡΑΦΟΤΑΝ. Η
        // κύρια, διαφημισμένη διαδρομή καταχώρησης παρήγαγε δαπάνες με κενή
        // ομάδα — που το isGroupDeductible θεωρεί ΜΗ εκπεστέες. Την παράγει
        // πλέον το στρώμα, από την κατηγορία, για κάθε οθόνη το ίδιο.
        const { error } = await expenseStore.addOnce(supabase, {
          ...expenseStore.row({ propertyId, userId }, {
            description: what.trim(),
            amount: amt,
            date,
            category: cat ? cat.label : 'Άλλο',
            paid: true,
            // Μόνο τα ψηφία: ο περιορισμός της στήλης είναι `^[0-9]{9}$` και το
            // «094 014 201» του εκκαθαριστικού θα το απέρριπτε η βάση.
            supplier_afm: afm.trim() ? afmDigits(afm) : null,
          }),
          ...sharing,
        }, rowId);
        if (error) throw error;
      }
      // Πρώτη δαπάνη: το σκαλί όπου η εφαρμογή παύει να είναι άδεια φόρμα.
      // Καταγράφεται το ΠΩΣ μπήκε, όχι το τι είναι: ποσό, περιγραφή, πάροχος
      // και ΑΦΜ δεν φεύγουν ποτέ από τη γραμμή τους.
      void track(supabase, PRODUCT_EVENTS.expense_added, { source: 'manual' });
      notify(F ? (paid ? F.recorded : F.recordedPending) : paid ? 'Καταχωρήθηκε' : 'Καταχωρήθηκε ως εκκρεμής υποχρέωση');
      onDone();
    } catch (err) { notifyError(teamSay(err) ?? (EX ? EX.notSaved : 'Δεν αποθηκεύτηκε. Δοκίμασε ξανά.')); }
    finally { setSaving(false); }
  };

  return (
    <Section>
      {/* ── ΤΑ ΠΕΔΙΑ ΕΧΟΥΝ ΦΥΣΙΚΟ ΠΛΑΤΟΣ ────────────────────────────────────
          Ήταν `repeat(auto-fit, minmax(160px, 1fr))`: σε οθόνη 1.500 το πεδίο
          του ποσού γινόταν 350 εικονοστοιχείων για τέσσερα ψηφία και ο
          επιλογέας «Ποιος πληρώνει» έπιανε ολόκληρη τη γραμμή για τέσσερις
          λέξεις. Το μέγεθος ενός πεδίου είναι υπόσχεση για το περιεχόμενό του.

          ΔΥΟ ΣΕΙΡΕΣ, ΟΧΙ ΤΡΕΙΣ. Η κατηγορία καθόταν μόνη της σε μια σειρά και
          άφηνε δύο άδειες στήλες δίπλα της, ενώ το «Ποιος πληρώνει» κρατούσε
          ολόκληρη τρίτη σειρά από κάτω. Είναι η ίδια ερώτηση δύο φορές («τι
          είναι αυτή η δαπάνη» και «ποιανού είναι»): κάθεται τώρα στην ίδια
          γραμμή και η φόρμα κοντύνει κατά μία σειρά. */}
      <div className="qa-form">
      {/* ═══ ΜΙΑ ΣΕΙΡΑ ΓΙΑ ΤΗΝ ΚΑΤΑΧΩΡΗΣΗ, Η ΙΔΙΑ ΜΕ ΤΗΣ ΔΙΟΡΘΩΣΗΣ ══════════
          Η φόρμα έπιανε ΤΡΕΙΣ σειρές: περιγραφή, ποσό, ημερομηνία· κατηγορία,
          ποιος πληρώνει, πληρώθηκε· και το ΑΦΜ μόνο του από κάτω. Επτά
          χειριστήρια για να γράψεις «ΔΕΗ 84,50».

          ΠΕΝΤΕ ΜΠΡΟΣΤΑ, ΔΥΟ ΠΙΣΩ. Μπροστά μένει ό,τι συμπληρώνεται ΚΑΘΕ φορά:
          τι, πόσο, πότε, τι είδους, πληρώθηκε. Πίσω από το «Περισσότερα» πάνε
          τα δύο που ο ιδιοκτήτης αγγίζει σπάνια: ο πληρωτής, που είναι «Μόνο
          εγώ» στη συντριπτική πλειοψηφία· το ΑΦΜ αφορά τον λογιστή.
          Καμία πληροφορία δεν χάνεται· παύει να ζητά χώρο σε κάθε καταχώρηση.

          ΚΑΙ ΤΟ ΠΛΕΓΜΑ ΕΙΝΑΙ ΤΟ ΙΔΙΟ ΜΕ ΤΟ ΠΑΡΑΘΥΡΟ ΔΙΟΡΘΩΣΗΣ. Τέσσερα από τα
          πέντε πεδία είναι κοινά και βρίσκονται στην ίδια θέση με τα ίδια
          πλάτη: όποιος έγραψε τη δαπάνη ξέρει ήδη πού να κοιτάξει για να τη
          διορθώσει. */}
      <div className="exp-edit">
        <label className="exp-edit-wide" style={{ minWidth: 0 }}>
          <span style={LAB}>{F ? F.what : 'Περιγραφή'}</span>
          <Dictation value={what} onChange={setWhat}>
            <input ref={first} aria-label={F ? F.what : 'Περιγραφή'} value={what} onChange={e => setWhat(e.target.value)} style={FIELD}
              placeholder={F ? F.whatPlaceholder : 'λογαριασμός ΔΕΗ, υδραυλικός'} />
          </Dictation>
        </label>
        {/* Το ευρώ ζει ΜΕΣΑ στο πεδίο, δεξιά, όπως σε κάθε άλλο ποσό της
            εφαρμογής. Χωρίς αυτό, ένα κενό κουτί δίπλα στη λέξη «Πόσο;» δεν
            έλεγε καν σε τι μονάδα απαντά ο χρήστης. */}
        <label style={{ minWidth: 0, position: 'relative' }}>
          <span style={LAB}>{F ? F.amount : 'Ποσό'}</span>
          {/* Το δεξί περιθώριο του πεδίου (14) συν 20 για το «€» που κάθεται πάνω του. */}
          <input value={amount} onChange={e => setAmount(e.target.value)} inputMode="decimal"
            style={{ ...FIELD, paddingRight: 14 + T.sp.xl, textAlign: 'right', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}
            placeholder="0,00" />
          <span aria-hidden style={{ position: 'absolute', right: 14, bottom: 0, height: T.h.lg, display: 'flex', alignItems: 'center', fontSize: 14, color: 'var(--text-tertiary)', pointerEvents: 'none' }}>€</span>
        </label>
        {/* ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΤΟΥ ΠΕΡΙΗΓΗΤΗ ΕΙΝΑΙ ΑΓΓΛΙΚΟ. Εδώ ζούσε ένα
            `<input type="date">`: άνοιγε «August 2026», με «Su Mo Tu», «Clear»
            και «Today», μέσα σε ελληνική οθόνη — και η γραμμή 08/09/2026 δεν
            έλεγε καν αν είναι 8 Σεπτεμβρίου ή 9 Αυγούστου, γιατί τη μορφή την
            επιλέγει η γλώσσα του περιηγητή. Ο επιλογέας της εφαρμογής είναι
            ελληνικός, με Δευτέρα πρώτη και ο ίδιος σε κάθε οθόνη. */}
        <div style={{ minWidth: 0 }}>
          <span style={LAB}>{F ? (paid ? F.date : F.dueDate) : paid ? 'Ημερομηνία' : 'Λήξη'}</span>
          <DatePicker value={paid ? date : (due || date)}
            onChange={v => (paid ? setDate(v) : setDue(v))} />
        </div>
        {/* Η ετικέτα μένει η κοινή `LAB`, όχι αυτή του CustomSelect: όλη η
            φόρμα χρησιμοποιεί την ίδια και η ενσωματωμένη έχει minHeight 32,
            οπότε θα ξεχώριζε η μία γραμμή από τις άλλες ακριβώς δίπλα της. */}
        <div style={{ minWidth: 0 }}>
          <span style={LAB}>{F ? F.category : 'Κατηγορία'}</span>
          <CustomSelect value={slug} onChange={v => { setPicked(v); setTouched(true); }} ariaLabel={F ? F.categoryLabel : 'Κατηγορία δαπάνης'}
            options={[{ value: '', label: F ? F.noCategory : 'Χωρίς κατηγορία' }, ...CATEGORIES.map(c => ({ value: c.slug, label: EX ? EX.categories[c.slug] ?? c.label : c.label }))]} />
        </div>
        {/* Ο ΔΙΑΚΟΠΤΗΣ ΔΙΠΛΑ ΣΤΗΝ ΗΜΕΡΟΜΗΝΙΑ ΠΟΥ ΟΡΙΖΕΙ. Ο ίδιος διακόπτης
            αλλάζει την ετικέτα εκείνου του πεδίου («Ημερομηνία» ή «Λήξη») και
            το αν η γραμμή γίνεται δαπάνη ή υποχρέωση: στην ίδια σειρά, η αιτία
            και το αποτέλεσμα φαίνονται μαζί. */}
        <div className="qa-paid" style={{ minWidth: 0 }}>
          <span style={LAB}>{F ? F.paid : 'Πληρώθηκε'}</span>
          <div style={{ height: T.h.lg, display: 'flex', alignItems: 'center' }}>
            <Toggle on={paid} onChange={setPaid} ariaLabel={F ? F.paid : 'Πληρώθηκε'} />
          </div>
        </div>
      </div>

      {/* ═══ ΤΑ ΔΥΟ ΠΟΥ ΑΓΓΙΖΟΝΤΑΙ ΣΠΑΝΙΑ, ΠΙΣΩ ΑΠΟ ΕΝΑ ΠΑΤΗΜΑ ═══════════════
          Ο ΠΛΗΡΩΤΗΣ δεν είναι πάντα ο ιδιοκτήτης: κοινόχρηστα που βαραίνουν τον
          ενοικιαστή δεν είναι δικό του κόστος και ένα διαμέρισμα με συνιδιοκτήτη
          μοιράζει κάθε λογαριασμό. Είναι όμως «Μόνο εγώ» στη συντριπτική
          πλειοψηφία των καταχωρήσεων, οπότε δεν δικαιούται στήλη σε ΚΑΘΕ μία.

          ΤΟ ΑΦΜ αφορά τον λογιστή, όχι τον ιδιοκτήτη· είναι ρητά
          προαιρετικό. Μπαίνει ΜΟΝΟ στην πληρωμένη: η απλήρωτη γραμμή γράφεται
          στον πίνακα των λογαριασμών, που δεν έχει τέτοια στήλη, οπότε ένα
          πεδίο που θα φαινόταν και δεν θα αποθηκευόταν είναι χειρότερο από
          πεδίο που λείπει.

          ΤΟ ΜΕΡΙΔΙΟ εμφανίζεται μόνο όταν ο πληρωτής το γεννά, μέσα στο ίδιο
          άνοιγμα, κάτω από τον επιλογέα που το ζήτησε.

          Η κλειστή γραμμή ΛΕΕΙ ΤΙ ΚΡΥΒΕΙ: σκέτο «Περισσότερα» ζητά από τον
          χρήστη να πατήσει για να μάθει αν τον αφορά. */}
      <button type="button" onClick={() => setMoreOpen(o => !o)} aria-expanded={moreOpen}
        className="acc-toggle acc-row"
        style={{ minHeight: T.h.sm, marginTop: 12 }}>
        <span style={{ ...TT.label, fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', flex: 1, minWidth: 0 }}>
          {F ? (moreOpen ? F.moreOpen : F.moreClosed(paid)) : moreOpen ? 'Λιγότερα' : `Περισσότερα: ποιος πληρώνει${paid ? ', ΑΦΜ προμηθευτή' : ''}`}
        </span>
        <ChevronRight aria-hidden size={15} style={{ flexShrink: 0, color: 'var(--text-tertiary)', transform: moreOpen ? 'rotate(90deg)' : 'none', transition: 'transform .18s' }} />
      </button>

      {moreOpen && (
        <div className="exp-edit" style={{ marginTop: 12 }}>
          <div style={{ minWidth: 0 }}>
            <span style={LAB}>{F ? F.whoPays : 'Ποιος πληρώνει'}</span>
            <CustomSelect ariaLabel={F ? F.whoPays : 'Ποιος πληρώνει'} value={paidBy} onChange={setPaidBy} options={F ? PAID_BY_OPTIONS.map(o => ({ ...o, label: F.paidBy[o.value] ?? o.label })) : PAID_BY_OPTIONS} />
          </div>
          {SHARED_SCOPES.has(paidBy) ? (
            <label style={{ minWidth: 0 }}>
              <span style={LAB}>{F ? F.myShare : 'Μερίδιό μου'}</span>
              <input value={sharePct} onChange={e => setSharePct(e.target.value)} inputMode="numeric"
                style={{ ...FIELD, textAlign: 'right', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}
                placeholder={`${DEFAULT_SHARE_PERCENT} %`} />
            </label>
          ) : <div />}
          {paid ? <AfmField value={afm} onChange={setAfm} /> : <div />}
        </div>
      )}

      {/* Η ΓΡΑΜΜΗ ΤΗΣ ΕΝΕΡΓΕΙΑΣ ΛΕΕΙ ΤΙ ΘΑ ΓΙΝΕΙ. Ήταν ένα κουμπί καρφωμένο
          δεξιά και τίποτα άλλο σε ολόκληρο το πλάτος. Η απλήρωτη δαπάνη ΔΕΝ
          γράφεται στις δαπάνες: γίνεται υποχρέωση με προθεσμία και αυτό είναι
          ακριβώς η πληροφορία που λείπει τη στιγμή της απόφασης. */}
      <div className="qa-act" style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 16, flexWrap: 'wrap' }}>
        <span style={{ ...TT.caption, minWidth: 0, flex: '1 1 260px' }}>
          {F ? (paid ? F.paidNote : F.unpaidNote) : paid
            ? 'Μπαίνει στις δαπάνες του μήνα που διάλεξες.'
            : 'Μπαίνει στα απλήρωτα και εμφανίζεται στο Ημερολόγιο μέχρι να πληρωθεί.'}
        </span>
        {/* Το κουμπί κλειδώνει και σε άκυρο ΑΦΜ: ο περιορισμός της στήλης θα το
            απέρριπτε ούτως ή άλλως και τότε ο χρήστης θα έχανε ολόκληρη τη
            φόρμα για ένα ψηφίο. */}
        <Btn variant="primary" onClick={save} disabled={saving || !what.trim() || !amount || !afmOk}>
          {F && EX ? (saving ? EX.working : F.record) : saving ? 'Γίνεται…' : 'Καταχώρησε'}
        </Btn>
      </div>
      </div>
    </Section>
  );
}

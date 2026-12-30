// ═══════════════════════════════════════════════════════════════════════════
// ΟΣΑ ΠΡΟΚΥΠΤΟΥΝ ΑΠΟ ΜΙΑ ΕΚΚΡΕΜΟΤΗΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Πότε είναι εκπρόθεσμη, πώς γράφεται η ημερομηνία, ποια είναι η επόμενη
// επανάληψη και πώς μεταφράζεται μια γραμμή της βάσης σε αντικείμενο της
// οθόνης. Καθαρές συναρτήσεις, καμία κλήση στη βάση.
//
// Η ΜΕΤΑΦΡΑΣΗ ΠΡΟΣ ΚΑΙ ΑΠΟ ΤΗ ΒΑΣΗ ΖΕΙ ΕΔΩ, ΟΧΙ ΣΤΗΝ ΟΘΟΝΗ. Οι υποεργασίες, τα
// σχόλια και η απόδειξη αποθηκεύονται μέσα στο πεδίο σημειώσεων ως δομημένο
// κείμενο· αν το γράψιμο και το διάβασμα ζούσαν σε δύο σημεία, η πρώτη αλλαγή
// σχήματος θα έσπαγε το ένα από τα δύο σιωπηλά.
// ═══════════════════════════════════════════════════════════════════════════
import { fdOr } from '@/components/tokens'
import { addMonths as addCalendarMonths } from '@/lib/loans/progress'
import type { ChecklistItemsRow } from '@/lib/supabase/tables'
import { athensToday } from '@/lib/core/time'
import { isOverdue as overdueOn } from '@/lib/facts/deadlines'
import {
  CATEGORIES, PRIORITIES, STATUSES,
  type ChecklistItem, type Comment, type ItemReceipt, type Priority, type Recurring, type Status, type SubTask,
  type Template,
} from './model'
import type { Who } from '@/lib/accounting/dossier'

export const fmtDate = (d: string | null) => fdOr(d)
// ΛΗΞΙΠΡΟΘΕΣΜΗ ΣΤΗΝ ΕΛΛΑΔΑ, ΟΧΙ ΣΤΟ UTC. Εδώ γινόταν `new Date(due) < new Date()`:
// μεσάνυχτα UTC απέναντι στο τώρα. Εργασία με προθεσμία σήμερα γινόταν
// «ληξιπρόθεσμη» από τις 03:00 και η γραμμή έγραφε «έληξε πριν από σήμερα». Ο
// κανόνας είναι πλέον ο ένας της εφαρμογής (lib/facts/deadlines).
export function isOverdue(due: string | null, status: string, today: string = athensToday()) {
  return overdueOn(due, today, status)
}
export { daysUntilOrNull as daysUntil } from '@/lib/core/time'

// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΑΡΙΘΜΟΙ ΤΗΣ ΛΙΣΤΑΣ, ΣΕ ΕΝΑ ΣΗΜΕΙΟ ΚΑΙ ΔΟΚΙΜΑΣΜΕΝΟΙ
// ─────────────────────────────────────────────────────────────────────────
// Ζούσαν μέσα στο component, οπότε καμία δοκιμή δεν τους άγγιζε ποτέ. Εκεί
// γεννήθηκε και το λάθος που τους έφερε εδώ: η «προσοχή» υπολογιζόταν ως
// `overdue + critical`, δηλαδή ΑΘΡΟΙΣΜΑ δύο συνόλων που τέμνονται. Μια εργασία
// εκπρόθεσμη ΚΑΙ κρίσιμη μετριόταν δύο φορές, άρα ο υπότιτλος έγραφε «2
// χρειάζονται προσοχή» πάνω από ΜΙΑ γραμμή.
//
// Η προσοχή είναι ΕΝΩΣΗ: μία εργασία μετριέται μία φορά, όσοι κι αν είναι οι
// λόγοι που την κάνουν επείγουσα.
// ═══════════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΕΝΕΡΓΕΙΑ, ΕΝΑ ΟΝΟΜΑ
// ─────────────────────────────────────────────────────────────────────────
// Η ΙΔΙΑ ΚΛΗΣΗ ΕΙΧΕ ΤΡΙΑ ΟΝΟΜΑΤΑ, ΣΕ ΤΡΕΙΣ ΟΘΟΝΕΣ. Η `loadObligations`
// λεγόταν «Φέρε τις υποχρεώσεις» στην κενή κατάσταση, «Πρόσθεσέ τες» στην
// κορδέλα και «Πρόσθεσε N υποχρεώσεις» στα Πρότυπα. Ο χρήστης που τα έβλεπε
// και τα τρία δεν είχε τρόπο να ξέρει ότι κάνουν το ίδιο πράγμα.
//
// ΔΙΑΛΕΧΤΗΚΕ ΤΟ ΤΡΙΤΟ, ΓΙΑΤΙ ΕΙΝΑΙ ΤΟ ΜΟΝΟ ΠΟΥ ΛΕΕΙ ΤΙ ΘΑ ΓΙΝΕΙ. Το «Φέρε»
// δεν λέει πού πάνε· το «τες» θέλει προηγούμενη πρόταση για να έχει νόημα και
// σε κορδέλα που μπορεί να τυλίξει, η προηγούμενη πρόταση μπορεί να είναι
// αλλού. Το «Πρόσθεσε 8 υποχρεώσεις» λέει την πράξη και το πλήθος.
// ═══════════════════════════════════════════════════════════════════════════
export function obligationsCta(n: number): string {
  return n === 1 ? 'Πρόσθεσε 1 υποχρέωση' : `Πρόσθεσε ${n} υποχρεώσεις`
}

/**
 * Η πρώτη προθεσμία, με το όνομά της. Γραφόταν με τρεις διατυπώσεις στα ίδια
 * τρία σημεία: «Πρώτη η X, ημ.», «Πρώτη: X, ημ.» και «Πρώτη προθεσμία: X, ημ.».
 * Κενό όταν δεν υπάρχει, ώστε ο καλών να μη γράφει δικό του «αν».
 */
export function firstDueLine(o: { description: string; due_date: string | null } | null | undefined): string {
  if (!o || !o.due_date) return ''
  return `Πρώτη προθεσμία: ${o.description}, ${fmtDate(o.due_date)}.`
}

export interface ChecklistStats {
  total: number; done: number; overdue: number; inProgress: number;
  critical: number; attention: number;
  totalEstimated: number; totalActual: number; pct: number;
}

export function checklistStats(items: ChecklistItem[]): ChecklistStats {
  const total = items.length
  const done = items.filter(i => i.status === 'done').length
  const overdue = items.filter(i => isOverdue(i.due_date, i.status)).length
  const inProgress = items.filter(i => i.status === 'in_progress').length
  const critical = items.filter(i => i.priority === 'critical' && i.status !== 'done').length
  const attention = items.filter(i => i.status !== 'done' && (isOverdue(i.due_date, i.status) || i.priority === 'critical')).length
  const totalEstimated = items.reduce((s, i) => s + (i.estimated_cost || 0), 0)
  const totalActual = items.reduce((s, i) => s + (i.actual_cost || 0), 0)
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  return { total, done, overdue, inProgress, critical, attention, totalEstimated, totalActual, pct }
}

// ΟΙ ΠΡΟΕΠΙΛΟΓΕΣ ΜΕ ΤΟ ΟΝΟΜΑ ΤΟΥΣ, ΟΧΙ ΜΕ ΤΗ ΘΕΣΗ ΤΟΥΣ.
// Ήταν `PRIORITIES[2]` και `STATUSES[0]`. Τώρα που η σειρά έρχεται από κοινό
// αρχείο, μια αναδιάταξη εκεί θα άλλαζε σιωπηλά την προεπιλογή εδώ — άγνωστη
// προτεραιότητα θα γινόταν «Κρίσιμο» αντί για «Κανονική», σε κάθε εγγραφή που
// ήρθε από παλιά δεδομένα. Το όνομα δεν μετακινείται.
export const byValue = <T extends { value: string }>(list: readonly T[], v: string, fallback: string): T =>
  list.find(x => x.value === v) ?? list.find(x => x.value === fallback) ?? list[0]

export function getCat(id: string) { return CATEGORIES.find(c => c.id === id) ?? CATEGORIES.find(c => c.id === 'other') ?? CATEGORIES[0] }
export function getPri(v: string) { return byValue(PRIORITIES, v, 'normal') }
export function getStatusMeta(v: string) { return byValue(STATUSES, v, 'pending') }
// ── Ήρεμες οπτικές ενδείξεις (χαμηλός κορεσμός, όχι «σουπερμάρκετ») ──────────
// Μόνο η κρίσιμη/υψηλή προτεραιότητα παίρνει χρώμα· οι υπόλοιπες μένουν ουδέτερες.
// ΤΟ ΒΑΡΟΣ, ΟΧΙ Η ΑΠΟΧΡΩΣΗ. Ήταν κόκκινη τελεία για «κρίσιμο», πορτοκαλί για
// «υψηλό» και γκρι για όλα τα υπόλοιπα — δηλαδή ΚΑΘΕ σειρά είχε μια χρωματιστή
// κουκκίδα και οι δώδεκα σειρές χωρίς προθεσμία έμοιαζαν εξίσου επείγουσες με
// τις δύο που έληγαν. Τώρα η κουκκίδα εμφανίζεται μόνο όπου η προτεραιότητα
// είναι όντως ανεβασμένη: γεμάτη για κρίσιμο, περίγραμμα για υψηλό, τίποτα για
// τα υπόλοιπα. Χρώμα κρατά μόνο η εκπρόθεσμη ημερομηνία.
export function priDotColor(v: string) { return v === 'critical' ? 'var(--text-primary)' : 'var(--text-tertiary)' }
/** Δείχνεται τελεία; Μόνο για ανεβασμένη προτεραιότητα. */
export function priShowDot(v: string) { return v === 'critical' || v === 'high' }
// ΔΥΟ ΣΦΑΛΜΑΤΑ ΣΤΗΝ ΙΔΙΑ ΓΡΑΜΜΗ ΚΑΙ ΤΟ ΔΕΥΤΕΡΟ ΕΖΗΣΕ ΤΗ ΔΙΟΡΘΩΣΗ ΤΟΥ ΠΡΩΤΟΥ.
//
// Το πρώτο ήταν η ώρα: τα `setMonth`/`setFullYear` είναι ΤΟΠΙΚΑ πάνω σε
// ημερομηνία γεννημένη σε UTC, οπότε μια μηνιαία εργασία με προθεσμία 20
// Μαρτίου έπαιρνε 19 Απριλίου και κάθε επόμενη έχανε άλλη μία μέρα.
//
// Το δεύτερο ήταν η υπερχείλιση και έμεινε: το `setUTCMonth(+1)` πάνω σε 31
// Ιανουαρίου δίνει 31 Φεβρουαρίου, που ο JavaScript «διορθώνει» σε 3 Μαρτίου.
// Δηλαδή κάθε επαναλαμβανόμενη εργασία με προθεσμία στο τέλος του μήνα
// ολίσθαινε δύο ή τρεις μέρες μέσα στον επόμενο, κάθε φορά.
//
// Η σωστή πρόσθεση μηνών —με το κλείδωμα στην τελευταία ημέρα του μήνα— είναι
// γραμμένη και δοκιμασμένη μία φορά, στο `lib/loans/progress`. Δεν γράφεται
// δεύτερη εδώ: δύο αντίγραφα του ίδιου ημερολογιακού κανόνα αποκλίνουν.
const RECUR_MONTHS: Readonly<Record<Recurring, number>> = {
  none: 0, monthly: 1, quarterly: 3, yearly: 12,
}

/**
 * Η ΑΡΧΙΚΗ ΗΜΕΡΑ ΔΕΝ ΧΑΝΕΤΑΙ ΣΤΟΝ ΦΕΒΡΟΥΑΡΙΟ (30/12/2026). Κάθε εμφάνιση μετρούσε από
 * την προηγούμενη: 31/01, 28/02 και μετά 28/03 για πάντα. Το `day` είναι η ημέρα
 * από την οποία ξεκίνησε η εργασία και ταξιδεύει στη σημείωση. Μετρά μόνο όσο η
 * προθεσμία κάθεται στο τέλος του μήνα· αν ο χρήστης τη μετακινήσει, ισχύει η νέα.
 */
const monthLength = (iso: string): number =>
  new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), 0)).getUTCDate()
export function anchorDay(due: string, day?: number | null): number {
  const d = Number(due.slice(8, 10))
  return day && day > d && day <= 31 && d === monthLength(due) ? day : d
}
export function nextDueDate(due: string, recurring: Recurring, day?: number | null): string {
  const next = addCalendarMonths(due, RECUR_MONTHS[recurring])
  if (!next || recurring === 'none') return next ?? due
  return next.slice(0, 8) + String(Math.min(anchorDay(due, day), monthLength(next))).padStart(2, '0')
}
// ── Η σημείωση ως φάκελος ──────────────────────────────────────────────────
// Η στήλη `note` κρατά JSON (__cv:2) με τη σημείωση, τις υπο-εργασίες, τα σχόλια
// και τις ετικέτες. Προστίθενται τρία πράγματα ΧΩΡΙΣ αλλαγή σχήματος, γιατί η
// βάση είναι σε free tier χωρίς αντίγραφα και μια νέα στήλη δεν στήνεται εδώ:
//   • ref     — η ταυτότητα παραγόμενης υποχρέωσης, ώστε να μη γραφτεί δύο φορές
//   • src     — η επίσημη πηγή, ώστε ο χρήστης να επιβεβαιώνει μόνος του
//   • receipt — ΤΟ ΠΑΡΑΣΤΑΤΙΚΟ που δικαιολογεί το actual_cost
// Άγνωστα κλειδιά αγνοούνται από παλιότερες εκδόσεις, άρα τίποτα δεν σπάει.
export interface NotePayload {
  note: string; subtasks: SubTask[]; comments: Comment[]; tags: string[]
  ref?: string | null; src?: string | null; who?: Who | null; receipt?: ItemReceipt | null
  /** Η αρχική ημέρα του μήνα μιας επαναλαμβανόμενης εργασίας (`anchorDay`). */
  day?: number | null
}
// ΤΟ ΜΟΝΟ ΣΗΜΕΙΟ ΠΟΥ ΓΡΑΜΜΗ ΒΑΣΗΣ ΓΙΝΕΤΑΙ ΕΚΚΡΕΜΟΤΗΤΑ ΟΘΟΝΗΣ.
// Η βάση δέχεται κενό σε στήλες που η οθόνη θεωρεί δεδομένες (ακίνητο, χρήστης,
// κατάσταση). Τα κενά κλείνουν ΕΔΩ, μία φορά, αντί να ταξιδεύουν μέσα στην
// καρτέλα ως `null` που κανείς δεν περιμένει.
// ΤΟ `as unknown as ChecklistItem` ΕΛΕΓΕ ΨΕΜΑΤΑ ΣΤΟ ΙΔΙΟ ΤΟΥ ΤΟ ΣΧΟΛΙΟ.
// «Τα κενά κλείνουν ΕΔΩ», έγραφε — και έκλεινε επτά. Δύο ΔΕΝ έκλειναν και το
// cast τα άφηνε να περάσουν: το `priority` και το `status` είναι γυμνό `text`
// στη βάση, χωρίς CHECK, ενώ η οθόνη τα δηλώνει ως ενώσεις τεσσάρων τιμών. Μια
// γραμμή με `priority: null` (ή με τιμή από παλιά έκδοση) έφτανε στην απόδοση
// ως τιμή που ΚΑΜΙΑ σύγκριση δεν πιάνει: η εργασία δεν έμπαινε σε κανένα
// φίλτρο, δεν έπαιρνε χρώμα και δεν εμφανιζόταν στη μαζική επιλογή.
export const asPriority = (v: string | null): Priority =>
  v === 'critical' || v === 'high' || v === 'low' ? v : 'normal'
export const asStatus = (v: string | null): Status =>
  v === 'in_progress' || v === 'done' || v === 'skipped' ? v : 'pending'
export const asRecurring = (v: string | null): Recurring =>
  v === 'monthly' || v === 'quarterly' || v === 'yearly' ? v : 'none'

// ═══ Η ΚΑΤΗΓΟΡΙΑ ΠΟΥ ΔΕΝ ΥΠΑΡΧΕΙ ΣΤΟΝ ΚΑΤΑΛΟΓΟ ΕΚΡΥΒΕ ΤΗΝ ΕΡΓΑΣΙΑ ═══════════
// Η λίστα ομαδοποιεί ανά κατηγορία του καταλόγου· μια εργασία με κατηγορία
// παλιάς έκδοσης ή εισαγωγής («cleaning») μετριόταν στο «Όλα (3)» και στη
// μπάρα προόδου αλλά δεν εμφανιζόταν σε καμία ομάδα. Ό,τι δεν αναγνωρίζεται
// πηγαίνει στο «Άλλο», όπως κάνουν ήδη η προτεραιότητα και η κατάσταση.
export const asCategory = (v: string | null): string =>
  v && CATEGORIES.some(c => c.id === v) ? v : 'other'

export function parseItem(row: ChecklistItemsRow): ChecklistItem {
  const item: ChecklistItem = {
    ...row,
    property_id: row.property_id ?? '',
    user_id: row.user_id ?? '',
    note: row.note ?? null,
    completed: row.completed ?? false,
    created_at: row.created_at ?? '',
    estimated_cost: row.estimated_cost ?? 0,
    actual_cost: row.actual_cost ?? 0,
    category: asCategory(row.category),
    priority: asPriority(row.priority),
    status: asStatus(row.status),
    recurring: asRecurring(row.recurring),
    sort_order: row.sort_order ?? 0,
  }
  try {
    const p = JSON.parse(item.note || '{}')
    if (p?.__cv === 2) return {
      ...item, note: p.note || null,
      _subtasks: p.subtasks || [], _comments: p.comments || [], _tags: p.tags || [],
      _ref: p.ref || null, _src: p.src || null, _who: p.who || null, _receipt: p.receipt || null, _day: Number(p.day) || null,
    }
  } catch {}
  return { ...item, _subtasks: [], _comments: [], _tags: [], _ref: null, _src: null, _who: null, _receipt: null, _day: null }
}
export function serializeNote(d: NotePayload) {
  return JSON.stringify({ __cv: 2, ...d })
}
/**
 * ΟΙ ΓΡΑΜΜΕΣ ΠΟΥ ΓΡΑΦΕΙ ΕΝΑ ΠΡΟΤΥΠΟ, ΠΡΙΝ ΔΕΘΟΥΝ ΟΙ ΕΞΑΡΤΗΣΕΙΣ.
 *
 * Ζούσε μέσα στο `loadTemplate` της οθόνης, όπου καμία δοκιμή δεν έφτανε. Η
 * σημείωση του προτύπου (π.χ. πώς μπαίνει η λήξη της ΥΔΕ στο ημερολόγιο)
 * μπορούσε να ξαναγίνει κενή και όλα θα έμεναν πράσινα.
 *
 * `estimated_cost: 0` και όχι σταθερά προτύπου: τα 24 επινοημένα κόστη
 * σβήστηκαν. Ό,τι κόστος μπει, το βάζει ο χρήστης ή το τιμολόγιο. Το
 * `depends_on` γράφεται μετά, όταν η βάση δώσει αναγνωριστικά.
 */
export function templateRows(tpl: Template, key: string, propertyId: string, userId: string) {
  return tpl.items.map((tItem, i) => ({
    property_id: propertyId, user_id: userId, description: tItem.description, category: tItem.category,
    priority: tItem.priority, recurring: tItem.recurring || 'none', status: 'pending', completed: false,
    note: serializeNote({ note: tItem.note || '', subtasks: [], comments: [], tags: [] }),
    estimated_cost: 0, actual_cost: 0, sort_order: i, template_id: key, depends_on: null,
  }))
}
/**
 * Η ΕΠΟΜΕΝΗ ΕΜΦΑΝΙΣΗ ΜΙΑΣ ΕΠΑΝΑΛΑΜΒΑΝΟΜΕΝΗΣ ΕΡΓΑΣΙΑΣ.
 *
 * Το ίδιο αντικείμενο δεκατεσσάρων πεδίων ήταν γραμμένο ΤΡΕΙΣ φορές μέσα στο
 * αρχείο: στη μονή ολοκλήρωση, στη μαζική και στην αντιγραφή. Τρία αντίγραφα
 * που μπορούσαν να αποκλίνουν σιωπηλά — και μια νέα στήλη θα έπρεπε να θυμηθεί
 * κανείς να την προσθέσει και στα τρία.
 *
 * ΤΙ ΔΕΝ ΜΕΤΑΦΕΡΕΤΑΙ ΚΑΙ ΓΙΑΤΙ: οι υποεργασίες και τα σχόλια μένουν πίσω. Η
 * νέα εμφάνιση είναι νέα δουλειά· τα τσεκαρισμένα βήματα του περασμένου εξαμήνου
 * θα την έδειχναν μισοτελειωμένη από τη γέννησή της. Οι ετικέτες, η προέλευση
 * και ο υπεύθυνος μεταφέρονται: περιγράφουν την εργασία, όχι την εκτέλεσή της.
 */
export function nextOccurrence(item: ChecklistItem, due: string | null): Record<string, unknown> {
  return {
    property_id: item.property_id, user_id: item.user_id,
    description: item.description, category: item.category, priority: item.priority,
    recurring: item.recurring, due_date: due, status: 'pending', completed: false,
    note: serializeNote({ note: '', subtasks: [], comments: [], tags: item._tags || [], ref: null, src: item._src || null, who: item._who || null, receipt: null, day: item.due_date ? anchorDay(item.due_date, item._day) : null }),
    estimated_cost: item.estimated_cost, actual_cost: 0, template_id: item.template_id, sort_order: item.sort_order,
  }
}
/** Ό,τι δεν επεξεργάζεται η φόρμα αλλά ΔΕΝ επιτρέπεται να χαθεί σε μια αποθήκευση. */
export function carryOver(item?: ChecklistItem | null): Pick<NotePayload, 'ref' | 'src' | 'who' | 'receipt' | 'day'> {
  return { ref: item?._ref || null, src: item?._src || null, who: item?._who || null, receipt: item?._receipt || null, day: item?._day || null }
}
// ΤΟ `actual_cost` ΔΕΝ ΕΙΝΑΙ ΠΕΔΙΟ ΤΗΣ ΦΟΡΜΑΣ, ΕΠΙΤΗΔΕΣ. Μπαίνει μόνο από
// σαρωμένο παραστατικό (ItemReceipt). Πληκτρολογημένο ποσό χωρίς συνημμένο είναι
// ακριβώς η «Απόκλιση» που έφτανε στον λογιστή ως 0 − εκτίμηση.
// Το `budget` έφυγε επίσης: γραφόταν πάντα 0 και εμφανιζόταν μόνο σε μια στήλη Excel.
export const mkEmpty = () => ({
  description: '', category: 'other', note: '', priority: 'normal' as Priority,
  due_date: '', recurring: 'none' as Recurring,
  assigned_contact_id: '', assigned_contact_name: '',
  estimated_cost: '', status: 'pending' as Status,
  subtasks: [] as SubTask[], tags: [] as string[], comments: [] as Comment[], depends_on: '',
})

// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΘΕ ΥΠΟΛΟΓΙΣΤΗΣ ΠΑΡΑΔΙΔΕΙ ΣΤΗΝ ΕΓΓΡΑΦΗ Ο,ΤΙ ΕΓΡΑΨΕ Ο ΕΠΙΣΚΕΠΤΗΣ (26/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΔΙΟΡΘΩΝΕΙ. Από τους δέκα δημόσιους υπολογιστές μόνο ο ΕΝΦΙΑ περνούσε τα
// πεδία του στην εγγραφή (lib/tools/enfiaCarry.ts). Οι άλλοι εννέα έστελναν τον
// επισκέπτη σε κενή φόρμα και το χωνί έγραφε μόνο τη λέξη «calculator»: κανείς
// δεν ήξερε ΠΟΙΟΣ υπολογιστής έφερε την εγγραφή.
//
// ΤΙ ΤΑΞΙΔΕΥΕΙ, ΑΝΑ ΥΠΟΛΟΓΙΣΤΗ (`TOOL_CARRIES`):
//   · «enfia»  τα πεδία του ΕΝΦΙΑ, με τον δικό τους έλεγχο (enfiaCarry.ts)·
//   · «rent»   το μηνιαίο ενοίκιο, με τον δρόμο της αρχικής (rentCarry.ts): ο
//              οδηγός του πρώτου ακινήτου ανοίγει με το μίσθωμα γραμμένο·
//   · «source» μόνο η πηγή. Η δόση στεγαστικού, τα έξοδα αγοράς, η έκπτωση
//              ανακαίνισης και η σύγκριση ρεύματος δεν έχουν πεδίο στο πρώτο
//              ακίνητο: ο λογαριασμός δεν κρατά υποψήφιο δάνειο ή αγορά, ούτε
//              κιλοβατώρες πριν από τον πρώτο λογαριασμό. Προσποίηση ότι τα
//              «κρατάμε» θα ήταν ψέμα· ταξιδεύει μόνο η λέξη της πηγής.
//
// Η ΠΗΓΗ ΕΙΝΑΙ ΜΙΑ ΛΕΞΗ ΚΛΕΙΣΤΟΥ ΚΑΤΑΛΟΓΟΥ (`TOOL_SOURCES`) μέσα στο `next`:
// «/dashboard?src=apodosi». Ο πίνακας τη διαβάζει στην εκκίνηση
// (lib/nav/history.ts) και γράφει το γεγονός `tool_arrived` (lib/analytics/
// events.ts) για τον συνδεδεμένο χρήστη. Το ανώνυμο χωνί της σελίδας εγγραφής
// (`signup_funnel`) δεν έχει τέτοια διάσταση και δεν αλλάζει εδώ: θα ήθελε
// μετανάστευση. Καμία διεύθυνση, κανένα ποσό στο γεγονός.
// ═══════════════════════════════════════════════════════════════════════════
import { HOME } from '@/lib/auth/redirect'
import { parseAmount } from '@/lib/core/greek'
import { rentSignupHref, rentValue } from './rentCarry'

export { TOOL_SRC_KEY, TOOL_SOURCES, toolSource, type ToolPath, type ToolSource } from './toolSources'
import { TOOL_SRC_KEY, TOOL_SOURCES, toolSource, type ToolPath, type ToolSource } from './toolSources'

/** Τι περνά από κάθε υπολογιστή στον λογαριασμό (βλ. κεφαλίδα). */
const TOOL_CARRIES: Readonly<Record<ToolPath, 'enfia' | 'rent' | 'source'>> = {
  '/ypologismos-enfia': 'enfia',
  '/ypologismos-forou-enoikion': 'rent',
  '/kathari-apodosi': 'rent',
  '/vraxyxronia-i-makroxronia': 'rent',
  '/anaprosarmogi-enoikiou': 'rent',
  '/symplirosi-e2': 'rent',
  '/ypologismos-ekptosis-anakainisis': 'source',
  '/exoda-agoras-akinitou': 'source',
  '/ypologismos-stegastikou-daneiou': 'source',
  '/sygkrisi-timologion-revmatos': 'source',
}

/**
 * Ο σύνδεσμος εγγραφής με την πηγή γραμμένη στη συνέχεια. Δέχεται «/signup» ή
 * «/signup?next=…» (όπως τους δίνουν τα `rentSignupHref` και `enfiaSignupHref`)
 * και κρατά ό,τι άλλο έχει το ερώτημα. Χωρίς `next`, η συνέχεια είναι ο πίνακας.
 */
export function withToolSource(href: string, tool: ToolPath): string {
  const word = TOOL_SOURCES[tool]
  if (!word) return href
  const qAt = href.indexOf('?')
  const path = qAt >= 0 ? href.slice(0, qAt) : href
  const q = new URLSearchParams(qAt >= 0 ? href.slice(qAt + 1) : '')
  const next = q.get('next') || HOME
  const nAt = next.indexOf('?')
  const nq = new URLSearchParams(nAt >= 0 ? next.slice(nAt + 1) : '')
  nq.set(TOOL_SRC_KEY, word)
  q.set('next', `${nAt >= 0 ? next.slice(0, nAt) : next}?${nq.toString()}`)
  return `${path}?${q.toString()}`
}

/**
 * Το «Ξεκίνα» ενός υπολογιστή με ενοίκιο: η εγγραφή με το μηνιαίο μίσθωμα και
 * την πηγή. `null` ενοίκιο (το παράδειγμα της σελίδας, κενό ή άκυρο ποσό):
 * μόνο η πηγή, γιατί το παράδειγμα δεν είναι ακίνητο κανενός.
 */
export function toolRentSignupHref(tool: ToolPath, monthly: number | null): string {
  return withToolSource(rentSignupHref(TOOL_CARRIES[tool] === 'rent' ? monthly : null), tool)
}

/**
 * Το ίδιο, από το πεδίο όπως το έγραψε ο επισκέπτης. Το ενοίκιο ταξιδεύει μόνο
 * όταν ΔΙΑΦΕΡΕΙ από το παράδειγμα της σελίδας (`example`, η προεπιλογή του
 * SPEC): το παράδειγμα δεν είναι ακίνητο κανενός, όπως στον ΕΝΦΙΑ.
 */
export function toolRentHref(tool: ToolPath, raw: string | null | undefined, example: string): string {
  const typed = (raw ?? '').trim()
  return toolRentSignupHref(tool, typed && typed !== example ? rentValue(parseAmount(typed)) : null)
}

/** Η πηγή μιας διεύθυνσης εκκίνησης του πίνακα, ή `null`. */
export function readToolSource(params: URLSearchParams): ToolSource | null {
  return toolSource(params.get(TOOL_SRC_KEY))
}

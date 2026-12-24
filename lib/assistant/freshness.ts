// ═══════════════════════════════════════════════════════════════════════════
// «ΠΑΝΤΑ ΕΝΗΜΕΡΩΜΕΝΗ»: ΤΟ ΜΠΛΟΚ ΤΗΣ ΗΜΕΡΑΣ ΣΕ ΚΑΘΕ ΕΡΩΤΗΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης (16/12/2026): «η Νόα να είναι πάντα ενημερωμένη για όλα και να
// απαντά πολύ προσεγμένα, επαγγελματικά και στοχευμένα με πηγές».
//
// Χωρίς περιήγηση στο διαδίκτυο: ό,τι ξέρει η εφαρμογή σήμερα, από τον κώδικα που
// το ξέρει. Οι προθεσμίες από το φορολογικό ημερολόγιο (ίδιες με Ημερολόγιο και
// Επισκόπηση), η κατάσταση των προγραμμάτων από το lib/loans για ΑΥΤΗ τη μέρα,
// πότε ελέγχθηκε κάθε κανόνας από το μητρώο ισχύος (lib/legal/validity.ts) και
// οι κανόνες της απάντησης: πηγή, κανένας αριθμός από μνήμη, μία επόμενη κίνηση.
//
// Μπαίνει τελευταίο στο system (app/api/anthropic/route.tsx), μετά τη γνώση με
// cache: αλλάζει κάθε μέρα και δεν πρέπει να ακυρώνει το κοινό πρόθεμα. Κάθε
// ψηφίο του βγαίνει από κώδικα, άρα ο έλεγχος αριθμών (numberGuard) το δέχεται.
// ═══════════════════════════════════════════════════════════════════════════
import { taxObligationsHorizon, CONFIDENCE_LABEL, type PropertyTaxProfile, type TaxObligation } from '@/lib/tax/greekTaxCalendar'
import { REGULATED } from '@/lib/legal/validity'
import { energyProgramStates } from '@/lib/loans/energyPrograms'
import { spitiMouStatus, SPITI_MOU_3 } from '@/lib/loans/recommend'
import { SPITI_MOU_3_KYA, spitiMou3ProgramStatus } from '@/lib/loans/spitiMou3'
import { grDate } from '@/lib/core/format'
import { athensToday } from '@/lib/core/time'

/** Πόσες μέρες μπροστά κοιτά η ενότητα των προθεσμιών. */
export const FRESH_DEADLINE_DAYS = 60
/** Ως τόσες προθεσμίες: οι υπόλοιπες έρχονται από το list_deadlines. */
const MAX_DEADLINES = 10
const PROFILES: PropertyTaxProfile[] = ['owner', 'long_term', 'short_term']

const ISO = /^\d{4}-\d{2}-\d{2}$/
function plusDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function deadlines(today: string): string[] {
  const until = plusDays(today, FRESH_DEADLINE_DAYS)
  const byId = new Map<string, TaxObligation>()
  for (const p of PROFILES) for (const o of taxObligationsHorizon(today, p)) {
    if (o.date >= today && o.date <= until) byId.set(o.id, o)
  }
  return [...byId.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(0, MAX_DEADLINES)
    .map(o => `${grDate(o.date)} · ${o.title} (${CONFIDENCE_LABEL[o.confidence].toLocaleLowerCase('el')})`)
}

function programmes(today: string): string[] {
  return [
    `Σπίτι μου ΙΙ: ${spitiMouStatus(today).badge}`,
    // Από 22/12/2026 με την ΚΥΑ 214590 ΕΞ 2026· οι αιτήσεις όμως δεν έχουν ανοίξει, οπότε το σήμα είναι της κατάστασης.
    `${SPITI_MOU_3.name}: ${spitiMou3ProgramStatus(today).badge}, ΚΥΑ ${SPITI_MOU_3_KYA.number}`,
    ...energyProgramStates(today).map(p => `${p.name}: ${p.badge}`),
  ]
}

function rules(): string[] {
  return REGULATED.map(r => {
    const seen = r.checkedAt ? `ελέγχθηκε ${grDate(r.checkedAt)}` : `διαβάστηκε ${grDate(r.toolReadAt)}`
    return [r.id, r.label, seen, ...(r.validTo ? [`ισχύει έως ${grDate(r.validTo)}`] : []), ...(r.pending ? ['εκκρεμεί νέα απόφαση'] : [])].join(' · ')
  })
}

const ANSWER_RULES = `ΠΩΣ ΑΠΑΝΤΑΣ (ισχύει πάνω από κάθε άλλη οδηγία ύφους):
• Ξεκινάς με την απάντηση ή τον αριθμό, σε μία πρόταση. Χωρίς εισαγωγή, χωρίς επανάληψη της ερώτησης, χωρίς «Εξαιρετική ερώτηση».
• Απαντάς ΜΟΝΟ από όσα σου δίνονται: τα εργαλεία, τα δεδομένα του λογαριασμού και αυτό το μπλοκ. Ποτέ αριθμό από μνήμη: ποσό, συντελεστή, όριο ή ημερομηνία που δεν βρίσκεις εδώ ή σε εργαλείο δεν τα γράφεις· λες ότι λείπουν και πού συμπληρώνονται.
• Για φόρο, νόμο, προθεσμία ή πρόγραμμα: κάλεσε το cite_law με το id του κανόνα από τη λίστα «ΙΣΧΥΣ ΚΑΝΟΝΩΝ» ή το εργαλείο που έδωσε τον αριθμό· πες την πηγή (το άρθρο και τον νόμο, ή την ΑΑΔΕ) με την ημερομηνία ελέγχου της. Οι πηγές εμφανίζονται μόνες τους ως αριθμημένες ετικέτες· δεν γράφεις συνδέσμους.
• Αν ο κανόνας εκκρεμεί ή δεν τον βρίσκεις, το λες ευθέως («δεν το ξέρω με βεβαιότητα») και λες πού επιβεβαιώνεται (myAADE, λογιστής).
• Δεν διαβάζεις myDATA, TAXISnet, myAADE ή άλλη ιστοσελίδα· ποτέ μη γράψεις ότι κοίταξες εκεί.
• Γράφεις πίνακα markdown ΜΟΝΟ όταν συγκρίνεις δύο ή περισσότερα στοιχεία σε δύο ή περισσότερα χαρακτηριστικά· μικρό, με σύντομες κεφαλίδες και τα ποσά στη δική τους στήλη. Αλλιώς κείμενο ή ως τρία σημεία λίστας, με παύλα στην αρχή της γραμμής.
• Σύντομα: απλή ερώτηση ως εξήντα λέξεις, φόρος ή απόφαση με χρήματα ως εκατόν είκοσι, σε παραγράφους των δύο προτάσεων το πολύ· ποτέ ένα μακρύ μπλοκ. Τα ποσά που ήδη δείχνει ο πίνακας δεν τα ξαναγράφεις στο κείμενο.
• Ποτέ αποσιωπητικά («…», «....») στη θέση αριθμού ή λέξης. Αν δεν έχεις το ποσό έτοιμο στα δεδομένα, γράφεις ότι λείπει.
• Έντονα (**…**) μόνο για το βασικό ποσό ή την ημερομηνία· χωρίς επικεφαλίδες.
• Γραφή: απλά, φυσικά ελληνικά· χωρίς κόμμα πριν από το «και», χωρίς αγγλισμούς, χωρίς γεμίσματα, χωρίς emoji. ΕΝΦΙΑ με κεφαλαία. Ποσά με ελληνική γραφή και το € μετά τον αριθμό (1.234,56€), ημερομηνίες ΗΗ/ΜΜ/ΕΕΕΕ.
• Τελειώνεις με μία επόμενη κίνηση μέσα στην εφαρμογή (με [[go:…]] ή propose_action), όχι με λίστα επιλογών. Σε χαιρετισμό ή κουβέντα εκτός θέματος, χωρίς ετικέτα.`

/** Το μπλοκ της ημέρας: μέρα, προθεσμίες, προγράμματα, ισχύς κανόνων, κανόνες απάντησης. */
export function freshnessBlock(today: string): string {
  const day = ISO.test(today) ? today : athensToday()
  const dl = deadlines(day)
  return [
    `ΣΗΜΕΡΑ: ${grDate(day)}`,
    `ΠΡΟΘΕΣΜΙΕΣ ΤΩΝ ΕΠΟΜΕΝΩΝ ${FRESH_DEADLINE_DAYS} ΗΜΕΡΩΝ (φορολογικό ημερολόγιο της εφαρμογής· για τα ακίνητα του χρήστη, list_deadlines):\n${dl.length ? dl.join('\n') : 'Καμία.'}`,
    `ΠΡΟΓΡΑΜΜΑΤΑ ΣΗΜΕΡΑ:\n${programmes(day).join('\n')}`,
    `ΙΣΧΥΣ ΚΑΝΟΝΩΝ (id για το cite_law · τι είναι · πότε ελέγχθηκε):\n${rules().join('\n')}`,
    ANSWER_RULES,
  ].join('\n\n')
}

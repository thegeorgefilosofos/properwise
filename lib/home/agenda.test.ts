// npx tsx lib/home/agenda.test.ts
//
// ΤΟ ΙΔΙΟ ΠΡΑΓΜΑ, ΜΙΑ ΦΟΡΑ.
// Η λήξη της μίσθωσης εμφανιζόταν τέσσερις φορές στην αρχική οθόνη, η ασφάλεια
// δύο, τα ελλιπή στοιχεία δύο. Αυτό το αρχείο κρατά τη συγχώνευση ειλικρινή: αν
// κάποιος προσθέσει πηγή χωρίς να δηλώσει θέμα, τα διπλότυπα επιστρέφουν σιωπηλά.
import { dueHeading, groupByDue,
  withCondition, type AgendaItem,
  buildAgenda, attachAmounts, obligationSubject, insightSubject, overdueCount, dueLabel, shortNote,
  type InsightLike, type ObligationLike, type SetupLike,
  derivedDeadlines, mergeDerived, sourceTag, overdueTag, declarationAgenda, loanTileNote, completionRows,
  askAgenda,
} from './agenda'
import { taxEventsToWrite } from '@/lib/facts/deadlines'
import { expandRecurring } from '@/lib/calendar/recurrence'
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar'
import { nextTaxObligations } from '@/lib/facts/deadlines'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const TODAY = '2026-08-05'
const ins = (o: Partial<InsightLike> = {}): InsightLike =>
  ({ id: 'x', kind: 'attention', title: 'τ', detail: 'λ', ...o })
const obl = (o: Partial<ObligationLike> = {}): ObligationLike =>
  ({ id: 'x', title: 'Τ', note: 'Ν', date: '2026-08-20', daysUntil: 15, priority: 'medium', ...o })
const setup = (o: Partial<SetupLike> = {}): SetupLike =>
  ({ key: 'k', label: 'Λ', hint: 'Η', done: false, nav: 'settings', ...o })

// ── ΤΑ ΘΕΜΑΤΑ ─────────────────────────────────────────────────────────────
ok('ασφάλιση: υποχρέωση και insight δείχνουν το ίδιο θέμα',
   obligationSubject('insurance') === insightSubject('insurance-soon'))
ok('και το ληγμένο insight στο ίδιο θέμα',
   insightSubject('insurance-expired') === 'insurance')
ok('μίσθωση: ίδιο θέμα', obligationSubject('lease_end') === insightSubject('lease-soon'))
ok('η δήλωση μίσθωσης ΔΕΝ είναι η λήξη μίσθωσης',
   obligationSubject('lease_decl') !== obligationSubject('lease_end'))
ok('τα ελλιπή στοιχεία είναι το βήμα ρύθμισης', insightSubject('profile-incomplete') === 'setup:details')
ok('η πρώτη δαπάνη είναι το βήμα ρύθμισης', insightSubject('no-expenses') === 'setup:expense')
ok('κάθε συντήρηση κρατά τη δική της ταυτότητα',
   obligationSubject('maint_0') !== obligationSubject('maint_1'))
ok('οι φορολογικές ομαδοποιούνται ανά id', obligationSubject('enfia_1') === 'tax:enfia_1')
ok('άγνωστο insight δεν συγχωνεύεται με τίποτα', insightSubject('κάτι-νέο') === 'insight:κάτι-νέο')

// ── Η ΑΣΦΑΛΕΙΑ ΜΙΑ ΦΟΡΑ, ΜΕ ΤΑ ΚΑΛΥΤΕΡΑ ΚΑΙ ΤΩΝ ΔΥΟ ──────────────────────
{
  const a = buildAgenda({
    today: TODAY,
    obligations: [obl({ id: 'insurance', title: 'Λήξη ασφάλισης, Interamerican', date: '2026-08-20', daysUntil: 15, who: 'owner' })],
    insights: [ins({ id: 'insurance-soon', title: 'Λήγει σύντομα η ασφάλεια', action: { label: 'Ασφάλεια', tab: 'finances' } })],
  })
  ok('μία γραμμή, όχι δύο', a.length === 1)
  ok('κρατά τον συγκεκριμένο τίτλο της υποχρέωσης', a[0].title === 'Λήξη ασφάλισης, Interamerican')
  ok('κρατά την πραγματική ημερομηνία', a[0].due === '2026-08-20' && a[0].daysLeft === 15)
  ok('ΚΑΙ την ενέργεια του insight', a[0].action?.tab === 'finances')
  ok('και το ποιος το κάνει', a[0].who === 'owner')
}

// ── Η ΜΙΣΘΩΣΗ ΜΙΑ ΦΟΡΑ, ΑΠΟ ΤΡΕΙΣ ΠΗΓΕΣ ──────────────────────────────────
{
  const a = buildAgenda({
    today: TODAY,
    obligations: [obl({ id: 'lease_end', title: 'Λήξη σύμβασης μίσθωσης', date: '2026-09-30', daysUntil: 56 })],
    insights: [ins({ id: 'lease-soon', title: 'Πλησιάζει η λήξη της μίσθωσης', action: { label: 'Ενοικιαστής', tab: 'tenant' } })],
    setup: [setup({ key: 'lease', due: '2026-09-30' })],
  })
  ok('η μίσθωση δεν επαναλαμβάνεται', a.filter(x => x.key === 'lease').length === 1)
  ok('το βήμα ρύθμισης με άλλο κλειδί μένει χωριστά', a.length === 2)
}

// ── ΤΟ ΒΗΜΑ ΡΥΘΜΙΣΗΣ ΔΕΝ ΞΑΝΑΛΕΓΕΤΑΙ ΩΣ INSIGHT ──────────────────────────
{
  const a = buildAgenda({
    today: TODAY,
    insights: [ins({ id: 'profile-incomplete', title: 'Λείπουν στοιχεία του ακινήτου', action: { label: 'Επεξεργασία', tab: 'settings' } })],
    setup: [setup({ key: 'details', label: 'Συμπλήρωσε αξία και ενοίκιο', weight: 10 })],
  })
  ok('ένα μήνυμα για τα ελλιπή στοιχεία', a.length === 1)
  ok('νικά η διατύπωση του insight (πιο πλούσια από το βήμα)', a[0].title === 'Λείπουν στοιχεία του ακινήτου')
  ok('κρατά τη βαρύτητα του βήματος', a[0].weight === 10)
}

// ── ΟΛΟΚΛΗΡΩΜΕΝΑ ΒΗΜΑΤΑ ΔΕΝ ΕΙΝΑΙ ΕΚΚΡΕΜΟΤΗΤΕΣ ───────────────────────────
ok('η φόρμα νέου ενοικιαστή λέγεται όπως η καρτέλα της', buildAgenda({ today: TODAY, setup: [setup({ key: 'tenant', nav: 'tenant-new' })] })[0]?.action?.label === 'Ενοικιαστές')
ok('το ολοκληρωμένο βήμα δεν μπαίνει', buildAgenda({ today: TODAY, setup: [setup({ done: true })] }).length === 0)

// ── ΤΑ ΚΟΜΠΛΙΜΕΝΤΑ ΔΕΝ ΕΙΝΑΙ ΔΟΥΛΕΙΑ ─────────────────────────────────────
{
  const a = buildAgenda({ today: TODAY, insights: [
    ins({ id: 'yield-strong', kind: 'positive', title: 'Δυνατή απόδοση' }),
    ins({ id: 'bills-overdue', kind: 'urgent', title: 'Ληξιπρόθεσμος λογαριασμός' }),
  ]})
  ok('το «positive» δεν σπρώχνει κάτω ό,τι χρειάζεται', a.length === 1 && a[0].title === 'Ληξιπρόθεσμος λογαριασμός')
}

// ── ΣΕΙΡΑ ΠΙΕΣΗΣ ─────────────────────────────────────────────────────────
{
  // Ρητός, φαρδύς ορίζοντας: ΕΔΩ ελέγχεται η ΣΕΙΡΑ, όχι το πόσο μακριά βλέπει η
  // λίστα. Χωρίς αυτό, η προθεσμία των 148 ημερών θα φιλτραριζόταν από την
  // προεπιλογή των 100 και ο έλεγχος ταξινόμησης δεν θα είχε τι να ταξινομήσει.
  const a = buildAgenda({ today: TODAY, horizonDays: 400,
    obligations: [
      obl({ id: 'a', title: 'ληξιπρόθεσμη', date: '2026-07-20', daysUntil: -16 }),
      obl({ id: 'b', title: 'σε-3-ημέρες',  date: '2026-08-08', daysUntil: 3 }),
      obl({ id: 'c', title: 'τον-Δεκέμβρη', date: '2026-12-31', daysUntil: 148, priority: 'high' }),
    ],
    insights: [ins({ id: 'z', kind: 'urgent', title: 'επείγον-χωρίς-ημερομηνία' })],
  }).map(x => x.title)
  ok('πρώτο το ληξιπρόθεσμο', a[0] === 'ληξιπρόθεσμη')
  // ΚΥΜΑ 1: το επείγον χωρίς ημερομηνία ΕΧΕΙ ΗΔΗ ΛΗΞΕΙ (ληξιπρόθεσμος
  // λογαριασμός, ληγμένη ασφάλεια), άρα ανεβαίνει μαζί με τα εκπρόθεσμα, μετά
  // από όσα έχουν ημερομηνία, πριν από κάθε προθεσμία που δεν ήρθε.
  ok('μετά το επείγον χωρίς ημερομηνία, που έχει ήδη λήξει', a[1] === 'επείγον-χωρίς-ημερομηνία')
  ok('μετά η κοντινή προθεσμία', a[2] === 'σε-3-ημέρες')
  ok('τελευταία η μακρινή προθεσμία', a[3] === 'τον-Δεκέμβρη')
}

// ── Η ΣΕΙΡΑ ΕΙΝΑΙ ΣΤΑΘΕΡΗ ────────────────────────────────────────────────
{
  const items: ObligationLike[] = [
    obl({ id: 'γ', date: '2026-09-01', daysUntil: 27 }),
    obl({ id: 'α', date: '2026-09-01', daysUntil: 27 }),
    obl({ id: 'β', date: '2026-09-01', daysUntil: 27 }),
  ]
  const one = buildAgenda({ today: TODAY, obligations: items }).map(x => x.key).join()
  const two = buildAgenda({ today: TODAY, obligations: [...items].reverse() }).map(x => x.key).join()
  ok('ίδιο αποτέλεσμα ανεξάρτητα από τη σειρά εισόδου', one === two)
}
{
  const items = [setup({ key: 'α', weight: 5 }), setup({ key: 'β', weight: 5 })]
  buildAgenda({ today: TODAY, setup: items })
  ok('δεν αλλοιώνει τον πίνακα εισόδου', items.map(s => s.key).join() === 'α,β')
}

// ── ΟΡΙΟ ─────────────────────────────────────────────────────────────────
{
  const many = Array.from({ length: 9 }, (_, i) => obl({ id: `t${i}`, daysUntil: i }))
  ok('το όριο κόβει', buildAgenda({ today: TODAY, obligations: many, limit: 4 }).length === 4)
  ok('χωρίς όριο, όλα', buildAgenda({ today: TODAY, obligations: many }).length === 9)
  ok('όριο 0 = όλα', buildAgenda({ today: TODAY, obligations: many, limit: 0 }).length === 9)
}

// ── ΜΕΤΡΗΤΗΣ ΚΑΙ ΕΤΙΚΕΤΕΣ ────────────────────────────────────────────────
{
  const a = buildAgenda({ today: TODAY, obligations: [
    obl({ id: 'a', daysUntil: -3 }), obl({ id: 'b', daysUntil: -1 }), obl({ id: 'c', daysUntil: 5 }),
  ]})
  ok('μετρά μόνο τα ληξιπρόθεσμα', overdueCount(a) === 2)
}
ok('ποτέ «σε −3 ημέρες»', dueLabel(-3) === 'πριν από 3 ημέρες')
ok('μία ημέρα πίσω είναι «χθες»', dueLabel(-1) === 'χθες')
ok('σήμερα', dueLabel(0) === 'σήμερα')
ok('αύριο, όχι «σε 1 ημέρες»', dueLabel(1) === 'αύριο')
ok('σε ημέρες', dueLabel(9) === 'σε 9 ημέρες')
ok('χωρίς προθεσμία, καμία ετικέτα', dueLabel(null) === null)

// ── ΚΕΝΗ ΕΙΣΟΔΟΣ ─────────────────────────────────────────────────────────
ok('τίποτα μέσα, τίποτα έξω', buildAgenda({ today: TODAY }).length === 0)
ok('και ο μετρητής δεν σκάει', overdueCount([]) === 0)

// ── Ομάδες ανά ημερομηνία (κριτική σχεδίασης, 10/12/2026) ─────────────────
// Το «6 ημέρες ακόμη» γραφόταν τρεις φορές στη σειρά. Τώρα μία επικεφαλίδα ανά
// ημερομηνία και από κάτω οι γραμμές της, με τη σειρά που ήρθαν.
{
  ok('επικεφαλίδα: σε 6 ημέρες', dueHeading({ daysLeft: 6 }) === 'Σε 6\u00a0ημέρες')
  ok('επικεφαλίδα: σήμερα, αύριο', dueHeading({ daysLeft: 0 }) === 'Σήμερα' && dueHeading({ daysLeft: 1 }) === 'Αύριο')
  ok('επικεφαλίδα: εκπρόθεσμο', dueHeading({ daysLeft: -3 }) === 'Πριν από 3\u00a0ημέρες' && dueHeading({ daysLeft: -1 }) === 'Πριν από 1\u00a0ημέρα')
  ok('επικεφαλίδα: επείγον χωρίς ημερομηνία', dueHeading({ daysLeft: null, pastDue: true }) === 'Τώρα')
  ok('επικεφαλίδα: χωρίς ημερομηνία', dueHeading({ daysLeft: null }) === 'Χωρίς ημερομηνία')
  const rows = [{ key: 'a', daysLeft: 6 }, { key: 'b', daysLeft: 27 }, { key: 'c', daysLeft: 6 }, { key: 'd', daysLeft: null }, { key: 'e', daysLeft: 6 }]
  const g = groupByDue(rows)
  ok('ομάδες: μία ανά ημερομηνία, με τη σειρά της πρώτης εμφάνισης', g.map(x => x.key).join() === 'd6,d27,none')
  ok('ομάδες: οι γραμμές μένουν με τη σειρά τους', g[0].items.map(x => x.key).join() === 'a,c,e')
  ok('ομάδες: το εκπρόθεσμο σημαδεύεται', groupByDue([{ daysLeft: -2 }])[0].late === true && g[0].late === false)
}

// ── Το επείγον χωρίς ημερομηνία ────────────────────────────────────────────
// Ο ληξιπρόθεσμος λογαριασμός έρχεται ως insight χωρίς ημερομηνία. Έγραφε
// «χωρίς προθεσμία» και δεν μετρούσε στα εκπρόθεσμα της κεφαλίδας.
{
  const a = buildAgenda({ today: TODAY, insights: [
    { id: 'bills-overdue', kind: 'urgent', title: 'Ληξιπρόθεσμος λογαριασμός', detail: 'Πλήρωσέ τον.' },
    { id: 'yield-low', kind: 'opportunity', title: 'Απόδοση', detail: 'Δες τις Αποδόσεις.' },
  ]})
  const urgent = a.find(i => i.title.startsWith('Ληξιπρόθεσμος'))!
  const other = a.find(i => i.title === 'Απόδοση')!
  ok('επείγον: «Τώρα» και σημαδεύεται', dueHeading(urgent) === 'Τώρα' && groupByDue([urgent])[0].late)
  ok('χωρίς ημερομηνία και όχι επείγον: δική του ομάδα', dueHeading(other) === 'Χωρίς ημερομηνία' && !groupByDue([other])[0].late)
  ok('το επείγον μετρά στα εκπρόθεσμα', overdueCount(a) === 1)
}

// ── Η σημείωση της αρχικής: μία πρόταση, χωρίς διευθύνσεις ────────────────
{
  const full = 'Καταληκτική υποβολή δήλωσης φορολογίας εισοδήματος (Ε1). Το εισόδημα δηλώνεται στο Ε2. '
             + 'Επιβεβαίωσε στο myAADE (https://www.aade.gr/eforologiko-imerologio) και στο https://www.taxheaven.gr/calendar. '
             + 'Ποιος το κάνει: Το κάνει ο λογιστής.'
  const short = shortNote(full)
  ok('κρατά μόνο την πρώτη πρόταση', short === 'Καταληκτική υποβολή δήλωσης φορολογίας εισοδήματος (Ε1).')
  ok('καμία διεύθυνση δεν επιβιώνει', !/https?:/.test(short))
  ok('χωράει σε δύο γραμμές', short.length <= 150)
  ok('κενό μένει κενό', shortNote('') === '' && shortNote(null) === '')
  ok('μικρό κείμενο περνά ατόφιο', shortNote('Δύο λέξεις.') === 'Δύο λέξεις.')
  // Δεν σπάει σε συντομογραφία ούτε σε δεκαδικό.
  ok('δεν κόβει στο «τ.μ.»', shortNote('Ακίνητο 85 τ.μ. στο κέντρο. Δεύτερη πρόταση.') === 'Ακίνητο 85 τ.μ. στο κέντρο.')
  const long = shortNote('Α'.repeat(400))
  ok('πολύ μεγάλη πρόταση κόβεται με αποσιωπητικά', long.length <= 151 && long.endsWith('…'))
}

// ── Ο ορίζοντας: τι μπαίνει στην πρώτη οθόνη ──────────────────────────────
{
  const obl = (id: string, daysUntil: number): ObligationLike =>
    ({ id, title: id, note: '', date: '2026-12-31', daysUntil, priority: 'medium' } as ObligationLike)
  const items = buildAgenda({
    obligations: [obl('κοντινό', 30), obl('στο όριο', 100), obl('μακρινό', 101), obl('πολύ μακρινό', 222), obl('εκπρόθεσμο', -22)],
    today: '2026-08-06',
  })
  const keys = items.map(i => i.title)
  ok('το κοντινό μπαίνει', keys.includes('κοντινό'))
  ok('το όριο των 100 μπαίνει', keys.includes('στο όριο'))
  ok('το 101 ΔΕΝ μπαίνει', !keys.includes('μακρινό'))
  ok('το 222 ΔΕΝ μπαίνει', !keys.includes('πολύ μακρινό'))
  // ΤΟ ΕΚΠΡΟΘΕΣΜΟ ΔΕΝ ΚΟΒΕΤΑΙ ΠΟΤΕ. Όριο που κρύβει καθυστέρηση είναι επικίνδυνο.
  ok('το εκπρόθεσμο μπαίνει πάντα', keys.includes('εκπρόθεσμο'))
  ok('και είναι πρώτο', items[0].title === 'εκπρόθεσμο')

  const wide = buildAgenda({ obligations: [obl('μακρινό', 222)], today: '2026-08-06', horizonDays: 365 })
  ok('με μεγαλύτερο ορίζοντα φαίνεται', wide.map(i => i.title).includes('μακρινό'))
  const narrow = buildAgenda({ obligations: [obl('κοντινό', 30)], today: '2026-08-06', horizonDays: 7 })
  ok('με μικρότερο ορίζοντα κόβεται', !narrow.map(i => i.title).includes('κοντινό'))
  ok('άκυρος ορίζοντας πέφτει στην προεπιλογή',
     buildAgenda({ obligations: [obl('κοντινό', 30)], today: '2026-08-06', horizonDays: 0 }).length === 1)
}

// ── ΤΟ ΚΡΙΣΙΜΟ ΕΙΝΑΙ ΠΑΝΩ ΑΠΟ ΤΟ ΜΕΣΑΙΟ ──────────────────────────────────
// Ο πίνακας βαρών είχε high/medium/low. Το «critical» δεν υπήρχε, οπότε έπεφτε
// στο εφεδρικό 5 — κάτω από το medium (6). Μια κρίσιμη υποχρέωση χωρίς κοντινή
// προθεσμία καθόταν χαμηλότερα από μια μεσαία ΕΠΕΙΔΗ ήταν κρίσιμη.
{
  const list = buildAgenda({
    obligations: [
      obl({ id: 'a', title: 'Μεσαία', date: '', daysUntil: Number.NaN, priority: 'medium' }),
      obl({ id: 'b', title: 'Κρίσιμη', date: '', daysUntil: Number.NaN, priority: 'critical' }),
    ],
    today: TODAY,
  })
  ok('χωρίς προθεσμία, το κρίσιμο προηγείται του μεσαίου', list[0]?.title === 'Κρίσιμη')
  ok('και τα δύο μένουν στη λίστα', list.length === 2)
}

// ── ΟΙ ΕΡΓΑΣΙΕΣ ΣΥΝΤΗΡΗΣΗΣ ΜΠΑΙΝΟΥΝ ΣΤΗΝ ΙΔΙΑ ΣΕΙΡΑ ─────────────────────
// Η Επισκόπηση περνά τις εργασίες του `maintenance_tasks` ως υποχρεώσεις με
// `daysUntil: NaN`, ώστε τις ημέρες να τις μετρήσει η ίδια η ατζέντα από την
// ημερομηνία — με ημερολόγιο Αθήνας, όχι με δεύτερη δική της μέτρηση.
{
  const list = buildAgenda({
    obligations: [
      obl({ id: 'lease_end', title: 'Λήξη μίσθωσης', date: '2026-09-30', daysUntil: 56 }),
      obl({ id: 'task:1', title: 'Έλεγχος λέβητα', date: '2026-08-07', daysUntil: Number.NaN }),
    ],
    today: TODAY,
  })
  ok('η εργασία με NaN παίρνει ημέρες από την ημερομηνία',
     list.find(i => i.title === 'Έλεγχος λέβητα')?.daysLeft === 2)
  ok('και μπαίνει ΠΡΙΝ από ό,τι λήγει αργότερα', list[0]?.title === 'Έλεγχος λέβητα')
}

// Εργασία εκτός ορίζοντα δεν είναι «τώρα»· εκπρόθεσμη είναι πάντα.
{
  const far = buildAgenda({
    obligations: [obl({ id: 'task:2', title: 'Μακρινή', date: '2027-06-01', daysUntil: Number.NaN })],
    today: TODAY, horizonDays: 100,
  })
  ok('εργασία πέρα από τον ορίζοντα δεν εμφανίζεται', far.length === 0)
  const late = buildAgenda({
    obligations: [obl({ id: 'task:3', title: 'Ξεχασμένη', date: '2026-05-01', daysUntil: Number.NaN })],
    today: TODAY, horizonDays: 100,
  })
  ok('εκπρόθεσμη εργασία μένει πάντα', late.length === 1 && (late[0].daysLeft ?? 0) < 0)
}

// ═══ ΣΕ ΙΣΟΠΑΛΙΑ ΑΠΟΦΑΣΙΖΟΥΝ ΤΑ ΧΡΗΜΑΤΑ ═══════════════════════════════════
// Πριν, δύο γραμμές με ίδια προθεσμία τις ξεχώριζε το αλφάβητο του κλειδιού:
// ένας λογαριασμός 18€ μπορούσε να κάθεται πάνω από έναν 640€. Οι έλεγχοι
// κλειδώνουν και τα τρία σκέλη του κανόνα, γιατί το τρίτο είναι το λεπτό.
{
  const a = buildAgenda({
    today: TODAY,
    obligations: [],
    insights: [
      ins({ id: 'aaa-small', kind: 'urgent', title: 'Μικρό', stake: 18 }),
      ins({ id: 'zzz-big', kind: 'urgent', title: 'Μεγάλο', stake: 640 }),
    ],
  })
  ok('ισοβαρή: πρώτο ό,τι κοστίζει περισσότερο', a[0].title === 'Μεγάλο' && a[1].title === 'Μικρό')
}
{
  // Το ποσό ΔΕΝ προσπερνά την προθεσμία: μια κοντινή προθεσμία με 5€ μένει
  // πάνω από ένα μακρινό με 5.000€. Το χρήμα σπάει ισοπαλίες, δεν τις φτιάχνει.
  const a = buildAgenda({
    today: TODAY,
    obligations: [
      obl({ id: 'near', title: 'Κοντινό', date: '2026-08-08', daysUntil: 3 }),
      obl({ id: 'far', title: 'Μακρινό', date: '2027-02-01', daysUntil: 180 }),
    ],
    // `attention`, όχι `urgent`: το urgent έχει ήδη λήξει και ανεβαίνει ως
    // εκπρόθεσμο (κύμα 1). Εδώ ελέγχεται μόνο ότι το ποσό δεν προσπερνά προθεσμία.
    insights: [ins({ id: 'far-money', kind: 'attention', title: 'Ακριβό μακρινό', stake: 5000 })],
  })
  ok('η προθεσμία μένει πάνω από το ποσό', a[0].title === 'Κοντινό')
}
{
  // Οσα δεν έχουν ποσό δεν είναι «μηδέν ευρώ», είναι αμέτρητα σε ευρώ. Σε
  // ισοβαρή προηγείται το μετρημένο, γιατί γι' αυτό ξέρουμε τι να πούμε.
  const a = buildAgenda({
    today: TODAY,
    obligations: [],
    insights: [
      ins({ id: 'aaa-none', kind: 'urgent', title: 'Χωρίς ποσό' }),
      ins({ id: 'zzz-some', kind: 'urgent', title: 'Με ποσό', stake: 1 }),
    ],
  })
  ok('το μετρημένο προηγείται του αμέτρητου', a[0].title === 'Με ποσό')
}

{
  // «ΕΝΦΙΑ, 8η δόση» χωρίς ποσό και χωρίς κουμπί, ενώ οι γείτονές της είχαν (21/10/2026).
  const a = buildAgenda({ today: TODAY, obligations: [obl({ id: 'enfia-instalment-2026-8', title: 'Δόση 8', date: '2026-08-14', daysUntil: 9 })] })
  ok('η προθεσμία του νόμου έχει ενέργεια', a[0].action?.tab === 'calendar' && a[0].action.label === 'Ημερολόγιο')
  const m = buildAgenda({ today: TODAY, obligations: [obl({ id: 'insurance' })], insights: [ins({ id: 'insurance-soon', action: { label: 'Ασφάλεια', tab: 'finances' } })] })
  ok('η ενέργεια του insight προηγείται της προεπιλογής', m[0].action?.tab === 'finances')
  const lines = [
    { kind: 'enfia', date: '2026-08-14', amount: 28.33, certainty: 'expected' as const },
    { kind: 'loan', date: '2026-08-14', amount: 500, certainty: 'actual' as const },
  ]
  const w = attachAmounts(a, lines)
  ok('η δόση παίρνει το ποσό της ίδιας ημερομηνίας από την πρόβλεψη', w[0].amount?.value === 28.33 && w[0].amount.estimate === true)
  const none = attachAmounts(buildAgenda({ today: TODAY, obligations: [obl({ id: 'lease_end', date: '2026-08-14' })] }), lines)
  ok('άλλες γραμμές δεν παίρνουν ποσό ΕΝΦΙΑ', none[0].amount === undefined)
  ok('χωρίς γραμμή ίδιας ημερομηνίας, κανένα ποσό', attachAmounts(a, [{ ...lines[0], date: '2026-09-30' }])[0].amount === undefined)
}

// ── Η ΠΡΟΫΠΟΘΕΣΗ ΤΗΣ ΔΟΣΗΣ ΦΟΡΟΥ ΕΙΣΟΔΗΜΑΤΟΣ (κριτική σχεδίασης r7) ──
{
  const o = greekPropertyTaxObligations(2026, 'long_term').find(x => x.id === 'income-instalment-2026-5')!
  const it = { key: `tax:${o.id}`, title: o.title, note: shortNote(o.notes), due: o.date, daysLeft: 14, action: null, origin: 'obligation', weight: 0 } as unknown as AgendaItem
  const c = withCondition(it, [{ id: o.id, note: o.notes }]).condition ?? ''
  ok('5η δόση: η πρόταση «Αφορά μόνο…» του ημερολογίου, αυτούσια', c.startsWith('Αφορά μόνο όσους') && o.notes.includes(c.slice(0, -1)))
  ok('άλλες γραμμές: καμία προϋπόθεση', withCondition({ ...it, key: 'tax:enfia-instalment-2026-9' }, [{ id: o.id, note: o.notes }]).condition === undefined)
}

// ── ΤΟ ΠΟΣΟ ΤΗΣ ΔΟΣΗΣ ΦΟΡΟΥ ΕΙΣΟΔΗΜΑΤΟΣ, ΑΠΟ ΤΗΝ ΠΡΟΒΛΕΨΗ (αξιολόγηση 2, Μ11) ──
// Μόνο η δόση ΕΝΦΙΑ είχε ποσό· η «Φόρος εισοδήματος, 5η δόση» όχι, ενώ το ίδιο
// ποσό, την ίδια ημερομηνία, το έγραφε το γράφημα 12 μηνών από κάτω.
{
  const o = greekPropertyTaxObligations(2026, 'long_term').find(x => x.id === 'income-instalment-2026-5')!
  const a = buildAgenda({ today: TODAY, obligations: [obl({ id: o.id, title: o.title, date: o.date, daysUntil: 30 })] })
  const line = { kind: 'income_tax', date: o.date, amount: 200, certainty: 'actual' as const }
  const w = attachAmounts(a, [line])
  ok('δόση φόρου εισοδήματος: το ποσό της πρόβλεψης, ίδια ημερομηνία', w[0].amount?.value === 200 && w[0].amount.estimate === false)
  const none = attachAmounts(a, [])
  // ΚΥΜΑ 1: η στήλη του ποσού δεν μένει ποτέ κενή. Χωρίς ποσό, η ενέργεια το φέρνει.
  ok('χωρίς γραμμή, η ενέργεια «Ποσό από το εκκαθαριστικό»', none[0].amount === undefined && none[0].action?.tab === 'enfia-import')
}

// ═══ ΚΥΜΑ 1: ΜΙΑ ΠΗΓΗ ΠΡΟΘΕΣΜΙΩΝ ΓΙΑ ΑΤΖΕΝΤΑ ΚΑΙ ΗΜΕΡΟΛΟΓΙΟ ═══════════════
// Ο πάγκος (24/11/2026) έδειχνε «ΕΝΦΙΑ, 9η δόση» στην ατζέντα και ΚΕΝΟ κελί
// στις 30/11 του Ημερολογίου: το Ημερολόγιο έβλεπε μόνο τα αποθηκευμένα γεγονότα.
{
  const BENCH = '2026-11-24'
  const derived = derivedDeadlines({ today: BENCH, profile: 'short_term' })
  const enfia = derived.find(d => d.source === 'tax:enfia-instalment-2026-9')
  ok('ημερολόγιο: η 9η δόση ΕΝΦΙΑ στο κελί της 30ής Νοεμβρίου', enfia?.event_date === '2026-11-30')
  ok('ημερολόγιο: η πηγή της είναι η ΑΑΔΕ', enfia?.tag === 'aade')
  const agenda = buildAgenda({ today: BENCH, obligations: nextTaxObligations(BENCH, 'short_term').map(o => ({
    id: o.id, title: o.title, note: '', date: o.date, daysUntil: Number.NaN, priority: 'high' })) })
  const row = agenda.find(a => a.key === 'tax:enfia-instalment-2026-9')
  ok('ατζέντα: η ίδια δόση με το ίδιο κλειδί και την ίδια ημέρα', row?.due === '2026-11-30')

  const stored = [{ source: 'tax:enfia-instalment-2026-9', event_date: '2026-11-30', title: 'ΕΝΦΙΑ, 9η δόση' }]
  const merged = mergeDerived(stored, derived)
  ok('αποθηκευμένο γεγονός με την ίδια πηγή: το παράγωγο δεν διπλασιάζεται',
     merged.filter(e => e.source === 'tax:enfia-instalment-2026-9').length === 1 && !('_derived' in merged[0]))
  ok('τα υπόλοιπα παράγωγα μένουν, σημαδεμένα ως μόνο για ανάγνωση',
     merged.some(e => e.source === 'tax:income-instalment-2026-5' && (e as { _derived?: boolean })._derived === true))
}
{
  const d = derivedDeadlines({
    today: '2026-11-24', profile: 'long_term',
    tenants: [{ id: 't1', full_name: 'Μαρία Π.', monthly_rent: 650, rent_due_day: 5, lease_end: '2027-06-30' }],
    bills: [
      { id: 'b1', name: 'ΔΕΗ', type: 'electricity', amount: 91.35, paid: false, due_date: '2026-11-18' },
      { id: 'b2', name: 'Νερό', type: 'water', amount: 40, paid: true, due_date: '2026-11-20' },
    ],
    loans: [{ bank: 'Πειραιώς', start_date: '2024-01-15', years: 20, monthly: 660.21 }],
  })
  const rent = d.find(x => x.source === 'tenant:t1:rent_due')
  ok('ενοίκιο: μία σειρά τον μήνα, την ημέρα της μίσθωσης', rent?.event_date === '2026-12-05' && rent.recurring === true && rent.amount === 650)
  ok('ενοίκιο: η σειρά σταματά στη λήξη της μίσθωσης', rent?.recurrence_until === '2027-06-30')
  ok('ενοίκιο: πηγή «Μίσθωση»', rent?.tag === 'lease')
  const bill = d.find(x => x.source === 'bill:b1')
  ok('απλήρωτος λογαριασμός: στη δική του ημερομηνία, ακόμη κι αν πέρασε', bill?.event_date === '2026-11-18' && bill.amount === 91.35 && bill.tag === 'bill')
  ok('πληρωμένος λογαριασμός: κανένα γεγονός', !d.some(x => x.source === 'bill:b2'))
  const loan = d.filter(x => x.source === 'loan_schedule:πειραιώς')
  ok('δάνειο: οι δόσεις των επόμενων 12 μηνών', loan.length === 12 && loan[0].event_date === '2026-12-15' && loan[0].amount === 660.21)
  ok('δάνειο: πηγή «Δάνειο»', loan[0]?.tag === 'loan')
  const kept = mergeDerived([{ source: 'loan_schedule:πειραιώς', event_date: '2026-12-15', title: 'Δόση δανείου, Πειραιώς' }], d)
  ok('δάνειο: η αποθηκευμένη δόση της ίδιας ημέρας κρατιέται, η επόμενη μένει παράγωγη',
     kept.filter(e => e.source === 'loan_schedule:πειραιώς').length === 12
     && kept.filter(e => e.source === 'loan_schedule:πειραιώς' && (e as { _derived?: boolean })._derived).length === 11)
  const b = derivedDeadlines({ today: '2026-11-24', profile: 'short_term', stays: [{ id: 's1', check_in: '2026-12-20', check_out: '2026-12-23', total: 300 }] })
  ok('κράτηση: άφιξη και αναχώρηση με τα κλειδιά του συγχρονισμού', b.some(x => x.source === 'booking:s1:in' && x.event_date === '2026-12-20') && b.some(x => x.source === 'booking:s1:out' && x.tag === 'booking'))
  ok('ετικέτα πηγής από το κλειδί', sourceTag('tax:e9-2027') === 'aade' && sourceTag('tenant:x:rent_due') === 'lease'
     && sourceTag('bills') === 'bill' && sourceTag('bill:b1') === 'bill' && sourceTag('manual') === null)
}

// ═══ ΚΥΜΑ 1: ΤΟ ΕΚΠΡΟΘΕΣΜΟ ΠΡΩΤΟ, ΜΕ ΤΗΝ ΗΜΕΡΟΜΗΝΙΑ ΤΟΥ ═════════════════════
{
  const a = buildAgenda({
    today: TODAY,
    insights: [ins({ id: 'bills-overdue', kind: 'urgent', title: 'Ληξιπρόθεσμος λογαριασμός' })],
    obligations: [obl({ id: 'soon', date: '2026-08-05', daysUntil: 0 }), obl({ id: 'late', date: '2026-08-01', daysUntil: -4 })],
  })
  ok('το εκπρόθεσμο με ημερομηνία πρώτο', a[0].key === 'tax:late')
  ok('το επείγον χωρίς ημερομηνία πριν από ό,τι λήγει σήμερα', a.findIndex(x => x.key === 'bills') < a.findIndex(x => x.key === 'tax:soon'))
  ok('ετικέτα «Έληξε» με την ημερομηνία', overdueTag(a[0]) === 'Έληξε 01/08/2026')
  ok('καμία ετικέτα σε ό,τι δεν έληξε', overdueTag(a.find(x => x.key === 'tax:soon')!) === null)
}
{
  const late = declarationAgenda({ groups: [
    { deadline: '2026-10-20', overdue: true, stays: [{ id: 's1', check_in: '2026-09-07', check_out: '2026-09-11' }] },
    { deadline: '2026-11-20', overdue: true, stays: [{ id: 's2', check_in: '2026-10-14', check_out: '2026-10-18' }] },
    { deadline: '2026-12-21', overdue: false, stays: [{ id: 's3', check_in: '2026-11-21', check_out: '2026-11-25' }] },
  ], count: 3, levy: null }, '2026-11-24')
  ok('δήλωση διαμονής: μία γραμμή για όσες έληξαν', late.length === 1 && late[0].key === 'stays:declare-overdue')
  // Η ίδια ημερομηνία με την κάρτα «Δηλώσεις του μήνα» («έληξε 20/11/2026»): η πιο πρόσφατη που έληξε.
  ok('δήλωση διαμονής: η ημερομηνία της κάρτας, η πιο πρόσφατη ληγμένη', late[0].due === '2026-11-20' && late[0].daysLeft === -4)
  ok('δήλωση διαμονής: πόσες διαμονές', late[0].title === 'Δήλωση βραχυχρόνιας διαμονής, 2 διαμονές')
  const a = buildAgenda({ today: '2026-11-24', obligations: [obl({ id: 'enfia-instalment-2026-9', date: '2026-11-30', daysUntil: 6 })], extra: late })
  ok('δήλωση διαμονής: στην κορυφή της ατζέντας', a[0].key === 'stays:declare-overdue')
  ok('δήλωση διαμονής: καμία γραμμή όταν δεν έληξε τίποτα', declarationAgenda({ groups: [], count: 0, levy: null }, '2026-11-24').length === 0)
}

// ═══ ΚΥΜΑ 1: ΠΟΣΟ Ή ΕΝΕΡΓΕΙΑ ΣΕ ΚΑΘΕ ΓΡΑΜΜΗ ΧΡΗΜΑΤΩΝ ════════════════════════
{
  const a = buildAgenda({ today: '2026-11-24', obligations: [
    obl({ id: 'str-climate-fee-2026-11', date: '2026-11-30', daysUntil: 6 }),
    obl({ id: 'income-instalment-2026-5', date: '2026-11-30', daysUntil: 6 }),
    obl({ id: 'enfia-instalment-2026-9', date: '2026-11-30', daysUntil: 6 }),
  ] })
  const w = attachAmounts(a, [], { levy: { deadline: '2026-11-30', amount: 32 } })
  const by = (k: string) => w.find(x => x.key === k)!
  ok('τέλος ανθεκτικότητας: το ποσό του υπολογισμού της δήλωσης', by('tax:str-climate-fee-2026-11').amount?.value === 32 && by('tax:str-climate-fee-2026-11').amount?.estimate === false)
  ok('φόρος εισοδήματος χωρίς ποσό: «Ποσό από το εκκαθαριστικό»', by('tax:income-instalment-2026-5').action?.label === 'Ποσό από το εκκαθαριστικό' && by('tax:income-instalment-2026-5').action?.tab === 'enfia-import')
  ok('ΕΝΦΙΑ χωρίς ποσό: η ίδια ενέργεια', by('tax:enfia-instalment-2026-9').action?.label === 'Ποσό από το εκκαθαριστικό')
  ok('καμία γραμμή χρημάτων χωρίς ποσό και χωρίς ενέργεια', w.every(x => x.amount || x.action?.tab === 'enfia-import'))
  const other = attachAmounts(a, [], { levy: { deadline: '2026-12-31', amount: 32 } })
  ok('τέλος άλλης προθεσμίας: δεν μπαίνει', other.find(x => x.key === 'tax:str-climate-fee-2026-11')!.amount === undefined)
}

// ═══ ΚΥΜΑ 1: Η ΔΙΑΠΙΣΤΩΣΗ ΔΕΝ ΕΙΝΑΙ ΠΡΟΘΕΣΜΙΑ ═══════════════════════════════
{
  const neg = ins({ id: 'loan-cash-negative', title: 'Η δόση ξεπερνά όσα αφήνει το ακίνητο', metric: '−120,00€/μήνα', stake: 120 })
  const a = buildAgenda({ today: TODAY, insights: [neg, ins({ id: 'lease-soon' })] })
  ok('«Η δόση ξεπερνά…» δεν μπαίνει στην ατζέντα', !a.some(x => x.key === 'insight:loan-cash-negative'))
  const note = loanTileNote([neg])
  ok('η διαπίστωση πάει στο πλακίδιο του δανείου', note?.text === 'Η δόση ξεπερνά όσα αφήνει το ακίνητο' && note.amount === 120)
  ok('χωρίς διαπίστωση, τίποτα στο πλακίδιο', loanTileNote([ins({ id: 'lease-soon' })]) === null)
}

// ═══ ΑΞΙΟΛΟΓΗΣΗ PR 747 ═════════════════════════════════════════════════════════
// 1. ΚΑΜΙΑ ΦΑΝΤΑΣΜΑ ΔΟΣΗ. Εκκαθαριστικό με τρεις δόσεις: ο συγχρονισμός γράφει
// τρεις· η 4η ως 12η δεν υπάρχουν πουθενά αλλού.
{
  const T = '2026-03-10'
  const d = derivedDeadlines({ today: T, profile: 'long_term', tax: { enfiaInstalments: { 2026: 3 } } }).map(x => x.source)
  const w = taxEventsToWrite(T, 'long_term', [], { enfiaInstalments: { 2026: 3 } }).map(x => x.source as string)
  ok('ΕΝΦΙΑ σε τρεις δόσεις: καμία 4η ως 12η', !d.some(x => /^tax:enfia-instalment-2026-([4-9]|1[0-2])$/.test(x)))
  ok('φόροι: τα ίδια κλειδιά με τον συγχρονισμό', JSON.stringify(d.filter(x => x.startsWith('tax:')).sort()) === JSON.stringify([...w].sort()))
  const nil = derivedDeadlines({ today: '2026-11-24', profile: 'long_term', tax: { incomeTaxNil: [2025] } }).map(x => x.source)
  ok('φόρος εισοδήματος μηδέν: καμία δόση', !nil.some(x => x.startsWith('tax:income-instalment-2025')))
  const amt = derivedDeadlines({ today: T, profile: 'long_term', tax: { enfiaInstalments: { 2026: 3 }, enfiaTotals: { 2026: 30 } } })
  const first = amt.find(x => x.source === 'tax:enfia-first-2026')
  // 30€ σε τρεις δόσεις των 10€: η ελάχιστη δόση του ENFIA_MIN_INSTALMENT (lib/tools/enfiaSchedule.ts).
  ok('ΕΝΦΙΑ με σύνολο εκκαθαριστικού: η δόση έχει ποσό', first?.amount === 10)
}
// 2. ΕΝΑΣ ΠΛΗΡΩΜΕΝΟΣ ΜΗΝΑΣ ΔΕΝ ΣΒΗΝΕΙ ΤΗ ΣΕΙΡΑ.
{
  const T = '2026-03-10'
  const der = derivedDeadlines({ today: T, profile: 'long_term', tenants: [{ id: 'T1', full_name: 'A', monthly_rent: 500, rent_due_day: 5, lease_end: null }] }).filter(x => x.source === 'tenant:T1:rent_due')
  const legacy = mergeDerived([{ source: 'tenant:T1:rent_due', event_date: '2026-03-05', title: 'Λήξη πληρωμής ενοικίου, A', status: 'paid', recurring: false }], der)
  const series = legacy.find(e => '_derived' in e && e.source === 'tenant:T1:rent_due') as (typeof der[number] & { recurrence_exdates?: string[] }) | undefined
  ok('παλιά πληρωμένη ημέρα με το κλειδί της σειράς: η σειρά μένει', !!series && series.recurring === true)
  ok('η πληρωμένη ημέρα βγαίνει από τη σειρά', !!series && (series.recurrence_exdates ?? []).includes('2026-03-05'))
  const rows = completionRows(der[0], '2026-04-05')
  ok('ολοκλήρωση εμφάνισης: η σειρά γράφεται ολόκληρη με την ημέρα εξαιρεμένη', rows.length === 2 && rows[0].recurring === true && (rows[0].recurrence_exdates ?? []).includes('2026-04-05'))
  ok('ολοκλήρωση εμφάνισης: η ημέρα γράφεται πληρωμένη', rows[1].event_date === '2026-04-05' && rows[1].status === 'paid' && rows[1].recurring === false)
  const after = mergeDerived(rows.map(r => ({ ...r, title: r.title, event_date: r.event_date })), der)
  const next = expandRecurring(after.map((e, i) => ({ ...e, id: `x${i}` })) as never[], '2026-05-01', '2026-05-31') as { event_date: string; source?: string }[]
  ok('μετά από έναν πληρωμένο μήνα, ο επόμενος υπάρχει', next.some(e => e.source === 'tenant:T1:rent_due' && e.event_date === '2026-05-05'))
}
// A. Ο ΑΠΛΗΡΩΤΟΣ ΜΗΝΑΣ ΔΕΝ ΦΑΙΝΕΤΑΙ ΔΥΟ ΦΟΡΕΣ (επαναξιολόγηση PR 747).
// Η σειρά του ενοικιαστή καλύπτει ήδη τις 05/02· η εκπρόθεσμη περίοδος της ίδιας
// ημέρας θα ήταν δεύτερη γραμμή για το ίδιο ενοίκιο.
{
  const T = '2026-03-10'
  const tenants = [{ id: 'T1', full_name: 'A', monthly_rent: 500, rent_due_day: 5, lease_end: null }]
  const der = derivedDeadlines({ today: T, profile: 'long_term', tenants,
    rentPeriods: [{ id: 'R2', tenant_id: 'T1', amount: 500, due_date: '2026-02-05', paid: false, period_month: 2, period_year: 2026 }] })
  const stored = [{ id: 'S1', source: 'tenant:T1:rent_due', title: 'Λήξη πληρωμής ενοικίου, A', event_date: '2026-01-05', recurring: true, recurring_interval: 'monthly', recurrence_exdates: [] as string[] }]
  const merged = mergeDerived(stored, der)
  const feb = expandRecurring(merged.map((e, i) => ({ ...e, id: (e as { id?: string }).id ?? `d${i}` })) as never[], '2026-02-01', '2026-02-28') as { event_date: string; source?: string }[]
  ok('απλήρωτος μήνας που καλύπτει η σειρά: μία γραμμή, όχι δύο', feb.length === 1 && feb[0].source === 'tenant:T1:rent_due')
  const excluded = mergeDerived([{ ...stored[0], recurrence_exdates: ['2026-02-05'] }], der)
  ok('η σειρά εξαίρεσε την ημέρα: η εκπρόθεσμη περίοδος φαίνεται', excluded.some(e => e.source === 'rent_payment:R2'))
  const none = mergeDerived([], der)
  ok('χωρίς σειρά που να καλύπτει την ημέρα: η εκπρόθεσμη περίοδος φαίνεται', none.some(e => e.source === 'rent_payment:R2'))
}
// 7. ΤΟ ΠΑΛΙΟ «ΛΟΓΑΡΙΑΣΜΟΙ» ΔΕΝ ΔΙΠΛΑΣΙΑΖΕΤΑΙ, Ο ΛΟΓΑΡΙΑΣΜΟΣ ΕΧΕΙ ΟΝΟΜΑ.
{
  const d = derivedDeadlines({ today: '2026-11-24', profile: 'long_term', bills: [
    { id: 'b1', name: 'ΔΕΗ', type: 'electricity', amount: 50, paid: false, due_date: '2026-11-18' },
    { id: 'b2', name: null, type: 'bill', category: 'water', amount: 40, paid: false, due_date: '2026-11-20' },
  ] })
  // Η σειρά «bills» του παλιού συγχρονισμού με μετακινημένη ημέρα (21 αντί 18):
  // καλύπτει τον Νοέμβριο, άρα ο λογαριασμός της 18/11 είναι ο ίδιος.
  const m = mergeDerived([{ id: 's1', source: 'bills', event_date: '2026-09-21', title: 'ΔΕΗ', recurring: true, recurring_interval: 'monthly' }], d)
  ok('λογαριασμός με ίδιο τίτλο στη σειρά «bills» τον ίδιο μήνα: κανένα διπλό', !m.some(e => e.source === 'bill:b1'))
  // C. Μια παλιά, μεμονωμένη γραμμή «bills» του Μαρτίου δεν κρύβει τον λογαριασμό του Νοεμβρίου.
  const stale = mergeDerived([{ id: 's2', source: 'bills', event_date: '2026-03-18', title: 'ΔΕΗ' }], d)
  ok('παλιά γραμμή «bills» άλλου μήνα: ο πραγματικός λογαριασμός φαίνεται', stale.some(e => e.source === 'bill:b1'))
  const ended = mergeDerived([{ id: 's3', source: 'bills', event_date: '2026-01-18', title: 'ΔΕΗ', recurring: true, recurring_interval: 'monthly', recurrence_until: '2026-06-30' }], d)
  ok('σειρά «bills» που έληξε: ο πραγματικός λογαριασμός φαίνεται', ended.some(e => e.source === 'bill:b1'))
  ok('λογαριασμός χωρίς όνομα: η κατηγορία του, όχι «Λογαριασμός»', d.find(x => x.source === 'bill:b2')?.title === 'Νερό')
}
// 8. ΣΥΝΤΗΡΗΣΗ, ΛΗΞΗ ΜΙΣΘΩΣΗΣ, ΕΚΠΡΟΘΕΣΜΟ ΕΝΟΙΚΙΟ.
{
  const d = derivedDeadlines({ today: '2026-11-24', profile: 'long_term',
    tenants: [{ id: 'T1', full_name: 'Μαρία', monthly_rent: 500, rent_due_day: 5, lease_end: '2027-06-30' }],
    maintenance: [{ id: 'm1', title: 'Σέρβις καυστήρα', due_date: '2026-12-02', completed: false }, { id: 'm2', title: 'Βάψιμο', due_date: '2026-12-10', completed: true }],
    rentPeriods: [{ id: 'r1', tenant_id: 'T1', amount: 500, due_date: '2026-11-05', paid: false, period_month: 11, period_year: 2026 }, { id: 'r2', tenant_id: 'T1', amount: 500, due_date: '2026-10-05', paid: true, period_month: 10, period_year: 2026 }],
  })
  ok('συντήρηση: η εργασία με προθεσμία', d.some(x => x.source === 'maintenance:m1' && x.event_date === '2026-12-02'))
  ok('συντήρηση: η ολοκληρωμένη όχι', !d.some(x => x.source === 'maintenance:m2'))
  ok('λήξη μίσθωσης με το κλειδί του συγχρονισμού', d.some(x => x.source === 'tenant:T1:lease_end' && x.event_date === '2027-06-30'))
  ok('απλήρωτο ενοίκιο που έληξε: εκπρόθεσμο στη δική του ημέρα', d.some(x => x.source === 'rent_payment:r1' && x.event_date === '2026-11-05' && x.amount === 500 && x.tag === 'lease'))
  ok('πληρωμένο ενοίκιο: κανένα γεγονός', !d.some(x => x.source === 'rent_payment:r2'))
}
// 9. ΕΝΑ «ΕΚΠΡΟΘΕΣΜΟ», ΟΧΙ «ΠΡΙΝ ΑΠΟ 4 ΗΜΕΡΕΣ» ΔΙΠΛΑ ΣΤΟ «ΕΛΗΞΕ».
{
  const g = groupByDue([{ daysLeft: -35 }, { daysLeft: -4 }, { daysLeft: 6 }], { lateTogether: true })
  ok('όλα τα εκπρόθεσμα σε μία ομάδα', g.length === 2 && g[0].key === 'late' && g[0].items.length === 2)
}
// 9. ΤΟ ΤΕΛΟΣ ΑΝΘΕΚΤΙΚΟΤΗΤΑΣ ΕΧΕΙ ΠΑΝΤΑ ΠΟΣΟ Ή ΕΝΕΡΓΕΙΑ.
{
  const a = buildAgenda({ today: '2026-11-24', obligations: [
    obl({ id: 'str-climate-fee-2026-11', date: '2026-11-30', daysUntil: 6 }),
    obl({ id: 'str-climate-fee-2026-12', date: '2026-12-31', daysUntil: 37 }),
  ] })
  const z = attachAmounts(a, [], { levy: null })
  ok('χωρίς νύχτες τον προηγούμενο μήνα: 0,00€', z.find(x => x.key === 'tax:str-climate-fee-2026-11')!.amount?.value === 0)
  const fut = z.find(x => x.key === 'tax:str-climate-fee-2026-12')!
  ok('το τέλος του επόμενου μήνα: ενέργεια προς τις διαμονές', !fut.amount && fut.action?.tab === 'clients')
}

// 10. ΤΟ ΑΙΤΗΜΑ ΤΟΥ ΛΟΓΙΣΤΗ ΦΤΑΝΕΙ ΣΤΗΝ ΑΡΧΙΚΗ (30/12/2026).
{
  ok('χωρίς αιτήματα, καμία γραμμή', askAgenda([]).length === 0)
  const [one] = buildAgenda({ today: '2026-12-30', extra: askAgenda(['Συμπλήρωσε το ΑΦΜ σου για τη χρήση 2026']) })
  ok('οδηγεί στη Λογιστική και λέει τι', one.action?.tab === 'accounting' && one.note.includes('2026'))
  ok('πολλά μαζί, μία γραμμή', askAgenda(['α', 'β', 'γ']).length === 1 && askAgenda(['α', 'β', 'γ'])[0].title.includes('3 πράγματα'))
}

console.log(fail === 0 ? `✓ agenda: ${pass} έλεγχοι πέρασαν` : `✗ agenda: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)

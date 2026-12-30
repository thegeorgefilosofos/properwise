// Αυστηρά τεστ για το φορολογικό ημερολόγιο ακινήτων (greekTaxCalendar.ts).
// Τρέξε: npx tsx lib/tax/greekTaxCalendar.test.ts
import { greekPropertyTaxObligations, taxObligationToEvent, taxObligationNotes, nextWorkingDay, lastWorkingDayOfMonth, taxObligationsHorizon, taxProfileOf, taxEventSource, taxKindOfEventSource, taxKindMeta, taxObligationOfEventSource, isTaxEventSource, TAX_KINDS, TAX_EVENT_CATEGORY, CONFIDENCE_HINT, INCOME_TAX_INSTALMENTS, type TaxObligation } from './greekTaxCalendar'
import { isNonWorkingDay } from '../calendar/greekHolidays'
import { AADE_DESTINATIONS, destinationForKind } from './aade'
import { requirementsFor, WHO_LABEL, type Who } from '../accounting/dossier'

let passed = 0, failed = 0
const fails: string[] = []
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; if (fails.length < 80) fails.push(name) } }

// ── nextWorkingDay / lastWorkingDayOfMonth ───────────────────────────────────
// 2026-03-31 είναι Τρίτη (εργάσιμη) → μένει.
ok('εργάσιμη μένει', nextWorkingDay('2026-03-31') === '2026-03-31')
// 2026-08-15 (Δεκαπενταύγουστος, Σάββατο) → μεταθετέα στην επόμενη εργάσιμη.
ok('αργία μετατίθεται', (() => { const d = nextWorkingDay('2026-08-15'); return d > '2026-08-15' && !isNonWorkingDay(d) })())
// nextWorkingDay πάντα επιστρέφει εργάσιμη
for (const s of ['2026-01-01', '2026-05-01', '2026-12-25', '2026-06-28']) ok(`working(${s})`, !isNonWorkingDay(nextWorkingDay(s)))
// τελευταία εργάσιμη Φεβρουαρίου 2027 (28/2/2027 = Κυριακή) → 26/2 Παρασκευή
ok('last working Feb 2027', (() => { const d = lastWorkingDayOfMonth(2027, 1); return !isNonWorkingDay(d) && d.startsWith('2027-02') })())
ok('last working ≤ τέλος μήνα', lastWorkingDayOfMonth(2026, 4) <= '2026-05-31')

// ── owner profile ────────────────────────────────────────────────────────────
const owner = greekPropertyTaxObligations(2026, 'owner')
const ids = owner.map(o => o.id)
ok('owner έχει ΕΝΦΙΑ έκδοση', ids.some(i => i.startsWith('enfia-issue')))
ok('owner έχει ΕΝΦΙΑ 1η δόση', ids.some(i => i.startsWith('enfia-first')))
ok('owner έχει ΕΝΦΙΑ τελευταία', ids.some(i => i.startsWith('enfia-last')))
ok('owner έχει Ε9', ids.some(i => i.startsWith('e9-')))
ok('owner έχει δήλωση εισοδήματος', ids.some(i => i.startsWith('income-decl')))
ok('owner ΔΕΝ έχει βραχυχρόνια', !ids.some(i => i.startsWith('str-')))
ok('owner ταξινομημένα κατά ημερομηνία', owner.every((o, i) => i === 0 || owner[i - 1].date <= o.date))
// Η έκδοση του εκκαθαριστικού δεν είναι προθεσμία και δεν μετατίθεται.
ok('όλες οι προθεσμίες εργάσιμες', owner.filter(o => o.kind !== 'enfia-issue').every(o => !isNonWorkingDay(o.date)))
ok('όλα category tax', owner.every(o => o.category === 'tax'))
// Ο έλεγχος έψαχνε τη συμβολοσειρά «aade.gr» — δηλαδή έλεγχε ΤΟΝ ΤΟΜΕΑ, όχι
// τον προορισμό και έσπασε τη στιγμή που η πύλη διορθώθηκε σε myaade.gov.gr.
// Το πραγματικό αμετάβλητο είναι ότι κάθε υποχρέωση δείχνει εκεί που ορίζει το
// μητρώο για το ΕΙΔΟΣ της.
ok('κάθε υποχρέωση δείχνει στον προορισμό του είδους της',
  owner.every(o => o.official_url === AADE_DESTINATIONS[destinationForKind(o.kind)].url))
ok('notes παραπέμπουν σε επιβεβαίωση', owner.every(o => /myAADE|taxheaven/i.test(o.notes)))

// ΕΝΦΙΑ τελευταία δόση → Φεβρουάριος ΕΠΟΜΕΝΟΥ έτους
const last = owner.find(o => o.id.startsWith('enfia-last'))!
ok('ΕΝΦΙΑ τελευταία = Φεβ 2027', last.date.startsWith('2027-02'))
// Ε9 → η προθεσμία του νόμου: 31 Ιανουαρίου του επόμενου έτους (άρθρο 2 παρ. 8
// ν. 5219/2025, όπως το έγραψε το άρθρο 128 ν. 5313/2026, ΦΕΚ Α΄ 102/2026, σελ.
// 4495)· σε αργία ή Σαββατοκύριακο η επόμενη εργάσιμη (ΚΦΔ άρθρο 7 παρ. 1).
{
  const e9 = (y: number) => greekPropertyTaxObligations(y, 'owner').find(o => o.id === `e9-${y}`)!
  const want: [number, string][] = [
    [2026, '2026-02-02'], // 31/01 Σάββατο
    [2027, '2027-02-01'], // 31/01 Κυριακή
    [2028, '2028-01-31'], // Δευτέρα
    [2029, '2029-01-31'], // Τετάρτη
  ]
  for (const [y, d] of want) ok(`Ε9 ${y} → ${d}`, e9(y).date === d)
  ok('Ε9: ο τίτλος λέει το έτος των αλλαγών', e9(2027).title.includes('2026'))
  ok('Ε9: όποιος δεν είχε αλλαγή δεν υποβάλλει', e9(2027).notes.includes('δεν υποβάλλεις'))
}
// Εισόδημα → 15 Ιουλίου 2026 (ή επόμενη εργάσιμη)
ok('εισόδημα ~Ιούλιος', owner.find(o => o.id.startsWith('income-decl'))!.date >= '2026-07-15')

ok('Ε9: προθεσμία του νόμου', owner.find(o => o.id.startsWith('e9-'))!.confidence === 'statutory')
// ΕΝΦΙΑ ΠΟΥ ΕΧΕΙ ΕΚΔΟΘΕΙ: οι δόσεις του είναι του νόμου (ν. 5219/2025 άρθρο 15).
// Ο ΕΝΦΙΑ 2026 εκδόθηκε 15/3/2026 (ΑΑΔΕ Α.1061/13-03-2026): 1η δόση 31/3/2026,
// 12η δόση 26/2/2027. Το 2027 δεν έχει εκδοθεί: οι ημερομηνίες μένουν «περυσινές».
const e26 = (k: string) => owner.find(o => o.id === `${k}-2026`)!
ok('ΕΝΦΙΑ 2026 1η δόση 31/3/2026, του νόμου', e26('enfia-first').date === '2026-03-31' && e26('enfia-first').confidence === 'statutory')
ok('ΕΝΦΙΑ 2026 12η δόση 26/2/2027, του νόμου', e26('enfia-last').date === '2027-02-26' && e26('enfia-last').confidence === 'statutory')
ok('ΕΝΦΙΑ 2026 εκδόθηκε: η πραγματική μέρα ανάρτησης, 15/3 (Κυριακή)', e26('enfia-issue').date === '2026-03-15' && !e26('enfia-issue').title.includes('αναμένεται'))
ok('το γεγονός κρατά το confidence του έτους του', taxObligationOfEventSource(taxEventSource('enfia-last-2026'))?.confidence === 'statutory'
  && taxObligationOfEventSource(taxEventSource('enfia-last-2027'))?.confidence === 'announced'
  && taxObligationOfEventSource('tenant:x') === null)
ok('και οι σημειώσεις λένε την πηγή', e26('enfia-last').notes.includes('Α.1061/13-03-2026') && e26('enfia-last').notes.includes('ν. 5219/2025, άρθρο 15'))
const e27 = (k: string) => greekPropertyTaxObligations(2027, 'owner').find(o => o.id === `${k}-2027`)!
ok('ΕΝΦΙΑ 2027 χωρίς έκδοση μένει announced', e27('enfia-first').confidence === 'announced' && e27('enfia-last').confidence === 'announced')
// Η ΕΚΔΟΣΗ ΔΕΝ ΕΙΝΑΙ ΠΡΟΘΕΣΜΙΑ (27/12/2026). Η 15/03/2027 είναι Καθαρά Δευτέρα: με
// μετάθεση έβγαινε 16/03, δηλαδή μετά τις 15 του μήνα, όπου ο νόμος πάει την 1η δόση
// στον Απρίλιο, ενώ η διπλανή γραμμή έγραφε 31/03.
ok('ΕΝΦΙΑ 2027: η αναμενόμενη έκδοση δεν μετατίθεται', e27('enfia-issue').date === '2027-03-15')
ok('ΕΝΦΙΑ 2027: η σημείωση λέει και τις δύο περιπτώσεις', e27('enfia-first').notes.includes('31/03/2027') && e27('enfia-first').notes.includes('29/04/2027') && e27('enfia-first').notes.includes('έως 11'))
ok('ΕΝΦΙΑ 2027 τελευταία δόση τέλος Φεβ 2028', e27('enfia-last').date === lastWorkingDayOfMonth(2028, 1))

// ── ΟΙ ΔΕΚΑ ΕΝΔΙΑΜΕΣΕΣ ΔΟΣΕΙΣ ΤΟΥ ΕΚΔΟΘΕΝΤΟΣ ΕΝΦΙΑ (03.10.2026) ──────────────
// Πριν, το ημερολόγιο ήξερε μόνο την 1η και τη 12η δόση και τον Οκτώβριο η
// «επόμενη προθεσμία ΕΝΦΙΑ» ήταν ο Φεβρουάριος, όχι η 30ή Οκτωβρίου.
{
  const mid = owner.filter(o => o.kind === 'enfia-instalment')
  ok('2026: δέκα ενδιάμεσες δόσεις', mid.length === 10)
  ok('2026: κλειδιά enfia-instalment-2026-2 ως -11', mid.map(o => o.id).join(',') === Array.from({ length: 10 }, (_, i) => `enfia-instalment-2026-${i + 2}`).join(','))
  ok('2026: τίτλοι «ΕΝΦΙΑ, νη δόση»', mid.every((o, i) => o.title === `ΕΝΦΙΑ, ${i + 2}η δόση`))
  // Απρίλιος 2026 ως Ιανουάριος 2027, τελευταία εργάσιμη του καθενός.
  ok('2026: κάθε δόση την τελευταία εργάσιμη του μήνα της', mid.every((o, i) => {
    const t = 2 + i + 1
    return o.date === lastWorkingDayOfMonth(2026 + Math.floor(t / 12), t % 12)
  }))
  ok('2026: 8η δόση 30/10/2026', mid.find(o => o.id === 'enfia-instalment-2026-8')?.date === '2026-10-30')
  ok('2026: 11η δόση τέλος Ιανουαρίου 2027', mid.find(o => o.id === 'enfia-instalment-2026-11')?.date === lastWorkingDayOfMonth(2027, 0))
  ok('2026: του νόμου, με την πηγή', mid.every(o => o.confidence === 'statutory' && o.notes.includes('Α.1061/13-03-2026') && o.notes.includes('ν. 5219/2025, άρθρο 15')))
  ok('2026: ο ιδιοκτήτης, φάκελος enfia', mid.every(o => o.who === 'owner' && o.dossier === 'enfia'))
  ok('2026: και τα τρία προφίλ', mid.every(o => o.profiles.length === 3))
  // Δώδεκα πληρωμές συνολικά, μία ανά μήνα, από τον Μάρτιο ως τον Φεβρουάριο.
  const pays = owner.filter(o => o.kind === 'enfia-first' || o.kind === 'enfia-instalment' || o.kind === 'enfia-last')
  ok('2026: δώδεκα πληρωμές συνολικά', pays.length === 12)
  ok('2026: μία ανά μήνα, με τη σειρά', pays.every((o, i) => i === 0 || o.date.slice(0, 7) > pays[i - 1].date.slice(0, 7)))
  ok('2026: η πρώτη και η τελευταία άθικτες', pays[0].id === 'enfia-first-2026' && pays[11].id === 'enfia-last-2026')
  // Έτος χωρίς έκδοση: καμία ενδιάμεση, καμία εικασία.
  ok('2027: χωρίς έκδοση, καμία ενδιάμεση δόση', !greekPropertyTaxObligations(2027, 'owner').some(o => o.kind === 'enfia-instalment'))
  // Το κλειδί γεγονότος γυρίζει στο είδος και στο έτος του.
  ok('kind από κλειδί δόσης', taxKindOfEventSource('tax:enfia-instalment-2026-7') === 'enfia-instalment')
  ok('η 7η δόση από το κλειδί της', taxObligationOfEventSource('tax:enfia-instalment-2026-7')?.date === lastWorkingDayOfMonth(2026, 8))
  // Το meta του είδους υπάρχει και σε έτος χωρίς έκδοση (η κάρτα του Ημερολογίου
  // δείχνει τη δόση του 2026 μέσα στο 2027).
  ok('meta ενδιάμεσης δόσης σε έτος χωρίς έκδοση', taxKindMeta(2027)['enfia-instalment']?.who === 'owner')
  ok('ο προορισμός της δόσης είναι ο ΕΝΦΙΑ', mid.every(o => o.official_url === AADE_DESTINATIONS.enfia.url))
}

// ── long_term ────────────────────────────────────────────────────────────────
const lt = greekPropertyTaxObligations(2026, 'long_term')
ok('long_term έχει owner-υποχρεώσεις', lt.some(o => o.id.startsWith('enfia-first')) && lt.some(o => o.id.startsWith('income-decl')))
ok('long_term ΔΕΝ έχει βραχυχρόνια', !lt.some(o => o.id.startsWith('str-')))

// ── short_term ───────────────────────────────────────────────────────────────
const st = greekPropertyTaxObligations(2026, 'short_term')
ok('short_term έχει owner-υποχρεώσεις', st.some(o => o.id.startsWith('enfia-first')))
ok('short_term έχει μητρώο ΑΑΔΕ ×12', st.filter(o => o.id.startsWith('str-registry')).length === 12)
ok('short_term έχει τέλος ×12', st.filter(o => o.id.startsWith('str-climate-fee')).length === 12)
// ΤΑΚΚ: τελευταία ΗΜΕΡΑ του μήνα (ν. 5177/2025 άρθρο 44 παρ. 4)· σε αργία ή
// Σαββατοκύριακο η αμέσως ΕΠΟΜΕΝΗ εργάσιμη (ΚΦΔ ν. 5104/2024 άρθρο 7 παρ. 1),
// ποτέ η προηγούμενη. Οι ακριβείς ημερομηνίες 2026-2027:
{
  const takk = (y: number, m: number) => greekPropertyTaxObligations(y, 'short_term').find(o => o.id === `str-climate-fee-${y}-${m}`)?.date
  const want: [number, number, string][] = [
    [2026, 10, '2026-11-02'], // 31/10 Σάββατο (taxheaven: ΤΑΚΚ Σεπτεμβρίου έως 02/11/2026)
    [2026, 11, '2026-11-30'], // Δευτέρα
    [2026, 12, '2026-12-31'], // Πέμπτη
    [2027, 1, '2027-02-01'],  // 31/01 Κυριακή
    [2027, 2, '2027-03-01'],  // 28/02 Κυριακή
    [2027, 3, '2027-03-31'],  // Τετάρτη
  ]
  for (const [y, m, d] of want) ok(`ΤΑΚΚ ${m}/${y} → ${d}`, takk(y, m) === d)
  // Ποτέ πριν από την τελευταία μέρα του μήνα: η μετάθεση πάει μόνο μπροστά.
  ok('ΤΑΚΚ ποτέ πριν από το τέλος του μήνα', [2026, 2027, 2028].every(y =>
    greekPropertyTaxObligations(y, 'short_term').filter(o => o.kind === 'str-climate-fee').every(o => {
      const m = Number(o.id.split('-').pop())
      const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)
      return o.date >= last && o.date === nextWorkingDay(last)
    })))
}
ok('short_term ταξινομημένα', st.every((o, i) => i === 0 || st[i - 1].date <= o.date))
ok('short_term προθεσμίες εργάσιμες', st.filter(o => o.kind !== 'enfia-issue').every(o => !isNonWorkingDay(o.date)))
// μητρώο ~20ή κάθε μήνα (ή επόμενη εργάσιμη)
ok('μητρώο κοντά στην 20ή', st.filter(o => o.id.startsWith('str-registry')).every(o => +o.date.slice(8, 10) >= 20 && +o.date.slice(8, 10) <= 24))

// ── μοναδικότητα id ──────────────────────────────────────────────────────────
ok('μοναδικά ids (short_term)', new Set(st.map(o => o.id)).size === st.length)

// ── taxObligationToEvent ─────────────────────────────────────────────────────
const ev = taxObligationToEvent(owner[0])
// Το ακίνητο και ο χρήστης ΔΕΝ μπαίνουν εδώ: τη σφραγίδα εμβέλειας τη βάζει το
// στρώμα δεδομένων, μία φορά για κάθε πηγή γεγονότων.
ok('προσχέδιο χωρίς εμβέλεια', !('property_id' in ev) && !('user_id' in ev))
ok('event source tax:*', (ev.source || '').startsWith('tax:'))
ok('event source = taxEventSource(id)', ev.source === taxEventSource(owner[0].id))
// Η κατηγορία ΔΕΝ είναι 'contract': αλλιώς το φίλτρο του ημερολογίου δεν μπορούσε
// ΠΟΤΕ να απομονώσει τις φορολογικές προθεσμίες.
ok('event category = tax', ev.category === TAX_EVENT_CATEGORY)
ok('event category ΟΧΙ contract', (ev.category as string) !== 'contract')
ok('event pending', ev.status === 'pending')
ok('event date = obligation date', ev.event_date === owner[0].date)
ok('event notes περιέχουν το κείμενο της υποχρέωσης', (ev.notes || '').startsWith(owner[0].notes))
ok('event notes = taxObligationNotes', ev.notes === taxObligationNotes(owner[0]))
// Το confidence δεν πετάγεται: ταξιδεύει ως priority (και ως κείμενο στις σημειώσεις).
ok('statutory → priority high', greekPropertyTaxObligations(2026, 'short_term')
  .filter(o => o.confidence === 'statutory')
  .every(o => taxObligationToEvent(o).priority === 'high'))
ok('announced → priority medium', owner
  .filter(o => o.confidence === 'announced')
  .every(o => taxObligationToEvent(o).priority === 'medium'))
ok('notes λένε ποιος το κάνει', owner.every(o => taxObligationNotes(o).includes(WHO_LABEL[o.who])))
ok('notes λένε πόσο σίγουρη είναι η ημερομηνία, με την πλήρη εξήγηση',
   owner.every(o => taxObligationNotes(o).includes(CONFIDENCE_HINT[o.confidence])))

// ── διαφορετικό έτος μετακινεί σωστά ─────────────────────────────────────────
const y2027 = greekPropertyTaxObligations(2027, 'owner')
ok('2027 Ε9 στο 2027', y2027.find(o => o.id.startsWith('e9-'))!.date.startsWith('2027-0'))
ok('2027 ΕΝΦΙΑ τελευταία στο 2028', y2027.find(o => o.id.startsWith('enfia-last'))!.date.startsWith('2028-02'))

// ── ΕΙΔΟΣ ΥΠΟΧΡΕΩΣΗΣ (kind) — η αναλλοίωτη σχέση id ↔ kind ────────────────────
const everything: TaxObligation[] = [
  ...greekPropertyTaxObligations(2026, 'short_term'),
  ...greekPropertyTaxObligations(2027, 'short_term'),
]
ok('κάθε id ξεκινά από το kind', everything.every(o => o.id.startsWith(o.kind + '-')))
ok('kind από το κλειδί γεγονότος', everything.every(o => taxKindOfEventSource(taxEventSource(o.id)) === o.kind))
ok('όλα τα kinds είναι δηλωμένα', everything.every(o => TAX_KINDS.includes(o.kind)))
ok('isTaxEventSource μόνο για tax:', isTaxEventSource('tax:enfia-first-2026') && !isTaxEventSource('obligations:lease_decl') && !isTaxEventSource(null))
ok('kind άγνωστου κλειδιού = null', taxKindOfEventSource('tenant:abc:lease_end') === null && taxKindOfEventSource('tax:κάτι-άλλο-2026') === null)
const meta = taxKindMeta(2026)
ok('meta ανά kind, πλήρες', TAX_KINDS.every(k => !!meta[k] && meta[k].kind === k))
ok('meta: ποιος το κάνει ανεξάρτητο από έτος', TAX_KINDS.every(k => taxKindMeta(2031)[k].who === meta[k].who))
// Χωρίς εκδοθέντα ΕΝΦΙΑ (ENFIA_ISSUED), δύο έτη δίνουν ίδια meta.
ok('meta ανεξάρτητο από έτος όταν κανένα δεν έχει εκδοθεί', TAX_KINDS.every(k => {
  const a = taxKindMeta(2030)[k], b = taxKindMeta(2031)[k]
  // Ο τίτλος του Ε9 λέει το έτος των αλλαγών (27/12/2026): συγκρίνεται χωρίς αυτό.
  return a.who === b.who && a.confidence === b.confidence && a.title.replace(/\d{4}/, '') === b.title.replace(/\d{4}/, '')
}))

// ── ΠΟΙΟΣ ΤΟ ΚΑΝΕΙ — κληρονομείται από τον φάκελο του λογιστή ────────────────
// Ο κανόνας ζει στο lib/accounting/dossier.ts. Εδώ ελέγχεται ΜΟΝΟ ότι δεν
// διαφωνούμε μαζί του: όπου η υποχρέωση δείχνει σε παραστατικό του φακέλου, το
// `who` πρέπει να είναι το ΙΔΙΟ πρόσωπο.
const dossierWho: Record<string, Who> = {}
for (const r of requirementsFor({
  form: 'individual', books: 'none',
  statuses: ['own_use', 'rent_long', 'rent_short', 'vacant'],
  hasRenovation: true, hasLoan: true, ownershipChanged: true,
})) dossierWho[r.id] = r.who
ok('όλα έχουν who', everything.every(o => o.who === 'owner' || o.who === 'app' || o.who === 'accountant'))
ok('who συμφωνεί με τον φάκελο', everything.every(o => !o.dossier || dossierWho[o.dossier] === o.who))
ok('κάθε dossier id υπάρχει στον φάκελο', everything.every(o => !o.dossier || o.dossier in dossierWho))
ok('ΕΝΦΙΑ → ο ιδιοκτήτης', meta['enfia-first'].who === 'owner' && meta['enfia-first'].dossier === 'enfia')
ok('Ε9 → ο λογιστής', meta.e9.who === 'accountant' && meta.e9.dossier === 'e9')
ok('βραχυχρόνια → ο ιδιοκτήτης', meta['str-registry'].who === 'owner' && meta['str-climate-fee'].who === 'owner')

// ── Ο ΚΥΛΙΟΜΕΝΟΣ ΟΡΙΖΟΝΤΑΣ ──────────────────────────────────────────────────
const hz = taxObligationsHorizon('2026-12-20', 'long_term')
ok('ορίζοντας ταξινομημένος', hz.every((o, i) => i === 0 || hz[i - 1].date <= o.date))
ok('ορίζοντας: μοναδικά ids', new Set(hz.map(o => o.id)).size === hz.length)
// Ο χρήστης του Δεκεμβρίου ΠΡΕΠΕΙ να βλέπει την τελευταία δόση του Φεβρουαρίου.
ok('ορίζοντας φτάνει στον Φεβρουάριο 2027', hz.some(o => o.kind === 'enfia-last' && o.date.startsWith('2027-02')))
ok('ορίζοντας φτάνει στη 1η δόση 2027', hz.some(o => o.kind === 'enfia-first' && o.date.startsWith('2027-03')))
ok('ορίζοντας Δεκεμβρίου έχει την 11η δόση του Ιανουαρίου', hz.some(o => o.id === 'enfia-instalment-2026-11' && o.date.startsWith('2027-01')))
ok('ορίζοντας ΔΕΝ φτάνει στο 2028', hz.every(o => o.date < '2027-04-01'))
ok('ορίζοντας ΔΕΝ γυρίζει πριν την 1η Ιανουαρίου', hz.every(o => o.date >= '2026-01-01'))
// Ο χρήστης του Ιανουαρίου: η τελευταία δόση της ΠΕΡΣΙΝΗΣ εκκαθάρισης πέφτει μέσα
// σε αυτόν τον Φεβρουάριο. Πριν εξαφανιζόταν, γιατί ανήκει στο περσινό έτος.
const jan = taxObligationsHorizon('2027-01-08', 'owner')
ok('ο Ιανουάριος βλέπει την τελευταία δόση του Φεβρουαρίου', jan.some(o => o.id === 'enfia-last-2026' && o.date.startsWith('2027-02')))
ok('ορίζοντας Ιανουαρίου ξεκινά από 1/1', jan.every(o => o.date >= '2027-01-01'))
ok('ορίζοντας Ιανουαρίου: μοναδικά ids', new Set(jan.map(o => o.id)).size === jan.length)
ok('ορίζοντας short_term έχει και τις μηνιαίες', taxObligationsHorizon('2026-07-30', 'short_term').some(o => o.kind === 'str-registry'))
ok('ορίζοντας χωρίς έτος = κενός', taxObligationsHorizon('χωρίς-ημερομηνία', 'owner').length === 0)

// ── ΠΡΟΦΙΛ ΑΠΟ ΤΗΝ ΜΙΑ ΚΑΤΑΣΤΑΣΗ ΤΟΥ ΑΚΙΝΗΤΟΥ ───────────────────────────────
ok('short_term από rental_mode', taxProfileOf({ rental_mode: 'short_term' }) === 'short_term')
ok('short_term από status_detail seasonal', taxProfileOf({ status_detail: 'seasonal' }) === 'short_term')
ok('long_term από rented', taxProfileOf({ status_detail: 'rented' }) === 'long_term')
ok('κενό/ιδιοχρησία → owner', taxProfileOf({ status_detail: 'own_use' }) === 'owner' && taxProfileOf(null) === 'owner')

// ── Η ΑΥΤΟΜΑΤΗ ΟΡΙΣΤΙΚΟΠΟΙΗΣΗ — Η ΠΡΟΘΕΣΜΙΑ ΠΟΥ ΕΛΕΙΠΕ ──────────────────────
//
// Το ημερολόγιο ήξερε μόνο την 15η Ιουλίου. Από το 2026 όμως, όσες δηλώσεις
// είναι προσυμπληρωμένες και δεν πειραχτούν, οριστικοποιούνται ΑΥΤΟΜΑΤΑ στις
// 16 Απριλίου — τρεις μήνες νωρίτερα. Η εφαρμογή έλεγε στον ιδιοκτήτη ότι έχει
// χρόνο ως τον Ιούλιο, ενώ η δήλωσή του μπορεί να είχε ήδη κλείσει.
//
// Οι ημερομηνίες ελέγχονται ΡΗΤΑ, γιατί σε φορολογικό εργαλείο μια λάθος
// ημερομηνία είναι χειρότερη από καμία: ο χρήστης θα την εμπιστευτεί.
{
  const y = greekPropertyTaxObligations(2026, 'long_term')
  const auto = y.find(o => o.kind === 'income-autofile')
  const decl = y.find(o => o.kind === 'income-decl')
  ok('η αυτόματη οριστικοποίηση υπάρχει', !!auto)
  ok('ημερομηνία δράσης 15 Απριλίου, όχι 16', auto!.date === '2026-04-15')
  ok('ΠΡΙΝ την καταληκτική του Ιουλίου', auto!.date < decl!.date)
  ok('αφορά και τα τρία προφίλ ιδιοκτήτη',
    (['owner', 'long_term', 'short_term'] as const).every(p => auto!.profiles.includes(p)))
  // Την ενέργεια την κάνει ο ΙΔΙΟΚΤΗΤΗΣ: είναι έλεγχος πριν κλειδώσει κάτι στο
  // όνομά του. Ο λογιστής υποβάλλει· εδώ δεν υποβάλλει κανείς — ελέγχεις.
  ok('ο έλεγχος είναι δουλειά του ιδιοκτήτη', auto!.who === 'owner')
  ok('το κείμενο λέει ΠΟΤΕ γίνεται αυτόματα', /16 Απριλίου/.test(auto!.notes))
  ok('και ότι μετά υπάρχει τροποποιητική χωρίς κυρώσεις',
    /τροποποιητικ/.test(auto!.notes) && /χωρίς κυρώσεις/.test(auto!.notes))
  // ΔΕΝ ΥΠΟΣΧΕΤΑΙ ΟΤΙ ΞΕΡΕΙ ΤΗ ΦΟΡΟΛΟΓΙΚΗ ΕΙΚΟΝΑ ΤΟΥ ΧΡΗΣΤΗ. Η αυτόματη
  // οριστικοποίηση αφορά κυρίως μισθωτούς και συνταξιούχους· ιδιοκτήτης με Ε2
  // συνήθως δεν είναι μέσα. Το «συνήθως» πρέπει να λέγεται, αλλιώς το εργαλείο
  // ή τρομάζει άδικα ή καθησυχάζει άδικα.
  ok('λέει ότι αφορά κυρίως μισθωτούς και συνταξιούχους',
    /μισθωτ/.test(auto!.notes) && /συνταξιούχ/.test(auto!.notes))
  const y2027 = greekPropertyTaxObligations(2027, 'owner').find(o => o.kind === 'income-autofile')
  ok('ακολουθεί το έτος', y2027!.date === '2027-04-15')
}

// ── ΟΙ ΔΟΣΕΙΣ ΤΟΥ ΦΟΡΟΥ ΕΙΣΟΔΗΜΑΤΟΣ ΕΙΝΑΙ ΤΟΥ ΝΟΜΟΥ ΚΑΙ ΖΟΥΝ ΣΕ ΜΙΑ ΣΤΑΘΕΡΑ ─────
// ΚΦΕ άρθρο 67 παρ. 6 (άρθρο 84 ν.5162/2024): οκτώ μηνιαίες δόσεις. Ο
// αριθμός γράφεται εδώ δεύτερη φορά, με τα δικά του λόγια, ώστε λάθος στη
// σταθερά να κοκκινίζει· και η σημείωση πρέπει να τον παίρνει από τη σταθερά.
{
  ok('οκτώ δόσεις φόρου εισοδήματος (άρθρο 67 παρ. 6 ΚΦΕ)', INCOME_TAX_INSTALMENTS === 8)
  const decl = greekPropertyTaxObligations(2026, 'owner').find(o => o.kind === 'income-decl')!
  ok('η σημείωση της δήλωσης λέει το πλήθος της σταθεράς',
    decl.notes.includes(`σε έως ${INCOME_TAX_INSTALMENTS} δόσεις.`))
}

// ── ΟΙ ΔΟΣΕΙΣ ΤΟΥ ΦΟΡΟΥ ΕΙΣΟΔΗΜΑΤΟΣ ΣΤΟ ΗΜΕΡΟΛΟΓΙΟ (12.11.2026) ─────────────
// Ως τώρα δεν έβγαινε καμία. ΚΦΕ άρθρο 67 παρ. 6: η 1η ως την τελευταία
// εργάσιμη του Ιουλίου και οι επτά επόμενες ως την τελευταία εργάσιμη κάθε
// επόμενου μήνα.
{
  const inc = (y: number, p: 'owner' | 'long_term' | 'short_term' = 'long_term') =>
    greekPropertyTaxObligations(y, p).filter(o => o.kind === 'income-instalment')
  const i26 = inc(2026)
  ok('δήλωση 2026: οκτώ δόσεις', i26.length === INCOME_TAX_INSTALMENTS)
  ok('κλειδιά income-instalment-2026-1 ως -8', i26.map(o => o.id).join(',') === Array.from({ length: INCOME_TAX_INSTALMENTS }, (_, i) => `income-instalment-2026-${i + 1}`).join(','))
  // Οι ακριβείς ημερομηνίες της δήλωσης 2026 (φορολογικό έτος 2025).
  const want = ['2026-07-31', '2026-08-31', '2026-09-30', '2026-10-30', '2026-11-30', '2026-12-31', '2027-01-29', '2027-02-26']
  want.forEach((d, i) => ok(`δήλωση 2026: ${i + 1}η δόση ${d}`, i26[i]?.date === d))
  // Και της δήλωσης 2027: Ιούλιος 2027 ως Φεβρουάριος 2028.
  const want27 = ['2027-07-30', '2027-08-31', '2027-09-30', '2027-10-29', '2027-11-30', '2027-12-31', '2028-01-31', '2028-02-29']
  want27.forEach((d, i) => ok(`δήλωση 2027: ${i + 1}η δόση ${d}`, inc(2027)[i]?.date === d))
  ok('κάθε δόση = τελευταία εργάσιμη του μήνα της', [2026, 2027, 2028].every(y => inc(y).every((o, i) => {
    const t = 6 + i
    return o.date === lastWorkingDayOfMonth(y + Math.floor(t / 12), t % 12) && !isNonWorkingDay(o.date)
  })))
  ok('τίτλοι, η 8η «και τελευταία»', i26.every((o, i) => o.title === (i === 7 ? 'Φόρος εισοδήματος, 8η και τελευταία δόση' : `Φόρος εισοδήματος, ${i + 1}η δόση`)))
  ok('του νόμου, με την πηγή', i26.every(o => o.confidence === 'statutory' && o.notes.includes('άρθρο 67 παρ. 6')))
  ok('η σημείωση παίρνει το πλήθος από τη σταθερά', i26.every(o => o.notes.includes(`σε ${INCOME_TAX_INSTALMENTS} ισόποσες`)))
  ok('ο ιδιοκτήτης πληρώνει', i26.every(o => o.who === 'owner'))
  // Μόνο σε νοικιασμένο ακίνητο: η ιδιοκατοίκηση δεν παίρνει οκτώ υπενθυμίσεις.
  ok('ιδιοκατοίκηση: καμία δόση', inc(2026, 'owner').length === 0)
  ok('βραχυχρόνια: οκτώ δόσεις', inc(2026, 'short_term').length === INCOME_TAX_INSTALMENTS)
  // Κανένα ποσό γραμμένο στο χέρι: η εφαρμογή δεν ξέρει το ποσό της δόσης.
  ok('καμία δόση με ποσό στη σημείωση', i26.every(o => !/\d\s*€|€\s*\d/.test(taxObligationNotes(o))))
  ok('το γεγονός γράφεται χωρίς ποσό', i26.every(o => taxObligationToEvent(o).amount === null))
  // Το κλειδί γυρίζει στο είδος, στο έτος της δήλωσης και στη δόση.
  ok('kind από κλειδί', taxKindOfEventSource('tax:income-instalment-2026-8') === 'income-instalment')
  ok('η 8η δόση της δήλωσης 2026 από το κλειδί της', taxObligationOfEventSource('tax:income-instalment-2026-8')?.date === '2027-02-26')
  ok('meta του είδους', taxKindMeta(2027)['income-instalment']?.who === 'owner')
  // Ο προορισμός: η δήλωση εισοδήματος στο myAADE, όχι το γενικό ημερολόγιο.
  ok('ο προορισμός είναι η δήλωση εισοδήματος', destinationForKind('income-instalment') === 'income' && i26.every(o => o.official_url === AADE_DESTINATIONS.income.url))
  // Ο ορίζοντας της 12.11.2026 δείχνει τις 5η ως 8η που απομένουν.
  const left = taxObligationsHorizon('2026-11-12', 'long_term').filter(o => o.kind === 'income-instalment' && o.date >= '2026-11-12')
  // Εκκαθαριστικό χωρίς φόρο για το φορολογικό έτος 2025: η δήλωση 2026 δεν έχει δόσεις.
  ok('incomeTaxNil 2025: καμία δόση της δήλωσης 2026', greekPropertyTaxObligations(2026, 'long_term', { incomeTaxNil: [2025] }).every(o => o.kind !== 'income-instalment'))
  ok('incomeTaxNil 2025: η δήλωση 2027 έχει τις οκτώ', greekPropertyTaxObligations(2027, 'long_term', { incomeTaxNil: [2025] }).filter(o => o.kind === 'income-instalment').length === INCOME_TAX_INSTALMENTS)
  ok('12.11.2026: απομένουν οι 5η ως 8η', left.map(o => `${o.id}@${o.date}`).join(',') ===
    'income-instalment-2026-5@2026-11-30,income-instalment-2026-6@2026-12-31,income-instalment-2026-7@2027-01-29,income-instalment-2026-8@2027-02-26')
}

// ── report ───────────────────────────────────────────────────────────────────
console.log(`\ngreekTaxCalendar.ts — ${passed} passed, ${failed} failed (σύνολο ${passed + failed})`)
if (failed) { console.log('FAILED:\n' + fails.map((f) => '  ✗ ' + f).join('\n')); process.exit(1) }
console.log('όλα πέρασαν')

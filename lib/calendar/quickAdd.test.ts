// Αυστηρά τεστ για την ανάλυση ελληνικού quick-add (quickAdd.ts).
// Τρέξε: npx tsx lib/calendar/quickAdd.test.ts
import { parseQuickAdd, quickAddFields, quickAddTitle, type QuickAddResult } from './quickAdd'

let passed = 0, failed = 0
const fails: string[] = []
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; if (fails.length < 80) fails.push(name) } }

// Σταθερό «τώρα»: Παρασκευή 2026-07-10 (UTC μεσάνυχτα).
const NOW = new Date(Date.UTC(2026, 6, 10))

const p = (s: string): QuickAddResult => parseQuickAdd(s, NOW)

// ── Σχετικές λέξεις ημερομηνίας ──────────────────────────────────────────────
ok('σήμερα', p('Κάτι σήμερα').date === '2026-07-10')
ok('αύριο', p('Πληρωμή ΔΕΗ αύριο').date === '2026-07-11')
ok('αυριο χωρίς τόνο', p('Πληρωμή ΔΕΗ αυριο').date === '2026-07-11')
ok('μεθαύριο', p('Ραντεβού μεθαύριο').date === '2026-07-12')
ok('μεθαυριο χωρίς τόνο', p('Ραντεβού μεθαυριο').date === '2026-07-12')

// ── Ημέρες εβδομάδας: επόμενη εμφάνιση αυστηρά μετά το σήμερα ─────────────────
ok('Παρασκευή → επόμενη (όχι σήμερα)', p('Service λέβητα Παρασκευή').date === '2026-07-17')
ok('την Τρίτη', p('Καθαρισμός κλιματιστικών την Τρίτη').date === '2026-07-14')
ok('Δευτέρα', p('Meeting Δευτέρα').date === '2026-07-13')
ok('Κυριακή', p('Εκδρομή Κυριακή').date === '2026-07-12')
ok('σύντομο Τρι', p('Ραντεβού Τρι').date === '2026-07-14')
ok('σύντομο Παρ', p('X Παρ').date === '2026-07-17')

// ── Αριθμητικές ημερομηνίες ──────────────────────────────────────────────────
ok('1/8 φέτος (από σήμερα)', p('Είσπραξη ενοικίου 1/8').date === '2026-08-01')
ok('25/3 → του χρόνου (πέρασε)', p('Ραντεβού μάστορα 25/3').date === '2027-03-25')
ok('25/3/2027 ρητό έτος', p('Ραντεβού 25/3/2027').date === '2027-03-25')
ok('10-07 με παύλα', p('Κάτι 10-07').date === '2026-07-10')
ok('DD/MM/YYYY 10/07/2026', p('Κάτι 10/07/2026').date === '2026-07-10')
ok('άκυρη 31/2 → null', p('Κάτι 31/2').date === null)

// ── Ελληνικά ονόματα μηνών ───────────────────────────────────────────────────
ok('25 Μαρτίου (γενική)', p('Γιορτή 25 Μαρτίου').date === '2027-03-25')
ok('25 Μαρτιου χωρίς τόνο', p('Γιορτή 25 Μαρτιου').date === '2027-03-25')
ok('15 Αυγούστου φέτος', p('Δεκαπενταύγουστος 15 Αυγούστου').date === '2026-08-15')
ok('1 Ιανουαρίου → του χρόνου', p('Πρωτοχρονιά 1 Ιανουαρίου').date === '2027-01-01')
ok('12 Ιούλιος (ονομαστική)', p('Κάτι 12 Ιούλιος').date === '2026-07-12')

// ── Ώρες ─────────────────────────────────────────────────────────────────────
ok('17:30', p('Συνάντηση 17:30').time === '17:30')
ok('9:5 → 09:05', p('Κάτι 9:5').time === '09:05')
ok('10πμ', p('Service 10πμ').time === '10:00')
ok('10 πμ (δύο tokens)', p('Service 10 πμ').time === '10:00')
ok('10 π.μ. με τελείες', p('Service 10 π.μ.').time === '10:00')
ok('6μμ → 18:00', p('Ραντεβού 6μμ').time === '18:00')
ok('6 μ.μ. → 18:00', p('Ραντεβού 6 μ.μ.').time === '18:00')
ok('10:30πμ', p('Κάτι 10:30πμ').time === '10:30')
ok('12μμ → 12:00', p('Μεσημέρι 12μμ').time === '12:00')
ok('12πμ → 00:00', p('Μεσάνυχτα 12πμ').time === '00:00')
ok('10η ώρα', p('Ραντεβού 10η ώρα').time === '10:00')

// ── Ευρετική «στις N» ────────────────────────────────────────────────────────
ok('στις 6 → 18:00', p('Ραντεβού μάστορα 25/3 στις 6').time === '18:00')
ok('στις 7 → 19:00', p('Κάτι στις 7').time === '19:00')
ok('στις 9 → 09:00 (πρωί)', p('Κάτι στις 9').time === '09:00')
ok('στις 18 → 18:00', p('Κάτι στις 18').time === '18:00')
ok('στις 17:30 → HH:MM', p('Κάτι στις 17:30').time === '17:30')

// ── Άκυρη ώρα → null ─────────────────────────────────────────────────────────
ok('25:99 → time null', p('Ραντεβού 25:99').time === null)
ok('99πμ → time null', p('Κάτι 99πμ').time === null)

// ── Εξαγωγή & καθάρισμα τίτλου ────────────────────────────────────────────────
ok('τίτλος: Service λέβητα', p('Service λέβητα Παρασκευή 10πμ').title === 'Service λέβητα')
ok('τίτλος: Πληρωμή ΔΕΗ', p('Πληρωμή ΔΕΗ αύριο').title === 'Πληρωμή ΔΕΗ')
ok('τίτλος: Ραντεβού μάστορα', p('Ραντεβού μάστορα 25/3 στις 6').title === 'Ραντεβού μάστορα')
ok('τίτλος: Είσπραξη ενοικίου', p('Είσπραξη ενοικίου 1/8').title === 'Είσπραξη ενοικίου')
ok('τίτλος κρατά μεσαίο «με»', p('Συνάντηση με λογιστή μεθαύριο 17:30').title === 'Συνάντηση με λογιστή')
ok('τίτλος κόβει «την» που κρέμεται', p('Καθαρισμός κλιματιστικών την Τρίτη').title === 'Καθαρισμός κλιματιστικών')
ok('τίτλος collapse κενών', p('Service   λέβητα   Παρασκευή').title === 'Service λέβητα')

// ── Πλήρες αποτέλεσμα σε αντιπροσωπευτικά παραδείγματα ────────────────────────
{
  const r = p('Συνάντηση με λογιστή μεθαύριο 17:30')
  ok('σύνθετο: date', r.date === '2026-07-12')
  ok('σύνθετο: time', r.time === '17:30')
  ok('σύνθετο: title', r.title === 'Συνάντηση με λογιστή')
}
{
  const r = p('Service λέβητα Παρασκευή 10πμ')
  ok('service: date+time+title', r.date === '2026-07-17' && r.time === '10:00' && r.title === 'Service λέβητα')
}

// ── Μερική/άδεια είσοδος: ποτέ σφάλμα, ποτέ κενός τίτλος ──────────────────────
{
  const r = p('Καθαρισμός κλιματιστικών')
  ok('μόνο τίτλος: title', r.title === 'Καθαρισμός κλιματιστικών')
  ok('μόνο τίτλος: date null', r.date === null)
  ok('μόνο τίτλος: time null', r.time === null)
}
{
  const r = p('1/8')
  ok('μόνο ημερομηνία: date', r.date === '2026-08-01')
  ok('μόνο ημερομηνία: title μη κενός', r.title.length > 0)
}
ok('κενό → fallback Γεγονός', p('').title === 'Γεγονός')
ok('κενό → date null', p('').date === null)
ok('μόνο κενά → Γεγονός', p('   ').title === 'Γεγονός')
ok('ποτέ κενός τίτλος (μόνο σύνδεσμος)', p('με').title.length > 0)

// ανθεκτικότητα σε null είσοδο (δεν πρέπει να πετάξει)
ok('null input δεν πετάει', (() => { try { const r = parseQuickAdd(null as never, NOW); return r.title === 'Γεγονός' } catch { return false } })())

// ── 02.10.2026: το «σήμερα» είναι η μέρα της Αθήνας, όχι του UTC ──────────────
// Στις 01:30 ώρα Ελλάδας της 3.10.2026 το UTC είναι ακόμη 2.10 (22:30).
{
  const night = new Date(Date.UTC(2026, 9, 2, 22, 30))
  ok('01:30 Αθήνα: σήμερα = 3.10', parseQuickAdd('Κάτι σήμερα', night).date === '2026-10-03')
  ok('01:30 Αθήνα: αύριο = 4.10', parseQuickAdd('Κάτι αύριο', night).date === '2026-10-04')
  ok('01:30 Αθήνα: Σάββατο = 10.10 (σήμερα είναι Σάββατο)', parseQuickAdd('Κάτι Σάββατο', night).date === '2026-10-10')
  // Χειμώνας (UTC+2): στις 01:30 της 15.1.2027 το UTC είναι 14.1, 23:30.
  ok('χειμώνας 01:30 Αθήνα: σήμερα = 15.1', parseQuickAdd('Κάτι σήμερα', new Date(Date.UTC(2027, 0, 14, 23, 30))).date === '2027-01-15')
}

// ── Φάση 9: βασικές αγγλικές φράσεις, μόνο με `lang: 'en'` ───────────────────
// Η ελληνική ανάλυση δεν αλλάζει: οι αγγλικές λέξεις δεν αναγνωρίζονται χωρίς τη γλώσσα.
{
  const e = (s: string): QuickAddResult => parseQuickAdd(s, NOW, 'en')
  ok('en: tomorrow', e('Pay electricity tomorrow').date === '2026-07-11' && e('Pay electricity tomorrow').title === 'Pay electricity')
  ok('en: today', e('Call plumber today').date === '2026-07-10')
  ok('en: day after tomorrow', e('Meet accountant day after tomorrow').date === '2026-07-12' && e('Meet accountant day after tomorrow').title === 'Meet accountant')
  ok('en: Friday → next Friday', e('Boiler service Friday 10am').date === '2026-07-17' && e('Boiler service Friday 10am').time === '10:00')
  ok('en: on Tuesday', e('Clean AC on Tuesday').date === '2026-07-14' && e('Clean AC on Tuesday').title === 'Clean AC')
  ok('en: short mon', e('Inspection mon').date === '2026-07-13')
  ok('en: 25 March', e('Repairs 25 March').date === '2027-03-25')
  ok('en: March 25', e('Repairs March 25').date === '2027-03-25')
  ok('en: 1 aug', e('Rent 1 aug').date === '2026-08-01')
  ok('en: 6pm', e('Viewing tomorrow 6pm').time === '18:00')
  ok('en: 6 p.m.', e('Viewing tomorrow 6 p.m.').time === '18:00')
  ok('en: 12am', e('X 12am').time === '00:00')
  ok('en: at 6 → 18:00', e('Plumber tomorrow at 6').time === '18:00' && e('Plumber tomorrow at 6').title === 'Plumber')
  ok('en: 17:30', e('Meeting 25/3 17:30').time === '17:30' && e('Meeting 25/3 17:30').date === '2027-03-25')
  ok('en: κενό → Event', e('').title === 'Event')
  // Τα ελληνικά δεν αλλάζουν, με ή χωρίς παράμετρο.
  ok('el: «tomorrow» δεν είναι ημερομηνία', p('Pay tomorrow').date === null && p('Pay tomorrow').title === 'Pay tomorrow')
  ok('el: «Friday» δεν είναι ημερομηνία', p('Service Friday').date === null)
  ok('el: ίδιο με ρητό el', JSON.stringify(parseQuickAdd('Ραντεβού μάστορα 25/3 στις 6', NOW, 'el')) === JSON.stringify(p('Ραντεβού μάστορα 25/3 στις 6')))
  ok('el: κενό → Γεγονός', p('').title === 'Γεγονός')
}

// ── Η ΗΜΕΡΟΜΗΝΙΑ ΤΟΥ ΤΙΤΛΟΥ ΜΠΑΙΝΕΙ ΜΟΝΗ ΤΗΣ ΣΤΗ ΦΟΡΜΑ ─────────────────────────
{
  const t = 'Ραντεβού με λογιστή, Παρασκευή 11:30'
  const base = { baseDate: '2026-07-10', baseTime: '', dateByHand: false, timeByHand: false }
  const cur = { event_date: '2026-07-10', event_time: '' }
  const f = quickAddFields(t, cur, base, NOW)
  ok('χωρίς πάτημα: Παρασκευή 11:30', f.event_date === p(t).date && f.event_date !== base.baseDate && f.event_time === '11:30')
  ok('ο τίτλος μένει καθαρός, χωρίς κόμμα στο τέλος', quickAddTitle({ title: t, ...f }, NOW) === 'Ραντεβού με λογιστή')
  ok('σβήνεται η ημέρα από τον τίτλο: γυρίζει η αρχική', quickAddFields('Ραντεβού', f, base, NOW).event_date === base.baseDate)
  const hand = quickAddFields(t, { event_date: '2026-08-20', event_time: '' }, { ...base, dateByHand: true }, NOW)
  ok('η ημερομηνία με το χέρι δεν αλλάζει', hand.event_date === '2026-08-20' && hand.event_time === '11:30')
  ok('τότε ο τίτλος μένει όπως γράφτηκε', quickAddTitle({ title: t, ...hand }, NOW) === t)
  ok('απλός τίτλος δεν αλλάζει', quickAddTitle({ title: 'Συντήρηση λέβητα,', ...cur }, NOW) === 'Συντήρηση λέβητα,')
}

// ── report ───────────────────────────────────────────────────────────────────
console.log(`\nquickAdd.ts — ${passed} passed, ${failed} failed (σύνολο ${passed + failed})`)
if (failed) { console.log('FAILED:\n' + fails.map((f) => '  ✗ ' + f).join('\n')); process.exit(1) }
console.log('όλα πέρασαν')

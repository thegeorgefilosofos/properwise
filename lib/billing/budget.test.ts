// Τεστ για τον πυρήνα προϋπολογισμού (lib/billing/budget.ts)
import { forecastMonthEnd, categoryStatus, annualSummary, periodTrend, sumByMonth, detectRecurring, fixedCostsOf, percentShares, expectedMonths } from './budget'
import { contractOverview, totalMonthly } from '../contracts/overview'
import type { LedgerEntry } from '../expenses/ledger'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

// ── forecastMonthEnd ─────────────────────────────────────────────────────────
{
  // Σταθερά 200 (πλήρη), μεταβλητά 50 στις 10/30 ημέρες → 50/10×30 = 150· σύνολο 350.
  ok('προβολή μόνο του μεταβλητού', forecastMonthEnd(200, 50, 10, 30) === 350)
  // Χωρίς μεταβλητά → μόνο τα σταθερά.
  ok('σταθερά ως έχουν', forecastMonthEnd(200, 0, 10, 30) === 200)
  // Ποτέ κάτω από ό,τι ξοδεύτηκε (τέλος μήνα, μεταβλητό δεν ανεβαίνει).
  ok('όχι κάτω από το ήδη ξοδεμένο', forecastMonthEnd(100, 80, 30, 30) === 180)
  ok('ημέρα 0 → άθροισμα', forecastMonthEnd(100, 40, 0, 30) === 140)
  ok('αρνητικά κόβονται στο μηδέν', forecastMonthEnd(-5, -5, 10, 30) === 0)
  // Τα λεπτά μένουν: 70,08€ ξοδεμένα δεν γίνονται ποτέ πρόβλεψη 70,00€.
  ok('κρατά τα λεπτά', forecastMonthEnd(70.08, 0, 23, 30) === 70.08)
  ok('όχι κάτω από το ξοδεμένο με λεπτά', forecastMonthEnd(0, 70.08, 30, 30) >= 70.08)
}

// ── categoryStatus ───────────────────────────────────────────────────────────
{
  ok('ήδη υπέρβαση', categoryStatus(100, 120, 120) === 'over')
  ok('προβλεπόμενη υπέρβαση', categoryStatus(100, 60, 130) === 'projected_over')
  ok('κοντά στο όριο (>80%)', categoryStatus(100, 85, 90) === 'warn')
  ok('εντάξει', categoryStatus(100, 40, 70) === 'ok')
  ok('μηδενικός στόχος → εντάξει (όχι διαίρεση με 0)', categoryStatus(0, 0, 0) === 'ok')
  ok('υπέρβαση προηγείται της προβλεπόμενης', categoryStatus(100, 120, 200) === 'over')
}

// ── annualSummary ────────────────────────────────────────────────────────────
{
  const a = annualSummary(400, 2600, 6) // στόχος 400/μήνα, 6 μήνες, YTD 2600
  ok('ετήσιος στόχος = 4800', a.annualBudget === 4800)
  ok('YTD στόχος = 2400', a.ytdBudget === 2400)
  ok('απόκλιση = +200', a.variance === 200)
  ok('προβολή έτους = 5200', a.projectedYearEnd === 5200) // 2600/6×12
  ok('εκτός στόχου (5200 > 4800)', a.onTrack === false)

  const b = annualSummary(500, 2000, 5) // 2000/5×12 = 4800 ≤ 6000
  ok('εντός στόχου', b.onTrack === true && b.projectedYearEnd === 4800)
  const c = annualSummary(300, 0, 0)
  ok('μηδέν μήνες → προβολή 0', c.projectedYearEnd === 0 && c.ytdBudget === 0)
}

// ── periodTrend ──────────────────────────────────────────────────────────────
{
  const t = periodTrend(120, [100, 100, 100])
  ok('μέσος όρος προηγούμενων = 100', t.avgPrior === 100)
  ok('delta = +20', t.delta === 20)
  ok('deltaPct = +20%', t.deltaPct === 20)
  ok('κατεύθυνση up', t.direction === 'up')

  const d = periodTrend(80, [100, 100])
  ok('κατεύθυνση down', d.direction === 'down' && d.deltaPct === -20)

  const f = periodTrend(101, [100, 100])
  ok('σταθερό (<3%)', f.direction === 'flat')

  const e = periodTrend(100, [0, 0])   // όλα κενά
  ok('χωρίς ιστορικό → flat, 0%', e.avgPrior === 0 && e.deltaPct === 0 && e.direction === 'flat')
  const g = periodTrend(150, [200, 0, 100]) // αγνοεί το 0
  ok('αγνοεί μηδενικούς μήνες', g.avgPrior === 150)
}

// ── sumByMonth ───────────────────────────────────────────────────────────────
{
  const s = sumByMonth([
    { ym: '2026-01', amount: 100 }, { ym: '2026-01', amount: 50 },
    { ym: '2026-02', amount: 200 },
  ])
  ok('άθροισμα ανά μήνα', s['2026-01'] === 150 && s['2026-02'] === 200)
  ok('κενό → κενό', Object.keys(sumByMonth([])).length === 0)
}

// ── detectRecurring ──────────────────────────────────────────────────────────
{
  // Μηνιαία συνδρομή Netflix (διαφορετικά reference numbers, ίδιο ποσό).
  const netflix = detectRecurring([
    { date: '2026-01-05', amount: 12.99, description: 'NETFLIX.COM 8842', category: 'streaming' },
    { date: '2026-02-05', amount: 12.99, description: 'NETFLIX.COM 9931', category: 'streaming' },
    { date: '2026-03-05', amount: 12.99, description: 'NETFLIX.COM 1120', category: 'streaming' },
  ])
  ok('εντοπίζει μηνιαία συνδρομή', netflix.length === 1)
  ok('συχνότητα μηνιαία', netflix[0]?.cadence === 'monthly')
  ok('τυπικό ποσό 12,99', netflix[0]?.avgAmount === 12.99)
  ok('ετήσιο κόστος ~156', netflix[0]?.annualCost === Math.round(12.99 * 12))
  ok('υψηλή εμπιστοσύνη (3 τακτικοί μήνες)', netflix[0]?.confidence === 'high')
  ok('επόμενη αναμενόμενη = Απρίλιος', netflix[0]?.nextExpected === '2026-04-05')
  ok('κρατά κατηγορία', netflix[0]?.category === 'streaming')

  // Ετήσιο (ασφάλεια) — μία φορά τον χρόνο, per=12.
  const yearly = detectRecurring([
    { date: '2024-06-10', amount: 240, description: 'INTERAMERICAN ΑΣΦΑΛΙΣΤΗΡΙΟ' },
    { date: '2025-06-12', amount: 260, description: 'INTERAMERICAN ΑΣΦΑΛΙΣΤΗΡΙΟ' },
  ])
  ok('εντοπίζει ετήσια χρέωση', yearly[0]?.cadence === 'yearly')
  ok('μηνιαίο ισοδύναμο ~21 (250/12)', yearly[0]?.monthlyEquivalent === Math.round((250 / 12) * 100) / 100)

  // Μία μόνο εμφάνιση → ΔΕΝ είναι επαναλαμβανόμενη.
  const once = detectRecurring([{ date: '2026-01-05', amount: 40, description: 'IKEA ΑΓΟΡΑ' }])
  ok('μία εμφάνιση αγνοείται', once.length === 0)

  // Άσχετες χρεώσεις (διαφορετικοί έμποροι) δεν ομαδοποιούνται.
  const mixed = detectRecurring([
    { date: '2026-01-05', amount: 12.99, description: 'NETFLIX' },
    { date: '2026-02-05', amount: 12.99, description: 'NETFLIX' },
    { date: '2026-01-20', amount: 9.99, description: 'SPOTIFY AB' },
    { date: '2026-02-20', amount: 9.99, description: 'SPOTIFY AB' },
  ])
  ok('ξεχωρίζει δύο συνδρομές', mixed.length === 2)
  ok('ταξινόμηση κατά ετήσιο κόστος φθίνουσα', mixed[0].annualCost >= mixed[1].annualCost)

  // Μεταβλητό ποσό (ΔΕΗ) αλλά σταθερή μηνιαία συχνότητα → ακόμη επαναλαμβανόμενο.
  const deh = detectRecurring([
    { date: '2026-01-15', amount: 78, description: 'ΔΕΗ ΛΟΓΑΡΙΑΣΜΟΣ ΙΑΝ' },
    { date: '2026-02-15', amount: 92, description: 'ΔΕΗ ΛΟΓΑΡΙΑΣΜΟΣ ΦΕΒ' },
    { date: '2026-03-15', amount: 61, description: 'ΔΕΗ ΛΟΓΑΡΙΑΣΜΟΣ ΜΑΡ' },
  ])
  ok('ΔΕΗ ομαδοποιείται παρά το μεταβλητό ποσό', deh.length === 1 && deh[0].cadence === 'monthly')
  ok('μέσο ποσό ΔΕΗ = 77', deh[0]?.avgAmount === 77)

  ok('κενή είσοδος → κενό', detectRecurring([]).length === 0)

  // Regression: πλήρη/γενική ονόματα μηνών στην περιγραφή ΔΕΝ πρέπει να σπάνε την ομαδοποίηση.
  const withMonths = detectRecurring([
    { date: '2026-01-05', amount: 12.99, description: 'NETFLIX ΣΥΝΔΡΟΜΗ ΙΑΝΟΥΑΡΙΟΥ' },
    { date: '2026-02-05', amount: 12.99, description: 'NETFLIX ΣΥΝΔΡΟΜΗ ΦΕΒΡΟΥΑΡΙΟΥ' },
    { date: '2026-03-05', amount: 12.99, description: 'NETFLIX ΣΥΝΔΡΟΜΗ ΜΑΡΤΙΟΥ' },
  ])
  ok('ονόματα μηνών δεν σπάνε την ομάδα', withMonths.length === 1 && withMonths[0].cadence === 'monthly')
  // Regression: description drift (MEMBERSHIP) δεν διχοτομεί τον έμπορο.
  const drift = detectRecurring([
    { date: '2026-01-10', amount: 9.99, description: 'SPOTIFY' },
    { date: '2026-02-10', amount: 9.99, description: 'SPOTIFY MEMBERSHIP' },
    { date: '2026-03-10', amount: 9.99, description: 'SPOTIFY' },
  ])
  ok('drift περιγραφής δεν διχοτομεί', drift.length === 1)

  // Regression: χρέωση της 31ης → επόμενη αναμενόμενη ΔΕΝ πηδάει μήνα (σφιγμένο στο τέλος μήνα).
  const eom = detectRecurring([
    { date: '2025-12-31', amount: 20, description: 'GYM ΣΥΝΔΡΟΜΗ' },
    { date: '2026-01-31', amount: 20, description: 'GYM ΣΥΝΔΡΟΜΗ' },
  ])
  ok('τέλος μήνα δεν πηδάει (Φεβ, όχι Μαρ)', eom[0]?.nextExpected === '2026-02-28')
}

// ── fixedCostsOf: ένα νούμερο για Προϋπολογισμό και Συμβόλαια ──────────────
{
  const e = (date: string, title: string, amount: number, category: string, vendor: string | null = null): LedgerEntry =>
    ({ key: `${title}${date}`, billId: null, expenseId: null, date, due: null, title, amount, paid: true, category, group: null, recurring: false, vendor })
  const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']
  const entries: LedgerEntry[] = [
    ...months.map(m => e(`${m}-05`, 'ΔΕΗ', 60, 'Ρεύμα', 'ΔΕΗ')),
    ...months.map(m => e(`${m}-12`, 'Χωρίς περιγραφή', 12.3, 'Λοιπά', 'Κηπουρός Νίκος')),
    ...months.map(m => e(`${m}-20`, 'Χωρίς περιγραφή', 7, 'Λοιπά', null)),
  ]
  const today = new Date(2026, 10, 25)
  const f = fixedCostsOf(entries, today)
  const cards = contractOverview(entries, today)
  ok('ένα νούμερο: ίδιο με τα Συμβόλαια', f.perMonth === totalMonthly(cards))
  ok('ένα νούμερο: μόνο ό,τι έχει συμβόλαιο (ρεύμα 60)', f.perMonth === 60)
  ok('οι κάρτες είναι ίδιες με τα Συμβόλαια', f.cards.length === cards.length && f.cards.every((c, i) => c.monthly === cards[i].monthly))
  ok('χωρίς συμβόλαιο: εντοπίζονται οι δύο', f.uncontracted.length === 2)
  const names = f.uncontracted.map(u => u.label)
  ok('χωρίς περιγραφή: ο πάροχος', names.includes('Κηπουρός Νίκος'))
  ok('χωρίς περιγραφή και πάροχο: ποτέ «Χωρίς περιγραφή»', !names.includes('Χωρίς περιγραφή') && names.every(n => n.trim().length > 0))
  ok('χωρίς συμβόλαιο: μηνιαίο ποσό', f.uncontracted.find(u => u.label === 'Κηπουρός Νίκος')?.monthly === 12.3)
}

// ── percentShares: ακέραια ποσοστά που αθροίζουν 100 ───────────────────────
{
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
  const a = percentShares([1, 1, 1])
  ok('τρία ίσα: 100 στο σύνολο', sum(a) === 100)
  ok('τρία ίσα: 34/33/33', a.join() === '34,33,33')
  ok('μεγαλύτερο υπόλοιπο παίρνει τη μονάδα', percentShares([10, 20, 70.5]).join() === '10,20,70')
  ok('απλό: 50/50', percentShares([5, 5]).join() === '50,50')
  ok('μηδέν σύνολο: όλα μηδέν', percentShares([0, 0]).join() === '0,0')
  const b = percentShares([12.95, 0.4, 0.3, 300])
  ok('μικρά κομμάτια: άθροισμα 100', sum(b) === 100)
  ok('κενό: κενό', percentShares([]).length === 0)
}

// ── expectedMonths: το αναμενόμενο ανά μήνα, ίδιο για ράβδους και σύνολο ─────
{
  const cards = [{ kind: 'electricity', monthly: 60 }, { kind: 'water', monthly: 20 }, { kind: 'gas', monthly: null }]
  const entries = [
    { date: '2026-10-05', amount: 70, kind: 'electricity' },   // παρελθόν
    { date: '2026-10-09', amount: 30, kind: null },            // παρελθόν, εκτός συμβολαίου
    { date: '2026-11-05', amount: 45, kind: 'electricity' },   // τρέχων: 45 από 60
    { date: '2026-11-07', amount: 12.95, kind: null },         // τρέχων, εκτός συμβολαίου
    { date: '2026-12-10', amount: 90, kind: 'electricity' },   // μέλλον, ανεξόφλητο πάνω από το μηνιαίο
    { date: '2026-12-20', amount: 40, kind: null },            // μέλλον, ανεξόφλητο εκτός συμβολαίου
  ]
  const m = expectedMonths({ year: 2026, todayYm: '2026-11', cards, entries })
  const by = (ym: string) => m.find(x => x.ym === ym)!
  ok('12 μήνες', m.length === 12)
  ok('παρελθόν: ό,τι καταχωρήθηκε (70 + 30)', by('2026-10').expected === 100 && by('2026-10').actual === 100)
  ok('παρελθόν χωρίς κινήσεις: μηδέν', by('2026-03').expected === 0)
  // τρέχων: 57,95 καταχωρημένα + ρεύμα 15 που μένει + νερό 20 = 92,95
  ok('τρέχων: καταχωρημένα συν ό,τι μένει από κάθε συμβόλαιο', by('2026-11').actual === 57.95 && by('2026-11').expected === 92.95)
  // Δεκέμβριος: max(60, 90) + max(20, 0) + 40 = 150
  ok('μέλλον: max(συμβόλαιο, καταχωρημένο) ανά συμβόλαιο συν τα εκτός συμβολαίου', by('2026-12').expected === 150)
  ok('μέλλον: μελλοντικός', by('2026-12').future && !by('2026-11').future)
  const total = m.reduce((s, x) => s + x.expected, 0)
  ok('το σύνολο είναι το άθροισμα των ράβδων (100 + 92,95 + 150)', Math.round(total * 100) === 34295)
  const closed = expectedMonths({ year: 2025, todayYm: '2026-11', cards, entries: [{ date: '2025-05-01', amount: 10, kind: 'electricity' }] })
  ok('κλειστή χρονιά: μόνο τα καταχωρημένα', closed.reduce((s, x) => s + x.expected, 0) === 10 && closed.every(x => !x.future))
  const ahead = expectedMonths({ year: 2027, todayYm: '2026-11', cards, entries: [] })
  ok('επόμενη χρονιά: κάθε μήνας τα συμβόλαια (80)', ahead.every(x => x.expected === 80 && x.future))
}

console.log(`\nbudget.test: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)

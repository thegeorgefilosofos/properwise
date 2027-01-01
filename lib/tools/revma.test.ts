// npx tsx lib/tools/revma.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΔΗΜΟΣΙΑ ΣΥΓΚΡΙΣΗ ΤΙΜΟΛΟΓΙΩΝ ΡΕΥΜΑΤΟΣ: ΣΕΝΑΡΙΑ ΥΠΟΛΟΓΙΣΜΕΝΑ ΣΤΟ ΧΕΡΙ
// ─────────────────────────────────────────────────────────────────────────
// Μια λάθος τιμή σε δημόσια σύγκριση δεν είναι σφάλμα οθόνης: είναι λόγος να
// αλλάξει κάποιος πάροχο με δέσμευση δώδεκα μηνών. Δύο πράγματα φυλάγονται εδώ
// με αριθμούς: ότι το ποσό είναι ΤΟ ΙΔΙΟ με του πίνακα ελέγχου και ότι με
// παλιό κατάλογο η σελίδα ΔΕΝ ονομάζει φθηνότερο ούτε κατατάσσει.
// ═══════════════════════════════════════════════════════════════════════════
import { comparePower, rankUntil, staleCatalogueNote, POWER_COLOURS, type PowerInput } from './revma'
import { freshness } from '@/lib/energy/freshness'
import { asOfDate } from '@/lib/facts/prices'
import { TARIFFS_VERIFIED, TARIFFS_MAX_AGE_DAYS } from '@/lib/energy/catalogue'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }
const near = (a: number | null | undefined, b: number, tol = 0.005) => a != null && Math.abs(a - b) <= tol

const day = (s: string) => new Date(`${s}T12:00:00`)
const FRESH = day('2027-01-02')
const STALE = day('2027-01-17')
const BASE: PowerInput = { kwh: 300, period: 'month', nightPct: 0, ebill: true, colour: 'ola' }

// ═══ Α. ΤΟ ΠΟΣΟ ΤΟΥ myHome Plan 11.26, ΣΤΟ ΧΕΡΙ ══════════════════════════════
// ΡΑΑΕΥ, Δεκέμβριος 2026, σε πώληση: 0,17542 με πάγια εντολή, πάγιο 7,35.
// 300 kWh × 0,17542 = 52,626 · πάγιο 7,35 · προμήθεια 59,976
// ΕΤΜΕΑΡ 300 × 0,017 = 5,10 · ΦΠΑ 6% × 65,076 = 3,9046 · σύνολο 68,9806, στρογγυλεμένο 68,98
// Ετήσιο: 68,98 × 12 = 827,76
// (Ως τις 01/01/2027 εδώ ήταν το «myHome Enter», που η ΔΕΗ δεν πουλά πια.)
const PLAN = 'myHome Plan 11.26', TWO = 'myHome EnterTwo 11.26'
{
  const r = comparePower(BASE, FRESH)
  const plan = r.rows.find(x => x.t.name === PLAN)
  ok('Α. το myHome Plan βγαίνει 68,98€ τον μήνα', near(plan?.monthly, 68.98))
  ok('Α. και 827,76€ τον χρόνο', near(plan?.annual, 827.76))
  ok('Α. ο πάροχος έρχεται από τον κατάλογο', plan?.t.providerLabel === 'ΔΕΗ')
  // Το πάγιο της ΡΑΑΕΥ είναι ήδη αυτό της προϋπόθεσης (πάγια εντολή) και δεν
  // υπάρχει δεύτερο πάγιο e-bill: χωρίς e-bill το ποσό δεν αλλάζει.
  const noBill = comparePower({ ...BASE, ebill: false }, FRESH).rows.find(x => x.t.name === PLAN)
  ok('Α. χωρίς e-bill το ποσό μένει 68,98€', near(noBill?.monthly, 68.98))
  // ΑΠΟΣΥΡΜΕΝΟ ΤΙΜΟΛΟΓΙΟ ΔΕΝ ΠΡΟΤΕΙΝΕΤΑΙ: το «myHome Enter» έβγαινε στη σειρά
  // με 55,79€ ενώ η ΡΑΑΕΥ το γράφει εκτός πώλησης.
  ok('Α. το myHome Enter, εκτός πώλησης, δεν εμφανίζεται', !r.rows.some(x => x.t.id === 'dei_enter' || x.t.id === 'dei_entertwo'))
}

// ═══ Β. ΕΤΗΣΙΑ ΚΑΤΑΝΑΛΩΣΗ = ΔΩΔΕΚΑ ΙΣΟΙ ΜΗΝΕΣ ═════════════════════════════
{
  const m = comparePower(BASE, FRESH)
  const y = comparePower({ ...BASE, kwh: 3600, period: 'year' }, FRESH)
  ok('Β. 3.600 τον χρόνο είναι 300 τον μήνα', y.kwhMonthly === 300)
  ok('Β. και δίνουν την ίδια σειρά με τα ίδια ποσά',
    JSON.stringify(m.rows.map(r => [r.t.id, r.monthly, r.rank])) === JSON.stringify(y.rows.map(r => [r.t.id, r.monthly, r.rank])))
}

// ═══ Γ. ΦΡΕΣΚΟΣ ΚΑΤΑΛΟΓΟΣ: ΣΕΙΡΑ ΚΑΤΑ ΚΟΣΤΟΣ ════════════════════════════
{
  const r = comparePower(BASE, FRESH)
  const ranked = r.rows.filter(x => x.rank !== null)
  ok('Γ. κατατάσσει', r.recommend)
  ok('Γ. ονομάζει φθηνότερο και είναι η πρώτη θέση', r.cheapest !== null && r.cheapest === ranked[0] && ranked[0].rank === 1)
  ok('Γ. οι θέσεις είναι 1, 2, 3 … χωρίς κενά', ranked.every((x, i) => x.rank === i + 1))
  ok('Γ. σε αύξουσα σειρά κόστους', ranked.every((x, i) => i === 0 || (x.monthly ?? 0) >= (ranked[i - 1].monthly ?? 0)))
  ok('Γ. οι εκτός σειράς έρχονται μετά από όλες τις θέσεις',
    r.rows.findIndex(x => x.rank === null) === -1 || r.rows.slice(r.rows.findIndex(x => x.rank === null)).every(x => x.rank === null))
  ok('Γ. κάθε τιμολόγιο με θέση έχει ποσό', ranked.every(x => x.monthly !== null && x.monthly > 0))
}

// ═══ Δ. ΠΑΛΙΟΣ ΚΑΤΑΛΟΓΟΣ: ΚΑΝΕΝΑΣ ΝΙΚΗΤΗΣ, ΚΑΜΙΑ ΣΕΙΡΑ ═══════════════════
// Τιμές Δεκεμβρίου, ξαναδιαβασμένες 01.01.2027 με κατώφλι 15 ημερών: στις 16.01 είναι
// ακόμη φρέσκες, στις 17.01 όχι. Και σε ΚΑΘΕ συνδυασμό εισόδων, με παλιό
// κατάλογο το «φθηνότερο» μένει κενό και καμία γραμμή δεν έχει θέση.
{
  ok('Δ. η κατάταξη ισχύει έως 16.01.2027', rankUntil() === '2027-01-16')
  ok('Δ. την 16.01 ο κατάλογος είναι φρέσκος', !freshness(TARIFFS_VERIFIED, day(rankUntil()), TARIFFS_MAX_AGE_DAYS).stale)
  ok('Δ. και την 17.01 όχι', freshness(TARIFFS_VERIFIED, STALE, TARIFFS_MAX_AGE_DAYS).stale)
  ok('Δ. την 16.01 η σελίδα ακόμη κατατάσσει', comparePower(BASE, day('2027-01-16')).recommend)

  const r = comparePower(BASE, STALE)
  ok('Δ. με παλιό κατάλογο δεν κατατάσσει', !r.recommend)
  ok('Δ. δεν ονομάζει φθηνότερο', r.cheapest === null)
  ok('Δ. καμία γραμμή δεν έχει θέση', r.rows.every(x => x.rank === null))
  ok('Δ. τα ποσά μένουν, ως ενδεικτικά', r.rows.some(x => x.monthly !== null))
  // Η ΠΡΟΤΑΣΗ ΤΟΥ ΛΗΓΜΕΝΟΥ ΚΑΤΑΛΟΓΟΥ λέει πότε ελέγχθηκαν οι τιμές, ως πότε
  // ίσχυε η σειρά και ότι περιμένουμε τη ΡΑΑΕΥ, με ημερομηνίες dd/mm/yyyy.
  const note = staleCatalogueNote()
  ok('Δ. η πρόταση ξεκινά με την προειδοποίηση', note.lead.startsWith('Οι τιμές μπορεί να έχουν αλλάξει'))
  ok('Δ. η πρόταση γράφει την ημέρα του ελέγχου', note.lead.includes(`ελέγχθηκαν στις ${asOfDate(TARIFFS_VERIFIED)}`))
  ok('Δ. και ότι αναμένεται ο νέος κατάλογος της ΡΑΑΕΥ', note.lead.includes('αναμένεται ο νέος κατάλογος της ΡΑΑΕΥ'))
  ok('Δ. και ως πότε ίσχυε η σειρά', note.body.includes(`ίσχυε έως τις ${asOfDate(rankUntil())}`))
  ok('Δ. καμία ημερομηνία χωρίς τον κατάλογο', staleCatalogueNote('2027-01-03', 40).body.includes('12/02/2027'))
  const names = r.rows.map(x => `${x.t.providerLabel} ${x.t.name}`)
  ok('Δ. η σειρά είναι αλφαβητική, κατά πάροχο', r.rows.every((x, i) => i === 0
    || r.rows[i - 1].t.providerLabel.localeCompare(x.t.providerLabel, 'el') <= 0))
  const fresh = comparePower(BASE, FRESH)
  ok('Δ. και όχι η σειρά του κόστους', JSON.stringify(names) !== JSON.stringify(fresh.rows.map(x => `${x.t.providerLabel} ${x.t.name}`)))
  ok('Δ. ίδια τιμολόγια με τη φρέσκη εκδοχή, απλώς χωρίς σειρά', r.rows.length === fresh.rows.length)

  let named = 0, placed = 0
  for (const colour of POWER_COLOURS.map(c => c.value)) {
    for (const kwh of [0, 50, 150, 300, 600, 1500]) {
      for (const nightPct of [0, 30, 100]) {
        for (const ebill of [true, false]) {
          for (const when of [STALE, day('2027-01-31'), day('2027-06-01')]) {
            const s = comparePower({ kwh, period: 'month', nightPct, ebill, colour }, when)
            if (s.cheapest !== null || s.recommend) named++
            placed += s.rows.filter(x => x.rank !== null).length
          }
        }
      }
    }
  }
  ok('Δ. σε κάθε συνδυασμό με παλιό κατάλογο, κανένα φθηνότερο', named === 0)
  ok('Δ. και καμία θέση', placed === 0)
}

// ═══ Ε. ΧΩΡΙΣ ΚΑΤΑΝΑΛΩΣΗ ΔΕΝ ΥΠΑΡΧΕΙ ΣΕΙΡΑ ════════════════════════════════
{
  const r = comparePower({ ...BASE, kwh: 0 }, FRESH)
  ok('Ε. μηδέν κιλοβατώρες: δεν κατατάσσει', !r.recommend && r.cheapest === null)
  const junk = comparePower({ ...BASE, kwh: Number.NaN, nightPct: Number.NaN }, FRESH)
  ok('Ε. σκουπίδια: ούτε NaN ούτε σειρά', !junk.recommend && junk.rows.every(x => x.monthly === null || Number.isFinite(x.monthly)))
}

// ═══ ΣΤ. ΟΣΑ ΔΕΝ ΜΠΑΙΝΟΥΝ ΣΕ ΣΕΙΡΑ, ΜΕ ΤΟΝ ΛΟΓΟ ΤΟΥΣ ══════════════════════
{
  const r = comparePower(BASE, FRESH)
  const by = (id: string) => r.rows.find(x => x.t.id === id)
  // Αναδρομική τιμή (ΜΔΚΑ): κανένα ποσό, καμία θέση.
  const retro = r.rows.filter(x => x.t.priceStatus === 'retro')
  ok('ΣΤ. τα αναδρομικά φαίνονται', retro.length > 0)
  ok('ΣΤ. χωρίς ποσό και χωρίς θέση', retro.every(x => x.monthly === null && x.rank === null && x.unranked === 'retro'))
  // Φωτοβολταϊκό: το ποσό υπάρχει, η προϋπόθεση όχι.
  ok('ΣΤ. το VNM μένει εκτός σειράς με ποσό', by('heron_ena')?.unranked === 'conditional' && by('heron_ena')?.rank === null && by('heron_ena')?.monthly !== null)
  // Πακέτο χωρίς δημοσιευμένο όριο.
  ok('ΣΤ. το ZeNergy S δεν έχει δημοσιευμένο όριο', by('zen_zenergy_s')?.unranked === 'no-allowance' && by('zen_zenergy_s')?.monthly === null)
  // ZeNergy XS: όριο 2.000 kWh τον χρόνο, χωρίς τιμή υπέρβασης. 300 × 12 = 3.600 > 2.100.
  ok('ΣΤ. το ZeNergy XS ξεπερνιέται στις 300 τον μήνα', by('zen_zenergy_xs')?.unranked === 'over-allowance' && by('zen_zenergy_xs')?.monthly === null)
  // 150 × 12 = 1.800 < 2.100: μέσα στο όριο, το ποσό βγαίνει. 49,00 × 1,06 = 51,94.
  // Η τιμή του όμως είναι Αυγούστου (δεν υπάρχει στον πίνακα της ΡΑΑΕΥ του
  // Οκτωβρίου), οπότε μένει χωρίς θέση με το ποσό του.
  const low = comparePower({ ...BASE, kwh: 150 }, FRESH).rows.find(x => x.t.id === 'zen_zenergy_xs')
  ok('ΣΤ. στις 150 βγάζει 51,94€, χωρίς θέση γιατί η τιμή είναι Αυγούστου', low?.unranked === 'other-month' && low?.rank === null && near(low?.monthly, 51.94))
  // Picasso έχει τιμή υπέρβασης, οπότε έχει ποσό και όταν ξεπερνιέται· τιμή Αυγούστου, χωρίς θέση.
  ok('ΣΤ. πακέτο με καταγεγραμμένη υπέρβαση έχει ποσό, με τον μήνα του', by('prot_picasso_s1')?.unranked === 'other-month' && by('prot_picasso_s1')?.monthly !== null)
  // ΜΟΝΟ ΤΙΜΕΣ ΔΕΚΕΜΒΡΙΟΥ ΣΤΗ ΣΕΙΡΑ. Κάθε γραμμή με θέση έχει τιμή του μήνα του
  // καταλόγου· όσα δεν ήταν στην αριθμομηχανή της ΡΑΑΕΥ μένουν με τιμή Οκτωβρίου.
  ok('ΣΤ. κάθε θέση είναι τιμή Δεκεμβρίου 2026', r.rows.filter(x => x.rank !== null).every(x => x.t.priceMonth === 'Δεκεμβρίου 2026'))
  ok('ΣΤ. και το φθηνότερο επίσης', r.cheapest?.t.priceMonth === 'Δεκεμβρίου 2026')
  ok('ΣΤ. τιμή Οκτωβρίου 2026 φαίνεται, χωρίς θέση', r.rows.some(x => x.t.priceMonth === 'Οκτωβρίου 2026') && r.rows.filter(x => x.t.priceMonth === 'Οκτωβρίου 2026').every(x => x.rank === null))
  // Η ΡΑΑΕΥ γράφει «μη εμπορικά διαθέσιμο»: δεν φαίνεται ως επιλογή.
  ok('ΣΤ. κανένα μη εμπορικά διαθέσιμο', r.rows.every(x => !x.t.notAvailable) && !by('prot_flow'))
  // Ο κατάλογος ήδη κρατά έξω φοιτητικά, εκκαθάριση και δυναμικά.
  ok('ΣΤ. κανένα φοιτητικό', r.rows.every(x => !x.t.studentOnly))
  ok('ΣΤ. κανένα με εκκαθάριση', r.rows.every(x => !x.t.settled) && !by('dei_plan'))
  ok('ΣΤ. κανένα δυναμικό', r.rows.every(x => x.t.type !== 'dynamic'))
  ok('ΣΤ. μόνο οικιακά', r.rows.every(x => x.t.segment === 'residential'))
}

// ═══ Ζ. ΤΟ ΧΡΩΜΑ ΦΙΛΤΡΑΡΕΙ ΠΡΙΝ ΤΗ ΣΕΙΡΑ ═══════════════════════════════════
{
  for (const c of POWER_COLOURS) {
    if (!c.badge) continue
    const r = comparePower({ ...BASE, colour: c.value }, FRESH)
    ok(`Ζ. ${c.label}: μόνο ${c.badge}`, r.rows.length > 0 && r.rows.every(x => x.t.badge === c.badge))
    ok(`Ζ. ${c.label}: οι θέσεις ξεκινούν από το 1`, r.cheapest === null || r.cheapest.rank === 1)
  }
  const blue = comparePower({ ...BASE, colour: 'mple' }, FRESH)
  ok('Ζ. το VNM εμφανίζεται μόνο στα «Όλα»', !blue.rows.some(x => x.t.id === 'heron_ena'))
}

// ═══ Η. Η ΝΥΧΤΕΡΙΝΗ ΖΩΝΗ ΜΕΤΡΑ ΜΟΝΟ ΟΠΟΥ ΥΠΑΡΧΕΙ ═══════════════════════════
// ΡΑΑΕΥ, Δεκέμβριος 2026, «myHome EnterTwo 11.26»: ημέρα 0,17542, νύχτα 0,13622, πάγιο 8,82.
// 300 kWh, 30% νύχτα: 210 × 0,17542 + 90 × 0,13622 = 36,8382 + 12,2598 = 49,098
// + 8,82 = 57,918 · + 5,10 = 63,018 · × 1,06 = 66,7991, στρογγυλεμένο 66,80
{
  const r = comparePower({ ...BASE, nightPct: 30 }, FRESH)
  ok('Η. το EnterTwo με 30% νύχτα βγαίνει 66,80€', near(r.rows.find(x => x.t.name === TWO)?.monthly, 66.80))
  ok('Η. το Plan, χωρίς νυχτερινή, δεν αλλάζει', near(r.rows.find(x => x.t.name === PLAN)?.monthly, 68.98))
}

// ═══ Θ. ΚΛΙΜΑΚΙΟ «ΑΠΟ ΤΗΝ 1η kWh» ═════════════════════════════════════════
// ΡΑΑΕΥ, Δεκέμβριος 2026 (πίνακας), ΔΕΗ Ειδικό (Γ1): 0,16901 έως 200 kWh·
// πάνω από τις 200 «η τιμή διαμορφώνεται σε 0,28445 από την 1η KWh». Πάγιο 5,00.
//   200 kWh: 200 × 0,16901 = 33,802 + 5 = 38,802 · + 3,40 = 42,202 · × 1,06 = 44,73412 → 44,73
//   300 kWh: 300 × 0,28445 = 85,335 + 5 = 90,335 · + 5,10 = 95,435 · × 1,06 = 101,1611 → 101,16
// Με κλίμακα μόνο για όσες ξεπερνούν το όριο θα έβγαινε 200 × 0,16901 + 100 ×
// 0,28445 = 62,247 και σύνολο 76,69: είκοσι τέσσερα ευρώ κάτω από την πραγματικότητα.
{
  const at = (kwh: number) => comparePower({ ...BASE, kwh }, FRESH).rows.find(x => x.t.id === 'dei_prasino')?.monthly
  ok('Θ. στις 200 kWh μετρά η πρώτη τιμή: 44,73€', near(at(200), 44.73))
  ok('Θ. στις 300 kWh η δεύτερη τιμή για όλες: 101,16€', near(at(300), 101.16))
}

console.log(`revma: ✓ ${passed} · ✗ ${failed}`)
if (failed) process.exit(1)

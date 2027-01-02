// npx tsx lib/billing/enfiaOracle.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΕΝΦΙΑ ΣΕ ΚΑΘΕ ΣΥΝΔΥΑΣΜΟ, ΑΠΟ ΤΟΥΣ ΠΙΝΑΚΕΣ ΤΟΥ ΦΕΚ
// ─────────────────────────────────────────────────────────────────────────
// Οι πίνακες γράφτηκαν εδώ από την εικόνα του ν. 5219/2025 (ΦΕΚ Α΄ 130/18.07.2025),
// σε ακέραιους και όχι από το enfia.ts: φόρος ζώνης, παλαιότητα, όροφος, πρόσοψη,
// βοηθητικοί (Ενότητα Α΄), φόρος ανά δικαίωμα (Γ΄), προσαύξηση (Ε΄), μειώσεις
// (άρθρα 10 και 13), δόσεις (άρθρο 15 §1 και §2). Η μονοκατοικία έχει δικό της
// συντελεστή, 1,02, στη θέση του ορόφου.
// Κάθε γραμμή στρογγυλεύεται πρώτα, μισό λεπτό προς τα πάνω (απόφαση 02/10/2026).
// ═══════════════════════════════════════════════════════════════════════════
import { estimateENFIA, estimateENFIAFromFacts, zoneKeyFromPricePerSqm } from './enfia'
import { enfiaInstalments } from '../tools/enfiaSchedule'
import { enfiaLedger } from '../tools/enfiaLedger'

let pass = 0, fail = 0
const ok = (name: string, c: boolean) => { if (c) pass++; else if (fail++ < 25) console.log('  ✗ ' + name) }
const half = (n: number, d: number) => Math.floor((2 * n + d) / (2 * d))

// τιμή ζώνης €/τ.μ. (άνω όριο) → λεπτά ανά τ.μ.
const ZONE: [number, number][] = [[750, 200], [1500, 280], [2500, 370], [3000, 450], [3500, 760], [4000, 920], [4500, 1110], [5000, 1340], [99999, 1620]]
const AGE: [string, number][] = [['y0_4', 125], ['y5_9', 120], ['y10_14', 115], ['y15_19', 110], ['y20_25', 105], ['y26_plus', 100], ['pre1930', 80], ['over100', 60]]
const FLOOR: [string, number][] = [['basement', 98], ['ground', 100], ['first', 100], ['second', 101], ['third', 101], ['fourth', 102], ['fifth', 102], ['fifth_plus', 103], ['house', 102]]
const FACADE = [100, 101, 102]
// Φόρος ανά δικαίωμα, από 400.000€ αξία στο 100% και όταν η περιουσία περνά τις 300.000€: τοις δέκα χιλιάδες.
const EXTRA: [number, number][] = [[400, 0], [500, 20], [600, 30], [700, 40], [800, 50], [900, 60], [1000, 70], [2000, 90], [1e9, 100]]
const extra = (v: number, own: number) => {
  let t = 0, prev = 0
  for (const [k, r] of EXTRA) { const top = k * 1000; if (v > prev) t += (Math.round((Math.min(v, top) - prev) * 100)) * r; prev = top }
  return half(t * own, 10_000 * 10_000)
}
const wealthPct = (v: number) => v <= 0 ? 0 : v <= 100000 ? 30 : v <= 150000 ? 25 : v <= 250000 ? 20 : v <= 300000 ? 15 : v <= 400000 ? 10 : 0
const surPct = (v: number) => v <= 500000 ? 0 : v <= 650000 ? 5 : v <= 800000 ? 10 : v <= 1000000 ? 15 : 20

const VALUES = [0, 1, 99999.99, 100000, 100000.01, 150000, 150000.01, 250000, 250000.01, 300000, 300000.01, 400000, 400000.01, 500000, 500000.01, 650000, 650000.01, 800000.01, 1000000, 1000000.01, 2500000]
const SIZES: [number, number][] = [[85, 0], [33, 12], [0, 15], [120, 7], [1, 0]]
let k = 0
for (const [price, perC] of ZONE) for (const [age, aC] of AGE) for (const [floor, fC] of FLOOR) for (const facades of [0, 1, 2] as const)
  for (const own of [100, 50, 33.33]) for (const insured of [false, true]) {
    const [sqm, aux] = SIZES[k % SIZES.length], prop = VALUES[(k * 7) % VALUES.length]
    // Η συνολική περιουσία: το μερίδιο αυτού του ακινήτου, ή μεγαλύτερη από άλλα ακίνητα.
    const total = k % 2 ? prop * own / 100 : VALUES[(k * 11) % VALUES.length]
    k++
    const o = (Math.round(own * 100))
    const basic = half((sqm) * perC * aC * fC * FACADE[facades] * o, 100 * 100 * 100 * 10_000)
    const auxC = half((aux) * perC * aC * 10 * o, 100 * 100 * 10_000)
    const ex = total > 300000 ? extra(prop, o) : 0
    const main = basic + auxC + ex
    const sub = main + half(main * surPct(total), 100)
    const ins = insured ? ((prop || total) > 500000 ? 10 : 20) : 0
    const cut = half(sub * (10_000 - (100 - wealthPct(total)) * (100 - ins)), 10_000)
    const want = Number(sub - cut)
    const r = estimateENFIA({
      sqm, auxSqm: aux, zone: zoneKeyFromPricePerSqm(price)!, floor, age, facades, ownership: own, totalValue: total, propertyValue: prop,
      reductions: insured ? ['insurance'] : [], year: 2026,
    })!
    const key = `${sqm}+${aux} τ.μ., ${price}€, ${floor}, ${age}, πρόσοψη ${facades}, ${own}%, αξία ${prop}, περιουσία ${total}, ασφάλιση ${insured}`
    ok(`${key}: ${r.annual} αντί ${want / 100}`, Math.round(r.annual * 100) === want)
    const l = enfiaLedger(r)
    ok(`οι γραμμές κάνουν το σύνολο: ${key}`, Math.round((l.basic + l.auxiliary + l.extra + l.supplementary - l.reduction) * 100) === want)
  }

// Τα όρια της τιμής ζώνης: το άνω άκρο ανήκει στη ζώνη, το επόμενο λεπτό στην επόμενη.
for (let i = 0; i < ZONE.length - 1; i++) {
  const est = (p: number) => estimateENFIA({ sqm: 100, zone: zoneKeyFromPricePerSqm(p)!, floor: 'first', age: 'y26_plus', facades: 0 })!.basic
  ok(`όριο ζώνης ${ZONE[i][0]}`, est(ZONE[i][0]) === Number(ZONE[i][1]) && est(ZONE[i][0] + 0.01) === Number(ZONE[i + 1][1]))
}

// ═══ ΔΟΣΕΙΣ: κάθε ποσό ως 2.000€, σύνολο στο λεπτό, καμία κάτω από 10€ ═══
// Έως και 1,00€ δεν είναι απαιτητό, άρα καμία δόση: άρθρο 15 §2 ν. 5219/2025 (ΦΕΚ Α΄ 130/18.07.2025).
for (let cts = 1; cts <= 100; cts++) ok(`έως 1€ καμία δόση ${cts / 100}`, enfiaInstalments(cts / 100, 2026 + cts % 3).length === 0)
for (let cts = 101; cts <= 200_000; cts += cts < 15_000 ? 1 : 37) {
  const rows = enfiaInstalments(cts / 100, 2026 + cts % 3), a = rows.map(r => Math.round(r.amount * 100))
  ok(`σύνολο δόσεων ${cts / 100}`, a.reduce((x, y) => x + y, 0) === cts)
  ok(`πλήθος ${cts / 100}`, rows.length === Math.max(1, Math.min(12, Math.floor(cts / 1000))))
  ok(`ελάχιστη δόση ${cts / 100}`, rows.length === 1 || Math.min(...a) >= 1000)
  ok(`ίσες δόσεις ${cts / 100}`, Math.max(...a) - Math.min(...a) < 12)
  ok(`αύξουσες ημερομηνίες ${cts / 100}`, rows.every((r, i) => i === 0 || r.date > rows[i - 1].date))
}
// Η πρώτη δόση στις 31/03, η τελευταία τον Φεβρουάριο: 28 ή 29 (δίσεκτο), ποτέ Σαββατοκύριακο.
for (let y = 2025; y <= 2040; y++) for (const r of enfiaInstalments(1200, y)) {
  const d = new Date(r.date + 'T00:00:00Z')
  ok(`εργάσιμη ${r.date}`, d.toISOString().slice(0, 10) === r.date && d.getUTCDay() % 6 !== 0)
}

// ── ΑΠΟ ΤΗΝ ΚΑΡΤΕΛΑ ΤΟΥ ΑΚΙΝΗΤΟΥ: ο τύπος δίνει τη μονοκατοικία, όχι ο όροφος ──────
{
  const at = (propType: string, floor: string | null) => estimateENFIAFromFacts({ value: 81_000, objective: true, sqm: 100, yearBuilt: 1980, floor, propType, taxYear: 2026 })
  // 100 τ.μ. × 2,80 × 1,02 (μονοκατοικία) × 1,01 (πρόσοψη) = 288,456, μείωση 30%.
  ok('μονοκατοικία ισόγεια: κύριος φόρος 288,46€', at('house', 'Ισόγειο')?.basic === 288.46)
  ok('ισόγειο διαμέρισμα ίδιων στοιχείων: 282,80€', at('apartment', 'Ισόγειο')?.basic === 282.8)
  ok('μονοκατοικία χωρίς όροφο: μετρά ως ισόγεια', at('house', null)?.annual === at('house', 'Ισόγειο')?.annual)
  ok('βίλα: το ίδιο', at('villa', null)?.basic === 288.46)
}

console.log(`enfiaOracle: ${pass} πέρασαν, ${fail} απέτυχαν`)
if (fail > 0) process.exit(1)

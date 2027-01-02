// npx tsx lib/tools/exodaOracle.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΕΞΟΔΑ ΑΓΟΡΑΣ: ΤΙΜΗ × ΑΝΤΙΚΕΙΜΕΝΙΚΗ × ΟΙΚΟΓΕΝΕΙΑ × ΕΙΔΟΣ × ΔΑΝΕΙΟ
// ─────────────────────────────────────────────────────────────────────────
// Ο κριτής γράφτηκε από τα κείμενα και δουλεύει σε ακέραια λεπτά:
//   φόρος μεταβίβασης 3% συν 3% υπέρ δήμων (ν. 1587/1950, ν.δ. 3033/1954), στη
//   μεγαλύτερη μεταξύ τιμήματος και αντικειμενικής· απαλλαγή πρώτης κατοικίας 200.000€
//   άγαμος, 250.000€ έγγαμος, 25.000€ για καθένα από τα δύο πρώτα τέκνα, 30.000€ από
//   το τρίτο (ν. 1078/1980 άρθρο 1)· συμβολαιογράφος 20€ και κλίμακα (ΦΕΚ Β΄ 13/2012,
//   0,80% στο πρώτο κλιμάκιο από το ΦΕΚ Β΄ 2170/2015)· κτηματολόγιο 5‰, 1‰ στο
//   κτηματολογικό βιβλίο, πάγια 20€ και 3€ (ΦΕΚ Β΄ 64/2026)· ΦΠΑ 24%.
// ═══════════════════════════════════════════════════════════════════════════
import { purchaseCosts } from './exodaAgoras'
import { renovationCredit } from '../accounting/renovation39b'

let pass = 0, fail = 0
const ok = (name: string, c: boolean) => { if (c) pass++; else if (fail++ < 25) console.log('  ✗ ' + name) }
const half = (n: number, d: number) => Math.floor((2 * n + d) / (2 * d))
// Άνω όριο σε ευρώ, συντελεστής σε χιλιοστά του τοις εκατό (0,80% = 800).
const NOTARY: [number, number][] = [[120000, 800], [380000, 700], [2000000, 650], [5000000, 550]]
const notary = (cts: number) => {
  let t = 0, prev = 0
  for (const [top, r] of NOTARY) { const e = (top) * 100; if (cts > prev) t += ((cts < e ? cts : e) - prev) * r; prev = e }
  return cts > 0 ? half(t, 100_000) + 2000 : 0
}
const PRICES = [0, 0.01, 1, 9999.99, 120000, 120000.01, 199999.99, 200000, 200000.01, 250000, 300000.33, 380000, 380000.01, 1234567.89, 2000000.01, 5000000]
for (const price of PRICES) for (const objective of [0, 150000, 260000.5, 900000]) for (const firstHome of [false, true]) for (const married of [false, true])
  for (const children of [0, 1, 2, 3, 5]) for (const kind of ['resale', 'newSuspended', 'newVat'] as const) for (const loan of [0, 90000, 9e9]) for (const agentPct of [0, 2]) {
    const P = (Math.round(price * 100)), O = (Math.round(objective * 100)), base = P > O ? P : O
    const ex = firstHome ? ((married ? 250000 : 200000) + 25000 * Math.min(2, children) + 30000 * Math.max(0, children - 2)) * 100 : 0
    const tax = kind === 'newVat' ? half(P * 24, 100) : half((base > ex ? base - ex : 0) * 309, 10_000)
    const cad = base > 0 ? half(base * 6, 1000) + 2300 : 0
    const not = half(notary(base) * 124, 100)
    const ag = half(half(P * (agentPct), 100) * 124, 100)
    const want = Number(tax + cad + not + ag)
    const r = purchaseCosts({ price, objective, kind, firstHome, married, children, loan, agentPct })
    const key = `${price}/${objective}, ${kind}, πρώτη ${firstHome}, έγγαμος ${married}, ${children} τέκνα, δάνειο ${loan}`
    ok(`${key}: ${r.total} αντί ${want / 100}`, Math.round(r.total * 100) === want)
    ok(`μετρητά ${key}`, Math.round(r.cashNeeded * 100) === want + Math.max(0, Number(P) - loan * 100))
    ok(`γραμμές ${key}`, Math.round(r.lines.reduce((s, l) => s + l.amount, 0) * 100) === want && r.lines.every(l => Number.isFinite(l.amount) && l.amount >= 0))
  }

// ═══ ΕΚΠΤΩΣΗ ΑΝΑΚΑΙΝΙΣΗΣ (άρθρο 39Β ΚΦΕ): πέντε δόσεις που κάνουν το σύνολο ═══
// Υλικά έως το 1/3 των υπηρεσιών, όριο 16.000€ στο ποσοστό, ποτέ πάνω από τον φόρο του έτους.
for (const s of [0, 0.01, 0.02, 0.03, 0.07, 1, 999.99, 6000, 12000, 12000.01, 50000]) for (const m of [0, 0.01, 333.33, 2000, 4000, 9000]) for (const own of [0, 33.33, 50, 100]) for (const t of [0, 100.5, 3200, 9999]) {
  const r = renovationCredit({ services: s, materials: m, ownershipPct: own, yearTaxes: [t, t, t, t, t] })
  const C = (n: number) => Math.round(n * 100)
  const S = C(s), want = Math.min(S + Math.min(C(m), Math.floor((2 * S + 3) / 6)), Math.round(own * 16000))
  const key = `υπηρεσίες ${s}, υλικά ${m}, ${own}%, φόρος ${t}`
  ok(`σύνολο ${key}`, C(r.total) === want)
  ok(`πέντε δόσεις ${key}: ${r.shares}`, r.shares.length === 5 && r.shares.reduce((a, b) => a + C(b), 0) === want && r.shares.every(x => x >= 0))
  ok(`όχι πάνω από τον φόρο ${key}`, r.byYear!.every((x, i) => x <= t && x <= r.shares[i]) && C(r.applied!) === r.shares.reduce((a, b) => a + Math.min(C(b), C(t)), 0))
}

console.log(`exodaOracle: ${pass} πέρασαν, ${fail} απέτυχαν`)
if (fail > 0) process.exit(1)

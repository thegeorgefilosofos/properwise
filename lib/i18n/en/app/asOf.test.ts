// npx tsx lib/i18n/en/app/asOf.test.ts
//
// Η ΓΡΑΜΜΗ «ΠΟΤΕ ΕΛΕΓΧΘΗΚΕ · ΠΗΓΗ» ΣΤΗΝ ΑΓΓΛΙΚΗ ΕΦΑΡΜΟΓΗ. Εγραφε «Κανόνες
// ελεγμένοι 26/08/2026 · Πηγή: ΦΕΚ Β΄ …» κάτω από αγγλικές οθόνες. Τώρα οι
// λέξεις έρχονται από το SHELL_EN.asOf· τα ελληνικά μένουν ίδια.
import { asOfLine, AS_OF_EL, PRICE_FACTS, TELECOM_FACTS, telecomAsOf } from '@/lib/facts/prices'
import { TAX_LIMIT_GROUPS, taxLimitAsOf, taxLimitPending } from '@/lib/facts/taxLimits'
import { regulated } from '@/lib/legal/validity'
import { SHELL_EN, PENDING_EN } from './shell'

let pass = 0, fail = 0
const ok = (n: string, c: boolean, extra?: unknown) => { if (c) pass++; else { fail++; console.error('✗ ' + n, extra ?? '') } }
const GREEK = /\p{Script=Greek}/u
const en = SHELL_EN.asOf

// ── Τα ελληνικά δεν άλλαξαν ─────────────────────────────────────────────────
ok('ελληνικά: ίδια γραμμή με πριν', asOfLine(PRICE_FACTS.electricity) === asOfLine(PRICE_FACTS.electricity, AS_OF_EL))

// ── Κάθε γραμμή στα αγγλικά χωρίς ελληνικό γράμμα ──────────────────────────
const facts = [...Object.values(PRICE_FACTS), ...Object.values(TELECOM_FACTS), telecomAsOf('hol', 'HOL'),
  ...(Object.keys(TAX_LIMIT_GROUPS) as (keyof typeof TAX_LIMIT_GROUPS)[]).map(taxLimitAsOf)]
for (const f of facts) {
  const line = asOfLine(f, en)
  ok(`αγγλικά χωρίς ελληνικά: ${line}`, !GREEK.test(line), line)
}
const enfia = asOfLine(taxLimitAsOf('enfia'), en)
ok('κανόνες με πηγή ΦΕΚ, χωρίς ημερομηνία: σκέτη η πηγή', enfia.replace(/\u00a0/g, ' ') === 'Source: Government Gazette A 130/2025', enfia)
const rent = asOfLine(taxLimitAsOf('rent'), en)
ok('κανόνες: «Rules checked dd/mm/yyyy · Source: …»', /^Rules checked \d{2}\/\d{2}\/\d{4} · Source: \S/.test(rent), rent)
ok('τιμές: «Last updated …»', /^Last updated \d{2}\/\d{2}\/\d{4} · Source: RAAEY/.test(asOfLine(PRICE_FACTS.electricity, en)))
ok('χωρίς ημερομηνία: το λέει', /^No check date/.test(asOfLine(telecomAsOf('hol', 'HOL'), en)))

// ── Ο,τι εκκρεμεί έχει αγγλικό τίτλο για το σωστό κείμενο ─────────────
// Κάθε εγγραφή των ομάδων με `pending` έχει αγγλικό τίτλο. Και ο ελληνικός
// τίτλος της είναι αυτός που μεταφράστηκε: αν αλλάξει στο μητρώο, ο έλεγχος
// κοκκινίζει ώστε να αλλάξει και ο αγγλικός (lib/i18n/en/app/shell.ts).
const TRANSLATED_FROM: Record<string, string> = {
  'rental-brackets': 'Επιβεβαίωση ότι η κλίμακα φόρου ενοικίων δεν αλλάζει το 2027 (το νομοσχέδιο της ΔΕΘ δεν την αγγίζει, κατά τον φάκελο ελέγχου)',
  'business-brackets': 'Νομοσχέδιο με τα μέτρα της 90ής ΔΕΘ για τα έτη 2026 και 2027',
  'enfia-thresholds': 'Νομοσχέδιο με τα μέτρα της 90ής ΔΕΘ για τα έτη 2026 και 2027',
  'climate-levy': 'Ποσά του ΤΑΚΚ για το 2027',
}
const ids = [...new Set(Object.values(TAX_LIMIT_GROUPS).flat())]
for (const id of ids) {
  const p = regulated(id).pending
  if (!p) { ok(`${id}: χωρίς εκκρεμότητα, χωρίς αγγλικό τίτλο`, !(id in PENDING_EN)); continue }
  ok(`${id}: αγγλικός τίτλος για ό,τι εκκρεμεί`, id in PENDING_EN)
  ok(`${id}: ο αγγλικός τίτλος είναι για τον σημερινό ελληνικό`, TRANSLATED_FROM[id] === p.title, p.title)
}
for (const g of Object.keys(TAX_LIMIT_GROUPS) as (keyof typeof TAX_LIMIT_GROUPS)[]) {
  for (const p of taxLimitPending(g)) ok(`${g}: ${p.id} στα αγγλικά`, !GREEK.test(en.pendingTitle(p)))
}

console.log(`asOf (αγγλικά): ${pass} πέρασαν, ${fail} απέτυχαν`)
if (fail) process.exit(1)

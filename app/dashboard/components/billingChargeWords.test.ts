// npx tsx app/dashboard/components/billingChargeWords.test.ts
//
// ΟΙ ΦΡΑΣΕΙΣ ΤΗΣ ΚΑΡΤΑΣ ΣΥΝΔΡΟΜΗΣ ΓΙΑ ΤΟ ΠΟΤΕ ΚΑΙ ΠΟΣΟ ΧΡΕΩΝΕΣΑΙ (κριτική του
// εσωτερικού, 08/12/2026, εύρημα 10). Τα αγγλικά τους ζούσαν ήδη στο
// lib/legal/billingWords.ts· τα ελληνικά ήταν γραμμένα με το χέρι μέσα στο
// Billing.tsx: «Δεν χρεώνεσαι σήμερα», «Δεν επιστρέφονται χρήματα», «Χρεώνεται
// σήμερα μόνο η διαφορά», «Πληρωμή με κάρτα» και η άρνηση του ταμείου. Είναι
// ακριβώς οι δηλώσεις που ο κανόνας κρατά σε μία πηγή.
import { readFileSync } from 'node:fs'
import { SUBSCRIPTION_CHARGE_WORDS, BILLING_SCREENS_EN } from '../../../lib/legal/billingWords'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const billing = readFileSync(new URL('./Billing.tsx', import.meta.url), 'utf8')
const route = readFileSync(new URL('../../api/billing/words/route.ts', import.meta.url), 'utf8')

// 1. Καμία δήλωση χρέωσης γραμμένη με το χέρι στην οθόνη.
for (const s of [
  'Δεν χρεώνεσαι σήμερα',
  'Δεν επιστρέφονται χρήματα',
  'Χρεώνεται σήμερα μόνο η διαφορά',
  'Η πληρωμή με κάρτα δεν είναι διαθέσιμη',
  "'Πληρωμή με κάρτα'",
]) ok(`Billing.tsx δεν γράφει «${s}»`, !billing.includes(s))

// 2. Τα ελληνικά έχουν τα ίδια κλειδιά και τις ίδιες θέσεις `{…}` με τα αγγλικά.
const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')
const en = BILLING_SCREENS_EN.subscription as Record<string, unknown>
for (const [k, v] of Object.entries(SUBSCRIPTION_CHARGE_WORDS)) {
  ok(`${k}: υπάρχει αγγλικό δίδυμο`, typeof en[k] === 'string')
  ok(`${k}: ίδιες θέσεις με τα αγγλικά`, holes(v) === holes(String(en[k] ?? '')))
  ok(`${k}: ελληνική φράση`, /[Ͱ-Ͽ]/.test(v))
}

// 3. Φτάνουν στον περιηγητή από τη διαδρομή, όπως κάθε λέξη της χρέωσης.
ok('η διαδρομή στέλνει SUBSCRIPTION_CHARGE_WORDS', /chargeWords:\s*SUBSCRIPTION_CHARGE_WORDS/.test(route))

console.log(`billingChargeWords: ${pass} ✓, ${fail} ✗`)
if (fail) process.exit(1)

// Τρέξε: npx tsx supabase/functions/_shared/weeklyConsent.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ ΤΗ ΣΤΙΓΜΗ ΠΟΥ ΦΕΥΓΕΙ ΑΠΟ ΤΗΝ ΟΥΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Μπήκε στην ουρά τη Δευτέρα στις 07:00 και φεύγει στις 08:30. Αν στο μεταξύ ο
// χρήστης την έκλεισε, δεν φεύγει. Ο σύνδεσμος απεγγραφής σταματά ΜΟΝΟ αυτήν.
// Και κάθε γραμμή της οδηγεί μόνο μέσα στην εφαρμογή.
// ═══════════════════════════════════════════════════════════════════════════
import { weeklyPrefsOf } from './weeklyConsent.ts'
import { listUnsubscribeHeaders } from './emailTemplates.ts'
import { DIGESTS } from './emailCopy.ts'
import { DIGESTS_EN } from './emailCopy/en/index.ts'
import { WEEKLY_DIGEST_KEY, WEEKLY_DIGEST_COPY_ID } from '../../../lib/digest/weeklyPref.ts'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) passed++; else { failed++; console.log('  ✗ ' + name) } }

const APP = 'https://app.example'
const on = { id: 'u1', email: 'A@X.gr', user_metadata: { [WEEKLY_DIGEST_KEY]: true } }
const off = { id: 'u1', email: 'a@x.gr', user_metadata: { [WEEKLY_DIGEST_KEY]: false } }
const row = [{ product_news: false, market_news: false, unsubscribe_token: 'tok-1' }]

// ── Η συναίνεση ξαναρωτιέται στην αποστολή ─────────────────────────────────
{
  const p = weeklyPrefsOf(on, 'a@x.gr', 'u1', row, APP)
  ok('ανοιχτή: φεύγει, ανεξάρτητα από τα ενημερωτικά', !!p && p.optedIn === true)
  ok('ο σύνδεσμος σταματά μόνο τη σύνοψη', p?.unsubUrl === `${APP}/unsubscribe/tok-1?only=weekly`)
}
ok('κλειστή στο μεταξύ: δεν φεύγει', weeklyPrefsOf(off, 'a@x.gr', 'u1', row, APP)?.optedIn === false)
ok('άλλος λογαριασμός από αυτόν της ουράς: όχι', weeklyPrefsOf(on, 'a@x.gr', 'u2', row, APP)?.optedIn === false)
ok('άλλη διεύθυνση: όχι', weeklyPrefsOf(on, 'b@x.gr', 'u1', row, APP)?.optedIn === false)
ok('χωρίς λογαριασμό: null', weeklyPrefsOf(null, 'a@x.gr', 'u1', row, APP) === null)
ok('χωρίς κουπόνι: null (καμία σύνοψη χωρίς τρόπο να σταματήσει)', weeklyPrefsOf(on, 'a@x.gr', 'u1', [{ unsubscribe_token: '' }], APP) === null)

// ── Οι κεφαλίδες ενός πατήματος ────────────────────────────────────────────
{
  const h = listUnsubscribeHeaders(`${APP}/unsubscribe/tok-1?only=weekly`)
  ok('RFC 8058 για τη σύνοψη: one-click με το ίδιο εύρος', h?.['List-Unsubscribe'] === `<${APP}/unsubscribe/tok-1/one-click?only=weekly>`)
  ok('τα ενημερωτικά όπως πριν', listUnsubscribeHeaders(`${APP}/unsubscribe/tok-1`)?.['List-Unsubscribe'] === `<${APP}/unsubscribe/tok-1/one-click>`)
  ok('άλλο ερώτημα: καμία κεφαλίδα', listUnsubscribeHeaders(`${APP}/unsubscribe/tok-1?x=1`) === undefined)
}

// ── Το πρότυπο ─────────────────────────────────────────────────────────────
for (const [lang, set] of [['el', DIGESTS], ['en', DIGESTS_EN]] as const) {
  const fn = set[WEEKLY_DIGEST_COPY_ID]
  ok(`${lang}: υπάρχει πρότυπο`, typeof fn === 'function')
  if (!fn) continue
  const out = fn({
    appUrl: APP, unsubUrl: `${APP}/unsubscribe/tok-1?only=weekly`,
    digestItems: [
      { title: 'Ενοίκιο Νοεμβρίου · Κυψέλη', detail: '450', href: `${APP}/dashboard?tab=tenant#tenant/p1` },
      { title: 'Ξένο', href: 'https://evil.example/x' },
      { title: '<b>x</b>', href: `${APP}/dashboard?tab=calendar` },
    ],
  })
  ok(`${lang}: σύνδεσμος της εφαρμογής ανά γραμμή`, !!out && out.html.includes(`href="${APP}/dashboard?tab=tenant#tenant/p1"`))
  ok(`${lang}: ξένος σύνδεσμος δεν γίνεται σύνδεσμος`, !!out && !out.html.includes('evil.example'))
  ok(`${lang}: ο τίτλος διαφεύγει`, !!out && !out.html.includes('<b>x</b>'))
  ok(`${lang}: απεγγραφή στο υποσέλιδο`, !!out && out.html.includes(`${APP}/unsubscribe/tok-1?only=weekly`))
  ok(`${lang}: το θέμα λέει πόσα`, !!out && out.subject.includes('3'))
}

console.log(`weeklyConsent.test.ts: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)

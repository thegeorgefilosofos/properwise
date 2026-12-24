// npx tsx supabase/functions/_shared/mydataContract.test.ts
//
// ═══════════════════════════════════════════════════════════════════════════
// myDATA: ΣΥΜΒΟΛΑΙΟ ΜΕ ΤΗΝ ΑΑΔΕ ΚΑΙ ΜΕ ΤΟΝ ΥΠΟΛΟΙΠΟ ΚΩΔΙΚΑ (έλεγχος 23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης ρώτησε «λέμε άντληση, myDATA, REST API από τον λογιστή, αλλά δεν
// τα έχουμε τεστάρει». Το mydata.test.ts και το mydataEngine.test.ts ελέγχουν
// την ανάγνωση και τη σειρά των βημάτων. Εδώ μένουν όσα ζουν ΑΝΑΜΕΣΑ σε δύο
// μέρη και θα μπορούσαν να αποκλίνουν σιωπηλά:
//   1. Το ΑΦΜ: τρεις υλοποιήσεις του ψηφίου ελέγχου (συνάρτηση άκρου, εφαρμογή
//      `lib/core/greek.ts`, βάση `private.mydata_afm_ok`). Ενα ΑΦΜ που η οθόνη
//      δέχεται και η συνάρτηση απορρίπτει γίνεται «no_afm» χωρίς εξήγηση.
//   2. Τα μηδενικά μπροστά: το ΑΦΜ είναι κείμενο εννέα ψηφίων, ποτέ αριθμός.
//   3. Οι παράμετροι της RequestDocs (§4.2): `maxMark` του δεύτερου περάσματος.
//   4. Η αλλαγή χρονιάς και η αλλαγή ώρας στην Αθήνα.
//   5. Σφάλματα της ΑΑΔΕ με πολλούς κωδικούς και ο 105 ανάμεσά τους.
//
// Κανένα ΑΦΜ εδώ δεν είναι γραμμένο ως έγκυρο: όπου χρειάζεται, φτιάχνεται τη
// στιγμή της δοκιμής από οκτώ ψηφία και το ψηφίο ελέγχου.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync, readdirSync } from 'node:fs'
import {
  requestDocsUrl, parseRequestedDoc, athensIso, firstWindowStart, aadeDate, toInboxDoc, probeUrl, aadeHeaders,
} from './mydata.ts'
import { isValidAfm } from '../../../lib/core/greek.ts'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }

/** Οκτώ ψηφία και το ψηφίο ελέγχου της ΑΑΔΕ. */
const withCheck = (eight: string): string => {
  let sum = 0
  for (let i = 0; i < 8; i++) sum += Number(eight[i]) * 2 ** (8 - i)
  return eight + String((sum % 11) % 10)
}

/** Δέχεται η συνάρτηση άκρου το ΑΦΜ; (requestDocsUrl πετά `bad_afm` αλλιώς.) */
const edgeAccepts = (afm: string): boolean => {
  try {
    requestDocsUrl('https://example.invalid', { mark: '0', entityVatNumber: afm, dateFrom: '2026-01-01', dateTo: '2026-01-02' })
    return true
  } catch (e) { return (e as Error).message === 'bad_afm' ? false : (() => { throw e })() }
}

// ── 1. ΙΔΙΟ ΨΗΦΙΟ ΕΛΕΓΧΟΥ ΣΕ ΣΥΝΑΡΤΗΣΗ ΑΚΡΟΥ ΚΑΙ ΕΦΑΡΜΟΓΗ ─────────────────────
{
  // Ντετερμινιστική σειρά (LCG): ίδια αποτελέσματα σε κάθε τρέξιμο.
  let seed = 20261223
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  let differ = 0, valid = 0
  for (let n = 0; n < 20000; n++) {
    const s = String(Math.floor(rnd() * 1e9)).padStart(9, '0')
    const a = edgeAccepts(s), b = isValidAfm(s)
    if (a !== b) differ++
    if (a) valid++
  }
  ok('ΑΦΜ: συνάρτηση άκρου και lib/core/greek συμφωνούν σε 20.000 εννιαψήφια', differ === 0)
  // Ενα στα έντεκα περίπου περνά (το ψηφίο ελέγχου 0 μαζεύει και το υπόλοιπο 10).
  ok('ΑΦΜ: το ποσοστό των έγκυρων είναι γύρω στο 1/10', valid > 1500 && valid < 2600)

  const lead = withCheck('01234567')
  ok('ΑΦΜ με μηδενικό μπροστά: έγκυρο και στα δύο', edgeAccepts(lead) && isValidAfm(lead))
  const u = new URL(requestDocsUrl('https://example.invalid', { mark: '0', entityVatNumber: lead, dateFrom: '2026-01-01', dateTo: '2026-01-02' }))
  ok('ΑΦΜ με μηδενικό μπροστά: φεύγει με τα εννέα ψηφία του, όχι ως αριθμός', u.searchParams.get('entityVatNumber') === lead && lead.length === 9 && lead[0] === '0')
  ok('ΑΦΜ οκτώ ψηφίων (χαμένο μηδενικό): απορρίπτεται, δεν συμπληρώνεται', !edgeAccepts(lead.slice(1)))
  ok('ΑΦΜ 000000000: απορρίπτεται και στα δύο', !edgeAccepts('000000000') && !isValidAfm('000000000'))
  const good = withCheck('09900001')
  const wrong = good.slice(0, 8) + String((Number(good[8]) + 1) % 10)
  ok('λάθος ψηφίο ελέγχου: απορρίπτεται', !edgeAccepts(wrong) && !isValidAfm(wrong))
  // Η εφαρμογή καθαρίζει κενά, τελείες και παύλες πριν ελέγξει· η συνάρτηση
  // άκρου δέχεται μόνο το καθαρό (η βάση το καθαρίζει με `mydata_clean_afm`).
  const spaced = `${good.slice(0, 3)} ${good.slice(3, 6)} ${good.slice(6)}`
  ok('ΑΦΜ με κενά: η εφαρμογή το δέχεται, η συνάρτηση άκρου μόνο καθαρό', isValidAfm(spaced) && !edgeAccepts(spaced))
  ok('ΑΦΜ με πρόθεμα EL: απορρίπτεται και στα δύο (στο myDATA το ελληνικό ΑΦΜ γράφεται χωρίς πρόθεμα)', !edgeAccepts('EL' + good) && !isValidAfm('EL' + good))
}

// ── 1β. Η ΒΑΣΗ ΜΕ ΤΑ ΙΔΙΑ ΒΑΡΗ (private.mydata_afm_ok) ────────────────────────
// Η μετανάστευση δεν τρέχει εδώ· ελέγχεται ότι η ΤΕΛΕΥΤΑΙΑ ορισμός της
// συνάρτησης έχει τα βάρη 2^8 … 2^1, το «% 11 % 10» και αποκλείει το 000000000.
{
  const dir = 'supabase/migrations'
  const files = readdirSync(dir).filter(f => f.endsWith('.sql')).sort()
  let last = ''
  for (const f of files) {
    const sql = readFileSync(`${dir}/${f}`, 'utf8')
    const m = /create or replace function private\.mydata_afm_ok\([\s\S]*?\$\$([\s\S]*?)\$\$/i.exec(sql)
    if (m) last = m[1]
  }
  const weights = [...last.matchAll(/substr\(p,(\d),1\)::int \* (\d+)/g)].map(m => [Number(m[1]), Number(m[2])])
  ok('βάση: βρέθηκε η private.mydata_afm_ok', last.length > 0)
  ok('βάση: βάρη 256…2 στα ψηφία 1…8', weights.length === 8 && weights.every(([pos, w], i) => pos === i + 1 && w === 2 ** (8 - i)))
  ok('βάση: «% 11 % 10» και ένατο ψηφίο', /% 11 % 10/.test(last) && /substr\(p,9,1\)::int/.test(last))
  ok('βάση: εννέα ψηφία και όχι 000000000', /\^\[0-9\]\{9\}\$/.test(last) && /<> '000000000'/.test(last))
}

// ── 2. RequestDocs: maxMark (§4.2), ΜΟΝΟ ΑΡΙΘΜΟΣ ─────────────────────────────
{
  const afm = withCheck('09900001')
  const base = { mark: '7', entityVatNumber: afm, dateFrom: '2025-01-01', dateTo: '2026-12-23' }
  const u = new URL(requestDocsUrl('https://example.invalid', { ...base, maxMark: '400001000000191' }))
  ok('maxMark: φεύγει όταν δίνεται', u.searchParams.get('maxMark') === '400001000000191' && u.searchParams.get('mark') === '7')
  const plain = new URL(requestDocsUrl('https://example.invalid', base))
  ok('maxMark: δεν φεύγει χωρίς τιμή (πρώτο πέρασμα)', !plain.searchParams.has('maxMark'))
  ok('maxMark: null ισοδυναμεί με απουσία', !new URL(requestDocsUrl('https://example.invalid', { ...base, maxMark: null })).searchParams.has('maxMark'))
  let threw = false
  try { requestDocsUrl('https://example.invalid', { ...base, maxMark: '1&mark=0' }) } catch { threw = true }
  ok('maxMark: κείμενο που δεν είναι ΜΑΡΚ δεν φεύγει ποτέ', threw)
}

// ── 3. ΑΛΛΑΓΗ ΧΡΟΝΙΑΣ ΚΑΙ ΑΛΛΑΓΗ ΩΡΑΣ, ΩΡΑ ΑΘΗΝΑΣ ─────────────────────────────
{
  // 31/12/2026 22:30 UTC είναι ήδη 01/01/2027 00:30 στην Αθήνα (UTC+2).
  const nye = new Date('2026-12-31T22:30:00Z')
  ok('αλλαγή χρονιάς: η «σημερινή» μέρα είναι της Αθήνας, όχι της UTC', athensIso(nye) === '2027-01-01')
  ok('αλλαγή χρονιάς: το dateTo φεύγει 01/01/2027', aadeDate(athensIso(nye)) === '01/01/2027')
  ok('αλλαγή χρονιάς: νέα άδεια από 1/1 της προηγούμενης χρονιάς (2026), όχι 2025', firstWindowStart(nye) === '2026-01-01')
  ok('λίγο πριν: 31/12 21:59 UTC είναι ακόμη 31/12 στην Αθήνα', athensIso(new Date('2026-12-31T21:59:00Z')) === '2026-12-31')
  // Θερινή ώρα (29/03/2026, 03:00 → 04:00 Αθήνας): 00:30 UTC είναι 03:30 Αθήνας.
  ok('θερινή ώρα: η μέρα μένει σωστή στην αλλαγή', athensIso(new Date('2026-03-29T00:30:00Z')) === '2026-03-29')
  ok('χειμερινή ώρα (25/10/2026): 21:30 UTC είναι 23:30 της ίδιας μέρας', athensIso(new Date('2026-10-25T21:30:00Z')) === '2026-10-25')
  ok('χειμερινή ώρα: 22:30 UTC είναι η επόμενη μέρα', athensIso(new Date('2026-10-25T22:30:00Z')) === '2026-10-26')
}

// ── 4. ΣΦΑΛΜΑΤΑ ΤΗΣ ΑΑΔΕ ΜΕ ΠΟΛΛΟΥΣ ΚΩΔΙΚΟΥΣ ─────────────────────────────────
{
  const doc = (codes: string[]) => `<?xml version="1.0" encoding="utf-8"?><ResponseDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0"><response><statusCode>ValidationError</statusCode><errors>${
    codes.map(c => `<error><message>κείμενο με ΑΦΜ που δεν πρέπει να βγει</message><code>${c}</code></error>`).join('')}</errors></response></ResponseDoc>`
  const r = parseRequestedDoc(doc(['101', '105']))
  ok('ResponseDoc με δύο σφάλματα: και οι δύο κωδικοί, με τη σειρά', !r.ok && r.error === 'aade_error' && (r.aadeCodes ?? []).join(',') === '101,105')
  ok('ResponseDoc: το κείμενο του μηνύματος δεν περνά ποτέ', !JSON.stringify(r).includes('κείμενο'))
  const many = parseRequestedDoc(doc(Array.from({ length: 25 }, (_, i) => String(100 + i))))
  ok('ResponseDoc: ως δέκα κωδικοί', !many.ok && (many.aadeCodes ?? []).length === 10)
  const junk = parseRequestedDoc(doc(['abc', '1234567']))
  ok('ResponseDoc: κωδικός που δεν είναι αριθμός ως έξι ψηφία αγνοείται', !junk.ok && (junk.aadeCodes ?? []).length === 0)
}

// ── 5. ΤΟ ΑΦΜ ΤΟΥ ΛΗΠΤΗ ΣΥΓΚΡΙΝΕΤΑΙ ΩΣ ΚΕΙΜΕΝΟ, ΜΕ ΤΑ ΜΗΔΕΝΙΚΑ ΤΟΥ ─────────────
{
  const me = withCheck('01234567')
  const issuer = withCheck('09900004')
  const xml = (counterpart: string) => `<RequestedDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0"><invoicesDoc><invoice><mark>500</mark>` +
    `<issuer><vatNumber>${issuer}</vatNumber><country>GR</country><branch>0</branch></issuer>` +
    `<counterpart><vatNumber>${counterpart}</vatNumber><country>GR</country><branch>0</branch></counterpart>` +
    `<invoiceHeader><series>Α</series><aa>1</aa><issueDate>2026-12-01</issueDate><invoiceType>2.1</invoiceType><currency>EUR</currency></invoiceHeader>` +
    `<invoiceSummary><totalNetValue>10.00</totalNetValue><totalVatAmount>2.40</totalVatAmount><totalWithheldAmount>0.00</totalWithheldAmount>` +
    `<totalFeesAmount>0.00</totalFeesAmount><totalStampDutyAmount>0.00</totalStampDutyAmount><totalOtherTaxesAmount>0.00</totalOtherTaxesAmount>` +
    `<totalDeductionsAmount>0.00</totalDeductionsAmount><totalGrossValue>12.40</totalGrossValue></invoiceSummary></invoice></invoicesDoc></RequestedDoc>`
  const p = parseRequestedDoc(xml(me))
  ok('λήπτης με μηδενικό μπροστά: διαβάζεται ως κείμενο', p.ok && p.invoices[0].counterpartAfm === me)
  ok('λήπτης με μηδενικό μπροστά: γίνεται δαπάνη του σωστού ΑΦΜ', p.ok && toInboxDoc(p.invoices[0], me).kind === 'doc')
  const stripped = parseRequestedDoc(xml(me.slice(1)))
  ok('λήπτης χωρίς το μηδενικό: ΔΕΝ ταιριάζει (κανένα «περίπου ίδιο» ΑΦΜ)', stripped.ok && toInboxDoc(stripped.invoices[0], me).kind === 'skip')
}

// ── 6. ΟΝΟΜΑΤΑ ΚΑΙ ΚΕΦΑΛΙΔΕΣ ΟΠΩΣ ΤΑ ΓΡΑΦΕΙ Η v2.0.2 ───────────────────────────
// Πίνακας παραμέτρων της RequestDocs (§4.2.6, σελ. 18) και κεφαλίδες (§4.1.2,
// σελ. 11). Ενα όνομα που δεν είναι εκεί η ΑΑΔΕ το αγνοεί σιωπηλά («αναζήτηση
// για όλες τις πιθανές τιμές», παρατήρηση 2): δεν βγαίνει σφάλμα, βγαίνουν
// ΑΛΛΑ αποτελέσματα. Γι' αυτό ελέγχεται κάθε όνομα που φεύγει.
{
  const SPEC_PARAMS = new Set(['mark', 'entityVatNumber', 'dateFrom', 'dateTo', 'receiverVatNumber', 'invType', 'maxMark', 'nextPartitionKey', 'nextRowKey'])
  const afm = withCheck('09900001')
  const urls = [
    requestDocsUrl('https://mydataapidev.aade.gr', { mark: '7', entityVatNumber: afm, dateFrom: '2025-01-01', dateTo: '2026-12-23', maxMark: '9', next: { partitionKey: 'p', rowKey: 'r' } }),
    requestDocsUrl('https://mydatapi.aade.gr/myDATA', { mark: '0', entityVatNumber: afm, dateFrom: '2025-01-01', dateTo: '2025-01-01', own: true }),
    probeUrl('https://mydataapidev.aade.gr', '2026-12-24'),
  ].map(s => new URL(s))
  const unknown = urls.flatMap(u => [...u.searchParams.keys()].filter(k => !SPEC_PARAMS.has(k)))
  ok(`RequestDocs: κάθε παράμετρος υπάρχει στον πίνακα του §4.2.6 (άγνωστες: ${unknown.join(', ') || 'καμία'})`, unknown.length === 0)
  ok('RequestDocs: η mark (η μόνη υποχρεωτική) φεύγει πάντα', urls.every(u => u.searchParams.has('mark')))
  // Παρατήρηση 3 (σελ. 18–19): μόνο το ένα από dateFrom/dateTo σημαίνει «μόνο εκείνη
  // τη μέρα». Φεύγουν πάντα και τα δύο, ώστε το εύρος να είναι αυτό που εννοούμε.
  ok('RequestDocs: dateFrom και dateTo φεύγουν πάντα μαζί, dd/MM/yyyy', urls.every(u => /^\d{2}\/\d{2}\/\d{4}$/.test(u.searchParams.get('dateFrom') ?? '') && /^\d{2}\/\d{2}\/\d{4}$/.test(u.searchParams.get('dateTo') ?? '')))
  ok('RequestDocs: δοκιμαστικό στη ρίζα, παραγωγή κάτω από /myDATA (σελ. 18–19)',
    urls[0].pathname === '/RequestDocs' && urls[0].host === 'mydataapidev.aade.gr' && urls[1].pathname === '/myDATA/RequestDocs' && urls[1].host === 'mydatapi.aade.gr')
  ok('RequestDocs: χωρίς entityVatNumber όταν καλεί ο ίδιος (σελ. 17–18)', !urls[1].searchParams.has('entityVatNumber') && urls[0].searchParams.get('entityVatNumber') === afm)
  const h = Object.keys(aadeHeaders('u', 'k')).map(k => k.toLowerCase())
  ok('κεφαλίδες: aade-user-id και ocp-apim-subscription-key (§4.1.2)', h.includes('aade-user-id') && h.includes('ocp-apim-subscription-key'))
}

console.log(`mydataContract: ${pass} ✓ · ${fail} ✗`)
if (fail) process.exit(1)

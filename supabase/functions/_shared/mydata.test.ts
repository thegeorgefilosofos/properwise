// npx tsx supabase/functions/_shared/mydata.test.ts
//
// Ο ΣΥΓΧΡΟΝΙΣΜΟΣ myDATA ΜΕΣΩ ΛΟΓΙΣΤΗ: ΟΣΑ ΚΡΙΝΟΥΝ, ΧΩΡΙΣ ΔΙΚΤΥΟ ΚΑΙ ΧΩΡΙΣ ΒΑΣΗ.
//
// Η συνάρτηση `mydata-sync` τρέχει σε Deno. Ο,τι αποφασίζει (ανάγνωση του XML,
// αντιστοίχιση σε δαπάνη, ακυρώσεις, σφάλματα της ΑΑΔΕ, ο κανόνας των 12 ωρών)
// ζει στο mydata.ts και δοκιμάζεται εδώ με τα δείγματα του mydataFixtures/.
//
// ΤΑ ΔΕΙΓΜΑΤΑ. Γραμμένα πάνω στο επίσημο σχήμα της ΑΑΔΕ (requestedInvoicesDoc
// v2.0.2, RequestedDoc / AadeBookInvoiceType / CancelledInvoiceType) και
// επικυρωμένα με `xmllint --schema requestedInvoicesDoc-v2.0.2.xsd` πριν
// μπουν εδώ. Τα ΑΦΜ είναι δοκιμαστικά με σωστό ψηφίο ελέγχου, κανένα πραγματικό.
import { readFileSync, existsSync } from 'node:fs'
import {
  parseRequestedDoc, toInboxDoc, amountToCents, classifyHttp, retryDelayMs,
  mydataBase, requestDocsUrl, aadeDate, firstWindowStart, maxMark, EXPENSE_TYPES, CREDIT_TYPES,
  MAX_XML_BYTES, safeErrorCode, probeUrl, aadeHeaders,
} from './mydata.ts'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }
const fx = (f: string) => readFileSync(new URL(`./mydataFixtures/${f}`, import.meta.url), 'utf8')

const CLIENT = '099000013'

// ── 1. ΑΝΑΓΝΩΣΗ: ΤΑ ΔΕΙΓΜΑΤΑ ΤΟΥ ΣΧΗΜΑΤΟΣ ─────────────────────────────────────
const p1 = parseRequestedDoc(fx('page1.xml'))
ok('σελίδα 1: διαβάζεται', p1.ok)
if (p1.ok) {
  ok('σελίδα 1: δύο παραστατικά', p1.invoices.length === 2)
  ok('σελίδα 1: κανένα άκυρο', p1.invalid === 0)
  ok('σελίδα 1: συνέχεια με nextPartitionKey/nextRowKey', p1.next?.partitionKey === '099000013-2026-11' && p1.next?.rowKey === '400001000000102')
  const a = p1.invoices[0]
  ok('ΜΑΡΚ ως κείμενο, χωρίς απώλεια ψηφίων', a.mark === '400001000000101')
  ok('εκδότης: ΑΦΜ', a.issuerAfm === '099000037')
  // Εκδότης στην Ελλάδα: η επωνυμία «δεν γίνεται αποδεκτή» (v2.0.2 §5.1 παρ. 3,
  // σελ. 33), άρα δεν έρχεται ποτέ. Το όνομα του παρόχου βγαίνει από το μητρώο μας.
  ok('εκδότης ημεδαπής: χωρίς επωνυμία (§5.1 παρ. 3)', a.issuerName === null)
  ok('λήπτης: ΑΦΜ', a.counterpartAfm === CLIENT)
  ok('τύπος 2.1', a.invoiceType === '2.1')
  ok('σειρά και αριθμός', a.series === 'Α' && a.aa === '101')
  ok('ημερομηνία έκδοσης όπως ήρθε', a.issueDate === '2026-11-02')
  ok('καθαρό σε λεπτά', a.netCents === 10000)
  ok('ΦΠΑ σε λεπτά', a.vatCents === 2400)
  ok('μικτό σε λεπτά', a.grossCents === 12400)
  const b = p1.invoices[1]
  ok('χωρίς όνομα εκδότη: null, όχι κενό κείμενο', b.issuerName === null)
  ok('88.5 γίνεται 8850 λεπτά (όχι 8849)', b.grossCents === 8850)
  ok('71.37 γίνεται 7137 λεπτά', b.netCents === 7137)
  ok('17.13 γίνεται 1713 λεπτά', b.vatCents === 1713)
  ok('το μικτό είναι της ΑΑΔΕ, όχι καθαρό + ΦΠΑ', b.grossCents === 8850 && b.netCents + b.vatCents === 8850)
}

const p2 = parseRequestedDoc(fx('page2.xml'))
ok('σελίδα 2: διαβάζεται', p2.ok)
if (p2.ok) {
  ok('σελίδα 2: τελευταία, χωρίς συνέχεια', p2.next === null)
  ok('σελίδα 2: τέσσερα παραστατικά', p2.invoices.length === 4)
  ok('σελίδα 2: μία ακύρωση', p2.cancellations.length === 1)
  ok('ακύρωση: ΜΑΡΚ ακυρωμένου', p2.cancellations[0]?.invoiceMark === '400001000000102')
  ok('ακύρωση: ΜΑΡΚ ακύρωσης', p2.cancellations[0]?.cancellationMark === '400001000000191')
  ok('ακύρωση: ημερομηνία', p2.cancellations[0]?.cancellationDate === '2026-11-22')
  ok('cancelledByMark διαβάζεται', p2.invoices[1].cancelledByMark === '400001000000190')
  ok('selfPricing διαβάζεται', p2.invoices[2].selfPricing === true)
  ok('οι τρόποι πληρωμής αγνοούνται (ελαχιστοποίηση)', !('payments' in (p2 as object)))
}

const pe = parseRequestedDoc(fx('empty.xml'))
ok('άδειο RequestedDoc: έγκυρο, μηδέν παραστατικά', pe.ok && pe.invoices.length === 0 && pe.cancellations.length === 0 && pe.next === null)

// ── 2. ΑΝΑΓΝΩΣΗ: ΟΤΙ ΔΕΝ ΕΙΝΑΙ RequestedDoc ΑΠΟΡΡΙΠΤΕΤΑΙ, ΧΩΡΙΣ ΝΑ ΣΚΑΣΕΙ ─────
const bad = (name: string, xml: string, code?: string) => {
  let r: ReturnType<typeof parseRequestedDoc> | null = null
  try { r = parseRequestedDoc(xml) } catch { ok(`${name}: δεν πετά εξαίρεση`, false); return }
  ok(`${name}: απορρίπτεται`, !!r && !r.ok)
  if (code && r && !r.ok) ok(`${name}: λόγος ${code}`, r.error === code)
}
bad('κενό κείμενο', '', 'empty')
bad('μόνο κενά', '   \n  ', 'empty')
bad('σπασμένο XML', '<RequestedDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0"><invoicesDoc>', 'malformed')
bad('σελίδα σφάλματος του CDN', '<H1>Access Denied</H1>', 'unexpected_root')
bad('ResponseDoc αντί RequestedDoc', fx('response-error.xml'), 'aade_error')
bad('ξένος χώρος ονομάτων', '<RequestedDoc xmlns="http://evil.example/ns"/>', 'unexpected_root')
bad('DOCTYPE (XXE / entity bomb)', '<?xml version="1.0"?><!DOCTYPE r [<!ENTITY a "aaaa">]><RequestedDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0"/>', 'doctype')
bad('άγνωστο στοιχείο στην κορυφή', '<RequestedDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0"><surprise/></RequestedDoc>', 'unknown_element')
bad('άγνωστη οντότητα', '<RequestedDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0"><continuationToken><nextPartitionKey>&foo;</nextPartitionKey><nextRowKey>x</nextRowKey></continuationToken></RequestedDoc>', 'malformed')
bad('υπερβολικό μέγεθος', '<RequestedDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0">' + ' '.repeat(MAX_XML_BYTES + 1) + '</RequestedDoc>', 'too_large')
bad('υπερβολικό βάθος', '<RequestedDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0">' + '<a>'.repeat(200) + '</a>'.repeat(200) + '</RequestedDoc>', 'malformed')
bad('ασυμφωνία ετικετών', '<RequestedDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0"><invoicesDoc></cancelledInvoicesDoc></RequestedDoc>', 'malformed')
bad('συνέχεια χωρίς nextRowKey', '<RequestedDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0"><continuationToken><nextPartitionKey>a</nextPartitionKey></continuationToken></RequestedDoc>', 'invalid_token')

// Ενα κακό παραστατικό δεν ρίχνει τη σελίδα: μετριέται ως άκυρο και δεν γράφεται.
const swap = (from: string, to: string) => fx('page1.xml').replace(from, to)
const badInv = (name: string, xml: string) => {
  const r = parseRequestedDoc(xml)
  ok(`${name}: η σελίδα διαβάζεται`, r.ok)
  if (r.ok) ok(`${name}: ένα άκυρο, ένα έγκυρο`, r.invalid === 1 && r.invoices.length === 1)
}
badInv('τρία δεκαδικά', swap('<totalGrossValue>124.00</totalGrossValue>', '<totalGrossValue>124.001</totalGrossValue>'))
badInv('αρνητικό ποσό', swap('<totalVatAmount>24.00</totalVatAmount>', '<totalVatAmount>-24.00</totalVatAmount>'))
badInv('ποσό με κόμμα', swap('<totalNetValue>100.00</totalNetValue>', '<totalNetValue>100,00</totalNetValue>'))
badInv('ποσό σε εκθετική μορφή', swap('<totalNetValue>100.00</totalNetValue>', '<totalNetValue>1e2</totalNetValue>'))
badInv('λείπει το μικτό', swap('<totalGrossValue>124.00</totalGrossValue>', ''))
badInv('ΜΑΡΚ με γράμματα', swap('<mark>400001000000101</mark>', '<mark>4000x1</mark>'))
badInv('λείπει ο ΜΑΡΚ', swap('<mark>400001000000101</mark>', ''))
badInv('ανύπαρκτη ημερομηνία', swap('<issueDate>2026-11-02</issueDate>', '<issueDate>2026-02-30</issueDate>'))
badInv('άγνωστος τύπος', swap('<invoiceType>2.1</invoiceType>', '<invoiceType>99.9</invoiceType>'))
badInv('διπλό μικτό', swap('<totalGrossValue>124.00</totalGrossValue>', '<totalGrossValue>124.00</totalGrossValue><totalGrossValue>1.00</totalGrossValue>'))

// H1: το άκυρο δεν πετιέται. Επιστρέφει ΜΑΡΚ (όταν διαβάζεται) και αιτία ως κωδικό.
{
  const q = (xml: string) => { const r = parseRequestedDoc(xml); return r.ok && Array.isArray(r.quarantine) ? r.quarantine : null }
  const t = q(swap('<invoiceType>2.1</invoiceType>', '<invoiceType>99.9</invoiceType>'))
  ok('H1 καραντίνα: άγνωστος τύπος με ΜΑΡΚ και αιτία', t !== null && t.length === 1 && t[0]?.mark === '400001000000101' && t[0]?.reason === 'invoice_type')
  const n = q(swap('<totalVatAmount>24.00</totalVatAmount>', '<totalVatAmount>-24.00</totalVatAmount>'))
  ok('H1 καραντίνα: αρνητικό ποσό', n !== null && n[0]?.mark === '400001000000101' && n[0]?.reason === 'total_vat_amount')
  const m = q(swap('<mark>400001000000101</mark>', '<mark>4000x1</mark>'))
  ok('H1 καραντίνα: ΜΑΡΚ που δεν διαβάζεται γίνεται null, όχι το κείμενό του', m !== null && m[0]?.mark === null && m[0]?.reason === 'mark')
  const d = q(swap('<totalGrossValue>124.00</totalGrossValue>', '<totalGrossValue>124.00</totalGrossValue><totalGrossValue>1.00</totalGrossValue>'))
  ok('H1 καραντίνα: διπλό στοιχείο', d !== null && d[0]?.reason === 'total_gross_value')
}

// ── 3. ΠΟΣΑ: ΑΚΕΡΑΙΑ ΛΕΠΤΑ ΑΠΟ ΚΕΙΜΕΝΟ, ΠΟΤΕ ΑΠΟ ΚΙΝΗΤΗ ΥΠΟΔΙΑΣΤΟΛΗ ──────────────
ok('0 → 0', amountToCents('0') === 0)
ok('0.1 → 10', amountToCents('0.1') === 10)
ok('0.29 → 29 (όχι 28,999…)', amountToCents('0.29') === 29)
ok('1.005 → null (τρία δεκαδικά)', amountToCents('1.005') === null)
ok('9999999999999.99 → όριο του AmountType', amountToCents('9999999999999.99') === 999999999999999)
ok('14 ακέραια ψηφία → null (totalDigits 15)', amountToCents('99999999999999.9') === null)
ok('κενό → null', amountToCents('') === null)
ok('+5 → null', amountToCents('+5') === null)
ok('κενά γύρω επιτρέπονται (xs:decimal collapse)', amountToCents(' 12.40 ') === 1240)

// Επωνυμία εκδότη (μόνο εκτός Ελλάδας, §5.1 παρ. 3): οντότητες XML και κενά.
{
  const r = parseRequestedDoc(fx('page1.xml')
    .replace('<country>GR</country>', '<country>CY</country>')
    .replace('<branch>0</branch>', '<branch>0</branch>\n        <name>Ηλεκτρική   Ενέργεια &amp; Δίκτυα Α.Ε.</name>'))
  ok('εκδότης αλλοδαπής: επωνυμία με οντότητα &amp; και συμπτυγμένα κενά', r.ok && r.invoices[0].issuerName === 'Ηλεκτρική Ενέργεια & Δίκτυα Α.Ε.')
  const d = r.ok ? toInboxDoc(r.invoices[0], CLIENT) : null
  ok('εκδότης αλλοδαπής: η επωνυμία φτάνει στη γραμμή', !!d && d.kind === 'doc' && d.counterpartName === 'Ηλεκτρική Ενέργεια & Δίκτυα Α.Ε.')
}

// ── 4. ΑΝΤΙΣΤΟΙΧΙΣΗ ΣΕ ΔΑΠΑΝΗ ──────────────────────────────────────────────────
if (p1.ok && p2.ok) {
  const a = toInboxDoc(p1.invoices[0], CLIENT)
  ok('2.1 προς τον πελάτη: γίνεται δαπάνη', a.kind === 'doc')
  if (a.kind === 'doc') {
    ok('το μικτό μένει όπως το έδωσε η ΑΑΔΕ', a.grossCents === 12400 && a.vatCents === 2400 && a.netCents === 10000)
    ok('όχι πιστωτικό', a.credit === false)
    ok('όχι ακυρωμένο', a.cancelled === false)
    ok('αντισυμβαλλόμενος: ο εκδότης', a.counterpartAfm === '099000037' && a.counterpartName === null)
    ok('τίτλος με τύπο, σειρά και αριθμό', a.title === 'Τιμολόγιο Παροχής Υπηρεσιών Α 101')
  }
  const credit = toInboxDoc(p2.invoices[0], CLIENT)
  ok('5.1: πιστωτικό', credit.kind === 'doc' && credit.credit === true)
  ok('5.1: ποσά θετικά όπως στην ΑΑΔΕ, το πρόσημο το λέει η σημαία', credit.kind === 'doc' && credit.grossCents === 1240)
  const cancelled = toInboxDoc(p2.invoices[1], CLIENT)
  ok('cancelledByMark: σημειώνεται ακυρωμένο', cancelled.kind === 'doc' && cancelled.cancelled === true && cancelled.cancellationMark === '400001000000190')
  const self = toInboxDoc(p2.invoices[2], CLIENT)
  ok('αυτοτιμολόγηση από τον ίδιο τον πελάτη: όχι δαπάνη', self.kind === 'skip')
  const title = toInboxDoc(p2.invoices[3], CLIENT)
  ok('3.1 τίτλος κτήσης: όχι δαπάνη του πελάτη', title.kind === 'skip' && title.reason === 'type')
  const other = toInboxDoc(p1.invoices[0], '099000025')
  ok('παραστατικό άλλου λήπτη: ποτέ στον πελάτη', other.kind === 'skip' && other.reason === 'not_counterpart')
  const usd = toInboxDoc({ ...p1.invoices[0], currency: 'USD' }, CLIENT)
  ok('ξένο νόμισμα: δεν μπαίνει με λάθος ποσό', usd.kind === 'skip' && usd.reason === 'currency')
  const selfIssued = toInboxDoc({ ...p1.invoices[0], issuerAfm: CLIENT }, CLIENT)
  ok('εκδότης ο ίδιος ο πελάτης: όχι δαπάνη', selfIssued.kind === 'skip' && selfIssued.reason === 'self_issued')
}
// Πολλαπλοί συντελεστές ΦΠΑ: δύο γραμμές (24% και 13%). Η δαπάνη παίρνει τα
// ΣΥΝΟΛΑ του invoiceSummary όπως τα έγραψε ο εκδότης, όχι άθροισμα γραμμών.
{
  const two = fx('page1.xml').replace(
    `<invoiceDetails>
        <lineNumber>1</lineNumber>
        <netValue>100.00</netValue>
        <vatCategory>1</vatCategory>
        <vatAmount>24.00</vatAmount>
      </invoiceDetails>`,
    `<invoiceDetails>
        <lineNumber>1</lineNumber>
        <netValue>60.00</netValue>
        <vatCategory>1</vatCategory>
        <vatAmount>14.40</vatAmount>
      </invoiceDetails>
      <invoiceDetails>
        <lineNumber>2</lineNumber>
        <netValue>40.00</netValue>
        <vatCategory>2</vatCategory>
        <vatAmount>5.20</vatAmount>
      </invoiceDetails>`,
  ).replace('<totalVatAmount>24.00</totalVatAmount>', '<totalVatAmount>19.60</totalVatAmount>')
    .replace('<totalGrossValue>124.00</totalGrossValue>', '<totalGrossValue>119.60</totalGrossValue>')
  const r = parseRequestedDoc(two)
  ok('δύο συντελεστές ΦΠΑ: διαβάζεται', r.ok && r.invalid === 0)
  if (r.ok) ok('δύο συντελεστές ΦΠΑ: τα σύνολα της ΑΑΔΕ (19,60 / 119,60)', r.invoices[0].vatCents === 1960 && r.invoices[0].grossCents === 11960)
}
// Διορθωτικό: το συμπληρωματικό (1.6 / 2.4) προσθέτει, το πιστωτικό (5.x) αφαιρεί.
{
  const r = parseRequestedDoc(fx('page1.xml').replace('<invoiceType>2.1</invoiceType>', '<invoiceType>2.4</invoiceType>'))
  const d = r.ok ? toInboxDoc(r.invoices[0], CLIENT) : null
  ok('συμπληρωματικό 2.4: δαπάνη, όχι πιστωτικό', !!d && d.kind === 'doc' && d.credit === false)
}
// Αλλαγή έτους: παραστατικό της 31/12 που διαβιβάστηκε τον Ιανουάριο κρατά τη
// δική του ημερομηνία (xs:date, χωρίς ώρα και ζώνη), άρα πάει στη σωστή χρήση.
{
  const r = parseRequestedDoc(fx('page1.xml').replace('<issueDate>2026-11-02</issueDate>', '<issueDate>2025-12-31</issueDate>'))
  ok('31/12 μένει 31/12, χωρίς μετατόπιση ζώνης', r.ok && r.invoices[0].issueDate === '2025-12-31')
  ok('και χωρά στο πρώτο παράθυρο του Ιανουαρίου', firstWindowStart(new Date('2026-01-03T09:00:00Z')) <= '2025-12-31')
}

ok('πιστωτικοί τύποι: 5.1, 5.2, 11.4', ['5.1', '5.2', '11.4'].every(t => CREDIT_TYPES.has(t)) && CREDIT_TYPES.size === 3)
ok('κάθε πιστωτικός τύπος είναι και τύπος δαπάνης', [...CREDIT_TYPES].every(t => EXPENSE_TYPES.has(t)))
ok('οι τίτλοι κτήσης και τα δελτία δεν είναι δαπάνη', !EXPENSE_TYPES.has('3.1') && !EXPENSE_TYPES.has('3.2') && !EXPENSE_TYPES.has('9.3'))

// ── 5. ΔΙΠΛΟΤΥΠΑ ΚΑΙ ΣΤΑΔΙΑΚΟΣ ΣΥΓΧΡΟΝΙΣΜΟΣ ────────────────────────────────────
if (p1.ok && p2.ok) {
  const all = [...p1.invoices, ...p1.invoices, ...p2.invoices]
  ok('ο μέγιστος ΜΑΡΚ με BigInt, όχι με λεξικογραφική σύγκριση', maxMark(['99', '100', '7']) === '100')
  ok('ο μέγιστος ΜΑΡΚ των σελίδων', maxMark(all.map(i => i.mark)) === '400001000000113')
  ok('ο μέγιστος ΜΑΡΚ μετρά και τις ακυρώσεις', maxMark([...all.map(i => i.mark), ...p2.cancellations.map(c => c.cancellationMark)]) === '400001000000191')
  ok('κανένας ΜΑΡΚ: μένει ο προηγούμενος', maxMark([], '42') === '42')
}

// ── 6. ΣΦΑΛΜΑΤΑ ΤΗΣ ΑΑΔΕ ────────────────────────────────────────────────────────
const e401 = classifyHttp(401, '')
ok('401: κλειδί που δεν ισχύει, χωρίς επανάληψη', e401.code === 'auth' && !e401.retry && e401.fatal)
const e403 = classifyHttp(403, '<ResponseDoc/>')
ok('403 με σώμα: άρνηση για το ΑΦΜ, χωρίς επανάληψη', e403.code === 'forbidden' && !e403.retry && !e403.fatal)
const e429 = classifyHttp(429, '')
ok('429: όριο ρυθμού, με επανάληψη', e429.code === 'rate' && e429.retry)
for (const s of [500, 502, 503, 504]) {
  const e = classifyHttp(s, '<h1>oops</h1>')
  ok(`${s}: σφάλμα διακομιστή, με επανάληψη`, e.code === 'server' && e.retry)
}
const eEmpty = classifyHttp(200, '')
ok('200 με κενό σώμα: δεν είναι «κανένα παραστατικό»', eEmpty.code === 'empty' && eEmpty.retry)
ok('200 με σώμα: εντάξει', classifyHttp(200, '<RequestedDoc/>').code === 'ok')
ok('400: λάθος αίτημα, χωρίς επανάληψη', classifyHttp(400, fx('response-error.xml')).code === 'bad_request')
ok('άγνωστος κωδικός: όχι επιτυχία', classifyHttp(418, '').code === 'http')

ok('αναμονή: 1, 2, 4 δευτερόλεπτα', retryDelayMs(0, null, 0) === 1000 && retryDelayMs(1, null, 0) === 2000 && retryDelayMs(2, null, 0) === 4000)
ok('αναμονή: ταβάνι 30 δευτερόλεπτα', retryDelayMs(10, null, 0) === 30000)
ok('Retry-After σε δευτερόλεπτα', retryDelayMs(0, '7', 0) === 7000)
ok('Retry-After: ταβάνι 60 δευτερόλεπτα', retryDelayMs(0, '3600', 0) === 60000)
ok('Retry-After σκουπίδι: εκθετική', retryDelayMs(1, 'soon', 0) === 2000)
ok('τυχαία διασπορά έως 250ms', retryDelayMs(0, null, 0.999) >= 1000 && retryDelayMs(0, null, 0.999) < 1250)

// Τα σφάλματα που γράφονται στη βάση είναι ΚΩΔΙΚΟΙ από κλειστό κατάλογο, ποτέ
// κείμενο απάντησης: εκεί μπορεί να βρίσκεται ΑΦΜ, όνομα ή κομμάτι κλειδιού.
ok('γνωστός κωδικός περνά', safeErrorCode('rate') === 'rate')
ok('ελεύθερο κείμενο γίνεται «unknown»', safeErrorCode('Ocp-Apim-Subscription-Key abc123 invalid') === 'unknown')

// ── 7. Ε2: ΚΑΝΕΝΑΣ ΑΥΤΟΜΑΤΟΣ ΚΑΝΟΝΑΣ ────────────────────────────────────────────
// Η άντληση γίνεται μόνο όταν την ξεκινά ο λογιστής (απόφαση ιδιοκτήτη 24/11/2026).
// Ο κανόνας των 12 ωρών δεν υπάρχει πια, ούτε εδώ ούτε στην οθόνη.
ok('Ε2: κανένας κανόνας αυτόματου συγχρονισμού', !existsSync('lib/mydata/autoSync.ts') && !readFileSync('supabase/functions/_shared/mydata.ts', 'utf8').includes('AutoSync'))

// ── 8. ΤΟ ΠΕΡΙΒΑΛΛΟΝ ΚΑΙ ΤΟ ΑΙΤΗΜΑ ──────────────────────────────────────────────
ok('χωρίς ρύθμιση: δοκιμαστικό, ποτέ παραγωγή', mydataBase(undefined, undefined) === 'https://mydataapidev.aade.gr')
ok('dev', mydataBase('dev', undefined) === 'https://mydataapidev.aade.gr')
ok('prod μόνο ρητά', mydataBase('prod', undefined) === 'https://mydatapi.aade.gr/myDATA')
ok('fake μόνο σε localhost', mydataBase('fake', 'http://127.0.0.1:8787') === 'http://127.0.0.1:8787')
ok('fake σε ξένο host: αρνείται', mydataBase('fake', 'https://evil.example') === null)
ok('άγνωστη τιμή: αρνείται', mydataBase('staging', undefined) === null)

ok('ημερομηνία ΑΑΔΕ dd/MM/yyyy', aadeDate('2026-01-05') === '05/01/2026')
ok('πρώτο παράθυρο: 1 Ιανουαρίου της προηγούμενης χρονιάς (Αθήνα)', firstWindowStart(new Date('2026-01-01T00:30:00+02:00')) === '2025-01-01')
const u = new URL(requestDocsUrl('https://mydataapidev.aade.gr', {
  mark: '400001000000101', entityVatNumber: CLIENT, dateFrom: '2025-01-01', dateTo: '2026-11-23',
  next: { partitionKey: 'p k', rowKey: 'r&k' },
}))
ok('RequestDocs: διαδρομή', u.pathname === '/RequestDocs')
ok('RequestDocs: mark', u.searchParams.get('mark') === '400001000000101')
ok('RequestDocs: entityVatNumber', u.searchParams.get('entityVatNumber') === CLIENT)
ok('RequestDocs: ημερομηνίες dd/MM/yyyy', u.searchParams.get('dateFrom') === '01/01/2025' && u.searchParams.get('dateTo') === '23/11/2026')
ok('RequestDocs: συνέχεια κωδικοποιημένη', u.searchParams.get('nextPartitionKey') === 'p k' && u.searchParams.get('nextRowKey') === 'r&k')
ok('RequestDocs: στην παραγωγή κάτω από /myDATA', new URL(requestDocsUrl('https://mydatapi.aade.gr/myDATA', { mark: '0', entityVatNumber: CLIENT, dateFrom: '2026-01-01', dateTo: '2026-01-02' })).pathname === '/myDATA/RequestDocs')
let threw = false
try { requestDocsUrl('https://mydataapidev.aade.gr', { mark: '0', entityVatNumber: '12345', dateFrom: '2026-01-01', dateTo: '2026-01-02' }) } catch { threw = true }
ok('RequestDocs: άκυρο ΑΦΜ δεν φεύγει ποτέ προς την ΑΑΔΕ', threw)

// ΣΥΝΔΕΣΗ ΑΠΟ ΤΟΝ ΙΔΙΟ ΤΟΝ ΙΔΙΟΚΤΗΤΗ (7/12/2026): με το δικό του κλειδί η
// RequestDocs φέρνει τα δικά του χωρίς entityVatNumber (§4.2· FAQ ΑΑΔΕ
// «Εξουσιοδοτήσεις», ερ. 11: κενό = το ΑΦΜ της εγγραφής). Το ΑΦΜ ελέγχεται ακόμη,
// γιατί με αυτό φιλτράρει ο κινητήρας, αλλά δεν φεύγει προς την ΑΑΔΕ.
const own = new URL(requestDocsUrl('https://mydataapidev.aade.gr', {
  mark: '0', entityVatNumber: CLIENT, dateFrom: '2026-01-01', dateTo: '2026-12-07', own: true,
}))
ok('RequestDocs του ίδιου: χωρίς entityVatNumber', !own.searchParams.has('entityVatNumber'))
ok('RequestDocs του ίδιου: mark και ημερομηνίες μένουν', own.searchParams.get('mark') === '0' && own.searchParams.get('dateFrom') === '01/01/2026' && own.searchParams.get('dateTo') === '07/12/2026')
let ownThrew = false
try { requestDocsUrl('https://mydataapidev.aade.gr', { mark: '0', entityVatNumber: '12', dateFrom: '2026-01-01', dateTo: '2026-01-02', own: true }) } catch { ownThrew = true }
ok('RequestDocs του ίδιου: χωρίς έγκυρο ΑΦΜ δεν φεύγει τίποτα', ownThrew)

const pu = new URL(probeUrl('https://mydataapidev.aade.gr/', '2026-11-23'))
ok('έλεγχος κλειδιού: χωρίς ΑΦΜ πελάτη', !pu.searchParams.has('entityVatNumber'))
ok('έλεγχος κλειδιού: ΜΑΡΚ στο ανώτατο, μία ημέρα', pu.searchParams.get('mark') === '9223372036854775806' && pu.searchParams.get('dateFrom') === '23/11/2026' && pu.searchParams.get('dateTo') === '23/11/2026')
ok('έλεγχος κλειδιού: χωρίς διπλή κάθετο', pu.pathname === '/RequestDocs')
const h = aadeHeaders('logistis1', 'K')
ok('κεφαλίδες §4.1', h['aade-user-id'] === 'logistis1' && h['Ocp-Apim-Subscription-Key'] === 'K' && Object.keys(h).length === 3)

// ── Α2: ΤΑ ΣΥΝΟΛΑ ΚΛΕΙΝΟΥΝ ΟΠΩΣ ΤΑ ΔΙΝΕΙ Η ΑΑΔΕ ─────────────────────────────────
// totalGrossValue = καθαρό + ΦΠΑ − παρακρατήσεις + τέλη + χαρτόσημο + λοιποί φόροι
// − κρατήσεις (InvoiceSummaryType). Ο έλεγχος δεν ξαναϋπολογίζει ποσό: μόνο λέει
// αν τα οκτώ σύνολα συμφωνούν, για να μη γίνει αυτόματα κάτι που δεν κλείνει.
{
  const first = (xml: string) => {
    const r = parseRequestedDoc(xml)
    if (!r.ok) return null
    const m = toInboxDoc(r.invoices[0], CLIENT)
    return m.kind === 'doc' ? m : null
  }
  ok('Α2: το δείγμα κλείνει (100,00 + 24,00 = 124,00)', first(fx('page1.xml'))?.amountsClose === true)
  const off = fx('page1.xml').replace('<totalGrossValue>124.00</totalGrossValue>', '<totalGrossValue>125.00</totalGrossValue>')
  ok('Α2: μικτό ένα ευρώ πάνω: δεν κλείνει', first(off)?.amountsClose === false)
  const taxed = off.replace('<totalOtherTaxesAmount>0.00</totalOtherTaxesAmount>', '<totalOtherTaxesAmount>1.00</totalOtherTaxesAmount>')
  ok('Α2: με λοιπούς φόρους 1,00 κλείνει ξανά', first(taxed)?.amountsClose === true)
  const withheld = fx('page1.xml').replace('<totalWithheldAmount>0.00</totalWithheldAmount>', '<totalWithheldAmount>4.00</totalWithheldAmount>')
    .replace('<totalGrossValue>124.00</totalGrossValue>', '<totalGrossValue>120.00</totalGrossValue>')
  ok('Α2: η παρακράτηση αφαιρείται', first(withheld)?.amountsClose === true)
  ok('Α2: το μικτό μένει όπως το έδωσε η ΑΑΔΕ', first(off)?.grossCents === 12500)
}

// ── ΘΩΡΑΚΙΣΗ 24/11/2026: ΤΟ ΠΙΣΤΩΤΙΚΟ ΔΕΝΕΤΑΙ ΜΕ ΤΟ ΑΡΧΙΚΟ ──────────────────────
// InvoiceHeaderType, `correlatedInvoices` (xs:long, 0..ν): οι ΜΑΡΚ των
// συσχετιζόμενων παραστατικών (Παράρτημα 8.1, 5.1 «Πιστωτικό Τιμολόγιο /
// Συσχετιζόμενο»). Κρατιέται ο πρώτος έγκυρος· άκυρη τιμή αγνοείται, δεν
// στέλνει το παραστατικό σε καραντίνα (είναι προαιρετικό στοιχείο).
{
  const withCorr = (vals: string[]) => fx('page1.xml').replace('<currency>EUR</currency>',
    '<currency>EUR</currency>' + vals.map(v => `<correlatedInvoices>${v}</correlatedInvoices>`).join(''))
  const one = parseRequestedDoc(withCorr(['400001000000090', '400001000000091']))
  ok('συσχετιζόμενο: διαβάζεται ο πρώτος ΜΑΡΚ', one.ok && one.invoices[0].correlatedMark === '400001000000090')
  ok('συσχετιζόμενο: χωρίς στοιχείο, null', one.ok && one.invoices[1].correlatedMark === null)
  const bad = parseRequestedDoc(withCorr(['abc']))
  ok('συσχετιζόμενο: άκυρη τιμή αγνοείται, όχι καραντίνα', bad.ok && bad.invalid === 0 && bad.invoices[0].correlatedMark === null)
  if (one.ok) {
    const m = toInboxDoc({ ...one.invoices[0], invoiceType: '5.1' }, CLIENT)
    ok('συσχετιζόμενο: φτάνει στη γραμμή των Εισερχομένων', m.kind === 'doc' && m.correlatedMark === '400001000000090')
  }
}

// ── ΖΩΝΤΑΝΗ ΔΟΚΙΜΗ ΣΤΟ mydataapidev.aade.gr (8/12/2026) ───────────────────────
// Τα live-*.xml είναι οι απαντήσεις του δοκιμαστικού της ΑΑΔΕ byte προς byte
// (381 και 292 byte, χωρίς ΑΦΜ ή όνομα). Τι βρέθηκε:
//   · Με `Accept: application/xml` (ή text/xml) η ΑΑΔΕ τυλίγει το RequestedDoc σε
//     `<string xmlns="http://schemas.microsoft.com/2003/10/Serialization/">` με
//     το XML σε οντότητες. Χωρίς Accept ή με `*/*` στέλνει σκέτο XML.
//   · Λάθος κλειδί σε σωστό όνομα χρήστη: 403 με ΚΕΝΟ σώμα, όχι 401. Λάθος
//     όνομα χρήστη: 401. Χωρίς κλειδί: 401 σε JSON.
{
  const wcf = parseRequestedDoc(fx('live-empty-wcf.xml'))
  ok('ζωντανό: το τυλιγμένο <string> της ΑΑΔΕ διαβάζεται ως άδειο RequestedDoc', wcf.ok && wcf.invoices.length === 0 && wcf.next === null)
  const raw = parseRequestedDoc(fx('live-empty-raw.xml'))
  ok('ζωντανό: το σκέτο XML (Accept */*) διαβάζεται ως άδειο RequestedDoc', raw.ok && raw.invoices.length === 0)
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const wrap = (s: string) => `<string xmlns="http://schemas.microsoft.com/2003/10/Serialization/">${esc(s)}</string>`
  const wp1 = parseRequestedDoc(wrap(fx('page1.xml')))
  ok('ζωντανό: τυλιγμένη σελίδα με παραστατικά: ίδια με τη σκέτη', wp1.ok && wp1.invoices.length === 2 && wp1.invoices[0].netCents === 10000 && wp1.next?.rowKey === '400001000000102')
  const werr = parseRequestedDoc(wrap(fx('response-error.xml')))
  ok('ζωντανό: τυλιγμένο ResponseDoc: σφάλμα ΑΑΔΕ με κωδικούς', !werr.ok && werr.error === 'aade_error' && (werr.aadeCodes ?? []).length > 0)
  ok('ζωντανό: διπλό τύλιγμα δεν ξετυλίγεται ξανά', !parseRequestedDoc(wrap(wrap(fx('empty.xml')))).ok)
  ok('ζωντανό: <string> άλλου χώρου ονομάτων: άγνωστη ρίζα', (() => { const r = parseRequestedDoc('<string>x</string>'); return !r.ok && r.error === 'unexpected_root' })())
  const hh = aadeHeaders('u', 'K')
  ok('ζωντανό: κανένα Accept που κάνει την ΑΑΔΕ να τυλίξει την απάντηση', !/xml/i.test(hh.Accept ?? ''))
  const wrongKey = classifyHttp(403, '')
  ok('ζωντανό: 403 με κενό σώμα είναι λάθος κλειδί: auth, τελικό', wrongKey.code === 'auth' && wrongKey.fatal && !wrongKey.retry)
  ok('ζωντανό: 403 με σώμα μένει «forbidden»', classifyHttp(403, '<x/>').code === 'forbidden')
}

// ── ΠΡΟΔΙΑΓΡΑΦΗ v2.0.2 (έλεγχος 24/12/2026) ───────────────────────────────────
// Απέναντι στο επίσημο «myDATA – Τεχνική περιγραφή διεπαφών REST API … για
// χρήστες ERP», έκδοση 2.0.2, Σεπτέμβριος 2026. Οι σελίδες είναι οι τυπωμένες
// αριθμοί σελίδας του εγγράφου.
{
  // v202-full.xml: ό,τι επιτρέπει το σχήμα 2.0.2 σε ένα παραστατικό που λαμβάνει
  // ο πελάτης (§5 σελ. 26–28: uid, authenticationCode, paymentMethods,
  // taxesTotals, qrCodeUrl, downloadingInvoiceUrl, invoiceDeliveryStatus· §5.3
  // σελ. 38–41 με τα πεδία της 2.0.2 receivingNotePurpose,
  // otherReceivingNotePurposeTitle, nonObligatedRecipient)· επίσης οι πέντε λίστες
  // του RequestedDoc (§6.2 σελ. 62).
  const v = parseRequestedDoc(fx('v202-full.xml'))
  ok('2.0.2: πλήρες RequestedDoc διαβάζεται', v.ok)
  if (v.ok) {
    ok('2.0.2: τρία παραστατικά, κανένα σε καραντίνα', v.invoices.length === 3 && v.invalid === 0)
    ok('2.0.2: μία ακύρωση', v.cancellations.length === 1 && v.cancellations[0].cancellationMark === '400001000000204')
    const full = v.invoices[0]
    ok('2.0.2: τα προαιρετικά πεδία δεν αλλάζουν ποσά', full.netCents === 5000 && full.vatCents === 1200 && full.grossCents === 6200)
    ok('2.0.2: εκδότης ημεδαπής χωρίς επωνυμία (§5.1 παρ. 3, σελ. 33)', full.issuerName === null)
    const d = toInboxDoc(full, CLIENT)
    ok('2.0.2: 2.1 με όλα τα προαιρετικά: δαπάνη', d.kind === 'doc' && d.grossCents === 6200)
    // 8.3: στον κατάλογο αποδεκτών τιμών του invoiceType (§5.3, σελ. 39) αλλά όχι
    // στον πίνακα του §8.1 (σελ. 88–89). Εγκυρο παραστατικό, όχι δαπάνη.
    const t83 = v.invoices.find(i => i.invoiceType === '8.3')
    ok('8.3: έγκυρος τύπος (§5.3 σελ. 39), όχι καραντίνα', !!t83)
    ok('8.3: όχι δαπάνη', !!t83 && (() => { const r = toInboxDoc(t83, CLIENT); return r.kind === 'skip' && r.reason === 'type' })())
    const t101 = v.invoices.find(i => i.invoiceType === '10.1')
    ok('10.1 με τα πεδία της 2.0.2: διαβάζεται, όχι δαπάνη', !!t101 && (() => { const r = toInboxDoc(t101, CLIENT); return r.kind === 'skip' && r.reason === 'type' })())
  }

  // Κάθε τιμή του invoiceType του §5.3 (σελ. 39) διαβάζεται· καμία δεν πάει σε καραντίνα.
  const SPEC_TYPES = ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '2.1', '2.2', '2.3', '2.4', '3.1', '3.2', '4', '5.1', '5.2',
    '6.1', '6.2', '7.1', '8.1', '8.2', '8.3', '8.4', '8.5', '8.6', '9.1', '9.2', '9.3', '10.1', '10.2', '11.1', '11.2',
    '11.3', '11.4', '11.5', '12', '13.1', '13.2', '13.3', '13.4', '13.30', '13.31', '14.1', '14.2', '14.3', '14.4', '14.5',
    '14.30', '14.31', '15.1', '16.1', '17.1', '17.2', '17.3', '17.4', '17.5', '17.6']
  const missing = SPEC_TYPES.filter(t => {
    const r = parseRequestedDoc(fx('page1.xml').replace('<invoiceType>2.1</invoiceType>', `<invoiceType>${t}</invoiceType>`))
    return !(r.ok && r.invalid === 0)
  })
  ok(`κάθε invoiceType του §5.3 διαβάζεται (λείπουν: ${missing.join(', ') || 'καμία'})`, missing.length === 0)

  // xs:date (§5.3 σελ. 39, §6.2 σελ. 62) δέχεται προαιρετική ζώνη ώρας. Η ημερομηνία
  // κρατά τα δικά της ψηφία, χωρίς μετατροπή ζώνης.
  for (const tz of ['Z', '+02:00', '-05:00']) {
    const r = parseRequestedDoc(fx('page1.xml').replace('<issueDate>2026-11-02</issueDate>', `<issueDate>2026-11-02${tz}</issueDate>`))
    ok(`issueDate xs:date με ζώνη ${tz}: ίδια ημερομηνία`, r.ok && r.invalid === 0 && r.invoices[0].issueDate === '2026-11-02')
  }
  const cz = parseRequestedDoc(fx('page2.xml').replace('<cancellationDate>2026-11-22</cancellationDate>', '<cancellationDate>2026-11-22Z</cancellationDate>'))
  ok('cancellationDate xs:date με ζώνη: ίδια ημερομηνία', cz.ok && cz.invalid === 0 && cz.cancellations[0]?.cancellationDate === '2026-11-22')
  ok('ζώνη ώρας εκτός ορίων: άκυρη', (() => { const r = parseRequestedDoc(fx('page1.xml').replace('<issueDate>2026-11-02</issueDate>', '<issueDate>2026-11-02+15:00</issueDate>')); return r.ok && r.invalid === 1 })())

  // xs:decimal με fractionDigits 2 (§5.6 σελ. 54): ο περιορισμός αφορά την ΤΙΜΗ,
  // οπότε τα μηδενικά στο τέλος («88.500» = 88,5) είναι έγκυρα. Ενα τρίτο
  // ψηφίο που δεν είναι μηδέν μένει άκυρο: ποτέ στρογγυλοποίηση.
  ok('88.500 → 8850 (μηδενικά στο τέλος)', amountToCents('88.500') === 8850)
  ok('1.0500 → 105', amountToCents('1.0500') === 105)
  ok('1.005 → null ακόμη', amountToCents('1.005') === null)
  ok('1.0001 → null', amountToCents('1.0001') === null)
}

console.log(`mydata: ${pass} ✓ · ${fail} ✗`)
if (fail) process.exit(1)

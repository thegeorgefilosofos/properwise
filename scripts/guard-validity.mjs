#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΜΙΑ ΤΙΜΗ ΤΟΥ ΚΡΑΤΟΥΣ ΔΕΝ ΓΕΡΝΑΕΙ ΣΙΩΠΗΛΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΣΕΝΑΡΙΟ ΠΟΥ ΚΛΕΙΝΕΙ. Είναι 1η Ιανουαρίου 2027. Η κλίμακα φόρου ενοικίων
// στην οθόνη είναι του 2026. Ο τύπος είναι σωστός, τα 226 τεστ περνούν, ο
// έλεγχος διάταξης είναι πράσινος, το build βγαίνει καθαρό. Και ο χρήστης
// βλέπει έναν αριθμό που δεν ισχύει πια, χωρίς κανένα σημάδι.
//
// Κανένας από τους υπόλοιπους 101 φύλακες δεν μπορεί να το δει: όλοι ρωτούν
// «είναι σωστός ο κώδικας;». Εδώ ο κώδικας ΕΙΝΑΙ σωστός. Λάθος είναι η
// ΗΜΕΡΟΜΗΝΙΑ.
//
// ΤΙ ΜΕΤΡΑΕΙ. Διαβάζει το μητρώο `lib/legal/validity.ts` και κόβει όταν:
//
//   · κάτι ΕΛΗΞΕ                     (`validTo` πριν από σήμερα)
//   · κάτι λήγει μέσα σε 45 ημέρες   (χρόνος να το κοιτάξει άνθρωπος)
//   · κάτι δεν ελέγχθηκε πάνω από 12 μήνες
//   · κάτι δεν το είδε ποτέ άνθρωπος (`checkedAt: null`) και δεν έχει
//     `toolReadAt`, ή η ανάγνωση του εργαλείου είναι πάνω από 12 μηνών
//   · κάποιο `where` δείχνει σε αρχείο που δεν υπάρχει πια
//
// Η ΜΙΑ ΕΞΑΙΡΕΣΗ: ΝΟΜΟΣ Ή ΑΠΟΦΑΣΗ ΠΟΥ ΕΚΚΡΕΜΕΙ (`pending`). Στις 10/11/2026,
// 17 κανόνες έληγαν στις 31/12/2026 και κανείς δεν μπορούσε να γράψει νέο
// validTo πριν δημοσιευτεί το κείμενο που θα τους ανανέωνε: για 7 το
// νομοσχέδιο της 90ής ΔΕΘ, για 1 διάταξη νόμου, για 9 απόφαση (ΚΥΑ, ΑΑΔΕ,
// κατώτατος μισθός). Ο φύλακας θα κοκκίνιζε κάθε PR από τις 16/11 χωρίς να
// υπάρχει τίποτα να διορθώσει. Απόφαση ιδιοκτήτη: όσο εκκρεμεί, ο κανόνας
// ΠΡΟΕΙΔΟΠΟΙΕΙ πριν και μετά τη λήξη. Πρώτα έλεγχος στο διαδίκτυο, όχι
// κόκκινο.
//
// ΤΑ ΔΙΧΤΥΑ, ΩΣΤΕ Η ΕΞΑΙΡΕΣΗ ΝΑ ΜΗ ΓΙΝΕΙ ΜΟΝΙΜΗ: 90 ημέρες μετά το `since`
// κόβει· `since` άκυρο ή μελλοντικό κόβει· το `href` δείχνει μόνο σε επίσημη
// πηγή (OFFICIAL πιο κάτω). Κανόνας χωρίς `pending` κόβει όπως πάντα.
//
// ΑΝΘΡΩΠΟΣ Ή ΕΡΓΑΛΕΙΟ (12/11/2026). Πέντε εγγραφές της Προστασίας ιδιοκτήτη
// είχαν `checkedAt` ενώ τις είχε αντιπαραβάλει μόνο εργαλείο. Τώρα γράφουν
// `checkedAt: null` και `toolReadAt`. Η κατάσταση 'unchecked' ΔΕΝ κόβει όσο η
// ανάγνωση του εργαλείου είναι έως 12 μηνών· τυπώνεται όμως ΠΑΝΤΑ ως
// προειδοποίηση με τη λίστα, ώστε η εκκρεμής ανθρώπινη υπογραφή να φαίνεται σε
// κάθε τρέξιμο. Χωρίς `toolReadAt`, ή με παλιό, το `statusOf` δίνει 'stale'.
//
// ΤΟ ΤΕΛΕΥΤΑΙΟ ΕΙΝΑΙ ΤΟ ΠΙΟ ΥΠΟΥΛΟ. Μια μετακίνηση αρχείου αφήνει το μητρώο να
// δείχνει στο κενό: εξακολουθεί να λέει «ελεγμένο», ενώ κανείς δεν ξέρει πού
// ζει πια η τιμή.
//
// ΤΟ ΣΗΜΕΡΑ ΔΙΝΕΤΑΙ ΑΠΟ ΕΞΩ ΟΤΑΝ ΧΡΕΙΑΖΕΤΑΙ (`VALIDITY_TODAY`), ώστε ο πάγκος
// μεταλλάξεων να μπορεί να ρωτήσει «τι θα γινόταν του χρόνου» χωρίς να αλλάξει
// το ρολόι του μηχανήματος.
// ═══════════════════════════════════════════════════════════════════════════
import { existsSync, readFileSync } from 'node:fs'
import { projectFiles } from './lib/git-files.mjs'
import { execFileSync } from 'node:child_process'

const SRC = 'lib/legal/validity.ts'
if (!existsSync(SRC)) {
  console.error(`✗ λείπει το μητρώο ισχύος: ${SRC}`)
  process.exit(1)
}

// ΓΙΑΤΙ ΜΕΣΩ tsx ΚΑΙ ΟΧΙ ΜΕ REGEX. Το μητρώο είναι TypeScript με συναρτήσεις
// κατάστασης· μια regex θα διάβαζε τα πεδία αλλά όχι τους κανόνες, οπότε ο
// φύλακας θα έκρινε με ΔΙΚΗ ΤΟΥ λογική. Μία υλοποίηση, ένας κριτής.
const today = process.env.VALIDITY_TODAY || new Date().toISOString().slice(0, 10)
const probe = `
import { REGULATED, needsAttention, daysLeft, statusOf } from '@/lib/legal/validity'
const today = ${JSON.stringify(today)}
const rows = REGULATED.map(r => ({ id: r.id, label: r.label, where: r.where, source: r.source,
  recheck: r.recheck, status: statusOf(r, today), days: daysLeft(r, today), pending: r.pending ?? null,
  checkedAt: r.checkedAt, toolReadAt: r.toolReadAt ?? null }))
process.stdout.write(JSON.stringify({ rows, attention: needsAttention(today).map(x => x.r.id) }))
`
const tmp = 'scripts/__validity-probe.ts'
let out
try {
  const { writeFileSync, unlinkSync } = await import('node:fs')
  writeFileSync(tmp, probe)
  out = JSON.parse(execFileSync('npx', ['--yes', 'tsx', tmp], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }))
  unlinkSync(tmp)
} catch (e) {
  try { (await import('node:fs')).unlinkSync(tmp) } catch {}
  console.error('✗ το μητρώο ισχύος δεν διαβάζεται:\n' + (e.stderr || e.message))
  process.exit(1)
}

/**
 * Οπου επιτρέπεται να δείχνει μια εκκρεμότητα: εκεί που θα δημοσιευτεί το
 * κείμενο. Ενα δημοσίευμα δεν είναι πηγή για να μη γίνεται κάτι κόκκινο.
 */
const OFFICIAL = ['*.gov.gr', 'hellenicparliament.gr', 'et.gr', 'aade.gr', 'opengov.gr', 'elstat.gr', 'statistics.gr', 'bankofgreece.gr']
function officialHref(href) {
  let u
  try { u = new URL(href) } catch { return false }
  if (u.protocol !== 'https:') return false
  const h = u.hostname.toLowerCase()
  return OFFICIAL.some(d => d.startsWith('*.') ? h.endsWith(d.slice(1)) : h === d || h.endsWith('.' + d))
}

/** Πόσες ημέρες κρατά η εξαίρεση του νόμου που εκκρεμεί. Μετά κόβει. */
const PENDING_MAX_DAYS = 90
const dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)

const findings = []
const warnings = []
/** Εγγραφές που διάβασε μόνο εργαλείο: περνούν, αλλά τυπώνονται πάντα. */
const unchecked = []
for (const r of out.rows) {
  const p = r.pending
  if (p) {
    // Η ΕΞΑΙΡΕΣΗ ΔΕΝ ΓΙΝΕΤΑΙ ΜΟΝΙΜΗ ΜΕ ΠΑΡΑΘΥΡΑΚΙ. Ενα άκυρο ή μελλοντικό
    // `since` θα έκανε το όριο των 90 ημερών να μη φτάνει ποτέ.
    const validSince = /^\d{4}-\d{2}-\d{2}$/.test(p.since ?? '') && !Number.isNaN(Date.parse(p.since))
      && new Date(Date.parse(p.since)).toISOString().slice(0, 10) === p.since
    if (!validSince) { findings.push({ kind: 'ΑΚΥΡΗ ΕΚΚΡΕΜΟΤΗΤΑ', r, why: `το since «${p.since}» δεν είναι ημερομηνία YYYY-MM-DD` }); continue }
    if (p.since > today) { findings.push({ kind: 'ΑΚΥΡΗ ΕΚΚΡΕΜΟΤΗΤΑ', r, why: `το since ${p.since} είναι μετά το σήμερα` }); continue }
    if (!officialHref(p.href)) findings.push({ kind: 'ΧΩΡΙΣ ΕΠΙΣΗΜΗ ΠΗΓΗ', r, why: `η εκκρεμότητα δείχνει σε «${p.href}», όχι σε επίσημη πηγή (${OFFICIAL.join(', ')})` })
    const age = dayDiff(p.since, today)
    if (age >= PENDING_MAX_DAYS) {
      findings.push({ kind: 'ΕΚΚΡΕΜΟΤΗΤΑ ΠΑΝΩ ΑΠΟ 90 ΗΜΕΡΕΣ', r, why: `«${p.title}» εκκρεμεί από ${p.since} (${age} ημέρες): ή δημοσιεύτηκε και ο κανόνας θέλει ενημέρωση, ή η εξαίρεση πρέπει να ξανακριθεί από άνθρωπο` })
      continue
    }
  }
  if (!existsSync(r.where)) findings.push({ kind: 'ΧΑΜΕΝΟ ΑΡΧΕΙΟ', r, why: `το «${r.where}» δεν υπάρχει` })
  else if (r.status === 'expired' && p) warnings.push({ kind: p.kind === 'law' ? 'ΕΛΗΞΕ, ΕΚΚΡΕΜΕΙ ΦΕΚ' : 'ΕΛΗΞΕ, ΕΚΚΡΕΜΕΙ ΑΠΟΦΑΣΗ', r, why: `πριν από ${-r.days} ημέρες· έλεγχος στο διαδίκτυο αν δημοσιεύτηκε: ${p.title}` })
  else if (r.status === 'expired') findings.push({ kind: 'ΕΛΗΞΕ', r, why: `πριν από ${-r.days} ημέρες` })
  else if (r.status === 'expiring' && p) warnings.push({ kind: p.kind === 'law' ? 'ΛΗΓΕΙ, ΕΚΚΡΕΜΕΙ ΝΟΜΟΣ' : 'ΛΗΓΕΙ, ΕΚΚΡΕΜΕΙ ΑΠΟΦΑΣΗ', r, why: `σε ${r.days} ημέρες· δεν έχει δημοσιευτεί ακόμη: ${p.title}` })
  else if (r.status === 'expiring') findings.push({ kind: 'ΛΗΓΕΙ', r, why: `σε ${r.days} ημέρες` })
  else if (r.status === 'stale' && r.checkedAt === null && !r.toolReadAt) findings.push({ kind: 'ΧΩΡΙΣ ΚΑΝΕΝΑΝ ΕΛΕΓΧΟ', r, why: 'checkedAt null χωρίς toolReadAt: ούτε άνθρωπος ούτε εργαλείο το είδε' })
  else if (r.status === 'stale' && r.checkedAt === null) findings.push({ kind: 'ΠΑΛΙΑ ΑΝΑΓΝΩΣΗ ΕΡΓΑΛΕΙΟΥ', r, why: `toolReadAt ${r.toolReadAt}: πάνω από 12 μήνες ή όχι ημερομηνία, χωρίς κανέναν ανθρώπινο έλεγχο` })
  else if (r.status === 'stale') findings.push({ kind: 'ΑΝΕΛΕΓΚΤΟ', r, why: 'πάνω από 12 μήνες χωρίς ανθρώπινο έλεγχο' })
  else if (r.status === 'unchecked') unchecked.push(r)
  // Κάθε άλλη κατάσταση εκτός από 'ok' είναι άγνωστη στον φύλακα: κόβει αντί να περάσει.
  else if (r.status !== 'ok') findings.push({ kind: 'ΑΓΝΩΣΤΗ ΚΑΤΑΣΤΑΣΗ', r, why: `κατάσταση «${r.status}»` })
}

// Και το αντίστροφο: μια πηγή που δεν είναι σύνδεσμος δεν ανοίγει με κλικ, άρα
// ο έλεγχος των δέκα λεπτών γίνεται έρευνα μισής ώρας.
for (const r of out.rows) {
  if (!/^https:\/\//.test(r.source)) findings.push({ kind: 'ΧΩΡΙΣ ΠΗΓΗ', r, why: 'η πηγή δεν είναι σύνδεσμος https' })
}

// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΙ ΤΟ ΑΝΤΙΣΤΡΟΦΟ ΕΡΩΤΗΜΑ: ΠΟΙΟΣ ΚΑΝΟΝΑΣ ΔΕΝ ΕΙΝΑΙ ΣΤΟ ΜΗΤΡΩΟ ΚΑΘΟΛΟΥ;
// ─────────────────────────────────────────────────────────────────────────
// ΟΛΟΙ ΟΙ ΠΑΡΑΠΑΝΩ ΕΛΕΓΧΟΙ ΡΩΤΟΥΝ «ΕΙΝΑΙ ΦΡΕΣΚΕΣ ΟΙ ΕΓΓΡΑΦΕΣ;». Καμία δεν
// ρωτά «λείπει εγγραφή;» — και αυτό είναι το πιο ύπουλο, γιατί ένα μητρώο με
// είκοσι φρέσκες εγγραφές διαβάζεται ως πλήρες.
//
// ΤΙ ΒΡΕΘΗΚΕ ΜΕ ΤΟ ΧΕΡΙ, ΠΡΙΝ ΓΡΑΦΤΕΙ ΑΥΤΟΣ Ο ΚΑΝΟΝΑΣ. Η αναστολή ΦΠΑ στα
// νεόδμητα (9.270 € έναντι 72.000 € σε ακίνητο 300.000 €), ο φόρος υπεραξίας,
// η τεκμαρτή έκπτωση 5% —το ποσοστό που μπαίνει σε ΚΑΘΕ δήλωση ενοικίων— και
// τα εισοδηματικά όρια των στεγαστικών προγραμμάτων. Τέσσερις κανόνες που
// κανένα μητρώο δεν επρόκειτο ποτέ να ζητήσει να ξανακοιταχτούν.
//
// Ο ΚΑΝΟΝΑΣ: κάθε αρχείο του lib/ που επικαλείται νόμο, ΦΕΚ, ΚΥΑ ή ΠΟΛ πρέπει
// να φυλάσσεται από ένα από τα δύο μητρώα — το μητρώο ισχύος για τιμές που
// λήγουν, το μητρώο λογιστικών πηγών για πρότυπα και εγκυκλίους. Οτι δεν
// φυλάσσεται από κανένα, δηλώνεται εδώ ΜΕ ΤΟΝ ΛΟΓΟ.
const LAW = /ν\.\d{4}\/\d{4}|ΦΕΚ |ΚΥΑ |ΠΟΛ\.\d/
const SOURCES = 'data/accounting-sources.json'

/** Αρχεία που ΕΞΗΓΟΥΝ νόμο χωρίς να κρατούν τιμή του. Με τον λόγο, πάντα. */
const EXPLAINS_ONLY = {
  'lib/facts/strBusiness.ts': 'τα λόγια για τη βραχυχρόνια που είναι επιχειρηματικό εισόδημα· το όριο ακινήτων και το έτος ζουν στο lib/billing/greekTax.ts, το 5% στο lib/billing/presumptive.ts',
  'lib/property/statusGuide.ts': 'ο οδηγός «Τι ισχύει για σένα» παραπέμπει σε διατάξεις· κάθε τιμή και κάθε όριο ισχύος έρχεται από σταθερά ή από το regulated() του μητρώου, καμία δεν ορίζεται εδώ',
  'lib/property/guideFacts.ts': 'πηγές του οδηγού κατάστασης χωρίς ημερομηνία λήξης· οι κανόνες ζουν στα lib/billing/e2.ts, lib/accounting/dossier.ts και lib/billing/enfia.ts, εδώ μόνο ο σύνδεσμος και η ημερομηνία ελέγχου',
  'lib/tax/rentCollectionMode.ts': 'διαβάζει τον τρόπο είσπραξης· το ποσοστό και η προϋπόθεση ζουν στο lib/accounting/statement.ts, που είναι στο μητρώο ως presumptive-deduction',
  'lib/rent/collect.ts': 'καταγράφει εισπράξεις· την τεκμαρτή έκπτωση την εξηγεί, δεν την ορίζει',
  'lib/billing/consolidate.ts': 'ενοποιεί εισοδήματα· δανείζεται το ποσοστό από το statement.ts και το γράφει σε κείμενο',
  'lib/tools/apodosi.ts': 'υπολογίζει καθαρή απόδοση· δανείζεται κλίμακα (greekTax) και τεκμαρτή έκπτωση/προϋπόθεση τραπέζης (consolidate), τον νόμο τον εξηγεί μόνο σε σχόλιο',
  'lib/core/hyphenate.ts': 'συλλαβιστής· οι αριθμοί νόμων στα σχόλιά του είναι παραδείγματα τυπογραφίας (πού σπάει μια παραπομπή), όχι τιμές',
  'lib/ui/justifyPolish.ts': 'λειαντής στοίχισης· η παραπομπή στο σχόλιο είναι παράδειγμα τυπογραφίας, όχι τιμή νόμου',
  'lib/property/fields.ts': 'περιγράφει πεδία φόρμας· η προϋπόθεση τραπεζικής είσπραξης και το 5% ζουν στο statement.ts/consolidate, εδώ μόνο εξηγούνται στο «why»',
  'lib/tools/exodaAgoras.ts': 'συνθέτει τα έξοδα αγοράς· κάθε συντελεστής (φόρος μεταβίβασης, ΦΠΑ νεόδμητου, Κτηματολόγιο, ΦΠΑ υπηρεσιών) ζει στο lib/accounting/transfer.ts, που είναι στο μητρώο ως transfer-tax και new-build-vat-suspension· τα άρθρα στα σχόλια εξηγούν τη βάση κάθε γραμμής',
  'lib/property/ama.ts': 'η ειδοποίηση έναρξης παραπέμπει στον νόμο· το όριο ακινήτων και το έτος ζουν στο lib/billing/greekTax.ts, που είναι στο μητρώο',
  'lib/i18n/en/guides/cite.ts': 'μορφοποιεί στα αγγλικά παραπομπές (ΦΕΚ, νόμος, ΚΥΑ) που ζουν σε άλλες σταθερές· δεν κρατά καμία τιμή νόμου, μόνο τη γραφή του αριθμού του',
  'lib/guides/sources.ts': 'κατάλογος των ΦΕΚ που διάβασαν οι οδηγοί (διεύθυνση, ημέρα, sha256)· καμία τιμή νόμου, οι τιμές ζουν στα lib/guides/*.ts που είναι στο μητρώο',
  'lib/rent/leasePath.ts': 'λίστα βημάτων για νέα μίσθωση· η προθεσμία της δήλωσης ζει στο declarationDeadline, εδώ μόνο ο λόγος για τον οποίο ζητείται το ενεργειακό πιστοποιητικό',
  'lib/myaade/labels.ts': 'ετικέτες του εντύπου της πράξης ΕΝΦΙΑ, για την ανάγνωση του PDF· η απόφαση και το ΦΕΚ λένε από πού είναι το έντυπο, καμία τιμή φόρου ή προθεσμία δεν ζει εδώ',
}

const unguarded = []
{
  const guardedByValidity = new Set(out.rows.map(r => r.where))
  const acct = existsSync(SOURCES) ? readFileSync(SOURCES, 'utf8') : ''
  for (const f of projectFiles("'lib/**/*.ts'")) {
    if (f.includes('.test.') || f === 'lib/legal/validity.ts') continue
    if (!LAW.test(readFileSync(f, 'utf8'))) continue
    if (guardedByValidity.has(f) || acct.includes(f) || f in EXPLAINS_ONLY) continue
    unguarded.push(f)
  }
}

if (unguarded.length) {
  console.error(`✗ ${unguarded.length} αρχεία επικαλούνται νόμο και δεν τα φυλάει κανένα μητρώο:\n`)
  for (const f of unguarded) console.error(`  ${f}`)
  console.error(`\n  Ενας κανόνας χωρίς μητρώο δεν θα ζητηθεί ΠΟΤΕ να ξανακοιταχτεί: θα`)
  console.error('  μείνει σωστός ώσπου να αλλάξει ο νόμος και μετά λάθος για πάντα.\n')
  console.error(`  ΔΙΟΡΘΩΣΗ: εγγραφή στο ${SRC} (τιμή που λήγει ή θέλει ετήσιο έλεγχο) ή`)
  console.error(`  στο ${SOURCES} (πρότυπο/εγκύκλιος). Αν το αρχείο απλώς ΕΞΗΓΕΙ τον νόμο`)
  console.error('  χωρίς να κρατά τιμή του, δήλωσέ το στο EXPLAINS_ONLY εδώ, με τον λόγο.')
  process.exit(1)
}

if (warnings.length) {
  console.warn(`⚠ ${warnings.length} κανόνες περιμένουν νόμο ή απόφαση που δεν έχει δημοσιευτεί (σήμερα ${today}). Δεν κόβουν· θέλουν έλεγχο στο διαδίκτυο:\n`)
  const laws = new Map()
  for (const w of warnings) {
    const p = w.r.pending
    const key = p.title + p.href
    if (!laws.has(key)) laws.set(key, { p, items: [] })
    laws.get(key).items.push(w)
  }
  for (const { p, items } of laws.values()) {
    const cut = new Date(Date.parse(p.since) + PENDING_MAX_DAYS * 86_400_000).toISOString().slice(0, 10)
    console.warn(`  ${p.title}`)
    console.warn(`     ${p.href}`)
    console.warn(`     εκκρεμεί από ${p.since} · κόβει από ${cut} αν δεν ενημερωθεί`)
    for (const w of items) console.warn(`     · ${w.kind}  ${w.r.label} (${w.why.split('·')[0].trim()})`)
    console.warn('')
  }
  console.warn('  ΟΤΑΝ ΔΗΜΟΣΙΕΥΤΕΙ: για κάθε κανόνα, νέο validTo και νέο checkedAt στο')
  console.warn('  lib/legal/validity.ts, πηγή το ΦΕΚ ή η απόφαση· μετά αφαίρεση του pending. Αν')
  console.warn('  άλλαξε τιμή, πρώτα ο κώδικας που την κρατά (με την πηγή στο PR).\n')
}
if (unchecked.length) {
  console.warn(`⚠ ${unchecked.length} εγγραφές τις διάβασε μόνο εργαλείο· κανένας άνθρωπος δεν τις έχει ελέγξει (σήμερα ${today}). Δεν κόβουν ώσπου η ανάγνωση να περάσει τους 12 μήνες:\n`)
  for (const r of unchecked) console.warn(`  · ${r.id}  ${r.label} (toolReadAt ${r.toolReadAt}) · ${r.where}`)
  console.warn('\n  ΟΤΑΝ ΤΟ ΔΕΙ ΑΝΘΡΩΠΟΣ: checkedAt με την ημέρα του ελέγχου και αφαίρεση του toolReadAt.\n')
}
if (findings.length) {
  console.error(`✗ ${findings.length} ρυθμιζόμενα μεγέθη θέλουν ανθρώπινο μάτι (σήμερα ${today}):\n`)
  for (const f of findings) {
    console.error(`  ${f.kind}  ${f.r.label}`)
    console.error(`     ${f.why} · ${f.r.where}`)
    console.error(`     ${f.r.source}`)
    console.error(`     ${f.r.recheck}\n`)
  }
  console.error('  ΔΙΟΡΘΩΣΗ: άνοιξε την πηγή, δες αν άλλαξε η τιμή, ενημέρωσε τον κώδικα ΚΑΙ')
  console.error('  το lib/legal/validity.ts (νέο validTo και νέο checkedAt). Αν δεν άλλαξε,')
  console.error('  αρκεί το checkedAt: αυτό είναι η υπογραφή ότι κάποιος κοίταξε.')
  process.exit(1)
}
console.log(`✓ τα ${out.rows.length} ρυθμιζόμενα μεγέθη δεν έχουν τίποτα που να κόβει (σήμερα ${today}${warnings.length ? `, ${warnings.length} με εκκρεμή νόμο ή απόφαση` : ''}${unchecked.length ? `, ${unchecked.length} μόνο με ανάγνωση εργαλείου` : ''}), κανένας κανόνας εκτός μητρώου`)

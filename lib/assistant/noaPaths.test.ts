// npx tsx lib/assistant/noaPaths.test.ts
//
// Η ΝΟΑ ΛΕΕΙ ΤΑ ΚΟΥΜΠΙΑ ΟΠΩΣ ΤΑ ΓΡΑΦΕΙ Η ΟΘΟΝΗ. Τρεις ενότητες του Λογαριασμού
// είχαν αλλάξει όνομα και η Νόα έστελνε τον χρήστη σε ενότητα «Συνδρομή» που δεν
// υπάρχει (έλεγχος 01/01/2027). Εδώ κάθε φράση πρέπει να υπάρχει ΚΑΙ στη γνώση
// ΚΑΙ στον κώδικα της οθόνης: όποιο από τα δύο αλλάξει μόνο του, κοκκινίζει.
import { readFileSync } from 'node:fs'
import { STABLE_KNOWLEDGE, knowledgeFor, packsFor } from '@/app/dashboard/components/assistantPersona'
import { siteKnowledge, guideIndex } from './siteKnowledge'
import { LISTED_GUIDES } from '@/app/odigos/guides'
import { HUBS } from '@/app/thema/hubs'
import { IDENTITY } from '@/lib/legal/identity'
import { PLANS } from '@/lib/billing/plans'
import { FEATURE_MIN_PLAN } from '@/lib/billing/entitlements'

let pass = 0, fail = 0
const ok = (n: string, c: boolean, d = '') => { if (c) pass++; else { fail++; console.error(`✗ ${n}${d ? ` · ${d}` : ''}`) } }
const C = 'app/dashboard/components/'
const src = (f: string) => readFileSync(f, 'utf8').replace(/\u00a0/g, ' ')

const PATHS: readonly [string, string][] = [
  ['Το πρώτο σου ακίνητο', `${C}E9Onboard.tsx`],
  ['Γράψε τη διεύθυνση', `${C}E9Onboard.tsx`],
  ['Τι γίνεται με αυτό σήμερα;', `${C}E9Onboard.tsx`],
  ['Πρόσθεσε το ακίνητο', `${C}E9Onboard.tsx`],
  ['Λογαριασμός ρεύματος', `${C}E9Onboard.tsx`],
  ['Το ακίνητο καταχωρήθηκε', `${C}E9Onboard.tsx`],
  ['Γράψε τον ΕΝΦΙΑ', `${C}E9Onboard.tsx`],
  ['Σάρωσε λογαριασμό', `${C}E9Onboard.tsx`],
  ['Όλα τα στοιχεία', `${C}E9Onboard.tsx`],
  ['Αλλαγή στοιχείων', `${C}DocumentScan.tsx`],
  ['Έχεις τα ακίνητα σε Excel; Ανέβασέ το', `${C}BulkImportCard.tsx`],
  ['Συμπλήρωση από το μισθωτήριο', `${C}NewTenantQuick.tsx`],
  ['Όρισε λογαριασμό είσπραξης', `${C}RentBankPanel.tsx`],
  ['Ανέβασε κίνηση τράπεζας', `${C}RentBankPanel.tsx`],
  ['Επεξεργασία στοιχείων', 'app/dashboard/page.tsx'],
  ['Περισσότερα εργαλεία', `${C}shell/nav.tsx`],
  ['Πακέτο', `${C}TabSettings.tsx`],
  ['Διαχείριση', `${C}TabSettings.tsx`],
  ['Προσβασιμότητα', `${C}TabSettings.tsx`],
  ['Εμφάνιση και γλώσσα', `${C}TabSettings.tsx`],
  ['Γράψε μας', `${C}TabSettings.tsx`],
  ['Δεδομένα και απόρρητο', `${C}TabSettings.tsx`],
  ['Τι ισχύει σήμερα', `${C}accounting/AdvancedTools.tsx`],
]
for (const [phrase, file] of PATHS) {
  ok(`«${phrase}» στη γνώση`, STABLE_KNOWLEDGE.includes(`«${phrase}»`))
  ok(`«${phrase}» στην οθόνη`, src(file).includes(phrase), file)
}
for (const part of ['Τύπος', 'Βασικά', 'Οικονομικά']) ok(`μέρος του οδηγού ακινήτου «${part}»`, STABLE_KNOWLEDGE.includes(`«${part}»`) && src(`${C}AddPropertyWizard.tsx`).includes(`'${part}'`))

// Ό,τι έφυγε, δεν ξαναλέγεται.
for (const old of ['ενότητα «Συνδρομή»', 'βήμα «Ρυθμίσεις»', 'μένει στα ελληνικά', 'φόρμα «Υποστήριξη»', 'Γλώσσα ελληνικά και νόμισμα', 'ΕΚΤΕΛΕΣΕ κατευθείαν', 'εισφορές ΕΦΚΑ, τέλος επιτηδεύματος'])
  ok(`δεν λέει πια «${old}»`, !STABLE_KNOWLEDGE.includes(old))
ok('οι κινήσεις τράπεζας με το πακέτο του κώδικα', STABLE_KNOWLEDGE.includes(`«κινήσεις τράπεζας» με «${PLANS[FEATURE_MIN_PLAN.bank_import].name}»`))
ok('κανένα έμφυλο για τον εαυτό της', !/μόνη σου|μόνος σου (από|τίτλο)|δεν είσαι σίγουρ/.test(STABLE_KNOWLEDGE))

// Μίσθωση και τέλη σε ΚΑΘΕ κουβέντα, όποιο θέμα κι αν διάλεξε ο επιλογέας.
for (const q of ['Ο ενοικιαστής δεν πληρώνει, τι φόρο έχω;', 'Τι δάνειο να πάρω;', 'Ποιος πληρώνει το τέλος στο ρεύμα και τι εισόδημα δηλώνω;']) {
  const k = knowledgeFor(q)
  ok(`«${q}»: ξέρει τη μακροχρόνια μίσθωση`, k.includes('ΜΑΚΡΟΧΡΟΝΙΑ ΜΙΣΘΩΣΗ'))
  ok(`«${q}»: ξέρει το Τέλος Τοπικής Ανάπτυξης`, k.includes('Τέλος Τοπικής Ανάπτυξης'))
}
ok('«πόσες φορές» δεν είναι φόρος', !(packsFor('Πόσες φορές μπορώ να αλλάξω δάνειο;').includes('tax')))

// Οδηγοί, κόμβοι και εταιρεία.
const k = siteKnowledge(), index = guideIndex()
for (const g of LISTED_GUIDES) ok(`ο οδηγός ${g.href}`, index.includes(`(${g.href})`))
for (const h of HUBS) ok(`ο κόμβος ${h.slug}`, k.includes(`/thema/${h.slug}`))
ok('το email της υποστήριξης', !!IDENTITY.supportEmail && k.includes(IDENTITY.supportEmail))
ok('ποτέ κωδικοί TAXISnet', k.includes('Δεν ζητάμε ποτέ κωδικούς TAXISnet'))
ok('η σφαίρα είναι το σήμα της', k.includes('Η σφαίρα είναι το σήμα σου'))
ok('καμία αναφορά σε φυσικό πρόσωπο ή ΑΦΜ', !/φυσικό πρόσωπο|ΑΦΜ/.test(k))
ok('χωρίς κόμμα πριν από το «και»', !/,\s+(και|κι)\s/.test(k))

console.log(fail === 0 ? `✓ noaPaths: ${pass} έλεγχοι πέρασαν` : `✗ noaPaths: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)

// npx tsx lib/i18n/en/appScreens.test.ts
//
// Η ΑΓΓΛΙΚΗ ΣΕΛΙΔΑ ΛΕΕΙ ΑΛΗΘΕΙΑ ΓΙΑ ΤΗ ΓΛΩΣΣΑ ΤΗΣ ΕΦΑΡΜΟΓΗΣ (Χ8, 23/11/2026).
// Το /en έγραφε «The app is in Greek today» ενώ Επισκόπηση, Δαπάνες,
// Ενοικιαστές και Λογαριασμός ήταν ήδη στα αγγλικά. Η πρόταση βγαίνει πλέον
// από τη λίστα των αγγλικών οθονών, που είναι δεμένη με τα λεξικά της εφαρμογής.
import { APP_EN_SCREENS, APP_LANGUAGE_EN } from './appScreens'
import { LANDING_EN, TOUR_EN } from './landing'
import { AUTH_EN } from './auth'
import * as screens from './appScreens'
import { SHELL_EN } from './app/shell'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const names = Object.values(APP_EN_SCREENS)
ok('κάθε λεξικό οθόνης έχει όνομα', names.length >= 17 && names.every(n => !!n))
for (const [where, text] of [['αρχική', LANDING_EN.appLanguage], ['ξενάγηση', TOUR_EN.note], ['εγγραφή', AUTH_EN.signup.appLanguage]] as const) {
  ok(`${where}: όχι «in Greek today»`, !/in Greek (today|for now)\. English is on the way/.test(text))
  ok(`${where}: η ίδια πρόταση`, text.includes(APP_LANGUAGE_EN))
}
ok('χωρίς κόμμα πριν από το «and»', !/, and /.test(APP_LANGUAGE_EN))

// ── Φάση 9: η εφαρμογή ΕΙΝΑΙ στα αγγλικά· ό,τι μένει ελληνικό λέγεται με το όνομά του ──
const greekTabs = (screens as Record<string, unknown>).APP_GREEK_TABS_EN as Record<string, string> | undefined
ok('δεν λέει «the rest of the app is in Greek»', !/rest of the app is in Greek/i.test(APP_LANGUAGE_EN))
ok('αρχίζει από το ότι η εφαρμογή είναι στα αγγλικά', /^The app is in English/.test(APP_LANGUAGE_EN))
ok('τα ελληνικά εργαλεία έχουν τα ονόματα του μενού', !!greekTabs && Object.entries(greekTabs).every(([id, n]) => SHELL_EN.nav[id] === n))
// Κάθε καρτέλα του μενού είναι ή αγγλική οθόνη ή ονομασμένη ως ελληνική: καμία δεν ξεχνιέται.
const ENGLISH_TABS = ['overview', 'calendar', 'finances', 'accounting', 'tenant', 'settings', 'documents', 'loan', 'pricing', 'clients', 'inventory', 'contacts', 'checklist', 'roi', 'plan', 'portfolio', 'referral']
ok('κάθε καρτέλα λογαριάζεται', !!greekTabs && Object.keys(SHELL_EN.nav).every(id => ENGLISH_TABS.includes(id) || id in greekTabs))
// Φάση 10: ο Φάκελος ακινήτου και το Δάνειο δεν λέγονται πια ελληνικά.
ok('Φάκελος ακινήτου και Δάνειο: όχι στα ελληνικά εργαλεία', !!greekTabs && !('documents' in greekTabs) && !('loan' in greekTabs) && !/Property File|Loan\b/.test(APP_LANGUAGE_EN.split('in Greek')[1] ?? ''))
// Φάση 11: Βραχυχρόνια, Επισκέπτες και Εξοπλισμός δεν λέγονται πια ελληνικά.
ok('Βραχυχρόνια, Επισκέπτες, Εξοπλισμός: όχι στα ελληνικά εργαλεία', !!greekTabs && !['pricing', 'clients', 'inventory'].some(id => id in greekTabs))
// Φάση 12: Επαφές, Εκκρεμότητες και Αποδόσεις δεν λέγονται πια ελληνικά.
ok('Επαφές, Εκκρεμότητες, Αποδόσεις: όχι στα ελληνικά εργαλεία', !!greekTabs && !['contacts', 'checklist', 'roi'].some(id => id in greekTabs))
// Φάση 13: Σχεδιασμός, Χαρτοφυλάκιο και Πρόγραμμα συνεργατών. Καμία καρτέλα δεν μένει ελληνική.
ok('καμία καρτέλα στα ελληνικά εργαλεία', !!greekTabs && Object.keys(greekTabs).length === 0)
ok('κάθε καρτέλα του μενού είναι αγγλική', Object.keys(SHELL_EN.nav).every(id => ENGLISH_TABS.includes(id)))
ok('η πρόταση λέει ακριβώς τι μένει ελληνικό',
  APP_LANGUAGE_EN === 'The app is in English. The official files for AADE and your accountant stay in Greek.')
// Φάση 14: συνδρομή, χρέωση και Νόα στα αγγλικά· η πρόταση δεν τα λέει πια ελληνικά.
ok('δεν λέει πια ότι η χρέωση ή η Νόα μένουν ελληνικά', !/billing|Subscription|Noa/.test(APP_LANGUAGE_EN))
ok('δεν λέει πια «A few tools … are still in Greek»', !/still in Greek|A few tools/.test(APP_LANGUAGE_EN))

console.log(`appScreens: ${pass} πέρασαν, ${fail} απέτυχαν`)
if (fail) process.exit(1)

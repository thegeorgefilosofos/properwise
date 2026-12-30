// npx tsx lib/legal/policyNotice.test.ts
import { readFileSync } from 'node:fs'
import { policyNoticeDue, policyNoticeCopy, sawLegalReview, sawBulkImport, sawBackups, sawKeepCopy, sawTrialTerms, sawAccuracy, ACCURACY_VERSION, BANK_RENT_VERSION, PRICING_NOA_VERSION, PER_PROPERTY_VERSION, REFERRAL_V2_VERSION, FUNNEL_PAGE_VERSION, SECOND_PROPERTY_VERSION, POLICY_NOTICE_LEDE, LEGAL_REVIEW_VERSION, BULK_VERSION, BACKUP_VERSION, KEEP_COPY_VERSION, TRIAL_TERMS_VERSION, firmNoticeDue, FIRM_NOTICE_VERSION, FIRM_NOTICE_BODY, FIRM_NOTICE_TITLE, FIRM_NOTICE_HREF, FIRM_NOTICE_POLICIES } from './policyNotice'
import { POLICY_VERSION, POLICY_DATE, versionSeq } from './identity'
import { PER_PROPERTY_BILLING_LIVE } from '@/lib/billing/pricing'
import { athensToday } from '@/lib/core/time'
import { MERCHANT_NAMES } from './merchant'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }

ok('παλιός λογαριασμός χωρίς ίχνος: τη βλέπει', policyNoticeDue({ consent_policy_version: '2026-09' }, null))
ok('χωρίς στοιχεία λογαριασμού: τη βλέπει', policyNoticeDue(null, null))
ok('την έκλεισε σε αυτή τη συσκευή: όχι', !policyNoticeDue({ consent_policy_version: '2026-09' }, POLICY_VERSION))
ok('την έκλεισε σε άλλη συσκευή: όχι', !policyNoticeDue({ policy_notice_seen: POLICY_VERSION }, null))
ok('εγγράφηκε με αυτή την έκδοση: όχι', !policyNoticeDue({ consent_policy_version: POLICY_VERSION }, null))
ok('έκλεισε παλιότερη ενημέρωση: τη βλέπει', policyNoticeDue({ policy_notice_seen: '2026-09' }, '2026-09'))
// ── Η ΠΡΩΤΗ ΕΠΙΣΚΟΠΗΣΗ ΤΟΥ ΝΕΟΥ ΛΟΓΑΡΙΑΣΜΟΥ (κριτική σχεδίασης r2, 13/11/2026) ──
// Ο χρήστης που μόλις δέχτηκε τους Όρους στην εγγραφή δεν διαβάζει «Νέοι Όροι
// και Απόρρητο» λίγα λεπτά μετά. Ο λογαριασμός που ΔΕΝ έχει καταγράψει αποδοχή
// της τρέχουσας έκδοσης τη βλέπει πάντα: καμία απόκρυψη χωρίς ίχνος.
{
  const now = new Date().toISOString()
  const fresh = { created_at: now, user_metadata: { consent_terms_accepted_at: now, consent_policy_version: POLICY_VERSION } }
  ok('νέος λογαριασμός με αποδοχή της τρέχουσας έκδοσης: ούτε γραμμή', !policyNoticeDue(fresh.user_metadata, null))
  ok('νέος λογαριασμός με αποδοχή της τρέχουσας έκδοσης: ούτε κάρτα γραφείων', !firmNoticeDue(fresh, null))
  ok('αποδοχή παλιότερης έκδοσης: τη βλέπει', policyNoticeDue({ consent_terms_accepted_at: now, consent_policy_version: '2026-11-12' } as Record<string, unknown>, null))
  ok('αποδοχή χωρίς καταγεγραμμένη έκδοση: τη βλέπει', policyNoticeDue({ consent_terms_accepted_at: now } as Record<string, unknown>, null))
  ok('έκδοση σε άλλη μορφή (αριθμός): τη βλέπει', policyNoticeDue({ consent_policy_version: 20261112 }, null))
  ok('χωρίς στοιχεία λογαριασμού στον νέο χρήστη: τη βλέπει', policyNoticeDue({}, null))
}
// ── Τι λέει η ειδοποίηση: ανάλογα με το τι έχει ήδη δει (09/11/2026) ──
// Καμία ειδοποίηση δεν χάνεται επειδή ήρθε νεότερη: η 2026-11-09 (νομικός
// έλεγχος), η 2026-11-10 (μαζική), η 2026-11-11 (αντίγραφα ασφαλείας), η
// 2026-11-12 (αντίγραφο της σάρωσης, PR 547) και η 2026-11-12.2 (Όροι, PR 559).
const sawAcc = policyNoticeCopy({ policy_notice_seen: '2026-11-30' }, null)
const sawTrial = policyNoticeCopy({ policy_notice_seen: '2026-11-12.2' }, null)
const sawKeep = policyNoticeCopy({ policy_notice_seen: '2026-11-12' }, null)
const sawBackup = policyNoticeCopy({ policy_notice_seen: '2026-11-11' }, null)
const sawBulk = policyNoticeCopy({ policy_notice_seen: '2026-11-10' }, null)
const sawReview = policyNoticeCopy({ policy_notice_seen: '2026-11-09' }, null)
const missedReview = policyNoticeCopy({ policy_notice_seen: '2026-10-03', consent_policy_version: '2026-09' }, '2026-10-03')
const never = policyNoticeCopy(null, null)
// `all`: όσοι έχουν ακόμη την αλλαγή των Όρων της 2026-11-12.2. `every`: και όποιος την είδε.
const all = [sawKeep, sawBackup, sawBulk, sawReview, missedReview, never]
const every = [sawTrial, ...all]
// `everyone`: και όποιος είδε την 2026-11-30.
const everyone = [sawAcc, ...every]
const accuracy = (c: { summary: string }) => c.summary.includes('Πολιτική απορρήτου λέει πλέον ότι τη μετατροπή της φωνής σε κείμενο την κάνει ο περιηγητής σου') && c.summary.includes('καταγραφή σφαλμάτων') && c.summary.includes('καταχωρείται αυτόματα ως δαπάνη') && c.summary.includes('χωρίς το κείμενό τους') && c.summary.includes('προτάσεις για το ακίνητο') && c.summary.includes('ιστορικό των υπενθυμίσεων')
const backups = (c: { summary: string }) => c.summary.includes('αντίγραφα ασφαλείας φυλάσσονται στη Φρανκφούρτη') && c.summary.includes('κάθε Κυριακή') && c.summary.includes('μόνο το κλειδί')
const keepCopy = (c: { summary: string }) => c.summary.includes('«Κράτα αντίγραφο στον Φάκελο»') && c.summary.includes('ΑΦΜ') && c.summary.includes('το πρωτότυπο μπαίνει ολόκληρο')
const bankRent = (c: { summary: string }) => c.summary.includes('κίνηση της τράπεζάς σου για το ενοίκιο') && c.summary.includes('πληρωτή όπως τον γράφει η τράπεζα') && c.summary.includes('διαβάζεται στη συσκευή σου') && c.summary.includes('υπεύθυνος επεξεργασίας είσαι εσύ') && c.summary.includes('πύλη ενοικιαστή')
const pricingNoa = (c: { summary: string }) => c.summary.includes('λίγες ερωτήσεις τον μήνα στη Νόα') && c.summary.includes('χαμηλότερο μηνιαίο όριο') && c.summary.includes('χωρίς χρέωση ανά επιπλέον ακίνητο') && c.summary.includes('καταγγείλεις χωρίς χρέωση') && c.summary.includes('στέλνονται κι αυτές στον πάροχο AI')
const referralV2 = (c: { summary: string }) => c.summary.includes('έκπτωση στον πρώτο μήνα της μηνιαίας συνδρομής') && c.summary.includes('μήνα μπόνους καθώς πληθαίνουν οι φίλοι που πληρώνουν') && c.summary.includes('για κάθε φίλο που ενεργοποιείται') && c.summary.includes('στο επόμενο πακέτο από αυτό που πληρώνεις') && c.summary.includes('ανά χρόνο')
const funnelPage = (c: { summary: string }) => c.summary.includes('την ενότητα του ιστοτόπου από την οποία ξεκίνησε η επίσκεψη')
const secondProperty = (c: { summary: string }) => c.summary.includes('σε νέους λογαριασμούς η δοκιμή αφορά ένα ακίνητο') && c.summary.endsWith('Στον δικό σου λογαριασμό δεν αλλάζει τίποτα.')
const trialTerms = (c: { summary: string }) => c.summary.includes('Οι Όροι λένε πλέον ότι η δοκιμή έχει δικό της όριο') && c.summary.includes('κοινό μηνιαίο απόθεμα') && c.summary.includes('έχουν τα όρια του πακέτου τους') && c.summary.includes('πότε αλλάζεις πακέτο')
// Η ΕΚΔΟΣΗ: νέα, μετά την 2026-11-12 που ήδη είναι στην παραγωγή, χωρίς μελλοντική ημερομηνία.
ok('η έκδοση είναι η 2026-12-30, πρώτη της μέρας της', POLICY_VERSION === '2026-12-30' && POLICY_VERSION === SECOND_PROPERTY_VERSION && SECOND_PROPERTY_VERSION > FUNNEL_PAGE_VERSION && FUNNEL_PAGE_VERSION > REFERRAL_V2_VERSION && REFERRAL_V2_VERSION > PER_PROPERTY_VERSION && PER_PROPERTY_VERSION > PRICING_NOA_VERSION && PRICING_NOA_VERSION > BANK_RENT_VERSION && POLICY_DATE === '2026-12-30' && versionSeq(POLICY_VERSION) === '' && versionSeq(TRIAL_TERMS_VERSION) === '2')
ok('ως κείμενο: μετά την 2026-11-30 και την 2026-11-12.2', POLICY_VERSION > ACCURACY_VERSION && ACCURACY_VERSION > TRIAL_TERMS_VERSION && TRIAL_TERMS_VERSION > KEEP_COPY_VERSION)
ok('η ημερομηνία της έκδοσης δεν είναι μελλοντική', POLICY_DATE <= athensToday())
// ── Η 2026-12-14 (PR #772): Όροι ΚΑΙ Πολιτική, μειώνει όριο και το λέει ──
{
  const sawBank = policyNoticeCopy({ policy_notice_seen: '2026-12-10' }, null)
  ok('όλοι μαθαίνουν την αλλαγή ορίων και τιμής της 2026-12-14', [sawBank, ...everyone].every(pricingNoa))
  ok('η 2026-12-14 έρχεται πριν από την 2026-12-17 και την 2026-12-21, που κλείνει', [sawBank, ...everyone].every(c => c.summary.indexOf('όπως όλων των πακέτων.') < c.summary.indexOf('Με τη νεότερη ενημέρωση, οι Όροι λένε πλέον ότι') && c.summary.endsWith(policyNoticeCopy({ policy_notice_seen: PER_PROPERTY_VERSION }, null).summary.slice('Οι Όροι λένε πλέον ότι'.length))))
  ok('είδε την 2026-12-10: ΜΟΝΟ η 2026-12-14, με σύνδεσμο στους Όρους', sawBank.summary.startsWith('Οι Όροι λένε πλέον ότι') && !bankRent(sawBank) && sawBank.href === '/terms' && sawBank.headline.includes('Όρους') && sawBank.headline.includes('Πολιτική απορρήτου'))
  ok('εγγράφηκε με την 2026-12-10: μόνο η 2026-12-14', policyNoticeCopy({ consent_policy_version: '2026-12-10' }, null).summary === sawBank.summary && policyNoticeCopy({}, BANK_RENT_VERSION).summary === sawBank.summary)
  ok('όλοι πάνε στους Όρους', [sawBank, ...everyone].every(c => c.href === '/terms'))
  ok('η περίληψη της 2026-12-14 δεν έχει ψηφία', !/\d/.test(sawBank.summary))
  ok('η γραμμή δεν λέει πια ότι τα πακέτα δεν αλλάζουν', !/πακέτα δεν αλλάζουν/.test(readFileSync('lib/legal/policyNotice.ts', 'utf8').split('export const POLICY_NOTICE_LEDE')[1].split('\n')[0]))
  ok('η κάρτα των γραφείων ζει και στην 2026-12-14', FIRM_NOTICE_POLICIES.includes(PRICING_NOA_VERSION))
}
// ── Η 2026-12-17 (PR #822): μόνο οι Όροι, χρέωση ανά επιπλέον ακίνητο ──
{
  const sawNoa = policyNoticeCopy({ policy_notice_seen: PRICING_NOA_VERSION }, null)
  ok('είδε την 2026-12-14: ΜΟΝΟ η 2026-12-17, η 2026-12-21 και η 2026-12-22, με σύνδεσμο στους Όρους', sawNoa.summary.startsWith('Οι Όροι λένε πλέον ότι') && !pricingNoa(sawNoa) && !bankRent(sawNoa) && referralV2(sawNoa) && funnelPage(sawNoa) && sawNoa.href === '/terms' && sawNoa.headline === 'Ενημερώσαμε τους Όρους και την Πολιτική απορρήτου.' && sawNoa.short.includes('Όροι') && sawNoa.short.includes('Απόρρητο'))
  ok('εγγράφηκε με την 2026-12-14: το ίδιο', policyNoticeCopy({ consent_policy_version: '2026-12-14' }, null).summary === sawNoa.summary && policyNoticeCopy({}, PRICING_NOA_VERSION).summary === sawNoa.summary)
  ok('η περίληψη της 2026-12-17 δεν έχει ψηφία', !/\d/.test(sawNoa.summary))
  ok('η κάρτα των γραφείων ζει και στην 2026-12-17', FIRM_NOTICE_POLICIES.includes(PER_PROPERTY_VERSION))
  if (PER_PROPERTY_BILLING_LIVE) {
    ok('ανοιχτός διακόπτης: λέει ότι τα επιπλέον ακίνητα χρεώνονται στην ανανέωση', sawNoa.summary.includes('χρεώνονται στην επόμενη ανανέωση') && sawNoa.summary.includes('Η βασική τιμή δεν αλλάζει') && sawNoa.summary.includes('καταγγείλεις τη συνδρομή χωρίς χρέωση'))
    ok('ανοιχτός διακόπτης: η γραμμή δεν λέει «καμία τιμή δεν αυξάνεται»', POLICY_NOTICE_LEDE === 'Οι βασικές τιμές δεν αλλάζουν.')
  } else {
    ok('κλειστός διακόπτης: καμία χρέωση ανά ακίνητο', sawNoa.summary.includes('χωρίς χρέωση ανά επιπλέον ακίνητο') && !sawNoa.summary.includes('χρεώνονται'))
    ok('κλειστός διακόπτης: καμία τιμή δεν αυξάνεται', POLICY_NOTICE_LEDE === 'Καμία τιμή δεν αυξάνεται.')
  }
}
// ── Η 2026-12-21: μόνο οι Όροι, η πρόσκληση v2 ──
{
  const sawPer = policyNoticeCopy({ policy_notice_seen: PER_PROPERTY_VERSION }, null)
  ok('είδε την 2026-12-17: ΜΟΝΟ η 2026-12-21 και η 2026-12-22, με σύνδεσμο στους Όρους', sawPer.summary.startsWith('Οι Όροι λένε πλέον ότι το πρόγραμμα πρόσκλησης') && referralV2(sawPer) && funnelPage(sawPer) && !pricingNoa(sawPer) && sawPer.href === '/terms' && sawPer.headline === 'Ενημερώσαμε τους Όρους και την Πολιτική απορρήτου.')
  ok('εγγράφηκε με την 2026-12-17: το ίδιο', policyNoticeCopy({ consent_policy_version: PER_PROPERTY_VERSION }, null).summary === sawPer.summary && policyNoticeCopy({}, PER_PROPERTY_VERSION).summary === sawPer.summary)
  ok('όλοι μαθαίνουν την πρόσκληση v2, στο τέλος', [sawPer, ...everyone].every(c => referralV2(c) && c.summary.endsWith(sawPer.summary.slice('Οι Όροι λένε πλέον ότι'.length))))
  ok('η περίληψη της 2026-12-21 δεν έχει ψηφία', !/\d/.test(sawPer.summary))
  ok('η κάρτα των γραφείων ζει και στην 2026-12-21', FIRM_NOTICE_POLICIES.includes(REFERRAL_V2_VERSION))
  ok('όποιος εγγράφεται με την τρέχουσα δεν βλέπει ειδοποίηση', !policyNoticeDue({ consent_policy_version: POLICY_VERSION }, null))
  ok('όποιος εγγράφηκε με την 2026-12-17 βλέπει την 2026-12-21', policyNoticeDue({ consent_policy_version: PER_PROPERTY_VERSION }, null))
}
// ── Η 2026-12-22: μόνο η Πολιτική απορρήτου, η πρώτη σελίδα στο χωνί της εγγραφής ──
{
  const sawRef = policyNoticeCopy({ policy_notice_seen: REFERRAL_V2_VERSION }, null)
  ok('είδε την 2026-12-21: η 2026-12-22 και η 2026-12-30, με σύνδεσμο στους Όρους', sawRef.summary.startsWith('Η Πολιτική απορρήτου λέει πλέον ότι') && funnelPage(sawRef) && secondProperty(sawRef) && !referralV2(sawRef) && sawRef.href === '/terms' && sawRef.headline === 'Ενημερώσαμε τους Όρους και την Πολιτική απορρήτου.')
  ok('εγγράφηκε με την 2026-12-21: το ίδιο', policyNoticeCopy({ consent_policy_version: REFERRAL_V2_VERSION }, null).summary === sawRef.summary && policyNoticeCopy({}, REFERRAL_V2_VERSION).summary === sawRef.summary)
  ok('όλοι μαθαίνουν την 2026-12-22, στο τέλος', [sawRef, ...everyone].every(c => funnelPage(c) && c.summary.endsWith(sawRef.summary)))
  ok('η περίληψη της 2026-12-22 δεν έχει ψηφία', !/\d/.test(sawRef.summary))
  ok('η κάρτα των γραφείων ζει και στην 2026-12-22', FIRM_NOTICE_POLICIES.includes(FUNNEL_PAGE_VERSION))
  ok('όποιος εγγράφηκε με την 2026-12-21 βλέπει την 2026-12-22', policyNoticeDue({ consent_policy_version: REFERRAL_V2_VERSION }, null))
  // Η ίδια ομάδα λέξεων με το /privacy: η ειδοποίηση δεν υπόσχεται κάτι άλλο από τη σελίδα.
  ok('η ειδοποίηση λέει ό,τι η σελίδα', readFileSync('app/privacy/page.tsx', 'utf8').includes('την ενότητα του ιστοτόπου από την οποία ξεκίνησε η επίσκεψη (π.χ. οδηγοί, σελίδα για λογιστές)'))
}
// ── Η 2026-12-30: μόνο οι Όροι, το δεύτερο ακίνητο σε νέους λογαριασμούς ──
{
  const saw = policyNoticeCopy({ policy_notice_seen: FUNNEL_PAGE_VERSION }, null)
  ok('είδε την 2026-12-22: ΜΟΝΟ η 2026-12-30, με σύνδεσμο στους Όρους', saw.summary.startsWith('Οι Όροι λένε πλέον ότι') && secondProperty(saw) && !funnelPage(saw) && saw.href === '/terms' && saw.headline === 'Ενημερώσαμε τους Όρους.' && !/\d/.test(saw.summary))
  ok('όλοι τη μαθαίνουν, στο τέλος', everyone.every(secondProperty))
  ok('η κάρτα των γραφείων ζει και στην 2026-12-30', FIRM_NOTICE_POLICIES.includes(SECOND_PROPERTY_VERSION))
  ok('όποιος εγγράφεται με την 2026-12-30 δεν τη βλέπει', !policyNoticeDue({ consent_policy_version: SECOND_PROPERTY_VERSION }, null))
}
// ── Η 2026-11-30: μόνο η Πολιτική απορρήτου, ειδοποίηση μία φορά (όπως το #521) ──
ok('όλοι μαθαίνουν τις διορθώσεις ακρίβειας της 2026-11-30', every.every(accuracy))
// ── Η 2026-12-10: ενοίκιο μέσω τράπεζας, μόνο η Πολιτική απορρήτου, ειδοποίηση μία φορά ──
ok('όλοι μαθαίνουν για το ενοίκιο μέσω τράπεζας', everyone.every(bankRent))
ok('η 2026-12-10 έρχεται πριν από την 2026-12-14', everyone.every(c => c.summary.indexOf('φαίνονται στην πύλη ενοικιαστή.') < c.summary.indexOf('λίγες ερωτήσεις τον μήνα στη Νόα')))
ok('η 2026-11-30 έρχεται πριν από την 2026-12-10', every.every(c => c.summary.indexOf('τα βήματα του λογαριασμού.') < c.summary.indexOf('κίνηση της τράπεζάς σου')))
ok('είδε την 2026-11-30: η 2026-12-10 και η 2026-12-14, με σύνδεσμο στους Όρους', sawAcc.summary.startsWith('Η Πολιτική απορρήτου λέει πλέον ότι αν ανεβάσεις κίνηση') && !accuracy(sawAcc) && !trialTerms(sawAcc) && pricingNoa(sawAcc)
  && sawAcc.href === '/terms' && sawAcc.headline === 'Ενημερώσαμε τους Όρους και την Πολιτική απορρήτου.' && sawAcc.short.includes('Όροι'))
ok('είδε την 2026-11-30 σε αυτή τη συσκευή: το ίδιο', policyNoticeCopy({}, ACCURACY_VERSION).summary === sawAcc.summary)
ok('εγγράφηκε με την 2026-11-30: μόνο η 2026-12-10', sawAccuracy({ consent_policy_version: '2026-11-30' }, null) && !sawAccuracy({ consent_policy_version: '2026-11-12.2' }, null)
  && policyNoticeCopy({ consent_policy_version: '2026-11-30' }, null).summary === sawAcc.summary)
ok('όποιος έκλεισε την ειδοποίηση της 2026-11-30 τη βλέπει ξανά, μία φορά', policyNoticeDue({ policy_notice_seen: '2026-11-30' }, '2026-11-30') && !policyNoticeDue({ policy_notice_seen: POLICY_VERSION }, null))
ok('όποιος εγγράφηκε με την 2026-12-17 βλέπει μόνο τη νεότερη', policyNoticeDue({ consent_policy_version: '2026-12-17' }, null))
ok('όποιος εγγράφηκε με την 2026-12-14 βλέπει την 2026-12-17', policyNoticeDue({ consent_policy_version: '2026-12-14' }, null))
ok('όποιος εγγράφηκε με την 2026-12-10 βλέπει την 2026-12-14', policyNoticeDue({ consent_policy_version: '2026-12-10' }, null))
ok('είδε την 2026-11-12.2: η 2026-11-30, η 2026-12-10 και η 2026-12-14, με σύνδεσμο στους Όρους', sawTrial.summary.startsWith('Η Πολιτική απορρήτου λέει πλέον ότι τη μετατροπή της φωνής') && bankRent(sawTrial) && pricingNoa(sawTrial) && !trialTerms(sawTrial) && !keepCopy(sawTrial)
  && sawTrial.href === '/terms' && sawTrial.headline === 'Ενημερώσαμε τους Όρους και την Πολιτική απορρήτου.')
ok('είδε την 2026-11-12.2 σε αυτή τη συσκευή: το ίδιο', policyNoticeCopy({}, TRIAL_TERMS_VERSION).summary === sawTrial.summary)
ok('εγγράφηκε με την 2026-11-12.2: η 2026-11-30 και η 2026-12-10', sawTrialTerms({ consent_policy_version: '2026-11-12.2' }, null) && !sawTrialTerms({ consent_policy_version: '2026-11-12' }, null)
  && policyNoticeCopy({ consent_policy_version: '2026-11-12.2' }, null).summary === sawTrial.summary)
ok('όποιος έκλεισε την ειδοποίηση της 2026-11-12.2 τη βλέπει ξανά, μία φορά', policyNoticeDue({ policy_notice_seen: '2026-11-12.2' }, '2026-11-12.2') && !policyNoticeDue({ policy_notice_seen: POLICY_VERSION }, null))
ok('το «2026-11-30» μετρά ως «είδε» κάθε παλιότερη', sawTrialTerms({ policy_notice_seen: '2026-11-30' }, null) && sawLegalReview(null, '2026-11-30'))
ok('όλοι μαθαίνουν για τη δοκιμή, τα δώρα και την αλλαγή πακέτου', all.every(trialTerms))
ok('η αλλαγή των Όρων έρχεται πριν από την 2026-11-30', all.every(c => c.summary.indexOf('μέσα από την εφαρμογή.') < c.summary.indexOf('τη μετατροπή της φωνής')))
ok('όσοι δεν είδαν την 2026-11-12.2 πάνε στους Όρους', all.every(c => c.href === '/terms' && c.headline.includes('Όρους')))
// Η 2026-11-12.2 άλλαξε ΚΑΙ την Πολιτική απορρήτου (όρια της δοκιμής, έλεγχος PR 559):
// και όποιος είδε την 2026-11-12 πρέπει να το μάθει από την επικεφαλίδα.
const privacyLimits = (c: { summary: string }) => c.summary.includes('η Πολιτική απορρήτου λέει ότι το όριο των σαρώσεων της δοκιμής') && c.summary.includes('ισχύουν μόνο στη δοκιμή και στον συνεργάτη που δεν έχει σε ισχύ μήνες χωρίς χρέωση')
ok('είδε την 2026-11-12: η 2026-11-12.2 και η 2026-11-30, σε Όρους και Πολιτική', !keepCopy(sawKeep) && !backups(sawKeep) && sawKeep.headline === 'Ενημερώσαμε τους Όρους και την Πολιτική απορρήτου.' && sawKeep.short === 'Νέοι Όροι και Απόρρητο.')
ok('όλοι μαθαίνουν ότι άλλαξε η Πολιτική απορρήτου για τα όρια της δοκιμής', all.every(privacyLimits) && all.every(c => c.headline.includes('Πολιτική απορρήτου') && c.short.includes('Απόρρητο')))
ok('τα όρια της Πολιτικής έρχονται πριν από τους Όρους', all.every(c => c.summary.indexOf('η Πολιτική απορρήτου λέει ότι το όριο') < c.summary.indexOf('Οι Όροι λένε πλέον')))
ok('τα όρια της Πολιτικής έρχονται μετά το αντίγραφο της σάρωσης', [sawBackup, sawBulk, sawReview, missedReview, never].every(c => c.summary.indexOf('Κράτα αντίγραφο') < c.summary.indexOf('η Πολιτική απορρήτου λέει ότι το όριο')))
ok('είδε την 2026-11-12 σε αυτή τη συσκευή: το ίδιο', policyNoticeCopy({}, KEEP_COPY_VERSION).summary === sawKeep.summary)
ok('εγγράφηκε με την 2026-11-12: μόνο οι Όροι', sawKeepCopy({ consent_policy_version: '2026-11-12' }, null) && !sawKeepCopy({ consent_policy_version: '2026-11-11' }, null))
ok('όποιος έκλεισε την ειδοποίηση της 2026-11-12 τη βλέπει ξανά, μία φορά', policyNoticeDue({ policy_notice_seen: '2026-11-12' }, '2026-11-12') && !policyNoticeDue({ policy_notice_seen: POLICY_VERSION }, null) && !policyNoticeDue({}, POLICY_VERSION))
ok('το «2026-11-12.2» μετρά ως «είδε» κάθε παλιότερη', sawKeepCopy({ policy_notice_seen: '2026-11-12.2' }, null) && sawLegalReview(null, '2026-11-12.2'))
ok('άκυρο αύξον δεν μετρά', !sawKeepCopy({ policy_notice_seen: '2026-11-12.x' }, null) && !sawKeepCopy({ policy_notice_seen: '2026-11-12.10' }, null))
const notKeep = [sawBackup, sawBulk, sawReview, missedReview, never]
ok('όσοι δεν είδαν την 2026-11-12 μαθαίνουν και για το αντίγραφο της σάρωσης', notKeep.every(keepCopy))
ok('το αντίγραφο της σάρωσης έρχεται μετά τα αντίγραφα ασφαλείας', notKeep.every(c => c.summary.indexOf('Κράτα αντίγραφο') > c.summary.indexOf('αντίγραφα ασφαλείας')))
ok('είδε την 2026-11-11: το αντίγραφο της σάρωσης και οι Όροι', !backups(sawBackup) && !sawBackup.summary.includes('μαζική καταχώρηση ακινήτων η φωτογραφία') && sawBackup.headline === 'Ενημερώσαμε τους Όρους και την Πολιτική απορρήτου.')
ok('είδε την 2026-11-11 σε αυτή τη συσκευή: το ίδιο', policyNoticeCopy({}, BACKUP_VERSION).summary === sawBackup.summary)
ok('εγγράφηκε με την 2026-11-11', sawBackups({ consent_policy_version: '2026-11-11' }, null) && !sawBackups({ consent_policy_version: '2026-11-10' }, null))
const others = [sawBulk, sawReview, missedReview, never]
ok('όσοι δεν είδαν την 2026-11-11 μαθαίνουν και για τα αντίγραφα ασφαλείας', others.every(backups))
ok('είδε την 2026-11-10 (λογαριασμός): χωρίς μαζική και νομικό έλεγχο', !sawBulk.summary.includes('μαζική καταχώρηση ακινήτων η φωτογραφία') && !sawBulk.summary.includes('υπαναχώρησης'))
ok('είδε την 2026-11-10 σε αυτή τη συσκευή: το ίδιο', policyNoticeCopy({}, BULK_VERSION).summary === sawBulk.summary)
ok('εγγράφηκε με την 2026-11-10: χωρίς τη μαζική καταχώρηση', sawBulkImport({ consent_policy_version: '2026-11-10' }, null) && !sawBulkImport({ consent_policy_version: '2026-11-09' }, null))
ok('είδε την 2026-11-09 (λογαριασμός): η μαζική καταχώρηση και τα αντίγραφα', sawReview.summary.includes('δεν αποθηκεύεται') && sawReview.summary.includes('PDF διαβάζεται μόνο στη συσκευή') && !sawReview.summary.includes('υπαναχώρησης') && !sawReview.summary.includes('συγκαταθέσεις')
  && sawReview.summary.indexOf('μαζική καταχώρηση') < sawReview.summary.indexOf('αντίγραφα ασφαλείας'))
ok('είδε την 2026-11-09: «Ενημερώσαμε τους Όρους και την Πολιτική απορρήτου.»', sawReview.headline === 'Ενημερώσαμε τους Όρους και την Πολιτική απορρήτου.' && sawReview.href === '/terms')
ok('είδε την 2026-11-09 σε αυτή τη συσκευή: μόνο η προσθήκη', policyNoticeCopy({}, LEGAL_REVIEW_VERSION).summary === sawReview.summary)
ok('εγγράφηκε με την 2026-11-09: μόνο η προσθήκη', sawLegalReview({ consent_policy_version: '2026-11-09' }, null))
ok('έκλεισε ήδη την τρέχουσα αλλού: η δική της περίληψη', sawLegalReview({ policy_notice_seen: POLICY_VERSION }, null))
ok('δεν είδε την 2026-11-09: πρώτα ο νομικός έλεγχος, μετά η προσθήκη', missedReview.summary.includes('δικαίωμα υπαναχώρησης του νόμου') && missedReview.summary.includes('χωριστές συγκαταθέσεις')
  && missedReview.summary.indexOf('υπαναχώρησης') < missedReview.summary.indexOf('δεν αποθηκεύεται') && missedReview.summary.includes('PDF διαβάζεται μόνο στη συσκευή')
  && missedReview.summary.indexOf('δεν αποθηκεύεται') < missedReview.summary.indexOf('αντίγραφα ασφαλείας φυλάσσονται'))
ok('δεν είδε την 2026-11-09: «Ενημερώσαμε τους Όρους και την Πολιτική απορρήτου.»', missedReview.headline === 'Ενημερώσαμε τους Όρους και την Πολιτική απορρήτου.' && missedReview.href === '/terms')
ok('χωρίς κανένα ίχνος: όπως όποιος δεν την είδε', never.summary === missedReview.summary && never.headline === missedReview.headline)
ok('άκυρο ίχνος δεν μετρά ως «είδε»', !sawLegalReview({ policy_notice_seen: 'x', consent_policy_version: 20261109 }, 'ναι'))
ok('η περίληψη δεν λέει «εγγύηση»', every.every(c => !/εγγύηση/i.test(c.summary)))
ok('η περίληψη δεν γράφει αριθμούς', everyone.every(c => !/\d/.test(c.summary + c.headline + c.short)))
ok('κανένα κόμμα πριν από «και» στην περίληψη', everyone.every(c => !/,\s+και\s/.test(c.summary + c.headline + c.short)))
ok('καμία παύλα στην περίληψη', everyone.every(c => !/[—–]/.test(c.summary + c.headline + c.short)))
ok('δεν ονομάζει πωλητή που ίσως δεν πουλά', every.every(c => !Object.values(MERCHANT_NAMES).some(n => c.summary.includes(n))))
ok('όποιος έκλεισε την ειδοποίηση της 2026-11-09 βλέπει τη νέα', (POLICY_VERSION as string) !== '2026-11-09' && policyNoticeDue({ policy_notice_seen: '2026-11-09' }, '2026-11-09'))
ok('όποιος έκλεισε την ειδοποίηση της 2026-11-10 τη βλέπει ξανά, μία φορά', (POLICY_VERSION as string) !== '2026-11-10' && policyNoticeDue({ policy_notice_seen: '2026-11-10' }, '2026-11-10') && !policyNoticeDue({ policy_notice_seen: POLICY_VERSION }, null))
ok('η ενημέρωση της 3.10 δεν καλύπτει τη νέα έκδοση', policyNoticeDue({ policy_notice_seen: '2026-10-03' }, '2026-10-03'))

// ── Η ενημέρωση των γραφείων (ΑΠ-11): μία φορά, μόνο σε ιδιοκτήτη από πριν ──
const V = FIRM_NOTICE_VERSION
const owner = { created_at: '2026-10-01T09:00:00Z', user_metadata: { consent_policy_version: '2026-10-04' } }
ok('ιδιοκτήτης από πριν: τη βλέπει', firmNoticeDue(owner, null, V))
ok('λογαριασμός γραφείου: όχι', !firmNoticeDue({ ...owner, user_metadata: { account_kind: 'firm' } }, null, V))
ok('λογαριασμός της ίδιας ημέρας (Αθήνα): όχι', !firmNoticeDue({ created_at: '2026-11-04T22:30:00Z' }, null, V))
ok('λογαριασμός της παραμονής (Αθήνα): τη βλέπει', firmNoticeDue({ created_at: '2026-11-04T21:30:00Z' }, null, V))
ok('νεότερος λογαριασμός: όχι', !firmNoticeDue({ created_at: '2026-11-09T10:00:00Z' }, null, V))
ok('άγνωστη ημερομηνία: όχι', !firmNoticeDue({ user_metadata: {} }, null, V) && !firmNoticeDue({ created_at: 'x' }, null, V))
ok('χωρίς λογαριασμό: όχι', !firmNoticeDue(null, null, V))
ok('την έκλεισε σε αυτή τη συσκευή: όχι', !firmNoticeDue(owner, V, V))
ok('την έκλεισε σε άλλη συσκευή: όχι', !firmNoticeDue({ ...owner, user_metadata: { firm_notice_seen: V } }, null, V))
ok('έκλεισε τη γενική γραμμή της ίδιας έκδοσης: τη βλέπει ακόμη', firmNoticeDue({ ...owner, user_metadata: { policy_notice_seen: V } }, null, V))
ok('σε επόμενη έκδοση πολιτικής: δεν ξαναβγαίνει', !firmNoticeDue(owner, null, '2027-01-10'))
ok('ζει στην τρέχουσα έκδοση της πολιτικής', FIRM_NOTICE_POLICIES.includes(POLICY_VERSION) && firmNoticeDue(owner, null))
ok('στην 2026-11-09 τη βλέπει ακόμη', firmNoticeDue(owner, null, '2026-11-09'))
ok('στην 2026-11-10 τη βλέπει ακόμη', firmNoticeDue(owner, null, '2026-11-10'))
ok('στην 2026-11-11 τη βλέπει ακόμη', firmNoticeDue(owner, null, '2026-11-11'))
ok('στην 2026-11-12 τη βλέπει ακόμη', firmNoticeDue(owner, null, '2026-11-12'))
ok('στην 2026-11-12.2 τη βλέπει ακόμη', firmNoticeDue(owner, null, '2026-11-12.2'))
ok('στην 2026-11-30 τη βλέπει ακόμη', firmNoticeDue(owner, null, '2026-11-30'))
ok('στην 2026-12-10 τη βλέπει ακόμη', firmNoticeDue(owner, null, '2026-12-10'))
ok('όποιος την έκλεισε δεν την ξαναβλέπει στην 2026-11-11', !firmNoticeDue({ ...owner, user_metadata: { firm_notice_seen: V } }, null, '2026-11-11'))
ok('όποιος την έκλεισε δεν την ξαναβλέπει στην 2026-11-10', !firmNoticeDue({ ...owner, user_metadata: { firm_notice_seen: V } }, null, '2026-11-10'))
ok('όποιος την έκλεισε στην 2026-11-05 δεν την ξαναβλέπει στην 2026-11-09', !firmNoticeDue({ ...owner, user_metadata: { firm_notice_seen: V } }, null, '2026-11-09'))
ok('δύο προτάσεις', (FIRM_NOTICE_BODY.match(/\./g) ?? []).length === 2)
ok('λέει ότι ενημερώθηκε η Πολιτική απορρήτου', FIRM_NOTICE_BODY.includes('Πολιτική απορρήτου'))
ok('κανένα κόμμα πριν από «και»', !/,\s+και\s/.test(FIRM_NOTICE_BODY + FIRM_NOTICE_TITLE))
ok('ο σύνδεσμος δείχνει την ενότητα των γραφείων', FIRM_NOTICE_HREF === '/privacy#grafeia')
ok('η ενότητα υπάρχει στην Πολιτική απορρήτου', readFileSync('app/privacy/page.tsx', 'utf8').includes(`id: '${FIRM_NOTICE_HREF.split('#')[1]}'`))

console.log(fail ? `✗ policyNotice: ${fail} απέτυχαν από ${pass + fail}` : `✓ policyNotice: ${pass} έλεγχοι πέρασαν`)
if (fail) process.exit(1)

// npx tsx lib/legal/billingWords.test.ts
//
// ΕΔΩ ΚΡΙΝΕΤΑΙ ΑΝ ΤΑ ΝΟΜΙΚΑ ΚΕΙΜΕΝΑ ΛΕΝΕ ΤΗΝ ΑΛΗΘΕΙΑ.
// Το σφάλμα που γεννά αυτό το αρχείο: ο κώδικας απέκτησε ζωντανό κουμπί
// πληρωμής και πέντε επιφάνειες συνέχισαν να γράφουν «η χρέωση δεν έχει
// ενεργοποιηθεί». Ο έλεγχος δεν ρωτά «τι λέει η σελίδα» — ρωτά αν οι δύο
// καταστάσεις είναι όντως δύο και αν διαλέγονται από τη ΣΩΣΤΗ συνθήκη.
import { readFileSync } from 'node:fs'
import { merchant } from '../billing/merchant'
import { subprocessors, subprocessors as subprocessors0, activeSubprocessors, plannedSubprocessors } from './subprocessors'
import { MERCHANT_NAMES, KNOWN_MERCHANTS, merchantId, PROVIDER_ENV } from './merchant'
import { TRIAL_DAYS, PLANS } from '../billing/plans'
import { PLAN_NAMES_EN } from '../i18n/en/planNames'
import { checkoutIsLive as gateIsLive, checkoutIsLive as gateIsLive0, checkoutState as checkoutState0 } from './checkout'
import { billingWords, billingWords as billingWords0, billingWordsEn, INVITE_ACCESS, INVITE_PLAN_REFUSAL, INVITE_ACCESS_EN, INVITE_PLAN_REFUSAL_EN, SUBSCRIPTION_NOTICES, REVOKED_CHECKOUT_REFUSAL, FIRM_REWARD_RULE, FIRM_REWARD_RULE_EN, FIRM_REWARD_PROGRESS, MYDATA_ACCESS, MYDATA_VIA_FIRM, OWNER_INVITE_FREE } from './billingWords'
import { FIRM_REWARD_CLIENTS, FIRM_ACTIVE_CLIENT_DAYS } from '../billing/firmReward'
import { PAST_DUE_GRACE_DAYS } from '../billing/subscription'
import { INVITE_LIMITS } from '../billing/inviteLimits'
import type { MerchantPort } from '../billing/merchant'
import { IDENTITY, sellerIdentityGaps, sellerIdentityComplete, type LegalIdentity } from './identity'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

/** Ο έμπορος αυτού του περιβάλλοντος, ονομαστικά. */
const mor = (env: Record<string, string | undefined>) => MERCHANT_NAMES[merchantId(env)]

// ΤΑΥΤΟΤΗΤΑ ΠΩΛΗΤΗ ΓΙΑ ΤΗ ΣΟΥΙΤΑ. Από 20/10/2026 το ταμείο ανοίγει μόνο με
// πλήρη ταυτότητα (lib/legal/checkout.ts). Τα πεδία είναι εμφανώς δοκιμαστικά
// και ζουν μόνο εδώ· το IDENTITY της εφαρμογής δεν αγγίζεται.
const SELLER: LegalIdentity = {
  ...IDENTITY,
  legalName: 'ΔΟΚΙΜΑΣΤΙΚΟ ΟΝΟΜΑ',
  address: 'ΔΟΚΙΜΑΣΤΙΚΗ ΔΙΕΥΘΥΝΣΗ',
  afm: 'ΔΟΚΙΜΑΣΤΙΚΟ ΑΦΜ',
  phone: 'ΔΟΚΙΜΑΣΤΙΚΟ ΤΗΛΕΦΩΝΟ',
}

/** Η ΙΔΙΑ συνθήκη με το κουμπί του ταμείου: έμπορος και ταυτότητα πωλητή. */
const checkoutIsLive = (env: Record<string, string | undefined>) => gateIsLive(env, SELLER)

// Ο ΕΜΠΟΡΟΣ, ΖΩΝΤΑΝΟΣ, ΜΕ ΟΛΟΚΛΗΡΟ ΤΟΝ ΧΑΡΤΗ. Ο έμπορος πουλά μόνο με και τα
// οκτώ ζεύγη (τέσσερα πακέτα σε δύο κύκλους): με ένα λιγότερο το ταμείο μένει
// κλειστό και η σουίτα θα δοκίμαζε μόνο την κλειστή κατάσταση, δύο φορές.
const PRODUCTS = 'p1:solo:monthly,p2:solo:annual,p3:owner:monthly:4.99,p4:owner:annual:49.9,'
  + 'p5:agency:monthly,p6:agency:annual,p7:office:monthly,p8:office:annual'
const LIVE = {
  [PROVIDER_ENV]: 'creem',
  CREEM_API_KEY: 'κλειδί',
  CREEM_PRODUCTS: PRODUCTS,
  CREEM_WEBHOOK_SECRET: 'μυστικό',
}
const DARK = {}
// Ο ΙΔΙΟΣ ΕΜΠΟΡΟΣ ΧΩΡΙΣ ΜΕΤΑΒΛΗΤΗ ΕΠΙΛΟΓΗΣ. Ο προεπιλεγμένος πρέπει να
// διαβάζει τα ίδια κλειδιά: αλλιώς μια εγκατάσταση που ξέχασε το
// MERCHANT_PROVIDER θα έμενε με κλειστό ταμείο και ανοιχτά κλειδιά.
const LIVE_2 = {
  CREEM_API_KEY: 'κλειδί',
  CREEM_PRODUCTS: PRODUCTS,
  // Χωρίς μυστικό webhook το ταμείο μένει κλειστό (έλεγχος του PR 558, M3).
  CREEM_WEBHOOK_SECRET: 'μυστικό',
}

// ── Η ΣΥΝΘΗΚΗ ─────────────────────────────────────────────────────────────
ok('με τη ρύθμιση πλήρη, το ταμείο είναι ζωντανό', checkoutIsLive(LIVE))
ok('χωρίς ρύθμιση, δεν είναι', !checkoutIsLive(DARK))
// ΤΟ ΜΙΣΟ ΕΙΝΑΙ ΧΕΙΡΟΤΕΡΟ ΑΠΟ ΤΟ ΤΙΠΟΤΑ και γι' αυτό μετράνε όλα: με
// ζωντανό ταμείο και ξεχασμένο χάρτη προϊόντων, ο πελάτης πληρώνει και ο
// webhook απαντά σφάλμα σε κάθε γεγονός: χρεωμένος, χωρίς πακέτο.
ok('χωρίς χάρτη προϊόντων δεν μετράει ως ζωντανό ταμείο',
  !checkoutIsLive({ ...LIVE, CREEM_PRODUCTS: '' }))
ok('χωρίς κλειδί API δεν μετράει', !checkoutIsLive({ ...LIVE, CREEM_API_KEY: '' }))
ok('χωρίς μυστικό webhook δεν μετράει', !checkoutIsLive({ ...LIVE, CREEM_WEBHOOK_SECRET: '' }))
ok('χάρτης με ζεύγος που λείπει δεν μετράει',
  !checkoutIsLive({ ...LIVE, CREEM_PRODUCTS: PRODUCTS.replace(',p8:office:annual', '') }))

// ── ΧΩΡΙΣ ΔΗΜΟΣΙΑ ΤΑΥΤΟΤΗΤΑ ΠΩΛΗΤΗ ΤΟ ΤΑΜΕΙΟ ΜΕΝΕΙ ΚΛΕΙΣΤΟ ─────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (νομική αξιολόγηση 20/10/2026). Ζωντανό κλειδί στην παραγωγή
// και ανώνυμος φορέας: οι Οροι έλεγαν «η χρέωση γίνεται» και το ταμείο άνοιγε.
// GDPR 13§1 α΄, π.δ. 131/2003 άρθ. 4, ν. 2251/1994 άρθ. 3β§1 β΄–γ΄.
//
// ΙΣΧΥΕΙ ΓΙΑ ΕΜΠΟΡΟ ΠΟΥ ΔΕΝ ΕΙΝΑΙ MERCHANT OF RECORD (απόφαση ιδιοκτήτη
// 21/10/2026): όταν πουλά ο ίδιος ο έμπορος, πωλητής είναι εκείνος· βλ.
// lib/legal/checkout.test.ts. Εδώ ο ίδιος έμπορος ΧΩΡΙΣ δηλωμένο πωλητή.
{
  const NON_MOR = (env: Record<string, string | undefined>): MerchantPort => ({ ...merchant(env), sellerOfRecord: null })
  const gateIsLive = (env: Record<string, string | undefined>, id?: LegalIdentity) => gateIsLive0(env, id, NON_MOR(env))
  const checkoutState = (env: Record<string, string | undefined>, id?: LegalIdentity) => checkoutState0(env, id, NON_MOR(env))
  const billingWords = (env: Record<string, string | undefined>, id?: LegalIdentity) => billingWords0(env, id, NON_MOR(env))
  const subprocessors = (env: Record<string, string | undefined>, id: LegalIdentity) => subprocessors0(env, id, NON_MOR(env))
  const anon: LegalIdentity = { ...SELLER, legalName: null, address: null, afm: null, phone: null }
  ok('πλήρης ρύθμιση εμπόρου και ανώνυμος φορέας: κλειστό', !gateIsLive(LIVE, anon))
  ok('και ο λόγος λέγεται: ταυτότητα', checkoutState(LIVE, anon).closedBy === 'identity')
  ok('χωρίς ρύθμιση ο λόγος είναι ο έμπορος, όποια κι αν είναι η ταυτότητα',
    checkoutState(DARK, SELLER).closedBy === 'merchant' && checkoutState(DARK, anon).closedBy === 'merchant')
  ok('με ρύθμιση και πλήρη ταυτότητα: ανοιχτό, χωρίς λόγο', checkoutState(LIVE, SELLER).live && checkoutState(LIVE, SELLER).closedBy === null)
  for (const f of ['legalName', 'address', 'afm', 'phone'] as const) {
    ok(`λείπει μόνο το ${f}: κλειστό`, !gateIsLive(LIVE, { ...SELLER, [f]: null }))
    ok(`κενό με διαστήματα στο ${f} δεν μετράει`, !gateIsLive(LIVE, { ...SELLER, [f]: '   ' }))
  }
  ok('το ΔΟΥ δεν το ζητά καμία διάταξη: δεν κλείνει το ταμείο', gateIsLive(LIVE, { ...SELLER, doy: null }))
  ok('φυσικό πρόσωπο χωρίς ΓΕΜΗ: ανοιχτό', gateIsLive(LIVE, { ...SELLER, kind: 'natural', gemi: null }))
  ok('εταιρεία χωρίς ΓΕΜΗ: κλειστό', !gateIsLive(LIVE, { ...SELLER, kind: 'company', gemi: null }))
  ok('εταιρεία με ΓΕΜΗ: ανοιχτό', gateIsLive(LIVE, { ...SELLER, kind: 'company', gemi: 'ΔΟΚΙΜΑΣΤΙΚΟ ΓΕΜΗ' }))
  ok('τα κενά απαριθμούνται', sellerIdentityGaps(anon).join() === 'legalName,address,afm,phone')

  // ΤΑ ΛΟΓΙΑ ΓΥΡΙΖΟΥΝ ΣΤΗΝ «ΟΧΙ ΑΚΟΜΗ» ΕΚΔΟΧΗ, ΟΛΑ ΜΑΖΙ.
  const w = billingWords(LIVE, anon), dark = billingWords(DARK, SELLER), open = billingWords(LIVE, SELLER)
  ok('ανώνυμος φορέας: τα λόγια λένε ότι δεν χρεώνουμε', w.live === false && w.chargingToday === dark.chargingToday)
  ok('κανένα σήμα πληρωμής και κανένας πωλητής', w.securedBy === null && w.contractParties === null && w.withdrawalTo === null)
  ok('ο τιμοκατάλογος δείχνει την ειδοποίηση', !!w.pricingNotice)
  ok('η εξήγηση ονομάζει τα πεδία που λείπουν',
    !!w.saleClosedReason && ['ονοματεπώνυμο', 'διεύθυνση', 'ΑΦΜ', 'τηλέφωνο'].every(x => w.saleClosedReason!.includes(x)))
  ok('με πλήρη ταυτότητα καμία εξήγηση', open.saleClosedReason === null && dark.saleClosedReason === null)
  ok('ο έμπορος δεν δηλώνεται ενεργός εκτελών όσο δεν πουλάμε',
    subprocessors(LIVE, anon).find(s => s.name === mor(LIVE))!.active === false)

  // ΚΑΙ ΣΗΜΕΡΑ: το αρχείο της εφαρμογής, όπως είναι. Για έμπορο που δεν
  // είναι merchant of record, όσο λείπει έστω ένα πεδίο το ταμείο μένει κλειστό.
  ok('το IDENTITY της εφαρμογής κρίνεται από την ίδια συνάρτηση',
    gateIsLive(LIVE) === sellerIdentityComplete(IDENTITY))
}

// ── ΟΙ ΔΥΟ ΚΑΤΑΣΤΑΣΕΙΣ ΕΙΝΑΙ ΟΝΤΩΣ ΔΥΟ ────────────────────────────────────
{
  const live = billingWords(LIVE, SELLER), dark = billingWords(DARK, SELLER)
  ok('η σημαία ακολουθεί το ταμείο', live.live === true && dark.live === false)
  const keys = ['chargingToday', 'afterTrial', 'afterTrialShort', 'cardData', 'compMonths', 'howWeArePaid', 'paymentMethodAsked', 'moneyBack', 'firstCharge', 'contractSteps', 'planChange', 'subscriptionPlace', 'renewal', 'merchantRow'] as const
  // Αν μια φράση είναι ίδια και στις δύο καταστάσεις, τότε η μία από τις δύο
  // λέει ψέματα — και δεν θα το έπιανε κανείς, γιατί «υπάρχει διατύπωση».
  for (const k of keys) ok(`η «${k}» διαφέρει ανά κατάσταση`, live[k] !== dark[k])

  ok('όταν χρεώνουμε, δεν λέμε ότι δεν χρεώνουμε',
    !live.chargingToday.includes('δεν έχει ενεργοποιηθεί') && !live.cardData.includes('δεν έχει ενεργοποιηθεί'))
  ok('όταν ΔΕΝ χρεώνουμε, το λέμε', dark.chargingToday.includes('δεν έχει ενεργοποιηθεί'))
  ok('ο έμπορος ονομάζεται όταν χρεώνει', live.chargingToday.includes(mor(LIVE)))
  // Καμία φράση δεν μένει κενή: μια κενή πρόταση σε νομικό κείμενο είναι
  // παράλειψη ενημέρωσης, όχι συντομία.
  for (const k of keys) ok(`καμία κενή φράση: ${k}`, live[k].length > 20 && dark[k].length > 20)

  // Ο ΣΤΟΧΟΣ ΤΩΝ ΣΥΝΕΡΓΑΤΩΝ ΜΕΤΡΑ ΣΥΝΔΡΟΜΗΤΕΣ: χωρίς ταμείο το λέμε, με ταμείο σιωπούμε.
  ok('χωρίς χρέωση, ο στόχος των συνεργατών λέει από πότε ισχύει', !!dark.partnerTarget && dark.partnerTarget.includes('συνδρομητές'))
  ok('με χρέωση, καμία επιφύλαξη', live.partnerTarget === null)

  // Η ΕΙΔΟΠΟΙΗΣΗ ΤΟΥ ΤΙΜΟΚΑΤΑΛΟΓΟΥ ΥΠΑΡΧΕΙ ΜΟΝΟ ΟΣΟ ΔΕΝ ΑΓΟΡΑΖΕΤΑΙ ΤΙΠΟΤΑ.
  ok('χωρίς χρέωση, ο τιμοκατάλογος λέει ότι δεν αγοράζεται ακόμη', !!dark.pricingNotice && dark.pricingNotice.body.includes('χωρίς χρέωση'))
  ok('με χρέωση, καμία ειδοποίηση', live.pricingNotice === null)

  // ΤΑ ΔΕΔΟΜΕΝΑ ΜΕΤΑ ΤΗ ΣΥΝΔΡΟΜΗ: ΤΟ ΔΙΑΣΤΗΜΑ ΤΗΣ ΣΥΝΤΟΜΗΣ ΑΠΑΝΤΗΣΗΣ ΕΙΝΑΙ
  // ΤΟ ΙΔΙΟ ΜΕ ΤΗΣ ΠΟΛΙΤΙΚΗΣ. Χωρίς ταμείο ο καθαρισμός δεν τρέχει, άρα καμία
  // απειλή διαγραφής σε ημέρες· με ταμείο, ο αριθμός της βάσης.
  // ΑΠΟ 25.09.2026 Η ΔΙΑΤΗΡΗΣΗ ΔΕΝ ΕΞΑΡΤΑΤΑΙ ΑΠΟ ΤΟ ΤΑΜΕΙΟ. Ο λογαριασμός χωρίς
  // συνδρομή συνεχίζει στο δωρεάν πακέτο και μένει ώσπου να τον διαγράψει ο
  // ίδιος· η σύντομη απάντηση είναι η ίδια και στις δύο καταστάσεις, επίτηδες.
  ok('η σύντομη διατήρηση είναι ίδια με ή χωρίς ταμείο', live.lapsedRetentionShort === dark.lapsedRetentionShort)
  ok('και δεν απειλεί διαγραφή σε ημέρες', !/\d+ ημέρες/.test(live.lapsedRetentionShort) && live.lapsedRetentionShort.includes('δωρεάν πακέτο'))
  // ΤΟ ΠΛΑΙΣΙΟ ΤΟΥ ΠΑΚΕΤΟΥ ΣΤΗΝ ΕΓΓΡΑΦΗ: με ταμείο λέει τον κύκλο (null),
  // χωρίς ταμείο δεν γράφει «Ετήσια χρέωση» δίπλα σε περιγραφή που λέει «καμία».
  ok('χωρίς χρέωση, η εγγραφή δεν μιλά για κύκλο χρέωσης', !!dark.signupPlanTerms && dark.signupPlanTerms.includes('Χωρίς χρέωση'))
  ok('με χρέωση, η εγγραφή δείχνει τον κύκλο', live.signupPlanTerms === null)

  // ΤΟ ΣΗΜΑ ΤΟΥ ΤΙΜΟΚΑΤΑΛΟΓΟΥ: ΜΟΝΟ ΟΤΑΝ ΧΡΕΩΝΟΥΜΕ, ΜΕ ΤΟ ΟΝΟΜΑ ΑΠΟ ΤΗ ΘΥΡΑ.
  ok('με χρέωση, το σήμα ονομάζει αυτόν που εισπράττει',
    !!live.securedBy && live.securedBy.includes(merchant(LIVE).name))
  ok('χωρίς χρέωση, κανένα σήμα', dark.securedBy === null && dark.securedByLead === null)
  ok('η αρχή του σήματος είναι η αρχή του πλήρους κειμένου', !!live.securedByLead && !!live.securedBy && live.securedBy.startsWith(live.securedByLead))
}

// ── ΤΟ ΜΟΝΤΕΛΟ ΤΩΝ ΧΡΗΜΑΤΩΝ, ΓΡΑΜΜΕΝΟ ΚΑΙ ΚΑΡΦΩΜΕΝΟ ─────────────────────
// Καθε πρόταση εδώ αντιστοιχεί σε κάτι που ΚΑΝΕΙ ο κώδικας. Οταν άλλαξε το
// μοντέλο, τα κείμενα έμειναν πίσω και έλεγαν το ακριβώς αντίθετο: «δεν
// ζητείται μέσο πληρωμής» δίπλα σε μια διαδρομή που ζητά κάρτα την τρίτη
// οθόνη. Οι έλεγχοι είναι λεξιλογικοί επίτηδες — ό,τι υπόσχεται ένα νομικό
// κείμενο δεν επιτρέπεται να αλλάξει κατά λάθος.
{
  const live = billingWords(LIVE, SELLER), dark = billingWords(DARK, SELLER)

  // Η ΔΟΚΙΜΗ ΔΕΝ ΖΗΤΑ ΚΑΡΤΑ, Η ΣΥΝΔΡΟΜΗ ΧΡΕΩΝΕΤΑΙ ΣΤΗΝ ΑΓΟΡΑ (απόφαση 27.09.2026).
  // Ο έμπορος δεν έχει δοκιμή στα προϊόντα του: η πρώτη χρέωση φεύγει την
  // ημέρα της αγοράς. Ενα κείμενο που υπόσχεται «31η ημέρα» είναι ψέμα.
  ok('η ζωντανή διατύπωση λέει ότι η δοκιμή δεν ζητά κάρτα',
    live.afterTrial.includes('χωρίς κάρτα'))
  ok('και ότι η χρέωση γίνεται τη στιγμή της αγοράς',
    live.afterTrial.includes('τη στιγμή της αγοράς'))
  for (const [name, w] of [['afterTrial', live.afterTrial], ['afterTrialShort', live.afterTrialShort],
    ['withdrawal', live.withdrawal], ['firstCharge', live.firstCharge], ['paymentMethodAsked', live.paymentMethodAsked],
    ['withdrawal (ανενεργή)', dark.withdrawal]] as const) {
    ok(`το ${name} δεν υπόσχεται χρέωση την ${TRIAL_DAYS + 1}η ημέρα`, !w.includes(`${TRIAL_DAYS + 1}η`))
  }
  ok('το μέσο πληρωμής ζητείται μετά την επιβεβαίωση του email',
    live.paymentMethodAsked.includes('επιβεβαίωση του email'))
  ok('η σύντομη μορφή λέει πότε γίνεται η χρέωση',
    live.firstCharge.includes('τη στιγμή της αγοράς'))
  // Κάθε επιφάνεια που δανείζεται το firstCharge έχει ήδη πει τις ημέρες της
  // δοκιμής στην προηγούμενη πρόταση (TRIAL_OFFER, περιγραφή εγγραφής).
  for (const [name, w] of [['live', live], ['dark', dark]] as const)
    ok(`το firstCharge (${name}) δεν ξαναλέει τις ${TRIAL_DAYS} ημέρες`, !w.firstCharge.includes(String(TRIAL_DAYS)))
  ok('και χωρίς ταμείο δεν υπόσχεται καμία χρέωση',
    dark.firstCharge.includes('δεν έχει ενεργοποιηθεί'))
  // ΚΑΜΙΑ ΔΗΛΩΣΗ ΠΟΥ ΔΕΝ ΖΗΤΕΙΤΑΙ ΠΟΥΘΕΝΑ. Το ταμείο δεν ρωτά για «άμεση
  // έναρξη της παροχής»· η επιστροφή είναι ολόκληρη και δεν τη χρειάζεται.
  ok('η υπαναχώρηση δεν επικαλείται δήλωση που δεν ζητείται',
    !live.withdrawal.includes('δηλώσεις ρητά'))
  ok('και λέει ποιος εκτελεί την επιστροφή',
    live.withdrawal.includes('εξέδωσε το παραστατικό'))

  // ΤΟ ΔΙΚΑΙΩΜΑ ΤΟΥ ΝΟΜΟΥ ΔΕΝ ΠΑΡΟΥΣΙΑΖΕΤΑΙ ΩΣ ΔΙΚΗ ΜΑΣ ΕΓΓΥΗΣΗ (Ο-1, 09/11/2026).
  // Για τον καταναλωτή οι 14 ημέρες από την αγορά ΕΙΝΑΙ η υπαναχώρηση του
  // ν. 2251/1994· η δέσμευση μένει δική μας μόνο για τον επαγγελματία.
  for (const [name, w] of [['ζωντανή', live], ['ανενεργή', dark]] as const) {
    ok(`η ${name} σύντομη μορφή λέει ότι το δικαίωμα είναι του νόμου`,
      w.moneyBack.includes('από τον νόμο (ν. 2251/1994) δικαίωμα υπαναχώρησης'))
    ok(`η ${name} σύντομη μορφή δεν λέει «εγγύηση»`, !/εγγύηση/i.test(w.moneyBack) && !/εγγύηση/i.test(w.withdrawal))
    ok(`η ${name} υπαναχώρηση κρατά τη δέσμευση για τον επαγγελματία`,
      w.withdrawal.includes('ως επαγγελματίας') && w.withdrawal.includes('14 ημέρες από αυτήν'))
  }
  ok('η ζωντανή υπαναχώρηση επιστρέφει ολόκληρο το ποσό',
    live.withdrawal.includes('επιστροφή ολόκληρου του ποσού'))
  // ΤΑ ΧΡΗΜΑΤΑ ΤΑ ΕΠΙΣΤΡΕΦΕΙ Ο ΕΜΠΟΡΟΣ: καμία πρόταση δεν λέει «επιστρέφουμε».
  ok('η σύντομη μορφή δεν λέει ότι επιστρέφουμε εμείς', !live.moneyBack.includes('επιστρέφουμε'))
  // Η ΥΠΑΝΑΧΩΡΗΣΗ ΔΕΝ ΑΠΑΓΟΡΕΥΕΙ ΤΟΝ ΠΩΛΗΤΗ ΩΣ ΠΑΡΑΛΗΠΤΗ.
  ok('η δήλωση πηγαίνει και στον έμπορο', !!live.withdrawalVia && live.withdrawalVia.includes('απευθείας') && !live.withdrawalVia.includes('όχι στην'))
  ok('με κλειστό ταμείο δεν υπάρχει παραλήπτης εμπόρου', dark.withdrawalVia === null && dark.withdrawalTo === null)
  // Η ΔΕΣΜΕΥΣΗ ΓΙΑ ΤΟΝ ΕΠΑΓΓΕΛΜΑΤΙΑ ΓΡΑΦΕΤΑΙ ΜΙΑ ΦΟΡΑ: ίδια στα ψιλά του
  // τιμοκαταλόγου και στην παράγραφο της υπαναχώρησης.
  for (const w of [live, dark]) {
    const pro = w.moneyBack.slice(w.moneyBack.indexOf('Σε αγορά'))
    ok('η δέσμευση του επαγγελματία είναι ίδια στις δύο θέσεις', pro.length > 20 && w.withdrawal.includes(pro))
  }
  ok('και λέει από πότε μετρά η προθεσμία', live.withdrawal.includes('τη στιγμή της αγοράς') && live.withdrawal.includes('από εκεί μετρά η προθεσμία'))
  // ΟΙ ΟΡΟΙ ΕΓΡΑΦΑΝ «14 ΗΜΕΡΕΣ» ΤΡΕΙΣ ΦΟΡΕΣ ΣΕ ΜΙΑ ΠΑΡΑΓΡΑΦΟ. Μένουν οι δύο
  // που είναι διαφορετικές προθεσμίες: η δέσμευση για τον επαγγελματία και ο
  // χρόνος της επιστροφής.
  for (const [name, w] of [['ζωντανή', live.withdrawal], ['ανενεργή', dark.withdrawal]] as const)
    ok(`η ${name} υπαναχώρηση λέει τις 14 ημέρες το πολύ δύο φορές`, (w.match(/14 ημέρ/g) ?? []).length <= 2)
  // Η §6 λέει τις ημέρες της δοκιμής μία φορά, στην παράγραφο πριν από αυτό το κείμενο.
  for (const [name, w] of [['ζωντανό', live.afterTrial], ['ανενεργό', dark.afterTrial]] as const)
    ok(`το ${name} afterTrial δεν ξαναλέει τις ${TRIAL_DAYS} ημέρες`, !w.includes(`${TRIAL_DAYS} ημερ`))

  // Η ΑΝΕΝΕΡΓΗ ΚΑΤΑΣΤΑΣΗ ΜΕΝΕΙ ΑΝΕΝΕΡΓΗ, χωρίς να υπόσχεται χρεώσεις.
  ok('χωρίς ταμείο, καμία υπόσχεση για χρέωση',
    dark.afterTrial.includes('δεν έχει ενεργοποιηθεί'))
  // ΑΝΑΝΕΩΣΗ, ΑΛΛΑΓΗ ΠΑΚΕΤΟΥ ΚΑΙ ΚΑΡΤΑ ΜΙΛΟΥΝ ΣΤΟΝ ΧΡΟΝΟ ΤΟΥΣ. Οι Οροι τα έγραφαν
  // στον ενεστώτα δίπλα σε παράγραφο που έλεγε ότι σήμερα δεν χρεώνεται τίποτα.
  for (const k of ['subscriptionPlace', 'renewal'] as const)
    ok(`χωρίς ταμείο, το «${k}» μιλά για όταν ενεργοποιηθεί η χρέωση`, dark[k].startsWith('Όταν ενεργοποιηθεί'))
  // ΚΑΙ ΔΕΝ ΥΠΟΣΧΕΤΑΙ ΑΛΛΑΓΗ ΠΟΥ Η ΔΙΑΔΡΟΜΗ ΑΡΝΕΙΤΑΙ (12/11/2026). Το
  // app/api/billing/plan/route.ts απαντά 403 χωρίς συνδρομή και 503 με κλειστό
  // ταμείο: το «το αλλάζεις όποτε θέλεις… σήμερα δεν κοστίζει» ήταν ψευδές.
  ok('χωρίς ταμείο, η αλλαγή πακέτου λέει ότι οι συνδρομές δεν έχουν ανοίξει',
    dark.planChange.startsWith('Οι συνδρομές δεν έχουν ανοίξει ακόμη') && dark.planChange.includes('δεν αγοράζεις ούτε αλλάζεις πακέτο'))
  ok('χωρίς ταμείο, καμία υπόσχεση αλλαγής πακέτου σήμερα',
    !/αλλάζεις όποτε θέλεις|σήμερα η αλλαγή δεν κοστίζει/.test(dark.planChange))
  const darkEn = billingWordsEn(DARK, SELLER)
  ok('και στα αγγλικά: καμία αλλαγή πακέτου σήμερα',
    darkEn.planChange.startsWith('Subscriptions are not open yet') && !/change plans at any time|costs nothing/.test(darkEn.planChange))
  // Η ΔΙΑΔΡΟΜΗ ΚΡΑΤΑ ΑΚΟΜΗ ΤΗΝ ΑΡΝΗΣΗ: αν ανοίξει ποτέ η αλλαγή χωρίς ταμείο,
  // η πρόταση από πάνω γίνεται ψευδής ανάποδα και ο έλεγχος κοκκινίζει.
  const planRoute = readFileSync('app/api/billing/plan/route.ts', 'utf8')
  ok('η αλλαγή πακέτου χωρίς συνδρομή απαντά 403', /if \(!subscriptionId\)[\s\S]{0,200}status: 403/.test(planRoute))
  ok('η αλλαγή πακέτου με κλειστό ταμείο απαντά 503', /if \(!checkoutIsLive\(process\.env\)\)[\s\S]{0,300}status: 503/.test(planRoute))
  // ΚΑΙ Η ΥΠΑΝΑΧΩΡΗΣΗ ΔΕΝ ΠΕΡΙΓΡΑΦΕΙ ΠΕΡΙΠΤΩΣΗ ΠΟΥ ΔΕΝ ΥΠΑΡΧΕΙ: σε συνδρομή
  // «πλήρης εκτέλεση εντός 14 ημερών» δεν συμβαίνει ποτέ.
  ok('η υπαναχώρηση δεν μιλά για πλήρη εκτέλεση', !live.withdrawal.includes('πλήρη εκτέλεση') && !dark.withdrawal.includes('πλήρη εκτέλεση'))
  ok('χωρίς ταμείο, η υπαναχώρηση δεν κοστίζει τίποτα', dark.withdrawal.includes('δεν οφείλεις τίποτα'))

  // ── Ο ΛΟΓΑΡΙΑΣΜΟΣ ΧΩΡΙΣ ΣΥΝΔΡΟΜΗ ΔΕΝ ΜΕΝΕΙ ΓΙΑ ΠΑΝΤΑ ─────────────────
  // Η πολιτική σβήνει δεδομένα, άρα η ενημέρωση δεν είναι διακοσμητική: το
  // άρθρο 13§2 στοιχείο α΄ GDPR ζητά να λέγεται ΤΟ ΔΙΑΣΤΗΜΑ, όχι ότι
  // «κάποτε διαγράφονται». Και τα δύο κείμενα, το μακρύ και το σύντομο, το
  // λένε με τον ίδιο αριθμό: γραμμένος δύο φορές, θα απέκλινε.
  // ΑΠΟ 25.09.2026: χωρίς συνδρομή ο λογαριασμός ΣΥΝΕΧΙΖΕΙ στο δωρεάν πακέτο.
  // Και τα δύο κείμενα το λένε με το όνομα του πακέτου και κανένα δεν απειλεί
  // με διαγραφή, γιατί το χρονόμετρο της διαγραφής αφαιρέθηκε από τη βάση.
  for (const [name, w] of [['μακρύ', live.afterTrial], ['σύντομο', live.afterTrialShort]] as const) {
    ok(`το ${name} κείμενο λέει ότι συνεχίζεις στο δωρεάν πακέτο`, w.includes(`«${PLANS.free.name}»`))
    // «δεν διαγράφονται» (τα ακίνητα πέρα από το πρώτο) είναι υπόσχεση, όχι απειλή.
    ok(`και δεν απειλεί με διαγραφή`, !/(?<!δεν )διαγράφ/.test(w))
  }
  ok('η πολιτική διατήρησης δεν σβήνει λογαριασμό επειδή δεν πληρώνει', live.lapsedRetention.includes('Δεν διαγράφεται αυτόματα'))
  // ΚΑΙ ΟΤΑΝ ΔΕΝ ΥΠΑΡΧΕΙ ΤΑΜΕΙΟ, ΔΕΝ ΑΠΕΙΛΕΙΤΑΙ ΚΑΝΕΙΣ. Το «δεν πλήρωσες»
  // όταν δεν υπάρχει τρόπος να πληρώσεις είναι δικό μας κενό: ο σαρωτής δεν
  // τρέχει (φρένο στη βάση) και το κείμενο δεν επιτρέπεται να λέει άλλα.
  ok('χωρίς ταμείο, καμία απειλή διαγραφής',
    !/διαγράφ|διαγραφή/.test(dark.afterTrialShort))

  // Η ΣΥΝΤΟΜΗ ΜΟΡΦΗ ΓΡΑΦΤΗΚΕ ΓΙΑ ΤΟ ΜΕΤΡΟ ΤΩΝ ΣΥΧΝΩΝ ΕΡΩΤΗΣΕΩΝ: δύο γραμμές
  // στα 1044px, δηλαδή ως περίπου 280 χαρακτήρες. Πάνω από αυτό ξαναγίνεται
  // η παράγραφος που ήρθε να αντικαταστήσει.
  for (const [name, w] of [['ζωντανή', live.afterTrialShort], ['ανενεργή', dark.afterTrialShort]] as const) {
    ok(`η ${name} σύντομη μορφή μένει στο μέτρο της απάντησης (${w.length})`, w.length <= 300)
  }
}

// ── ΤΟ ΜΗΤΡΩΟ ΥΠΕΡΓΟΛΑΒΩΝ ΑΚΟΛΟΥΘΕΙ ──────────────────────────────────────
// Είναι μηχαναγνώσιμο δημοσιευμένο έγγραφο του άρθρου 28 GDPR: ένα `false`
// εκεί δεν είναι σχόλιο, είναι δήλωση προς το υποκείμενο.
{
  const merchantOf = (env: Record<string, string | undefined>) =>
    subprocessors(env, SELLER).find(s => s.name === mor(env))!
  ok('με ζωντανό ταμείο ο πάροχος πληρωμών είναι ενεργός', merchantOf(LIVE).active === true)
  ok('χωρίς ταμείο δεν είναι', merchantOf(DARK).active === false)
  ok('και μετακινείται ανάμεσα στους δύο καταλόγους',
    activeSubprocessors(LIVE, SELLER).some(s => s.name === mor(LIVE))
    && plannedSubprocessors(DARK, SELLER).some(s => s.name === mor(DARK)))
  ok('η αιτιολόγηση του παρόχου δανείζεται τη μία διατύπωση',
    merchantOf(DARK).purpose.includes(billingWords(DARK, SELLER).merchantRow)
    && merchantOf(LIVE).purpose.includes(billingWords(LIVE, SELLER).merchantRow))
  // Η ΓΡΑΜΜΗ ΤΟΥ ΕΜΠΟΡΟΥ ΔΕΝ ΜΙΛΑ ΓΙΑ «ΤΟΝ ΠΑΡΟΧΟ ΠΛΗΡΩΜΩΝ»: ο πάροχος είναι
  // ο ίδιος και η τρίτη πρόσωπη αναφορά διαβαζόταν σαν να υπάρχει κι άλλος.
  ok('η γραμμή του εμπόρου δεν αναφέρεται στον εαυτό της ως τρίτο',
    !merchantOf(DARK).purpose.includes('ο πάροχος πληρωμών'))
  // Οι υπόλοιποι πάροχοι δεν παρασύρονται από τη μεταβλητή της χρέωσης.
  const others = (env: Record<string, string | undefined>) =>
    subprocessors(env, SELLER).filter(s => s.name !== mor(env)).map(s => `${s.name}:${s.active}`).join()
  ok('κανένας άλλος πάροχος δεν αλλάζει κατάσταση', others(LIVE) === others(DARK))
}

// ── ΑΛΛΑΖΕΙ Ο ΕΜΠΟΡΟΣ, ΑΛΛΑΖΟΥΝ ΚΑΙ ΤΑ ΚΕΙΜΕΝΑ ───────────────────────────
// ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΓΕΝΝΑ ΑΥΤΗ ΤΗΝ ΕΝΟΤΗΤΑ. Το όνομα του εμπόρου ήταν σταθερά, ενώ
// ο κώδικας είχε ήδη δύο εμπόρους και μεταβλητή που διαλέγει ποιος εισπράττει.
// Την ημέρα που η μεταβλητή γύριζε, η Πολιτική απορρήτου, οι Οροι και το
// μητρώο υπεργολάβων θα ονόμαζαν τον προηγούμενο: θα δήλωναν στο υποκείμενο
// ως εκτελούντα την επεξεργασία εταιρεία που δεν αγγίζει τα δεδομένα του.
{
  ok('χωρίς μεταβλητή ισχύει ο προεπιλεγμένος (creem)', merchantId(DARK) === 'creem')
  ok('η μεταβλητή διαλέγει ρητά τον ίδιο', merchantId(LIVE) === 'creem')
  ok('κεφαλαία και κενά δεν χαλούν το όνομα',
    merchantId({ [PROVIDER_ENV]: '  CREEM ' }) === 'creem')

  // ΑΓΝΩΣΤΟ ΟΝΟΜΑ ΠΕΤΑ. Σιωπηλή πτώση στον προεπιλεγμένο θα σήμαινε ότι η
  // εφαρμογή χρεώνει από άλλον πάροχο απ' ό,τι νομίζει όποιος τη ρύθμισε.
  let threw = ''
  try { merchantId({ [PROVIDER_ENV]: 'stripe' }) } catch (e) { threw = String(e) }
  ok('άγνωστο όνομα δεν πέφτει σιωπηλά στον προεπιλεγμένο', threw.includes(PROVIDER_ENV))
  // ΚΑΙ Ο ΠΑΛΙΟΣ ΠΑΡΟΧΟΣ ΕΙΝΑΙ ΠΛΕΟΝ ΑΓΝΩΣΤΟΣ. Ο κώδικάς του αφαιρέθηκε· μια
  // ξεχασμένη μεταβλητή στον Vercel πρέπει να σκάσει, όχι να χρεώνει άλλος.
  let threwOld = ''
  try { merchantId({ [PROVIDER_ENV]: 'lemon' }) } catch (e) { threwOld = String(e) }
  ok('ο αφαιρεμένος πάροχος δεν επιλέγεται πια', threwOld.includes(PROVIDER_ENV))

  // ΞΕΝΑ ΟΝΟΜΑΤΑ, ΠΕΖΑ: ο φύλακας των ισχυρισμών κόβει το όνομα άλλου
  // παρόχου γραμμένο κυριολεκτικά, ακόμη και σε σουίτα.
  const FOREIGN = /stripe|paddle|lemon/i
  const others: string[] = KNOWN_MERCHANTS.filter(id => id !== 'creem').map(id => MERCHANT_NAMES[id])
  const w2 = billingWords(LIVE_2, SELLER)
  ok('ο έμπορος είναι ζωντανός και χωρίς μεταβλητή επιλογής', w2.live === true)
  ok('τα λόγια ονομάζουν αυτόν που εισπράττει',
    w2.chargingToday.includes(MERCHANT_NAMES.creem) && w2.cardData.includes(MERCHANT_NAMES.creem))
  ok('και ΔΕΝ ονομάζουν άλλον πάροχο',
    !FOREIGN.test(w2.chargingToday) && !FOREIGN.test(w2.cardData)
    && others.every(o => !w2.chargingToday.includes(o) && !w2.cardData.includes(o)))

  const reg2 = subprocessors(LIVE_2, SELLER)
  ok('το μητρώο υπεργολάβων γράφει τον ίδιο έμπορο',
    reg2.some(s => s.name === MERCHANT_NAMES.creem && s.active))
  ok('και δεν γράφει άλλον πάροχο πληρωμών',
    !reg2.some(s => FOREIGN.test(s.name) || others.includes(s.name)))
}

// ── ΤΑ ΟΡΙΑ ΤΗΣ ΠΡΟΣΚΛΗΣΗΣ ΣΤΗ ΔΟΚΙΜΗ: ΟΙ ΑΡΙΘΜΟΙ ΤΗΣ ΒΑΣΗΣ ─────────────────
// Το INVITE_LIMITS το κρατά ίσο με τη `send_quota_rule` το accountantInvites.test.ts.
// Εδώ: η πρόταση της οθόνης τους λέει ΑΥΤΟΥΣ και κανέναν άλλον αριθμό.
{
  const nums = (t: string) => (t.match(/\d+/g) ?? []).map(Number)
  // Η κάρτα: γραφείο χωρίς χρέωση (ημέρα, σύνολο ως τον πρώτο πελάτη). ΚΑΝΕΝΑ
  // ΠΑΚΕΤΟ (απόφαση συμβουλίου 22/12/2026): η κάρτα ζει μόνο στην οθόνη του
  // λογιστή και εκεί δεν φτάνει λέξη πακέτου ή αναβάθμισης. Τα όρια του δικού
  // του λογαριασμού τα λέει η γραμμή του `allowanceLine`, από τη βάση.
  const card = [INVITE_LIMITS.freeFirmPerDay, INVITE_LIMITS.trialTotal]
  ok('πρόσκληση (κάρτα): λέει τα όρια της βάσης', JSON.stringify(nums(INVITE_ACCESS)) === JSON.stringify(card))
  ok('πρόσκληση (κάρτα, αγγλικά): τα ίδια όρια', JSON.stringify(nums(INVITE_ACCESS_EN)) === JSON.stringify(card))
  // Η άρνηση δείχνει τον δρόμο που δουλεύει σε κάθε πακέτο: ο σύνδεσμος του πελάτη.
  ok('πρόσκληση (άρνηση): κανένας αριθμός, κανένα όριο προς τον λογιστή', nums(INVITE_PLAN_REFUSAL).length === 0 && nums(INVITE_PLAN_REFUSAL_EN).length === 0)
  ok('πρόσκληση (άρνηση): ο δρόμος του συνδέσμου', /σύνδεσμ/.test(INVITE_PLAN_REFUSAL) && /link/.test(INVITE_PLAN_REFUSAL_EN))
  for (const [name, line] of [['κάρτα', INVITE_ACCESS], ['κάρτα, αγγλικά', INVITE_ACCESS_EN], ['άρνηση', INVITE_PLAN_REFUSAL], ['άρνηση, αγγλικά', INVITE_PLAN_REFUSAL_EN]] as const) {
    ok(`πρόσκληση (${name}): κανένα όνομα πακέτου, καμία δοκιμή ή αναβάθμιση`,
      ![...Object.values(PLANS).map(pl => `«${pl.name}»`), ...Object.values(PLAN_NAMES_EN).map(n => `“${n}”`)].some(n => line.includes(n)) && !/δοκιμ|trial|αναβάθμ|upgrade|πακέτ|(?<![\p{L}\p{N}])plan(?![\p{L}\p{N}])/iu.test(line))
  }
  ok('πρόσκληση: το γραφείο ανοίγει χωρίς χρέωση', /Χωρίς χρέωση για λογιστικό γραφείο/.test(INVITE_ACCESS) && /χωρίς χρέωση στο γραφείο/.test(INVITE_PLAN_REFUSAL))
  for (const [name, line] of [['κάρτα', INVITE_ACCESS], ['άρνηση', INVITE_PLAN_REFUSAL], ['κανόνας ανταμοιβής', FIRM_REWARD_RULE], ['myDATA μέσω γραφείου', MYDATA_VIA_FIRM], ['myDATA', MYDATA_ACCESS], ...Object.entries(FIRM_REWARD_PROGRESS)] as const) {
    ok(`πρόσκληση (${name}): χωρίς κόμμα πριν από το «και»`, !/,\s*και\s/.test(line))
  }
}

// ── Η ΑΝΤΑΜΟΙΒΗ ΤΟΥ ΓΡΑΦΕΙΟΥ: ΟΙ ΑΡΙΘΜΟΙ ΤΟΥ firmReward.ts (απόφαση 21/12/2026) ──
{
  const nums = (t: string) => (t.match(/\d+/g) ?? []).map(Number)
  const want = JSON.stringify([FIRM_REWARD_CLIENTS])
  ok('ανταμοιβή γραφείου: ο στόχος από τον κώδικα', JSON.stringify(nums(FIRM_REWARD_RULE)) === want)
  ok('ανταμοιβή γραφείου (αγγλικά): ο ίδιος αριθμός', JSON.stringify(nums(FIRM_REWARD_RULE_EN)) === want)
  ok('ανταμοιβή γραφείου: λέει ότι οι προσκλήσεις δεν χρεώνονται', /προσκλήσεις χωρίς χρέωση/.test(FIRM_REWARD_RULE) && /invitations: no charge/.test(FIRM_REWARD_RULE_EN))
  ok('πρόοδος: οι ημέρες του ενεργού πελάτη από τον κώδικα', FIRM_REWARD_PROGRESS.rule.includes(String(FIRM_ACTIVE_CLIENT_DAYS)))
  ok('ανταμοιβή γραφείου: όχι μετρητά', !/μετρητ|€|ευρώ/i.test(FIRM_REWARD_RULE))
  ok('myDATA: το δικό κλειδί με πακέτο, μέσω του λογιστή χωρίς χρέωση', /δικό σου κλειδί/.test(MYDATA_ACCESS) && /μέσω του λογιστή σου δεν χρεώνεται/.test(MYDATA_ACCESS) && /δεν χρεώνεται σε κανένα πακέτο/.test(MYDATA_VIA_FIRM))
  ok('πρόοδος: ο στόχος από τον κώδικα', FIRM_REWARD_PROGRESS.count.includes(String(FIRM_REWARD_CLIENTS)))
}

// ── Η ΚΑΡΤΑ ΤΗΣ ΣΥΝΔΡΟΜΗΣ ΜΕΤΑ ΑΠΟ ΕΠΙΣΤΡΟΦΗ Ή ΑΜΦΙΣΒΗΤΗΣΗ (έλεγχος του PR 558, M2) ──
// Η συνδρομή στον Creem ΔΕΝ ακυρώνεται: το κείμενο δεν επιτρέπεται να λέει
// ότι σταμάτησε ούτε να στέλνει σε νέα αγορά. Λέει ότι η πρόσβαση έκλεισε και
// στέλνει στην υποστήριξη.
for (const [name, text] of [['refund', SUBSCRIPTION_NOTICES.refund], ['dispute', SUBSCRIPTION_NOTICES.dispute]] as const) {
  ok(`${name}: λέει ότι η πρόσβαση έκλεισε`, /πρόσβαση/.test(text) && /έκλεισε/.test(text))
  ok(`${name}: δεν λέει ότι η συνδρομή σταμάτησε`, !/σταμάτησε|ακυρώθηκε|έληξε/.test(text))
  ok(`${name}: δεν στέλνει σε νέα αγορά`, !/διάλεξε πακέτο|αγόρασε|νέα συνδρομή/.test(text))
  ok(`${name}: στέλνει στην υποστήριξη`, /υποστήριξη/.test(text))
  ok(`${name}: έχει θέση για ημερομηνία`, text.includes('{date}'))
}
ok('η άρνηση νέου ταμείου στέλνει στην υποστήριξη', /υποστήριξη/.test(REVOKED_CHECKOUT_REFUSAL))
ok('η χάρη λέγεται με τις ημέρες του κώδικα', SUBSCRIPTION_NOTICES.pastDueOver.includes(`${PAST_DUE_GRACE_DAYS} ημέρες`))

// ── Η ΠΡΟΣΚΛΗΣΗ ΤΟΥ ΛΟΓΙΣΤΗ ΠΡΟΣ ΤΟΝ ΠΕΛΑΤΗ (/logistis, 23/12/2026) ──────────
// Λέει ΜΟΝΟ ό,τι ισχύει για το δωρεάν πακέτο, από το PLANS: όσα ακίνητα, χωρίς
// συνδρομή και χωρίς κάρτα. Αν το πακέτο αποκτήσει τιμή, η φράση σβήνει (null).
{
  const one = PLANS.free.maxProperties === 1
  ok('πρόσκληση πελάτη: υπάρχει όσο το πακέτο είναι χωρίς τιμή', (PLANS.free.priceMonthly === 0) === (OWNER_INVITE_FREE !== null))
  ok('πρόσκληση πελάτη: λέει το ένα ακίνητο του πακέτου', !one || /ένα ακίνητο/.test(OWNER_INVITE_FREE ?? ''))
  ok('πρόσκληση πελάτη: λέει συνδρομή και μέσο πληρωμής', /συνδρομή/.test(OWNER_INVITE_FREE ?? '') && /κάρτα/.test(OWNER_INVITE_FREE ?? ''))
  ok('πρόσκληση πελάτη: ούτε «δωρεάν» ούτε δοκιμή', !/δωρε[άα]ν|δοκιμ/i.test(OWNER_INVITE_FREE ?? ''))
  ok('πρόσκληση πελάτη: απρόσωπη, στέκεται και στον ενικό και στον πληθυντικό', !/(^|[\s,.;])(σου|σας|σε)([\s,.;]|$)/.test(OWNER_INVITE_FREE ?? ''))
}

console.log(fail === 0 ? `✓ billingWords: ${pass} έλεγχοι πέρασαν` : `✗ billingWords: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)

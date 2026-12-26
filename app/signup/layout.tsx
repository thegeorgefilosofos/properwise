// ═══════════════════════════════════════════════════════════════════════════
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ ΑΥΤΟ ΤΟ ΑΡΧΕΙΟ
// ─────────────────────────────────────────────────────────────────────────
// Η σελίδα εγγραφής είναι `'use client'` — έχει φόρμα, κατάσταση και ελέγχους
// κωδικού. Ένα component πελάτη ΔΕΝ μπορεί να εξάγει `metadata`, οπότε η
// σελίδα κληρονομούσε τον τίτλο της ρίζας: ο επισκέπτης έβλεπε «PROPERWISE»
// σε καρτέλα και σε σελιδοδείκτη, χωρίς να ξεχωρίζει από την αρχική και η
// μηχανή αναζήτησης έβρισκε δύο σελίδες με τον ίδιο τίτλο και την ίδια
// περιγραφή — ενώ η εγγραφή είναι στον χάρτη με προτεραιότητα 0,8.
//
// Το layout είναι component διακομιστή, άρα εδώ τα μεταδεδομένα επιτρέπονται.
// Περιτυλίγει τη φόρμα με τον πάροχο των όρων χρέωσης και με το περίγραμμα
// των δύο στηλών (βλ. πιο κάτω).
// ═══════════════════════════════════════════════════════════════════════════
import { perRequest } from '@/lib/security/perRequest';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { siteUrl } from '@/lib/core/site';
import { publicMetadata } from '../publicMetadata';
import { PLANS, PLAN_ORDER } from '@/lib/billing/plans';
import { TRIAL_PLAN } from '@/lib/billing/entitlements';
import { TRIAL_SCANS_PER_MONTH } from '@/lib/billing/aiLimits';
import { signupCta } from '@/lib/billing/trialOffer';
import { billingWords, SURVEY_TRIAL_WORDS, signupTrialLine } from '@/lib/legal/billingWords';
import { PlanTermsProvider, type SignupCtas } from './PlanTerms';
import AuthFrame from '../AuthFrame';

// ΤΟ «ΧΩΡΙΣ ΚΑΡΤΑ» ΕΦΥΓΕ ΓΙΑΤΙ ΕΠΑΨΕ ΝΑ ΙΣΧΥΕΙ. Μετά την επιβεβαίωση του email
// ο νέος λογαριασμός προσγειώνεται στο ταμείο και δίνει κάρτα. Η περιγραφή
// αυτή είναι ό,τι διαβάζει ο κόσμος στα αποτελέσματα αναζήτησης, δηλαδή η
// υπόσχεση ΠΡΙΝ από κάθε άλλη — και γι' αυτό δεν γράφεται με το χέρι: το
// `generateMetadata` τρέχει στον διακομιστή, όπου η αλήθεια για τη χρέωση
// είναι γνωστή. Στατικό `metadata` δεν θα μπορούσε να τη ρωτήσει.
export function generateMetadata(): Metadata {
  // ΔΙΚΗ ΤΗΣ ΚΑΡΤΑ ΚΟΙΝΟΠΟΙΗΣΗΣ. Χωρίς openGraph η σελίδα κληρονομούσε το
  // og:url της αρχικής: ο σύνδεσμος παραπομπής /signup?ref=… κοινοποιούνταν
  // ως η αρχική και η παραπομπή χανόταν.
  return publicMetadata({
    // Το όνομα μέσα στον τίτλο: «properwise εγγραφή» είναι ερώτημα μάρκας.
    title: 'Εγγραφή στο PROPERWISE: λογαριασμός χωρίς συνδρομή',
    // ΠΡΩΤΑ ΤΟ ΔΩΡΕΑΝ ΠΑΚΕΤΟ, ΜΕΤΑ Η ΔΟΚΙΜΗ (έλεγχος κειμένων 06.10.2026). Ελεγε
    // σκέτο «ξεκίνα τη δοκιμή», ενώ τα «Ξεκίνα δωρεάν» της αρχικής φέρνουν εδώ
    // όποιον διαλέγει το δωρεάν πακέτο. Η δοκιμή ισχύει για κάθε νέο λογαριασμό
    // (`trialState`) και λέγεται με το πακέτο που δίνει, από τις πηγές τους.
    //
    // ΧΩΡΙΣ ΤΗΝ ΠΡΟΤΑΣΗ ΤΗΣ ΧΡΕΩΣΗΣ (27.10.2026). Με το `firstCharge` η περιγραφή
    // έβγαινε 220 χαρακτήρες χωρίς ταμείο και 199 με ταμείο· η σελίδα
    // αποτελεσμάτων κόβει γύρω στους 155, δηλαδή στη μέση της πρότασης για την
    // κάρτα. Μισή πρόταση για χρέωση είναι χειρότερη από καμία: οι όροι της
    // δοκιμής και της χρέωσης φαίνονται στη σελίδα, από το billingWords
    // (`trialBadge`, `signupPlanTerms`). Ο φύλακας guard-meta-description κρατά
    // το μήκος στα 70–160.
    description: `Δημιουργία λογαριασμού στο πακέτο «${PLANS.free.name}», χωρίς συνδρομή. ${signupTrialLine(PLANS[TRIAL_PLAN].name, TRIAL_SCANS_PER_MONTH)}`,
    url: siteUrl('/signup'),
  });
}

// ΚΑΙ Η ΦΟΡΜΑ ΜΑΘΑΙΝΕΙ ΑΠΟ ΕΔΩ ΑΝ ΧΡΕΩΝΟΥΜΕ, για τον ίδιο λόγο (βλ. PlanTerms.tsx).
// Χωρίς αυτό η περιγραφή έλεγε «καμία χρέωση» και η σελίδα «Ετήσια χρέωση».
//
// ΚΑΙ ΤΟ ΛΕΚΤΙΚΟ ΤΟΥ ΚΟΥΜΠΙΟΥ, για κάθε πακέτο που μπορεί να φέρει το `?plan=`:
// το `signupCta` τρέχει εδώ ώστε το lib/billing/trialOffer.ts να μη φτάνει στον
// περιηγητή (βλ. `useSignupCta` στο PlanTerms.tsx).
const ctas = Object.fromEntries([
  ['none', signupCta(null)],
  ...PLAN_ORDER.map(id => [id, signupCta(id)]),
]) as SignupCtas;

// ═══ ΤΟ ΠΛΑΙΣΙΟ ΑΠΟΔΙΔΕΤΑΙ ΕΔΩ, ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ ═══════════════════════════
// ΜΕΤΡΗΜΕΝΟ (07.10.2026, scripts/perf-budget.mjs). Το αρχικό JS της εγγραφής
// ήταν 182,5 KB με 1,7 KB περιθώριο ως το όριο. Η σελίδα είναι `'use client'`
// και ζωγράφιζε μόνη της και το πάνελ αριστερά (AuthAside): κείμενο χωρίς
// καμία κατάσταση, που κατέβαινε ως JS για να ξαναγίνει το HTML που είχε ήδη
// στείλει ο διακομιστής. Εδώ αποδίδεται μία φορά· η σελίδα κρατά μόνο το
// <main>, δηλαδή ό,τι έχει κατάσταση. Το DOM είναι το ίδιο με πριν.
export default async function SignupLayout({ children }: { children: ReactNode }) {
  // Απόδοση ανά αίτημα, για το nonce της CSP (lib/security/perRequest.ts).
  await perRequest();
  const words = billingWords();
  return (
    <PlanTermsProvider value={{ planTerms: words.signupPlanTerms, surveyBadge: SURVEY_TRIAL_WORDS.signupBadge, ctas }}>
      {/* Το πλαίσιο της αρχικής C (app/AuthFrame.tsx): κεφαλίδα, χαρτί σχεδίου,
          φόρμα στο κέντρο, γραμμή εμπιστοσύνης. Η σελίδα κρατά μόνο το <main>. */}
      <AuthFrame locale="el">{children}</AuthFrame>
    </PlanTermsProvider>
  );
}

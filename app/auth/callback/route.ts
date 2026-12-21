// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΠΙΣΤΡΟΦΗ ΑΠΟ ΤΟ EMAIL ΕΠΙΒΕΒΑΙΩΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΕΣΠΑΓΕ ΧΩΡΙΣ ΑΥΤΗ ΤΗ ΔΙΑΔΡΟΜΗ. Ο σύνδεσμος του email γυρίζει με ένα
// διακριτικό στη διεύθυνση και ΧΩΡΙΣ cookie συνεδρίας — η συνεδρία δεν έχει
// γεννηθεί ακόμη, αυτός είναι όλος ο λόγος που ο σύνδεσμος υπάρχει. Ο
// διαμεσολαβητής όμως κρίνει κάθε μη δημόσια σελίδα από το cookie: έβλεπε
// «ασύνδετος» και έστελνε τον νέο χρήστη στη ΣΥΝΔΕΣΗ, κρατώντας το διακριτικό
// στη διεύθυνση. Ο λογαριασμός ενεργοποιούνταν τελικά, αλλά ο άνθρωπος
// κατέληγε να κοιτά φόρμα εισόδου αντί για την εφαρμογή του.
//
// Εδώ η ανταλλαγή γίνεται στον ΔΙΑΚΟΜΙΣΤΗ: το cookie γράφεται πριν από την
// ανακατεύθυνση, οπότε ο επόμενος σταθμός βρίσκει κανονική συνεδρία.
//
// ── ΔΥΟ ΜΟΡΦΕΣ ΣΥΝΔΕΣΜΟΥ, ΓΙΑΤΙ ΤΙΣ ΓΡΑΦΕΙ ΤΟ ΠΡΟΤΥΠΟ ΤΟΥ EMAIL ─────────
// «?code=» όταν η εγγραφή ξεκίνησε με PKCE (η προεπιλογή μας), «?token_hash=»
// όταν το πρότυπο του email γράφει το διακριτικό μόνο του. Η επιλογή δεν
// γίνεται εδώ και δεν ελέγχεται από εδώ, οπότε υποστηρίζονται και οι δύο.
//
// ── ΚΑΙ Ο ΠΡΟΟΡΙΣΜΟΣ ΕΙΝΑΙ ΠΑΝΤΑ ΔΙΚΟΣ ΜΑΣ ──────────────────────────────
// Το «next» έρχεται από τη διεύθυνση, δηλαδή το γράφει ο καθένας. Οτιδήποτε
// δεν είναι σχετική διαδρομή αγνοείται: αλλιώς ένας σύνδεσμος επιβεβαίωσης θα
// προσγείωνε τον χρήστη σε ξένο τόπο, με τη δική μας υπογραφή από πάνω.
// Ο έλεγχος είναι ο ίδιος με της σύνδεσης και της εγγραφής
// (lib/auth/continuation.ts): ένας κανόνας, όχι τρεις που αποκλίνουν.
// ═══════════════════════════════════════════════════════════════════════════
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { continuation } from '@/lib/auth/continuation';
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events';
import { applyNews, pendingNews } from '@/lib/auth/signupNews';
import { confirmOutcome, confirmLanding } from '@/lib/auth/confirmLanding';
import { inAppBrowser } from '@/lib/core/inAppBrowser';
import { isMobileUa, type SignupStep } from '@/lib/analytics/signupFunnel';

/** Οι μορφές διακριτικού που στέλνει το ταχυδρομείο του παρόχου. */
const OTP_TYPES = ['signup', 'email', 'invite', 'magiclink', 'recovery', 'email_change'] as const;

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = continuation(url.searchParams);
  const code = (url.searchParams.get('code') || '').trim();
  const tokenHash = (url.searchParams.get('token_hash') || '').trim();
  const type = (url.searchParams.get('type') || '').trim();

  const supabase = await createClient();

  let problem = '';
  let failure: { code?: string } | null = null;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    problem = error?.message || '';
    failure = error;
  } else if (tokenHash && (OTP_TYPES as readonly string[]).includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type: type as EmailOtpType, token_hash: tokenHash });
    problem = error?.message || '';
    failure = error;
  } else {
    problem = 'ο σύνδεσμος δεν κουβαλά διακριτικό';
    failure = {};
  }
  // ΑΛΛΟ ΠΡΟΓΡΑΜΜΑ ΔΕΝ ΣΗΜΑΙΝΕΙ ΑΠΟΤΥΧΙΑ (lib/auth/confirmLanding.ts). Το
  // `?code=` έρχεται μόνο αφού ο πάροχος επιβεβαιώσει τη διεύθυνση· όταν λείπει
  // μόνο το κλειδί PKCE, ο σύνδεσμος άνοιξε αλλού από την εγγραφή (το email
  // από το Instagram ανοίγει στο Safari) και αρκεί η σύνδεση.
  const outcome = confirmOutcome(failure);

  // ── Ο ΠΑΡΟΝΟΜΑΣΤΗΣ ΤΟΥ ΧΩΝΙΟΥ ─────────────────────────────────────────────
  // Η στιγμή της εγγραφής δεν έχει συνεδρία, γιατί το email θέλει επιβεβαίωση.
  // Εδώ, μόλις ανταλλαγεί το διακριτικό, υπάρχει ταυτότητα για πρώτη φορά.
  //
  // Το ίδιο σημείο περνά και κάθε επόμενη σύνδεση, οπότε το «μία φορά» ΔΕΝ το
  // θυμάται ο κώδικας: το εγγυάται μοναδικό ευρετήριο στη βάση και η δεύτερη
  // προσπάθεια απλώς δεν γράφει. Χωρίς αυτό, ο παρονομαστής θα μετρούσε
  // συνδέσεις αντί για ανθρώπους και κάθε ποσοστό ενεργοποίησης θα έδειχνε
  // μικρότερο απ' ό,τι είναι.
  if (!problem) {
    await track(supabase, PRODUCT_EVENTS.signed_up);
    // Η ΕΠΙΛΟΓΗ ΤΩΝ ΕΝΗΜΕΡΩΤΙΚΩΝ ΤΗΣ ΕΓΓΡΑΦΗΣ, ΤΩΡΑ ΠΟΥ ΥΠΑΡΧΕΙ ΣΥΝΕΔΡΙΑ
    // (lib/auth/signupNews.ts). Μία φορά ανά λογαριασμό (`consent_news_applied_at`).
    // Αν αποτύχει, μένει η ασφαλής βάση: ο trigger κρατά κλειστό ό,τι δεν
    // τσεκαρίστηκε και τα δύο· η είσοδος δεν σταματά γι' αυτό.
    const { data: who, error: whoError } = await supabase.auth.getUser();
    const pending = !whoError && who.user ? pendingNews((who.user.user_metadata ?? {}) as Record<string, unknown>) : null;
    if (pending && who.user) {
      const newsError = await applyNews(supabase, who.user.id, pending);
      if (newsError) console.info('[auth] η επιλογή των ενημερωτικών δεν γράφτηκε:', newsError);
    }
  }

  // ── ΤΟ ΤΕΛΟΣ ΤΟΥ ΧΩΝΙΟΥ, ΑΝΩΝΥΜΑ ─────────────────────────────────────────
  // Μόνο η λέξη του βήματος και αν η συσκευή είναι κινητό ή εφαρμογή, όπως
  // στη σελίδα εγγραφής (lib/analytics/signupFunnel.ts). Πηγή και είσοδος δεν
  // ξέρουμε εδώ: «other». Με όριο, ώστε η μέτρηση να μην καθυστερεί ποτέ την άφιξη.
  if (outcome !== 'failed') {
    const ua = request.headers.get('user-agent') || '';
    const step: SignupStep = outcome === 'ok' ? 'confirmed' : 'elsewhere';
    await Promise.race([
      Promise.resolve(supabase.rpc('count_signup_step', {
        p_step: step, p_source: 'other', p_in_app: inAppBrowser(ua) !== null, p_mobile: isMobileUa(ua), p_entry: 'other',
      })).then(undefined, () => {}),
      new Promise<void>(r => setTimeout(r, 1000)),
    ]);
  }

  if (problem) {
    // ΤΟ «ΓΙΑΤΙ» ΜΕΝΕΙ ΜΕΣΑ, Η ΑΠΑΝΤΗΣΗ ΛΕΕΙ ΜΟΝΟ ΟΤΙ ΔΕΝ ΕΓΙΝΕ. Ενας
    // σύνδεσμος που έληξε και ένας σύνδεσμος που δεν υπήρξε ποτέ δεν
    // επιτρέπεται να ξεχωρίζουν από έξω. Το «άνοιξε αλλού» δεν είναι αποτυχία
    // και λέγεται: η σύνδεση το δείχνει θετικά και κρατά τη συνέχεια.
    console.info('[auth] η επιβεβαίωση δεν ολοκληρώθηκε:', problem);
  }

  return NextResponse.redirect(new URL(confirmLanding(outcome, next), url.origin));
}

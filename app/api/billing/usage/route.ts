// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΛΗΘΟΣ ΑΚΙΝΗΤΩΝ ΤΟΥ ΧΡΗΣΤΗ ΠΡΟΣ ΤΟΝ ΜΕΤΡΗΤΗ ΤΟΥ ΕΜΠΟΡΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Τη φωνάζει ο πίνακας όταν αλλάζει το πλήθος των ακινήτων του (νέο ακίνητο,
// διαγραφή, εισαγωγή από Ε9), χωρίς να περιμένει απάντηση
// (lib/billing/usageClient.ts). Το πρωινό πέρασμα του /api/push ξαναστέλνει
// για όλους, οπότε μια κλήση που χάθηκε δεν χάνει χρέωση.
//
// ΤΙΠΟΤΑ ΑΠΟ ΤΟΝ ΠΕΡΙΗΓΗΤΗ ΔΕΝ ΜΕΤΡΑ. Δεν διαβάζεται σώμα: ο λογαριασμός είναι
// ο χρήστης της συνεδρίας και το πλήθος το μετρά ο διακομιστής στη βάση. Ενας
// περιηγητής που θα έστελνε «1» δεν θα μπορούσε να μειώσει τον λογαριασμό του.
//
// ΑΠΑΝΤΑ ΠΑΝΤΑ 200 ΣΤΟΝ ΧΡΗΣΤΗ ΠΟΥ ΠΕΡΑΣΕ ΤΗΝ ΠΟΡΤΑ. Η αναφορά δεν σταματά
// καμία ενέργεια· η αποτυχία πηγαίνει στην καταγραφή σφαλμάτων, όχι σε μήνυμα.
// ═══════════════════════════════════════════════════════════════════════════
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireSecondStep } from '@/lib/auth/secondStep';
import { createServiceClient, serviceClientError, SERVICE_CLIENT_LOG } from '@/lib/supabase/service';
import { PER_PROPERTY_BILLING_LIVE } from '@/lib/billing/pricing';
import { reportUsage, usageDeps } from '@/lib/billing/usageReport';
import { reportRoute } from '@/lib/observability/route';
import { sameOrigin, ORIGIN_DENIED } from '@/lib/api/origin';

const ROUTE = 'api/billing/usage';

export async function POST(request: Request) {
  // Η συνεδρία ζει σε cookie: ξένη σελίδα δεν προκαλεί αναφορά για λογαριασμό μας.
  if (!sameOrigin(request.headers)) return NextResponse.json({ error: ORIGIN_DENIED }, { status: 403 });
  // Με κλειστό διακόπτη δεν ρωτάμε ούτε τη βάση ούτε τον έμπορο.
  if (!PER_PROPERTY_BILLING_LIVE) return NextResponse.json({ skipped: 'off' });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Απαιτείται σύνδεση.' }, { status: 401 });
  const denied = await requireSecondStep(supabase, user);
  if (denied) return denied;

  const missing = serviceClientError(process.env);
  if (missing) {
    console.info(`[${ROUTE}]`, SERVICE_CLIENT_LOG, missing);
    void reportRoute(ROUTE, 'service client missing', { status: 503 });
    return NextResponse.json({ sent: 0 });
  }
  // Ο ΠΕΛΑΤΗΣ ΥΠΗΡΕΣΙΑΣ, ΔΕΜΕΝΟΣ ΣΤΟΝ ΧΡΗΣΤΗ ΤΗΣ ΣΥΝΕΔΡΙΑΣ: τα `mor_*` και το
  // πλήθος διαβάζονται ΜΟΝΟ για το `user.id`, ποτέ για λογαριασμό από αίτημα.
  const tally = await reportUsage(usageDeps(createServiceClient(), { userId: user.id }));
  if (tally.failed || tally.codes.length) {
    void reportRoute(ROUTE, 'properties not reported', { status: tally.failed ? 502 : 207, code: tally.codes.join(',').slice(0, 60) || null });
  }
  return NextResponse.json({ sent: tally.sent });
}

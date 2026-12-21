// ═══════════════════════════════════════════════════════════════════════════
// ΓΙΑΤΙ ΕΙΝΑΙ ΚΛΕΙΣΤΟ ΤΟ ΤΑΜΕΙΟ: ΜΟΝΟ ΓΙΑ ΔΙΑΧΕΙΡΙΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// ΠΗΓΗ: έλεγχος ετοιμότητας πληρωμών 12/11/2026, «Λείπει (κώδικας)» 5. Η
// απόφαση και η διατύπωση ζουν στο lib/billing/checkoutDiagnosis.ts· εδώ μόνο
// ποιος ρωτά.
//
// ΤΡΕΙΣ ΠΟΡΤΕΣ, ΜΕ ΑΥΤΗ ΤΗ ΣΕΙΡΑ, ΟΠΩΣ ΚΑΘΕ ΔΙΑΔΡΟΜΗ ΜΕ ΣΥΝΕΔΡΙΑ:
//   1. συνεδρία (`auth.getUser`)·
//   2. δεύτερο βήμα (`requireSecondStep`)·
//   3. ο κατάλογος διαχειριστών `app_admins`, που διαβάζεται με τον πελάτη
//      ΤΟΥ ΧΡΗΣΤΗ: η πολιτική `app_admins_self` δείχνει μόνο τη δική του
//      γραμμή και η `mfa_app_admins` τίποτα χωρίς δεύτερο βήμα. Ιδια πηγή με
//      τα εργαλεία των επιτοκίων (`useIsAdmin`), κανένα email στον κώδικα.
//
// Η ΑΠΑΝΤΗΣΗ ΔΕΝ ΚΡΑΤΙΕΤΑΙ ΣΕ CACHE: η ρύθμιση αλλάζει με κάθε διάταξη.
// ═══════════════════════════════════════════════════════════════════════════
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireSecondStep } from '@/lib/auth/secondStep';
import { checkoutDiagnosis } from '@/lib/billing/checkoutDiagnosis';
import { merchant } from '@/lib/billing/merchant';
import { probeDiscounts } from '@/lib/billing/merchant/discount';
import { PROPERTIES_EVENT } from '@/lib/billing/usage';
import { profileOutcome } from '@/lib/data/billing';
import { PER_PROPERTY_BILLING_LIVE } from '@/lib/billing/pricing';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Απαιτείται σύνδεση.' }, { status: 401, headers: NO_STORE });
  const denied = await requireSecondStep(supabase, user);
  if (denied) return denied;

  const email = (user.email || '').trim();
  const { data: admin, error } = email
    ? await supabase.from('app_admins').select('email').eq('email', email).maybeSingle()
    : { data: null, error: null };
  if (error) {
    console.info('[billing/diagnostic] ο κατάλογος διαχειριστών δεν διαβάστηκε:', error.message);
    return NextResponse.json({ error: 'Ο έλεγχος δεν ολοκληρώθηκε.' }, { status: 502, headers: NO_STORE });
  }
  // ΑΠΟΤΥΓΧΑΝΕΙ ΚΛΕΙΣΤΑ: χωρίς γραμμή στον κατάλογο, καμία λέξη για τη ρύθμιση.
  if (!admin) return NextResponse.json({ error: 'Μόνο για διαχειριστές.' }, { status: 403, headers: NO_STORE });

  // Ο ΜΕΤΡΗΤΗΣ ΑΚΙΝΗΤΩΝ: προεπισκόπηση στον πάροχο, που δεν αποθηκεύει τίποτα.
  // Με τον πελάτη του ίδιου του διαχειριστή, αν έχει αγοράσει ποτέ, ώστε να
  // ελεγχθεί και ότι ο μετρητής «Ακίνητα» μετρά το γεγονός.
  // Αν η γραμμή δεν διαβαστεί, ο έλεγχος γίνεται χωρίς πελάτη (ελέγχει μόνο το
  // κλειδί) και το λέει.
  const { data: own, error: ownError } = await profileOutcome<{ mor_customer_id: string | null }>(supabase, user.id, 'mor_customer_id');
  if (ownError) console.info('[billing/diagnostic] η γραμμή χρέωσης δεν διαβάστηκε:', ownError.message);
  const port = merchant(process.env);
  const probe = port.probeUsage
    ? await port.probeUsage(process.env, PROPERTIES_EVENT, own?.mor_customer_id || null)
    : { verdict: 'error' as const, meters: 0, detail: 'ο πάροχος δεν έχει έλεγχο μετρητή' };
  const usage = { live: PER_PROPERTY_BILLING_LIVE, ...(ownError ? { ...probe, detail: `${probe.detail} (η γραμμή χρέωσης δεν διαβάστηκε)`.trim() } : probe) };
  // Η ΕΚΠΤΩΣΗ ΤΟΥ ΦΙΛΟΥ: διαβάζει και φτιάχνει εκπτώσεις το κλειδί; Χωρίς να
  // φτιάξει κωδικό (lib/billing/merchant/creemDiscount.ts). Αν όχι, ο φίλος με
  // σύνδεσμο δεν μπορεί να αγοράσει μηνιαία (το ταμείο του αποτυγχάνει κλειστά).
  const discounts = await probeDiscounts(process.env);
  return NextResponse.json({ ...checkoutDiagnosis(process.env), usage, discounts }, { headers: NO_STORE });
}

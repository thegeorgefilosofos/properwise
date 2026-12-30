// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΛΟΓΙΑ ΤΗΣ ΧΡΕΩΣΗΣ, ΓΙΑ ΤΙΣ ΟΘΟΝΕΣ ΠΟΥ ΖΟΥΝ ΣΤΟΝ ΠΕΡΙΗΓΗΤΗ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ `billingWords()` ΔΙΑΒΑΖΕΙ ΜΕΤΑΒΛΗΤΕΣ ΠΕΡΙΒΑΛΛΟΝΤΟΣ, ΟΠΟΤΕ ΤΡΕΧΕΙ ΜΟΝΟ ΕΔΩ.
// Ο πίνακας ελέγχου αποδίδεται ολόκληρος στον περιηγητή και δύο οθόνες του
// έγραφαν την κατάσταση της χρέωσης με το χέρι: το μπάνερ της δοκιμής («τα
// δεδομένα σου ανέπαφα», ενώ με ενεργή χρέωση οι Οροι λένε διαγραφή μετά την
// περίοδο χάριτος) και οι στόχοι των συνεργατών, που μετρούν συνδρομητές όσο
// κανείς δεν μπορεί να γίνει συνδρομητής.
//
// Η διαδρομή δίνει ΜΟΝΟ τα πεδία που χρειάζονται αυτές οι οθόνες, στις ίδιες
// ακριβώς λέξεις με τους Ορους. Καμία άλλη πηγή, καμία απόκλιση.
// ═══════════════════════════════════════════════════════════════════════════

import { NextResponse } from 'next/server';
import { chargeNoteFor } from '@/lib/billing/pricing';
import { createClient } from '@/lib/supabase/server';
import { requireSecondStep } from '@/lib/auth/secondStep';
import {
  billingWords, billingWordsEn, INVITE_ACCESS, INVITE_PLAN_REFUSAL, PROSTASIA_ACCESS, MYDATA_ACCESS, SUBSCRIPTION_NOTICES, TRIAL_LINE, TRIAL_LINE_EN,
  INVITE_ACCESS_EN, INVITE_PLAN_REFUSAL_EN, FIRM_REWARD_PROGRESS, FIRM_REWARD_PROGRESS_EN, OWNER_INVITE_FREE, PROSTASIA_ACCESS_EN, MYDATA_ACCESS_EN, SUBSCRIPTION_NOTICES_EN, BILLING_SCREENS_EN, SUBSCRIPTION_CHARGE_WORDS, PER_PROPERTY_CHARGE, PER_PROPERTY_CHARGE_EN, NEXT_PROPERTY_WORDS, NEXT_PROPERTY_WORDS_EN,
} from '@/lib/legal/billingWords';

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Απαιτείται σύνδεση.' }, { status: 401 });
  // Η μισή συνεδρία (συσκευή δηλωμένη, εξαψήφιος όχι) δεν περνά:
  // lib/auth/secondStep.ts.
  const denied = await requireSecondStep(supabase, user);
  if (denied) return denied;

  // Η ΕΦΑΡΜΟΓΗ ΣΤΑ ΑΓΓΛΙΚΑ (`?lang=en`) ΠΑΙΡΝΕΙ ΤΑ ΑΓΓΛΙΚΑ ΔΙΔΥΜΑ, από το ίδιο
  // αρχείο και στην ίδια συνθήκη. Τα ελληνικά δεν αλλάζουν σε τίποτα.
  if (new URL(request.url).searchParams.get('lang') === 'en') {
    const e = billingWordsEn();
    return NextResponse.json(
      {
        live: e.live, afterTrialShort: e.afterTrialShort, partnerTarget: e.partnerTarget,
        friend: { short: e.friendDiscountShort },
        inviteAccess: INVITE_ACCESS_EN, invitePlanRefusal: INVITE_PLAN_REFUSAL_EN,
        firmReward: FIRM_REWARD_PROGRESS_EN,
        // Το μήνυμα προς τον πελάτη μένει ελληνικό και στην αγγλική οθόνη (ClientLink).
        ownerInviteFree: OWNER_INVITE_FREE,
        subscriptionNotices: SUBSCRIPTION_NOTICES_EN,
        prostasiaAccess: PROSTASIA_ACCESS_EN,
        mydataAccess: MYDATA_ACCESS_EN,
        trialLine: TRIAL_LINE_EN,
        screens: BILLING_SCREENS_EN,
        nextProperty: NEXT_PROPERTY_WORDS_EN,
        chargeNote: chargeNoteFor(e, PER_PROPERTY_CHARGE_EN),
      },
      { headers: { 'Cache-Control': 'private, max-age=300' } },
    );
  }
  const w = billingWords();
  return NextResponse.json(
    {
      live: w.live, afterTrialShort: w.afterTrialShort, partnerTarget: w.partnerTarget,
      // Η έκπτωση του φίλου στην πρόσκληση (TabReferral): τίτλος και πρόταση μηνύματος.
      friend: { short: w.friendDiscountShort },
      // Η πρόσκληση πελατών του λογιστή (BulkInvite): πακέτο και όρια δοκιμής.
      inviteAccess: INVITE_ACCESS, invitePlanRefusal: INVITE_PLAN_REFUSAL,
      // Η πρόοδος του γραφείου προς την ανταμοιβή (FirmReward).
      firmReward: FIRM_REWARD_PROGRESS,
      // Η τιμή στο έτοιμο μήνυμα του λογιστή προς τον πελάτη (ClientLink).
      ownerInviteFree: OWNER_INVITE_FREE,
      // Η κάρτα της συνδρομής: αποτυχημένη πληρωμή και επιστροφή χρημάτων (Billing).
      subscriptionNotices: SUBSCRIPTION_NOTICES,
      // Από ποιο πακέτο ανοίγει η Προστασία ιδιοκτήτη (ProstasiaEntry).
      prostasiaAccess: PROSTASIA_ACCESS,
      mydataAccess: MYDATA_ACCESS,
      // Η γραμμή της δοκιμής στη λίστα «Από πού ξεκινάς» (StartPanel).
      trialLine: TRIAL_LINE,
      // Η κάρτα της συνδρομής: πότε και πόσο χρεώνεσαι, το κουμπί της κάρτας (Billing).
      chargeWords: SUBSCRIPTION_CHARGE_WORDS,
      // Το δεύτερο ακίνητο σε ένα βήμα (UpgradeModal).
      nextProperty: NEXT_PROPERTY_WORDS,
      // Η γραμμή της κάρτας πακέτου (PlanComparison) και της κάρτας συνδρομής,
      // όπως στο /paketa: πότε χρεώνονται τα επιπλέον ακίνητα, ΜΟΝΟ με ανοιχτό
      // ταμείο και ανοιχτή χρέωση ανά ακίνητο (`PER_PROPERTY_BILLING_LIVE`).
      // Όσο η χρέωση δεν έχει ενεργοποιηθεί, η ειδοποίηση του τιμοκαταλόγου
      // του NOT_LIVE (αξιολόγηση persona, 14/12/2026).
      chargeNote: chargeNoteFor(w, PER_PROPERTY_CHARGE),
    },
    { headers: { 'Cache-Control': 'private, max-age=300' } },
  );
}

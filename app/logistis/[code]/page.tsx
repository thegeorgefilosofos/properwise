// ═══════════════════════════════════════════════════════════════════════════
// /logistis/<κωδικός>: Η ΠΡΟΣΚΛΗΣΗ ΤΟΥ ΛΟΓΙΣΤΗ ΠΡΟΣ ΤΟΝ ΠΕΛΑΤΗ ΤΟΥ (23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο σύνδεσμος και το QR της κάρτας «Ο σύνδεσμός σου για πελάτες» στον χώρο
// του λογιστή (app/accountant/workspace/ClientLink.tsx). Η σελίδα λέει ποιος
// καλεί, τι κοστίζει και τι θα δει ο λογιστής. Στέλνει στην ΥΠΑΡΧΟΥΣΑ
// εγγραφή με `?ref=<κωδικός>`: η σύσταση γράφει ποιος κάλεσε ποιον, όπως κάθε
// σύσταση. Καμία νέα μέτρηση, κανένα cookie, καμία εγγραφή στη βάση από εδώ.
//
// ΑΚΥΡΟΣ ΚΩΔΙΚΟΣ: 404. Κωδικός χωρίς γραφείο ή βάση που δεν απαντά: ουδέτερη
// πρόσκληση, ποτέ 500 (lib/accountant/inviteFirm.ts).
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import { notFound } from 'next/navigation';
import BrandMark from '@/components/BrandMark';
import { T } from '@/components/tokens';
import { hy } from '@/components/Hyphen';
import { PRODUCT_NAME } from '@/lib/core/site';
import { IDENTITY } from '@/lib/legal/identity';
import { billingWords, OWNER_INVITE_FREE } from '@/lib/legal/billingWords';
import { signupCta } from '@/lib/billing/trialOffer';
import { isReferralCode } from '@/lib/referral/code';
import { inviteFirm } from '@/lib/accountant/inviteFirm';
import { clientSignupHref, clientLoginHref } from '@/lib/accountant/clientInvite';
import { PublicFooter } from '../../PublicChrome';
import { MailLink } from '../../legal-shell';
import { AccountantsStyles } from '../../logistes/AccountantsStyles';
import { InviteView, InviteStyles } from '../InviteView';
import { INVITE_STEPS, INVITE_STEPS_FIRM, INVITE_GUARDS } from '../inviteWords';

// Η ΣΕΛΙΔΑ ΚΡΑΤΙΕΤΑΙ ΠΕΝΤΕ ΛΕΠΤΑ ΑΝΑ ΚΩΔΙΚΟ. Δημόσια διαδρομή χωρίς σύνδεση: χωρίς
// κράτηση κάθε άνοιγμα θα ήταν τρία ερωτήματα με τον πελάτη υπηρεσίας. Αν το
// γραφείο αλλάξει όνομα ή το μέλος αποχωρήσει, η σελίδα το ξέρει σε πέντε λεπτά.
export const revalidate = 300;

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!isReferralCode(code)) notFound();
  const firm = await inviteFirm(code);
  const c = {
    firm: firm.kind === 'firm' ? firm.name : null,
    signup: clientSignupHref(code),
    login: clientLoginHref(),
    cta: signupCta(),
    free: OWNER_INVITE_FREE,
  };
  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <AccountantsStyles />
      <InviteStyles />
      <header className="ac-wrap" style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 64 }}>
        <Link href="/" aria-label={PRODUCT_NAME} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minHeight: 44, color: 'var(--text-primary)', textDecoration: 'none', fontWeight: 700, letterSpacing: '0.06em', fontSize: 15 }}>
          <BrandMark size={26} />{PRODUCT_NAME}
        </Link>
      </header>
      <InviteView c={c} steps={c.firm ? INVITE_STEPS_FIRM : INVITE_STEPS} guards={INVITE_GUARDS} fine={billingWords().afterTrialShort}
        supportEmail={IDENTITY.supportEmail} mail={<MailLink to={IDENTITY.supportEmail} />} hyphen={x => hy(x)} />
      <div style={{ height: 'clamp(56px,7vw,88px)' }} />
      <PublicFooter />
    </div>
  );
}

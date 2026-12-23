'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΠΡΟΣΚΛΗΣΗ ΕΝΟΙΚΙΑΣΤΗ ΣΕ ΔΥΟ ΠΑΤΗΜΑΤΑ: ΚΟΥΜΠΙ, ΚΑΝΑΛΙ
// ─────────────────────────────────────────────────────────────────────────
// Ηταν τρία μέσα στην εφαρμογή: «Πύλη ενοικιαστή» → «Ενεργοποίηση πύλης» →
// «Αντιγραφή». Μετά επικόλληση σε άλλη εφαρμογή, με τον σύνδεσμο χωρίς κείμενο. Τώρα το κουμπί ανοίγει
// φύλλο που ετοιμάζει τον σύνδεσμο μόνο του (τον ίδιο της Πύλης ενοικιαστή,
// lib/data/portal.ts, με κωδικό PIN όπως εκεί) και δείχνει τρία κανάλια με
// έτοιμο μήνυμα (lib/portal/invite.ts). Το δεύτερο πάτημα ανοίγει το Viber,
// τα SMS ή το email. Ο κωδικός φαίνεται εδώ μία φορά και δεν μπαίνει στο μήνυμα.
//
// Η Πύλη ενοικιαστή (PortalShare.tsx) μένει όπως ήταν, για ρυθμίσεις, ανάκληση
// και αιτήματα βλάβης. Ο σύνδεσμος είναι ο ίδιος και στα δύο σημεία.
// ═══════════════════════════════════════════════════════════════════════════
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as portalStore from '@/lib/data/portal';
import * as tenantStore from '@/lib/data/tenants';
import { Btn, Modal, Skeleton, T } from '@/components/Theme';
import { failed } from '@/lib/core/dbError';
import { inviteText, inviteHrefs, INVITE_CHANNELS, type InviteChannel } from '@/lib/portal/invite';
import { useAppEn } from '@/lib/i18n/appEn';

const CHANNEL_LABEL: Record<InviteChannel, string> = { viber: 'Viber', sms: 'SMS', email: 'Ηλεκτρονικό ταχυδρομείο' };

type Ready = { url: string; token: string; pin: string | null; withPin: boolean; phone: string | null; email: string | null };

export default function InviteTenant({ propertyId, userId, address }: { propertyId: string; userId: string; address?: string | null }) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState<Ready | null>(null);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle');
  // Το μήνυμα προς τον ενοικιαστή μένει ελληνικό: ο παραλήπτης ζει στην Ελλάδα και
  // η πύλη του μιλά ελληνικά. Αγγλικά γίνονται μόνο τα λόγια της οθόνης.
  const E = useAppEn('shell')?.invite;

  // Ο σύνδεσμος ετοιμάζεται με το άνοιγμα: υπάρχων αν υπάρχει (με ανανέωση όταν
  // πλησιάζει η λήξη), αλλιώς νέος δεμένος στον τρέχοντα ενοικιαστή, με PIN.
  // Ενας νέος κωδικός PIN, γραμμένος στη βάση. Αν δεν γραφτεί, λέει γιατί και
  // ΔΕΝ προσφέρει κανάλια: ο σύνδεσμος χωρίς κωδικό δείχνει IBAN και μίσθωση σε
  // όποιον τον βρει, και ο ιδιοκτήτης θα νόμιζε ότι τον προστατεύει κωδικός.
  const freshPin = async (db: ReturnType<typeof createClient>, token: string): Promise<string | null> => {
    const fresh = portalStore.newPin();
    const w = await portalStore.writePin(db, token, fresh);
    if (w.result === 'ok') return fresh;
    setErr(w.result === 'mfa' ? portalStore.MFA_PIN_SAY : (E ? E.pinFailed : failed('Ο κωδικός πύλης δεν ορίστηκε', w.error ?? undefined)));
    return null;
  };

  // Ο σύνδεσμος ετοιμάζεται με το άνοιγμα, με τους κανόνες της Πύλης ενοικιαστή
  // (PortalShare.tsx): υπάρχων αν ανήκει στον τρέχοντα ενοικιαστή (με ανανέωση
  // όταν πλησιάζει η λήξη)· ΝΕΟΣ, με νέο PIN, αν ήταν δεμένος σε προηγούμενο
  // ενοικιαστή, ώστε ο παλιός να μη βλέπει πια το σπίτι· δεμένος αν δεν ήταν·
  // καινούριος με PIN αν δεν υπήρχε.
  const prepare = async () => {
    setErr(''); setReady(null); setCopied('idle');
    const db = createClient();
    const [{ row, error }, tenant] = await Promise.all([
      portalStore.link(db, propertyId, userId),
      tenantStore.current<{ id: string; phone: string | null; email: string | null }>(db, propertyId, 'id,phone,email', userId),
    ]);
    if (error) { setErr(E ? E.readFailed : failed('Ο σύνδεσμος του ενοικιαστή δεν διαβάστηκε', error)); return; }
    let token = row?.token ?? null;
    let pin: string | null = null;
    let withPin = !!row?.pin_hash;
    if (token && tenant && row?.tenant_id && row.tenant_id !== tenant.id) {
      const t = crypto.randomUUID().replace(/-/g, '');
      const { error: re } = await portalStore.reissue(db, propertyId, userId, tenant.id, t);
      if (re) { setErr(E ? E.createFailed : failed('Ο σύνδεσμος του ενοικιαστή δεν φτιάχτηκε', re)); return; }
      token = t;
      pin = await freshPin(db, token);
      if (!pin) return;
      withPin = true;
    } else if (token) {
      if (tenant && !row?.tenant_id) await portalStore.bindTenant(db, propertyId, userId, tenant.id);
      if (portalStore.needsRenewal(row?.expires_at, new Date())) await portalStore.renew(db, propertyId, userId, new Date());
    } else {
      const made = await portalStore.create(db, propertyId, userId, tenant?.id ?? null);
      if (made.error || !made.data) { setErr(E ? E.createFailed : failed('Ο σύνδεσμος του ενοικιαστή δεν φτιάχτηκε', made.error ?? undefined)); return; }
      token = made.data.token;
      pin = await freshPin(db, token);
      if (!pin) return;
      withPin = true;
    }
    setReady({ url: portalStore.portalUrl(token), token, pin, withPin, phone: tenant?.phone ?? null, email: tenant?.email ?? null });
  };

  // Ο ΚΩΔΙΚΟΣ ΦΑΙΝΕΤΑΙ ΜΙΑ ΦΟΡΑ, ΟΤΑΝ ΦΤΙΑΧΤΕΙ. Οποιος τον έχασε φτιάχνει νέο εδώ,
  // χωρίς να ψάξει την Πύλη ενοικιαστή. Ο παλιός παύει να ισχύει.
  const newPin = async () => {
    if (!ready) return;
    setErr('');
    const p = await freshPin(createClient(), ready.token);
    if (p) setReady({ ...ready, pin: p, withPin: true });
  };

  const start = () => { setOpen(true); void prepare(); };
  const text = ready ? inviteText({ url: ready.url, place: address, withPin: ready.withPin }) : null;
  const hrefs = text && ready ? inviteHrefs(text, { phone: ready.phone, email: ready.email }) : null;
  const copy = async () => {
    if (!ready) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no clipboard');
      await navigator.clipboard.writeText(text?.body ?? ready.url);
      setCopied('done');
    } catch { setCopied('failed'); }
  };

  return (
    <>
      <Btn variant="secondary" onClick={start} haspopup="dialog" expanded={open}>{E ? E.button : 'Πρόσκληση ενοικιαστή'}</Btn>
      <Modal open={open} onClose={() => setOpen(false)} title={E ? E.button : 'Πρόσκληση ενοικιαστή'} size="sm"
        subtitle={E ? E.subtitle : 'Ο ενοικιαστής βλέπει ενοίκιο και μίσθωση και σου γράφει για βλάβες.'}>
        <div className="inv">
          {err ? (
            <p className="inv-err" role="alert">{err}</p>
          ) : !ready || !hrefs ? (
            <div className="inv-wait" aria-busy="true"><Skeleton h={T.h.lg} r={10} /><Skeleton h={T.h.lg} r={10} /><Skeleton h={T.h.lg} r={10} /></div>
          ) : (
            <>
              <p className="inv-lead">{E ? E.lead : 'Στείλε τον σύνδεσμο με:'}</p>
              <div className="inv-ch">
                {INVITE_CHANNELS.map(ch => (
                  <a key={ch} className="inv-btn po-hov-fill" href={hrefs[ch]} data-channel={ch}>{E && ch === 'email' ? E.email : CHANNEL_LABEL[ch]}</a>
                ))}
              </div>
              {!ready.pin && ready.withPin && (
                <>
                  <p className="inv-pin">{E ? E.pinKept : 'Ο σύνδεσμος έχει ήδη κωδικό PIN. Αν δεν τον έχεις πια, φτιάξε νέο: ο παλιός παύει να ισχύει.'}</p>
                  <button type="button" className="inv-copy" onClick={() => { void newPin(); }}>{E ? E.pinNew : 'Νέος κωδικός PIN'}</button>
                </>
              )}
              {ready.pin && (
                <p className="inv-pin">{E ? E.pin(ready.pin) : <>Κωδικός PIN: <strong className="inv-code">{ready.pin}</strong>. Δώσ’ τον χωριστά, όχι στο ίδιο μήνυμα. Δεν θα ξαναφανεί.</>}</p>
              )}
              <button type="button" className="inv-copy" onClick={() => { void copy(); }}>
                {copied === 'done' ? (E ? E.copied : 'Το μήνυμα αντιγράφηκε') : copied === 'failed' ? (E ? E.copyFailed : 'Δεν αντιγράφηκε. Κράτα τον σύνδεσμο από την Πύλη ενοικιαστή') : (E ? E.copy : 'Αντιγραφή μηνύματος')}
              </button>
            </>
          )}
        </div>
      </Modal>
    </>
  );
}

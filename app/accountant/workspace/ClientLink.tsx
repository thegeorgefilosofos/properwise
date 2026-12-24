'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΣΥΝΔΕΣΜΟΣ ΣΟΥ ΓΙΑ ΠΕΛΑΤΕΣ: ΕΝΑΣ ΣΥΝΔΕΣΜΟΣ, ΕΝΑ QR, ΕΝΑ ΕΤΟΙΜΟ ΜΗΝΥΜΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΛΥΝΕΙ. Η πρόσκληση με email (BulkInvite) θέλει τη διεύθυνση κάθε πελάτη.
// Ο λογιστής όμως μιλά με τους πελάτες του στο Viber και στο WhatsApp. Εδώ
// παίρνει έναν σύνδεσμο για όλους, το QR του για το γραφείο και ένα μήνυμα σε
// φυσικά ελληνικά, έτοιμο να φύγει από τη δική του εφαρμογή.
//
// ΚΑΜΙΑ ΑΠΟΣΤΟΛΗ ΑΠΟ ΕΜΑΣ, ΚΑΜΙΑ ΝΕΑ ΜΕΤΡΗΣΗ. Τα κουμπιά είναι σύνδεσμοι που
// ανοίγουν Viber, WhatsApp ή το email του λογιστή (lib/accountant/clientInvite.ts).
// Ο σύνδεσμος είναι ο κωδικός σύστασης του λογαριασμού: η εγγραφή τον γράφει
// όπως κάθε σύσταση. Η απάντηση από κάτω βγαίνει από δεδομένα που ο λογιστής
// ήδη βλέπει: τις συστάσεις του (μόνο ημερομηνίες, `get_referral_list`) και τις
// προσκλήσεις με email (`accountant_invites`, RLS: μόνο οι δικές του).
//
// Ο ΚΩΔΙΚΟΣ ΓΡΑΦΕΤΑΙ ΠΡΙΝ ΔΕΙΧΤΕΙ Ο ΣΥΝΔΕΣΜΟΣ. Η σύσταση βρίσκει τον λογιστή
// από τον πίνακα `referral_codes`· σύνδεσμος με κωδικό που δεν γράφτηκε θα
// έφερνε πελάτες χωρίς να μετρήσουν. Αν η εγγραφή αποτύχει, η κάρτα το λέει
// αντί να δώσει σύνδεσμο που δεν δουλεύει.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { T, TT, Card, Btn, Disclosure } from '@/components/Theme';
import { notify, notifyError } from '@/components/Toast';
import { useBillingWords } from '@/app/dashboard/components/useBillingWords';
import { referralCode } from '@/lib/referral/code';
import { shareHrefs, inviteMessage, inviteTally, clientInviteUrl, type InviteTally } from '@/lib/accountant/clientInvite';
import { myInvitesSent } from '@/lib/data/accountantInvites';
import { drawQrToCanvas } from '@/lib/qr';
import { QrMark } from '@/components/QrMark';
import { downloadFile } from '@/lib/core/download';
import { useAppEn } from '@/lib/i18n/appEn';
import { CLIENT_LINK_EL } from './clientLinkWords';

type Ready = 'loading' | 'ready' | 'failed';
interface Joins { joined: number; active: number }

const small: React.CSSProperties = { ...TT.bodySm, margin: 0, color: 'var(--text-tertiary)' };

// Το φύλλο κοινοποίησης του κινητού, μόνο όπου υπάρχει και μόνο σε αφή (όπως το
// ToolShare). Δεν αλλάζει χωρίς πλοήγηση: δεν υπάρχει τι να ακούσει η συνδρομή.
const NEVER_CHANGES = () => () => {};
const readShare = () => typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches;

export default function ClientLink({ db, userId, firmName, firmTerms, label }: {
  db: SupabaseClient;
  userId: string;
  /** Το όνομα του γραφείου, για την υπογραφή του μηνύματος. */
  firmName: string | null;
  /** Αν το γραφείο έχει αποδεχτεί τους όρους: μόνο τότε η σελίδα του πελάτη γράφει το όνομα. */
  firmTerms: boolean;
  label: React.CSSProperties;
}) {
  const A = useAppEn('accountant');
  const W = A ? A.clientLink : CLIENT_LINK_EL;
  const words = useBillingWords();
  const code = useMemo(() => referralCode(userId), [userId]);
  const [ready, setReady] = useState<Ready>('loading');
  const [joins, setJoins] = useState<Joins | null>(null);
  const [tally, setTally] = useState<InviteTally | null>(null);
  const canShare = useSyncExternalStore(NEVER_CHANGES, readShare, () => false);

  // Η ΑΝΑΓΝΩΣΗ ΧΩΡΙΣ setState: επιστρέφει ό,τι βρήκε και το γράφει ο καλών
  // (εφέ ή «Ξανά»), όπως το FirmReward.
  const read = useCallback(async (): Promise<{ ready: Ready; joins: Joins | null; tally: InviteTally | null }> => {
    // Ίδια εγγραφή με την καρτέλα «Πρόγραμμα συνεργατών» (TabReferral): ο
    // κωδικός της γεννήτριας, ένας ανά λογαριασμό.
    const { error } = await db.from('referral_codes').upsert({ user_id: userId, code }, { onConflict: 'user_id' });
    if (error) return { ready: 'failed', joins: null, tally: null };
    const [list, sent] = await Promise.all([
      Promise.resolve(db.rpc('get_referral_list', { p_code: code })).catch(() => ({ data: null, error: true })),
      myInvitesSent(db),
    ]);
    const rows = !list.error && Array.isArray(list.data) ? (list.data as { activated_at?: string | null }[]) : null;
    return {
      ready: 'ready',
      joins: rows ? { joined: rows.length, active: rows.filter(r => r.activated_at).length } : null,
      tally: sent.failed ? null : inviteTally(sent.rows),
    };
  }, [db, userId, code]);

  const apply = (r: { ready: Ready; joins: Joins | null; tally: InviteTally | null }) => { setReady(r.ready); setJoins(r.joins); setTally(r.tally); };

  useEffect(() => {
    let live = true;
    void read().then(r => { if (live) apply(r); });
    return () => { live = false; };
  }, [read]);

  const retry = () => { setReady('loading'); void read().then(apply); };

  const free = words?.ownerInviteFree ?? null;
  const h = useMemo(() => shareHrefs({ code, firm: firmName, free }), [code, firmName, free]);
  const message = useMemo(() => inviteMessage({ url: clientInviteUrl(code) ?? '', firm: firmName, free }), [code, firmName, free]);

  const copy = async (text: string, done: string) => {
    try { await navigator.clipboard.writeText(text); notify(done); }
    catch { notifyError(A ? 'Copying is not available in this browser' : 'Η αντιγραφή δεν είναι διαθέσιμη σε αυτόν τον περιηγητή'); }
  };

  const share = async () => {
    try { await navigator.share({ text: message }); }
    catch { /* ο χρήστης έκλεισε το φύλλο: τίποτα να πούμε */ }
  };

  const downloadQr = () => {
    if (!h) return;
    const canvas = document.createElement('canvas');
    drawQrToCanvas(canvas, h.qr, { size: 1024 });
    canvas.toBlob(b => { if (b) downloadFile(b, W.qrFile); }, 'image/png');
  };

  return (
    <Card gap={false} className="po-noprint">
      <p style={label}>{W.title}</p>
      <p style={{ ...small, marginTop: 6 }}>{W.intro}</p>

      {ready === 'failed' && (
        <div style={{ marginTop: T.sp.md, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: T.sp.md, flexWrap: 'wrap' }}>
          <p style={{ ...TT.body, margin: 0, color: 'var(--text-secondary)' }}>{W.failed}</p>
          <Btn variant="secondary" onClick={retry}>{A ? 'Try again' : 'Ξανά'}</Btn>
        </div>
      )}

      {ready === 'ready' && h && (
        <>
          <div className="cl-grid" style={{ marginTop: T.sp.md }}>
            <style>{`
.cl-grid { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: ${T.sp.md}px ${T.sp.lg}px; align-items: start; }
.cl-url { display: flex; flex-wrap: wrap; align-items: center; column-gap: ${T.sp.sm}px; min-height: ${T.h.md}px; padding: 6px 4px 6px 12px; border-radius: ${T.radius.inner}px; box-shadow: inset 0 0 0 1px var(--border-default); }
${/* Ο ΣΥΝΔΕΣΜΟΣ ΔΕΝ ΚΟΒΕΤΑΙ ΠΟΤΕ (σάρωση 320, 23/12/2026): τυλίγεται στη θέση του και το κουμπί πέφτει δεξιά από κάτω όταν δεν χωρά. */''}
.cl-url output { flex: 1 1 12em; min-width: 0; overflow-wrap: anywhere; font-size: var(--fs-base); line-height: 1.4; color: var(--text-primary); }
.cl-url > :last-child { margin-left: auto; }
.cl-acts { display: flex; flex-wrap: wrap; gap: ${T.sp.sm}px; margin-top: ${T.sp.sm}px; }
.cl-qr { display: grid; justify-items: center; gap: ${T.sp.xs}px; }
@media (max-width: 560px) { .cl-grid { grid-template-columns: minmax(0, 1fr); } .cl-qr { justify-items: start; grid-template-columns: auto minmax(0, 1fr); align-items: center; column-gap: ${T.sp.md}px; } }
`}</style>
            <div style={{ minWidth: 0 }}>
              <p style={{ ...small, margin: '0 0 6px' }} id="cl-url-label">{W.linkLabel}</p>
              <div className="cl-url">
                <output aria-labelledby="cl-url-label" title={h.link}>{h.link.replace(/^https?:\/\//, '')}</output>
                <Btn variant="ghost" onClick={() => void copy(h.link, W.copied)}>{W.copy}</Btn>
              </div>
              <div className="cl-acts">
                <Btn variant="secondary" href={h.viber}>{W.viber}</Btn>
                <Btn variant="secondary" href={h.whatsapp} newTab>{W.whatsapp}</Btn>
                <Btn variant="secondary" href={h.email}>{W.email}</Btn>
                {canShare && <Btn variant="secondary" onClick={() => void share()}>{W.share}</Btn>}
                <Btn variant="ghost" href={h.link} newTab>{W.preview}</Btn>
              </div>
            </div>
            <div className="cl-qr">
              <QrMark text={h.qr} size={112} label={W.qrAlt} />
              <div style={{ display: 'grid', gap: 2, justifyItems: 'inherit' }}>
                <Btn variant="ghost" onClick={downloadQr}>{W.qrDownload}</Btn>
              </div>
            </div>
          </div>

          <p style={{ ...TT.bodySm, margin: `${T.sp.md}px 0 0`, color: 'var(--text-secondary)' }}>{W.pairTip}</p>
          <p style={{ ...small, marginTop: T.sp.xs }}>
            {firmTerms && firmName ? (A ? A.clientLink.firmShown(firmName) : CLIENT_LINK_EL.firmShown(firmName)) : W.firmHidden}
          </p>

          <div style={{ marginTop: T.sp.sm }}>
            <Disclosure summary={W.message}>
              <pre lang="el" style={{ ...TT.bodySm, margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: 'var(--text-secondary)', fontFamily: T.font.sans }}>{message}</pre>
              <div style={{ marginTop: T.sp.sm }}>
                <Btn variant="secondary" onClick={() => void copy(message, W.messageCopied)}>{W.messageCopy}</Btn>
              </div>
            </Disclosure>
          </div>

          {(joins || tally) && (
            <section aria-label={W.results} style={{ marginTop: T.sp.md, paddingTop: T.sp.md, borderTop: '1px solid var(--border-subtle)' }}>
              <p style={label}>{W.results}</p>
              {joins && <p style={{ ...TT.body, margin: '6px 0 0', color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>{W.byLink(joins.joined, joins.active)}</p>}
              {tally && <p style={{ ...TT.body, margin: '2px 0 0', color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>{W.byEmail(tally.sent, tally.accepted, tally.waiting)}</p>}
              <p style={{ ...small, marginTop: 4 }}>{W.resultsNote}</p>
            </section>
          )}
        </>
      )}
    </Card>
  );
}

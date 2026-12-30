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
import { shareHrefs, inviteMessage, inviteTally, clientInviteUrl, linkParts, type InviteTally } from '@/lib/accountant/clientInvite';
import { myInvitesSent } from '@/lib/data/accountantInvites';
import { drawQrToCanvas } from '@/lib/qr';
import { QrMark } from '@/components/QrMark';
import { downloadFile } from '@/lib/core/download';
import { useAppEn } from '@/lib/i18n/appEn';
import { CLIENT_LINK_EL } from './clientLinkWords';

type Ready = 'loading' | 'ready' | 'failed';
interface Joins { joined: number; active: number }

const small: React.CSSProperties = { ...TT.bodySm, margin: 0, color: 'var(--text-tertiary)' };
const arrow = <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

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
  const oneTap = firmTerms && !!firmName;
  const h = useMemo(() => shareHrefs({ code, firm: firmName, free, oneTap }), [code, firmName, free, oneTap]);
  const parts = useMemo(() => linkParts(h?.link), [h]);
  const message = useMemo(() => inviteMessage({ url: clientInviteUrl(code) ?? '', firm: firmName, free, oneTap }), [code, firmName, free, oneTap]);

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
          {/* ΜΙΑ ΣΤΗΛΗ ΣΕ ΚΑΘΕ ΠΛΑΤΟΣ (γυάλισμα 24/12/2026): ο σύνδεσμος, οι τέσσερις
              κινήσεις σε ίσο πλέγμα (2×2 στο τηλέφωνο, 4 στη σειρά από 561), η
              προεπισκόπηση σε δική της γραμμή και το QR με τη λεζάντα και τη λήψη
              του δίπλα του. Ο κωδικός ζει σε δικό του κομμάτι που δεν σπάει ποτέ. */}
          <style>{`
.cl-url { display: flex; flex-wrap: wrap; align-items: center; gap: ${T.sp.xs}px; margin-top: ${T.sp.md}px; padding: ${T.sp.sm}px ${T.sp.md}px; border-radius: ${T.radius.inner}px; box-shadow: inset 0 0 0 1px var(--border-default); font-size: var(--fs-base); line-height: 1.4; color: var(--text-secondary); }
.cl-url > span { white-space: nowrap; }
.cl-code { padding: 2px ${T.sp.sm}px; border-radius: ${T.radius.inner}px; font-family: ${T.font.mono}; font-weight: 600; letter-spacing: .02em; color: var(--text-primary); background: color-mix(in srgb, var(--text-primary) 6%, transparent); }
.cl-acts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: ${T.sp.sm}px; margin-top: ${T.sp.sm}px; }
.cl-acts > * { width: 100%; }
@media (min-width: 561px) { .cl-acts { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.cl-share { display: grid; margin-top: ${T.sp.sm}px; }
.cl-share > * { width: 100%; }
.cl-preview { display: inline-flex; align-items: center; gap: ${T.sp.xs}px; min-height: 44px; margin-top: ${T.sp.xs}px; font-size: var(--fs-base); font-weight: 600; color: var(--accent); text-decoration: none; }
@media (hover: hover) { .cl-preview:hover { text-decoration: underline; text-underline-offset: 4px; } }
.cl-qr { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: ${T.sp.lg}px; margin-top: ${T.sp.md}px; padding-top: ${T.sp.md}px; border-top: 1px solid var(--border-subtle); }
.cl-qr-side { display: grid; justify-items: start; gap: ${T.sp.sm}px; min-width: 0; }
`}</style>
          <p style={{ ...small, margin: `${T.sp.md}px 0 0` }}>{W.linkLabel}</p>
          <p className="cl-url" title={h.link} style={{ marginTop: T.sp.xs }}>
            <span>{parts?.base}</span><span className="cl-code">{parts?.code}</span>
          </p>
          {canShare && (
            <div className="cl-share"><Btn variant="primary" onClick={() => void share()}>{W.share}</Btn></div>
          )}
          <div className="cl-acts">
            <Btn variant="secondary" onClick={() => void copy(h.link, W.copied)}>{W.copy}</Btn>
            <Btn variant="secondary" href={h.viber}>{W.viber}</Btn>
            <Btn variant="secondary" href={h.whatsapp} newTab>{W.whatsapp}</Btn>
            <Btn variant="secondary" href={h.email}>{W.email}</Btn>
          </div>
          <a className="cl-preview" href={h.link} target="_blank" rel="noreferrer">{W.preview}{arrow}</a>

          <div className="cl-qr">
            <QrMark text={h.qr} size={96} label={W.qrAlt} />
            <div className="cl-qr-side">
              <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-secondary)' }}>{W.qrNote}</p>
              <Btn variant="secondary" onClick={downloadQr}>{W.qrDownload}</Btn>
            </div>
          </div>

          {oneTap && <p style={{ ...TT.bodySm, margin: `${T.sp.md}px 0 0`, color: 'var(--text-secondary)' }}>{W.pairTip}</p>}
          <p style={{ ...small, marginTop: oneTap ? T.sp.xs : T.sp.md }}>
            {oneTap ? (A ? A.clientLink.firmShown(firmName) : CLIENT_LINK_EL.firmShown(firmName)) : W.firmHidden}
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

'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΥΠΟΣΤΗΡΙΞΗ ΑΠΟ ΜΕΣΑ ΑΠΟ ΤΗΝ ΕΦΑΡΜΟΓΗ
// ─────────────────────────────────────────────────────────────────────────
// Το email στο support@ δεν λέει με βεβαιότητα ποιος έγραψε· η φόρμα το λέει,
// γιατί στέλνει η συνεδρία. Γι' αυτό η προτεραιότητα του «Επαγγελματίας+»
// (Όροι, «Υποστήριξη») είναι εγγυημένη εδώ. Η διαδρομή: app/api/support.
// ═══════════════════════════════════════════════════════════════════════════
import { useState } from 'react';
import { T, Btn } from '@/components/Theme';
import { LifeBuoy } from 'lucide-react';
import { notify } from '@/components/Toast';
import { PLANS, PLAN_ORDER, type PlanId } from '@/lib/billing/plans';
import { PRIORITY_FROM } from '@/lib/inbound/priority';
import { SUPPORT_SUBJECT_MAX, SUPPORT_MESSAGE_MAX, SUPPORT_MESSAGE_MIN } from '@/lib/support/form';
import { Dictation } from '@/components/dictation/MicButton';
import { useAppEn } from '@/lib/i18n/appEn';

const field = (focused: boolean) => ({
  width: '100%', boxSizing: 'border-box' as const, padding: '10px 14px', borderRadius: T.radius.inner,
  border: `1px solid ${focused ? 'var(--accent)' : 'var(--border-control)'}`,
  boxShadow: focused ? '0 0 0 3px var(--accent-dim)' : 'none',
  background: 'var(--bg-surface)', color: 'var(--text-primary)',
  fontFamily: T.font.sans, fontSize: 'var(--fs-base)', lineHeight: 1.5, outline: 'none',
});

export default function SupportForm({ plan = 'free', bare }: {
  plan?: PlanId;
  /** Χωρίς τη δική της κεφαλίδα: ζει μέσα στο «Γράψε μας» (WriteToUs.tsx). */
  bare?: boolean;
}) {
  const AC = useAppEn('account');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [focus, setFocus] = useState<'s' | 'm' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const priority = PLAN_ORDER.indexOf(plan) >= PLAN_ORDER.indexOf(PRIORITY_FROM);
  const ready = message.trim().length >= SUPPORT_MESSAGE_MIN && !busy;

  const send = async () => {
    if (!ready) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/support', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, message }),
      });
      const data = await res.json().catch(() => ({})) as { error?: string };
      if (!res.ok) { setError(data.error || (AC ? AC.theMessageWasnT : 'Το μήνυμα δεν στάλθηκε.')); return; }
      setSent(true); setSubject(''); setMessage('');
      notify((AC ? AC.yourMessageWasSent : 'Το μήνυμά σου στάλθηκε. Θα σου απαντήσουμε στο email του λογαριασμού.'));
    } catch {
      setError((AC ? AC.theMessageWasnT2 : 'Το μήνυμα δεν στάλθηκε. Έλεγξε τη σύνδεσή σου και ξαναδοκίμασε.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {/* Ιδια κεφαλίδα με το «Κάνε το PROPERWISE καλύτερο» από κάτω: εικονίδιο
          στο απαλό accent και τίτλος, ώστε οι δύο κάρτες να διαβάζονται ζευγάρι. */}
      {!bare && <div className="set-head">
        <span className="set-head-ico" aria-hidden="true"><LifeBuoy size={15} /></span>
        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.sans, letterSpacing: '-0.01em' }}>{AC ? AC.support : 'Υποστήριξη'}</span>
      </div>}
      <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5, margin: bare ? '12px 0 0' : '8px 0 0' }}>{AC ? AC.theReplyComesTo : 'Η απάντηση έρχεται στο email του λογαριασμού σου.'}{priority && (AC ? AC.withMessagesFromHere(AC.planName(plan)) : ` Με το «${PLANS[plan].name}» τα μηνύματα από εδώ απαντώνται κατά προτεραιότητα.`)}
      </p>
      {/* ΣΤΟ «ΓΡΑΨΕ ΜΑΣ» ΧΩΡΙΣ ΘΕΜΑ: το λέει ήδη η επιλογή «Πρόβλημα» και ένα
          προαιρετικό πεδίο πάνω από το μήνυμα είναι ένα βήμα που δεν χρειάζεται. */}
      {!bare && <Dictation value={subject} style={{ marginTop: 12 }}
        onChange={v => { setSubject(v.slice(0, SUPPORT_SUBJECT_MAX)); if (error) setError(null); }}>
        <input
          aria-label={AC ? AC.subject : 'Θέμα'} value={subject} maxLength={SUPPORT_SUBJECT_MAX} placeholder={AC ? AC.subjectOptional : 'Θέμα (προαιρετικό)'}
          onChange={e => { setSubject(e.target.value); if (error) setError(null); }}
          onFocus={() => setFocus('s')} onBlur={() => setFocus(null)}
          style={field(focus === 's')}
        />
      </Dictation>}
      <Dictation multiline value={message} style={{ marginTop: bare ? 12 : 8 }}
        onChange={v => { setMessage(v.slice(0, SUPPORT_MESSAGE_MAX)); if (error) setError(null); if (sent) setSent(false); }}>
        <textarea
          aria-label={AC ? AC.yourMessage2 : 'Το μήνυμά σου'} value={message} maxLength={SUPPORT_MESSAGE_MAX} rows={4}
          placeholder={AC ? AC.whatDoYouNeed : 'Τι χρειάζεσαι;'}
          onChange={e => { setMessage(e.target.value); if (error) setError(null); if (sent) setSent(false); }}
          onFocus={() => setFocus('m')} onBlur={() => setFocus(null)}
          style={{ ...field(focus === 'm'), resize: 'vertical', minHeight: 96 }}
        />
      </Dictation>
      {error && <div role="alert" style={{ fontSize: 12, color: 'var(--negative)', fontFamily: T.font.sans, marginTop: 6 }}>{error}</div>}
      {sent && !error && <div role="status" style={{ fontSize: 12, color: 'var(--positive)', fontFamily: T.font.sans, marginTop: 6 }}>{AC ? AC.sent : 'Στάλθηκε.'}</div>}
      <div style={{ marginTop: 12 }}>
        <Btn variant="primary" onClick={() => { void send(); }} disabled={!ready}>{busy ? (AC ? AC.sending2 : 'Αποστολή…') : (AC ? AC.send2 : 'Αποστολή')}</Btn>
      </div>
    </div>
  );
}

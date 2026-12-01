'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Feedback, επώνυμη γνώμη χρήστη (μία φορά ανά μήνα). Πελατοκεντρικό: μας λέει
// τι θα έκανε τη διαχείριση ακινήτων πιο εύκολη, γρήγορη και αποτελεσματική.
//
// Κανόνες (server-enforced στο submit_feedback· τους καθρεφτίζουμε και εδώ για
// άμεσο feedback): ελάχιστες πραγματικές λέξεις (όχι μόνο αριθμοί/σύμβολα), μία
// υποβολή ανά μήνα. Το εποικοδομητικό feedback μπαίνει σε κλήρωση για μία δωρεάν
// ετήσια συνδρομή «Επαγγελματίας». Καθαρό, minimal, χωρίς color noise.
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, Skeleton } from '@/components/Theme';
import { grDate } from '@/lib/core/format';
import { PLANS } from '@/lib/billing/plans';
import { Dictation } from '@/components/dictation/MicButton';
import { useAppEn } from '@/lib/i18n/appEn';
import { useBillingWords, fillWords } from './useBillingWords';

const MIN_WORDS = 12;

// Πραγματικές λέξεις: tokens με τουλάχιστον ένα γράμμα (ελληνικό ή λατινικό).
const realWords = (s: string) =>
  (s.trim().match(/\S+/g) || []).filter(w => /[A-Za-zΑ-Ωα-ωΆΈΉΊΌΎΏϊϋΐΰ]/.test(w)).length;

type Target = 'general' | 'assistant' | 'app';
type Status = { submitted_this_month?: boolean; campaign_active?: boolean; prize_expires_at?: string | null } | null;

export default function Feedback({ target = 'general', onDone, embedded }: {
  target?: Target;
  onDone?: () => void;
  embedded?: boolean;   // true όταν ζει μέσα σε modal του βοηθού (χωρίς εξωτερικό περίγραμμα)
}) {
  const AC = useAppEn('account');
  // Η κλήρωση στα αγγλικά από το billingWords (φάση 14)· ώσπου να φτάσει, ελληνική.
  const prizeW = useBillingWords()?.screens?.feedback ?? null;
  const FW = AC ? prizeW : null;
  const agency = AC ? AC.planName('agency') : PLANS.agency.name;
  const supabase = createClient();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<Status>(null);
  const [done, setDone] = useState<{ in_pool: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  // Η ΚΛΗΡΩΣΗ ΑΞΙΟΛΟΓΗΣΗΣ (Όροι, #klirosi): ο νικητής αποδέχεται και από εδώ,
  // όχι μόνο από το email. Υποχρεωτικό «Είμαι άνω των 18» (20261116173000).
  const [adult, setAdult] = useState(false);
  const [prize, setPrize] = useState<'ask' | 'busy' | 'done' | 'failed'>('ask');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        // ΕΔΩ Η ΥΠΟΒΑΘΜΙΣΗ ΕΙΝΑΙ ΟΝΤΩΣ ΑΚΙΝΔΥΝΗ ΚΑΙ ΓΙ' ΑΥΤΟ ΜΕΝΕΙ. Χωρίς την
        // κατάσταση η φόρμα εμφανίζεται κανονικά: το χειρότερο που συμβαίνει
        // είναι να ξαναρωτηθεί κάποιος που έχει ήδη απαντήσει. Καμία τιμή,
        // κανένα ποσό, καμία απόφαση δεν κρέμεται από αυτό. Αυτό που ΔΕΝ ήταν
        // εντάξει ήταν να μη μαθαίνει κανείς ότι η κλήση αποτυγχάνει.
        const { data, error: err } = await supabase.rpc('my_feedback_status');
        if (err) console.error('[Feedback] η κατάσταση δεν διαβάστηκε:', err);
        if (alive && data) setStatus(data as Status);
      } catch (err) { console.error('[Feedback] η κατάσταση δεν διαβάστηκε:', err); }
      if (alive) setLoading(false);
    })();
    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const words = realWords(body);
  const ready = words >= MIN_WORDS;
  const alreadyThisMonth = !!status?.submitted_this_month;

  const submit = async () => {
    if (!ready || busy) return;
    setBusy(true); setError(null);
    try {
      const { data, error: e } = await supabase.rpc('submit_feedback', { p_body: body.trim(), p_target: target });
      const res = (data || {}) as { status?: string; in_pool?: boolean };
      if (e || !res.status || res.status === 'error') { setError((AC ? AC.somethingWentWrongTry : 'Κάτι πήγε στραβά. Δοκίμασε ξανά σε λίγο.')); setBusy(false); return; }
      if (res.status === 'too_short') { setError((AC ? AC.writeAFewMore : 'Γράψε λίγες λέξεις ακόμη, για να καταλάβουμε σωστά τι εννοείς.')); setBusy(false); return; }
      if (res.status === 'already') { setStatus({ ...status, submitted_this_month: true }); setBusy(false); return; }
      setDone({ in_pool: !!res.in_pool });
    } catch {
      setError((AC ? AC.somethingWentWrongTry : 'Κάτι πήγε στραβά. Δοκίμασε ξανά σε λίγο.'));
    } finally {
      setBusy(false);
    }
  };

  // Περίβλημα: διακριτικά «ζωντανό» (surface-hero + highlight), χωρίς πολλά χρώματα.
  const shell = embedded
    ? { padding: 0 }
    : {
        position: 'relative' as const, overflow: 'hidden' as const,
        background: 'var(--surface-hero)', border: '1px solid var(--border-raised)',
        borderRadius: T.radius.card, boxShadow: 'var(--highlight-inset), var(--elev-1)',
        padding: T.sp.lg,
      };

  const acceptPrize = async () => {
    if (!adult || prize === 'busy') return;
    setPrize('busy');
    try {
      const { data, error: e } = await supabase.rpc('accept_my_feedback_prize', { p_adult: true });
      setPrize(!e && (data as { ok?: boolean } | null)?.ok ? 'done' : 'failed');
    } catch { setPrize('failed'); }
  };

  // ── Κέρδισες στην κλήρωση: η αποδοχή πρώτα, γιατί έχει προθεσμία ─────────────
  if (status?.prize_expires_at || prize === 'done') {
    const until = status?.prize_expires_at
      ? grDate(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(status.prize_expires_at)))
      : '';
    return (
      <div style={shell}>
        <div style={{ ...TT.label, color: 'var(--accent)', marginBottom: T.sp.xs }}>{AC ? AC.reviewDraw : 'Κλήρωση αξιολόγησης'}</div>
        {prize === 'done' ? (
          <p role="status" lang={AC && !FW ? 'el' : undefined} style={{ ...TT.bodySm, margin: 0, color: 'var(--text-primary)' }}>{FW ? fillWords(FW.done, { plan: agency }) : `Έγινε. Ο χρόνος «${PLANS.agency.name}» πιστώθηκε στον λογαριασμό σου και τον βλέπεις στη Συνδρομή.`}</p>
        ) : (
          <>
            <p lang={AC && !FW ? 'el' : undefined} style={{ ...TT.bodySm, margin: `0 0 ${T.sp.md}px`, color: 'var(--text-primary)' }}>
              {FW ? `${fillWords(FW.won, { plan: agency })}${until ? fillWords(FW.deadline, { date: until }) : ''}` : `Κέρδισες έναν χρόνο συνδρομής «${PLANS.agency.name}». Πιστώνεται τη στιγμή της αποδοχής.${until ? ` Προθεσμία αποδοχής: ${until}.` : ''}`}
            </p>
            <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: T.sp.md, cursor: 'pointer', ...TT.bodySm, color: 'var(--text-primary)' }}>
              <input type="checkbox" checked={adult} onChange={e => setAdult(e.target.checked)} style={{ marginTop: 2, width: 18, height: 18, flexShrink: 0 }} />
              <span>{AC ? AC.iAmOver18 : 'Είμαι άνω των 18'}</span>
            </label>
            <Btn variant="primary" onClick={acceptPrize} disabled={!adult || prize === 'busy'}>{AC ? AC.iAcceptTheGift : 'Αποδέχομαι το δώρο'}</Btn>
            {prize === 'failed' && <p role="alert" style={{ ...TT.caption, margin: `${T.sp.sm}px 0 0` }}>{AC ? AC.itDidnTGo : 'Δεν ολοκληρώθηκε τώρα. Δοκίμασε ξανά σε λίγο.'}</p>}
          </>
        )}
      </div>
    );
  }

  // ── Ολοκληρωμένο (ευχαριστία) ──────────────────────────────────────────────
  if (done || alreadyThisMonth) {
    const pooled = done?.in_pool;
    // Ημέρες μέχρι να ξαναγράψει (κανόνας: μία φορά ανά ημερολογιακό μήνα → 1η επόμενου μήνα).
    const now = new Date();
    const firstNext = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const daysLeft = Math.max(1, Math.ceil((firstNext.getTime() - now.getTime()) / 86400000));
    const dayPhrase = daysLeft === 1 ? (AC ? AC.in1Day : 'σε 1 ημέρα') : (AC ? AC.inDays(daysLeft) : `σε ${daysLeft} ημέρες`);
    return (
      <div style={shell}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <span aria-hidden style={{
            width: 34, height: 34, flexShrink: 0, borderRadius: 10,
            background: 'var(--accent-soft)', border: '1px solid var(--accent-border)',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)',
          }}>
            <svg aria-hidden="true" width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.sans, letterSpacing: '-0.01em' }}>{AC ? AC.thankYouWeHeard : 'Ευχαριστούμε, σε ακούσαμε.'}</div>
            <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.55, marginTop: 6 }}>
              {done
                ? (AC ? AC.weKeptItAnd(dayPhrase) : `Το κρατήσαμε και το κοιτάζει η ομάδα. Έχεις κι άλλη ιδέα; Πες μας την ξανά ${dayPhrase}.`)
                : (AC ? AC.weAlreadyHaveYour(dayPhrase) : `Έχουμε ήδη το μήνυμά σου αυτόν τον μήνα και το επεξεργαζόμαστε. Πες μας ξανά τη γνώμη σου ${dayPhrase}.`)}
            </div>
            {pooled && (
              <div lang={AC && !FW ? 'el' : undefined} style={{ fontSize: 'var(--fs-base)', color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.55, marginTop: 8 }}>
                {FW ? fillWords(FW.pooled, { plan: agency }) : <>Μπήκες και στην κλήρωση για έναν χρόνο συνδρομής «{PLANS.agency.name}», χωρίς χρέωση.</>}
              </div>
            )}
          </div>
        </div>
        {embedded && onDone && (
          <div style={{ marginTop: 14 }}>
            <Btn variant="secondary" onClick={onDone}>{AC ? AC.close : 'Κλείσιμο'}</Btn>
          </div>
        )}
      </div>
    );
  }

  // Χωρίς το `!embedded`, μέσα σε παράθυρο η φόρτωση δεν έδειχνε ΤΙΠΟΤΑ: ο χρήστης
  // άνοιγε τη φόρμα και έβλεπε άδειο κουτί μέχρι να απαντήσει ο server.
  if (loading) {
    return <div style={shell}><Skeleton rows={3} h={44} r={T.radius.inner} label={AC ? AC.loading : undefined} /></div>;
  }

  return (
    <div style={shell}>
      {/* Εδώ ζούσε ένα μεγάλο συννεφάκι στο 8%, κομμένο στην πάνω δεξιά γωνία.
          Στο τηλέφωνο διαβαζόταν ως αδέσποτο πλαίσιο πάνω από τον τίτλο, όπως
          το περίγραμμα κινητού που έφυγε από το «Τι έρχεται» (02/11/2026). */}

      <div style={{ position: 'relative' }}>
        {/* ΜΕΣΑ ΣΕ ΠΑΡΑΘΥΡΟ, ΤΗΝ ΚΕΦΑΛΙΔΑ ΤΗ ΔΙΝΕΙ ΤΟ ΚΕΛΥΦΟΣ.
            Το παράθυρο του βοηθού γράφει ήδη τίτλο «Η γνώμη σου» και από κάτω
            ξεκινούσε αμέσως δεύτερη κεφαλίδα με δικό της εικονίδιο και δικό της
            τίτλο, «Κάνε το PROPERWISE καλύτερο». Δύο επικεφαλίδες στη σειρά,
            που λένε το ίδιο πράγμα με άλλα λόγια, πριν ο χρήστης δει έστω ένα
            πεδίο. Εκτός παραθύρου (κάρτα στην Επισκόπηση) η κεφαλίδα μένει:
            εκεί δεν υπάρχει τίποτα άλλο να ονομάσει την ενότητα. */}
        {!embedded && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span aria-hidden style={{
            width: 30, height: 30, flexShrink: 0, borderRadius: 10,
            background: 'var(--accent-soft)', border: '1px solid var(--accent-border)',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)',
          }}>
            <svg aria-hidden="true" width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
          </span>
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.sans, letterSpacing: '-0.01em' }}>{AC ? AC.makeProperwiseBetter : 'Κάνε το PROPERWISE καλύτερο'}</span>
        </div>
        )}

        {/* ═══ ΣΑΡΑΝΤΑ ΤΕΣΣΕΡΙΣ ΛΕΞΕΙΣ ΠΟΥ ΔΕΝ ΕΛΕΓΑΝ ΤΙΠΟΤΑ ══════════════════════
            ΗΤΑΝ: «Στόχος μας είναι η διαχείριση των ακινήτων σου να γίνει απλή,
            γρήγορη και αποτελεσματική. Πες μας τι λειτουργεί καλά, τι σε
            δυσκολεύει και τι θα ήθελες να προστεθεί.» Η πρώτη πρόταση είναι
            διαφήμιση για προϊόν που ο χρήστης ΗΔΗ πληρώνει· η δεύτερη λέει με
            είκοσι λέξεις ό,τι λέει το ίδιο το πεδίο από κάτω, που ρωτά
            «Τι θα σε βοηθούσε περισσότερο;».

            Μετρημένο σε ολόκληρη την εφαρμογή: 10.921 λέξεις σε 36 οθόνες, από
            τις οποίες 32 προτάσεις πάνω από 22 λέξεις. Οι περισσότερες είναι
            φορολογικοί κανόνες που κουβαλούν πραγματική πληροφορία και μένουν.
            Αυτή εδώ δεν κουβαλούσε καμία. */}

        {/* ΤΡΕΙΣ ΣΕΙΡΕΣ, ΟΧΙ ΤΕΣΣΕΡΙΣ. Το κουτί άνοιγε 96 εικονοστοιχεία κενά πριν
            γραφτεί λέξη: ένα άδειο ορθογώνιο που ζητά έκθεση, όχι σχόλιο. Με
            τρεις σειρές η πρόσκληση διαβάζεται ως «δυο κουβέντες» — και το
            `resize: vertical` μένει, για όποιον θέλει να γράψει περισσότερα. */}
        <Dictation multiline value={body} style={{ marginTop: 14 }} onChange={v => { setBody(v.slice(0, 4000)); if (error) setError(null); }}>
          <textarea
            aria-label={AC ? AC.yourMessage : 'Το μήνυμά σου'}
            value={body}
            onChange={e => { setBody(e.target.value); if (error) setError(null); }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={AC ? AC.writeFreelyInYour : 'Γράψε ελεύθερα, με δικά σου λόγια. Τι θα σε βοηθούσε περισσότερο;'}
            rows={3}
            maxLength={4000}
            style={{
              width: '100%', boxSizing: 'border-box', resize: 'vertical', minHeight: 76,
              padding: '12px 14px', borderRadius: T.radius.inner,
              border: `1px solid ${focused ? 'var(--accent)' : 'var(--border-control)'}`,
              boxShadow: focused ? '0 0 0 3px var(--accent-dim)' : 'none',
              background: 'var(--bg-surface)', color: 'var(--text-primary)',
              fontFamily: T.font.sans, fontSize: 14, lineHeight: 1.55, outline: 'none',
              transition: 'border-color 0.15s, box-shadow 0.15s',
            }}
          />
        </Dictation>

        {/* Μετρητής λέξεων / ένδειξη ετοιμότητας */}
        <div style={{ fontSize: 12, color: ready ? 'var(--text-secondary)' : 'var(--text-tertiary)', fontFamily: T.font.sans, marginTop: 8, lineHeight: 1.5 }}>
          {ready
            ? (AC ? AC.greatYourMessageIs : 'Ωραία, το μήνυμά σου είναι έτοιμο.')
            : (AC ? AC.writeAFewMore2(words, MIN_WORDS) : `Γράψε λίγες λέξεις ακόμη (${words}/${MIN_WORDS}).`)}
        </div>

        {error && (
          <div style={{ fontSize: 12, color: 'var(--negative)', fontFamily: T.font.sans, marginTop: 6 }}>{error}</div>
        )}

        {/* Κίνητρο κλήρωσης */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
          <span aria-hidden className="po-lead-ico" style={{ color: 'var(--text-tertiary)' }}>
            <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12v10H4V12" /><path d="M2 7h20v5H2z" /><path d="M12 22V7" /><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" /><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" /></svg>
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.55 }}>
            {/* ΟΙ ΟΡΟΙ ΔΕΝ ΕΧΟΥΝ ΚΡΙΤΗΡΙΟ ΠΟΙΟΤΗΤΑΣ. Εγραφε «κάθε ουσιαστικό σχόλιο»:
                κανόνας που δεν υπάρχει στο /terms#klirosi, όπου μετρά μία
                συμμετοχή ανά λογαριασμό και ανά μήνα. */}
            {FW ? fillWords(FW.draw, { plan: agency }) : AC ? <span lang="el">Με ένα σχόλιο τον μήνα μπαίνεις στην κλήρωση για <strong style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>έναν χρόνο συνδρομής «{PLANS.agency.name}»</strong>.</span> : <>Με ένα σχόλιο τον μήνα μπαίνεις στην κλήρωση για <strong style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>έναν χρόνο συνδρομής «{PLANS.agency.name}»</strong>.</>}
            {' '}<a href={AC ? '/en/terms#klirosi' : '/terms#klirosi'} target="_blank" rel="noreferrer" style={{ color: 'var(--text-tertiary)', textDecoration: 'none', borderBottom: '1px solid var(--border-default)' }}>{AC ? AC.drawTerms : 'Όροι κλήρωσης'}</a>
          </span>
        </div>

        {/* Ενέργεια */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
          <Btn variant="primary" onClick={submit} disabled={!ready || busy}>
            {busy ? (AC ? AC.sending : 'Αποστολή…') : (AC ? AC.send : 'Αποστολή')}
          </Btn>
          {embedded && onDone && <Btn variant="ghost" onClick={onDone}>{AC ? AC.anotherTime : 'Άλλη φορά'}</Btn>}
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>{AC ? AC.withYourNameOnce : 'Με το όνομά σου, μία φορά τον μήνα.'}</span>
        </div>
      </div>
    </div>
  );
}

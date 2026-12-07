'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΦΕΡΕ ΤΑ ΕΞΟΔΑ ΣΟΥ ΑΠΟ ΤΟ myDATA», ΜΕ ΤΟ ΔΙΚΟ ΣΟΥ ΚΛΕΙΔΙ (7/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Μέσα στα «Εισερχόμενα» των Δαπανών, πάνω από τα «Από το myDATA». Ο
// ιδιοκτήτης δεν χρειάζεται λογιστή μέσα στο PROPERWISE: βγάζει το κλειδί του
// στην ΑΑΔΕ σε τρία βήματα (lib/mydata/selfText.ts), το επικολλά μία φορά και
// πατά «Σύνδεση και λήψη». Τα παραστατικά πέφτουν στα «Από το myDATA», όπου
// κάθε κάρτα έχει ήδη προτεινόμενο ακίνητο και ένα πάτημα «Στο ακίνητο» ή
// «Δεν αφορά ακίνητο».
//
// ΑΣΦΑΛΕΙΑ (Ε2, απόφαση ιδιοκτήτη 24/11/2026): το κλειδί δεν φυλάσσεται ούτε
// σε βάση ούτε στον φυλλομετρητή από εμάς. Ζει σε μεταβλητή αυτής της καρτέλας
// και πηγαίνει μόνο στο σώμα της κλήσης προς τη συνάρτηση άκρου. Τα πεδία έχουν
// `autocomplete`, ώστε ο διαχειριστής κωδικών του χρήστη να το θυμάται ΑΝ το
// επιτρέψει ο ίδιος: έτσι η επόμενη λήψη είναι ένα πάτημα. Κωδικοί TAXISnet δεν
// ζητούνται ποτέ.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, ChipToggle } from '@/components/Theme';
import { TextInput } from './UIComponents';
import { confirmDialog } from '@/components/confirmBus';
import { notify, notifyError } from '@/components/Toast';
import { athensToday } from '@/lib/core/time';
import * as mydata from '@/lib/data/mydata';
import { athensStamp } from '@/lib/mydata/status';
import { AADE_HOME } from '@/lib/tax/aade';
import { MYDATA_PRIVACY_HREF } from '@/lib/mydata/consentText';
import { MYDATA_SELF_TITLE, MYDATA_SELF_POINTS, MYDATA_SELF_HEALTH, AADE_STEPS, AADE_REMOVE_STEP } from '@/lib/mydata/selfText';

const USER_OK = /^\S{1,100}$/;
const KEY_OK = /^[A-Za-z0-9]{16,200}$/;
/** Πόσες φορές ξαναπατά μόνη της όσο η λήψη απαντά «έμειναν σελίδες». */
const MAX_ROUNDS = 6;

const CONNECT_FAIL: Record<string, string> = {
  no_afm: 'Συμπλήρωσε πρώτα το ΑΦΜ σου στα «Στοιχεία τιμολόγησης».',
  afm_taken: 'Αυτό το ΑΦΜ είναι ήδη συνδεδεμένο με το myDATA από άλλον λογαριασμό.',
  health_unchecked: 'Σημείωσε πρώτα το πλαίσιο.',
  text_outdated: 'Το κείμενο άλλαξε. Ανανέωσε τη σελίδα.',
  plan_required: 'Η Σύνδεση myDATA θέλει μεγαλύτερο πακέτο.',
  bad_period: 'Διάλεξε περίοδο ξανά.',
  mfa_required: 'Χρειάζεται πρώτα το δεύτερο βήμα σύνδεσης.',
};

const FETCH_FAIL: Record<string, string> = {
  disabled: 'Η λήψη από το myDATA δεν έχει ανοίξει ακόμη.',
  bad_user: 'Έλεγξε το όνομα χρήστη: χωρίς κενά.',
  bad_key_shape: 'Το κλειδί έχει μόνο λατινικά γράμματα και ψηφία, χωρίς κενά.',
  no_key: 'Γράψε όνομα χρήστη και κλειδί.',
  auth: 'Η ΑΑΔΕ δεν δέχτηκε το όνομα χρήστη και το κλειδί. Αντέγραψέ τα ξανά από την ΑΑΔΕ.',
  too_soon: 'Μόλις έφερες. Ξαναδοκίμασε σε λίγα λεπτά.',
  busy: 'Η λήψη τρέχει ήδη.',
  no_consent: 'Η σύνδεση δεν ισχύει πια. Σύνδεσε ξανά.',
  anonymous: 'Συνδέσου ξανά στον λογαριασμό σου.',
};

const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n.toLocaleString('el-GR')} ${many}`);

export default function MydataSelfConnect({ onFetched, defaultOpen = false }: { onFetched?: () => void; defaultOpen?: boolean }) {
  const supabase = useMemo(() => createClient(), []);
  const [consent, setConsent] = useState<mydata.MyConsent | null | undefined>(undefined);
  const [open, setOpen] = useState(defaultOpen);
  const [user, setUser] = useState('');
  const [key, setKey] = useState('');
  const [health, setHealth] = useState(false);
  const year = Number(athensToday().slice(0, 4));
  const [fromYear, setFromYear] = useState(year - 1);
  const [busy, setBusy] = useState<'connect' | 'fetch' | 'off' | null>(null);
  const [say, setSay] = useState('');
  // Ε2: μόνο σε αυτή την καρτέλα, μόνο στη μνήμη.
  const held = useRef<mydata.Creds | null>(null);
  const [hasHeld, setHasHeld] = useState(false);
  const hold = (c: mydata.Creds | null) => { held.current = c; setHasHeld(c !== null); };

  const load = useCallback(async () => {
    const r = await mydata.myConsent(supabase);
    setConsent(r.error ? null : r.data);
  }, [supabase]);

  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => { if (alive) void load(); });
    return () => { alive = false; };
  }, [load]);

  // Περιμένουμε τη βάση. Αν τα φέρνει ο λογιστής, αυτή η γραμμή δεν έχει δουλειά εδώ.
  if (consent === undefined || (consent && !consent.self)) return null;

  const credsOk = USER_OK.test(user.trim()) && KEY_OK.test(key.trim());

  const fetchNow = async (creds: mydata.Creds) => {
    setBusy('fetch'); setSay('Φέρνω από την ΑΑΔΕ…');
    let added = 0;
    let r = await mydata.selfFetch(supabase, creds);
    for (let round = 1; r.ok && r.partial && round < MAX_ROUNDS; round++) {
      added += Number(r.added ?? 0);
      r = await mydata.selfFetch(supabase, creds);
    }
    added += Number(r.added ?? 0);
    setBusy(null);
    if (!r.ok) {
      if (r.reason === 'auth' || r.reason === 'bad_key_shape' || r.reason === 'bad_user') hold(null);
      setSay(FETCH_FAIL[r.reason ?? ''] ?? 'Η ΑΑΔΕ δεν απάντησε. Δοκίμασε ξανά σε λίγο.');
      await load();
      return;
    }
    hold(creds);
    setKey('');
    setSay(added ? `Ήρθαν ${plural(added, 'νέο παραστατικό', 'νέα παραστατικά')}. Τα βλέπεις από κάτω.` : 'Τίποτα νέο από την τελευταία φορά.');
    if (added) notify(`Από το myDATA: ${plural(added, 'νέο', 'νέα')}`);
    onFetched?.();
    await load();
  };

  const connect = async () => {
    if (!health || !credsOk) return;
    const creds = { aadeUserId: user.trim(), key: key.trim() };
    setBusy('connect'); setSay('');
    let r = await mydata.selfConnect(supabase, fromYear, { health });
    if (!r.error && !r.ok && r.reason === 'switch_confirm') {
      setBusy(null);
      if (!await confirmDialog({
        title: 'Να τα φέρνεις εσύ;',
        message: 'Ο λογιστής σου σταματά να αντλεί παραστατικά για σένα. '
          + (r.pending ? `Σβήνουν ${plural(r.pending, 'παραστατικό', 'παραστατικά')} που δεν καταχώρησες. ` : '')
          + 'Οι δαπάνες σου μένουν.',
        confirmLabel: 'Ναι, τα φέρνω εγώ', tone: 'negative',
      })) return;
      setBusy('connect');
      r = await mydata.selfConnect(supabase, fromYear, { health, switchConfirmed: true });
    }
    setBusy(null);
    if (!r.ok) { setSay(CONNECT_FAIL[r.reason ?? ''] ?? 'Η σύνδεση δεν έγινε. Δοκίμασε ξανά.'); return; }
    setHealth(false);
    await fetchNow(creds);
  };

  const again = async () => {
    const creds = held.current ?? (credsOk ? { aadeUserId: user.trim(), key: key.trim() } : null);
    if (!creds) { setSay('Γράψε όνομα χρήστη και κλειδί.'); return; }
    await fetchNow(creds);
  };

  const disconnect = async () => {
    if (!await confirmDialog({
      title: 'Αποσύνδεση από το myDATA;',
      message: `Σβήνουν όσα δεν καταχώρησες. Οι δαπάνες σου μένουν. ${AADE_REMOVE_STEP}`,
      confirmLabel: 'Αποσύνδεση', tone: 'negative',
    })) return;
    setBusy('off');
    const r = await mydata.selfDisconnect(supabase);
    setBusy(null);
    if (!r.ok) { notifyError('Η αποσύνδεση δεν έγινε'); return; }
    hold(null); setKey(''); setOpen(false);
    setSay(r.deleted ? `Αποσυνδέθηκε. Σβήστηκαν ${plural(r.deleted, 'παραστατικό', 'παραστατικά')}.` : 'Αποσυνδέθηκε.');
    onFetched?.();
    await load();
  };

  // Τα δύο πεδία, σε φόρμα με `autocomplete` για τον διαχειριστή κωδικών.
  const fields = (
    <form onSubmit={e => { e.preventDefault(); void (consent ? again() : connect()); }} autoComplete="on"
      className="form-row form-row-2" style={{ gap: T.sp.sm, alignItems: 'start' }}>
      <TextInput label="Όνομα χρήστη ΑΑΔΕ" name="username" autoComplete="username" value={user} onChange={v => { setUser(v); setSay(''); }} />
      <TextInput label="Κλειδί (subscription key)" name="password" autoComplete="current-password" type="password" mono value={key} onChange={v => { setKey(v); setSay(''); }} />
      <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
    </form>
  );

  const status = consent?.status === 'forbidden'
    ? 'Η ΑΑΔΕ δεν έδωσε παραστατικά με αυτό το κλειδί. Χωρίς επιχείρηση η ΑΑΔΕ μπορεί να μην τα δίνει μέσω REST API.'
    : consent?.status === 'error' ? 'Η τελευταία λήψη δεν ολοκληρώθηκε. Πάτα ξανά «Φέρε».'
    : consent?.lastSyncAt ? `Τελευταία λήψη: ${athensStamp(consent.lastSyncAt).slice(0, 10)}`
    : 'Συνδεδεμένο. Πάτα «Φέρε» για την πρώτη λήψη.';

  return (
    <section aria-label="myDATA" style={{ marginBottom: T.sp.lg, padding: '12px 14px', borderRadius: T.radius.inner, border: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)', display: 'grid', gap: T.sp.sm, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: T.sp.md, flexWrap: 'wrap' }}>
        <span style={{ ...TT.bodySm, color: 'var(--text-primary)', fontWeight: 700 }}>myDATA</span>
        <span style={{ ...TT.caption, flex: 1, minWidth: 160 }}>
          {consent ? status : 'Φέρε τα έξοδά σου από την ΑΑΔΕ. Χωρίς κωδικούς TAXISnet.'}
        </span>
        {!consent && !open && <Btn variant="secondary" onClick={() => setOpen(true)}>Σύνδεση</Btn>}
        {consent && hasHeld && (
          <Btn variant="primary" onClick={() => void again()} disabled={busy !== null}>{busy === 'fetch' ? 'Φέρνω…' : 'Φέρε'}</Btn>
        )}
      </div>

      {!consent && open && (
        <>
          <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-secondary)' }}>{MYDATA_SELF_TITLE}</p>
          <ol style={{ ...TT.bodySm, margin: 0, paddingLeft: 20, display: 'grid', gap: 6, color: 'var(--text-primary)' }}>
            {AADE_STEPS.map(s => <li key={s.title}><b>{s.title}.</b> {s.text}</li>)}
          </ol>
          <div className="act-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Btn variant="secondary" href={AADE_HOME} newTab>Άνοιγμα aade.gr</Btn>
          </div>
          {fields}
          <div role="group" aria-label="Από πότε" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <ChipToggle on={fromYear === year - 1} onClick={() => setFromYear(year - 1)}>Από 01/01/{year - 1}</ChipToggle>
            <ChipToggle on={fromYear === year} onClick={() => setFromYear(year)}>Από 01/01/{year}</ChipToggle>
          </div>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', minHeight: 44 }}>
            <input type="checkbox" checked={health} onChange={e => setHealth(e.target.checked)}
              style={{ width: 18, height: 18, marginTop: 2, accentColor: 'var(--accent)', flexShrink: 0 }} />
            <span style={{ ...TT.bodySm, lineHeight: 1.6, color: 'var(--text-primary)' }}>{MYDATA_SELF_HEALTH}</span>
          </label>
          <details open>
            <summary style={{ ...TT.bodySm, cursor: 'pointer', color: 'var(--text-secondary)', display: 'list-item', minHeight: 44, lineHeight: '44px', width: 'fit-content' }}>Τι κρατάμε και τι όχι</summary>
            <ul style={{ ...TT.bodySm, margin: 0, paddingLeft: 20, display: 'grid', gap: 6, color: 'var(--text-secondary)' }}>
              {MYDATA_SELF_POINTS.map(t => <li key={t}>{t}</li>)}
            </ul>
            <a href={MYDATA_PRIVACY_HREF} target="_blank" rel="noreferrer" style={{ ...TT.bodySm, display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--accent)', textDecorationLine: 'underline', textUnderlineOffset: 2, fontWeight: 600 }}>Πολιτική απορρήτου</a>
          </details>
          <div className="act-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Btn variant="primary" onClick={() => void connect()} disabled={busy !== null || !health || !credsOk}>
              {busy ? 'Σύνδεση…' : 'Σύνδεση και λήψη'}
            </Btn>
            <Btn variant="ghost" onClick={() => setOpen(false)} disabled={busy !== null}>Άκυρο</Btn>
          </div>
        </>
      )}

      {consent && !hasHeld && (
        <>
          {fields}
          <div className="act-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Btn variant="primary" onClick={() => void again()} disabled={busy !== null || !credsOk}>{busy === 'fetch' ? 'Φέρνω…' : 'Φέρε'}</Btn>
          </div>
        </>
      )}

      {say && <p role="status" aria-live="polite" style={{ ...TT.bodySm, margin: 0, color: 'var(--text-secondary)' }}>{say}</p>}

      {consent && (
        <div className="act-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', borderTop: '1px solid var(--border-subtle)' }}>
          <Btn variant="ghost" onClick={() => void disconnect()} disabled={busy !== null}>{busy === 'off' ? 'Αποσύνδεση…' : 'Αποσύνδεση'}</Btn>
        </div>
      )}
    </section>
  );
}

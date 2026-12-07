'use client';
// ═══════════════════════════════════════════════════════════════════════════
// myDATA: ΔΥΟ ΔΡΟΜΟΙ ΣΕ ΜΙΑ ΟΘΟΝΗ· ΟΙ ΔΥΟ ΣΕ ΛΙΓΑ ΠΑΤΗΜΑΤΑ (7/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης (7/12/2026, PR #690): «να μπορεί να μπεις και με τους δυο
// τρόπους […] και με λογιστή και μόνος, να είναι 10/10». Μέσα στα «Εισερχόμενα»
// των Δαπανών, πάνω από τα «Από το myDATA»:
//
//   «Μόνος μου»          το δικό σου κλειδί ΑΑΔΕ σε τρία βήματα (selfText.ts),
//                        επικόλληση ΜΙΑ φορά, «Σύνδεση και άντληση». Μετά «Άντληση από myDATA».
//   «Μέσω του λογιστή»   χωρίς λογιστή: «Κοινοποίηση συνδέσμου». Με λογιστή:
//                        «Επιτρέπω» με ένα πάτημα. Τα φέρνει εκείνος.
//
// Ε2β (απόφαση ιδιοκτήτη 7/12/2026): το κλειδί φυλάσσεται κρυπτογραφημένο στο
// Vault, μόνο αφού το δεχτεί η ΑΑΔΕ. Η οθόνη δεν το ξαναβλέπει· ξέρει μόνο
// «φυλάσσεται» (`mydata_key_status`). «Αποσύνδεση» το διαγράφει.
// Κωδικοί TAXISnet δεν ζητούνται ποτέ.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, ChipToggle, Segmented } from '@/components/Theme';
import { TextInput, CustomSelect } from './UIComponents';
import { confirmDialog } from '@/components/confirmBus';
import { notify, notifyError } from '@/components/Toast';
import { athensToday } from '@/lib/core/time';
import { MFA_REQUIRED } from '@/lib/auth/mfa';
import * as mydata from '@/lib/data/mydata';
import * as accountantLink from '@/lib/data/accountantLink';
import { myAccountants } from '@/lib/data/accountant';
import { athensStamp, clientSyncedLine } from '@/lib/mydata/status';
import { AADE_HOME } from '@/lib/tax/aade';
import { MYDATA_PRIVACY_HREF, MYDATA_CONSENT_TITLE, MYDATA_CONSENT_POINTS, MYDATA_HEALTH_CONSENT } from '@/lib/mydata/consentText';
import { MYDATA_SELF_TITLE, MYDATA_SELF_POINTS, MYDATA_SELF_HEALTH, MYDATA_KEY_LINE, AADE_STEPS, AADE_REMOVE_STEP } from '@/lib/mydata/selfText';
import { GRANT_FAIL } from './MydataConsent';

type Path = 'self' | 'accountant';

const USER_OK = /^\S{1,100}$/;
const KEY_OK = /^[A-Za-z0-9]{16,200}$/;
/** Πόσες φορές ξαναπατά μόνη της όσο η λήψη απαντά «έμειναν σελίδες». */
const MAX_ROUNDS = 6;

const CONNECT_FAIL: Record<string, string> = {
  ...GRANT_FAIL,
  afm_taken: 'Αυτό το ΑΦΜ είναι ήδη συνδεδεμένο με το myDATA από άλλον λογαριασμό.',
  health_unchecked: 'Σημείωσε πρώτα το πλαίσιο.',
  mfa_required: 'Χρειάζεται πρώτα το δεύτερο βήμα σύνδεσης.',
};

const FETCH_FAIL: Record<string, string> = {
  disabled: 'Η άντληση από το myDATA δεν έχει ανοίξει ακόμη.',
  bad_user: 'Το όνομα χρήστη γράφεται χωρίς κενά.',
  bad_key_shape: 'Το κλειδί έχει μόνο λατινικά γράμματα και ψηφία, χωρίς κενά.',
  no_key: 'Επικόλλησε όνομα χρήστη και κλειδί.',
  auth: 'Η ΑΑΔΕ δεν δέχτηκε το όνομα χρήστη και το κλειδί. Αντέγραψέ τα ξανά από τη λίστα «Χρήστες».',
  key_rejected: 'Η ΑΑΔΕ δεν δέχεται πια το κλειδί και το σβήσαμε. Βγάλε νέο στη λίστα «Χρήστες» και επικόλλησέ το εδώ.',
  too_soon: 'Η άντληση μόλις έγινε. Νέα άντληση σε λίγα λεπτά.',
  busy: 'Η άντληση τρέχει ήδη.',
  no_consent: 'Η σύνδεση δεν ισχύει πια. Σύνδεσε ξανά.',
  anonymous: 'Συνδέσου ξανά στον λογαριασμό σου.',
};
/** Ο,τι δεν είναι δικό μας λάθος ή του κλειδιού: η ΑΑΔΕ δεν απάντησε (5xx, δίκτυο, όριο). */
const aadeDown = 'Η ΑΑΔΕ δεν απαντά τώρα. Δοκίμασε ξανά σε λίγο.';

const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n.toLocaleString('el-GR')} ${many}`);
const LINK = { ...TT.bodySm, display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--accent)', textDecorationLine: 'underline', textUnderlineOffset: 2, fontWeight: 600 } as const;

function Busy() {
  return <span aria-hidden="true" style={{ display: 'inline-block', width: 12, height: 12, marginRight: 8, verticalAlign: '-1px', borderRadius: T.radius.pill, border: '2px solid var(--border-subtle)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite' }} />;
}

/** Οι προτάσεις του κειμένου, ανοιχτές πριν από το «Συναινώ». */
function Points({ items }: { items: readonly string[] }) {
  return (
    <details open>
      <summary style={{ ...TT.bodySm, cursor: 'pointer', color: 'var(--text-secondary)', display: 'list-item', minHeight: 44, lineHeight: '44px', width: 'fit-content' }}>Τι κρατάμε και τι όχι</summary>
      <ul style={{ ...TT.bodySm, margin: 0, paddingLeft: 20, display: 'grid', gap: 6, color: 'var(--text-secondary)' }}>
        {items.map(t => <li key={t}>{t}</li>)}
      </ul>
      <a href={MYDATA_PRIVACY_HREF} target="_blank" rel="noreferrer" style={LINK}>Πολιτική απορρήτου</a>
    </details>
  );
}

function Health({ text, on, set }: { text: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', minHeight: 44 }}>
      <input type="checkbox" checked={on} onChange={e => set(e.target.checked)}
        style={{ width: 18, height: 18, marginTop: 2, accentColor: 'var(--accent)', flexShrink: 0 }} />
      <span style={{ ...TT.bodySm, lineHeight: 1.6, color: 'var(--text-primary)' }}>{text}</span>
    </label>
  );
}

export default function MydataConnect({ userId, onFetched, defaultOpen = false, defaultPath }: {
  userId: string; onFetched?: () => void; defaultOpen?: boolean; defaultPath?: Path;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [consent, setConsent] = useState<mydata.MyConsent | null | undefined>(undefined);
  const [stored, setStored] = useState(false);
  const [accountants, setAccountants] = useState<{ accountantId: string; name: string }[] | null>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [path, setPath] = useState<Path | null>(defaultPath ?? null);
  const [user, setUser] = useState('');
  const [key, setKey] = useState('');
  const [health, setHealth] = useState(false);
  const year = Number(athensToday().slice(0, 4));
  const [fromYear, setFromYear] = useState(year - 1);
  const [pick, setPick] = useState('');
  const [busy, setBusy] = useState<'connect' | 'fetch' | 'off' | 'link' | 'grant' | null>(null);
  const [say, setSay] = useState('');
  const [warn, setWarn] = useState(false);

  const load = useCallback(async () => {
    const [c, k, a] = await Promise.all([mydata.myConsent(supabase), mydata.keyStatus(supabase), myAccountants(supabase)]);
    setConsent(c.error ? null : c.data);
    setStored(!k.error && k.stored);
    setAccountants(a);
  }, [supabase]);

  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => { if (alive) void load(); });
    return () => { alive = false; };
  }, [load]);

  if (consent === undefined) return null;

  const tell = (text: string, bad = false) => { setSay(text); setWarn(bad); };
  const credsOk = USER_OK.test(user.trim()) && KEY_OK.test(key.trim());
  const isSelf = consent?.self === true;
  const viaAccountant = !!consent && !isSelf;
  // Ο δρόμος που φαίνεται: ό,τι ισχύει, αλλιώς ό,τι διάλεξε ο χρήστης (αρχή: «Μόνος μου»).
  const shown: Path = path ?? (viaAccountant ? 'accountant' : 'self');

  // ── «Μόνος μου» ───────────────────────────────────────────────────────────
  const fetchNow = async (creds: mydata.Creds | null) => {
    setBusy('fetch'); tell('');
    let added = 0;
    let r = await mydata.selfFetch(supabase, creds);
    for (let round = 1; r.ok && r.partial && round < MAX_ROUNDS; round++) {
      added += Number(r.added ?? 0);
      r = await mydata.selfFetch(supabase, null);
    }
    added += Number(r.added ?? 0);
    setBusy(null);
    await load();
    if (!r.ok) {
      tell(FETCH_FAIL[r.reason ?? ''] ?? aadeDown, true);
      return;
    }
    setKey('');
    if (r.failed) return; // η κατάσταση της άδειας λέει γιατί (π.χ. η ΑΑΔΕ αρνείται το ΑΦΜ)
    tell(added ? `Ήρθαν ${plural(added, 'νέο παραστατικό', 'νέα παραστατικά')}. Τα βλέπεις από κάτω.` : `Τίποτα νέο. Ό,τι εκδοθεί με το ΑΦΜ σου έρχεται με την επόμενη «Άντληση από myDATA».`);
    if (added) notify(`Από το myDATA: ${plural(added, 'νέο', 'νέα')}`);
    onFetched?.();
  };

  const connect = async () => {
    if (!health || !credsOk) return;
    const creds = { aadeUserId: user.trim(), key: key.trim() };
    setBusy('connect'); tell('');
    let r = await mydata.selfConnect(supabase, fromYear, { health });
    if (!r.error && !r.ok && r.reason === 'switch_confirm') {
      setBusy(null);
      if (!await confirmDialog({
        title: 'Να τα φέρνεις εσύ;',
        message: 'Ο λογιστής σου σταματά να τα αντλεί για σένα. '
          + (r.pending ? `Σβήνουν ${plural(r.pending, 'παραστατικό', 'παραστατικά')} που δεν καταχώρησες. ` : '')
          + 'Οι δαπάνες σου μένουν.',
        confirmLabel: 'Ναι, τα φέρνω εγώ', tone: 'negative',
      })) return;
      setBusy('connect');
      r = await mydata.selfConnect(supabase, fromYear, { health, switchConfirmed: true });
    }
    setBusy(null);
    if (!r.ok) { tell(CONNECT_FAIL[r.reason ?? ''] ?? 'Η σύνδεση δεν έγινε. Δοκίμασε ξανά.', true); return; }
    setHealth(false); setPath(null);
    await fetchNow(creds);
  };

  const disconnect = async () => {
    if (!await confirmDialog({
      title: 'Αποσύνδεση από το myDATA;',
      message: `Διαγράφεται το κλειδί και όσα δεν καταχώρησες. Οι δαπάνες σου μένουν. ${AADE_REMOVE_STEP}`,
      confirmLabel: 'Αποσύνδεση', tone: 'negative',
    })) return;
    setBusy('off');
    const r = await mydata.selfDisconnect(supabase);
    setBusy(null);
    if (!r.ok) { notifyError('Η αποσύνδεση δεν έγινε'); return; }
    setKey(''); setOpen(false); setPath(null);
    tell(r.deleted ? `Αποσυνδέθηκε. Το κλειδί διαγράφηκε, μαζί με ${plural(r.deleted, 'παραστατικό', 'παραστατικά')} που δεν καταχώρησες.` : 'Αποσυνδέθηκε. Το κλειδί διαγράφηκε.');
    onFetched?.();
    await load();
  };

  // ── «Μέσω του λογιστή μου» ─────────────────────────────────────────────────
  const sendLink = async () => {
    setBusy('link'); tell('');
    const link = await accountantLink.issue(supabase, userId);
    setBusy(null);
    if (link === MFA_REQUIRED) { tell(accountantLink.MFA_LINK_SAY, true); return; }
    if (!link) { tell('Ο σύνδεσμος δεν βγήκε. Δοκίμασε ξανά.', true); return; }
    const share = typeof navigator !== 'undefined' ? navigator.share?.bind(navigator) : undefined;
    try {
      if (share) await share({ title: 'PROPERWISE', text: 'Ο σύνδεσμος για τα παραστατικά μου από το myDATA', url: link.url });
      else await navigator.clipboard.writeText(link.url);
      tell('Ο σύνδεσμος είναι έτοιμος. Μόλις τον ανοίξει ο λογιστής σου, εδώ πατάς «Επιτρέπω».');
    } catch {
      tell('Ο σύνδεσμος δεν αντιγράφηκε. Ο φυλλομετρητής δεν έδωσε πρόσβαση στο πρόχειρο.', true);
    }
  };

  const chosen = accountants?.some(a => a.accountantId === pick) ? pick : accountants?.[0]?.accountantId ?? '';
  const allow = async () => {
    if (!health || !chosen) return;
    setBusy('grant'); tell('');
    let r = await mydata.grant(supabase, chosen, fromYear, { health });
    if (!r.error && !r.ok && r.reason === 'switch_confirm') {
      setBusy(null);
      if (!await confirmDialog({
        title: 'Να τα φέρνει ο λογιστής σου;',
        message: (isSelf ? 'Το κλειδί σου διαγράφεται και σταματάς να τα φέρνεις μόνος. ' : 'Ο τωρινός λογιστής σταματά να τα αντλεί. ')
          + (r.pending ? `Σβήνουν ${plural(r.pending, 'παραστατικό', 'παραστατικά')} που δεν καταχώρησες. ` : '')
          + 'Οι δαπάνες σου μένουν.',
        confirmLabel: 'Ναι', tone: 'negative',
      })) return;
      setBusy('grant');
      if (isSelf) await mydata.keyForget(supabase);
      r = await mydata.grant(supabase, chosen, fromYear, { health, switchConfirmed: true });
    }
    setBusy(null);
    if (r.error || !r.ok) { tell(GRANT_FAIL[r.reason ?? ''] ?? 'Η άδεια δεν δόθηκε. Δοκίμασε ξανά.', true); return; }
    setHealth(false); setPath(null);
    tell('Έτοιμο. Ο λογιστής σου φέρνει τα παραστατικά από τον χώρο του και εμφανίζονται εδώ.');
    await load();
  };

  const revokeAccountant = async () => {
    if (!consent || isSelf) return;
    if (!await confirmDialog({
      title: 'Ανάκληση άδειας myDATA;',
      message: 'Ο λογιστής σταματά να αντλεί παραστατικά. Όσα ήρθαν και δεν καταχώρησες σβήνουν· οι δαπάνες σου μένουν.',
      confirmLabel: 'Ανάκληση', tone: 'negative',
    })) return;
    setBusy('off');
    const r = await mydata.revoke(supabase, consent.accountantId);
    setBusy(null);
    if (!r.ok) { notifyError('Η άδεια δεν ανακλήθηκε'); return; }
    tell('Η άδεια ανακλήθηκε.');
    await load();
  };

  // ── Η μία γραμμή κατάστασης ────────────────────────────────────────────────
  const refused = consent?.status === 'forbidden';
  const status = !consent ? 'Άντληση των εξόδων σου από την ΑΑΔΕ. Χωρίς κωδικούς TAXISnet.'
    : viaAccountant ? (refused ? 'Η ΑΑΔΕ δεν δίνει στον λογιστή σου παραστατικά για το ΑΦΜ σου. Ζήτησέ του να ελέγξει την εξουσιοδότηση στο myAADE.' : clientSyncedLine(consent.lastSyncAt))
    : refused ? 'Η ΑΑΔΕ δεν δίνει παραστατικά για το ΑΦΜ σου μέσω REST API. Συμβαίνει συνήθως σε ΑΦΜ χωρίς επιχείρηση. Η σύνδεση «Μέσω του λογιστή μου» λύνει το θέμα.'
    : consent.status === 'error' ? 'Η τελευταία άντληση δεν ολοκληρώθηκε. Πάτα ξανά «Άντληση από myDATA».'
    : consent.lastSyncAt ? `Τελευταία άντληση: ${athensStamp(consent.lastSyncAt).slice(0, 10)}`
    : 'Συνδεδεμένο. Πάτα «Άντληση από myDATA» για την πρώτη άντληση.';

  const fields = (submit: () => void) => (
    <form onSubmit={e => { e.preventDefault(); submit(); }} autoComplete="on" className="form-row form-row-2" style={{ gap: T.sp.sm, alignItems: 'start' }}>
      <TextInput label="Όνομα χρήστη ΑΑΔΕ" name="username" autoComplete="username" value={user} onChange={v => { setUser(v); tell(''); }} />
      <TextInput label="Κλειδί (subscription key)" name="password" autoComplete="current-password" type="password" mono value={key} onChange={v => { setKey(v); tell(''); }} />
      <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
    </form>
  );

  const period = (
    <div role="group" aria-label="Από πότε" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <ChipToggle on={fromYear === year - 1} onClick={() => setFromYear(year - 1)}>Από 01/01/{year - 1}</ChipToggle>
      <ChipToggle on={fromYear === year} onClick={() => setFromYear(year)}>Από 01/01/{year}</ChipToggle>
    </div>
  );

  const row = { display: 'flex', gap: 8, flexWrap: 'wrap' } as const;
  // Η επιλογή δρόμου: πριν από κάθε σύνδεση, ή όταν η ΑΑΔΕ αρνείται το ΑΦΜ.
  const choosing = open && (!consent || (isSelf && refused));

  return (
    <section aria-label="Σύνδεση myDATA" style={{ marginBottom: T.sp.lg, padding: '12px 14px', borderRadius: T.radius.inner, border: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)', display: 'grid', gap: T.sp.sm, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: T.sp.md, flexWrap: 'wrap' }}>
        <span style={{ ...TT.bodySm, color: 'var(--text-primary)', fontWeight: 700 }}>myDATA</span>
        <span role="status" aria-live="polite" style={{ ...TT.caption, flex: 1, minWidth: 160, color: refused ? 'var(--warning-on-container)' : undefined }}>
          {busy === 'fetch' ? <><Busy />Άντληση από την ΑΑΔΕ…</> : status}
        </span>
        {!consent && !open && <Btn variant="secondary" onClick={() => setOpen(true)}>Σύνδεση</Btn>}
        {isSelf && stored && !refused && (
          <Btn variant="primary" onClick={() => void fetchNow(null)} disabled={busy !== null}>{busy === 'fetch' ? 'Άντληση…' : 'Άντληση από myDATA'}</Btn>
        )}
        {isSelf && refused && !open && <Btn variant="secondary" onClick={() => { setOpen(true); setPath('accountant'); }}>Μέσω του λογιστή μου</Btn>}
      </div>

      {choosing && (
        <Segmented label="Πώς συνδέεσαι" fill value={shown} onChange={v => { setPath(v); tell(''); setHealth(false); }}
          options={[{ value: 'self', label: 'Μόνος μου' }, { value: 'accountant', label: 'Μέσω του λογιστή μου' }]} />
      )}

      {/* «Μόνος μου», πριν από τη σύνδεση */}
      {choosing && shown === 'self' && !isSelf && (
        <>
          <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-secondary)' }}>{MYDATA_SELF_TITLE}</p>
          <ol style={{ ...TT.bodySm, margin: 0, paddingLeft: 20, display: 'grid', gap: 6, color: 'var(--text-primary)' }}>
            {AADE_STEPS.map(s => <li key={s.title}><b>{s.title}.</b> {s.text}</li>)}
          </ol>
          <div className="act-row" style={row}><Btn variant="secondary" href={AADE_HOME} newTab>Άνοιγμα aade.gr</Btn></div>
          {fields(() => void connect())}
          {period}
          <Health text={MYDATA_SELF_HEALTH} on={health} set={setHealth} />
          <Points items={MYDATA_SELF_POINTS} />
          <div className="act-row" style={row}>
            <Btn variant="primary" onClick={() => void connect()} disabled={busy !== null || !health || !credsOk}>{busy ? 'Σύνδεση…' : 'Σύνδεση και άντληση'}</Btn>
            <Btn variant="ghost" onClick={() => { setOpen(false); setPath(null); tell(''); }} disabled={busy !== null}>Άκυρο</Btn>
          </div>
        </>
      )}

      {/* «Μέσω του λογιστή μου», πριν από την άδεια */}
      {choosing && shown === 'accountant' && (
        accountants === null ? null
        : accountants.length === 0 ? (
          <>
            <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-secondary)' }}>
              Ο λογιστής σου φέρνει τα παραστατικά με το δικό του κλειδί ΑΑΔΕ. Κοινοποίησέ του τον σύνδεσμο. Μόλις τον ανοίξει, εδώ πατάς «Επιτρέπω».
            </p>
            <div className="act-row" style={row}>
              <Btn variant="primary" onClick={() => void sendLink()} disabled={busy !== null}>{busy === 'link' ? 'Προετοιμασία…' : 'Κοινοποίηση συνδέσμου'}</Btn>
              <Btn variant="ghost" onClick={() => { setOpen(false); setPath(null); tell(''); }} disabled={busy !== null}>Άκυρο</Btn>
            </div>
          </>
        ) : (
          <>
            <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-secondary)' }}>{MYDATA_CONSENT_TITLE}</p>
            {accountants.length > 1 && (
              <div style={{ maxWidth: 360 }}>
                <CustomSelect label="Λογιστής" value={chosen} onChange={setPick} options={accountants.map(a => ({ value: a.accountantId, label: a.name }))} />
              </div>
            )}
            {period}
            <Health text={MYDATA_HEALTH_CONSENT} on={health} set={setHealth} />
            <Points items={MYDATA_CONSENT_POINTS} />
            <div className="act-row" style={row}>
              <Btn variant="primary" onClick={() => void allow()} disabled={busy !== null || !health || !chosen}>{busy === 'grant' ? 'Επιτρέπω…' : 'Επιτρέπω'}</Btn>
              <Btn variant="ghost" onClick={() => { setOpen(false); setPath(null); tell(''); }} disabled={busy !== null}>Άκυρο</Btn>
            </div>
          </>
        )
      )}

      {/* Συνδεδεμένος μόνος του, χωρίς φυλαγμένο κλειδί (π.χ. η ΑΑΔΕ το απέρριψε) */}
      {isSelf && !stored && !refused && (
        <>
          {fields(() => void fetchNow(credsOk ? { aadeUserId: user.trim(), key: key.trim() } : null))}
          <div className="act-row" style={row}>
            <Btn variant="primary" onClick={() => void fetchNow({ aadeUserId: user.trim(), key: key.trim() })} disabled={busy !== null || !credsOk}>{busy === 'fetch' ? 'Άντληση…' : 'Άντληση από myDATA'}</Btn>
          </div>
        </>
      )}

      {say && <p role="status" aria-live="polite" style={{ ...TT.bodySm, margin: 0, color: warn ? 'var(--warning-on-container)' : 'var(--text-secondary)', fontWeight: warn ? 600 : 400 }}>{say}</p>}

      {isSelf && (
        <div style={{ display: 'grid', gap: T.sp.xs, borderTop: '1px solid var(--border-subtle)', paddingTop: T.sp.sm }}>
          {stored && <p style={{ ...TT.caption, margin: 0 }}>{MYDATA_KEY_LINE}</p>}
          <div className="act-row" style={row}>
            <Btn variant="ghost" onClick={() => void disconnect()} disabled={busy !== null}>{busy === 'off' ? 'Αποσύνδεση…' : 'Αποσύνδεση'}</Btn>
          </div>
        </div>
      )}
      {viaAccountant && (
        <div className="act-row" style={{ ...row, borderTop: '1px solid var(--border-subtle)' }}>
          <Btn variant="ghost" onClick={() => void revokeAccountant()} disabled={busy !== null}>{busy === 'off' ? 'Ανάκληση…' : 'Ανάκληση'}</Btn>
        </div>
      )}
    </section>
  );
}

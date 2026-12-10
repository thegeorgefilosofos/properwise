'use client';
// ═══════════════════════════════════════════════════════════════════════════
// myDATA: ΔΥΟ ΔΡΟΜΟΙ ΣΕ ΜΙΑ ΟΘΟΝΗ· ΟΙ ΔΥΟ ΣΕ ΛΙΓΑ ΠΑΤΗΜΑΤΑ (7/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης (7/12/2026, PR #690): «να μπορεί να μπεις και με τους δυο
// τρόπους […] και με λογιστή και μόνος, να είναι 10/10». Μέσα στα «Εισερχόμενα»
// των Δαπανών, πάνω από τα «Από το myDATA»:
//
//   «Μόνος μου»          Βήμα 1: όνομα χρήστη και κλειδί ΑΑΔΕ, «Έλεγχος σύνδεσης»
//                        (ΕΝΑ αίτημα στην ΑΑΔΕ, τίποτα δεν φυλάγεται). Βήμα 2:
//                        τι κρατάμε, τικ υγείας, «Σύνδεση και άντληση».
//                        Μετά «Άντληση από myDATA», ένα πάτημα.
//   «Μέσω του λογιστή»   χωρίς λογιστή: «Κοινοποίηση συνδέσμου». Με λογιστή:
//                        «Επιτρέπω» με ένα πάτημα. Τα φέρνει εκείνος.
//
// ΕΝΑ ΒΗΜΑ, ΟΧΙ ΔΥΟ (10/12/2026). Το «Έλεγχος σύνδεσης» και το «Σύνδεση και
// άντληση» ήταν δύο οθόνες και τρία πατήματα. Τώρα πεδία, τικ υγείας και ΕΝΑ
// «Σύνδεση», που κάνει με τη σειρά: έλεγχο στην ΑΑΔΕ (ίδιο όριο ανά χρήστη),
// άδεια, άντληση. Η σειρά μένει ίδια με πριν, οπότε λάθος κλειδί δεν αφήνει
// άδεια πίσω του. Το «Από πότε» παίρνει την προεπιλογή (01/01 του περσινού
// έτους, το περισσότερο που δίνει η άδεια). Με `quick` (πρώτη είσοδος, E9Onboard)
// μετά την άντληση φαίνονται τα πρώτα παραστατικά ή καθαρό «τίποτα ακόμη».
//
// ΕΝΑ ΚΥΡΙΟ ΚΟΥΜΠΙ ΑΝΑ ΟΘΟΝΗ. Ο έλεγχος σύνδεσης (8/12/2026) γίνεται ΠΡΙΝ από
// την άδεια: λάθος κλειδί δεν αφήνει πια άδεια χωρίς κλειδί πίσω του και η
// απάντηση φαίνεται δίπλα στα πεδία, όχι σε μήνυμα κάτω από τη φόρμα.
//
// Ε2β (απόφαση ιδιοκτήτη 7/12/2026): το κλειδί φυλάσσεται κρυπτογραφημένο στο
// Vault, μόνο αφού το δεχτεί η ΑΑΔΕ. Η οθόνη δεν το ξαναβλέπει· ξέρει μόνο
// «φυλάσσεται» (`mydata_key_status`). «Αποσύνδεση» το διαγράφει.
// Κωδικοί TAXISnet δεν ζητούνται ποτέ.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, ChipToggle, LinkBtn } from '@/components/Theme';
import { TextInput, CustomSelect } from './UIComponents';
import { confirmDialog } from '@/components/confirmBus';
import { notify, notifyError } from '@/components/Toast';
import { athensToday } from '@/lib/core/time';
import { MFA_REQUIRED } from '@/lib/auth/mfa';
import { rateLocalLine } from '@/lib/mydata/testLimit';
import * as mydata from '@/lib/data/mydata';
import * as accountantLink from '@/lib/data/accountantLink';
import { myAccountants } from '@/lib/data/accountant';
import { athensStamp, clientSyncedLine } from '@/lib/mydata/status';
import { fe, grDate } from '@/lib/core/format';
import { MYDATA_PRIVACY_HREF, MYDATA_CONSENT_TITLE, MYDATA_CONSENT_POINTS, MYDATA_HEALTH_CONSENT } from '@/lib/mydata/consentText';
import { MYDATA_SELF_TITLE, MYDATA_SELF_POINTS, MYDATA_SELF_HEALTH, MYDATA_KEY_LINE, AADE_STEPS, AADE_REMOVE_STEP, MYDATA_REGISTER_URL, MYDATA_NO_TAXIS } from '@/lib/mydata/selfText';
import { GRANT_FAIL } from './MydataConsent';

type Path = 'self' | 'accountant';
/** Ο έλεγχος σύνδεσης: πριν, εν εξελίξει, ή η απάντηση της ΑΑΔΕ. */
type Check = { state: 'idle' } | { state: 'busy' } | { state: 'ok' } | { state: 'fail'; text: string };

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

/** Ωρα Αθήνας «14:05» για το «ξανά στις …». */
const hhmm = (iso: string) => new Intl.DateTimeFormat('el-GR', { timeZone: 'Europe/Athens', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

/** Το κείμενο για κάθε κωδικό της συνάρτησης άκρου. Ο,τι λείπει: η ΑΑΔΕ δεν απάντησε. */
function fail(reason: string | null | undefined, retryAt?: string | null): string {
  switch (reason) {
    case 'auth': return 'Η ΑΑΔΕ δεν δέχτηκε το όνομα χρήστη ή το κλειδί. Αντέγραψέ τα ξανά από τη λίστα «Χρήστες».';
    case 'key_rejected': return 'Η ΑΑΔΕ δεν δέχεται πια το κλειδί και το σβήσαμε. Βγάλε νέο στη λίστα «Χρήστες» και επικόλλησέ το εδώ.';
    case 'rate': return retryAt ? `Η ΑΑΔΕ ζητά παύση. Δοκίμασε ξανά στις ${hhmm(retryAt)}.` : 'Η ΑΑΔΕ ζητά παύση. Δοκίμασε ξανά σε λίγα λεπτά.';
    case 'rate_local': return rateLocalLine(retryAt, hhmm);
    case 'bad_user': return 'Το όνομα χρήστη γράφεται χωρίς κενά.';
    case 'bad_key_shape': return 'Το κλειδί έχει μόνο λατινικά γράμματα και ψηφία, χωρίς κενά.';
    case 'no_key': return 'Επικόλλησε όνομα χρήστη και κλειδί.';
    case 'disabled': return 'Η άντληση από το myDATA δεν έχει ανοίξει ακόμη.';
    case 'too_soon': return 'Η άντληση μόλις έγινε. Νέα άντληση σε λίγα λεπτά.';
    case 'busy': return 'Η άντληση τρέχει ήδη.';
    case 'no_consent': return 'Η σύνδεση δεν ισχύει πια. Σύνδεσε ξανά.';
    case 'anonymous': return 'Συνδέσου ξανά στον λογαριασμό σου.';
    case 'mfa_required': return 'Χρειάζεται πρώτα το δεύτερο βήμα σύνδεσης.';
    default: return 'Η ΑΑΔΕ δεν απαντά τώρα. Δοκίμασε ξανά σε λίγο.';
  }
}

const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n.toLocaleString('el-GR')} ${many}`);
const LINK = { ...TT.bodySm, display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--accent)', textDecorationLine: 'underline', textUnderlineOffset: 2, fontWeight: 600 } as const;
const MUTED = { ...TT.bodySm, margin: 0, color: 'var(--text-secondary)' } as const;
const row = { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } as const;

function Busy() {
  return <span aria-hidden="true" style={{ display: 'inline-block', width: 12, height: 12, marginRight: 8, verticalAlign: '-1px', borderRadius: T.radius.pill, border: '2px solid var(--border-subtle)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite' }} />;
}

/** Ο κύκλος με το σύμβολο της απάντησης: ✓ θετικό, ! αρνητικό. */
function Mark({ good }: { good: boolean }) {
  return (
    <span aria-hidden="true" style={{
      width: 20, height: 20, flexShrink: 0, borderRadius: T.radius.pill, display: 'inline-grid', placeItems: 'center',
      background: good ? 'var(--positive)' : 'var(--negative)', color: 'var(--on-tone)', fontSize: 12, fontWeight: 700, lineHeight: 1,
    }}>{good ? '✓' : '!'}</span>
  );
}

/** Η απάντηση του ελέγχου, ακριβώς κάτω από τα πεδία. */
function CheckLine({ check }: { check: Check }) {
  if (check.state === 'idle') return null;
  const good = check.state === 'ok';
  const busy = check.state === 'busy';
  return (
    <div role="status" aria-live="polite" style={{
      display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px', borderRadius: T.radius.inner,
      background: busy ? 'var(--bg-surface)' : good ? 'var(--positive-soft)' : 'var(--negative-soft)',
      border: `1px solid ${busy ? 'var(--border-subtle)' : good ? 'var(--positive-border)' : 'var(--negative-border)'}`,
    }}>
      {busy ? <span style={{ marginTop: 2 }}><Busy /></span> : <Mark good={good} />}
      <span style={{ ...TT.bodySm, lineHeight: 1.5, color: 'var(--text-primary)', fontWeight: busy ? 400 : 600 }}>
        {busy ? 'Έλεγχος στην ΑΑΔΕ…' : good ? 'Η ΑΑΔΕ δέχτηκε το κλειδί.' : check.text}
      </span>
    </div>
  );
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

/** Πώς βγάζω το κλειδί: κλειστό, για όποιον το χρειάζεται. */
function KeyHowTo() {
  return (
    <details>
      <summary style={{ ...TT.bodySm, cursor: 'pointer', color: 'var(--accent)', fontWeight: 600, display: 'list-item', minHeight: 44, lineHeight: '44px', width: 'fit-content' }}>Πώς βγάζω το κλειδί;</summary>
      <ol style={{ ...TT.bodySm, margin: 0, paddingLeft: 20, display: 'grid', gap: 6, color: 'var(--text-primary)' }}>
        {AADE_STEPS.map(s => <li key={s.title}><b>{s.title}.</b> {s.text}</li>)}
      </ol>
    </details>
  );
}

export default function MydataConnect({ userId, onFetched, defaultOpen = false, defaultPath, defaultCheck, quick = false }: {
  userId: string; onFetched?: () => void; defaultOpen?: boolean; defaultPath?: Path;
  /** Πρώτη είσοδος: ανοιχτό από την αρχή και, μετά την άντληση, τα πρώτα παραστατικά. */
  quick?: boolean;
  /** Για τον πάγκο: ο έλεγχος ήδη απαντημένος (βήμα 2, ή λάθος κλειδί). */
  defaultCheck?: 'ok' | 'auth';
}) {
  const supabase = useMemo(() => createClient(), []);
  const [consent, setConsent] = useState<mydata.MyConsent | null | undefined>(undefined);
  const [stored, setStored] = useState(false);
  const [accountants, setAccountants] = useState<{ accountantId: string; name: string }[] | null>(null);
  const [open, setOpen] = useState(defaultOpen || quick);
  const [path, setPath] = useState<Path | null>(defaultPath ?? null);
  const [user, setUser] = useState(defaultCheck ? 'properwise-demo' : '');
  const [key, setKey] = useState(defaultCheck ? 'x'.repeat(32) : '');
  const [check, setCheck] = useState<Check>(defaultCheck === 'ok' ? { state: 'ok' } : defaultCheck === 'auth' ? { state: 'fail', text: fail('auth') } : { state: 'idle' });
  const [health, setHealth] = useState(false);
  const year = Number(athensToday().slice(0, 4));
  const [fromYear, setFromYear] = useState(year - 1);
  /** Μετά την πρώτη άντληση με `quick`: τα πρώτα παραστατικά (κενό = τίποτα ακόμη). */
  const [firstDocs, setFirstDocs] = useState<mydata.PendingDoc[] | null>(null);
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
  const creds = (): mydata.Creds => ({ aadeUserId: user.trim(), key: key.trim() });
  const credsOk = USER_OK.test(user.trim()) && KEY_OK.test(key.trim());
  const isSelf = consent?.self === true;
  const viaAccountant = !!consent && !isSelf;
  // Ο δρόμος που φαίνεται: ό,τι ισχύει, αλλιώς ό,τι διάλεξε ο χρήστης (αρχή: «Μόνος μου»).
  const shown: Path = path ?? (viaAccountant ? 'accountant' : 'self');
  const close = () => { setOpen(false); setPath(null); setCheck({ state: 'idle' }); setHealth(false); tell(''); };
  // Νέο όνομα ή κλειδί: ο έλεγχος ξαναγίνεται.
  const edit = (set: (v: string) => void) => (v: string) => { set(v); tell(''); if (check.state !== 'busy') setCheck({ state: 'idle' }); };

  // ── «Μόνος μου» ───────────────────────────────────────────────────────────
  /** Ενα αίτημα στην ΑΑΔΕ με τα πεδία. Τίποτα δεν φυλάγεται, καμία άδεια. */
  const test = async (): Promise<boolean> => {
    if (!credsOk) { setCheck({ state: 'fail', text: !USER_OK.test(user.trim()) ? fail('bad_user') : fail('bad_key_shape') }); return false; }
    setCheck({ state: 'busy' }); tell('');
    const r = await mydata.selfTest(supabase, creds());
    if (r.ok) { setCheck({ state: 'ok' }); return true; }
    setCheck({ state: 'fail', text: fail(r.reason, r.retryAt) });
    return false;
  };

  const fetchNow = async (withCreds: mydata.Creds | null) => {
    setBusy('fetch'); tell('');
    let added = 0;
    let r = await mydata.selfFetch(supabase, withCreds);
    for (let round = 1; r.ok && r.partial && round < MAX_ROUNDS; round++) {
      added += Number(r.added ?? 0);
      r = await mydata.selfFetch(supabase, null);
    }
    added += Number(r.added ?? 0);
    setBusy(null);
    await load();
    if (!r.ok) { tell(fail(r.reason, r.retryAt), true); return; }
    setKey(''); setCheck({ state: 'idle' });
    // Η άδεια κρατά την κατάσταση (π.χ. η ΑΑΔΕ αρνείται το ΑΦΜ)· εδώ μόνο ό,τι δεν λέει εκείνη.
    if (r.failed) { if (r.error === 'rate') tell(fail('rate', r.retryAt), true); return; }
    tell(added ? `Ήρθαν ${plural(added, 'νέο παραστατικό', 'νέα παραστατικά')}.${quick ? '' : ' Τα βλέπεις από κάτω.'}` : quick ? '' : 'Τίποτα νέο. Ό,τι εκδοθεί με το ΑΦΜ σου έρχεται με την επόμενη «Άντληση από myDATA».');
    if (added) notify(`Από το myDATA: ${plural(added, 'νέο', 'νέα')}`);
    if (quick) {
      const [p, a] = await Promise.all([mydata.pendingDocs(supabase, userId, 3), mydata.autoDocs(supabase, userId)]);
      setFirstDocs([...a.rows, ...p.rows].filter((d, i, all) => all.findIndex(x => x.id === d.id) === i).slice(0, 3));
    }
    onFetched?.();
  };

  const connect = async () => {
    if (!health) return;
    // Ο ΕΛΕΓΧΟΣ ΠΡΩΤΑ: λάθος κλειδί σταματά εδώ, πριν από κάθε άδεια.
    if (check.state !== 'ok' && !await test()) return;
    const c = creds();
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
    await fetchNow(c);
  };

  /** Συνδεδεμένος χωρίς φυλαγμένο κλειδί: έλεγχος και άντληση με ένα πάτημα. */
  const refetch = async () => { if (await test()) await fetchNow(creds()); };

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
    setKey(''); setOpen(false); setPath(null); setCheck({ state: 'idle' });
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
      tell(share ? 'Ο σύνδεσμος στάλθηκε. Μόλις τον ανοίξει ο λογιστής σου, εδώ πατάς «Επιτρέπω».' : 'Ο σύνδεσμος αντιγράφηκε. Μόλις τον ανοίξει ο λογιστής σου, εδώ πατάς «Επιτρέπω».');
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
  const status = !consent ? 'Τα παραστατικά εξόδων σου από την ΑΑΔΕ. Χωρίς κωδικούς TAXISnet.'
    : viaAccountant ? (refused ? 'Η ΑΑΔΕ δεν δίνει στον λογιστή σου παραστατικά για το ΑΦΜ σου. Ζήτησέ του να ελέγξει την εξουσιοδότηση στο myAADE.' : clientSyncedLine(consent.lastSyncAt))
    : refused ? 'Η ΑΑΔΕ δεν δίνει παραστατικά για το ΑΦΜ σου με δικό σου κλειδί. Συμβαίνει συνήθως σε ΑΦΜ χωρίς επιχείρηση. Η σύνδεση «Μέσω του λογιστή μου» λύνει το θέμα.'
    : consent.status === 'error' ? 'Η τελευταία άντληση δεν ολοκληρώθηκε. Πάτα ξανά «Άντληση από myDATA».'
    : consent.lastSyncAt ? `Συνδεδεμένο · τελευταία άντληση ${athensStamp(consent.lastSyncAt).slice(0, 10)}`
    : 'Συνδεδεμένο. Πάτα «Άντληση από myDATA» για την πρώτη άντληση.';
  const live = isSelf && stored && !refused;

  const fields = (submit: () => void) => (
    <form onSubmit={e => { e.preventDefault(); submit(); }} autoComplete="on" className="form-row form-row-2" style={{ gap: T.sp.sm, alignItems: 'start' }}>
      <TextInput label="Όνομα χρήστη ΑΑΔΕ" name="username" autoComplete="username" value={user} onChange={edit(setUser)} />
      <TextInput label="Κωδικός API (κλειδί εισόδου)" name="password" autoComplete="current-password" type="password" mono value={key} onChange={edit(setKey)} />
      <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
    </form>
  );

  const period = (
    <div role="group" aria-label="Από πότε" style={{ display: 'grid', gap: 6 }}>
      <span style={{ ...TT.caption }}>Από πότε</span>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <ChipToggle on={fromYear === year - 1} onClick={() => setFromYear(year - 1)}>01/01/{year - 1}</ChipToggle>
        <ChipToggle on={fromYear === year} onClick={() => setFromYear(year)}>01/01/{year}</ChipToggle>
      </div>
    </div>
  );

  // Η επιλογή δρόμου: πριν από κάθε σύνδεση, ή όταν η ΑΑΔΕ αρνείται το ΑΦΜ.
  const choosing = open && (!consent || (isSelf && refused));
  const working = busy !== null || check.state === 'busy';

  return (
    <section aria-label="Σύνδεση myDATA" style={{ marginBottom: T.sp.lg, padding: '14px 16px', borderRadius: T.radius.card, border: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)', display: 'grid', gap: T.sp.md, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: T.sp.md, flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, ...TT.bodySm, color: 'var(--text-primary)', fontWeight: 700 }}>
          {live && <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: T.radius.pill, background: 'var(--positive)' }} />}
          myDATA
        </span>
        <span role="status" aria-live="polite" style={{ ...TT.caption, flex: 1, minWidth: 160, color: refused ? 'var(--warning-on-container)' : undefined }}>
          {busy === 'fetch' ? <><Busy />Άντληση από την ΑΑΔΕ…</> : status}
        </span>
        {!consent && !open && <Btn variant="primary" onClick={() => setOpen(true)}>Σύνδεση</Btn>}
        {live && !(quick && firstDocs) && (
          <Btn variant="primary" onClick={() => void fetchNow(null)} disabled={busy !== null}>{busy === 'fetch' ? 'Άντληση…' : 'Άντληση από myDATA'}</Btn>
        )}
        {isSelf && refused && !open && <Btn variant="secondary" onClick={() => { setOpen(true); setPath('accountant'); }}>Μέσω του λογιστή μου</Btn>}
      </div>

      {/* «Μόνος μου», σε ΕΝΑ βήμα: κλειδί, τι κρατάμε, τικ υγείας, «Σύνδεση». */}
      {choosing && shown === 'self' && !isSelf && (
        <>
          <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-primary)', lineHeight: 1.55 }}>
            Τα παραστατικά εξόδων σου έρχονται μόνα τους από την ΑΑΔΕ. Όσα αναγνωρίζουμε μπαίνουν κατευθείαν στο ακίνητό τους.
          </p>
          <p style={MUTED}>Χρειάζεσαι όνομα χρήστη και κλειδί από την ΑΑΔΕ. Τα βγάζεις μία φορά. {MYDATA_NO_TAXIS}</p>
          <div style={row}>
            <Btn variant="secondary" href={MYDATA_REGISTER_URL} newTab>Βγάλε κλειδί στην ΑΑΔΕ</Btn>
          </div>
          <KeyHowTo />
          {fields(() => void connect())}
          <CheckLine check={check} />
          <p style={MUTED}>{MYDATA_SELF_TITLE}</p>
          <Points items={MYDATA_SELF_POINTS} />
          <Health text={MYDATA_SELF_HEALTH} on={health} set={setHealth} />
          <div className="act-row" style={row}>
            <Btn variant="primary" onClick={() => void connect()} disabled={working || !credsOk || !health}>
              {check.state === 'busy' ? 'Έλεγχος…' : busy ? 'Σύνδεση…' : 'Σύνδεση'}
            </Btn>
            {!quick && <Btn variant="ghost" onClick={close} disabled={working}>Άκυρο</Btn>}
          </div>
          {/* Ο ΔΕΥΤΕΡΟΣ ΔΡΟΜΟΣ, ΗΣΥΧΑ. Ηταν ράγα δύο κουμπιών πάνω από όλα. */}
          <p style={MUTED}>
            Το κάνει ο λογιστής σου;{' '}
            <LinkBtn className="po-tap-inline" onClick={() => { setPath('accountant'); tell(''); setHealth(false); }}>Μέσω του λογιστή μου</LinkBtn>
          </p>
        </>
      )}

      {/* «Μέσω του λογιστή μου», πριν από την άδεια */}
      {choosing && shown === 'accountant' && !(isSelf && refused) && (
        <p style={MUTED}>
          <LinkBtn className="po-tap-inline" onClick={() => { setPath('self'); tell(''); setHealth(false); }}>Μόνος μου, με κλειδί ΑΑΔΕ</LinkBtn>
        </p>
      )}
      {choosing && shown === 'accountant' && (
        accountants === null ? null
        : accountants.length === 0 ? (
          <>
            <p style={MUTED}>
              Ο λογιστής σου φέρνει τα παραστατικά με το δικό του κλειδί ΑΑΔΕ. Στείλε του τον σύνδεσμο. Μόλις τον ανοίξει, εδώ πατάς «Επιτρέπω».
            </p>
            <div className="act-row" style={row}>
              <Btn variant="primary" onClick={() => void sendLink()} disabled={busy !== null}>{busy === 'link' ? 'Προετοιμασία…' : 'Κοινοποίηση συνδέσμου'}</Btn>
              <Btn variant="ghost" onClick={close} disabled={busy !== null}>Άκυρο</Btn>
            </div>
          </>
        ) : (
          <>
            <p style={MUTED}>{MYDATA_CONSENT_TITLE}</p>
            {accountants.length > 1 && (
              <div style={{ maxWidth: 360 }}>
                <CustomSelect label="Λογιστής" value={chosen} onChange={setPick} options={accountants.map(a => ({ value: a.accountantId, label: a.name }))} />
              </div>
            )}
            {period}
            <Points items={MYDATA_CONSENT_POINTS} />
            <Health text={MYDATA_HEALTH_CONSENT} on={health} set={setHealth} />
            <div className="act-row" style={row}>
              <Btn variant="primary" onClick={() => void allow()} disabled={busy !== null || !health || !chosen}>{busy === 'grant' ? 'Επιτρέπω…' : 'Επιτρέπω'}</Btn>
              <Btn variant="ghost" onClick={close} disabled={busy !== null}>Άκυρο</Btn>
            </div>
          </>
        )
      )}

      {/* Συνδεδεμένος μόνος του, χωρίς φυλαγμένο κλειδί (π.χ. η ΑΑΔΕ το απέρριψε) */}
      {isSelf && !stored && !refused && (
        <>
          <p style={MUTED}>Επικόλλησε ξανά όνομα χρήστη και κλειδί από τη λίστα «Χρήστες» της ΑΑΔΕ. {MYDATA_NO_TAXIS}</p>
          {fields(() => void refetch())}
          <CheckLine check={check} />
          <div className="act-row" style={row}>
            <Btn variant="primary" onClick={() => void refetch()} disabled={working || !credsOk}>{busy === 'fetch' ? 'Άντληση…' : check.state === 'busy' ? 'Έλεγχος…' : 'Έλεγχος και άντληση'}</Btn>
          </div>
        </>
      )}

      {quick && firstDocs && (
        firstDocs.length === 0 ? (
          <p style={{ ...MUTED, padding: '12px 14px', borderRadius: T.radius.inner, background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
            Τίποτα ακόμη. Ό,τι εκδοθεί με το ΑΦΜ σου έρχεται εδώ και στις Δαπάνες.
          </p>
        ) : (
          <ul aria-label="Τα πρώτα παραστατικά" style={{ listStyle: 'none', margin: 0, padding: 0, borderRadius: T.radius.inner, background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
            {firstDocs.map((d, i) => (
              <li key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, padding: '10px 14px', borderTop: i ? '1px solid var(--border-subtle)' : undefined }}>
                <span style={{ ...TT.bodySm, color: 'var(--text-primary)', minWidth: 0, overflowWrap: 'anywhere' }}>
                  {d.counterpart_name}<span style={{ color: 'var(--text-tertiary)' }}> · {grDate(d.issue_date)}</span>
                </span>
                <span style={{ ...TT.bodySm, fontWeight: 600, fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{fe(d.gross_cents / 100)}</span>
              </li>
            ))}
          </ul>
        )
      )}

      {say && <p role="status" aria-live="polite" style={{ ...TT.bodySm, margin: 0, color: warn ? 'var(--warning-on-container)' : 'var(--text-secondary)', fontWeight: warn ? 600 : 400 }}>{say}</p>}

      {isSelf && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: T.sp.sm, flexWrap: 'wrap', borderTop: '1px solid var(--border-subtle)', paddingTop: T.sp.xs }}>
          {stored ? <p style={{ ...TT.caption, margin: 0 }}>{MYDATA_KEY_LINE}</p> : <span />}
          <Btn variant="ghost" onClick={() => void disconnect()} disabled={busy !== null}>{busy === 'off' ? 'Αποσύνδεση…' : 'Αποσύνδεση'}</Btn>
        </div>
      )}
      {viaAccountant && (
        <div className="act-row" style={{ ...row, justifyContent: 'flex-end', borderTop: '1px solid var(--border-subtle)', paddingTop: T.sp.xs }}>
          <Btn variant="ghost" onClick={() => void revokeAccountant()} disabled={busy !== null}>{busy === 'off' ? 'Ανάκληση…' : 'Ανάκληση'}</Btn>
        </div>
      )}
    </section>
  );
}

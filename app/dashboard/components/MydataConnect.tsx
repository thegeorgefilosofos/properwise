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
//
// ΚΑΘΕ ΜΕΡΑ ΚΑΙ ΜΕ ΚΟΥΜΠΙ (απόφαση ιδιοκτήτη 11/12/2026): η άντληση γίνεται και
// αυτόματα μία φορά την ημέρα (20261211100100). Το κουμπί «Άντληση» μένει, ίδιος
// κινητήρας, ένα πάτημα. Αδεια με παλιότερο κείμενο: «Ενεργοποίηση» με νέα
// αποδοχή. Κάθε κατάσταση σε μία πρόταση και μία λεπτομέρεια, ουδέτερη φωνή
// (lib/mydata/stateCopy.ts), με ένα σήμα ανά τόνο (StateRow).
// ═══════════════════════════════════════════════════════════════════════════
import { Dots } from '@/components/DotRow';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, ChipToggle, LinkBtn, formGrid } from '@/components/Theme';
import { TextInput, CustomSelect } from './UIComponents';
import { confirmDialog } from '@/components/confirmBus';
import { notify, notifyError } from '@/components/Toast';
import { athensToday } from '@/lib/core/time';
import { MFA_REQUIRED } from '@/lib/auth/mfa';
import * as mydata from '@/lib/data/mydata';
import * as accountantLink from '@/lib/data/accountantLink';
import { myAccountants } from '@/lib/data/accountant';
import { clientSyncedLine, manualWaitMinutes } from '@/lib/mydata/status';
import { stateFor, resultLine, selfStateLine, CHECKING, FETCHING, ACCEPTED, NOT_CONNECTED, AUTO_OFF, type StateLine, type StateTone } from '@/lib/mydata/stateCopy';
import MydataGuide from './MydataGuide';
import { fe, grDate } from '@/lib/core/format';
import { bindRefs } from '@/lib/core/hyphenate';
import { MYDATA_PRIVACY_HREF, MYDATA_CONSENT_TITLE, MYDATA_CONSENT_POINTS, MYDATA_HEALTH_CONSENT } from '@/lib/mydata/consentText';
import { MYDATA_SELF_TITLE, MYDATA_SELF_POINTS, MYDATA_SELF_HEALTH, MYDATA_KEY_LINE, MYDATA_SELF_AUTO_POINT, AADE_REMOVE_STEP, MYDATA_SUBSCRIPTION_URL, MYDATA_NO_TAXIS } from '@/lib/mydata/selfText';
import { GUIDE_LINK } from '@/lib/mydata/guide';
import { GRANT_FAIL } from './MydataConsent';

type Path = 'self' | 'accountant';
/** Ο έλεγχος σύνδεσης: πριν, εν εξελίξει, ή η απάντηση της ΑΑΔΕ. */
type Check = { state: 'idle' } | { state: 'busy' } | { state: 'ok' } | { state: 'fail'; line: StateLine };

const USER_OK = /^\S{1,100}$/;
const KEY_OK = /^[A-Za-z0-9]{16,200}$/;
/** Το μήκος του κλειδιού που εκδίδει η ΑΑΔΕ: χωρά ολόκληρο στο πεδίο από τα 320. */
const KEY_CHARS = 32;
/** Πόσες φορές ξαναπατά μόνη της όσο η λήψη απαντά «έμειναν σελίδες». */
const MAX_ROUNDS = 6;

/** Οι απαντήσεις της βάσης στη «Σύνδεση», σε ουδέτερη φωνή. */
const CONNECT_FAIL: Record<string, string> = {
  ...GRANT_FAIL,
  no_afm: 'Χρειάζεται πρώτα ΑΦΜ στα «Στοιχεία τιμολόγησης».',
  bad_period: 'Χρειάζεται ξανά επιλογή περιόδου.',
  afm_taken: 'Αυτό το ΑΦΜ είναι ήδη συνδεδεμένο με το myDATA από άλλον λογαριασμό.',
  health_unchecked: 'Χρειάζεται πρώτα το τικ στο πλαίσιο.',
  text_outdated: 'Οι όροι άλλαξαν· χρειάζεται ανανέωση της σελίδας.',
  plan_required: 'Η Σύνδεση myDATA χρειάζεται μεγαλύτερο πακέτο.',
  mfa_required: 'Χρειάζεται πρώτα το δεύτερο βήμα σύνδεσης.',
};

/** Η μία γραμμή του «Μόνος μου» πάνω από τα πεδία. */
const SELF_LEAD = 'Χρειάζονται όνομα χρήστη και κλειδί ΑΑΔΕ, μία φορά.';

const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n.toLocaleString('el-GR')} ${many}`);
const LINK = { ...TT.bodySm, display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--text-primary)', textDecorationLine: 'underline', textUnderlineOffset: 2, fontWeight: 600 } as const;
const MUTED = { ...TT.bodySm, margin: 0, color: 'var(--text-secondary)', maxWidth: 'min(60ch, calc(100% - 24px))' } as const;
const row = { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } as const;

/** Το σήμα κάθε τόνου: ίδιο σχήμα, ίδιο μέγεθος, χρώμα μόνο από τα tokens. */
const TONE: Record<StateTone, { bg: string; fg: string; border: string; glyph: 'check' | 'alert' | 'clock' | 'dash' | 'spin' }> = {
  ok: { bg: 'var(--positive)', fg: 'var(--on-tone)', border: 'var(--positive)', glyph: 'check' },
  warn: { bg: 'var(--warning)', fg: 'var(--on-tone)', border: 'var(--warning)', glyph: 'alert' },
  wait: { bg: 'var(--bg-surface)', fg: 'var(--text-secondary)', border: 'var(--border-subtle)', glyph: 'clock' },
  off: { bg: 'var(--bg-surface)', fg: 'var(--text-tertiary)', border: 'var(--border-subtle)', glyph: 'dash' },
  busy: { bg: 'transparent', fg: 'var(--text-secondary)', border: 'transparent', glyph: 'spin' },
};

function StateMark({ tone }: { tone: StateTone }) {
  const t = TONE[tone];
  if (t.glyph === 'spin') return <span aria-hidden="true" style={{ width: 20, height: 20, flexShrink: 0, display: 'inline-grid', placeItems: 'center' }}><Busy /></span>;
  const path = t.glyph === 'check' ? 'M3.5 8.2l2.8 2.8 6-6.2' : t.glyph === 'alert' ? 'M8 4v5M8 11.6v.4' : t.glyph === 'clock' ? 'M8 4.6V8l2.2 1.6' : 'M4.8 8h6.4';
  return (
    <span aria-hidden="true" style={{ width: 20, height: 20, flexShrink: 0, borderRadius: T.radius.pill, display: 'inline-grid', placeItems: 'center', background: t.bg, border: `1px solid ${t.border}`, color: t.fg }}>
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        {t.glyph === 'clock' && <circle cx="8" cy="8" r="5.6" strokeWidth="1.5" />}
        <path d={path} />
      </svg>
    </span>
  );
}

/** Μία κατάσταση: σήμα, μία πρόταση και, αν υπάρχει, μία λεπτομέρεια. */
function StateRow({ line, boxed = false }: { line: StateLine; boxed?: boolean }) {
  const box = boxed ? {
    padding: '10px 12px', borderRadius: T.radius.inner,
    background: line.tone === 'ok' ? 'var(--positive-soft)' : line.tone === 'warn' ? 'var(--warning-soft)' : 'var(--bg-surface)',
    border: `1px solid ${line.tone === 'ok' ? 'var(--positive-border)' : line.tone === 'warn' ? 'var(--warning-border)' : 'var(--border-subtle)'}`,
  } : {};
  return (
    <div role="status" aria-live="polite" style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minWidth: 0, ...box }}>
      <StateMark tone={line.tone} />
      <span style={{ display: 'grid', gap: 2, minWidth: 0, paddingTop: 2 }}>
        <span style={{ ...TT.bodySm, lineHeight: 1.45, color: 'var(--text-primary)', fontWeight: 600, overflowWrap: 'anywhere', justifySelf: 'start' }}>{line.text}</span>
        {line.detail && <span style={{ ...TT.caption, lineHeight: 1.45, color: 'var(--text-secondary)', overflowWrap: 'anywhere', justifySelf: 'start' }}>{line.detail}</span>}
      </span>
    </div>
  );
}

function Busy() {
  return <span aria-hidden="true" style={{ display: 'inline-block', width: 12, height: 12, marginRight: 8, verticalAlign: '-1px', borderRadius: T.radius.pill, border: '2px solid var(--border-subtle)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite' }} />;
}

/** Η απάντηση του ελέγχου, ακριβώς κάτω από τα πεδία. */
function CheckLine({ check }: { check: Check }) {
  if (check.state === 'idle') return null;
  return <StateRow boxed line={check.state === 'busy' ? CHECKING : check.state === 'ok' ? ACCEPTED : check.line} />;
}

/**
 * Οι προτάσεις του κειμένου, ΠΑΝΤΑ ορατές πριν από το «Συναινώ» και ακριβώς
 * πάνω από το τικ (αξιολόγηση 11/12/2026: στα 390 ήταν τοίχος κειμένου μακριά
 * από τα πεδία). Μικρά γράμματα σε ήσυχο πλαίσιο, χωρίς άνοιγμα και κλείσιμο:
 * ό,τι συναινεί κανείς φαίνεται, δεν κρύβεται πίσω από πάτημα.
 */
function Terms({ title, items }: { title?: string; items: readonly string[] }) {
  return (
    <section aria-label="Τι κρατάμε και τι όχι" style={{ display: 'grid', gap: 6, padding: '10px 12px 2px', borderRadius: T.radius.inner, border: '1px solid var(--border-subtle)', background: 'var(--bg-surface)', minWidth: 0 }}>
      <span style={{ ...TT.caption, color: 'var(--text-secondary)', fontWeight: 600 }}>Τι κρατάμε και τι όχι</span>
      {/* 24 στα δεξιά: τίποτα κάτω από το κουμπί της Νόας στο τηλέφωνο (όπως το MUTED). */}
      {title && <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-primary)', fontWeight: 600, lineHeight: 1.45, maxWidth: 'min(72ch, calc(100% - 24px))' }}>{title}</p>}
      <ul style={{ ...TT.caption, margin: 0, paddingLeft: 16, display: 'grid', gap: 4, lineHeight: 1.5, color: 'var(--text-secondary)', maxWidth: 'min(72ch, calc(100% - 24px))' }}>
        {/* Το κείμενο της άδειας μένει όπως υπογράφηκε (MYDATA_SELF_HASH)· στην οθόνη
            μόνο ο αριθμός δένεται με τη μονάδα του (οι ημέρες διατήρησης). */}
        {items.map(t => <li key={t}>{bindRefs(t)}</li>)}
      </ul>
      <a href={MYDATA_PRIVACY_HREF} target="_blank" rel="noreferrer" style={{ ...LINK, ...TT.caption, color: 'var(--text-primary)', fontWeight: 600, width: 'fit-content' }}>Πολιτική απορρήτου</a>
    </section>
  );
}

function Health({ text, on, set }: { text: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', minHeight: 44, maxWidth: '68ch' }}>
      <input type="checkbox" checked={on} onChange={e => set(e.target.checked)}
        style={{ width: 18, height: 18, marginTop: 2, accentColor: 'var(--accent)', flexShrink: 0 }} />
      <span style={{ ...TT.bodySm, lineHeight: 1.6, color: 'var(--text-primary)' }}>{text}</span>
    </label>
  );
}

export default function MydataConnect({ userId, onFetched, defaultOpen = false, defaultPath, defaultCheck, defaultRetryAt, quick = false }: {
  userId: string; onFetched?: () => void; defaultOpen?: boolean; defaultPath?: Path;
  /** Πρώτη είσοδος: ανοιχτό από την αρχή και, μετά την άντληση, τα πρώτα παραστατικά. */
  quick?: boolean;
  /** Για τον πάγκο: τα πεδία γεμάτα πριν από τον έλεγχο (`filled`) ή ο έλεγχος ήδη απαντημένος. */
  defaultCheck?: 'filled' | 'ok' | 'auth' | 'rate';
  /** Για τον πάγκο: η ώρα του Retry-After στο `rate`. */
  defaultRetryAt?: string;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [consent, setConsent] = useState<mydata.MyConsent | null | undefined>(undefined);
  const [stored, setStored] = useState(false);
  const [accountants, setAccountants] = useState<{ accountantId: string; name: string }[] | null>(null);
  const [open, setOpen] = useState(defaultOpen || quick);
  const [path, setPath] = useState<Path | null>(defaultPath ?? null);
  const [user, setUser] = useState(defaultCheck ? 'properwise-demo' : '');
  const [key, setKey] = useState(defaultCheck ? 'x'.repeat(KEY_CHARS) : '');
  /**
   * Το κλειδί ως πεδίο ή ως σύνοψη. Μετά τον έλεγχο φαίνεται ΜΟΝΟ «•••• · Ν
   * χαρακτήρες», χωρίς κανέναν χαρακτήρα του κλειδιού: ένα κλειδί 32 χαρακτήρων
   * δεν χωρά ποτέ ολόκληρο σε πεδίο τηλεφώνου (320–390) και δεν χρειάζεται να
   * ξαναδιαβαστεί. «Αλλαγή» ανοίγει ξανά το πεδίο.
   */
  const [keyEdit, setKeyEdit] = useState(!defaultCheck || defaultCheck === 'filled');
  const [check, setCheck] = useState<Check>(defaultCheck === 'ok' ? { state: 'ok' } : defaultCheck === 'auth' ? { state: 'fail', line: stateFor('auth') }
    : defaultCheck === 'rate' ? { state: 'fail', line: stateFor('rate', { retryAt: defaultRetryAt }) } : { state: 'idle' });
  const [health, setHealth] = useState(false);
  const year = Number(athensToday().slice(0, 4));
  const [fromYear, setFromYear] = useState(year - 1);
  /** Μετά την πρώτη άντληση με `quick`: τα πρώτα παραστατικά (κενό = τίποτα ακόμη). */
  const [firstDocs, setFirstDocs] = useState<mydata.PendingDoc[] | null>(null);
  const [pick, setPick] = useState('');
  const [busy, setBusy] = useState<'connect' | 'fetch' | 'off' | 'link' | 'grant' | 'auto' | null>(null);
  /** Η απάντηση της τελευταίας ενέργειας, σε μία πρόταση και μία λεπτομέρεια. */
  const [say, setSay] = useState<StateLine | null>(null);
  const [autoOpen, setAutoOpen] = useState(false);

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

  const tell = (line: StateLine | string | null, bad = false) => setSay(line === null || line === '' ? null : typeof line === 'string' ? { tone: bad ? 'warn' : 'ok', text: line } : line);
  const creds = (): mydata.Creds => ({ aadeUserId: user.trim(), key: key.trim() });
  const credsOk = USER_OK.test(user.trim()) && KEY_OK.test(key.trim());
  const isSelf = consent?.self === true;
  const viaAccountant = !!consent && !isSelf;
  // Ο δρόμος που φαίνεται: ό,τι ισχύει, αλλιώς ό,τι διάλεξε ο χρήστης (αρχή: «Μόνος μου»).
  const shown: Path = path ?? (viaAccountant ? 'accountant' : 'self');
  const close = () => { setOpen(false); setPath(null); setCheck({ state: 'idle' }); setHealth(false); tell(null); };
  // Νέο όνομα ή κλειδί: ο έλεγχος ξαναγίνεται.
  const edit = (set: (v: string) => void) => (v: string) => { set(v); tell(null); if (check.state !== 'busy') setCheck({ state: 'idle' }); };

  // ── «Μόνος μου» ───────────────────────────────────────────────────────────
  /** Ενα αίτημα στην ΑΑΔΕ με τα πεδία. Τίποτα δεν φυλάγεται, καμία άδεια. */
  const test = async (): Promise<boolean> => {
    if (!credsOk) { setCheck({ state: 'fail', line: stateFor(!USER_OK.test(user.trim()) ? 'bad_user' : 'bad_key_shape') }); return false; }
    setCheck({ state: 'busy' }); tell(null); setKeyEdit(false);
    const r = await mydata.selfTest(supabase, creds());
    if (r.ok) { setCheck({ state: 'ok' }); return true; }
    setCheck({ state: 'fail', line: stateFor(r.reason, { retryAt: r.retryAt }) });
    return false;
  };

  const fetchNow = async (withCreds: mydata.Creds | null) => {
    setBusy('fetch'); tell(null);
    let added = 0;
    let r = await mydata.selfFetch(supabase, withCreds);
    for (let round = 1; r.ok && r.partial && round < MAX_ROUNDS; round++) {
      added += Number(r.added ?? 0);
      r = await mydata.selfFetch(supabase, null);
    }
    added += Number(r.added ?? 0);
    setBusy(null);
    await load();
    if (!r.ok) { tell(stateFor(r.reason, { retryAt: r.retryAt, waitMin: manualWaitMinutes(consent?.lastManualAt ?? null) })); return; }
    setKey(''); setCheck({ state: 'idle' });
    // Η άδεια κρατά την κατάσταση (π.χ. η ΑΑΔΕ αρνείται το ΑΦΜ)· εδώ μόνο ό,τι δεν λέει εκείνη.
    if (r.failed) { if (r.error === 'rate') tell(stateFor('rate', { retryAt: r.retryAt })); return; }
    tell(quick && !added ? null : resultLine(added));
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
    setBusy('connect'); tell(null);
    let r = await mydata.selfConnect(supabase, fromYear, { health });
    if (!r.error && !r.ok && r.reason === 'switch_confirm') {
      setBusy(null);
      if (!await confirmDialog({
        title: 'Άντληση με ατομικό κλειδί;',
        message: 'Η άντληση από τον λογιστή σταματά. '
          + (r.pending ? `Διαγράφονται ${plural(r.pending, 'παραστατικό', 'παραστατικά')} που δεν καταχωρήθηκαν. ` : '')
          + 'Οι δαπάνες μένουν.',
        confirmLabel: 'Αλλαγή', tone: 'negative',
      })) return;
      setBusy('connect');
      r = await mydata.selfConnect(supabase, fromYear, { health, switchConfirmed: true });
    }
    setBusy(null);
    if (!r.ok) { tell(CONNECT_FAIL[r.reason ?? ''] ?? 'Η σύνδεση δεν ολοκληρώθηκε.', true); return; }
    setHealth(false); setPath(null);
    await fetchNow(c);
  };

  /** Αδεια με παλιότερο κείμενο: νέα αποδοχή, για να ισχύσει και η καθημερινή αυτόματη άντληση. */
  const enableAuto = async () => {
    if (!health) return;
    setBusy('auto'); tell(null);
    const r = await mydata.selfConnect(supabase, Number((consent?.windowFrom ?? `${fromYear}`).slice(0, 4)), { health });
    setBusy(null);
    if (!r.ok) { tell(CONNECT_FAIL[r.reason ?? ''] ?? 'Η ενεργοποίηση δεν ολοκληρώθηκε.', true); return; }
    setHealth(false); setAutoOpen(false);
    tell({ tone: 'ok', text: 'Η αυτόματη άντληση ενεργοποιήθηκε.', detail: MYDATA_SELF_AUTO_POINT });
    await load();
  };

  /** Συνδεδεμένος χωρίς φυλαγμένο κλειδί: έλεγχος και άντληση με ένα πάτημα. */
  const refetch = async () => { if (await test()) await fetchNow(creds()); };

  const disconnect = async () => {
    if (!await confirmDialog({
      title: 'Αποσύνδεση από το myDATA;',
      message: `Η αυτόματη άντληση σταματά αμέσως. Διαγράφονται το κλειδί και όσα δεν καταχωρήθηκαν· οι δαπάνες μένουν. ${AADE_REMOVE_STEP}`,
      confirmLabel: 'Αποσύνδεση', tone: 'negative',
    })) return;
    setBusy('off');
    const r = await mydata.selfDisconnect(supabase);
    setBusy(null);
    if (!r.ok) { notifyError('Η αποσύνδεση δεν έγινε'); return; }
    setKey(''); setOpen(false); setPath(null); setCheck({ state: 'idle' });
    tell({ tone: 'off', text: 'Η σύνδεση με το myDATA έκλεισε.', detail: r.deleted ? `Διαγράφηκαν το κλειδί και ${plural(r.deleted, 'παραστατικό', 'παραστατικά')} χωρίς καταχώρηση.` : 'Το κλειδί διαγράφηκε.' });
    onFetched?.();
    await load();
  };

  // ── «Μέσω του λογιστή μου» ─────────────────────────────────────────────────
  const sendLink = async () => {
    setBusy('link'); tell(null);
    const link = await accountantLink.issue(supabase, userId);
    setBusy(null);
    if (link === MFA_REQUIRED) { tell(accountantLink.MFA_LINK_SAY, true); return; }
    if (!link) { tell({ tone: 'warn', text: 'Ο σύνδεσμος δεν δημιουργήθηκε.', detail: 'Νέα προσπάθεια σε λίγο.' }); return; }
    const share = typeof navigator !== 'undefined' ? navigator.share?.bind(navigator) : undefined;
    try {
      if (share) await share({ title: 'PROPERWISE', text: 'Ο σύνδεσμος για τα παραστατικά από το myDATA', url: link.url });
      else await navigator.clipboard.writeText(link.url);
      tell({ tone: 'ok', text: share ? 'Ο σύνδεσμος στάλθηκε.' : 'Ο σύνδεσμος αντιγράφηκε.', detail: 'Μόλις τον ανοίξει ο λογιστής, η άδεια δίνεται εδώ με «Επιτρέπω».' });
    } catch {
      tell({ tone: 'warn', text: 'Ο σύνδεσμος δεν αντιγράφηκε.', detail: 'Ο φυλλομετρητής δεν έδωσε πρόσβαση στο πρόχειρο.' });
    }
  };

  const chosen = accountants?.some(a => a.accountantId === pick) ? pick : accountants?.[0]?.accountantId ?? '';
  const allow = async () => {
    if (!health || !chosen) return;
    setBusy('grant'); tell(null);
    let r = await mydata.grant(supabase, chosen, fromYear, { health });
    if (!r.error && !r.ok && r.reason === 'switch_confirm') {
      setBusy(null);
      if (!await confirmDialog({
        title: 'Άντληση μέσω λογιστή;',
        message: (isSelf ? 'Το ατομικό κλειδί διαγράφεται και η αυτόματη άντληση σταματά. ' : 'Η άντληση από τον τωρινό λογιστή σταματά. ')
          + (r.pending ? `Διαγράφονται ${plural(r.pending, 'παραστατικό', 'παραστατικά')} που δεν καταχωρήθηκαν. ` : '')
          + 'Οι δαπάνες μένουν.',
        confirmLabel: 'Αλλαγή', tone: 'negative',
      })) return;
      setBusy('grant');
      if (isSelf) await mydata.keyForget(supabase);
      r = await mydata.grant(supabase, chosen, fromYear, { health, switchConfirmed: true });
    }
    setBusy(null);
    if (r.error || !r.ok) { tell(CONNECT_FAIL[r.reason ?? ''] ?? 'Η άδεια δεν δόθηκε.', true); return; }
    setHealth(false); setPath(null);
    tell({ tone: 'ok', text: 'Η άδεια δόθηκε.', detail: 'Ο λογιστής αντλεί από τον χώρο του και τα παραστατικά εμφανίζονται εδώ.' });
    await load();
  };

  const revokeAccountant = async () => {
    if (!consent || isSelf) return;
    if (!await confirmDialog({
      title: 'Ανάκληση άδειας myDATA;',
      message: 'Η άντληση από τον λογιστή σταματά. Όσα ήρθαν χωρίς καταχώρηση διαγράφονται· οι δαπάνες μένουν.',
      confirmLabel: 'Ανάκληση', tone: 'negative',
    })) return;
    setBusy('off');
    const r = await mydata.revoke(supabase, consent.accountantId);
    setBusy(null);
    if (!r.ok) { notifyError('Η άδεια δεν ανακλήθηκε'); return; }
    tell({ tone: 'off', text: 'Η άδεια ανακλήθηκε.' });
    await load();
  };

  // ── Η μία γραμμή κατάστασης ────────────────────────────────────────────────
  const refused = consent?.status === 'forbidden';
  const status: StateLine = !consent ? NOT_CONNECTED
    : viaAccountant ? (refused
      ? { tone: 'warn', text: 'Η ΑΑΔΕ δεν δίνει στον λογιστή παραστατικά για αυτό το ΑΦΜ.', detail: 'Ο λογιστής ελέγχει την εξουσιοδότηση στο myAADE.' }
      : { tone: consent.lastSyncAt ? 'ok' : 'off', text: clientSyncedLine(consent.lastSyncAt) })
    : selfStateLine(consent, stored);
  const live = isSelf && stored && !refused;
  const autoOff = live && consent?.auto !== true;

  const fields = (submit: () => void) => (
    // ΔΥΟ ΣΤΗΛΕΣ ΜΟΝΟ ΟΤΑΝ ΚΑΘΕ ΜΙΑ ΕΧΕΙ 320. Στα 701–768 η στήλη έπεφτε στα ~300
    // και το κλειδί των 32 χαρακτήρων κοβόταν (αξιολόγηση 11/12/2026).
    <form onSubmit={e => { e.preventDefault(); submit(); }} autoComplete="on" style={{ ...formGrid(320, 400), gap: T.sp.sm, alignItems: 'start' }}>
      <TextInput label="Όνομα χρήστη ΑΑΔΕ" name="username" autoComplete="username" value={user} onChange={edit(setUser)} />
      {/* Το πεδίο μένει στη φόρμα και όταν φαίνεται η σύνοψη, για τον διαχειριστή κωδικών. */}
      <div style={{ display: keyEdit || !KEY_OK.test(key.trim()) ? 'block' : 'none', minWidth: 0 }}>
        <TextInput label="Κλειδί ΑΑΔΕ" name="password" autoComplete="current-password" type="password" mono fitChars={KEY_CHARS} value={key} onChange={edit(setKey)} />
      </div>
      {!keyEdit && KEY_OK.test(key.trim()) && (
        <div role="group" aria-label="Κλειδί ΑΑΔΕ" style={{ display: 'grid', gap: 6, minWidth: 0 }}>
          <span style={{ ...TT.caption }}>Κλειδί ΑΑΔΕ</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44, minWidth: 0 }}>
            <span style={{ ...TT.bodySm, flex: 1, minWidth: 0, color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
              {`•••• · ${key.trim().length} χαρακτήρες`}
            </span>
            <Btn variant="ghost" onClick={() => { setKeyEdit(true); setCheck({ state: 'idle' }); }} disabled={check.state === 'busy'}>Αλλαγή</Btn>
          </div>
        </div>
      )}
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
      {/* Ο ΤΙΤΛΟΣ ΣΤΗ ΔΙΚΗ ΤΟΥ ΣΕΙΡΑ (αισθητική 95, 21/12/2026). Δίπλα στη γραμμή
          κατάστασης, στο τηλέφωνο, το «myDATA» και το εικονίδιό της διαβάζονταν
          ως «myDATA ⊖» με την εξήγηση τυλιγμένη σε στενή στήλη δίπλα τους. */}
      <div style={{ display: 'flex', alignItems: 'center', columnGap: T.sp.md, rowGap: T.sp.xs, flexWrap: 'wrap' }}>
        <span style={{ ...TT.bodySm, color: 'var(--text-primary)', fontWeight: 700, flex: '1 0 100%' }}>myDATA</span>
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <StateRow line={busy === 'fetch' ? FETCHING : status} />
        </div>
        {!consent && !open && <Btn variant="primary" onClick={() => setOpen(true)}>Σύνδεση</Btn>}
        {live && !(quick && firstDocs) && (
          <Btn variant="primary" onClick={() => void fetchNow(null)} disabled={busy !== null}>{busy === 'fetch' ? 'Άντληση…' : 'Άντληση'}</Btn>
        )}
        {isSelf && refused && !open && <Btn variant="secondary" onClick={() => { setOpen(true); setPath('accountant'); }}>Μέσω του λογιστή</Btn>}
      </div>

      {/* Αδεια με παλιότερο κείμενο: η αυτόματη άντληση θέλει νέα αποδοχή (11/12/2026). */}
      {autoOff && !autoOpen && (
        <div className="act-row" style={row}>
          <Btn variant="secondary" onClick={() => { setAutoOpen(true); setHealth(false); }} disabled={busy !== null}>Ενεργοποίηση αυτόματης άντλησης</Btn>
        </div>
      )}
      {autoOff && autoOpen && (
        <>
          <StateRow boxed line={AUTO_OFF} />
          <Terms title={MYDATA_SELF_TITLE} items={MYDATA_SELF_POINTS} />
          <Health text={MYDATA_SELF_HEALTH} on={health} set={setHealth} />
          <div style={row}>
            <Btn variant="primary" onClick={() => void enableAuto()} disabled={busy !== null || !health}>{busy === 'auto' ? 'Ενεργοποίηση…' : 'Ενεργοποίηση'}</Btn>
            <Btn variant="ghost" onClick={() => { setAutoOpen(false); setHealth(false); }} disabled={busy !== null}>Ακύρωση</Btn>
          </div>
        </>
      )}

      {/* «Μόνος μου», σε ΕΝΑ βήμα: κλειδί, τι κρατάμε, τικ υγείας, «Σύνδεση». */}
      {choosing && shown === 'self' && !isSelf && (
        <>
          {/* ΜΙΑ ΓΡΑΜΜΗ ΠΑΝΩ ΑΠΟ ΤΑ ΠΕΔΙΑ (αξιολόγηση 11/12/2026). Το «χωρίς
              TAXISnet» το λέει ήδη η γραμμή κατάστασης και η πρώτη πρόταση των όρων. */}
          <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-primary)' }}>{SELF_LEAD}</p>
          <div style={row}>
            <Btn variant="secondary" href={MYDATA_SUBSCRIPTION_URL} newTab>{GUIDE_LINK}</Btn>
          </div>
          <MydataGuide />
          {fields(() => void connect())}
          <CheckLine check={check} />
          <Terms title={MYDATA_SELF_TITLE} items={MYDATA_SELF_POINTS} />
          <Health text={MYDATA_SELF_HEALTH} on={health} set={setHealth} />
          <div style={row}>
            <Btn variant="primary" onClick={() => void connect()} disabled={working || !credsOk || !health}>
              {check.state === 'busy' ? 'Έλεγχος…' : busy ? 'Σύνδεση…' : 'Σύνδεση'}
            </Btn>
            {!quick && <Btn variant="ghost" onClick={close} disabled={working}>Ακύρωση</Btn>}
          </div>
          {/* Ο ΔΕΥΤΕΡΟΣ ΔΡΟΜΟΣ, ΗΣΥΧΑ. Ηταν ράγα δύο κουμπιών πάνω από όλα. */}
          <p style={MUTED}>
            Με λογιστή;{' '}
            <LinkBtn className="po-tap-inline" onClick={() => { setPath('accountant'); tell(''); setHealth(false); }}>Μέσω του λογιστή</LinkBtn>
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
              Ο λογιστής αντλεί τα παραστατικά με το δικό του κλειδί ΑΑΔΕ. Πρώτα ο σύνδεσμος· μόλις τον ανοίξει, η άδεια δίνεται εδώ με «Επιτρέπω».
            </p>
            <div className="act-row" style={row}>
              <Btn variant="primary" onClick={() => void sendLink()} disabled={busy !== null}>{busy === 'link' ? 'Προετοιμασία…' : 'Κοινοποίηση συνδέσμου'}</Btn>
              <Btn variant="ghost" onClick={close} disabled={busy !== null}>Ακύρωση</Btn>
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
            <Terms items={MYDATA_CONSENT_POINTS} />
            <Health text={MYDATA_HEALTH_CONSENT} on={health} set={setHealth} />
            <div className="act-row" style={row}>
              <Btn variant="primary" onClick={() => void allow()} disabled={busy !== null || !health || !chosen}>{busy === 'grant' ? 'Επιτρέπω…' : 'Επιτρέπω'}</Btn>
              <Btn variant="ghost" onClick={close} disabled={busy !== null}>Ακύρωση</Btn>
            </div>
          </>
        )
      )}

      {/* Συνδεδεμένος μόνος του, χωρίς φυλαγμένο κλειδί (π.χ. η ΑΑΔΕ το απέρριψε) */}
      {isSelf && !stored && !refused && (
        <>
          <p style={MUTED}>{MYDATA_NO_TAXIS}</p>
          {/* Το ίδιο κουμπί με τον δρόμο «Μόνος μου»: σε αυτό δείχνει το πρώτο βήμα του οδηγού. */}
          <div style={row}>
            <Btn variant="secondary" href={MYDATA_SUBSCRIPTION_URL} newTab>{GUIDE_LINK}</Btn>
          </div>
          <MydataGuide />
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
            Κανένα παραστατικό ακόμη. Ό,τι εκδοθεί με αυτό το ΑΦΜ έρχεται εδώ και στις Δαπάνες.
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

      {say && <StateRow boxed line={say} />}

      {isSelf && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: T.sp.sm, flexWrap: 'wrap', borderTop: '1px solid var(--border-subtle)', paddingTop: T.sp.xs }}>
          {stored ? <p style={{ ...TT.caption, margin: 0 }}><Dots>{MYDATA_KEY_LINE}</Dots></p> : <span />}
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

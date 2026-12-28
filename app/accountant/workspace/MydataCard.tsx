'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΣΥΝΔΕΣΗ myDATA»: ΤΑ ΠΑΡΑΣΤΑΤΙΚΑ ΤΩΝ ΠΕΛΑΤΩΝ ΠΟΥ ΤΟ ΕΠΕΤΡΕΨΑΝ, ΧΩΡΙΣ ΛΗΨΕΙΣ
// ─────────────────────────────────────────────────────────────────────────
// ΕΝΑ ΣΗΜΕΙΟ ΕΣΤΙΑΣΗΣ ΑΝΑ ΟΨΗ. Πρώτα η ρύθμιση άρθρου 26 με τις δηλώσεις του
// γραφείου (Ε-1). Μετά η γραμμή κατάστασης και τα user id και κλειδί. Από κάτω
// οι πελάτες, ο καθένας με το δικό του «Άντληση».
//
// ΑΝΑ ΠΕΛΑΤΗ (ιδιοκτήτης 24/11/2026): «Όχι όλων των πελατών, ξεχωριστά του
// κάθε πελάτη που χρησιμοποιεί το PROPERWISE, για να μην υπάρχει μπέρδεμα.»
// Κανένα κουμπί για όλους. Κάθε γραμμή έχει «Άντληση» και «Τελευταία
// άντληση: dd/mm/yyyy · N νέα»· τα παραστατικά πάνε μόνο στον λογαριασμό
// αυτού του πελάτη (η βάση το φυλάει: lease_client, recipient_afm).
//
// ΟΙ ΟΨΕΙΣ (lib/mydata/status.ts, cardPhase): ρύθμιση · κλειδί που απορρίφθηκε
// · άντληση σε εξέλιξη («Άντληση για <πελάτη>…») · έτοιμη. Η ΑΑΔΕ που δεν
// απαντά λέγεται στη γραμμή κατάστασης και στη γραμμή κάθε πελάτη, με λύση.
//
// Ε2 (απόφαση ιδιοκτήτη 24/11/2026): ΤΟ ΚΛΕΙΔΙ ΔΕΝ ΦΥΛΑΣΣΕΤΑΙ ΠΟΥΘΕΝΑ. Ζει
// μόνο σε `useRef` αυτής της καρτέλας, ώσπου να κλείσει ή να πατηθεί «Ξέχνα το
// κλειδί». Ζητείται μία φορά ανά καρτέλα και φεύγει στο σώμα κάθε
// «Άντληση», για όποιον πελάτη διαλέξει ο λογιστής. Ποτέ σε localStorage,
// sessionStorage, βάση ή log (scripts/guard-mydata-key.mjs). Η άντληση γίνεται
// μόνο όταν την ξεκινά ο λογιστής: κανένα αυτόματο τρέξιμο στο άνοιγμα. Οσο η
// συνάρτηση απαντά `partial`, η κάρτα ξαναπατά με το ίδιο κλειδί.
//
// ΔΕΥΤΕΡΟ ΒΗΜΑ ΓΙΑ ΚΑΘΕ ΕΝΕΡΓΕΙΑ (θωράκιση 24/11/2026, Σ1 νομικού ελέγχου). Η
// βάση αρνείται αποδοχή, προβολή πελατών και άντληση χωρίς `aal2` ακόμη και
// στον λογιστή που δουλεύει μόνος του.
//
// ΖΩΝΤΑΝΑ. Συνδρομή Realtime στη σύνδεση και στις άδειες (ίδια RLS): η γραμμή
// και ο πίνακας αλλάζουν όσο τρέχει η άντληση, χωρίς ανανέωση.
// ═══════════════════════════════════════════════════════════════════════════
import DotRow from '@/components/DotRow';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { T, TT, Card, Btn, SecHdr } from '@/components/Theme';
import { TextInput, CustomSelect } from '@/app/dashboard/components/UIComponents';
import { notify, notifyError } from '@/components/Toast';
import { downloadCsv } from '@/lib/core/download';
import * as mydata from '@/lib/data/mydata';
import {
  cardPhase, rowState, sortRows, filterRows, attention, keyShape, groupRows, rowFetchLine, rowWaitMinutes,
  runReason, aadeDownLine, accessLogCsv, rowPlanLocked, MYDATA_NEEDS_LINK, type ClientRow, type Connection, type SortKey,
} from '@/lib/mydata/status';
import { MYDATA_JOINT_DECLARATIONS, MYDATA_JOINT_HREF, MYDATA_REQUEST_FORWARD_WORKDAYS } from '@/lib/legal/mydataJoint';
import { IDENTITY } from '@/lib/legal/identity';

/** Από πόσους πελάτες και πάνω εμφανίζονται αναζήτηση και ταξινόμηση. */
const TOOLS_FROM = 8;

/** Πόσες φορές ξαναπατά μόνη της η κάρτα όσο η άντληση απαντά `partial`. */
const MAX_ROUNDS = 12;

/** Απαντήσεις που σημαίνουν ότι το κλειδί της μνήμης δεν κάνει: ξεχνιέται. */
const DROP_KEY = new Set(['auth', 'key_rejected', 'bad_key_shape', 'bad_user', 'no_key']);

const KEY_HINT: Record<ReturnType<typeof keyShape>, string> = {
  empty: 'Βρίσκεται στην ΑΑΔΕ, στην «Εγγραφή στο myDATA REST API».',
  short: 'Το κλειδί έχει 16 έως 200 χαρακτήρες.',
  chars: 'Μόνο λατινικά γράμματα και ψηφία, χωρίς κενά.',
  ok: 'Η μορφή είναι σωστή. Ο έλεγχος στην ΑΑΔΕ γίνεται με την πρώτη «Άντληση».',
};

const TONE_COLOR: Record<string, string> = {
  ok: 'var(--text-secondary)', wait: 'var(--text-secondary)', warn: 'var(--warning-on-container)', off: 'var(--text-tertiary)',
};

const LINK = { display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--text-primary)', textDecorationLine: 'underline', textUnderlineOffset: 2, fontWeight: 600 } as const;

/** Ήσυχος δείκτης δίπλα στη γραμμή κατάστασης· ίδιο ύψος με το κείμενο, χωρίς μετατόπιση. */
function Busy() {
  return (
    <span aria-hidden="true" style={{
      display: 'inline-block', width: 12, height: 12, marginRight: 8, verticalAlign: '-1px', borderRadius: T.radius.pill,
      border: '2px solid var(--border-subtle)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite',
    }} />
  );
}

export default function MydataCard({ db, userId, onSecondStep }: { db: SupabaseClient; userId: string; onSecondStep?: () => void }) {
  const [conn, setConn] = useState<Connection | null>(null);
  const [needStep, setNeedStep] = useState(false);
  const [rows, setRows] = useState<ClientRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [aadeUser, setAadeUser] = useState('');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState<'accept' | 'sync' | 'log' | null>(null);
  // Ο πελάτης που φέρνει τώρα αυτή η καρτέλα.
  const [fetching, setFetching] = useState<string | null>(null);
  const [say, setSay] = useState('');
  const [find, setFind] = useState('');
  const [sort, setSort] = useState<SortKey>('status');
  const [now, setNow] = useState(() => new Date());
  const [agreed, setAgreed] = useState(false);
  // «Επιβεβαίωση ΑΦΜ»: ο λογιστής το γράφει ο ίδιος, χωρίς προσυμπλήρωση. Η άδεια
  // του πελάτη δίνεται μόνο αν συμφωνεί με το προφίλ του.
  const [afmFor, setAfmFor] = useState<string | null>(null);
  const [afmVal, setAfmVal] = useState('');
  const [afmSay, setAfmSay] = useState('');
  // Ε2: ΤΟ ΚΛΕΙΔΙ ΜΟΝΟ ΣΤΗ ΜΝΗΜΗ ΤΗΣ ΚΑΡΤΕΛΑΣ. Το `held` λέει στην οθόνη ότι
  // υπάρχει, χωρίς να το ξέρει.
  const creds = useRef<mydata.Creds | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const hintId = useId();
  const agreeId = useId();

  const load = useCallback(async () => {
    const [c, r] = await Promise.all([mydata.connection(db, userId), mydata.clientsStatus(db)]);
    setNeedStep(r.secondStep);
    if (!c.error) setConn(c.data);
    if (!r.error) setRows(r.rows);
    setLoaded(true);
  }, [db, userId]);

  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => { if (alive) void load(); });
    // ΖΩΝΤΑΝΑ: κάθε αλλαγή στη σύνδεση ή σε άδεια του λογιστή ξαναδιαβάζει.
    const ch = db.channel(`mydata_${userId}_${Math.random().toString(36).slice(2, 8)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'mydata_connections', filter: `accountant_id=eq.${userId}` }, () => { if (alive) void load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'mydata_consents', filter: `accountant_id=eq.${userId}` }, () => { if (alive) void load(); })
      .subscribe();
    const tick = setInterval(() => setNow(new Date()), 30_000);
    // Το κλειδί δεν επιζεί της κάρτας.
    const held = creds;
    return () => { alive = false; held.current = null; clearInterval(tick); void db.removeChannel(ch); };
  }, [db, userId, load]);

  const phase = cardPhase(conn, now);

  const forget = useCallback(() => { creds.current = null; setHeld(null); }, []);

  // «ΦΕΡΕ ΠΑΡΑΣΤΑΤΙΚΑ» ΓΙΑ ΕΝΑΝ ΠΕΛΑΤΗ. Πρώτα παίρνει το κλειδί από τη φόρμα
  // (μία φορά ανά καρτέλα), μετά ξαναπατά για τον ίδιο πελάτη όσο η άντληση
  // απαντά `partial`, με το ίδιο κλειδί.
  const fetchFor = async (r: ClientRow) => {
    if (busy) return;
    if (!creds.current) {
      if (keyShape(key) !== 'ok' || !aadeUser.trim()) { setSay('Χρειάζονται πρώτα όνομα χρήστη και κλειδί.'); return; }
      creds.current = { aadeUserId: aadeUser.trim(), key: key.trim() };
      setHeld(aadeUser.trim());
      setKey('');
    }
    setBusy('sync'); setFetching(r.ownerId); setSay('');
    let msg = '';
    for (let round = 0; round < MAX_ROUNDS && creds.current; round++) {
      const a = await mydata.sync(db, creds.current, r.ownerId);
      if (!a.ok) {
        if (a.reason && DROP_KEY.has(a.reason)) forget();
        msg = runReason(a.reason);
        break;
      }
      if (!a.partial) { msg = ''; break; }
      msg = `Η άντληση για ${r.name} έχει κι άλλο. Με νέα «Άντληση» συνεχίζει.`;
      setSay('Η άντληση συνεχίζει…');
      await load();
    }
    setBusy(null); setFetching(null);
    setSay(msg);
    await load();
  };

  const accept = async () => {
    if (busy || !agreed) return;
    setBusy('accept');
    const r = await mydata.acceptJoint(db);
    setBusy(null);
    if (!r.ok) { setSay(runReason(r.reason)); return; }
    setAgreed(false); setSay('');
    notify('Η κοινή ρύθμιση αποθηκεύτηκε');
    await load();
  };

  // Ε-9: το αρχείο πρόσβασης για τους πελάτες του, ως CSV.
  const exportLog = async () => {
    if (busy) return;
    setBusy('log');
    const r = await mydata.accountantAccessLog(db, userId);
    setBusy(null);
    if (r.error) { notifyError('Το αρχείο πρόσβασης δεν κατέβηκε'); return; }
    downloadCsv(accessLogCsv(r.rows), 'mydata-arxeio-prosvasis.csv');
  };

  const saveAfm = async (ownerId: string, name: string) => {
    if (busy) return;
    const r = await mydata.confirmAfm(db, ownerId, afmVal);
    if (!r.ok) {
      setAfmSay(r.reason === 'bad_afm' ? 'Το ΑΦΜ δεν είναι σωστό: χρειάζονται 9 ψηφία.'
        : r.reason === 'afm_taken' ? 'Αυτό το ΑΦΜ είναι ήδη επιβεβαιωμένο για άλλον πελάτη. Χρειάζεται έλεγχος στο myAADE του γραφείου.'
        : 'Το ΑΦΜ δεν αποθηκεύτηκε. Δοκίμασε ξανά.');
      return;
    }
    setAfmFor(null); setAfmVal(''); setAfmSay('');
    setSay(`Το ΑΦΜ του πελάτη ${name} επιβεβαιώθηκε. Μπορεί τώρα να πατήσει «Επιτρέπω».`);
    await load();
  };

  const consented = rows.filter(r => r.consent).length;
  const shown = useMemo(() => sortRows(filterRows(rows, find), sort), [rows, find, sort]);
  const issues = attention(rows);
  const groups = useMemo(() => groupRows(shown), [shown]);
  // Η ΑΑΔΕ εκτός για όλους: λέγεται μία φορά, στη γραμμή κατάστασης, όχι σε κάθε γραμμή.
  const allDown = aadeDownLine(rows) !== null;

  // ── Η ΓΡΑΜΜΗ ΚΑΤΑΣΤΑΣΗΣ: ΜΙΑ, ΠΑΝΤΑ ΣΤΗΝ ΙΔΙΑ ΘΕΣΗ ─────────────────────
  const status = phase === 'terms'
    ? (conn?.joint_version ? 'Η ρύθμιση για τη Σύνδεση myDATA άλλαξε. Η άντληση σταματά ώσπου να γίνει ξανά αποδοχή της.'
      : 'Πριν από την πρώτη άντληση χρειάζεται αποδοχή της ρύθμισης από κοινού υπευθύνων με το PROPERWISE.')
    : phase === 'syncing' || busy === 'sync'
      ? `Άντληση για ${rows.find(r => r.ownerId === (fetching ?? conn?.lease_client))?.name ?? 'τον πελάτη'}…`
    : phase === 'rejected' ? 'Η ΑΑΔΕ δεν δέχτηκε το κλειδί στην τελευταία άντληση. Χρειάζονται ξανά όνομα χρήστη και κλειδί.'
    : aadeDownLine(rows) ?? `${consented === 1 ? '1 πελάτης' : `${consented.toLocaleString('el-GR')}\u00a0πελάτες`} με άδεια${issues ? ` · ${issues === 1 ? '1 θέλει' : `${issues}\u00a0θέλουν`} προσοχή` : ''}. Η άντληση γίνεται για τον καθένα χωριστά.`;

  // Το «Επιβεβαίωση ΑΦΜ» της γραμμής: ίδιο στον πίνακα και στις ομάδες του τηλεφώνου.
  const afmControl = (r: ClientRow) => (
    <>
      {!r.consent && afmFor !== r.ownerId && (
        <Btn variant="ghost" onClick={() => { setAfmFor(r.ownerId); setAfmVal(''); setAfmSay(''); }}>
          {r.afmConfirmed ? 'Αλλαγή ΑΦΜ' : 'Επιβεβαίωση ΑΦΜ'}
        </Btn>
      )}
      {!r.consent && afmFor === r.ownerId && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 8, marginTop: 6 }}>
          <div style={{ maxWidth: 240 }}>
            <TextInput label="ΑΦΜ από το myAADE του γραφείου" value={afmVal} inputMode="numeric" mono
              onChange={v => { setAfmVal(v); setAfmSay(''); }}
              onKeyDown={e => { if (e.key === 'Enter') void saveAfm(r.ownerId, r.name); if (e.key === 'Escape') setAfmFor(null); }} />
          </div>
          <p style={{ ...TT.bodySm, margin: 0, flexBasis: '100%', color: 'var(--text-tertiary)' }}>
            Από τις εξουσιοδοτήσεις στο myAADE του γραφείου, όχι από το προφίλ του πελάτη.
          </p>
          <Btn variant="primary" onClick={() => void saveAfm(r.ownerId, r.name)} disabled={!afmVal.trim()}>Αποθήκευση</Btn>
          <Btn variant="ghost" onClick={() => setAfmFor(null)}>Ακύρωση</Btn>
          {afmSay && <p role="alert" style={{ ...TT.bodySm, margin: 0, flexBasis: '100%', color: 'var(--warning-on-container)' }}>{afmSay}</p>}
        </div>
      )}
    </>
  );

  // «Άντληση» της γραμμής: μόνο για πελάτη με άδεια και επιβεβαιωμένο ΑΦΜ.
  const canKey = !!held || (keyShape(key) === 'ok' && !!aadeUser.trim());
  // `nameId`: το όνομα του πελάτη στη γραμμή, ώστε κάθε κουμπί να λέει για ποιον είναι.
  const fetchControl = (r: ClientRow, nameId: string) => {
    if (!r.consent || !r.afmConfirmed || r.status === 'paused') return null;
    // Χωρίς πακέτο του πελάτη και χωρίς ζωντανό σύνδεσμο: ήσυχη γραμμή για τον σύνδεσμο, ποτέ πακέτο.
    if (rowPlanLocked(r)) return <p style={{ ...TT.bodySm, margin: '6px 0 0', color: 'var(--text-tertiary)' }}>{MYDATA_NEEDS_LINK}</p>;
    const mine = fetching === r.ownerId || (phase === 'syncing' && conn?.lease_client === r.ownerId);
    const left = rowWaitMinutes(r, now);
    const label = mine ? 'Άντληση…' : left > 0 ? `Ξανά σε ${left}′` : 'Άντληση';
    return (
      <div style={{ marginTop: 6 }}>
        <Btn variant="secondary" onClick={() => void fetchFor(r)} describedBy={nameId}
          disabled={busy !== null || phase === 'syncing' || left > 0 || !canKey}
          title={left > 0 ? 'Μία άντληση ανά 5\u00a0λεπτά για κάθε πελάτη' : !canKey ? 'Χρειάζονται πρώτα όνομα χρήστη και κλειδί' : undefined}>
          <span style={{ whiteSpace: 'nowrap' }}>{label}</span>
        </Btn>
      </div>
    );
  };

  if (!loaded) return null;

  if (needStep) return (
    <Card style={{ marginBottom: T.sp.lg }}>
      <SecHdr label="Σύνδεση myDATA" />
      <p role="status" style={{ ...TT.body, margin: `0 0 ${T.sp.sm}px`, color: 'var(--text-primary)' }}>
        Η σύνδεση myDATA θέλει δεύτερο βήμα ταυτοποίησης.
      </p>
      <p style={{ ...TT.bodySm, margin: `0 0 ${T.sp.md}px`, color: 'var(--text-secondary)' }}>
        Το κλειδί ανοίγει στην ΑΑΔΕ όλους τους πελάτες του λογαριασμού. Γι’ αυτό η αποδοχή της ρύθμισης, η λίστα πελατών και η άντληση γίνονται μόνο μετά το δεύτερο βήμα, ακόμη και χωρίς γραφείο.
      </p>
      {onSecondStep && (
        <div className="act-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Btn variant="primary" onClick={onSecondStep}>Δεύτερο βήμα</Btn>
        </div>
      )}
    </Card>
  );

  // ── Ε-1: Η ΡΥΘΜΙΣΗ ΑΡΘΡΟΥ 26, ΠΡΙΝ ΑΠΟ ΤΗΝ ΠΡΩΤΗ ΑΝΤΛΗΣΗ ──────────────────
  if (phase === 'terms') return (
    <Card style={{ marginBottom: T.sp.lg }}>
      <SecHdr label="Σύνδεση myDATA" />
      <p role="status" aria-live="polite" style={{ ...TT.body, margin: `0 0 ${T.sp.sm}px`, color: 'var(--text-primary)' }}>{status}</p>
      <p style={{ ...TT.bodySm, margin: `0 0 ${T.sp.sm}px`, color: 'var(--text-secondary)' }}>
        Για την άντληση από την ΑΑΔΕ είμαστε από κοινού υπεύθυνοι επεξεργασίας (άρθρο 26 ΓΚΠΔ). Το κλειδί δεν φυλάσσεται: δίνεται σε κάθε άντληση. Με την αποδοχή δηλώνεται ότι:
      </p>
      <ul style={{ ...TT.bodySm, margin: `0 0 ${T.sp.sm}px`, paddingLeft: 20, display: 'grid', gap: 6, color: 'var(--text-secondary)' }}>
        {MYDATA_JOINT_DECLARATIONS.map(t => <li key={t}>{t}</li>)}
      </ul>
      <p style={{ ...TT.bodySm, margin: `0 0 ${T.sp.sm}px` }}>
        <a href={MYDATA_JOINT_HREF} target="_blank" rel="noreferrer" style={LINK}>Ολόκληρη η ρύθμιση στους Όρους</a>
      </p>
      <label htmlFor={agreeId} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', minHeight: 44 }}>
        <input id={agreeId} type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)}
          style={{ width: 18, height: 18, marginTop: 2, accentColor: 'var(--accent)', flexShrink: 0 }} />
        <span style={{ ...TT.bodySm, color: 'var(--text-primary)' }}>Αποδέχομαι τη ρύθμιση και τις δηλώσεις</span>
      </label>
      <div className="act-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: T.sp.md }}>
        <Btn variant="primary" onClick={() => void accept()} disabled={busy !== null || !agreed}>{busy === 'accept' ? 'Αποδοχή…' : 'Αποδοχή'}</Btn>
      </div>
      {say && <p aria-live="polite" style={{ ...TT.bodySm, margin: `${T.sp.sm}px 0 0`, color: 'var(--text-secondary)' }}>{say}</p>}
    </Card>
  );

  const form = !held;
  const shape = keyShape(key);

  return (
    <Card style={{ marginBottom: T.sp.lg }}>
      <SecHdr label="Σύνδεση myDATA" />
      <p role="status" aria-live="polite" style={{ ...TT.body, margin: `0 0 ${T.sp.md}px`, minHeight: '1.5em', color: phase === 'rejected' ? 'var(--warning-on-container)' : 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
        {(phase === 'syncing' || busy === 'sync') && <Busy />}
        {status}
      </p>

      {form && (
        <>
          <div className="form-row form-row-2" style={{ gap: T.sp.sm, alignItems: 'start' }}>
            <TextInput label="Όνομα χρήστη ΑΑΔΕ" value={aadeUser} onChange={v => { setAadeUser(v); setSay(''); }} />
            <div>
              <TextInput label="Κωδικός API (κλειδί εισόδου)" type="password" value={key} mono
                onChange={v => { setKey(v); setSay(''); }} />
              <p id={hintId} aria-live="polite" style={{ ...TT.bodySm, margin: '6px 0 0', color: shape === 'ok' ? 'var(--text-secondary)' : 'var(--text-tertiary)' }}>
                {KEY_HINT[shape]}
              </p>
            </div>
          </div>
          <p style={{ ...TT.bodySm, margin: `${T.sp.sm}px 0 0`, color: 'var(--text-tertiary)' }}>
            Το κλειδί δεν αποθηκεύεται. Γράφεται μία φορά και μένει μόνο σε αυτή την καρτέλα, ώσπου να κλείσει. Η άντληση ξεκινά από το «Άντληση» στη γραμμή κάθε πελάτη.
          </p>
        </>
      )}

      {held && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: T.sp.sm }}>
          <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-tertiary)' }}>
            <span translate="no">{held}</span> · κλειδί <span aria-label="κρυμμένο">••••••••</span> μόνο σε αυτή την καρτέλα
          </p>
          <div className="act-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Btn variant="ghost" onClick={forget} disabled={busy === 'sync'}>Διαγραφή κλειδιού</Btn>
          </div>
        </div>
      )}

      {say && <p aria-live="polite" style={{ ...TT.bodySm, margin: `${T.sp.sm}px 0 0`, color: 'var(--text-secondary)' }}>{say}</p>}

      {/* Ε-5, Ε-9: ό,τι χρειάζεται το γραφείο ως από κοινού υπεύθυνος. */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: T.sp.sm, marginTop: T.sp.md }}>
        <Btn variant="secondary" onClick={() => void exportLog()} disabled={busy !== null}>{busy === 'log' ? 'Ετοιμάζεται…' : 'Αρχείο πρόσβασης (CSV)'}</Btn>
        <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-tertiary)' }}>
          Αίτημα πελάτη για τα δεδομένα της άντλησης: προωθείται μέσα σε {MYDATA_REQUEST_FORWARD_WORKDAYS}{'\u00a0'}εργάσιμες στο <a className="po-tap-inline" href={`mailto:${IDENTITY.privacyEmail}?subject=${encodeURIComponent('Αίτημα πελάτη για τα δεδομένα myDATA')}`} style={{ ...LINK, display: 'inline', minHeight: 0 }}>{IDENTITY.privacyEmail}</a>
        </p>
      </div>

      {rows.length > 0 && (
        <section aria-label="Πελάτες myDATA" style={{ marginTop: T.sp.lg }}>
          {rows.length >= TOOLS_FROM && (
            <div className="form-row form-row-2" style={{ gap: T.sp.sm, marginBottom: T.sp.sm }}>
              <TextInput ariaLabel="Αναζήτηση πελάτη" value={find} onChange={setFind} placeholder="Αναζήτηση πελάτη" />
              <CustomSelect ariaLabel="Ταξινόμηση" value={sort} onChange={v => setSort(v as SortKey)}
                options={[{ value: 'status', label: 'Πρώτα όσοι θέλουν κάτι' }, { value: 'name', label: 'Αλφαβητικά' }, { value: 'last', label: 'Πιο πρόσφατη άντληση' }]} />
            </div>
          )}
          <style>{`
            .md-box { max-height: 520px; overflow-y: auto; }
            .md-table { width: 100%; }
            .md-groups { display: none; }
            .md-group + .md-group { margin-top: ${T.sp.md}px; padding-top: ${T.sp.md}px; border-top: 1px solid var(--border-subtle); }
            .md-group ul { list-style: none; margin: ${T.sp.sm}px 0 0; padding: 0; display: grid; gap: 0; }
            /* ΜΙΑ ΓΡΑΜΜΗ ΑΝΑ ΠΕΛΑΤΗ, Η ΑΝΤΛΗΣΗ ΔΕΞΙΑ (αισθητική 95, 21/12/2026). Το
               κουμπί καθόταν σε δική του σειρά κάτω από κάθε όνομα, σβηστό και
               χωρίς πλαίσιο: έξι πελάτες, δώδεκα σειρές, χωρίς διαχωριστικό. */
            .md-group li { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: ${T.sp.md}px; align-items: center; padding: ${T.sp.sm}px 0; border-top: 1px solid var(--border-subtle); }
            .md-group li:first-child { border-top: 0; }
            .md-group li > * { grid-column: 1; }
            .md-group li > div:last-child:has(> .po-btn) { grid-column: 2; grid-row: 1 / span 2; margin-top: 0 !important; }
            @media (max-width: 560px) { .md-wide { display: none; } .md-groups { display: block; } }
          `}</style>
          {/* ΣΤΟ ΤΗΛΕΦΩΝΟ: ομάδες ανά κατάσταση, η εξήγηση μία φορά (Α2). */}
          <div className="md-box md-groups" tabIndex={0} aria-label={`${consented} από ${rows.length} πελάτες με άδεια, ανά κατάσταση`}>
            {groups.map(g => (
              <section key={g.key} className="md-group" aria-label={`${g.label} · ${g.rows.length}`}>
                <h3 style={{ ...TT.body, margin: 0, fontWeight: 600, color: g.tone === 'warn' ? 'var(--warning-on-container)' : 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                  {g.label} · {g.rows.length.toLocaleString('el-GR')}
                </h3>
                {g.fix && !(allDown && g.tone === 'wait') && <p style={{ ...TT.bodySm, margin: '4px 0 0', color: 'var(--text-secondary)' }}>{g.fix}</p>}
                <ul>
                  {g.rows.map(r => (
                    <li key={r.ownerId}>
                      <span id={`mdg-${r.ownerId}`} style={{ ...TT.body, display: 'block', fontWeight: 600, color: 'var(--text-primary)' }}>{r.name}</span>
                      {r.consent && (
                        <span style={{ ...TT.bodySm, display: 'block', color: 'var(--text-tertiary)', fontVariantNumeric: 'tabular-nums' }}><DotRow>{rowFetchLine(r).split(' · ')}</DotRow></span>
                      )}
                      {afmControl(r)}
                      {fetchControl(r, `mdg-${r.ownerId}`)}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {shown.length === 0 && <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-tertiary)' }}>Κανένας πελάτης με αυτό το όνομα.</p>}
          </div>
          <div className="md-box md-wide po-table-box" tabIndex={0} aria-label={`${consented} από ${rows.length} πελάτες με άδεια`}>
            <table className="po-table tbl-sticky md-table">
              <thead>
                <tr>
                  <th scope="col">Πελάτης</th>
                  <th scope="col">Κατάσταση</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(r => {
                  const st = rowState(r);
                  return (
                    <tr key={r.ownerId}>
                      <th scope="row" style={{ fontWeight: 600 }}>
                        <span id={`mdt-${r.ownerId}`}>{r.name}</span>
                        {r.consent && (
                          <span style={{ ...TT.bodySm, display: 'block', fontWeight: 400, color: 'var(--text-tertiary)', fontVariantNumeric: 'tabular-nums' }}><DotRow>{rowFetchLine(r).split(' · ')}</DotRow></span>
                        )}
                      </th>
                      <td>
                        <span style={{ color: TONE_COLOR[st.tone], fontWeight: st.tone === 'warn' ? 600 : 400 }}>{st.label}</span>
                        {st.fix && !(allDown && st.tone === 'wait') && <span style={{ ...TT.bodySm, display: 'block', color: 'var(--text-tertiary)' }}>{st.fix}</span>}
                        {afmControl(r)}
                        {fetchControl(r, `mdt-${r.ownerId}`)}
                      </td>
                    </tr>
                  );
                })}
                {shown.length === 0 && (
                  <tr><td colSpan={2} style={{ color: 'var(--text-tertiary)' }}>Κανένας πελάτης με αυτό το όνομα.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </Card>
  );
}

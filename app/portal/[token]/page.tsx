'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Tenant Portal, δημόσια σελίδα ενοικιαστή (χωρίς login). Διαβάζει δεδομένα
// μέσω ασφαλούς RPC (get_portal_data) και δέχεται αίτημα βλάβης. Theme-aware,
// responsive. Καμία πρόσβαση σε δεδομένα ιδιοκτήτη πέραν των απαραίτητων.
//
// Ο ΚΩΔΙΚΟΣ ΙΣΧΥΕΙ ΚΑΙ ΓΙΑ ΤΙΣ ΕΓΓΡΑΦΕΣ. Οταν ο σύνδεσμος έχει κωδικό, η
// δήλωση πληρωμής, το αίτημα και κάθε φωτογραφία τον ξαναστέλνουν και η βάση
// τον ξαναελέγχει (20261003110000). Κρατιέται μόνο στη μνήμη της σελίδας, όσο
// είναι ανοιχτή: ούτε σε αποθήκευση του περιηγητή ούτε στη διεύθυνση.
//
// Η ΟΨΗ ΑΚΟΛΟΥΘΕΙ ΤΗΝ ΑΡΧΙΚΗ (11/12/2026). Ουδέτερες επιφάνειες, λεπτές
// γραμμές, καμία σκιά· τίτλοι 600 με σφιχτό διάστιχο, ποσά με ψηφία ίσου
// πλάτους και τη μονάδα μικρότερη. Στο κινητό μία στήλη, με σειρά: οφειλή και
// «Πλήρωσα», στοιχεία πληρωμής, αίτημα, μίσθωση. Από τα 960 δύο στήλες στο ίδιο
// πλέγμα με την κεφαλίδα. Με οφειλή, τα στοιχεία πληρωμής ανοίγουν τη δεξιά
// στήλη και από κάτω έρχονται η φόρμα βλάβης με τα αιτήματα· χωρίς οφειλή, τα
// στοιχεία πάνε κάτω από το «Καμία οφειλή» και δεξιά έρχονται μηνύματα, φόρμα,
// αιτήματα και μίσθωση, ώστε οι στήλες να ζυγίζουν.
// Ολα τα χειριστήρια 44. Μπλε μόνο το κύριο κουμπί.
// Ουδέτερη φωνή, χωρίς «σου» (docs/org/fonitiko-yfos.md).
// ═══════════════════════════════════════════════════════════════════════════

import BrandMark from '@/components/BrandMark';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import { Check, Copy, Lock, Link2Off } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { T, Btn, IconBtn, Badge, InfoBanner, Disclosure, feAuto, feOr, fdLong, ABSENT_DATE } from '@/components/Theme';
import { MONTHS_NOM } from '@/lib/core/months';
import { fmtFor } from '@/lib/core/format';
import { callPortalWrite, portalWriteMessage, portalWriteOutcome, PORTAL_SAY, PIN_LOCK_MINUTES, type RpcCall } from '@/lib/portal/writes';
import { linkLoad, LINK_SAY } from '@/lib/portal/linkLoad';
import { useToolDict } from '@/lib/i18n/toolEn';
import LangSwitcher from '@/app/LangSwitcher';
import { payLink, hasDue as owes, splitAmount, dueState, overallState, type DueState, dueHeadline, payTarget, declaredParts, payWay } from '@/lib/portal/view';
import { screenPhotos, PHOTO_MAX_COUNT, PHOTO_MAX_MB } from '@/lib/portal/photos';
import { PHOTO_TYPES } from '@/lib/portal/uploadSlot';
import { preparePhoto, PHOTO_SAY } from '@/lib/portal/photoPrep';
import { rentRf } from '@/lib/rent/reference';
import PayRent, { ibanShown } from './PayRent';
import { IRIS_DAY_MAX, irisMobile } from '@/lib/rent/iris';
import { propertyTypeLabel } from '@/lib/property/types';
import { athensToday } from '@/lib/core/time';
import { grDate } from '@/lib/core/format';
import { readRecords, type PortalRecords } from '@/lib/portal/records';
import { PaidHistory, RequestStatus, SharedDocs, OwnerMessages, leaseExtraRows } from './PortalRecords';

interface DueItem { id: string; year: number; month: number; amount: number; due_date: string | null; declared: boolean }

interface PortalData {
  property: { name: string; address: string | null; type: string | null };
  tenant: { name: string | null; rent: number | null; lease_start: string | null; lease_end: string | null; deposit: number | null; rent_iban: string | null };
  due: DueItem[];
  total_due: number;
  payment_link: string | null;
  /** Ο λογαριασμός είσπραξης (20261208110000): ο IBAN του ενοικιαστή ή του ιδιοκτήτη και ο δικαιούχος. */
  payee?: { iban: string | null; beneficiary: string | null; iris?: string | null } | null;
  /** Το όνομα του εκμισθωτή για την απόδειξη, όταν δεν έχει οριστεί λογαριασμός είσπραξης. */
  landlord?: string | null;
}

const eur = (n: number | null) => (n == null ? feOr(null) : feAuto(n));
const gdate = (d: string | null) => (d ? fdLong(d) : ABSENT_DATE);
const monthLabel = (month: number, year: number) => `${MONTHS_NOM[month - 1] ?? ''} ${year}`.trim();

// ═══ ΤΟ ΦΥΛΛΟ ΤΗΣ ΠΥΛΗΣ ═══════════════════════════════════════════════════════
// Μόνο tokens. Ενα πλάτος για κεφαλίδα και περιεχόμενο (`.tp-wrap`), ίδια
// εσωτερικά περιθώρια σε κάθε κάρτα, ετικέτα αριστερά και τιμή δεξιά. Το
// κείμενο της γλώσσας (`.pw-lang-btn`) τελειώνει στην ίδια κάθετη με τις
// κάρτες. Οι οθόνες πριν από την πύλη (κωδικός, άκυρος σύνδεσμος, χωρίς
// σύνδεση) είναι μία στενή κάρτα (`.tp-gate`): κείμενο αριστερά, ένα σήμα σε
// ουδέτερο κύκλο, ένα κουμπί.
const STYLES = `
.tp-page { --h-md: 44px; --h-lg: 44px; background: var(--bg-base); min-height: 100vh; color: var(--text-primary); font-family: ${T.font.sans}; padding-bottom: 48px; }
.tp-wrap { max-width: 560px; margin: 0 auto; padding: 0 16px; box-sizing: border-box; }
.tp-bar { border-bottom: 1px solid var(--border-subtle); background: var(--bg-surface); }
.tp-bar .tp-wrap { height: 56px; display: flex; align-items: center; gap: 10px; }
.tp-bar h1 { margin: 0; font-size: 15px; font-weight: 600; letter-spacing: -0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.tp-bar .pw-lang-btn { min-width: 0; justify-content: flex-end; margin-right: -10px; }
.tp-place { padding: 28px 0 20px; display: flex; align-items: flex-end; justify-content: space-between; gap: 12px 16px; flex-wrap: wrap; }
.tp-place h2 { margin: 0; font-size: 26px; line-height: 1.15; font-weight: 600; letter-spacing: -0.025em; text-wrap: balance; }
.tp-sub { margin-top: 6px; font-size: 14px; line-height: 1.5; color: var(--text-secondary); }
.tp-grid { display: flex; flex-direction: column; gap: 16px; }
.tp-col { display: contents; }
.tp-card { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: ${T.radius.card}px; padding: 20px; min-width: 0; box-sizing: border-box; }
.tp-cap { font-size: 11px; line-height: 14px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--text-tertiary); margin: 0 0 12px; }
.tp-head { display: flex; justify-content: space-between; align-items: center; gap: 16px; min-height: 24px; }
.tp-row { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 4px 16px; padding: 12px 0; border-top: 1px solid var(--border-subtle); }
.tp-row:first-of-type { border-top: none; padding-top: 0; }
.tp-row:last-child { padding-bottom: 0; }
.tp-k { font-size: 14px; color: var(--text-secondary); }
.tp-v { font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; margin-left: auto; text-align: right; }
.tp-num { font-variant-numeric: tabular-nums; text-align: right; }
.tp-amount { margin: 8px 0 0; display: flex; align-items: baseline; gap: 2px; font-variant-numeric: tabular-nums; }
.tp-amount b { font-size: 40px; line-height: 1.05; font-weight: 600; letter-spacing: -0.03em; }
.tp-amount span { font-size: 20px; font-weight: 500; color: var(--text-tertiary); }
.tp-note { font-size: 13px; line-height: 1.5; color: var(--text-secondary); }
.tp-dots { overflow: hidden; }
.tp-dots > span { display: flex; flex-wrap: wrap; column-gap: 1.1em; }
.tp-dots > span > span { position: relative; }
.tp-dots > span > span::before { content: '·'; content: '·' / ''; position: absolute; right: 100%; width: 1.1em; text-align: center; }
.tp-acts { margin-top: 16px; display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.tp-acts > .po-btn { flex: 1 1 0; white-space: nowrap; }
.tp-next { font-size: 14px; line-height: 1.5; color: var(--text-secondary); text-wrap: pretty; }
.tp-next:not(:empty) { margin-top: 12px; }
.tp-months { margin-top: 20px; border-top: 1px solid var(--border-subtle); }
.tp-month { padding: 16px 0; border-bottom: 1px solid var(--border-subtle); }
.tp-month:last-child { border-bottom: none; padding-bottom: 0; }
.tp-mhead { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
.tp-mname { font-size: 15px; font-weight: 600; }
.tp-mmeta { display: flex; align-items: center; gap: 4px 10px; flex-wrap: wrap; margin-top: 6px; font-size: 12px; color: var(--text-secondary); }
.tp-month .tp-acts { margin-top: 12px; }
.tp-pay { display: flex; flex-direction: column; gap: 16px; scroll-margin-top: 16px; }
.tp-pay:focus { outline: none; }
.tp-field { width: 100%; box-sizing: border-box; background: var(--bg-base); border: 1px solid var(--border-control); border-radius: ${T.radius.xs}px; padding: 10px 14px; color: var(--text-primary); font-size: 16px; font-family: inherit; }
input.tp-field { height: 44px; padding-top: 0; padding-bottom: 0; }
.tp-label { display: block; margin-bottom: 8px; font-size: 14px; line-height: 1.3; font-weight: 600; color: var(--text-secondary); }
.tp-form { display: flex; flex-direction: column; gap: 16px; }
.tp-thumbs { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
.tp-thumb { position: relative; width: 76px; height: 76px; border-radius: ${T.radius.inner}px; overflow: hidden; border: 1px solid var(--border-default); }
.tp-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.tp-foot { text-align: center; font-size: 12px; color: var(--text-tertiary); margin-top: 32px; }
.tp-foot a { color: var(--text-secondary); text-decoration: underline; }
.tp-gate { max-width: 400px; margin: 40px auto 0; padding: 28px 24px; }
.tp-gate-icon { width: 44px; height: 44px; border-radius: 999px; display: flex; align-items: center; justify-content: center; background: var(--bg-base); border: 1px solid var(--border-subtle); color: var(--text-secondary); margin-bottom: 20px; }
.tp-gate h2 { margin: 0 0 8px; font-size: 22px; line-height: 1.2; font-weight: 600; letter-spacing: -0.02em; text-wrap: balance; }
.tp-gate .tp-note { font-size: 14px; }
.tp-gate form, .tp-gate .tp-gate-act { margin-top: 24px; display: flex; flex-direction: column; gap: 12px; }
.tp-gate-foot { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border-subtle); font-size: 12px; line-height: 1.5; color: var(--text-tertiary); }
.tp-pin { text-align: left; font-variant-numeric: tabular-nums; }
.tp-list { list-style: none; margin: 0; padding: 0; }
.tp-list > li { padding: 14px 0; border-top: 1px solid var(--border-subtle); }
.tp-list > li:first-child { border-top: none; padding-top: 0; }
.tp-list > li:last-child { padding-bottom: 0; }
.tp-item { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 4px 12px; }
.tp-item:has(.tp-item-icon) { grid-template-columns: 18px minmax(0, 1fr) auto; }
.tp-item-icon { color: var(--text-tertiary); }
.tp-item-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.tp-item-title { font-size: 15px; font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }
.tp-item-meta { font-size: 12px; line-height: 1.4; color: var(--text-secondary); overflow-wrap: anywhere; }
.tp-item-amount { font-size: 15px; font-weight: 600; text-align: right; white-space: nowrap; }
.tp-req-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 12px; }
.tp-req-head > :last-child { margin-top: 1px; }
.tp-steps { list-style: none; margin: 12px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.tp-step { display: flex; flex-direction: column; gap: 2px; padding-top: 8px; border-top: 2px solid var(--border-subtle); min-width: 0; }
.tp-step.is-on { border-top-color: var(--text-primary); }
.tp-step-label { font-size: 12px; font-weight: 600; color: var(--text-tertiary); overflow-wrap: anywhere; }
.tp-step.is-on .tp-step-label { color: var(--text-primary); }
.tp-step-date { font-size: 12px; color: var(--text-secondary); text-align: left; }
.tp-msg-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 22px; }
.tp-msg-body { margin: 6px 0 0; font-size: 14px; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
.tp-link { color: var(--text-primary); text-decoration: underline; text-underline-offset: 2px; overflow-wrap: anywhere; }
@media (min-width: 960px) {
  .tp-wrap { max-width: 1040px; padding: 0 24px; }
  .tp-place { padding: 40px 0 24px; }
  .tp-place h2 { font-size: 32px; }
  .tp-grid { display: grid; grid-template-columns: minmax(0, 1fr) 400px; gap: 24px; align-items: start; }
  .tp-col { display: flex; flex-direction: column; gap: 24px; min-width: 0; }
  .tp-card { padding: 24px; }
  .tp-gate { margin-top: 96px; padding: 36px 32px; }
}
`;

export default function TenantPortal() {
  const params = useParams();
  const token = String(params?.token || '');
  const supabase = createClient();
  // ΤΑ ΑΓΓΛΙΚΑ ΑΠΟ ΤΟΝ ΠΑΡΟΧΟ, ΑΝ ΤΟΝ ΕΒΑΛΕ ΤΟ LAYOUT (app/RecipientCopy.tsx).
  // Χωρίς πάροχο, ελληνικά.
  const R = useToolDict('recipient').en;
  const E = R?.portal;
  const L = R?.link;
  const fx = fmtFor('en');
  const money = E ? (n: number | null) => (n == null ? E.noAmount : fx.fe(n)) : eur;
  const day = E ? (d: string | null) => (d ? fx.date(d) : E.noDate) : gdate;
  const monthOf = E ? (m: number, y: number) => `${E.months[m - 1] ?? ''} ${y}`.trim() : monthLabel;
  const writeMsg = (o: Exclude<ReturnType<typeof portalWriteOutcome>, 'ok'>, refused: string, refusedEn: string, limit: string, limitEn: string) =>
    !E ? portalWriteMessage(o, refused, limit)
      : o === 'pin' ? E.writePin : o === 'locked' ? E.writeLocked.replace('{n}', String(PIN_LOCK_MINUTES)) : o === 'rate_limited' ? limitEn : refusedEn;

  const [data, setData] = useState<PortalData | null>(null);
  /** Φάση 2 (20261211160000): πληρωμές, βλάβες, έγγραφα, εγγύηση, μηνύματα, επικοινωνία. */
  const [rec, setRec] = useState<PortalRecords>(() => readRecords(null));
  // ═══ Η ΑΠΟΤΥΧΙΑ ΔΙΚΤΥΟΥ ΔΕΝ ΕΙΝΑΙ ΑΚΥΡΟΣ ΣΥΝΔΕΣΜΟΣ ══════════════════════════
  // Τρεις καταστάσεις, τρία διαφορετικά πράγματα: άκυρο κουπόνι, κλειδωμένο με
  // PIN, «δεν φτάσαμε ως τον διακομιστή». Μόνο η πρώτη ζητά νέο σύνδεσμο: ο
  // ενοικιαστής σε τούνελ δεν πρέπει να διαβάσει ότι ο σύνδεσμος χάλασε.
  const [state, setState] = useState<'loading' | 'ok' | 'notfound' | 'locked' | 'offline'>('loading');

  const [pin, setPin] = useState('');
  const [pinErr, setPinErr] = useState('');
  const [pinChecking, setPinChecking] = useState(false);
  /** Ο κωδικός που δέχτηκε η βάση· null όταν ο σύνδεσμος δεν έχει κωδικό. */
  const [okPin, setOkPin] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [contact, setContact] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  /** Πόσες φωτογραφίες δεν έφτασαν. Μηδέν σημαίνει ότι έφτασαν όλες. */
  const [lostPhotos, setLostPhotos] = useState(0);
  /** Κάποια φωτογραφία έμεινε έξω από το ταβάνι της ώρας, όχι από το σήμα. */
  const [photoLimitHit, setPhotoLimitHit] = useState(false);
  const [err, setErr] = useState('');
  /** Η φόρμα βλάβης: ανοίγει από τη γραμμή της ή από το κουμπί κάτω από τον τίτλο. */
  const [reqOpen, setReqOpen] = useState(false);
  const [jump, setJump] = useState(0);
  const requestRef = useRef<HTMLElement>(null);

  const [declareBusyId, setDeclareBusyId] = useState<string | null>(null);
  const [declareErr, setDeclareErr] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  /** Ποια δόση πληρώνεται στα στοιχεία πληρωμής (PayRent). Χωρίς επιλογή: η παλαιότερη που δεν δηλώθηκε. */
  const [payId, setPayId] = useState<string | null>(null);
  /** Η δόση που ο ενοικιαστής πήγε να πληρώσει: το «Πλήρωσα» γίνεται η επόμενη κύρια πράξη. */
  const [startedId, setStartedId] = useState<string | null>(null);

  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [photoNote, setPhotoNote] = useState('');
  /** Οι φωτογραφίες ξανακωδικοποιούνται στη συσκευή (χωρίς EXIF/GPS) πριν μπουν. */
  const [preparing, setPreparing] = useState(false);

  // Εφαρμόζει τα δεδομένα με αμυντικά defaults για τυχόν ελλείποντα πεδία.
  const applyData = (raw: unknown) => {
    const r = (raw ?? {}) as Partial<PortalData>;
    setData({
      ...(r as PortalData),
      property: r.property ?? { name: '', address: null, type: null },
      tenant: r.tenant ?? { name: null, rent: null, lease_start: null, lease_end: null, deposit: null, rent_iban: null },
      due: Array.isArray(r.due) ? r.due : [],
      total_due: typeof r.total_due === 'number' ? r.total_due : 0,
      payment_link: typeof r.payment_link === 'string' ? r.payment_link : null,
      payee: r.payee && typeof r.payee === 'object' ? r.payee : null,
    });
    setRec(readRecords(raw));
  };

  const [tries, setTries] = useState(0);

  useEffect(() => {
    (async () => {
      setState('loading');
      const metaRes = await supabase.rpc('portal_meta', { p_token: token });
      // ΤΟ ΣΦΑΛΜΑ ΧΩΡΙΖΕΤΑΙ ΑΠΟ ΤΗΝ ΑΠΑΝΤΗΣΗ. Σφάλμα σημαίνει «δεν ρωτήθηκε»·
      // απάντηση χωρίς `found` σημαίνει «ρωτήθηκε και δεν υπάρχει».
      const first = linkLoad(metaRes, m => !!(m as { found?: boolean } | null)?.found);
      if (first !== 'ok') { setState(first); return; }
      if ((metaRes.data as { pin_required?: boolean }).pin_required) { setState('locked'); return; }
      const res = await supabase.rpc('get_portal_data', { p_token: token });
      // Αμυντικά: null ή { locked } χωρίς PIN σημαίνει μη έγκυρη κατάσταση.
      const next = linkLoad(res, d => !!d && !(d as { locked?: boolean }).locked);
      if (next !== 'ok') { setState(next); return; }
      applyData(res.data);
      setState('ok');
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, tries]);

  // ΕΝΑ ΠΑΤΗΜΑ ΩΣ ΤΗ ΦΟΡΜΑ. Στο κινητό η φόρμα βλάβης ζει κάτω από την
  // πληρωμή, δηλαδή μία οθόνη και κάτι πιο κάτω. Το κουμπί κάτω από τον τίτλο
  // την ανοίγει, την φέρνει στην οθόνη και βάζει τον δρομέα στο «Θέμα».
  useEffect(() => {
    if (!jump) return;
    requestRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    document.getElementById('portal-title')?.focus({ preventScroll: true });
  }, [jump]);
  const openRequest = () => { setReqOpen(true); setJump(j => j + 1); };

  const submitPin = async () => {
    if (pinChecking || !pin.trim()) return;
    setPinErr(''); setPinChecking(true);
    const { data: d, error } = await supabase.rpc('get_portal_data', { p_token: token, p_pin: pin.replace(/\s/g, '') });
    setPinChecking(false);
    if (error) { setPinErr(L ? L.noServer : 'Χωρίς σύνδεση με τον διακομιστή. Νέα προσπάθεια σε λίγο.'); return; }
    if (!d || (d as { locked?: boolean }).locked) {
      const rl = (d as { rate_limited?: boolean } | null)?.rate_limited;
      setPinErr(E ? (rl ? E.pinRateLimited.replace('{n}', String(PIN_LOCK_MINUTES)) : E.pinWrong) : rl ? PORTAL_SAY.locked : 'Ο κωδικός δεν ταιριάζει.');
      return;
    }
    applyData(d);
    setOkPin(pin.replace(/\s/g, ''));
    setState('ok');
  };

  const rpc: RpcCall = (fn, args) => supabase.rpc(fn, args);

  const declarePayment = async (id: string) => {
    setDeclareErr(''); setDeclareBusyId(id);
    const res = await callPortalWrite(rpc, 'declare_rent_payment', { p_token: token, p_payment_id: id, p_note: '' }, okPin);
    setDeclareBusyId(null);
    const outcome = portalWriteOutcome(res);
    if (outcome !== 'ok') {
      setDeclareErr(writeMsg(outcome, 'Η δήλωση δεν στάλθηκε. Νέα προσπάθεια σε λίγο.', E?.declareFailed ?? '', PORTAL_SAY.declareLimit, E?.declareLimit ?? ''));
      return;
    }
    // Ο ιδιοκτήτης το μαθαίνει στο τηλέφωνό του (lib/push/declared.ts). Αν δεν
    // φύγει, η δήλωση έχει ήδη γραφτεί: τίποτα δεν λέγεται στον ενοικιαστή.
    void fetch('/api/portal/upload-url', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ op: 'declared', token, payment: id }),
    }).catch(() => {});
    // Οπτιμιστική ενημέρωση, μαρκάρουμε ΜΟΝΟ ως δηλωμένο (όχι εξοφλημένο).
    setData(prev => prev ? { ...prev, due: prev.due.map(it => it.id === id ? { ...it, declared: true } : it) } : prev);
  };

  const copyText = async (key: string, value: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(c => (c === key ? null : c)), 1800);
      return true;
    } catch { return false; /* ο χρήστης μπορεί να αντιγράψει χειροκίνητα */ }
  };
  /**
   * Αντιγράφει ό,τι θέλει η τράπεζα (κινητό ή IBAN) και αφήνει το «Πλήρωσα»
   * επόμενο βήμα. Αν ο περιηγητής αρνηθεί, τα στοιχεία έρχονται στην οθόνη: στο
   * κινητό είναι η επόμενη κάρτα, στον υπολογιστή η δεξιά.
   */
  const startPay = async (id: string, way: 'iris' | 'iban', value: string) => {
    setPayId(id);
    if (await copyText(way, value)) { setStartedId(id); return; }
    const el = document.getElementById('portal-pay');
    el?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    el?.focus({ preventScroll: true });
  };
  const copyIban = (iban: string) => copyText('iban', iban.replace(/\s+/g, '').toUpperCase());

  // ΜΟΝΟ Ο,ΤΙ ΔΕΧΕΤΑΙ Ο ΧΩΡΟΣ ΤΩΝ ΦΩΤΟΓΡΑΦΙΩΝ (lib/portal/photos.ts). Πριν, το
  // `image/*` άφηνε AVIF ή BMP να μπουν και η επιβεβαίωση έλεγε «μάλλον λόγω
  // σύνδεσης» για φωτογραφία που δεν θα ανέβαινε ποτέ.
  const onPickFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? []);
    e.target.value = '';
    const { take, note } = screenPhotos(photos.length, list, PHOTO_MAX_COUNT);
    // ΚΑΘΕ ΦΩΤΟΓΡΑΦΙΑ ΞΑΝΑΖΩΓΡΑΦΙΖΕΤΑΙ ΣΤΗ ΣΥΣΚΕΥΗ (lib/portal/photoPrep.ts):
    // τα πρώτα bytes λένε αν είναι εικόνα, το canvas σβήνει EXIF και GPS. Ο,τι
    // δεν ανοίγει δεν ανεβαίνει ακατέργαστο.
    setPreparing(true);
    const ready: File[] = [];
    let miss: 'notImage' | 'unreadable' | 'size' | null = null;
    for (const i of take) {
      const r = await preparePhoto(list[i]).catch(() => ({ reason: 'unreadable' as const }));
      if ('file' in r) ready.push(r.file);
      else miss = miss === 'notImage' ? miss : r.reason;
    }
    setPreparing(false);
    // προεπισκόπηση-blob: δεν κατεβάζει τίποτα. Η διεύθυνση ανακαλείται όταν
    // αφαιρεθεί η φωτογραφία ή σταλεί το αίτημα.
    setPhotos(prev => [...prev, ...ready.map(file => ({ file, url: URL.createObjectURL(file) }))]);
    const tooBig = (E ? E.tooLarge : `Φωτογραφίες πάνω από ${PHOTO_MAX_MB} MB δεν προστέθηκαν.`).replace('{n}', String(PHOTO_MAX_MB));
    setPhotoNote(miss === 'notImage' ? (E ? E.photoNotImage : PHOTO_SAY.notImage)
      : miss === 'unreadable' ? (E ? E.photoUnreadable : PHOTO_SAY.unreadable)
      : miss === 'size' ? tooBig
      : note === 'max' ? (E ? E.maxPhotos : `Έως ${PHOTO_MAX_COUNT} φωτογραφίες.`).replace('{n}', String(PHOTO_MAX_COUNT))
      : note === 'type' ? (E ? E.imagesOnly : 'Μόνο φωτογραφίες JPEG, PNG, WEBP, HEIC ή GIF.')
      : note === 'size' ? tooBig
      : '');
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((_, i) => i !== index);
    });
    setPhotoNote('');
  };

  /**
   * Μία φωτογραφία: άδεια από τον διακομιστή, μετά ανέβασμα στη διεύθυνση που
   * υπέγραψε. Το `stop` σημαίνει ότι ο κωδικός δεν περνά: κάθε επόμενη
   * προσπάθεια θα μετρούσε ως αποτυχία στο κλείδωμα, άρα σταματάμε αμέσως.
   */
  const uploadPhoto = async (f: File): Promise<{ path: string } | { stop: 'pin' | 'locked' } | { lost: 'limit' | 'net' }> => {
    let res: Response;
    try {
      res = await fetch('/api/portal/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, pin: okPin, name: f.name, type: f.type, size: f.size }),
      });
    } catch { return { lost: 'net' }; }
    const body = await res.json().catch(() => ({})) as { path?: string; uploadToken?: string; reason?: string };
    if (body.reason === 'pin' || body.reason === 'locked') return { stop: body.reason };
    if (body.reason === 'rate_limited') return { lost: 'limit' };
    if (!res.ok || !body.path || !body.uploadToken) return { lost: 'net' };
    const up = await supabase.storage.from('maintenance-photos').uploadToSignedUrl(body.path, body.uploadToken, f, { contentType: f.type });
    return up.error ? { lost: 'net' } : { path: body.path };
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setSending(true);
    // ═════════════════════════════════════════════════════════════════════
    // Η ΦΩΤΟΓΡΑΦΙΑ ΠΟΥ ΔΕΝ ΑΝΕΒΑΙΝΕΙ ΔΕΝ ΠΕΤΙΕΤΑΙ ΣΙΩΠΗΛΑ
    // ─────────────────────────────────────────────────────────────────────
    // Η φωτογραφία είναι το τεκμήριο: απ' αυτήν κρίνεται ποιος πληρώνει τη
    // ζημιά και τι επιστρέφεται από την εγγύηση. Δύο προσπάθειες, μετά
    // αλήθεια: το αίτημα φεύγει ούτως ή άλλως, αλλά η επιβεβαίωση λέει πόσες
    // φωτογραφίες δεν έφτασαν. Η δεύτερη προσπάθεια παίρνει ΝΕΑ άδεια και άρα
    // νέα διαδρομή από το /api/portal/upload-url.
    const urls: string[] = [];
    let lost = 0;
    let limitHit = false;
    for (const { file } of photos) {
      let r = await uploadPhoto(file);
      if ('lost' in r && r.lost === 'net') r = await uploadPhoto(file);
      if ('stop' in r) {
        setSending(false);
        setErr(writeMsg(r.stop, '', '', '', ''));
        return;
      }
      if ('lost' in r) { lost++; if (r.lost === 'limit') limitHit = true; continue; }
      // Το bucket είναι ιδιωτικό: αποθηκεύουμε το PATH, όχι public URL. Ο
      // ιδιοκτήτης το υπογράφει (signed URL) όταν το βλέπει.
      urls.push(r.path);
    }
    const res = await callPortalWrite(rpc, 'submit_maintenance_request', {
      p_token: token, p_title: title.trim(), p_description: desc.trim(), p_contact: contact.trim(), p_photos: urls,
    }, okPin);
    setSending(false);
    const outcome = portalWriteOutcome(res);
    if (outcome !== 'ok') {
      setErr(writeMsg(outcome, 'Το αίτημα δεν στάλθηκε. Νέα προσπάθεια σε λίγο.', E?.requestFailed ?? '', PORTAL_SAY.requestLimit, E?.requestLimit ?? ''));
      return;
    }
    // Ο ιδιοκτήτης το μαθαίνει στο τηλέφωνο. Αν δεν φύγει, το αίτημα έχει ήδη γραφτεί.
    void fetch('/api/portal/upload-url', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ op: 'request', token }),
    }).catch(() => {});
    photos.forEach(p => URL.revokeObjectURL(p.url));
    setPhotos([]); setPhotoNote('');
    setLostPhotos(lost);
    setPhotoLimitHit(limitHit);
    // Το νέο αίτημα φαίνεται αμέσως στη λίστα, χωρίς ανανέωση.
    setRec(r => ({ ...r, requests: [{ title: title.trim(), status: 'new', created_at: new Date().toISOString(), in_progress_at: null, resolved_at: null }, ...r.requests] }));
    setSent(true); setTitle(''); setDesc(''); setContact('');
  };

  // ΔΕΥΤΕΡΟ ΑΙΤΗΜΑ ΧΩΡΙΣ ΝΕΑ ΦΟΡΤΩΣΗ. Σε σύνδεσμο με κωδικό η ανανέωση της
  // σελίδας σημαίνει να ξαναγραφτεί ο κωδικός.
  const newRequest = () => { setSent(false); setLostPhotos(0); setPhotoLimitHit(false); setErr(''); };

  /**
   * Η ΓΡΑΜΜΗ ΠΟΥ ΔΕΝ ΕΧΕΙ ΤΙΜΗ ΔΕΝ ΓΡΑΦΕΤΑΙ. Ενα «Μηνιαίο ενοίκιο 0,00€» είναι
   * ΔΗΛΩΣΗ προς τον ενοικιαστή, όχι κενό πεδίο του ιδιοκτήτη.
   */
  const fact = (k: string, v: number | string | null, fmt: (x: never) => string): [string, string] | null =>
    v == null || v === '' || v === 0 ? null : [k, fmt(v as never)];

  /** Το ποσό με τη μονάδα μικρότερη και πιο ανοιχτή, όπως στην αρχική. */
  const bigAmount = (n: number) => {
    const a = splitAmount(money(n));
    return (
      <p className="tp-amount">
        {a.before && a.unit && <span>{a.unit}</span>}
        <b>{a.figure}</b>
        {!a.before && a.unit && <span>{a.unit}</span>}
      </p>
    );
  };

  /** Μια γραμμή με αντιγραφή, ίδια με τις γραμμές της κάρτας πληρωμής. */
  const copyRow = (key: string, k: string, shown: ReactNode, onCopy: () => void, num: boolean) => (
    <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between', padding: '10px 0', borderTop: key === 'name' ? 'none' : '1px solid var(--border-subtle)' }}>
      <div style={{ minWidth: 0, flex: 1 }}>
        <dt style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 2 }}>{k}</dt>
        <dd style={{ margin: 0, fontSize: 15, fontWeight: 600, overflowWrap: 'anywhere', fontVariantNumeric: num ? 'tabular-nums' : undefined }}>{shown}</dd>
      </div>
      <IconBtn size="md" onClick={onCopy} label={`${copied === key ? (E ? E.copied : 'Αντιγράφηκε') : (E ? E.copy : 'Αντιγραφή')}: ${k}`}>
        {copied === key ? <Check size={18} aria-hidden="true" style={{ color: 'var(--positive)' }} /> : <Copy size={18} aria-hidden="true" />}
      </IconBtn>
    </div>
  );

  return (
    <div className="tp-page">
      <style>{STYLES}</style>
      <header className="tp-bar">
        <div className="tp-wrap">
          <BrandMark />
          {/* Τίτλος σελίδας: η πλοήγηση ανά επικεφαλίδα προσγειώνεται εδώ. */}
          <h1>{E ? E.title : 'Πύλη ενοικιαστή'}</h1>
          {/* Η ΓΛΩΣΣΑ ΑΛΛΑΖΕΙ ΣΤΗΝ ΙΔΙΑ ΔΙΕΥΘΥΝΣΗ: ο σύνδεσμος είναι το κλειδί. */}
          <LangSwitcher place="bar" here={E ? 'en' : 'el'} />
        </div>
      </header>

      <main className="tp-wrap">
        {state === 'loading' && <div role="status" style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: 60 }}>{L ? L.loading : 'Φόρτωση…'}</div>}

        {state === 'notfound' && (
          <div className="tp-card tp-gate">
            <div className="tp-gate-icon" aria-hidden="true"><Link2Off size={20} /></div>
            <h2>{L ? L.notFoundTitle : LINK_SAY.notFoundTitle}</h2>
            {/* ΑΝΑΚΛΗΜΕΝΟΣ Ή ΑΝΥΠΑΡΚΤΟΣ ΛΕΓΟΝΤΑΙ ΙΔΙΑ. Η portal_meta γυρίζει
                `found: false` και στα δύο: το κουπόνι που ανακλήθηκε σβήνεται
                από τη βάση. Κι αν μπορούσε να τα ξεχωρίσει, θα έλεγε σε όποιον
                μαντεύει κουπόνια ποιο υπήρξε κάποτε. */}
            <p className="tp-note" style={{ margin: 0 }}>{E ? E.notFoundBody : 'Νέος σύνδεσμος δίνεται από τον ιδιοκτήτη.'}</p>
          </div>
        )}

        {/* Εδώ η βάση δεν απάντησε, οπότε για τον σύνδεσμο δεν ξέρουμε τίποτα
            (lib/portal/linkLoad.ts). Το κουμπί ξαναρωτά ΤΟΝ ΙΔΙΟ σύνδεσμο. */}
        {state === 'offline' && (
          <div className="tp-card tp-gate">
            <h2>{L ? L.offlineTitle : LINK_SAY.offlineTitle}</h2>
            <p className="tp-note" style={{ margin: 0 }}>{L ? L.offlineBody : LINK_SAY.offlineBody}</p>
            <div className="tp-gate-act"><Btn variant="primary" field onClick={() => setTries(t => t + 1)}>{L ? L.retry : LINK_SAY.retry}</Btn></div>
          </div>
        )}

        {state === 'locked' && (
          <div className="tp-card tp-gate">
            <div className="tp-gate-icon" aria-hidden="true"><Lock size={20} /></div>
            <h2 id="portal-pin-title">{E ? E.pinTitle : 'Απαιτείται κωδικός'}</h2>
            <p className="tp-note" style={{ margin: 0 }}>{E ? E.pinBody : 'Ο κωδικός δίνεται από τον ιδιοκτήτη.'}</p>
            <form onSubmit={e => { e.preventDefault(); void submitPin(); }}>
              <input
                id="portal-pin"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={12}
                autoFocus
                value={pin}
                onChange={e => { setPin(e.target.value); if (pinErr) setPinErr(''); }}
                // Το όνομα του πεδίου είναι ο τίτλος της κάρτας («Απαιτείται κωδικός»).
                aria-labelledby="portal-pin-title"
                aria-invalid={pinErr ? true : undefined}
                className="tp-field tp-pin"
                // Το αραίωμα είναι για τα ψηφία· σε κενό πεδίο δεν χρειάζεται.
                style={{ letterSpacing: pin ? '0.3em' : undefined }}
              />
              {pinErr && <div role="alert"><InfoBanner tone="negative">{pinErr}</InfoBanner></div>}
              <Btn variant="primary" field type="submit" disabled={pinChecking || !pin.trim()}>{pinChecking ? (E ? E.pinChecking : 'Έλεγχος…') : (E ? E.pinEnter : 'Είσοδος')}</Btn>
            </form>
          </div>
        )}

        {state === 'ok' && data && (() => {
          // Στη βάση ζει το κλειδί («apartment»)· ο ενοικιαστής διαβάζει τη λέξη.
          const typeText = data.property.type ? (E ? E.types[data.property.type] ?? data.property.type : propertyTypeLabel(data.property.type)) : '';
          const due = owes(data);
          const link = payLink(data.payment_link);
          // Ο IBAN της πύλης: του ενοικιαστή αν τον έγραψε ο ιδιοκτήτης, αλλιώς ο
          // λογαριασμός είσπραξης του ιδιοκτήτη (rent_payee).
          const iban = data.payee?.iban || data.tenant.rent_iban;
          const beneficiary = data.payee?.beneficiary || null;
          // Ποτέ δηλωμένος μήνας στα στοιχεία πληρωμής (payTarget, lib/portal/view.ts).
          const payItem = due ? payTarget(data.due, payId) : null;
          const today = athensToday();
          const many = data.due.length > 1;
          const head = dueHeadline(data.due);
          // Ο σύνδεσμος του παρόχου ζει στην κάρτα της οφειλής· ο IBAN μένει πάντα, για πάγια εντολή.
          const hasPay = !!iban;
          // Με οφειλή και τρόπο πληρωμής, δεξιά πάνε τα στοιχεία πληρωμής και από
          // κάτω η φόρμα βλάβης με τη λίστα των αιτημάτων. Αλλιώς δεξιά πάνε
          // μηνύματα, φόρμα, αιτήματα και μίσθωση. Οι στήλες ζυγίζουν και η φόρμα
          // μένει πάντα πάνω από τα αιτήματα που γέννησε (φάση 2).
          const payRight = due && head.amount > 0 && hasPay;
          // Καθυστερεί (κόκκινο), Δηλώθηκε (ουδέτερο, περιμένει τον ιδιοκτήτη),
          // Εκκρεμεί (πορτοκαλί, μέσα στην προθεσμία), Πληρωμένο (πράσινο). Το
          // μπλε μένει μόνο για το κύριο κουμπί.
          const chip = (st: DueState) => st === 'late'
            ? <Badge tone="negative">{E ? E.statusLate : 'Καθυστερεί'}</Badge>
            : st === 'declared' ? <Badge tone="neutral">{E ? E.statusDeclared : 'Δηλώθηκε'}</Badge>
            : <Badge tone="warning">{E ? E.statusDue : 'Εκκρεμεί'}</Badge>;
          const overall = due ? overallState(data.due, today) : null;
          const only = due && !many ? data.due[0] : null;
          const rows = [
            fact(E ? E.rent : 'Μηνιαίο ενοίκιο', data.tenant.rent, money),
            fact(E ? E.leaseStart : 'Έναρξη', data.tenant.lease_start, day),
            fact(E ? E.leaseEnd : 'Λήξη', data.tenant.lease_end, day),
            fact(E ? E.deposit : 'Εγγύηση', data.tenant.deposit, money),
          ].filter((r): r is [string, string] => r !== null);
          // ΤΑ ΔΥΟ ΚΟΥΜΠΙΑ ΜΙΑΣ ΔΟΣΗΣ: πλήρωσε, μετά «Πλήρωσα». Κύριο είναι το
          // επόμενο βήμα· μετά το πρώτο πάτημα αλλάζει ΜΟΝΟ το χρώμα, ποτέ η θέση:
          // ένα διπλό πάτημα δεν πρέπει να δηλώνει πληρωμή που δεν έγινε.
          const actions = (item: DueItem, lead: boolean) => {
            // Καμία σημείωση ανά μήνα: την κατάσταση τη λέει η ετικέτα «Δηλώθηκε» και το ποσό η γραμμή κάτω από την κορυφή.
            if (item.declared) return null;
            const way = payWay({ link, iris: data.payee?.iris, iban, amount: item.amount });
            const started = startedId === item.id;
            const payTone = lead && !started ? 'primary' : 'secondary';
            const paidTone = started || (lead && !way) ? 'primary' : 'secondary';
            return (
              <>
                <div className="tp-acts">
                  {way === 'link' && link && <Btn variant={payTone} href={link} newTab onClick={() => { setPayId(item.id); setStartedId(item.id); }}>{E ? E.payNow : 'Πληρωμή τώρα'}</Btn>}
                  {(way === 'iris' || way === 'iban') && <Btn variant={payTone} onClick={() => { void startPay(item.id, way, way === 'iris' ? irisMobile(data.payee?.iris) ?? '' : String(iban).replace(/\s+/g, '').toUpperCase()); }}>{way === 'iris' ? (E ? E.payIris : 'Πληρωμή με IRIS') : (E ? E.copyIban : 'Αντιγραφή IBAN')}</Btn>}
                  <Btn variant={paidTone} onClick={() => declarePayment(item.id)} disabled={declareBusyId === item.id}>{declareBusyId === item.id ? (L ? L.sending : 'Αποστολή…') : (E ? E.declare : 'Πλήρωσα')}</Btn>
                </div>
                {/* Η περιοχή υπάρχει από την αρχή, αλλιώς ο αναγνώστης οθόνης δεν λέει την αλλαγή. */}
                <div role="status" className="tp-next">{way === 'link' ? (lead ? (E ? E.payNowNote : 'Μέσω του παρόχου του ιδιοκτήτη.') : '')
                  : started ? (E ? E.next : 'Αντιγράφηκε. Στείλε {x} και μετά πάτησε «Πλήρωσα».').replace('{x}', money(item.amount)) : ''}</div>
              </>
            );
          };

          const moneyCard = (
            <section key="money" data-section="money" className="tp-card" aria-labelledby="portal-due" style={{ order: 1 }}>
              <div className="tp-head">
                <h3 id="portal-due" className="tp-k" style={{ margin: 0, fontWeight: 500 }}>{E ? E.due : 'Οφειλή'}</h3>
                {due ? overall && chip(overall) : <Badge tone="positive">{E ? E.noDue : 'Καμία οφειλή'}</Badge>}
              </div>
              {/* ΧΩΡΙΣ ΟΦΕΙΛΗ ΓΡΑΦΕΤΑΙ «ΚΑΜΙΑ ΟΦΕΙΛΗ» ΚΑΙ ΤΟ ΜΗΔΕΝ, ΟΧΙ ΚΕΝΟ. Το
                  ποσό βγαίνει από τον μορφοποιητή, όπως κάθε άλλο ποσό. */}
              {/* Η ΚΟΡΥΦΗ ΓΡΑΦΕΙ ΟΣΑ ΜΕΝΟΥΝ ΝΑ ΠΛΗΡΩΘΟΥΝ. Το `total_due` μετρά και
                  ό,τι ο ενοικιαστής δήλωσε ότι πλήρωσε· εκείνο λέγεται χωριστά. */}
              {bigAmount(due ? head.amount : 0)}
              {due && head.declared && (
                /* ΚΟΜΜΑΤΙΑ ΜΕ ΤΕΛΕΙΑ ΠΟΥ ΔΕΝ ΜΕΝΕΙ ΠΟΤΕ ΣΤΗΝ ΑΚΡΗ (.tp-dots). Κάθε κομμάτι
                   ολόκληρο· η τελεία του κάθεται στο κενό αριστερά του, οπότε του
                   πρώτου κάθε γραμμής πέφτει έξω από το κουτί και κόβεται. Ο
                   αναγνώστης οθόνης δεν τη διαβάζει. */
                <div className="tp-note tp-dots" style={{ marginTop: 4 }}>
                  <span>{declaredParts(head.declared, money, monthOf, E ? E.awaitingOwner : '{x} δηλώθηκε · περιμένει επιβεβαίωση')
                    .map(part => <span key={part}>{part}</span>)}</span>
                </div>
              )}
              {/* Με μία δόση: μήνας και λήξη σε μία γραμμή, τα κουμπιά αμέσως από
                  κάτω. Ο μήνας δεν ξαναγράφεται πουθενά. Δηλωμένη, ο μήνας μπαίνει
                  στη γραμμή από πάνω, χωρίς λήξη. */}
              {only && !only.declared && <div className="tp-note" style={{ marginTop: 4 }}>{monthOf(only.month, only.year)}{only.due_date ? ` · ${E ? E.dueBy : 'Λήξη'} ${day(only.due_date)}` : ''}</div>}
              {only && actions(only, true)}
              {due && many && (
                <div className="tp-months">
                  {data.due.map(item => (
                    <div key={item.id} className="tp-month">
                      <div className="tp-mhead">
                        <span className="tp-mname">{monthOf(item.month, item.year)}</span>
                        <span className="tp-num" style={{ fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap' }}>{money(item.amount)}</span>
                      </div>
                      <div className="tp-mmeta">{chip(dueState(item, today))}<span>{E ? E.dueBy : 'Λήξη'} {day(item.due_date)}</span></div>
                      {actions(item, item.id === payItem?.id)}
                    </div>
                  ))}
                </div>
              )}
              {declareErr && <div role="alert" style={{ marginTop: 12 }}><InfoBanner tone="negative">{declareErr}</InfoBanner></div>}
            </section>
          );

          // ═══ «ΠΛΗΡΩΜΗ» ═══════════════════════════════════════════════════════
          // Τα στοιχεία
          // της τράπεζας (IBAN, αιτιολογία RF, QR) ως κείμενο. Καμία επεξεργασία
          // πληρωμής εδώ: τα χρήματα πάνε από την τράπεζα του ενοικιαστή στον
          // λογαριασμό του ιδιοκτήτη. Ο λογαριασμός μένει και χωρίς οφειλή, για
          // πάγια εντολή. Με πολλές δόσεις, ο μήνας γράφεται στην ετικέτα.
          const payCard = hasPay ? (
            <section key="pay" data-section="pay" className="tp-card tp-pay" id="portal-pay" tabIndex={-1} aria-labelledby="portal-pay-cap" style={{ order: 2 }}>
              <h3 id="portal-pay-cap" className="tp-cap" style={{ margin: 0 }}>{E ? E.payMethod : 'Πληρωμή'}{many && payItem ? ` · ${monthOf(payItem.month, payItem.year)}` : ''}</h3>
              {iban && payItem && (
                <PayRent iris={data.payee?.iris} iban={iban} beneficiary={beneficiary} amount={payItem.amount} amountText={money(payItem.amount)}
                  rf={rentRf(payItem.id, payItem.year, payItem.month)} period="" primary={false}
                  w={E ? { qrHint: E.qrHint, qrAlt: E.qrAlt, beneficiary: E.beneficiary, iban: 'IBAN', amount: E.amount,
                    reference: E.reference, referenceNote: E.referenceNote, copy: E.copy, copied: E.copied,
                    copyAll: E.copyAll, copiedAll: E.copiedAll, share: E.share, way: E.way, phone: E.irisPhone,
                    irisHow: E.irisHow, irisLimit: E.irisLimit.replace('{x}', money(IRIS_DAY_MAX)), standing: E.standing } : undefined} />
              )}
              {iban && !payItem && (
                <dl style={{ margin: 0 }}>
                  {beneficiary && copyRow('name', E ? E.beneficiary : 'Δικαιούχος', beneficiary, () => { void copyText('name', beneficiary.trim()); }, false)}
                  {copyRow('iban', 'IBAN', ibanShown(iban), () => { void copyIban(iban); }, true)}
                </dl>
              )}
            </section>
          ) : null;

          const requestCard = (
            <section key="request" data-section="request" className="tp-card" ref={requestRef} id="portal-request" style={{ scrollMarginTop: 16, order: 5 }}>
                <Disclosure heading={2} summary={E ? E.requestTitle : 'Βλάβη ή αίτημα'} open={reqOpen || sent} onToggle={setReqOpen}>
                {sent ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
                    <div role="status" style={{ alignSelf: 'stretch' }}><InfoBanner tone="positive">
                      <strong style={{ color: 'var(--text-primary)' }}>{E ? E.sent : 'Το αίτημα στάλθηκε.'}</strong>
                      {/* Η ΕΠΙΒΕΒΑΙΩΣΗ ΛΕΕΙ ΚΑΙ ΤΙ ΔΕΝ ΕΓΙΝΕ: ένα «στάλθηκε» που κρύβει
                          τις φωτογραφίες που χάθηκαν είναι χειρότερο από σφάλμα. */}
                      {lostPhotos > 0 && (
                        <div style={{ marginTop: 8, fontWeight: 500, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                          {E ? (photoLimitHit
                            ? `${(lostPhotos === 1 ? E.photosLostOne : E.photosLostMany).replace('{n}', String(lostPhotos))} ${E.photoLimit}`
                            : `${(lostPhotos === 1 ? E.photosLostNetOne : E.photosLostNetMany).replace('{n}', String(lostPhotos))} ${E.photosResend}`)
                          : photoLimitHit
                            ? `${lostPhotos === 1 ? 'Μία φωτογραφία δεν ανέβηκε' : `${lostPhotos} φωτογραφίες δεν ανέβηκαν`}. ${PORTAL_SAY.photoLimit}`
                            : `${lostPhotos === 1 ? 'Μία φωτογραφία δεν ανέβηκε' : `${lostPhotos} φωτογραφίες δεν ανέβηκαν`}. Στέλνονται ξανά με νέο αίτημα.`}
                        </div>
                      )}
                    </InfoBanner></div>
                    <Btn variant="secondary" onClick={newRequest}>{E ? E.newRequest : 'Νέο αίτημα'}</Btn>
                  </div>
                ) : (
                  <form onSubmit={submit} className="tp-form">
                    <div><label htmlFor="portal-title" className="tp-label">{E ? E.subject : 'Θέμα'}</label><input id="portal-title" required value={title} onChange={e => setTitle(e.target.value)} placeholder={E ? E.subjectPlaceholder : 'Διαρροή στο μπάνιο'} className="tp-field" /></div>
                    <div><label htmlFor="portal-desc" className="tp-label">{E ? E.description : 'Περιγραφή'}</label><textarea id="portal-desc" value={desc} onChange={e => setDesc(e.target.value)} placeholder={E ? E.descriptionPlaceholder : 'Τι συμβαίνει και από πότε'} rows={4} className="tp-field" style={{ resize: 'vertical' }} /></div>
                    {/* Πληκτρολόγιο τηλεφώνου και αυτόματη συμπλήρωση: ένα πάτημα στο κινητό. */}
                    <div><label htmlFor="portal-contact" className="tp-label">{E ? E.phone : 'Τηλέφωνο (προαιρετικό)'}</label><input id="portal-contact" type="tel" inputMode="tel" autoComplete="tel" value={contact} onChange={e => setContact(e.target.value)} placeholder="69XXXXXXXX" className="tp-field" /></div>

                    <div>
                      <span className="tp-label">{E ? E.photos : 'Φωτογραφίες (προαιρετικό)'}</span>
                      <label className="po-file-pick" aria-busy={preparing || undefined} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, boxSizing: 'border-box', background: 'var(--bg-base)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', fontSize: 14, fontWeight: 600, borderRadius: T.radius.chip, padding: '9px 14px', cursor: preparing || photos.length >= PHOTO_MAX_COUNT ? 'not-allowed' : 'pointer', opacity: preparing || photos.length >= PHOTO_MAX_COUNT ? 0.6 : 1, fontFamily: 'inherit' }}>
                        {E ? E.addPhotos : 'Προσθήκη φωτογραφιών'}
                        <input type="file" accept={PHOTO_TYPES.join(',')} multiple aria-label={E ? E.photosLabel : 'Φωτογραφίες του προβλήματος'} disabled={preparing || photos.length >= PHOTO_MAX_COUNT} onChange={e => { void onPickFiles(e); }} className="sr-only" />
                      </label>
                      {photos.length > 0 && (
                        <div className="tp-thumbs">
                          {photos.map((p, i) => (
                            <div key={p.url} className="tp-thumb">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={p.url} alt={E ? E.photoPreview : 'Προεπισκόπηση φωτογραφίας'} />
                              {/* Μένει χειροποίητο: κύκλος πάνω σε μικρογραφία 76×76. Το
                                  IconBtn γίνεται 44 στο δάχτυλο και θα σκέπαζε τη φωτογραφία.
                                  Τα 24 είναι το ελάχιστο του WCAG 2.5.8 (ήταν 20). */}
                              <button
                                type="button"
                                aria-label={E ? E.removePhoto : 'Αφαίρεση φωτογραφίας'}
                                onClick={() => removePhoto(i)}
                                style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: T.radius.pill, border: 'none', background: 'var(--bg-base)', color: 'var(--text-primary)', fontSize: 16, lineHeight: 1, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'inherit', boxShadow: 'var(--elev-1)' }}
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      {photoNote && <div role="status" className="tp-note" style={{ fontSize: 12, marginTop: 8 }}>{photoNote}</div>}
                    </div>

                    {err && <div role="alert"><InfoBanner tone="negative">{err}</InfoBanner></div>}
                    {/* Δευτερεύον: η κύρια κίνηση της πύλης είναι η πληρωμή. */}
                    <Btn variant="secondary" size="lg" type="submit" disabled={sending || preparing || !title.trim()}>{sending ? (L ? L.sending : 'Αποστολή…') : (E ? E.send : 'Αποστολή αιτήματος')}</Btn>
                  </form>
                )}
                </Disclosure>
            </section>
          );

          // ═══ ΦΑΣΗ 2: ΠΛΗΡΩΜΕΣ, ΜΗΝΥΜΑΤΑ, ΑΙΤΗΜΑΤΑ, ΕΓΓΡΑΦΑ ════════════════════
          // Ίδιο σχήμα με τις κάρτες πάνω: στο κινητό η σειρά βγαίνει από το
          // `order`, στον υπολογιστή από τη στήλη.
          const extra = leaseExtraRows({ deposit: rec.deposit, contact: rec.contact, en: R?.records, money, short: grDate });
          const historyCard = <PaidHistory key="history" order={3} paid={rec.paid} due={data.due} en={R?.records} receiptWords={R?.receipt} money={money} short={grDate} monthOf={monthOf}
            receiptCtx={{ propertyName: data.property.name, address: data.property.address, tenantName: data.tenant.name, landlord: data.payee?.beneficiary || data.landlord || null }} />;
          const messagesCard = <OwnerMessages key="messages" order={4} messages={rec.messages} en={R?.records} short={grDate} />;
          const statusCard = <RequestStatus key="requests" order={6} requests={rec.requests} en={R?.records} short={grDate} />;
          const docsCard = <SharedDocs key="documents" order={7} documents={rec.documents} token={token} pin={okPin} en={R?.records} short={grDate} />;

          // ═══ Η ΜΙΣΘΩΣΗ, ΓΙΑ ΑΝΑΦΟΡΑ ═════════════════════════════════════════
          // Τελευταία, γιατί δεν ζητά καμία κίνηση. Οι γραμμές χωρίς τιμή δεν
          // γράφονται.
          const leaseCard = (
            <section key="lease" data-section="lease" className="tp-card" aria-labelledby="portal-lease" style={{ order: 8 }}>
              <h2 id="portal-lease" className="tp-cap">{E ? E.lease : 'Μίσθωση'}</h2>
              {rows.length + extra.length > 0 ? (
                <dl style={{ margin: 0 }}>
                  {rows.map(([k, v]) => (
                    <div key={k} className="tp-row"><dt className="tp-k">{k}</dt><dd className="tp-v" style={{ margin: 0 }}>{v}</dd></div>
                  ))}
                  {extra.map(x => (
                    <div key={x.key} className="tp-row"><dt className="tp-k">{x.k}</dt><dd className="tp-v" style={{ margin: 0 }}>{x.v}</dd></div>
                  ))}
                </dl>
              ) : (
                <div className="tp-note">{E ? E.noLease : 'Τα στοιχεία της μίσθωσης δεν έχουν συμπληρωθεί.'}</div>
              )}
            </section>
          );

          return (
            <>
              {/* ═══ ΠΟΙΟ ΣΠΙΤΙ, ΠΡΙΝ ΑΠΟ ΚΑΘΕ ΠΟΣΟ ═══════════════════════════════
                  Ταυτότητα, όχι ενότητα: χωρίς κάρτα. Δίπλα, η δεύτερη δουλειά
                  της πύλης (βλάβη) με ένα πάτημα, σε κάθε πλάτος. */}
              <section data-section="place" className="tp-place">
                <div style={{ minWidth: 0 }}>
                  <h2>{data.property.name || (E ? E.property : 'Ακίνητο')}</h2>
                  {(typeText || data.property.address) && (
                    <div className="tp-sub">{[typeText, data.property.address].filter(Boolean).join(' · ')}</div>
                  )}
                </div>
                <Btn variant="secondary" onClick={openRequest} expanded={reqOpen} controls="portal-request">{E ? E.reportFault : 'Αναφορά βλάβης'}</Btn>
              </section>

              {/* Στο κινητό οι δύο στήλες γίνονται `display: contents` και η σειρά
                  βγαίνει από το `order` κάθε κάρτας: οφειλή, πληρωμή, αίτημα, μίσθωση. */}
              <div className="tp-grid">
                {payRight ? (
                  <>
                    <div className="tp-col">{moneyCard}{messagesCard}{historyCard}{docsCard}{leaseCard}</div>
                    <div className="tp-col">{payCard}{requestCard}{statusCard}</div>
                  </>
                ) : (
                  <>
                    <div className="tp-col">{moneyCard}{payCard}{historyCard}{docsCard}</div>
                    <div className="tp-col">{messagesCard}{requestCard}{statusCard}{leaseCard}</div>
                  </>
                )}
              </div>
            </>
          );
        })()}

        {/* Η υπογραφή ανοίγει την αρχική (30/12/2026): ο ενοικιαστής που έχει και δικό του
            ακίνητο δεν είχε πού να πατήσει. */}
        <div className="tp-foot"><a href={L ? '/en' : '/'} target="_blank" rel="noopener noreferrer">{L ? L.poweredBy : 'Με το PROPERWISE'}</a> · <a href={L ? '/en/privacy' : '/privacy'} target="_blank" rel="noopener noreferrer">{L ? L.privacy : 'Απόρρητο'}</a></div>
      </main>
    </div>
  );
}

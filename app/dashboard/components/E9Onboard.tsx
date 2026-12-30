'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ: ΑΠΟ ΕΝΑ ΕΓΓΡΑΦΟ ΣΕ ΤΑΚΤΟΠΟΙΗΜΕΝΑ ΑΚΙΝΗΤΑ, ΣΕ ΤΡΕΙΣ ΟΘΟΝΕΣ (v5)
// ─────────────────────────────────────────────────────────────────────────
// Ροή σε όλη την οθόνη, χωρίς τη μπάρα της εφαρμογής: πάνω πίσω, πρόοδος σε
// τρία τμήματα και «Αργότερα». Μία στήλη έως 420· στον υπολογιστή μέσα σε κάρτα.
//   1. «Πρόσθεσε το πρώτο σου ακίνητο»: δύο ισότιμες κάρτες (26/12/2026), η
//      διεύθυνση και το Ε9. Η διεύθυνση γίνεται ένα ακίνητο χωρίς έγγραφο. Το PDF
//      του Ε9 διαβάζεται στη συσκευή (myaadeRead.ts)· η ανάγνωση φαίνεται μέσα
//      στο ίδιο βήμα, με το αρχείο του χρήστη και τρία σημεία από το έγγραφο.
//      Από τη διεύθυνση ανοίγει και ο πλήρης οδηγός.
//   2. «Αυτά βρήκαμε»: ΟΛΑ τα ακίνητα σε μία οθόνη, με μία ερώτηση το καθένα.
//      Η πρώτη απάντηση συμπληρώνει όσα δεν έχουν ακόμη (`pickAndFill`) και
//      φαίνεται επιλεγμένη πάνω τους, οπότε όταν όλα κάνουν το ίδιο αρκεί ένα
//      πάτημα. ΤΙΠΟΤΑ ΔΕΝ ΓΡΑΦΕΤΑΙ ΠΡΙΝ ΑΠΟ ΤΟ «Συνέχεια».
//   3. «Τα ακίνητά σου»: ΕΝΦΙΑ, επόμενη προθεσμία και το πολύ τρία πρώτα βήματα
//      (lib/onboarding/firstLook.ts). Κανένας αριθμός με το χέρι. Ενα από τα
//      βήματα είναι η σύνδεση myDATA, όταν είναι ανοιχτή· ανοίγει εδώ, κάτω από
//      τη λίστα και δεν κρατά κανέναν: «Άνοιξε τον πίνακά σου» είναι πάντα εκεί.
//
// ΜΕΤΡΗΜΕΝΟ (e2e-tria-klik, δουλειά «first», δύο ακίνητα): πριν 5 πατήματα και
// 4+N οθόνες (καλωσόρισμα, ανάγνωση, ένα ακίνητο τη φορά, «Έτοιμα.», Επισκόπηση).
// Τώρα 4 πατήματα ως την πρώτη ματιά, σε τρεις οθόνες. Το «Έτοιμα.» έφυγε: η
// τρίτη οθόνη λέει τι έγινε με αριθμούς.
//
// Ο ΛΟΓΑΡΙΑΣΜΟΣ ΜΕΝΕΙ ΠΡΙΝ ΑΠΟ ΤΟ Ε9. Η επιβεβαίωση του email είναι ενεργή
// (docs/security-known-accepted.md §4) και η ροή θέλει συνεδρία για να γράψει.
// Το να κρατηθούν ΑΤΑΚ και διευθύνσεις στον περιηγητή ως την επιστροφή από τη
// Google, πριν από κάθε αποδοχή, δεν έγινε.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, IconBtn, RuntimeImg, lockScroll } from '@/components/Theme';
import { Building2, Check, CheckCircle2, ChevronLeft, ChevronRight, Circle, CircleDashed, FileText, Lock, MapPin, Upload } from 'lucide-react';
import { notifyError } from '@/components/Toast';
import { useAppEn } from '@/lib/i18n/appEn';
import { useLocale } from '@/lib/i18n/useLocale';
import { LOCALE_NAME, type Locale } from '@/lib/i18n/locale';
import { switchAppLocale } from './switchAppLocale';
import { MYAADE_ACCEPT, isPhotoFile } from '@/lib/myaade/accept';
import { freeSlots } from '@/lib/myaade/planLimit';
import { ONBOARD_CHOICES, manualDraft, missingPicks, onboardRows, keepPicks, pickAndFill, type OnboardPicks, type OnboardChoice } from '@/lib/myaade/onboard';
import type { Draft } from '@/lib/myaade/review';
import { plural } from '@/lib/core/greek';
import { fe } from '@/lib/core/format';
import { athensToday } from '@/lib/core/time';
import { track, firstValueProps, PRODUCT_EVENTS } from '@/lib/analytics/events';
import { firstLook, type FirstAction } from '@/lib/onboarding/firstLook';
import { MYDATA_ON } from '@/lib/mydata/flag';
import { ASSISTANT_INITIAL, ASSISTANT_NAME } from '@/lib/assistant/identity';
import { MyaadeSteps, MYAADE_CSS } from './MyaadeSteps';
import { CustomSelect, InfoDot, TextInput } from './UIComponents';
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS, type PropertyType } from '@/lib/property/types';
import type { Failure, ReadStage } from './myaadeRead';
import type { MyAadeImport } from '@/lib/myaade/types';

// Η σύνδεση myDATA κατεβαίνει μόνο όταν ανοίξει και μόνο με τη σημαία.
const MydataConnect = MYDATA_ON ? dynamic(() => import('./MydataConnect'), { ssr: false }) : null;

/** Η απάντηση στο «Τι γίνεται με αυτό σήμερα;». */
// «Βραχυχρόνια», όχι όνομα πλατφόρμας (26/12/2026): ονόματα τρίτων δεν γράφονται στη διεπαφή
// και η ίδια κατάσταση λέγεται έτσι στην υπόλοιπη εφαρμογή.
const USE_EL: Record<OnboardChoice, string> = { rent_long: 'Νοικιάζεται', rent_short: 'Βραχυχρόνια', vacant: 'Κενό', own_use: 'Μένω εκεί' };
/** Τα τρία σημεία της ανάγνωσης. Όχι «ΕΝΦΙΑ»: το Ε9 δεν έχει ποσό ΕΝΦΙΑ και το τσεκάρισμα θα έλεγε ψέματα. */
const FOUND_EL = ['Ακίνητα', 'Τ.μ.', 'Όροφοι'] as const;
// ΜΟΝΟ Η ΕΝΕΡΓΕΙΑ (29/12/2026): η εξήγηση κάτω από καθεμία έκανε τρία βήματα εννέα γραμμές.
const ACTION_EL: Record<FirstAction, string> = {
  tenant: 'Πρόσθεσε ενοικιαστή',
  stays: 'Φέρε τις διαμονές',
  enfia: 'Γράψε τον ΕΝΦΙΑ',
  mydata: 'Σύνδεσε το myDATA',
  scan: 'Σάρωσε έναν λογαριασμό',
};

/** Το κενό ανάμεσα σε δύο τσεκαρίσματα της ανάγνωσης. */
const TICK_MS = 180;

type Step = 'start' | 'reading' | 'choose' | 'saving' | 'look';
type FileView = { name: string; size: number; photo: boolean; url: string | null };
/** Πού πάει ο χρήστης από την τρίτη οθόνη. Χωρίς τιμή: η Επισκόπηση. */
export type FirstGo = 'tenant' | 'stays' | 'edit-enfia' | 'scan';

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
/** «84 KB», «1,2 MB»: με κόμμα, όπως κάθε αριθμός της εφαρμογής. */
const fileSize = (b: number) => b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
const inDaysEl = (d: number) => d === 0 ? 'ΣΗΜΕΡΑ' : d === 1 ? 'ΑΥΡΙΟ' : `ΣΕ ${d}\u00a0ΗΜΕΡΕΣ`;

export default function E9Onboard({ userId, limit, onManual, onUpgrade, onDone, extra }: {
  userId: string;
  /** Το όριο ακινήτων του πακέτου (`propertyLimit`). */
  limit: number;
  /** «Χωρίς Ε9»: ο υπάρχων οδηγός. */
  onManual: (address: string) => void;
  /** Το υπάρχον παράθυρο αναβάθμισης. */
  onUpgrade: () => void;
  /** Μετά την τρίτη οθόνη: το πρώτο νέο ακίνητο και, αν διάλεξε, το βήμα του. */
  onDone: (firstId: string, go?: FirstGo) => void | Promise<void>;
  /** Κάτω από το πρώτο βήμα: τα αιτήματα λογιστή, όταν υπάρχουν. */
  extra?: ReactNode;
}) {
  const E = useAppEn('shell');
  const P = useAppEn('portfolio');
  const W = E?.empty.e9 ?? null;
  const supabase = useMemo(() => createClient(), []);
  const inputId = useId();
  const stepsId = useId();
  const headRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<Step>('start');
  // ΣΕ ΟΛΗ ΤΗΝ ΟΘΟΝΗ ΩΣΠΟΥ ΝΑ ΤΗΝ ΑΦΗΣΕΙ («Αργότερα»). Μετά μένει μέσα στη σελίδα.
  const [focus, setFocus] = useState(true);
  const [showSteps, setShowSteps] = useState(false);
  const [file, setFile] = useState<FileView | null>(null);
  const [stage, setStage] = useState<ReadStage | null>(null);
  const [found, setFound] = useState<(boolean | null)[]>([null, null, null]);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [doc, setDoc] = useState<MyAadeImport | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [picks, setPicks] = useState<OnboardPicks>({});
  const [filledNote, setFilledNote] = useState(false);
  const [drag, setDrag] = useState(false);
  const [mydataOpen, setMydataOpen] = useState(false);
  // Η διεύθυνση του πρώτου δρόμου (`manualDraft`). `null` όσο το πεδίο δεν έχει ανοίξει.
  const [addr, setAddr] = useState<string | null>(null);
  // Ποιος από τους δύο ισότιμους δρόμους είναι ανοιχτός στην πρώτη οθόνη· `null`: δύο κάρτες.
  /** Τι ακίνητο είναι, στον δρόμο της διεύθυνσης: από εδώ βγαίνουν ΕΝΦΙΑ και Ε2. */
  const [propType, setPropType] = useState<PropertyType>('apartment');
  const [way, setWay] = useState<'address' | 'e9' | null>(null);
  const [source, setSource] = useState<'e9' | 'address'>('e9');
  const firstId = useRef<string | null>(null);
  const readSeq = useRef(0);
  // Ο χρόνος ως την αξία μετριέται από την πρώτη οθόνη (`first_value_seen`).
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
    void track(supabase, PRODUCT_EVENTS.onboarding_started);
  }, [supabase]);

  const pickFile = () => document.getElementById(inputId)?.click();
  const full = focus || step !== 'start';

  // Η σελίδα από κάτω δεν κυλά όσο η ροή καλύπτει την οθόνη.
  useEffect(() => (full ? lockScroll() : undefined), [full]);
  // Η μικρογραφία ζει όσο το βήμα· το blob: ελευθερώνεται μαζί της.
  useEffect(() => () => { if (file?.url) URL.revokeObjectURL(file.url); }, [file]);
  // Κάθε νέα οθόνη: η εστίαση στον τίτλο της, ώστε ο αναγνώστης οθόνης να πει πού είμαστε.
  useEffect(() => { if (step === 'choose' || step === 'look') requestAnimationFrame(() => headRef.current?.focus({ preventScroll: true })); }, [step]);

  // Η πρώτη ματιά φάνηκε: ο χρόνος από την πρώτη οθόνη, μία φορά.
  const seen = useRef(false);
  useEffect(() => {
    if (step !== 'look' || seen.current) return;
    seen.current = true;
    void track(supabase, PRODUCT_EVENTS.first_value_seen, firstValueProps({
      seconds: (Date.now() - startedAt.current) / 1000, properties: drafts.filter(d => d.include).length, path: source,
    }));
  }, [step, supabase, drafts, source]);

  const toStart = () => {
    readSeq.current++;
    setFile(null); setStage(null); setDrafts([]); setPicks(p => keepPicks(source, p)); setFilledNote(false); setStep('start');
  };

  // ΤΟ ΚΕΝΟ ΤΗΣ ΛΙΣΤΑΣ ΕΙΝΑΙ ΜΕΤΡΗΜΕΝΟ: η οθόνη φαίνεται μόνο όταν τα ακίνητα
  // φόρτωσαν άδεια (page.tsx), οπότε κάθε ακίνητο του εγγράφου είναι νέο.
  const readFile = async (f: File | undefined) => {
    if (!f) return;
    const seq = ++readSeq.current;
    const photo = isPhotoFile(f);
    // προεπισκόπηση-blob: η μικρογραφία της φωτογραφίας του χρήστη, όχι κατέβασμα.
    setFile({ name: f.name, size: f.size, photo, url: photo ? URL.createObjectURL(f) : null });
    setFailure(null); setStage(null); setFound([null, null, null]); setShowSteps(false); setFocus(true); setStep('reading');
    // Ο αναλυτής και ο αναγνώστης PDF κατεβαίνουν μόνο τώρα: η κενή οθόνη μένει ελαφριά.
    const [{ readMyaadeFile }, { buildDrafts }] = await Promise.all([import('./myaadeRead'), import('@/lib/myaade/review')]);
    const res = await readMyaadeFile(f, s => { if (seq === readSeq.current) setStage(s); });
    if (seq !== readSeq.current) return;
    if (!res.ok) { setFailure(res.failure); setWay('e9'); toStart(); return; }
    const rows = buildDrafts(res.doc, [], freeSlots(limit, 0));
    if (!rows.some(r => r.include)) { setFailure({ title: 'Δεν βρήκαμε ακίνητα', hint: 'Ανέβασε το Ε9 από το myAADE.' }); setWay('e9'); toStart(); return; }
    // ΤΑ ΤΣΕΚ ΕΙΝΑΙ ΑΠΟ ΤΟ ΕΓΓΡΑΦΟ: ό,τι δεν βρέθηκε μένει παύλα, ποτέ τσεκ.
    const marks = [true, rows.some(r => r.sqm.trim() !== ''), rows.some(r => r.floor.trim() !== '')];
    setDrafts(rows);
    if (reducedMotion()) { setFound(marks); await wait(300); }
    else for (let i = 0; i < marks.length; i++) { await wait(TICK_MS); setFound(m => m.map((v, j) => (j === i ? marks[i] : v))); }
    await wait(reducedMotion() ? 0 : 360);
    if (seq !== readSeq.current) return;
    void track(supabase, PRODUCT_EVENTS.e9_parsed, { properties: rows.filter(r => r.include).length });
    setDoc(res.doc); setSource('e9'); setPicks({}); setFilledNote(false); setStep('choose');
  };

  // Η διεύθυνση γίνεται η ίδια κάρτα της δεύτερης οθόνης, χωρίς έγγραφο.
  const fromAddress = () => {
    if (!addr || addr.trim().length < 3) return;
    readSeq.current++;
    setDoc(null); setDrafts([manualDraft(addr)]); setSource('address'); setPicks(p => keepPicks(source, p)); setFilledNote(false); setFailure(null); setStep('choose');
  };

  const shown = drafts.filter(d => d.include);
  const leftOut = drafts.filter(d => !d.include && d.overPlan).length;
  const missing = missingPicks(drafts, picks);
  const ready = shown.length > 0 && missing.length === 0;

  const choose = (key: number, k: OnboardChoice) => {
    if (step !== 'choose') return;
    const r = pickAndFill(drafts, picks, key, k);
    setPicks(r.picks);
    if (r.filled.length) setFilledNote(true);
  };

  const save = async () => {
    if (step !== 'choose' || !ready || (source === 'e9' && !doc)) return;
    setStep('saving');
    // Χωρίς δίκτυο σκάει και η λήψη του κώδικα και η εγγραφή: η οθόνη γυρίζει
    // στην επιλογή αντί να μένει στο «Αποθήκευση…».
    try { await commit(); }
    catch { setStep('choose'); notifyError(W ? W.failed : 'Δεν αποθηκεύτηκε τίποτα. Δοκίμασε ξανά.'); }
  };

  const commit = async () => {
    const { commitImport, commitManual } = await import('@/lib/myaade/commit');
    const rows = onboardRows(drafts, picks);
    if (source === 'address' || !doc) {
      const one = await commitManual(supabase, userId, { ...rows[0], propType });
      if (!one.id) { setStep('choose'); notifyError(one.limit ? (W ? W.notFit(1) : 'Δεν χωρά στο πακέτο.') : (W ? W.failed : 'Δεν αποθηκεύτηκε τίποτα. Δοκίμασε ξανά.')); return; }
      void track(supabase, PRODUCT_EVENTS.property_added, { count: 1 });
      firstId.current = one.id;
      setStep('look');
      return;
    }
    const act = doc.kind === 'enfia_act' && doc.year && doc.total && doc.total > 0;
    const res = await commitImport(supabase, {
      userId, kind: doc.kind, year: doc.year, total: act ? doc.total : null, foundCount: drafts.length,
      rows, known: [], docDate: doc.issueDate ?? athensToday(),
    });
    if (!res.ok || !res.created.length) {
      setStep('choose');
      notifyError(!res.ok && res.reason === 'daily_limit' ? (W ? W.dailyLimit : 'Έφτασες το ημερήσιο όριο εισαγωγών. Δοκίμασε ξανά αργότερα.') : (W ? W.failed : 'Δεν αποθηκεύτηκε τίποτα. Δοκίμασε ξανά.'));
      return;
    }
    for (const f of res.failures) notifyError(f);
    void track(supabase, res.created.length >= 2 ? PRODUCT_EVENTS.second_property_added : PRODUCT_EVENTS.property_added, { count: res.created.length });
    firstId.current = res.created[0];
    setStep('look');
  };

  const finished = useRef(false);
  const finish = (go?: FirstGo) => {
    if (finished.current || !firstId.current) return;
    finished.current = true;
    void onDone(firstId.current, go);
  };

  const input = (
    <input id={inputId} type="file" accept={MYAADE_ACCEPT} className="sr-only" tabIndex={-1}
      aria-label={W ? W.fileLabel : 'Το Ε9, σε PDF ή φωτογραφία'}
      onChange={e => { void readFile(e.target.files?.[0]); e.currentTarget.value = ''; }} />
  );
  // Μόνο οι κανόνες: τα σχόλια των δύο CSS είναι ελληνικά και δεν χρειάζεται να φτάσουν στη σελίδα.
  const css = <style>{(MYAADE_CSS + E9O_CSS).replace(/\/\*[\s\S]*?\*\//g, '')}</style>;
  const n = step === 'look' ? 3 : step === 'choose' || step === 'saving' ? 2 : 1;
  const stepLabel = W ? W.step(n) : `Βήμα ${n} από 3`;

  // Το κέλυφος: πάνω μπάρα (πίσω · πρόοδος · «Αργότερα»), σώμα, κάτω ζώνη.
  const shell = (top: { left?: ReactNode; right?: ReactNode }, body: ReactNode, foot?: ReactNode) => (
    // Τα πρώτα βήματα πάνω στο χαρτί σχεδίου της σύνδεσης (`.po-grid`, app/globals.css
    // «ΤΟ ΠΛΕΓΜΑ»): ο ιδιοκτήτης περνά από τη φόρμα στην πρώτη οθόνη χωρίς να
    // αλλάξει υφή. Μόνο στην κορυφή· οι κάρτες με τα ποσά είναι αδιαφανείς.
    <div className="e9o po-grid po-grid-band" data-full={full ? 'true' : 'false'} data-step={step}>
      <div className="e9o-canvas">
        {full && (
          <div className="e9o-top">
            <span className="e9o-top-l">{top.left}</span>
            {/* ΜΙΑ ΦΟΡΑ Η ΠΡΟΟΔΟΣ. Οι ράβδοι και το «Βήμα 1 από 3» από κάτω έλεγαν το
                ίδιο δύο φορές. Μένουν οι ράβδοι, στη στήλη του τίτλου· το λεκτικό
                τους το διαβάζει ο αναγνώστης οθόνης. */}
            <span className="e9o-prog" role="img" aria-label={stepLabel}>{[1, 2, 3].map(i => <i key={i} data-on={i <= n ? 'true' : 'false'} />)}</span>
            <span className="e9o-top-r">{top.right}</span>
          </div>
        )}
        <div className="e9o-body">{body}</div>
        {foot && <div className="e9o-foot">{foot}</div>}
      </div>
      {css}
    </div>
  );
  const laterLabel = W ? W.later : 'Αργότερα';
  const head = (title: string, lead?: ReactNode, focusable = false) => (
    <div className="e9o-head">
      <h1 ref={focusable ? headRef : undefined} tabIndex={focusable ? -1 : undefined} className="e9o-title">{title}</h1>
      {lead && <p className="e9o-lead">{lead}</p>}
    </div>
  );

  // ── 3. Η πρώτη ματιά ──────────────────────────────────────────────────────
  if (step === 'look') {
    const statuses = shown.map(d => picks[d.key]).filter((s): s is OnboardChoice => !!s);
    const enfiaTotal = doc?.kind === 'enfia_act' && doc.total && doc.total > 0 ? doc.total : null;
    const look = firstLook({ statuses, enfiaTotal, mydata: !!MydataConnect, today: athensToday() });
    const k = look.actions.length;
    const dl = look.deadline;
    const goOf: Record<FirstAction, FirstGo | null> = { stays: 'stays', tenant: 'tenant', enfia: 'edit-enfia', scan: 'scan', mydata: null };
    return shell({}, (
      <div className="e9o-stack">
        {head(W ? W.addedTitle(shown.length) : shown.length === 1 ? 'Το ακίνητο μπήκε' : 'Τα ακίνητα μπήκαν', undefined, true)}
        <div className="e9o-tiles">
          <div className="e9o-tile">
            <span className="e9o-tile-l">{W ? W.enfiaLabel(look.enfia.year) : `ΕΝΦΙΑ ${look.enfia.year}`}</span>
            <span className="e9o-tile-v" data-muted={look.enfia.amount === null && !look.enfia.next ? 'true' : undefined}>
              {look.enfia.amount !== null ? fe(look.enfia.amount) : look.enfia.next ?? (W ? W.enfiaNone : 'Χωρίς ποσό')}
            </span>
            <span className="e9o-tile-s">{look.enfia.amount !== null ? (W ? W.enfiaFromAct : 'Από την πράξη') : look.enfia.next ? (W ? W.enfiaNoAmount : 'Χωρίς ποσό ακόμη') : (W ? W.enfiaAdd : 'Δεν γράφτηκε ακόμη')}</span>
          </div>
          {dl && (
            <div className="e9o-tile">
              <span className="e9o-tile-l">{dl.ob.confidence === 'statutory' ? (W ? W.inDays(dl.days).toUpperCase() : inDaysEl(dl.days)) : W ? W.deadlineLabel : 'ΠΡΟΘΕΣΜΙΑ'}</span>
              <span className="e9o-tile-v">{dl.date}</span>
              <span className="e9o-tile-s">{W ? W.deadlineTitle(dl.ob) || dl.title : dl.title}</span>
            </div>
          )}
        </div>
        <div className="e9o-stack e9o-acts">
          {/* Η ΝΟΑ ΩΣ ΕΠΙΠΕΔΟΣ ΚΥΚΛΟΣ, ΟΧΙ ΓΥΑΛΙΝΗ ΣΦΑΙΡΑ: το βάρος της σελίδας μένει ίδιο. Η φράση της
              είναι ο τίτλος της λίστας (29/12/2026): πριν υπήρχε και «Τα πρώτα βήματα» από κάτω. */}
          <p className="e9o-noa" role="status">
            <span className="e9o-noa-dot" aria-hidden>{ASSISTANT_INITIAL}</span>
            <span className="sr-only">{E ? E.noaName : ASSISTANT_NAME}: </span>
            <strong>{W ? W.noaSay(k) : `Βρήκα ${k}\u00a0${plural(k, 'βήμα', 'βήματα')} για να ξεκινήσεις`}</strong>
          </p>
          <ol className="e9o-list" aria-label={W ? W.firstSteps : 'Τα πρώτα βήματα'}>
            {look.actions.map((a, i) => {
              const t = W ? W.actions[a.key] : ACTION_EL[a.key];
              const go = goOf[a.key];
              const open = a.key === 'mydata' && mydataOpen;
              return (
                <li key={a.key}>
                  <button type="button" className="e9o-row" onClick={() => (go ? finish(go) : setMydataOpen(o => !o))}
                    aria-expanded={a.key === 'mydata' ? open : undefined}>
                    <span className="e9o-row-n" aria-hidden>{i + 1}</span>
                    <span className="e9o-row-t"><span className="e9o-row-h">{t}</span></span>
                    <ChevronRight size={18} strokeWidth={2} aria-hidden className="e9o-row-c" data-open={open ? 'true' : undefined} />
                  </button>
                  {open && MydataConnect && (
                    <div className="e9o-mydata" ref={el => { if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' })); }}><MydataConnect userId={userId} quick /></div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    ), (
      <Btn variant="primary" field onClick={() => finish()}>{W ? W.openBoard : 'Άνοιξε τον πίνακα'}</Btn>
    ));
  }

  // ── 2. «Αυτά βρήκαμε»: όλα σε μία οθόνη ─────────────────────────────────
  if (step === 'choose' || step === 'saving') {
    const busy = step === 'saving';
    return shell({
      left: <IconBtn onClick={toStart} label={W ? W.back : 'Πίσω'} title={W ? W.back : 'Πίσω'} size="md" round disabled={busy}><ChevronLeft size={20} aria-hidden /></IconBtn>,
      right: <Later label={laterLabel} onClick={() => { toStart(); setFocus(false); }} disabled={busy} />,
    }, (
      <div className="e9o-stack">
        {source === 'address' ? head(W ? W.lookTitle(1) : 'Το ακίνητο', undefined, true)
          : head(W ? W.foundTitle : 'Αυτά βρήκαμε', W ? W.foundLead(shown.length) : shown.length === 1 ? 'Ένα ακίνητο στο Ε9.' : `${shown.length}\u00a0ακίνητα στο Ε9.`, true)}
        <div className="e9o-cards">
          {shown.map((d, i) => {
            // Μία διεύθυνση που μόλις γράφτηκε είναι το όνομα του ακινήτου· το «Ακίνητο 1» από πάνω της περίσσευε.
            const typedAddr = source === 'address' ? d.address : '';
            const label = typedAddr || (W ? W.untitled(i + 1) : `Ακίνητο ${i + 1}`);
            const facts = W ? W.meta(d.sqm || null, d.floor.trim() || null)
              : [d.sqm ? `${d.sqm}\u00a0τ.μ.` : null, d.floor.trim() ? `όροφος ${d.floor.trim()}` : null, d.yearBuilt.trim() || null].filter(Boolean).join(' · ');
            const qId = `e9o-q-${d.key}`;
            const picked = picks[d.key];
            return (
              <section key={d.key} className="e9o-card" aria-label={label}>
                <div className="e9o-card-h">
                  <span className="e9o-ico" aria-hidden><Building2 size={22} strokeWidth={1.75} /></span>
                  <span className="e9o-card-t">
                    <span className="e9o-card-n">{label}</span>
                    {d.address && !typedAddr && <span className="e9o-addr">{d.address}</span>}
                    {facts && <span className="e9o-facts">{facts}</span>}
                  </span>
                  {!typedAddr && <span className="e9o-ok" data-on={picked ? 'true' : 'false'} aria-hidden><Check size={14} strokeWidth={3} /></span>}
                </div>
                {typedAddr && (
                  <div className="e9o-type">
                    <CustomSelect ariaLabel={W ? W.typeQ : 'Τι ακίνητο είναι;'} value={propType} onChange={v => setPropType(v as PropertyType)}
                      options={PROPERTY_TYPES.map(t => ({ value: t, label: P ? P.typeOf(t, PROPERTY_TYPE_LABELS[t]) : PROPERTY_TYPE_LABELS[t] }))} />
                  </div>
                )}
                <p id={qId} className="e9o-q">{W ? W.useQ : 'Τι γίνεται με αυτό σήμερα;'}</p>
                <div role="group" aria-labelledby={qId} className="e9o-seg">
                  {ONBOARD_CHOICES.map(k => (
                    <button key={k} type="button" aria-pressed={picked === k} disabled={busy} onClick={() => choose(d.key, k)}>
                      {W ? W.uses[k] : USE_EL[k]}
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        <p className="e9o-note" aria-live="polite">{filledNote && shown.length > 1 ? (W ? W.filled : 'Ίδια απάντηση και για τα υπόλοιπα. Άλλαξε όποιο διαφέρει.') : ''}</p>
      </div>
    ), (
      <>
        {leftOut > 0 && Number.isFinite(limit) && (
          <p className="e9o-limit">
            <span>{W ? W.notFit(leftOut) : `${leftOut} ${plural(leftOut, 'δεν χωρά', 'δεν χωρούν')} στο πακέτο.`}</span>
            <Btn variant="ghost" onClick={onUpgrade}>{W ? W.plans : 'Δες τα πακέτα'}</Btn>
          </p>
        )}
        <Btn variant="primary" field onClick={() => void save()} disabled={busy || !ready}>
          {busy ? (W ? W.saving : 'Αποθήκευση…') : (W ? W.go : 'Συνέχεια')}
        </Btn>
      </>
    ));
  }

  // ── 1β. Ανάγνωση: το αρχείο του χρήστη και τρία σημεία ──────────────────
  if (step === 'reading') {
    const labels = W ? W.found : FOUND_EL;
    const page = stage?.stage === 'page' && stage.pages > 1 ? (W ? W.page(stage.page, stage.pages) : `Σελίδα ${stage.page} από ${stage.pages}`) : null;
    return shell({ right: <Later label={laterLabel} onClick={toStart} /> }, (
      <div className="e9o-stack e9o-center" role="status" aria-live="polite" style={{ gap: T.sp.xxl }}>
        {file?.photo && file.url ? (
          <span className="e9o-thumb">
            <RuntimeImg src={file.url} alt="" />
            <span className="e9o-scan" aria-hidden />
          </span>
        ) : file && (
          <span className="e9o-file">
            <span className="e9o-file-i" aria-hidden><FileText size={22} strokeWidth={1.5} /></span>
            <span className="e9o-file-t">
              <span className="e9o-file-n">{file.name}</span>
              <span className="e9o-file-s">PDF · {fileSize(file.size)}</span>
            </span>
            <span className="e9o-file-bar" aria-hidden />
          </span>
        )}
        <span className="e9o-stack e9o-center" style={{ gap: T.sp.xs }}>
          <h1 style={{ ...TT.h1, margin: 0 }}>{file?.photo ? (W ? W.readingPhoto : 'Διαβάζω τη φωτογραφία…') : (W ? W.reading : 'Διαβάζω το Ε9…')}</h1>
          <span className="e9o-sub">{page ?? ' '}</span>
        </span>
        <ul className="e9o-found">
          {labels.map((l, j) => (
            <li key={l} data-state={found[j] === null ? 'wait' : found[j] ? 'yes' : 'no'}>
              {found[j] === true ? <CheckCircle2 size={20} strokeWidth={1.75} aria-hidden className="e9o-found-i" />
                : found[j] === false ? <CircleDashed size={20} strokeWidth={1.5} aria-hidden />
                : <Circle size={20} strokeWidth={1.5} aria-hidden />}
              <span>{l}</span>
              {j === 0 && found[0] === true && <span className="e9o-found-n">{shown.length}</span>}
            </li>
          ))}
        </ul>
      </div>
    ));
  }

  // ── 1. Οι δύο δρόμοι στο πρώτο ακίνητο (και η αποτυχία της ανάγνωσης, στη ζώνη του Ε9) ──
  return shell({ left: <LangLink />, right: full ? <Later label={laterLabel} onClick={() => setFocus(false)} /> : undefined }, (
    <div className="e9o-stack">
      {input}
      {/* ΔΥΟ ΙΣΟΤΙΜΟΙ ΔΡΟΜΟΙ ΣΤΟ ΠΡΩΤΟ ΑΚΙΝΗΤΟ (26/12/2026, απόφαση ιδιοκτήτη). Ως τότε η
          οθόνη ήταν «Ανέβασε το Ε9» και η διεύθυνση μια μικρή γραμμή κάτω από ένα «Δεν
          έχεις Ε9;» (απόφαση 01/12). Ο έλεγχος του χωνιού έδειξε ότι κανένας λογαριασμός
          δεν ανέβασε ποτέ Ε9: θέλει είσοδο στο myAADE και PDF που στο κινητό σχεδόν
          κανείς δεν έχει μπροστά του. Όσοι έβαλαν ακίνητο το έβαλαν με διεύθυνση.
          Τώρα ο τίτλος λέει τον σκοπό και από κάτω στέκονται δύο ίδιες κάρτες, η
          διεύθυνση πρώτη γιατί δεν θέλει έγγραφο. Όποια πατηθεί ανοίγει στη θέση της·
          η άλλη μένει κάρτα. Έτσι η οθόνη έχει πάντα ΕΝΑ μπλε κουμπί, αυτό του δρόμου
          που διάλεξε ο χρήστης. Ο δρόμος του Ε9 δεν άλλαξε: το πάτημα της κάρτας ανοίγει
          κατευθείαν την επιλογή αρχείου, όσα πατήματα και πριν. */}
      {head(W ? W.startTitle : 'Το πρώτο σου ακίνητο', W ? W.startLead : 'Με διεύθυνση ή με το Ε9 σου.')}
      <div className="e9o-ways">
        {way !== 'address' ? (
          <button type="button" className="e9o-row e9o-row-card" data-way="address" onClick={() => { setWay('address'); setAddr(a => a ?? ''); }}>
            <span className="e9o-row-ico" aria-hidden><MapPin size={18} strokeWidth={1.75} /></span>
            <span className="e9o-row-t"><span className="e9o-row-h">{W ? W.addrTitle : 'Γράψε τη διεύθυνση'}</span><span className="e9o-row-s">{W ? W.addrSub : 'Χωρίς έγγραφο'}</span></span>
            <ChevronRight size={18} strokeWidth={2} aria-hidden className="e9o-row-c" />
          </button>
        ) : (
          <form className="e9o-addr-f" data-way="address" onSubmit={e => { e.preventDefault(); fromAddress(); }}>
            <TextInput label={W ? W.addrLabel : 'Διεύθυνση ακινήτου'} name="street-address" autoComplete="street-address" value={addr ?? ''} onChange={setAddr}
              placeholder={W ? W.addrPlaceholder : 'π.χ. Ερμού 12, Αθήνα'} />
            <Btn variant="primary" type="submit" field disabled={(addr ?? '').trim().length < 3}>{W ? W.go : 'Συνέχεια'}</Btn>
            <Btn variant="ghost" onClick={() => onManual((addr ?? '').trim())}>{W ? W.fullWizard : 'Άνοιξε τον πλήρη οδηγό'}</Btn>
          </form>
        )}
        {way !== 'e9' ? (
          // Η ΚΑΡΤΑ ΤΟΥ Ε9 ΑΝΟΙΓΕΙ ΤΗΝ ΕΠΙΛΟΓΗ ΑΡΧΕΙΟΥ ΜΕ ΤΟ ΙΔΙΟ ΠΑΤΗΜΑ και δέχεται αρχείο που
          // σύρεται πάνω της. Αν ο χρήστης κλείσει την επιλογή, η ζώνη μένει ανοιχτή με
          // το «Πού βρίσκω το Ε9;».
          <button type="button" className="e9o-row e9o-row-card" data-way="e9" data-drag={drag ? 'true' : undefined}
            onClick={() => { setWay('e9'); pickFile(); }}
            onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={e => { e.preventDefault(); setDrag(false); setWay('e9'); void readFile(e.dataTransfer.files?.[0]); }}>
            <span className="e9o-row-ico" aria-hidden><FileText size={18} strokeWidth={1.75} /></span>
            <span className="e9o-row-t"><span className="e9o-row-h">{W ? W.e9Title : 'Ανέβασε το Ε9'}</span><span className="e9o-row-s">{W ? W.e9Sub : 'Όλα τα ακίνητα μαζί'}</span></span>
            <ChevronRight size={18} strokeWidth={2} aria-hidden className="e9o-row-c" />
          </button>
        ) : (
          // Η ΖΩΝΗ: εικονίδιο, μία ήσυχη γραμμή, το μπλε κουμπί, η γραμμή απορρήτου και η
          // βοήθεια. Το «ή σύρε το εδώ» φαίνεται μόνο με ποντίκι (`pointer: fine`).
          <div className="e9o-drop" data-way="e9" data-drag={drag ? 'true' : undefined} data-tone={failure ? 'warn' : undefined}
            onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={e => { e.preventDefault(); setDrag(false); void readFile(e.dataTransfer.files?.[0]); }}>
            <Upload size={24} strokeWidth={1.75} aria-hidden className="e9o-drop-i" />
            {failure ? (
              <span className="e9o-drop-t">
                <strong>{W ? W.failTitle : failure.title}{!W && failure.info && <InfoDot text={failure.info} />}</strong>
                <span>{W ? W.failHint : failure.hint}</span>
              </span>
            ) : (
              <p className="e9o-drop-s">{W ? W.dropSub : 'PDF από το myAADE ή φωτογραφία'}<span className="e9o-drop-d">{W ? W.dropHint : ', ή σύρε το εδώ'}</span></p>
            )}
            <Btn variant="primary" field onClick={pickFile}>
              {failure ? (W ? W.retry : 'Δοκίμασε άλλο αρχείο') : (W ? W.pickFile : 'Διάλεξε αρχείο')}
            </Btn>
            <div className="e9o-drop-m">
              <span className="e9o-drop-f"><Lock size={14} strokeWidth={2} aria-hidden />{W ? W.onDevice : 'Το PDF διαβάζεται στη συσκευή.'}</span>
              {/* «ΠΟΥ ΒΡΙΣΚΩ ΤΟ Ε9;» ΜΕΣΑ ΣΤΗ ΖΩΝΗ: τρία βήματα με σύνδεσμο στο myAADE,
                  εκεί όπου γεννιέται η απορία. */}
              <Btn variant="ghost" className="e9o-where" onClick={() => setShowSteps(s => !s)} expanded={showSteps} controls={stepsId}>
                {W ? W.where : 'Πού βρίσκω το Ε9;'}
              </Btn>
            </div>
            {showSteps && (
              <div id={stepsId} className="e9o-steps">
                <MyaadeSteps en={W ? { label: W.stepsLabel, login: W.stepLogin, save: W.stepSave } : undefined} />
              </div>
            )}
          </div>
        )}
      </div>
      {extra && <div className="e9o-extra">{extra}</div>}
    </div>
  ));
}

// ═══ ΟΙ ΚΑΝΟΝΕΣ ΤΗΣ ΡΟΗΣ ═══════════════════════════════════════════════════
// Κλίμακα 8 (8/16/24/32/48). Γωνίες 14 για κάρτες και πλακίδια, 24 για την κάρτα
// του υπολογιστή. Χρώματα μόνο από τα tokens του globals.css, ώστε το σκοτεινό
// να βγαίνει μόνο του. Κάρτες επίπεδες, με μία ήπια σκιά (απόφαση ιδιοκτήτη).
// Τίτλοι 30 με σφιχτή αραίωση, κεφαλίδα και πλακίδια στο κέντρο (ιδιοκτήτης, 29/12/2026).
// Κίνηση: ease-out 150 ως 300 ms· το `prefers-reduced-motion` τη σβήνει.
const OUT = 'cubic-bezier(.2,.8,.2,1)';
const EXPO = 'cubic-bezier(.16,1,.3,1)';
const SHADOW = '0 1px 2px color-mix(in srgb,var(--shadow-ink) 6%,transparent)';
const E9O_CSS = `
.e9o{--btn-h:52px;--btn-radius:14px;--btn-fs:15px;--btn-pad:0 24px;width:100%;box-sizing:border-box;text-align:left;color:var(--text-primary);font-family:${T.font.sans};-webkit-font-smoothing:antialiased}
.e9o *{box-sizing:border-box}
.e9o.po-grid-band{--grid-h:420px}
.e9o[data-full="true"]{position:fixed;inset:0;z-index:950;display:flex;overflow-y:auto;overscroll-behavior:contain;background:var(--bg-base)}
.e9o-canvas{position:relative;display:flex;flex-direction:column;width:100%;max-width:420px;margin:0 auto}
.e9o[data-full="true"] .e9o-canvas{min-height:100%;padding:0 16px}
.e9o[data-full="false"] .e9o-canvas{padding:32px 0}
.e9o-top{display:grid;grid-template-columns:1fr 120px 1fr;align-items:center;gap:12px;min-height:64px;padding-top:env(safe-area-inset-top,0px)}
.e9o-top-l{display:flex}
.e9o-top-r{display:flex;justify-content:flex-end}
.e9o-top .po-ico{color:var(--text-secondary)}
.e9o-prog{display:flex;gap:6px}
.e9o-prog>i{flex:1;height:4px;border-radius:999px;background:var(--border-subtle);transition:background-color 240ms ${OUT}}
.e9o-prog>i[data-on="true"]{background:var(--accent)}
.e9o-later{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;min-height:44px;padding:0 4px;font-size:15px;font-weight:500;color:var(--text-secondary);cursor:pointer;border-radius:8px}
.e9o-later:hover{color:var(--text-primary)}
.e9o-later:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.e9o-later:disabled{opacity:.5;cursor:default}
.e9o-body{flex:1;display:flex;flex-direction:column;padding:16px 0 24px}
.e9o-foot{position:sticky;bottom:0;display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:12px 0 calc(16px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,transparent,var(--bg-base) 24%)}
.e9o-stack{display:flex;flex-direction:column;gap:24px;width:100%}
.e9o-center{align-items:center;text-align:center;justify-content:center;flex:1}
.e9o-foot>.po-btn[data-variant="primary"]{font-weight:600 !important;box-shadow:${SHADOW}}

/* Κεφαλίδα: βήμα, τίτλος, μία πρόταση. */
.e9o-head{display:flex;flex-direction:column;gap:8px;text-align:center}
.e9o-title{margin:0;font-size:30px;line-height:1.12;font-weight:700;letter-spacing:-.03em;color:var(--text-primary);text-wrap:balance}
.e9o-title:focus{outline:none}
.e9o-lead{margin:0;font-size:16px;line-height:1.5;color:var(--text-secondary);text-wrap:balance}

/* 1. Ζώνη απόθεσης. */
.e9o-drop{display:flex;flex-direction:column;align-items:center;gap:16px;padding:24px 20px;text-align:center;border-radius:14px;border:1.5px dashed var(--border-strong);background:var(--bg-surface);transition:border-color 160ms ${OUT},background-color 160ms ${OUT}}
.e9o-drop[data-drag="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 8%,var(--bg-surface))}
.e9o-drop[data-tone="warn"]{border-color:var(--warning-border,var(--border-strong))}
.e9o-drop-i{color:var(--text-tertiary)}
.e9o-drop-s{margin:0;font-size:15px;line-height:1.45;color:var(--text-secondary);text-wrap:balance}
.e9o-drop-d{display:none}
@media (hover:hover) and (pointer:fine){.e9o-drop-d{display:inline}}
.e9o-drop-t{display:flex;flex-direction:column;gap:4px}
.e9o-drop-t strong{font-size:16px;font-weight:600;letter-spacing:-.01em;color:var(--text-primary)}
.e9o-drop-t span{font-size:15px;line-height:1.45;color:var(--text-secondary);text-wrap:pretty}
.e9o-drop .po-btn{width:100%}
.e9o-drop-m{display:flex;flex-direction:column;align-items:center;gap:4px;margin-bottom:-12px}
.e9o-drop-f{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--text-tertiary)}
.e9o-drop-f svg{color:var(--positive)}
.e9o-drop .po-btn.e9o-where{width:auto;--btn-h:44px;--btn-fs:13px;--btn-pad:0 8px;color:var(--text-secondary) !important;font-weight:500 !important;text-decoration:underline;text-decoration-color:var(--border-strong);text-decoration-thickness:1px;text-underline-offset:4px}
.e9o-drop .e9o-steps{text-align:left;padding-top:16px;border-top:1px solid var(--border-subtle)}
/* Οι δύο ισότιμοι δρόμοι της πρώτης οθόνης: ίδια κάρτα, ίδιο κενό. */
.e9o-ways{display:flex;flex-direction:column;gap:12px;width:100%}
.e9o-row-card[data-drag="true"]{border-color:var(--accent)}
.e9o-steps,.e9o-extra{width:100%}
.e9o-addr-f{display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:14px;border:1px solid var(--border-subtle);background:var(--bg-surface);box-shadow:${SHADOW}}

/* Γραμμές με βέλος: εναλλακτική του βήματος 1 και πρώτα βήματα του 3. */
.e9o-row{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:16px;width:100%;min-height:64px;padding:14px 16px;cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent;transition:background-color 160ms ${OUT}}
.e9o-row:focus-visible{outline:2px solid var(--accent);outline-offset:-2px;border-radius:14px}
@media (hover:hover){.e9o-row:hover{background:color-mix(in srgb,var(--text-primary) 3%,transparent)}}
.e9o-row-card{border-radius:14px;border:1px solid var(--border-subtle);background:var(--bg-surface)}
.e9o-row-ico{display:grid;place-items:center;flex-shrink:0;width:40px;height:40px;border-radius:10px;color:var(--text-secondary);background:var(--bg-elevated);border:1px solid var(--border-subtle)}
.e9o-row-n{display:grid;place-items:center;flex-shrink:0;width:28px;height:28px;border-radius:8px;font-size:14px;font-weight:600;color:var(--text-secondary);background:var(--bg-elevated);border:1px solid var(--border-subtle);font-variant-numeric:tabular-nums}
.e9o-row-t{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.e9o-row-h{font-size:16px;font-weight:600;line-height:1.3;letter-spacing:-.01em;color:var(--text-primary)}
.e9o-row-s{font-size:14px;line-height:1.4;color:var(--text-secondary);text-wrap:pretty}
.e9o-row-c{flex-shrink:0;color:var(--text-tertiary);transition:transform 200ms ${OUT}}
.e9o-row-c[data-open="true"]{transform:rotate(90deg)}

/* 2. Κάρτες ακινήτων. */
.e9o-cards{display:flex;flex-direction:column;gap:12px}
.e9o-card{display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:14px;border:1px solid var(--border-subtle);background:var(--bg-surface);box-shadow:${SHADOW};animation:e9o-rise 280ms ${EXPO} both}
.e9o-card+.e9o-card{animation-delay:40ms}
.e9o-card-h{display:flex;align-items:center;gap:14px}
.e9o-ico{display:grid;place-items:center;flex-shrink:0;width:48px;height:48px;border-radius:12px;color:var(--text-secondary);background:var(--bg-elevated);border:1px solid var(--border-subtle)}
.e9o-card-t{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.e9o-card-n{font-size:16px;font-weight:600;line-height:1.3;letter-spacing:-.01em}
.e9o-addr{font-size:12px;font-weight:500;letter-spacing:.05em;color:var(--text-secondary);overflow-wrap:anywhere}
.e9o-facts{font-size:14px;color:var(--text-tertiary);font-variant-numeric:tabular-nums}
.e9o-ok{display:grid;place-items:center;flex-shrink:0;width:24px;height:24px;border-radius:999px;color:var(--accent-text);background:var(--accent);opacity:0;transform:scale(.5);transition:opacity 200ms ${OUT},transform 240ms ${OUT}}
.e9o-ok[data-on="true"]{opacity:1;transform:none}
.e9o-type{width:100%;max-width:320px;margin:0 auto}
.e9o-q{margin:0;text-align:center;font-size:14px;font-weight:500;color:var(--text-secondary)}
.e9o-seg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:4px;border-radius:12px;background:var(--bg-elevated)}
.e9o-seg>button{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 8px;border-radius:9px;font-size:15px;font-weight:500;text-align:center;color:var(--text-secondary);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color 160ms ${OUT},color 160ms ${OUT},box-shadow 160ms ${OUT}}
.e9o-seg>button[aria-pressed="true"]{background:var(--bg-surface);color:var(--text-primary);font-weight:600;box-shadow:0 0 0 1px var(--border-default),${SHADOW}}
.e9o-seg>button:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
@media (hover:hover){.e9o-seg>button:hover:not([aria-pressed="true"]):not(:disabled){color:var(--text-primary)}}
.e9o-seg>button:disabled{cursor:default}
.e9o-note{margin:0;text-align:center;text-wrap:balance;min-height:20px;font-size:14px;line-height:1.45;color:var(--text-secondary)}
.e9o-limit{margin:0;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:0 4px;font-size:14px;line-height:1.4;color:var(--text-secondary)}
.e9o-limit .po-btn{--btn-h:44px;--btn-fs:14px;--btn-pad:0 8px;color:var(--accent) !important}

/* 3. Η πρώτη ματιά. */
.e9o-acts{gap:16px}
.e9o-noa{margin:0;display:flex;align-items:center;justify-content:center;gap:12px;font-size:16px;letter-spacing:-.01em}
.e9o-noa strong{font-weight:600}
.e9o-noa-dot{display:grid;place-items:center;flex-shrink:0;width:28px;height:28px;border-radius:999px;font-size:14px;font-weight:700;color:var(--accent-text);background:var(--accent)}
.e9o-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.e9o-tile{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:16px;border-radius:14px;border:1px solid var(--border-subtle);background:var(--bg-surface);box-shadow:${SHADOW};min-width:0}
.e9o-tile-l{font-size:12px;font-weight:600;letter-spacing:.06em;color:var(--text-tertiary)}
.e9o-tile-v{font-family:${T.font.num};font-size:24px;line-height:1.15;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--text-primary);overflow-wrap:anywhere}
.e9o-tile-v[data-muted="true"]{font-family:${T.font.sans};font-size:17px;line-height:27.6px;font-weight:600;color:var(--text-secondary)}
.e9o-tile-s{font-size:13px;line-height:1.4;color:var(--text-secondary);text-wrap:balance}
.e9o-list{list-style:none;margin:0;padding:0;border-radius:14px;border:1px solid var(--border-subtle);background:var(--bg-surface);box-shadow:${SHADOW};overflow:hidden}
.e9o-list>li+li{border-top:1px solid var(--border-subtle)}
.e9o-mydata{padding:0 12px 12px}
.e9o-mydata>section{margin-bottom:0 !important}

/* Ανάγνωση: το αρχείο του χρήστη. */
.e9o-thumb{position:relative;display:block;width:168px;height:216px;border-radius:14px;overflow:hidden;background:var(--bg-elevated);border:1px solid var(--border-subtle);box-shadow:${SHADOW}}
.e9o-thumb img{display:block;width:100%;height:100%;object-fit:cover}
.e9o-scan{position:absolute;left:0;right:0;top:0;bottom:60%;background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--accent) 18%,transparent) 85%,var(--accent) 100%);animation:e9o-scan 2s cubic-bezier(.45,0,.55,1) infinite alternate}
@keyframes e9o-scan{from{transform:translateY(-100%)}to{transform:translateY(150%)}}
.e9o-file{position:relative;display:flex;align-items:center;gap:16px;width:100%;max-width:320px;padding:16px;border-radius:14px;overflow:hidden;text-align:left;background:var(--bg-surface);border:1px solid var(--border-subtle);box-shadow:${SHADOW}}
.e9o-file-i{display:grid;place-items:center;flex-shrink:0;width:48px;height:48px;border-radius:10px;color:var(--text-secondary);background:var(--bg-elevated);border:1px solid var(--border-subtle)}
.e9o-file-t{display:flex;flex-direction:column;gap:4px;min-width:0}
.e9o-file-n{font-size:15px;font-weight:600;line-height:1.3;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.e9o-file-s{font-size:13px;line-height:1.3;color:var(--text-tertiary);font-variant-numeric:tabular-nums}
.e9o-file-bar{position:absolute;left:0;bottom:0;height:2px;width:40%;border-radius:999px;background:var(--accent);animation:e9o-bar 1.6s cubic-bezier(.45,0,.55,1) infinite}
@keyframes e9o-bar{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
.e9o-sub{font-size:13px;line-height:1.4;color:var(--text-tertiary);font-variant-numeric:tabular-nums}
.e9o-found{list-style:none;margin:0;padding:0 16px;display:flex;flex-direction:column;width:100%;max-width:320px;text-align:left;border-radius:14px;border:1px solid var(--border-subtle);background:var(--bg-surface)}
.e9o-found>li{display:flex;align-items:center;gap:12px;min-height:48px;font-size:15px;color:var(--text-tertiary);transition:color 200ms ${OUT}}
.e9o-found>li+li{border-top:1px solid var(--border-subtle)}
.e9o-found>li[data-state="yes"]{color:var(--text-primary)}
.e9o-found>li[data-state="wait"] svg{color:var(--border-default)}
.e9o-found-i{color:var(--accent)}
.e9o-found-n{margin-left:auto;font-weight:600;font-variant-numeric:tabular-nums}
@keyframes e9o-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}

[data-mode="dark"] .e9o-card,[data-mode="dark"] .e9o-tile,[data-mode="dark"] .e9o-list,[data-mode="dark"] .e9o-row-card,[data-mode="dark"] .e9o-file{box-shadow:none}

/* Υπολογιστής: η στήλη σε κάρτα, στο κέντρο ενός ήρεμου καμβά. */
@media (min-width:641px){
  .e9o[data-full="true"]{align-items:center;justify-content:center;padding:48px 24px}
  .e9o[data-full="true"] .e9o-canvas{max-width:520px;min-height:min(680px,calc(100dvh - 96px));padding:8px 32px 24px;border-radius:24px;background:var(--bg-surface);border:1px solid var(--border-subtle);box-shadow:0 1px 2px color-mix(in srgb,var(--shadow-ink) 6%,transparent),0 24px 48px -24px color-mix(in srgb,var(--shadow-ink) 18%,transparent)}
  /* Δύο κάρτες χωρίς κάτω ζώνη: το παράθυρο στο ύψος τους, όχι μισό άδειο. */
  .e9o[data-full="true"][data-step="start"] .e9o-canvas{min-height:0;padding-bottom:12px}
  .e9o[data-full="true"] .e9o-foot{background:linear-gradient(180deg,transparent,var(--bg-surface) 24%)}
  .e9o[data-full="true"] .e9o-card,.e9o[data-full="true"] .e9o-tile,.e9o[data-full="true"] .e9o-list,.e9o[data-full="true"] .e9o-row-card{background:var(--bg-base);box-shadow:none}
  .e9o[data-full="true"] .e9o-seg{background:var(--bg-surface)}
  .e9o-seg{grid-template-columns:repeat(4,minmax(0,1fr))}
  .e9o-seg>button{font-size:14px;padding:0 4px}
}
@media (max-width:359px){
  .e9o-title{font-size:26px}
  .e9o-row{gap:12px}
  .e9o-row-h{font-size:15px}
  .e9o-card-n{font-size:15px}
  .e9o-card-h{gap:12px}
  .e9o-ico{width:40px;height:40px}
  .e9o-noa{font-size:14px}
  .e9o-tiles{grid-template-columns:1fr}
}
@media (prefers-reduced-motion:reduce){
  .e9o *,.e9o *::before,.e9o *::after{animation-duration:1ms !important;animation-delay:0ms !important;animation-iteration-count:1 !important;transition-duration:1ms !important}
  .e9o-scan,.e9o-file-bar{animation:none !important}
  .e9o-scan{opacity:.35;transform:translateY(60%)}
}
`;

// Ξεχωριστό συστατικό, όχι συνάρτηση που καλείται στο render: ο μεταγλωττιστής
// του React θεωρεί ότι μια κλήση με όρισμα που αγγίζει ref διαβάζει το ref.
function Later({ label, onClick, disabled = false }: { label: string; onClick: () => void; disabled?: boolean }) {
  return <button type="button" className="e9o-later" onClick={onClick} disabled={disabled}>{label}</button>;
}

// Η ΓΛΩΣΣΑ ΠΡΙΝ ΑΠΟ ΤΟ ΠΡΩΤΟ ΑΚΙΝΗΤΟ (30/12/2026). Η οθόνη καλύπτει όλη την εφαρμογή
// και η ρύθμιση ήταν πίσω της: όποιος δεν διαβάζει ελληνικά έμενε εδώ. Το όνομα
// της άλλης γλώσσας, γραμμένο στη δική της, όπως στον Λογαριασμό.
function LangLink() {
  const next: Locale = useLocale() === 'en' ? 'el' : 'en';
  const [busy, setBusy] = useState(false);
  const change = async () => {
    setBusy(true);
    if (!await switchAppLocale(next)) return;
    setBusy(false);
    // Στη γλώσσα που ζήτησε: αυτή διαβάζει.
    notifyError(next === 'en' ? 'The language didn’t change. Try again.' : 'Η γλώσσα δεν άλλαξε. Δοκίμασε ξανά.');
  };
  return <button type="button" lang={next} className="e9o-later" onClick={() => void change()} disabled={busy}>{LOCALE_NAME[next]}</button>;
}

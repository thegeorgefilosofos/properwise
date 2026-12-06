'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ: ΑΝΕΒΑΣΕ ΤΟ Ε9, ΤΑ ΥΠΟΛΟΙΠΑ ΑΠΟ ΕΜΑΣ (v4)
// ─────────────────────────────────────────────────────────────────────────
// Ροή σε όλη την οθόνη, χωρίς τη μπάρα της εφαρμογής: μόνο ένα κουμπί
// κλεισίματος ή επιστροφής πάνω. Μία στήλη έως 420, στο κέντρο· στον υπολογιστή
// μέσα σε κάρτα. Τέσσερα βήματα:
//   1. Καλωσόρισμα: το σήμα σε στοίβα από τρία πλακίδια (όχι ζωγραφιστό
//      έντυπο: η «σελίδα Ε9» του v2 φαινόταν ψεύτικη, απόφαση ιδιοκτήτη
//      06/12/2026), τίτλος, ένα κύριο κουμπί κάτω, δύο ήσυχα κουμπιά.
//   2. Ανάγνωση: το ΑΡΧΕΙΟ ΤΟΥ ΧΡΗΣΤΗ, όχι εικονογράφηση. Η φωτογραφία ως
//      μικρογραφία· το PDF ως κάρτα αρχείου με όνομα και μέγεθος. Τρία σημεία
//      τσεκάρονται ΜΟΝΟ με ό,τι βρέθηκε στο έγγραφο.
//   3. Ένα ακίνητο τη φορά, «1 από 3», τέσσερις απαντήσεις σε πλακίδια 2×2
//      (lib/myaade/onboard.ts). Μετά την επιλογή περνά μόνο του στο επόμενο.
//      ΤΙΠΟΤΑ ΔΕΝ ΓΡΑΦΕΤΑΙ ΠΡΙΝ ΑΠΟ ΤΟ «Συνέχεια», που φαίνεται όταν
//      απαντηθούν όλα.
//   4. Καταχώρηση με το `commitImport` (lib/myaade/commit.ts), «Έτοιμα.» με τις
//      καταστάσεις που διαλέχτηκαν. Μετά η Επισκόπηση του πρώτου ακινήτου.
// «Χωρίς Ε9» ανοίγει τον υπάρχοντα οδηγό. Το όριο του πακέτου ισχύει όπως στη
// μαζική εισαγωγή: όσα δεν χωρούν δεν μπαίνουν και το λέμε σε μία γραμμή.
// Το × του καλωσορίσματος αφήνει την ίδια οθόνη μέσα στην εφαρμογή, με τη μπάρα
// και το μενού της (λογαριασμός, αποσύνδεση).
//
// ΛΙΓΕΣ ΛΕΞΕΙΣ (απόφαση ιδιοκτήτη 01/12/2026). Καμία παράγραφος εξήγησης.
//
// Η ΚΑΡΤΑ ΞΕΚΙΝΑ ΜΕ «Ακίνητο 1» ΚΑΙ Η ΔΙΕΥΘΥΝΣΗ ΕΙΝΑΙ ΔΕΥΤΕΡΕΥΟΥΣΑ, σε κεφαλαία
// όπως τη τυπώνει η ΑΑΔΕ. Τα πεζά θέλουν τόνο που δεν βγαίνει από τα κεφαλαία
// χωρίς λεξικό («Παραδειγματος» θα ήταν λάθος): ο κανόνας του `suggestName`.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, IconBtn, CloseButton, Card, RuntimeImg, lockScroll } from '@/components/Theme';
import BrandMark from '@/components/BrandMark';
import { Check, CheckCircle2, ChevronLeft, Circle, CircleDashed, DoorClosed, FileText, House, KeyRound, Luggage, Upload, type LucideIcon } from 'lucide-react';
import { notifyError } from '@/components/Toast';
import { useAppEn } from '@/lib/i18n/appEn';
import { MYAADE_ACCEPT, isPhotoFile } from '@/lib/myaade/accept';
import { freeSlots } from '@/lib/myaade/planLimit';
import { ONBOARD_CHOICES, missingPicks, onboardRows, type OnboardPicks, type OnboardChoice } from '@/lib/myaade/onboard';
import type { Draft } from '@/lib/myaade/review';
import { plural } from '@/lib/core/greek';
import { athensToday } from '@/lib/core/time';
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events';
import { MyaadeSteps, MYAADE_CSS } from './MyaadeSteps';
import { InfoDot } from './UIComponents';
import type { Failure, ReadStage } from './myaadeRead';
import type { MyAadeImport } from '@/lib/myaade/types';

const CHOICE_EL: Record<OnboardChoice, string> = { rent_long: 'Το νοικιάζω', rent_short: 'Airbnb', vacant: 'Άδειο', own_use: 'Μένω εγώ' };
/** Ένα εικονίδιο γραμμής ανά απάντηση, από το σετ της εφαρμογής (lucide). */
const CHOICE_ICON: Record<OnboardChoice, LucideIcon> = { rent_long: KeyRound, rent_short: Luggage, vacant: DoorClosed, own_use: House };
/** Τα τρία σημεία της ανάγνωσης. Όχι «ΕΝΦΙΑ»: το Ε9 δεν έχει ποσό ΕΝΦΙΑ και το τσεκάρισμα θα έλεγε ψέματα. */
const FOUND_EL = ['Ακίνητα', 'Τ.μ.', 'Όροφοι'] as const;

/** Πόσο μένει το «Έτοιμα.» πριν από την Επισκόπηση. Προσπερνιέται με πάτημα. */
const DONE_MS = 1400;
/** Το κενό ανάμεσα σε δύο τσεκαρίσματα της ανάγνωσης. */
const TICK_MS = 180;
/** Πόσο μένει ορατή η επιλογή πριν από το επόμενο ακίνητο. */
const ADVANCE_MS = 320;

type Step = 'start' | 'reading' | 'choose' | 'saving' | 'done';
type FileView = { name: string; size: number; photo: boolean; url: string | null };

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
/** «84 KB», «1,2 MB»: με κόμμα, όπως κάθε αριθμός της εφαρμογής. */
const fileSize = (b: number) => b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;

export default function E9Onboard({ userId, limit, onManual, onUpgrade, onDone, extra }: {
  userId: string;
  /** Το όριο ακινήτων του πακέτου (`propertyLimit`). */
  limit: number;
  /** «Χωρίς Ε9»: ο υπάρχων οδηγός. */
  onManual: () => void;
  /** Το υπάρχον παράθυρο αναβάθμισης. */
  onUpgrade: () => void;
  /** Μετά την καταχώρηση: το πρώτο νέο ακίνητο, για την Επισκόπησή του. */
  onDone: (firstId: string) => void | Promise<void>;
  /** Κάτω από το καλωσόρισμα: τα αιτήματα λογιστή, όταν υπάρχουν. */
  extra?: ReactNode;
}) {
  const E = useAppEn('shell');
  const W = E?.empty.e9 ?? null;
  const supabase = useMemo(() => createClient(), []);
  const inputId = useId();
  const stepsId = useId();
  const headId = useId();
  const headRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<Step>('start');
  // ΣΕ ΟΛΗ ΤΗΝ ΟΘΟΝΗ ΩΣΠΟΥ ΝΑ ΤΗΝ ΚΛΕΙΣΕΙ. Μετά το × μένει μέσα στη σελίδα.
  const [focus, setFocus] = useState(true);
  const [showSteps, setShowSteps] = useState(false);
  const [file, setFile] = useState<FileView | null>(null);
  const [stage, setStage] = useState<ReadStage | null>(null);
  const [found, setFound] = useState<(boolean | null)[]>([null, null, null]);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [doc, setDoc] = useState<MyAadeImport | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [picks, setPicks] = useState<OnboardPicks>({});
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd');
  const firstId = useRef<string | null>(null);
  const readSeq = useRef(0);
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pickFile = () => document.getElementById(inputId)?.click();
  const full = focus || step !== 'start';

  // Η σελίδα από κάτω δεν κυλά όσο η ροή καλύπτει την οθόνη.
  useEffect(() => (full ? lockScroll() : undefined), [full]);
  // Η μικρογραφία ζει όσο το βήμα· το blob: ελευθερώνεται μαζί της.
  useEffect(() => () => { if (file?.url) URL.revokeObjectURL(file.url); }, [file]);
  useEffect(() => () => { if (advance.current) clearTimeout(advance.current); }, []);

  const toStart = () => {
    readSeq.current++;
    if (advance.current) clearTimeout(advance.current);
    setFile(null); setStage(null); setDrafts([]); setPicks({}); setIdx(0); setStep('start');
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
    if (!res.ok) { setFailure(res.failure); toStart(); return; }
    const rows = buildDrafts(res.doc, [], freeSlots(limit, 0));
    if (!rows.some(r => r.include)) { setFailure({ title: 'Δεν βρήκαμε ακίνητα', hint: 'Ανέβασε το Ε9 από το myAADE.' }); toStart(); return; }
    // ΤΑ ΤΣΕΚ ΕΙΝΑΙ ΑΠΟ ΤΟ ΕΓΓΡΑΦΟ: ό,τι δεν βρέθηκε μένει παύλα, ποτέ τσεκ.
    const marks = [true, rows.some(r => r.sqm.trim() !== ''), rows.some(r => r.floor.trim() !== '')];
    setDrafts(rows);
    if (reducedMotion()) { setFound(marks); await wait(300); }
    else for (let i = 0; i < marks.length; i++) { await wait(TICK_MS); setFound(m => m.map((v, j) => (j === i ? marks[i] : v))); }
    await wait(reducedMotion() ? 0 : 360);
    if (seq !== readSeq.current) return;
    setDoc(res.doc); setPicks({}); setIdx(0); setDir('fwd'); setStep('choose');
  };

  const shown = drafts.filter(d => d.include);
  const leftOut = drafts.filter(d => !d.include && d.overPlan).length;
  const missing = missingPicks(drafts, picks);
  const ready = step !== 'reading' && shown.length > 0 && missing.length === 0;

  // Μετά από κάθε αλλαγή ακινήτου η εστίαση πηγαίνει στον τίτλο του, ώστε ο
  // αναγνώστης οθόνης να πει ποιο ακίνητο ρωτάμε τώρα.
  const go = (to: number, d: 'fwd' | 'back') => {
    if (advance.current) { clearTimeout(advance.current); advance.current = null; }
    setDir(d); setIdx(to);
    requestAnimationFrame(() => headRef.current?.focus({ preventScroll: true }));
  };

  const choose = (key: number, k: OnboardChoice) => {
    if (step !== 'choose') return;
    setPicks(p => ({ ...p, [key]: k }));
    if (advance.current) clearTimeout(advance.current);
    // ΜΟΝΟ ΤΟΥ ΣΤΟ ΕΠΟΜΕΝΟ: ένα πάτημα ανά ακίνητο. Στο τελευταίο μένει εκεί
    // και φαίνεται το «Συνέχεια».
    if (idx < shown.length - 1) advance.current = setTimeout(() => go(idx + 1, 'fwd'), reducedMotion() ? 160 : ADVANCE_MS);
  };

  const back = () => {
    if (step !== 'choose') return;
    if (idx > 0) go(idx - 1, 'back');
    else toStart();
  };

  const save = async () => {
    if (step !== 'choose' || !doc) return;
    if (missing.length) {
      // Δεν φαίνεται πριν απαντηθούν όλα· με πληκτρολόγιο πηγαίνει στο πρώτο που λείπει.
      go(Math.max(0, shown.findIndex(d => d.key === missing[0])), 'back');
      return;
    }
    setStep('saving');
    const { commitImport } = await import('@/lib/myaade/commit');
    const rows = onboardRows(drafts, picks);
    const act = doc.kind === 'enfia_act' && doc.year && doc.total && doc.total > 0;
    const res = await commitImport(supabase, {
      userId, kind: doc.kind, year: doc.year, total: act ? doc.total : null, foundCount: drafts.length,
      rows, known: [], docDate: doc.issueDate ?? athensToday(),
    });
    if (!res.ok || !res.created.length) {
      setStep('choose');
      notifyError(!res.ok && res.reason === 'daily_limit' ? (W ? W.dailyLimit : 'Πολλές εισαγωγές σήμερα. Δοκίμασε αργότερα.') : (W ? W.failed : 'Δεν αποθηκεύτηκε τίποτα. Δοκίμασε ξανά.'));
      return;
    }
    for (const f of res.failures) notifyError(f);
    void track(supabase, res.created.length >= 2 ? PRODUCT_EVENTS.second_property_added : PRODUCT_EVENTS.property_added, { count: res.created.length });
    firstId.current = res.created[0];
    setStep('done');
  };

  // ── «Έτοιμα.»: λίγο πάνω από ένα δευτερόλεπτο, ένα πάτημα το προσπερνά ───
  const finished = useRef(false);
  const finish = () => {
    if (finished.current || !firstId.current) return;
    finished.current = true;
    void onDone(firstId.current);
  };
  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; });
  useEffect(() => {
    if (step !== 'done') return;
    const t = setTimeout(() => finishRef.current(), DONE_MS);
    return () => clearTimeout(t);
  }, [step]);

  const input = (
    <input id={inputId} type="file" accept={MYAADE_ACCEPT} className="sr-only" tabIndex={-1}
      aria-label={W ? W.fileLabel : 'Το Ε9, σε PDF ή φωτογραφία'}
      onChange={e => { void readFile(e.target.files?.[0]); e.currentTarget.value = ''; }} />
  );
  // Μόνο οι κανόνες: τα σχόλια των δύο CSS είναι ελληνικά και δεν χρειάζεται να φτάσουν στη σελίδα.
  const css = <style>{(MYAADE_CSS + E9O_CSS).replace(/\/\*[\s\S]*?\*\//g, '')}</style>;
  const closeLabel = W ? W.close : 'Κλείσιμο';
  const choiceLabel = (k: OnboardChoice) => (W ? W.choices[k] : CHOICE_EL[k]);

  // Το κέλυφος: πάνω μπάρα (πίσω · πρόοδος · κλείσιμο), σώμα στο κέντρο, κάτω ζώνη.
  const shell = (top: { left?: ReactNode; mid?: ReactNode; right?: ReactNode }, body: ReactNode, foot?: ReactNode) => (
    <div className="e9o" data-full={full ? 'true' : 'false'} data-step={step}>
      <div className="e9o-canvas">
        {full && (
          <div className="e9o-top">
            <span className="e9o-top-l">{top.left}</span>
            <span className="e9o-top-m">{top.mid}</span>
            <span className="e9o-top-r">{top.right}</span>
          </div>
        )}
        <div className="e9o-body">{body}</div>
        {foot && <div className="e9o-foot">{foot}</div>}
      </div>
      {css}
    </div>
  );

  // ── 4. «Έτοιμα.»: σήμα ελέγχου, ο αριθμός και οι καταστάσεις ─────────────
  if (step === 'done') {
    const counts = ONBOARD_CHOICES.map(k => [k, shown.filter(d => picks[d.key] === k).length] as const).filter(([, n]) => n > 0);
    const n = shown.length;
    return shell({}, (
      <button type="button" className="e9o-done" onClick={finish}>
        <span className="e9o-check" aria-hidden>
          <Check size={36} strokeWidth={2.5} />
        </span>
        <span role="status" className="e9o-stack" style={{ gap: T.sp.sm }}>
          <span style={{ ...TT.display }}>{W ? W.done : 'Έτοιμα.'}</span>
          <span style={{ ...TT.body, color: 'var(--text-secondary)' }}>{W ? W.summary(n) : `${n} ${plural(n, 'ακίνητο', 'ακίνητα')}`}</span>
        </span>
        <span className="e9o-chips">
          {counts.map(([k, c]) => {
            const Icon = CHOICE_ICON[k];
            return (
              <span key={k} className="e9o-chip">
                <Icon size={14} strokeWidth={1.75} aria-hidden />
                {choiceLabel(k)}
                {c > 1 && <span className="e9o-chip-n">{c}</span>}
              </span>
            );
          })}
        </span>
      </button>
    ));
  }

  // ── 3. Ένα ακίνητο τη φορά ──────────────────────────────────────────────
  if (step === 'choose' || step === 'saving') {
    const d = shown[Math.min(idx, shown.length - 1)];
    const i = shown.indexOf(d);
    const label = W ? W.untitled(i + 1) : `Ακίνητο ${i + 1}`;
    const facts = W ? W.meta(d.sqm || null, d.floor.trim() || null)
      : [d.sqm ? `${d.sqm} τ.μ.` : null, d.floor.trim() ? `όροφος ${d.floor.trim()}` : null].filter(Boolean).join(' · ');
    const count = W ? W.count(i + 1, shown.length) : `${i + 1} από ${shown.length}`;
    return shell({
      left: <IconBtn onClick={back} label={W ? W.back : 'Πίσω'} title={W ? W.back : 'Πίσω'} size="md" round disabled={step === 'saving'}><ChevronLeft size={20} aria-hidden /></IconBtn>,
      mid: (
        <span className="e9o-prog">
          <span className="e9o-prog-t" aria-live="polite">{count}</span>
          <span className="e9o-prog-bar" aria-hidden>
            {shown.map((s, j) => <span key={s.key} data-state={picks[s.key] ? 'done' : j === i ? 'now' : 'wait'} />)}
          </span>
        </span>
      ),
    }, (
      <div key={d.key} className="e9o-slide" data-dir={dir}>
        <div className="e9o-stack" style={{ gap: T.sp.sm }}>
          <h1 ref={headRef} id={headId} tabIndex={-1} className="e9o-h" style={{ ...TT.display, margin: 0 }}>{label}</h1>
          {(d.address || facts) && (
            <p className="e9o-meta">
              {d.address && <span>{d.address}</span>}
              {facts && <span>{facts}</span>}
            </p>
          )}
        </div>
        <div role="group" aria-labelledby={headId} className="e9o-grid">
          {ONBOARD_CHOICES.map(k => {
            const Icon = CHOICE_ICON[k];
            const on = picks[d.key] === k;
            return (
              <button key={k} type="button" className="e9o-opt" aria-pressed={on} disabled={step === 'saving'} onClick={() => choose(d.key, k)}>
                <Icon size={24} strokeWidth={1.5} aria-hidden className="e9o-opt-i" />
                <span>{choiceLabel(k)}</span>
                <span className="e9o-opt-tick" aria-hidden><Check size={12} strokeWidth={3} /></span>
              </button>
            );
          })}
        </div>
      </div>
    ), (
      <>
        {leftOut > 0 && Number.isFinite(limit) && (
          <p className="e9o-limit">
            <span>{W ? W.notFit(leftOut) : `${leftOut} ${plural(leftOut, 'δεν χωρά', 'δεν χωρούν')} στο πακέτο σου.`}</span>
            <Btn variant="ghost" onClick={onUpgrade}>{W ? W.plans : 'Δες τα πακέτα'}</Btn>
          </p>
        )}
        {/* ΦΑΙΝΕΤΑΙ ΟΤΑΝ ΑΠΑΝΤΗΘΟΥΝ ΟΛΑ. Ο χώρος του μένει κρατημένος, ώστε το
            σώμα να μη μετακινείται όταν εμφανίζεται. */}
        <div className="e9o-cta" data-show={ready ? 'true' : 'false'}>
          <Btn variant="primary" field onClick={() => void save()} disabled={step === 'saving'}>
            {step === 'saving' ? (W ? W.saving : 'Αποθήκευση…') : (W ? W.go : 'Συνέχεια')}
          </Btn>
        </div>
      </>
    ));
  }

  // ── 2. Ανάγνωση: το αρχείο του χρήστη και τρία σημεία ────────────────────
  if (step === 'reading') {
    const labels = W ? W.found : FOUND_EL;
    const page = stage?.stage === 'page' && stage.pages > 1 ? (W ? W.page(stage.page, stage.pages) : `Σελίδα ${stage.page} από ${stage.pages}`) : null;
    return shell({ right: <CloseButton onClose={toStart} label={W ? W.cancel : 'Ακύρωση'} /> }, (
      <div className="e9o-stack" role="status" aria-live="polite" style={{ gap: T.sp.xxl }}>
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
        <span className="e9o-stack" style={{ gap: T.sp.xs }}>
          <h1 style={{ ...TT.h1, margin: 0 }}>{file?.photo ? (W ? W.readingPhoto : 'Διαβάζω τη φωτογραφία…') : (W ? W.reading : 'Διαβάζω το Ε9…')}</h1>
          <span className="e9o-sub">{page ?? ' '}</span>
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

  // ── 1. Καλωσόρισμα (και η αποτυχία, στο ίδιο σχήμα) ──────────────────────
  const title = (W ? W.title : 'Ανέβασε το Ε9 σου. Τα υπόλοιπα τα κάνουμε εμείς.').split(/(?<=\.) /);
  return shell({ right: <CloseButton onClose={() => setFocus(false)} label={closeLabel} /> }, (
    <div className="e9o-stack" style={{ gap: T.sp.section }}>
      {input}
      {!showSteps && (
        <span className="e9o-hero" aria-hidden data-tone={failure ? 'warn' : undefined}>
          <span className="e9o-glow" />
          <span className="e9o-float">
            <span className="e9o-tile e9o-tile-l" />
            <span className="e9o-tile e9o-tile-r" />
            <span className="e9o-tile e9o-tile-f"><BrandMark size={52} /></span>
          </span>
          <span className="e9o-floor" />
        </span>
      )}
      {failure ? (
        <div className="e9o-stack" style={{ gap: T.sp.sm }}>
          <h1 style={{ ...TT.display, margin: 0 }}>
            {W ? W.failTitle : failure.title}
            {!W && failure.info && <InfoDot text={failure.info} />}
          </h1>
          <p className="e9o-lead">{W ? W.failHint : failure.hint}</p>
        </div>
      ) : (
        // ΔΥΟ ΠΡΟΤΑΣΕΙΣ: η πρώτη τίτλος σε μία γραμμή, η δεύτερη ήσυχη από κάτω.
        <div className="e9o-stack" style={{ gap: T.sp.sm }}>
          <h1 className="e9o-title">{title[0]}</h1>
          {title[1] && <p className="e9o-lead">{title[1]}</p>}
        </div>
      )}
      {showSteps && (
        <div id={stepsId} className="e9o-steps">
          <Card gap={false}>
            <MyaadeSteps en={W ? { label: W.stepsLabel, login: W.stepLogin, save: W.stepSave } : undefined} />
          </Card>
        </div>
      )}
      {extra && <div className="e9o-extra">{extra}</div>}
    </div>
  ), (
    <>
      <Btn variant="primary" field onClick={pickFile}>
        <Upload size={18} strokeWidth={2} aria-hidden />
        {failure ? (W ? W.retry : 'Δοκίμασε άλλο αρχείο') : (W ? W.pick : 'Διάλεξε PDF ή φωτογραφία')}
      </Btn>
      <div className="e9o-quiet">
        <Btn variant="ghost" onClick={() => setShowSteps(s => !s)} expanded={showSteps} controls={stepsId}>{W ? W.where : 'Πού βρίσκω το Ε9;'}</Btn>
        <span className="e9o-dot" aria-hidden />
        <Btn variant="ghost" onClick={onManual}>{W ? W.manual : 'Χωρίς Ε9'}</Btn>
      </div>
    </>
  ));
}

// ═══ ΟΙ ΚΑΝΟΝΕΣ ΤΗΣ ΡΟΗΣ ═══════════════════════════════════════════════════
// Κλίμακα 8 (8/16/24/32/48), γωνίες 14 για επιφάνειες και πλακίδια, 24 για την
// κάρτα του υπολογιστή, 28 για το σήμα (σχήμα εικονιδίου εφαρμογής). Χρώματα
// μόνο από τα tokens του globals.css, ώστε το σκοτεινό να βγαίνει μόνο του.
// Κινήσεις 150–300 ms με ease-out· το ελατήριο της επιλογής με μικρή υπέρβαση.
// Το `prefers-reduced-motion` σβήνει αιώρηση, σάρωση και ολίσθηση.
/** Ease-out για όλες τις μεταβάσεις· ελατήριο με μικρή υπέρβαση για την επιλογή. */
const OUT = 'cubic-bezier(.2,.8,.2,1)';
const SPRING = 'cubic-bezier(.34,1.56,.64,1)';
const E9O_CSS = `
.e9o{--btn-h:52px;--btn-radius:14px;--btn-fs:15px;--btn-pad:0 24px;width:100%;box-sizing:border-box;text-align:center;color:var(--text-primary);font-family:${T.font.sans}}
.e9o *{box-sizing:border-box}
.e9o[data-full="true"]{position:fixed;inset:0;z-index:950;display:flex;overflow-y:auto;overscroll-behavior:contain;background:var(--bg-base)}
.e9o-canvas{position:relative;display:flex;flex-direction:column;width:100%;max-width:420px;margin:0 auto}
.e9o[data-full="true"] .e9o-canvas{min-height:100%;padding:0 16px}
.e9o[data-full="false"] .e9o-canvas{padding:32px 0}
.e9o-top{display:grid;grid-template-columns:48px 1fr 48px;align-items:center;min-height:64px;padding-top:env(safe-area-inset-top,0px)}
.e9o-top-l{justify-self:start;display:flex}
.e9o-top-r{justify-self:end;display:flex}
.e9o-top-m{justify-self:center;display:flex}
.e9o-body{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px 0 32px}
.e9o-foot{display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:16px 0 calc(16px + env(safe-area-inset-bottom,0px))}
.e9o-stack{display:flex;flex-direction:column;align-items:center;width:100%}
.e9o-foot>.po-btn[data-variant="primary"],.e9o-cta .po-btn[data-variant="primary"]{box-shadow:0 1px 2px color-mix(in srgb,var(--shadow-ink) 12%,transparent),0 12px 24px -12px color-mix(in srgb,var(--accent) 70%,transparent)}
.e9o-quiet{display:flex;align-items:center;justify-content:center;gap:4px}
.e9o-quiet .po-btn{--btn-h:44px;--btn-fs:14px;--btn-pad:0 12px;font-weight:600 !important}
.e9o-dot{width:3px;height:3px;border-radius:999px;background:var(--border-strong)}
.e9o-title{margin:0;font-size:32px;line-height:1.15;font-weight:700;letter-spacing:-.025em;text-wrap:balance}
.e9o-lead{margin:0;max-width:320px;font-size:17px;line-height:1.5;color:var(--text-secondary);text-wrap:pretty}
.e9o-steps,.e9o-extra{width:100%;text-align:left}
.e9o-steps{animation:e9o-rise 240ms ${OUT} both}

/* Το σήμα σε στοίβα: τρία πλακίδια, φως από πάνω, σκιά στο πάτωμα. */
.e9o-hero{position:relative;display:grid;place-items:center;width:208px;height:176px}
.e9o-glow{position:absolute;inset:0;border-radius:999px;background:radial-gradient(closest-side,color-mix(in srgb,var(--accent) 20%,transparent),transparent);filter:blur(8px)}
.e9o-float{position:relative;width:112px;height:112px;animation:e9o-float 5s ease-in-out infinite alternate}
.e9o-tile{position:absolute;inset:0;border-radius:28px}
.e9o-tile-l,.e9o-tile-r{background:linear-gradient(180deg,var(--bg-surface) 0%,color-mix(in srgb,var(--accent) 10%,var(--bg-elevated)) 100%);border:1px solid var(--border-default);box-shadow:inset 0 1px 0 color-mix(in srgb,white 50%,transparent),0 1px 2px color-mix(in srgb,var(--shadow-ink) 10%,transparent),0 12px 24px -10px color-mix(in srgb,var(--shadow-ink) 30%,transparent)}
.e9o-tile-l{transform:translate(-44px,12px) rotate(-14deg) scale(.82)}
.e9o-tile-r{transform:translate(44px,12px) rotate(14deg) scale(.82)}
.e9o-tile-f{display:grid;place-items:center;color:var(--accent-text);background:linear-gradient(160deg,color-mix(in srgb,var(--accent) 72%,white) 0%,var(--accent) 52%,color-mix(in srgb,var(--accent) 80%,black) 100%);box-shadow:inset 0 1px 0 color-mix(in srgb,white 45%,transparent),inset 0 -1px 0 color-mix(in srgb,black 16%,transparent),0 1px 2px color-mix(in srgb,var(--shadow-ink) 18%,transparent),0 10px 20px -8px color-mix(in srgb,var(--accent) 55%,transparent),0 28px 48px -20px color-mix(in srgb,var(--accent) 70%,transparent)}
.e9o-hero[data-tone="warn"] .e9o-tile-f{filter:saturate(.2)}
.e9o-floor{position:absolute;bottom:0;left:50%;width:128px;height:16px;margin-left:-64px;border-radius:999px;background:radial-gradient(closest-side,color-mix(in srgb,var(--shadow-ink) 22%,transparent),transparent);animation:e9o-floor 5s ease-in-out infinite alternate}
@keyframes e9o-float{from{transform:translateY(0)}to{transform:translateY(-8px)}}
@keyframes e9o-floor{from{transform:scaleX(1);opacity:1}to{transform:scaleX(.86);opacity:.7}}

/* Ανάγνωση: το αρχείο του χρήστη. */
.e9o-thumb{position:relative;display:block;width:168px;height:216px;border-radius:14px;overflow:hidden;background:var(--bg-elevated);border:1px solid var(--border-subtle);box-shadow:0 1px 2px color-mix(in srgb,var(--shadow-ink) 10%,transparent),0 16px 40px -16px color-mix(in srgb,var(--shadow-ink) 40%,transparent)}
.e9o-thumb img{display:block;width:100%;height:100%;object-fit:cover}
.e9o-scan{position:absolute;left:0;right:0;top:0;bottom:60%;background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--accent) 22%,transparent) 85%,var(--accent) 100%);opacity:.9;animation:e9o-scan 1.8s cubic-bezier(.45,0,.55,1) infinite alternate}
@keyframes e9o-scan{from{transform:translateY(-100%)}to{transform:translateY(150%)}}
.e9o-file{position:relative;display:flex;align-items:center;gap:16px;width:100%;max-width:320px;padding:16px;border-radius:14px;overflow:hidden;text-align:left;background:var(--bg-surface);border:1px solid var(--border-subtle);box-shadow:0 1px 2px color-mix(in srgb,var(--shadow-ink) 8%,transparent),0 16px 32px -16px color-mix(in srgb,var(--shadow-ink) 28%,transparent)}
.e9o-file-i{display:grid;place-items:center;flex-shrink:0;width:48px;height:48px;border-radius:10px;color:var(--accent);background:var(--accent-soft)}
.e9o-file-t{display:flex;flex-direction:column;gap:4px;min-width:0}
.e9o-file-n{font-size:15px;font-weight:600;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.e9o-file-s{font-size:13px;line-height:1.3;color:var(--text-tertiary);font-variant-numeric:tabular-nums}
.e9o-file-bar{position:absolute;left:0;bottom:0;height:2px;width:40%;border-radius:999px;background:var(--accent);animation:e9o-bar 1.4s cubic-bezier(.45,0,.55,1) infinite}
@keyframes e9o-bar{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
.e9o-sub{font-size:13px;line-height:1.4;color:var(--text-tertiary);font-variant-numeric:tabular-nums}
.e9o-found{list-style:none;margin:0;padding:0 16px;display:flex;flex-direction:column;width:100%;max-width:320px;text-align:left;border-radius:14px;border:1px solid var(--border-subtle)}
.e9o-found>li{display:flex;align-items:center;gap:12px;min-height:48px;font-size:15px;color:var(--text-tertiary);transition:color 200ms ${OUT}}
.e9o-found>li+li{border-top:1px solid var(--border-subtle)}
.e9o-found>li[data-state="yes"]{color:var(--text-primary)}
.e9o-found>li[data-state="wait"] svg{color:var(--border-default)}
.e9o-found-i{color:var(--accent);animation:e9o-pop 260ms ${SPRING} both}
.e9o-found-n{margin-left:auto;font-weight:600;font-variant-numeric:tabular-nums;animation:e9o-rise 200ms ${OUT} both}

/* Ένα ακίνητο τη φορά. */
.e9o-prog{display:flex;flex-direction:column;align-items:center;gap:8px}
.e9o-prog-t{font-size:13px;line-height:1;font-weight:600;color:var(--text-secondary);font-variant-numeric:tabular-nums}
.e9o-prog-bar{display:flex;gap:4px;width:96px}
.e9o-prog-bar>span{flex:1;height:4px;border-radius:999px;background:var(--border-subtle);transition:background-color 200ms ${OUT}}
.e9o-prog-bar>span[data-state="now"]{background:color-mix(in srgb,var(--accent) 40%,var(--border-subtle))}
.e9o-prog-bar>span[data-state="done"]{background:var(--accent)}
.e9o-slide{display:flex;flex-direction:column;align-items:center;gap:32px;width:100%;animation:e9o-in-r 260ms ${OUT} both}
.e9o-slide[data-dir="back"]{animation-name:e9o-in-l}
@keyframes e9o-in-r{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:none}}
@keyframes e9o-in-l{from{opacity:0;transform:translateX(-24px)}to{opacity:1;transform:none}}
.e9o-h:focus{outline:none}
.e9o-meta{margin:0;display:flex;flex-direction:column;gap:2px;font-size:14px;line-height:1.45;color:var(--text-tertiary);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.e9o-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;width:100%}
.e9o-opt{all:unset;box-sizing:border-box;position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:16px;min-height:112px;padding:16px;border-radius:14px;cursor:pointer;text-align:left;font-size:15px;line-height:1.25;font-weight:600;color:var(--text-primary);background:var(--bg-surface);border:1px solid var(--border-default);box-shadow:0 1px 2px color-mix(in srgb,var(--shadow-ink) 6%,transparent);transition:border-color 150ms ${OUT},background-color 150ms ${OUT},box-shadow 150ms ${OUT},transform 150ms ${OUT};-webkit-tap-highlight-color:transparent}
.e9o-opt-i{color:var(--text-secondary);transition:color 150ms ${OUT}}
.e9o-opt-tick{position:absolute;top:12px;right:12px;display:grid;place-items:center;width:20px;height:20px;border-radius:999px;color:var(--accent-text);background:var(--accent);opacity:0;transform:scale(.5);transition:opacity 150ms ${OUT},transform 220ms ${SPRING}}
@media (hover:hover){.e9o-opt:hover:not(:disabled){border-color:var(--border-strong);box-shadow:0 1px 2px color-mix(in srgb,var(--shadow-ink) 6%,transparent),0 8px 20px -12px color-mix(in srgb,var(--shadow-ink) 30%,transparent)}}
.e9o-opt:active:not(:disabled){transform:scale(.97)}
.e9o-opt:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.e9o-opt[aria-pressed="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 7%,var(--bg-surface));box-shadow:inset 0 0 0 1px var(--accent);animation:e9o-spring 280ms ${SPRING}}
.e9o-opt[aria-pressed="true"] .e9o-opt-i{color:var(--accent)}
.e9o-opt[aria-pressed="true"] .e9o-opt-tick{opacity:1;transform:scale(1)}
.e9o-opt:disabled{cursor:default}
@keyframes e9o-spring{0%{transform:scale(.96)}60%{transform:scale(1.02)}100%{transform:scale(1)}}
.e9o-cta{transition:opacity 200ms ${OUT},transform 200ms ${OUT}}
.e9o-cta[data-show="false"]{visibility:hidden;opacity:0;transform:translateY(8px)}
.e9o-limit{margin:0;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:0 4px;font-size:14px;line-height:1.4;color:var(--text-secondary)}
.e9o-limit .po-btn{--btn-h:44px;--btn-fs:14px;--btn-pad:0 8px;color:var(--accent) !important}

/* «Έτοιμα.» */
.e9o-done{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:24px;width:100%;padding:16px 0;border-radius:14px}
.e9o-done:focus-visible{outline:2px solid var(--accent);outline-offset:4px}
.e9o-check{display:grid;place-items:center;width:80px;height:80px;border-radius:999px;color:var(--accent-text);background:var(--accent);box-shadow:0 0 0 8px var(--accent-soft),0 16px 32px -12px color-mix(in srgb,var(--accent) 70%,transparent);animation:e9o-pop 300ms ${SPRING} both}
.e9o-check path{stroke-dasharray:24;stroke-dashoffset:24;animation:e9o-draw 260ms ${OUT} 160ms forwards}
@keyframes e9o-draw{to{stroke-dashoffset:0}}
@keyframes e9o-pop{0%{opacity:0;transform:scale(.6)}100%{opacity:1;transform:scale(1)}}
@keyframes e9o-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.e9o-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:360px;animation:e9o-rise 240ms ${OUT} 200ms both}
.e9o-chip{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:600;color:var(--text-secondary);background:var(--bg-surface);border:1px solid var(--border-subtle)}
.e9o-chip svg{color:var(--accent)}
.e9o-chip-n{font-variant-numeric:tabular-nums;color:var(--text-tertiary)}

/* Υπολογιστής: η στήλη σε κάρτα, στο κέντρο ενός ήρεμου καμβά. */
@media (min-width:641px){
  .e9o[data-full="true"]{align-items:center;justify-content:center;padding:48px 24px;background:radial-gradient(1200px 600px at 50% -10%,color-mix(in srgb,var(--accent) 8%,transparent),transparent 60%),var(--bg-base)}
  .e9o[data-full="true"] .e9o-canvas{max-width:480px;min-height:min(720px,calc(100dvh - 96px));padding:8px 32px 24px;border-radius:24px;background:var(--bg-surface);border:1px solid var(--border-subtle);box-shadow:0 1px 2px color-mix(in srgb,var(--shadow-ink) 6%,transparent),0 24px 64px -24px color-mix(in srgb,var(--shadow-ink) 28%,transparent)}
  .e9o[data-full="true"] .e9o-opt{background:var(--bg-base)}
  .e9o[data-full="true"] .e9o-opt[aria-pressed="true"]{background:color-mix(in srgb,var(--accent) 7%,var(--bg-surface))}
  .e9o[data-full="true"] .e9o-file,.e9o[data-full="true"] .e9o-chip{background:var(--bg-base)}
}
@media (max-width:359px){
  .e9o-title{font-size:26px}
  .e9o-hero{transform:scale(.86)}
}
@media (prefers-reduced-motion:reduce){
  .e9o *,.e9o *::before,.e9o *::after{animation-duration:1ms !important;animation-iteration-count:1 !important;transition-duration:1ms !important}
  .e9o-float,.e9o-floor,.e9o-scan,.e9o-file-bar{animation:none !important}
  .e9o-scan{opacity:.35;transform:translateY(60%)}
}
`;

'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ: ΑΝΕΒΑΣΕ ΤΟ Ε9, ΤΑ ΥΠΟΛΟΙΠΑ ΑΠΟ ΕΜΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο χρήστης χωρίς ακίνητο βλέπει μία οθόνη: τίτλο, ένα κουμπί και δύο ήσυχα
// κουμπιά κειμένου. Μόνο τυπογραφία και τα κομμάτια της εφαρμογής (απόφαση
// ιδιοκτήτη 06/12/2026: η ζωγραφισμένη «σελίδα Ε9» έμοιαζε ψεύτικη). Τέσσερα βήματα, στην ίδια θέση της σελίδας:
//   1. «Βγάλε φωτογραφία ή διάλεξε αρχείο» → διάβασμα (myaadeRead.ts, το ίδιο
//      με το παράθυρο της εισαγωγής).
//   2. Ανάγνωση: ο δείκτης φόρτωσης της εφαρμογής και τρία σημεία σε λίστα που
//      τσεκάρονται ΜΟΝΟ με ό,τι βρέθηκε στο έγγραφο.
//   3. «Τι κάνει το καθένα;» → μία κάρτα ανά ακίνητο, τέσσερις επιλογές σε
//      πλέγμα 2×2 (lib/myaade/onboard.ts). Πραγματικά κουμπιά με `aria-pressed`
//      (ChipToggle). ΤΙΠΟΤΑ ΔΕΝ ΓΡΑΦΕΤΑΙ ΠΡΙΝ ΑΠΟ ΤΟ «Συνέχεια».
//   4. Καταχώρηση με το `commitImport` (lib/myaade/commit.ts), ένα «Έτοιμα.»
//      κάτω από το δευτερόλεπτο (παραλείπεται με πάτημα) και η Επισκόπηση του
//      πρώτου ακινήτου.
// «Χωρίς Ε9» ανοίγει τον υπάρχοντα οδηγό. Το όριο του πακέτου ισχύει όπως στη
// μαζική εισαγωγή: όσα δεν χωρούν δεν μπαίνουν και το λέμε σε μία γραμμή.
//
// ΛΙΓΕΣ ΛΕΞΕΙΣ (απόφαση ιδιοκτήτη 01/12/2026). Καμία παράγραφος εξήγησης.
//
// Η ΚΑΡΤΑ ΞΕΚΙΝΑ ΜΕ «Ακίνητο 1» ΚΑΙ Η ΔΙΕΥΘΥΝΣΗ ΕΙΝΑΙ ΔΕΥΤΕΡΕΥΟΥΣΑ, σε κεφαλαία
// όπως τη τυπώνει η ΑΑΔΕ. Τα πεζά θέλουν τόνο που δεν βγαίνει από τα κεφαλαία
// χωρίς λεξικό («Παραδειγματος» θα ήταν λάθος): ο κανόνας του `suggestName`.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, ChipToggle, Card } from '@/components/Theme';
import { Camera, CheckCircle2, Circle, CircleDashed } from 'lucide-react';
import { notifyError } from '@/components/Toast';
import { useAppEn } from '@/lib/i18n/appEn';
import { MYAADE_ACCEPT, isPhotoFile } from '@/lib/myaade/accept';
import { freeSlots } from '@/lib/myaade/planLimit';
import { ONBOARD_CHOICES, missingPicks, onboardRows, type OnboardPicks, type OnboardChoice } from '@/lib/myaade/onboard';
import type { Draft } from '@/lib/myaade/review';
import { plural } from '@/lib/core/greek';
import { athensToday } from '@/lib/core/time';
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events';
import { MyaadeSteps, Note, MYAADE_CSS } from './MyaadeSteps';
import { InfoDot } from './UIComponents';
import type { Failure } from './myaadeRead';
import type { MyAadeImport } from '@/lib/myaade/types';

const CHOICE_EL: Record<OnboardChoice, string> = { rent_long: 'Το νοικιάζω', rent_short: 'Airbnb', vacant: 'Άδειο', own_use: 'Μένω εγώ' };
/** Τα τρία σημεία της ανάγνωσης. Όχι «ΕΝΦΙΑ»: το Ε9 δεν έχει ποσό ΕΝΦΙΑ και το τσεκάρισμα θα έλεγε ψέματα. */
const FOUND_EL = ['Ακίνητα', 'Τ.μ.', 'Όροφοι'] as const;

/** Πόσο μένει το «Έτοιμα.» πριν από την Επισκόπηση. Κάτω από ένα δευτερόλεπτο. */
const DONE_MS = 800;
/** Το κενό ανάμεσα σε δύο τσεκαρίσματα της ανάγνωσης. */
const TICK_MS = 180;

type Step = 'start' | 'reading' | 'choose' | 'saving' | 'done';

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

export default function E9Onboard({ userId, limit, onManual, onUpgrade, onDone }: {
  userId: string;
  /** Το όριο ακινήτων του πακέτου (`propertyLimit`). */
  limit: number;
  /** «Χωρίς Ε9»: ο υπάρχων οδηγός. */
  onManual: () => void;
  /** Το υπάρχον παράθυρο αναβάθμισης. */
  onUpgrade: () => void;
  /** Μετά την καταχώρηση: το πρώτο νέο ακίνητο, για την Επισκόπησή του. */
  onDone: (firstId: string) => void | Promise<void>;
}) {
  const E = useAppEn('shell');
  const W = E?.empty.e9 ?? null;
  const supabase = useMemo(() => createClient(), []);
  const inputId = useId();
  const stepsId = useId();
  const reasonId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [step, setStep] = useState<Step>('start');
  const [showSteps, setShowSteps] = useState(false);
  const [photo, setPhoto] = useState(false);
  const [found, setFound] = useState<(boolean | null)[]>([null, null, null]);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [doc, setDoc] = useState<MyAadeImport | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [picks, setPicks] = useState<OnboardPicks>({});
  const [tried, setTried] = useState(false);
  const firstId = useRef<string | null>(null);

  const pickFile = () => document.getElementById(inputId)?.click();

  // ΤΟ ΚΕΝΟ ΤΗΣ ΛΙΣΤΑΣ ΕΙΝΑΙ ΜΕΤΡΗΜΕΝΟ: η οθόνη φαίνεται μόνο όταν τα ακίνητα
  // φόρτωσαν άδεια (page.tsx), οπότε κάθε ακίνητο του εγγράφου είναι νέο.
  const readFile = async (f: File | undefined) => {
    if (!f) return;
    setFailure(null); setPhoto(isPhotoFile(f)); setFound([null, null, null]); setShowSteps(false); setStep('reading');
    // Ο αναλυτής και ο αναγνώστης PDF κατεβαίνουν μόνο τώρα: η κενή οθόνη μένει ελαφριά.
    const [{ readMyaadeFile }, { buildDrafts }] = await Promise.all([import('./myaadeRead'), import('@/lib/myaade/review')]);
    const res = await readMyaadeFile(f, () => {});
    if (!res.ok) { setFailure(res.failure); setStep('start'); return; }
    const rows = buildDrafts(res.doc, [], freeSlots(limit, 0));
    if (!rows.some(r => r.include)) { setFailure({ title: 'Δεν βρήκαμε ακίνητα', hint: 'Ανέβασε το Ε9 από το myAADE.' }); setStep('start'); return; }
    // ΤΑ ΤΣΕΚ ΕΙΝΑΙ ΑΠΟ ΤΟ ΕΓΓΡΑΦΟ: ό,τι δεν βρέθηκε μένει παύλα, ποτέ τσεκ.
    const marks = [true, rows.some(r => r.sqm.trim() !== ''), rows.some(r => r.floor.trim() !== '')];
    if (reducedMotion()) { setFound(marks); await wait(300); }
    else for (let i = 0; i < marks.length; i++) { setFound(m => m.map((v, j) => (j === i ? marks[i] : v))); await wait(TICK_MS); }
    await wait(reducedMotion() ? 0 : 220);
    setDoc(res.doc); setDrafts(rows); setPicks({}); setTried(false); setStep('choose');
  };

  const shown = drafts.filter(d => d.include);
  const leftOut = drafts.filter(d => !d.include && d.overPlan).length;
  const missing = missingPicks(drafts, picks);
  const answered = shown.length - missing.length;

  const save = async () => {
    if (step !== 'choose' || !doc) return;
    if (missing.length) {
      // Το κουμπί φαίνεται ανενεργό· με πληκτρολόγιο ή αναγνώστη οθόνης το
      // πάτημα λέει τι λείπει και πηγαίνει στο πρώτο που θέλει απάντηση.
      setTried(true);
      listRef.current?.querySelector<HTMLElement>(`[data-key="${missing[0]}"] button`)?.focus();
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

  // ── «Έτοιμα.»: κάτω από ένα δευτερόλεπτο, ένα πάτημα το προσπερνά ────────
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
  // Μόνο οι κανόνες: τα σχόλια του MYAADE_CSS είναι ελληνικά και δεν χρειάζεται να φτάσουν στη σελίδα.
  const css = <style>{MYAADE_CSS.replace(/\/\*[\s\S]*?\*\//g, '') + E9O_CSS}</style>;

  // ── 4. «Έτοιμα.»: το σήμα ελέγχου της εφαρμογής στο φόντο της σελίδας ──
  if (step === 'done') {
    return (
      <div className="e9o e9o-reading">
        <button type="button" className="e9o-done" onClick={finish}>
          <CheckCircle2 size={28} aria-hidden style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <span role="status" style={{ ...TT.h1 }}>{W ? W.done : 'Έτοιμα.'}</span>
        </button>
        {css}
      </div>
    );
  }

  // ── 3. «Τι κάνει το καθένα;» ─────────────────────────────────────────────
  if (step === 'choose' || step === 'saving') {
    const ready = missing.length === 0;
    return (
      <div className="e9o e9o-choose">
        <div className="e9o-head">
          <h1 style={{ ...TT.h1, margin: 0 }}>{W ? W.ask : 'Τι κάνει το καθένα;'}</h1>
          <span aria-live="polite" style={{ ...TT.caption, flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>{W ? W.count(answered, shown.length) : `${answered} από ${shown.length}`}</span>
        </div>
        <ul ref={listRef} className="e9o-list">
          {shown.map((d, i) => {
            const label = W ? W.untitled(i + 1) : `Ακίνητο ${i + 1}`;
            const facts = W ? W.meta(d.sqm || null, d.floor.trim() || null)
              : [d.sqm ? `${d.sqm}\u00a0τ.μ.` : null, d.floor.trim() ? `όροφος ${d.floor.trim()}` : null].filter(Boolean).join(' · ');
            const meta = [d.address, facts].filter(Boolean).join(' · ');
            return (
              <li key={d.key} data-key={d.key}>
                <Card gap={false}>
                  <div style={{ fontFamily: T.font.sans, fontSize: 16, lineHeight: 1.3, fontWeight: 600, color: 'var(--text-primary)' }}>{label}</div>
                  {meta && <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-base)', lineHeight: 1.45, color: 'var(--text-tertiary)', marginTop: T.sp.xs, overflowWrap: 'anywhere', fontVariantNumeric: 'tabular-nums' }}>{meta}</div>}
                  <div role="group" aria-label={d.address ? `${label}, ${d.address}` : label} className="e9o-grid">
                    {ONBOARD_CHOICES.map(k => (
                      <ChipToggle key={k} size="lg" on={picks[d.key] === k} disabled={step === 'saving'}
                        onClick={() => setPicks(p => ({ ...p, [d.key]: k }))}>
                        {W ? W.choices[k] : CHOICE_EL[k]}
                      </ChipToggle>
                    ))}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
        {leftOut > 0 && Number.isFinite(limit) && (
          <div style={{ marginTop: T.sp.lg }}>
            <Note tone="info" action={{ label: W ? W.plans : 'Δες τα πακέτα', onClick: onUpgrade }}>
              {W ? W.notFit(leftOut) : `${leftOut} ${plural(leftOut, 'δεν χωρά', 'δεν χωρούν')} στο πακέτο σου.`}
            </Note>
          </div>
        )}
        <div className="e9o-actions">
          {/* Ώσπου να απαντηθούν όλα, το δευτερεύον κουμπί της εφαρμογής: διαβάζεται,
              μένει στη σειρά Tab και το πάτημα λέει τι λείπει. */}
          <Btn variant={ready ? 'primary' : 'secondary'} size="lg" field onClick={() => void save()} disabled={step === 'saving'} describedBy={ready ? undefined : reasonId}>
            {step === 'saving' ? (W ? W.saving : 'Αποθήκευση…') : (W ? W.go : 'Συνέχεια')}
          </Btn>
          <p id={reasonId} role="status" aria-live="polite" className={tried && !ready ? undefined : 'sr-only'} style={{ ...TT.caption, margin: 0, textAlign: 'center' }}>{ready ? '' : (W ? W.missing : 'Διάλεξε για όλα.')}</p>
        </div>
        {css}
      </div>
    );
  }

  // ── 2. Διαβάζεται: ο δείκτης της εφαρμογής, ο τίτλος, τρία σημεία ───────
  if (step === 'reading') {
    const labels = W ? W.found : FOUND_EL;
    return (
      <div className="e9o e9o-reading" role="status" aria-live="polite">
        <div style={{ display: 'flex', alignItems: 'center', gap: T.sp.md }}>
          <span aria-hidden className="e9o-spin" />
          <h1 style={{ ...TT.h1, margin: 0 }}>{photo ? (W ? W.readingPhoto : 'Διαβάζω τη φωτογραφία…') : (W ? W.reading : 'Διαβάζω το Ε9…')}</h1>
        </div>
        <ul className="e9o-found">
          {labels.map((l, i) => (
            <li key={l} data-state={found[i] === null ? 'wait' : found[i] ? 'yes' : 'no'} style={{ ...TT.body, color: found[i] ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
              {found[i] === true ? <CheckCircle2 size={18} aria-hidden style={{ color: 'var(--accent)' }} />
                : found[i] === false ? <CircleDashed size={18} aria-hidden style={{ color: 'var(--text-tertiary)' }} />
                : <Circle size={18} aria-hidden style={{ color: 'var(--border-default)' }} />}
              {l}
            </li>
          ))}
        </ul>
        {css}
      </div>
    );
  }

  // ── 1. Η κενή οθόνη (και η αποτυχία, στο ίδιο σχήμα): μόνο τυπογραφία ───
  return (
    <div className="e9o e9o-start">
      {input}
      {failure ? (
        <>
          <h1 style={{ ...TT.display, margin: 0 }}>
            {W ? W.failTitle : failure.title}
            {!W && failure.info && <InfoDot text={failure.info} />}
          </h1>
          <p style={{ ...TT.body, color: 'var(--text-secondary)', margin: `${T.sp.sm}px 0 0` }}>{W ? W.failHint : failure.hint}</p>
        </>
      ) : (
        // ΔΥΟ ΠΡΟΤΑΣΕΙΣ, ΔΥΟ ΓΡΑΜΜΕΣ: το `balance` έσπαγε μετά το «Τα».
        <h1 style={{ ...TT.display, margin: 0 }}>{(W ? W.title : 'Ανέβασε το Ε9. Τα υπόλοιπα από εμάς.').split(/(?<=\.) /).map(l => <span key={l} style={{ display: 'block' }}>{l}</span>)}</h1>
      )}
      {showSteps && (
        <div id={stepsId} style={{ marginTop: T.sp.xxl }}>
          <Card gap={false}>
            <MyaadeSteps en={W ? { label: W.stepsLabel, login: W.stepLogin, save: W.stepSave } : undefined} />
          </Card>
        </div>
      )}
      <div className="e9o-actions">
        <Btn variant="primary" size="lg" field onClick={pickFile}>
          <Camera size={16} aria-hidden />
          {failure ? (W ? W.retry : 'Δοκίμασε άλλο αρχείο') : (W ? W.pick : 'Βγάλε φωτογραφία ή διάλεξε αρχείο')}
        </Btn>
        <div className="e9o-quiet">
          <Btn variant="ghost" onClick={() => setShowSteps(s => !s)} expanded={showSteps} controls={stepsId}>{W ? W.where : 'Πού βρίσκω το Ε9;'}</Btn>
          <Btn variant="ghost" onClick={onManual}>{W ? W.manual : 'Χωρίς Ε9'}</Btn>
        </div>
      </div>
      {css}
    </div>
  );
}

// ═══ ΟΙ ΚΑΝΟΝΕΣ ΤΗΣ ΟΘΟΝΗΣ: ΜΟΝΟ ΔΙΑΤΑΞΗ ═══════════════════════════════
// Η όψη είναι της εφαρμογής: `Btn`, `Card`, `ChipToggle`, `TT`. Εδώ μένουν η
// στήλη, τα κενά (8/16/24/32) και το πλέγμα 2×2. Η επιλογή γεμίζει με accent
// όπως ο επιλογέας εργαλείων (`.po-tool-seg`). Στο τηλέφωνο το κύριο κουμπί
// κάθεται κάτω, στη ζώνη του αντίχειρα, με το περιθώριο της ασφαλούς περιοχής.
const E9O_CSS = `
.e9o{width:100%;max-width:440px;margin:0 auto;text-align:left;box-sizing:border-box}
.e9o-choose{max-width:560px}
.e9o-actions{margin-top:32px;display:flex;flex-direction:column;gap:8px}
.e9o-quiet{display:flex;justify-content:flex-start;gap:8px;margin-left:-18px}
.e9o-head{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin-bottom:16px}
.e9o-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:16px}
.e9o-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:16px}
.e9o-grid > .po-chip{width:100%;font-size:var(--fs-md) !important}
.e9o-grid > .po-chip[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--accent-text);font-weight:600}
@media (hover:hover){.e9o-grid > .po-chip[aria-pressed="true"]:hover:not(:disabled){color:var(--accent-text)}}
.e9o-spin{inline-size:18px;block-size:18px;flex-shrink:0;border-radius:999px;border:2px solid var(--border-subtle);border-top-color:var(--accent);animation:spin .7s linear infinite}
.e9o-found{list-style:none;margin:24px 0 0;padding:0;display:flex;flex-direction:column;gap:12px}
.e9o-found > li{display:flex;align-items:center;gap:12px}
.e9o-done{all:unset;cursor:pointer;display:flex;align-items:center;gap:12px;padding:8px 0;border-radius:10px}
.e9o-done:focus-visible{outline:2px solid var(--accent);outline-offset:4px}
@media (prefers-reduced-motion: reduce){.e9o-spin{animation:none}}
@media (max-width:640px){
  .e9o{padding:0 8px}
  .e9o-start{padding-top:48px;padding-bottom:152px}
  .e9o-host{align-items:flex-start !important}
  .e9o-reading{padding-top:16px}
  .e9o-choose{padding-top:16px;padding-bottom:112px}
  .e9o-start .e9o-actions,.e9o-choose .e9o-actions{position:fixed;left:0;right:0;bottom:0;z-index:5;margin:0;padding:12px 24px calc(12px + env(safe-area-inset-bottom,0px));background:var(--bg-base);border-top:1px solid var(--border-subtle)}
  .e9o-quiet{justify-content:center;margin-left:0}
}
`;

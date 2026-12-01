'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ: ΑΝΕΒΑΣΕ ΤΟ Ε9, ΤΑ ΥΠΟΛΟΙΠΑ ΑΠΟ ΕΜΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο χρήστης χωρίς ακίνητο βλέπει μία οθόνη: τίτλο, ένα κουμπί, δύο ήσυχους
// συνδέσμους. Τρία βήματα, όλα στην ίδια θέση της σελίδας:
//   1. «Βγάλε φωτογραφία ή διάλεξε αρχείο» → διάβασμα (myaadeRead.ts, το ίδιο
//      με το παράθυρο της εισαγωγής).
//   2. «Τι κάνει το καθένα;» → τέσσερις επιλογές ανά ακίνητο (lib/myaade/onboard.ts).
//      Πραγματικά κουμπιά με `aria-pressed` (Segmented). ΤΙΠΟΤΑ ΔΕΝ ΓΡΑΦΕΤΑΙ
//      ΠΡΙΝ ΑΠΟ ΤΟ «Συνέχεια».
//   3. Καταχώρηση με το `commitImport` (lib/myaade/commit.ts) και μετάβαση στην
//      Επισκόπηση του πρώτου ακινήτου.
// «Χωρίς Ε9» ανοίγει τον υπάρχοντα οδηγό. Το όριο του πακέτου ισχύει όπως στη
// μαζική εισαγωγή: όσα δεν χωρούν δεν μπαίνουν και το λέμε σε μία γραμμή.
//
// ΛΙΓΕΣ ΛΕΞΕΙΣ (απόφαση ιδιοκτήτη 01/12/2026). Καμία παράγραφος εξήγησης.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, LinkBtn, Segmented, Card } from '@/components/Theme';
import BrandMark from '@/components/BrandMark';
import { notifyError } from '@/components/Toast';
import { useAppEn } from '@/lib/i18n/appEn';
import { MYAADE_ACCEPT, isPhotoFile } from '@/lib/myaade/accept';
import { freeSlots } from '@/lib/myaade/planLimit';
import { ONBOARD_CHOICES, missingPicks, onboardRows, type OnboardPicks, type OnboardChoice } from '@/lib/myaade/onboard';
import type { Draft } from '@/lib/myaade/review';
import { plural } from '@/lib/core/greek';
import { athensToday } from '@/lib/core/time';
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events';
import { MyaadeSteps, CenterState, Note, MYAADE_CSS } from './MyaadeSteps';
import type { Failure } from './myaadeRead';
import type { MyAadeImport } from '@/lib/myaade/types';

const CHOICE_EL: Record<OnboardChoice, string> = { rent_long: 'Το νοικιάζω', rent_short: 'Airbnb', vacant: 'Άδειο', own_use: 'Μένω εγώ' };

type Step = 'start' | 'reading' | 'choose' | 'saving';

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
  const [pct, setPct] = useState<number | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [doc, setDoc] = useState<MyAadeImport | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [picks, setPicks] = useState<OnboardPicks>({});
  const [reason, setReason] = useState('');

  const pickFile = () => document.getElementById(inputId)?.click();

  // ΤΟ ΚΕΝΟ ΤΗΣ ΛΙΣΤΑΣ ΕΙΝΑΙ ΜΕΤΡΗΜΕΝΟ: η οθόνη φαίνεται μόνο όταν τα ακίνητα
  // φόρτωσαν άδεια (page.tsx), οπότε κάθε ακίνητο του εγγράφου είναι νέο.
  const readFile = async (f: File | undefined) => {
    if (!f) return;
    setFailure(null); setPhoto(isPhotoFile(f)); setPct(null); setStep('reading');
    // Ο αναλυτής και ο αναγνώστης PDF κατεβαίνουν μόνο τώρα: η κενή οθόνη μένει ελαφριά.
    const [{ readMyaadeFile }, { buildDrafts }] = await Promise.all([import('./myaadeRead'), import('@/lib/myaade/review')]);
    const res = await readMyaadeFile(f, s => { if (s.stage === 'page' && s.pages) setPct(Math.round((s.page / s.pages) * 100)); });
    if (!res.ok) { setFailure(res.failure); setStep('start'); return; }
    const rows = buildDrafts(res.doc, [], freeSlots(limit, 0));
    if (!rows.some(r => r.include)) { setFailure({ title: 'Δεν βρήκαμε ακίνητα', hint: 'Ανέβασε το Ε9 από το myAADE.' }); setStep('start'); return; }
    setDoc(res.doc); setDrafts(rows); setPicks({}); setReason(''); setStep('choose');
  };

  const shown = drafts.filter(d => d.include);
  const leftOut = drafts.filter(d => !d.include && d.overPlan).length;

  const save = async () => {
    if (step !== 'choose' || !doc) return;
    const missing = missingPicks(drafts, picks);
    if (missing.length) {
      setReason(W ? W.missing : 'Διάλεξε για όλα.');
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
    await onDone(res.created[0]);
  };

  const input = (
    <input id={inputId} type="file" accept={MYAADE_ACCEPT} className="sr-only" tabIndex={-1}
      aria-label={W ? W.fileLabel : 'Το Ε9, σε PDF ή φωτογραφία'}
      onChange={e => { void readFile(e.target.files?.[0]); e.currentTarget.value = ''; }} />
  );

  // ── 2. «Τι κάνει το καθένα;» ─────────────────────────────────────────────
  if (step === 'choose' || step === 'saving') {
    const options = ONBOARD_CHOICES.map(k => ({ value: k, label: W ? W.choices[k] : CHOICE_EL[k] }));
    return (
      <div className="e9o" style={{ maxWidth: 560, width: '100%', margin: '0 auto', textAlign: 'left' }}>
        <h1 style={{ ...TT.display, margin: `0 0 ${T.sp.xxl}px`, textAlign: 'center' }}>{W ? W.ask : 'Τι κάνει το καθένα;'}</h1>
        <Card pad="sm" gap={false} style={{ padding: 0, overflow: 'hidden' }}>
          <ul ref={listRef} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {shown.map((d, i) => {
              const title = d.address || (W ? W.untitled(i + 1) : `Ακίνητο ${i + 1}`);
              const meta = W ? W.meta(d.sqm || null, d.floor.trim() || null)
                : [d.sqm ? `${d.sqm} τ.μ.` : null, d.floor.trim() ? `όροφος ${d.floor.trim()}` : null].filter(Boolean).join(' · ');
              return (
                <li key={d.key} data-key={d.key} style={{ padding: `${T.sp.lg}px`, borderTop: i ? '1px solid var(--border-subtle)' : 'none', display: 'flex', flexDirection: 'column', gap: T.sp.md }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ ...TT.h2, overflowWrap: 'anywhere' }}>{title}</div>
                    {meta && <div style={{ ...TT.caption, marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>{meta}</div>}
                  </div>
                  <Segmented label={title} fill wrap disabled={step === 'saving'} className="e9o-seg"
                    options={options} value={(picks[d.key] ?? '') as OnboardChoice}
                    onChange={v => { setPicks(p => ({ ...p, [d.key]: v })); setReason(''); }} />
                </li>
              );
            })}
          </ul>
        </Card>
        {leftOut > 0 && Number.isFinite(limit) && (
          <div style={{ marginTop: T.sp.lg }}>
            <Note tone="info" action={{ label: W ? W.plans : 'Δες τα πακέτα', onClick: onUpgrade }}>
              {W ? W.notFit(leftOut) : `${leftOut} ${plural(leftOut, 'δεν χωρά', 'δεν χωρούν')} στο πακέτο σου.`}
            </Note>
          </div>
        )}
        <div style={{ marginTop: T.sp.xxl }}>
          <Btn variant="primary" field onClick={() => void save()} disabled={step === 'saving'} describedBy={reason ? reasonId : undefined}>
            {step === 'saving' ? (W ? W.saving : 'Αποθήκευση…') : (W ? W.go : 'Συνέχεια')}
          </Btn>
          <p id={reasonId} role="status" aria-live="polite" style={{ ...TT.caption, textAlign: 'center', margin: `${T.sp.sm}px 0 0`, minHeight: '1.45em' }}>{reason}</p>
        </div>
        <style>{MYAADE_CSS + E9O_CSS}</style>
      </div>
    );
  }

  // ── 1β. Διαβάζεται: το πολύ τρεις γραμμές ────────────────────────────────
  if (step === 'reading') {
    return (
      <div role="status" aria-live="polite" style={{ maxWidth: 360, width: '100%', margin: '0 auto', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: T.sp.lg }}>
        <h1 style={{ ...TT.h1, margin: 0 }}>{photo ? (W ? W.readingPhoto : 'Διαβάζω τη φωτογραφία…') : (W ? W.reading : 'Διαβάζω το Ε9…')}</h1>
        <div role="progressbar" aria-label={W ? W.reading : 'Διαβάζω το Ε9…'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct ?? undefined}
          className={pct == null ? 'e9o-bar e9o-bar-wait' : 'e9o-bar'}
          style={{ width: 'min(240px, 100%)', height: 6, borderRadius: T.radius.pill, background: 'var(--border-subtle)', overflow: 'hidden' }}>
          <div style={{ width: `${pct ?? 30}%`, height: '100%', borderRadius: T.radius.pill, background: 'var(--accent)', transition: 'width .3s' }} />
        </div>
        <span style={{ ...TT.caption }}>{photo ? (W ? W.photoNote : 'Η φωτογραφία δεν αποθηκεύεται.') : (W ? W.local : 'Μένει στη συσκευή σου.')}</span>
        <style>{E9O_CSS}</style>
      </div>
    );
  }

  // ── 1. Η κενή οθόνη ──────────────────────────────────────────────────────
  return (
    <div style={{ maxWidth: 440, width: '100%', margin: '0 auto', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {input}
      {failure ? (
        <CenterState tone="negative" title={W ? W.failTitle : failure.title} info={W ? undefined : failure.info}>
          <span style={{ ...TT.bodySm }}>{W ? W.failHint : failure.hint}</span>
          <Btn variant="primary" size="lg" onClick={pickFile}>{W ? W.retry : 'Δοκίμασε άλλο αρχείο'}</Btn>
        </CenterState>
      ) : (
        <>
          <div style={{ width: 80, height: 80, borderRadius: T.radius.modal, background: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: `0 auto ${T.sp.xxl}px`, color: 'var(--accent)' }}>
            <BrandMark size={52} />
          </div>
          <h1 style={{ ...TT.display, margin: `0 0 ${T.sp.section - 4}px` }}>{W ? W.title : 'Ανέβασε το Ε9. Τα υπόλοιπα από εμάς.'}</h1>
          <Btn variant="primary" size="lg" onClick={pickFile}>{W ? W.pick : 'Βγάλε φωτογραφία ή διάλεξε αρχείο'}</Btn>
        </>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: T.sp.xl, rowGap: T.sp.xs, marginTop: T.sp.lg }}>
        <LinkBtn tone="quiet" className="e9o-link" onClick={() => setShowSteps(s => !s)} expanded={showSteps} controls={stepsId}>
          {W ? W.where : 'Πού βρίσκω το Ε9;'}
        </LinkBtn>
        <LinkBtn tone="quiet" className="e9o-link" onClick={onManual}>{W ? W.manual : 'Χωρίς Ε9'}</LinkBtn>
      </div>
      {showSteps && (
        <div id={stepsId} style={{ marginTop: T.sp.lg, width: '100%', textAlign: 'left' }}>
          <Card pad="sm" gap={false}>
            <MyaadeSteps en={W ? { label: W.stepsLabel, login: W.stepLogin, save: W.stepSave } : undefined} />
          </Card>
        </div>
      )}
      <style>{E9O_CSS}</style>
    </div>
  );
}

// Οι κανόνες που θέλουν media query ή κίνηση. Ένα σημείο, με πρόθεμα `e9o-`.
// Η ΕΠΙΛΟΓΗ ΦΑΙΝΕΤΑΙ ΟΠΩΣ Η ΕΝΕΡΓΗ ΚΑΡΤΕΛΑ ΤΗΣ ΚΑΤΩ ΠΛΟΗΓΗΣΗΣ: χάπι accent-dim,
// γράμματα accent, λεπτό περίγραμμα accent-border για το σκοτεινό θέμα. Το
// λευκό πάνω σε γκρι της ράγας χανόταν σε τρεις σειρές.
const E9O_CSS = `
.po-link.e9o-link{min-height:44px;display:inline-flex;align-items:center}
.po-segmented.e9o-seg > .po-chip[aria-pressed="true"]{background:var(--accent-dim);color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent-border)}
@media (hover:hover){.po-segmented.e9o-seg > .po-chip[aria-pressed="true"]:hover:not(:disabled){color:var(--accent)}}
.e9o-bar-wait > div{animation:e9o-wait 1.4s ease-in-out infinite alternate}
@keyframes e9o-wait{from{transform:translateX(-30%)}to{transform:translateX(260%)}}
@media (prefers-reduced-motion: reduce){.e9o-bar-wait > div{animation:none}}
`;

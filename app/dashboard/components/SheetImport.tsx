'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΕΙΣΑΓΩΓΗ ΑΠΟ EXCEL: ΑΚΙΝΗΤΑ, ΕΝΟΙΚΙΑΣΤΕΣ ΚΑΙ ΜΙΣΘΩΣΕΙΣ ΑΠΟ ΤΟ ΦΥΛΛΟ ΠΟΥ ΕΧΕΙ ΗΔΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης ανεβάζει το δικό του φύλλο ή επικολλά τις γραμμές του. Δεν χρειάζεται να το
// αλλάξει: οι στήλες αναγνωρίζονται (lib/sheetImport/columns.ts) και όπου δεν είναι βέβαιο
// τίθεται μία ερώτηση. Βλέπει τι θα γραφτεί, το διορθώνει και μετά καταχωρεί.
//
// ΣΤΗ ΣΥΣΚΕΥΗ. Το αρχείο διαβάζεται στον περιηγητή, χωρίς AI και χωρίς αποστολή. Στη βάση
// φτάνουν μόνο οι γραμμές που επιβεβαίωσε ο χρήστης (sheetImportSave.ts).
//
// Τα λεκτικά ζουν στο `SHEET_EL` και, στα αγγλικά, στο MYAADE_EN.sheet (ίδιο σχήμα).
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, Download, Lock } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { FLOORS } from '@/lib/property/floors';
import { T, TT, Btn, LinkBtn, Badge, Modal, Segmented, SelectBox, fe } from '@/components/Theme';
import DotRow from '@/components/DotRow';
import { TextInput, NumberInput, CustomSelect, InfoDot } from './UIComponents';
import { DropZone } from './DropZone';
import { CenterState, Note, SelectAll, MYAADE_CSS } from './MyaadeSteps';
import { notify, notifyError } from '@/components/Toast';
import * as propertiesData from '@/lib/data/properties';
import * as tenantsData from '@/lib/data/tenants';
import { csvFileText } from '@/lib/core/csvFile';
import { SheetError } from '@/lib/core/readSheet';
import { grDate } from '@/lib/core/format';
import { athensToday } from '@/lib/core/time';
import { ensureDpa } from '@/lib/legal/dpa';
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events';
import { useAppEn } from '@/lib/i18n/appEn';
import type { KnownProperty } from '@/lib/myaade/match';
import { freeSlots } from '@/lib/myaade/planLimit';
import { singleFlight, BULK_MAX } from '@/lib/myaade/review';
import { undoImport, lastUndoable, importsLeft, undoUntilLabel, MYAADE_DAILY_IMPORTS, IMPORT_UNDO_HOURS, type ImportBatch } from '@/lib/myaade/commit';
import { toTable } from '@/lib/sheetImport/table';
import { readSheet, openQuestions, answer, FIELDS, type Field, type Sheet } from '@/lib/sheetImport/columns';
import { buildSheetDrafts, countDrafts, isNewDraft, writesTenant, type SheetDraft } from '@/lib/sheetImport/rows';
import * as cell from '@/lib/sheetImport/values';
import { saveSheet, hasPastRent, stillOccupied, undoSheetTenant } from './sheetImportSave';
import type { TenantsRow } from '@/lib/supabase/tables';
import { PROPERTY_TYPES, type PropertyType } from '@/lib/property/types';
import { SHEET_EL } from './sheetImportWords';
import { downloadSheetTemplate } from './sheets';

const ACCEPT = '.xlsx,.xls,.csv,.txt';
type Step = 'pick' | 'reading' | 'review' | 'saving' | 'done';

const CSS = `
.shi-paste{width:100%;box-sizing:border-box;min-height:96px;padding:12px 14px;resize:vertical;font:inherit;font-size:16px;line-height:1.5;color:var(--text-primary);background:var(--bg-surface);border:1px solid var(--border-default);border-radius:${T.radius.inner}px}
.shi-paste:focus{outline:none;border-color:var(--accent)}
.shi-q{display:grid;gap:${T.sp.md}px;padding:${T.sp.lg}px;border:1px solid var(--warning-border);border-radius:${T.radius.inner}px;background:var(--bg-elevated)}
.shi-other{white-space:nowrap;flex-shrink:0}
.shi-pick{display:grid;gap:${T.sp.sm}px}
.shi-pick .po-btn{width:100%;min-width:0;padding-inline:4px}
.shi-map{display:grid;margin:${T.sp.sm}px 0 0;padding:0;list-style:none}
.shi-map li{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);align-items:center;gap:${T.sp.md}px;padding:${T.sp.sm}px 0;border-top:1px solid var(--border-subtle)}
.shi-map b,.shi-map small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.shi-foot .po-link,.shi-other .po-link,.shi-other.po-link{font-size:var(--fs-sm)}
.shi-foot .po-link{display:inline-flex;align-items:center;text-decoration:none}
.mya-row .mya-disclose{margin-bottom:-4px}
#shi-cols > .mya-disclose{margin-left:-4px}
.shi-foot{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;padding-top:${T.sp.lg}px;border-top:1px solid var(--border-subtle);text-align:center}
`;

export default function SheetImport({ userId, limit, onUpgrade, onClose, onSaved, initialText }: {
  userId: string;
  /** Το όριο ακινήτων του πακέτου (`propertyLimit`). */
  limit: number;
  onUpgrade: () => void;
  onClose: () => void;
  /** Μετά την καταχώρηση ή την αναίρεση: ξαναφορτώνει τα ακίνητα. */
  onSaved: () => void | Promise<void>;
  /** Έτοιμες γραμμές, για τον πάγκο διάταξης (scripts/perf-bench/mobile.tsx). */
  initialText?: string;
}) {
  const supabase = useMemo(() => createClient(), []);
  const S = useAppEn('myaade')?.sheet ?? SHEET_EL;
  const inputId = useId(), pasteId = useId(), reasonId = useId();
  const [step, setStep] = useState<Step>('pick');
  const [failure, setFailure] = useState<{ title: string; hint: string } | null>(null);
  const [paste, setPaste] = useState('');
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [drafts, setDrafts] = useState<SheetDraft[]>([]);
  const [info, setInfo] = useState({ total: 0, skipped: 0 });
  const [paid, setPaid] = useState<'' | 'yes' | 'no'>('');
  const [showCols, setShowCols] = useState(false);
  const [known, setKnown] = useState<KnownProperty[] | null>(null);
  const [taken, setTaken] = useState<ReadonlySet<string>>(new Set());
  /** Ενοικιαστές χωρίς δόσεις από εισαγωγή που κόπηκε: αυτό το φύλλο τους συμπληρώνει. */
  const [unfinished, setUnfinished] = useState<TenantsRow[]>([]);
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [undoable, setUndoable] = useState<ImportBatch | null>(null);
  const [done, setDone] = useState<{ created: number; filled: number; tenants: number } | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [openKey, setOpenKey] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const today = athensToday();

  // ── ΤΙ ΞΕΡΕΙ ΗΔΗ Η ΕΦΑΡΜΟΓΗ: ακίνητα και ποια έχουν ενοικιαστή ──
  useEffect(() => {
    let live = true;
    void Promise.all([
      propertiesData.listWithError<KnownProperty>(supabase, userId, { columns: 'id,name,address,atak,sqm,ownership,floor,postal_code,year_built' }),
      tenantsData.occupiedProperties(supabase, userId),
      importsLeft(supabase, userId),
      lastUndoable(supabase, userId),
      tenantsData.withoutInstalments(supabase, userId),
    ]).then(([list, ten, n, last, open]) => {
      if (!live) return;
      // ΧΩΡΙΣ ΤΙΣ ΔΥΟ ΛΙΣΤΕΣ ΔΕΝ ΔΙΑΒΑΖΕΤΑΙ ΦΥΛΛΟ: κάθε ακίνητο θα έβγαινε νέο και κάθε μίσθωση διπλή.
      setLoadFailed(!!list.error || !!ten.error);
      setKnown(list.error ? [] : list.rows);
      setTaken(ten.ids); setUnfinished(open);
      setLeft(n); setUndoable(last);
    });
    return () => { live = false; };
  }, [supabase, userId, tick]);

  // ΟΣΟ ΓΡΑΦΕΤΑΙ, Η ΣΕΛΙΔΑ ΡΩΤΑ ΠΡΙΝ ΚΛΕΙΣΕΙ: μια διακοπή αφήνει ακίνητα χωρίς ενοικιαστή.
  useEffect(() => {
    if (step !== 'saving') return;
    const stop = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', stop);
    return () => window.removeEventListener('beforeunload', stop);
  }, [step]);

  const occupied = useMemo(() => stillOccupied(drafts, taken, unfinished), [drafts, taken, unfinished]);
  const slots = freeSlots(limit, known?.length ?? 0);
  const build = (s: Sheet) => {
    const r = buildSheetDrafts(s, known ?? [], slots);
    setSheet(s); setDrafts(r.drafts); setInfo({ total: r.total, skipped: r.skipped }); setOpenKey(null);
    return r;
  };

  const readText = (text: string) => {
    setFailure(null);
    const s = readSheet(toTable(text));
    if (!s.body.length) { setFailure(S.fail.empty); setStep('pick'); return; }
    const r = build(s);
    // Χωρίς στήλη ακινήτου ανοίγουν οι στήλες: ο χρήστης τη δείχνει, δεν ξαναρχίζει.
    setShowCols(r.noProperty); setPaid(''); setStep('review');
  };
  const readFile = async (f: File | undefined) => {
    if (!f) return;
    setFailure(null); setStep('reading');
    try { readText(await csvFileText(f)); }
    catch (e) { setFailure({ title: S.fail.unread.title, hint: e instanceof SheetError ? e.message : S.fail.unread.hint }); setStep('pick'); }
  };

  const [seeded, setSeeded] = useState(false);
  if (initialText && !seeded && known !== null) { setSeeded(true); readText(initialText); }

  const fieldLabel = (f: Field) => S.field[f];
  const shortLabel = (f: Field) => S.short[f] ?? S.field[f];
  const colName = (c: Sheet['columns'][number]) => c.title || S.column(c.index + 1);

  // ── ΤΙ ΛΕΙΠΕΙ ΠΡΙΝ ΤΗΝ ΚΑΤΑΧΩΡΗΣΗ ──
  const questions = sheet ? openQuestions(sheet) : [];
  const chosen = drafts.filter(d => d.include);
  const counts = countDrafts(drafts, occupied);
  const maybe = chosen.find(d => d.match.status === 'maybe' && d.same === null);
  const excess = Number.isFinite(slots) ? Math.max(0, counts.properties - slots) : 0;
  const leftOut = drafts.filter(d => !d.include && d.match.status !== 'exists').length;
  const asksPaid = chosen.some(d => writesTenant(d, occupied) && hasPastRent(d, today));
  const nameless = chosen.find(d => !d.name.trim());
  const blocker: { id: string; text: string } | null = !sheet ? null
    : !drafts.length ? { id: 'cols', text: S.block.noProperty }
    : questions.length ? { id: 'q', text: S.block.question(colName(questions[0])) }
    : left === 0 ? { id: 'limit', text: S.block.limit(MYAADE_DAILY_IMPORTS) }
    : !chosen.length ? { id: 'none', text: S.block.none }
    : nameless ? { id: 'row', text: S.block.name }
    : maybe ? { id: 'row', text: S.block.maybe }
    : excess ? { id: 'plan', text: S.block.excess(excess) }
    : asksPaid && !paid ? { id: 'paid', text: S.block.paid } : null;

  const patch = (key: number, p: Partial<SheetDraft>) => setDrafts(ds => ds.map(d => (d.key === key ? { ...d, ...p } : d)));
  const showBlocker = () => {
    if (!blocker) return;
    const row = nameless ?? maybe;
    if (blocker.id === 'row' && row) setOpenKey(row.key);
    document.getElementById(blocker.id === 'row' && row ? `shi-row-${row.key}` : `shi-${blocker.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const doSave = async () => {
    if (step !== 'review') return;
    if (blocker) { showBlocker(); return; }
    if (counts.tenants > 0 && !(await ensureDpa(supabase))) { notifyError(S.needsDpa); return; }
    setStep('saving');
    const res = await saveSheet(supabase, { userId, drafts, found: info.total, known: known ?? [], occupied: taken, unfinished, paidSoFar: paid === 'yes', onProgress: (d, all) => setProgress([d, all]) });
    setProgress(null);
    if (!res.ok) {
      setStep('review');
      if (res.reason === 'daily_limit') setLeft(0);
      notifyError(res.reason === 'daily_limit' ? S.block.limit(MYAADE_DAILY_IMPORTS) : S.saveFailed);
      return;
    }
    for (const f of res.failures) notifyError(f);
    if (res.created.length) void propertiesData.count(supabase, userId).then(n => track(supabase, n >= 2 ? PRODUCT_EVENTS.second_property_added : PRODUCT_EVENTS.property_added, { count: n }));
    setDone({ created: res.created.length, filled: res.filled, tenants: res.tenants + res.resumed });
    setStep('done');
    await onSaved();
    setTick(t => t + 1);
  };
  // ΕΝΑ ΠΑΤΗΜΑ, ΜΙΑ ΚΑΤΑΧΩΡΗΣΗ (ίδιος κανόνας με το MyaadeImport).
  const latest = useRef(doSave);
  useEffect(() => { latest.current = doSave; });
  const gate = useRef<(() => Promise<void>) | null>(null);
  const save = () => (gate.current ??= singleFlight(() => latest.current()))();

  const undo = async (batch: ImportBatch | null) => {
    if (!batch || undoing) return;
    setUndoing(true);
    const res = await undoImport(supabase, userId, batch, new Date(), undoSheetTenant(supabase, userId));
    setUndoing(false);
    if (!res.ok) notifyError(res.reason === 'expired' ? S.undoExpired(IMPORT_UNDO_HOURS) : S.undoFailed);
    else { notify(res.kept ? S.undoneKept(res.kept) : S.undone); await onSaved(); setSheet(null); setDrafts([]); setDone(null); setStep('pick'); }
    setTick(t => t + 1);
  };

  const template = () => { void downloadSheetTemplate(S.template); };

  const busy = step === 'saving' || step === 'reading' || undoing;
  const ready = known !== null && !loadFailed && left !== 0;

  return (
    <Modal open onClose={() => { if (!busy) onClose(); }} size="md" title={S.title}
      footerInfo={step === 'review' && blocker ? <span id={reasonId}>{blocker.text}</span> : step === 'done' && undoable ? S.undoUntil(undoUntilLabel(undoable.created_at)) : undefined}
      footer={step === 'review' || step === 'saving'
        ? <Btn variant="primary" onClick={() => void save()} disabled={step === 'saving'} describedBy={blocker ? reasonId : undefined}>{step === 'saving' ? (progress ? S.progress(...progress) : S.saving) : S.commit}</Btn>
        : step === 'done' ? <>
          {undoable && <Btn variant="ghost" onClick={() => void undo(undoable)} disabled={busy}>{S.undo}</Btn>}
          <Btn variant="primary" onClick={onClose}>{S.finish}</Btn>
        </> : undefined}>
      <style>{MYAADE_CSS + CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: T.sp.lg }}>

        {step === 'reading' && <div role="status" style={{ minHeight: 172, display: 'grid', placeItems: 'center', ...TT.bodySm }}>{S.reading}</div>}

        {step === 'pick' && (left === 0 ? <CenterState tone="warning" title={S.limitTitle}><span style={{ ...TT.body, color: 'var(--text-secondary)' }}>{S.block.limit(MYAADE_DAILY_IMPORTS)}</span></CenterState> : <>
          {loadFailed && <Note tone="negative" action={{ label: S.retry, onClick: () => { setKnown(null); setTick(t => t + 1); } }}>{S.loadFailed}</Note>}
          {failure && <Note tone="negative" info={failure.hint}>{failure.title}</Note>}
          {undoable && <Note tone="info" info={S.undoInfo(undoUntilLabel(undoable.created_at))} action={{ label: S.undo, onClick: () => void undo(undoable) }}>{S.lastImport(grDate(undoable.created_at))}</Note>}
          <DropZone onFile={f => void readFile(f)} disabled={!ready} inputId={inputId} title={S.dropTitle} hint={S.dropHint(BULK_MAX)} accept={ACCEPT} inputLabel={S.dropInput}
            foot={<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: T.sp.xs, ...TT.caption }}><Lock size={13} aria-hidden /><span>{S.onDevice}</span><InfoDot text={S.privacy} /></div>} />
          <div style={{ display: 'grid', gap: T.sp.sm }}>
            <label htmlFor={pasteId} style={{ ...TT.bodySm, fontWeight: 600, color: 'var(--text-primary)' }}>{S.pasteLabel}</label>
            <textarea id={pasteId} className="shi-paste" value={paste} disabled={!ready} spellCheck={false} placeholder={S.pasteHint} onChange={e => setPaste(e.target.value)} />
            {paste.trim() && <Btn variant="primary" field disabled={!ready} onClick={() => readText(paste)}>{S.pasteCta}</Btn>}
          </div>
          <div className="shi-foot"><span style={{ ...TT.bodySm, color: 'var(--text-secondary)' }}>{S.templateQ}</span><LinkBtn onClick={template}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}><Download size={15} aria-hidden /><span style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>{S.templateCta}</span></span></LinkBtn></div>
        </>)}

        {(step === 'review' || step === 'saving') && sheet && <>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: T.sp.md }}>
            <h3 style={{ ...TT.h2, margin: 0 }}>{drafts.length ? S.summary(counts) : S.noPropertyHead}</h3>
            <LinkBtn className="shi-other" disabled={busy} onClick={() => { setSheet(null); setDrafts([]); setStep('pick'); }}>{S.other}</LinkBtn>
          </div>

          {questions.length > 0 && <div id="shi-q" style={{ display: 'grid', gap: T.sp.md }}>
            {questions.map(c => (
              <div key={c.index} className="shi-q">
                <div>
                  <p style={{ ...TT.bodySm, fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>{S.ask(colName(c), c.options.map(fieldLabel))}</p>
                  <p style={{ ...TT.caption, margin: `${T.sp.xs}px 0 0` }}>{S.sample(c.sample)}</p>
                </div>
                <div className="shi-pick" style={{ gridTemplateColumns: `repeat(${c.options.length === 3 ? 2 : c.options.length + 1}, minmax(0, 1fr))` }}>
                  {c.options.map(o => <Btn key={o} variant="secondary" onClick={() => build(answer(sheet, c.index, o))}>{shortLabel(o)}</Btn>)}
                  <Btn variant="secondary" onClick={() => build(answer(sheet, c.index, null))}>{S.neither}</Btn>
                </div>
              </div>
            ))}
          </div>}

          <div id="shi-cols">
            <Btn variant="ghost" className="mya-disclose" onClick={() => setShowCols(o => !o)} expanded={showCols} controls="shi-cols-panel">
              <ChevronDown size={15} aria-hidden style={{ transform: showCols ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />{S.columns}
            </Btn>
            {showCols && <ul id="shi-cols-panel" className="shi-map">
              {sheet.columns.filter(c => c.sample).map(c => (
                <li key={c.index}>
                  <span style={{ minWidth: 0 }}><b style={{ ...TT.bodySm, fontWeight: 600, color: 'var(--text-primary)' }}>{colName(c)}</b><small style={TT.caption}>{c.sample}</small></span>
                  <CustomSelect ariaLabel={colName(c)} value={c.field ?? ''} onChange={v => build(answer(sheet, c.index, (v || null) as Field | null))}
                    options={[{ value: '', label: S.skipColumn }, ...FIELDS.map(f => ({ value: f, label: shortLabel(f) }))]} />
                </li>
              ))}
            </ul>}
          </div>

          {asksPaid && <div id="shi-paid" className="shi-q" style={paid ? { borderColor: 'var(--border-subtle)' } : undefined}>
            <div>
              <p style={{ ...TT.bodySm, fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>{S.paidQ(grDate(today))}</p>
              <p style={{ ...TT.caption, margin: `${T.sp.xs}px 0 0` }}>{S.paidHint}</p>
            </div>
            <Segmented fill label={S.paidQ(grDate(today))} value={paid} onChange={v => setPaid(v)} options={[{ value: 'yes', label: S.paidYes }, { value: 'no', label: S.paidNo }]} />
          </div>}

          {(excess > 0 || leftOut > 0) && Number.isFinite(slots) && <Note id="shi-plan" tone={excess ? 'warning' : 'info'} action={{ label: S.plans, onClick: onUpgrade }}>{S.notFit(excess || leftOut)}</Note>}
          {info.total > drafts.length && <Note tone="info" info={S.cutInfo(BULK_MAX)}>{S.cut(info.total, drafts.length)}</Note>}
          {info.skipped > 0 && drafts.length > 0 && <Note tone="info" info={S.skippedInfo}>{S.skipped(info.skipped)}</Note>}

          {drafts.length > 0 && <>
            <SelectAll total={drafts.length} chosen={chosen.length} onAll={on => setDrafts(ds => ds.map(d => ({ ...d, include: on })))} />
            <ul aria-label={S.list} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: T.sp.sm }}>
              {drafts.map(d => <DraftRow key={d.key} d={d} known={known ?? []} occupied={occupied} S={S} mixed={drafts.some(x => x.match.status !== 'new')} forceOpen={openKey === d.key} onPatch={p => patch(d.key, p)} />)}
            </ul>
          </>}
        </>}

        {step === 'done' && done && <CenterState tone="positive" title={done.created + done.filled + done.tenants ? S.saved : S.nothingNew}>
          <span style={{ ...TT.body, color: 'var(--text-secondary)' }}>{S.doneText(done)}</span>
          {leftOut > 0 && <div style={{ width: '100%', textAlign: 'left' }}><Note tone="info" action={{ label: S.plans, onClick: onUpgrade }}>{S.notFit(leftOut)}</Note></div>}
        </CenterState>}
      </div>
    </Modal>
  );
}

/** Κελί που δεν διαβάστηκε και ο χρήστης το συμπλήρωσε στην «Επεξεργασία». */
const fixed = (d: SheetDraft, f: Field): boolean => {
  const now: Partial<Record<Field, unknown>> = { afm: d.tenant?.afm, phone: d.tenant?.phone, email: d.tenant?.email, rent: d.lease.rent, deposit: d.lease.deposit, start: d.lease.start, end: d.lease.end, sqm: d.sqm, atak: d.atak };
  return now[f] !== null && now[f] !== undefined;
};

/** Ένα ακίνητο του φύλλου, με τον ενοικιαστή του. Τα πεδία ανοίγουν με «Επεξεργασία». */
function DraftRow({ d, known, occupied, S, mixed, forceOpen, onPatch }: {
  d: SheetDraft; known: readonly KnownProperty[]; occupied: ReadonlySet<string>; S: typeof SHEET_EL; forceOpen: boolean;
  /** Στη λίστα υπάρχουν και γνωστά ακίνητα: μόνο τότε το «Νέο» λέει κάτι. */
  mixed: boolean; onPatch: (p: Partial<SheetDraft>) => void;
}) {
  const [openState, setOpen] = useState(false);
  const open = openState || forceOpen, panelId = useId();
  const target = d.match.status === 'new' ? undefined : known.find(k => k.id === (d.match as { id: string }).id);
  const asks = d.include && d.match.status === 'maybe' && d.same === null;
  const taken = !!d.tenant && d.match.status !== 'new' && !isNewDraft(d) && occupied.has(d.match.id);
  const L = d.lease, t = d.tenant;
  const place = [
    d.address && d.address !== d.name ? <span key="a" lang="el">{d.address}</span> : null,
    d.propType ? S.kindOf(d.propType) : null, d.floor ? S.floor(S.floors[(FLOORS as readonly string[]).indexOf(d.floor)] ?? d.floor) : null, d.sqm ? S.sqm(d.sqm) : null, d.atak ? S.atak(d.atak) : null,
  ].filter(Boolean);
  const leased = !!t && d.withTenant && !taken;
  const lease = leased ? [
    L.start ? (L.end ? S.period(grDate(L.start), grDate(L.end)) : S.from(grDate(L.start))) : null,
    L.deposit ? S.deposit(fe(L.deposit)) : null,
  ].filter(Boolean) : [];
  const notes = [
    ...d.unread.filter(u => !fixed(d, u.field)).map(u => S.unread(u.field, u.raw)),
    taken ? S.taken : null,
    d.others.length ? S.others(d.others) : null,
    d.rentChanged && L.rent !== null ? S.rentChanged(fe(L.rent)) : null,
    t && d.withTenant && !taken && (!L.start || L.rent === null) ? S.noInstalments : null,
  ].filter((x): x is string => !!x);
  const badge = d.match.status === 'exists' ? <Badge tone="positive">{S.exists}</Badge> : d.match.status === 'maybe' ? <Badge tone="warning">{S.maybe}</Badge> : mixed ? <Badge tone="accent">{S.isNew}</Badge> : null;
  const num = (v: number | null) => (v === null ? '' : String(v));
  const setLease = (p: Partial<SheetDraft['lease']>) => onPatch({ lease: { ...L, ...p } });
  const setTenant = (p: Partial<NonNullable<SheetDraft['tenant']>>) => t && onPatch({ tenant: { ...t, ...p } });
  const toNum = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')) || 0);

  return (
    <li id={`shi-row-${d.key}`} className="mya-row" style={{ padding: T.sp.lg, borderRadius: T.radius.inner, background: 'var(--bg-elevated)', border: `1px solid ${asks ? 'var(--warning-border)' : 'var(--border-subtle)'}` }}>
      <span style={{ height: 20, display: 'flex', alignItems: 'center' }}><SelectBox checked={d.include} onChange={() => onPatch({ include: !d.include })} label={S.include(d.name)} /></span>
      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: T.sp.xs, opacity: d.include ? 1 : 0.72 }}>
        <span className="mya-title" lang="el" style={{ ...TT.bodySm, fontWeight: 600, color: 'var(--text-primary)', lineHeight: '20px' }}>{d.name}</span>
        {place.length > 0 && <span style={{ ...TT.caption, fontVariantNumeric: 'tabular-nums' }}><DotRow>{place}</DotRow></span>}
        {leased && <span lang="el" style={{ ...TT.caption, color: 'var(--text-primary)' }}>{t?.name}</span>}
        {lease.length > 0 && <span style={{ ...TT.caption, fontVariantNumeric: 'tabular-nums' }}><DotRow>{lease}</DotRow></span>}
        {badge && <span className="mya-badge-narrow">{badge}</span>}
        {d.include && notes.map(n => <span key={n} style={{ ...TT.caption, color: 'var(--text-secondary)' }}>{n}</span>)}
        {d.include && <span style={{ display: 'flex' }}><Btn variant="ghost" className="mya-disclose" onClick={() => setOpen(o => !o)} expanded={open} controls={panelId}>
          <ChevronDown size={15} aria-hidden style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />{asks ? S.answer : open ? S.close : S.edit}
        </Btn></span>}
      </div>
      <div className="mya-right" style={{ opacity: d.include ? 1 : 0.72 }}>
        {badge && <span className="mya-badge-wide">{badge}</span>}
        {leased && L.rent !== null && <span style={{ ...TT.bodySm, fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}><span className="sr-only">{S.field.rent} </span>{fe(L.rent)}</span>}
      </div>
      {d.include && open && <div id={panelId} className="mya-panel" style={{ display: 'flex', flexDirection: 'column', gap: T.sp.lg, paddingTop: T.sp.xs }}>
        {d.match.status === 'maybe' && <CustomSelect label={S.sameQ} value={d.same === null ? '' : d.same ? 'same' : 'other'} onChange={v => onPatch({ same: v === 'same' ? true : v === 'other' ? false : null })}
          options={[{ value: 'same', label: S.sameYes(target?.name ?? '') }, { value: 'other', label: S.sameNo }]} />}
        <div className="mya-fields">
          <div className="mya-span"><TextInput label={S.field.name} value={d.name} onChange={v => onPatch({ name: v })} /></div>
          <div className="mya-span"><TextInput label={S.field.address} value={d.address ?? ''} onChange={v => onPatch({ address: v || null })} /></div>
          {isNewDraft(d) && <CustomSelect label={S.kind} value={d.propType ?? ''} placeholder={S.kindUnset} onChange={v => onPatch({ propType: (v || null) as PropertyType | null })}
            options={PROPERTY_TYPES.map(t => ({ value: t, label: S.kindOf(t) }))} />}
          <NumberInput label={S.field.sqm} suffix={S.m2} value={num(d.sqm)} onChange={v => onPatch({ sqm: toNum(v) })} />
          <CustomSelect label={S.field.floor} value={d.floor ?? ''} placeholder={S.choose} onChange={v => onPatch({ floor: v || null })} options={FLOORS.map((f, i) => ({ value: f, label: S.floors[i] }))} />
        </div>
        {t && !taken && <>
          <Segmented fill label={S.withTenantQ} value={d.withTenant ? 'yes' : 'no'} onChange={v => onPatch({ withTenant: v === 'yes' })} options={[{ value: 'yes', label: S.withTenant }, { value: 'no', label: S.onlyProperty }]} />
          {d.withTenant && <div className="mya-fields">
            <div className="mya-span"><TextInput label={S.field.tenant} value={t.name} onChange={v => setTenant({ name: v })} /></div>
            <div className="mya-span"><CustomSelect label={S.leaseKind} value={d.commercial ? 'c' : 'r'} onChange={v => onPatch({ commercial: v === 'c' })} options={[{ value: 'r', label: S.residential }, { value: 'c', label: S.commercial }]} /></div>
            <CheckedField label={S.afmShort} value={t.afm} read={cell.afm} bad={S.badAfm} onChange={v => setTenant({ afm: v })} />
            <CheckedField label={S.field.phone} value={t.phone} read={cell.phone} bad={S.badPhone} onChange={v => setTenant({ phone: v })} />
            <div className="mya-span" style={{ gridColumn: '1/-1' }}><CheckedField label={S.field.email} value={t.email} read={cell.email} bad={S.badEmail} onChange={v => setTenant({ email: v })} /></div>
            <NumberInput label={S.field.rent} suffix="€" value={num(L.rent)} onChange={v => setLease({ rent: toNum(v) })} />
            <NumberInput label={S.field.deposit} suffix="€" value={num(L.deposit)} onChange={v => setLease({ deposit: toNum(v) })} />
            <CheckedField label={S.field.start} value={L.start} show={grDate} read={cell.date} bad={S.badDate} placeholder={S.dateHint} onChange={v => setLease({ start: v })} />
            <CheckedField label={S.field.end} value={L.end} show={grDate} read={cell.date} bad={S.badDate} placeholder={S.dateHint} onChange={v => setLease({ end: v })} />
          </div>}
        </>}
      </div>}
    </li>
  );
}

/**
 * Πεδίο που ελέγχεται την ώρα που γράφεται: ΑΦΜ, τηλέφωνο, ηλεκτρονική διεύθυνση, ημερομηνία. Ό,τι δεν
 * είναι ακόμη σωστό μένει στο πεδίο με τον λόγο από κάτω και δεν περνά στην καταχώρηση.
 */
function CheckedField({ label, value, read, show = v => v, bad, placeholder, onChange }: {
  label: string; value: string | null; read: (raw: string) => string | null; show?: (v: string) => string; bad: string; placeholder?: string; onChange: (v: string | null) => void;
}) {
  const [text, setText] = useState(value ? show(value) : '');
  const [left, setLeft] = useState(false);
  const wrong = left && text.trim() !== '' && read(text) === null;
  return (
    <div onBlur={() => setLeft(true)}>
      <TextInput label={label} value={text} placeholder={placeholder} onChange={v => { setText(v); onChange(v.trim() ? read(v) : null); }} />
      {wrong && <span role="alert" style={{ ...TT.caption, display: 'block', marginTop: T.sp.xs, color: 'var(--negative)' }}>{bad}</span>}
    </div>
  );
}

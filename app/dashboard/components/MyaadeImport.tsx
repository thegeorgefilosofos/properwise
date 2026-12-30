'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΕΙΣΑΓΩΓΗ ΑΠΟ ΤΟ myAADE: ΤΑ ΑΚΙΝΗΤΑ (ΚΑΙ Ο ΕΝΦΙΑ) ΑΠΟ ΤΟ Ε9 Ή ΤΗΝ ΠΡΑΞΗ
// ─────────────────────────────────────────────────────────────────────────
// Η «μαζική καταχώρηση ακινήτων» (απόφαση ιδιοκτήτη 09/11/2026). Ο χρήστης
// ανεβάζει το Ε9 ή την πράξη ΕΝΦΙΑ του myAADE:
//   · PDF: το κείμενο βγαίνει ΣΤΗ ΣΥΣΚΕΥΗ του, σε Web Worker
//     (lib/myaade/readPdf.ts). Το διαβάζουν οι αναλυτές κανόνων
//     (lib/myaade/parse.ts → enfiaAct.ts, e9.ts): χωρίς AI, χωρίς αποστολή.
//   · ΦΩΤΟΓΡΑΦΙΑ: διαβάζεται με AI στον διακομιστή, μέσα από τη σάρωση
//     (scanDoc.ts: scanPhotoList). Η απάντηση ελέγχεται αυστηρά
//     (lib/myaade/photo.ts). Η εικόνα δεν αποθηκεύεται.
// Έως BULK_MAX ακίνητα ανά εισαγωγή· τα υπόλοιπα με δεύτερη εισαγωγή.
//
// ΤΙΠΟΤΑ ΔΕΝ ΓΡΑΦΕΤΑΙ ΠΡΙΝ ΤΟ ΔΕΙ Ο ΧΡΗΣΤΗΣ. Κάθε ακίνητο φαίνεται σε μία
// συμπαγή γραμμή με την κατάστασή του· τα πεδία ανοίγουν με «Επεξεργασία». Η
// καταχώρηση και η αναίρεση ζουν στο lib/myaade/commit.ts, οι έλεγχοι στο
// lib/myaade/review.ts και οι οθόνες στο MyaadeSteps.tsx.
//
// ΤΟ ΚΟΥΜΠΙ ΔΕΝ ΣΒΗΝΕΙ ΧΩΡΙΣ ΛΟΓΟ. Είναι πάντα το κανονικό κύριο κουμπί. Όσο
// κάτι λείπει, ο λόγος γράφεται δίπλα του (aria-describedby) και το πάτημα
// οδηγεί στο σημείο που θέλει απάντηση.
//
// ΤΟ ΟΡΙΟ ΤΟΥ ΠΑΚΕΤΟΥ (απόφαση ιδιοκτήτη 30/10/2026): φαίνονται όλα όσα
// βρέθηκαν, τσεκαρισμένα είναι όσα χωρούν και ο δρόμος για τα υπόλοιπα είναι
// το υπάρχον παράθυρο αναβάθμισης, μέσω του `onUpgrade`.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, Badge, Modal, fe } from '@/components/Theme';
import { NumberInput, CustomSelect, Toggle } from './UIComponents';
import { notify, notifyError } from '@/components/Toast';
import { MAX_SCAN_MB, archiveScannedFile } from './scanDoc';
import { readMyaadeFile, type Failure } from './myaadeRead';
import { archiveCategoryFor } from '@/lib/billing/documents';
import { MYAADE_ACCEPT } from '@/lib/myaade/accept';
import * as propertiesData from '@/lib/data/properties';
import { read } from '@/lib/data/read';
import { grDate } from '@/lib/core/format';
import { athensToday, athensParts } from '@/lib/core/time';
import { plural } from '@/lib/core/greek';
import { enfiaInstalments } from '@/lib/tools/enfiaSchedule';
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events';
import type { KnownProperty } from '@/lib/myaade/match';
import { freeSlots } from '@/lib/myaade/planLimit';
import { buildDrafts, bulkWindow, deriveReview, commitRowOf, preselectOwner, toMoneyText, singleFlight, SELF_OWNER, BULK_MAX, type Draft, type KnownOwner } from '@/lib/myaade/review';
import { commitImport, undoImport, lastUndoable, importsLeft, undoUntilLabel, MYAADE_DAILY_IMPORTS, IMPORT_UNDO_HOURS, type ImportBatch } from '@/lib/myaade/commit';
import type { MyAadeImport } from '@/lib/myaade/types';
import { CenterState, DoneView, DropZone, MyaadeSteps, Note, PropertyRow, ReadProgress, SelectAll, MYAADE_CSS, type DoneSummary } from './MyaadeSteps';
import { useAppEn } from '@/lib/i18n/appEn';
import { ATAK_DIGITS } from '@/lib/property/atak';
import { undoSheetTenant } from './sheetImportSave';

// Το διάβασμα και οι αρνήσεις ζουν στο myaadeRead.ts, κοινά με την πρώτη είσοδο (E9Onboard.tsx).
type Step = 'pick' | 'reading' | 'review' | 'saving' | 'done';

export default function MyaadeImport({ userId, limit, onUpgrade, onClose, onSaved, onOpenCalendar, initialDoc, initialFailure, initialFile, fromScan, onScanAsDocument }: {
  userId: string;
  /** Το όριο ακινήτων του πακέτου (`propertyLimit`). */
  limit: number;
  /** Ανοίγει το υπάρχον παράθυρο αναβάθμισης. */
  onUpgrade: () => void;
  onClose: () => void;
  /** Μετά την καταχώρηση ή την αναίρεση: ξαναφορτώνει τα ακίνητα. */
  onSaved: () => void | Promise<void>;
  /** «Δες τις δόσεις στο ημερολόγιο». */
  onOpenCalendar?: () => void;
  /**
   * Πράξη ήδη διαβασμένη: το παράθυρο ανοίγει στην προεπισκόπηση. Τη δίνει ο
   * πάγκος διάταξης (scripts/perf-bench/mobile.tsx), ώστε οι σαρωτές να
   * περνούν από ΑΥΤΟ το component και όχι από αντίγραφό του.
   */
  initialDoc?: MyAadeImport;
  /** Αποτυχία έτοιμη, για τον πάγκο διάταξης (σκηνή «λάθος έγγραφο»). */
  initialFailure?: Failure;
  /**
   * Αρχείο που ο χρήστης ανέβασε ήδη αλλού (η «Σάρωση εγγράφου» αναγνώρισε Ε9
   * ή εκκαθαριστικό ΕΝΦΙΑ). Διαβάζεται μόλις φορτωθούν τα ακίνητα, όπως αν
   * είχε πέσει στη ζώνη αποθέσεως: ίδιοι έλεγχοι, ίδια προεπισκόπηση.
   */
  initialFile?: File;
  /**
   * ΤΟ PDF ΗΡΘΕ ΚΑΤΕΥΘΕΙΑΝ ΑΠΟ ΤΗ ΣΑΡΩΣΗ (έλεγχος PR 547), χωρίς βήμα ελέγχου.
   * Δείχνει το «Κράτα αντίγραφο στον Φάκελο», κλειστό εξ ορισμού (απόφαση
   * ιδιοκτήτη 12/11/2026). `propertyId`: το ακίνητο της σάρωσης, όπου μπαίνει
   * το αντίγραφο· χωρίς αυτό, το πρώτο ακίνητο που δημιούργησε η εισαγωγή.
   */
  fromScan?: { propertyId: string | null };
  /**
   * «Σάρωσέ το ως έγγραφο»: πίσω στην κανονική σάρωση με το ίδιο αρχείο. Για
   * ό,τι η κεφαλίδα είπε Ε9 ή πράξη ενώ ο χρήστης ήθελε άλλο (Ε9 μόνο με
   * γήπεδα, συνοδευτική επιστολή, εξαντλημένο όριο της ημέρας).
   */
  onScanAsDocument?: () => void;
}) {
  const supabase = useMemo(() => createClient(), []);
  // Η ΑΓΓΛΙΚΗ ΕΙΣΑΓΩΓΗ (lib/i18n/en/app/myaade.ts). Στα ελληνικά `null`.
  const M = useAppEn('myaade');
  const inputId = useId();
  const reasonId = useId();
  const [step, setStep] = useState<Step>('pick');
  const [progress, setProgress] = useState({ page: 0, pages: 0 });
  const [status, setStatus] = useState('');
  const [failure, setFailure] = useState<Failure | null>(initialFailure ?? null);
  /** Όσα ακίνητα του εγγράφου δεν φαίνονται (πάνω από BULK_MAX) και πόσα έχει συνολικά. */
  const [cut, setCut] = useState<{ hidden: number; total: number }>({ hidden: 0, total: 0 });
  const [doc, setDoc] = useState<MyAadeImport | null>(null);
  const [rows, setRows] = useState<Draft[]>([]);
  const [year, setYear] = useState('');
  const [total, setTotal] = useState('');
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [ownerFromAfm, setOwnerFromAfm] = useState(false);
  const [known, setKnown] = useState<KnownProperty[] | null>(null);
  // ΧΩΡΙΣ ΤΗ ΛΙΣΤΑ ΤΩΝ ΥΠΑΡΧΟΝΤΩΝ ΔΕΝ ΔΙΑΒΑΖΕΤΑΙ ΑΡΧΕΙΟ (έλεγχος 10/11/2026): με κενή
  // λίστα κάθε ακίνητο θα έβγαινε «νέο» και θα γραφόταν διπλό. Ούτε το αρχείο της
  // σάρωσης ούτε αρχείο που διαλέγει ο χρήστης περνά, ώσπου να φορτώσει ξανά.
  const [loadFailed, setLoadFailed] = useState(false);
  const [owners, setOwners] = useState<KnownOwner[]>([]);
  const [ownerAfms, setOwnerAfms] = useState<string[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [undoable, setUndoable] = useState<ImportBatch | null>(null);
  const [summary, setSummary] = useState<DoneSummary | null>(null);
  // ΑΝΤΙΓΡΑΦΟ ΜΟΝΟ ΑΝ ΤΟ ΖΗΤΗΣΕΙ (απόφαση ιδιοκτήτη 12/11/2026). Κλειστό εξ ορισμού.
  const [keepCopy, setKeepCopy] = useState(false);
  // Ποιο αρχείο διαβάστηκε τελευταίο. Μετά το «Άλλο αρχείο» δεν είναι πια της
  // Σάρωσης: ούτε αντίγραφο ούτε δρόμος πίσω για ένα αρχείο που δεν ήρθε από εκεί.
  const [readFrom, setReadFrom] = useState<File | null>(null);

  // ── ΤΙ ΞΕΡΕΙ ΗΔΗ Η ΕΦΑΡΜΟΓΗ ────────────────────────────────────────────
  // Ξαναδιαβάζεται με το άνοιγμα και μετά από κάθε καταχώρηση ή αναίρεση.
  const [contextTick, setContextTick] = useState(0);
  const loadContext = () => setContextTick(t => t + 1);
  useEffect(() => {
    let live = true;
    void Promise.all([
      propertiesData.listWithError<KnownProperty>(supabase, userId, { columns: 'id,name,address,atak,sqm,ownership,floor,postal_code,year_built' }),
      read<{ owner_afm: string | null }>(supabase.from('property_settings').select('owner_afm').eq('user_id', userId)),
      read<{ id: string; full_name: string; afm: string | null }>(supabase.from('clients').select('id,full_name,afm').eq('user_id', userId).eq('type', 'owner')),
      importsLeft(supabase, userId),
      lastUndoable(supabase, userId),
    ]).then(([list, afms, cards, n, last]) => {
      if (!live) return;
      if (list.error) { setFailure({ title: 'Τα ακίνητά σου δεν φόρτωσαν', hint: 'Κλείσε το παράθυρο και δοκίμασε ξανά.', info: 'Χωρίς αυτά δεν ξέρουμε ποια υπάρχουν ήδη.' }); setLoadFailed(true); setKnown([]); }
      else { setLoadFailed(false); setKnown(list.rows); }
      setOwnerAfms([...new Set(afms.rows.map(r => (r.owner_afm ?? '').trim()).filter(Boolean))]);
      setOwners(cards.rows.map(c => ({ id: c.id, name: c.full_name, afm: c.afm })));
      setLeft(n);
      setUndoable(last);
    });
    return () => { live = false; };
  }, [supabase, userId, contextTick]);

  const slots = freeSlots(limit, known?.length ?? 0);
  // ── ΤΑ ΚΕΙΜΕΝΑ ΤΗΣ ΑΓΓΛΙΚΗΣ ΕΙΣΑΓΩΓΗΣ ΑΠΟ ΚΩΔΙΚΟΥΣ ───────────────────
  // Η μηχανή (review.ts, myaadeRead.ts) γράφει ελληνικά· εδώ ο κωδικός της
  // γίνεται η αγγλική πρόταση. Στα ελληνικά περνούν όπως ήρθαν.
  const undoingText = M ? M.undoing : 'Αναιρείται η εισαγωγή…';
  const failText = (f: Failure): { title: string; hint: string; info?: string } => {
    if (!M) return f;
    if (!f.code) return M.loadFailed;
    const e = M.fail[f.code] as { title: string; hint?: string | ((mb: number) => string); info?: string };
    return { title: e.title, hint: typeof e.hint === 'function' ? e.hint(MAX_SCAN_MB) : e.hint ?? M.wantDoc, info: e.info };
  };
  const blockerText = (b: { id: string; text: string }): string => {
    if (!M) return b.text;
    const B = M.blocker;
    switch (b.id) {
      case 'limit': return B.limit(MYAADE_DAILY_IMPORTS);
      case 'maybe': return B.maybe(rows.filter(r => r.include && r.match.status === 'maybe' && r.same === null).length);
      case 'excess': return B.excess(review.excess);
      case 'atak': return B.atak(ATAK_DIGITS);
      default: return (B as Record<string, unknown>)[b.id] as string ?? b.text;
    }
  };
  // Με ιδιοκτήτες στο Πελατολόγιο, η επιλογή «δικά μου» στέκει δίπλα τους.
  const ownerChoices = owners.length > 1 ? [...owners, { id: SELF_OWNER, name: M ? M.myOwn : 'Δικά μου ακίνητα', afm: null }] : owners;
  const review = deriveReview({ rows, year, total, slots, left, owners: ownerChoices, ownerId, dailyLimit: MYAADE_DAILY_IMPORTS, currentYear: athensParts().year });

  // ── ΑΠΟ ΤΟ PDF ΣΤΗΝ ΠΡΟΕΠΙΣΚΟΠΗΣΗ ──────────────────────────────────────
  const applyDoc = (d: MyAadeImport) => {
    const win = bulkWindow(d, known ?? []);
    setCut({ hidden: win.hidden, total: win.total });
    setRows(buildDrafts(d, known ?? [], slots));
    setDoc(d);
    setYear(d.year ? String(d.year) : '');
    setTotal(toMoneyText(d.total));
    const pre = preselectOwner(owners, d.afm);
    setOwnerId(pre); setOwnerFromAfm(!!pre);
    setStep('review');
    setStatus(M ? M.found(win.total) : `Βρέθηκαν ${win.total} ${plural(win.total, 'ακίνητο', 'ακίνητα')}.`);
  };
  // Η πράξη που δόθηκε έτοιμη μπαίνει μόλις φορτωθούν τα ακίνητα: το ταίριασμα θέλει να τα ξέρει.
  const [initialApplied, setInitialApplied] = useState(false);
  if (initialDoc && !initialApplied && known !== null) { setInitialApplied(true); applyDoc(initialDoc); }

  const readFile = async (f: File | undefined) => {
    if (!f) return;
    setFailure(null); setReadFrom(f); setKeepCopy(false);
    if (f.size <= MAX_SCAN_MB * 1024 * 1024) { setStep('reading'); setProgress({ page: 0, pages: 0 }); }
    const res = await readMyaadeFile(f, s => {
      if (s.stage === 'photo') setStatus(M ? M.readingPhoto : 'Διαβάζω τη φωτογραφία…');
      else if (s.stage === 'open') setStatus(M ? M.opening : 'Ανοίγω το PDF…');
      else if (s.stage === 'page') { setProgress({ page: s.page, pages: s.pages }); setStatus(M ? M.readingPage(s.page, s.pages) : `Διαβάζω τη σελίδα ${s.page} από ${s.pages}…`); }
      else setStatus(M ? M.recognizing : 'Αναγνωρίζω τα στοιχεία του εγγράφου…');
    });
    if (!res.ok) { setFailure(res.failure); setStep('pick'); return; }
    applyDoc(res.doc);
  };

  // ── ΤΟ ΑΡΧΕΙΟ ΠΟΥ ΔΟΘΗΚΕ ΕΤΟΙΜΟ ───────────────────────────────────────
  // Διαβάζεται μία φορά, αφού φορτωθούν τα ακίνητα: το ταίριασμα και οι
  // ελεύθερες θέσεις του πακέτου θέλουν να τα ξέρουν. Με εξαντλημένες τις
  // εισαγωγές της ημέρας (`left === 0`) δεν διαβάζεται· το παράθυρο το λέει.
  // Τα `known` και `left` γράφονται στην ίδια φόρτωση: όταν υπάρχει το πρώτο,
  // υπάρχει και το δεύτερο (αριθμός, ή `null` αν η μέτρηση απέτυχε).
  // Η αναφορά κρατά την τρέχουσα readFile χωρίς να ξανατρέχει το εφέ σε κάθε απόδοση.
  const readFileRef = useRef(readFile);
  useEffect(() => { readFileRef.current = readFile; });
  const fileTaken = useRef(false);
  useEffect(() => {
    if (!initialFile || fileTaken.current || known === null || loadFailed || left === 0) return;
    fileTaken.current = true;
    void readFileRef.current(initialFile);
  }, [initialFile, known, loadFailed, left]);

  const patch = (key: number, p: Partial<Draft>) => setRows(rs => rs.map(r => (r.key === key ? { ...r, ...p, check: false } : r)));
  const rowDomId = (key: number) => `mya-row-${key}`;

  /** Πηγαίνει τον χρήστη εκεί που θέλει απάντηση: το πρώτο εμπόδιο. */
  const [openKey, setOpenKey] = useState<number | null>(null);
  const showBlocker = () => {
    const first = review.blockers[0];
    if (!first) return;
    if (first.id === 'maybe') setOpenKey(review.chosen.find(r => r.match.status === 'maybe' && r.same === null)?.key ?? null);
    const target = first.id === 'maybe' ? rowDomId(review.chosen.find(r => r.match.status === 'maybe' && r.same === null)?.key ?? -1)
      : first.id === 'owner' ? 'mya-owner' : first.id === 'excess' ? 'mya-plan' : first.id === 'total' || first.id === 'year' ? 'mya-act' : null;
    const el = target ? document.getElementById(target) : null;
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    // Το ίδιο το πεδίο, όχι το ⓘ της ετικέτας του (που είναι το πρώτο κουμπί).
    (el?.querySelector('input, button:not([aria-label="Επεξήγηση"])') as HTMLElement | null)?.focus({ preventScroll: true });
    setStatus(blockerText(first));
  };

  const doSave = async () => {
    if (step !== 'review' || !doc) return;
    if (review.blockers.length) { showBlocker(); return; }
    setStep('saving'); setStatus(M ? M.saving(!!review.writesTotal) : review.writesTotal ? 'Αποθηκεύονται τα ακίνητα και ο ΕΝΦΙΑ…' : 'Αποθηκεύονται τα ακίνητα…');
    const res = await commitImport(supabase, {
      userId, kind: doc.kind, year: review.yearN, total: review.writesTotal ? review.totalN : null, foundCount: rows.length,
      rows: review.chosen.map(commitRowOf), known: known ?? [], docDate: doc.issueDate ?? athensToday(),
      clientId: ownerId && ownerId !== SELF_OWNER ? ownerId : null,
    });
    if (!res.ok) {
      setStep('review'); setStatus('');
      if (res.reason === 'daily_limit') { setLeft(0); notifyError(M ? M.dailyLimitToast(MYAADE_DAILY_IMPORTS) : `Έφτασες τις ${MYAADE_DAILY_IMPORTS} εισαγωγές των τελευταίων 24 ωρών. Δοκίμασε αργότερα.`); }
      else notifyError(M ? M.saveFailed : 'Η εισαγωγή δεν αποθηκεύτηκε. Δοκίμασε ξανά.');
      return;
    }
    for (const f of res.failures) notifyError(f);
    // ΤΟ ΑΝΤΙΓΡΑΦΟ ΜΠΑΙΝΕΙ ΜΕΤΑ ΤΗΝ ΚΑΤΑΧΩΡΗΣΗ, ΠΟΤΕ ΠΡΙΝ. Ετσι μια εισαγωγή που
    // απέτυχε ή κόπηκε από το όριο της ημέρας δεν αφήνει χαρτί χωρίς ακίνητα.
    // ΜΟΝΟ ΤΟ ΧΑΡΤΙ, ΧΩΡΙΣ ΠΟΣΟ: ούτε `amount` ούτε `statement_total`, όπως το
    // αντίγραφο της φωτογραφίας στη Σάρωση. Το σύνολο ΕΝΦΙΑ το έγραψε ήδη το
    // `commitImport`· δεύτερο θα μετρούσε τις δόσεις δύο φορές
    // (lib/calendar/enfiaTotals.ts). Ο τίτλος δεν αρχίζει με «ΕΝΦΙΑ <έτος>»,
    // ώστε να μη μοιάζει με εκκαθαριστικό (`enfiaYearOf`).
    if (fromScan && keepCopy && initialFile && readFrom === initialFile) {
      const target = fromScan.propertyId ?? res.created[0] ?? known?.[0]?.id ?? null;
      const kept = target ? await archiveScannedFile({
        file: initialFile, propertyId: target, userId, kind: 'document',
        category: archiveCategoryFor({ doc_type: 'tax', subtype: doc.kind === 'e9' ? 'e9' : 'enfia' }),
        title: `${doc.kind === 'e9' ? 'Ε9' : 'Πράξη ΕΝΦΙΑ'}${review.yearN ? ` ${review.yearN}` : ''}`,
        doc_date: doc.issueDate ?? null,
      }) : { ok: false };
      if (!kept.ok) notifyError(M ? M.copyFailed : 'Τα ακίνητα καταχωρήθηκαν· το αντίγραφο δεν μπήκε στον Φάκελο. Ανέβασέ το από τον Φάκελο.');
    }
    if (res.created.length) {
      void (async () => {
        const n = await propertiesData.count(supabase, userId);
        void track(supabase, n >= 2 ? PRODUCT_EVENTS.second_property_added : PRODUCT_EVENTS.property_added, { count: n });
      })();
    }
    const wrote = res.statement === 'inserted' || res.statement === 'updated' || res.statement === 'same';
    setSummary({
      created: res.created.length, filled: res.filled,
      enfia: wrote && review.writesTotal ? { year: review.yearN as number, total: review.totalN as number, instalments: enfiaInstalments(review.totalN as number, review.yearN as number).length } : null,
      leftOut: review.leftOut,
    });
    setStep('done'); setStatus(M ? M.done : 'Η εισαγωγή ολοκληρώθηκε.');
    await onSaved();
    loadContext();
  };

  // ΕΝΑ ΠΑΤΗΜΑ, ΜΙΑ ΚΑΤΑΧΩΡΗΣΗ. Το `step` αλλάζει στην επόμενη απόδοση· δύο
  // κλικ στο ίδιο καρέ το βλέπουν και τα δύο «review». Το `singleFlight` κρατά
  // τη δεύτερη πάνω στην πρώτη. Η πιο πρόσφατη `doSave` ζει σε ref· η πύλη
  // στήνεται στο πρώτο πάτημα, όχι στην απόδοση.
  const latestSave = useRef(doSave);
  useEffect(() => { latestSave.current = doSave; });
  const gate = useRef<(() => Promise<void>) | null>(null);
  const save = () => (gate.current ??= singleFlight(() => latestSave.current()))();

  const undo = async (batch: ImportBatch | null) => {
    if (!batch) return;
    setStatus(undoingText);
    const res = await undoImport(supabase, userId, batch, new Date(), undoSheetTenant(supabase, userId));
    setStatus('');
    if (!res.ok) {
      notifyError(res.reason === 'expired' ? (M ? M.undoExpired(IMPORT_UNDO_HOURS) : `Η αναίρεση ισχύει ${IMPORT_UNDO_HOURS} ώρες από την εισαγωγή.`) : (M ? M.undoFailed : 'Η αναίρεση δεν ολοκληρώθηκε. Δοκίμασε ξανά.'));
      loadContext();
      return;
    }
    notify(res.kept
      ? (M ? M.undone(res.kept) : `Αναιρέθηκε. ${res.kept} ${plural(res.kept, 'ακίνητο έμεινε', 'ακίνητα έμειναν')}, γιατί έχουν ήδη δικά σου στοιχεία.`)
      : (M ? M.undone(0) : 'Η εισαγωγή αναιρέθηκε.'));
    await onSaved();
    loadContext();
    setStep('pick'); setDoc(null); setRows([]); setSummary(null);
  };

  const busy = step === 'saving' || step === 'reading' || status === undoingText;
  const requestClose = () => { if (!busy) onClose(); };
  const schedule = review.writesTotal ? enfiaInstalments(review.totalN as number, review.yearN as number) : [];
  const afmClash = !!doc?.afm && ownerAfms.length > 0 && !ownerAfms.includes(doc.afm) && !ownerFromAfm;
  const reason = step === 'review' && review.blockers.length ? blockerText(review.blockers[0]) : null;
  const pickFile = () => document.getElementById(inputId)?.click();
  // Το κουμπί λέει τι θα γίνει: πόσα νέα, πόσα υπάρχοντα.
  const commitLabel = (() => {
    if (M) return M.commit(review.newCount, review.filledCount);
    const parts = [
      review.newCount ? `${review.newCount} ${plural(review.newCount, 'νέο', 'νέα')}` : '',
      review.filledCount ? `${review.filledCount} ${plural(review.filledCount, 'υπάρχον', 'υπάρχοντα')}` : '',
    ].filter(Boolean);
    return parts.length ? `Καταχώρηση · ${parts.join(' · ')}` : 'Καταχώρηση';
  })();
  const notFit = review.excess || review.leftOut;
  const scanFile = !!initialFile && (readFrom === null || readFrom === initialFile);
  const backToScan = scanFile ? onScanAsDocument : undefined;
  const isE9 = doc?.kind === 'e9';

  return (
    <Modal open onClose={requestClose} size="md" title={M ? M.title : 'Εισαγωγή από το myAADE'}
      footerInfo={step === 'review' && reason ? <span id={reasonId}>{reason}</span>
        : step === 'done' && undoable ? (M ? M.undoUntil(undoUntilLabel(undoable.created_at)) : `Αναίρεση έως ${undoUntilLabel(undoable.created_at)}`) : undefined}
      footer={step === 'review' || step === 'saving' ? (
        <Btn variant="primary" onClick={() => void save()} disabled={step === 'saving'} describedBy={reason ? reasonId : undefined}>
          {step === 'saving' ? (M ? M.committing : 'Καταχώρηση…') : commitLabel}
        </Btn>
      ) : step === 'done' ? (
        <>
          {undoable && <Btn variant="ghost" onClick={() => void undo(undoable)} disabled={busy}>{M ? M.undo : 'Αναίρεση'}</Btn>}
          {summary?.enfia && onOpenCalendar
            // Τρία κουμπιά δεν χωρούν στο τηλέφωνο: το «Τέλος» το κάνει ήδη το ×.
            ? <Btn variant="primary" onClick={onOpenCalendar}>{M ? M.seeInstalments : 'Δες τις δόσεις'}</Btn>
            : <Btn variant="primary" onClick={onClose}>{M ? M.finish : 'Τέλος'}</Btn>}
        </>
      ) : undefined}>
      <style>{MYAADE_CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: T.sp.lg }}>
        {/* Η πρόοδος και κάθε αλλαγή κατάστασης ανακοινώνονται· η εστίαση μένει όπου είναι. */}
        <p role="status" aria-live="polite" className="sr-only">{status}</p>

        {step === 'pick' && (failure ? (
          <CenterState tone="negative" title={failText(failure).title} info={failText(failure).info} action={{ label: M ? M.tryOther : 'Δοκίμασε άλλο αρχείο', onClick: pickFile }}>
            <span style={{ ...TT.body, color: 'var(--text-secondary)' }}>{failText(failure).hint}</span>
            {/* Ο ΔΡΟΜΟΣ ΠΙΣΩ (έλεγχος PR 547): το αρχείο ήρθε από τη Σάρωση και η
                μαζική δεν το διάβασε· η κανονική σάρωση μπορεί να το καταχωρήσει ως έγγραφο. */}
            {backToScan && <Btn variant="ghost" onClick={backToScan}>{M ? M.scanAsDoc : 'Σάρωσέ το ως έγγραφο'}</Btn>}
          </CenterState>
        ) : left === 0 ? (
          <CenterState tone="warning" title={M ? M.limitTitle : 'Έφτασες το όριο της ημέρας'} info={M ? M.limitInfo(MYAADE_DAILY_IMPORTS) : `Χωρούν ${MYAADE_DAILY_IMPORTS} εισαγωγές σε 24 ώρες, μετρημένες στον διακομιστή. Δοκίμασε αργότερα.`}
            action={backToScan ? { label: M ? M.scanAsDoc : 'Σάρωσέ το ως έγγραφο', onClick: backToScan } : undefined} />
        ) : (
          <>
            {undoable && (
              <Note tone="info" info={M ? M.undoInfo(undoUntilLabel(undoable.created_at)) : `Σβήνει όσα ακίνητα δημιούργησε και δεν έχεις αλλάξει από τότε και επαναφέρει το προηγούμενο ποσό ΕΝΦΙΑ. Ισχύει έως ${undoUntilLabel(undoable.created_at)}.`}
                action={{ label: M ? M.undo : 'Αναίρεση', onClick: () => void undo(undoable) }}>
                {M ? M.lastImport(grDate(undoable.created_at)) : `Τελευταία εισαγωγή: ${grDate(undoable.created_at)}`}
              </Note>
            )}
            <MyaadeSteps />
          </>
        ))}
        {/* Το πεδίο του αρχείου ζει και στο σφάλμα: το «Δοκίμασε άλλο αρχείο» το ανοίγει. */}
        {step === 'pick' && left !== 0 && (failure ? <input id={inputId} type="file" accept={MYAADE_ACCEPT} className="sr-only" tabIndex={-1} aria-label={M ? M.fileInput : 'Το Ε9 ή η πράξη ΕΝΦΙΑ, σε PDF ή φωτογραφία'} onChange={e => { void readFile(e.target.files?.[0]); e.currentTarget.value = ''; }} />
          : <DropZone onFile={f => void readFile(f)} disabled={known === null || loadFailed} inputId={inputId} />)}

        {step === 'reading' && <ReadProgress page={progress.page} pages={progress.pages} label={status} />}

        {(step === 'review' || step === 'saving') && doc && (
          <>
            {/* Η ΕΠΙΚΕΦΑΛΙΔΑ ΑΠΟ ΤΑ ΜΕΤΡΗΜΕΝΑ: κανένα ψηφίο δεν γράφεται με το χέρι. */}
            <h3 style={{ ...TT.h2, margin: 0 }}>
              {M ? M.foundHead(cut.total || rows.length) : `Βρήκαμε ${cut.total || rows.length} ${plural(cut.total || rows.length, 'ακίνητο', 'ακίνητα')}`}
              {review.writesTotal ? (M ? M.foundEnfia(review.yearN, review.totalN as number) : ` και ΕΝΦΙΑ ${review.yearN}: ${fe(review.totalN as number)}`) : ''}
            </h3>

            <section id="mya-act" aria-label={M ? (isE9 ? M.docE9 : M.docAct) : isE9 ? 'Το Ε9' : 'Η πράξη ΕΝΦΙΑ'} style={{ border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner, padding: T.sp.lg, background: 'var(--bg-elevated)', display: 'flex', flexDirection: 'column', gap: T.sp.md }}>
              <div style={{ display: 'flex', gap: T.sp.sm, alignItems: 'center' }}>
                <span style={{ ...TT.bodySm, fontWeight: 600, color: 'var(--text-primary)' }}>{M ? (isE9 ? M.docE9Year(doc.year ?? null) : M.docAct) : isE9 ? `Το Ε9${doc.year ? ` του ${doc.year}` : ''}` : 'Η πράξη ΕΝΦΙΑ'}</span>
                {doc.corrective && <Badge tone="info">{M ? M.corrective : 'Διορθωτική'}</Badge>}
                {/* ΤΟ ΥΠΟΣΕΛΙΔΟ ΚΡΑΤΑ ΜΙΑ ΕΝΕΡΓΕΙΑ: με δύο κουμπιά η υπόδειξη έπεφτε σε δική της γραμμή. */}
                <span style={{ marginLeft: 'auto' }}><Btn variant="ghost" className="mya-disclose" onClick={() => { setStep('pick'); setDoc(null); setRows([]); setStatus(''); }} disabled={busy}>{M ? M.otherFile : 'Άλλο αρχείο'}</Btn></span>
              </div>
              {/* ΕΝΑ ΠΛΕΓΜΑ, ΙΣΕΣ ΣΤΗΛΕΣ: έτος, ποσό και ιδιοκτήτης έχουν το ίδιο πλάτος.
                  ΤΟ Ε9 ΔΕΝ ΕΧΕΙ ΠΟΣΑ: μένει μόνο ο ιδιοκτήτης, όπου χρειάζεται. */}
              {(!isE9 || ownerChoices.length > 1) && <div className={isE9 ? 'mya-fields' : ownerChoices.length > 1 ? 'mya-fields mya-act mya-fields-3' : 'mya-fields mya-act'}>
                {!isE9 && <NumberInput label={M ? M.year : 'Έτος'} value={year} onChange={setYear} min={2014} max={2100} />}
                {!isE9 && <NumberInput label={M ? M.amountDue : 'Ποσό για καταβολή'} suffix="€" value={total} onChange={setTotal}
                  labelInfo={M ? M.amountInfo(doc.paymentRef ?? null) : `Από αυτό βγαίνουν οι δόσεις, οι υπενθυμίσεις και το «Πλήρωσα». Αντικαθιστά κάθε άλλο σύνολο ΕΝΦΙΑ του ίδιου έτους στην εφαρμογή.${doc.paymentRef ? ` Ταυτότητα οφειλής: ${doc.paymentRef} (δεν αποθηκεύεται).` : ''}`} />}
                {ownerChoices.length > 1 && (
                  <div id="mya-owner" className="mya-span">
                    <CustomSelect label={M ? M.owner : 'Ιδιοκτήτης'} value={ownerId ?? ''} onChange={v => { setOwnerId(v || null); setOwnerFromAfm(false); }}
                      labelInfo={ownerFromAfm ? (M ? M.ownerFromAfm : 'Προτάθηκε από το ΑΦΜ της πράξης.') : (M ? M.ownerInfo : 'Σε ποιον ιδιοκτήτη του Πελατολογίου ανήκει η πράξη. Τα νέα ακίνητα μπαίνουν στην καρτέλα του.')}
                      options={ownerChoices.map(o => ({ value: o.id, label: o.name }))} />
                  </div>
                )}
              </div>}
              <span style={{ ...TT.caption, fontVariantNumeric: 'tabular-nums' }}>
                {M ? (isE9 ? M.e9NoEnfia : schedule.length > 0 ? M.schedule(schedule.length, grDate(schedule[0].date)) : review.noDebt ? M.noDebt : M.noAmount)
                  : isE9 ? 'Το Ε9 δεν έχει ΕΝΦΙΑ · το ποσό μπαίνει από την πράξη' : schedule.length > 0 ? `${schedule.length} ${plural(schedule.length, 'δόση', 'δόσεις')} · πρώτη ${grDate(schedule[0].date)}`
                  : review.noDebt ? 'Χωρίς ποσό για πληρωμή · καμία δόση' : 'Χωρίς ποσό · καμία δόση'}
              </span>
            </section>

            {!isE9 && review.otherYear && review.yearN != null && (
              <Note tone="info" info={M ? M.oldYearInfo(review.yearN as number, athensParts().year) : `Οι δόσεις μπαίνουν με τις ημερομηνίες του ${review.yearN}. Για τον φετινό ΕΝΦΙΑ, κατέβασε την πράξη του ${athensParts().year}.`}>
                {M ? M.oldYear(review.yearN as number) : `Η πράξη είναι του ${review.yearN}.`}
              </Note>
            )}
            {afmClash && (
              <Note tone="warning" info={M ? M.otherAfmInfo(isE9) : `Το ΑΦΜ ${isE9 ? 'του Ε9' : 'της πράξης'} δεν είναι κανενός ιδιοκτήτη που έχεις στην εφαρμογή. Αν είναι δικό σου, συνιδιοκτήτη ή πελάτη σου, συνέχισε. Αλλιώς διάλεξε άλλο αρχείο.`}>
                {M ? M.otherAfm(isE9) : isE9 ? 'Το Ε9 είναι σε άλλο ΑΦΜ.' : 'Η πράξη είναι σε άλλο ΑΦΜ.'}
              </Note>
            )}
            {left === 0 && backToScan && (
              <Note tone="warning" action={{ label: M ? M.scanAsDoc : 'Σάρωσέ το ως έγγραφο', onClick: backToScan }}
                info={M ? M.limitNoteInfo(MYAADE_DAILY_IMPORTS) : `Χωρούν ${MYAADE_DAILY_IMPORTS} εισαγωγές σε 24 ώρες. Η σάρωση το καταχωρεί ως ένα έγγραφο σε ένα ακίνητο.`}>
                {M ? M.limitNote : 'Έφτασες το όριο της ημέρας.'}
              </Note>
            )}
            {fromScan && scanFile && (
              // Η ΑΝΑΙΡΕΣΗ ΚΡΑΤΑ ΑΚΙΝΗΤΟ ΜΕ ΕΓΓΡΑΦΟ (commit.ts: `touched`). Με αντίγραφο
              // σε ακίνητο που δημιούργησε η εισαγωγή, η αναίρεση δεν το σβήνει: το λέμε πριν.
              <div style={{ display: 'flex', flexDirection: 'column', gap: T.sp.xs }}>
                <Toggle on={keepCopy} onChange={setKeepCopy} label={M ? M.keepCopy : 'Κράτα αντίγραφο στον Φάκελο'} />
                <span style={{ ...TT.caption }}>{M ? M.keepCopyHint : 'Με αντίγραφο, η αναίρεση της εισαγωγής κρατά το ακίνητο όπου μπαίνει.'}</span>
              </div>
            )}
            {doc.source === 'photo' && (
              <Note tone="info" info={M ? M.photoInfo : 'Η φωτογραφία διαβάστηκε με AI στον διακομιστή και δεν αποθηκεύτηκε. Τίποτα δεν γράφεται πριν πατήσεις «Καταχώρηση».'}>
                {M ? M.photoNote : 'Διαβάστηκε από φωτογραφία. Έλεγξε κάθε γραμμή.'}
              </Note>
            )}
            {cut.hidden > 0 && (
              <Note tone="info" info={doc.source === 'photo'
                ? (M ? M.cutInfoPhoto(BULK_MAX) : `Μία εισαγωγή περνά έως ${BULK_MAX} ακίνητα. Για τα υπόλοιπα, τράβηξε δεύτερη φωτογραφία από το σημείο όπου σταματά η λίστα.`)
                : (M ? M.cutInfoPdf(BULK_MAX) : `Μία εισαγωγή περνά έως ${BULK_MAX} ακίνητα. Ανέβασε ξανά το ίδιο αρχείο μετά την καταχώρηση: όσα πέρασαν αναγνωρίζονται από τον ΑΤΑΚ και φαίνονται τα επόμενα.`)}>
                {M ? M.cut(cut.total, rows.length, cut.hidden) : `Το έγγραφο έχει ${cut.total} ακίνητα. Φαίνονται τα πρώτα ${rows.length}· τα υπόλοιπα ${cut.hidden} με δεύτερη εισαγωγή.`}
              </Note>
            )}
            {(doc.landRows ?? 0) > 0 && (
              <Note tone="info" info={M ? M.landInfo : 'Τα γήπεδα (Πίνακας 2 του Ε9) έχουν άλλα στοιχεία από τα κτίσματα και δεν περνούν αυτόματα. Πρόσθεσέ τα με το «Νέο ακίνητο».'}>
                {M ? M.land(doc.landRows ?? 0) : `${doc.landRows} ${plural(doc.landRows ?? 0, 'γήπεδο του Πίνακα 2 δεν περνά', 'γήπεδα του Πίνακα 2 δεν περνούν')} αυτόματα.`}
              </Note>
            )}
            {doc.warnings.length > 0 && (
              <Note tone="warning" info={M ? M.warningsInfo : doc.warnings.join(' ')}>
                {M ? M.warnings(doc.warnings.length, isE9) : `Έλεγξε ${doc.warnings.length} ${plural(doc.warnings.length, 'σημείο', 'σημεία')} ${isE9 ? 'του Ε9' : 'της πράξης'}.`}
              </Note>
            )}
            {notFit > 0 && Number.isFinite(slots) && (
              <Note id="mya-plan" tone={review.excess > 0 ? 'warning' : 'info'} action={{ label: M ? M.plans : 'Δες τα πακέτα', onClick: onUpgrade }}>
                {M ? M.notFit(notFit) : `${notFit} ${plural(notFit, 'ακίνητο δεν χωρά', 'ακίνητα δεν χωρούν')} στο πακέτο.`}
              </Note>
            )}

            <SelectAll total={rows.length} chosen={review.chosen.length} onAll={on => setRows(rs => rs.map(r => ({ ...r, include: on })))} />
            <ul aria-label={M ? (isE9 ? M.listE9 : M.listAct) : isE9 ? 'Ακίνητα του Ε9' : 'Ακίνητα της πράξης'} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: T.sp.sm }}>
              {rows.map((r, i) => (
                <PropertyRow key={r.key} row={r} index={i} known={known ?? []} rowId={rowDomId(r.key)} forceOpen={openKey === r.key}
                  onToggle={() => setRows(rs => rs.map(x => (x.key === r.key ? { ...x, include: !x.include } : x)))}
                  onPatch={p => patch(r.key, p)} />
              ))}
            </ul>
          </>
        )}

        {step === 'done' && summary && <DoneView s={summary} onUpgrade={onUpgrade} />}
      </div>
    </Modal>
  );
}

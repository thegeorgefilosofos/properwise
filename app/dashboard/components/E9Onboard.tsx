'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ: ΑΠΟ ΕΝΑ ΕΓΓΡΑΦΟ ΣΕ ΤΑΚΤΟΠΟΙΗΜΕΝΑ ΑΚΙΝΗΤΑ, ΣΕ ΤΡΕΙΣ ΟΘΟΝΕΣ (v5)
// ─────────────────────────────────────────────────────────────────────────
// Ροή σε όλη την οθόνη, χωρίς τη μπάρα της εφαρμογής: πάνω πίσω, πρόοδος σε
// τρία τμήματα και «Αργότερα». Μία στήλη έως 420· στον υπολογιστή μέσα σε κάρτα.
//   1. «Πρόσθεσε το πρώτο σου ακίνητο»: δύο ισότιμες κάρτες, ένα χαρτί ή η
//      διεύθυνση. ΤΟ ΧΑΡΤΙ ΕΙΝΑΙ Ο,ΤΙ ΕΧΕΙ ΗΔΗ (01/01/2027, απόφαση ιδιοκτήτη):
//      λογαριασμός ρεύματος, μισθωτήριο, Ε9 ή ΕΝΦΙΑ. Οποιος έφευγε στο myAADE για
//      το Ε9 δεν γύριζε. Ο λογαριασμός και το μισθωτήριο γεμίζουν τη φόρμα της
//      διεύθυνσης (lib/myaade/paper.ts) και ο χρήστης τη βλέπει πριν γραφτεί
//      τίποτα. Η φόρμα τα έχει όλα σε μία οθόνη: από εκεί κατευθείαν στην πρώτη
//      ματιά. Το PDF του Ε9 διαβάζεται στη συσκευή (myaadeRead.ts).
//   2. «Αυτά βρήκαμε»: ΟΛΑ τα ακίνητα σε μία οθόνη, με μία ερώτηση το καθένα.
//      Η πρώτη απάντηση συμπληρώνει όσα δεν έχουν ακόμη (`pickAndFill`) και
//      φαίνεται επιλεγμένη πάνω τους, οπότε όταν όλα κάνουν το ίδιο αρκεί ένα
//      πάτημα. ΤΙΠΟΤΑ ΔΕΝ ΓΡΑΦΕΤΑΙ ΠΡΙΝ ΑΠΟ ΤΟ «Συνέχεια».
//   3. «Το ακίνητο καταχωρήθηκε»: η επόμενη προθεσμία και το πολύ τρία βήματα, ΟΛΑ
//      ΠΡΟΑΙΡΕΤΙΚΑ (lib/onboarding/firstLook.ts). Κανένας αριθμός με το χέρι.
//      01/01/2027, απόφαση ιδιοκτήτη: όποιος θέλει μόνο να δει το ακίνητό του
//      προσπερνά τα πάντα με το μπλε κουμπί. Χωρίς αρίθμηση, γιατί δεν είναι σειρά.
//      Ο ΕΝΦΙΑ γράφεται επιτόπου, όλος ο χρόνος ή μία δόση (EnfiaFromInstalment).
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
import E9Facade, { E9_FACADE_CSS, hasFloor } from './E9Facade';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, IconBtn, RuntimeImg, lockScroll } from '@/components/Theme';
import { Building2, CalendarDays, Camera, Check, CheckCircle2, ChevronLeft, ChevronRight, Circle, CircleDashed, FileText, Lock, MapPin, ReceiptText, Upload, UserPlus, X } from 'lucide-react';
import { notifyError } from '@/components/Toast';
import { useAppEn } from '@/lib/i18n/appEn';
import { useLocale } from '@/lib/i18n/useLocale';
import { LOCALE_NAME, type Locale } from '@/lib/i18n/locale';
import { switchAppLocale } from './switchAppLocale';
import { MYAADE_ACCEPT, isPhotoFile } from '@/lib/myaade/accept';
import { freeSlots } from '@/lib/myaade/planLimit';
import { ONBOARD_CHOICES, missingPicks, onboardRows, pickAndFill, type OnboardPicks, type OnboardChoice } from '@/lib/myaade/onboard';
import { addressDraft, type PaperKind, type PaperProperty } from '@/lib/myaade/paper';
import type { Draft } from '@/lib/myaade/review';
import { plural } from '@/lib/core/greek';
import { fe } from '@/lib/core/format';
import { athensToday } from '@/lib/core/time';
import { track, firstValueProps, PRODUCT_EVENTS } from '@/lib/analytics/events';
import { defaultPropertyName } from '@/lib/onboarding/steps';
import { firstLook, type FirstAction } from '@/lib/onboarding/firstLook';
import * as propertyStore from '@/lib/data/properties';
import { enfiaLastYearAnnual } from '@/lib/billing/enfia';
import { MyaadeSteps, MYAADE_CSS } from './MyaadeSteps';
import { NoaOrb } from './NoaOrb';
import EnfiaFromInstalment from './EnfiaFromInstalment';
import { CustomSelect, InfoDot, NumberInput, TextInput } from './UIComponents';
import { FLOORS } from '@/lib/property/floors';
import { floor as floorOf } from '@/lib/sheetImport/values';
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS, type PropertyType } from '@/lib/property/types';
import type { Failure, ReadStage } from './myaadeRead';
import type { MyAadeImport } from '@/lib/myaade/types';

/** Η απάντηση στο «Τι γίνεται με αυτό σήμερα;». */
// «Βραχυχρόνια», όχι όνομα πλατφόρμας (26/12/2026): ονόματα τρίτων δεν γράφονται στη διεπαφή
// και η ίδια κατάσταση λέγεται έτσι στην υπόλοιπη εφαρμογή.
const USE_EL: Record<OnboardChoice, string> = { rent_long: 'Νοικιάζεται', rent_short: 'Βραχυχρόνια', vacant: 'Κενό', own_use: 'Μένω εκεί' };
/** Από ποιο χαρτί γέμισε η φόρμα: ο χρήστης ελέγχει πριν πατήσει. */
const PAPER_EL: Record<PaperKind, string> = { bill: 'Από τον λογαριασμό. Έλεγξε τα στοιχεία.', lease: 'Από το μισθωτήριο. Έλεγξε τα στοιχεία.' };
/** Τα τρία σημεία της ανάγνωσης. Όχι «ΕΝΦΙΑ»: το Ε9 δεν έχει ποσό ΕΝΦΙΑ και το τσεκάρισμα θα έλεγε ψέματα. */
const FOUND_EL = ['Ακίνητα', 'Τ.μ.', 'Όροφοι'] as const;
// ΜΟΝΟ Η ΕΝΕΡΓΕΙΑ (29/12/2026): η εξήγηση κάτω από καθεμία έκανε τρία βήματα εννέα γραμμές.
const ACTION_EL: Record<FirstAction, string> = {
  tenant: 'Πρόσθεσε ενοικιαστή',
  stays: 'Φέρε τις διαμονές',
  enfia: 'Γράψε τον ΕΝΦΙΑ',
  scan: 'Σάρωσε λογαριασμό',
};
const ACTION_ICON = { tenant: UserPlus, stays: CalendarDays, enfia: ReceiptText, scan: Camera } as const;

/** Το κενό ανάμεσα σε δύο τσεκαρίσματα της ανάγνωσης. */
const TICK_MS = 180;

type Step = 'start' | 'reading' | 'choose' | 'saving' | 'look';
type FileView = { name: string; size: number; photo: boolean; url: string | null };
/** Πού πάει ο χρήστης από την τρίτη οθόνη. Χωρίς τιμή: η Επισκόπηση. */
export type FirstGo = 'tenant' | 'stays' | 'edit-enfia' | 'scan';

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** Η φόρμα που άνοιξε φαίνεται ολόκληρη: στα 320 έμενε πίσω από την κάτω ζώνη. */
const nearTop = (el: HTMLElement | null) => { if (el) requestAnimationFrame(() => el.closest('li')?.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' })); };
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
/** «84 KB», «1,2 MB»: με κόμμα, όπως κάθε αριθμός της εφαρμογής. */
const fileSize = (b: number) => b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
const inDaysEl = (d: number) => d === 0 ? 'ΣΗΜΕΡΑ' : d === 1 ? 'ΑΥΡΙΟ' : `ΣΕ ${d}\u00a0ΗΜΕΡΕΣ`;

/**
 * ΚΑΘΕ ΕΠΟΜΕΝΟ ΑΚΙΝΗΤΟ, ΣΤΗΝ ΙΔΙΑ ΟΘΟΝΗ (01/01/2027, απόφαση ιδιοκτήτη). Το πρώτο έμπαινε
 * σε μία οθόνη και το δεύτερο άνοιγε οδηγό δύο βημάτων με δεκαπέντε πεδία. Η φόρμα ανοίγει
 * έτοιμη, με την πιο συχνή απάντηση επιλεγμένη. Ο οδηγός μένει στο «Όλα τα στοιχεία»: εκεί
 * ζουν ανακαίνιση, πώληση, επίδικο και το μίσθωμα.
 */
export interface MoreProps {
  /** Τα ονόματα που υπάρχουν ήδη: δύο ακίνητα στην ίδια διεύθυνση δεν παίρνουν το ίδιο όνομα. */
  names: readonly string[];
  /** Ε9 ή ΕΝΦΙΑ: η μαζική εισαγωγή ξέρει ποια ακίνητα υπάρχουν ήδη. */
  onE9: (file: File) => void;
  /** «Όλα τα στοιχεία»: ο πλήρης οδηγός. */
  onFull: () => void;
  onClose: () => void;
}

export default function E9Onboard({ userId, limit, onUpgrade, onDone, extra, sharedFile, more }: {
  userId: string;
  /** Το όριο ακινήτων του πακέτου (`propertyLimit`). */
  limit: number;
  /** Το υπάρχον παράθυρο αναβάθμισης. */
  onUpgrade: () => void;
  /** Μετά την τρίτη οθόνη: το πρώτο νέο ακίνητο και, αν διάλεξε, το βήμα του. */
  onDone: (firstId: string, go?: FirstGo) => void | Promise<void>;
  /** Κάτω από το πρώτο βήμα: τα αιτήματα λογιστή, όταν υπάρχουν. */
  extra?: ReactNode;
  /** Αρχείο που ήρθε με «Κοινοποίηση» από το κινητό (lib/share/inbox.ts): διαβάζεται αμέσως. */
  sharedFile?: File | null;
  /** Υπάρχουν ήδη ακίνητα: η ίδια ροή για το επόμενο. */
  more?: MoreProps;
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
  // Ο ΕΝΦΙΑ της τρίτης οθόνης: ανοιχτή φόρμα, με ποιον τρόπο, τι γράφτηκε ως τώρα, τι αποθηκεύτηκε.
  const [enfiaOpen, setEnfiaOpen] = useState(false);
  const [enfiaBy, setEnfiaBy] = useState<'year' | 'one'>('year');
  const [enfiaYear, setEnfiaYear] = useState('');
  const [enfiaOne, setEnfiaOne] = useState(0);
  const [enfiaBusy, setEnfiaBusy] = useState(false);
  const [enfiaSaved, setEnfiaSaved] = useState<number | null>(null);
  // Η διεύθυνση του πρώτου δρόμου (`manualDraft`). `null` όσο το πεδίο δεν έχει ανοίξει.
  const [addr, setAddr] = useState<string | null>(more ? '' : null);
  // Ποιος από τους δύο ισότιμους δρόμους είναι ανοιχτός στην πρώτη οθόνη· `null`: δύο κάρτες.
  /** Τι ακίνητο είναι, στον δρόμο της διεύθυνσης: από εδώ βγαίνουν ΕΝΦΙΑ και Ε2. */
  const [propType, setPropType] = useState<PropertyType>('apartment');
  const [way, setWay] = useState<'address' | 'e9' | null>(more ? 'address' : null);
  const [source, setSource] = useState<'e9' | 'address'>('e9');
  /** Τα τ.μ. και η χρήση της μικρής φόρμας και το χαρτί που τη γέμισε. */
  const [sqm, setSqm] = useState('');
  // Προαιρετικός: δεν προσθέτει υποχρεωτικό πάτημα. Φωτίζει τον όροφο στο σχέδιο και γράφεται στο ακίνητο.
  const [floor, setFloor] = useState('');
  const [use, setUse] = useState<OnboardChoice | null>(more ? 'rent_long' : null);
  const [paper, setPaper] = useState<PaperProperty | null>(null);
  const [adding, setAdding] = useState(false);
  const again = !!more;
  const firstId = useRef<string | null>(null);
  const readSeq = useRef(0);
  // Ο χρόνος ως την αξία μετριέται από την πρώτη οθόνη (`first_value_seen`).
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
    if (!again) void track(supabase, PRODUCT_EVENTS.onboarding_started);
  }, [supabase, again]);
  // Το Escape κλείνει μόνο πριν γραφτεί κάτι: μετά, η τρίτη οθόνη έχει το δικό της κουμπί.
  const closeMore = more?.onClose;
  useEffect(() => {
    if (!closeMore || step !== 'start') return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) closeMore(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [closeMore, step]);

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
    if (step !== 'look' || seen.current || again) return;
    seen.current = true;
    void track(supabase, PRODUCT_EVENTS.first_value_seen, firstValueProps({
      seconds: (Date.now() - startedAt.current) / 1000, properties: drafts.filter(d => d.include).length, path: source === 'address' ? paper?.kind ?? 'address' : 'e9',
    }));
  }, [step, supabase, drafts, source, paper, again]);

  const toStart = () => {
    readSeq.current++;
    setFile(null); setStage(null); setDrafts([]); setPicks({}); setFilledNote(false); setStep('start');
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
    // ΧΩΡΙΣ ΔΙΚΤΥΟ δεν κατεβαίνουν: η οθόνη «Διαβάζουμε» έμενε για πάντα (02/01/2027).
    const got = await Promise.all([import('./myaadeRead'), import('@/lib/myaade/review')])
      .then(async ([{ readPropertyPaper }, { buildDrafts, toText }]) => ({
        buildDrafts, toText, res: await readPropertyPaper(f, s => { if (seq === readSeq.current) setStage(s); }),
      })).catch(() => null);
    if (seq !== readSeq.current) return;
    if (!got) { setFailure({ title: 'Η ανάγνωση σταμάτησε', hint: 'Έλεγξε τη σύνδεση και δοκίμασε ξανά.' }); setWay('e9'); toStart(); return; }
    const { buildDrafts, toText, res } = got;
    if (!res.ok) { setFailure(res.failure); setWay('e9'); toStart(); return; }
    // ΛΟΓΑΡΙΑΣΜΟΣ Ή ΜΙΣΘΩΤΗΡΙΟ: γεμίζει η φόρμα της διεύθυνσης. Το μισθωτήριο λέει και ότι νοικιάζεται.
    if ('paper' in res) {
      setPaper(res.paper); setAddr(res.paper.address); setSqm(toText(res.paper.sqm)); setFloor(floorOf(res.paper.floor ?? '') ?? '');
      if (res.paper.kind === 'lease') setUse('rent_long');
      setWay('address'); toStart(); return;
    }
    if (more) { more.onE9(f); return; }
    const rows = buildDrafts(res.doc, [], freeSlots(limit, 0));
    if (!rows.some(r => r.include)) { setFailure({ title: 'Δεν βρήκαμε ακίνητα', hint: 'Δοκίμασε άλλο αρχείο ή γράψε τη διεύθυνση.' }); setWay('e9'); toStart(); return; }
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

  // Το αρχείο της κοινοποίησης, μία φορά: καμία επιλογή αρχείου, κανένα πάτημα.
  const readFileRef = useRef(readFile);
  useEffect(() => { readFileRef.current = readFile; });
  const sharedTaken = useRef<File | null>(null);
  useEffect(() => {
    if (!sharedFile || sharedTaken.current === sharedFile) return;
    sharedTaken.current = sharedFile;
    void readFileRef.current(sharedFile);
  }, [sharedFile]);

  // ΜΙΑ ΟΘΟΝΗ, ΕΝΑ ΠΑΤΗΜΑ: η φόρμα της διεύθυνσης γράφει το ακίνητο και ανοίγει την πρώτη ματιά.
  const addrReady = (addr ?? '').trim().length >= 3 && use !== null;
  const addFromAddress = async () => {
    if (!addr || !addrReady || adding) return;
    setAdding(true);
    const typed = addressDraft(addr, sqm, paper, hasFloor(propType) ? floor : undefined);
    const draft = more ? { ...typed, name: defaultPropertyName(typed.name, typed.name, more.names) } : typed;
    const chosen: OnboardPicks = { [draft.key]: use! };
    try {
      const { commitManual } = await import('@/lib/myaade/commit');
      const one = await commitManual(supabase, userId, { ...onboardRows([draft], chosen)[0], propType });
      if (one.id) {
        void track(supabase, more ? PRODUCT_EVENTS.second_property_added : PRODUCT_EVENTS.property_added, { count: 1 });
        firstId.current = one.id;
        setDoc(null); setDrafts([draft]); setSource('address'); setPicks(chosen); setFailure(null); setStep('look');
      } else notifyError(one.limit ? (W ? W.notFit(1) : 'Δεν χωρά στο πακέτο.') : (W ? W.failed : 'Δεν αποθηκεύτηκε τίποτα. Δοκίμασε ξανά.'));
    } catch { notifyError(W ? W.failed : 'Δεν αποθηκεύτηκε τίποτα. Δοκίμασε ξανά.'); }
    setAdding(false);
  };

  const facade = (address: string, f: string) => {
    const i = (FLOORS as readonly string[]).indexOf(f);
    return <E9Facade type={propType} address={address} floor={i} floorText={i < 0 ? '' : W ? W.floors[i].toLowerCase() : f.endsWith('ος') ? `${f} όροφος` : f.split(' /')[0].toLocaleLowerCase('el')} />;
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
    if (step !== 'choose' || !ready || !doc) return;
    setStep('saving');
    // Χωρίς δίκτυο σκάει και η λήψη του κώδικα και η εγγραφή: η οθόνη γυρίζει
    // στην επιλογή αντί να μένει στο «Αποθήκευση…».
    try { await commit(); }
    catch { setStep('choose'); notifyError(W ? W.failed : 'Δεν αποθηκεύτηκε τίποτα. Δοκίμασε ξανά.'); }
  };

  const commit = async () => {
    if (!doc) return;
    const { commitImport } = await import('@/lib/myaade/commit');
    const rows = onboardRows(drafts, picks);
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

  const enfiaDraft = enfiaBy === 'one' ? enfiaOne : enfiaLastYearAnnual({ annual: enfiaYear });
  const saveEnfia = async () => {
    if (!firstId.current || !(enfiaDraft > 0) || enfiaBusy) return;
    setEnfiaBusy(true);
    const { error } = await propertyStore.update(supabase, firstId.current, { enfia: enfiaDraft }, userId);
    setEnfiaBusy(false);
    if (error) { notifyError(W ? W.enfiaFailed : 'Ο ΕΝΦΙΑ δεν αποθηκεύτηκε. Δοκίμασε ξανά.'); return; }
    setEnfiaSaved(enfiaDraft); setEnfiaOpen(false);
  };

  const input = (
    <input id={inputId} type="file" accept={MYAADE_ACCEPT} className="sr-only" tabIndex={-1}
      aria-label={W ? W.fileLabel : 'Λογαριασμός ρεύματος, μισθωτήριο ή Ε9, σε PDF ή φωτογραφία'}
      onChange={e => { void readFile(e.target.files?.[0]); e.currentTarget.value = ''; }} />
  );
  // Μόνο οι κανόνες: τα σχόλια των δύο CSS είναι ελληνικά και δεν χρειάζεται να φτάσουν στη σελίδα.
  const css = <style>{(MYAADE_CSS + E9_FACADE_CSS + E9O_CSS).replace(/\/\*[\s\S]*?\*\//g, '')}</style>;
  const n = step === 'look' ? 3 : step === 'choose' || step === 'saving' ? 2 : 1;
  const stepLabel = W ? W.step(n) : `Βήμα ${n} από 3`;

  // Το κέλυφος: πάνω μπάρα (πίσω · πρόοδος · «Αργότερα»), σώμα, κάτω ζώνη.
  const shell = (top: { left?: ReactNode; right?: ReactNode }, body: ReactNode, foot?: ReactNode, art?: ReactNode) => (
    // Τα πρώτα βήματα πάνω στο χαρτί σχεδίου της σύνδεσης (`.po-grid`, app/globals.css
    // «ΤΟ ΠΛΕΓΜΑ»): ο ιδιοκτήτης περνά από τη φόρμα στην πρώτη οθόνη χωρίς να
    // αλλάξει υφή. Μόνο στην κορυφή· οι κάρτες με τα ποσά είναι αδιαφανείς.
    <div className="e9o po-grid po-grid-band" data-full={full ? 'true' : 'false'} data-step={step} data-art={art ? 'true' : undefined} data-way={step === 'look' ? 'look' : way ?? undefined}>
      <div className="e9o-canvas">
        {full && (
          <div className="e9o-top">
            <span className="e9o-top-l">{top.left}</span>
            {/* ΜΙΑ ΦΟΡΑ Η ΠΡΟΟΔΟΣ. Οι ράβδοι και το «Βήμα 1 από 3» από κάτω έλεγαν το
                ίδιο δύο φορές. Μένουν οι ράβδοι, στη στήλη του τίτλου· το λεκτικό
                τους το διαβάζει ο αναγνώστης οθόνης. */}
            {more ? <span /> : <span className="e9o-prog" role="img" aria-label={stepLabel}>{[1, 2, 3].map(i => <i key={i} data-on={i <= n ? 'true' : 'false'} />)}</span>}
            <span className="e9o-top-r">{top.right}</span>
          </div>
        )}
        {art}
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
    const fromAct = doc?.kind === 'enfia_act' && doc.total && doc.total > 0 ? doc.total : null;
    const look = firstLook({ statuses, enfiaTotal: fromAct ?? enfiaSaved, today: athensToday() });
    const dl = look.deadline;
    // ΜΕ ΕΝΑ ΑΚΙΝΗΤΟ ΓΡΑΦΕΤΑΙ ΕΔΩ. Με περισσότερα ανοίγει ο οδηγός του πρώτου: η δόση της τράπεζας
    // είναι για όλα μαζί και εδώ θα γραφόταν ολόκληρη σε ένα.
    const inline = shown.length === 1;
    const goOf: Record<FirstAction, FirstGo> = { stays: 'stays', tenant: 'tenant', enfia: 'edit-enfia', scan: 'scan' };
    return shell({}, (
      <div className="e9o-stack">
        {head(W ? W.addedTitle(shown.length) : shown.length === 1 ? 'Το ακίνητο καταχωρήθηκε' : 'Τα ακίνητα καταχωρήθηκαν', undefined, true)}
        {/* ΜΟΝΟ Ο,ΤΙ ΞΕΡΟΥΜΕ: πλακίδιο «ΕΝΦΙΑ, χωρίς ποσό» έμοιαζε με κάτι που έλειπε. Ο ΕΝΦΙΑ
            παίρνει πλακίδιο όταν αποκτήσει ποσό. */}
        <div className="e9o-tiles" data-n={(look.enfia.amount !== null ? 1 : 0) + (dl ? 1 : 0)}>
          {look.enfia.amount !== null && (
            <div className="e9o-tile">
              <span className="e9o-tile-l">{W ? W.enfiaLabel(look.enfia.year) : `ΕΝΦΙΑ ${look.enfia.year}`}</span>
              <span className="e9o-tile-v">{fe(look.enfia.amount)}</span>
              <span className="e9o-tile-s">{fromAct !== null ? (W ? W.enfiaFromAct : 'Από την πράξη') : (W ? W.enfiaYear : 'Για όλο τον χρόνο')}</span>
            </div>
          )}
          {dl && (
            <div className="e9o-tile">
              <span className="e9o-tile-l">{dl.ob.confidence === 'statutory' ? (W ? W.inDays(dl.days).toUpperCase() : inDaysEl(dl.days)) : W ? W.deadlineLabel : 'ΠΡΟΘΕΣΜΙΑ'}</span>
              <span className="e9o-tile-v">{dl.date}</span>
              <span className="e9o-tile-s">{W ? W.deadlineTitle(dl.ob) || dl.title : dl.title}</span>
            </div>
          )}
        </div>
        <section className="e9o-acts" aria-labelledby={`${inputId}-opt`}>
          {/* Η ΣΦΑΙΡΑ ΤΗΣ ΝΟΑΣ, ΟΧΙ ΓΡΑΜΜΑ ΣΕ ΚΥΚΛΟ (01/01/2027, απόφαση ιδιοκτήτη): είναι το σήμα της. */}
          <h2 id={`${inputId}-opt`} className="e9o-opt"><NoaOrb size={32} />{W ? W.optional : 'Προαιρετικά, όποτε θέλεις'}</h2>
          <ul className="e9o-list">
            {look.actions.map(a => {
              const Ico = ACTION_ICON[a.key];
              const here = a.key === 'enfia' && inline;
              const open = here && enfiaOpen;
              return (
                <li key={a.key}>
                  <button type="button" className="e9o-row" onClick={() => (here ? setEnfiaOpen(o => !o) : finish(goOf[a.key]))} aria-expanded={here ? open : undefined}>
                    <span className="e9o-row-i" aria-hidden><Ico size={20} strokeWidth={1.75} /></span>
                    <span className="e9o-row-t"><span className="e9o-row-h">{W ? W.actions[a.key] : ACTION_EL[a.key]}</span></span>
                    <ChevronRight size={18} strokeWidth={2} aria-hidden className="e9o-row-c" data-open={open ? 'true' : undefined} />
                  </button>
                  {open && (
                    <form className="e9o-enfia" ref={nearTop} onSubmit={e => { e.preventDefault(); void saveEnfia(); }}>
                      <div role="group" aria-label={W ? W.enfiaHow : 'Ποιο ποσό ξέρεις'} className="e9o-seg" data-two="true">
                        {(['year', 'one'] as const).map(k => (
                          <button key={k} type="button" aria-pressed={enfiaBy === k} onClick={() => setEnfiaBy(k)}>{W ? W.enfiaBy[k] : k === 'year' ? 'Όλο τον χρόνο' : 'Μία δόση'}</button>
                        ))}
                      </div>
                      {enfiaBy === 'year'
                        ? <NumberInput label={W ? W.enfiaAmount : 'Ποσό για όλο τον χρόνο'} value={enfiaYear} onChange={setEnfiaYear} suffix="€" />
                        : <EnfiaFromInstalment onAnnual={setEnfiaOne} />}
                      <button type="button" className="e9o-later" onClick={() => setEnfiaOpen(false)}>{W ? W.enfiaSkip : 'Δεν το έχω τώρα'}</button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    ), enfiaOpen ? (
      // ΕΝΑ ΜΠΛΕ ΚΟΥΜΠΙ: όσο γράφεται ο ΕΝΦΙΑ είναι η αποθήκευσή του. Με το «Δες το ακίνητό σου»
      // δίπλα της, όποιος πατούσε το μπλε έχανε το ποσό που μόλις έγραψε.
      <Btn variant="primary" field onClick={() => void saveEnfia()} disabled={!(enfiaDraft > 0) || enfiaBusy}>{enfiaBusy ? (W ? W.saving : 'Αποθήκευση…') : (W ? W.save : 'Αποθήκευση')}</Btn>
    ) : (
      <Btn variant="primary" field onClick={() => finish()}>{W ? W.openBoard(shown.length) : shown.length === 1 ? 'Δες το ακίνητό σου' : 'Δες τα ακίνητά σου'}</Btn>
    ), facade(shown[0]?.address ?? '', floorOf(shown[0]?.floor ?? '') ?? ''));
  }

  // ── 2. «Αυτά βρήκαμε»: όλα σε μία οθόνη ─────────────────────────────────
  if (step === 'choose' || step === 'saving') {
    const busy = step === 'saving';
    return shell({
      left: <IconBtn onClick={toStart} label={W ? W.back : 'Πίσω'} title={W ? W.back : 'Πίσω'} size="md" round disabled={busy}><ChevronLeft size={20} aria-hidden /></IconBtn>,
      right: <Later label={laterLabel} onClick={() => { toStart(); setFocus(false); }} disabled={busy} />,
    }, (
      <div className="e9o-stack">
        {head(W ? W.foundTitle : 'Αυτά βρήκαμε', W ? W.foundLead(shown.length) : shown.length === 1 ? 'Ένα ακίνητο στο Ε9.' : `${shown.length}\u00a0ακίνητα στο Ε9.`, true)}
        <div className="e9o-cards">
          {shown.map((d, i) => {
            const label = W ? W.untitled(i + 1) : `Ακίνητο ${i + 1}`;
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
                    {d.address && <span className="e9o-addr">{d.address}</span>}
                    {facts && <span className="e9o-facts">{facts}</span>}
                  </span>
                  <span className="e9o-ok" data-on={picked ? 'true' : 'false'} aria-hidden><Check size={14} strokeWidth={3} /></span>
                </div>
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
          <h1 style={{ ...TT.h1, margin: 0 }}>{file?.photo ? (W ? W.readingPhoto : 'Διαβάζω τη φωτογραφία…') : (W ? W.reading : 'Διαβάζω το έγγραφο…')}</h1>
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
  return shell(more
    ? { left: <IconBtn onClick={more.onClose} label={W ? W.close : 'Κλείσιμο'} title={W ? W.close : 'Κλείσιμο'} size="md" round><X size={20} aria-hidden /></IconBtn> }
    : { left: <LangLink />, right: full ? <Later label={laterLabel} onClick={() => setFocus(false)} /> : undefined }, (
    <div className="e9o-stack">
      {input}
      {/* ΔΥΟ ΙΣΟΤΙΜΟΙ ΔΡΟΜΟΙ ΣΤΟ ΠΡΩΤΟ ΑΚΙΝΗΤΟ (26/12/2026, απόφαση ιδιοκτήτη). Ως τότε η
          οθόνη ήταν «Ανέβασε το Ε9» και η διεύθυνση μια μικρή γραμμή κάτω από ένα «Δεν
          έχεις Ε9;» (απόφαση 01/12). Ο έλεγχος του χωνιού έδειξε ότι κανένας λογαριασμός
          δεν ανέβασε ποτέ Ε9: θέλει είσοδο στο myAADE και PDF που στο κινητό σχεδόν
          κανείς δεν έχει μπροστά του. Όσοι έβαλαν ακίνητο το έβαλαν με διεύθυνση.
          01/01/2027: η διεύθυνση πρώτη και μπλε, γιατί τη θυμούνται όλοι· δεύτερη η
          φωτογραφία του λογαριασμού ρεύματος, που δέχεται και Ε9, ΕΝΦΙΑ ή μισθωτήριο. Από
          πάνω η όψη του δρόμου (E9Facade) γεμίζει ό,τι αφήνουν οι κάρτες. Όποια κάρτα
          πατηθεί ανοίγει στη θέση της· η άλλη μένει κάρτα. Έτσι η οθόνη έχει πάντα ΕΝΑ
          μπλε κουμπί, αυτό του δρόμου που διάλεξε ο χρήστης. */}
      {more ? head(W ? W.moreTitle : 'Νέο ακίνητο') : head(W ? W.startTitle : 'Το πρώτο σου ακίνητο', W ? W.startLead : 'Με τη διεύθυνση ή με μια φωτογραφία.')}
      <div className="e9o-ways">
        {way !== 'address' ? (
          <button type="button" className="e9o-row e9o-row-card" data-main={way === null ? 'true' : undefined} data-way="address" onClick={() => { setWay('address'); setAddr(a => a ?? ''); }}>
            <span className="e9o-row-ico" aria-hidden><MapPin size={18} strokeWidth={1.75} /></span>
            <span className="e9o-row-t"><span className="e9o-row-h">{W ? W.addrTitle : 'Γράψε τη διεύθυνση'}</span><span className="e9o-row-s">{W ? W.addrSub : 'Χωρίς έγγραφο'}</span></span>
            <ChevronRight size={18} strokeWidth={2} aria-hidden className="e9o-row-c" />
          </button>
        ) : (
          <form className="e9o-addr-f" data-way="address" onSubmit={e => { e.preventDefault(); void addFromAddress(); }}>
            {paper && <p className="e9o-from" role="status">{W ? W.fromPaper[paper.kind] : PAPER_EL[paper.kind]}</p>}
            <TextInput label={W ? W.addrLabel : 'Διεύθυνση ακινήτου'} name="street-address" autoComplete="street-address" value={addr ?? ''} onChange={setAddr}
              placeholder={W ? W.addrPlaceholder : 'π.χ. Ερμού 12, Αθήνα'} />
            <div className={hasFloor(propType) || paper?.sqm ? 'e9o-two' : undefined}>
              <div className="e9o-type">
                <CustomSelect label={W ? W.typeLabel : 'Είδος'} value={propType} onChange={v => setPropType(v as PropertyType)}
                  options={PROPERTY_TYPES.map(t => ({ value: t, label: P ? P.typeOf(t, PROPERTY_TYPE_LABELS[t]) : PROPERTY_TYPE_LABELS[t] }))} />
              </div>
              {hasFloor(propType) && (
                <div className="e9o-type">
                  <CustomSelect label={W ? W.floorLabel : 'Όροφος'} value={floor} onChange={setFloor} placeholder={W ? W.floorAny : 'Προαιρετικά'}
                    options={FLOORS.map((v, i) => ({ value: v, label: W ? W.floors[i] : v }))} />
                </div>
              )}
              {!!paper?.sqm && <NumberInput label={W ? W.sqmLabel : 'Τετραγωνικά'} value={sqm} onChange={setSqm} suffix={W ? 'm²' : 'τ.μ.'} />}
            </div>
            <p id={`${inputId}-use`} className="e9o-q">{W ? W.useQ : 'Τι γίνεται με αυτό σήμερα;'}</p>
            <div role="group" aria-labelledby={`${inputId}-use`} className="e9o-seg">
              {ONBOARD_CHOICES.map(k => (
                <button key={k} type="button" aria-pressed={use === k} disabled={adding} onClick={() => setUse(k)}>{W ? W.uses[k] : USE_EL[k]}</button>
              ))}
            </div>
            <Btn variant="primary" type="submit" field disabled={!addrReady || adding}>
              {adding ? (W ? W.saving : 'Αποθήκευση…') : (W ? W.addOne : 'Πρόσθεσε το ακίνητο')}
            </Btn>
          </form>
        )}
        {way !== 'e9' ? (
          // Η ΚΑΡΤΑ ΤΟΥ ΧΑΡΤΙΟΥ ΑΝΟΙΓΕΙ ΤΗΝ ΕΠΙΛΟΓΗ ΑΡΧΕΙΟΥ ΜΕ ΤΟ ΙΔΙΟ ΠΑΤΗΜΑ και δέχεται αρχείο που
          // σύρεται πάνω της. Αν ο χρήστης κλείσει την επιλογή, η ζώνη μένει ανοιχτή με
          // το «Πού βρίσκω το Ε9;».
          <button type="button" className="e9o-row e9o-row-card" data-way="e9" data-drag={drag ? 'true' : undefined}
            onClick={() => { setWay('e9'); pickFile(); }}
            onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={e => { e.preventDefault(); setDrag(false); setWay('e9'); void readFile(e.dataTransfer.files?.[0]); }}>
            <span className="e9o-row-ico" aria-hidden><Camera size={18} strokeWidth={1.75} /></span>
            <span className="e9o-row-t"><span className="e9o-row-h">{W ? W.e9Title : 'Λογαριασμός ρεύματος'}</span><span className="e9o-row-s">{W ? W.e9Sub : 'Ή Ε9, ΕΝΦΙΑ, μισθωτήριο'}</span></span>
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
              <p className="e9o-drop-s">{W ? W.dropSub : 'Φωτογραφία ή PDF'}<span className="e9o-drop-d">{W ? W.dropHint : ', ή σύρε το εδώ'}</span></p>
            )}
            <Btn variant="primary" field onClick={pickFile}>
              {failure ? (W ? W.retry : 'Δοκίμασε άλλο αρχείο') : (W ? W.pickFile : 'Διάλεξε αρχείο')}
            </Btn>
            <div className="e9o-drop-m">
              <span className="e9o-drop-f"><Lock size={14} strokeWidth={2} aria-hidden />{W ? W.onDevice : 'Δεν κρατάμε το αρχείο.'}</span>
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
      {more && <button type="button" className="e9o-later e9o-full" onClick={more.onFull}>{W ? W.allDetails : 'Όλα τα στοιχεία'}</button>}
      {extra && <div className="e9o-extra">{extra}</div>}
    </div>
  ), undefined, facade(way === 'address' ? addr ?? '' : '', way === 'address' ? floor : ''));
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
.e9o-full{align-self:center;padding:0 12px}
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
.e9o-row-i{display:grid;place-items:center;flex-shrink:0;width:24px;color:var(--text-secondary)}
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
.e9o-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:end}
.e9o-type{min-width:0}
@media (max-width:340px){.e9o-two{grid-template-columns:minmax(0,1fr)}}
.e9o-from{margin:0;font-size:14px;line-height:1.45;color:var(--text-secondary)}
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
.e9o-acts{display:flex;flex-direction:column;gap:12px}
.e9o-opt{margin:0;display:flex;align-items:center;justify-content:center;gap:12px;font-size:16px;line-height:1.4;font-weight:600;letter-spacing:-.01em;color:var(--text-primary)}
.e9o-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.e9o-tiles[data-n="1"]{grid-template-columns:minmax(0,1fr)}
.e9o-tile{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:16px;border-radius:14px;border:1px solid var(--border-subtle);background:var(--bg-surface);box-shadow:${SHADOW};min-width:0}
.e9o-tile-l{font-size:12px;font-weight:600;letter-spacing:.06em;color:var(--text-tertiary)}
.e9o-tile-v{font-family:${T.font.num};font-size:24px;line-height:1.15;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--text-primary);overflow-wrap:anywhere}
.e9o-tile-s{font-size:13px;line-height:1.4;color:var(--text-secondary);text-wrap:balance}
.e9o-list{list-style:none;margin:0;padding:0;border-radius:14px;border:1px solid var(--border-subtle);background:var(--bg-surface);box-shadow:${SHADOW};overflow:hidden}
.e9o-list>li+li{border-top:1px solid var(--border-subtle)}
.e9o-list>li{scroll-margin-top:16px}
.e9o-enfia>.e9o-later{align-self:center;margin:-8px 0 -12px}
.e9o-enfia{display:flex;flex-direction:column;gap:16px;padding:4px 16px 16px;animation:e9o-rise 240ms ${EXPO} both}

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

/* Η όψη: παίρνει όσο ύψος περισσεύει και οι επιλογές κατεβαίνουν στον αντίχειρα. */
.e9o[data-art="true"]{--grid-h:min(640px,100%)}
.e9o[data-art="true"][data-full="true"] .e9o-body{flex:none;padding:24px 0 calc(24px + env(safe-area-inset-bottom,0px))}
.e9o-art{flex:1 1 0;min-height:104px;margin:0 -16px}
.e9o[data-art="true"] .e9o-foot{margin-top:auto}
.e9o[data-full="false"] .e9o-art{flex:none;height:260px;margin:0}
.e9o-row-card[data-main="true"]{background:var(--accent);border-color:var(--accent);box-shadow:${SHADOW}}
.e9o-row-card[data-main="true"] :is(.e9o-row-h,.e9o-row-s,.e9o-row-c){color:var(--accent-text)}
.e9o-row-card[data-main="true"] .e9o-row-ico{color:var(--accent-text);background:color-mix(in srgb,var(--accent-text) 14%,transparent);border-color:transparent}
.e9o-row-card[data-main="true"]:focus-visible{outline-offset:2px}
@media (hover:hover){.e9o-row-card[data-main="true"]:hover{background:color-mix(in srgb,var(--accent) 90%,var(--text-primary))}}
/* Με ανοιχτή φόρμα σε χαμηλή οθόνη προηγείται η φόρμα. */
@media (max-height:720px) and (max-width:899px){.e9o[data-way] .e9o-art{display:none}.e9o[data-way][data-full="true"] .e9o-body{padding-top:16px}}

/* Υπολογιστής: η στήλη σε κάρτα, στο κέντρο ενός ήρεμου καμβά. */
@media (min-width:641px){
  .e9o[data-full="true"]{align-items:center;justify-content:center;padding:48px 24px}
  .e9o[data-full="true"] .e9o-canvas{max-width:520px;min-height:min(680px,calc(100dvh - 96px));padding:8px 32px 24px;border-radius:24px;background:var(--bg-surface);border:1px solid var(--border-subtle);box-shadow:0 1px 2px color-mix(in srgb,var(--shadow-ink) 6%,transparent),0 24px 48px -24px color-mix(in srgb,var(--shadow-ink) 18%,transparent)}
  /* Δύο κάρτες χωρίς κάτω ζώνη: το παράθυρο στο ύψος τους, όχι μισό άδειο. */
  .e9o[data-full="true"][data-step="start"] .e9o-canvas{min-height:0;padding-bottom:12px}
  .e9o[data-full="true"] .e9o-foot{background:linear-gradient(180deg,transparent,var(--bg-surface) 24%)}
  .e9o[data-full="true"] .e9o-card,.e9o[data-full="true"] .e9o-tile,.e9o[data-full="true"] .e9o-list,.e9o[data-full="true"] .e9o-row-card{background:var(--bg-base);box-shadow:none}
  .e9o[data-full="true"] .e9o-row-card[data-main="true"]{background:var(--accent)}
  .e9o[data-full="true"] .e9o-seg{background:var(--bg-surface)}
  .e9o-seg{grid-template-columns:repeat(4,minmax(0,1fr))}
  .e9o-seg>button{font-size:14px;padding:0 4px}
  .e9o-seg[data-two]{grid-template-columns:repeat(2,minmax(0,1fr))}
}
/* Από 900: δύο στήλες, το σχέδιο αριστερά στο χαρτί του και η φόρμα δεξιά. */
@media (min-width:900px){
  .e9o[data-full="true"][data-art="true"] .e9o-canvas{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto 1fr auto;column-gap:40px;max-width:1000px;min-height:min(592px,calc(100dvh - 96px));padding:0 40px 0 0;overflow:hidden}
  .e9o[data-full="true"][data-art="true"] .e9o-art{grid-column:1;grid-row:1/4;margin:0;min-height:0;padding:0;background-color:var(--bg-base);background-image:var(--grid-paper);background-size:var(--grid-cell) var(--grid-cell);border-right:1px solid var(--border-subtle)}
  .e9o[data-full="true"][data-art="true"] .e9o-art>svg{inset:40px 24px 0;width:calc(100% - 48px);height:calc(100% - 40px)}
  .e9o[data-full="true"][data-art="true"] .e9o-top{grid-column:2;padding-top:16px}
  .e9o[data-full="true"][data-art="true"] .e9o-body{grid-column:2;justify-content:center;padding:16px 0 56px}
  .e9o[data-full="true"][data-art="true"] .e9o-foot{grid-column:2;padding-bottom:32px}
  .e9o[data-full="true"][data-step="look"] .e9o-body{padding-bottom:16px}
}
@media (max-width:420px){.e9o[data-step="look"] .e9o-title{font-size:28px;letter-spacing:-.035em}}
@media (max-width:359px){
  .e9o-title{font-size:26px}
  .e9o[data-step="look"] .e9o-title{font-size:22px}
  .e9o-lead{font-size:15px;letter-spacing:-.01em}
  .e9o-row{gap:12px}
  .e9o-seg[data-two]>button{font-size:14px;letter-spacing:-.01em;padding:0 4px;white-space:nowrap}
  .e9o-row-h{font-size:15px}
  .e9o-card-n{font-size:15px}
  .e9o-card-h{gap:12px}
  .e9o-ico{width:40px;height:40px}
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

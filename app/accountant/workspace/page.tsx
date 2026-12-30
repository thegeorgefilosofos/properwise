'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΧΩΡΟΣ ΤΟΥ ΛΟΓΙΣΤΗ: ΟΛΟΙ ΟΙ ΠΕΛΑΤΕΣ ΤΟΥ, ΣΕ ΜΙΑ ΛΙΣΤΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΥΠΗΡΧΕ. Ένας σύνδεσμος ανά ιδιοκτήτη, μόνο για ανάγνωση, ένας πελάτης τη
// φορά. Ο λογιστής όμως δεν έχει έναν πελάτη, έχει ογδόντα: θα κρατούσε
// ογδόντα συνδέσμους σε σελιδοδείκτες.
//
// ΤΙ ΚΑΝΕΙ ΑΥΤΗ Η ΟΘΟΝΗ. Μία λίστα, μία στήλη που λέει τι λείπει από τον
// καθένα και ένα κουμπί που το ζητά. Ο ιδιοκτήτης το βλέπει στον πίνακά του.
// Δηλαδή το τηλεφώνημα «στείλε μου το εκκαθαριστικό» γίνεται γραμμή που
// κλείνει.
//
// ΤΙ ΔΕΝ ΔΕΙΧΝΕΙ. Ποσά. Ο λογιστής μπαίνει εδώ για να δει ΠΟΙΟΝ πρέπει να
// κυνηγήσει, όχι για να κάνει λογιστική· τη λογιστική τη διαβάζει στον φάκελο.
// Μια στήλη «έσοδα» θα γέμιζε την οθόνη με αριθμούς που δεν οδηγούν σε καμία
// ενέργεια και θα έκρυβε τον έναν αριθμό που οδηγεί.
//
// ΤΑ ΝΟΥΜΕΡΑ ΔΕΝ ΦΤΑΝΟΥΝ ΠΟΤΕ ΩΜΑ ΣΤΗΝ ΟΘΟΝΗ. Η βάση μετρά, το
// lib/data/accountant.ts κρίνει, εδώ μόνο στοιχίζεται. Ο ίδιος κανόνας για
// κάθε πελάτη, γραμμένος μία φορά και δοκιμασμένος χωριστά.
// ═══════════════════════════════════════════════════════════════════════════
import { Dots } from '@/components/DotRow';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Card, Btn, Skeleton, Chip, ChipToggle, EmptyState, Modal, Disclosure } from '@/components/Theme';
import { TextInput, CustomSelect } from '@/app/dashboard/components/UIComponents';
import { ActionMenu } from '@/components/ActionMenu';
import {
  myFirm, myFirmInvites, answerInvite, acceptFirmTerms, termsGap, clientLevels, assign, dropFirmClient, saveFirm,
  filterClients, defaultStatusFilter, entryKinds, canAct, canManage, reasonText, ENTRY_LABEL, ROLE_LABEL,
  type Firm, type FirmInvite, type ClientLevel, type Scope, type StatusFilter, type FirmKind,
} from '@/lib/data/firms';
import FirmEntry, { type EntryKind } from './FirmEntry';
import FirmTermsCheck, { FIRM_TERMS_NEEDED } from './FirmTerms';
import { FIRM_TERMS_VERSION } from '@/lib/legal/firms';
import FirmView from './FirmView';
import SecondStep from './SecondStep';
import RequestSheet, { type AskTarget } from './RequestSheet';
import { PortalBar, PortalTitle, portalWrap } from '../Chrome';
import { afmChangedLine, answeredLabel, clientCounts, NOT_ASSIGNED } from '../portalView';
import { InfoHint } from '@/app/dashboard/components/InfoHint';
import { useAppEn } from '@/lib/i18n/appEn';

/** Ποιους βλέπει ο λογιστής. Πίσω από το ⓘ του τίτλου «Οι πελάτες σου». */
const WHO_YOU_SEE = 'Στη λίστα είναι μόνο οι πελάτες που έχουν εξουσιοδοτήσει το γραφείο. Η πρόσβαση λήγει αμέσως με την ανάκλησή της από τον πελάτη ή με την αποχώρηση του μέλους από το γραφείο.';
import { Users, Filter } from 'lucide-react';
import { claim, clients, clientData, request, withdrawRequest, dropClient, gapsOf, readinessOf, aadeStateOf, aadeStateLabel, joinRequests, answerFor, askItemWithYear, type ClientCounts } from '@/lib/data/accountant';
import { fileBytes } from '@/lib/data/e2Prefilled';
import { PACK_FILES } from '@/lib/accounting/meetingPack';
import { downloadFile } from '@/lib/core/download';
import { fmtBytes } from '@/lib/core/bytes';
import { declarationYear } from '@/lib/core/declarationYear';
import { athensToday } from '@/lib/core/time';
import E2PrefilledImport, { type KnownProperty } from '@/app/dashboard/components/E2PrefilledImport';
import { loadStatements, downloadAll, downloadPacks, bundleMode, lastMove, type BulkClient, type ClientStatement, type PackRef } from '../bulk';
import { readZipEntry } from '@/lib/accounting/zip';
import BulkInvite from './BulkInvite';
import ClientLink from './ClientLink';
import FirmReward from './FirmReward';
import ExportFormatCard from './ExportFormatCard';
import dynamic from 'next/dynamic';
import { MYDATA_ON } from '@/lib/mydata/flag';

// «Σύνδεση myDATA» (σημαία ως την απόφαση πακέτου): μόνο με τη σημαία ανοιχτή.
const MydataCard = MYDATA_ON ? dynamic(() => import('./MydataCard'), { ssr: false }) : null;
import { foldName } from '@/lib/contacts/alpha';
import { notify, notifyError } from '@/components/Toast';
import { confirmDialog } from '@/components/confirmBus';
import { fe, fd } from '@/components/Theme';
import { useRememberedFlag } from '@/components/useRememberedFlag';
import { takePendingClient } from '@/lib/accountant/pendingClient';
import { FIRM_SIGNUP_PATH } from '@/lib/auth/accountKind';
import { siteUrl } from '@/lib/core/site';

// ΤΑ ΤΟΥ ΓΡΑΦΕΙΟΥ ΦΟΡΤΩΝΟΝΤΑΙ ΜΟΝΟ ΣΤΟΝ ΠΕΡΙΗΓΗΤΗ. Η όψη του γραφείου ανοίγει
// από το `?view=firm` και η καταχώρηση από κλικ: ο διακομιστής δεν αποδίδει
// ποτέ κανένα από τα δύο, οπότε δεν χρειάζεται να κουβαλά τον κώδικά τους.

// Η διεύθυνση δεν αλλάζει χωρίς πλοήγηση: δεν υπάρχει τι να ακούσει η συνδρομή.
const SEARCH_NEVER_CHANGES = () => () => {};
const readView = () => new URLSearchParams(window.location.search).get('view');

/** Η προτίμηση «δείξε ποσά» ζει στον περιηγητή του λογιστή, όχι στη βάση. */
const MONEY_KEY = 'properwise.accountant.money';

/** Από πόσους πελάτες και πάνω εμφανίζεται η αναζήτηση: ένα κατέβασμα οθόνης. */
const SEARCH_FROM = 8;

/**
 * Η ΙΔΙΑ ΧΡΗΣΗ ΜΕ ΤΟΝ ΦΑΚΕΛΟ ΤΟΥ ΙΔΙΟΚΤΗΤΗ (`declarationYear`): η περσινή ως τον
 * Ιούλιο, όσο κλείνει η δήλωση, η τρέχουσα από τον Αύγουστο. Εδώ ήταν πάντα
 * «πέρυσι»: τον Οκτώβριο ο ιδιοκτήτης έβλεπε «λείπουν 3» για το 2026 και ο
 * λογιστής του «Έτοιμος» για το 2025, για τον ίδιο φάκελο.
 */
const defaultYear = () => declarationYear(athensToday());

/** Οι γραμμές κάτω από το όνομα του πελάτη. */
const metaLine: React.CSSProperties = { fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.5, fontFamily: T.font.sans };

/** Μία ενότητα της κάρτας του πελάτη: ετικέτα και γραμμές, με διαχωριστικό από πάνω. */
function CardSection({ label, action, children }: { label: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section style={{ marginTop: T.sp.md, paddingTop: T.sp.md, borderTop: '1px solid var(--border-subtle)' }}>
      {action
        ? <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: T.sp.md, flexWrap: 'wrap' }}>
            <h3 style={{ ...TT.label, color: 'var(--text-tertiary)', margin: 0 }}>{label}</h3>{action}
          </div>
        : <h3 style={{ ...TT.label, color: 'var(--text-tertiary)', margin: 0 }}>{label}</h3>}
      <ul className="po-item-rows" style={{ listStyle: 'none', padding: 0, margin: `${T.sp.xs}px 0 0` }}>{children}</ul>
    </section>
  );
}

/**
 * Μία γραμμή: τι, μια προαιρετική δεύτερη γραμμή (σημείωση, ημερομηνία) και
 * ΜΙΑ στήλη δεξιά για κατάσταση και κινήσεις. Ολα τα κουμπιά της κάρτας είναι
 * ίδιου ρόλου και ύψους (δευτερεύον, `Btn`)· το «Πάρ’ το πίσω» ήσυχο. Πριν
 * υπήρχαν κουμπιά με περίγραμμα, χωρίς περίγραμμα και ένα σβηστό «Ζητήθηκε»
 * που έμοιαζε χαλασμένο.
 */
// `fill` (νοικοκύρεμα, 21/12/2026): όταν οι κινήσεις της γραμμής είναι μόνο
// κουμπιά, στο τηλέφωνο γίνονται `.act-row` — το ένα πιάνει όλο το πλάτος, τα
// δύο μοιράζονται τη σειρά ίσα — αντί να κρέμονται δεξιά κάτω από το κείμενο.
// Με σήμα «Ζητήθηκε» και «⋯» μένουν όπως ήταν: το σήμα δεν τεντώνεται.
function ItemRow({ text, note, children, fill }: { text: React.ReactNode; note?: string; children?: React.ReactNode; fill?: boolean }) {
  const acts = (Array.isArray(children) ? children : [children]).some(Boolean);
  return (
    <li style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: T.sp.lg, rowGap: T.sp.xs, minHeight: T.h.md }}>
      <div style={{ minWidth: 0, flex: '1 1 240px' }}>
        <p style={{ fontSize: 'var(--fs-base)', fontFamily: T.font.sans, lineHeight: 1.5, color: 'var(--text-secondary)', margin: 0 }}>{text}</p>
        {note && <p style={{ ...metaLine, fontVariantNumeric: 'tabular-nums' }}>{note}</p>}
      </div>
      {acts && (
        <div className={fill ? 'act-row' : undefined} style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: T.sp.sm, marginLeft: 'auto' }}>
          {children}
        </div>
      )}
    </li>
  );
}

/** Ένα εργαλείο της πύλης: ανοιχτό όσο η λίστα είναι άδεια, μία γραμμή όταν υπάρχουν πελάτες. */
function ToolRow({ folded, title, children }: { folded: boolean; title: string; children: React.ReactNode }) {
  if (!folded) return <>{children}</>;
  return <Disclosure className="acc-tool po-noprint" summary={title}>{children}</Disclosure>;
}

export default function AccountantWorkspace() {
  const supabase = useMemo(() => createClient(), []);
  const view = useSyncExternalStore(SEARCH_NEVER_CHANGES, readView, () => null);
  // Στα αγγλικά μόνο η οθόνη· αιτήματα, βιβλία και φάκελοι φεύγουν ελληνικά.
  const A = useAppEn('accountant');
  const why = (r: string) => (A ? A.reason(r) : reasonText(r));
  const roleOf = (r: keyof typeof ROLE_LABEL) => (A ? A.role[r] : ROLE_LABEL[r]);
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [year, setYear] = useState(defaultYear);
  const [rows, setRows] = useState<ClientCounts[] | null>(null);
  // «Δεν διαβάστηκε» δεν είναι «δεν υπάρχουν». Δες lib/data/accountant.ts.
  const [readFailed, setReadFailed] = useState(false);
  const [token, setToken] = useState('');
  // Η προσθήκη πελάτη σε φύλλο, μόλις υπάρχει λίστα (αξιολόγηση σχεδίασης 3).
  const [addOpen, setAddOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState('');
  // ── ΤΑ ΠΟΣΑ ΕΙΝΑΙ ΕΠΙΛΟΓΗ, ΟΧΙ ΠΡΟΕΠΙΛΟΓΗ ──────────────────────────────
  // Η λίστα υπάρχει για να δει ο λογιστής ΠΟΙΟΝ να κυνηγήσει· μια μόνιμη στήλη
  // αριθμών δίπλα στα κενά τραβά το μάτι από αυτά. Με ογδόντα πελάτες όμως
  // θέλει και να ξεχωρίσει τον μεγάλο από τον μικρό, οπότε τα ποσά ανοίγουν με
  // ένα πάτημα και η επιλογή του θυμάται.
  const [showMoney, setShowMoney] = useRememberedFlag(MONEY_KEY);
  // ΤΑ ΠΟΣΑ ΚΟΥΒΑΛΟΥΝ ΤΗ ΧΡΗΣΗ ΤΟΥΣ. Χωρίς αυτό χρειαζόταν ένα «σβήσε τα» σε
  // effect κάθε φορά που άλλαζε η χρονιά — δηλαδή δεύτερη απόδοση — και υπήρχε
  // στιγμή όπου ο λογιστής διάβαζε τα ποσά του 2024 κάτω από τον τίτλο του 2025.
  const [cash, setCash] = useState<{ year: number; map: Map<string, ClientStatement> } | null>(null);
  const money = cash && cash.year === year ? cash.map : null;
  const [busy, setBusy] = useState<'money' | 'zip' | 'packs' | null>(null);
  // Πόσοι φάκελοι κατέβηκαν ως τώρα στη μαζική λήψη: με ογδόντα πελάτες
  // ένα «Ετοιμάζεται…» χωρίς αριθμό μοιάζει με κόλλημα.
  const [packProgress, setPackProgress] = useState('');
  // ΜΕ ΟΓΔΟΝΤΑ ΠΕΛΑΤΕΣ, Η ΣΕΙΡΑ ΛΥΝΕΙ ΤΗ ΜΙΑ ΧΡΗΣΗ ΚΑΙ Η ΑΝΑΖΗΤΗΣΗ ΤΗΝ ΑΛΛΗ.
  // «Ποιος δεν κλείνει» το απαντά η σειρά· «θέλω τον Παπαδόπουλο τώρα» το
  // απαντούσε μόνο το Ctrl+F του περιηγητή.
  const [find, setFind] = useState('');
  // Το «Ζήτησέ το» που είναι ανοιχτό (RequestSheet.tsx): τι, από ποιον, πού.
  const [askFor, setAskFor] = useState<AskTarget | null>(null);
  // ΚΑΘΕ ΚΙΝΗΣΗ ΜΙΑ ΦΟΡΑ: το δεύτερο πάτημα όσο περιμένει η βάση δεν στέλνει δεύτερη κλήση.
  const [withdrawing, setWithdrawing] = useState<string | null>(null);
  const [replying, setReplying] = useState<string | null>(null);
  // Ο συνδεδεμένος και το όνομα του λογαριασμού του, για τη γραμμή «Υπεύθυνος»
  // όταν η βάση δεν έχει όνομα στο προφίλ τιμολόγησης.
  const [me, setMe] = useState<{ id: string; name: string | null } | null>(null);
  // Το προσυμπληρωμένο που ανεβάζει ο λογιστής για λογαριασμό του πελάτη.
  const [importFor, setImportFor] = useState<{ owner: ClientCounts; known: KnownProperty[] } | null>(null);
  const [packBusy, setPackBusy] = useState('');
  // ── ΤΟ ΓΡΑΦΕΙΟ ──────────────────────────────────────────────────────────
  // Ο μεμονωμένος λογιστής είναι γραφείο ενός μέλους (20261104120000): τα
  // φίλτρα και οι αναθέσεις εμφανίζονται μόνο όταν υπάρχει δεύτερο μέλος.
  const [firm, setFirm] = useState<Firm | null>(null);
  const [invites, setInvites] = useState<FirmInvite[]>([]);
  const [levels, setLevels] = useState<Map<string, ClientLevel>>(new Map());
  const [scope, setScope] = useState<Scope>('all');
  const [assignee, setAssignee] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [assignTo, setAssignTo] = useState('');
  const [entry, setEntry] = useState<{ c: ClientCounts; kind: EntryKind } | null>(null);
  // ── ΤΟ ΔΕΥΤΕΡΟ ΒΗΜΑ ────────────────────────────────────────────────────
  // Το κρίνει η βάση (20261104150000): ενεργό μέλος γραφείου χωρίς `aal2`
  // παίρνει `mfa_required` σε κάθε κλήση. `null` όσο δεν έχει απαντήσει.
  const [secondStep, setSecondStep] = useState<boolean | null>(null);
  // ── Η ΑΠΟΔΟΧΗ ΤΩΝ ΟΡΩΝ ΕΠΕΞΕΡΓΑΣΙΑΣ (20261108090000) ────────────────────
  // Ενα τικ ανά πρόσκληση και ένα για την ανανέωση. Χωρίς αποδοχή του μέλους
  // και του γραφείου η βάση δεν δείχνει κανέναν πελάτη.
  const [inviteTerms, setInviteTerms] = useState<Record<string, boolean>>({});
  const [termsTick, setTermsTick] = useState(false);
  const [termsBusy, setTermsBusy] = useState(false);
  // myDATA: ο πελάτης άλλαξε το ΑΦΜ του προφίλ ΜΕΤΑ τη σύνδεση. Η κάρτα του το
  // σημαδεύει, ώστε το ΑΦΜ που φαίνεται εδώ να μη γίνει «επιβεβαίωση» χωρίς
  // έλεγχο στο myAADE. Μόνο ημερομηνία από τη βάση, καμία τιμή.
  const [afmChanged, setAfmChanged] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    if (!MYDATA_ON || !me) return;
    let alive = true;
    void Promise.all([import('@/lib/data/mydata'), import('@/lib/mydata/status')]).then(async ([data, st]) => {
      const { rows: list } = await data.clientsStatus(supabase);
      if (!alive) return;
      // dd/mm/yyyy, ώρα Αθήνας.
      setAfmChanged(new Map(list.filter(r => r.afmChangedAt).map(r => [r.ownerId, st.athensStamp(r.afmChangedAt as string).slice(0, 10)])));
    });
    return () => { alive = false; };
  }, [supabase, me]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
      const m = (data.user?.user_metadata ?? {}) as Record<string, unknown>;
      const n = [m.full_name, m.name].find(v => typeof v === 'string' && v.trim()) as string | undefined;
      if (data.user) setMe({ id: data.user.id, name: n?.trim() ?? null });
    });
  }, [supabase]);

  const loadFirm = useCallback(async () => {
    const [f, inv, lv] = await Promise.all([myFirm(supabase), myFirmInvites(supabase), clientLevels(supabase)]);
    if (!f.ok && f.secondStep) { setSecondStep(true); return; }
    let current = f.ok ? f.data : null;
    // Η ΕΓΓΡΑΦΗ ΩΣ ΓΡΑΦΕΙΟ ΟΛΟΚΛΗΡΩΝΕΤΑΙ ΕΔΩ. Η φόρμα της εγγραφής κρατά τα
    // στοιχεία στο προφίλ (δεν υπάρχει ακόμη συνεδρία για να γραφτεί γραφείο)·
    // η πρώτη συνδεδεμένη επίσκεψη τα κάνει γραφείο, μία φορά.
    if (f.ok && !current && inv.length === 0) {
      const { data, error } = await supabase.auth.getUser();
      // Χωρίς χρήστη δεν στήνεται γραφείο: δοκιμάζει ξανά στην επόμενη επίσκεψη.
      const m = (error ? {} : data.user?.user_metadata ?? {}) as Record<string, unknown>;
      if (m.account_kind === 'firm' && typeof m.firm_name === 'string' && m.firm_name.trim()) {
        const r = await saveFirm(supabase, {
          name: m.firm_name, afm: String(m.firm_afm ?? ''), kind: (m.firm_kind === 'tax' ? 'tax' : 'accounting') as FirmKind,
          phone: String(m.firm_phone ?? ''), address: String(m.firm_address ?? ''),
        });
        if (r.ok) {
          // ΤΟ ΤΙΚ ΤΗΣ ΕΓΓΡΑΦΗΣ ΓΙΝΕΤΑΙ ΑΠΟΔΟΧΗ ΤΟΥ ΓΡΑΦΕΙΟΥ, μόνο αν είναι η
          // έκδοση που ισχύει τώρα. Αλλιώς τη ζητά η κάρτα των όρων πιο κάτω.
          if (m.firm_terms_version === FIRM_TERMS_VERSION) await acceptFirmTerms(supabase);
          // ΤΟ ΝΕΟ ΓΡΑΦΕΙΟ ΕΧΕΙ ΗΔΗ ΕΝΕΡΓΟ ΜΕΛΟΣ: από εδώ η βάση ζητά δεύτερο βήμα.
          const again = await myFirm(supabase);
          if (!again.ok && again.secondStep) { setSecondStep(true); return; }
          current = again.ok ? again.data : null;
        }
      }
    }
    // ΤΟ ΤΙΚ ΤΗΣ ΕΓΓΡΑΦΗΣ ΜΕΤΡΑ ΚΑΙ ΜΕΤΑ ΤΟ ΔΕΥΤΕΡΟ ΒΗΜΑ. Στην πρώτη επίσκεψη η βάση
    // αρνιόταν την αποδοχή (λείπει ακόμη ο εξαψήφιος) και ο λογιστής ξαναέβλεπε την
    // ίδια ερώτηση. Μόνο για την έκδοση που ισχύει και μόνο για τον Υπεύθυνο, που τη
    // δέχτηκε για το γραφείο του. Ισχύει και όταν το γραφείο υπάρχει ήδη από πριν.
    if (current && canManage(current.role) && termsGap(current)) {
      const { data, error } = await supabase.auth.getUser();
      if (!error && data.user?.user_metadata?.firm_terms_version === FIRM_TERMS_VERSION && (await acceptFirmTerms(supabase)).ok) {
        const again = await myFirm(supabase);
        if (again.ok) current = again.data;
        // Η λίστα διαβάστηκε πριν από την αποδοχή, άρα κενή: ξαναδιαβάζεται.
        setRows(null);
      }
    }
    setSecondStep(false);
    setFirm(current);
    setInvites(inv);
    setLevels(new Map((lv.ok ? lv.data : []).map(l => [l.ownerId, l])));
  }, [supabase]);

  useEffect(() => {
    if (!email) return;
    let alive = true;
    // Η κλήση φεύγει από το σώμα του effect: το setState γίνεται στο then.
    Promise.resolve().then(() => { if (alive) void loadFirm(); });
    return () => { alive = false; };
  }, [email, loadFirm]);

  const load = useCallback(async (y: number) => {
    const r = await clients(supabase, y);
    if (r.secondStep) { setSecondStep(true); return; }
    setReadFailed(r.failed);
    if (!r.failed) setRows(r.rows);
  }, [supabase]);

  // ΤΟ ΑΠΟΤΕΛΕΣΜΑ ΓΡΑΦΕΤΑΙ ΜΟΝΟ ΑΝ Η ΟΘΟΝΗ ΤΟ ΠΕΡΙΜΕΝΕΙ ΑΚΟΜΗ. Χωρίς το `alive`,
  // δύο γρήγορες αλλαγές έτους αφήνουν το ΑΡΓΟΤΕΡΟ ερώτημα να απαντήσει πρώτο:
  // ο λογιστής διαλέγει 2025 και βλέπει τους πελάτες του 2024. Και η κλήση
  // φεύγει από το σώμα του effect, όπου ένα σύγχρονο setState προκαλεί
  // αλυσιδωτές αποδόσεις.
  useEffect(() => {
    if (!email) return;
    let alive = true;
    if (secondStep) return;
    clients(supabase, year).then(r => {
      if (!alive) return;
      if (r.secondStep) { setSecondStep(true); return; }
      setReadFailed(r.failed);
      if (!r.failed) setRows(r.rows);
    });
    return () => { alive = false; };
  }, [supabase, email, year, secondStep]);

  // Ο ΠΕΛΑΤΗΣ ΑΠΟ ΤΟΝ ΟΠΟΙΟ ΗΡΘΕ, ΕΤΟΙΜΟΣ ΣΤΟ ΠΕΔΙΟ. Μόλις ανοίξει ο χώρος (γραφείο
  // με αποδεκτούς όρους), μία φορά. Την προσθήκη την πατά ο λογιστής.
  const firmReady = !!firm && termsGap(firm) === null;
  const listEmpty = rows !== null && rows.length === 0;
  useEffect(() => {
    if (!firmReady || rows === null) return;
    let alive = true;
    Promise.resolve().then(() => {
      const t = alive ? takePendingClient() : '';
      if (!t) return;
      setToken(siteUrl(`/accountant/${t}`));
      setNotice(A ? A.pendingClient : 'Ο πελάτης που είχες ανοίξει.');
      if (!listEmpty) setAddOpen(true);
    });
    return () => { alive = false; };
  }, [firmReady, rows, listEmpty, A]);

  // ΑΠΟ ΤΟΝ ΣΥΝΔΕΣΜΟ, ΟΧΙ ΜΟΝΟ ΑΠΟ ΤΟ TOKEN. Ο ιδιοκτήτης στέλνει ολόκληρη τη
  // διεύθυνση· το να ζητάμε από τον λογιστή να ψαλιδίσει το τελευταίο κομμάτι
  // είναι δουλειά που μπορούμε να κάνουμε εμείς.
  const addClient = async () => {
    const raw = token.trim();
    if (!raw || adding) return;
    setAdding(true);
    const t = raw.includes('/') ? raw.replace(/[?#].*$/, '').split('/').filter(Boolean).pop() ?? raw : raw;
    const res = await claim(supabase, t);
    setAdding(false);
    if (res.ok) {
      setToken('');
      setNotice(A ? A.added(res.owner) : `Προστέθηκε: ${res.owner}`);
      await load(year);
    } else {
      setNotice(res.reason === 'self'
        ? (A ? A.linkSelf : 'Αυτός ο σύνδεσμος είναι του ίδιου λογαριασμού.')
        : (A ? A.linkBad : 'Ο σύνδεσμος δεν ισχύει. Ένας καινούριος βγαίνει από τη Λογιστική του ιδιοκτήτη.'));
    }
  };

  // Η ΣΗΜΕΙΩΣΗ ΤΑΞΙΔΕΥΕΙ ΜΕ ΤΟ ΑΙΤΗΜΑ. Χωρίς αυτήν, το εργαλείο έλεγε στον
  // ιδιοκτήτη «λείπει δαπάνη» και τον λογιστή τον έστελνε στο τηλέφωνο για να
  // πει ποια, από πότε και γιατί τη θέλει τώρα. Το αίτημα γράφεται ΠΑΝΤΑ στην
  // εφαρμογή, όποιο κανάλι κι αν διαλέξει ο λογιστής στο παράθυρο.
  // Ένα αίτημα ανά στοιχείο: ο πελάτης τα βλέπει και τα κλείνει ένα ένα στη
  // Λογιστική του, ακόμη κι όταν ο λογιστής τα ζήτησε με ένα μήνυμα.
  const ask = async (t: AskTarget, note: string | undefined, items: AskTarget['items']): Promise<boolean> => {
    const done = await Promise.all(items.map(i => request(supabase, t.ownerId, askItemWithYear(i.item, year), note)));
    if (done.some(d => !d)) { await load(year); return false; }
    await load(year);
    return true;
  };

  /** Το όνομα ενός μέλους: του προφίλ, αλλιώς του λογαριασμού μου, αλλιώς ό,τι έδωσε η βάση. */
  const memberName = (userId: string, fallback: string) =>
    firm?.members.find(m => m.userId === userId)?.name || (me && me.id === userId && me.name) || fallback;

  /** Παίρνει πίσω αίτημα που στάλθηκε κατά λάθος. */
  const unask = async (ids: string[]) => {
    if (withdrawing) return;
    setWithdrawing(ids[0]);
    const done = await Promise.all(ids.map(id => withdrawRequest(supabase, id)));
    await load(year);
    setWithdrawing(null);
    if (done.some(d => !d)) notifyError(A ? A.unaskFailed : 'Το αίτημα δεν αποσύρθηκε');
  };

  // ── ΤΟ ΠΡΟΣΥΜΠΛΗΡΩΜΕΝΟ ΚΑΙ Ο ΦΑΚΕΛΟΣ ──────────────────────────────────────
  // Ο φάκελος είναι αυτός που ΕΣΤΕΙΛΕ ο ιδιοκτήτης: η βάση τον δίνει μόνο όσο
  // ισχύει η σύνδεση. Ο λογιστής δεν φτιάχνει φάκελο από τα δεδομένα του πελάτη.
  const downloadPack = async (c: ClientCounts, afm: string, path: string) => {
    setPackBusy(path);
    const bytes = await fileBytes(supabase, path);
    setPackBusy('');
    if (!bytes) { notifyError(A ? A.packFailed : 'Το πακέτο δεν κατέβηκε. Αν ο πελάτης ανακάλεσε την πρόσβαση, δεν είναι πια διαθέσιμο· αλλιώς δοκίμασε ξανά.'); return; }
    downloadFile(new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/zip' }), `${c.name} · ${PACK_FILES.zip(year, afm)}`, 'application/zip');
  };

  // ── ΤΟ ΦΥΛΛΟ ΚΩΔΙΚΩΝ, ΧΩΡΙΣ ΤΟΝ ΥΠΟΛΟΙΠΟ ΦΑΚΕΛΟ ───────────────────────────
  // Βγαίνει από το ίδιο zip που έστειλε ο πελάτης (`readZipEntry`): ο λογιστής
  // δεν φτιάχνει δικό του από τα δεδομένα του πελάτη. Φάκελος που στάλθηκε πριν
  // μπει το φύλλο δεν το έχει· τότε το λέμε, με το τι να κάνει.
  const downloadCodes = async (c: ClientCounts, afm: string, path: string) => {
    const k = `${path}#codes`;
    setPackBusy(k);
    const bytes = await fileBytes(supabase, path);
    setPackBusy('');
    if (!bytes) { notifyError(A ? A.packFailed : 'Το πακέτο δεν κατέβηκε. Αν ο πελάτης ανακάλεσε την πρόσβαση, δεν είναι πια διαθέσιμο· αλλιώς δοκίμασε ξανά.'); return; }
    const sheet = readZipEntry(bytes, PACK_FILES.codes);
    if (!sheet) { notifyError(A ? A.packNoCodes : 'Το πακέτο στάλθηκε πριν μπει το φύλλο κωδικών. Χρειάζεται νέα αποστολή από τον πελάτη.'); return; }
    downloadFile(new Blob([sheet.slice().buffer as ArrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `${c.name} · ${PACK_FILES.codesFile(year, afm)}`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  };

  // Οι ΑΤΑΚ των ακινήτων του πελάτη, από την ίδια ανάγνωση που ανοίγει την
  // κατάστασή του, για να ξεκινά η καταχώρηση με το χέρι από αυτούς.
  const openImport = async (c: ClientCounts) => {
    // Η αποτυχία εδώ δεν γίνεται ποσό: απλώς η καταχώρηση με το χέρι ξεκινά
    // χωρίς έτοιμους ΑΤΑΚ. Και το λέμε. Ο φάκελος έρχεται με το πρόσωπο, όχι
    // με token (20261104150000).
    const got = await clientData<{ properties?: { name?: string | null; atak?: string | null }[] }>(supabase, c.ownerId, year);
    if (!got.data) notifyError(A ? A.atakFailed : 'Οι ΑΤΑΚ του πελάτη δεν διαβάστηκαν· η καταχώρηση με το χέρι ξεκινά κενή.');
    const known: KnownProperty[] = (got.data?.properties ?? []).map(p => ({ atak: p.atak ?? null, name: p.name || (A ? A.propertyFallback : 'Ακίνητο') }));
    setImportFor({ owner: c, known });
  };

  const removeClient = async (ownerId: string, name: string) => {
    if (!await confirmDialog({
      title: A ? A.removeTitle(name) : `Αφαίρεση του ${name};`,
      message: A ? A.removeMsg : 'Φεύγει από τη λίστα. Δεν σβήνει τίποτα δικό του και μπορεί να ξαναμπεί με τον σύνδεσμό του.',
      confirmLabel: A ? A.remove : 'Αφαίρεση', tone: 'negative',
    })) return;
    const ok = firm && canManage(firm.role) ? (await dropFirmClient(supabase, ownerId)).ok : await dropClient(supabase, ownerId);
    if (ok) { await load(year); notify(A ? A.removed : 'Ο πελάτης αφαιρέθηκε'); }
    else notifyError(A ? A.notRemoved : 'Ο πελάτης δεν αφαιρέθηκε');
  };

  // ── ΟΙ ΚΙΝΗΣΕΙΣ ΤΟΥ ΓΡΑΦΕΙΟΥ ────────────────────────────────────────────
  const reply = async (id: string, accept: boolean) => {
    if (accept && !inviteTerms[id]) { notifyError(A ? A.termsNeeded : FIRM_TERMS_NEEDED); return; }
    if (replying) return;
    setReplying(id);
    const r = await answerInvite(supabase, id, accept);
    setReplying(null);
    if (!r.ok) { notifyError(why(r.reason)); return; }
    // Αν η αποδοχή των όρων δεν γραφτεί, η κάρτα των όρων τη ζητά ξανά.
    if (accept) await acceptFirmTerms(supabase);
    notify(accept ? (A ? A.joined : 'Μπήκες στο γραφείο.') : (A ? A.inviteDeclined : 'Η πρόσκληση απορρίφθηκε.'));
    await Promise.all([loadFirm(), load(year)]);
  };

  const acceptTerms = async () => {
    if (!termsTick) { notifyError(A ? A.termsNeeded : FIRM_TERMS_NEEDED); return; }
    setTermsBusy(true);
    const r = await acceptFirmTerms(supabase);
    setTermsBusy(false);
    if (!r.ok) { notifyError(why(r.reason)); return; }
    setTermsTick(false);
    await Promise.all([loadFirm(), load(year)]);
  };
  const gap = termsGap(firm);

  const assignPicked = async (on: boolean) => {
    if (!assignTo || picked.size === 0) return;
    const r = await assign(supabase, [...picked], assignTo, on);
    if (!r.ok) { notifyError(why(r.reason)); return; }
    const n = Number(r.data?.changed ?? 0);
    notify(A ? A.assigned(on, n) : on ? (n === 1 ? 'Ανατέθηκε 1 πελάτης.' : `Ανατέθηκαν ${n} πελάτες.`) : (n === 1 ? 'Αφαιρέθηκε 1 ανάθεση.' : `Αφαιρέθηκαν ${n} αναθέσεις.`));
    setPicked(new Set());
    await Promise.all([load(year), loadFirm()]);
  };

  // ΟΠΟΙΟΣ ΔΕΝ ΚΛΕΙΝΕΙ, ΠΡΩΤΟΣ. Η λίστα ερχόταν αλφαβητικά και ο λογιστής με
  // ογδόντα πελάτες κατέβαινε ολόκληρη για να βρει τους τρεις που τον
  // εμποδίζουν. Μέσα στην ίδια κατηγορία μένει το αλφαβητικό της βάσης, ώστε η
  // σειρά να μην αλλάζει από φόρτωση σε φόρτωση.
  const ordered = useMemo(() => (rows ?? []).map(c => {
    const gaps = gapsOf(c);
    return { c, gaps, ready: readinessOf(gaps) };
  }).sort((a, b) => (b.ready.blocking - a.ready.blocking) || (b.gaps.length - a.gaps.length)), [rows]);

  // ΤΟ ΦΙΛΤΡΟ ΔΕΝ ΚΑΝΕΙ ΔΙΑΚΡΙΣΗ ΣΕ ΤΟΝΟ ΚΑΙ ΣΕ ΚΕΦΑΛΑΙΟ. Ο λογιστής γράφει
  // «παπαδοπουλος» βιαστικά και το ζητούμενο είναι να τον βρει, όχι να τον
  // διορθώσει. Ψάχνει και στο ΑΦΜ, που είναι ο τρόπος που τον ξέρει το σύστημά του.
  const shown = useMemo(() => {
    const q = foldName(find);
    if (!q) return ordered;
    return ordered.filter(x => foldName(x.c.name).includes(q) || (x.c.afm || '').includes(q));
  }, [ordered, find]);

  const team = !!firm && firm.members.filter(m => m.status === 'active').length > 1;
  const manager = canManage(firm?.role);
  const actor = !firm || canAct(firm.role);
  const listed = useMemo(() => {
    if (!team) return shown;
    const keyed = shown.map(x => ({ ...x, ownerId: x.c.ownerId, assignees: x.c.assignees, blocking: x.ready.blocking > 0, complete: x.gaps.length === 0 }));
    return filterClients(keyed, levels, { scope, assignee, status });
  }, [team, shown, levels, scope, assignee, status]);
  // Η ΠΡΩΤΗ ΕΙΚΟΝΑ ΜΕ ΠΟΛΛΟΥΣ ΠΕΛΑΤΕΣ: ΟΙ ΕΚΚΡΕΜΟΤΗΤΕΣ (defaultStatusFilter).
  // Μία φορά, όταν φορτωθεί η λίστα· μετά το φίλτρο είναι του χρήστη. Ρύθμιση
  // στην απόδοση, όχι σε εφέ, όπως και τα υπόλοιπα της σελίδας.
  const [statusInit, setStatusInit] = useState(false);
  if (!statusInit && team && rows && shown.length > 0) {
    setStatusInit(true);
    setStatus(defaultStatusFilter(shown.length, shown.filter(x => x.ready.blocking > 0).length));
  }
  const activeMembers = firm?.members.filter(m => m.status === 'active' && m.userId) ?? [];
  // ΤΑ ΦΙΛΤΡΑ: ΟΛΑ ΣΤΗ ΣΕΙΡΑ Ή ΕΝΑ ΑΝΑ ΣΕΙΡΑ, ΠΟΤΕ ΔΥΟ ΚΑΙ ΕΝΑ ΜΟΝΟ ΤΟΥ.

  const missing = ordered.filter(x => x.gaps.length > 0).length;

  const bulk = useCallback((): BulkClient[] =>
    (rows ?? []).map(c => ({ ownerId: c.ownerId, name: c.name })), [rows]);

  const fetchMoney = useCallback(async () => {
    if (money || !rows?.length) return money;
    setBusy('money');
    const map = await loadStatements(supabase, bulk(), year);
    setCash({ year, map });
    setBusy(null);
    return map;
  }, [money, rows, supabase, bulk, year]);

  const toggleMoney = async () => {
    const next = !showMoney;
    setShowMoney(next);
    if (next) await fetchMoney();
  };

  // ΕΝΑ ΒΙΒΛΙΟ ΑΝΑ ΠΕΛΑΤΗ, ΟΛΑ ΣΕ ΕΝΑΝ ΦΑΚΕΛΟ. Ο λογιστής αρχειοθετεί ανά
  // πελάτη: ένα βιβλίο με ογδόντα φύλλα θα έπρεπε να το σπάσει μόνος του.
  const downloadEverything = async () => {
    setBusy('zip');
    const m = (await fetchMoney()) ?? money;
    setBusy('zip');
    const ready = Array.from(m?.values() ?? []);
    const n = await downloadAll(ready, year, new Date().toLocaleDateString('el-GR'));
    setBusy(null);
    // Σε μήνυμα της οθόνης: το `notice` φαίνεται μόνο μέσα στη φόρμα «Νέος πελάτης».
    (n === 0 ? notifyError : notify)(A ? A.books(n) : n === 0
      ? 'Κανένα βιβλίο δεν είναι διαθέσιμο για αυτή τη χρήση.'
      : n === 1 ? 'Κατέβηκε ένα βιβλίο.' : `Κατέβηκαν ${n} βιβλία.`);
  };

  // ── ΟΛΟΙ ΟΙ ΦΑΚΕΛΟΙ ΤΗΣ ΧΡΗΣΗΣ ───────────────────────────────────────────
  // Μόνο όσοι έχουν σταλεί: ο φάκελος είναι του πελάτη και δεν χτίζεται εδώ.
  // Με τη σειρά της λίστας (όποιος δεν κλείνει πρώτος), ώστε ο κατάλογος του zip
  // να διαβάζεται όπως η οθόνη.
  const packRefs = useMemo((): PackRef[] => ordered.flatMap(({ c, ready }) =>
    (c.e2?.packs ?? []).filter(p => p.filePath).map(p => ({
      ownerId: c.ownerId, name: c.name, afm: p.ownerAfm, path: p.filePath as string, sizeBytes: p.sizeBytes,
      readiness: ready.label, aade: aadeStateLabel(aadeStateOf(c.e2)), missingCount: p.missingCount, sharedAt: p.sharedAt,
    }))), [ordered]);

  const downloadAllPacks = async () => {
    if (!packRefs.length) return;
    setBusy('packs');
    setPackProgress('');
    const r = await downloadPacks(packRefs, year, path => fileBytes(supabase, path), (d, t) => setPackProgress(`${d}/${t}`));
    setBusy(null);
    setPackProgress('');
    const how = r.mode === 'one' ? 'σε ένα zip' : 'ένας ένας, γιατί μαζί ξεπερνούν το όριο του ενός αρχείου';
    const lost = r.failed.length ? ` Δεν κατέβηκαν: ${r.failed.join(', ')}.` : '';
    (r.done === 0 ? notifyError : notify)(A ? A.packsDone(r.done, r.mode === 'one' ? 'one' : 'each', r.failed) : r.done === 0
      ? `Κανένας φάκελος δεν κατέβηκε.${lost}`
      : `${r.done === 1 ? 'Κατέβηκε 1 φάκελος' : `Κατέβηκαν ${r.done} φάκελοι`} ${how}.${lost}`);
  };

  const wrap = portalWrap;
  // Η ΕΤΙΚΕΤΑ ΕΝΟΤΗΤΑΣ ΤΗΣ ΕΦΑΡΜΟΓΗΣ (TT.label), όχι δική της: ήταν 11 με κανονικό
  // βάρος και άλλο διάστιχο από κάθε «ΝΕΟΣ ΠΕΛΑΤΗΣ» του πίνακα.
  const label: React.CSSProperties = { ...TT.label, color: 'var(--text-tertiary)', margin: 0 };

  // Το δεύτερο βήμα πριν από οτιδήποτε του γραφείου: η βάση δεν απαντά χωρίς αυτό.
  if (secondStep) return <SecondStep onDone={() => { setSecondStep(null); void loadFirm(); }} />;

  // Το γραφείο, τα μέλη και το ιστορικό: ίδια διαδρομή, άλλη όψη (FirmView.tsx).
  // Μόνο αφού η βάση πει ότι δεν λείπει δεύτερο βήμα.
  if (view === 'firm') return secondStep === false || email === null ? <FirmView /> : <main style={{ ...wrap, padding: '64px 24px' }} />;

  if (email === undefined) return <main style={{ ...wrap, padding: '64px 24px' }} />;

  // Η ΦΟΡΜΑ «ΝΕΟΣ ΠΕΛΑΤΗΣ» ΑΝΑΒΟΣΒΗΝΕ ΠΡΙΝ ΑΠΟ ΤΟ ΔΕΥΤΕΡΟ ΒΗΜΑ. Ωσπου να πει η βάση αν
  // λείπει, δείχνεται μόνο ότι φορτώνει.
  if (email !== null && secondStep === null) return (
    <div className="po-floor" style={{ background: 'var(--bg-base)', minHeight: '100vh' }}>
      <PortalBar />
      <main style={wrap} aria-busy="true"><Skeleton rows={3} h={54} /></main>
    </div>
  );

  if (email === null) {
    return (
      <div className="po-floor" style={{ background: 'var(--bg-base)', minHeight: '100vh' }}>
        <PortalBar />
        {/* ΤΟ ΙΔΙΟ ΠΕΡΙΓΡΑΜΜΑ ΜΕ ΤΗ ΣΥΝΔΕΔΕΜΕΝΗ ΟΘΟΝΗ. Ο τίτλος ήταν γραμμένος με
            το χέρι, με άλλο μέγεθος και χωρίς την υπερκείμενη γραμμή: ο ίδιος
            άνθρωπος, δύο δευτερόλεπτα απόσταση, δύο σχέδια. */}
        <main style={wrap}>
          <PortalTitle
            over={A ? A.noAccount : 'Χωρίς λογαριασμό'}
            title={A ? A.signInTitle : 'Όλοι οι πελάτες σε μία λίστα'}
            meta={A ? A.signInMeta : 'Κάθε ιδιοκτήτης που έδωσε πρόσβαση και τι λείπει από τον καθένα.'}
          />
          {/* ΚΑΙ ΕΓΓΡΑΦΗ, ΟΧΙ ΜΟΝΟ ΣΥΝΔΕΣΗ: ο λογιστής που φτάνει εδώ από την
              πύλη ενός πελάτη συνήθως δεν έχει ακόμη λογαριασμό. */}
          <div className="act-row" style={{ display: 'flex', gap: T.sp.sm, flexWrap: 'wrap' }}>
            <Btn variant="primary" href="/login?next=/accountant/workspace">{A ? A.signIn : 'Σύνδεση'}</Btn>
            <Btn variant="secondary" href={FIRM_SIGNUP_PATH}>{A ? A.signUp : 'Λογαριασμός γραφείου'}</Btn>
          </div>
        </main>
      </div>
    );
  }

  // Ενα σημείο για το πεδίο και το κουμπί της προσθήκης: η κάρτα της κενής
  // λίστας και το φύλλο του «⋯» αποδίδουν το ίδιο.
  const addForm = (
    <>
        {/* ΤΟ ΠΕΔΙΟ ΚΑΙ ΤΟ ΚΟΥΜΠΙ ΕΙΝΑΙ ΤΑ ΚΟΙΝΑ ΤΗΣ ΕΦΑΡΜΟΓΗΣ. Ηταν ζωγραφισμένα
            εδώ, με δικό τους ύψος, δικό τους περίγραμμα και δική τους
            απενεργοποίηση: η μία οθόνη που βλέπει ο λογιστής πρώτη έμοιαζε με
            άλλο προϊόν από τις υπόλοιπες. */}
        <div style={{ display: 'flex', gap: T.sp.sm, marginTop: T.sp.sm, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: '1 1 340px' }}>
            <TextInput
              ariaLabel={A ? A.linkAria : 'Ο σύνδεσμος που έστειλε ο ιδιοκτήτης'}
              value={token}
              onChange={v => { setToken(v); setNotice(''); }}
              onKeyDown={e => { if (e.key === 'Enter') void addClient(); }}
              placeholder={A ? A.linkPlaceholder : 'Ο σύνδεσμος του ιδιοκτήτη'}
            />
          </div>
          {/* Στο τηλέφωνο, όταν πέφτει κάτω από το πεδίο, πιάνει όλο το πλάτος του. */}
          <style>{`@media (max-width:560px){.np-add{flex:1 1 100%;display:grid}}`}</style>
          <div className="np-add">
            <Btn variant="primary" size="lg" onClick={() => void addClient()} disabled={adding || !token.trim()}>
              {adding ? (A ? A.adding : 'Προσθήκη…') : (A ? A.add : 'Προσθήκη')}
            </Btn>
          </div>
        </div>
        {notice && (
          <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-secondary)', margin: '10px 0 0', fontFamily: T.font.sans }}>{notice}</p>
        )}
    </>
  );

  return (
    <div className="po-floor" style={{ background: 'var(--bg-base)', minHeight: '100vh', paddingBottom: 72 }}>
      <PortalBar year={year} onYear={setYear} firmOnly={firm?.firmOnly} firmLink={firm ? (A ? A.firmLink(team) : team ? 'Το γραφείο' : 'Το γραφείο') : undefined} firmName={firm?.name} />
      <main style={wrap}>
        {/* Η ΣΥΝΟΨΗ ΛΕΕΙ ΤΙ ΑΞΙΖΕΙ ΝΑ ΚΟΙΤΑΞΕΙΣ ΠΡΩΤΑ. Ο τίτλος έλεγε μόνο πόσοι
            είναι: με ογδόντα πελάτες, ο αριθμός «80» δεν οδηγεί σε καμία κίνηση,
            ενώ το «3 δεν κλείνουν» οδηγεί κατευθείαν στις τρεις πρώτες κάρτες. */}
        {/* ΚΑΘΕ ΑΡΙΘΜΟΣ ΜΙΑ ΦΟΡΑ (αξιολόγηση σχεδίασης 3). Το πλήθος ήταν
            eyebrow πάνω από τον τίτλο και η χρήση γραμμή κάτω από αυτόν, ενώ
            τη λέει ήδη ο επιλογέας της μπάρας. Μένει μία γραμμή: πόσοι, πόσοι
            περιμένουν, πόσοι είναι έτοιμοι. Ο κανόνας της πρόσβασης, που
            καθόταν ενότητα στο τέλος της σελίδας, πάει στο ⓘ του τίτλου. */}
        <PortalTitle
          title={A ? A.title : 'Πελάτες'}
          info={<InfoHint label={A ? A.whoAria : 'Ποιοι είναι στη λίστα'}>{A ? A.whoYouSee : WHO_YOU_SEE}</InfoHint>}
          meta={
            /* ΜΙΑ ΓΡΑΜΜΗ ΣΕ ΔΙΚΟ ΤΗΣ ΜΠΛΟΚ. Σε μία γραμμή δίπλα στα κουμπιά
               το meta έσπαγε όπου τύχαινε και το «·» έμενε μόνο του στο
               τέλος της σειράς. */
            <>
              {ordered.length > 0 && (
                <span style={{ display: 'block' }}>
                  {(A ? A.counts : clientCounts)(ordered.length, missing).join(' · ')}
                </span>
              )}
            </>
          }
          right={ordered.length > 0 && actor ? (
            <>
              {/* ΜΙΑ ΚΥΡΙΑ ΕΝΕΡΓΕΙΑ, ΟΧΙ ΤΕΣΣΕΡΙΣ ΙΣΟΒΑΡΕΙΣ (Μ18, 23/11/2026). Ηταν
                  «Το γραφείο», «Δείξε ποσά», «Κατέβασε τα βιβλία» και «Ο φάκελος»
                  στο ίδιο σχήμα. Το γραφείο πήγε στο μενού του λογαριασμού (το «D»).

                  ΚΑΙ Ο ΔΙΑΚΟΠΤΗΣ ΚΑΙ ΤΑ ΠΑΚΕΤΑ ΣΤΟ «⋯» (αξιολόγηση σχεδίασης 3).
                  Διακόπτης, δευτερεύον και κύριο στην ίδια σειρά ήταν τρία σχήματα
                  για τρία πράγματα που ο λογιστής κάνει σπάνια. Στο «⋯» μπαίνει και
                  η προσθήκη πελάτη, που καθόταν μόνιμα πάνω από τη λίστα. Στην
                  κεφαλίδα μένει η λήψη των βιβλίων, η κύρια κίνηση. */}
              <ActionMenu iconOnly label={A ? A.more : 'Περισσότερα'} items={[
                { key: 'add', label: A ? A.newClient : 'Νέος πελάτης', description: A ? A.newClientHint : 'Με τον σύνδεσμο που έστειλε ο ιδιοκτήτης.', onClick: () => { setNotice(''); setAddOpen(true); } },
                { key: 'money', label: A ? (showMoney ? A.hideMoney : A.showMoney) : showMoney ? 'Απόκρυψη ποσών' : 'Εμφάνιση ποσών', busy: busy === 'money', busyLabel: A ? A.loading : 'Φόρτωση…', onClick: () => { void toggleMoney(); } },
                // ΟΙ ΦΑΚΕΛΟΙ ΚΑΙ ΟΧΙ ΤΑ ΒΙΒΛΙΑ. Τα βιβλία δίνουν τις καταστάσεις
                // εσόδων και δαπανών· αυτό δίνει ό,τι έστειλε κάθε πελάτης: Ε2,
                // έλεγχο, παραστατικά και κωδικούς.
                ...(packRefs.length > 0 ? [{
                  key: 'packs',
                  label: A ? A.packs(packRefs.length) : packRefs.length === 1 ? 'Το πακέτο' : `Τα ${packRefs.length} πακέτα`,
                  description: bundleMode(packRefs) === 'one' ? undefined : A ? A.packsHeavy : 'Πολλοί ή βαριοί φάκελοι: κατεβαίνουν ένας ένας',
                  busy: busy === 'packs', busyLabel: A ? A.packsBusy(packProgress) : `Κατεβαίνουν${packProgress ? ` ${packProgress}` : '…'}`,
                  disabled: busy !== null,
                  onClick: () => { void downloadAllPacks(); },
                }] : []),
              ]} />
              <Btn variant="primary" onClick={() => void downloadEverything()} disabled={busy !== null} title={A ? A.greekFiles : undefined}>
                {busy === 'zip' ? (A ? A.preparing : 'Ετοιμάζεται…') : (A ? A.downloadBooks : 'Λήψη βιβλίων')}
              </Btn>
            </>
          ) : undefined} />

      {/* ΜΙΑ ΣΤΗΛΗ, ΕΝΑ ΚΕΝΟ. Κάθε κάρτα είχε δικό της `marginTop` (20, 16, 12, 10)
          και πάνω του το κάτω περιθώριο της `Card`: τα κενά ανάμεσα στα μπλοκ
          έβγαιναν 26, 32 ή 36 ανάλογα με το ποιο τύχαινε να είναι πρώτο. */}
      {/* ΜΙΑ ΣΤΗΛΗ ΠΟΥ ΔΕΝ ΦΑΡΔΑΙΝΕΙ (σάρωση 11/12/2026): χωρίς `minmax(0, 1fr)` το
          ελάχιστο πλάτος του επιλογέα μορφής άπλωνε τη στήλη στα 318 και στα 320
          κάθε κάρτα ξεχείλιζε 14 εικ. δεξιά. */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: T.sp.lg }}>
      {/* Η ΠΡΟΣΘΗΚΗ ΚΑΘΕΤΑΙ ΠΑΝΩ, ΓΙΑΤΙ ΕΙΝΑΙ Η ΠΡΩΤΗ ΚΙΝΗΣΗ ΠΟΥ ΚΑΝΕΙΣ ΕΔΩ.
          Όταν η λίστα γεμίσει, παύει να είναι η πρώτη — αλλά ούτε ενοχλεί, γιατί
          είναι μία γραμμή. */}
      {/* ΟΣΑ ΔΕΝ ΠΑΤΙΟΥΝΤΑΙ, ΔΕΝ ΤΥΠΩΝΟΝΤΑΙ. Ο λογιστής τυπώνει τη λίστα για να
          την πάρει μαζί του: η προσθήκη πελάτη, η αναζήτηση και τα κουμπιά είναι
          χειριστήρια, όχι πληροφορία. */}
      {invites.map(i => (
        <Card key={i.id} gap={false} className="po-noprint">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: T.sp.md, flexWrap: 'wrap' }}>
            <p style={{ fontSize: 'var(--fs-md)', margin: 0, color: 'var(--text-primary)', fontFamily: T.font.sans, lineHeight: 1.5 }}>
              <Dots><strong>{i.firmName}</strong>{A ? A.invitedTail(i.role) : ` · πρόσκληση στο γραφείο. Ρόλος: ${ROLE_LABEL[i.role]}.`}</Dots>
            </p>
            <div className="act-row" style={{ display: 'flex', gap: T.sp.sm }}>
              <Btn variant="secondary" onClick={() => void reply(i.id, false)} disabled={replying !== null}>{A ? A.decline : 'Απόρριψη'}</Btn>
              <Btn variant="primary" onClick={() => void reply(i.id, true)} disabled={!inviteTerms[i.id] || replying !== null}>{A ? A.accept : 'Αποδοχή'}</Btn>
            </div>
          </div>
          <div style={{ marginTop: T.sp.md }}>
            <FirmTermsCheck id={`firm-terms-${i.id}`} checked={!!inviteTerms[i.id]} onChange={on => setInviteTerms(t => ({ ...t, [i.id]: on }))} />
          </div>
        </Card>
      ))}

      {/* ΧΩΡΙΣ ΑΠΟΔΟΧΗ ΤΩΝ ΟΡΩΝ, ΚΑΝΕΝΑΣ ΠΕΛΑΤΗΣ. Η βάση τους κρύβει· εδώ λέμε
          γιατί και τι κάνεις. Το μέλος δέχεται για τον εαυτό του, ο Υπεύθυνος
          και για το γραφείο. */}
      {gap && (
        <Card gap={false} className="po-noprint">
          <p style={label}>{A ? A.termsLabel : 'Όροι επεξεργασίας'}</p>
          <p style={{ fontSize: 'var(--fs-md)', margin: `${T.sp.sm}px 0 ${T.sp.md}px`, color: 'var(--text-primary)', fontFamily: T.font.sans, lineHeight: 1.5 }}>
            {A ? (gap === 'mine' ? A.termsMine : canManage(firm?.role) ? A.termsFirm : A.termsManager) : gap === 'mine'
              ? 'Οι πελάτες του γραφείου εμφανίζονται μετά την αποδοχή των όρων επεξεργασίας για λογαριασμό τους.'
              : canManage(firm?.role)
                ? 'Οι πελάτες του γραφείου εμφανίζονται μετά την αποδοχή των όρων επεξεργασίας για λογαριασμό του γραφείου.'
                : 'Οι πελάτες του γραφείου εμφανίζονται αφού ο Υπεύθυνος του γραφείου αποδεχτεί τους όρους επεξεργασίας.'}
          </p>
          {(gap === 'mine' || canManage(firm?.role)) && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: T.sp.md, flexWrap: 'wrap' }}>
              <FirmTermsCheck id="firm-terms-renew" checked={termsTick} onChange={setTermsTick} />
              <Btn variant="primary" onClick={() => void acceptTerms()} disabled={!termsTick || termsBusy}>{A ? A.accept : 'Αποδοχή'}</Btn>
            </div>
          )}
        </Card>
      )}

      {actor && <>
      {/* ΣΠΑΝΙΑ ΚΙΝΗΣΗ, ΟΧΙ ΜΟΝΙΜΗ ΚΑΡΤΑ (αξιολόγηση σχεδίασης 3). Με λίστα
          πελατών η φόρμα καθόταν πάνω από τα φίλτρα, με απενεργοποιημένο κουμπί,
          σε κάθε επίσκεψη. Τώρα ανοίγει από το «⋯» σε φύλλο. Χωρίς πελάτες μένει
          εδώ, γιατί τότε είναι η πρώτη κίνηση. */}
      {ordered.length === 0 && (
      <Card gap={false} className="po-noprint">
        <p style={label}>{A ? A.newClient : 'Νέος πελάτης'}</p>
        {addForm}
      </Card>
      )}
      <Modal open={addOpen && ordered.length > 0} onClose={() => setAddOpen(false)} title={A ? A.newClient : 'Νέος πελάτης'} size="sm">
        {addForm}
      </Modal>

      {/* ΔΩΡΕΑΝ ΓΙΑ ΤΟ ΓΡΑΦΕΙΟ (απόφαση ιδιοκτήτη 21/12/2026). Η πρόσκληση με
          email ανοίγει στο λογιστικό γραφείο με αποδεκτούς όρους και έγκυρο
          ΑΦΜ, χωρίς πακέτο (20261221170000), οπότε η κάρτα φαίνεται και στον
          λογαριασμό γραφείου. Τη δεύτερη άρνηση, αν λείπει κάτι, τη λέει η
          ίδια η κάρτα με τα λόγια της βάσης. Η ανταμοιβή μόνο σε μέλος γραφείου. */}
      {/* ΠΡΩΤΑ ΟΙ ΠΕΛΑΤΕΣ (29/12/2026). Ο σύνδεσμος, το QR, η πρόσκληση με email, το
          myDATA και η μορφή αρχείων έπιαναν δύο οθόνες τηλεφώνου πάνω από τον πρώτο
          πελάτη, σε κάθε επίσκεψη. Με πελάτες γίνονται τρεις γραμμές που ανοίγουν·
          χωρίς πελάτες μένουν ανοιχτά, γιατί τότε είναι η πρώτη κίνηση. Κλειστά
          μένουν στημένα: το myDATA κρατά το κλειδί μόνο όσο ζει η κάρτα του. */}
      <ToolRow folded={rows === null || ordered.length > 0} title={A ? A.inviteClients : 'Πρόσκληση πελατών'}>
        {firm && <FirmReward db={supabase} label={label} />}
        {/* Ο ΣΥΝΔΕΣΜΟΣ ΠΡΙΝ ΑΠΟ ΤΟ EMAIL (23/12/2026): ένας σύνδεσμος και ένα QR για
            Viber, WhatsApp και email, χωρίς τη διεύθυνση κάθε πελάτη. Η πρόσκληση
            με email μένει από κάτω, για όσους η διεύθυνση είναι ήδη γνωστή. */}
        {me && <ClientLink db={supabase} userId={me.id} firmName={firm?.name ?? null} firmTerms={!!firm && termsGap(firm) === null} label={label} />}
        <BulkInvite db={supabase} label={label} />
      </ToolRow>
      {MydataCard && me && (
        <ToolRow folded={rows === null || ordered.length > 0} title={A ? 'myDATA' : 'Σύνδεση myDATA'}>
          <MydataCard db={supabase} userId={me.id} onSecondStep={() => setSecondStep(true)} />
        </ToolRow>
      )}
      {me && (
        <ToolRow folded={rows === null || ordered.length > 0} title={A ? A.clientFiles : 'Αρχεία πελατών'}>
          <ExportFormatCard db={supabase} userId={me.id} />
        </ToolRow>
      )}
      </>}

      {/* ΤΑ ΦΙΛΤΡΑ ΤΟΥ ΓΡΑΦΕΙΟΥ, ΜΙΑ ΣΕΙΡΑ CHIPS (design-audit-3 §Πύλη 2· «πιο
          απλό», 29/11/2026). Ηταν τρία dropdown σε όλο το πλάτος με γράμματα 16,
          που έγραφαν την προεπιλογή («Όλοι οι πελάτες», «Κάθε κατάσταση») σαν να
          ήταν επιλογή. Τώρα ό,τι δεν είναι πατημένο δεν λέγεται: «Δικοί μου»,
          «Με εκκρεμότητες», «Έτοιμοι». Ο υπεύθυνος, που έχει όσες τιμές και τα
          μέλη, μένει επιλογέας στην ίδια σειρά. Μόνο με δεύτερο μέλος. */}
      {team && (rows?.length ?? 0) > 0 && (
        <div className="po-noprint" role="group" aria-label={A ? A.filtersAria : 'Φίλτρα πελατών'} style={{ display: 'flex', alignItems: 'center', gap: T.sp.sm, flexWrap: 'wrap', marginBottom: T.sp.md }}>
          <ChipToggle size="lg" on={scope === 'mine'} onClick={() => { setScope(scope === 'mine' ? 'all' : 'mine'); setPicked(new Set()); }}>{A ? A.mine : 'Δικοί μου'}</ChipToggle>
          <ChipToggle size="lg" on={status === 'blocked'} onClick={() => { setStatus(status === 'blocked' ? 'all' : 'blocked'); setPicked(new Set()); }}>{A ? A.blocked : 'Με εκκρεμότητες'}</ChipToggle>
          <ChipToggle size="lg" on={status === 'ready'} onClick={() => { setStatus(status === 'ready' ? 'all' : 'ready'); setPicked(new Set()); }}>{A ? A.ready : 'Έτοιμοι'}</ChipToggle>
          {manager && (
            <div style={{ minWidth: 0, flex: '0 1 220px' }}>
            <CustomSelect ariaLabel={A ? A.assignee : 'Υπεύθυνος'} value={assignee || 'any'} onChange={v => { setAssignee(v === 'any' ? '' : v); setPicked(new Set()); }}
              options={[{ value: 'any', label: A ? A.anyAssignee : 'Κάθε υπεύθυνος' },
                ...activeMembers.map(m => ({ value: m.userId as string, label: memberName(m.userId as string, m.email) })),
                { value: '-', label: A ? A.noAssignee : 'Χωρίς υπεύθυνο' }]} />
            </div>
          )}
        </div>
      )}

      {/* Η ΜΑΖΙΚΗ ΑΝΑΘΕΣΗ. Εμφανίζεται μόλις επιλεγεί πελάτης, στη θέση της, όχι
          σε δεύτερη οθόνη. */}
      {team && manager && picked.size > 0 && (
        <Card gap={false} className="po-noprint bulk-sticky">
          {/* ΚΟΛΛΑΕΙ ΣΤΗΝ ΚΟΡΥΦΗ ΤΗΣ ΟΘΟΝΗΣ (17/11/2026). Η μπάρα καθόταν πάνω από
              τη λίστα και μόλις ο λογιστής κατέβαινε να διαλέξει τον έβδομο πελάτη
              χανόταν: για να πατήσει «Ανάθεση» ανέβαινε ξανά. Τώρα μένει ορατή
              όσο κυλά η λίστα. */}
          {/* ΜΙΑ ΟΜΑΔΑ ΚΙΝΗΣΕΩΝ, ΟΧΙ ΤΡΙΑ ΣΧΗΜΑΤΑ. Ηταν «Ανάθεση» με περίγραμμα,
              «Αφαίρεση ανάθεσης» σβηστό κείμενο και «Ακύρωση επιλογής» έντονο
              κείμενο. Τώρα: κύριο (ανοίγει μόλις διαλεχτεί μέλος), δευτερεύον,
              ήσυχο στο τέλος, ίδιο ύψος με τον επιλογέα. Στο τηλέφωνο πλήθος και
              επιλογέας σε μία σειρά, οι κινήσεις από κάτω σε όλο το πλάτος. */}
          <style>{`.bulk-sticky{position:sticky;top:${T.sp.sm}px;z-index:2}
.bulk-bar{display:flex;flex-wrap:wrap;align-items:center;gap:${T.sp.xs}px ${T.sp.lg}px}
.bulk-pick{display:flex;align-items:center;gap:${T.sp.md}px;flex:1 1 320px;min-width:0}
.bulk-acts{display:flex;align-items:center;gap:${T.sp.sm}px;margin-left:auto}
@media (max-width:560px){.bulk-acts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;margin-left:0;--btn-pad:9px 6px}.bulk-acts>:first-child{grid-column:1/-1}}`}</style>
          <div className="bulk-bar">
            <div className="bulk-pick">
              <span style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.sans, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                {A ? A.picked(picked.size) : picked.size === 1 ? '1\u00a0επιλεγμένος' : `${picked.size}\u00a0επιλεγμένοι`}
              </span>
              <div style={{ flex: '1 1 auto', minWidth: 0, maxWidth: 320 }}>
                {/* ΤΟ ΟΝΟΜΑ ΠΡΩΤΟ, Ο ΡΟΛΟΣ ΑΠΟ ΚΑΤΩ. Το «email · ρόλος» σε μία γραμμή
                    ήταν πλατύτερο από τη λίστα και κοβόταν. */}
                <CustomSelect ariaLabel={A ? A.assignTo : 'Ανάθεση σε'} value={assignTo} onChange={setAssignTo} placeholder={A ? A.assignToPh : 'Ανάθεση σε…'}
                  options={activeMembers.map(m => {
                    const name = memberName(m.userId as string, m.email);
                    return { value: m.userId as string, label: name, description: name === m.email ? roleOf(m.role) : `${roleOf(m.role)} · ${m.email}` };
                  })} />
              </div>
            </div>
            <div className="bulk-acts">
              <Btn size="lg" variant="primary" onClick={() => void assignPicked(true)} disabled={!assignTo}>{A ? A.assign : 'Ανάθεση'}</Btn>
              <Btn size="lg" variant="secondary" onClick={() => void assignPicked(false)} disabled={!assignTo}>{A ? A.unassign : 'Αφαίρεση ανάθεσης'}</Btn>
              <Btn size="lg" variant="ghost" onClick={() => setPicked(new Set())}>{A ? A.clearPick : 'Ακύρωση επιλογής'}</Btn>
            </div>
          </div>
        </Card>
      )}

      {/* Η ΑΝΑΖΗΤΗΣΗ ΕΜΦΑΝΙΖΕΤΑΙ ΟΤΑΝ ΑΡΧΙΖΕΙ ΝΑ ΕΧΕΙ ΝΟΗΜΑ. Πάνω από ένα
          κατέβασμα οθόνης, το μάτι δεν σαρώνει πια: ψάχνει. Κάτω από αυτό,
          ένα πεδίο αναζήτησης πάνω από τρεις κάρτες είναι θόρυβος. */}
      {(rows?.length ?? 0) >= SEARCH_FROM && (
        <div className="po-noprint">
          <TextInput
            ariaLabel={A ? A.searchAria : 'Αναζήτηση πελάτη'}
            value={find}
            onChange={setFind}
            placeholder={A ? A.searchPh : 'Όνομα ή ΑΦΜ'}
          />
          {find.trim() && (
            <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', margin: '8px 0 0', fontFamily: T.font.sans }}>
              {A ? A.found(shown.length) : shown.length === 0 ? 'Κανένας πελάτης με αυτό το όνομα ή ΑΦΜ.'
                : shown.length === 1 ? '1 πελάτης' : `${shown.length} πελάτες`}
            </p>
          )}
        </div>
      )}

      {readFailed ? (
        /* Η ΛΙΣΤΑ ΔΕΝ ΔΙΑΒΑΣΤΗΚΕ, ΔΕΝ ΑΔΕΙΑΣΕ. Η οθόνη έλεγε «Κανένας πελάτης»
           και έστελνε τον λογιστή να ζητήσει σύνδεσμο από ιδιοκτήτες που τον
           έχουν ήδη εξουσιοδοτήσει. */
        <Card gap={false}>
          <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text-secondary)', margin: `0 0 ${T.sp.md}px`, lineHeight: 1.7, fontFamily: T.font.sans }}>
            {A ? A.readFailed : 'Η λίστα των πελατών δεν φόρτωσε. Δεν σημαίνει ότι είναι άδεια· απλώς δεν ήρθε απάντηση.'}
          </p>
          <Btn onClick={() => void load(year)}>{A ? A.retry : 'Νέα προσπάθεια'}</Btn>
        </Card>
      ) : rows === null ? (
        /* ΤΟ ΛΕΥΚΟ ΔΕΝ ΕΙΝΑΙ ΚΑΤΑΣΤΑΣΗ. Οσο τα δεδομένα έρχονταν, η οθόνη δεν
           έδειχνε τίποτα: ο λογιστής δεν ήξερε αν φορτώνει ή αν δεν έχει
           πελάτες. Τρεις σκιές λένε «έρχονται» χωρίς να υποσχεθούν πόσοι. */
        <div style={{ display: 'grid', gap: T.sp.md }} aria-busy="true">
          {[0, 1, 2].map(i => (
            <Card key={i} gap={false}><Skeleton h={54} /></Card>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState page icon={<Users size={20} />} title={A ? A.emptyTitle : 'Κανένας πελάτης στη λίστα'}
          hint={firm && !manager ? (A ? A.notAssigned : NOT_ASSIGNED) : A ? A.emptyHint : 'Ο ιδιοκτήτης στέλνει τον σύνδεσμο που βγάζει από τη Λογιστική του, στον φάκελο για τον λογιστή. Επικολλάται στο «Νέος πελάτης».'} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: T.sp.md }}>
          {listed.length === 0 && (
            <EmptyState page icon={<Filter size={20} />} title={A ? A.filterEmptyTitle : 'Κανένας πελάτης με αυτά τα φίλτρα'} hint={A ? A.filterEmptyHint : 'Με άλλον υπεύθυνο ή άλλη κατάσταση φαίνονται περισσότεροι.'} />
          )}
          {listed.map(({ c, gaps, ready }) => {
            // Ο ΣΥΝΕΡΓΑΤΗΣ ΔΙΑΒΑΖΕΙ: χωρίς αιτήματα, ανεβάσματα και εξαγωγές.
            const act = actor && c.canAct !== false;
            const kinds = entryKinds(levels.get(c.ownerId)?.myLevel);
            return (
              <Card key={c.ownerId} gap={false}>
                {/* ΤΟ ΟΝΟΜΑ ΚΑΙ ΤΑ ΚΟΥΜΠΙΑ ΣΤΗΝ ΙΔΙΑ ΝΟΗΤΗ ΓΡΑΜΜΗ. Με `baseline` η κατάσταση
                    στοιχιζόταν στη βασική γραμμή του ονόματος και τα κουμπιά 36
                    κρέμονταν από κάτω της· τώρα η πρώτη γραμμή έχει το ύψος του
                    κουμπιού (T.h.md) και όλα κάθονται στο κέντρο της. */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: `${T.sp.xs}px ${T.sp.lg}px`, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: T.sp.md, alignItems: 'flex-start', minWidth: 0, flex: '1 1 260px' }}>
                  {team && manager && (
                    /* Ο ΣΤΟΧΟΣ ΕΙΝΑΙ 44, ΤΟ ΚΟΥΤΙ 18. Η ετικέτα γύρω του δίνει το
                       δάπεδο αφής χωρίς να σπρώχνει το όνομα. */
                    <label className="po-noprint" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: T.h.lg, height: T.h.lg, margin: `calc((${T.h.md} - ${T.h.lg}) / 2) calc((18px - ${T.h.lg}) / 2)`, flexShrink: 0, cursor: 'pointer' }}>
                      <input type="checkbox" aria-label={A ? A.pick(c.name) : `Επιλογή: ${c.name}`}
                        checked={picked.has(c.ownerId)}
                        onChange={e => setPicked(s => { const n = new Set(s); if (e.target.checked) n.add(c.ownerId); else n.delete(c.ownerId); return n; })}
                        style={{ width: 18, height: 18, margin: 0, accentColor: 'var(--accent)' }} />
                    </label>
                  )}
                  <div style={{ minWidth: 0 }}>
                    {/* ΤΟ ΟΝΟΜΑ ΑΝΟΙΓΕΙ ΤΟΝ ΠΕΛΑΤΗ. Η λίστα έλεγε ποιος δεν
                        κλείνει και δεν είχε κανέναν δρόμο προς τα ποσά του: ο
                        λογιστής γύριζε στο μήνυμα με τον σύνδεσμο. Δηλαδή στους
                        ογδόντα σελιδοδείκτες που αυτή η οθόνη ήρθε να καταργήσει. */}
                    {/* Η ΚΑΤΑΣΤΑΣΗ ΔΙΠΛΑ ΣΤΟ ΟΝΟΜΑ, ΩΣ ΕΤΙΚΕΤΑ. Ηταν σκέτο κείμενο αριστερά
                        από το «Καταχώρηση» και, όταν το κουμπί έλειπε, έμενε να
                        αιωρείται. Η λέξη μένει (όχι μόνο χρώμα)· ο τόνος βοηθά τη σάρωση. */}
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: T.sp.sm, minHeight: T.h.md }}>
                    <h2 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, margin: 0, lineHeight: 1.4, color: 'var(--text-primary)', fontFamily: T.font.sans }}>
                      {/* Η ΔΙΕΥΘΥΝΣΗ ΕΙΝΑΙ ΤΟΥ ΠΕΛΑΤΗ, ΟΧΙ ΤΟΥ ΣΥΝΔΕΣΜΟΥ ΤΟΥ. Ανοίγει
                          μόνο σε όποιον η βάση κρίνει ότι τον βλέπει ακόμη
                          (`firm_client_data`)· αντιγραμμένη αλλού δεν ανοίγει τίποτα. */}
                      <a href={`/accountant/${c.ownerId}?year=${year}`} className="po-tap-inline" style={{ color: 'inherit', textDecoration: 'none', borderBottom: '1px solid var(--border-default)' }}>
                        {c.name}
                      </a>
                    </h2>
                    <Chip tone={ready.blocking > 0 ? 'warning' : gaps.length === 0 ? 'positive' : 'neutral'}>{A ? A.readiness(gaps.length, ready.blocking) : ready.label}</Chip>
                    </div>
                    <p style={metaLine}>
                      {A ? A.properties(c.properties) : c.properties === 1 ? '1\u00a0ακίνητο' : `${c.properties}\u00a0ακίνητα`}
                      {c.afm ? (A ? A.afm(c.afm) : ` · ΑΦΜ ${c.afm}`) : ''}
                    </p>
                    {afmChanged.has(c.ownerId) && (
                      <p style={{ ...metaLine, color: 'var(--warning-on-container)', fontWeight: 600 }}>
                        {A ? A.afmChanged(afmChanged.get(c.ownerId) ?? '') : afmChangedLine(afmChanged.get(c.ownerId) ?? '')}
                      </p>
                    )}
                    {/* ΠΟΤΕ ΚΙΝΗΘΗΚΕ ΤΕΛΕΥΤΑΙΑ ΦΟΡΑ. Δύο πελάτες με τα ίδια κενά
                        είναι εντελώς διαφορετική δουλειά όταν ο ένας καταχώρησε
                        χθες και ο άλλος τον Μάρτιο. */}
                    {/* ΜΙΑ ΓΡΑΜΜΗ META («πιο απλό», 29/11/2026): πότε κινήθηκε και ποιος
                        τον έχει. Το email ενός υπευθύνου σπάει όπου χρειάζεται
                        (`anywhere`), αντί να πέφτει μόνο του σε δεύτερη σειρά. */}
                    <p style={{ ...metaLine, overflowWrap: 'anywhere' }}>
                      <Dots>{lastMove(c.lastActivity, undefined, A?.move)}
                      {team && ` · ${(c.assignees ?? []).length === 0 ? (A ? A.unassigned : 'χωρίς υπεύθυνο') : (c.assignees ?? []).map(a => memberName(a.userId, a.name)).join(', ')}`}</Dots>
                    </p>
                    {/* ΤΟ ΜΗΔΕΝ ΔΕΝ ΓΡΑΦΕΤΑΙ ΩΣ ΠΟΣΟ. Πελάτης χωρίς καμία
                        καταχώρηση δεν έχει έσοδα «0,00€»: δεν έχει μέτρηση. Και
                        όποιος δεν απάντησε λείπει, δεν μηδενίζεται. Η ετικέτα
                        πριν από το ποσό και με απαλό χρώμα: ο αριθμός διαβάζεται
                        πρώτος, η λέξη τον εξηγεί. */}
                    {showMoney && money && (
                      <p style={{ ...metaLine, marginTop: T.sp.xs, fontSize: 'var(--fs-base)', color: 'var(--text-secondary)' }}>
                        {(() => {
                          const m = money.get(c.ownerId);
                          if (!m) return A ? A.moneyFailed : 'Τα ποσά δεν διαβάστηκαν';
                          if (!m.hasEntries) return A ? A.noEntries : 'Καμία καταχώρηση στη χρήση';
                          const fig: React.CSSProperties = { fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', fontWeight: 600, color: 'var(--text-primary)' };
                          return <>
                            <span style={{ whiteSpace: 'nowrap' }}>{A ? A.income : 'Έσοδα'} <span style={fig}>{fe(m.income)}</span></span>
                            <span aria-hidden="true" style={{ color: 'var(--text-tertiary)' }}>{'  ·  '}</span>
                            <span style={{ whiteSpace: 'nowrap' }}>{A ? A.expenses : 'Δαπάνες'} <span style={fig}>{fe(m.expenses)}</span></span>
                          </>;
                        })()}
                      </p>
                    )}
                  </div>
                  </div>
                  {/* Η ΑΦΑΙΡΕΣΗ ΔΕΝ ΕΙΝΑΙ ΑΝΑΚΛΗΣΗ. Η ανάκληση ανήκει στον
                      ιδιοκτήτη και μένει δική του· εδώ ο λογιστής απλώς
                      τακτοποιεί τη ΔΙΚΗ ΤΟΥ λίστα. ΛΕΞΗ ΚΑΙ ΟΧΙ ΕΙΚΟΝΙΔΙΟ: ενα «Χ»
                      δίπλα σε πελάτη διαβάζεται και ως «κόψε του την πρόσβαση». */}
                  {((kinds.length > 0 && act) || (firm ? manager : true)) && (
                    // `act-row` ΜΟΝΟ ΜΕ ΤΟ «ΝΕΑ ΕΓΓΡΑΦΗ» (νοικοκύρεμα, 21/12/2026): στο
                    // τηλέφωνο η σειρά τυλίγεται κάτω από το όνομα και το κουμπί
                    // γέμιζε μισή γραμμή αριστερά· τώρα πιάνει όσο αφήνει το «⋯».
                    // Μόνο του το «⋯» μένει δεξιά του ονόματος, όπως ήταν.
                    <div className={kinds.length > 0 && act ? 'po-noprint act-row' : 'po-noprint'} style={{ display: 'flex', alignItems: 'center', gap: T.sp.sm, minHeight: T.h.md }}>
                      {kinds.length > 0 && act && (
                        <ActionMenu label={A ? A.newEntry : 'Νέα εγγραφή'} title={A ? A.newEntryFor(c.name) : `Νέα εγγραφή για ${c.name}`}
                          items={kinds.map(k => ({ key: k, label: A ? A.entry[k] : ENTRY_LABEL[k], onClick: () => setEntry({ c, kind: k }) }))} />
                      )}
                      {(firm ? manager : true) && (
                        <ActionMenu iconOnly label={A ? A.actionsFor(c.name) : `Ενέργειες για ${c.name}`} title={A ? A.actionsFor(c.name) : `Ενέργειες για ${c.name}`}
                          items={[{ key: 'remove', label: A ? A.removeFromList : 'Αφαίρεση από τη λίστα', danger: true, onClick: () => void removeClient(c.ownerId, c.name) }]} />
                      )}
                    </div>
                  )}
                </div>

                {/* ══ ΕΝΑ ΓΕΓΟΝΟΣ, ΜΙΑ ΓΡΑΜΜΗ (09/11/2026) ══════════════════════
                    Η κάρτα έλεγε το ίδιο πράγμα δύο φορές: «Το προσυμπληρωμένο Ε2
                    δεν έχει ανέβει» στην ενότητα του Ε2 ΚΑΙ «Δεν έχει ανέβει το
                    προσυμπληρωμένο Ε2» στη λίστα· «Δεν έχει στείλει τον φάκελο» στη
                    λίστα ΚΑΙ στο «Σε εκκρεμότητα». Τώρα κάθε εκκρεμότητα είναι μία
                    γραμμή με την κατάστασή της (ζητήθηκε πότε) και τις κινήσεις της
                    σε μία στήλη δεξιά· τα αιτήματα έρχονται από τη βάση μόνο
                    (joinRequests), όχι από μνήμη της οθόνης. */}
                {(() => {
                  const { rows: gapRows, other } = joinRequests(gaps, c.requests, year);
                  const st = aadeStateOf(c.e2);
                  const packs = c.e2?.packs.filter(p => p.filePath) ?? [];
                  // Η κατάσταση της σύγκρισης λέγεται εδώ μόνο όταν ΔΕΝ είναι ήδη εκκρεμότητα.
                  const aadeLine = !!c.e2 && (st.kind === 'matches' || st.kind === 'pending');
                  // Στα αγγλικά η φράση της κάθε εκκρεμότητας· το αίτημα φεύγει με το ελληνικό `item`.
                  const labels = A ? Object.fromEntries(gaps.map(g => [g.key, A.gap(g.key, c, st)])) : undefined;
                  const upload = (label: string) => (
                    <Btn className="po-noprint" variant="secondary" onClick={() => void openImport(c)}>{label}</Btn>
                  );
                  // «ΖΗΤΗΘΗΚΕ» ΣΗΜΑ, Η ΑΝΑΚΛΗΣΗ ΣΤΟ «⋯» («πιο απλό», 29/11/2026): ένα
                  // «Πάρ’ το πίσω» δίπλα σε κάθε αίτημα ήταν η πιο ορατή κίνηση της
                  // κάρτας, ενώ είναι η πιο σπάνια.
                  const withdraw = (ids: string[]) => (
                    <span className="po-noprint">
                      <ActionMenu iconOnly label={A ? A.requestActions : `Ενέργειες για το αίτημα`}
                        items={[{ key: 'unask', label: A ? A.unask : 'Ανάκληση αιτήματος', onClick: () => { if (withdrawing === null) void unask(ids); } }]} />
                    </span>
                  );
                  const asked = (at: string) => (
                    <Chip>{A ? A.askedOn(fd(at)) : `Ζητήθηκε ${fd(at)}`}</Chip>
                  );
                  return <>
                    {gapRows.length > 0 && (() => {
                      // ΕΝΑ «ΖΗΤΗΣΕ ΟΛΑ», ΟΧΙ ΕΝΑ ΚΟΥΜΠΙ ΑΝΑ ΓΡΑΜΜΗ (Μ18, 23/11/2026).
                      // Με δύο ή περισσότερα που δεν έχουν ζητηθεί, το κουμπί πάει
                      // στην κεφαλίδα της ενότητας και στέλνει ένα μήνυμα· στο
                      // παράθυρο ο λογιστής βγάζει όποιο δεν θέλει τώρα.
                      const open = gapRows.filter(r => r.requests.length === 0).map(r => ({ key: r.gap.key, item: r.gap.item }));
                      const together = act && open.length > 1;
                      return (
                      <CardSection label={A ? A.missing : 'Τι λείπει'} action={together ? (
                        <Btn className="po-noprint" variant="secondary" haspopup="dialog"
                          onClick={() => setAskFor({ ownerId: c.ownerId, ownerName: c.name, items: open, contact: { email: c.email, phone: c.phone }, labels })}>
                          {A ? A.askAll(open.length) : `Αίτημα για όλα (${open.length})`}
                        </Btn>
                      ) : undefined}>
                        {gapRows.map(({ gap: g, requests: rq }) => {
                          const ans = rq.length === 0 ? answerFor(g.key, c.answered, year) : null;
                          return (
                          <ItemRow key={g.key}
                            text={<span style={{ color: g.blocking ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: g.blocking ? 600 : 400 }}>{A ? A.gap(g.key, c, st) : g.item}</span>}
                            note={rq[0]?.note ? `«${rq[0].note}»` : undefined} fill={rq.length === 0 && !ans}>
                            {ans && <Chip>{(A ? A.answered : answeredLabel)(ans.status, fd(ans.at))}</Chip>}
                            {rq.length > 0 && asked(rq[0].createdAt)}
                            {act && rq.length > 0 && withdraw(rq.map(r => r.id))}
                            {act && rq.length === 0 && !together && (
                              <Btn className="po-noprint" variant="secondary" haspopup="dialog"
                                onClick={() => setAskFor({ ownerId: c.ownerId, ownerName: c.name, items: [{ key: g.key, item: g.item }], contact: { email: c.email, phone: c.phone }, labels })}>
                                {A ? A.askIt : 'Αίτημα'}
                              </Btn>
                            )}
                            {/* Το προσυμπληρωμένο μπορεί να το ανεβάσει και ο ίδιος ο λογιστής. */}
                            {act && g.key === 'aade_e2' && upload(A ? A.uploadIt : 'Ανέβασμα')}
                            {act && g.key === 'aade_diff' && upload(A ? A.uploadNew : 'Νέο ανέβασμα')}
                          </ItemRow>
                          );
                        })}
                      </CardSection>
                      );
                    })()}

                    {/* Ο ΠΕΛΑΤΗΣ ΠΟΥ ΕΡΧΕΤΑΙ ΕΤΟΙΜΟΣ: σύγκριση με την ΑΑΔΕ και φάκελος. */}
                    {(aadeLine || packs.length > 0) && (
                      <CardSection label={A ? A.e2Folder(year) : `Ε2 ${year} και φάκελος`}>
                        {aadeLine && (
                          <ItemRow text={A ? A.aade(st) : aadeStateLabel(st)} fill>
                            {act && upload(A ? A.replaceIt : 'Αντικατάσταση')}
                          </ItemRow>
                        )}
                        {packs.map(p => (
                          <ItemRow key={p.ownerAfm} fill
                            text={A ? A.packLine(p.ownerAfm, p.missingCount) : `Φάκελος ΑΦΜ ${p.ownerAfm}${p.missingCount ? ` · λείπουν ${p.missingCount}` : ' · πλήρης'}`}
                            note={[p.sharedAt ? (A ? A.sentOn(fd(p.sharedAt)) : `στάλθηκε ${fd(p.sharedAt)}`) : '', p.sizeBytes ? fmtBytes(p.sizeBytes) : ''].filter(Boolean).join(' · ') || undefined}>
                            {/* ΤΟ ΦΥΛΛΟ ΠΟΥ ΑΝΟΙΓΕΙ ΔΙΠΛΑ ΣΤΟ TAXISNET. Οι κωδικοί του Ε1
                                και οι γραμμές του Ε2, χωρίς να ανοίξει όλος ο φάκελος. */}
                            {act && (
                              <Btn className="po-noprint" variant="secondary" onClick={() => void downloadCodes(c, p.ownerAfm, p.filePath!)} disabled={packBusy === `${p.filePath}#codes`}>
                                {packBusy === `${p.filePath}#codes` ? (A ? A.downloading : 'Κατεβαίνει…') : (A ? A.codes : 'Κωδικοί Ε1 και Ε2')}
                              </Btn>
                            )}
                            {act && (
                              <Btn className="po-noprint" variant="secondary" onClick={() => void downloadPack(c, p.ownerAfm, p.filePath!)} disabled={packBusy === p.filePath}>
                                {packBusy === p.filePath ? (A ? A.downloading : 'Κατεβαίνει…') : (A ? A.downloadFolder : 'Λήψη φακέλου')}
                              </Btn>
                            )}
                          </ItemRow>
                        ))}
                      </CardSection>
                    )}

                    {/* ΤΑ ΑΙΤΗΜΑΤΑ ΧΩΡΙΣ ΣΗΜΕΡΙΝΗ ΓΡΑΜΜΗ: ελεύθερα, ή για κάτι που
                        έκλεισε στο μεταξύ. Με ημερομηνία και τρόπο να παρθούν πίσω. */}
                    {other.length > 0 && (
                      <CardSection label={A ? A.otherRequests : 'Άλλα αιτήματα'}>
                        {other.map(r => (
                          <ItemRow key={r.id} text={A ? <span lang="el" title={A.greekRequest}>{r.item}</span> : r.item} note={r.note ? `«${r.note}»` : undefined}>
                            {asked(r.createdAt)}
                            {act && withdraw([r.id])}
                          </ItemRow>
                        ))}
                      </CardSection>
                    )}
                  </>;
                })()}
              </Card>
            );
          })}
        </div>
      )}

      </div>

      {askFor && (
        <RequestSheet target={askFor} year={year} from={firm?.name} onClose={() => setAskFor(null)}
          onSend={(note, items) => ask(askFor, note, items)} />
      )}

      {entry && (
        <FirmEntry db={supabase} ownerId={entry.c.ownerId} ownerName={entry.c.name} kind={entry.kind}
          onClose={() => { setEntry(null); void load(year); }} onUndone={() => void load(year)} />
      )}

      {importFor && (
        <E2PrefilledImport
          ownerId={importFor.owner.ownerId} year={year}
          // ΤΑ ΑΦΜ ΤΩΝ ΑΚΙΝΗΤΩΝ ΠΡΩΤΑ. Το ΑΦΜ τιμολόγησης του πελάτη μπαίνει μόνο
          // όταν δεν υπάρχει κανένας φάκελος: αλλιώς ένα ανέβασμα σε ΑΦΜ που
          // διαφέρει από τον υπόχρεο των ακινήτων δεν το έβρισκε ποτέ η σύγκριση.
          afms={(() => {
            const packs = [...new Set(importFor.owner.e2?.packs.map(p => p.ownerAfm).filter(Boolean) ?? [])];
            return packs.length ? packs : importFor.owner.afm ? [importFor.owner.afm] : [];
          })()}
          known={importFor.known}
          onClose={() => setImportFor(null)}
          onSaved={() => { setImportFor(null); void load(year); }}
        />
      )}

      </main>
    </div>
  );
}

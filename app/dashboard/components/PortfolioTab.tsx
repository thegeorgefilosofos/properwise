'use client';

// ═══════════════════════════════════════════════════════════════════════════
// PortfolioTab — συγκεντρωτική εικόνα ΟΛΩΝ των ακινήτων, για επαγγελματίες
// διαχειριστές με πολλά ακίνητα. Έσοδα / δαπάνες / καθαρό / πληρότητα /
// εκκρεμότητες ανά ακίνητο, με ένα κλικ στην πλήρη Επισκόπηση του καθενός.
// Καμία εφεύρεση: μόνο πραγματικά δεδομένα που έχει καταχωρήσει ο χρήστης.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback, useMemo, CSSProperties } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as propertyStore from '@/lib/data/properties';
import * as stayStore from '@/lib/data/stays';
import * as billStore from '@/lib/data/bills';
import * as rentStore from '@/lib/data/rent';
import * as checklist from '@/lib/data/checklist';
import * as expenses from '@/lib/data/expenses'
import * as tenantStore from '@/lib/data/tenants'
import { CustomSelect, BulkActionBar } from './UIComponents';
import { portfolioOccupancy } from '@/lib/stays/occupancy';
import { fpWhole } from '@/lib/core/format';
import { T, PageTitle, Badge, Btn, ExportButton, EmptyState, InfoBanner, SecHdr, SelectBox, SkeletonKPIs, Skeleton, fe, fp, fixedCols, ABSENT_SHORT, Modal, TT, Stat, RecordCard, StatStrip } from '@/components/Theme';
import { statusLabel, readStatus, BY_KEY, type StatusRow, type PropertyStatus } from '@/lib/property/status';
import { NET_LABELS, CASH_LABELS } from '@/lib/facts/labels';
import { propertyTypeLabel } from '@/lib/property/types';
import { yearOccupancy } from '@/lib/clients/reports';
import { rentIncome, propertyStatus, isLease, yearExpensesOf, YIELD_LABELS, UNPAID_LABEL } from '@/lib/facts';
import { navLabel } from '@/lib/nav/labels';
import { athensToday } from '@/lib/core/time';
import { mergeLedger, ledgerTotal, ledgerUnpaid } from '@/lib/expenses/ledger';
import { portfolioReturns } from '@/lib/market/portfolio';
import { downloadTableXlsx } from './exportCsv';
import { useReportBranding } from '@/lib/reportBranding';
// Ο κατάλογος κατηγοριών/προτεραιοτήτων ζει σε ΜΙΑ πηγή. Εδώ ήταν γραμμένος
// δεύτερη φορά με άλλες ετικέτες («Short-term / Airbnb» στα αγγλικά, «Νομικά /
// ΑΑΔΕ» αντί «Νομικά και ΑΑΔΕ») και χωρίς δύο κατηγορίες (Ανακαίνιση, Αγορά
// ακινήτου): εργασία γραμμένη από τις Εκκρεμότητες δεν είχε αντίστοιχη επιλογή εδώ.
import { TASK_CATEGORIES, TASK_PRIORITIES } from '@/lib/checklist/taxonomy';
// Τα σχήματα των γραμμών βγαίνουν από το παραγόμενο σχήμα της βάσης, όχι από
// αντίγραφα στο χέρι: μετονομασία στήλης σπάει τη μεταγλώττιση εδώ, όχι την οθόνη.
import type { ClientStaysRow, BillsRow, ExpensesRow, TenantsRow, ChecklistItemsRow, RentPaymentsRow, UserPropertiesRow, ClientsRow } from '@/lib/supabase/tables';
import { issueDocument } from '@/lib/documents/issue';
import { generateReportPdf, pEur, pSigned, type PdfReportModel, type PdfSection } from '@/lib/pdf/pdfReport';
import { ShieldCheck, Building2, FileText, Download } from 'lucide-react';
import { ActionMenu } from '@/components/ActionMenu';
import OwnerAssign from './OwnerAssign';
import { selectedWord } from '@/lib/ui/countWords';
import { InfoHint } from './InfoHint';
import { notifyOk, notifyError } from '@/components/Toast';
import { failed, MSG } from '@/lib/core/dbError';
import RentReceived from './RentReceived';
import { collectableLines, uncollectedRent, allViaBank, type CollectableRent } from '@/lib/rent/collect';
import { useLoad } from '@/app/hooks/useLoad';
import { toggleIn } from '@/lib/core/toggleSet';
import { Dictation } from '@/components/dictation/MicButton';
import { useAppEn } from '@/lib/i18n/appEn';
import { useChecklistLabels } from './checklist/useChecklistLabels';

interface PropLite { id: string; name: string; prop_type: string | null; address: string | null; target_rent: number | null; value: number | null; }
/** Δόση ενοικίου όπως την καταχωρεί ο ιδιοκτήτης — `paid` = εισπράχθηκε. */
type RentPay = Pick<RentPaymentsRow, 'property_id' | 'amount' | 'base_rent' | 'services_charge' | 'paid' | 'paid_date' | 'due_date' | 'period_year' | 'period_month'>;
/** Η μίσθωση, όσο χρειάζεται για να ξέρουμε τι συμφωνήθηκε ως τρόπος είσπραξης. */
type LeasePay = { id: string; e_payment: boolean | null };
interface Props {
  properties: PropLite[]; userId: string; onSelectProperty: (id: string) => void;
  /** Αλλάζει τη ΔΗΛΩΜΕΝΗ κατάσταση ενός ακινήτου από το σήμα «Κενό, με έσοδα» (useDashboard). */
  onChangeStatus?: (id: string, status: PropertyStatus) => Promise<boolean> | void;
  /** Άλλαξε ο ιδιοκτήτης ακινήτων: η λίστα του πίνακα κρατά το `client_id` που ορίζει τον φόρο. */
  onOwnersChanged?: () => Promise<unknown>;
}

const eur = fe;
// Ο υπότιτλος γράφεται ΜΙΑ φορά: εμφανίζεται σε δύο καταστάσεις (φόρτωση, καμία
// καταχώρηση) και όταν υπάρχουν ακίνητα τον αντικαθιστά η μέτρηση.
const SUB = 'Έσοδα, δαπάνες και απόδοση κάθε ακινήτου, δίπλα δίπλα';
type Mode = 'short' | 'long' | 'vacant';

interface Row {
  id: string; name: string; typeLabel: string; mode: Mode;
  /** Τα κλειδιά πίσω από τις δύο ετικέτες, για την αγγλική οθόνη· οι εξαγωγές κρατούν τις ελληνικές. */
  typeKey: string | null; statusKey: PropertyStatus;
  /** Η κατάσταση ΟΠΩΣ ΤΗ ΔΗΛΩΣΕ ο ιδιοκτήτης, όχι όπως τη μαντεύουν τα δεδομένα. */
  statusLabel: string;
  /** Έσοδα, δαπάνες και καθαρό ΩΣ ΣΗΜΕΡΑ (lib/facts). */
  revenue: number; expenses: number; net: number;
  /** Δαπάνες έτους (πληρωμένες + προγραμματισμένες), ίδιο ποσό με την Επισκόπηση. */
  expensesYear: number;
  /** Το `revenue` δεν είναι βεβαιότητα: ενοίκιο × μήνες (μακροχρόνια) ή
   *  διαμονές με απροσδιόριστη βάση ποσού (βραχυχρόνια). */
  revenueEstimated: boolean;
  /** Πόσες διαμονές του έτους έχουν απροσδιόριστο ποσό (0 στη μακροχρόνια). */
  staysUnresolved: number;
  /** Δεδουλευμένα μισθώματα ως σήμερα, από τις καταχωρημένες δόσεις (0 αν δεν υπάρχουν). */
  rentExpected: number;
  occupancy: number | null; overbooked: boolean; nights: number;
  /** Ανεξόφλητες καταχωρήσεις (λογαριασμοί και δαπάνες) και ανοιχτές εργασίες: δύο μεγέθη, δύο ονόματα. */
  unpaid: number; tasks: number;
  /** Ο ΠΑΡΟΝΟΜΑΣΤΗΣ της πληρότητας, ώστε το ποσοστό να μπορεί να εξηγηθεί. */
  availableDays: number;
  /** Πόσα ΕΥΡΩ οφείλονται — το πλήθος μόνο του δεν λέει αν χρωστάς 60€ ή 1.800€. */
  owed: number;
  /** Ενοίκια που έληξαν και δεν εισπράχθηκαν: οι ίδιες δόσεις με την «Είσπραξη ενοικίων». */
  uncollected: number;
  value: number; annualRevenue: number; annualExpenses: number;
  /** Σε μίσθωση: μόνο αυτά μπαίνουν στην απόδοση χαρτοφυλακίου (lib/market/portfolio). */
  leased: boolean;
}

type SortKey = 'name' | 'revenue' | 'net' | 'occupancy' | 'owed' | 'uncollected' | 'tasks';

export default function PortfolioTab({ properties, userId, onSelectProperty, onChangeStatus, onOwnersChanged }: Props) {
  const PO = useAppEn('portfolio');
  const SH = useAppEn('shell');
  const ER = useAppEn('errors');
  const L = useChecklistLabels();
  const supabase = createClient();
  const branding = useReportBranding(userId);
  // Σταθερό «τώρα» ανά mount, ώστε τα useMemo να μην ξαναϋπολογίζονται σε κάθε render.
  // ΤΟ «ΤΩΡΑ» ΚΛΕΙΔΩΝΕΙ ΣΤΗΝ ΠΡΟΣΑΡΤΗΣΗ. Ήταν `useMemo(() => Date.now(), [])`,
  // που δεν εγγυάται μοναδική εκτέλεση: η React επιτρέπεται να πετάξει το memo
  // και να το ξαναϋπολογίσει, οπότε η ώρα άλλαζε στη μέση της απόδοσης. Το
  // `useState` με αρχικοποιητή συνάρτησης τρέχει ΜΙΑ φορά, εγγυημένα.
  const [nowMs] = useState(() => Date.now());
  const now = useMemo(() => new Date(nowMs), [nowMs]);
  // Χρονιά και μήνας ΑΠΟ ΤΗΝ ΩΡΑ ΕΛΛΑΔΑΣ. Πριν βγαίναν από το ρολόι του
  // περιηγητή: ο ιδιοκτήτης που άνοιγε το χαρτοφυλάκιο από αλλού (ή τα
  // μεσάνυχτα της Πρωτοχρονιάς) έβλεπε άλλη χρήση από αυτή που θα δήλωνε.
  const today = useMemo(() => athensToday(now), [now]);
  const year = Number(today.slice(0, 4));
  const monthsElapsed = Number(today.slice(5, 7));

  // ── ΤΑ ΣΧΗΜΑΤΑ ΤΩΝ ΓΡΑΜΜΩΝ, ΟΠΩΣ ΑΚΡΙΒΩΣ ΤΑ ΖΗΤΑ ΤΟ ΕΡΩΤΗΜΑ ────────────────
  // Ήταν `any[]`, δηλαδή οι στήλες ήταν γραμμένες ΜΙΑ φορά στο `select(...)` και
  // ο μεταγλωττιστής δεν τις έβλεπε πουθενά αλλού: ένα λάθος όνομα πεδίου
  // παρακάτω («nightlyRate» αντί «nightly_rate») θα έδινε αθόρυβα `undefined`,
  // δηλαδή μηδέν έσοδα σε ολόκληρο χαρτοφυλάκιο, χωρίς κανένα σφάλμα.
  // Ύστερα ήταν αντιγραμμένα στο χέρι — σωστά, αλλά ξένα προς τη βάση: αν
  // μετονομαζόταν στήλη, το αντίγραφο έμενε «σωστό» και το λάθος έβγαινε στην
  // οθόνη. Τώρα κόβονται από το παραγόμενο σχήμα με `Pick`, οπότε το όνομα κάθε
  // στήλης ελέγχεται μία φορά, στη μεταγλώττιση.
  type StayRow = Pick<ClientStaysRow, 'property_id' | 'check_in' | 'check_out' | 'total' | 'nights' | 'nightly_rate' | 'gross_guest_paid' | 'platform_fee' | 'climate_levy' | 'amount_basis'>;
  type BillRow = Pick<BillsRow, 'id' | 'name' | 'amount' | 'paid' | 'paid_at' | 'created_at' | 'due_date' | 'category' | 'recurring' | 'property_id'>;
  type ExpRow = Pick<ExpensesRow, 'id' | 'bill_id' | 'amount' | 'date' | 'description' | 'category' | 'paid' | 'expense_group' | 'is_recurring' | 'store_vendor' | 'property_id'>;
  type TenantRow = Pick<TenantsRow, 'property_id' | 'monthly_rent'>;
  type ChkRow = Pick<ChecklistItemsRow, 'property_id' | 'status' | 'priority' | 'due_date'>;
  type PropOwnerRow = Pick<UserPropertiesRow, 'id' | 'client_id'>;
  type ClientRow = Pick<ClientsRow, 'id' | 'full_name' | 'type'> & { afm: string | null };

  const [stays, setStays] = useState<StayRow[]>([]);
  const [bills, setBills] = useState<BillRow[]>([]);
  const [exp, setExp] = useState<ExpRow[]>([]);
  // Ο τρέχων μισθωτής ΑΝΑ ΑΚΙΝΗΤΟ, όπως τον ορίζει το στρώμα. Εδώ κρατιόταν
  // ολόκληρη λίστα και κρατιόταν «ο πρώτος κάθε ακινήτου» — δηλαδή ο μισθωτής
  // που ενημερώθηκε τελευταίος, που δεν είναι ο ίδιος με αυτόν που μένει εκεί.
  const [rentByTenant, setRentByTenant] = useState<Map<string, TenantRow>>(new Map());
  const [rentPays, setRentPays] = useState<RentPay[]>([]);
  // ΟΙ ΔΟΣΕΙΣ ΠΟΥ ΜΠΟΡΟΥΝ ΝΑ ΚΑΤΑΧΩΡΗΘΟΥΝ ΣΗΜΕΡΑ, ΣΕ ΟΛΑ ΤΑ ΑΚΙΝΗΤΑ. Χωριστή
  // ανάγνωση από τις δόσεις της χρήσης: εκείνες είναι για το έσοδο του έτους,
  // αυτές για την ερώτηση «τι μπορώ να καταχωρήσω τώρα» — και δεν έχουν φίλτρο
  // έτους, γιατί η δόση του περασμένου Δεκεμβρίου εισπράττεται τον Ιανουάριο.
  const [collectRows, setCollectRows] = useState<CollectableRent[]>([]);
  const [leases, setLeases] = useState<LeasePay[]>([]);
  const [collecting, setCollecting] = useState(false);
  const [chk, setChk] = useState<ChkRow[]>([]);
  const [propOwners, setPropOwners] = useState<PropOwnerRow[]>([]);
  const [clients, setClients] = useState<ClientRow[]>([]);
  // Ο ΔΕΙΚΤΗΣ ΦΟΡΤΩΣΗΣ ΔΕΝ ΕΙΝΑΙ ΞΕΧΩΡΙΣΤΗ ΚΑΤΑΣΤΑΣΗ, ΕΙΝΑΙ ΕΡΩΤΗΣΗ. Ηταν
  // `setLoading(true)` στην πρώτη γραμμή της φόρτωσης: σύγχρονη γραφή μέσα σε
  // effect, δηλαδή δεύτερη απόδοση πριν καν φύγει το αίτημα. Η ερώτηση που ΟΝΤΩΣ
  // απαντά είναι «τα δεδομένα που κρατώ είναι αυτού του χρήστη;» και απαντιέται
  // κατά την απόδοση, χωρίς καμία γραφή.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const loading = loadedFor !== userId;
  const [sort, setSort] = useState<SortKey>('net');
  const [asc, setAsc] = useState(false);

  // Μαζικές ενέργειες σε επιλεγμένα ακίνητα
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showBulk, setShowBulk] = useState(false);
  const [assignOwner, setAssignOwner] = useState(false);
  const [bulkDesc, setBulkDesc] = useState('');
  const [bulkCat, setBulkCat] = useState('maintenance');
  const [bulkPriority, setBulkPriority] = useState('normal');
  const [bulkSaving, setBulkSaving] = useState(false);
  // ── Η ΕΣΤΙΑΣΗ ΣΤΗΝ ΠΕΡΙΓΡΑΦΗ, ΠΙΣΩ ───────────────────────────────────────
  // Το χειρόγραφο παράθυρο άνοιγε με τον δρομέα μέσα στο πεδίο («autoFocus»).
  // Μέσα στο <Modal> το `autoFocus` δεν κάνει τίποτα: το πλαίσιο εστιάζει τον
  // εαυτό του σε effect, που τρέχει ΜΕΤΑ το autoFocus του React και την παίρνει
  // πίσω. Έτσι το παράθυρο άνοιγε με τον δρομέα πουθενά και ο χρήστης έπρεπε να
  // πατήσει στο πεδίο πριν γράψει. Ως effect του ΓΟΝΕΑ τρέχει μετά τα effects
  // του παιδιού <Modal>, οπότε κερδίζει την εστίαση αντί να τη χάνει.
  // Καταστάσεις ιδιοκτήτη
  const [showStatements, setShowStatements] = useState(false);
  const [stmtOwner, setStmtOwner] = useState('');
  const [genOfficial, setGenOfficial] = useState(false);

  // Οι δόσεις που μπορούν να καταχωρηθούν σήμερα, με το όνομα του ακινήτου τους.
  const propertyName = useCallback(
    (id: string) => properties.find(p => p.id === id)?.name || (PO ? PO.property : 'Ακίνητο'), [properties, PO]);
  const collectable = useMemo(
    () => collectableLines(collectRows, propertyName, athensToday()),
    [collectRows, propertyName]);
  const uncollectedOf = useMemo(() => uncollectedRent(collectable), [collectable]);
  const collectViaBank = useMemo(
    () => allViaBank(collectable, id => leases.find(l => l.id === id)?.e_payment === true),
    [collectable, leases]);

  const load = useCallback(async () => {
    const [st, bl, ex, tn, ci, po, { data: cl }, rp, cr, lp] = await Promise.all([
      // Τα πεδία ανάλυσης ποσού ΔΕΝ είναι προαιρετικά εδώ: χωρίς αυτά το
      // declarableGrossOrTotal δεν έχει τι να διαβάσει και υποχωρεί στο ωμό
      // `total` για ΚΑΘΕ γραμμή — δηλαδή σιωπηλά ξαναγυρίζει το payout.
      stayStore.ofUser<StayRow>(supabase, userId, stayStore.PORTFOLIO_COLUMNS),
      billStore.ofUser<BillRow>(supabase, userId, billStore.PORTFOLIO_COLUMNS),
      expenses.ledgerOfUser(supabase, userId, `${year}-01-01`),
      tenantStore.currentByProperty<TenantRow & { property_id: string }>(supabase, userId, 'monthly_rent'),
      checklist.openOfUser<ChkRow>(supabase, userId, `property_id,${checklist.AGENDA_COLUMNS}`),
      propertyStore.list<{ id: string; client_id: string | null }>(supabase, userId, { columns: 'id,client_id' }),
      supabase.from('clients').select('id,full_name,type,afm').eq('user_id', userId),
      // Οι ΚΑΤΑΓΕΓΡΑΜΜΕΝΕΣ δόσεις ενοικίου της χρήσης — από εδώ βγαίνει το έσοδο
      // της μακροχρόνιας, ίδια πηγή με ReportBuilder/OwnerSplit/Λογιστική.
      rentStore.ofUser<RentPay>(supabase, userId, `property_id,${rentStore.INCOME_COLUMNS}`, { year }),
      rentStore.ofUser<CollectableRent>(supabase, userId,
        'id,property_id,tenant_id,amount,due_date,paid,period_year,period_month',
        { unpaid: true, dueTo: athensToday() }),
      tenantStore.ofUser<LeasePay>(supabase, userId, 'id,e_payment'),
    ]);
    setStays(st); setBills(bl); setExp((ex || []) as ExpRow[]); setRentByTenant(tn); setChk((ci || []) as ChkRow[]); setPropOwners((po || []) as PropOwnerRow[]); setClients((cl || []) as ClientRow[]); setRentPays(rp); setCollectRows(cr); setLeases(lp); setLoadedFor(userId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, year]);

  // Η ΣΗΜΑΙΑ ΦΟΡΤΩΣΗΣ ΜΠΑΙΝΕΙ ΜΕΣΑ ΣΤΗΝ ΑΛΥΣΙΔΑ, ΟΧΙ ΠΡΙΝ ΑΠΟ ΑΥΤΗΝ. Γραμμένη
  // στο σώμα του effect, προκαλεί δεύτερη απόδοση ΠΡΙΝ καν ξεκινήσει το αίτημα.
  // Μέσα στην ασύγχρονη συνάρτηση κάνει την ίδια δουλειά, χωρίς την επιπλέον
  // απόδοση και σταματά να ενοχλεί τον κανόνα set-state-in-effect.
  useEffect(() => {
    const ch = supabase.channel(`portfolio_${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'client_stays' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bills' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'checklist_items' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rent_payments' }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, load]);

  // Η πρώτη φόρτωση δεν ανήκει στο effect του καναλιού. Χωριστά, καθεμία λέει
  // τι κάνει.
  useLoad(load);

  const rows: Row[] = useMemo(() => {
    // Πιο πρόσφατο ενοίκιο ανά ακίνητο (η λίστα tenants έρχεται φθίνουσα κατά updated_at).
    const rentByProp = new Map<string, number>();
    // Γραμμή χωρίς ακίνητο δεν ανήκει σε κανένα ακίνητο: αγνοείται αντί να
    // προσγειωθεί σε κλειδί «null». Ο τύπος το έκανε ορατό — με `any` η γραμμή
    // θα έμπαινε στον χάρτη και το ενοίκιό της θα χανόταν σιωπηλά.
    for (const [id, t] of rentByTenant) if (!rentByProp.has(id)) rentByProp.set(id, Number(t.monthly_rent) || 0);

    // Καταγεγραμμένες δόσεις της χρήσης ανά ακίνητο: οι ίδιες οι γραμμές για
    // τον κοινό υπολογισμό των εσόδων και τι είχε δεδουλευτεί ως σήμερα (οι
    // δόσεις παράγονται για όλο το έτος).
    const rentsByProp = new Map<string, RentPay[]>();
    const payByProp = new Map<string, { dueToDate: number }>();
    rentPays.forEach(rp => {
      // Δόση χωρίς ακίνητο δεν ανήκει σε κανένα ακίνητο. Ο τύπος της στήλης το
      // λέει (`property_id` μπορεί να είναι κενό)· πριν καθόταν σε κλειδί «null»
      // που δεν το ζητούσε ποτέ κανείς, δηλαδή αθροιζόταν στο πουθενά.
      const pid = rp.property_id;
      if (!pid) return;
      const acc = payByProp.get(pid) || { dueToDate: 0 };
      const amt = Number(rp.amount) || 0;
      rentsByProp.set(pid, [...(rentsByProp.get(pid) || []), rp]);
      if ((Number(rp.period_month) || 0) <= monthsElapsed) acc.dueToDate += amt;
      payByProp.set(pid, acc);
    });

    return properties.map(p => {
      const propStays = stays.filter(s => s.property_id === p.id);
      // ΤΑ ΕΣΟΔΑ ΒΓΑΙΝΟΥΝ ΑΠΟ ΤΟΝ ΚΟΙΝΟ ΥΠΟΛΟΓΙΣΜΟ (lib/income/propertyIncome.ts),
      // τον ίδιο με την Επισκόπηση: δηλωτέο ακαθάριστο των διαμονών με άφιξη ως
      // σήμερα, αλλιώς πληρωμένες δόσεις με ημερομηνία ως σήμερα, αλλιώς
      // εκτίμηση από το ενοίκιο του ενοικιαστή. Πριν μετρούσαν κι οι κρατήσεις
      // του Δεκεμβρίου κι οι δόσεις με ημερομηνία στο μέλλον.
      // Και ο κανόνας της κατάστασης (lib/facts/income.ts): χωρίς μίσθωση δεν
      // υπάρχει εκτίμηση από ξεχασμένο μίσθωμα, μένει μόνο ό,τι εισπράχθηκε.
      const fi = rentIncome({ status: propertyStatus(p as StatusRow), rents: rentsByProp.get(p.id) || [], stays: propStays, year, today,
        value: p.value, estimateMonthly: rentByProp.get(p.id) });
      const inc = { source: fi.source, receivedToDate: fi.received, annualized: fi.annualized, estimated: fi.estimated, unresolvedStays: fi.unresolvedStays };
      const staysUnresolved = inc.unresolvedStays;
      const pay = payByProp.get(p.id);
      // ΔΥΟ ΔΙΑΦΟΡΕΤΙΚΑ ΠΡΑΓΜΑΤΑ ΜΕ ΕΝΑ ΟΝΟΜΑ. Το `mode` κρίνει ΠΩΣ υπολογίζονται
      // τα έσοδα (διαμονές ή μηνιαίο ενοίκιο) και βγαίνει σωστά από τα δεδομένα.
      // Χρησιμοποιούνταν όμως ΚΑΙ ως η «Κατάσταση» στη στήλη του πίνακα, με δικό
      // του λεξιλόγιο. Αποτέλεσμα: ακίνητο που ο ιδιοκτήτης σήμανε «Ιδιοχρησία»
      // ή «Προς πώληση» εμφανιζόταν «Κενό» και βραχυχρόνιο χωρίς καταχωρημένες
      // διαμονές εμφανιζόταν επίσης «Κενό». Η οθόνη διέψευδε δήλωση που μόλις
      // είχε κάνει ο χρήστης, δύο κλικ πριν.
      const mode: Mode = inc.source === 'stays' ? 'short' : inc.source === 'none' ? 'vacant' : 'long';
      const declaredStatus = statusLabel(p as StatusRow);
      // ΤΑ «ΕΣΟΔΑ ΕΤΟΥΣ» ΤΗΣ ΜΑΚΡΟΧΡΟΝΙΑΣ ΗΤΑΝ ΥΠΟΘΕΣΗ — ΚΑΙ ΕΜΠΑΙΝΑΝ ΣΕ
      // ΥΠΟΓΕΓΡΑΜΜΕΝΟ PDF ΜΕ QR ΕΠΑΛΗΘΕΥΣΗΣ.
      //
      // Πριν, το έσοδο ήταν «ενοίκιο × μήνες που πέρασαν». Το ενοίκιο μάλιστα
      // μπορεί να είναι ο ΣΤΟΧΟΣ του ακινήτου (resolveRent → target), δηλαδή
      // ποσό που δεν συμφωνήθηκε ποτέ με ενοικιαστή και οι μήνες υπέθεταν ότι
      // πληρώθηκαν όλοι. Αυτό το νούμερο έβγαινε στην «Κατάσταση ιδιοκτήτη» με
      // αριθμό εγγράφου και QR και ο ιδιοκτήτης το έδινε σε τράπεζα ή λογιστή
      // σαν καταγραφή — ενώ δεν αντιστοιχούσε σε κανένα ευρώ που μπήκε ποτέ στον
      // λογαριασμό του.
      //
      // Τώρα, όταν υπάρχουν καταχωρημένες δόσεις, το έσοδο είναι ΟΣΑ
      // ΕΙΣΠΡΑΧΘΗΚΑΝ — η ίδια πηγή που ήδη δείχνουν οι άλλες αναφορές, ώστε δύο
      // οθόνες να μη λένε άλλο ποσό για το ίδιο ακίνητο. Όταν δεν υπάρχει καμία
      // δόση, κρατάμε την εκτίμηση (αλλιώς η οθόνη θα άδειαζε) αλλά τη
      // ΣΗΜΑΙΝΟΥΜΕ ρητά: στον πίνακα, στο CSV και μέσα στο PDF. Ίδια σειρά
      // προτεραιότητας με το Ε2 (lib/billing/e2.ts, buildE2Row).
      const revenueEstimated = inc.estimated;
      const revenue = inc.receivedToDate;
      const rentExpected = inc.source === 'rent' ? (pay?.dueToDate ?? 0) : 0;
      // ΤΑ ΕΞΟΔΑ ΠΕΡΝΟΥΝ ΑΠΟ ΤΟΝ ΚΟΙΝΟ ΠΥΡΗΝΑ (lib/expenses/ledger.ts).
      //
      // Πριν αθροίζαμε ΜΟΝΟ τον πίνακα `expenses`. Ο απλήρωτος λογαριασμός όμως
      // δεν έχει δαπάνη πίσω του — γεννιέται στην πληρωμή. Άρα το καθαρό, η
      // ετησιοποίηση ΚΑΙ η απόδοση ολόκληρου του χαρτοφυλακίου έβγαιναν
      // αισιόδοξες: έδειχναν τι πλήρωσες, όχι τι σου κοστίζει το ακίνητο.
      // Χωρίς `as never[]`: οι δύο λίστες ταιριάζουν πλέον στα LedgerBill/
      // LedgerExpense από μόνες τους. Το παλιό cast έσβηνε κάθε έλεγχο — αν το
      // ledger ζητούσε αύριο άλλο πεδίο, εδώ δεν θα φαινόταν τίποτα.
      const { entries } = mergeLedger(
        bills.filter(b => b.property_id === p.id),
        exp.filter(e => e.property_id === p.id),
      );
      // ΟΙ ΔΑΠΑΝΕΣ ΑΠΟ ΤΟ lib/facts (05.10.2026). Η στήλη και το «Καθαρό» είναι
      // ΩΣ ΣΗΜΕΡΑ, όπως τα έσοδα δίπλα τους: πριν αφαιρούνταν από τα έσοδα ως
      // σήμερα οι δαπάνες ως τις 31/12. Η απόδοση παίρνει τις δαπάνες ΕΤΟΥΣ
      // (πληρωμένες + προγραμματισμένες), ίδιο ποσό με την Επισκόπηση.
      const yExp = yearExpensesOf(entries, year, today);
      const ofYear = yExp.entries;
      const expenses = Math.round((yExp.paid + yExp.overdue + yExp.pending) * 100) / 100;
      // ΔΥΟ ΟΡΙΣΜΟΙ ΠΛΗΡΟΤΗΤΑΣ ΓΙΑ ΤΟ ΙΔΙΟ ΑΚΙΝΗΤΟ. Εδώ διαιρούσαμε με τις
      // ημέρες που πέρασαν φέτος· η καρτέλα «Πληρότητα» διαιρεί με τις
      // ΔΙΑΘΕΣΙΜΕΣ ημέρες. Το εποχιακό εξοχικό έβγαινε στο χαρτοφυλάκιο ένα
      // ποσοστό και στην Επισκόπηση άλλο και ο ιδιοκτήτης δεν είχε τρόπο να
      // ξέρει ποιο ισχύει — ούτε ποιο να πει στον λογιστή ή στον αγοραστή.
      // Ένας ορισμός, ο τεκμηριωμένος, από τη μία πηγή (lib/clients/reports.ts).
      const occ = yearOccupancy(propStays, year);
      const nights = occ.bookedNights;
      const occupancy = mode === 'short' ? occ.pct : null;
      // Πάνω απο 100 σημαίνει επικαλυπτόμενες κρατήσεις, όχι γεμάτο σπίτι.
      const overbooked = mode === 'short' && occ.overbooked;
      // ΤΟ ΠΛΗΘΟΣ ΔΕΝ ΦΤΑΝΕΙ: «3 εκκρεμή» δεν λέει αν χρωστάς 60€ ή 1.800€.
      const owedEntries = ledgerUnpaid(ofYear);
      const unpaid = owedEntries.length;
      const owed = ledgerTotal(owedEntries);
      // ΚΑΘΕ ΑΝΟΙΧΤΗ ΕΡΓΑΣΙΑ (30/12/2026). Μετρούσαν μόνο οι εκπρόθεσμες και οι κρίσιμες
      // κάτω από τη λέξη «Εκκρεμότητες»: η καρτέλα έδειχνε δώδεκα και εδώ καμία.
      const openTasks = chk.filter(c => c.property_id === p.id).length;
      const uncollected = uncollectedOf.byProperty.get(p.id) ?? 0;
      // ── Η ΑΠΟΔΟΣΗ ΔΙΑΙΡΟΥΣΕ ΔΥΟ ΔΙΑΦΟΡΕΤΙΚΕΣ ΒΑΣΕΙΣ ─────────────────────
      //
      // Ο αριθμητής ήταν `rent × 12`, όπου το `rent` βγαίνει από το
      // `resolveRent` και μπορεί να είναι ο ΣΤΟΧΟΣ του ακινήτου: ποσό που δεν
      // συμφωνήθηκε με κανέναν και δεν εισπράχθηκε ποτέ. Ο παρονομαστής ήταν
      // πραγματικά έξοδα, ετησιοποιημένα. Δηλαδή φιλοδοξία μείον πραγματικότητα,
      // και το αποτέλεσμα τυπωνόταν ως «Καθαρή απόδοση» με ένα δεκαδικό.
      //
      // Η ίδια οθόνη έδειχνε ήδη, στη στήλη «Έσοδα έτους», τα ΕΙΣΠΡΑΧΘΕΝΤΑ. Δύο
      // νούμερα για το ίδιο ακίνητο, στην ίδια σελίδα, με το ένα να λέει τι
      // μπήκε στον λογαριασμό και το άλλο τι θα ήθελε ο ιδιοκτήτης να μπει.
      //
      // Τώρα ο αριθμητής ετησιοποιείται ΜΕ ΤΟΝ ΙΔΙΟ ΤΡΟΠΟ που ετησιοποιείται ο
      // παρονομαστής, από τα ίδια εισπραχθέντα. Ο στόχος μένει μόνο για ακίνητο
      // χωρίς καμία δόση, όπου δεν υπάρχει τίποτα άλλο — και εκείνο σημαίνεται
      // ήδη ως εκτίμηση από το `revenueEstimated`.
      const annualRevenue = Math.round(inc.annualized);
      // ΧΩΡΙΣ ×12/ΜΗΝΕΣ (05.10.2026). Εδώ γραφόταν `expenses × 12 / μήνες`, όπου
      // το `expenses` ήταν ΗΔΗ όλο το έτος μαζί με τα προγραμματισμένα: στο demo
      // 10.159,70€ γίνονταν ≈12.192€. Οι δαπάνες έτους είναι ό,τι καταχωρήθηκε.
      const annualExpenses = Math.round(yExp.total);
      const expensesYear = yExp.total;
      return {
        id: p.id, name: p.name, typeLabel: propertyTypeLabel(p.prop_type) || 'Ακίνητο', typeKey: p.prop_type ?? null, statusKey: readStatus(p as StatusRow), mode, statusLabel: declaredStatus,
        revenue, expenses, expensesYear, net: revenue - expenses, revenueEstimated, staysUnresolved, rentExpected,
        occupancy, overbooked, nights, availableDays: occ.availableDays, unpaid, tasks: openTasks, owed, uncollected,
        value: p.value || 0, annualRevenue, annualExpenses, leased: isLease(fi.status),
      };
    });
  }, [properties, stays, bills, exp, rentByTenant, rentPays, chk, uncollectedOf, year, today, monthsElapsed]);

  // Ακίνητο εκτός μίσθωσης (κενό, ιδιοχρησία, προς πώληση) δεν έχει ρυθμό
  // εσόδων: μέσα στον μέσο έριχνε την απόδοση με την αξία και τις δαπάνες του.
  const agg = useMemo(() => portfolioReturns(rows.map(r => ({ value: r.value, annualRevenue: r.annualRevenue, annualExpenses: r.annualExpenses, leased: r.leased }))), [rows]);
  /** Πόσα από τα ακίνητα που μετρούν στην απόδοση μπαίνουν με εκτιμώμενα έσοδα. */
  const estimatedValued = rows.filter(r => r.value > 0 && r.leased && r.revenueEstimated).length;
  /** Ακίνητα με αξία που ΔΕΝ μπαίνουν στην απόδοση επειδή δεν νοικιάζονται. */
  const unleasedValued = rows.filter(r => r.value > 0 && !r.leased).length;

  const sorted = useMemo(() => {
    const dir = asc ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, 'el') * dir;
      const av = sort === 'occupancy' ? (a.occupancy ?? -1) : a[sort];
      const bv = sort === 'occupancy' ? (b.occupancy ?? -1) : b[sort];
      return (av - bv) * dir;
    });
  }, [rows, sort, asc]);

  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0);
  const totalExpenses = rows.reduce((s, r) => s + r.expenses, 0);
  /** Πόσα ακίνητα έχουν ανεξόφλητο ποσό: για τον διαχειριστή, το πλήθος που κρίνει. */
  const owingProps = rows.filter(r => r.owed > 0).length;
  // Η στήλη των εργασιών υπάρχει μόνο όταν έχει περιεχόμενο: διακόσιες παύλες
  // είναι θόρυβος, όχι πληροφορία.
  const anyTasks = rows.some(r => r.tasks > 0);
  // Πόσα ευρώ οφείλονται σε ΟΛΟ το χαρτοφυλάκιο — το νούμερο που κρίνει τι κάνεις σήμερα.
  const totalOwed = rows.reduce((s, r) => s + r.owed, 0);
  // ΑΝΕΙΣΠΡΑΚΤΑ ΕΝΟΙΚΙΑ ΣΕ ΕΥΡΩ (30/12/2026). Με 66 απλήρωτες δόσεις η σύνοψη έγραφε
  // «Ανεξόφλητες 0,00€» και τα ενοίκια φαίνονταν μόνο ως πλήθος πάνω σε κουμπί.
  const totalUncollected = uncollectedOf.total;
  const lateRentProps = rows.filter(r => r.uncollected > 0).length;
  const uncollectedLabel = PO ? PO.uncollected : CASH_LABELS.owedToMe;
  const totalTasks = chk.filter(c => properties.some(p => p.id === c.property_id)).length;
  const shortRows = rows.filter(r => r.occupancy != null);
  // ═══ ΝΥΧΤΕΣ ΔΙΑ ΔΙΑΘΕΣΙΜΕΣ ΗΜΕΡΕΣ, ΟΧΙ ΜΕΣΟΣ ΟΡΟΣ ΠΟΣΟΣΤΩΝ (κύμα 1) ════════
  // Ο μέσος όρος έδινε στο στούντιο με δύο διαθέσιμους μήνες το ίδιο βάρος με
  // το διαμέρισμα με δώδεκα. Η πληρότητα του συνόλου είναι Σνύχτες / Σημέρες,
  // σε ακέραιο ποσοστό (lib/stays/occupancy.ts, `fpWhole`).
  const avgOcc = portfolioOccupancy(shortRows);
  // ΠΕΝΤΕ ΠΛΑΚΙΔΙΑ ΑΦΗΝΟΥΝ ΕΝΑ ΜΟΝΟ ΤΟΥ. Με πληρότητα και ανείσπρακτα μαζί, οι ανεξόφλητες
  // γράφονται κάτω από τις δαπάνες, όπου ανήκουν: δύο γεμάτες σειρές, καμία τρίτη.
  const foldOwed = totalUncollected > 0 && totalOwed > 0 && avgOcc != null;
  // Πόσα ακίνητα δείχνουν εκτίμηση αντί για καταγεγραμμένη είσπραξη.
  const estimatedRows = rows.filter(r => r.revenueEstimated);

  const toggleSort = (key: SortKey) => { if (sort === key) setAsc(a => !a); else { setSort(key); setAsc(key === 'name'); } };

  // Κάθε νούμερο λέει από πού βγήκε — αλλιώς ο ιδιοκτήτης δεν ξέρει τι υπογράφει.
  const revenueTitle = (r: Row): string | undefined =>
    r.mode === 'short'
      ? (PO ? PO.declarableGrossFromThe(r.staysUnresolved > 0 ? ` ${r.staysUnresolved} ${r.staysUnresolved === 1 ? 'stay has' : 'stays have'} an unclear amount (older entries), so the total is an estimate.` : '') : `Δηλωτέα ακαθάριστα από τις καταχωρημένες διαμονές του έτους: τι πλήρωσαν οι επισκέπτες μείον το τέλος ανθεκτικότητας. Ίδιο νούμερο με τις «Τιμές» και με το Ε2.${r.staysUnresolved > 0 ? ` ${r.staysUnresolved} ${r.staysUnresolved === 1 ? 'διαμονή έχει' : 'διαμονές έχουν'} απροσδιόριστο ποσό (ιστορικές καταχωρήσεις), οπότε το σύνολο είναι εκτίμηση.` : ''}`)
      : r.revenueEstimated
        ? (PO ? PO.anEstimateNotMoney(monthsElapsed, monthsElapsed === 1 ? 'month' : 'months', year) : `Εκτίμηση, όχι είσπραξη: μηνιαίο ενοίκιο × ${monthsElapsed} ${monthsElapsed === 1 ? 'μήνας' : 'μήνες'} που πέρασαν. Δεν υπάρχει καμία καταχωρημένη δόση ενοικίου για το ${year}.`)
        : r.mode === 'long'
          ? (r.rentExpected > 0
            ? (PO ? PO.receivedOfDueTo(fe(r.revenue), fe(r.rentExpected)) : `Εισπράχθηκαν ${fe(r.revenue)} από ${fe(r.rentExpected)} δεδουλευμένα ως σήμερα, βάσει των δόσεων που έχεις καταχωρήσει.`)
            : (PO ? PO.fromTheRentInstallments : 'Από τις δόσεις ενοικίου που έχεις καταχωρήσει και έχουν σημανθεί ως εισπραγμένες.'))
          : undefined;

  const occupancyTitle = (r: Row): string | undefined =>
    r.occupancy == null ? undefined
      : (PO ? PO.nightsInAvailableDays(r.nights, r.availableDays, r.overbooked ? ' The nights exceed the available days: somewhere two bookings fall on the same night.' : '') : `${r.nights} νύχτες σε ${r.availableDays} διαθέσιμες ημέρες· ο ίδιος υπολογισμός με την «Πληρότητα» της Επισκόπησης. Διαθέσιμες = οι μήνες από την πρώτη ως την τελευταία κράτηση του έτους.${r.overbooked ? ' Οι νύχτες ξεπερνούν τις διαθέσιμες ημέρες: κάπου δύο κρατήσεις πέφτουν στην ίδια νύχτα.' : ''}`);

  // ── Μαζική επιλογή ──────────────────────────────────────────────────────
  const allSelected = rows.length > 0 && selected.size === rows.length;
  const toggleSelect = (id: string) => setSelected(p => { return toggleIn(p, id); });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map(r => r.id)));
  const clearSelection = () => setSelected(new Set());

  // Μία εργασία ανά επιλεγμένο ακίνητο — ίδια πεδία με το insert του TabChecklist.
  const createBulkTask = async () => {
    const desc = bulkDesc.trim();
    if (!desc || selected.size === 0) return;
    setBulkSaving(true);
    const inserts = [...selected].map(pid => ({
      property_id: pid, user_id: userId, description: desc, category: bulkCat,
      priority: bulkPriority, recurring: 'none', status: 'pending', completed: false,
      note: null as string | null, estimated_cost: 0, actual_cost: 0, sort_order: 0,
    }));
    const { error } = await checklist.addMany(supabase, inserts);
    setBulkSaving(false);
    if (error) { notifyError((PO && ER ? ER.failed(PO.theTaskWasnT, error) : failed('Η εργασία δεν προστέθηκε', error))); return; }
    const n = inserts.length;
    setShowBulk(false); setBulkDesc(''); clearSelection();
    notifyOk((PO ? PO.taskAddedTo(n, n === 1 ? 'property' : 'properties') : `Η εργασία προστέθηκε σε ${n} ${n === 1 ? 'ακίνητο' : 'ακίνητα'}`));
  };

  // ── Καταστάσεις ιδιοκτήτη ───────────────────────────────────────────────
  const ownerByProp = useMemo(() => {
    const m = new Map<string, string | null>();
    propOwners.forEach(p => m.set(p.id, p.client_id));
    return m;
  }, [propOwners]);
  const clientName = useMemo(() => {
    const m = new Map<string, string>();
    clients.forEach(c => m.set(c.id, c.full_name));
    return m;
  }, [clients]);

  const ownerClients = useMemo(() => clients.filter(c => c.type === 'owner').sort((a, b) => a.full_name.localeCompare(b.full_name, 'el')), [clients]);
  const selectedOwner = useMemo(() => {
    const ids = new Set([...selected].map(id => ownerByProp.get(id) ?? null));
    return ids.size === 1 ? [...ids][0] : null;
  }, [selected, ownerByProp]);
  const ownerNameOf = (id: string): string | null => clientName.get(ownerByProp.get(id) ?? '') ?? null;

  const NO_OWNER = '__none__';
  interface OwnerGroup { id: string; name: string; rows: Row[]; revenue: number; expenses: number; net: number; }
  const owners: OwnerGroup[] = useMemo(() => {
    const groups = new Map<string, OwnerGroup>();
    rows.forEach(r => {
      const cid = ownerByProp.get(r.id) || null;
      const key = cid || NO_OWNER;
      const name = cid ? (clientName.get(cid) || 'Ιδιοκτήτης') : 'Χωρίς ιδιοκτήτη';
      const g = groups.get(key) || { id: key, name, rows: [], revenue: 0, expenses: 0, net: 0 };
      g.rows.push(r); g.revenue += r.revenue; g.expenses += r.expenses; g.net += r.net;
      groups.set(key, g);
    });
    return [...groups.values()].sort((a, b) =>
      a.id === NO_OWNER ? 1 : b.id === NO_OWNER ? -1 : a.name.localeCompare(b.name, 'el'));
  }, [rows, ownerByProp, clientName]);

  const stmt = useMemo(() => owners.find(o => o.id === stmtOwner) || owners[0], [owners, stmtOwner]);

  const openStatements = () => { if (!stmtOwner && owners.length) setStmtOwner(owners[0].id); setShowStatements(true); };

  // Η ΣΗΜΑΝΣΗ ΤΑΞΙΔΕΥΕΙ ΜΑΖΙ ΜΕ ΤΟ ΝΟΥΜΕΡΟ. Ό,τι φεύγει από την οθόνη —
  // εκτύπωση, CSV, υπογεγραμμένο PDF — λέει ποια ποσά είναι εκτίμηση και γιατί.
  // Διαφορετικά η προειδοποίηση μένει σε μια οθόνη που ο παραλήπτης (τράπεζα,
  // λογιστής) δεν είδε ποτέ και κρίνει με βάση ποσό που δεν εισπράχθηκε.
  // ΔΥΟ ΔΙΑΦΟΡΕΤΙΚΟΙ ΛΟΓΟΙ, ΔΥΟ ΔΙΑΦΟΡΕΤΙΚΕΣ ΠΡΟΤΑΣΕΙΣ. Το σημείωμα έλεγε σε
  // κάθε περίπτωση «δεν υπάρχει καμία καταχωρημένη δόση ενοικίου» — ψέμα για
  // βραχυχρόνιο ακίνητο, που δεν έχει δόσεις ενοικίου εξ ορισμού. Σε κείμενο
  // που τυπώνεται σε υπογεγραμμένο έγγραφο, μια ανακριβής εξήγηση είναι
  // χειρότερη από καμία: ο λογιστής ψάχνει δόσεις που δεν υπήρξαν ποτέ.
  const estimateNote = (rs: Row[]): string | null => {
    const longEst = rs.filter(r => r.revenueEstimated && r.mode === 'long');
    const shortEst = rs.filter(r => r.revenueEstimated && r.mode === 'short');
    const parts: string[] = [];
    if (longEst.length) parts.push(`Εκτίμηση, όχι είσπραξη: για ${longEst.map(r => r.name).join(', ')} δεν υπάρχει καμία καταχωρημένη δόση ενοικίου για το ${year}. Τα ποσά αυτά προκύπτουν από το μηνιαίο ενοίκιο επί τους μήνες που πέρασαν και ΔΕΝ αντιστοιχούν σε καταγεγραμμένη είσπραξη.`);
    if (shortEst.length) parts.push(`Απροσδιόριστη βάση ποσού: για ${shortEst.map(r => `${r.name} (${r.staysUnresolved})`).join(', ')} υπάρχουν διαμονές καταχωρημένες πριν η εφαρμογή ξεχωρίσει τα ακαθάριστα από την καθαρή είσπραξη, οπότε δεν είναι βέβαιο αν το ποσό είναι τι πλήρωσε ο επισκέπτης ή τι εισπράχθηκε.`);
    if (!parts.length) return null;
    return `${parts.join(' ')} Τα ποσά αυτά φέρουν την ένδειξη «εκτίμηση».`;
  };

  const exportStatement = () => {
    if (!stmt) return;
    const head = ['Ακίνητο', 'Έσοδα ως σήμερα', 'Βάση εσόδων', 'Δαπάνες ως σήμερα', 'Καθαρό ως σήμερα'];
    // Η γραμμή ΣΥΝΟΛΟ δεν γράφεται εδώ — ο κοινός exporter τη βάζει ως ζωντανό
    // SUM. Γραμμένη και στα δύο σημεία, θα μετριόταν δύο φορές.
    const lines: (string | number)[][] = stmt.rows.map(r => [r.name, r.revenue, revenueBasis(r), r.expenses, r.net]);
    downloadTableXlsx(`Κατάσταση ${stmt.name} ${year}`, {
      title: 'Κατάσταση ιδιοκτήτη', subject: `${stmt.name} · ${year}`, headers: head, rows: lines,
    });
  };

  // Η ΚΑΤΑΣΤΑΣΗ ΙΔΙΟΚΤΗΤΗ ΧΤΙΖΟΤΑΝ ΔΥΟ ΦΟΡΕΣ, ΜΕ ΔΥΟ ΚΟΥΜΠΙΑ ΔΙΠΛΑ-ΔΙΠΛΑ.
  // Το «Εκτύπωση / PDF» έβγαζε HTML στο παράθυρο εκτύπωσης: ίδιος πίνακας, ίδιο
  // σημείωμα εκτίμησης, ίδια δήλωση αποποίησης — αλλά χωρίς αριθμό εγγράφου και
  // χωρίς QR, δηλαδή χαρτί που κανείς δεν μπορεί να επαληθεύσει. Ο ιδιοκτήτης
  // διάλεγε ανάμεσα σε δύο κουμπιά για το ίδιο έγγραφο, με μόνη διαφορά ότι το
  // ένα παρήγαγε κάτι λιγότερο. Έμεινε το επίσημο· τίποτα δεν χάθηκε.
  // Επίσημο true-PDF της κατάστασης ιδιοκτήτη: αληθινό vector PDF με αριθμό
  // εγγράφου και QR επαλήθευσης, καταχωρημένο στο μητρώο (/verify/<id>).
  const officialStatement = async () => {
    if (!stmt || genOfficial) return;
    const isOwner = stmt.id !== NO_OWNER;
    const ownerLabel = isOwner ? stmt.name : 'Χαρτοφυλάκιο ακινήτων';
    const subtitle = `Έσοδα & δαπάνες ${year} · ${stmt.rows.length} ${stmt.rows.length === 1 ? 'ακίνητο' : 'ακίνητα'}`;
    setGenOfficial(true);
    try {
      const note = estimateNote(stmt.rows);
      const sections: PdfSection[] = [
        {
          type: 'table', title: 'Ανάλυση ανά ακίνητο',
          head: ['Ακίνητο', 'Έσοδα ως σήμερα', 'Δαπάνες ως σήμερα', 'Καθαρό ως σήμερα'], align: ['l', 'r', 'r', 'r'],
          rows: stmt.rows.map(r => [r.name, pEur(r.revenue) + (r.revenueEstimated ? ' (εκτίμηση)' : ''), pEur(r.expenses), pSigned(r.net)]),
          result: ['Σύνολο', pEur(stmt.revenue), pEur(stmt.expenses), pSigned(stmt.net)],
        },
      ];
      if (note) sections.push({ type: 'note', title: 'Προέλευση των εσόδων', text: note });
      const issued = await issueDocument(supabase, {
        docType: 'Κατάσταση ιδιοκτήτη',
        subject: ownerLabel,
        period: `Χρήση ${year}`,
        // Το μητρώο κρατά ΚΑΙ πόσα ακίνητα βγήκαν με εκτίμηση: αν κάποιος
        // επαληθεύσει το έγγραφο αργότερα, πρέπει να ξέρει τι ακριβώς υπογράφηκε.
        summary: { properties: stmt.rows.length, netTotal: stmt.net, estimatedRevenue: stmt.rows.filter(r => r.revenueEstimated).length },
      });
      const model: PdfReportModel = {
        branding, docType: 'Κατάσταση ιδιοκτήτη',
        title: isOwner ? stmt.name : 'Κατάσταση ιδιοκτήτη',
        subtitle,
        meta: { id: issued.id, issuedAt: issued.issuedAt, verifyUrl: issued.verifyUrl, checksum: issued.checksum, note: `Χρήση ${year}` },
        sections,
        disclaimer: 'Η παρούσα κατάσταση έχει ενημερωτικό χαρακτήρα. Δεν αποτελεί επίσημο φορολογικό ή λογιστικό έγγραφο. Επιβεβαίωσε τα ποσά με τον λογιστή.',
      };
      await generateReportPdf(model, `Κατάσταση_ιδιοκτήτη_${year}`);
    } catch { notifyError(failed(MSG.pdf)); }
    finally { setGenOfficial(false); }
  };

  const fieldStyle: CSSProperties = { width: '100%', padding: '10px 16px', borderRadius: T.radius.xs, border: '1px solid var(--border-control)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontFamily: T.font.sans, fontSize: 14, outline: 'none' };

  const exportCsv = () => {
    const head = ['Ακίνητο', 'Τύπος', 'Κατάσταση', 'Έσοδα ως σήμερα', 'Βάση εσόδων', 'Δαπάνες ως σήμερα', `${NET_LABELS.el.preTax} ως σήμερα`, 'Πληρότητα %', 'Διαθέσιμες ημέρες', 'Νύχτες', `${CASH_LABELS.owedToMe} (€)`, UNPAID_LABEL, `${UNPAID_LABEL} (€)`, navLabel('checklist')];
    const lines: (string | number)[][] = sorted.map(r => [r.name, r.typeLabel, r.statusLabel, r.revenue, revenueBasis(r), r.expenses, r.net, r.occupancy ?? '', r.occupancy != null ? r.availableDays : '', r.nights, r.uncollected, r.unpaid, r.owed, r.tasks]);
    downloadTableXlsx(`Χαρτοφυλάκιο ${year}`, {
      title: 'Χαρτοφυλάκιο', subject: String(year), headers: head, rows: lines,
    });
  };

  if (loading) return (
    <div>
      <PageTitle title={PO ? PO.portfolio : 'Χαρτοφυλάκιο'} sub={PO ? PO.sub : SUB} />
      <SkeletonKPIs n={4} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{[0, 1, 2, 3].map(i => <Skeleton key={i} h={54} />)}</div>
    </div>
  );

  if (!properties.length) return (
    <div>
      <PageTitle title={PO ? PO.portfolio : 'Χαρτοφυλάκιο'} sub={PO ? PO.sub : SUB} />
      <EmptyState icon={<Building2 size={20} />} title={PO ? PO.noPropertiesYet : 'Κανένα ακίνητο ακόμη'} hint={PO ? PO.addYourFirstProperty : 'Με το πρώτο ακίνητο, εδώ φαίνεται η συγκεντρωτική εικόνα.'} />
    </div>
  );

  return (
    <div className="pf-head">
      {/* ═══ ΔΥΟ ΚΟΥΜΠΙΑ, ΟΧΙ ΤΡΙΑ ΣΕ ΣΤΗΛΗ (17/11/2026) ═══════════════════════
          Στο τηλέφωνο οι τρεις ενέργειες έπεφταν σε τρεις σειρές πλήρους
          πλάτους: 150 εικονοστοιχεία κουμπιών πριν από τον πρώτο αριθμό. Οι
          δύο σπάνιες (καταστάσεις ιδιοκτήτη, Excel) μπαίνουν στο «Περισσότερα»,
          όπως στις Επαφές· η είσπραξη μένει η μία μπλε ενέργεια. */}
      <PageTitle title={PO ? PO.portfolio : 'Χαρτοφυλάκιο'} sub={(PO ? PO.countYear(properties.length, properties.length === 1 ? 'property' : 'properties', year) : `${properties.length} ${properties.length === 1 ? 'ακίνητο' : 'ακίνητα'} · ${year}`) + (totalTasks > 0 ? (PO ? PO.tasksAfter(' · ', totalTasks, totalTasks === 1 ? 'to-do' : 'to-dos') : ` · ${totalTasks} ${totalTasks === 1 ? 'εκκρεμότητα' : 'εκκρεμότητες'}`) : '')}
        right={<>
          <ActionMenu label={PO ? PO.more : 'Περισσότερα'} items={[
            { key: 'statements', label: (PO ? PO.ownerStatements : 'Καταστάσεις ιδιοκτήτη'), description: (PO ? PO.incomeExpensesAndNet : 'Έσοδα, δαπάνες και καθαρό ανά ιδιοκτήτη, σε PDF ή Excel.'), icon: <FileText size={15} aria-hidden="true" />, onClick: openStatements },
            { key: 'xlsx', label: (PO ? PO.exportToExcel : 'Εξαγωγή σε Excel'), description: (PO ? PO.thePropertyTableFor : 'Ο πίνακας των ακινήτων, για υπολογιστικό φύλλο.'), icon: <Download size={15} aria-hidden="true" />, onClick: exportCsv },
          ]} />
          {/* ΤΟ ΚΟΥΜΠΙ ΥΠΑΡΧΕΙ ΜΟΝΟ ΟΤΑΝ ΕΧΕΙ ΤΙ ΝΑ ΓΡΑΨΕΙ. Χωρίς δόση που να
              μπορεί να καταχωρηθεί σήμερα, θα ήταν ψεύτικη υπόσχεση — και το
              πλήθος λέγεται πάνω του, ώστε να ξέρει ο ιδιοκτήτης τι θα δει
              πριν το πατήσει. Το πλήθος δένεται με την τελευταία λέξη. */}
          {collectable.length > 0 && (
            <Btn variant="primary" onClick={() => setCollecting(true)}>
              {(PO ? PO.collectRent(collectable.length) : `Είσπραξη ενοικίων\u00a0·\u00a0${collectable.length}`)}
            </Btn>
          )}
        </>} />

      {/* ΤΟ ΠΑΡΑΘΥΡΟ ΠΡΟΣΑΡΤΑΤΑΙ ΟΤΑΝ ΑΝΟΙΓΕΙ, ώστε η ημερομηνία και ο τρόπος
          είσπραξης να ξαναπαίρνουν τις προεπιλογές τους κάθε φορά. Το ακίνητο
          και η μίσθωση δεν δίνονται από εδώ: κάθε δόση κουβαλά τα δικά της. */}
      {collecting && (
        <RentReceived
          onClose={() => setCollecting(false)}
          lines={collectable}
          supabase={supabase}
          propertyId={null}
          tenantId={null}
          leaseViaBank={collectViaBank}
          today={athensToday()}
          onSaved={() => { void load(); }}
        />
      )}

      {/* ═══ ΜΙΑ ΣΥΝΟΨΗ ΑΝΤΙ ΓΙΑ ΤΕΣΣΕΡΑ ΙΣΑ ΓΚΡΙ ΠΛΑΚΙΔΙΑ (17/11/2026) ════════
          Τέσσερις ισότιμοι αριθμοί δεν έλεγαν ποιος μετράει. Τώρα, όπως στους
          Ενοικιαστές και στον Προϋπολογισμό: το καθαρό είναι ο κύριος αριθμός
          και τα υπόλοιπα γραμμές με εικονίδιο. Χρώμα μόνο όπου υπάρχει
          κατάσταση: οι εκκρεμότητες παίρνουν τον τόνο προσοχής όταν υπάρχουν
          ανοιχτά ποσά. Η πληρότητα δεν εμφανίζεται χωρίς βραχυχρόνια. */}
      {/* ΚΑΝΕΝΑ ΠΟΣΟ ΔΕΝ ΚΟΒΕΤΑΙ (στιγμιότυπο ιδιοκτήτη, 23/11/2026): στα 390 το
          «1.270.200,00€» ακουμπούσε την άκρη του πλακιδίου. Το CSS μικραίνει τα
          ποσά όσο χρειάζεται για να χωρέσει το μακρύτερο (`--pf-chars`), όλα στο
          ίδιο μέγεθος, πάντα ολόκληρα, με τα λεπτά τους. */}
      <section className="tn-sum pf-sum" aria-label={PO ? PO.portfolioSummary : 'Σύνοψη χαρτοφυλακίου'}
        style={{ ['--pf-chars' as string]: Math.max(eur(totalRevenue).length, eur(totalExpenses).length, eur(totalOwed).length, eur(totalUncollected).length, avgOcc != null ? fpWhole(avgOcc).length : 0) }}>
        <div className="tn-sum-hero">
          {/* Η ΓΕΦΥΡΑ ΠΡΟΣ ΤΟ ΑΛΛΟ «ΚΑΘΑΡΟ» (εύρημα 18): η Επισκόπηση δείχνει άλλη
              βάση και άλλο διάστημα. Πίσω από το ⓘ, που ανοίγει και με δάχτυλο: ως
              γραμμή κάτω από το ποσό ψήλωνε τη σύνοψη κατά 40px στα 375 και η
              καρτέλα περνούσε τη βάση του e2e:vertical. */}
          <div className="tn-sum-label">{PO ? PO.netToDate(year) : NET_LABELS.el.preTaxToDate(year)}<InfoHint>{PO ? PO.netOtherBasis : NET_LABELS.el.otherBasis}</InfoHint></div>
          <div className="tn-sum-big">{eur(totalRevenue - totalExpenses)}</div>
        </div>
        <div className="tn-sum-rows">
          {/* «ΩΣ ΣΗΜΕΡΑ», ΓΙΑΤΙ ΛΙΓΟ ΠΙΟ ΚΑΤΩ ΥΠΑΡΧΟΥΝ «ΕΤΗΣΙΑ ΕΣΟΔΑ»: το ένα είναι
              ό,τι μπήκε ως σήμερα, το άλλο ο ρυθμός σε ετήσια βάση. */}
          <div className="tn-sum-row">
            <span className="tn-sum-name">{PO ? PO.income : 'Έσοδα'}</span>
            <span className="pf-sum-line"><span className="tn-sum-val">{eur(totalRevenue)}</span><small className={'pf-sum-note' + (estimatedRows.length ? '' : ' pf-opt')}>{estimatedRows.length ? (PO ? PO.withAnEstimate(estimatedRows.length, estimatedRows.length === 1 ? 'property' : 'properties') : `${estimatedRows.length} ${estimatedRows.length === 1 ? 'ακίνητο' : 'ακίνητα'} με εκτίμηση`) : (PO ? PO.rentReceivedAndStays : 'εισπράξεις και διαμονές')}</small></span>
          </div>
          <div className="tn-sum-row" data-tone={foldOwed ? 'warning' : undefined}>
            <span className="tn-sum-name">{PO ? PO.expenses : 'Δαπάνες'}</span>
            <span className="pf-sum-line"><span className="tn-sum-val">{eur(totalExpenses)}</span><small className={'pf-sum-note' + (foldOwed ? '' : ' pf-opt')}>{foldOwed ? `${PO ? PO.unpaid : UNPAID_LABEL} ${eur(totalOwed)}` : PO ? PO.toDate : 'ως σήμερα'}</small></span>
          </div>
          {avgOcc != null && (
            // ΤΙ ΜΕΤΡΑ ΤΟ ΠΟΣΟΣΤΟ, ΣΤΗΝ ΕΤΙΚΕΤΑ (εύρημα 17). Σκέτο «Πληρότητα» δίπλα
            // σε γραμμές που γράφουν «Δεν ισχύει» διαβαζόταν ως πληρότητα όλου
            // του χαρτοφυλακίου· μετρά μόνο τα βραχυχρόνια με διαμονές.
            <div className="tn-sum-row">
              <span className="tn-sum-name">{PO ? PO.shortOccupancy : 'Πληρότητα'}</span>
              <span className="pf-sum-line"><span className="tn-sum-val">{fpWhole(avgOcc)}</span><small className="pf-sum-note" title={PO ? PO.nightsOverDays : 'νύχτες στις διαθέσιμες ημέρες'}>{PO ? PO.shortCount(shortRows.length) : `σε ${shortRows.length} ${shortRows.length === 1 ? 'βραχυχρόνιο' : 'βραχυχρόνια'}`}</small></span>
            </div>
          )}
          {totalUncollected > 0 && (
            <div className="tn-sum-row" data-tone="warning">
              <span className="tn-sum-name">{uncollectedLabel}</span>
              <span className="pf-sum-line"><span className="tn-sum-val">{eur(totalUncollected)}</span><small className="pf-sum-note">{PO ? PO.across(lateRentProps, lateRentProps === 1 ? 'property' : 'properties') : `σε ${lateRentProps} ${lateRentProps === 1 ? 'ακίνητο' : 'ακίνητα'}`}</small></span>
            </div>
          )}
          {/* ΑΝΕΞΟΦΛΗΤΕΣ, ΟΧΙ «ΕΚΚΡΕΜΟΤΗΤΕΣ» (αξιολόγηση 2, Υ1). Η λέξη είναι το όνομα
              της καρτέλας των εργασιών· εδώ μετρούσε κυρίως απλήρωτους λογαριασμούς
              («934 · 68.400,00€ ανοιχτά»). Το ποσό είναι ο αριθμός, γιατί αυτό κρίνει
              τι κάνεις σήμερα· από κάτω, σε πόσα ακίνητα. */}
          {!foldOwed && (totalOwed > 0 || totalUncollected <= 0) && (
          <div className="tn-sum-row" data-tone={totalOwed > 0 ? 'warning' : undefined}>
            <span className="tn-sum-name">{PO ? PO.unpaid : UNPAID_LABEL}</span>
            <span className="pf-sum-line"><span className="tn-sum-val">{eur(totalOwed)}</span><small className={'pf-sum-note' + (totalOwed > 0 ? '' : ' pf-opt')}>{totalOwed > 0 ? (PO ? PO.across(owingProps, owingProps === 1 ? 'property' : 'properties') : `σε ${owingProps} ${owingProps === 1 ? 'ακίνητο' : 'ακίνητα'}`) : (PO ? PO.nothingOutstanding : 'κανένα ανοιχτό ποσό')}</small></span>
          </div>
          )}
        </div>
      </section>

      {/* Συγκεντρωτική απόδοση χαρτοφυλακίου (σταθμισμένη με την αξία) */}
      {agg.valuedCount > 0 && ((() => {
      // Ολοι οι αριθμοί της κάρτας στο ίδιο μέγεθος, όσο χωράει ο μακρύτερος.
      // Ο λόγος είναι γραμμένος στο `KpiValue`: τέσσερα νούμερα σε τέσσερα
      // μεγέθη διαβάζονται ως τέσσερις βαθμίδες σημασίας, ενώ είναι ισότιμα.
      const aggWidest = Math.max(eur(agg.yieldValue).length, eur(agg.totalRevenue).length,
        fp(agg.grossYield).length, fp(agg.netYield).length);
      return (
        /* ΤΑ ΔΥΟ ΚΟΥΤΙΑ ΚΟΛΛΟΥΣΑΝ. Η κάρτα της απόδοσης κρατούσε κενό μόνο από
           ΠΑΝΩ της· ο πίνακας των ακινήτων από κάτω δεν κρατούσε κανένα, οπότε
           τα δύο περιγράμματα ακουμπούσαν και διαβάζονταν ως ένα σπασμένο
           κουτί. Ο χρήστης το φωτογράφισε. Ιδιο κενό πάνω και κάτω: η σελίδα
           έχει έναν ρυθμό, όχι δύο. */
        // ΟΙ ΑΡΙΘΜΟΙ ΤΗΣ ΑΠΟΔΟΣΗΣ ΣΤΑ 18, ΟΧΙ ΣΤΑ 24 (σχέδιο 6). Τέσσερα ποσά στο
        // μέγεθος του «Καθαρό ως σήμερα» από πάνω: πέντε αριθμοί-ήρωες σε μία
        // οθόνη. Ο ήρωας είναι ένας· αυτοί τον πλαισιώνουν (`.pf-yield`).
        <div className="card pf-yield" style={{ marginTop: 12, marginBottom: 12, padding: 16 }}>
          {/* ΟΤΑΝ ΜΕΣΑ ΣΤΟ ΠΟΣΟΣΤΟ ΥΠΑΡΧΕΙ ΕΚΤΙΜΗΣΗ, ΛΕΓΕΤΑΙ. Ακίνητο χωρίς καμία
              καταχωρημένη δόση μπαίνει με τον στόχο ενοικίου· η στήλη «Έσοδα
              έτους» το σημαίνει ήδη γραμμή-γραμμή και η σύνοψη δεν επιτρέπεται
              να το κρύψει πίσω από ένα δεκαδικό. */}
          {/* ΤΙ ΚΑΛΥΠΤΕΙ Ο ΑΡΙΘΜΟΣ, ΓΡΑΜΜΕΝΟ. Μόνο ακίνητα σε μίσθωση με
              καταχωρημένη αξία· όσα είναι κενά ή σε ιδιοχρησία μετριούνται
              χωριστά για να μη ψάχνει ο χρήστης γιατί λείπουν. */}
          <SecHdr label={PO ? PO.portfolioYield : 'Απόδοση χαρτοφυλακίου'} sub={(PO ? PO.annualizedRunRateEstimate(agg.valuedCount, agg.count, agg.count === 1 ? 'property' : 'properties', unleasedValued > 0 ? ` · ${unleasedValued} not leased ${unleasedValued === 1 ? 'doesn’t' : 'don’t'} count` : '', estimatedValued > 0 ? ` · ${estimatedValued} with estimated income` : '') : `Σε ετήσια βάση (εκτίμηση ρυθμού) · ${agg.valuedCount} από ${agg.count} ${agg.count === 1 ? 'ακίνητο' : 'ακίνητα'} σε μίσθωση με καταχωρημένη αξία${unleasedValued > 0 ? ` · ${unleasedValued} εκτός μίσθωσης δεν μετρά${unleasedValued === 1 ? '' : 'ούν'}` : ''}${estimatedValued > 0 ? ` · ${estimatedValued} με εκτιμώμενα έσοδα` : ''}`)} />
          {/* Τέσσερις δείκτες με `auto-fit` έβγαιναν 3+1 στα 768: ο τέταρτος
              μόνος του. Το `fixedCols` δίνει 2+2, γιατί διαλέγει διαιρέτη. */}
          {/* ΔΥΟ ΣΤΗΛΕΣ ΚΑΙ ΣΤΟ ΤΗΛΕΦΩΝΟ. Το γενικό δίχτυ των 420 έριχνε τους
              τέσσερις δείκτες σε τέσσερις σειρές: κάρτα 373 εικονοστοιχείων
              ανάμεσα στα πλακίδια και στον πίνακα των ακινήτων, μετρημένο σε
              Galaxy A. Είναι νούμερα, όχι πεδία φόρμας. */}
          <div {...fixedCols(4, 16, 'start', 'fc-xs-2')} style={{ ...fixedCols(4, 16, 'start').style, marginTop: 14 }}>
            {/* Η αξία που φαίνεται είναι η βάση των ποσοστών από κάτω: έσοδα ÷ αξία
                πρέπει να βγάζει τη μεικτή που γράφει η κάρτα. */}
            <Stat label={unleasedValued > 0 ? (PO ? PO.leasedValue : 'Αξία σε μίσθωση') : (PO ? PO.portfolioValue : 'Αξία χαρτοφυλακίου')} value={eur(agg.yieldValue)} chars={aggWidest} />
            <Stat label={PO ? PO.annualIncomeRunRate : 'Ετήσια έσοδα, εκτίμηση ρυθμού'} value={eur(agg.totalRevenue)} chars={aggWidest} />
            {/* ΔΥΟ ΔΕΚΑΔΙΚΑ, ΟΠΩΣ ΠΑΝΤΟΥ. Εγραφαν «6,7%» με ένα δεκαδικό, ενώ
                τρία πλακίδια πιο πάνω η μέση πληρότητα γράφει «19,50%» από τον
                κοινό μορφοποιητή. Στην ίδια οθόνη, δύο ακρίβειες για το ίδιο
                είδος μεγέθους: ο αναγνώστης δεν ξέρει ποια από τις δύο είναι
                στρογγυλεμένη. Το fp() δίνει πάντα δύο. */}
            <Stat label={PO ? PO.grossYield2 : 'Μεικτή απόδοση'} value={fp(agg.grossYield)} chars={aggWidest} />
            <Stat label={PO ? PO.netYield : YIELD_LABELS.net_pre_tax} value={fp(agg.netYield)} chars={aggWidest} />
          </div>
        </div>
      );
      })())}

      {/* ═══ ΠΙΝΑΚΑΣ ΑΝΑ ΑΚΙΝΗΤΟ, ΟΠΟΥ ΧΩΡΑ ═══════════════════════════════════
          Ο πίνακας έχει ελάχιστο πλάτος 720 και υπάρχει για να συγκρίνει
          ακίνητα μεταξύ τους. Κάτω από τα 900 κρύβεται και τη θέση του παίρνουν
          οι κάρτες από κάτω (globals.css, `.pf-cards`): η καρφωμένη στήλη
          κρατούσε το όνομα, αλλά στα 390 δεν άφηνε χώρο για κανένα ποσό. */}
      <div className="card pf-table-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="pf-table" style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', ['--pf-row-bg' as string]: 'var(--bg-surface)' } as CSSProperties}>
                <th className="pf-pin-1" style={{ width: 42, padding: '11px 0 11px 16px' }}>
                  <SelectBox checked={allSelected} indeterminate={selected.size > 0 && !allSelected} onChange={toggleAll} label={PO ? PO.selectAll : 'Επιλογή όλων'} />
                </th>
                <Th label={PO ? PO.property : 'Ακίνητο'} k="name" sort={sort} asc={asc} onSort={toggleSort} align="left" pin />
                <Th label={PO ? PO.status : 'Κατάσταση'} align="left" />
                <Th label={PO ? PO.income : 'Έσοδα'} k="revenue" sort={sort} asc={asc} onSort={toggleSort} />
                <Th label={PO ? PO.expenses : 'Δαπάνες'} align="right" />
                <Th label={PO ? PO.net : NET_LABELS.el.preTax} k="net" sort={sort} asc={asc} onSort={toggleSort} />
                <Th label={PO ? PO.occupancy : 'Πληρότητα'} k="occupancy" sort={sort} asc={asc} onSort={toggleSort} />
                {totalUncollected > 0 && <Th label={uncollectedLabel} k="uncollected" sort={sort} asc={asc} onSort={toggleSort} />}
                <Th label={PO ? PO.unpaid : UNPAID_LABEL} k="owed" sort={sort} asc={asc} onSort={toggleSort} />
                {anyTasks && <Th label={SH ? SH.nav.checklist : navLabel('checklist')} k="tasks" sort={sort} asc={asc} onSort={toggleSort} />}
                <th style={{ width: 40 }} />
              </tr>
            </thead>
            <tbody>
              {sorted.map(r => (
                <tr key={r.id} onClick={() => onSelectProperty(r.id)} className="portfolio-row"
                  style={{ borderBottom: '1px solid var(--border-subtle)', cursor: 'pointer',
                    background: selected.has(r.id) ? 'var(--accent-soft)' : undefined,
                    ['--pf-row-bg' as string]: selected.has(r.id) ? 'var(--accent-soft)' : 'var(--bg-surface)' } as CSSProperties}>
                  <td className="pf-pin-1" style={{ padding: '13px 0 13px 16px' }} onClick={e => e.stopPropagation()}>
                    <SelectBox checked={selected.has(r.id)} onChange={() => toggleSelect(r.id)} label={(PO ? PO.select(r.name) : `Επιλογή ${r.name}`)} />
                  </td>
                  <td className="pf-pin-2" style={{ padding: '13px 14px' }}>
                    <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>{r.name}</div>
                    {/* Χωρίς τελεία ανάμεσα: όταν τύλιγε, η τελεία άνοιγε τη δεύτερη γραμμή. */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 8, fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)' }}><span>{PO ? PO.typeOf(r.typeKey, r.typeLabel) : r.typeLabel}</span>{ownerNameOf(r.id) && <span>{ownerNameOf(r.id)}</span>}</div>
                  </td>
                  <td style={{ padding: '13px 14px' }}>
                    {/* Η κατάσταση είναι ΟΝΟΜΑ, όχι κρίση: το «Κενό» δεν είναι
                        χειρότερο από το «Μισθωμένο» σε ένα ακίνητο που μόλις
                        ανακαινίστηκε. Ίδιος ουδέτερος τόνος για όλες. */}
                    <StatusBadge r={r} onChange={onChangeStatus} />
                  </td>
                  <Num v={eur(r.revenue)} mark={r.revenueEstimated ? (PO ? PO.estimate : 'εκτίμηση') : undefined} title={revenueTitle(r)} />
                  <Num v={eur(r.expenses)} muted />
                  <Num v={eur(r.net)} bold />
                  {/* ΙΔΙΟ ΚΕΛΙ ΜΕ ΤΑ ΠΟΣΑ. Η πληρότητα είναι αριθμός στήλης όπως τα
                      έσοδα: δεξιά, tabular, ίδιο γέμισμα — όχι δικό της κουτί. */}
                  {r.occupancy != null
                    ? <Num v={fpWhole(r.occupancy)} title={occupancyTitle(r)} fact={{ name: 'occ-year', property: r.id }} />
                    : <td style={{ padding: '13px 14px', textAlign: 'right', fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)' }}>{r.mode === 'short' ? ABSENT_SHORT : (PO ? PO.nA : 'Δεν ισχύει')}</td>}
                  {totalUncollected > 0 && (
                    <td style={{ padding: '13px 14px', textAlign: 'right', fontFamily: T.font.num, fontSize: 12, color: 'var(--warning-on-container)', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{r.uncollected > 0 ? eur(r.uncollected) : null}</td>
                  )}
                  <td style={{ padding: '13px 14px', textAlign: 'right' }}>
                    {r.owed > 0
                      ? (
                        // ΤΟ ΠΛΗΘΟΣ ΚΑΙ ΤΟ ΠΟΣΟ ΜΑΖΙ. Το σκέτο «3» δεν λέει αν το
                        // ακίνητο χρωστά 60€ ή 1.800€: αυτή είναι όλη η διαφορά
                        // στο τι θα κάνει ο ιδιοκτήτης σήμερα το πρωί.
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}
                              title={(PO ? PO.unpaidCount(r.unpaid, r.unpaid === 1 ? 'unpaid' : 'unpaid', fe(r.owed)) : `${r.unpaid} ${r.unpaid === 1 ? 'ανεξόφλητη' : 'ανεξόφλητες'}, ${fe(r.owed)}`)}>
                          <span className="pf-pending" data-tone="warning">{r.unpaid}</span>
                          <span style={{ fontFamily: T.font.num, fontSize: 12, color: 'var(--warning-on-container)', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{fe(r.owed)}</span>
                        </span>
                      )
                      : <span style={{ fontFamily: T.font.sans, fontSize: 12, color: 'var(--text-tertiary)' }}>{PO ? PO.none : 'Καμία'}</span>}
                  </td>
                  {anyTasks && (
                    <td style={{ padding: '13px 14px', textAlign: 'right' }}>
                      {r.tasks > 0
                        ? <span className="pf-pending" title={(PO ? PO.overdueOrUrgent(r.tasks, r.tasks === 1 ? 'to-do' : 'to-dos') : `${r.tasks} ${r.tasks === 1 ? 'ανοιχτή εκκρεμότητα' : 'ανοιχτές εκκρεμότητες'}`)}>{r.tasks}</span>
                        // ΤΙΠΟΤΑ ΑΝΤΙ ΓΙΑ «ΚΑΜΙΑ» (benchmark αισθητικής #19, 21/12/2026): η στήλη
                        // διαβάζεται ως πίνακας κατάστασης· μόνο ό,τι θέλει προσοχή γράφεται.
                        : null}
                    </td>
                  )}
                  <td style={{ padding: '13px 14px', textAlign: 'right' }}>
                    <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* ═══ ΚΑΤΩ ΑΠΟ ΤΑ 900, ΚΑΡΤΑ ΑΝΑ ΑΚΙΝΗΤΟ ═══════════════════════════════
          Η καρφωμένη στήλη δεν έφτανε: στα 390 φαίνονταν μόνο το όνομα και η
          κατάσταση, με το «6.480,0…» κομμένο στην άκρη. Στα 820 κόβονταν
          επικεφαλίδες και το ποσό των εκκρεμών. Η σύγκριση δεν χάνεται: κάθε
          κάρτα έχει τα ίδια τρία ποσά στην ίδια θέση, οπότε διαβάζονται κάθετα.
          Η ταξινόμηση που διάλεξες στον πίνακα ισχύει και εδώ. */}
      <div className="pf-cards">
        {sorted.map(r => (
          <RecordCard key={r.id} onOpen={() => onSelectProperty(r.id)} openLabel={(PO ? PO.open(r.name, [r.uncollected > 0 ? `${PO.uncollected} ${eur(r.uncollected)}` : null, r.owed > 0 ? `${PO.unpaid} ${eur(r.owed)}` : null, r.tasks > 0 ? `${r.tasks} ${r.tasks === 1 ? 'to-do' : 'to-dos'}` : null, r.uncollected <= 0 && r.owed <= 0 && r.tasks === 0 ? 'Nothing open' : null, r.occupancy != null ? `Occupancy ${fpWhole(r.occupancy)}` : null].filter(Boolean).join(' · ')) : `Άνοιγμα ${r.name}: ${[
                r.uncollected > 0 ? `${CASH_LABELS.owedToMe} ${eur(r.uncollected)}` : null,
                r.owed > 0 ? `${UNPAID_LABEL} ${eur(r.owed)}` : null,
                r.tasks > 0 ? `${r.tasks} ${r.tasks === 1 ? 'εκκρεμότητα' : 'εκκρεμότητες'}` : null,
                r.uncollected <= 0 && r.owed <= 0 && r.tasks === 0 ? 'Τίποτα ανοιχτό' : null,
                r.occupancy != null ? `Πληρότητα ${fpWhole(r.occupancy)}` : null,
              ].filter(Boolean).join(' · ')}`)}
            lead={<SelectBox checked={selected.has(r.id)} onChange={() => toggleSelect(r.id)} label={(PO ? PO.select2(r.name) : `Επιλογή ${r.name}`)} />}
            title={r.name}
            sub={<span style={{ ...TT.caption }}>{[PO ? PO.typeOf(r.typeKey, r.typeLabel) : r.typeLabel, ownerNameOf(r.id)].filter(Boolean).join(' · ')}</span>}
            badges={<StatusBadge r={r} onChange={onChangeStatus} />}>
            <StatStrip items={[
              { label: r.revenueEstimated ? (PO ? PO.incomeEstimate : 'Έσοδα, εκτίμηση') : (PO ? PO.income : 'Έσοδα'), value: eur(r.revenue), title: revenueTitle(r) },
              { label: (PO ? PO.expenses : 'Δαπάνες'), value: eur(r.expenses) },
              { label: (PO ? PO.net : NET_LABELS.el.preTaxCell), title: PO ? undefined : NET_LABELS.el.preTax, value: eur(r.net), strong: true },
            ]} />
            {/* ΟΙ ΔΥΟ ΣΤΗΛΕΣ ΠΟΥ ΕΛΕΙΠΑΝ ΑΠΟ ΤΗΝ ΚΑΡΤΑ. Ο πίνακας του υπολογιστή
                έχει «Ανεξόφλητες» και «Πληρότητα»· στο τηλέφωνο η κάρτα έδειχνε
                μόνο τα τρία ποσά και τίποτα δεν έλεγε ότι πατιέται. */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, ...TT.caption }}>
              {/* ΜΙΑ ΗΣΥΧΗ ΣΕΙΡΑ ΚΕΙΜΕΝΟΥ, ΜΕ ΛΕΞΕΙΣ (στιγμιότυπο ιδιοκτήτη, 23/11/2026).
                  Τα σήματα «[εικονίδιο] 342,00€» και «[εικονίδιο] 2» δεν έλεγαν τι
                  μετρούν· με λέξεις μέσα τους τύλιγαν στα 375 και η κάρτα ψήλωνε
                  (e2e:vertical). Τώρα «Ανεξόφλητες 342,00€ · 2 εκκρεμότητες» σε μία
                  γραμμή, ίδια λέξη με το πλακίδιο της σύνοψης· τόνος προσοχής μόνο στο
                  ποσό, αποσιωπητικά μόνο αν δεν χωρά. */}
              {/* ΣΤΟ ΤΗΛΕΦΩΝΟ ΜΟΝΟ ΤΟ ΠΟΣΟ. Το «· 2 εκκρεμότητες» και το «· Πληρότητα»
                  κόβονταν στα 320 και 375 με τις γραμματοσειρές του CI. Κάτω από τα 600
                  κρύβονται (`.pf-card-more`, `.pf-card-occ`, globals.css) και ο αναγνώστης
                  οθόνης τα ακούει ολόκληρα στο όνομα της κάρτας (`openLabel`). */}
              <span className="pf-card-line">
                <span className="pf-card-text">
                {r.uncollected > 0 && (
                  <span>
                    {`${uncollectedLabel} `}
                    <span style={{ fontFamily: T.font.num, fontWeight: 600, color: 'var(--warning-on-container)', fontVariantNumeric: 'tabular-nums' }}>{eur(r.uncollected)}</span>
                  </span>
                )}
                {r.owed > 0 && (
                  <span className={r.uncollected > 0 ? 'pf-card-more' : undefined} title={(PO ? PO.unpaidCount2(r.unpaid, r.unpaid === 1 ? 'unpaid' : 'unpaid', eur(r.owed)) : `${r.unpaid} ${r.unpaid === 1 ? 'ανεξόφλητη' : 'ανεξόφλητες'}, ${eur(r.owed)}`)}>
                    {`${r.uncollected > 0 ? ' · ' : ''}${PO ? PO.unpaid : UNPAID_LABEL} `}
                    <span style={{ fontFamily: T.font.num, fontWeight: 600, color: 'var(--warning-on-container)', fontVariantNumeric: 'tabular-nums' }}>{eur(r.owed)}</span>
                  </span>
                )}
                {r.tasks > 0 && (
                  <span className={r.owed > 0 || r.uncollected > 0 ? 'pf-card-more' : undefined} title={(PO ? PO.overdueOrUrgent2(r.tasks, r.tasks === 1 ? 'to-do' : 'to-dos') : `${r.tasks} ${r.tasks === 1 ? 'ανοιχτή εκκρεμότητα' : 'ανοιχτές εκκρεμότητες'}`)}>
                    {(PO ? PO.tasksAfter(r.owed > 0 || r.uncollected > 0 ? ' · ' : '', r.tasks, r.tasks === 1 ? 'to-do' : 'to-dos') : `${r.owed > 0 || r.uncollected > 0 ? ' · ' : ''}${r.tasks} ${r.tasks === 1 ? 'εκκρεμότητα' : 'εκκρεμότητες'}`)}
                  </span>
                )}
                {r.uncollected <= 0 && r.owed <= 0 && r.tasks === 0 && (PO ? PO.nothingOpen : 'Τίποτα ανοιχτό')}
                {r.occupancy != null && <span className="pf-card-occ">{(PO ? PO.occupancy2(fpWhole(r.occupancy)) : ` · Πληρότητα ${fpWhole(r.occupancy)}`)}</span>}
                </span>
              </span>
              <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M9 18l6-6-6-6" /></svg>
            </div>
          </RecordCard>
        ))}
      </div>
      <div style={{ marginTop: 10, fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', lineHeight: 1.5 }}>
        {/* Ήταν τέσσερις προτάσεις σε τρεις σειρές, κάτω από πίνακα δύο γραμμών.
            Οι δύο εξηγούσαν ορισμούς που ζουν ήδη ως επεξήγηση πάνω σε κάθε
            κελί και η τελευταία περιέγραφε ότι μια γραμμή πίνακα ανοίγει. */}{PO ? PO.whereNoRentInstallment : 'Όπου δεν υπάρχει καταχωρημένη δόση ενοικίου, το ποσό είναι εκτίμηση και σημειώνεται δίπλα του.'}</div>

      {/* Η ΜΠΑΡΑ ΗΤΑΝ ΓΡΑΜΜΕΝΗ ΕΔΩ ΚΑΙ ΞΑΝΑ ΣΤΙΣ ΕΚΚΡΕΜΟΤΗΤΕΣ, με πέντε
          διαφορές που δεν αποφάσισε ποτέ κανείς. Ζει τώρα μία φορά. */}
      {selected.size > 0 && (
        <BulkActionBar
          count={selected.size}
          countLabel={allSelected && rows.length > 1 ? (PO ? PO.allSelected : 'όλα επιλεγμένα') : PO ? PO.selected : selectedWord(selected.size)}
          onClear={clearSelection}
          actions={[
            // Οταν είναι όλα επιλεγμένα, το «Καθαρισμός» έκανε ό,τι ακριβώς και
            // το ✕ δεξιά του: δύο κουμπιά για μία ενέργεια, δίπλα-δίπλα. Μένει
            // η επιλογή όλων, που είναι η μόνη που προσθέτει κάτι.
            ...(allSelected ? [] : [{ label: (PO ? PO.selectAll2(rows.length) : `Επιλογή όλων (${rows.length})`), onClick: toggleAll }]),
            { label: (PO ? PO.ownerAssign.title : 'Ιδιοκτήτης'), onClick: () => setAssignOwner(true) },
            { label: (PO ? PO.newTaskShort : 'Νέα εργασία'), onClick: () => setShowBulk(true), tone: 'accent' as const },
          ]}
        />
      )}

      {assignOwner && (
        <OwnerAssign userId={userId} propertyIds={[...selected]} owners={ownerClients} current={selectedOwner}
          onClose={() => setAssignOwner(false)}
          onSaved={async () => { clearSelection(); await Promise.all([load(), onOwnersChanged?.()]); }} />
      )}

      {/* Modal: νέα εργασία σε επιλεγμένα ακίνητα */}
      {/* Ίδια ιστορία: ωμή σκιά, ακτίνα ως αριθμός, δικός του τίτλος σε <h3>
          με μέγεθος και βάρος γραμμένα στο χέρι. Το Modal δίνει τα τρία. */}
      <Modal open={showBulk} onClose={() => !bulkSaving && setShowBulk(false)} size="sm"
        title={PO ? PO.newTaskForSelected : 'Νέα εργασία σε επιλεγμένα'}
        subtitle={(PO ? PO.oneIdenticalTaskIs(selected.size, selected.size === 1 ? 'property' : 'properties') : `Δημιουργείται μία ίδια εργασία σε ${selected.size} ${selected.size === 1 ? 'ακίνητο' : 'ακίνητα'}.`)}
        footer={<>
          <Btn variant="secondary" onClick={() => setShowBulk(false)} disabled={bulkSaving}>{PO ? PO.cancel : 'Ακύρωση'}</Btn>
          <Btn variant="primary" onClick={createBulkTask} disabled={bulkSaving || !bulkDesc.trim()}>{bulkSaving ? (PO ? PO.creating : 'Δημιουργία…') : (PO ? PO.create : 'Δημιουργία')}</Btn>
        </>}>
        {/* Η ΕΤΙΚΕΤΑ ΜΑΖΙ ΜΕ ΤΟ ΠΕΔΙΟ ΤΗΣ, ΣΕ ΕΝΑ ΚΟΥΤΙ. Το σώμα του <Modal>
            είναι flex column με gap 20: αφημένα χωριστά, η «Περιγραφή» και το
            πεδίο της χώριζαν κατά 20 (+6 δικά τους) και η ετικέτα φαινόταν να
            ανήκει στον υπότιτλο από πάνω, όχι στο πεδίο από κάτω. */}
        <div>
          <label style={{ ...TT.label, display: 'block', marginBottom: 6 }}>{PO ? PO.description : 'Περιγραφή'}</label>
          <Dictation value={bulkDesc} onChange={setBulkDesc}>
            <input aria-label={PO ? PO.description : 'Περιγραφή'} autoFocus value={bulkDesc} onChange={e => setBulkDesc(e.target.value)} placeholder={PO ? PO.checkTheAirConditioners : 'Έλεγχος κλιματιστικών'} style={fieldStyle} />
          </Dictation>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <label style={{ ...TT.label, display: 'block', marginBottom: 6 }}>{PO ? PO.category : 'Κατηγορία'}</label>
            <CustomSelect ariaLabel={PO ? PO.category : 'Κατηγορία'} value={bulkCat} onChange={setBulkCat}
              options={TASK_CATEGORIES.map(c => ({ value: c.id, label: L.cat(c) }))} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ ...TT.label, display: 'block', marginBottom: 6 }}>{PO ? PO.priority : 'Προτεραιότητα'}</label>
            <CustomSelect ariaLabel={PO ? PO.priority : 'Προτεραιότητα'} value={bulkPriority} onChange={setBulkPriority}
              options={TASK_PRIORITIES.map(p => ({ value: p.value, label: L.pri(p) }))} />
          </div>
        </div>
      </Modal>

      {/* Modal: κατάσταση ιδιοκτήτη */}
      {/* ΤΟ ΤΕΛΕΥΤΑΙΟ ΧΕΙΡΟΓΡΑΦΟ ΠΑΡΑΘΥΡΟ ΤΟΥ ΧΑΡΤΟΦΥΛΑΚΙΟΥ.
          Είχε ωμή σκιά `0 24px 64px rgba(0,0,0,0.45)` αντί για token, ακτίνα 18
          γραμμένη ως αριθμός και δική του κεφαλίδα με δεύτερο «×» — τρίτο
          σχέδιο κεφαλίδας στην ίδια εφαρμογή. Και δεν άκουγε Escape ούτε
          κλείδωνε την κύλιση του φόντου: ο πίνακας από πίσω κυλούσε ενώ ο
          χρήστης διάβαζε την κατάσταση.

          ΟΙ ΔΥΟ ΕΞΑΓΩΓΕΣ ΠΗΓΑΝ ΣΤΟ ΥΠΟΣΕΛΙΔΟ. Ήταν στο τέλος του σώματος, που
          τώρα κυλά μέσα στο <Modal>: με δέκα ακίνητα ο πίνακας γεμίζει το ύψος
          και τα δύο κουμπιά — ο ΛΟΓΟΣ που ανοίγει κανείς αυτό το παράθυρο —
          έμεναν κάτω από το ορατό, χωρίς τίποτα να τα δείχνει. Το υποσέλιδο δεν
          κυλά. Η προειδοποίηση της εκτίμησης μένει στο σώμα, δηλαδή ΠΑΝΩ από τα
          κουμπιά όπως και πριν: διαβάζεται πριν φύγει το αρχείο. */}
      <Modal open={showStatements} onClose={() => setShowStatements(false)} size="md"
        title={PO ? PO.ownerStatements : 'Καταστάσεις ιδιοκτήτη'} subtitle={(PO ? PO.incomeExpensesAndNet2(year) : `Έσοδα, δαπάνες και καθαρό ανά ακίνητο\u00a0·\u00a0${year}`)}
        footer={stmt ? <>
          <Btn variant="secondary" onClick={officialStatement} disabled={genOfficial}><ShieldCheck size={14} />{genOfficial ? (PO ? PO.creating : 'Δημιουργία…') : (PO ? PO.officialPdf : 'Επίσημο PDF')}</Btn>
          {/* Λεγόταν κι αυτό «Εξαγωγή Excel», όπως το κουμπί της κεφαλίδας
              τριάντα εικονοστοιχεία πιο πάνω — δύο αρχεία με το ίδιο όνομα
              και άλλο περιεχόμενο. Εδώ είναι η κατάσταση του ιδιοκτήτη. */}
          <ExportButton onClick={exportStatement} label={PO ? PO.statementInExcel : 'Κατάσταση σε Excel'} />
        </> : undefined}>
        {/* Τα κενά τα δίνει το σώμα του <Modal> (flex column, gap 20). Τα
            χειρόγραφα marginBottom/marginTop που έμειναν από το παλιό κέλυφος
            πρόσθεταν 18 και 14 ΠΑΝΩ σε αυτό. */}
        <CustomSelect ariaLabel={PO ? PO.owner2 : 'Ιδιοκτήτης'} value={stmt?.id || ''} onChange={setStmtOwner}
          options={owners.map(o => ({ value: o.id, label: (PO ? PO.ownerOption(o.id === NO_OWNER ? PO.noOwner : o.name, o.rows.length, o.rows.length === 1 ? 'property' : 'properties') : `${o.name} · ${o.rows.length} ${o.rows.length === 1 ? 'ακίνητο' : 'ακίνητα'}`) }))} />

        {/* Από πού ορίζεται ο ιδιοκτήτης: χωρίς τη γραμμή, όλα μένουν στο «Χωρίς ιδιοκτήτη» και κανείς δεν βρίσκει το γιατί. */}
        {owners.some(o => o.id === NO_OWNER) && (
          <p style={{ ...TT.bodySm, color: 'var(--text-secondary)', margin: 0 }}>{PO ? PO.ownerAssign.how : 'Για να ορίσεις ιδιοκτήτη, διάλεξε ακίνητα στον πίνακα και πάτα «Ιδιοκτήτης».'}</p>
        )}
        {stmt && (
          <>
            {/* Στα 390 χωρούν και οι τέσσερις στήλες (`pf-stmt`): το «Καθαρό» έμενε εκτός οθόνης. */}
            <div style={{ overflowX: 'auto' }}>
              <table className="pf-stmt" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <Th label={PO ? PO.property : 'Ακίνητο'} align="left" />
                    <Th label={PO ? PO.income : 'Έσοδα'} align="right" />
                    <Th label={PO ? PO.expenses : 'Δαπάνες'} align="right" />
                    <Th label={PO ? PO.net : 'Καθαρό'} align="right" />
                  </tr>
                </thead>
                <tbody>
                  {stmt.rows.map(r => (
                    <tr key={r.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '11px 14px', fontFamily: T.font.sans, fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)' }}>{r.name}</td>
                      <Num v={eur(r.revenue)} mark={r.revenueEstimated ? (PO ? PO.estimate : 'εκτίμηση') : undefined} title={revenueTitle(r)} />
                      <Num v={eur(r.expenses)} muted />
                      <Num v={eur(r.net)} bold />
                    </tr>
                  ))}
                  <tr style={{ borderTop: '2px solid var(--border-subtle)' }}>
                    <td style={{ padding: '13px 14px', fontFamily: T.font.sans, fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text-primary)' }}>{PO ? PO.total : 'Σύνολο'}</td>
                    <Num v={eur(stmt.revenue)} bold />
                    <Num v={eur(stmt.expenses)} muted bold />
                    <Num v={eur(stmt.net)} bold />
                  </tr>
                </tbody>
              </table>
            </div>
            {/* Η προειδοποίηση ΠΡΙΝ το κουμπί, όχι μετά την αποστολή. */}
            {estimateNote(stmt.rows) && (
              <InfoBanner tone="warning">{estimateNote(stmt.rows)}</InfoBanner>
            )}
          </>
        )}
      </Modal>

      <style>{`.portfolio-row:hover{background:var(--bg-hover)}`}</style>
    </div>
  );
}

// Ήσυχο checkbox επιλογής (ίδιο ύφος με το TabChecklist)
function Th({ label, k, sort, asc, onSort, align = 'right', pin }: { label: string; k?: SortKey; sort?: SortKey; asc?: boolean; onSort?: (k: SortKey) => void; align?: 'left' | 'right'; pin?: boolean }) {
  const active = k && sort === k;
  return (
    <th onClick={k && onSort ? () => onSort(k) : undefined} className={pin ? 'pf-pin-2' : undefined}
      style={{ padding: '11px 14px', textAlign: align, fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', fontWeight: 500, color: active ? 'var(--text-primary)' : 'var(--text-tertiary)', cursor: k ? 'pointer' : 'default', whiteSpace: 'nowrap', userSelect: 'none' }}>
      {/* Ο ΔΕΙΚΤΗΣ ΤΑΞΙΝΟΜΗΣΗΣ ΕΙΝΑΙ ΣΧΗΜΑ, ΟΧΙ ΧΑΡΑΚΤΗΡΑΣ. Ήταν «↑» και «↓»
          μέσα στο κείμενο της επικεφαλίδας: άλλαζε το πλάτος της στήλης όταν
          εμφανιζόταν, δεν κληρονομούσε το βάρος της γραμματοσειράς και σε
          κείμενο μοιάζει με σημείωση αντί για χειριστήριο. */}
      {label}
      {active && (
        <svg width={9} height={9} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
          style={{ marginLeft: 4, verticalAlign: 'middle', transform: asc ? 'rotate(180deg)' : 'none' }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      )}
    </th>
  );
}

function Num({ v, muted, bold, tone, mark, title, fact }: { v: string; muted?: boolean; bold?: boolean; tone?: string; mark?: string; title?: string;
  /** Για τον έλεγχο «ίδιος αριθμός σε κάθε οθόνη» (scripts/e2e-same-number.mjs). */
  fact?: { name: string; property: string } }) {
  // ΜΙΑ ΓΡΑΜΜΑΤΟΣΕΙΡΑ ΓΙΑ ΤΟΥΣ ΑΡΙΘΜΟΥΣ. Ο πίνακας έγραφε τα ποσά σε monospace
  // ενώ τα πλακίδια από πάνω τα έγραφαν στην αριθμητική του θέματος: το ίδιο
  // «0,00€» φαινόταν δύο διαφορετικά πράγματα σε απόσταση εκατό εικονοστοιχείων.
  return (
    <td title={title} data-fact={fact?.name} data-fact-property={fact?.property} data-fact-value={fact ? v : undefined} style={{ padding: '13px 14px', textAlign: 'right', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', fontSize: 'var(--fs-base)', fontWeight: bold ? 700 : 400, color: tone || (muted ? 'var(--text-secondary)' : 'var(--text-primary)') }}>
      {v}
      {/* Η σήμανση της εκτίμησης μπαίνει ΔΙΠΛΑ ΣΤΟ ΠΟΣΟ: σε υποσημείωση δεν τη διαβάζει κανείς. */}
      {mark && <span style={{ marginLeft: 4, fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--text-tertiary)' }}>{mark}</span>}
    </td>
  );
}

// Το MODE_LABEL έφυγε: ήταν τρίτο λεξιλόγιο για την κατάσταση ακινήτου, δίπλα
// στο lib/property/status.ts (η μία πηγή) και σε έναν ακόμη πίνακα στη Σύγκριση.
// ── Η ΔΗΛΩΣΗ ΠΟΥ ΔΙΑΦΩΝΕΙ ΜΕ ΤΑ ΔΕΔΟΜΕΝΑ ΛΕΓΕΤΑΙ ─────────────────────────
// Η στήλη δείχνει τη ΔΗΛΩΜΕΝΗ κατάσταση, σωστά. Όταν όμως η δήλωση λέει «Κενό»
// και τα δεδομένα δείχνουν ενοικιαστή ή διαμονές φέτος, το ουδέτερο σήμα δίπλα
// σε έσοδα 6.480€ διαβαζόταν ως ψέμα της οθόνης. Δεν διορθώνεται σιωπηλά (η
// δήλωση είναι του ιδιοκτήτη)· σημειώνεται και εξηγείται.
//
// ΛΕΞΕΙΣ, ΟΧΙ ΕΡΩΤΗΜΑΤΙΚΟ. Ηταν «Κενό;». Το σήμα γράφεται με κεφαλαία, οπότε
// διαβαζόταν «ΚΕΝΟ;», που μοιάζει με χαλασμένη ετικέτα και όχι με ερώτηση.
// Το σήμα λέει τώρα τι συμβαίνει («Κενό, με έσοδα») και η εξήγηση λέει πού
// διορθώνεται.
// Η λέξη «Κενό» έρχεται από το lib/property/status.ts, όχι γραμμένη ξανά εδώ.
const VACANT = BY_KEY.vacant.label;
// ΠΑΤΙΕΤΑΙ, ΟΧΙ `title` (αξιολόγηση περσόνων, εύρημα 16). Η εξήγηση ζούσε σε
// `title`, που στο δάχτυλο δεν ανοίγει ποτέ: στο τηλέφωνο το σήμα έλεγε ότι κάτι
// δεν ταιριάζει χωρίς να λέει τι ούτε πού διορθώνεται. Τώρα το σήμα ανοίγει
// μικρό μενού με την εξήγηση και την αλλαγή κατάστασης στη θέση της. Οι δύο
// επιλογές είναι οι μισθώσεις, οι μόνες καταστάσεις που εξηγούν έσοδα· όποιος
// άδειασε μέσα στη χρονιά το αφήνει όπως είναι.
const LEASES: PropertyStatus[] = ['rent_long', 'rent_short'];
function StatusBadge({ r, onChange }: { r: Row; onChange?: (id: string, status: PropertyStatus) => Promise<boolean> | void }) {
  const PO = useAppEn('portfolio');
  const SH = useAppEn('shell');
  if (r.statusLabel === VACANT && r.mode !== 'vacant') {
    const vacant = SH ? SH.status.vacant[0] : VACANT;
    return (
      // Η γραμμή του πίνακα ανοίγει το ακίνητο: το πάτημα στο σήμα και στο
      // μενού του δεν φτάνει ως εκεί.
      <span style={{ display: 'inline-flex' }} onClick={e => e.stopPropagation()}>
        <ActionMenu align="left" label={PO ? PO.withIncome(vacant) : `${VACANT}, με έσοδα`}
          badge={<Badge tone="warning">{PO ? PO.withIncome(vacant) : `${VACANT}, με έσοδα`}</Badge>}
          heading={<>
            <span style={{ display: 'block', ...TT.bodySm, color: 'var(--text-secondary)' }}>{PO ? PO.youHaveDeclaredIt(vacant) : `Δηλωμένο «${VACANT}», αλλά φέτος υπάρχουν έσοδα. Αν νοικιάζεται, διάλεξε τη μίσθωση. Αν άδειασε μέσα στη χρονιά, άφησέ το όπως είναι.`}</span>
            {onChange && <span className="po-menu-label" style={{ display: 'block', padding: 0, marginTop: T.sp.sm }}>{PO ? PO.changeStatus : 'Αλλαγή κατάστασης'}</span>}
          </>}
          items={onChange
            ? LEASES.map(k => ({ key: k, label: SH ? SH.status[k][0] : BY_KEY[k].label, description: SH ? SH.statusNote[k] : BY_KEY[k].note, onClick: () => {
              // Η επιτυχία λέγεται με λέξη· η αποτυχία έχει ήδη το δικό της μήνυμα (useDashboard).
              void Promise.resolve(onChange(r.id, k)).then(ok => { if (ok) notifyOk(PO ? PO.saved : 'Αποθηκεύτηκε'); });
            } }))
            : []} />
      </span>
    );
  }
  // ΚΕΙΜΕΝΟ, ΟΧΙ ΠΙΛΟΥΛΑ (σχέδιο 6): κάθε γραμμή είχε γκρι πιλούλα με το ίδιο
  // ουδέτερο νόημα. Η πιλούλα μένει μόνο όπου λέει κάτι: «Κενό, με έσοδα».
  return <span style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-note)', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{SH ? SH.status[r.statusKey][0] : r.statusLabel}</span>;
}

// Το `mode` μένει, αλλά μόνο για ό,τι είναι: πώς υπολογίζονται τα έσοδα.

/** Από πού βγήκε το ποσό των εσόδων — ταξιδεύει μαζί του σε κάθε εξαγωγή. */
const revenueBasis = (r: Row): string =>
  r.mode === 'short'
    ? (r.staysUnresolved > 0 ? `διαμονές, ${r.staysUnresolved} με απροσδιόριστο ποσό` : 'διαμονές (δηλωτέα ακαθάριστα)')
    : r.mode !== 'long' ? ''
    : r.revenueEstimated ? 'εκτίμηση (ενοίκιο × μήνες)'
    : 'εισπράξεις';


'use client'
// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΠΙΣΚΟΠΗΣΗ: Η ΠΡΩΤΗ ΚΑΡΤΕΛΑ ΚΑΘΕ ΑΚΙΝΗΤΟΥ
// ═══════════════════════════════════════════════════════════════════════════
import { propertyTypeLabel } from '@/lib/property/types'
import { teamSay } from '@/lib/core/dbError'
import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import * as loanStore from '@/lib/data/loans'
import * as stayStore from '@/lib/data/stays'
import * as billStore from '@/lib/data/bills'
import * as rentStore from '@/lib/data/rent'
import * as checklist from '@/lib/data/checklist'
import * as calendar from '@/lib/data/calendar'
import * as tenantStore from '@/lib/data/tenants'
import * as expenseStore from '@/lib/data/expenses'
import * as documentStore from '@/lib/data/documents'
// Η απογραφή έχει ένα σπίτι: lib/data/inventory.
import * as inventory from '@/lib/data/inventory'
import { readStatus, statusLabel as statusLabelOf, isShortTerm, isLet } from '@/lib/property/status'
import { enfiaDeadline, enfiaOutsidePlan } from '@/lib/onboarding/firstTax'
import { taxpayerScope } from '@/lib/facts/taxpayer'
import { ownershipPctOf } from '@/lib/accounting/taxpayerIncome'
import { ownerShareOfAmount } from '@/lib/expenses/sharing'
import { netAfterTax, enfiaNotRecorded } from '@/lib/accounting/net'
import { type StayAmountLike } from '@/lib/clients/stayAmounts'
import MonthlyFeedbackNudge from './MonthlyFeedbackNudge'
import type { LegalForm } from '@/lib/accounting/dossier'
import { navLabel } from '@/lib/nav/labels'
import { NET_HERO_LABEL } from '@/lib/facts/labels'
import { mergeLedger } from '@/lib/expenses/ledger'
import { useAppPreferences } from './useAppPreferences'
import {
  T, TT, Btn, LinkBtn, SkeletonKPIs, Skeleton, SecHdr, InfoBanner, fp, feOr, fd, type KPIItem,
} from '@/components/Theme'
import { FlatCards } from '@/components/ThemeCore'
import { InfoHint } from './InfoHint'
import { NetWaterfall } from './charts/Waterfall'
import { FileText, Wallet, Receipt, Landmark, TrendingUp, Building2, Percent, Banknote, Coins, Check } from 'lucide-react'

/** Το εικονίδιο κάθε ποσού της χρονιάς, από την ετικέτα του. */
function yearIcon(label: string, size: number) {
  const I = label.startsWith('Έσοδα') ? Wallet
    : label.startsWith('Καθαρό') ? TrendingUp
    : /φόρου|Φόρος/.test(label) ? Landmark
    : label.startsWith('Αξία') ? Building2
    : label.startsWith('Δόση') ? Banknote
    : label.startsWith('Προμήθ') ? Percent
    : label.startsWith('Εισπράξεις') ? Coins
    : /απόδοση/i.test(label) ? Percent
    : Receipt;
  return <I size={size} aria-hidden="true" />;
}
import {
  resolveRent, resolveValue, computeYields, propertyDetailsComplete,
} from '@/lib/billing/propertyFacts'
import { printPropertyStatement } from './statement'
import { useReportBranding } from '@/lib/reportBranding'
import { computeInsights } from '@/lib/insights/engine'
import { remainingBalance } from '@/lib/market/returns'
import { type LoanView, isActiveLoan, loansInstalmentTotal } from '@/lib/loans/shape'
import {
  consolidationSummary, CONSOLIDATION_NOTE, bankReceiptMatters,
} from '@/lib/billing/consolidate'
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive'
import { FIRST_MONTH_BANK_RECEIPT, FIRST_YEAR_BANK_RECEIPT } from '@/lib/billing/greekTax'
import { fpRate, grDateOf } from '@/lib/core/format'
import { useAppEn, withAppEn } from '@/lib/i18n/appEn'
import CashHero from './CashHero'
import { SpeakAmount } from '@/components/SpeakAmount'
import RentReceived, { receivableLines } from './RentReceived'
import RentTap from './RentTap'
import { payFromTap } from './rentPaid'
import { rentDeclared, rentDueThisMonth, tapLine } from '@/lib/home/rentTap'
import AgendaPanel from './AgendaPanel'
import TodayPanel from './TodayPanel'
import { todayActions, nextAhead, monthNet } from '@/lib/home/today'
import { yoyChange, yoyDirection, yoyText, yoyTextEn } from '@/lib/home/yoy'
import { NET_LABELS } from '@/lib/facts/labels'
import { ActionMenu } from '@/components/ActionMenu'
import ForecastCard from './ForecastCard'
import { forecast12, FORECAST_SHORT_NOTE_EL, type IncomeTaxStatement } from '@/lib/home/forecast12'
import { cashPosition, payablesOfLedger } from '@/lib/home/cash'
import { useAccountantAsks } from './useAccountantAsks'
import { faultAgenda, askAgenda, buildAgenda, attachAmounts, withCondition, declarationAgenda, loanTileNote, type AgendaItem, type SetupLike as SetupStep } from '@/lib/home/agenda'
import { declareMonth } from '@/lib/stays/declareMonth'
import { onePerObligation, shownIds } from '@/lib/home/onePlace'
import { isHouseType } from '@/lib/tax/shortTermTax'
import { markDone, doneLabel } from '@/lib/home/markDone'
import { notify, notifyError } from '@/components/Toast'
import {
  readFailures, moneyIncomplete, failedSentence, trustedStep, trustedInsight, trustedObligation,
  LEASE_DECL_AREA, TAX_DEADLINES_AREA,
} from '@/lib/home/readFailures'
import { captureError } from '@/lib/observability/report'
import { computeObligations, closedLeaseDecls, type OblMaint, type OblTenant } from './obligations'
import { declRecordOf, type DeclRecord } from './leaseFlow'
import { taxProfileOf } from '@/lib/tax/greekTaxCalendar'
import PortalShare from './PortalShare'
import OccupancyPanel from './OccupancyPanel'
import PolicyNotice from './PolicyNotice'
import CorrectionNotice from './CorrectionNotice'
import { LIABILITY_LINE, captionText, withSourceEn, type CorrectionRow } from '@/lib/legal/corrections'
import dynamic from 'next/dynamic'
import { MYDATA_ON } from '@/lib/mydata/flag'
import { YearReadySkeleton } from './YearReadyMeter'
import OwnerHome, { OverviewMore, type FourCellKey } from './OwnerHome'
import { OWNER_HOME } from './ownerHomeCopy'
import YearFlow from './YearFlow'
import { lastYear } from '@/lib/facts/lastYear'
import type { LeaseSpan } from '@/lib/facts/leaseYear'
import { ownerFour, payingEnfia, ownerFourText, rentCells, ownShareLine, ownTaxNote } from '@/lib/home/ownerFour'
import { yearIncomeShown } from '@/lib/facts/shownRent'
import { isTabPurchasable } from '@/lib/billing/entitlements'
import { fe as feMoney, grDate } from '@/lib/core/format'
import { focusPackSend, ACCOUNTANT_SEND_LABEL } from './accountantSend'
import type { ReadyItem } from '@/lib/accounting/yearReady'
// «Η ΧΡΟΝΙΑ ΣΟΥ» ΣΤΗΝ ΚΟΡΥΦΗ (Πιο απλό, 3). Χωριστό πακέτο: φέρνει μαζί του τον
// φάκελο του λογιστή, που η υπόλοιπη αρχική δεν χρειάζεται.
const HomeYearReady = dynamic(withAppEn(['accounting'], () => import('./HomeYearReady')), { ssr: false, loading: () => <YearReadySkeleton compact /> })
// Οι δύο κάρτες της «Επέκτασης 2027» (docs/product/epektasi-2027.md §1, §4):
// κατεβαίνουν μόνο όπου εμφανίζονται.
const DeclareMonthCard = dynamic(() => import('./str/DeclareMonthCard'), { ssr: false })
const EnfiaInsuranceCard = dynamic(() => import('./EnfiaInsuranceCard'), { ssr: false })
// Η πρόσκληση του ενοικιαστή κατεβαίνει μόνο όπου υπάρχει μισθωτής, στον απλό χώρο.
const InviteTenant = dynamic(() => import('./InviteTenant'), { ssr: false })
const MydataOverview = MYDATA_ON ? dynamic(() => import('./MydataOverview'), { ssr: false }) : null
import { athensToday, isoYear, isoMonth } from '@/lib/core/time'
import { type IncomeRent } from '@/lib/income/propertyIncome'
import { yearExpensesOf, expenseParts, expensePartsShort, EXPENSE_LABELS, INCOME_LABELS, rentIncome, yieldIncome, propertyStatus, hostingReceipts, hostingParts, hostingPartsShort, HOSTING_LABELS, YIELD_LABELS, YIELD_SHORT_LABELS, YIELD_INCOME_SHORT_LABELS, yieldCosts, yieldPlatformFees, PLATFORM_FEE_LABELS, NET_PARTS_LABELS, enfiaYear, closedTaxRefs, propertyRentTax, targetMonthlyOf, rentTaxBasisLabel, STR_BUSINESS_LABELS } from '@/lib/facts'
import { isIndividualTaxpayer } from '@/lib/accounting/taxProfile'
import { shortTermCountOf } from '@/lib/accounting/taxpayer'
import { municipalAccommodationTax } from '@/lib/billing/greekTax'
import { useEnfiaSettings, useEnfiaInstalmentCounts } from './useEnfia'
import type { ClientStaysRow } from '@/lib/supabase/tables'
import { useLoad, type LoadTurn } from '@/app/hooks/useLoad'
import { readCoOwners } from '@/lib/property/coOwners'
import type { Property, Expense, Bill, Task, Tenant, TenRow, TenantFull } from './shell/model'

/** Οι στήλες του `stayStore.DECLARABLE_COLUMNS`: ό,τι χρειάζεται το δηλωτέο ακαθάριστο. */
type HostStay = Pick<ClientStaysRow, 'id'|'declared_at'|'check_in'|'check_out'|'nights'|'nightly_rate'|'total'|'channel'|'gross_guest_paid'|'platform_fee'|'climate_levy'|'amount_basis'>

// ═══ ΔΥΟ ΤΥΠΟΙ ΠΟΣΟΥ ΣΤΗΝ ΙΔΙΑ ΕΦΑΡΜΟΓΗ ΚΑΙ Ο ΕΝΑΣ ΕΒΓΑΖΕ ΠΑΥΛΑ ══════════
// Ο τοπικός `fmtEur` έγραφε ακέραια ευρώ («1.234€») ενώ ο κοινός `fe` γράφει
// πάντα δύο δεκαδικά («1.234,50€»): στην ΙΔΙΑ οθόνη, το πλακίδιο «Δαπάνες»
// στοιχιζόταν αλλού από το «Καθαρό αποτέλεσμα». Και για `null` επέστρεφε «—»,
// δηλαδή σύμβολο σε θέση ποσού, σε δεκαοκτώ σημεία της Επισκόπησης.
// Ο κοινός τύπος τα λύνει και τα δύο: `feOr` γράφει «0,00€» για το άγνωστο.
const fmtEur = feOr;

// Το CopyInventoryModal έφυγε ολόκληρο. Η αντιγραφή απογραφής από άλλο ακίνητο
// ζούσε σε ΔΥΟ σημεία: εδώ, ως modal που άνοιγε από κουμπί της καθολικής μπάρας,
// και μέσα στην ίδια την απογραφή, ως επιλογή που φαινόταν μόνο όταν δεν είχες
// κανένα αντικείμενο. Μία πράξη, δύο υλοποιήσεις, δύο διαφορετικές στιγμές
// εμφάνισης. Έμεινε εκείνη που ζει δίπλα στα δεδομένα που αντιγράφει.

// Ο ΚΑΝΟΝΑΣ ΔΕΝ ΚΡΕΜΕΤΑΙ ΠΛΕΟΝ ΑΠΟ ΤΗ ΔΙΑΤΥΠΩΣΗ ΤΗΣ ΕΤΙΚΕΤΑΣ.
// Ήταν `new Set(['Μηνιαίο Ενοίκιο', …])` και το φίλτρο έψαχνε το κείμενο που
// βλέπει ο χρήστης. Μια αλλαγή κεφαλαίου —«Μηνιαίο ενοίκιο»— και τα πλακίδια
// απόδοσης θα ξαναεμφανίζονταν σιωπηλά σε κενό ακίνητο, με ποσοστά βγαλμένα
// από ενοίκιο-στόχο που δεν εισπράχθηκε ποτέ. Κανένα τεστ δεν θα το έπιανε,
// γιατί τίποτα δεν θα είχε «σπάσει». Τώρα η σήμανση είναι δεδομένο του
// πλακιδίου (`incomeOnly`), όχι σύμπτωση κειμένου.

// ═══ ΕΞΑΓΕΤΑΙ ΓΙΑ ΝΑ ΜΕΤΡΗΘΕΙ ═══════════════════════════════════════════════
// Η ΕΠΙΣΚΟΠΗΣΗ ΕΙΝΑΙ Η ΟΘΟΝΗ ΠΟΥ ΒΛΕΠΕΙ ΠΡΩΤΗ ΚΑΘΕ ΧΡΗΣΤΗΣ, ΚΑΘΕ ΦΟΡΑ — και
// ήταν η ΜΟΝΗ που κανένας σαρωτής δεν είχε δει ποτέ. Ο πάγκος έχει σκηνή για
// τριάντα δύο καρτέλες· η Επισκόπηση έλειπε, επειδή ζει μέσα στο `page.tsx` ως
// τοπική συνάρτηση και δεν υπήρχε τρόπος να αποδοθεί χωρίς ολόκληρη τη σελίδα.
// Μία λέξη το λύνει: εξάγεται, ο πάγκος τη στήνει με τα δικά του δεδομένα και
// από εδώ και πέρα περνά κι αυτή από τους δώδεκα ελέγχους διάταξης και από τον
// έλεγχο προσβασιμότητας, όπως κάθε άλλη οθόνη.
/** Αν ένα βήμα ρύθμισης έχει νόημα για την κατάσταση του ακινήτου. */
function stepFitsProperty(key: string, prop: Property): boolean {
  if (key === 'tenant') return !isShortTerm(prop);
  if (key === 'pricing') return isShortTerm(prop);
  return true;
}

/** Πόσο μένει η αναίρεση στην οθόνη: όσο και στα Εισερχόμενα και στον Προϋπολογισμό. */
const UNDO_MS = 6000;

export function OverviewTab({ prop, properties, userId, onNavigate, tabVisible, profileType = 'individual', legalForm = 'individual', startSlot, channelSlot, agendaExclude, onOpenProperty, onEditProperty, simple = false }: { prop: Property;
  /**
   * Ο ΑΠΛΟΣ ΧΩΡΟΣ ΤΟΥ ΙΔΙΟΚΤΗΤΗ (lib/nav/workspace.ts). Η οθόνη ανοίγει με τα
   * τέσσερα που μετράνε και ένα επόμενο βήμα (OwnerHome.tsx)· όλη η υπόλοιπη
   * εικόνα μένει ακέραια, ένα πάτημα πιο κάτω. Ο επαγγελματίας δεν το περνά.
   */
  simple?: boolean;
  /** Ανοίγει άλλο ακίνητο σε καρτέλα: τα βήματα του «Η χρονιά σου» αφορούν όλο το χαρτοφυλάκιο. */
  onOpenProperty?: (propertyId: string, tab: string) => void;
  /** Ανοίγει τον οδηγό άλλου ακινήτου (το ΑΤΑΚ που λείπει από το Ε9). */
  onEditProperty?: (propertyId: string) => void;
  /**
   * Η λίστα «Από πού ξεκινάς», ΚΑΤΩ από το κεντρικό ποσό (13/11/2026). Ηταν
   * πάνω από όλα και στο τηλέφωνο έσπρωχνε τον φόρο του νέου χρήστη κάτω από
   * την πρώτη οθόνη: ο λόγος που ήρθε ήταν η μόνη πληροφορία που δεν φαινόταν.
   */
  startSlot?: React.ReactNode;
  /** «Σύνδεση Airbnb / Booking» (str/ChannelConnectCard), μόνο στο βραχυχρόνιο. Το πακέτο το κρίνει η σελίδα. */
  channelSlot?: React.ReactNode;
  /**
   * Θέματα της ατζέντας που καλύπτει ήδη η λίστα «Από πού ξεκινάς» όσο φαίνεται
   * (`agendaCoveredByStart`, lib/home/start.ts): δεν ζητούνται δεύτερη φορά.
   */
  agendaExclude?: readonly string[];
  /** ΟΛΑ τα ακίνητα του χρήστη — χρειάζονται για τον φόρο: η κλίμακα των ενοικίων
   *  είναι προοδευτική στο σύνολο του φορολογούμενου, όχι ανά ακίνητο. */
  properties: Property[];
  /** ΠΕΡΝΑΝΕ ΜΟΝΟ ΓΙΑ ΤΟ ΠΑΝΕΛ ΠΛΗΡΟΤΗΤΑΣ, ΠΟΥ ΥΠΟΛΟΓΙΖΕΙ ΤΕΛΟΣ ΠΑΡΕΠΙΔΗΜΟΥΝΤΩΝ.
   *  Εκείνο περνούσε καρφωμένο «φυσικό πρόσωπο», οπότε η εταιρεία έβλεπε μηδέν
   *  τέλος στην Επισκόπηση και το σωστό ποσό στη Λογιστική. */
  profileType?: 'individual' | 'professional';
  legalForm?: LegalForm;
  // ΤΟ ΟΝΟΜΑ ΙΔΙΟΚΤΗΤΗ ΕΦΥΓΕ ΑΠΟ ΕΔΩ. Περνούσε ως prop μαζί με χειριστή
  // αποθήκευσης και ΚΑΝΕΝΑ από τα δύο δεν χρησιμοποιήθηκε ποτέ μέσα στο σώμα:
  // η οθόνη δεν το έδειχνε και δεν το άλλαζε. Το όνομα ζει στο
  // `property_settings.owner_name`, όπου το γράφει ο οδηγός προσθήκης ακινήτου
  // και το διαβάζουν τα επίσημα έγγραφα και η δήλωση μίσθωσης.
  userId: string; onNavigate: (tab: string) => void;
  /** Οδηγεί κάπου αυτό το βήμα; Βήμα που δείχνει σε καρτέλα η οποία δεν αφορά τον
   *  χρήστη είναι νεκρός σύνδεσμος: το πάτημα θα τον γύριζε στην Επισκόπηση. */
  tabVisible: (id: string) => boolean }) {
  // Το αγγλικό λεξικό της Επισκόπησης και του κελύφους, ή `null` στα ελληνικά
  // (lib/i18n/appEn.tsx). Στα ελληνικά τίποτα παρακάτω δεν αλλάζει.
  const EO = useAppEn('overview');
  const ES = useAppEn('shell');
  const supabase = createClient();
  const branding = useReportBranding(userId);
  const { prefs } = useAppPreferences(prop.id);
  // ΤΟ ΕΤΟΣ ΕΒΓΑΙΝΕ ΑΠΟ ΤΟ ΡΟΛΟΙ ΤΟΥ ΠΕΡΙΗΓΗΤΗ, ΟΧΙ ΑΠΟ ΤΗΝ ΑΘΗΝΑ. Στις 31
  // Δεκεμβρίου, 19:00 Νέα Υόρκη, στην Αθήνα είναι ήδη 1η Ιανουαρίου: η ίδια
  // οθόνη έγραφε «Η χρονιά 2026» και φόρτωνε δαπάνες 2026, ενώ το ημερολόγιο
  // δίπλα της — που χρησιμοποιεί σωστά την `athensToday` — ήταν ήδη στο 2027.
  // Δύο πάνελ, μία οθόνη, δύο φορολογικά έτη. Ο Έλληνας ιδιοκτήτης στο εξωτερικό
  // δεν είναι ακραία περίπτωση· είναι μεγάλο κομμάτι του κοινού.
  const todayAthens = athensToday();
  const year = Number(todayAthens.slice(0, 4)); const month = Number(todayAthens.slice(5, 7));
  // Το στιγμιότυπο χρόνου μένει για όσα το θέλουν ως Date (insights, υποχρεώσεις):
  // εκείνα συγκρίνουν αποστάσεις, όχι ημερολογιακό έτος, οπότε η ζώνη δεν κρίνει.
  const now = new Date();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [allExpenses, setAllExpenses] = useState<{ amount:number; date:string; category:string; is_recurring?:boolean; recurring_frequency?:string|null }[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [chk, setChk] = useState<{ due_date:string|null; status:string; priority:string }[]>([]);
  const [inv, setInv] = useState<{ name?:string|null; warranty_expiry:string|null; condition:string|null }[]>([]);
  // Οι στήλες `amount`/`rate` ΔΕΝ υπάρχουν στη βάση — υπολογίζονται από το
  // lib/loans/shape.ts. Ο τύπος εδώ περιγράφει ό,τι βλέπει η οθόνη, όχι ό,τι
  // επιστρέφει το ερώτημα.
  const [loans, setLoans] = useState<LoanView[]>([]);
  const [hostStays, setHostStays] = useState<HostStay[]>([]);
  // Οι δόσεις του έτους, ΠΛΗΡΩΜΕΝΕΣ ΚΑΙ ΜΗ: από αυτές βγαίνουν τα έσοδα ως σήμερα
  // (lib/income/propertyIncome.ts). Οι `rentPeriods` πιο κάτω είναι μόνο οι απλήρωτες.
  const [yearRents, setYearRents] = useState<IncomeRent[]>([]);
  // Το ΤΑΜΕΙΟ: περίοδοι ενοικίου και συντηρήσεις εξοπλισμού. Διαβάζονται ΕΔΩ και
  // όχι σε δικό τους panel, γιατί τροφοδοτούν την ΕΝΙΑΙΑ λίστα «τι χρειάζεται
  // τώρα» — αν κάθε κάρτα διάβαζε τα δικά της, θα ξαναγεννιόνταν τα διπλότυπα.
  const [rentPeriods, setRentPeriods] = useState<{ id:string|null; amount:number|null; due_date:string|null; paid:boolean|null; period_year:number|null; period_month:number|null; tenant_id:string|null; tenant_declared:boolean|null }[]>([]);
  const [maint, setMaint] = useState<OblMaint[]>([]);
  /** Πότε καταγράφηκε η υποβολή της δήλωσης μίσθωσης· κλείνει την υποχρέωση. */
  const [leaseDecl, setLeaseDecl] = useState<DeclRecord|null>(null);
  const [closedTax, setClosedTax] = useState<ReadonlySet<string>>(() => new Set());
  const [closedDecls, setClosedDecls] = useState<ReadonlyMap<string, string>>(() => new Map());
  /** Τα σαρωμένα εκκαθαριστικά φόρου εισοδήματος: το ποσό των δόσεων στους 12 μήνες. */
  const [incomeTaxDocs, setIncomeTaxDocs] = useState<IncomeTaxStatement[]>([]);
  const [tenantFull, setTenantFull] = useState<TenantFull | null>(null);
  /** Οι μισθωτές αυτού του ακινήτου που έφυγαν: η πρόωρη λύση δηλώνεται στην ΑΑΔΕ. */
  const [leavers, setLeavers] = useState<OblTenant[]>([]);
  // Ενοίκια ΟΛΩΝ των ακινήτων (μισθωτήρια + ρυθμίσεις ενοικίου), για τον
  // προοδευτικό φόρο σε επίπεδο φορολογούμενου.
  // Ο ΤΡΟΠΟΣ ΕΙΣΠΡΑΞΗΣ ΤΑΞΙΔΕΥΕΙ ΜΑΖΙ ΜΕ ΤΟ ΕΝΟΙΚΙΟ.
  // Από 1.7.2027 (ν. 5222/2025, άρθρο 210) η τεκμαρτή έκπτωση 5% θα προϋποθέτει
  // είσπραξη μέσω τράπεζας· με μετρητά ο φόρος στο 100% του ενοικίου. Ο χρήστης
  // το δηλώνει ήδη στην καρτέλα Ενοικιαστή (`tenants.e_payment`)· η κύρωση
  // περνά στον φόρο μόνο για χρήσεις από το 2027 (bankReceiptMatters(year)).
  const [portfolioRents, setPortfolioRents] = useState<{ property_id:string; lease:number|null; leases:LeaseSpan[]; target:number; viaBank:boolean }[]>([]);
  // Οι δόσεις και οι διαμονές ΟΛΩΝ των ακινήτων του έτους και οι καρτέλες
  // «Ιδιοκτήτης»: ο φόρος βγαίνει ανά φορολογούμενο, με τα έσοδα του κοινού
  // υπολογισμού (lib/accounting/taxpayerIncome.ts), όχι με το μηνιαίο × 12.
  const [portfolioIncome, setPortfolioIncome] = useState<{ rents: (IncomeRent & { property_id: string })[]; stays: (StayAmountLike & { property_id: string })[]; owners: Set<string> | null }>({ rents: [], stays: [], owners: null });
  // ── ΠΕΡΥΣΙ, ΓΙΑ ΤΗ ΓΡΑΜΜΗ ΚΑΤΩ ΑΠΟ ΤΟ ΚΑΘΑΡΟ (benchmark αισθητικής #2) ──────
  // Τρεις αναγνώσεις του προηγούμενου έτους, χωριστά από τη βασική φόρτωση: αν
  // αποτύχουν, απλώς δεν γράφεται η σύγκριση· κανένα ποσό της οθόνης δεν
  // κρέμεται από αυτές (lib/home/yoy.ts).
  const [prevYearRows, setPrevYearRows] = useState<{ year: number; propertyId: string; expenses: Expense[]; rents: IncomeRent[]; allRents: (IncomeRent & { property_id: string })[] } | null>(null);
  // Ο ΔΕΙΚΤΗΣ ΦΟΡΤΩΣΗΣ ΔΕΝ ΕΙΝΑΙ ΞΕΧΩΡΙΣΤΗ ΚΑΤΑΣΤΑΣΗ, ΕΙΝΑΙ ΕΡΩΤΗΣΗ. Ηταν
  // `setLoading(true)` στην πρώτη γραμμή της φόρτωσης: σύγχρονη γραφή μέσα σε
  // effect, δηλαδή δεύτερη απόδοση πριν καν φύγει το αίτημα. Η ερώτηση που ΟΝΤΩΣ
  // απαντά είναι «τα δεδομένα που κρατώ είναι αυτού του ακινήτου και αυτής της
  // χρονιάς;» και απαντιέται κατά την απόδοση. Με την αλλαγή ακινήτου γίνεται
  // αληθής ΑΜΕΣΩΣ, οπότε δεν φαίνεται ποτέ καρέ με τα νούμερα του προηγούμενου.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const loading = loadedFor !== `${prop.id}|${year}`;
  /**
   * Ανοιχτό παράθυρο είσπραξης ενοικίου: από το «Μπήκε το ενοίκιο» του Ταμείου
   * (`cash`) ή από το «Λεπτομέρειες» της δόσης του μήνα (`tap`), που το ανοίγει
   * με αυτή τη δόση επιλεγμένη.
   */
  const [receivingRent, setReceivingRent] = useState<false | 'cash' | 'tap'>(false);
  /** Η δόση που μόλις πατήθηκε «Πληρώθηκε»: φεύγει από την οθόνη πριν γυρίσει η βάση. */
  const [tapGone, setTapGone] = useState<string | null>(null);
  /**
   * «Η ΧΡΟΝΙΑ ΣΟΥ» ΜΕΤΡΑ ΑΜΕΣΩΣ. Ο μήνας που μόλις εισπράχθηκε φεύγει από τα
   * βήματα του μετρητή χωρίς να περιμένει τη βάση (`justPaid`) και ο μετρητής
   * ξαναδιαβάζει τα ενοίκια (`yearKey`) μετά από κάθε είσπραξη ή αναίρεση.
   */
  const [justPaid, setJustPaid] = useState<{ propertyId: string; year: number; month: number } | null>(null);
  const [yearKey, setYearKey] = useState(0);
  /** Οι περιοχές που δεν διαβάστηκαν στην τελευταία φόρτωση. Κενό σημαίνει όλα. */
  const [failedReads, setFailedReads] = useState<string[]>([]);
  // Οι διορθώσεις που αφορούν τον χρήστη (public.my_corrections), μαζί με την πρώτη φόρτωση.
  const [corrections, setCorrections] = useState<CorrectionRow[]>([]);
  /** Το «Δοκίμασε ξανά» τρέχει: το κουμπί σβήνει ώσπου να γυρίσει η απάντηση. */
  const [retrying, setRetrying] = useState(false);
  // ΤΟ ΑΠΟΤΕΛΕΣΜΑ ΤΗΣ ΝΕΑΣ ΔΟΚΙΜΗΣ ΛΕΓΕΤΑΙ. Με επιτυχία η ειδοποίηση φεύγει μαζί
  // με το κουμπί που είχε την εστίαση: χωρίς αυτά, ο χρήστης πληκτρολογίου
  // βρισκόταν στην αρχή της σελίδας και ο αναγνώστης οθόνης δεν έλεγε τίποτα.
  const retryAsked = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [retryNote, setRetryNote] = useState('');

  const propIds = useMemo(() => properties.map(p => p.id), [properties]);

  const load = useCallback(async (turn: LoadTurn) => {
    // ═══ ΚΑΘΕ ΑΝΑΓΝΩΣΗ ΕΡΧΕΤΑΙ ΜΕ ΤΟ ΣΦΑΛΜΑ ΤΗΣ ═══════════════════════════════
    // Ηταν είκοσι αναγνώσεις που γύριζαν ΜΟΝΟ τα δεδομένα: μια αποτυχία έφτανε
    // στην οθόνη ως άδεια λίστα, δηλαδή «0€» στο Ταμείο και «Δεν εκκρεμεί
    // τίποτα» στην ατζέντα, στην πρώτη οθόνη που βλέπει ο ιδιοκτήτης. Βρέθηκε
    // στην αξιολόγηση της 08/10/2026. Τώρα κάθε αποτυχία έχει όνομα και η οθόνη
    // λέει τι δεν διάβασε, αντί να το παρουσιάζει ως μηδέν.
    const [exp,bil,tsk,ten,ci,iv,ln,hs,allExp,allTen,allRc,rp,mnt,decl,yr,allYearRents,allStays,ownerRows,taxEvents,doneTasks,itx,cor,corEn] = await Promise.all([
      expenseStore.ledgerWithError(supabase,prop.id,{ userId, from:`${year}-01-01`, columns:'*' }),
      billStore.ofPropertyWithError<Bill>(supabase,prop.id,'*',userId),
      // Δεν είναι πια πέντε για μια χωριστή κάρτα: τροφοδοτούν την ΕΝΙΑΙΑ
      // ατζέντα, που τις ταξινομεί μαζί με όλα τα υπόλοιπα κατά προθεσμία.
      supabase.from('maintenance_tasks').select('*').eq('property_id',prop.id).eq('user_id',userId).eq('completed',false).order('due_date').limit(60),
      // Η συχνότητα και η ημέρα λήξης: οι επόμενοι 12 μήνες βάζουν την τριμηνιαία
      // δόση στον μήνα της, όχι ένα μίσθωμα κάθε μήνα.
      tenantStore.currentAllWithError<Tenant & TenantFull>(supabase,prop.id,'id,monthly_rent,lease_start,lease_end,e_payment,payment_frequency,rent_due_day',userId),
      checklist.openWithError<{ due_date:string|null; status:string; priority:string }>(supabase,prop.id,checklist.AGENDA_COLUMNS,userId),
      inventory.ofPropertyWithError<{ name?:string|null; warranty_expiry:string|null; condition:string|null }>(supabase,prop.id,'name,warranty_expiry,condition',userId),
      loanStore.ofPropertyWithError(supabase,prop.id,userId),
      stayStore.ofPropertyWithError<HostStay>(supabase,prop.id,`id,declared_at,${stayStore.DECLARABLE_COLUMNS}`,userId),
      // Χωριστά: ΟΛΕΣ οι δαπάνες (κάθε έτους) για το γράφημα με επιλογή έτους.
      // Οι επαναλαμβανόμενες (πάγιες) προβάλλονται στους επόμενους μήνες/έτη.
      expenseStore.ledgerWithError(supabase,prop.id,{ userId, columns:'amount,date,category,is_recurring,recurring_frequency' }),
      // Μόνο πλήθη (head) για τα πλακίδια-σύνοψη Επαφές / Αρχείο.
      // ΟΛΟ το χαρτοφυλάκιο: ο φόρος ενοικίων είναι προοδευτικός στο ΣΥΝΟΛΟ (Ε1),
      // οπότε δεν αρκούν τα δεδομένα του επιλεγμένου ακινήτου. Ίδια σειρά
      // προτεραιότητας με το resolveRent: μισθωτήριο → actual → target → ακίνητο.
      tenantStore.ofUserWithError<TenRow & tenantStore.TenantStatus & OblTenant>(supabase,userId,'id,monthly_rent,property_id,e_payment,payment_frequency,status,move_out_date,lease_start,lease_end'),
      supabase.from('rent_config').select('property_id,actual_rent,target_rent').in('property_id',propIds).eq('user_id',userId),
      // ΤΟ ΤΑΜΕΙΟ. Μόνο οι ΑΠΛΗΡΩΤΕΣ περίοδοι — οι πληρωμένες είναι ιστορικό και
      // ζουν στον Ενοικιαστή. Ό,τι δεν εμφανίζεται, δεν κατεβαίνει.
      // ΚΑΙ ΤΟ `id`: με αυτό η κάρτα του Ταμείου εισπράττει επιτόπου, αντί να
      // στέλνει τον ιδιοκτήτη να ξαναβρεί τη δόση που μόλις του έδειξε.
      // Το `tenant_id`: το «Πληρώθηκε» κλείνει την υπενθύμιση της ΣΩΣΤΗΣ μίσθωσης.
      rentStore.ofPropertyWithError<{ id:string|null; amount:number|null; due_date:string|null; paid:boolean|null; period_year:number|null; period_month:number|null; tenant_id:string|null; tenant_declared:boolean|null }>(supabase,prop.id,'id,amount,due_date,paid,period_year,period_month,tenant_id,tenant_declared',userId,{ paid:false }),
      supabase.from('inventory_maintenance').select('task,item_name,next_due,est_cost').eq('property_id',prop.id),
      // ΠΟΤΕ ΚΑΤΑΓΡΑΦΗΚΕ Η ΔΗΛΩΣΗ ΜΙΣΘΩΣΗΣ. Η υποχρέωση εμφανιζόταν για ενενήντα
      // μέρες γύρω από την προθεσμία ασχέτως υποβολής, ενώ υποβάλλεται μία φορά.
      // Το LeaseDeclaration γράφει ήδη εδώ· έλειπε μόνο η ανάγνωση.
      supabase.from('activity_log').select('created_at,metadata')
        .eq('user_id',userId).eq('action','lease_declaration_submitted').eq('entity_id',prop.id)
        .order('created_at',{ascending:false}).limit(1),
      rentStore.ofPropertyWithError<IncomeRent>(supabase,prop.id,rentStore.INCOME_COLUMNS,userId,{ year }),
      rentStore.ofUserWithError<IncomeRent & { property_id: string }>(supabase,userId,`property_id,${rentStore.INCOME_COLUMNS}`,{ year }),
      stayStore.ofUserWithError<StayAmountLike & { property_id: string }>(supabase,userId,stayStore.PORTFOLIO_COLUMNS),
      profileType === 'professional'
        ? supabase.from('clients').select('id').eq('user_id',userId).eq('type','owner')
        : Promise.resolve({ data: null, error: null }),
      // ΤΙ ΕΚΛΕΙΣΕ ΑΛΛΟΥ. Η δόση ΕΝΦΙΑ που σημειώθηκε πληρωμένη στο Ημερολόγιο ή
      // στις Εκκρεμότητες δεν ξαναεμφανίζεται εδώ (lib/facts/deadlines).
      calendar.closableStatesWithError(supabase,prop.id),
      checklist.closedWithError<{ note:string|null; status:string|null }>(supabase,prop.id,'note,status',userId),
      // ΟΙ ΔΟΣΕΙΣ ΤΟΥ ΦΟΡΟΥ ΕΙΣΟΔΗΜΑΤΟΣ ΘΕΛΟΥΝ ΤΟ ΧΑΡΤΙ. Χωρίς σαρωμένο
      // εκκαθαριστικό οι 12 μήνες γράφουν «λείπει», όχι ποσό που μαντέψαμε.
      documentStore.incomeTaxStatementsWithError(supabase,prop.id,userId),
      // ΔΙΟΡΘΩΣΕΙΣ ΛΑΘΟΥΣ ΔΙΚΟΥ ΜΑΣ (lib/legal/corrections.ts). Στην ίδια φόρτωση με
      // τους αριθμούς, ώστε η γραμμή να μην εμφανίζεται αργότερα και να τους σπρώχνει.
      supabase.rpc('my_corrections'),
      // Η αγγλική πηγή ζει στον πίνακα (20261222140000): η my_corrections κρατά το
      // σχήμα της. Λίγες γραμμές, που ο συνδεδεμένος διαβάζει ήδη.
      supabase.from('corrections').select('id,source_en').not('source_en','is',null),
    ]);
    // Νεότερη φόρτωση ξεκίνησε στο μεταξύ (ριπή ζωντανών συμβάντων, αλλαγή
    // ακινήτου ή έτους): η παλιά απάντηση δεν γράφει πάνω στη νέα.
    if (!turn.isLatest()) return;
    // Ποια περιοχή δεν διαβάστηκε. Η ετικέτα είναι αυτή που διαβάζει ο χρήστης.
    const failures = readFailures([
      ['Δαπάνες', exp.error], ['Δαπάνες', allExp.error], ['Λογαριασμοί', bil.error],
      ['Ενοίκια', rp.error], ['Ενοίκια', yr.error], ['Ενοίκια', allYearRents.error], ['Ενοίκια', allRc.error],
      ['Ενοικιαστές', ten.error], ['Ενοικιαστές', allTen.error], ['Δάνεια', ln.error],
      ['Διαμονές', hs.error], ['Διαμονές', allStays.error], ['Ιδιοκτήτες', ownerRows.error],
      ['Εκκρεμότητες', tsk.error], ['Εκκρεμότητες', ci.error], [LEASE_DECL_AREA, decl.error],
      [TAX_DEADLINES_AREA, taxEvents.error], [TAX_DEADLINES_AREA, doneTasks.error],
      ['Εξοπλισμός', iv.error], ['Εξοπλισμός', mnt.error],
      ['Φορολογικά έγγραφα', itx.error],
    ]);
    if (failures.length) captureError(new Error('overview: αποτυχημένες αναγνώσεις'), { failed: failures.join(',') });
    setFailedReads(failures);
    if (retryAsked.current) {
      retryAsked.current = false;
      setRetryNote(failures.length ? 'Η νέα δοκιμή δεν τα φόρτωσε όλα.' : 'Φορτώθηκαν όλα.');
      if (!failures.length) headingRef.current?.focus();
    }
    setClosedTax(closedTaxRefs(taxEvents.rows, doneTasks.rows)); setClosedDecls(closedLeaseDecls(taxEvents.rows));
    setIncomeTaxDocs(itx.statements);
    // Αποτυχία εδώ δεν είναι «δεν διαβάστηκε» για τον χρήστη: χωρίς απάντηση
    // απλώς δεν δείχνεται γραμμή και το email φτάνει ούτως ή άλλως.
    setCorrections(withSourceEn(!cor.error && Array.isArray(cor.data) ? cor.data as CorrectionRow[] : [], corEn.error ? null : corEn.data));
    setExpenses((exp.rows||[]) as Expense[]); setBills(bil.rows); setTasks(tsk.data||[]); setTenant(ten.rows?.[0]||null);
    setRentPeriods(rp.rows); setMaint((mnt.data||[]) as OblMaint[]); setTenantFull(ten.rows?.[0]||null);
    setLeaseDecl(declRecordOf(decl.data?.[0]));
    setChk(ci.rows); setInv(iv.rows); setLoans(ln.views); setHostStays(hs.rows); setYearRents(yr.rows); setAllExpenses((allExp.rows||[]) as { amount:number; date:string; category:string; is_recurring?:boolean; recurring_frequency?:string|null }[]);
    // ΑΚΡΙΒΩΣ οι στήλες του select('property_id,actual_rent,target_rent') — όχι
    // ολόκληρη η γραμμή του rent_config. Με `any` το `r.property_id` δεν
    // ελεγχόταν καν ως όνομα στήλης.
    // Το `property_id` είναι nullable στο σχήμα (rent_config.property_id uuid,
    // χωρίς NOT NULL — baseline.sql:2722 / RentConfigRow, tables.ts:1018), άρα ο
    // χάρτης συμπεραινόταν ως `Map<string|null, …>`. Η ορφανή ρύθμιση με κλειδί
    // `null` ΔΕΝ επιστρεφόταν ποτέ από το `get(p.id)` παρακάτω (το p.id είναι
    // πάντα string) — ο κίνδυνος είναι ότι ο τύπος του κλειδιού ΕΠΕΤΡΕΠΕ να
    // ρωτήσει κάποιος αργότερα με μια nullable τιμή και να πάρει τη ρύθμιση
    // λάθος ακινήτου. Το κλειδί δηλώνεται `string` και οι ορφανές πετιούνται.
    type RcRow = { property_id: string | null; actual_rent: number | null; target_rent: number | null };
    const rcById = new Map<string, RcRow>();
    ((allRc.data||[]) as RcRow[]).forEach(r => { if (r.property_id) rcById.set(r.property_id, r); });
    // Κρατάμε τον ΜΕΓΑΛΥΤΕΡΟ ενοικιαστή ανά ακίνητο, μαζί με τον τρόπο είσπραξής
    // ΤΟΥ: αλλιώς θα ζευγαρώναμε το ενοίκιο του ενός με τη δήλωση του άλλου.
    // `e_payment !== false` και όχι `=== true`: κενή στήλη σημαίνει «δεν το έχει
    // δηλώσει» και η προεπιλογή της ίδιας της φόρμας είναι τραπεζική είσπραξη.
    // ΚΑΙ ΜΟΝΟ ΟΣΟΙ ΜΕΝΟΥΝ ΑΚΟΜΗ. Εδώ δεν υπήρχε κανένα φίλτρο κατάστασης: το
    // ενοίκιο μισθωτή που έφυγε πέρσι έμπαινε στη φορολογική ενοποίηση όλου του
    // χαρτοφυλακίου και μαζί του ο τρόπος είσπραξής του.
    setLeavers(allTen.rows.filter(t=>t.property_id===prop.id && !!t.move_out_date));
    const tenById = new Map<string,{ monthly:number; viaBank:boolean }>();
    allTen.rows.filter(t=>!tenantStore.hasLeft(t)).forEach(t=>{
      const v = Number(t.monthly_rent)||0;
      if (v > (tenById.get(t.property_id)?.monthly ?? 0)) tenById.set(t.property_id, { monthly: v, viaBank: t.e_payment !== false });
    });
    const spansOf = (pid: string) => tenantStore.leaseSpans(allTen.rows.filter(t => t.property_id === pid));
    setPortfolioRents(properties.map(p => {
      const rc = rcById.get(p.id);
      const fromTenant = tenById.get(p.id);
      // Χωρίς ενοικιαστή δεν υπάρχει δηλωμένος τρόπος είσπραξης: το ενοίκιο
      // είναι στόχος, όχι πραγματική είσπραξη και η προεπιλογή είναι τράπεζα.
      return { property_id: p.id, lease: fromTenant?.monthly || null, leases: spansOf(p.id), target: targetMonthlyOf(rc, p.target_rent), viaBank: fromTenant?.viaBank ?? true };
    }));
    setPortfolioIncome({
      rents: allYearRents.rows, stays: allStays.rows,
      owners: ownerRows.data ? new Set((ownerRows.data as { id: string }[]).map(r => r.id)) : null,
    });
    setLoadedFor(`${prop.id}|${year}`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prop.id, userId, year, propIds, profileType]);

  // Η ΣΗΜΑΙΑ ΦΟΡΤΩΣΗΣ ΜΠΑΙΝΕΙ ΜΕΣΑ ΣΤΗΝ ΑΛΥΣΙΔΑ, ΟΧΙ ΠΡΙΝ ΑΠΟ ΑΥΤΗΝ. Γραμμένη
  // στο σώμα του effect, προκαλεί δεύτερη απόδοση ΠΡΙΝ καν ξεκινήσει το αίτημα.
  // Μέσα στην ασύγχρονη συνάρτηση κάνει την ίδια δουλειά, χωρίς την επιπλέον
  // απόδοση και σταματά να ενοχλεί τον κανόνα set-state-in-effect.
  // Η πρώτη φόρτωση δεν ανήκει στο effect του καναλιού: δύο δουλειές, δύο σώματα.
  // Η `reload` συγχωνεύει τις ριπές των ζωντανών συνδρομών σε μία φόρτωση.
  const reload = useLoad(load);

  useEffect(() => {
    // Real-time: κάθε αλλαγή σε άλλα tabs ενημερώνει ζωντανά την Επισκόπηση
    const ch = supabase.channel(`overview_${prop.id}`)
      .on('postgres_changes', { event:'*', schema:'public', table:'bills',             filter:`property_id=eq.${prop.id}` }, () => { void reload(); })
      .on('postgres_changes', { event:'*', schema:'public', table:'expenses',          filter:`property_id=eq.${prop.id}` }, () => { void reload(); })
      .on('postgres_changes', { event:'*', schema:'public', table:'tenants',           filter:`property_id=eq.${prop.id}` }, () => { void reload(); })
      .on('postgres_changes', { event:'*', schema:'public', table:'maintenance_tasks', filter:`property_id=eq.${prop.id}` }, () => { void reload(); })
      .on('postgres_changes', { event:'*', schema:'public', table:'checklist_items',   filter:`property_id=eq.${prop.id}` }, () => { void reload(); })
      .on('postgres_changes', { event:'*', schema:'public', table:'loans',             filter:`property_id=eq.${prop.id}` }, () => { void reload(); })
      .on('postgres_changes', { event:'*', schema:'public', table:'client_stays',       filter:`property_id=eq.${prop.id}` }, () => { void reload(); })
      .on('postgres_changes', { event:'*', schema:'public', table:'inventory_items',     filter:`property_id=eq.${prop.id}` }, () => { void reload(); })
      .on('postgres_changes', { event:'*', schema:'public', table:'contacts',            filter:`property_id=eq.${prop.id}` }, () => { void reload(); })
      .on('postgres_changes', { event:'*', schema:'public', table:'property_documents',  filter:`property_id=eq.${prop.id}` }, () => { void reload(); })
      .on('postgres_changes', { event:'*', schema:'public', table:'rent_payments',        filter:`property_id=eq.${prop.id}` }, () => { void reload(); })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prop.id, reload]);

  // ── ΜΙΑ ΔΑΠΑΝΗ, ΕΝΑ ΣΥΝΟΛΟ, ΣΕ ΟΛΕΣ ΤΙΣ ΟΘΟΝΕΣ ──────────────────────────
  // Εδώ αθροίζονταν ΜΟΝΟ οι γραμμές του πίνακα `expenses`. Ο απλήρωτος
  // λογαριασμός όμως δεν έχει δαπάνη πίσω του — η δαπάνη γεννιέται στην πληρωμή.
  // Άρα το ίδιο ευρώ μετρούσε στις «Δαπάνες» και στη «Σύγκριση», δεν μετρούσε
  // εδώ, αλλά μετρούσε στο «Χρωστάω» της ΙΔΙΑΣ οθόνης, τετρακόσια εικονοστοιχεία
  // πιο πάνω. Το lib/expenses/ledger.ts γράφτηκε ακριβώς γι’ αυτό, με το σχόλιο
  // «τρεις οθόνες, τρία διαφορετικά σύνολα» — και η Επισκόπηση δεν το κάλεσε ποτέ.
  const ledger = useMemo(() => mergeLedger(bills, expenses), [bills, expenses]);
  useEffect(() => {
    let live = true;
    const py = year - 1;
    void Promise.all([
      expenseStore.ledgerWithError(supabase, prop.id, { userId, from: `${py}-01-01`, to: `${py}-12-31`, columns: '*' }),
      rentStore.ofPropertyWithError<IncomeRent>(supabase, prop.id, rentStore.INCOME_COLUMNS, userId, { year: py }),
      rentStore.ofUserWithError<IncomeRent & { property_id: string }>(supabase, userId, `property_id,${rentStore.INCOME_COLUMNS}`, { year: py }),
    ]).then(([pe, pr, pa]) => {
      if (!live) return;
      setPrevYearRows(pe.error || pr.error || pa.error ? null
        : { year: py, propertyId: prop.id, expenses: (pe.rows || []) as Expense[], rents: pr.rows || [], allRents: pa.rows || [] });
    });
    return () => { live = false; };
  }, [supabase, prop.id, userId, year]);
  // Οι 12 μήνες της αρχικής θέλουν και τις περσινές γραμμές: ως τότε `null`. Κάθε γραμμή μία φορά.
  const flow = useMemo(() => {
    if (!simple || !prevYearRows || prevYearRows.propertyId !== prop.id) return null;
    const once = <R extends object>(rows: readonly R[]) => [...new Map(rows.map((r, n) => [(r as { id?: string }).id ?? n, r])).values()];
    return lastYear({
      rents: [...prevYearRows.rents, ...yearRents], stays: hostStays, today: todayAthens,
      entries: mergeLedger(bills, once([...prevYearRows.expenses, ...expenses])).entries,
    });
  }, [simple, prevYearRows, prop.id, yearRents, hostStays, todayAthens, bills, expenses]);
  // ΤΟ ΕΤΟΣ ΚΟΒΕΤΑΙ ΕΔΩ, ΓΙΑΤΙ ΤΟ ΕΡΩΤΗΜΑ ΤΩΝ ΛΟΓΑΡΙΑΣΜΩΝ ΔΕΝ ΤΟ ΚΟΒΕΙ.
  // Οι δαπάνες ζητούνται με `gte('date', 1η Ιανουαρίου)`· οι λογαριασμοί χωρίς
  // κανένα φίλτρο. Άρα το «ως σήμερα» του 2026 περιείχε και απλήρωτο λογαριασμό
  // του 2024. Το φίλτρο μπαίνει πάνω στο ημερολόγιο και όχι στο ερώτημα, ώστε να
  // χρησιμοποιεί ΤΗΝ ΙΔΙΑ ημερομηνία που μετρά το ίδιο το ημερολόγιο — ο
  // λογαριασμός χωρίς προθεσμία παίρνει την ημερομηνία δημιουργίας, κάτι που
  // ένα `gte('due_date')` στον διακομιστή θα το πετούσε σιωπηλά έξω.
  // ΚΑΙ ΧΩΡΙΣ ΤΟΝ ΔΙΑΚΟΠΤΗ «ΜΕΤΡΑ ΣΤΑ ΣΤΑΤΙΣΤΙΚΑ». Τα σύνολα του έτους είναι
  // χρήματα που πληρώθηκαν ή οφείλονται: Επισκόπηση, Δαπάνες, Αποδόσεις και
  // Λογιστική τα λένε ίδια (10.159,70€ στο demo, όχι 10.128,50€ στη μία από
  // τις τέσσερις). Ο διακόπτης κρίνει τις συγκρίσεις μηνών στις Δαπάνες.
  const entriesOfYear = useMemo(
    () => ledger.entries.filter(e => e.date.startsWith(`${year}-`)),
    [ledger.entries, year]);
  // ── ΟΙ ΔΑΠΑΝΕΣ ΤΟΥ ΕΤΟΥΣ ΑΠΟ ΤΟ lib/facts (05.10.2026) ────────────────────
  // Πληρωμένες ως σήμερα + προγραμματισμένες έως 31/12 (+ ληξιπρόθεσμες): ο ίδιος
  // ορισμός με το Χαρτοφυλάκιο, τις Αποδόσεις, τη Λογιστική και τη Νόα.
  const yExp = yearExpensesOf(ledger.entries, year, todayAthens);
  // Ο ΕΝΦΙΑ ΤΟΥ ΕΤΟΥΣ ΑΠΟ ΤΗΝ ΙΔΙΑ ΠΗΓΗ ΜΕ ΤΗ ΛΟΓΙΣΤΙΚΗ. Τα στοιχεία του ακινήτου
  // έγραφαν «Εκτιμώμενος ΕΝΦΙΑ» με το ωμό `enfia` της καρτέλας: άλλο ποσό από
  // την Κατάσταση όταν ο πίνακας ΕΝΦΙΑ είχε φετινό ή περσινό και λάθος όνομα όταν
  // το ποσό ήταν του εκκαθαριστικού. Η ετικέτα λέει πλέον από πού βγήκε.
  const [enfiaSettings] = useEnfiaSettings(prop.id, userId);
  // Το πλήθος δόσεων του εκκαθαριστικού του ΑΦΜ: ίδιο με το Ημερολόγιο (enfiaTotals.ts).
  const enfiaCounts = useEnfiaInstalmentCounts(prop.id, userId);
  const enfiaFacts = {
    stored: prop.enfia, value: prop.value, objValue: prop.obj_value == null ? null : Number(prop.obj_value),
    sqm: prop.sqm, yearBuilt: prop.year_built, floor: prop.floor,
    propType: prop.prop_type, ownershipPct: prop.ownership == null ? null : Number(prop.ownership), postalCode: prop.postal_code,
    instalmentCounts: enfiaCounts,
  };
  const enfiaNow = enfiaYear(enfiaSettings, year, enfiaFacts);
  const totalExpYear = yExp.total;
  // ── «ΩΣ ΣΗΜΕΡΑ» ΣΗΜΑΙΝΕΙ ΩΣ ΣΗΜΕΡΑ ──────────────────────────────────────
  // Το φίλτρο κρατούσε μόνο το έτος, οπότε ο λογαριασμός ρεύματος που λήγει σε
  // έναν μήνα μετρούσε στο «1.890,00€ ως σήμερα» ενώ ως σήμερα ήταν 1.821,00€.
  // Δύο σύνολα με δύο ονόματα: το έτος (για προβολή και αναφορά) και το ως
  // σήμερα (για τον υπότιτλο, τη Νόα και τα ευρήματα που διαιρούν με μήνες).
  const totalExpToDate = yExp.paid + yExp.overdue + yExp.pending;
  // Οι πέντε μεγαλύτερες κατηγορίες του έτους για την αναφορά PDF και οι
  // υπόλοιπες μαζί ως «Λοιπές» (02.10.2026): με σκέτες τις πέντε, το «Σύνολο
  // δαπανών» του πίνακα δεν έβγαινε ίσο με τις «Συνολικές δαπάνες» από πάνω. Παράγονται
  // από το ΙΔΙΟ ημερολόγιο με το ποσό που τυπώνεται δίπλα τους — πριν έβγαιναν
  // από τον σκέτο πίνακα δαπανών, οπότε το άθροισμα των γραμμών δεν έβγαζε το
  // σύνολο που έγραφε η ίδια η αναφορά από πάνω.
  const catEntries = useMemo(() => {
    const m: Record<string, number> = {};
    entriesOfYear.forEach(e => { m[e.category] = (m[e.category] || 0) + e.amount; });
    const all = Object.entries(m).sort((a, b) => b[1] - a[1]);
    if (all.length <= 6) return all;
    const rest = all.slice(5).reduce((s, [, v]) => s + v, 0);
    return [...all.slice(0, 5), ['Λοιπές', rest] as [string, number]];
  }, [entriesOfYear]);
  // ΤΑΣΗ ΔΑΠΑΝΩΝ: ΙΔΙΟ ΔΙΑΣΤΗΜΑ, ΟΧΙ ΟΛΟΚΛΗΡΟ ΤΟ ΠΡΟΗΓΟΥΜΕΝΟ ΕΤΟΣ.
  // Πριν, το YTD (π.χ. δύο μήνες) συγκρινόταν με τους δώδεκα μήνες της περσινής
  // χρονιάς, οπότε κάθε Φεβρουάριο ο χρήστης διάβαζε «−78% σε σχέση με πέρσι» —
  // αριθμός που δεν έλεγε τίποτα για τη συμπεριφορά του, μόνο ότι ο χρόνος μόλις
  // ξεκίνησε. Τώρα συγκρίνονται Ιαν–τρέχων μήνας με Ιαν–ίδιο μήνα πέρσι.
  // Η ΧΡΟΝΙΑ ΚΑΙ Ο ΜΗΝΑΣ ΔΙΑΒΑΖΟΝΤΑΙ ΩΣ ΚΕΙΜΕΝΟ. Εδώ γραφόταν
  // `new Date(e.date).getFullYear()`: ανάγνωση σε UTC, ερώτηση σε τοπική ώρα.
  // Η δαπάνη της 1ης Ιανουαρίου έφευγε από τη χρονιά της για κάθε χρήστη σε
  // ζώνη με αρνητική απόκλιση — και ο κώδικας τρέχει στον περιηγητή ΤΟΥ.
  const expThisY = allExpenses.filter(e => isoYear(e.date) === year).reduce((s,e)=>s+e.amount,0);
  const expPrevSame = allExpenses.filter(e => isoYear(e.date) === year-1 && (isoMonth(e.date) ?? 13) <= month).reduce((s,e)=>s+e.amount,0);
  const expDeltaPct = expPrevSame > 0 ? Math.round((expThisY - expPrevSame)/expPrevSame*100) : null;
  // Διαχωρισμός πληρωμένων/εκκρεμών: το σύνολο (accrual) οδηγεί την απόδοση, αλλά
  // δείχνουμε ξεχωριστά τι έχει πληρωθεί και τι εκκρεμεί (π.χ. σαρωμένοι λογαριασμοί).
  // Single source of truth: ίδιος υπολογισμός ενοικίου/αξίας/απόδοσης παντού.
  const rentRes = resolveRent({ tenantRent: tenant?.monthly_rent, targetRent: prop.target_rent });
  const rent = rentRes.value;
  // ΤΟ ΕΝΟΙΚΙΟ ΑΠΟ ΤΟΝ ΣΤΟΧΟ ΕΙΝΑΙ ΕΚΤΙΜΗΣΗ ΚΑΙ ΤΟ ΛΕΕΙ. Χωρίς ενοικιαστή το
  // `resolveRent` πέφτει στον στόχο και τα πλακίδια έγραφαν «Έσοδα από
  // ενοίκια 7.440,00€» και φόρο πάνω σε αυτό, ενώ η ατζέντα της ίδιας οθόνης
  // ζητούσε «Πρόσθεσε ενοικιαστή». Το Χαρτοφυλάκιο το σημειώνει ήδη «εκτίμηση».
  const rentIsTarget = rentRes.source === 'target';
  const propValue = resolveValue(prop.value, prop.obj_value).value;
  // ══ ΤΑ ΕΣΟΔΑ ΤΟΥ ΑΚΙΝΗΤΟΥ ΕΙΝΑΙ ΟΣΑ ΕΙΣΠΡΑΧΘΗΚΑΝ, ΟΧΙ ΤΟ ΕΝΟΙΚΙΟ × 12 ══════
  // Η απόδοση εδώ ήταν ενοίκιο ενοικιαστή ή στόχος × 12. Βραχυχρόνιο χωρίς
  // στόχο έβγαινε 0,00% ενώ το Χαρτοφυλάκιο έδειχνε 6,60% για το ίδιο ακίνητο.
  // Τώρα, όπου υπάρχουν διαμονές ή δόσεις, μετρά ο ΚΟΙΝΟΣ υπολογισμός με το
  // Χαρτοφυλάκιο (lib/income/propertyIncome.ts) σε ετήσιο ρυθμό. Χωρίς καμία
  // καταγραφή μένει το ενοίκιο × 12, με την ίδια σήμανση εκτίμησης όπως πριν.
  // ΤΑ ΕΣΟΔΑ ΑΠΟ ΤΟ lib/facts. Χωρίς μίσθωση δεν υπάρχει εκτίμηση από ξεχασμένο
  // μίσθωμα· με μίσθωση η βάση είναι το συμφωνημένο μίσθωμα × 12 και ο ετήσιος
  // ρυθμός των διαμονών λέγεται «εκτίμηση», γιατί είναι προβολή.
  // ΤΟ ΕΣΟΔΟ ΤΗΣ ΑΠΟΔΟΣΗΣ ΕΙΝΑΙ ΕΝΑ ΚΑΙ ΤΟ ΙΔΙΟ ΜΕ ΤΙΣ ΑΠΟΔΟΣΕΙΣ (07.10.2026,
  // lib/facts/income: `yieldIncome`). Με μίσθωση, το μίσθωμα × 12 («αναμενόμενα
  // με βάση τη μίσθωση»)· οι δόσεις ως σήμερα είναι το ταμείο, δίπλα. Πριν, οι
  // Αποδόσεις έβγαζαν την απόδοση από τις δόσεις σε ετήσιο ρυθμό.
  const fi = rentIncome({ status: propertyStatus(prop), rents: yearRents, stays: hostStays, year, today: todayAthens,
    value: propValue, estimateMonthly: tenant?.monthly_rent });
  const yi = yieldIncome(fi);
  const inc = { source: fi.source, receivedToDate: fi.received, estimated: fi.estimated };
  const incomeRecorded = yi.basis !== 'none';
  const fromLease = yi.basis === 'lease';
  const incomeMonthly = incomeRecorded ? yi.annual / 12 : rent;
  const incomeIsEstimate = incomeRecorded ? yi.estimated : rentIsTarget;
  // Δάνεια: εκτιμώμενη μηνιαία δόση και δείκτης δανείου προς αξία (η Επισκόπηση «ξέρει» πλέον τα δάνεια).
  // ΜΙΑ ΓΡΑΦΗ ΓΙΑ ΤΗ ΔΟΣΗ: η ίδια συνάρτηση με τον Προϋπολογισμό, με το ίδιο
  // φίλτρο ενεργών. Εδώ αθροιζόταν `annuityMonthly` σε ΟΛΑ τα δάνεια· το
  // ξεπληρωμένο χρέωνε δόση που δεν υπάρχει.
  const monthlyDebt = loansInstalmentTotal(loans);
  const hasActiveLoan = loans.some(isActiveLoan);
  // ΤΟ ΥΠΟΛΟΙΠΟ, ΟΧΙ ΤΟ ΑΡΧΙΚΟ ΚΕΦΑΛΑΙΟ. Ο δείκτης διαιρούσε το ποσό που
  // δόθηκε πριν από χρόνια με τη σημερινή αξία, σαν να μην είχε πληρωθεί καμία
  // δόση. Με ημερομηνία έναρξης μετρά το ανεξόφλητο υπόλοιπο· χωρίς αυτήν, η
  // ετικέτα λέει ρητά ότι πρόκειται για το αρχικό ποσό.
  const debtKnownAge = loans.every(l => !!l.start_date && !isNaN(Date.parse(l.start_date)) && (l.years||0) > 0);
  const totalDebt = loans.reduce((s,l)=>{
    const started = l.start_date ? Date.parse(l.start_date) : NaN;
    if (isNaN(started) || !(l.years||0)) return s + (l.amount||0);
    const elapsed = Math.max(0, (Date.parse(todayAthens) - started) / (365.25 * 864e5));
    return s + remainingBalance(l.amount||0, l.rate||0, l.years||0, elapsed);
  },0);
  const debtLtv = propValue>0 && totalDebt>0 ? (totalDebt/propValue)*100 : 0;
  // Έσοδα φιλοξενίας από το Πελατολόγιο (διαμονές συνδεδεμένες σε αυτό το ακίνητο): η
  // Επισκόπηση «ξέρει» πλέον τα πραγματικά έσοδα βραχυχρόνιας, όχι μόνο τον στόχο ενοικίου.
  const todayIso = athensToday();
  // ΕΙΣΠΡΑΞΕΙΣ ΦΙΛΟΞΕΝΙΑΣ ΑΠΟ ΤΟ lib/facts (05.10.2026). Το payout (ό,τι μπήκε
  // στον λογαριασμό) και το δηλωτέο βγαίνουν από τις ΙΔΙΕΣ διαμονές με το ΙΔΙΟ
  // κλάσμα νυχτών του έτους. Πριν, το πλακίδιο μετρούσε τις διαμονές με άφιξη
  // μέσα στο έτος και τα έσοδα τις νύχτες του έτους: η κράτηση της Πρωτοχρονιάς
  // έπεφτε αλλού σε κάθε αριθμό.
  const hosting = hostingReceipts(hostStays, year, todayAthens);
  const hostingYTD = hosting.payout;
  const hostingNights = hosting.nights;
  const nextArrival = hostStays.map(s=>s.check_in).filter((d): d is string => !!d && d>=todayIso).sort()[0] || null;
  // ── ΟΙ ΔΑΠΑΝΕΣ ΤΗΣ ΧΡΟΝΙΑΣ, ΧΩΡΙΣ ΠΡΟΒΟΛΗ (05.10.2026) ────────────────────
  // Εδώ ζούσε μια «ετήσια προβολή»: πάγιες × επαναλήψεις + απλήρωτοι. Ήταν
  // άλλο νούμερο από το πλακίδιο και από κάθε άλλη οθόνη και η καθαρή απόδοση
  // στηριζόταν σε αυτό. Τώρα η χρονιά είναι ό,τι έχει καταχωρηθεί γι' αυτήν:
  // πληρωμένες ως σήμερα + προγραμματισμένες έως 31/12 (lib/facts/expenses.ts).
  const projectedExpYear = yExp.total;
  // ── Η ΠΡΟΜΗΘΕΙΑ ΤΗΣ ΠΛΑΤΦΟΡΜΑΣ, ΜΙΑ ΦΟΡΑ (07.10.2026) ─────────────────────
  // Το `platform_fee` κάθε διαμονής δεν έμπαινε πουθενά εδώ: η καθαρή απόδοση και
  // το «Καθαρό αποτέλεσμα» έβγαιναν σαν η πλατφόρμα να μην κράτησε τίποτα, ενώ οι
  // Αποδόσεις αφαιρούσαν προμήθεια. Ο κανόνας ζει στο lib/facts/platformFees: οι
  // μήνες με δική σου δαπάνη προμήθειας μετρούν από τη δαπάνη (είναι ήδη στις
  // «Δαπάνες έτους»), οι υπόλοιποι από τις διαμονές, στον ρυθμό του εσόδου. Το
  // πλακίδιο των δαπανών μένει ίδιο με τις άλλες οθόνες· η προμήθεια φαίνεται
  // χωριστά. Το δηλωτέο και ο φόρος μένουν στο ακαθάριστο.
  const stayFees = yieldPlatformFees(fi, hostStays, { year, today: todayAthens, expenses: yExp.entries });
  const costs = yieldCosts({ recorded: yExp.total, recordedCategories: yExp.entries.map(e => e.category), stayFees: stayFees.annual });
  // ── ΤΑ ΔΥΟ «ΚΑΘΑΡΑ» ΜΕ ΤΗΝ ΙΔΙΑ ΒΑΣΗ ΔΑΠΑΝΩΝ ───────────────────────────
  // Η καθαρή απόδοση αφαιρούσε από το ετήσιο ενοίκιο τις δαπάνες ΩΣ ΣΗΜΕΡΑ,
  // ενώ το «Καθαρό αποτέλεσμα» ακριβώς από πάνω τις δαπάνες ΟΛΟΥ του έτους:
  // «καθαρή 3,00%» αντιστοιχούσε σε 5.550€, όχι στα 4.490€ του πλακιδίου.
  // Τώρα και τα δύο πατούν στην ίδια προβολή έτους· η απόδοση μένει προ φόρου.
  const { annualRent, grossYield, netYield } = computeYields(incomeMonthly, propValue, costs.total);


  // ── Σύνοψη εκκρεμοτήτων για τα πλακίδια ────────────────────────────────────
  // ΑΦΑΙΡΕΘΗΚΕ ο πίνακας `alerts`: 25 γραμμές που κατασκεύαζαν επτά ειδοποιήσεις
  // από τη βάση (λογαριασμοί, εργασίες, checklist, εγγυήσεις, κατάσταση
  // εξοπλισμού) και ΔΕΝ αποδίδονταν πουθενά. Τη δουλειά της «τι χρειάζεται τώρα»
  // την κάνει το InsightsBoard (computeInsights) και το ObligationsPanel· αυτός
  // ο πίνακας ήταν τρίτη, αόρατη μηχανή που πλήρωνε ερωτήματα χωρίς αποδέκτη.
  // Μένουν μόνο τα μεγέθη που εμφανίζονται πραγματικά στα πλακίδια.
  // Ιδια πολιτική με τις άλλες οθόνες, γραμμένη μία φορά (lib/core/time).

  // ── ΦΟΡΟΣ: ΕΝΑΣ ΦΟΡΟΛΟΓΟΥΜΕΝΟΣ, ΟΧΙ ΤΡΕΙΣ ────────────────────────────────
  // Πριν: rentalIncomeTax(annualRent) ανά ακίνητο. Ο ιδιοκτήτης τριών
  // διαμερισμάτων με 8.000€ έκαστο έβλεπε 3 × 1.140€ = 3.420€ αντί για τον
  // πραγματικό φόρο των 24.000€ (4.500€) — υποεκτίμηση 1.080€, με τίτλο
  // «Εκτιμώμενος Φόρος». Τώρα ο φόρος υπολογίζεται μία φορά στο σύνολο του
  // χαρτοφυλακίου και εμφανίζεται το μερίδιο αυτού του ακινήτου, με την εξήγηση
  // από κάτω. Το ενοίκιο του τρέχοντος ακινήτου έρχεται από το resolveRent, ώστε
  // ο φόρος να πατά πάνω στον ίδιο αριθμό που δείχνει το πλακίδιο.
  // ΧΩΡΙΣ ΧΕΙΡΟΚΙΝΗΤΗ ΑΠΟΜΝΗΜΟΝΕΥΣΗ. Το `useMemo` εδώ ΔΕΝ διατηρούνταν από τον
  // μεταγλωττιστή της React: το ανέφερε ρητά («existing memoization could not be
  // preserved») και, επειδή δεν μπορούσε να το κρατήσει, παρέλειπε τη
  // βελτιστοποίηση ΟΛΟΚΛΗΡΟΥ του component. Δηλαδή μια χειροκίνητη απομνημόνευση
  // που υποτίθεται ότι κερδίζει χρόνο κόστιζε τη βελτιστοποίηση των πάντων γύρω
  // της. Ο υπολογισμός είναι καθαρός και ο μεταγλωττιστής τον απομνημονεύει μόνος.
  // ΑΝΑ ΦΟΡΟΛΟΓΟΥΜΕΝΟ ΚΑΙ ΜΕ ΤΑ ΕΣΟΔΑ ΤΟΥ ΚΟΙΝΟΥ ΥΠΟΛΟΓΙΣΜΟΥ. Τα άλλα ακίνητα
  // μετρούσαν το μηνιαίο του μισθωτηρίου ή του στόχου × 12 και σε λογαριασμό
  // επαγγελματία ανακατεύονταν ιδιοκτήτες. Τώρα: ίδιος φορολογούμενος
  // (client_id), έσοδα από δόσεις και διαμονές, όπως και οι Αποδόσεις.
  // ΜΙΑ ΒΑΣΗ ΜΕ ΤΗ ΣΥΓΚΡΙΣΗ ΚΑΙ ΤΟ ΕΝΟΙΚΙΑΣΤΗΣ → ΦΟΡΟΣ (19/10/2026): η
  // `propertyRentTax` (lib/facts/rentTax.ts) φορολογεί το τρέχον ακίνητο ΚΑΙ τα
  // άλλα με την `annualIncomeForTax`. Το τρέχον με τις δόσεις, τις διαμονές και
  // τον ενοικιαστή που φόρτωσε αυτή η οθόνη· τα άλλα με τις γραμμές του χαρτοφυλακίου.
  const taxInputs = new Map(properties.map(p => {
    const row = portfolioRents.find(r => r.property_id === p.id);
    return [p.id, p.id === prop.id
      ? { rents: yearRents, stays: hostStays, leaseMonthly: tenant?.monthly_rent, leases: row?.leases, targetMonthly: row?.target ?? prop.target_rent, viaBank: tenantFull?.e_payment !== false }
      : { rents: portfolioIncome.rents.filter(r => r.property_id === p.id), stays: portfolioIncome.stays.filter(st => st.property_id === p.id),
          leaseMonthly: row?.lease, leases: row?.leases, targetMonthly: row?.target, viaBank: row?.viaBank ?? true }];
  }));
  const rentTax = propertyRentTax({ props: properties, propertyId: prop.id, ownerClientIds: taxpayerScope(profileType, portfolioIncome.owners), income: taxInputs, year, today: todayAthens, individual: isIndividualTaxpayer(profileType, legalForm) });
  const portfolioTax = rentTax.consolidated;
  // Χωρίς `Math.round`: 1.060,20€ γραφόταν «1.060,00€», λεπτά που δεν υπάρχουν.
  // Η στρογγυλοποίηση ανήκει στην εμφάνιση, που ήδη γράφει δύο δεκαδικά.
  // Ο φόρος βγαίνει στο ποσοστό συνιδιοκτησίας· τα πλακίδια δείχνουν όλο το
  // ακίνητο, οπότε ο αριθμός ανάγεται στο ακίνητο με τον ίδιο συντελεστή.
  const estTax = rentTax.tax;
  // Σε συνιδιοκτησία ο αριθμός είναι όλου του ακινήτου· δίπλα του λέγεται το μερίδιο του χρήστη.
  const ownTax = ownershipPctOf(prop) < 100 ? ownerShareOfAmount(estTax, ownershipPctOf(prop)) : null;
  // ΒΡΑΧΥΧΡΟΝΙΑ ΠΟΥ ΕΙΝΑΙ ΕΠΙΧΕΙΡΗΜΑΤΙΚΟ ΕΙΣΟΔΗΜΑ (άρθρο 39Α ΚΦΕ, 27/12/2026): ο
  // φόρος της δεν υπολογίζεται. Κάθε καθαρό εδώ γράφει «πριν από τον φόρο
  // εισοδήματος» και καμία γραμμή δεν δείχνει φόρο 0,00€ (lib/facts/strBusiness.ts).
  const strBusiness = rentTax.strBusiness;
  const SB = EO ? EO.strBusiness : STR_BUSINESS_LABELS;
  const noTax = strBusiness && estTax <= 0;
  const strNote = SB.why({ company: !isIndividualTaxpayer(profileType, legalForm), longTax: !noTax });
  // ΕΝΑ ΝΟΥΜΕΡΟ ΠΡΩΤΟ (02.10.2026). Η Επισκόπηση άνοιγε με ημερομηνία και
  // κουμπί PDF· ο πρώτος αριθμός ήταν κάτω από τη Νόα. Ο ίδιος υπολογισμός με
  // το πλακίδιο «Καθαρό αποτέλεσμα»: σε ακίνητο με έσοδα το καθαρό, αλλιώς οι
  // δαπάνες της χρονιάς.
  const heroIsNet = isLet(prop);
  // ══ ΤΟ ΚΑΘΑΡΟ ΕΙΝΑΙ ΤΟ ΑΘΡΟΙΣΜΑ ΤΩΝ ΜΕΡΩΝ ΠΟΥ ΔΕΙΧΝΕΙ Η ΟΘΟΝΗ (10/12/2026) ══
  // Η κορυφή αφαιρούσε `costs.total`, που κρύβει μέσα την προμήθεια των
  // διαμονών· κανένα πλακίδιο δεν την έγραφε, οπότε έσοδα − δαπάνες − φόρος
  // δεν έβγαινε ποτέ ο αριθμός της κορυφής. Τώρα το καθαρό χτίζεται από τα
  // τέσσερα μέρη, καθένα με το δικό του πλακίδιο και τη γραμμή κάτω από την
  // κορυφή. Ο έλεγχος `e2e:samenum:dash` κάνει την αφαίρεση σε λεπτά.
  // Τα μέρη από το ίδιο `yieldCosts` με την καθαρή απόδοση: καταγραμμένες
  // δαπάνες (= «Δαπάνες έτους») και προμήθεια. Εκτίμηση κόστους δεν περνά εδώ
  // (`costs.modelled` = 0), οπότε το άθροισμα είναι ολόκληρο το `costs.total`.
  // ── ΚΑΙ Ο ΕΝΦΙΑ, ΟΠΩΣ ΣΤΗ ΛΟΓΙΣΤΙΚΗ (έλεγχος βαθμολόγησης, 16/12/2026) ──
  // Χωρίς αυτόν η κορυφή έγραφε 2.104,09€ και η Λογιστική 1.676,09€ για το ίδιο
  // ακίνητο. Ενα καθαρό, μία συνάρτηση (lib/accounting/net.ts). Ο ΕΝΦΙΑ που
  // καταχωρήθηκε ήδη ως δαπάνη δεν αφαιρείται δεύτερη φορά.
  // ΤΟ ΤΕΛΟΣ ΠΑΡΕΠΙΔΗΜΟΥΝΤΩΝ, ΟΠΩΣ ΣΤΗ ΛΟΓΙΣΤΙΚΗ: με τρία βραχυχρόνια οφείλεται και τα
  // δύο «Καθαρό πριν από τον φόρο εισοδήματος» διέφεραν ακριβώς κατά αυτό. Σε όποιον
  // εξαιρείται είναι μηδέν, οπότε δεν αλλάζει τίποτα (`isMunicipalTaxExempt`).
  const municipalOf = (gross: number) => strBusiness ? municipalAccommodationTax(gross, {
    individual: isIndividualTaxpayer(profileType, legalForm),
    propertyCount: shortTermCountOf(properties, prop.id, taxpayerScope(profileType, portfolioIncome.owners)),
  }) : 0;
  // ΤΑ ΕΣΟΔΑ ΤΗΣ ΧΡΟΝΙΑΣ, ΟΧΙ ΤΟ × 12: οι μήνες που μετρά και ο φόρος (lib/facts/shownRent.ts).
  const yearIncome = yearIncomeShown(rentTax.income, annualRent);
  const netParts = { municipal: yi.basis === 'stays' ? municipalOf(annualRent) : 0, income: yearIncome, expenses: costs.recorded, fees: costs.stayFees, tax: estTax,
    enfia: enfiaNotRecorded(enfiaNow.inUse.annual, yExp.entries) };
  const netYear = netAfterTax({ income: netParts.income, expenses: netParts.expenses, fees: netParts.fees, incomeTax: netParts.tax, propertyTaxes: netParts.enfia + netParts.municipal });
  const heroValue = heroIsNet ? netYear : projectedExpYear;
  // ── ΤΟ ΠΕΡΣΙΝΟ ΚΑΘΑΡΟ, ΜΕ ΤΙΣ ΙΔΙΕΣ ΣΥΝΑΡΤΗΣΕΙΣ (21/12/2026) ──────────────
  // Ιδια μέρη με το φετινό: έσοδα, δαπάνες, προμήθειες, φόρος ενοικίων του
  // φορολογούμενου, ΕΝΦΙΑ. Το έτος είναι το προηγούμενο και «σήμερα» η 31/12
  // του, οπότε τα έσοδα είναι όσα εισπράχθηκαν, όχι προβολή. Χωρίς καμία
  // είσπραξη πέρυσι δεν υπάρχει σύγκριση (lib/home/yoy.ts).
  const prevNet = (() => {
    const pr = prevYearRows;
    if (!heroIsNet || !pr || pr.propertyId !== prop.id || pr.year !== year - 1) return null;
    const py = pr.year, end = `${py}-12-31`;
    const pfi = rentIncome({ status: propertyStatus(prop), rents: pr.rents, stays: hostStays, year: py, today: end, value: propValue, estimateMonthly: null });
    if (!(pfi.received > 0)) return null;
    const pExp = yearExpensesOf(mergeLedger(bills, pr.expenses).entries, py, end);
    const pFees = yieldPlatformFees(pfi, hostStays, { year: py, today: end, expenses: pExp.entries });
    const pInputs = new Map(properties.map(p => {
      const row = portfolioRents.find(r => r.property_id === p.id);
      return [p.id, p.id === prop.id
        ? { rents: pr.rents, stays: hostStays, viaBank: tenantFull?.e_payment !== false }
        : { rents: pr.allRents.filter(r => r.property_id === p.id), stays: portfolioIncome.stays.filter(st => st.property_id === p.id), viaBank: row?.viaBank ?? true }];
    }));
    const pTax = propertyRentTax({ props: properties, propertyId: prop.id, ownerClientIds: taxpayerScope(profileType, portfolioIncome.owners), income: pInputs, year: py, today: end, individual: isIndividualTaxpayer(profileType, legalForm) }).tax;
    const pEnfia = enfiaNotRecorded(enfiaYear(enfiaSettings, py, enfiaFacts).inUse.annual, pExp.entries);
    return netAfterTax({ income: pfi.received, expenses: pExp.total, fees: pFees.annual, incomeTax: pTax, propertyTaxes: pEnfia + (pfi.source === 'stays' ? municipalOf(pfi.received) : 0) });
  })();
  const yoyPct = yoyChange(netYear, prevNet);
  // ── ΤΟ ΠΡΩΤΟ ΑΚΙΝΗΤΟ: Ο ΦΟΡΟΣ ΣΤΗΝ ΚΟΡΥΦΗ (κριτική σχεδίασης, 13/11/2026) ──
  // Ο νέος χρήστης μόλις είδε τον φόρο του στον οδηγό και η Επισκόπηση άνοιγε
  // με ένα «Καθαρό» που δεν είχε δει ποτέ. Οσο το ακίνητο είναι το μόνο του,
  // νοικιάζεται και δεν έχει ακόμη καμία είσπραξη ή διαμονή, η κορυφή δείχνει
  // τον ΙΔΙΟ αριθμό που είδε (ίδια `propertyRentTax`) και το καθαρό από κάτω.
  // Με την πρώτη είσπραξη το καθαρό γίνεται πραγματικό και ξαναπαίρνει τη θέση του.
  const rentedNow = readStatus(prop) === 'rent_long' || readStatus(prop) === 'rent_short';
  const taxHero = rentedNow && properties.length === 1 && yearRents.length === 0 && hostStays.length === 0;
  const rentMissing = taxHero && annualRent <= 0;
  // ── ΤΟ ΠΡΩΤΟ ΑΚΙΝΗΤΟ ΠΟΥ ΔΕΝ ΝΟΙΚΙΑΖΕΤΑΙ: Ο ΕΝΦΙΑ ΣΤΗΝ ΚΟΡΥΦΗ (κριτική σχεδίασης r4) ──
  // Ιδιοχρησία ή κενό: ο οδηγός ζήτησε τον ΕΝΦΙΑ («Ο φόρος σου») και η
  // Επισκόπηση άνοιγε με «Δαπάνες». Τώρα η κορυφή δείχνει τον ΕΝΦΙΑ του έτους
  // που πληρώνεται (από την ίδια `enfiaYear` με τα στοιχεία του ακινήτου, δηλαδή
  // για νέο λογαριασμό το ποσό που έγραψε ο χρήστης) και από κάτω την επόμενη
  // δόση από το ημερολόγιο (lib/onboarding/firstTax.ts).
  //
  // Η ΔΟΣΗ ΑΠΟ ΤΟ ΠΟΣΟ (κριτική σχεδίασης r5): το πλήθος των δόσεων βγαίνει από το
  // ετήσιο, με τουλάχιστον 10€ τη δόση· το ποσό της από την ίδια
  // `enfiaInstalments` με την ατζέντα. Αν η επόμενη δόση είναι άλλου έτους, το
  // ποσό ξαναδιαβάζεται για εκείνο το έτος.
  const firstNonRented = !rentedNow && properties.length === 1;
  const enfiaBase = firstNonRented ? enfiaDeadline(readStatus(prop), todayAthens, enfiaNow.annual) : null;
  const enfiaHeroYear = enfiaBase ? (enfiaBase.year === year ? enfiaNow : enfiaYear(enfiaSettings, enfiaBase.year, enfiaFacts)) : null;
  const enfiaNext = enfiaBase && enfiaHeroYear && enfiaHeroYear !== enfiaNow ? enfiaDeadline(readStatus(prop), todayAthens, enfiaHeroYear.annual) ?? enfiaBase : enfiaBase;
  const enfiaHero = !!enfiaHeroYear && enfiaHeroYear.annual > 0;
  // Εκκαθαριστικό που δεν έχει γραφτεί ως εκδοθέν: χωρίς ποσό (κριτική σχεδίασης r7).
  const enfiaUnissued = enfiaHero && !!enfiaNext && !enfiaNext.issued && !!enfiaNext.next;
  // Οι δόσεις του τελείωσαν: το επόμενο προηγείται, το ποσό χαμηλώνει.
  const enfiaPaidOff = enfiaHero && !!enfiaNext?.paidOff && !!enfiaNext.next;
  const enfiaPaid = enfiaHeroYear?.annual ?? 0;
  // ΧΩΡΙΣ ΠΟΣΟ, Ο ΕΝΦΙΑ ΛΕΕΙ ΤΙ ΛΕΙΠΕΙ (κριτική σχεδίασης r5), όπως το «Λείπει το
  // μίσθωμα»: όχι «Δαπάνες 0,00€» σε κάποιον που μόλις πέρασε το βήμα «ΕΝΦΙΑ».
  const enfiaMissing = firstNonRented && !enfiaHero;
  // ΜΙΣΟ ΣΥΝΟΛΟ ΔΙΑΒΑΖΕΤΑΙ ΣΑΝ ΟΛΟΚΛΗΡΟ. Αν δεν διαβάστηκε έστω μία περιοχή με
  // ποσά, κανένα σύνολο της οθόνης δεν είναι αληθινό: το κεντρικό ποσό γίνεται
  // «—», το Ταμείο και η ζώνη της χρονιάς κρύβονται και το PDF περιμένει.
  const moneyGap = moneyIncomplete(failedReads);
  // ══ ΚΑΘΕ ΠΟΣΟ ΜΙΑ ΦΟΡΑ (αξιολόγηση #745) ══════════════════════════════════
  // Η λίστα της κορυφής λέει ήδη έσοδα, δαπάνες, προμήθειες και φόρο. Τα τέσσερα
  // πλακίδια της «Η χρονιά» τα ξανάγραφαν από κάτω με άλλα λόγια («Μερίδιο
  // φόρου» δίπλα σε «Φόρος»). Οταν η κορυφή τα λέει, η ζώνη κρατά μόνο ό,τι η
  // λίστα δεν λέει (τη δόση του δανείου) και τα σημάδια `data-fact` κρυφά.
  const heroCarriesYear = heroIsNet && !rentMissing && !enfiaMissing && !moneyGap;
  const speakYear = (
    <SpeakAmount variant="icon" title={`Η χρονιά ${year}`} label="τα ποσά της χρονιάς" figures={[
      { label: NET_PARTS_LABELS.income, amount: netParts.income },
      { label: NET_PARTS_LABELS.expenses, amount: netParts.expenses },
      ...(netParts.fees > 0 ? [{ label: NET_PARTS_LABELS.fees, amount: netParts.fees }] : []),
      ...(noTax ? [] : [{ label: strBusiness ? STR_BUSINESS_LABELS.longTax : portfolioTax.count > 1 ? NET_PARTS_LABELS.taxShare : NET_PARTS_LABELS.tax, amount: netParts.tax }]),
      { label: strBusiness ? STR_BUSINESS_LABELS.net : NET_PARTS_LABELS.net, amount: netYear },
    ]} />
  );
  const taxNote = consolidationSummary(portfolioTax, fmtEur);
  // Εισπράττεται το ενοίκιο ΑΥΤΟΥ του ακινήτου μέσω τράπεζας; Κρίνει το κείμενο
  // δίπλα στον φόρο, όπως ο ίδιος έλεγχος κρίνει και το ποσό.
  const rentViaBank = tenantFull?.e_payment !== false;

  // ── ΤΟ ΤΑΜΕΙΟ ─────────────────────────────────────────────────────────────
  // Τι μου χρωστάνε (ληξιπρόθεσμες περίοδοι ενοικίου) και τι χρωστάω (απλήρωτοι
  // λογαριασμοί και δαπάνες). Η ΜΟΝΗ πηγή για τα «Εκκρεμείς δαπάνες», που πριν
  // ήταν χωριστό πλακίδιο πιο κάτω στην ίδια οθόνη.
  // ΑΠΟ ΤΟ ΙΔΙΟ ΗΜΕΡΟΛΟΓΙΟ ΜΕ ΤΟ ΠΛΑΚΙΔΙΟ ΤΩΝ ΔΑΠΑΝΩΝ, τετρακόσια εικονοστοιχεία
  // πιο κάτω. Εδώ περνούσαν οι ωμοί πίνακες `bills` και `expenses` και
  // προστίθεντο: η σάρωση παραστατικού γράφει ΚΑΙ λογαριασμό ΚΑΙ δαπάνη με
  // `bill_id` και οι δύο απλήρωτες, οπότε ένας λογαριασμός ΔΕΗ 84,50€ έβγαινε
  // 169,00€ — στο πρώτο νούμερο που βλέπει ο ιδιοκτήτης όταν ανοίγει το ακίνητο,
  // ενώ η ίδια οθόνη πιο κάτω έδειχνε το σωστό.
  //
  // ΧΩΡΙΣ ΦΙΛΤΡΟ ΕΤΟΥΣ, επίτηδες: ο απλήρωτος λογαριασμός του περασμένου
  // Δεκεμβρίου εξακολουθεί να είναι οφειλή τον Ιανουάριο.
  //
  // ΕΝΑΣ ΚΑΝΟΝΑΣ ΓΙΑ ΤΟ «ΛΗΞΙΠΡΟΘΕΣΜΗ» (07/12/2026): το `due` έπεφτε πίσω στην
  // ημερομηνία της γραμμής και οι ίδιες 4 δαπάνες ήταν «όλες ληξιπρόθεσμες» εδώ,
  // «2 ληξιπρόθεσμες, 2 μέλλουν» στις Δαπάνες. Τώρα `payablesOfLedger` και ο
  // κανόνας του lib/expenses/attention.ts (lib/home/overdueOneRule.test.ts).
  const cash = useMemo(() => cashPosition({
    rent: rentPeriods,
    payables: payablesOfLedger(ledger.entries),
    today: todayIso,
  }), [rentPeriods, ledger, todayIso]);

  // Ποιες ληξιπρόθεσμες γραμμές ξέρουν τη δόση τους — δηλαδή ποιες εισπράττονται
  // από την ίδια την κάρτα. Χωρίς καμία τέτοια, το κουμπί δεν εμφανίζεται:
  // ενέργεια που δεν έχει τι να γράψει είναι ψεύτικη υπόσχεση.
  const receivableRent = useMemo(() => receivableLines(cash.owedToMe.lines), [cash]);

  // ═══ «ΠΛΗΡΩΘΗΚΕ» ΣΕ ΕΝΑ ΠΑΤΗΜΑ (lib/home/rentTap.ts) ══════════════════════
  // Η δόση του μήνα, μόνο σε μακροχρόνια μίσθωση. Γράφεται η ΥΠΑΡΧΟΥΣΑ δόση,
  // με το ποσό που έγραψε η μίσθωση· χωρίς ποσό, κανένα ένα πάτημα.
  const rentTap = useMemo(() => {
    if (readStatus(prop) !== 'rent_long') return null;
    // Πρώτα ό,τι δήλωσε ο ενοικιαστής, μετά η δόση του μήνα.
    const open = rentPeriods.filter(r => r.id !== tapGone);
    return rentDeclared(open) ?? rentDueThisMonth(open, todayIso);
  }, [prop, rentPeriods, todayIso, tapGone]);
  const afterRent = () => { setYearKey(k => k + 1); void reload({ immediate: true }); };
  const payTap = async () => {
    if (!rentTap) return;
    const t = rentTap;
    setTapGone(t.id);
    setJustPaid({ propertyId: prop.id, year: t.year, month: t.month });
    const ok = await payFromTap(supabase, t, {
      propertyId: prop.id, viaBank: tenantFull?.e_payment !== false, today: todayIso, words: EO?.cash.tap,
      onUndone: () => { setTapGone(null); setJustPaid(null); afterRent(); },
    });
    if (!ok) { setTapGone(null); setJustPaid(null); return; }
    afterRent();
  };
  // Το «Λεπτομέρειες»: η δόση του μήνα πρώτη και επιλεγμένη, οι ληξιπρόθεσμες μετά.
  const tapLines = rentTap ? [tapLine(rentTap, todayIso), ...receivableRent.filter(l => l.rent?.id !== rentTap.id)] : receivableRent;

  // ── ΟΙ ΕΠΟΜΕΝΟΙ 12 ΜΗΝΕΣ (lib/home/forecast12.ts) ─────────────────────
  // ΚΑΘΕ ΠΟΣΟ ΑΠΟ ΜΗΧΑΝΗ ΠΟΥ ΔΟΥΛΕΥΕΙ ΗΔΗ ΣΕ ΑΥΤΗ ΤΗΝ ΟΘΟΝΗ: ο ΕΝΦΙΑ με τα ίδια
  // στοιχεία με τα «Στοιχεία ακινήτου», η δόση με το πλακίδιο «Δόση δανείου»,
  // ο φόρος ενοικίων με το «Μερίδιο φόρου», οι λογαριασμοί από το ίδιο
  // ημερολόγιο. Ξεχωριστή κάρτα, όχι μέσα στο Ταμείο: εκείνο δεν προβλέπει.
  // Οι δόσεις του φόρου εισοδήματος μόνο για φυσικό πρόσωπο με έσοδο από το
  // ακίνητο· σε επιχείρηση οι κανόνες δόσεων είναι άλλοι.
  const longLet = isLet(prop) && !isShortTerm(prop);
  const personTax = profileType === 'individual' && legalForm === 'individual' && isLet(prop);
  // ΑΝΤΙΓΡΑΦΑ, ΟΧΙ ΟΙ ΙΔΙΟΙ ΠΙΝΑΚΕΣ. Ο μεταγλωττιστής της React βλέπει τιμή που
  // είναι εξάρτηση ενός useMemo (Ταμείο, υποχρεώσεις) να περνά σε απλή κλήση,
  // υποθέτει ότι μπορεί να αλλαχτεί και παραιτείται από την απομνημόνευση όλου
  // του component. Η πρόβλεψη δεν αλλάζει τίποτα· τα αντίγραφα το λένε ρητά.
  // Η ίδια είσοδος δίνει και το καθαρό του μήνα του «Σήμερα» (lib/home/today.ts, `monthNet`).
  const forecastInput = {
    today: todayIso,
    lease: longLet && tenant ? {
      monthlyRent: tenant.monthly_rent, start: tenantFull?.lease_start ?? null, end: tenantFull?.lease_end ?? tenant.lease_end,
      freq: tenantFull?.payment_frequency ?? null, dueDay: tenantFull?.rent_due_day ?? null,
    } : null,
    // Οι δόσεις του έτους (πληρωμένες και μη) και οι απλήρωτες των άλλων ετών.
    rentPeriods: longLet ? [...yearRents, ...rentPeriods.filter(r => r.period_year !== year)] : [],
    stays: isShortTerm(prop) ? [...hostStays] : [],
    shortTerm: isShortTerm(prop),
    enfia: { settings: { ...enfiaSettings }, closedRefs: new Set(closedTax), facts: {
      stored: prop.enfia, value: prop.value, objValue: prop.obj_value == null ? null : Number(prop.obj_value),
      sqm: prop.sqm, yearBuilt: prop.year_built, floor: prop.floor,
      propType: prop.prop_type, ownershipPct: prop.ownership == null ? null : Number(prop.ownership), postalCode: prop.postal_code,
      instalmentCounts: enfiaCounts,
    } },
    incomeTax: personTax && !strBusiness ? { statements: incomeTaxDocs, estimate: estTax > 0 ? { taxYear: year, amount: estTax } : null } : null,
    loans: [...loans],
    insurance: { expiry: prop.insurance_expiry, amount: prop.insurance_amount },
    ledger: [...ledger.entries],
    copy: EO?.forecast.copy,
  };
  const forecast = forecast12(forecastInput);
  const FN = EO?.forecast.notes;
  const forecastNotes = [
    ...(ownershipPctOf(prop) < 100 ? [FN ? FN.coOwned : 'Το ακίνητο είναι συνιδιόκτητο: ενοίκια, δόσεις, λογαριασμοί και εκτίμηση φόρου ενοικίων για όλο το ακίνητο. Ο ΕΝΦΙΑ και το σαρωμένο εκκαθαριστικό φόρου αντιστοιχούν μόνο στο ποσοστό συνιδιοκτησίας.'] : []),
    ...(isShortTerm(prop) ? [forecast.basis === 'outflows'
      ? (FN ? FN.shortTermNoHistory : FORECAST_SHORT_NOTE_EL.noHistory)
      : (FN ? FN.shortTerm : FORECAST_SHORT_NOTE_EL.history)] : []),
    ...(strBusiness ? [`${SB.before}. ${strNote}`] : isLet(prop) && !personTax ? [FN ? FN.business : 'Ο φόρος εισοδήματος δεν μπαίνει εδώ: σε επιχείρηση οι δόσεις ακολουθούν άλλους κανόνες.'] : []),
  ];


  // ── Έξυπνα insights: ο «σύμβουλος» διαβάζει τα δεδομένα και προτεραιοποιεί ──
  const insights = computeInsights({
    now: now.getTime(),
    property: prop, tenant, rent, propValue, grossYield, netYield,
    expensesYTD: totalExpToDate,
    expenses,
    bills: bills.map(b => ({ category:b.category, type:b.type, amount:b.amount, paid:b.paid, due_date:b.due_date })),
    tasks: tasks.map(t => ({ due_date: t.due_date })),
    checklist: chk,
    inventory: inv,
    // ΗΤΑΝ ΣΤΑΘΕΡΑ ΜΗΔΕΝ. Το `monthlyDebt` υπολογίζεται τρεις δεκάδες γραμμές
    // πιο πάνω και το δείχνει ήδη η ίδια οθόνη· ο σύμβουλος όμως έπαιρνε μηδέν
    // και μιλούσε για αποδόσεις σε ιδιοκτήτη που πληρώνει δόση.
    loanPayment: monthlyDebt,
  }, EO?.insights);

  // ── ΤΑ ΒΗΜΑΤΑ ΡΥΘΜΙΣΗΣ ────────────────────────────────────────────────────
  // Η ΒΑΡΥΤΗΤΑ ΔΕΝ ΕΙΝΑΙ ΓΝΩΜΗ: είναι πόσα ΑΛΛΑ ξεκλειδώνει το βήμα. Χωρίς αξία
  // και ενοίκιο δεν υπάρχει καμία απόδοση, κανένας φόρος και καμία σύγκριση —
  // γι’ αυτό 10. Η απογραφή βελτιώνει τις αποσβέσεις και τίποτα άλλο — γι’ αυτό 2.
  const setupSteps: SetupStep[] = ([
    // ΤΟ ΒΗΜΑ ΜΕ ΤΗ ΜΕΓΑΛΥΤΕΡΗ ΒΑΡΥΤΗΤΑ ΟΔΗΓΟΥΣΕ ΣΕ ΛΑΘΟΣ ΟΘΟΝΗ.
    // Έδειχνε στον «Λογαριασμό» (συνδρομή, ειδοποιήσεις, ασφάλεια), όπου δεν
    // υπάρχει ούτε πεδίο αξίας ούτε πεδίο ενοικίου. Ο νέος χρήστης πατούσε το
    // πρώτο πράγμα που του ζητά η εφαρμογή και προσγειωνόταν στη σελίδα
    // συνδρομής, χωρίς κανέναν τρόπο να ολοκληρώσει το βήμα από εκεί.
    // Τα πεδία ζουν στην «Επεξεργασία στοιχείων ακινήτου», που ως τώρα άνοιγε
    // μόνο από ένα μενού της πάνω μπάρας.
    { key:'details', weight:10, label:'Συμπλήρωσε αξία και ενοίκιο', hint:'Εμπορική ή αντικειμενική αξία και μηνιαίο ενοίκιο, για σωστές αποδόσεις', done: propertyDetailsComplete(prop, !!tenant), nav:'edit' },
    { key:'tenant',  weight:8, label:'Πρόσθεσε ενοικιαστή και ενοίκιο', hint:'Για αποδόσεις και υπενθύμιση πριν λήξει η μίσθωση', done: !!tenant, nav:'tenant-new' },
    { key:'expense', weight:6, label:'Κατέγραψε την πρώτη δαπάνη', hint:'Παρακολούθησε κόστη και έκπτωση φόρου', done: expenses.length>0, nav:'finances' },
    { key:'bills',   weight:5, label:'Ρύθμισε ρεύμα και αέριο', hint:'Σύγκρινε παρόχους και βρες φθηνότερο τιμολόγιο', done: bills.length>0, nav:'finances' },
    { key:'pricing', weight:3, label:'Δες την προτεινόμενη τιμή', hint:'Δυναμική τιμή ανά νύχτα και φορολογική εικόνα βραχυχρόνιας μίσθωσης', done: hostStays.length>0, nav:'pricing' },
    { key:'inv',     weight:2, label:'Ξεκίνα την απογραφή', hint:'Εξοπλισμός, εγγυήσεις και αποσβέσεις', done: inv.length>0, nav:'inventory' },
    // Βήμα που δείχνει σε καρτέλα η οποία δεν αφορά τον χρήστη είναι νεκρός
    // σύνδεσμος: το πάτημα θα τον γύριζε στην Επισκόπηση.
    //
    // ΚΑΙ ΒΗΜΑ ΠΟΥ ΔΕΝ ΑΦΟΡΑ ΑΥΤΟ ΤΟ ΑΚΙΝΗΤΟ. Το `tabVisible` κρίνει όλο το
    // χαρτοφυλάκιο: με ένα μακροχρόνιο κι ένα Airbnb φαίνονται και οι δύο
    // καρτέλες. Ετσι το Airbnb έβλεπε δεύτερο σε βαρύτητα «Πρόσθεσε
    // ενοικιαστή», για ακίνητο που δεν έχει ενοικιαστή και δεν θα αποκτήσει,
    // και το μακροχρόνιο «τιμή ανά νύχτα». Τα βήματα ρύθμισης είναι του
    // ΕΠΙΛΕΓΜΕΝΟΥ ακινήτου, οπότε ρωτούν και την κατάστασή του.
    //
    // ΚΑΙ ΒΗΜΑ ΠΟΥ ΔΕΝ ΞΕΡΟΥΜΕ ΑΝ ΕΓΙΝΕ. Το «δεν έγινε» βγαίνει από άδεια λίστα·
    // αν η λίστα είναι άδεια επειδή η ανάγνωση έπεσε, το βήμα είναι ψέμα
    // (lib/home/readFailures.ts).
  ] as SetupStep[]).filter(s => tabVisible(s.nav) && stepFitsProperty(s.key, prop) && trustedStep(s.key, failedReads))
    .map(s => (EO && EO.setup[s.key] ? { ...s, label: EO.setup[s.key][0], hint: EO.setup[s.key][1] } : s));

  // ── ΜΙΑ ΛΙΣΤΑ, ΟΧΙ ΤΕΣΣΕΡΙΣ ──────────────────────────────────────────────
  // Πριν, αυτή η οθόνη σέρβιρε τέσσερις ανεξάρτητες μηχανές συμβουλής τη μία
  // κάτω από την άλλη: InsightsBoard, ObligationsPanel, «Ρύθμιση ακινήτου» και,
  // ως πλακίδιο KPI, τη λήξη μίσθωσης. Η λήξη μίσθωσης εμφανιζόταν ΤΕΣΣΕΡΙΣ
  // φορές, η ασφάλεια δύο, τα ελλιπή στοιχεία δύο. Τώρα οι πηγές συγχωνεύονται
  // ανά ΘΕΜΑ (lib/home/agenda.ts) και βγαίνει μία σειρά προτεραιότητας.
  const obligations = useMemo(
    () => computeObligations(prop, tenantFull, maint, now, taxProfileOf(prop), { leaseDeclaredAt: leaseDecl?.at ?? null, leaseDeclTenantId: leaseDecl?.tenantId, leaseDeclLeaseStart: leaseDecl?.leaseStart, closedTaxRefs: closedTax, closedLeaseDecls: closedDecls }, leavers),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [prop, tenantFull, maint, todayIso, leaseDecl, closedTax, closedDecls, leavers],
  );
  // ═══ ΔΥΟ ΛΙΣΤΕΣ «ΤΙ ΕΡΧΕΤΑΙ», Η ΜΙΑ ΚΑΤΩ ΑΠΟ ΤΗΝ ΑΛΛΗ ═══════════════════
  // Η ατζέντα στην κορυφή έλεγε «τι χρειάζεται τώρα». Τρεις ζώνες πιο κάτω, μια
  // κάρτα «Επόμενες Εργασίες» έδειχνε ΑΛΛΕΣ πέντε επερχόμενες δουλειές — από
  // άλλον πίνακα, με δική της ταξινόμηση, χωρίς να ξέρει η μία για την άλλη.
  // Ο χρήστης έπρεπε να διαβάσει δύο λίστες και να τις συγχωνεύσει στο μυαλό
  // του για να καταλάβει τι είναι πρώτο. Τώρα τις συγχωνεύει η μηχανή.
  // ΤΑ ΑΓΓΛΙΚΑ ΜΟΝΟ ΣΤΗΝ ΟΘΟΝΗ. Οι υποχρεώσεις που γράφονται στο ημερολόγιο
  // (`obligations`, πιο πάνω) μένουν ελληνικές· η λίστα «Τι χρειάζεται τώρα»
  // διαβάζει το ίδιο αποτέλεσμα με αγγλικούς τίτλους.
  // Χωρίς useMemo: τρέχει μόνο στα αγγλικά και κοστίζει όσο ένας πίνακας λίγων γραμμών.
  const agendaObligations = EO
    ? computeObligations(prop, tenantFull, maint, now, taxProfileOf(prop), { leaseDeclaredAt: leaseDecl?.at ?? null, leaseDeclTenantId: leaseDecl?.tenantId, leaseDeclLeaseStart: leaseDecl?.leaseStart, closedTaxRefs: closedTax, closedLeaseDecls: closedDecls }, leavers, EO.obligations)
    : obligations;
  // Οι βλάβες που δήλωσε ο ενοικιαστής από την πύλη και δεν έχει πιάσει ακόμη κανείς.
  const [faults, setFaults] = useState<{ id: string; title: string }[]>([]);
  useEffect(() => {
    let live = true;
    void createClient().from('maintenance_requests').select('id,title').eq('property_id', prop.id).eq('user_id', userId).eq('status', 'new').order('created_at')
      .then(({ data }) => { if (live) setFaults(data ?? []); });
    return () => { live = false; };
  }, [prop.id, userId]);
  const asks = useAccountantAsks(EO?.agenda.ask.item);
  const taskObligations = useMemo(
    () => tasks.filter(t => t.title).map(t => ({
      id: `task:${t.id}`,
      title: t.title,
      note: '',
      date: t.due_date || '',
      // NaN: η ατζέντα υπολογίζει μόνη της τις ημέρες από την ημερομηνία, με
      // ημερολόγιο Αθήνας. Δεν της δίνουμε δεύτερη, δική μας μέτρηση.
      daysUntil: Number.NaN,
      priority: t.priority === 'critical' ? 'critical' : t.priority === 'high' ? 'high' : 'medium',
    })),
    [tasks],
  );
  // ΧΩΡΙΣ useMemo ΚΑΙ ΟΧΙ ΑΠΟ ΑΜΕΛΕΙΑ. Το `insights` παράγεται με απευθείας κλήση
  // σε κάθε απόδοση, άρα είναι ΠΑΝΤΑ νέος πίνακας: η χειροκίνητη απομνημόνευση
  // εδώ δεν γλίτωνε ποτέ ούτε μία εκτέλεση, κρατούσε μια σιωπηλή παράκαμψη του
  // κανόνα εξαρτήσεων και εμπόδιζε τον μεταγλωττιστή του React να απομνημονεύσει
  // ΟΛΟΚΛΗΡΟ το σημείο. Ιδιο σκεπτικό με το RentAdjustmentModal.
  // ΚΥΜΑ 1: δηλώσεις και τέλος ανθεκτικότητας από τη μηχανή της κάρτας «Δηλώσεις του μήνα».
  const declare = isShortTerm(prop) && !failedReads.length
    ? declareMonth(hostStays, todayIso, { sqm: prop.sqm, isHouse: isHouseType(prop.prop_type) })
    : null;
  // Η διαπίστωση του δανείου δεν είναι προθεσμία: ζει στο πλακίδιο «Δόση δανείου».
  const loanNote = loanTileNote(insights);
  const agendaAll =
    // Ό,τι στηρίζεται σε περιοχή που δεν διαβάστηκε δεν μπαίνει: η πληρωμένη
    // δόση ΕΝΦΙΑ δεν ξαναγίνεται οφειλή επειδή έπεσε μια ανάγνωση.
    buildAgenda({ insights: insights.filter(i => trustedInsight(i.id, failedReads)),
                  obligations: [...agendaObligations.filter(o => trustedObligation(o, failedReads)), ...taskObligations],
                  // Η ληγμένη δήλωση διαμονής, από την ίδια μηχανή με την κάρτα «Δηλώσεις του μήνα».
                  extra: [...(declare ? declarationAgenda(declare, todayIso) : []), ...faultAgenda(faults, EO?.agenda.fault), ...askAgenda(asks, EO?.agenda.ask)],
                  setup: setupSteps, today: todayIso,
                  horizonDays: prefs.agendaHorizonDays })
      // ── ΔΥΟ ΚΑΝΟΝΕΣ ΓΙΑ ΤΗΝ ΙΔΙΑ ΛΙΣΤΑ ────────────────────────────────
      // Τα βήματα ρύθμισης φιλτράρονται ήδη με `tabVisible` πριν μπουν εδώ
      // (βλ. setupSteps). Τα insights ΔΕΝ φιλτράρονταν καθόλου — και το
      // `navSafe` της σελίδας ρίχνει σιωπηλά στην Επισκόπηση όποιον πατήσει
      // κουμπί προς κρυφή καρτέλα. Δηλαδή ο χρήστης πατούσε «Απογραφή» και
      // κατέληγε στην αρχική, χωρίς κανένα μήνυμα, χωρίς να καταλάβει γιατί.
      //
      // Το πιο χαρακτηριστικό: το «Το ακίνητο είναι κενό» έδινε κουμπί προς
      // τις Αποδόσεις, που φαίνονται ΜΟΝΟ σε εκμισθωμένο ακίνητο. Οι δύο
      // συνθήκες αποκλείονται, άρα το κουμπί ήταν νεκρό κάθε φορά που
      // εμφανιζόταν. Ένας κανόνας, μία λίστα.
      .map(it => (it.action && !tabVisible(it.action.tab) ? { ...it, action: null } : it))
      // ── ΤΑ ΧΡΗΜΑΤΑ ΤΑ ΛΕΕΙ ΤΟ ΤΑΜΕΙΟ, ΟΧΙ Η ΑΤΖΕΝΤΑ ───────────────────
      // Το «Οφείλεις» του CashHero και το «Ν ληξιπρόθεσμοι λογαριασμοί» της
      // ατζέντας έδειχναν ΤΑ ΙΔΙΑ χρήματα, με τον ίδιο προορισμό (Δαπάνες),
      // η μία κάρτα κάτω απο την άλλη. Και η ατζέντα το έλεγε χειρότερα: η
      // στήλη προθεσμίας της έγραφε «χωρίς προθεσμία» — για λογαριασμούς,
      // δηλαδή για το είδος με την πιο συγκεκριμένη ημερομηνία που υπάρχει.
      //
      // Το επείγον δεν χάνεται: πέρασε εκεί που είναι το ποσό. Το
      // `cashSideNote` γράφει πλέον «2 απλήρωτοι · 120,00€ ληξιπρόθεσμα,
      // ο παλαιότερος 18 ημέρες πίσω», χρησιμοποιώντας το `overdue` που
      // υπολογιζόταν και δεν το τύπωνε καμία οθόνη.
      //
      // Η ατζέντα μένει για ό,τι ΔΕΝ είναι χρήματα μέσα-έξω: λήξεις μίσθωσης
      // και ασφάλισης, δηλώσεις, συντήρηση, βήματα ρύθμισης.
      .filter(it => it.key !== 'bills')
      // ── ΟΣΑ ΖΗΤΑ ΗΔΗ Η ΛΙΣΤΑ «ΑΠΟ ΠΟΥ ΞΕΚΙΝΑΣ» (κριτική σχεδίασης r5) ──────
      // Δύο λίστες στην ίδια οθόνη ζητούσαν τα ίδια δύο πράγματα με άλλα λόγια.
      .filter(it => !agendaExclude?.includes(it.key))
      // ── ΟΙ ΔΟΣΕΙΣ ΤΟΥ ΕΚΚΑΘΑΡΙΣΤΙΚΟΥ ΤΗΣ ΚΟΡΥΦΗΣ (κριτική σχεδίασης r6) ──────
      // Το ημερολόγιο χωρίς σύνολο υποθέτει δώδεκα δόσεις. Οταν η κορυφή γράφει
      // «8η και τελευταία δόση · 30/10/2026» για 85€, η ατζέντα δεν λέει από κάτω
      // «ΕΝΦΙΑ, 9η δόση σε 14 ημέρες».
      .filter(it => !(enfiaHero && enfiaOutsidePlan(it.key, enfiaNext)))
      // Η δόση του φόρου εισοδήματος λέει σε ποιον αφορά, με τη φράση του ημερολογίου (r7).
      .map(it => withCondition(it, obligations))
      // Η προϋπόθεση βγαίνει από την ελληνική σημείωση του ημερολογίου· στα αγγλικά η ίδια, μεταφρασμένη.
      .map(it => (EO && it.condition ? { ...it, condition: EO.agenda.incomeCondition } : it));
  // Πέντε στην αρχική. Η πλήρης λίστα ζει στις «Εκκρεμότητες» — και η οθόνη το λέει.
  // Το ποσό της δόσης ΕΝΦΙΑ από τις ίδιες γραμμές με την κάρτα των 12 μηνών.
  // ═══ «ΣΗΜΕΡΑ» ΣΤΗΝ ΚΟΡΥΦΗ (lib/home/today.ts) ══════════════════════════════
  // Ως τρεις ενέργειες από την ίδια ατζέντα, τη δόση του μήνα και τα ανείσπρακτα.
  // Ό,τι ανεβαίνει εκεί ΦΕΥΓΕΙ από την ατζέντα και από το Ταμείο από κάτω: η ίδια
  // δόση δεν ζητείται δύο φορές στην ίδια οθόνη και η οθόνη δεν μακραίνει.
  // Μία γραμμή δήλωσης διαμονής, η πιο επείγουσα (lib/home/onePlace.ts).
  const agendaFull = onePerObligation(attachAmounts(agendaAll, forecast.months.flatMap(m => m.lines), { levy: declare?.levy }));
  const today = todayActions({
    today: todayIso, rentTap, lateRent: readStatus(prop) === 'rent_long' ? receivableRent : [],
    agenda: agendaFull, doneable: k => doneLabel(k) !== null,
  });
  const inToday = new Set(today.map(a => a.key));
  // Οι ίδιες πέντε με πριν, χωρίς όσες ανέβηκαν: η λίστα δεν τραβά καινούριες από κάτω.
  const agenda = agendaFull.slice(0, 5).filter(it => !inToday.has(it.key));
  // Οσα είπαν ήδη το «Σήμερα» και η ατζέντα, η κάρτα «Δηλώσεις του μήνα» δεν τα ξαναλέει.
  const shownAbove = [...shownIds([...today.flatMap(a => (a.kind === 'agenda' ? [a.item] : [])), ...agenda])];
  // ═══ «ΠΛΗΡΩΘΗΚΕ» ΑΠΟ ΤΗ ΓΡΑΜΜΗ, ΜΕ ΑΝΑΙΡΕΣΗ (αξιολόγηση σχεδίασης 3) ═════════
  // Η γραμμή φεύγει αμέσως (το κλειστό μπαίνει στο `closedTax`, από όπου
  // διαβάζουν οι υποχρεώσεις) και η εγγραφή στο Ημερολόγιο ακολουθεί. Αν η
  // εγγραφή αποτύχει, η γραμμή γυρίζει και το λέμε· η αναίρεση κάνει το ίδιο
  // ανάποδα. Το Ημερολόγιο και η Επισκόπηση κλείνουν την ίδια πηγή, οπότε δεν
  // διαφωνούν ποτέ για το τι εκκρεμεί.
  const reopen = (key: string) => setClosedTax(prev => { const n = new Set(prev); n.delete(key); return n; });
  const markAgendaDone = async (it: AgendaItem) => {
    const label = doneLabel(it.key);
    if (!label) return;
    setClosedTax(prev => new Set(prev).add(it.key));
    const r = await markDone(supabase, { propertyId: prop.id, userId }, { source: it.key, title: it.title, date: it.due });
    if (r.error) { reopen(it.key); notifyError(teamSay(r.error) ?? `Δεν σημειώθηκε: ${it.title}. Δοκίμασε ξανά.`); return; }
    const undo = r.undo;
    notify(`${label}: ${it.title}`, {
      duration: UNDO_MS,
      action: undo ? { label: 'Αναίρεση', onClick: () => {
        void undo().then(u => { if (u.error) notifyError('Η αναίρεση δεν έγινε. Δοκίμασε ξανά.'); else reopen(it.key); });
      } } : undefined,
    });
  };

  // Κάθε βήμα του «Η χρονιά σου» οδηγεί στη διόρθωσή του, όπως στη Λογιστική:
  // στο ίδιο ακίνητο με την καρτέλα, σε άλλο αφού ανοίξει εκείνο. Τα
  // δικαιολογητικά ζουν στον φάκελο της Λογιστικής.
  const fixReady = (i: ReadyItem) => {
    const other = i.propertyId && i.propertyId !== prop.id ? i.propertyId : null
    if (i.fix === 'rent') { if (other && onOpenProperty) onOpenProperty(other, 'tenant'); else onNavigate('tenant') }
    else if (i.fix === 'expenses') onNavigate('finances')
    else if (i.fix === 'mydata') onNavigate('settings')
    else if (i.fix === 'property') { if (i.propertyId && onEditProperty) onEditProperty(i.propertyId); else onNavigate('edit') }
    else onNavigate('accounting')
  }

  // ═══ ΤΑ ΤΕΣΣΕΡΑ ΤΟΥ ΑΠΛΟΥ ΧΩΡΟΥ (lib/home/ownerFour.ts) ═══════════════════
  // Από τις ΙΔΙΕΣ τιμές με την υπόλοιπη οθόνη: ο ΕΝΦΙΑ του `enfiaYear`, ο φόρος
  // του `propertyRentTax` (το `estTax` του καθαρού), τα ενοίκια του `rentIncome`.
  const enfiaPaying = payingEnfia(enfiaYear(enfiaSettings, year - 1, enfiaFacts), enfiaNow, todayAthens);
  const four = ownerFour({
    year, today: todayAthens, let: isLet(prop), shortTerm: isShortTerm(prop),
    enfia: {
      annual: enfiaPaying.annual, instalments: enfiaPaying.instalments, source: enfiaPaying.inUse.source,
      year: enfiaPaying.year, unissued: enfiaPaying === enfiaNow && !enfiaNow.datesConfirmed,
    },
    rentTax: estTax, ownTax, strBusiness: noTax,
    // ΤΙ ΜΠΗΚΕ ΕΙΝΑΙ Ο,ΤΙ ΚΑΤΑΓΡΑΦΗΚΕ. Χωρίς καμία δόση το «ως σήμερα» του κοινού υπολογισμού είναι
    // υπόθεση (μίσθωμα επί μήνες): έγραφε «Ενοίκια που μπήκαν 8.400,00€» σε μίσθωση που αρχίζει του χρόνου.
    received: fi.source === 'estimate' ? 0 : fi.received,
    // Το «από» με τους μήνες κάθε μίσθωσης, όσοι ενοικιαστές κι αν μένουν (lib/facts/leaseYear.ts).
    expected: rentTax.income.basis === 'lease' ? rentTax.income.annual : fi.expected,
    unread: moneyGap,
  });
  const fourText = ownerFourText(four, { year, fe: feMoney, date: grDate }, EO ? 'en' : 'el');
  // ΤΟ ΕΝΟΙΚΙΟ ΤΟΥ ΜΗΝΑ ΣΤΟ ΚΕΛΙ ΤΩΝ ΕΝΟΙΚΙΩΝ, ΜΕ ΕΝΑ ΠΑΤΗΜΑ. Οταν ο ιδιοκτήτης
  // χρωστά και παλιότερους μήνες, το «Επόμενο βήμα» είναι εκείνοι· η δόση του
  // μήνα όμως, η πιο συχνή πράξη του, δεν πρέπει να φύγει δύο πατήματα μακριά.
  // Ο,τι δείχνει η αρχική (κελί και βήμα) δεν ξαναλέγεται στην πλήρη εικόνα.
  const tileTap = simple && rentTap && today.some(a => a.key === `rent:${rentTap.id}`) ? rentTap : null;
  const nextAction = today.filter(a => !tileTap || a.key !== `rent:${tileTap.id}`).slice(0, 1);
  // ΟΤΑΝ ΔΕΝ ΤΡΕΧΕΙ ΤΙΠΟΤΑ, Η ΕΠΟΜΕΝΗ ΠΡΟΘΕΣΜΙΑ (02/01/2027). Η οθόνη έλεγε «Όλα εντάξει
  // για σήμερα» τις μισές ημέρες του χρόνου, με προθεσμία λίγες εβδομάδες μπροστά.
  const ahead = simple && nextAction.length === 0 ? nextAhead(agendaFull) : null;
  const shownOnHome = new Set([...(tileTap ? [`rent:${tileTap.id}`] : []), ...nextAction.map(a => a.key)]);
  const restToday = simple ? today.filter(a => !shownOnHome.has(a.key)) : today;
  const HC = OWNER_HOME[EO ? 'en' : 'el'];
  const tilePaidWord = HC.paid;
  const tileTapLabel = tileTap ? (EO ? EO.cash.tap.label(tileTap.month - 1) : tileTap.label) : '';
  const openFour = (k: FourCellKey): (() => void) | null => {
    if (k === 'enfia') return four.enfia.missing ? () => onNavigate('edit-enfia') : () => onNavigate('accounting');
    if (k === 'tax') return () => onNavigate('accounting');
    const to = readStatus(prop) === 'rent_long' ? 'tenant' : readStatus(prop) === 'rent_short' ? 'clients' : null;
    // Οι Επισκέπτες θέλουν επαγγελματικό πακέτο: στον ιδιώτη δεν οδηγούμε σε λουκέτο
    // που δεν ανοίγει ποτέ (όπως το `peopleTab` και η κάρτα της σύνδεσης).
    return to && tabVisible(to) && isTabPurchasable(profileType, to) ? () => onNavigate(to) : null;
  };

  if (loading) return (
    <div>
      <div style={{marginBottom:T.sp.section}}><YearReadySkeleton compact /></div>
      <SkeletonKPIs n={5} />
      <div className="grid-main">
        <div className="card"><Skeleton w={140} h={11} style={{marginBottom:16}}/><Skeleton h={120} r={10}/></div>
        <div className="card"><Skeleton w={120} h={11} style={{marginBottom:16}}/><Skeleton h={120} r={10}/></div>
      </div>
      <div className="grid-3" style={{marginBottom:16}}>
        {[0,1,2].map(i=><div key={i} className="card"><Skeleton w={110} h={11} style={{marginBottom:16}}/><Skeleton h={90} r={10}/></div>)}
      </div>
    </div>
  );

  // Το παράθυρο της είσπραξης. Στον απλό χώρο αποδίδεται έξω από την «Όλη η
  // εικόνα»: το ανοίγουν το «Επόμενο βήμα» και το κελί των ενοικίων, που ζουν
  // πάνω από αυτήν. Μέσα σε κλειστή ενότητα δεν θα εμφανιζόταν ποτέ.
  const rentDialog = receivingRent ? (
        <RentReceived
          onClose={() => setReceivingRent(false)}
          lines={receivingRent === 'tap' ? tapLines : receivableRent}
          supabase={supabase}
          propertyId={prop.id}
          tenantId={tenantFull?.id ?? null}
          leaseViaBank={rentViaBank}
          today={todayIso}
          onSaved={afterRent}
        />
  ) : null;

  // ΤΙ ΔΕΝ ΔΙΑΒΑΣΤΗΚΕ, ΜΕ ΚΟΥΜΠΙ ΓΙΑ ΝΑ ΞΑΝΑΔΟΚΙΜΑΣΕΙ. Στον απλό χώρο στέκεται
  // κάτω από τα τέσσερα, όχι μέσα στην κλειστή «Όλη η εικόνα»: τα κελιά λένε
  // «Δεν διαβάστηκε» και παραπέμπουν εδώ.
  const failedBanner = failedReads.length > 0 ? (
        <div role="alert">
          <InfoBanner tone="negative">
            <div style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
              <span style={{flex:1,minWidth:220}}>
                {EO ? EO.failed.sentence(new Set(failedReads).size) : failedSentence(failedReads)}{' '}
                {EO ? (moneyGap ? EO.failed.money : EO.failed.partial) : moneyGap ? 'Ώσπου να διαβαστούν, δεν δείχνουμε σύνολα: θα ήταν μισά.' : 'Ό,τι βλέπεις από κάτω μπορεί να μην είναι πλήρες.'}
              </span>
              {/* Σβηστό, όχι `disabled`: το `disabled` βγάζει την εστίαση από το
                  κουμπί τη στιγμή που πατήθηκε (κανόνας του `dimmed`, Theme.tsx). */}
              <Btn dimmed={retrying} onClick={() => {
                if (retrying) return;
                setRetrying(true);
                setRetryNote('');
                retryAsked.current = true;
                void reload({ immediate: true }).finally(() => setRetrying(false));
              }}>{EO ? (retrying ? EO.failed.retrying : EO.failed.retry) : retrying ? 'Φορτώνω…' : 'Δοκίμασε ξανά'}</Btn>
            </div>
          </InfoBanner>
        </div>
  ) : null;

  // Το «⋯» της κεφαλίδας: αναφορά PDF και στοιχεία ακινήτου. Μία λίστα, δύο θέσεις
  // (η κορυφή της πλήρους εικόνας και η κεφαλίδα του απλού χώρου).
  const heroMenu = (
        <ActionMenu iconOnly label={EO ? EO.hero.more : 'Περισσότερα'} title={EO ? EO.hero.more : 'Περισσότερα'} align="right" items={[
          { key:'pdf', label: EO ? EO.hero.pdf : 'Κατέβασε αναφορά PDF', icon:<FileText size={14} aria-hidden="true"/>, disabled: moneyGap,
            description: moneyGap ? (EO ? EO.hero.pdfWaiting : 'Η αναφορά περιμένει να φορτωθούν όλα τα ποσά') : EO ? EO.hero.pdfTitle : undefined,
            onClick: ()=>printPropertyStatement({
          propName: prop.name, address: prop.address||undefined, postalCode: prop.postal_code||undefined,
          propType: propertyTypeLabel(prop.prop_type)||'Ακίνητο',
          status: statusLabelOf(prop), year, propValue: propValue||undefined,
          objValue: prop.obj_value!=null?Number(prop.obj_value):undefined, enfia: prop.enfia!=null?Number(prop.enfia):undefined,
          sqm: prop.sqm||undefined, bedrooms: prop.bedrooms!=null?prop.bedrooms:undefined,
          floor: prop.floor!=null?prop.floor:undefined, yearBuilt: prop.year_built!=null?prop.year_built:undefined,
          energyClass: prop.pea_class||undefined, atak: prop.atak||undefined,
          ownership: prop.ownership!=null?Number(prop.ownership):undefined,
          coOwners: readCoOwners(prop.co_owners).map(c=>c.name),
          shortTerm: isShortTerm(prop),
          // Στη βραχυχρόνια το «μηνιαίο έσοδο» είναι το έσοδο της χρονιάς ανά μήνα,
          // όχι ο στόχος ενοικίου.
          monthlyRent: isShortTerm(prop) && annualRent > 0 ? annualRent / 12 : rent, rentIsEstimate: incomeIsEstimate, annualRent, grossYield, netYield,
          expensesYTD: totalExpYear, categories: catEntries, branding,
          taxShare: { tax: estTax, ofPortfolio: portfolioTax.count > 1, strBusinessNote: strBusiness ? STR_BUSINESS_LABELS.note({ company: !isIndividualTaxpayer(profileType, legalForm), longTax: !noTax }) : undefined },
        }) },
          { key:'facts', label: EO ? EO.hero.facts : 'Στοιχεία ακινήτου', icon:<Building2 size={14} aria-hidden="true"/>, onClick: ()=>onNavigate('edit') },
        ]} />
  );

  return (
    <FlatCards.Provider value><div className="ov-root ds-money ds-flow">
      {/* «ΧΑΡΤΙ» ΚΑΙ ΣΤΗΝ ΕΠΙΣΚΟΠΗΣΗ (PR 748 → PR 746): οι κάρτες γίνονται ενότητες με
          κανόνα μελανιού, χωρίς κουτί και σκιά, όπως στις οθόνες χρημάτων. */}
      {/* ── Η ΟΘΟΝΗ ΧΡΕΙΑΖΕΤΑΙ ΟΝΟΜΑ ΚΑΙ ΑΣ ΜΗΝ ΤΟ ΔΕΙΧΝΕΙ ──────────────────
          Δώδεκα καρτέλες έχουν ορατό τίτλο μέσω `PageTitle`, δηλαδή `h1`. Η
          Επισκόπηση —η ΠΡΩΤΗ οθόνη που βλέπει ο χρήστης— δεν είχε κανένα: ο
          αναγνώστης οθόνης την ανακοίνωνε χωρίς όνομα και η πλοήγηση ανά
          επικεφαλίδα ξεκινούσε από `h2`. Το όνομα έρχεται από το
          `lib/nav/labels.ts`, την ίδια πηγή με το μενού και τη Νόα.
          Κρυφό ΟΠΤΙΚΑ, όχι από τον αναγνώστη: η μπάρα από πάνω δείχνει ήδη το
          ακίνητο και η οθόνη δεν αλλάζει ούτε ένα εικονοστοιχείο. */}
      <h1 className="sr-only" ref={headingRef} tabIndex={-1}>{ES ? ES.nav.overview : navLabel('overview')}</h1>
      <p role="status" className="sr-only">{EO && retryNote ? (retryNote === 'Φορτώθηκαν όλα.' ? EO.failed.allLoaded : EO.failed.notAll) : retryNote}</p>

      {/* ═══ Ο ΑΠΛΟΣ ΧΩΡΟΣ: ΤΑ ΤΕΣΣΕΡΑ, ΤΟ ΕΝΑ ΒΗΜΑ, ΜΕΤΑ ΟΛΗ Η ΕΙΚΟΝΑ (23/12/2026) ═══
          Ο ιδιοκτήτης ενός σπιτιού βλέπει πρώτα ΕΝΦΙΑ, φόρο ενοικίων, ενοίκια και
          τον φάκελο για τον λογιστή με το κουμπί της αποστολής· από κάτω το πρώτο
          από τα «Σήμερα». Η λίστα «Από πού ξεκινάς», η σημείωση διόρθωσης και οι
          κάρτες της βραχυχρόνιας μένουν ορατές. Ολα τα άλλα (καθαρό, ταμείο,
          ατζέντα, πρόβλεψη, myDATA, πύλη) ζουν ακέραια στο «Όλη η εικόνα». */}
      {simple && (
        <OwnerHome title={HC.title(year)} text={fourText} rents={rentCells(four)} share={four.rent.share} onOpen={openFour}
          meterLabel={HC.meter}
          meter={<HomeYearReady userId={userId} properties={properties} refreshKey={yearKey} justPaid={justPaid}
            profileType={profileType} legalForm={legalForm} hasLoan={loans.length > 0} onFix={fixReady} currentId={prop.id} attention={false} />}
          sendLabel={EO ? EO.accountantSend : ACCOUNTANT_SEND_LABEL} onSend={() => { onNavigate('accounting'); focusPackSend(); }}
          nextTitle={ahead ? HC.ahead : HC.next}
          rentAction={tileTap ? (
            <>
              <span className="oh-act-l"><span>{tileTapLabel}</span><span>{feMoney(tileTap.amount)}</span></span>
              <Btn variant="secondary" onClick={() => { void payTap(); }} label={`${tilePaidWord}: ${tileTapLabel}, ${feMoney(tileTap.amount)}`}>
                <Check size={14} aria-hidden="true" />{tilePaidWord}
              </Btn>
            </>
          ) : null}
          next={<TodayPanel title={ahead ? HC.ahead : HC.next} net={null} month={month} actions={ahead ? [ahead] : nextAction} incomplete={failedReads.length > 0}
            onNavigate={onNavigate} onRentPaid={() => { void payTap(); }} onRentDetails={() => setReceivingRent('tap')}
            onRentLate={() => setReceivingRent('cash')} onDone={markAgendaDone} />}
          extra={readStatus(prop) === 'rent_long' && tenantFull ? <InviteTenant propertyId={prop.id} userId={userId} address={prop.address} /> : null}
          actions={heroMenu} />
      )}
      {simple && rentDialog}
      {/* ΤΑ ΧΡΗΜΑΤΑ ΣΕ ΜΙΑ ΕΙΚΟΝΑ (01/01/2027, lib/facts/lastYear.ts). Με ανάγνωση που έπεσε ή
          χωρίς καμία κίνηση δεν αποδίδεται: μισή ή άδεια εικόνα δεν λέει τίποτα. */}
      {simple && !moneyGap && flow && (flow.income > 0 || flow.expenses > 0) && (
        <YearFlow key={prop.id} flow={flow} showIncome={isLet(prop)} onExpenses={() => onNavigate('finances')} />
      )}
      {simple && failedBanner}
      {simple && <PolicyNotice />}
      {simple && <CorrectionNotice rows={corrections} />}
      {simple && startSlot}
      {simple && isShortTerm(prop) && channelSlot}
      {simple && isShortTerm(prop) && <DeclareMonthCard prop={prop} properties={properties} userId={userId} shownAbove={shownAbove} onImported={afterRent} />}
      <OverviewMore simple={simple} label={HC.more} hint={HC.moreHint(rentCells(four))}>


      {/* ═══ Η ΕΝΗΜΕΡΩΣΗ ΤΩΝ ΟΡΩΝ: ΜΙΑ ΛΕΠΤΗ ΓΡΑΜΜΗ ΣΤΗΝ ΚΟΡΥΦΗ (σχέδιο 9) ══════
          Καθόταν στη μέση της ροής, ανάμεσα στον αριθμό και στο Ταμείο, με
          κουκκίδα: τρίτο είδος ειδοποίησης στη σειρά. Τώρα είναι μία μικρή
          γραμμή πάνω από όλα, που φεύγει με «Εντάξει», μία φορά ανά έκδοση
          (lib/legal/policyNotice.ts). Δεν διακόπτει τίποτα από κάτω. */}


      {/* ═══ Η ΚΕΦΑΛΙΔΑ ΠΟΥ ΕΛΕΙΠΕ ══════════════════════════════════════════
          Η οθόνη άνοιγε με ένα μοναχικό κουμπί «Αναφορά (PDF)» στοιχισμένο
          δεξιά, σε δική του γραμμή: μια ολόκληρη ζώνη ύψους για μια
          δευτερεύουσα ενέργεια, πάνω από το περιεχόμενο. Δεν υπήρχε πουθενά
          τίτλος — ο χρήστης δεν διάβαζε ΠΟΥΘΕΝΑ ποιο ακίνητο βλέπει ούτε τι
          μέρα είναι, ενώ κάθε ποσό από κάτω λέει «ως σήμερα». Τώρα: όνομα,
          κατάσταση, η ώρα Ελλάδας και η ενέργεια στη σειρά της. */}
      {/* Οι ενέργειες στο ύψος της ετικέτας, όχι στη μέση της ζώνης (σχέδιο 9). */}
      <div className="ov-hero-row" style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:16,marginBottom:24}}>
        <div className="ov-hero-col" style={{minWidth:0}}>
          {/* ═══ ΤΟ ΠΡΩΤΟ ΝΟΥΜΕΡΟ ΔΕΝ ΕΙΝΑΙ ΦΟΡΟΣ ΚΑΙ ΔΕΝ ΕΠΑΝΑΛΑΜΒΑΝΕΤΑΙ (feedback χρήστη #1, 23/11/2026) ═══
              Η κορυφή έδειχνε στο πρώτο ακίνητο τον φόρο (ενοικίων ή ΕΝΦΙΑ) με
              μεγάλα ψηφία και στο ακίνητο χωρίς έσοδα τις «Δαπάνες {έτος}», που η
              ίδια οθόνη γράφει ξανά στο πλακίδιο «Δαπάνες έτους» της χρονιάς.
              Τώρα: με έσοδα, το καθαρό της χρονιάς· χωρίς έσοδα, κανένα μεγάλο
              ποσό (οι δαπάνες μένουν μία φορά, στο πλακίδιο). Ο φόρος του πρώτου
              ακινήτου ΔΕΝ κρύβεται: ακολουθεί αμέσως, σε μικρή γραμμή, χωρίς κλικ. */}
          {(heroIsNet || enfiaMissing) && (
          <div style={{display:'flex',alignItems:'center',gap:4,fontFamily:T.font.sans,fontSize:'var(--fs-note)',color:'var(--text-secondary)'}}>{EO
            ? (enfiaMissing ? EO.hero.enfia(enfiaNext?.year ?? year) : strBusiness ? SB.netYear(year) : EO.hero.net(year))
            : enfiaMissing ? `ΕΝΦΙΑ ${enfiaNext?.year ?? year}` : strBusiness ? SB.netYear(year) : NET_HERO_LABEL.el(year)}
            {/* Η «Ανάγνωση ποσών» της χρονιάς ζει εδώ όταν η κορυφή λέει τα μέρη της. */}
            {heroCarriesYear && speakYear}</div>
          )}
          {enfiaMissing
            ? <div style={{marginTop:4}}>
                {/* ΕΝΕΡΓΕΙΑ ΣΤΗ ΘΕΣΗ ΤΟΥ ΠΟΣΟΥ, ΟΧΙ ΣΥΝΔΕΣΜΟΣ ΜΕΣΑ ΣΕ ΠΡΟΤΑΣΗ (κριτική σχεδίασης r6):
                    χρώμα τόνου χωρίς υπογράμμιση, όπως το «Όλοι οι τύποι» του οδηγού, με
                    βέλος που λέει «πατιέται» χωρίς το χρώμα και στόχο 44. */}
                <LinkBtn className="ov-hero-action" onClick={()=>onNavigate('edit-enfia')}>
                  <span>{EO ? EO.hero.enfiaMissing : 'Γράψε τον ΕΝΦΙΑ του εκκαθαριστικού'}</span>
                  <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                </LinkBtn>
              </div>
            : rentMissing
            // ΜΙΣΘΩΣΗ ΧΩΡΙΣ ΠΟΣΟ ΔΕΝ ΔΕΙΧΝΕΙ ΜΗΔΕΝ ΣΑΝ ΝΑ ΗΤΑΝ ΚΑΘΑΡΟ: λέει τι λείπει
            // και ανοίγει την επεξεργασία στο μίσθωμα. Η αποθήκευση γυρίζει εδώ.
            // ΜΙΑ ΕΝΕΡΓΕΙΑ, ΟΧΙ ΠΡΟΤΑΣΗ ΚΑΙ ΚΟΥΜΠΙ (minimal, 15/12/2026): «Λείπει το
            // μίσθωμα» δίπλα σε «Πρόσθεσε μίσθωμα» έλεγε το ίδιο δύο φορές. Ίδιο σχήμα
            // με τον ΕΝΦΙΑ που λείπει: η ενέργεια στη θέση του ποσού.
            ? <div style={{marginTop:4}}>
                <LinkBtn className="ov-hero-action" onClick={()=>onNavigate('edit-rent')}>
                  <span>{EO ? EO.hero.addRent : 'Πρόσθεσε μίσθωμα'}</span>
                  <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                </LinkBtn>
              </div>
            : heroIsNet && <div className="ov-hero-num" style={{marginTop:4,fontFamily:T.font.num,fontSize:'clamp(28px,calc(7vw / var(--zoom, 1)),40px)',fontWeight:700,letterSpacing:'-0.02em',color:'var(--text-primary)',fontVariantNumeric:'tabular-nums',lineHeight:1.15}}>{moneyGap
            ? <span style={{fontFamily:T.font.sans,fontSize:'var(--fs-md)',fontWeight:600,color:'var(--text-secondary)',letterSpacing:0}}>{EO ? EO.hero.notLoaded : 'Δεν φορτώθηκε'}</span>
            : <span data-fact="net-year" data-fact-value={fmtEur(heroValue)}>{(EO ? EO.f.fe : fmtEur)(heroValue)}</span>}</div>}
          {ownTax != null && heroIsNet && !moneyGap && !rentMissing && !enfiaMissing && (
            <p style={{...TT.bodySm,color:'var(--text-secondary)',margin:'4px 0 0',fontVariantNumeric:'tabular-nums'}}>{ownShareLine(ownershipPctOf(prop), yearIncome, noTax ? null : estTax, EO ? EO.f.fe : fmtEur, !!EO)}</p>
          )}
          {/* ΣΥΓΚΡΙΣΗ ΜΕ ΠΕΡΥΣΙ (benchmark αισθητικής #2): μόνο όταν υπάρχει περσινό
              καθαρό. Το κείμενο μελάνι· πράσινο ή κόκκινο μόνο το βέλος της κατεύθυνσης. */}
          {heroIsNet && !moneyGap && !rentMissing && yoyPct != null && (() => {
            const dir = yoyDirection(yoyPct);
            return (
              <p className="ov-yoy" data-dir={dir}>
                {dir !== 'flat' && <svg aria-hidden="true" width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className="ov-yoy-arrow">{dir === 'up' ? <path d="M12 19V5m-6 6 6-6 6 6"/> : <path d="M12 5v14m6-6-6 6-6-6"/>}</svg>}
                <span>{EO ? yoyTextEn(yoyPct, EO.f.fpRate) : yoyText(yoyPct)}</span>
              </p>
            );
          })()}
          {/* ΤΑ ΜΕΡΗ ΤΟΥ ΚΑΘΑΡΟΥ ΩΣ ΛΙΣΤΑ, ΟΧΙ ΩΣ ΠΡΑΞΗ ΣΕ ΜΙΑ ΓΡΑΜΜΗ (οδηγία
              σχεδίασης 10/12/2026). Η «Έσοδα … − Φόρος …» τύλιγε στη μέση της
              αφαίρεσης στα 390. Τώρα: ετικέτα αριστερά, ποσό με πρόσημο δεξιά,
              λεπτή γραμμή και το αποτέλεσμα με έντονα. Από τις ίδιες μεταβλητές. */}
          {heroIsNet && !rentMissing && !moneyGap && !enfiaMissing && (() => {
            const L = EO ? EO.hero.parts : NET_PARTS_LABELS;
            // Ο ίδιος όρος με τον υπολογισμό: σε χαρτοφυλάκιο είναι το μερίδιο του ακινήτου.
            const taxLabel = portfolioTax.count > 1 ? L.taxShareShort : L.tax;
            // Η πλήρης ετικέτα στο `title`: η κεφαλίδα δείχνει τη σύντομη, σε μία γραμμή.
            const fullOf: Record<string, string> = { [L.feesShort]: L.fees, [L.taxShareShort]: L.taxShare };
            // ══ ΑΠΟ ΤΟ ΕΝΟΙΚΙΟ ΣΤΟ ΚΑΘΑΡΟ (αισθητική, κύμα 2, 22/12/2026) ══
            // Τα ίδια μέρη, με την ίδια σειρά και τα ίδια ποσά, ως καταρράκτης
            // (charts/Waterfall.tsx): η ράβδος κάθε αφαίρεσης κρέμεται από το τέλος
            // της προηγούμενης και η τελευταία γραμμή είναι το καθαρό της κορυφής
            // (`netYear`), για να κλείνει η πράξη που δείχνουν οι ράβδοι.
            const parts = [
              { label: L.expenses, amount: netParts.expenses },
              ...(netParts.fees > 0 ? [{ label: L.feesShort, full: fullOf[L.feesShort], amount: netParts.fees }] : []),
              ...(noTax ? [] : [{ label: strBusiness ? L.taxShareShort : taxLabel, full: strBusiness ? SB.longTax : fullOf[taxLabel], amount: netParts.tax }]),
              ...(netParts.enfia > 0 ? [{ label: L.enfia, amount: netParts.enfia }] : []),
              ...(netParts.municipal > 0 ? [{ label: L.municipal, amount: netParts.municipal }] : []),
            ];
            return (
              <NetWaterfall className="ov-net-flow" format={EO ? EO.f.fe : fmtEur}
                income={{ label: L.income, amount: netParts.income }} parts={parts}
                net={{ label: L.net, amount: netYear }}
                // Η ΠΡΟΤΑΣΗ ΕΥΘΥΝΗΣ ΑΥΤΟΥΣΙΑ (22/12/2026): εδώ ισχύει ολόκληρη, γιατί ο
                // χρήστης έχει λογαριασμό και η διόρθωση τον ειδοποιεί (lib/legal/corrections.ts).
                caption={captionText(`${strBusiness ? `${strNote} ` : ''}${EO ? LIABILITY_LINE.en : LIABILITY_LINE.el}`)} />
            );
          })()}
          {/* Ο ΦΟΡΟΣ ΤΟΥ ΠΡΩΤΟΥ ΑΚΙΝΗΤΟΥ ΜΕΝΕΙ, ΑΠΟ ΚΑΤΩ: ο ίδιος αριθμός που είδε στον
              οδηγό (ίδια `propertyRentTax`), όχι πια ως πρώτη εντύπωση. */}
          {taxHero && !rentMissing && !moneyGap && !heroIsNet && !noTax && (
            <div style={{fontFamily:T.font.sans,fontSize:'var(--fs-sm)',color:'var(--text-secondary)',marginTop:4,fontVariantNumeric:'tabular-nums'}}>{EO ? EO.hero.taxLine(year, EO.f.fe(estTax)) : `Φόρος ενοικίων ${year} · ${fmtEur(estTax)}`}{ownTaxNote(ownTax, EO ? EO.f.fe : fmtEur, !!EO)}</div>
          )}
          {/* ΧΩΡΙΣ ΓΡΑΜΜΗ ΩΡΑΣ (αξιολόγηση «πιο απλό», 29/11/2026). «Κυριακή
              29/11/2026, 19:18» κάτω από το ποσό: η ώρα δεν είναι πληροφορία· το
              «με ό,τι ξέρουμε σήμερα» το λέει ήδη η ετικέτα από πάνω. */}
          {/* Ο ΕΝΦΙΑ ΤΟΥ ΠΡΩΤΟΥ ΑΚΙΝΗΤΟΥ ΧΩΡΙΣ ΕΣΟΔΑ, ΣΕ ΜΙΚΡΗ ΓΡΑΜΜΗ: το ποσό του
              έτους (ίδια `enfiaYear` με τα στοιχεία), ή μόνο ο μήνας όσο το
              εκκαθαριστικό δεν έχει εκδοθεί (r7). */}
          {enfiaHero && !moneyGap && (
            <div style={{fontFamily:T.font.sans,fontSize:'var(--fs-sm)',color:'var(--text-secondary)',fontVariantNumeric:'tabular-nums'}}>{EO ? EO.hero.enfia(enfiaNext?.year ?? year) : `ΕΝΦΙΑ ${enfiaNext?.year ?? year}`}{' · '}{enfiaUnissued
              ? (EO && enfiaNext!.next!.ob ? EO.enfiaRow(enfiaNext!.next!, { head: enfiaNext!.year, monthOnly: true }).split(' · ')[1] : enfiaNext!.next!.date)
              : (EO ? EO.f.fe : fmtEur)(enfiaPaid)}</div>
          )}
          {enfiaHero && enfiaNext?.row && !moneyGap && (
            // «9η δόση 26,66€ · 30/11/2026»: η δόση και το ποσό της, χωρίς δεύτερο «ΕΝΦΙΑ».
            // Εξοφλημένο (r7, r8): σβηστή, αμέσως κάτω από το ποσό του ίδιου έτους.
            <div style={{fontFamily:T.font.sans,fontSize:'var(--fs-sm)',color:enfiaPaidOff ? 'var(--text-tertiary)' : 'var(--text-secondary)',marginTop:2,fontVariantNumeric:'tabular-nums'}}>{EO && enfiaNext.row.ob ? EO.enfiaRow(enfiaNext.row, { paidOff: enfiaPaidOff, single: enfiaNext.count === 1 }) : `${enfiaNext.row.title} · ${enfiaNext.row.date}`}</div>
          )}
          {/* ΤΟ ΕΠΟΜΕΝΟ ΕΚΚΑΘΑΡΙΣΤΙΚΟ ΣΤΟ ΤΕΛΟΣ, ΧΩΡΙΣ ΠΟΣΟ (κριτική σχεδίασης r8). */}
          {enfiaPaidOff && !moneyGap && (
            <div style={{fontFamily:T.font.sans,fontSize:'var(--fs-sm)',color:'var(--text-secondary)',marginTop:2,fontVariantNumeric:'tabular-nums'}}>{EO && enfiaNext!.next!.ob ? EO.enfiaRow(enfiaNext!.next!, { head: enfiaNext!.year + 1 }) : `${enfiaNext!.next!.title} · ${enfiaNext!.next!.date}`}</div>
          )}
          {/* ═══ ΠΡΩΤΑ Η ΧΡΟΝΙΑ, ΜΕΤΑ Ο ΜΗΝΑΣ (benchmark αισθητικής, Ε, 21/12/2026) ═══
              Η οθόνη άνοιγε με το «Σήμερα» και το καθαρό του μήνα (−798,66€) ακριβώς
              πάνω από το θετικό καθαρό της χρονιάς (1.676,09€): δύο «καθαρά» με
              αντίθετο πρόσημο στην πρώτη ματιά. Ο μήνας είναι ταμειακή ροή, με
              δόσεις δανείου και φόρου, όχι κέρδος. Τώρα η χρονιά διαβάζεται πρώτη
              και ο μήνας ακολουθεί ως δευτερεύουσα γραμμή με το σωστό όνομα. Ο
              αριθμός είναι ο ίδιος `monthNet` (lib/home/today.ts). */}
          {(() => {
            const flow = failedReads.length || moneyGap ? null : monthNet(forecastInput);
            if (flow == null) return null;
            const f = EO ? EO.f.fe : fmtEur;
            return (
              <p className="ov-month-flow">
                <span className="ov-month-flow-l">{EO ? EO.today.net(month) : NET_LABELS.el.month(month)}</span>
                <span className="ov-month-flow-v">{flow < 0 ? `\u2212${f(-flow)}` : f(flow)}</span>
              </p>
            );
          })()}
          {/* Η ΤΑΥΤΟΤΗΤΑ ΤΟΥ ΑΚΙΝΗΤΟΥ ΛΕΓΕΤΑΙ ΜΙΑ ΦΟΡΑ ΚΑΙ ΤΗ ΛΕΕΙ Η ΜΠΑΡΑ.
              Εδώ γραφόταν ξανά, εξήντα εικονοστοιχεία κάτω από την ίδια
              πρόταση: όνομα, τύπος, κατάσταση, διεύθυνση — τα ίδια τέσσερα
              πεδία, με δεύτερη μορφοποίηση και τρίτη φορά στην κάρτα
              «Στοιχεία ακινήτου» πιο κάτω. Η πρώτη οθόνη ξόδευε τον πιο ακριβό
              της χώρο για να επαναλάβει ό,τι μόλις είχε διαβαστεί και το
              Ταμείο — ο λόγος που ανοίγει κανείς την εφαρμογή — έπεφτε κάτω
              από τη γραμμή του ματιού.
              Μένει η ώρα Ελλάδας, που δεν τη λέει κανείς άλλος και που δίνει
              νόημα στο «ως σήμερα» κάθε ποσού από κάτω. */}
        </div>
        {/* «ΣΑΡΩΣΕ ΕΓΓΡΑΦΟ» ΣΤΗΝ ΠΡΩΤΗ ΟΘΟΝΗ ΚΑΙ ΣΤΟ ΚΙΝΗΤΟ. Στα 390 εικονοστοιχεία
            η σάρωση ήθελε κύλιση· είναι η πιο συχνή πράξη του ιδιοκτήτη. */}
        {/* Στον απλό χώρο το «⋯» στέκεται ήδη στην κεφαλίδα του «Η χρονιά σου» και η
            σάρωση στη μπάρα: εδώ θα ήταν δεύτερη φορά. */}
        {!simple && <div className="ov-head-actions" style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        {/* ΤΡΙΑ ΠΑΤΗΜΑΤΑ ΓΙΑ ΕΝΑΝ ΛΟΓΑΡΙΑΣΜΟ (docs/ux/tria-klik.md, 01/12/2026).
            Το κουμπί άνοιγε την οθόνη «Φωτογράφισε · Ανέβασε αρχείο · Γράψε το
            χειροκίνητα · …» και ο λογαριασμός ήθελε τέσσερα πατήματα: Σάρωσε,
            Ανέβασε αρχείο, το αρχείο, Καταχώρηση. Τώρα ανοίγει κατευθείαν το
            παράθυρο αρχείων της συσκευής (στο τηλέφωνο αυτό προσφέρει και την
            κάμερα) και η Σάρωση ανοίγει στον έλεγχο: τρία. Οι άλλοι τρόποι
            (φωτογραφία, χειροκίνητα, τράπεζα, Ε9) μένουν στο κουμπί της πλαϊνής
            μπάρας· η χειροκίνητη δαπάνη και στις Δαπάνες.

            ΚΑΙ ΣΤΟΝ ΥΠΟΛΟΓΙΣΤΗ. Από τα 1025 και πάνω κρυβόταν, επειδή έκανε ό,τι
            και το κουμπί της πλαϊνής μπάρας (κριτική σχεδίασης r2). Δεν το κάνει
            πια: εκείνο ανοίγει τους τρόπους, αυτό το αρχείο. Μένει δευτερεύον,
            οπότε το γεμάτο κουμπί της οθόνης παραμένει ένα.

            Το πεδίο καλείται ΜΕΣΑ στο πάτημα: το Safari του iPhone ανοίγει το
            παράθυρο αρχείων μόνο από χειρονομία του χρήστη. */}
        {/* ΕΝΑ ΕΙΚΟΝΙΔΙΟ ΓΙΑ ΤΗ ΣΑΡΩΣΗ (κριτική σχεδίασης r3): η φωτογραφική μηχανή
            της πλαϊνής μπάρας, όχι πλαίσιο σάρωσης εδώ και μηχανή εκεί. */}
        <Btn variant="secondary" className="tour-scan" onClick={()=>onNavigate('scan')}>
          <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          {EO ? EO.hero.scan : 'Σάρωση'}
        </Btn>
        {/* ΤΟ PDF ΚΑΙ ΤΑ ΣΤΟΙΧΕΙΑ ΣΤΟ «⋯» (αξιολόγηση «πιο απλό», 29/11/2026). Η
            «Αναφορά σε PDF» ήταν δεύτερο κουμπί με κείμενο δίπλα στο κύριο· η
            κάρτα «Στοιχεία ακινήτου» (έντεκα σειρές) έφυγε από την οθόνη και
            ανοίγει από εδώ, στην επεξεργασία, όπου και αλλάζουν. */}
        {heroMenu}
        </div>}
      </div>
      {/* «ΣΗΜΕΡΑ» ΜΕΤΑ ΤΟΝ ΑΡΙΘΜΟ ΤΗΣ ΧΡΟΝΙΑΣ (21/12/2026): οι ενέργειες ως τρεις,
          χωρίς το καθαρό του μήνα στην κεφαλίδα του· αυτό ζει πια κάτω από το
          καθαρό της χρονιάς, ως ταμειακή ροή. */}
      {/* «ΔΙΟΡΘΩΣΗ» ΔΙΠΛΑ ΣΤΟΥΣ ΑΡΙΘΜΟΥΣ ΠΟΥ ΔΙΟΡΘΩΝΕΙ (22/12/2026): το «σε
          ειδοποιούμε» της πρότασης ευθύνης, αμέσως κάτω από το καθαρό της χρονιάς
          και πριν από το «Σήμερα». Οι γραμμές έρχονται με την ίδια φόρτωση
          (`load`), άρα είναι εκεί από την πρώτη απόδοση: τίποτα δεν σπρώχνει. */}
      {!simple && <CorrectionNotice rows={corrections} />}
      {(!simple || restToday.length > 0) && <TodayPanel net={null} month={month} actions={restToday} incomplete={failedReads.length > 0}
        onNavigate={onNavigate} onRentPaid={() => { void payTap(); }} onRentDetails={() => setReceivingRent('tap')}
        onRentLate={() => setReceivingRent('cash')} onDone={markAgendaDone} />}
      {/* ═══ Η ΧΡΟΝΙΑ ΜΕΤΑ ΤΟΝ ΑΡΙΘΜΟ (σχέδιο 9) ═══════════════════════════════
          Ηταν η κορυφή της οθόνης, με τίτλο h1, γεμάτο κουμπί και συχνά
          ειδοποίηση για ΑΛΛΟ ακίνητο πάνω από τον αριθμό αυτού. Ο ίδιος
          μετρητής με τη Λογιστική, τώρα σε μία γραμμή προσοχής και μία κλειστή
          σειρά (YearReadyMeter, `compact`). */}
      {!simple && <div style={{marginBottom:T.sp.xl}}>
        <HomeYearReady userId={userId} properties={properties} refreshKey={yearKey} justPaid={justPaid}
          profileType={profileType} legalForm={legalForm} hasLoan={loans.length > 0} onFix={fixReady} currentId={prop.id} />
      </div>}

      {!simple && startSlot}


      {/* ═══ ΤΟ ΤΑΜΕΙΟ ══════════════════════════════════════════════════════
          Η οθόνη άνοιγε με «Μηνιαίο ενοίκιο · Μεικτή απόδοση · Καθαρή απόδοση»:
          τρεις αριθμοί που ο ιδιοκτήτης ξέρει απ' έξω και που δεν αλλάζουν από
          μήνα σε μήνα. Αυτό που ΔΕΝ ήξερε και είναι ο λόγος που ανοίγει την
          εφαρμογή, ήταν αν μπήκε το ενοίκιο και τι πρέπει να πληρώσει. */}
      {/* Η Νόα πριν από το Ταμείο, όχι πίσω από πλωτό κουμπί στη γωνία. Είναι
          μία γραμμή, όχι κάρτα: παρούσα, χωρίς να διεκδικεί τη θέση των ποσών. */}
      {/* ΤΙ ΔΕΝ ΔΙΑΒΑΣΤΗΚΕ, ΜΕ ΤΟ ΟΝΟΜΑ ΤΟΥ. Ως τις 08/10/2026 μια ανάγνωση που
          έπεφτε γινόταν «0€» ή «Δεν εκκρεμεί τίποτα» (lib/home/readFailures.ts). */}
      {!simple && failedBanner}
      {/* ═══ «ΤΙ ΧΡΕΙΑΖΕΤΑΙ ΤΩΡΑ» ΣΤΗΝ ΠΡΩΤΗ ΟΘΟΝΗ ══════════════════════════
          Μία λίστα «τι χρειάζεται τώρα», στη θέση των τεσσάρων που έλεγαν εν
          μέρει τα ίδια πράγματα. Η συγχώνευση γίνεται στο lib/home/agenda.ts.

          ΠΡΩΤΗ ΜΕΤΑ ΤΗΝ ΚΕΦΑΛΙΔΑ (20/10/2026). Στα 390×844 η κάρτα ξεκινούσε
          στα 869, δηλαδή κάτω από την πρώτη οθόνη, πίσω από την ενημέρωση των
          Όρων, τη Νόα και το Ταμείο. Είναι η απάντηση που ζητά ο ιδιοκτήτης
          όταν ανοίγει την εφαρμογή («να μη χάνω προθεσμίες»). Τίποτα δεν
          αφαιρέθηκε: η Νόα και το Ταμείο ακολουθούν, με τη σειρά τους. Οι
          λογαριασμοί μένουν έξω από τη λίστα (τους λέει το Ταμείο). */}
      {/* ΧΩΡΙΣ ΤΗΝ ΠΡΟΤΑΣΗ «ΒΑΛΕ ΤΙΣ ΠΡΟΘΕΣΜΙΕΣ ΣΤΟ ΚΙΝΗΤΟ» (αξιολόγηση 2, Μ12). Ήταν η
          ίδια κάρτα με δύο κουμπιά εδώ και στο Ημερολόγιο. Μένει εκεί, όπου ανήκει·
          κάθε γραμμή της λίστας οδηγεί ήδη στο Ημερολόγιο. */}
      <AgendaPanel items={agenda} total={agendaAll.length} onNavigate={onNavigate} incomplete={failedReads.length > 0} onDone={markAgendaDone} />
      {/* Η ΕΝΗΜΕΡΩΣΗ ΤΩΝ ΟΡΩΝ ΚΑΤΩ ΑΠΟ ΤΙΣ ΕΚΚΡΕΜΟΤΗΤΕΣ (πάνελ πελατών, εύρημα 23).
          Κάτω από τον αριθμό έπιανε τη δεύτερη θέση της πρώτης οθόνης, πάνω από
          τις προθεσμίες. Μένει στη ροή, όχι πλωτή: ως πλωτή έπεφτε πάνω στην ατζέντα. */}
      {!simple && <PolicyNotice />}
      {MydataOverview && <MydataOverview onConnect={() => onNavigate('mydata')} ask={profileType === 'professional'} />}

      {/* Ο ΧΑΙΡΕΤΙΣΜΟΣ ΤΗΣ ΝΟΑΣ ΠΙΣΩ ΑΠΟ ΤΟ «Ν» (αξιολόγηση «πιο απλό», 29/11/2026).
          «Γεια σου. Ρώτα με για τα 6 ακίνητά σου» και δύο έτοιμες ερωτήσεις, σε
          κάθε άνοιγμα, ανάμεσα στις Εκκρεμότητες και στο Ταμείο. Ο ίδιος
          χαιρετισμός και οι ίδιες προτάσεις (lib/assistant/openers) ανοίγουν
          όταν πατηθεί το «Ν» της Νόας (PropertyAssistant). */}

      {/* ΤΟ «ΣΟΥ ΟΦΕΙΛΟΥΝ» ΜΟΝΟ ΣΕ ΜΑΚΡΟΧΡΟΝΙΑ.
          Το `isLet` περιλαμβάνει και τη βραχυχρόνια, όπου όμως: το ποσό
          τροφοδοτείται από τις δόσεις ενοικίου (`rent_payments`) ενώ τα έσοδα
          βραχυχρόνιας ζουν στα καταλύματα, άρα έδειχνε ΠΑΝΤΑ μηδέν· και το
          κουμπί οδηγεί στον Ενοικιαστή, καρτέλα που φαίνεται μόνο σε
          μακροχρόνια, άρα δεν πήγαινε πουθενά. Μισή κορυφή της πρώτης οθόνης,
          για ένα μόνιμο μηδέν με νεκρό κουμπί. Στη βραχυχρόνια το «Οφείλεις»
          παίρνει όλο το πλάτος, που είναι και η αλήθεια: η είσπραξη γίνεται
          από την πλατφόρμα. */}
      {!moneyGap && (
        <CashHero cash={cash} showIncome={readStatus(prop) === 'rent_long'} onNavigate={onNavigate}
                  onRecordRent={receivableRent.length && !inToday.has('rent:late') ? () => setReceivingRent('cash') : null}
                  rentTap={rentTap && !inToday.has(`rent:${rentTap.id}`) && <RentTap tap={rentTap} onPaid={() => { void payTap(); }} onDetails={() => setReceivingRent('tap')} />} />
      )}

      {/* ΤΟ ΠΑΡΑΘΥΡΟ ΠΡΟΣΑΡΤΑΤΑΙ ΟΤΑΝ ΑΝΟΙΓΕΙ. Έτσι η ημερομηνία είσπραξης και ο
          τρόπος ξαναπαίρνουν τις προεπιλογές τους κάθε φορά, αντί να κουβαλούν
          την προηγούμενη επιλογή σε δόση άλλου μήνα. */}
      {!simple && rentDialog}


      {/* ═══ ΧΩΡΙΣ «ΣΤΟΙΧΕΙΑ ΑΚΙΝΗΤΟΥ» ΚΑΙ «ΠΑΓΙΑ ΑΝΑ ΜΗΝΑ» (αξιολόγηση «πιο απλό») ═══
          Έντεκα σειρές στοιχείων επεξεργασίας και τρεις μέσοι όροι παγίων, σε
          κάθε άνοιγμα της πρώτης οθόνης. Δεν χάθηκε τίποτα: τα στοιχεία ανοίγουν
          από το «⋯» της κεφαλίδας στην επεξεργασία του ακινήτου, όπου και
          αλλάζουν· τα πάγια ζουν στα Συμβόλαια, με την ίδια μηχανή
          (`contractOverview`) και το ίδιο όνομα. */}

      {/* ΤΙ ΕΡΧΕΤΑΙ, ΜΕΤΑ ΑΠΟ ΤΟ ΤΙ ΧΡΕΙΑΖΕΤΑΙ ΤΩΡΑ. Με έστω μία ανάγνωση πεσμένη
          η κάρτα δεν αποδίδεται: μισή πρόβλεψη θα έδειχνε λάθος «σφιχτό μήνα». */}
      {failedReads.length === 0 && (
        // ΧΩΡΙΣ `key={prop.id}` (ιδιοκτήτης, 16/12/2026): η κάρτα «Σύνδεση Airbnb /
        // Booking» (`channelSlot`) έχει το ίδιο key στην ίδια λίστα παιδιών και η
        // React κρατούσε και την παλιά πρόβλεψη· δύο γραφήματα. Η αλλαγή ακινήτου
        // ξαναστήνει ήδη όλη την Επισκόπηση (app/dashboard/page.tsx, `key`).
        <ForecastCard forecast={forecast} propertyId={prop.id} onNavigate={onNavigate}
                      tabVisible={tabVisible} supabase={supabase} notes={forecastNotes} />
      )}

      {/* ΤΙ ΔΗΛΩΝΕΙΣ ΑΥΤΟΝ ΤΟΝ ΜΗΝΑ ΚΑΙ Η ΕΚΠΤΩΣΗ ΤΟΥ ΕΝΦΙΑ, ΜΕΤΑ ΤΟ ΤΑΜΕΙΟ ΚΑΙ ΤΟΥΣ 12 ΜΗΝΕΣ.
          Οχι στο πρώτο κάδρο: εκεί η κάτω δεξιά γωνία είναι του «Ν» της Νόας και οι
          ημερομηνίες της κάρτας έπεφταν από κάτω του (e2e:noa, 07/12/2026).
          Η πρώτη μόνο σε βραχυχρόνιο ακίνητο· η δεύτερη μόνο την εποχή της αίτησης
          (lib/home/enfiaInsurance.ts) και ως το «Έγινε». */}
      {!simple && isShortTerm(prop) && channelSlot}
      {!simple && isShortTerm(prop) && <DeclareMonthCard prop={prop} properties={properties} userId={userId} shownAbove={shownAbove} onImported={afterRent} />}
      <EnfiaInsuranceCard userId={userId} propType={prop.prop_type} settings={enfiaSettings} facts={enfiaFacts} />

      {/* ═══ ΤΟ ΖΕΥΓΟΣ ΓΡΑΦΗΜΑΤΩΝ ΕΦΥΓΕ ΑΠΟ ΕΔΩ ══════════════════════════
          Οι ίδιες δύο εικόνες — δαπάνες ανά μήνα και κατανομή ανά κατηγορία —
          υπάρχουν στις Δαπάνες, στον Προϋπολογισμό, όπου ζουν και οι ΣΤΟΧΟΙ.
          Εκεί η μπάρα του μήνα έχει κάτι να συγκριθεί μαζί του· εδώ ήταν μια
          ωραία εικόνα χωρίς ερώτηση από πίσω της.

          ΓΙΑΤΙ ΕΦΥΓΕ ΑΥΤΟ ΚΑΙ ΟΧΙ ΤΟ ΑΛΛΟ. Η δουλειά αυτής της οθόνης είναι
          «τι χρειάζεται τώρα»: το Ταμείο και η ατζέντα. Ένα γράφημα δώδεκα
          μηνών απαντά σε άλλη ερώτηση — «πώς πήγε η χρονιά» — που είναι
          ερώτηση των Δαπανών. Και η περίληψή της μένει εδώ, στο πλακίδιο
          «Δαπάνες»: σύνολο έτους και ποσό ως σήμερα, μία γραμμή αντί για δύο
          κάρτες. Το βάθος είναι ένα κλικ μακριά, στη σωστή καρτέλα. */}

      {/* ═══ ΤΟ ΕΤΟΣ, ΣΤΗΝ ΙΔΙΑ ΓΛΩΣΣΑ ΜΕ ΤΟ ΣΗΜΕΡΑ ══════════════════════════
          Εδώ ζούσε ΤΡΙΤΟ σύστημα πλακιδίων (.po-fig-card, κεντραρισμένο, 20px
          τιμή) και από κάτω ΤΡΕΙΣ ζώνες με κεντραρισμένα ζευγάρια
          «ετικέτα — τιμή» χωρισμένες με γραμμούλες: δάνειο, φιλοξενία,
          πληρωμένα/εκκρεμή. Επτά νούμερα κρυμμένα σε μορφή που δεν
          χρησιμοποιείται πουθενά αλλού στην εφαρμογή και δεν διαβάζεται με μια
          ματιά. Είναι όλα το ίδιο πράγμα — αριθμός με ετικέτα — και πλέον
          δείχνουν έτσι. */}
      {/* «ΑΚΟΥΣΕ» ΤΗΝ ΑΛΥΣΙΔΑ ΤΗΣ ΧΡΟΝΙΑΣ, ΔΙΠΛΑ ΣΤΟΝ ΤΙΤΛΟ. Ως ενέργεια δεξιά, στα
          375 το κουμπί των 44 έπεφτε σε δική του σειρά και άνοιγε κενό ανάμεσα
          στον τίτλο και τον υπότιτλο. Τα ίδια τέσσερα ποσά με τα πλακίδια
          από κάτω, από τις ίδιες μεταβλητές, διαβασμένα ολογράφως. Φαίνεται μόνο
          με την «Ανάγνωση ποσών» των Ρυθμίσεων και μόνο όπου υπάρχουν έσοδα:
          χωρίς αυτά δεν υπάρχει φόρος ούτε καθαρό να ακουστεί. */}
      {/* Χωρίς υπότιτλο (αξιολόγηση 2, Χ1): το «με ό,τι ξέρουμε σήμερα» το λέει η
          κεφαλίδα της οθόνης, πάνω από το καθαρό. */}
      {/* ΧΩΡΙΣ ΤΙΤΛΟ ΠΑΝΩ ΑΠΟ ΜΙΑ ΣΕΙΡΑ (minimal, 15/12/2026): όταν η κορυφή λέει τη
          χρονιά, εδώ μένει μόνο η δόση του δανείου· ο τίτλος «Η χρονιά» έπιανε ζώνη
          για μία σειρά. Με ποσά που λείπουν, η ζώνη δεν αποδίδεται: το «Δοκίμασε
          ξανά» από πάνω λέει ήδη ότι τα σύνολα περιμένουν, με τα ίδια λόγια. */}
      {!heroCarriesYear && !moneyGap && (
      <SecHdr label={`Η χρονιά ${year}`}
        info={!moneyGap && isLet(prop) && !heroCarriesYear ? <span className="sec-hdr-act">{speakYear}</span> : undefined} />
      )}
      {moneyGap ? null : (() => {
        const net = netYear;   // μόνο για το σκέλος με έσοδα· τα μέρη του είναι τα πλακίδια
        // ΜΙΑ ΖΩΝΗ ΑΡΙΘΜΩΝ, ΟΧΙ ΔΥΟ. Πιο πάνω υπήρχε δεύτερο πλέγμα «Η εικόνα
        // σήμερα» με «Μηνιαίο ενοίκιο», «Δαπάνες ως σήμερα» και τις δύο
        // αποδόσεις. Το «Μηνιαίο ενοίκιο × 12» ΕΙΝΑΙ τα ακαθάριστα έσοδα και οι
        // «Δαπάνες ως σήμερα» δίπλα στις «Δαπάνες όλο το έτος» διάβαζαν σαν το
        // ίδιο μέγεθος με δύο τιμές. Τώρα κάθε ποσό λέγεται μία φορά· ό,τι ήταν
        // χρήσιμο συμφραζόμενο (μηνιαίο, ως σήμερα) μπήκε ως υπότιτλος.
        // ΣΕ ΚΕΝΟ Ή ΙΔΙΟΧΡΗΣΙΑ ΔΕΝ ΥΠΑΡΧΟΥΝ ΕΣΟΔΑ, ΦΟΡΟΣ, ΟΥΤΕ «ΚΑΘΑΡΟ».
        // Έδειχνε τρία πλακίδια στο μηδέν και ένα «Καθαρό αποτέλεσμα» που ήταν
        // απλώς οι δαπάνες με μείον — δηλαδή το ίδιο νούμερο δύο φορές, με τα
        // άλλα δύο να λένε «δεν ξέρω» ντυμένα σαν μέτρηση. Μένει ό,τι ισχύει.
        const income = isLet(prop);
        const items: KPIItem[] = income ? [
          // ΑΠΟΔΟΣΗ ΑΠΟ ΤΗ ΜΙΣΘΩΣΗ, ΤΑΜΕΙΟ ΑΠΟ ΤΙΣ ΔΟΣΕΙΣ. Το ποσό του πλακιδίου
          // είναι το έσοδο της απόδοσης (`yieldIncome`), το ίδιο με την καρτέλα
          // των αποδόσεων· τα εισπραγμένα γράφονται από κάτω μόνο όταν
          // καταγράφηκαν, όχι η εκτίμηση «μίσθωμα × μήνες».
          incomeRecorded ? {
            // ΣΤΑ 320 Η ΕΤΙΚΕΤΑ ΕΠΙΑΝΕ ΤΡΕΙΣ ΓΡΑΜΜΕΣ (26/10/2026): «ΕΣΟΔΑ /
            // ΦΙΛΟΞΕΝΙΑΣ, / ΕΚΤΙΜΗΣΗ». Οταν είναι εκτίμηση, το πλακίδιο λέει
            // «Φιλοξενία, εκτίμηση»: το ποσό σε ευρώ λέει ήδη ότι είναι έσοδο και
            // ο τίτλος από κάτω το εξηγεί ολόκληρο.
            //
            //
            // ΤΕΣΣΕΡΙΣ ΕΤΙΚΕΤΕΣ ΣΕ ΜΙΑ ΓΡΑΜΜΗ, ΣΕ ΚΑΘΕ ΠΛΑΤΟΣ (02/11/2026). Με
            // «Φιλοξενία, εκτίμηση» και «Φόρος ενοικίου, εκτίμηση» η σειρά είχε
            // ετικέτα πάνω από δεκαεπτά χαρακτήρες, το `Tile` τη σημάδευε
            // `data-long` και ΟΛΗ η σειρά κρατούσε δεύτερη γραμμή: στα 1.280 τα
            // τέσσερα πλακίδια είχαν 30 εικονοστοιχεία κενό ανάμεσα σε ετικέτα
            // και ποσό, τα από κάτω όχι. Χωρίς την κράτηση όμως, στα 390 το
            // «Καθαρό αποτέλεσμα» τύλιγε μόνο του και το ποσό του έπεφτε πιο
            // χαμηλά από το διπλανό. Τώρα οι τέσσερις λένε την αλυσίδα της
            // χρονιάς με τη μικρότερη λέξη που τη λέει — έσοδα, δαπάνες, φόρος,
            // καθαρό — και χωρούν σε μία γραμμή και στα 320. Η πηγή (φιλοξενία,
            // μίσθωση) και η «εκτίμηση» λέγονται στον υπότιτλο.
            label: 'Έσοδα έτους', value:fmtEur(yearIncome), fact: 'income-year',
            // ΣΤΟ ΒΡΑΧΥΧΡΟΝΙΟ ΟΧΙ «ΕΙΣΠΡΑΓΜΕΝΑ» (αξιολόγηση 2, Υ3). Το ποσό ως σήμερα
            // είναι το ΔΗΛΩΤΕΟ των διαμονών, με μέσα την προμήθεια που δεν μπήκε ποτέ
            // στον λογαριασμό· γραφόταν «εισπραγμένα ως σήμερα» και, δύο σειρές πιο
            // κάτω, οι «Εισπράξεις» έδειχναν άλλο ποσό και το ίδιο δηλωτέο ξανά. Εδώ
            // μένει η βάση της εκτίμησης· το δηλωτέο λέγεται μία φορά, στις Εισπράξεις.
            sub: `${incomeIsEstimate ? `${INCOME_LABELS.estimate} · ` : ''}${yi.basis === 'stays' ? YIELD_INCOME_SHORT_LABELS.stays : yi.received != null ? `${fmtEur(yi.received)} ${INCOME_LABELS.received}` : `${fmtEur(rent)} τον μήνα`}`,
            title: fromLease
              ? `Οι μήνες της μίσθωσης μέσα στο ${year} (${INCOME_LABELS.expected}). ${yi.received != null ? `${fmtEur(yi.received)} ${INCOME_LABELS.received}.` : 'Δεν έχει καταγραφεί δόση ακόμη.'} Ίδια βάση με τον φόρο. Η ${navLabel('roi')} μετρά το μίσθωμα × 12.`
              : yi.basis === 'stays'
                ? `Δηλωτέο ακαθάριστο του ${year}: ${fmtEur(inc.receivedToDate)} από διαμονές με άφιξη ως σήμερα και ${fmtEur(fi.booked)} από κρατήσεις που έχουν κλειστεί έως 31/12. ${fi.booked > 0 ? 'Είναι εκτίμηση: μια κράτηση μπορεί να ακυρωθεί.' : ''} Ίδια βάση με το ${navLabel('portfolio')}, την ${navLabel('roi')} και τον φόρο.`.replace(/  +/g, ' ')
                : `Όσα εισπράχθηκαν το ${year} ως σήμερα (${fmtEur(inc.receivedToDate)}), σε ετήσιο ρυθμό: ${INCOME_LABELS.estimate}, όχι είσπραξη. Πληρωμένες δόσεις με ημερομηνία ως σήμερα. Ίδια βάση με το ${navLabel('portfolio')} και την ${navLabel('roi')}.` }
          : { label: 'Έσοδα έτους', value:fmtEur(annualRent),
            sub: rentIsTarget ? `${INCOME_LABELS.estimate} · στόχος ${fmtEur(rent)} τον μήνα, χωρίς ενοικιαστή` : `${fmtEur(rent)} τον μήνα`,
            title: rentIsTarget
              ? `Στόχος ενοικίου ${fmtEur(rent)} × 12. Δεν υπάρχει ενοικιαστής με ενοίκιο, οπότε το ποσό είναι εκτίμηση.`
              : `Μηνιαίο ενοίκιο ${fmtEur(rent)} × 12.` },
          { label:EXPENSE_LABELS.total, value:fmtEur(yExp.total), fact: 'expenses-year',
            sub: expensePartsShort(yExp, fmtEur),
            title:`Οι δαπάνες του ${year} όπως είναι καταχωρημένες: ${expenseParts(yExp, fmtEur)}. Λογαριασμοί και δαπάνες μαζί, κάθε ευρώ μία φορά, χωρίς προβολή. Ίδιο ποσό με τις ${navLabel('finances')}, το ${navLabel('portfolio')}, την ${navLabel('roi')} και τη ${navLabel('accounting')}.${expDeltaPct!=null?` Το ίδιο διάστημα του ${year-1}: ${expDeltaPct>0?'+':expDeltaPct<0?'−':''}${fpRate(Math.abs(expDeltaPct))}.`:''}` },
          // ══ Η ΠΡΟΜΗΘΕΙΑ ΕΧΕΙ ΠΛΑΚΙΔΙΟ (10/12/2026) ══════════════════════════
          // Αφαιρείται στο «Καθαρό έτους» και στην κορυφή· χωρίς δικό της πλακίδιο
          // ο αριθμός της κορυφής δεν έβγαινε από όσα έγραφε η οθόνη. Μπαίνει στην
          // αλυσίδα, ανάμεσα στις δαπάνες και τον φόρο, όχι μέσα στις «Δαπάνες
          // έτους», που είναι ίδιες σε κάθε οθόνη.
          ...(netParts.fees > 0 ? [{
            label: NET_PARTS_LABELS.fees, value: fmtEur(netParts.fees), fact: 'fees-year',
            sub: PLATFORM_FEE_LABELS.short,
            title: `${fmtEur(netParts.fees)} ${PLATFORM_FEE_LABELS.fromStays} το ${year}. ${PLATFORM_FEE_LABELS.note}${stayFees.ownMonths > 0 ? ` ${PLATFORM_FEE_LABELS.ownMonths}` : ''}` }] : []),
          // ══ Η ΕΤΙΚΕΤΑ ΣΕ ΜΙΑ ΓΡΑΜΜΗ ΚΑΙ ΧΩΡΙΣ ΝΑ ΧΑΣΕΙ ΝΟΗΜΑ ══════════════
          // «Μερίδιο φόρου ενοικίου» είναι 22 χαρακτήρες δίπλα σε τρεις
          // ετικέτες των 7 ως 17: έσπαγε σε δεύτερη γραμμή και ΜΟΝΟ αυτή,
          // οπότε η τιμή της ξεκινούσε χαμηλότερα από τις άλλες τρεις. Τέσσερα
          // ποσά στη σειρά που δεν διαβάζονται σε ευθεία.
          //
          // Δεν κόβεται η λέξη που μετράει: το «μερίδιο» έχει νόημα ΜΟΝΟ όταν
          // υπάρχουν πολλά ακίνητα, γιατί τότε ο προοδευτικός φόρος υπολογίζεται
          // στο σύνολο και αυτό εδώ είναι το κομμάτι που αναλογεί. Με ένα
          // ακίνητο δεν μοιράζεται τίποτα: είναι όλος ο φόρος του. Η ετικέτα
          // λέει το καθένα στη θέση του και η πλήρης εξήγηση μένει στο ⓘ.
          strBusiness ? { label: noTax ? STR_BUSINESS_LABELS.tax(year) : STR_BUSINESS_LABELS.longTax, value: noTax ? STR_BUSINESS_LABELS.omitted : fmtEur(estTax), title: STR_BUSINESS_LABELS.note({ longTax: !noTax }) } :
          { label: portfolioTax.count>1 ? NET_PARTS_LABELS.taxShare : 'Φόρος ενοικίου', value:fmtEur(estTax), fact: 'tax-year',
            // «ΠΩΣ ΒΓΑΙΝΕΙ Ο ΦΟΡΟΣ» ΣΤΟ ⓘ ΤΟΥ ΠΛΑΚΙΔΙΟΥ (αξιολόγηση σχεδίασης 3). Ηταν
            // παράγραφος κάτω από τα ποσά· ανήκει στη γραμμή που εξηγεί.
            hint: income && taxNote ? taxNote : undefined,
            // Η ΒΑΣΗ ΜΕ ΟΝΟΜΑ (18/11/2026): η Λογιστική δείχνει τον φόρο των
            // καταχωρημένων ενοικίων· εδώ είναι όλη η χρονιά και το λέει.
            sub: rentTaxBasisLabel(rentTax.income.basis, year) + ownTaxNote(ownTax, fmtEur),
            // Η ΒΑΣΗ ΤΟΥ ΦΟΡΟΥ ΛΕΓΕΤΑΙ ΠΡΩΤΗ: η ίδια με το «Έσοδα έτους» και με τον
            // φόρο των Αποδόσεων και της Βραχυχρόνιας (lib/facts/rentTax).
            title:`Φόρος ${year} στα ${fmtEur(rentTax.income.annual)} του ακινήτου${yi.label ? ` (${yi.label})` : ''}. ` + (portfolioTax.count>1
              ? `${CONSOLIDATION_NOTE} Συνολικός φόρος χαρτοφυλακίου ${fmtEur(Math.round(portfolioTax.totalTax))} σε ενοίκια ${fmtEur(Math.round(portfolioTax.totalAnnualRent))}.`
              // ΤΟ ΚΕΙΜΕΝΟ ΣΥΜΦΩΝΕΙ ΜΕ ΤΟ ΝΟΥΜΕΡΟ. Η κύρωση της τραπεζικής
              // είσπραξης (ν. 5222/2025) ξεκινά την 1.7.2027· ως τότε η έκπτωση
              // δίνεται ανεξάρτητα από τον τρόπο, οπότε ο φόρος κρατά το 95% και
              // το κείμενο δεν μιλά για απώλεια που δεν συμβαίνει ακόμη.
              : (!bankReceiptMatters(year) || rentViaBank)
                ? `Προοδευτική κλίμακα ενοικίων ${year} με την τεκμαρτή έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)}. Έχεις ένα ακίνητο με εισόδημα, οπότε ο φόρος του είναι όλος ο φόρος ενοικίων.`
                : `Προοδευτική κλίμακα ενοικίων ${year} χωρίς την τεκμαρτή έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)}: το ενοίκιο εισπράττεται με μετρητά και από ${grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)} η έκπτωση προϋποθέτει τραπεζική είσπραξη (ν. 5222/2025). Ο φόρος υπολογίζεται στο 100% του ενοικίου.`) },
          // ΧΩΡΙΣ ΧΡΩΜΑΤΙΚΗ ΕΤΥΜΗΓΟΡΙΑ. Το πρόσημο το λέει ήδη το ίδιο το ποσό·
          // το πράσινο/κόκκινο απλώς το ξαναέλεγε και σε μια χρονιά με ΕΝΦΙΑ
          // έβαφε κόκκινο ένα ακίνητο που δουλεύει κανονικά.
          // Η ΠΡΟΜΗΘΕΙΑ ΤΩΝ ΔΙΑΜΟΝΩΝ ΛΕΓΕΤΑΙ ΜΕ ΤΟ ΟΝΟΜΑ ΤΗΣ. Δεν είναι στις «Δαπάνες
          // έτους» (εκείνες είναι ίδιες σε κάθε οθόνη), οπότε το αποτέλεσμα τη
          // γράφει από κάτω ώστε η αφαίρεση να φαίνεται.
          { label: strBusiness ? STR_BUSINESS_LABELS.net : 'Καθαρό έτους', value:fmtEur(net), fact: 'net-year-tile',
            // Η ΠΡΟΜΗΘΕΙΑ ΕΙΝΑΙ ΣΤΟ ΜΗΔΕΝ ΟΤΑΝ ΔΕΝ ΥΠΑΡΧΕΙ: ο έλεγχος του αθροίσματος
            // τη διαβάζει πάντα: «δεν φαίνεται» δεν είναι «μηδέν».
            // Ο ΕΝΦΙΑ του καθαρού, για τον ίδιο έλεγχο (lib/accounting/net.ts).
            facts: { ...(netParts.fees > 0 ? {} : { 'fees-year': fmtEur(0) }), 'enfia-year': fmtEur(netParts.enfia), ...(netParts.municipal > 0 ? { 'municipal-year': fmtEur(netParts.municipal) } : {}) },
            sub: costs.stayFees > 0 ? `μετά από ${fmtEur(costs.stayFees)} ${PLATFORM_FEE_LABELS.short}` : undefined,
            title: strBusiness ? STR_BUSINESS_LABELS.note({ longTax: !noTax }) : costs.stayFees > 0
              ? `Ακαθάριστα έσοδα μείον δαπάνες μείον ${fmtEur(costs.stayFees)} ${PLATFORM_FEE_LABELS.fromStays} μείον τον φόρο γι’ αυτό το ακίνητο${netParts.enfia > 0 ? ` μείον ${fmtEur(netParts.enfia)} ΕΝΦΙΑ` : ''}. ${PLATFORM_FEE_LABELS.note}${stayFees.ownMonths > 0 ? ` ${PLATFORM_FEE_LABELS.ownMonths}` : ''} Δεν περιλαμβάνει δόσεις δανείου.`
              : `Ακαθάριστα έσοδα μείον δαπάνες μείον τον φόρο γι’ αυτό το ακίνητο${netParts.enfia > 0 ? ` μείον ${fmtEur(netParts.enfia)} ΕΝΦΙΑ` : ''}. Δεν περιλαμβάνει δόσεις δανείου.` },
        ] : [
          { label:EXPENSE_LABELS.total, value:fmtEur(yExp.total),
            sub: expensePartsShort(yExp, fmtEur),
            title:`Οι δαπάνες του ${year} όπως είναι καταχωρημένες: ${expenseParts(yExp, fmtEur)}.` },
          // Χωρίς εμπορική ΚΑΙ χωρίς αντικειμενική αξία, το πλακίδιο έγραφε
          // «0,00€»: όχι μέτρηση, αλλά απουσία μέτρησης ντυμένη σαν μέτρηση.
          ...(propValue>0 ? [{ label:'Αξία ακινήτου', value: fmtEur(propValue),
            title: prop.value ? 'Εμπορική αξία, όπως την έχεις καταχωρήσει.' : 'Αντικειμενική αξία από το έντυπο Ε9, επειδή δεν έχει καταχωρηθεί εμπορική.' }] : []),
        ];
        // ΙΔΙΟ ΠΛΑΚΙΔΙΟ, ΟΧΙ ΙΔΙΑ ΒΑΡΥΤΗΤΑ. Τα τέσσερα παραπάνω είναι η αλυσίδα
        // που καταλήγει στο «Καθαρό αποτέλεσμα» — το συμπέρασμα της χρονιάς. Τα
        // από κάτω είναι συμφραζόμενα: υπάρχουν μόνο όταν υπάρχουν και δεν
        // μπαίνουν δίπλα στο συμπέρασμα σαν ισότιμα. Μπήκαν σε δεύτερο πλέγμα
        // αντί να χωθούν στο πρώτο, που τα ξεχείλωνε σε μια δεύτερη μισοάδεια
        // σειρά και ισοπέδωνε την ιεραρχία.
        const extra: KPIItem[] = [];
        // ═══ Η ΑΠΟΔΟΣΗ ΜΠΗΚΕ ΣΤΑ ΣΥΜΦΡΑΖΟΜΕΝΑ, ΟΧΙ ΣΤΟ ΚΕΝΟ ΑΝΑΜΕΣΑ ═════════
        // Ηταν μια γραμμή κειμένου 12 ανάμεσα στα δύο πλέγματα: ούτε πλακίδιο
        // ούτε υπότιτλος, με αρνητικό περιθώριο για να κολλήσει στο πρώτο. Τώρα
        // κάθεται στο πλέγμα, με το ίδιο σχήμα. Οι λέξεις από το lib/facts.
        //
        // ΜΟΝΟ Η ΜΕΙΚΤΗ (αξιολόγηση 2, Υ4). Ο υπότιτλος έγραφε και «καθαρή προ
        // φόρου, χωρίς εκτιμήσεις 2,02%», ενώ η Απόδοση, για το ίδιο ακίνητο, γράφει
        // «Εκτιμώμενη καθαρή απόδοση 1,38%»: δύο «καθαρές» και ένα κελί που λέει
        // «Μεικτή» στον τίτλο και «καθαρή» στην υπογραφή. Το καθαρό της χρονιάς
        // λέγεται ήδη εδώ σε ευρώ («Καθαρό έτους»)· η καθαρή απόδοση ζει σε μία
        // οθόνη, την Απόδοση, με τη βάση της στο όνομα. Η μεικτή δεν έχει εκτίμηση
        // κόστους, άρα είναι ίδια παντού.
        if (income && propValue>0) extra.push({
          label: YIELD_SHORT_LABELS.gross, value: fp(grossYield), fact: 'yield-gross',
          sub: `αξία ${fmtEur(propValue)}`,
          title: `${YIELD_LABELS.gross}: ετήσιο ενοίκιο ως ποσοστό της αξίας του ακινήτου, πριν από τις δαπάνες. Η καθαρή απόδοση είναι στην ${navLabel('roi')}.` });
        if (hasActiveLoan) extra.push({
          // ΧΩΡΙΣ ΣΤΡΟΓΓΥΛΕΥΣΗ ΣΤΟ ΕΥΡΩ. Η ατζέντα της ίδιας οθόνης γράφει τη δόση
          // με τα λεπτά της· εδώ έβγαινε «922,00€» δίπλα σε «922,30€».
          // «Δόση δανείου / μήνα» ήταν 19 χαρακτήρες: η ίδια κράτηση δεύτερης
          // γραμμής με την πρώτη σειρά. Το «τον μήνα» πάει στον υπότιτλο.
          label:'Δόση δανείου', value:fmtEur(monthlyDebt),
          sub: loanNote ? `τον μήνα · ${loanNote.amount != null ? `λείπουν ${fmtEur(loanNote.amount)}` : 'δεν καλύπτεται'}` : `τον μήνα${debtLtv>0 ? ` · ${debtKnownAge ? 'υπόλοιπο' : 'αρχικό δάνειο'} προς αξία ${fp(debtLtv)}` : ''}`,
          title:'Εκτιμώμενη τοκοχρεολυτική δόση. Δεν αφαιρείται από το «Καθαρό έτους» παραπάνω· το κεφάλαιο δεν είναι δαπάνη.' });
        // ── ΕΙΣΠΡΑΞΕΙΣ, ΟΧΙ ΕΣΟΔΑ. ΔΥΟ ΣΩΣΤΑ ΝΟΥΜΕΡΑ ΓΙΑ ΤΗΝ ΙΔΙΑ ΔΙΑΜΟΝΗ ──────
        // Ο επισκέπτης πληρώνει 1.000,00€, η πλατφόρμα κρατά 150,00€ προμήθεια
        // και εισπράττει 50,00€ τέλος ανθεκτικότητας. Στον λογαριασμό μπαίνουν
        // 800,00€· δηλωτέο ακαθάριστο είναι 950,00€. Και τα δύο είναι σωστά,
        // απαντούν σε ΑΛΛΗ ερώτηση — και έλεγαν και τα δύο «έσοδα», σε δύο
        // καρτέλες της ίδιας εφαρμογής, χωρίς να το εξηγεί κανείς.
        //
        // Η ελληνική γλώσσα έχει ήδη τη διάκριση: «εισπράξεις» είναι ό,τι μπήκε
        // στο ταμείο, «έσοδα» είναι η φορολογική έννοια. Η Λογιστική λέει «Μεικτά
        // έσοδα» και εννοεί το δηλωτέο· εδώ είναι το ταμείο, άρα εισπράξεις. Μία
        // λέξη, καμία επιπλέον γραμμή και η αμφισημία φεύγει.
        if (hostStays.length > 0) extra.push({
          // ΣΤΟ ΜΙΣΟ ΠΛΑΤΟΣ, ΤΟ ΣΥΝΤΟΜΟ. «δηλωτέο … · … διανυκτερεύσεις · επόμενη
          // άφιξη …» έσπαγε σε τέσσερις γραμμές στα 390. Το πλακίδιο κρατά ποσό και
          // νύχτες (`hostingPartsShort`)· οι πλήρεις λέξεις και η επόμενη άφιξη
          // μένουν στην εξήγηση, όπως στις «Δαπάνες έτους».
          // Η «φιλοξενία» τη λέει ο υπότιτλος (δηλωτέο, νύχτες): με αυτήν η
          // ετικέτα έπιανε 26 χαρακτήρες και δύο γραμμές σε όλη τη σειρά.
          label:`Εισπράξεις ${year}`, value:fmtEur(hostingYTD),
          sub: hostingPartsShort(hosting, fmtEur),
          title:`${HOSTING_LABELS.payout}: ${fmtEur(hosting.payout)}, από την καρτέλα «${navLabel('clients')}». ${hostingParts({ declarable: hosting.declarable, nights: hostingNights }, nextArrival, fmtEur, fd)}. Το δηλωτέο είναι μεγαλύτερο γιατί περιλαμβάνει την προμήθεια της πλατφόρμας· το βλέπεις στη Λογιστική ως «Μεικτά έσοδα».` });
        // ΟΙ «ΕΚΚΡΕΜΕΙΣ ΔΑΠΑΝΕΣ» ΕΦΥΓΑΝ ΑΠΟ ΕΔΩ. Είναι ακριβώς το «Χρωστάω» του
        // Ταμείου, στην κορυφή της ίδιας οθόνης — το ίδιο ποσό δύο φορές, με
        // διαφορετικό όνομα και σε απόσταση ενός scroll.
        return (
          <>
            {/* ═══ ΜΙΑ ΣΥΝΟΨΗ ΑΝΤΙ ΓΙΑ ΕΠΤΑ ΙΣΑ ΓΚΡΙ ΠΛΑΚΙΔΙΑ (17/11/2026) ══════════
                Δύο πλέγματα με έως επτά ισότιμα πλακίδια δεν έλεγαν ποιο ποσό
                είναι το συμπέρασμα. Τώρα, όπως στο Χαρτοφυλάκιο και στους
                Ενοικιαστές (.tn-sum): το καθαρό της χρονιάς είναι ο κύριος
                αριθμός και τα υπόλοιπα κελιά με εικονίδιο. Χωρίς έσοδα κύριος
                αριθμός είναι οι δαπάνες. Τα ίδια ποσά, οι ίδιες εξηγήσεις
                (`title`) και τα ίδια `data-fact` για τον έλεγχο ίδιου αριθμού. */}
            {(() => {
              // ΤΕΣΣΕΡΑ ΠΛΑΚΙΔΙΑ, ΟΧΙ ΕΠΤΑ (αξιολόγηση «πιο απλό», 29/11/2026). Μένει η
              // αλυσίδα έσοδα, δαπάνες, φόρος και, ως τέταρτο, το καθαρό όταν δεν
              // το λέει ήδη η κεφαλίδα, αλλιώς η δόση του δανείου. Η μεικτή
              // απόδοση ζει στην Απόδοση και οι εισπράξεις στους Επισκέπτες, με
              // τους ίδιους αριθμούς από τις ίδιες συναρτήσεις.
              const headerNet = heroIsNet && !rentMissing && !enfiaMissing;
              const loanTile = extra.find(k => k.label === 'Δόση δανείου');
              const all = (income
                ? (headerNet ? (loanTile ? [loanTile] : []) : [...items, ...(loanTile ? [loanTile] : [])])
                : [...items, ...(loanTile ? [loanTile] : [])])
                // Τέσσερις σειρές· με κάρτα-ήρωα (το καθαρό) πέντε στοιχεία, γιατί ο
                // ήρωας δεν είναι σειρά. Η προμήθεια παίρνει τη θέση της δόσης του
                // δανείου: είναι μέρος του καθαρού, η δόση όχι (ζει στην ατζέντα).
                .slice(0, income && !headerNet ? 5 : 4)
                // ΟΙ ΥΠΟΤΙΤΛΟΙ ΣΤΟ ⓘ: «1.548,00€ πληρωμένες + …» έπιανε δύο σειρές
                // κάτω από κάθε ποσό. Τα ίδια λόγια, ένα πάτημα μακριά.
                .map(k => ({ ...k, hint: [k.sub, k.hint].filter(Boolean).join(' ') || undefined, sub: undefined }));
              // Ό,τι δεν δείχνεται εδώ κρατά το `data-fact` του, κρυφό: ο έλεγχος
              // ίδιου αριθμού (e2e-same-number-dashboard) συγκρίνει την ίδια τιμή.
              const dropped = [...items, ...extra].filter(k => k.fact && !all.some(a => a.label === k.label));
              // ΕΝΑΣ ΜΕΓΑΛΟΣ ΑΡΙΘΜΟΣ ΣΤΗΝ ΟΘΟΝΗ (αξιολόγηση 2, Υ2). Όταν η κεφαλίδα της
              // Επισκόπησης δείχνει ήδη το καθαρό (`heroIsNet`), η κάρτα το έγραφε
              // ξανά με τα ίδια ψηφία και ίδιο βάρος: δύο εστίες. Τώρα η κάρτα δεν
              // έχει ήρωα· το «Καθαρό έτους» μένει μια σειρά, στη θέση του στην
              // αλυσίδα έσοδα, δαπάνες, φόρος, καθαρό, με τον ίδιο τίτλο.
              const hero = headerNet ? null : income ? all.find(k => k.label === 'Καθαρό έτους') ?? all[0] : all[0];
              const rows = all.filter(k => k !== hero);
              const factAttrs = (k: KPIItem) => ({ 'data-fact': k.fact, 'data-fact-value': k.fact ? k.value : undefined });
              const hidden = (k: KPIItem) => k.facts && Object.entries(k.facts).map(([n, v]) => <span key={n} hidden data-fact={n} data-fact-value={v} />);
              // Τίποτα να δείξει πέρα από την κορυφή: μόνο τα κρυφά σημάδια του ελέγχου.
              if (all.length === 0) return <>{dropped.flatMap(k => [<span key={k.fact} hidden data-fact={k.fact} data-fact-value={k.value} />, ...Object.entries(k.facts ?? {}).map(([f, v]) => <span key={f} hidden data-fact={f} data-fact-value={v} />)])}</>;
              return (
                <section className="tn-sum ov-year" aria-label={`Η χρονιά ${year}`} data-flat={hero ? undefined : ''}>
                  {dropped.flatMap(k => [<span key={k.fact} hidden data-fact={k.fact} data-fact-value={k.value} />, ...Object.entries(k.facts ?? {}).map(([f, v]) => <span key={f} hidden data-fact={f} data-fact-value={v} />)])}
                  {hero && (
                  <div className="tn-sum-hero" title={hero.title} {...factAttrs(hero)}>
                    {hidden(hero)}
                    <div className="tn-sum-label">{yearIcon(hero.label, 15)}{hero.label}{hero.hint && <InfoHint label={hero.label}>{hero.hint}</InfoHint>}</div>
                    <div className="tn-sum-big">{hero.value}</div>
                    {hero.sub && <div className="tn-sum-sub">{hero.sub}</div>}
                  </div>
                  )}
                  {rows.length > 0 && (
                    <div className="tn-sum-rows" data-n={rows.length}>
                      {rows.map(k => (
                        <div key={k.label} className="tn-sum-row" title={k.title} {...factAttrs(k)}>
                          {hidden(k)}
                          <span className="tn-sum-ico">{yearIcon(k.label, 15)}</span>
                          <span className="tn-sum-name"><span>{k.label}{k.hint && <InfoHint label={k.label}>{k.hint}</InfoHint>}</span></span>
                          <span className="tn-sum-val">{k.value}</span>
                          {k.sub && <small className="ov-year-note">{k.sub}</small>}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })()}
          </>
        );
      })()}

      {/* ── ΤΙ ΕΦΥΓΕ ΑΠΟ ΑΥΤΗ ΤΗ ΖΩΝΗ ────────────────────────────────────────
          «Είσπραξη και πληρωμές» (PaymentLinks): στατικός κατάλογος τριών
          παρόχων και επτά τραπεζών με εξωτερικούς συνδέσμους. Δεν έπαιρνε
          ΚΑΝΕΝΑ prop — δεν ήξερε καν ποιο ακίνητο βλέπεις — δεν έκανε τίποτα
          που δεν κάνει ο σελιδοδείκτης του περιηγητή και καταλάμβανε μόνιμη
          θέση στην πιο ακριβή οθόνη της εφαρμογής. Ό,τι αξίζει από αυτό ζει
          ήδη μέσα στην πύλη, ως «Σύνδεσμος πληρωμής» του ενοικιαστή.

          Η ΠΥΛΗ ΕΝΟΙΚΙΑΣΤΗ αποδιδόταν χωρίς καμία συνθήκη. Ο ιδιοκτήτης που
          μένει στο σπίτι του, ή το έχει κενό ή προς πώληση, έβλεπε μόνιμα
          κάρτα «Κοινοποίησε σύνδεσμο και δες αιτήματα βλάβης» — την ίδια
          στιγμή που η εφαρμογή του έκρυβε την καρτέλα «Ενοικιαστής» ως μη
          σχετική. Η μηχανή ορατότητας έλεγε ένα και η Επισκόπηση έκανε άλλο.
          Τώρα ακολουθεί τον ίδιο κανόνα με το διπλανό της πάνελ πληρότητας.

          Και η κεφαλίδα ενότητας έφυγε μαζί: με ένα στοιχείο κάθε φορά, ένας
          τίτλος «Διαχείριση και εργαλεία» ονομάτιζε ομάδα που δεν υπάρχει. */}
      {readStatus(prop) === 'rent_long' && <PortalShare propertyId={prop.id} userId={userId} />}
      <OccupancyPanel propertyId={prop.id} userId={userId} profileType={profileType} legalForm={legalForm} />
      {/* Η μηνιαία γνώμη, στη ροή και στο τέλος: δεν σκεπάζει τίποτα (02.10.2026). */}
      <MonthlyFeedbackNudge />

      </OverviewMore>
    </div></FlatCards.Provider>
  );
}

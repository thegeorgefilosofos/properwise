'use client';

import { useState, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as expenses from '@/lib/data/expenses';
import * as billStore from '@/lib/data/bills';
import * as tenantStore from '@/lib/data/tenants';
import * as loanStore from '@/lib/data/loans';
import * as rentStore from '@/lib/data/rent';
import * as stayStore from '@/lib/data/stays';
import { type IncomeRent } from '@/lib/income/propertyIncome';
import { type OtherPropertyIncome } from '@/lib/accounting/taxpayerIncome';
import { taxpayerScope } from '@/lib/facts/taxpayer';
import type { LeaseSpan } from '@/lib/facts/leaseYear';
import { taxIncomeOf, targetMonthlyOf } from '@/lib/facts/taxIncome';
import { monthlyRentShown } from '@/lib/facts/shownRent';
import { propertyRentTax, type PropertyRentTax } from '@/lib/facts/rentTax';
import { STR_BUSINESS_LABELS } from '@/lib/facts/strBusiness';
import { isIndividualTaxpayer } from '@/lib/accounting/taxProfile';
import type { LegalForm } from '@/lib/accounting/dossier';
import type { StayAmountLike } from '@/lib/clients/stayAmounts';
// Οι ρυθμίσεις ανά ενότητα έχουν ένα σπίτι: lib/data/settings.
import * as settings from '@/lib/data/settings';
import { T, fe, fn, fp, ABSENT, ABSENT_SHORT, Skeleton, ExportButton, EmptyState, InfoBanner, PageTitle, ChipToggle, Btn, LinkBtn } from '@/components/Theme';
import { Building2 } from 'lucide-react';
import { comparableGroups, incomeEntry } from '@/lib/property/visibility';
import { isTabPurchasable } from '@/lib/billing/entitlements';
import { propertyTypePlural } from '@/lib/property/types';
import { statusLabel, readStatus, type StatusRow } from '@/lib/property/status';
import { downloadTableXlsx } from './exportCsv';
import { money } from './sheetFormat';
import { consolidateRentTax, CONSOLIDATION_NOTE } from '@/lib/billing/consolidate';
import { resolveValue } from '@/lib/billing/propertyFacts';
import { mergeLedger, ledgerTotal, recurringMonthly, monthlyAverage } from '@/lib/expenses/ledger';
import { loanInstalment } from '@/lib/loans/shape';
import { athensToday } from '@/lib/core/time';
import type { BillsRow } from '@/lib/supabase/tables';
import { useLoad } from '@/app/hooks/useLoad';
import { roundHalfUp } from '@/lib/core/money';
import { useAppEn } from '@/lib/i18n/appEn';

interface Property {
  id: string; name: string; prop_type: string | null; address: string | null;
  sqm: number | null; value: number | null; target_rent: number | null;
  status_detail: string | null;
  // Η αντικειμενική αξία δεν είναι «λιγότερο πραγματική» από την εμπορική: είναι
  // ο μόνος αριθμός που ο ιδιοκτήτης βρίσκει σίγουρα (Ε9). Η Επισκόπηση τη
  // χρησιμοποιεί ως εφεδρική εδώ και καιρό — η Σύγκριση όχι και έδειχνε 0,0%.
  obj_value?: number | null;
  // Χρειάζονται για να κριθεί αν η σύγκριση είναι έντιμη: έτος κατασκευής και
  // περιοχή αλλάζουν το συμπέρασμα όσο και το ίδιο το ακίνητο.
  year_built?: number | null; postal_code?: string | null; rental_mode?: string | null;
  // Για τον φόρο ανά φορολογούμενο και στο ποσοστό του, όπως η Επισκόπηση.
  client_id?: string | null; ownership?: string | null;
}
interface Props { properties: Property[]; userId: string; onNavigate?: (tab: string) => void; profileType?: 'individual' | 'professional'; legalForm?: LegalForm; }

interface Agg {
  /** Δαπάνες του έτους, κάθε ευρώ ΜΙΑ φορά (από τον κοινό πυρήνα). */
  expensesYTD: number;
  /** Ο μέσος μήνας ΟΛΩΝ των δαπανών, ή `null` όταν το ιστορικό δεν φτάνει. */
  expensesMonthly: number | null;
  /** Ο μέσος μήνας σε πάγια, διαιρεμένος με το ΕΥΡΟΣ του ιστορικού (όχι με 12). */
  recurringMonthly: number;
  /** Η μηνιαία δόση των ΕΝΕΡΓΩΝ δανείων του ακινήτου. Μηδέν χωρίς δάνειο. */
  loanMonthly: number;
  monthlyRent: number;
  /** Οι μισθώσεις που τρέχουν, για τον φόρο της χρονιάς (lib/facts/leaseYear.ts). */
  leases?: LeaseSpan[];
  /** Ο ενοικιαστής εισπράττεται μέσω τράπεζας; Χωρίς δήλωση, ναι. */
  viaBank: boolean;
  budgetMonthly: number;
}

// Μηνιαίος στόχος προϋπολογισμού από τις ρυθμίσεις: το ρητό «total», αλλιώς το άθροισμα
// των στόχων ανά κατηγορία (αγνοώντας μεταδεδομένα/διακόπτες).
const BUDGET_META = new Set(['total', 'notifyOverspend', 'rollover', 'participants', 'strPlatformPct', 'strMgmtPct', 'strTaxPct']);
// Η στήλη `bills_settings.data` είναι jsonb: υπάρχει στη βάση, το ΣΧΗΜΑ της όχι
// (γι' αυτό `Json = unknown` στο tables.ts). Άρα δεν αρκεί ο τύπος, χρειάζεται
// φύλακας: ένας πίνακας ή ένα σκέτο string περνούσε ως «ρυθμίσεις» και το
// `Object.entries` του έδινε δείκτες αντί για ονόματα κατηγοριών — δηλαδή
// σιωπηλά λάθος μηνιαίος στόχος, χωρίς κανένα σφάλμα.
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const budgetTotalOf = (data: Record<string, unknown> | null | undefined): number => {
  if (!data) return 0;
  const t = parseFloat(String(data.total ?? ''));
  if (!isNaN(t) && String(data.total).trim() !== '') return t;
  return Object.entries(data)
    .filter(([k, v]) => !k.startsWith('__') && !BUDGET_META.has(k) && !isNaN(parseFloat(String(v))))
    .reduce((s, [, v]) => s + parseFloat(String(v)), 0);
};

// Ο πίνακας STATUS_LABELS έφυγε: ήταν ΤΡΙΤΟ λεξιλόγιο για την κατάσταση
// ακινήτου («Ενοικιάζεται», «Εποχιακό»), δίπλα στο lib/property/status.ts που
// είναι η μία πηγή («Μακροχρόνια μίσθωση», «Βραχυχρόνια μίσθωση») και σε ένα
// ακόμη στο Χαρτοφυλάκιο. Το ίδιο ακίνητο λεγόταν αλλιώς σε κάθε οθόνη και
// διάβαζε ωμό `status_detail` — άρα αγνοούσε το `rental_mode`, που είναι το
// πεδίο που γράφει σήμερα το dropdown κατάστασης.

// Ο τύπος ακινήτου με ανθρώπινα λόγια, για τον τίτλο της ομάδας. Ό,τι δεν
// αναγνωρίζεται εμφανίζεται όπως το έγραψε ο χρήστης.

/**
 * Το πλάτος της στήλης με τα ονόματα των μετρήσεων.
 *
 * ΓΡΑΦΕΤΑΙ ΜΙΑ ΦΟΡΑ: το ίδιο νούμερο χρειάζεται και το ελάχιστο πλάτος του
 * πίνακα και ο υπολογισμός των ίσων στηλών. Δύο αντίγραφα σημαίνει πίνακας που
 * μια μέρα θα ζητά περισσότερο πλάτος απ' όσο μοιράζει.
 *
 * ΚΑΙ ΔΕΝ ΕΙΝΑΙ ΤΟ ΙΔΙΟ ΣΕ ΚΙΝΗΤΟ.
 *
 * ΜΕΤΡΗΜΕΝΟ ΣΕ Galaxy A, 360×800. Η κάρτα έχει 336 εικονοστοιχεία. Με 200 στις
 * ετικέτες και 150 σε κάθε ακίνητο, ο πίνακας ζητά 500 και φαίνονται τα 336:
 * ολόκληρη η στήλη των ετικετών και 136 από το ΠΡΩΤΟ ακίνητο. Το δεύτερο δεν
 * φαίνεται καθόλου, ούτε μια λωρίδα του, οπότε ο χρήστης δεν έχει κανέναν λόγο
 * να υποψιαστεί ότι ο πίνακας συνεχίζεται δεξιά. Μια οθόνη σύγκρισης που
 * δείχνει ένα ακίνητο δεν είναι σύγκριση.
 *
 * ΤΟ ΙΔΙΟ ΤΟ ΚΟΨΙΜΟ ΕΙΝΑΙ Η ΕΝΔΕΙΞΗ. Με 132 στις ετικέτες ο πίνακας ζητά 432
 * και στα 336 χωρούν οι ετικέτες, ΟΛΟΚΛΗΡΟ το πρώτο ακίνητο και 54 από το
 * δεύτερο: μισή στήλη κομμένη στην άκρη, που λέει «υπάρχει και συνέχεια» χωρίς
 * βελάκι, χωρίς σκιά και χωρίς κείμενο. Οι ετικέτες στα 132 τυλίγονται σε δύο
 * σειρές («Τιμή ανά τετραγωνικό»), που είναι ό,τι κάνει κάθε κείμενο σε στενή
 * οθόνη· η στήλη του ακινήτου δεν χάνει ούτε εικονοστοιχείο. Σε ταμπλέτα και σε
 * υπολογιστή δεν αλλάζει τίποτα.
 */
const CMP_LABEL = 'var(--cmp-label)';

/**
 * «α», «α και β», «α, β και γ». ΧΩΡΙΣ ΚΟΜΜΑ ΠΡΙΝ ΤΟ «ΚΑΙ», όπως παντού.
 *
 * Χρειάζεται επειδή η λεζάντα του πίνακα δεν ξέρει εκ των προτέρων πόσες
 * γραμμές θα απαριθμήσει: εξαρτάται από το ποια στοιχεία έχει καταχωρήσει ο
 * ιδιοκτήτης.
 */
const greekList = (parts: readonly string[]): string =>
  parts.length <= 1 ? (parts[0] || '')
  : `${parts.slice(0, -1).join(', ')} και ${parts[parts.length - 1]}`;

export default function TabComparison({ properties, userId, onNavigate, profileType, legalForm = 'individual' }: Props) {
  const individual = isIndividualTaxpayer(profileType ?? 'individual', legalForm);
  const RO = useAppEn('returns');
  const SB = RO ? RO.strBusiness : STR_BUSINESS_LABELS;
  const SH = useAppEn('shell');
  const supabase = createClient();
  // Ο ΔΕΙΚΤΗΣ ΦΟΡΤΩΣΗΣ ΒΓΑΙΝΕΙ ΑΠΟ ΤΟ ΠΟΙΩΝ ΑΚΙΝΗΤΩΝ ΕΙΝΑΙ ΤΑ ΣΥΓΚΕΝΤΡΩΤΙΚΑ.
  // Ηταν `setLoading(true)` στην πρώτη γραμμή της φόρτωσης, δηλαδή σύγχρονη
  // γραφή μέσα σε effect. Και έκρυβε δεύτερο πρόβλημα: με αλλαγή ομάδας
  // ακινήτων, ο πίνακας σύγκρισης έδειχνε για ένα καρέ τα ποσά της
  // ΠΡΟΗΓΟΥΜΕΝΗΣ ομάδας κάτω από τα νέα ονόματα.
  const [agg, setAgg] = useState<Record<string, Agg>>({});
  // Τα έσοδα του έτους ανά ακίνητο και οι καρτέλες «Ιδιοκτήτης», για τον φόρο.
  const [taxIn, setTaxIn] = useState<{ income: Map<string, OtherPropertyIncome>; owners: Set<string> }>({ income: new Map(), owners: new Set() });
  const aggKey = properties.map(p => p.id).join(',');
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  // Χωρίς ακίνητα δεν φορτώνει τίποτα: η απάντηση είναι ήδη εδώ, είναι το κενό.
  const loading = properties.length > 0 && loadedFor !== aggKey;
  // Ποια ομάδα κοιτάζει ο χρήστης. `null` σημαίνει «η μεγαλύτερη», που είναι και
  // η πιο χρήσιμη προεπιλογή: εκεί έχει τα περισσότερα να συγκρίνει.
  const [groupKey, setGroupKey] = useState<string | null>(null);

  // ΜΟΝΟ ΟΜΟΕΙΔΗ ΣΥΓΚΡΙΝΟΝΤΑΙ. Ένα διαμέρισμα κι ένα κατάστημα δεν έχουν κοινή
  // αγορά: η «καλύτερη απόδοση» ανάμεσά τους είναι αριθμός χωρίς νόημα. Η
  // ομαδοποίηση και η κρίση του πόσο διαφέρουν ζουν στο lib/property/visibility.ts,
  // ώστε το μενού και αυτή η οθόνη να λένε πάντα το ίδιο πράγμα.
  const groups = useMemo(() => comparableGroups(properties), [properties]);
  const group = groups.find(g => g.key === groupKey) ?? groups[0] ?? null;
  const inGroup = group ? properties.filter(p => group.ids.includes(p.id)) : [];
  // Ο πληθυντικός επιστρέφει το κλειδί όπως ήρθε όταν δεν το γνωρίζει, οπότε
  // δεύτερο δίχτυ δεν χρειάζεται.
  const typeLabel = (key: string) => propertyTypePlural(key);

  // ΤΟ «ΦΟΡΤΩΝΕΙ» ΑΝΗΚΕΙ ΣΤΗ ΦΟΡΤΩΣΗ, ΟΧΙ ΣΤΟ EFFECT. Ηταν
  // `useEffect(() => { setLoading(true); load(); })`: μια σύγχρονη γραφή
  // κατάστασης μέσα σε effect, δηλαδή δεύτερη απόδοση σε κάθε αλλαγή ακινήτων.
  // Μέσα στη `load` λέει το ίδιο πράγμα μία φορά, στο σημείο που ξέρει πότε
  // αρχίζει και πότε τελειώνει.
  const load = useCallback(async () => {
    const ids = properties.map(p => p.id);
    if (!ids.length) return;
    // Το έτος της Αθήνας, όπως κάθε άλλη οθόνη: το `getFullYear` του περιηγητή
    // άλλαζε χρονιά σε άλλη ώρα από την Επισκόπηση την παραμονή της Πρωτοχρονιάς.
    const today = athensToday();
    const year = Number(today.slice(0, 4));
    // Τα πεδία είναι αυτά που ζητά ο κοινός πυρήνας (lib/expenses/ledger.ts): ο
    // λογαριασμός δίνει πρόγραμμα και προθεσμία, η δαπάνη το γεγονός και το ποσό.
    const [exp, bil, currentTenants, bud, loans, yrRents, allStays, ownerRes, rcRes] = await Promise.all([
      expenses.ledgerOfProperties(supabase, ids, userId, `${year}-01-01`),
      billStore.ofProperties(supabase, ids, billStore.PORTFOLIO_COLUMNS, userId),
      // ΠΟΙΟΣ ΕΝΟΙΚΟΣ ΜΕΤΡΑ, ΟΤΑΝ ΕΙΝΑΙ ΠΕΡΙΣΣΟΤΕΡΟΙ ΑΠΟ ΕΝΑΣ.
      // Ένα ακίνητο έχει συνήθως ιστορικό ενοίκων: παλιός, νέος, ενδιάμεσος.
      // Χωρίς ταξινόμηση η PostgREST δεν εγγυάται σειρά, οπότε η οθόνη έπαιρνε
      // ΟΠΟΙΑΔΗΠΟΤΕ γραμμή έτυχε να έρθει τελευταία — δηλαδή μπορούσε να δείξει
      // το ενοίκιο ενοίκου που έφυγε πέρσι και να το περάσει και στη φορολογική
      // ενοποίηση. Τώρα ο ορισμός του «τρέχων» έρχεται από το στρώμα, ίδιος με
      // κάθε άλλη οθόνη: όποιος δεν έχει φύγει, νεότερη μίσθωση πρώτη.
      tenantStore.currentByProperty<{ property_id: string; monthly_rent: number | null; e_payment: boolean | null }>(supabase, userId, 'monthly_rent,e_payment'),
      settings.acrossProperties(supabase, ids, 'budgets', userId),
      // ══════════════════════════════════════════════════════════════════════
      // Η ΔΟΣΗ ΔΑΝΕΙΟΥ, ΠΟΥ ΕΛΕΙΠΕ ΑΠΟ ΤΗ ΣΤΗΛΗ ΜΕ ΤΟ ΣΤΕΦΑΝΙ
      //
      // Η εξήγηση της γραμμής «Καθαρό ανά μήνα» έγραφε ρητά «δεν περιλαμβάνει
      // δόσεις δανείου» — και η γραμμή φορούσε το έντονο του «καλύτερου». Η
      // ειλικρίνεια της υποσημείωσης δεν διορθώνει τη σειρά της κατάταξης: δύο
      // ακίνητα με ίδιο ενοίκιο και ίδιες δαπάνες, το ένα με δάνειο 700€/μήνα
      // και το άλλο ξεπληρωμένο, έβγαιναν ισόπαλα.
      //
      // Ενα ερώτημα για ΟΛΑ τα δάνεια του χρήστη, όχι ένα ανά ακίνητο: το
      // στρώμα το δίνει έτοιμο, με τη μετάφραση ποσού και επιτοκίου μέσα.
      loanStore.ofUser(supabase, userId),
      // ΤΑ ΕΣΟΔΑ ΠΟΥ ΚΑΤΑΓΡΑΦΗΚΑΝ, ΜΕ ΤΟΝ ΟΡΙΣΜΟ ΤΗΣ ΕΠΙΣΚΟΠΗΣΗΣ. Η οθόνη έβγαζε
      // απόδοση και φόρο από το «ενοίκιο ενοικιαστή ή στόχος × 12», οπότε το
      // βραχυχρόνιο με διαμονές και χωρίς στόχο έγραφε «—» εκεί που η Επισκόπηση
      // έγραφε απόδοση και ο φόρος του έμενε έξω από την ενοποίηση.
      rentStore.ofUser<IncomeRent & { property_id: string }>(supabase, userId, `property_id,${rentStore.INCOME_COLUMNS}`, { year }),
      stayStore.ofUser<StayAmountLike & { property_id: string }>(supabase, userId, stayStore.PORTFOLIO_COLUMNS),
      supabase.from('clients').select('id').eq('user_id', userId).eq('type', 'owner'),
      // Ο ΣΤΟΧΟΣ ΤΗΣ ΕΚΤΙΜΗΣΗΣ, ΙΔΙΟΣ ΜΕ ΤΗΝ ΕΠΙΣΚΟΠΗΣΗ (`targetMonthlyOf`): χωρίς
      // αυτόν, ακίνητο χωρίς ενοικιαστή έμενε έξω από την ενοποίηση εδώ και μέσα εκεί.
      supabase.from('rent_config').select('property_id,actual_rent,target_rent').eq('user_id', userId),
    ]);

    // ΚΑΘΕ ΕΥΡΩ ΜΙΑ ΦΟΡΑ, ΑΝΑ ΑΚΙΝΗΤΟ.
    //
    // Πριν, η οθόνη άθροιζε χωριστά «όλες τις δαπάνες» και «όλους τους πάγιους
    // λογαριασμούς» — και αφαιρούσε ΚΑΙ ΤΑ ΔΥΟ από το ενοίκιο. Ο πληρωμένος
    // πάγιος όμως υπάρχει και στις δύο λίστες: ο λογαριασμός είναι το πρόγραμμα,
    // η δαπάνη το γεγονός, συνδεδεμένα με bill_id. Μετρημένο σε ακίνητο με ΔΕΗ
    // 100€/μήνα και ενοίκιο 700€: η οθόνη έλεγε −625€/μήνα αντί για +575€.
    // Λάθος 14.400€ τον χρόνο, ακριβώς στη στήλη που κρίνει ποιο ακίνητο αξίζει.
    const byProp = <R extends { property_id?: string | null }>(rows: R[] | null) => {
      const g: Record<string, R[]> = {};
      ids.forEach(id => { g[id] = []; });
      (rows || []).forEach(r => { const k = r.property_id || ''; if (g[k]) g[k].push(r); });
      return g;
    };
    // ΤΑ ΣΧΗΜΑΤΑ ΕΙΝΑΙ ΑΚΡΙΒΩΣ ΟΙ ΣΤΗΛΕΣ ΤΩΝ SELECT ΠΑΡΑΠΑΝΩ.
    // Ήταν `as never[]`, που δεν είναι τύπος αλλά σβήσιμο τύπου: το `never[]`
    // πηγαίνει παντού, οπότε ο πυρήνας του ημερολογίου δεχόταν ό,τι κι αν του
    // έδινε το ερώτημα. Ένα λάθος όνομα στήλης στο `select(...)` περνούσε ως
    // `undefined` και έβγαινε ως μηδέν δαπάνες — δηλαδή «φθηνό» ακίνητο.
    // Κομμένα με `Pick` από το παραγόμενο σχήμα: το όνομα κάθε στήλης ελέγχεται
    // μία φορά, στη μεταγλώττιση.
    const expRows: expenses.LedgerRowWithProperty[] = exp || [];
    const bilRows = bil as Pick<BillsRow, 'id' | 'name' | 'amount' | 'paid' | 'paid_at' | 'due_date' | 'created_at' | 'category' | 'recurring' | 'property_id'>[];

    const expByProp = byProp(expRows);
    const bilByProp = byProp(bilRows);

    const m: Record<string, Agg> = {};
    ids.forEach(id => {
      const { entries } = mergeLedger(bilByProp[id], expByProp[id]);
      const ofYear = entries.filter(e => e.date >= `${year}-01-01` && e.date <= `${year}-12-31`);
      m[id] = {
        expensesYTD: ledgerTotal(ofYear),
        loanMonthly: 0,
        // Ο ΙΔΙΟΣ ΠΑΡΟΝΟΜΑΣΤΗΣ ΜΕ ΤΑ ΠΑΓΙΑ, ΓΙΑ ΤΟΝ ΙΔΙΟ ΛΟΓΟ (βλ. από κάτω).
        expensesMonthly: monthlyAverage(ofYear).perMonth,
        // ΜΕΤΡΗΜΕΝΟ, ΟΧΙ ΔΗΛΩΜΕΝΟ: ο μέσος μήνας σε πάγια, από ό,τι ΟΝΤΩΣ έτρεξε.
        // Η διαίρεση γίνεται με το ΕΥΡΟΣ του ιστορικού, όχι με σταθερό 12: όποιος
        // ξεκίνησε τον Οκτώβριο θα έβλεπε τα πάγιά του τέσσερις φορές μικρότερα.
        // Χωρίς αρκετό ιστορικό δεν δίνεται μέσος όρος — μηδέν αντί για εικασία.
        recurringMonthly: recurringMonthly(ofYear).perMonth ?? 0,
        monthlyRent: 0,
        viaBank: true,
        budgetMonthly: 0,
      };
    });
    // Ένας τρέχων μισθωτής ανά ακίνητο, διαλεγμένος από το στρώμα. Εδώ ζούσε
    // χειρόγραφη επιλογή «ο πρώτος της λίστας» με σύνολο `rentSeen` — ο τέταρτος
    // ορισμός του «τρέχων», ο σιωπηλός.
    for (const [id, t] of currentTenants) {
      if (m[id]) { m[id].monthlyRent = Number(t.monthly_rent) || 0; m[id].leases = t.leases; m[id].viaBank = t.e_payment !== false; }
    }
    // ΤΑ ΕΣΟΔΑ ΤΟΥ ΦΟΡΟΥ ΚΑΙ ΤΗΣ ΑΠΟΔΟΣΗΣ, ΜΕ ΤΗ ΒΑΣΗ ΤΗΣ ΕΠΙΣΚΟΠΗΣΗΣ (19/10/2026).
    // Εδώ μετρούσαν οι δόσεις σε ετήσιο ρυθμό (`propertyIncome`), εκεί το
    // μίσθωμα × 12: ίδιο ακίνητο, 1.515,20€ φόρος εδώ, 1.811,71€ εκεί. Η βάση
    // είναι πλέον η `annualIncomeForTax` (lib/facts/taxIncome.ts) και για τα δύο.
    const rcById = new Map(((rcRes.data || []) as { property_id: string | null; actual_rent: number | null; target_rent: number | null }[])
      .filter(r => !!r.property_id).map(r => [r.property_id as string, r]));
    const income = new Map<string, OtherPropertyIncome>();
    for (const p of properties) {
      income.set(p.id, {
        rents: yrRents.filter(r => r.property_id === p.id),
        stays: allStays.filter(st => st.property_id === p.id),
        leaseMonthly: m[p.id].monthlyRent || null, leases: m[p.id].leases,
        targetMonthly: targetMonthlyOf(rcById.get(p.id), p.target_rent),
        viaBank: m[p.id].viaBank,
      });
    }
    setTaxIn({ income, owners: new Set(((ownerRes.data || []) as { id: string }[]).map(r => r.id)) });
    // Το `data` είναι jsonb: έρχεται απ' έξω, χωρίς σχήμα. Φύλακας πριν τη χρήση.
    for (const [id, d] of Object.entries(bud)) {
      if (m[id]) m[id].budgetMonthly = budgetTotalOf(isRecord(d) ? d : null);
    }
    // Το φίλτρο των ενεργών ζει στο `loanInstalment`: ξεπληρωμένο δάνειο δίνει
    // μηδέν, ώστε να μη χρεωθεί το ακίνητο για κάτι που τελείωσε.
    for (const l of loans) {
      const pid = String(l.property_id || '');
      if (m[pid]) m[pid].loanMonthly += loanInstalment(l);
    }
    setAgg(m);
    setLoadedFor(aggKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [properties, userId, aggKey]);

  useLoad(load);

  // ── ΦΟΡΟΣ ΣΕ ΕΠΙΠΕΔΟ ΦΟΡΟΛΟΓΟΥΜΕΝΟΥ ─────────────────────────────────────────
  // Η κλίμακα είναι προοδευτική στο ΣΥΝΟΛΟ των ενοικίων (Ε1). Άρα η ενοποίηση
  // γίνεται πάνω σε ΟΛΑ τα ακίνητα του χρήστη, όχι μόνο σε αυτά της ομάδας που
  // κοιτάζει — αλλιώς ο φόρος θα άλλαζε κάθε φορά που πατά άλλη καρτέλα ομάδας.
  //
  // Το μηνιαίο κάθε ακινήτου είναι το μίσθωμα της μίσθωσης, όπως στην απόδοση της
  // Επισκόπησης· ο φόρος της διπλανής γραμμής μετρά τους μήνες της χρονιάς.
  const taxYear = Number(athensToday().slice(0, 4));
  const rentOf = useCallback((p: Property) => {
    const row = taxIn.income.get(p.id);
    return monthlyRentShown(taxIncomeOf(readStatus(p), row, taxYear, athensToday()), row?.leaseMonthly);
  }, [taxIn, taxYear]);
  // ΑΝΑ ΦΟΡΟΛΟΓΟΥΜΕΝΟ, ΣΤΟ ΠΟΣΟΣΤΟ ΤΟΥ. Ο επαγγελματίας με δύο ιδιοκτήτες
  // έβλεπε έναν φορολογούμενο με τα ενοίκια και των δύο· ο συνιδιοκτήτης του
  // 50% φορολογούνταν στο 100%. Ίδιος υπολογισμός με την Επισκόπηση.
  const taxOf = useMemo(() => {
    const out = new Map<string, PropertyRentTax>();
    for (const p of properties) {
      out.set(p.id, propertyRentTax({
        props: properties, propertyId: p.id, ownerClientIds: taxpayerScope(profileType, taxIn.owners),
        income: taxIn.income, year: taxYear, today: athensToday(), individual,
      }));
    }
    return out;
  }, [properties, taxIn, taxYear, profileType, individual]);
  // Το σύνολο του λογαριασμού, για τη σημείωση της εξαγωγής. Με ιδιοκτήτες
  // πελάτες δεν υπάρχει ένα σύνολο: η σημείωση το λέει χωρίς ποσό.
  const oneTaxpayer = taxpayerScope(profileType, taxIn.owners) === null;
  // Με έναν φορολογούμενο η ενοποίηση είναι ήδη μέσα στον φόρο κάθε ακινήτου:
  // δεύτερος υπολογισμός εδώ θα ξανάβαζε στην κλίμακα τα βραχυχρόνια του άρθρου 39Α.
  const portfolioTax = taxOf.get(properties[0]?.id)?.consolidated ?? consolidateRentTax([]);

  if (!group) {
    // Δύο διαφορετικές ελλείψεις, δύο διαφορετικές απαντήσεις: άλλο «δεν έχεις
    // δεύτερο ακίνητο» και άλλο «τα δύο σου ακίνητα δεν συγκρίνονται μεταξύ τους».
    const single = properties.length < 2;
    return (
      <div style={{ fontFamily: T.font.sans }}>
        {/* Ο υπότιτλος υπάρχει όταν η οθόνη έχει περιεχόμενο («3 διαμερίσματα,
            δίπλα-δίπλα») και έλειπε όταν δεν έχει — δηλαδή ακριβώς όταν ο χρήστης
            χρειάζεται να μάθει τι κάνει αυτή η οθόνη. Και η κενή κατάσταση ήταν
            τυλιγμένη σε κάρτα: ένα περίγραμμα γύρω από την απουσία της δίνει σώμα
            που δεν έχει και οι σαράντα τρεις από τις σαράντα πέντε άλλες της
            εφαρμογής δεν το κάνουν. */}
        <PageTitle title={RO ? RO.propertyComparison : 'Σύγκριση ακινήτων'} />
        <EmptyState icon={<Building2 size={20} />}
            title={single ? (RO ? RO.atLeastTwoProperties : 'Χρειάζονται τουλάχιστον δύο ακίνητα') : (RO ? RO.noPairOfProperties : 'Κανένα ζευγάρι ακινήτων ίδιου τύπου')}
            hint={single
              ? (RO ? RO.addASecondProperty : 'Πρόσθεσε ένα δεύτερο ακίνητο για να τα δεις δίπλα-δίπλα.')
              : (RO ? RO.onlyPropertiesOfThe : 'Συγκρίνονται μόνο ακίνητα ίδιου τύπου: ένα διαμέρισμα κι ένα κατάστημα δεν έχουν κοινή αγορά. Συμπλήρωσε τον τύπο σε κάθε ακίνητο ή πρόσθεσε ένα δεύτερο ίδιου τύπου.')} />
        </div>
    );
  }

  // Μετρικές ανά ακίνητο (μόνο της ομάδας που κοιτάζει ο χρήστης)
  const rowsData = inGroup.map(p => {
    const a = agg[p.id] || { expensesYTD: 0, expensesMonthly: null, recurringMonthly: 0, loanMonthly: 0, monthlyRent: 0, viaBank: true, budgetMonthly: 0 };
    // ΙΔΙΑ ΠΗΓΗ ΑΛΗΘΕΙΑΣ ΜΕ ΤΗΝ ΕΠΙΣΚΟΨΗ. Πριν ήταν `p.value || 0`: ο
    // ιδιοκτήτης που είχε συμπληρώσει μόνο αντικειμενική αξία (η συνηθέστερη
    // περίπτωση — τη βρίσκει στο Ε9) έβλεπε «4,2%» στην Επισκόπηση και «0,0%» εδώ.
    const value = resolveValue(p.value, p.obj_value).value;
    const sqm = p.sqm || 0;
    const rent = rentOf(p);
    const perSqm = sqm > 0 && value > 0 ? value / sqm : null;
    const grossYield = value > 0 && rent > 0 ? (rent * 12 / value) * 100 : null;
    // ΜΟΝΟ ΜΙΑ ΑΦΑΙΡΕΣΗ. Οι πάγιοι λογαριασμοί είναι ΗΔΗ μέσα στις δαπάνες του
    // έτους — ο πυρήνας τους μέτρησε μία φορά. Η παλιά γραμμή αφαιρούσε και τα
    // δύο και το ακίνητο έδειχνε διπλάσιο κόστος απ' όσο έχει.
    //
    // ── ΔΥΟ ΛΑΘΗ ΠΟΥ ΣΤΕΦΑΝΩΝΑΝ ΤΟ ΛΑΘΟΣ ΑΚΙΝΗΤΟ ──────────────────────────
    // Πρώτο: ο παρονομαστής ήταν σταθερό δώδεκα πάνω σε δαπάνες ΤΡΕΧΟΝΤΟΣ
    // έτους. Τον Μάρτιο, τρεις μήνες δαπανών μοιράζονταν σε δώδεκα και το
    // ακίνητο έδειχνε τέσσερις φορές φθηνότερο· τον Δεκέμβριο, σωστό. Δηλαδή
    // η ίδια περιουσία άλλαζε κατάταξη ανάλογα με τον μήνα που την κοίταζες.
    // Το ledger.ts γράφει ρητά, δύο συναρτήσεις πιο πάνω, γιατί ο παρονομαστής
    // είναι το εύρος του ιστορικού· η οθόνη το αγνοούσε.
    //
    // Δεύτερο: ο φόρος. Η ΙΔΙΑ οθόνη τον υπολογίζει ενοποιημένα και τον
    // δείχνει στη διπλανή γραμμή, αλλά το «Καθαρό» τον προσπερνούσε — και το
    // «Καθαρό» είναι η στήλη με το στεφάνι. Δύο ακίνητα με ίδιο ενοίκιο και
    // ίδιες δαπάνες φορολογούνται διαφορετικά όταν το ένα είναι βραχυχρόνιο.
    //
    // Χωρίς αρκετό ιστορικό δεν βγαίνει μέσος μήνας, άρα δεν βγαίνει «Καθαρό»:
    // η γραμμή σωπαίνει αντί να επαινέσει ακίνητο για δαπάνες που δεν μετρήθηκαν.
    // Επιχειρηματική βραχυχρόνια: ο φόρος δεν υπολογίζεται και το καθαρό είναι πριν από αυτόν.
    const rt = taxOf.get(p.id);
    const strBusiness = !!rt?.strBusiness;
    const taxShare = strBusiness && !(rt!.tax > 0) ? null : rt?.tax ?? 0;
    const netMonthly = rent > 0 && a.expensesMonthly != null
      ? rent - a.expensesMonthly - (taxShare ?? 0) / 12 - a.loanMonthly
      : null;
    return {
      p, sqm, expensesYTD: a.expensesYTD, expensesMonthly: a.expensesMonthly,
      recurringMonthly: a.recurringMonthly, budgetMonthly: a.budgetMonthly,
      loanMonthly: a.loanMonthly,
      value: value > 0 ? value : null,
      rent: rent > 0 ? rent : null,
      perSqm, grossYield, netMonthly, taxShare, strBusiness,
    };
  });

  const anyBusiness = rowsData.some(r => r.strBusiness);
  const mixedTax = anyBusiness && rowsData.some(r => !r.strBusiness);

  // ── ΤΟ ΚΕΝΟ ΔΕΝ ΕΙΝΑΙ ΜΗΔΕΝ ─────────────────────────────────────────────────
  // Ο πίνακας γέμιζε «0,00€» και «0,0%» για κάθε ακίνητο χωρίς καταχωρημένη αξία
  // ή ενοίκιο — δηλαδή έλεγε ότι το ακίνητο αξίζει μηδέν και αποδίδει μηδέν, ενώ
  // απλώς δεν του το έχει πει κανείς. Πλέον όποια μετρική στηρίζεται σε στοιχείο
  // που λείπει επιστρέφει `null` και γράφεται παύλα.
  //
  // Η ΔΙΑΚΡΙΣΗ ΕΙΝΑΙ ΟΥΣΙΑΣΤΙΚΗ, ΟΧΙ ΚΟΣΜΗΤΙΚΗ: στις δαπάνες το μηδέν είναι
  // ΑΠΑΝΤΗΣΗ («δεν έχεις καταχωρήσει καμία»), οπότε εκεί γράφεται «0€».
  // ΤΟ «ΚΑΛΥΤΕΡΟ» ΜΟΝΟ ΕΚΕΙ ΠΟΥ ΣΗΜΑΙΝΕΙ ΚΑΤΙ.
  //
  // Οι τρεις γραμμές κόστους είχαν κι αυτές «καλύτερη τιμή» — τη ΧΑΜΗΛΟΤΕΡΗ. Σε
  // κάθε χαρτοφυλάκιο με ένα κενό ακίνητο, το κενό κέρδιζε και τις τρεις: μηδέν
  // πάγια, μηδέν φόρο, ελάχιστες δαπάνες. Η οθόνη στεφάνωνε ως «καλύτερο» το
  // ακίνητο που ΔΕΝ αποδίδει τίποτα, τρεις φορές στην ίδια στήλη.
  //
  // Το κόστος είναι συμφραζόμενο, όχι αγώνας: χαμηλές δαπάνες μπορεί να σημαίνουν
  // καλή διαχείριση ή αχρησιμοποίητο ακίνητο και ο πίνακας δεν ξέρει ποιο. Ο
  // δείκτης μένει στα τρία μεγέθη όπου το «περισσότερο» είναι αδιαμφισβήτητα
  // καλύτερο για τον ιδιοκτήτη — και πέφτει από έξι σημάδια σε τρία.
  type Dir = 'high' | 'low' | 'none';
  // Η ΕΠΕΞΗΓΗΣΗ ΖΕΙ ΜΕΣΑ ΣΤΗ ΜΕΤΡΙΚΗ. Πριν υπήρχε χωριστός πίνακας `METRIC_TIPS`
  // με ΚΛΕΙΔΙ ΤΗΝ ΕΛΛΗΝΙΚΗ ΕΤΙΚΕΤΑ: αλλάζοντας «Δαπάνες Έτους» σε «Δαπάνες
  // έτους» —πεζό έψιλον— το tooltip εξαφανιζόταν αθόρυβα, χωρίς κανένα σφάλμα.
  // ═══ ΕΙΚΟΣΙ ΔΥΟ ΤΕΤΡΑΓΩΝΙΚΑ ΔΙΠΛΑ ΣΕ ΕΞΗΝΤΑ ΠΕΝΤΕ ════════════════════════
  // Ο πίνακας σύγκρινε ΑΠΟΛΥΤΑ ΕΥΡΩ: «Δαπάνες 751,00€ έναντι 324,10€». Με
  // τριπλάσιο εμβαδόν, το μεγάλο ακίνητο κερδίζει πάντα στα έσοδα και χάνει
  // πάντα στα έξοδα — και η οθόνη το παραδεχόταν με προειδοποίηση από πάνω και
  // μετά το έκανε έτσι κι αλλιώς. Προειδοποίηση που δεν αλλάζει τη μέτρηση δεν
  // είναι ειλικρίνεια, είναι άλλοθι.
  //
  // Η δίκαιη βάση είναι το τετραγωνικό και ο δείκτης που δεν εξαρτάται καθόλου
  // από μέγεθος είναι το ΚΟΣΤΟΣ ΑΝΑ ΕΥΡΩ ΕΣΟΔΟΥ: πόσα ξοδεύεις για να μπει ένα
  // ευρώ. Αυτό είναι συμπέρασμα· το «751 έναντι 324» δεν είναι.
  const perSqmOf = (v: number | null, sqm: number): number | null =>
    v == null || !(sqm > 0) ? null : roundHalfUp((v / sqm), 2);

  const allMetrics: { label: string; tip?: string; get: (r: typeof rowsData[number]) => number | null; fmt: (n: number) => string; dir: Dir;
    /**
     * Δεν εξαρτάται από το εμβαδόν, άρα συγκρίνει δίκαια ακίνητα διαφορετικού
     * μεγέθους. ΓΡΑΦΕΤΑΙ ΣΤΗ ΓΡΑΜΜΗ, ΟΧΙ ΣΤΗ ΘΕΣΗ ΤΗΣ: η λεζάντα από κάτω έλεγε
     * «οι τρεις τελευταίες γραμμές», αλλά ο πίνακας κόβει όποια γραμμή δεν έχει
     * στοιχείο σε κανένα ακίνητο. Μετρημένο στον πάγκο: με ακίνητα χωρίς
     * ενοίκιο, οι τρεις τελευταίες ήταν «Πάγια ανά μήνα», «Μερίδιο φόρου» και
     * «Δαπάνες ανά τετραγωνικό» — μία στις τρεις. Η λεζάντα έλεγε ψέματα για
     * τις άλλες δύο, σε οθόνη που ο ίδιος ο τίτλος της προειδοποιεί για
     * λανθασμένα συμπεράσματα.
     */
    perSize?: true;
    /** Τι γράφει ένα κενό κελί, όταν το κενό έχει λόγο. */
    empty?: (r: typeof rowsData[number]) => string | null;
    /** Στα επιχειρηματικά βραχυχρόνια το ποσό είναι πριν από τον φόρο. */
    preTax?: true }[] = [
    { label: (RO ? RO.monthlyRent2 : 'Μηνιαίο ενοίκιο'), get: r => r.rent, fmt: n => fe(n), dir: 'high',
      tip: (RO ? RO.fromTheLeaseIf : 'Από το μισθωτήριο· αν δεν υπάρχει, ο στόχος ενοικίου του ακινήτου.') },
    { label: (RO ? RO.grossYield2 : 'Μεικτή απόδοση'), get: r => r.grossYield, fmt: n => fp(n), dir: 'high',
      tip: (RO ? RO.annualRentPropertyValue : 'Ετήσιο ενοίκιο ÷ αξία ακινήτου. Χρησιμοποιείται η εμπορική αξία· αν λείπει, η αντικειμενική (Ε9)· ίδιος κανόνας με την Επισκόπηση.') },
    { label: (RO ? RO.expensesThisYear : 'Δαπάνες έτους'), get: r => r.expensesYTD, fmt: n => fe(n), dir: 'none',
      tip: (RO ? RO.everyEuroOnceThe : 'Κάθε ευρώ μία φορά: ο πληρωμένος λογαριασμός και η δαπάνη του είναι το ίδιο γεγονός. Ίδιος υπολογισμός με τις Δαπάνες και τον Προϋπολογισμό.') },
    { label: (RO ? RO.fixedCostsPerMonth : 'Πάγια ανά μήνα'), get: r => r.recurringMonthly, fmt: n => fe(n), dir: 'none',
      tip: (RO ? RO.theAverageMonthOf : 'Ο μέσος μήνας σε επαναλαμβανόμενες δαπάνες, από ό,τι όντως καταχωρήθηκε φέτος. Είναι υποσύνολο των δαπανών του έτους, γι\u2019 αυτό δεν αφαιρείται ξεχωριστά.') },
    // Η ΔΟΣΗ ΦΑΙΝΕΤΑΙ ΞΕΧΩΡΙΣΤΑ, ΓΙΑΤΙ ΔΕΝ ΕΙΝΑΙ ΔΑΠΑΝΗ ΤΟΥ ΑΚΙΝΗΤΟΥ.
    // Το κεφάλαιο δεν εκπίπτει και δεν είναι κόστος λειτουργίας· είναι
    // αποπληρωμή. Μπαίνει στο «Καθαρό» επειδή φεύγει από το ταμείο, αλλά ο
    // ιδιοκτήτης οφείλει να βλέπει πόσο από το καθαρό το τρώει.
    { label: (RO ? RO.loanInstalmentMonth : 'Δόση δανείου (μήνας)'), get: r => r.loanMonthly > 0 ? r.loanMonthly : null, fmt: n => fe(n), dir: 'none',
      tip: (RO ? RO.theRepaymentOfThe : 'Το τοκοχρεολύσιο των ενεργών δανείων του ακινήτου, από ποσό, επιτόκιο και διάρκεια. Ξεπληρωμένο δάνειο δεν μετράει.') },
    { label: (RO ? RO.taxShareYear : 'Φόρος γι’ αυτό το ακίνητο (έτος)'), get: r => r.taxShare, empty: r => r.strBusiness ? SB.omitted : null, fmt: n => fe(n), dir: 'none',
      tip: (RO ? RO.rentalTaxIsProgressive : 'Ο φόρος ενοικίων είναι προοδευτικός στο ΣΥΝΟΛΟ των ακινήτων (Ε1), όχι ανά ακίνητο. Εδώ φαίνεται το μερίδιο κάθε ακινήτου από τον ένα φόρο.') },
    { label: (RO ? RO.netPerMonthEstimate : 'Καθαρό ανά μήνα (εκτίμηση)'), get: r => r.netMonthly, preTax: true, fmt: n => fe(n), dir: 'high',
      tip: (RO ? RO.anEstimateRentMinus : 'Εκτίμηση: ενοίκιο μείον ο μέσος μήνας δαπανών, μείον το μηνιαίο μερίδιο φόρου, μείον η δόση των ενεργών δανείων. Ο μέσος μήνας βγαίνει από το εύρος του ιστορικού, όχι από σταθερό δωδεκάμηνο, γι\u2019 αυτό δεν εμφανίζεται πριν υπάρχουν δύο μήνες δαπανών. Δεν περιλαμβάνει έκτακτα.') },
    // ── ΟΙ ΤΡΕΙΣ ΓΡΑΜΜΕΣ ΠΟΥ ΔΕΝ ΕΞΑΡΤΩΝΤΑΙ ΑΠΟ ΜΕΓΕΘΟΣ ───────────────────
    { label: (RO ? RO.rentPerSquareMetre : 'Ενοίκιο ανά τετραγωνικό'), perSize: true, get: r => perSqmOf(r.rent, r.sqm), fmt: n => fe(n), dir: 'high',
      tip: (RO ? RO.monthlyRentDividedBy : 'Μηνιαίο ενοίκιο διά το εμβαδόν. Η μόνη δίκαιη σύγκριση ανάμεσα σε ακίνητα διαφορετικού μεγέθους: ένα μεγαλύτερο ακίνητο βγάζει περισσότερα ούτως ή άλλως.') },
    { label: (RO ? RO.expensesPerSquareMetre : 'Δαπάνες ανά τετραγωνικό'), perSize: true, get: r => perSqmOf(r.expensesYTD, r.sqm), fmt: n => fe(n), dir: 'none',
      tip: (RO ? RO.expensesThisYearDivided : 'Δαπάνες έτους διά το εμβαδόν. Δείχνει αν ένα ακίνητο κοστίζει περισσότερο επειδή είναι ακριβό στη συντήρηση ή απλώς επειδή είναι μεγαλύτερο.') },
    // ══ ΤΟ ΤΡΙΤΟ ΛΑΘΟΣ ΠΟΥ ΣΤΕΦΑΝΩΝΕ ΤΟ ΛΑΘΟΣ ΑΚΙΝΗΤΟ ═══════════════════════
    // Η ίδια ασυμφωνία που περιγράφεται πιο πάνω για το «Καθαρό» έμεινε ΕΔΩ:
    // αριθμητής οι δαπάνες ΤΡΕΧΟΝΤΟΣ έτους, παρονομαστής ενοίκιο επί σταθερό
    // δώδεκα. Η διόρθωση είχε γίνει στον έναν καταναλωτή κι όχι στον άλλο.
    //
    // Τον Μάρτιο, τρεις μήνες δαπανών διαιρούνταν με δώδεκα μήνες εσόδου κι το
    // ακίνητο έδειχνε τέσσερις φορές φθηνότερο απ' ό,τι είναι. Κι επειδή αυτή η
    // γραμμή είναι `dir: 'low'` —το χαμηλότερο κερδίζει— το στεφάνι πήγαινε
    // συστηματικά στο ακίνητο με το ΛΙΓΟΤΕΡΟ ΙΣΤΟΡΙΚΟ: εκείνο που μπήκε
    // τελευταίο, όχι εκείνο που κοστίζει λιγότερο.
    //
    // Τώρα συγκρίνονται μήνας με μήνα, από την ΙΔΙΑ περίοδο. Κι όταν δεν
    // υπάρχουν δύο μήνες ιστορικού, ο μέσος μήνας δεν βγαίνει καθόλου, οπότε η
    // γραμμή σωπαίνει αντί να επαινέσει ακίνητο για δαπάνες που δεν μετρήθηκαν.
    { label: (RO ? RO.costPerEuroOf : 'Κόστος ανά ευρώ εσόδου'), perSize: true,
      get: r => (r.rent == null || r.rent <= 0 || r.expensesMonthly == null ? null : roundHalfUp((r.expensesMonthly / r.rent), 2)),
      fmt: n => fe(n), dir: 'low',
      tip: (RO ? RO.howMuchYouSpend : 'Πόσα ξοδεύεις για να μπει ένα ευρώ: ο μέσος μήνας δαπανών διά το μηνιαίο ενοίκιο. Δεν εξαρτάται ούτε από μέγεθος ούτε από αξία, άρα συγκρίνει ό,τι δεν συγκρίνουν τα υπόλοιπα. Εδώ το χαμηλότερο ΕΙΝΑΙ καλύτερο, γιατί το κλάσμα προϋποθέτει ότι υπάρχει έσοδο.') },
  ];
  // ═══ ΓΡΑΜΜΗ ΧΩΡΙΣ ΚΑΝΕΝΑ ΣΤΟΙΧΕΙΟ ΔΕΝ ΕΙΝΑΙ ΓΡΑΜΜΗ ══════════════════════
  // Η «Μεικτή απόδοση» εμφανιζόταν με παύλα ΚΑΙ στις δύο στήλες: μια ολόκληρη
  // σειρά πίνακα για να ανακοινώσει ότι δεν ξέρουμε τίποτα. Η απουσία λέγεται
  // με απουσία — η γραμμή δεν αποδίδεται καθόλου.
  const metrics = allMetrics.filter(m => rowsData.some(r => m.get(r) != null || m.empty?.(r) != null));
  // ΤΟ ΜΗΔΕΝ ΣΕ ΟΛΑ ΔΕΝ ΕΙΝΑΙ ΣΥΓΚΡΙΣΗ. Χωρίς κανένα ενοίκιο και καμία δαπάνη
  // φέτος, ο πίνακας έβγαζε τέσσερις γραμμές «0,00€» σε κάθε στήλη (το μηδέν
  // περνά το φίλτρο από πάνω) και η λεζάντα μιλούσε για «δίκαιη σύγκριση».
  const nothingYet = rowsData.every(r => !((r.rent ?? 0) > 0) && !(r.expensesYTD > 0) && !(r.recurringMonthly > 0));
  // ΤΟ ΕΣΟΔΟ ΠΡΟΤΕΙΝΕΤΑΙ ΜΟΝΟ ΟΤΑΝ Η ΚΑΡΤΕΛΑ ΤΟΥ ΥΠΑΡΧΕΙ ΣΙΓΟΥΡΑ. Το κουμπί
  // πηγαίνει στο ανοιχτό ακίνητο, που είναι ένα από αυτά: αν όλα γράφουν έσοδο
  // στην ίδια καρτέλα (ενοίκιο ή διαμονή), εκείνη είναι ορατή. Σε μικτό
  // χαρτοφυλάκιο θα μπορούσε να στείλει σε κρυφή καρτέλα, οπότε μένει μόνο η
  // δαπάνη, που υπάρχει σε κάθε κατάσταση.
  // Ο ιδιώτης δεν αγοράζει ποτέ την καρτέλα διαμονών: το κουμπί πάει στην τιμή
  // ανά νύχτα, όπως στη Λογιστική, όχι σε λουκέτο.
  const guestsReachable = profileType === undefined ? undefined : isTabPurchasable(profileType, 'clients');
  const entries = properties.map(p => incomeEntry(readStatus(p as StatusRow), { guestsReachable }));
  const commonIncome = entries.length > 0 && entries.every(e => e && e.tab === entries[0]?.tab) ? entries[0] : null;
  // ═══ Η ΛΕΖΑΝΤΑ ΛΕΕΙ ΟΣΑ ΔΕΙΧΝΕΙ Ο ΠΙΝΑΚΑΣ, ΟΧΙ ΟΣΑ ΘΑ ΜΠΟΡΟΥΣΕ ══════════
  // Και οι δύο προτάσεις της λεζάντας ήταν καρφωμένες: «το υψηλότερο ενοίκιο,
  // απόδοση και καθαρό» και «οι τρεις τελευταίες γραμμές». Ο πίνακας όμως κόβει
  // κάθε γραμμή που δεν έχει στοιχείο σε κανένα ακίνητο, οπότε και οι δύο
  // μπορούν να μιλούν για γραμμές που δεν υπάρχουν στην οθόνη. Χτίζονται από τα
  // ίδια τα δεδομένα και σβήνουν όταν δεν έχουν αντικείμενο.
  const marked   = metrics.filter(m => m.dir !== 'none' && !(m.preTax && mixedTax));
  const costRows = metrics.filter(m => m.dir === 'none');
  const fairRows = metrics.filter(m => m.perSize);

  // Η «καλύτερη τιμή» βγαίνει ΜΟΝΟ από όσα ξέρουμε. Ένα ακίνητο χωρίς ενοίκιο δεν
  // έχει «τη χαμηλότερη» δαπάνη επειδή τυχαίνει να είναι κενό το κελί του — και
  // σε ισοπαλία δεν αναδεικνύεται κανένα, γιατί δεν υπάρχει καλύτερο.
  const bestId = (m: typeof metrics[number]): string | null => {
    // Καθαρό πριν και καθαρό μετά τον φόρο δεν συγκρίνονται: κανένα «καλύτερο».
    if (m.dir === 'none' || (m.preTax && mixedTax)) return null;
    const vals = rowsData.map(r => ({ id: r.p.id, v: m.get(r) })).filter((x): x is { id: string; v: number } => x.v != null);
    if (vals.length < 2) return null;
    const win = vals.reduce((best, x) => ((m.dir === 'high' ? x.v > best.v : x.v < best.v) ? x : best));
    return vals.filter(x => x.v === win.v).length > 1 ? null : win.id;
  };

  // ── Εξαγωγή σε φύλλο Excel (μορφή Ελληνικού Excel: κόμμα δεκαδικών,
  //    UTF-8 BOM ώστε να φαίνονται σωστά τα ελληνικά). Χρήσιμο για λογιστή. ──
  const exportCSV = () => {
    // Κοινοί, τυποποιημένοι formatters: «1.234,56€», «5,20 %», «85,5» (τ.μ.).
    // ΤΟ ΑΘΡΟΙΣΜΑ ΤΩΝ ΓΡΑΜΜΩΝ ΙΣΟΥΤΑΙ ΜΕ ΤΗ ΓΡΑΜΜΗ ΣΥΝΟΛΟ. Πριν, ο φόρος
    // υπολογιζόταν ανά γραμμή με τη προοδευτική κλίμακα ΚΑΙ ξεχωριστά στο σύνολο —
    // δηλαδή δύο ασυμβίβαστοι αριθμοί στο ίδιο αρχείο, το οποίο φτάνει στον
    // λογιστή. Τώρα η στήλη είναι το ΜΕΡΙΔΙΟ κάθε ακινήτου από τον ΕΝΑ φόρο του
    // φορολογούμενου, άρα προσθέτεται σωστά.
    const cols = ['Ακίνητο', 'Κατάσταση', 'Αξία (€)', 'Εμβαδόν (τ.μ.)', 'Τιμή/τ.μ. (€)', 'Μηνιαίο ενοίκιο (€)', 'Ετήσιο ενοίκιο (€)', 'Μεικτή απόδοση (%)', 'Πάγια ανά μήνα (€)', 'Δαπάνες έτους (€)', 'Δόση δανείου ανά μήνα (€)', 'Καθαρό/μήνα εκτ. (€)', 'Καθαρό/έτος εκτ. (€)', 'Φόρος ενοικίων (€)'];
    // Στο CSV το κενό μένει ΚΕΝΟ, όχι μηδέν: ένα υπολογιστικό φύλλο που δείχνει 0
    // εκεί που δεν ξέρουμε, παράγει λάθος μέσους όρους στα χέρια του λογιστή.
    //
    // ΤΑ ΠΟΣΑ ΦΕΥΓΟΥΝ ΩΣ ΑΡΙΘΜΟΙ. Πριν περνούσαν από τη `money()`, που παράγει
    // κείμενο «1.234,56€»: το φύλλο φαινόταν σωστό και δεν αθροιζόταν σε καμία
    // στήλη — ο λογιστής επέλεγε τη στήλη «Αξία» και το Excel έδειχνε μηδέν. Το
    // «€» το δίνει πια η μορφή του κελιού, όχι το περιεχόμενο, γι' αυτό δεν
    // γράφεται και δεύτερη φορά δίπλα στον αριθμό.
    const c = (n: number | null) => (n == null ? '' : n);
    const rows: (string | number)[][] = rowsData.map(r => [
      r.p.name, statusLabel(r.p as StatusRow) || r.p.prop_type || '',
      c(r.value), r.sqm > 0 ? r.sqm : '', c(r.perSqm), c(r.rent), c(r.rent == null ? null : r.rent * 12),
      r.grossYield ?? '', r.recurringMonthly, r.expensesYTD, r.loanMonthly,
      c(r.netMonthly), c(r.netMonthly == null ? null : r.netMonthly * 12), c(r.taxShare),
    ]);
    // Η γραμμή ΣΥΝΟΛΟ δεν γράφεται εδώ: την προσθέτει ο κοινός exporter ως
    // ζωντανό SUM. Γραμμένη και στα δύο σημεία, θα μετριόταν δύο φορές.
    //
    // Η προειδοποίηση ταξιδεύει ΜΑΖΙ με τα νούμερα. Ένα αρχείο που φτάνει στον
    // λογιστή χωρίς αυτή είναι ακριβώς η παραπλανητική σύγκριση που θέλαμε να
    // αποφύγουμε — μόνο που τώρα δεν υπάρχει οθόνη να την εξηγήσει.
    const notes = [
      oneTaxpayer && !portfolioTax.count ? '' : oneTaxpayer
        ? `${CONSOLIDATION_NOTE} Συνολικά ${portfolioTax.count} ακίνητα με εισόδημα, ενοίκια ${money(portfolioTax.totalAnnualRent)}, φόρος ${money(portfolioTax.totalTax)}.`
        : `${CONSOLIDATION_NOTE} Ο φόρος υπολογίζεται χωριστά για κάθε ιδιοκτήτη του Πελατολογίου.`,
      oneTaxpayer && rowsData.length < portfolioTax.count
        ? `Προσοχή: το αρχείο περιέχει ${rowsData.length} από τα ${portfolioTax.count} ακίνητα με εισόδημα (εξάγεται η ομάδα που εμφανίζεται στην οθόνη). Το άθροισμα της στήλης φόρου είναι μέρος του συνολικού φόρου, όχι ο συνολικός φόρος.`
        : '',
      group.warning || '',
      anyBusiness ? `${STR_BUSINESS_LABELS.note({ company: !individual })}${mixedTax ? ` ${STR_BUSINESS_LABELS.mixed}` : ''}` : '',
    ];
    downloadTableXlsx(`Σύγκριση ακινήτων ${athensToday()}`, {
      title: 'Σύγκριση ακινήτων', headers: cols, rows, notes,
    });
  };

  // ── ΕΝΑ ΚΕΛΙ, ΕΝΑΣ ΚΑΝΟΝΑΣ ────────────────────────────────────────────────
  // Πριν, το κελί της καλύτερης τιμής βαφόταν πράσινο ΚΑΙ έπαιρνε πράσινο φόντο:
  // σε πίνακα έξι γραμμών, έξι πράσινα κελιά — δηλαδή χρώμα σε κάθε δεύτερη
  // ματιά, που έπαυε να ξεχωρίζει οτιδήποτε. Η ανάδειξη γίνεται με ΒΑΡΟΣ και
  // ένταση κειμένου, όπως σε κάθε άλλον πίνακα της εφαρμογής.
  const th: React.CSSProperties = { fontSize: 'var(--fs-xs)', letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-tertiary)', padding: '9px 14px', borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', fontWeight: 700, fontFamily: T.font.sans, whiteSpace: 'nowrap' };
  const td: React.CSSProperties = { padding: '9px 14px', borderBottom: '1px solid var(--border-subtle)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', fontSize: 'var(--fs-base)', whiteSpace: 'nowrap', textAlign: 'right' };

  return (
    <div style={{ fontFamily: T.font.sans, color: 'var(--text-primary)' }}>
      <PageTitle
        title={RO ? RO.propertyComparison : 'Σύγκριση ακινήτων'}
        /* Ο ΥΠΟΤΙΤΛΟΣ ΠΕΡΙΕΓΡΑΦΕ ΤΟ ΠΡΟΦΑΝΕΣ. Ελεγε «2 κατοικίες, δίπλα-δίπλα»
           πάνω από πίνακα με δύο στήλες, μία ανά κατοικία, που ο χρήστης τις
           βλέπει. Ούτε ο αριθμός ούτε η διάταξη είναι πληροφορία: και τα δύο
           διαβάζονται σε λιγότερο χρόνο από όσο χρειάζεται η πρόταση. */
        // Χωρίς ούτε μία γραμμή, η εξαγωγή θα έβγαζε άδειο αρχείο, οπότε μένει
        // σβηστή. Δοκιμάστηκε να κρύβεται (21/12/2026): η κενή κατάσταση έπεσε
        // στους 113 χαρακτήρες και ο σαρωτής διάταξης, που ξεχωρίζει σκηνή που
        // έσκασε από κενή στους 120, την έβγαλε άδεια. Το σβηστό κουμπί λέει
        // επίσης τι θα γίνει εδώ μόλις μπουν ποσά.
        right={!loading ? <ExportButton onClick={exportCSV} disabled={nothingYet} /> : undefined}
      />

      {/* Περισσότερες από μία ομάδες: ο χρήστης διαλέγει ποια κοιτάζει. Η επιλογή
          μπαίνει μόνο όταν υπάρχει κάτι να επιλεγεί — με μία ομάδα θα ήταν θόρυβος. */}
      {groups.length > 1 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          {groups.map(g => {
            const on = g.key === group.key;
            return (
              <ChipToggle key={g.key} on={on} onClick={() => setGroupKey(g.key)}>
                {typeLabel(g.key)} ({g.ids.length})
              </ChipToggle>
            );
          })}
        </div>
      )}

      {/* Η ΠΡΟΕΙΔΟΠΟΙΗΣΗ ΔΕΝ ΕΙΝΑΙ ΨΙΛΑ ΓΡΑΜΜΑΤΑ. Δύο διαμερίσματα είναι συγκρίσιμα
          ως κατηγορία, αλλά 45 τ.μ. του 1975 δίπλα σε 140 τ.μ. του 2018 βγάζουν
          «το δεύτερο αποδίδει καλύτερα» — αληθές και εντελώς άχρηστο. Ο χρήστης
          έχει δικαίωμα να δει τη σύγκριση· έχει και δικαίωμα να ξέρει τι κοιτάζει. */}
      {/* Και εμφανίζεται μόνο όταν υπάρχει σύγκριση να προειδοποιήσει: πάνω από
          άδεια οθόνη μιλούσε για «λανθασμένα συμπεράσματα» από το τίποτα. */}
      {group.warning && !loading && !nothingYet && <InfoBanner tone="warning">{group.warning}</InfoBanner>}

      {loading ? (
        // Σκελετός αντί για spinner: το σχήμα του πίνακα σύγκρισης είναι γνωστό εκ
        // των προτέρων, οπότε ο χώρος δεσμεύεται από την αρχή και η σελίδα δεν
        // «πηδά» όταν φτάνουν τα δεδομένα.
        <Skeleton h={300} r={14} />
      ) : nothingYet ? (
        <EmptyState icon={<Building2 size={20} />}
          title={RO ? RO.noIncomeOrExpenses : 'Κανένα έσοδο ή δαπάνη ακόμη για φέτος'}
          hint={commonIncome
            ? (RO ? RO.theComparisonFillsIn(RO.income[commonIncome.tab]?.[1] ?? commonIncome.noun) : `Η σύγκριση γεμίζει μόλις καταχωρήσεις ${commonIncome.noun} ή δαπάνες.`)
            : (RO ? RO.theComparisonFillsIn2 : 'Η σύγκριση γεμίζει μόλις καταχωρήσεις το πρώτο έσοδο ή την πρώτη δαπάνη.')}
          action={onNavigate ? (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              {commonIncome && <Btn variant="primary" onClick={() => onNavigate(commonIncome.tab)}>{RO ? RO.income[commonIncome.tab]?.[0] ?? commonIncome.label : commonIncome.label}</Btn>}
              <Btn variant={commonIncome ? 'secondary' : 'primary'} onClick={() => onNavigate('finances')}>{RO ? RO.addExpense : 'Προσθήκη δαπάνης'}</Btn>
            </div>
          ) : undefined} />
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap" style={{ overflowX: 'auto' }}>
          {/* ΟΙ ΣΤΗΛΕΣ ΤΩΝ ΑΚΙΝΗΤΩΝ ΕΙΝΑΙ ΙΣΕΣ ΚΑΙ ΑΥΤΟ ΘΕΛΕΙ ΡΗΤΗ ΔΗΛΩΣΗ.
              Με αυτόματη διάταξη ο περιηγητής μοιράζει το πλάτος κατά
              ΠΕΡΙΕΧΟΜΕΝΟ: μετρημένο στα 375, το «Στούντιο Κουκάκι» έπαιρνε 159
              και το «Διαμέρισμα Παγκράτι» 186. Δύο στήλες που συγκρίνονται δεν
              επιτρέπεται να έχουν άλλο πλάτος η καθεμία — το μάτι διαβάζει τη
              διαφορά ως σημασία. Με σταθερή διάταξη και ρητά πλάτη, οι στήλες
              των ακινήτων είναι ίσες εξ ορισμού, όσα κι αν είναι. */}
          <table className="cmp-table" style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', minWidth: `calc(${CMP_LABEL} + ${rowsData.length * 150}px)` }}>
            <thead>
              <tr>
                <th style={{ ...th, width: CMP_LABEL, position: 'sticky', left: 0, zIndex: 1, background: 'var(--bg-surface)' }} />
                {rowsData.map(r => (
                  <th key={r.p.id} style={{ ...th, width: `calc((100% - ${CMP_LABEL}) / ${rowsData.length})`, textAlign: 'right' }}>
                    {/* ΔΥΟ ΓΡΑΜΜΕΣ ΑΝΤΙ ΓΙΑ ΜΙΣΟ ΟΝΟΜΑ. Η στήλη είναι 150 στα 390 και
                        το «Διαμέρισμα Παγκράτι» έχανε το 28% του: «Διαμέρισμα Παγκρ…».
                        Το όνομα ΕΙΝΑΙ η ταυτότητα της στήλης — αν κοπεί, δύο ακίνητα
                        στην ίδια περιοχή γίνονται δυσδιάκριτα. Στον υπολογιστή χωρά σε
                        μία γραμμή και δεν αλλάζει τίποτα. */}
                    <div className="po-elide-lines" title={r.p.name} style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'none', letterSpacing: 0, maxWidth: '100%' }}>{r.p.name}</div>
                    {/* Ταυτότητα, όχι μετρική: εμβαδόν, αξία και τιμή/τ.μ. λένε ποιο
                        ακίνητο κοιτάζεις. Δεν έχουν «καλύτερη τιμή», γι' αυτό δεν
                        είναι γραμμές του πίνακα. Ό,τι λείπει, απλώς λείπει —
                        δεν γράφεται παύλα για κάθε πεδίο χωριστά. */}
                    {/* ═══ Η ΤΑΥΤΟΤΗΤΑ ΤΡΑΒΟΥΣΕ ΤΟΝ ΠΙΝΑΚΑ ΠΕΡΑ ΔΩΘΕ ══════════════════
                        ΜΕΤΡΗΜΕΝΟ ΣΤΟΝ ΠΑΓΚΟ, ΜΕ ΤΑ ΑΚΙΝΗΤΑ ΤΗΣ ΑΝΑΦΟΡΑΣ. Η γραμμή
                        «Βραχυχρόνια μίσθωση · 42 τ.μ. · 120.000,00€ · 2.857,14€
                        ανά τετραγωνικό» θέλει 425 εικονοστοιχεία και δεν είχε
                        κανένα όριο πλάτους: τραβούσε τη στήλη στα 453 και τον
                        πίνακα στα 1.095. Το δοχείο έχει 974 σε ταμπλέτα 1024,
                        770 στα 820 και 357 σε κινητό 375, οπότε ο πίνακας
                        ξέφευγε κατά 121, 325 και 738 αντίστοιχα. Ο χρήστης
                        έσερνε οριζόντια για να διαβάσει μια ΤΑΥΤΟΤΗΤΑ, όχι
                        νούμερα: η σύγκριση, που είναι όλος ο λόγος της οθόνης,
                        γινόταν αδύνατη γιατί δεν χωρούσαν δύο στήλες μαζί.

                        ΤΟ ΟΡΙΟ ΤΟ ΔΙΝΕΙ Η ΙΔΙΑ Η ΣΤΗΛΗ, ΟΧΙ ΔΕΥΤΕΡΟ ΝΟΥΜΕΡΟ. Με
                        σταθερή διάταξη το πλάτος της στήλης δεν εξαρτάται πια
                        από το περιεχόμενο, οπότε ένα καρφωμένο «200» εδώ μέσα
                        θα ξέφευγε από στήλη 150 στο κινητό και θα άφηνε αέρα σε
                        στήλη 595 στο laptop. Η γραμμή τυλίγεται σε δύο ή τρεις
                        σειρές, ακριβώς ό,τι κάνει κάθε δευτερεύον κείμενο.

                        ΚΑΙ ΤΟ «ΑΝΑ ΤΕΤΡΑΓΩΝΙΚΟ» ΓΙΝΕΤΑΙ «/τ.μ.» ΕΔΩ: η μονάδα
                        λέγεται ήδη δύο στοιχεία πριν («42 τ.μ.»), οπότε η
                        ολογράφως επανάληψη είναι το ίδιο πράγμα δεύτερη φορά.
                        Οι γραμμές του πίνακα από κάτω κρατούν την πλήρη
                        διατύπωση, γιατί εκεί στέκει μόνη της.

                        ΚΑΙ Ο ΔΙΑΧΩΡΙΣΤΗΣ ΔΕΝ ΞΕΚΙΝΑ ΣΕΙΡΑ. Με σκέτο κενό πριν
                        την τελεία, η αναδίπλωση άφηνε δεύτερη σειρά που άρχιζε
                        με «· 2.857,14€/τ.μ.»: μια τελεία μόνη της στην αρχή
                        διαβάζεται ως λάθος. Το αδιάσπαστο κενό δένει την τελεία
                        στη λέξη ΠΡΙΝ, οπότε το σπάσιμο πέφτει πάντα ανάμεσα σε
                        δύο στοιχεία. */}
                    <div title={r.p.value ? (RO ? RO.marketValue : 'Εμπορική αξία') : (RO ? RO.officialValueE9Because : 'Αντικειμενική αξία (Ε9), επειδή δεν έχει καταχωρηθεί εμπορική')}
                      style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontWeight: 400, textTransform: 'none', letterSpacing: 0, marginTop: 4, fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', maxWidth: '100%', whiteSpace: 'normal', lineHeight: 1.45 }}>
                      {[(SH ? SH.status[readStatus(r.p as StatusRow)][0] : statusLabel(r.p as StatusRow)) || null, r.sqm > 0 ? (RO ? RO.sqM2(fn(r.sqm)) : `${fn(r.sqm)} τ.μ.`) : null, r.value != null ? fe(r.value) : null, r.perSqm != null ? (RO ? RO.sqM3(fe(r.perSqm)) : `${fe(r.perSqm)}/τ.μ.`) : null].filter(Boolean).join('\u00a0· ') || (RO ? RO.notSet : ABSENT)}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metrics.map((m, i) => {
                const best = bestId(m);
                return (
                  <tr key={i}>
                    {/* Η ΕΤΙΚΕΤΑ ΤΥΛΙΓΕΤΑΙ, Ο ΑΡΙΘΜΟΣ ΟΧΙ. Το `td` απαγορεύει την
                        αναδίπλωση, γιατί «1.234,56€» σπασμένο στα δύο δεν
                        διαβάζεται. Η ετικέτα είναι λέξεις: στα 132 του κινητού
                        το «Τιμή ανά τετραγωνικό» θέλει δύο σειρές και, χωρίς
                        άδεια να τυλίξει, θα έβγαινε έξω από τη στήλη της πάνω
                        στους αριθμούς του πρώτου ακινήτου. */}
                    <td title={m.tip} style={{ ...td, textAlign: 'left', fontFamily: T.font.sans, color: 'var(--text-secondary)', fontWeight: 500, fontSize: 12, whiteSpace: 'normal', lineHeight: 1.35, position: 'sticky', left: 0, background: 'var(--bg-surface)', zIndex: 1 }}>{m.label}</td>
                    {rowsData.map(r => {
                      const v = m.get(r);
                      const isBest = best === r.p.id;
                      return (
                        <td key={r.p.id} style={{ ...td,
                          color: v == null ? 'var(--text-tertiary)' : isBest ? 'var(--text-primary)' : 'var(--text-secondary)',
                          fontWeight: isBest ? 700 : 400 }}>
                          {/* Ήταν παύλα. Σε στήλη αριθμών η παύλα δεν έχει
                              υποδιαστολή, δεν στοιχίζεται με τίποτα και τρυπάει
                              τη γραμμή. Η λέξη το λέει και διαβάζεται. */}
                          {v == null ? <span style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)' }}>{m.empty?.(r) ?? (RO ? RO.pending : ABSENT_SHORT)}</span> : m.fmt(v)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* ΜΙΑ ΓΡΑΜΜΗ, ΟΧΙ ΠΑΡΑΓΡΑΦΟΣ. Εδώ ζούσαν τρεις σειρές ψιλών γραμμάτων που
          επαναλάμβαναν όσα λέει ήδη το tooltip κάθε μετρικής και ο τίτλος της
          οθόνης. Μένει μόνο ό,τι δεν λέγεται αλλού: πώς διαβάζεται ο πίνακας.
          ΤΑ ΥΠΟΛΟΙΠΑ ΠΙΣΩ ΑΠΟ ΤΟ «ΠΕΡΙΣΣΟΤΕΡΑ» (απόφαση ιδιοκτήτη, 14/12/2026): οι
          δαπάνες, οι δίκαιες γραμμές και ο κοινός φόρος έκαναν τη σημείωση
          τέσσερις γραμμές στο κινητό. Φαίνονται με ένα πάτημα. */}
      {!loading && !nothingYet && (() => {
        const extra = costRows.length > 0 || fairRows.length > 0 || portfolioTax.count > 1;
        return (
        <div className="fineprint" style={{ marginTop: 10, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>
          {/* ΚΑΘΕ ΠΡΟΤΑΣΗ ΕΜΦΑΝΙΖΕΤΑΙ ΜΟΝΟ ΟΤΑΝ ΕΧΕΙ ΑΝΤΙΚΕΙΜΕΝΟ. Με άδεια λίστα, το
              «η καλύτερη τιμή σε» έμενε να κρέμεται πριν από μια τελεία. */}
          {marked.length > 0 && (<>
            <strong style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{RO ? RO.bold : 'Έντονα'}</strong>
            {(RO ? RO.isTheBestValue(RO.list(marked.map(m => `“${m.label}”`))) : ` η καλύτερη τιμή σε ${greekList(marked.map(m => `«${m.label}»`))}. `)}
          </>)}
          {(RO ? RO.whereAFigureIs(RO.pending) : `«${ABSENT_SHORT}» όπου λείπει στοιχείο.`)}
          {anyBusiness && ` ${SB.note({ company: !individual })}${mixedTax ? ` ${SB.mixed}` : ''}`}
          {extra && <>{' '}<LinkBtn tone="quiet" expanded={noteOpen} onClick={() => setNoteOpen(o => !o)}>{noteOpen ? (RO ? RO.less : 'Λιγότερα') : (RO ? RO.more : 'Περισσότερα')}</LinkBtn></>}
          {extra && noteOpen && (
            <span style={{ display: 'block', marginTop: 4 }}>
              {costRows.length > 0 && (RO ? RO.inExpensesThereIs : 'Στις δαπάνες δεν υπάρχει «καλύτερο»: το φθηνότερο ακίνητο συχνά δεν αποδίδει. ')}
              {fairRows.length > 0 && (RO ? RO.fairRowsNote(fairRows.length, RO.list(fairRows.map(m => `“${m.label}”`))) : ` ${fairRows.length === 1 ? 'Η γραμμή' : 'Οι γραμμές'} ${greekList(fairRows.map(m => `«${m.label}»`))} ${fairRows.length === 1 ? 'δεν εξαρτάται' : 'δεν εξαρτώνται'} από το μέγεθος, οπότε ${fairRows.length === 1 ? 'είναι η μόνη που συγκρίνει' : 'είναι οι μόνες που συγκρίνουν'} δίκαια ακίνητα διαφορετικού εμβαδού.`)}
              {portfolioTax.count > 1 && ` ${CONSOLIDATION_NOTE}`}
            </span>
          )}
        </div>
        );
      })()}
    </div>
  );
}

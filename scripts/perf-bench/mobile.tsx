import type React from 'react';
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΠΑΓΚΟΣ ΚΙΝΗΤΟΥ — ΤΑ ΙΔΙΑ COMPONENTS, ΜΕΣΑ ΣΤΟ ΠΡΑΓΜΑΤΙΚΟ ΚΕΛΥΦΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Διαφορές από το harness.tsx (και γιατί):
//  1. Φορτώνει ΟΛΟΚΛΗΡΟ το app/globals.css, όχι μόνο τις μεταβλητές του :root.
//     Χωρίς αυτό δεν υπάρχουν .card, .app-content, .kpi-row, ούτε κανένα
//     media query — δηλαδή η διάταξη που μετριέται δεν είναι η διάταξη που
//     βλέπει ο χρήστης.
//  2. Στήνει .app-shell > .app-main > .app-content, όπως το app/dashboard/page.tsx.
//  3. Δηλώνει `window.__respond`, όχι `window.__fake`. Το harness.tsx έγραφε
//     το δεύτερο, αλλά ο διπλός που πράγματι χρησιμοποιεί ο κώδικας φτιάχνεται
//     μέσα στο fakeClient.ts και ρωτά ΜΟΝΟ το `window.__respond`.
// ═══════════════════════════════════════════════════════════════════════════
import { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { AppLocaleProvider, loadAppEn, type AppEnKey } from '@/lib/i18n/appEn';
import Typesetter from '@/components/Typesetter';
import JustifyPolish from '@/components/JustifyPolish';
import type { Responder } from '../e2e-money/fakeDb';
import { portfolio } from './data';
import { REFERRAL_FRIEND_DISCOUNT_PCT } from '@/lib/referral/friendDiscount';
import { writeStatus } from '@/lib/property/status';
import PortfolioTab from '@/app/dashboard/components/PortfolioTab';
import CashHero from '@/app/dashboard/components/CashHero';
import E9Onboard from '@/app/dashboard/components/E9Onboard';
import TodayPanel from '@/app/dashboard/components/TodayPanel';
import { todayActions, monthNet } from '@/lib/home/today';
import { asDemo } from './story';
import { rentDueThisMonth } from '@/lib/home/rentTap';
import { cashPosition } from '@/lib/home/cash';
import { buildAgenda } from '@/lib/home/agenda';
import { doneLabel } from '@/lib/home/markDone';
import { receivableLines } from '@/app/dashboard/components/RentReceived';
import { computeObligations } from '@/app/dashboard/components/obligations';
import { taxProfileOf } from '@/lib/tax/greekTaxCalendar';
import { athensToday } from '@/lib/core/time';
import RentReceived from '@/app/dashboard/components/RentReceived';
import InboundInbox from '@/app/dashboard/components/InboundInbox';
import ProvidersAdmin from '@/app/dashboard/paroxoi/ProvidersAdmin';
import { CustomSelect } from '@/app/dashboard/components/UIComponents';
import ExpenseLedger from '@/app/dashboard/components/ExpenseLedger';
import TabFinances from '@/app/dashboard/components/TabFinances';
import TabChecklist from '@/app/dashboard/components/TabChecklist';
// Η ΣΥΓΚΡΙΣΗ ΜΠΗΚΕ ΟΤΑΝ Ο ΠΙΝΑΚΑΣ ΤΗΣ ΕΚΑΝΕ ΤΗΝ ΟΘΟΝΗ ΝΑ ΠΑΕΙ ΠΕΡΑ ΔΩΘΕ. Η
// ταυτότητα κάθε στήλης («Βραχυχρόνια μίσθωση · 42 τ.μ. · 120.000,00 € · …»)
// είναι μία μακριά συμβολοσειρά χωρίς όριο πλάτους: τραβούσε τη στήλη όσο
// χρειαζόταν και ο πίνακας ξεπερνούσε κατά πολύ το πλάτος της οθόνης.
import TabComparison from '@/app/dashboard/components/TabComparison';
// ΟΙ ΟΘΟΝΕΣ ΠΟΥ ΦΩΤΟΓΡΑΦΙΣΕ Ο ΧΡΗΣΤΗΣ ΣΕ ΤΑΜΠΛΕΤΑ. Ο πάγκος έδειχνε εννιά
// οθόνες και καμία από αυτές: ο έλεγχος διάταξης έβγαινε πράσινος για κώδικα
// που κανείς δεν κοίταζε. Δάνειο, τιμολόγηση βραχυχρόνιας, λογαριασμοί, επαφές.
import TabLoan from '@/app/dashboard/components/TabLoan';
import TabLoanCalculator from '@/app/dashboard/components/TabLoanCalculator';
import { MARKET_FALLBACK, BANKS_NORM, BANKS_VERIFIED } from '@/app/dashboard/components/TabLoanData';
import { grDate, fpRate } from '@/lib/core/format';
import TabPricing from '@/app/dashboard/components/TabPricing';
// Η ΑΠΟΓΡΑΦΗ ΔΕΝ ΕΙΧΕ ΣΚΗΝΗ. Δεκατρείς κάρτες σε πλέγμα, φίλτρα, μενού και δύο
// προβολές· καμία μέτρηση σε καμία συσκευή, ποτέ.
import TabInventory from '@/app/dashboard/components/TabInventory';
import TabContacts from '@/app/dashboard/components/TabContacts';
import TabBills from '@/app/dashboard/components/TabBills';
// Ο ΠΡΟΫΠΟΛΟΓΙΣΜΟΣ ΔΕΝ ΕΙΧΕ ΣΚΗΝΗ ΚΑΙ ΕΙΝΑΙ 2.005 ΓΡΑΜΜΕΣ. Εννιά γραμμές
// κατηγορίας με ποσό, στόχο, ποσοστό, μπάρα και αναλυτικές κινήσεις — καμία
// μέτρηση, ποτέ. Ο χρήστης φωτογράφισε εκεί ποσά που δεν στοιχίζονταν μεταξύ
// τους· ο σαρωτής δεν μπορούσε να το δει, γιατί η οθόνη δεν αποδιδόταν πουθενά.
import BillsBudget from '@/app/dashboard/components/BillsBudget';
// Η ΠΡΩΤΗ ΟΘΟΝΗ ΠΟΥ ΒΛΕΠΕΙ ΑΝΘΡΩΠΟΣ ΠΟΥ ΜΟΛΙΣ ΕΓΡΑΨΕ ΛΟΓΑΡΙΑΣΜΟ· ήταν επίσης η
// μόνη που κανένας έλεγχος δεν κοίταζε ποτέ: ζει μέσα σε παράθυρο που ανοίγει
// με πάτημα, οπότε καμία σκηνή του πάγκου δεν την αποδίδει.
import AddPropertyWizard from '@/app/dashboard/components/AddPropertyWizard';
import NewTenantQuick from '@/app/dashboard/components/NewTenantQuick';
// ΤΑ ΔΥΟ ΠΑΡΑΘΥΡΑ ΠΟΥ ΜΙΚΡΥΝΑΝ ΧΩΡΙΣ ΝΑ ΜΕΤΡΗΘΟΥΝ. Η φόρμα ενοικιαστή ήταν 860
// και η γρήγορη προσθήκη 820· η κλίμακα των τεσσάρων τα έφερε και τα δύο στα
// 760. Καμία σκηνή δεν τα απέδιδε, οπότε η αλλαγή ήταν απόφαση χωρίς μέτρηση.
import TabTenant from '@/app/dashboard/components/TabTenant';
import DocumentScan from '@/app/dashboard/components/DocumentScan';
// Η ΑΠΟΔΟΣΗ ΤΗΣ ΕΠΕΝΔΥΣΗΣ: πλακίδια, ιστορικό διάγραμμα, σύγκριση με
// εναλλακτικές και το πεδίο «Ετήσια ανατίμηση ακινήτου», όπου ο χρήστης
// φωτογράφησε κομμένο το «6,8» σε ταμπλέτα.
import TabRentROI from '@/app/dashboard/components/TabRentROI';
// ═══ ΟΙ ΤΕΣΣΕΡΙΣ ΜΕΓΑΛΥΤΕΡΕΣ ΚΑΡΤΕΛΕΣ ΠΟΥ ΔΕΝ ΕΙΧΕ ΔΕΙ ΠΟΤΕ ΚΑΜΙΑ ΜΕΤΡΗΣΗ ═══
//
// Ο πάγκος είχε δεκαεπτά σκηνές και ο σαρωτής έβγαινε πράσινος σε δώδεκα
// πλάτη. Το «πράσινο» όμως αφορούσε ΜΟΝΟ ό,τι αποδιδόταν εδώ. Εξω έμεναν οι
// τέσσερις μεγαλύτερες καρτέλες της εφαρμογής, 7.333 γραμμές διεπαφής:
//
//   TabCalendar    2.239 γραμμές   ημερολόγιο, πλέγμα μήνα, λίστα ημέρας
//   TabClients     1.838 γραμμές   πελατολόγιο, κάρτες, διαμονές
//   TabAccounting  1.805 γραμμές   λογιστική, πίνακες, φορολογικά
//   TabDocuments   1.451 γραμμές   έγγραφα, φάκελοι, προεπισκόπηση
//
// Ενα ημερολόγιο με πλέγμα επτά στηλών και μια λογιστική με πίνακες είναι
// ακριβώς οι δύο μορφές που σπάνε πρώτες σε στενή οθόνη. Το ότι δεν είχαν
// μετρηθεί ΔΕΝ σήμαινε ότι ήταν εντάξει· σήμαινε ότι δεν το ξέραμε.
import TabAccounting from '@/app/dashboard/components/TabAccounting';
import { FIRM_VIEWS, FIRM_PORTAL_SCENES, firmRpc, firmRespond } from './firms';
import { METRICS_VIEWS, metricsRpc } from './metriseis';
import { MYDATA_VIEWS, mydataRpc, mydataRespond } from './mydata';
import TabSettings from '@/app/dashboard/components/TabSettings';
import TabCalendar from '@/app/dashboard/components/TabCalendar';
import { DaySheet } from '@/app/dashboard/components/calendar/MonthView';
import type { CalEvent } from '@/app/dashboard/components/calendar/model';
import TabClients from '@/app/dashboard/components/TabClients';
import TabDocuments from '@/app/dashboard/components/TabDocuments';
import TabReferral from '@/app/dashboard/components/TabReferral';
import Billing from '@/app/dashboard/components/Billing';
import { PaketaScene } from './paketa';
import ReportBranding from '@/app/dashboard/components/ReportBranding';
import { OverviewTab } from '@/app/dashboard/components/OverviewTab';
// Η ΝΟΑ ΠΑΝΩ ΑΠΟ ΚΑΘΕ ΣΚΗΝΗ, ΟΤΑΝ ΖΗΤΗΘΕΙ. Το πλωτό κουμπί ζει σε κάθε καρτέλα
// της εφαρμογής και σε καμία σκηνή του πάγκου: ό,τι σκέπαζε δεν το μετρούσε
// κανείς. Με `?noa=1` αποδίδεται ΠΑΝΩ από τη σκηνή, όπως στο app/dashboard/page.tsx.
import PropertyAssistant from '@/app/dashboard/components/PropertyAssistant';
// ΤΟ ΗΣΥΧΟ «N ΝΕΑ» ΖΕΙ ΣΤΗ ΜΠΑΡΑ (Πιο απλό, 3), άρα και στην αντιγραφή της εδώ.
import NewsChip from '@/app/dashboard/components/NewsChip';
import { REGULATORY_UPDATES_2026 } from '@/lib/accounting/updates2026';
import TabPlan from '@/app/dashboard/components/TabPlan';
import PropertySwitcher from '@/app/dashboard/components/PropertySwitcher';
import { BOTTOM_FIXED } from '@/app/dashboard/components/shell/nav';
import { BottomNav } from '@/app/dashboard/components/shell/BottomNav';
import { navLabel } from '@/lib/nav/labels';
import { T, TT, Modal, Btn, PageTitle, InfoBanner, fieldRow, EmptyState } from '@/components/Theme';
import { ConfirmHost } from '@/components/ConfirmDialog';
import { ToastHost } from '@/components/Toast';
import { createClient } from '@/lib/supabase/client';
import MyaadeImport from '@/app/dashboard/components/MyaadeImport';
import SheetImport from '@/app/dashboard/components/SheetImport';
import { wrongDoc } from '@/app/dashboard/components/myaadeRead';
import { CenterState, DoneView, MYAADE_CSS } from '@/app/dashboard/components/MyaadeSteps';
import { parseEnfiaAct } from '@/lib/myaade/enfiaAct';
import EnfiaPanel from '@/app/dashboard/components/EnfiaPanel';
import { enfiaForYear, ENFIA_DEFAULTS, type EnfiaSettings } from '@/app/dashboard/components/useEnfia';
import { fakeAtak } from '@/lib/myaade/fixtures';
import { fakeE9Lines } from './e9Fixture';
import { parseE9 } from '@/lib/myaade/e9';
import { INCOME_TAX_REASON } from '@/lib/myaade/parse';
import type { CashLine, CashPosition } from '@/lib/home/cash';
import { NetWaterfall } from '@/app/dashboard/components/charts/Waterfall';
import { demoSummary } from '@/lib/demo/sample';
import { NET_PARTS_LABELS } from '@/lib/facts/labels';
import { fe as feDemo } from '@/lib/core/format';

declare global {
  interface Window { __t: Record<string, number>; __rows: () => number }
}

const params = new URLSearchParams(location.search);
const n = Number(params.get('n') || 200);
const which = params.get('c') || 'portfolio';
const bench = portfolio(n, Number(params.get('str')) || 0);
// ΤΟ ΑΚΙΝΗΤΟ ΤΗΣ ΑΡΧΙΚΗΣ (`&story=1`, 02/01/2027): μόνο για τις εικόνες του scripts/readme.
if (params.get('story')) asDemo(bench);

// Τα εισερχόμενα δεν βγαίνουν από το `portfolio()`: το InboundInbox διαβάζει
// τον δικό του πίνακα και χωρίς γραμμές δεν αποδίδει τίποτα (by design).
const inboundRows = Array.from({ length: 6 }, (_, i) => ({
  id: `m${i}`, from_address: `logariasmoi${i}@deh.gr`,
  subject: `Λογαριασμός ρεύματος Ιανουαρίου ${2026} · παροχή 1234567890`,
  vendor: 'ΔΕΗ', amount: i === 2 ? null : 84.5 + i * 13,
  due_date: '2026-09-10', issue_date: '2026-08-20',
  category: 'electricity', expense_group: 'utilities', attachments: 1,
}));

// ΤΑ ΦΙΛΤΡΑ ΤΗΡΟΥΝΤΑΙ. Ο διπλός του perf-bench επιστρέφει ΟΛΕΣ τις γραμμές του
// πίνακα, ό,τι κι αν ζήτησε η οθόνη — σωστό για το Χαρτοφυλάκιο, που όντως
// διαβάζει όλα τα ακίνητα, αλλά ψεύτικο για κάθε οθόνη ΕΝΟΣ ακινήτου: το
// Καθολικό Δαπανών θα έπαιρνε 2.000 λογαριασμούς αντί για 10 και η μέτρηση
// ύψους θα μετρούσε τον διπλό, όχι την εφαρμογή.
const applyEq = (rows: unknown[], filters: Array<[string, string, unknown]>) => {
  let out = rows;
  for (const [m, col, val] of filters) {
    if (m !== 'eq') continue;
    out = out.filter(r => {
      const v = (r as Record<string, unknown>)[col];
      return v === undefined || String(v) === String(val);
    });
  }
  return out;
};

// ── Η ΕΙΣΑΓΩΓΗ ΑΠΟ ΤΟ myAADE ────────────────────────────────────────────────
// Συνθετική πράξη (ψεύτικοι ΑΤΑΚ με το πρόθεμα 999, κανονικά ονόματα οδών, φανταστικά ακίνητα).
// Στην εφαρμογή υπάρχουν δύο ακίνητα: ένα με τον ΑΤΑΚ της πρώτης γραμμής, ένα
// χωρίς ΑΤΑΚ με τη διεύθυνση της δεύτερης, ώστε να φανούν όλες οι καταστάσεις.
// Και δύο «Ιδιοκτήτες» στο Πελατολόγιο, για την ερώτηση «Ποιου ιδιοκτήτη;».
const myaadeRow = (n: number, tax: string, kind = 'Διαμέρισμα') =>
  [fakeAtak(n), `Σόλωνος ${40 + n}`, 'Αθηναίων', kind, String(n), `${60 + n},00`, '100,00', tax].join('\t');
const MYAADE_ACT = parseEnfiaAct([
  'ΔΗΛΩΣΗ ΕΝΦΙΑ - ΠΡΑΞΗ ΠΡΟΣΔΙΟΡΙΣΜΟΥ ΦΟΡΟΥ ΕΤΟΥΣ 2026', 'Φορολογικό έτος:\t2026', 'Ημερομηνία έκδοσης:\t15/03/2026',
  ['Α.Τ.ΑΚ.', 'Διεύθυνση', 'Δήμος / Δ. Κοινότητα', 'Είδος', 'Όροφος', 'Επιφάνεια (τ.μ.)', 'Ποσοστό', 'Φόρος'].join('\t'),
  myaadeRow(1, '412,30'), myaadeRow(2, '210,40'), myaadeRow(3, '120,50'), myaadeRow(4, '100,00', 'Αποθήκη'),
  'Ποσό για καταβολή:\t843,20',
]);
const MYAADE_KNOWN = [
  { id: 'p0', name: 'Διαμέρισμα Σόλωνος', address: 'Σόλωνος 41', atak: fakeAtak(1), sqm: 61, ownership: 100, floor: '1', user_id: 'u1' },
  { id: 'p1', name: 'Διαμέρισμα πάνω', address: 'Σόλωνος 42', atak: null, sqm: 0, ownership: 100, floor: '', user_id: 'u1' },
];
const MYAADE_OWNERS = [{ id: 'o1', full_name: 'Ελένη Κωνσταντίνου', afm: null, type: 'owner' }, { id: 'o2', full_name: 'Νίκος Παπαδόπουλος', afm: null, type: 'owner' }];

// ── Η ΜΑΖΙΚΗ ΚΑΤΑΧΩΡΗΣΗ (09/11/2026) ──────────────────────────────────────
// Νέος χρήστης, κανένα ακίνητο, κανένας «Ιδιοκτήτης». Συνθετικό Ε9 με τη
// διάταξη της πραγματικής εκτύπωσης (e9Fixture.ts).
const BULK_STREETS = ['ΣΟΛΩΝΟΣ', 'ΙΠΠΟΚΡΑΤΟΥΣ', 'ΑΣΚΛΗΠΙΟΥ', 'ΠΑΤΗΣΙΩΝ', 'ΑΧΑΡΝΩΝ'];
const bulkDoc = (n: number) => {
  const r = parseE9(fakeE9Lines(Array.from({ length: n }, (_, i) => ({
    n: i + 1, floor: String(i % 4), sqm: `${48 + i * 7},${i % 2 ? '50' : '20'}`, built: String(1975 + i),
    street: ['', BULK_STREETS[i % BULK_STREETS.length], ''] as [string, string, string],
  }))));
  if (r.status === 'ok') collectText(r.doc);
  return r.status === 'ok' ? r.doc : undefined;
};

const BENCH_RATES = (() => {
  const ECB = 'Ευρωπαϊκή Κεντρική Τράπεζα', BOG = 'ΕΚΤ, στοιχεία Τράπεζας της Ελλάδος', F = '2026-10-19T08:00:02.509Z';
  const ON = 'ισχύει από την τελευταία μεταβολή', MEAN = 'μέσος όρος μήνα', NEW = 'νέες χορηγήσεις';
  const MIR = (k: string) => `https://data.ecb.europa.eu/data/datasets/MIR/MIR.M.GR.B.A2C.${k}.R.A.2250.EUR.N`;
  const p = (asOf: string, basis: string, value: number, source: string, url = 'https://data.ecb.europa.eu') => ({ url, asOf, basis, value, source, fetchedAt: F });
  return {
    id: 135, ecb_dfl: 2.0, ecb_rate: 2.15, euribor_1m: 1.9, euribor_3m: 2.04, euribor_6m: 2.1, euribor_12m: 2.2, bog_housing_new: 3.21, bog_housing_stock: 3.4,
    source_bog: 'ΕΚΤ, νέες χορηγήσεις 01/10/2026', source_euribor: 'ΕΚΤ, μέσος όρος μήνα 01/11/2026', rate_changed: false, updated_at: '2026-11-23T08:00:04.1+00:00',
    provenance: {
      ecb_dfl: p('2025-06-11', ON, 2.0, ECB), ecb_rate: p('2025-06-11', ON, 2.15, ECB),
      euribor_1m: p('2026-11-01', MEAN, 1.9, ECB), euribor_3m: p('2026-11-01', MEAN, 2.04, ECB),
      euribor_6m: p('2026-11-01', MEAN, 2.1, ECB), euribor_12m: p('2026-11-01', MEAN, 2.2, ECB),
      bog_housing_new: p('2026-10-01', NEW, 3.21, BOG, MIR('A')), bog_housing_stock: p('2026-10-01', NEW, 3.4, BOG, MIR('I')), bog_housing_floating: p('2026-10-01', NEW, 3.3, BOG, MIR('F')),
    },
  };
})();

const respond: Responder = (call) => {
  if (call.op !== 'select') return { data: null, error: null };
  // Η αγγλική πηγή της διόρθωσης ζει στον πίνακα (20261222140000), όχι στη my_corrections.
  if (which === 'overviewCorrection' && call.table === 'corrections') return { data: [{ id: 'c1', source_en: 'Law 4223/2013, article 4' }], error: null };
  if (which.startsWith('bulk') && (call.table === 'user_properties' || call.table === 'clients')) return { data: [], error: null };
  if (which.startsWith('myaade') && call.table === 'user_properties') return { data: MYAADE_KNOWN, error: null };
  if (which.startsWith('myaade') && call.table === 'clients') return { data: MYAADE_OWNERS, error: null };
  // Γ1: όσα μπήκαν μόνα τους, μόνο στη σκηνή «inboxAuto» (οι άλλες μένουν ίδιες).
  if (call.table === 'inbound_messages' && call.filters.some(f => f[1] === 'auto_filed')) {
    return { data: which === 'inboxAuto' ? inboundRows.slice(0, 2).map(r => ({ ...r, category: 'Ρεύμα', expense_id: `e-${r.id}` })) : [], error: null };
  }
  if (call.table === 'inbound_messages') return { data: inboundRows, error: null };
  // Γ1: μία επαλήθευση, για να φανεί και η γραμμή «Επαληθεύτηκε».
  if (call.table === 'provider_verifications') return { data: [{ afm: '090000045', verified_at: '2026-11-29T10:00:00Z', kinds: ['electricity', 'gas'] }], error: null };
  if (which.startsWith('referral') && call.table === 'referral_rewards') {
    return { data: [
      { kind: 'months', months: 1, tier: 'owner', reason: 'per_referral_paid', status: 'granted', created_at: '2026-12-11T10:00:00Z', granted_at: '2026-12-11T10:00:00Z' },
      { kind: 'months', months: 1, tier: 'owner', reason: 'per_referral_paid', status: 'granted', created_at: '2026-11-29T10:00:00Z', granted_at: '2026-11-29T10:00:00Z' },
    ], error: null };
  }
  const firmRows = firmRespond(which, call.table);
  if (firmRows) return firmRows;
  const mydataRows = mydataRespond(which, call.table, call.filters);
  if (mydataRows) return { data: call.single && Array.isArray(mydataRows.data) ? (mydataRows.data[0] ?? null) : mydataRows.data, error: null };
  // `&rates=1`: μία γραμμή επιτοκίων όπως της παραγωγής (app/hooks/marketRates.test.ts),
  // για να φανεί η λωρίδα «Euribor · ΕΚΤ · ΤτΕ» με τις ημερομηνίες της.
  if (params.get('rates') === '1' && call.table === 'market_rates') return { data: BENCH_RATES, error: null };
  // `&noafm=1`: κανένα ΑΦΜ ιδιοκτήτη, για τη σημείωση του πακέτου στη Λογιστική.
  if (params.get('noafm') === '1' && call.table === 'property_settings') {
    return { data: (bench.rows.property_settings ?? []).map(r => ({ ...(r as Record<string, unknown>), owner_afm: null })), error: null };
  }
  const rows = bench.rows[call.table];
  if (!rows) return { data: call.single ? null : [], error: null };
  const kept = which === 'portfolio' ? rows : applyEq(rows, call.filters);
  return { data: call.single ? (kept[0] ?? null) : kept, error: null };
};
// ── Ο,ΤΙ ΕΓΡΑΨΕ Ο ΧΡΗΣΤΗΣ, ΓΙΑ ΤΗΝ ΑΓΓΛΙΚΗ ΕΦΑΡΜΟΓΗ (`&lang=en`) ─────────────
// Τα ονόματα, οι διευθύνσεις και οι πάροχοι των δεδομένων του πάγκου είναι
// ελληνικά, όπως τα γράφει ένας ιδιοκτήτης στην Ελλάδα. Στα αγγλικά δείχνονται
// όπως γράφτηκαν (docs/i18n/GLOSSARY-EN.md §4.1). Ο έλεγχος «κανένα ελληνικό
// γράμμα» (scripts/e2e-mobile.mjs) τα ξεχωρίζει από τα κείμενα της εφαρμογής
// με αυτόν τον κατάλογο: κάθε συμβολοσειρά που επέστρεψε η ψεύτικη βάση.
const userText = new Set<string>();
const collectText = (v: unknown, depth = 0): void => {
  if (depth > 6 || v == null) return;
  if (typeof v === 'string') { if (v.trim()) userText.add(v.trim()); return; }
  if (Array.isArray(v)) { for (const x of v) collectText(x, depth + 1); return; }
  if (typeof v === 'object') for (const x of Object.values(v as Record<string, unknown>)) collectText(x, depth + 1);
};
window.__respond = params.get('lang') === 'en'
  ? (call => { const r = respond(call); collectText(r?.data); return r; }) as Responder
  : respond;
(window as unknown as { __userText: () => string[] }).__userText = () => [...userText];
// Τα στοιχεία του ίδιου του εγγράφου (διευθύνσεις, δήμοι, είδος): ελληνικά, όπως τα τυπώνει η ΑΑΔΕ.
if (MYAADE_ACT.status === 'ok') collectText(MYAADE_ACT.doc);
// Οι συναρτήσεις της βάσης: για τα γραφεία, οι απαντήσεις του scripts/perf-bench/firms.tsx.
// ΟΙ ΣΚΗΝΕΣ ΤΗΣ ΠΡΟΣΚΛΗΣΗΣ ΜΕ ΠΡΟΟΔΟ. Χωρίς απαντήσεις η καρτέλα έδειχνε μόνο
// μηδενικά, δηλαδή ούτε την μπάρα «2 από 3» ούτε τη λίστα των δώρων.
const referralRpc = (fn: string): { data: unknown; error: null } | undefined => {
  if (!which.startsWith('referral')) return undefined;
  const at = (d: number) => new Date(Date.UTC(2026, 11, 17 - d)).toISOString();
  if (fn === 'get_referral_overview') return { data: { invites: 4, activated: 2, m_pro: 0, m_indiv: 2, m_paid: which === 'referralPro' ? 2 : 1, m_free: 1, streak: which === 'referralPro' ? 1 : 0, partner: false, paid_monthly_counts: [] }, error: null };
  if (fn === 'get_referral_list') return { data: [{ created_at: at(20), activated_at: at(18) }, { created_at: at(9), activated_at: at(6) }, { created_at: at(3), activated_at: null }, { created_at: at(1), activated_at: null }], error: null };
  if (fn === 'get_referral_social_proof') return { data: 128, error: null };
  if (fn === 'get_referral_standing') return { data: 0, error: null };
  return { data: null, error: null };
};
// «ΔΙΟΡΘΩΣΗ» ΣΤΗΝ ΕΠΙΣΚΟΠΗΣΗ (CorrectionNotice.tsx, 22/12/2026): μία διόρθωση
// που αφορά τον χρήστη, με πηγή και σύνδεσμο, όπως τη δίνει η my_corrections.
const correctionRpc = (fn: string): { data: unknown; error: null } | undefined => {
  if (which !== 'overviewCorrection' || fn !== 'my_corrections') return undefined;
  return { data: [{
    id: 'c1', published_at: '2026-12-21T09:00:00Z', area: 'enfia',
    summary_el: 'Οι βοηθητικοί χώροι υπολογίζονταν με τον συντελεστή της κύριας κατοικίας αντί για τον δικό τους.',
    summary_en: 'Auxiliary spaces were calculated with the coefficient of the main home instead of their own.',
    source: 'ν. 4223/2013, άρθρο 4', source_url: 'https://www.e-nomothesia.gr/',
  }], error: null };
};
(window as unknown as { __rpc: (fn: string, args?: unknown) => unknown }).__rpc = (fn: string, args?: unknown) => correctionRpc(fn) ?? metricsRpc(which, fn) ?? referralRpc(fn) ?? mydataRpc(which, fn) ?? firmRpc(which, fn, args);
// ΤΑ /api/ ΤΟΥ ΠΑΓΚΟΥ ΑΠΟΤΥΓΧΑΝΟΥΝ ΧΩΡΙΣ ΝΑ ΒΓΑΙΝΟΥΝ ΣΤΟ ΔΙΚΤΥΟ. Η σελίδα
// είναι αρχείο, οπότε το `/api/billing/words` γινόταν `file:///api/…` και ο
// Chromium το έκοβε με CORS: τρία κόκκινα μηνύματα στην κονσόλα σε 34 σκηνές
// (Ρυθμίσεις, Χρέωση, χώρος γραφείου). Η εφαρμογή έπαιρνε ήδη απόρριψη και
// έδειχνε την κατάσταση «χωρίς λέξεις»· εδώ παίρνει ΤΗΝ ΙΔΙΑ απόρριψη, απλώς
// χωρίς αίτημα, ώστε ο έλεγχος κονσόλας (scripts/e2e-console.mjs) να ακούει μόνο
// την εφαρμογή. Οι σκηνές που θέλουν απάντηση την ορίζουν πιο κάτω.
{
  const orig = window.fetch.bind(window);
  window.fetch = (url, init) => {
    const u = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url;
    return /^(\/|file:\/\/\/)api\//.test(u) ? Promise.reject(new TypeError('Failed to fetch')) : orig(url, init);
  };
}
// Η ΕΚΠΤΩΣΗ ΤΟΥ ΦΙΛΟΥ ΣΤΙΣ ΣΚΗΝΕΣ ΤΗΣ ΠΡΟΣΚΛΗΣΗΣ. Ο πάγκος δεν έχει διακομιστή·
// το /api/billing/words απαντά εδώ με το ταμείο ανοιχτό, όπως στην παραγωγή. Το
// lib/legal/billingWords.ts δεν χτίζεται για τον περιηγητή (node:crypto), οπότε
// ο τίτλος στήνεται από το ίδιο ποσοστό της μηχανής.
if (which.startsWith('referral')) {
  const orig = window.fetch.bind(window);
  window.fetch = async (url, init) => (String(url).includes('/api/billing/words')
    ? new Response(JSON.stringify({ live: true, afterTrialShort: '', partnerTarget: null, friend: { short: `−${fpRate(REFERRAL_FRIEND_DISCOUNT_PCT)} στον πρώτο μήνα` } }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    : orig(url, init));
}
// Η ΕΝΗΜΕΡΩΣΗ ΤΩΝ ΓΡΑΦΕΙΩΝ (ΑΠ-11). Ο ψεύτικος λογαριασμός δεν έχει ημερομηνία
// δημιουργίας, οπότε η Επισκόπηση δείχνει τη γενική γραμμή. Εδώ είναι
// ιδιοκτήτης από πριν από την έκδοση των γραφείων και βλέπει την κάρτα.
// «N ΝΕΑ» ΜΕ ΔΥΟ ΝΕΑ (Πιο απλό, 3). Ο περιηγητής θυμάται όλα τα γεγονότα της
// έρευνας εκτός από τα δύο τελευταία: το σήμα της μπάρας γράφει «2 νέα».
if (which === 'overviewNews') {
  try { localStorage.setItem('pw:news-seen:u1', JSON.stringify(REGULATORY_UPDATES_2026.slice(0, -2).map(u => `research:${u.id}`))); } catch { /* χωρίς αποθήκευση: το σήμα δεν φαίνεται */ }
}
if (which === 'overviewFirmNotice') {
  const auth = (createClient() as unknown as { auth: { getUser: () => Promise<unknown> } }).auth;
  auth.getUser = async () => ({ data: { user: { id: 'u1', email: 'dokimi@example.com', created_at: '2026-09-01T09:00:00Z', user_metadata: {} } }, error: null });
}
window.__t = {};
window.__rows = () => document.querySelectorAll('tbody tr').length;

const line = (i: number): CashLine => ({
  label: `Ακίνητο ${i + 1} · Ενοίκιο Ιανουαρίου 2026`,
  amount: 400 + i * 50,
  due: '2026-01-05',
  daysLeft: -20 - i,
  rent: { id: `r${i}`, year: 2026, month: 1, propertyId: `p${i}`, tenantId: `t${i}` },
});
const lines = Array.from({ length: 6 }, (_, i) => line(i));

const cash: CashPosition = {
  owedToMe: { total: 4350, count: 6, overdue: 4350, overdueCount: 6, lines },
  owedByMe: { total: 1287.4, count: 4, overdue: 620, overdueCount: 2, lines: lines.slice(0, 4).map(l => ({ ...l, rent: null, label: 'ΕΝΦΙΑ δόση Ιανουαρίου' })) },
};

// ΤΑ ΔΥΟ ΑΚΙΝΗΤΑ ΤΗΣ ΣΥΓΚΡΙΣΗΣ ΕΙΝΑΙ ΤΟΥ ΙΔΙΟΥ ΤΥΠΟΥ, ΑΛΛΙΩΣ Η ΟΘΟΝΗ ΔΕΙΧΝΕΙ
// ΚΕΝΗ ΚΑΤΑΣΤΑΣΗ. Ο πάγκος έδινε το χαρτοφυλάκιο όπως έρχεται και η καρτέλα
// απαντούσε, σωστά, «κανένα ζευγάρι ακινήτων ίδιου τύπου»: ο έλεγχος πλάτους
// θα μετρούσε άδεια οθόνη. Τα νούμερα είναι αυτά της αναφοράς του χρήστη.
const comparePair = [
  { id: 'c1', name: 'Στούντιο Κουκάκι', prop_type: 'apartment', sqm: 42, value: 120000, ...writeStatus('rent_short') },
  { id: 'c2', name: 'Διαμέρισμα Παγκράτι', prop_type: 'apartment', sqm: 78, value: 150000, ...writeStatus('rent_short') },
];

const OPTS = Array.from({ length: 14 }, (_, i) => ({ value: `v${i}`, label: `Κατηγορία δαπάνης πολύ μακρύ όνομα ${i + 1}` }));

// ΤΟ ΦΥΛΛΟ ΤΗΣ ΗΜΕΡΑΣ ΔΕΝ ΤΟ ΕΒΛΕΠΕ ΚΑΝΕΝΑΣ ΣΑΡΩΤΗΣ. Ανοίγει μόνο με πάτημα σε
// κελί του μήνα και μόνο με δάχτυλο, δηλαδή καμία σκηνή του πάγκου δεν το
// έφτανε. Εδώ στήνεται με τη ΔΥΣΚΟΛΗ μέρα: εφτά γεγονότα, τρία με ώρα, τίτλοι
// που ξεπερνούν το πλάτος, ποσά τεσσάρων ψηφίων, ένα πληρωμένο.
const DAY_EVENTS: CalEvent[] = ([
  ['Δόση δανείου', 'financial', '09:00', 435, 'pending'],
  ['ΕΝΦΙΑ, δεύτερη δόση έτους', 'tax', null, 1284.5, 'pending'],
  ['Λογαριασμός ΕΥΔΑΠ, δίμηνο Ιουλίου Αυγούστου', 'bills', null, 87.3, 'paid'],
  ['Έλεγχος υγρασίας στο υπόγειο, συνεργείο Παπαδόπουλος', 'maintenance', '11:30', null, 'pending'],
  ['Λήξη μίσθωσης', 'contract', null, null, 'pending'],
  ['Καθαρισμός μετά την αναχώρηση', 'maintenance', '14:00', 45, 'pending'],
  ['Ασφάλιστρα', 'financial', null, 312, 'pending'],
] as const).map(([title, category, event_time, amount, status], i) => ({
  id: 'd' + i, property_id: 'p0', user_id: 'u1', title,
  category: category as CalEvent['category'], event_date: '2026-09-15',
  event_time, amount, priority: 'medium' as CalEvent['priority'],
  status: status as CalEvent['status'], recurring: false, source: 'manual',
  created_at: '2026-09-01T00:00:00Z',
}));

function DaySheetDemo() {
  const [open, setOpen] = useState(true);
  return open
    ? <DaySheet date="2026-09-15" events={DAY_EVENTS} onClose={() => setOpen(false)} onPick={() => {}} onNew={() => {}} />
    : <PageTitle title="Φύλλο ημέρας" sub="κλειστό" right={<Btn variant="primary" onClick={() => setOpen(true)}>Άνοιγμα</Btn>} />;
}

function ModalDemo() {
  const [open, setOpen] = useState(true);
  const [v, setV] = useState('v0');
  return (
    <div>
      <PageTitle title="Δοκιμή παραθύρου" sub="Modal στα 375" right={<Btn variant="primary" onClick={() => setOpen(true)}>Άνοιγμα</Btn>} />
      <Modal open={open} onClose={() => setOpen(false)} title="Καταστάσεις ιδιοκτήτη"
        subtitle="Ανά ακίνητο, για την περίοδο που θα επιλέξεις"
        footer={<><Btn variant="ghost" onClick={() => setOpen(false)}>Ακύρωση</Btn><Btn variant="primary" onClick={() => {}}>Έκδοση</Btn></>}
        footerInfo="Η κατάσταση εκδίδεται σε PDF">
        <InfoBanner tone="warning">Ένα μήνυμα που εξηγεί τι θα γίνει, αρκετά μακρύ ώστε να τυλιχτεί σε στενή οθόνη κινητού.</InfoBanner>
        <div {...fieldRow(170)}>
          <CustomSelect label="Κατηγορία" value={v} onChange={setV} options={OPTS} />
          <CustomSelect label="Δεύτερη κατηγορία" value={v} onChange={setV} options={OPTS} />
        </div>
        {Array.from({ length: 24 }, (_, i) => (
          <p key={i} style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>
            Γραμμή {i + 1}: κείμενο γεμίσματος ώστε το περιεχόμενο του παραθύρου να ξεπερνά το ύψος της οθόνης και να φανεί ποιος κυλά.
          </p>
        ))}
      </Modal>
    </div>
  );
}

// ═══ ΠΑΡΑΘΥΡΟ ΜΕΣΑ ΣΕ ΠΑΡΑΘΥΡΟ, ΠΟΥ ΚΛΕΙΝΟΥΝ ΜΑΖΙ (11/11/2026) ═══════════════
// Η φόρμα ζει πίσω από `{open && <Φόρμα/>}` και ανοίγει μέσα της δεύτερο
// παράθυρο· το «Αποθήκευση» του δεύτερου κλείνει ΚΑΙ τα δύο με μία αλλαγή
// κατάστασης, δηλαδή τα δύο κλειδώματα κύλισης φεύγουν στην ίδια δέσμευση. Το
// e2e-mobile ελέγχει ότι μετά η κύλιση της εφαρμογής γυρίζει (lockScroll στο
// components/ThemeCore.tsx): κύλιση που μένει κλειδωμένη χωρίς ανοιχτό
// παράθυρο είναι για τον χρήστη μια εφαρμογή που «κόλλησε».
function NestedForm({ onDone }: { onDone: () => void }) {
  const [inner, setInner] = useState(true);
  return (
    <Modal open onClose={onDone} title="Νέα δαπάνη">
      <InfoBanner tone="info">Η φόρμα, με δεύτερο παράθυρο ανοιχτό από πάνω της.</InfoBanner>
      <Modal open={inner} onClose={() => setInner(false)} size="sm" title="Νέα κατηγορία"
        footer={<Btn variant="primary" onClick={onDone}>Αποθήκευση</Btn>}>
        <InfoBanner tone="info">Η αποθήκευση κλείνει και τα δύο παράθυρα.</InfoBanner>
      </Modal>
    </Modal>
  );
}

function ModalNestedDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <PageTitle title="Δύο παράθυρα" sub={open ? 'ανοιχτά' : 'κλειστά'} right={<Btn variant="primary" onClick={() => setOpen(true)}>Άνοιγμα</Btn>} />
      {Array.from({ length: 30 }, (_, i) => <div key={i} className="card" style={{ minHeight: 80 }}>Κάρτα {i + 1}</div>)}
      {open && <NestedForm onDone={() => setOpen(false)} />}
    </div>
  );
}

function SelectDemo() {
  const [v, setV] = useState('v0');
  return (
    <div>
      {/* Ο ΥΠΟΤΙΤΛΟΣ ΕΛΕΓΕ ΠΛΑΤΟΣ ΠΟΥ ΔΕΝ ΙΣΧΥΕΙ. Ηταν καρφωμένο «στα 375» και ο
          πάγκος τρέχει σε δώδεκα πλάτη: σε κάθε ένα από τα άλλα έντεκα, η οθόνη
          έγραφε λάθος νούμερο. Και ήταν το μοναδικό λατινικό κείμενο της
          σκηνής, δηλαδή έμοιαζε με προϊόν χωρίς να είναι. */}
      <PageTitle title="Επιλογείς" sub="Τρεις επιλογείς με μακρύ λεκτικό, για να φανεί πού κόβεται" />
      <div className="card">
        <div {...fieldRow(160)}>
          <CustomSelect label="Κατηγορία" value={v} onChange={setV} options={OPTS} />
          <CustomSelect label="Ακίνητο" value={v} onChange={setV} options={OPTS} />
          <CustomSelect label="Τρόπος" value={v} onChange={setV} options={OPTS} />
        </div>
      </div>
    </div>
  );
}

// ΤΟ «lens» ΗΤΑΝ ΚΑΡΦΩΜΕΝΟ ΣΤΟ ΚΕΝΟ ΚΑΙ Ο ΔΙΑΚΟΠΤΗΣ ΤΟΥ ΑΝΕΝΕΡΓΟΣ. Ο πάγκος
// έδινε `lens=""` και `onLens={() => {}}`, δηλαδή ΚΑΝΕΝΑ από τα πέντε πάνελ του
// δανείου δεν αποδιδόταν ποτέ: ούτε το γράφημα απόσβεσης, ούτε η σύγκριση
// τόκων, ούτε η αντοχή δόσης, ούτε ο πίνακας. Πέντε οθόνες που ο χρήστης
// βλέπει και κανένας έλεγχος διάταξης δεν τις είχε δει.
function LoanScene() {
  const [lens, setLens] = useState('amort');
  return <TabLoanCalculator propertyId="p0" userId="u1" market={MARKET_FALLBACK}
    onSaveLoan={async () => {}} onSaveToCalendar={async () => {}} onSaveToExpenses={async () => {}}
    lens={lens} onLens={setLens} banks={BANKS_NORM} banksVerified={grDate(BANKS_VERIFIED)} />;
}

const supabase = createClient();

// Το ακίνητο της Αξιοποίησης: παλιό αρκετά ώστε να ενεργοποιεί τα βήματα που
// εξαρτώνται από το έτος κατασκευής (γείωση, θερμομόνωση) και με αξία, ώστε ο
// πίνακας «τι μένει καθαρό» της πώλησης να έχει νούμερα να δείξει.
const PLAN_PROPERTY = {
  id: 'p0', name: 'Στούντιο Κουκάκι', address: 'Δημητρακοπούλου 12, Αθήνα',
  sqm: 42, value: 185000, year_built: 1972, postal_code: '11741', prop_type: 'Διαμέρισμα',
  // Ο στόχος ενοικίου: το «Κόστος κενού μήνα» μετρά και το ενοίκιο που χάνεται (κύμα 1).
  target_rent: 650,
};

// ═══ Η ΟΘΟΝΗ ΠΟΥ ΒΛΕΠΟΥΝ ΟΛΟΙ ΚΑΙ ΔΕΝ ΕΙΧΕ ΔΕΙ ΠΟΤΕ ΚΑΝΕΙΣ ═══════════════════
// Τριάντα δύο σκηνές, δώδεκα πλάτη, δύο σαρωτές — και η Επισκόπηση έλειπε από
// τον κατάλογο. Είναι η πρώτη οθόνη κάθε συνεδρίας: το ταμείο, τα πρώτα βήματα,
// οι προθεσμίες, η κατάσταση του ακινήτου. Κάθε εύρημα διάταξης ή προσβασιμότητας
// εκεί το έβλεπε ο χρήστης πριν από εμάς.
//
// ΤΟ ΑΚΙΝΗΤΟ ΕΙΝΑΙ ΠΛΗΡΕΣ, ΟΧΙ ΣΚΙΤΣΟ: η οθόνη διαβάζει αντικειμενική αξία,
// παλαιότητα, ΑΤΑΚ, ασφάλιση και ενεργειακή κλάση για να χτίσει τον φόρο, τον
// ΕΝΦΙΑ και τις εκκρεμότητες. Με μισό ακίνητο θα μετρούσαμε μισή οθόνη.
function pick(o: Record<string, unknown>, keys: string[]): Record<string, unknown> {
  return Object.fromEntries(keys.filter(k => k in o).map(k => [k, o[k]]));
}
const OVERVIEW_PROPERTY = {
  id: 'p0', user_id: 'u1', name: 'Στούντιο Κουκάκι', prop_type: 'Διαμέρισμα',
  address: 'Δημητρακοπούλου 12, Αθήνα', postal_code: '11741', sqm: 42, ownership: '100',
  value: 185000, obj_value: 96000, purchase_price: 148000, purchase_date: '2019-04-18',
  target_rent: 620, insurance_amount: 180, insurance_company: 'Παράδειγμα ΑΕ',
  insurance_expiry: '2027-03-31', pea_class: 'D', year_built: 1972, atak: '01234567890123',
  floor: 3, heating: 'Αυτόνομη', parking_spaces: 0, storage_sqm: 5, bedrooms: 1,
  rental_mode: 'long_term', client_id: null, co_owners: null, notes: null,
  status_detail: 'rented', created_at: '2019-04-18T00:00:00Z',
  // ΤΑ ΟΙΚΟΝΟΜΙΚΑ ΤΟΥ p0 ΑΠΟ ΤΗ ΓΡΑΜΜΗ ΤΟΥ ΠΑΓΚΟΥ (02.11.2026). Εδώ ήταν
  // μακροχρόνιο, ενοικιασμένο, με αξία 185.000€ και στόχο 620€, ενώ κάθε άλλη
  // σκηνή διάβαζε το ίδιο p0 βραχυχρόνιο: η Επισκόπηση έγραφε φόρο 1.012,11€ και
  // οι Αποδόσεις 1.758,04€ για το ίδιο ακίνητο, από τον πάγκο και όχι από την
  // εφαρμογή. Τώρα κατάσταση, αξίες, στόχος και τετραγωνικά είναι του p0.
  // Και ο ΕΝΦΙΑ (16/12/2026): εδώ ήταν γραμμένος 214€, ενώ η Λογιστική του ίδιου
  // p0 διάβαζε το περσινό ποσό των ρυθμίσεων (428€). Το καθαρό της κορυφής και
  // της Λογιστικής (lib/accounting/net.ts) διέφεραν από τον πάγκο, όχι από την εφαρμογή.
  ...pick(bench.rows.user_properties[0] as Record<string, unknown>,
    ['rental_mode', 'status_detail', 'value', 'obj_value', 'target_rent', 'sqm', ...(params.get('story') ? ['year_built', 'floor', 'bedrooms'] : [])]),
};
// Τα στοιχεία του ίδιου ακινήτου όπως τα διαβάζει η φόρμα: ο τύπος με τον
// κωδικό του μητρώου (lib/property/types.ts), όχι με το ελληνικό όνομα.
const PROP_EDIT = { ...OVERVIEW_PROPERTY, prop_type: 'apartment' };
// Και η λίστα των ακινήτων είναι όλο το χαρτοφυλάκιο, όπως στην εφαρμογή
// (app/dashboard/page.tsx): ο φόρος ενοικίων ενοποιείται στο σύνολο.
const OVERVIEW_PROPERTIES = [OVERVIEW_PROPERTY, ...(bench.rows.user_properties as Array<{ id: string }>).filter(p => p.id !== 'p0')];

// ═══ «ΣΗΜΕΡΑ» ΑΠΟ ΤΙΣ ΙΔΙΕΣ ΣΥΝΑΡΤΗΣΕΙΣ ΜΕ ΤΗΝ ΕΦΑΡΜΟΓΗ ═════════════════════════
// Το ακίνητο της Επισκόπησης ως μακροχρόνια μίσθωση με το μίσθωμα-στόχο του
// πάγκου: δύο ανείσπρακτοι μήνες, η δόση του μήνα στο τέλος του και οι
// προθεσμίες του ημερολογίου. Οι γραμμές βγαίνουν από το `todayActions` και το
// καθαρό από το `monthNet`, όπως στο OverviewTab· τίποτα γραμμένο με το χέρι.
const TODAY_PROP = { ...OVERVIEW_PROPERTY, rental_mode: 'long_term', status_detail: 'rented' };
const TODAY_ISO = athensToday();
const TODAY_RENT = Number(TODAY_PROP.target_rent) || 0;
const TODAY_PERIODS = (() => {
  const y = Number(TODAY_ISO.slice(0, 4)), m = Number(TODAY_ISO.slice(5, 7));
  const at = (back: number) => { const k = y * 12 + (m - 1) - back; return { y: Math.floor(k / 12), m: (k % 12) + 1 }; };
  const pad = (n: number) => String(n).padStart(2, '0');
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [2, 1, 0].map(back => {
    const p = at(back);
    return { id: `today-r${back}`, amount: TODAY_RENT, paid: false, period_year: p.y, period_month: p.m, tenant_id: 't1',
      due_date: `${p.y}-${pad(p.m)}-${back ? '01' : pad(last)}` };
  });
})();
const TODAY_ACTIONS = todayActions({
  today: TODAY_ISO,
  rentTap: rentDueThisMonth(TODAY_PERIODS, TODAY_ISO),
  lateRent: receivableLines(cashPosition({ rent: TODAY_PERIODS, payables: [], today: TODAY_ISO }).owedToMe.lines),
  agenda: buildAgenda({
    insights: [], extra: [], setup: [], today: TODAY_ISO,
    obligations: computeObligations(TODAY_PROP as never, null, [], new Date(), taxProfileOf(TODAY_PROP as never)),
  }),
  doneable: k => doneLabel(k) !== null,
});
const TODAY_NET = monthNet({ today: TODAY_ISO, lease: { monthlyRent: TODAY_RENT, start: null, end: null }, rentPeriods: TODAY_PERIODS });

// ═══ ΤΟ ΒΗΜΑ ΕΛΕΓΧΟΥ ΤΗΣ ΣΑΡΩΣΗΣ ΔΕΝ ΤΟ ΕΙΧΕ ΔΕΙ ΚΑΝΕΝΑΣ ΣΑΡΩΤΗΣ ════════════
// Η σκηνή «scan» αποδίδει μόνο τα πλακίδια: το βήμα ελέγχου εμφανίζεται ΑΦΟΥ
// ανέβει αρχείο και απαντήσει η ανάγνωση, οπότε κανένας από τους σαρωτές
// διάταξης και προσβασιμότητας δεν το είχε μετρήσει ποτέ. Εκεί ακριβώς ήταν η
// οριζόντια υπερχείλιση, τα τρία ύψη πεδίων και το «0,00€» που φωτογράφισε ο
// ιδιοκτήτης.
//
// Η σκηνή κάνει ό,τι ο χρήστης: ζωγραφίζει μια σελίδα, την περνά στο κρυφό
// πεδίο αρχείου και απαντά στην ανάγνωση με έτοιμο έγγραφο (`?doc=`), χωρίς
// δίκτυο. Η προεπιλογή είναι ο λογαριασμός ρεύματος: έχει τα περισσότερα πεδία.
const SCAN_REVIEW_DOCS: Record<string, Record<string, unknown>> = {
  bill: {
    doc_type: 'bill', title: 'Λογαριασμός ρεύματος', provider: 'Πάροχος Ενέργειας Α.Ε.', provider_afm: '090000045',
    category: 'electricity', amount: 84.5, issue_date: '2026-09-20', due_date: '2026-10-10',
    period: 'Αύγουστος 2026', kwh: 312, account_num: '123456789',
    notes: 'Λογαριασμός έναντι, περιλαμβάνει ΕΡΤ και δημοτικά τέλη.', confidence: 92,
  },
  lease: { doc_type: 'lease', title: 'Μισθωτήριο κατοικίας', tenant_name: 'Γ. Παραδειγματίδης', lease_start: '2026-10-01', lease_end: '2029-09-30', deposit: 1300, confidence: 88 },
  enfia: { doc_type: 'tax', subtype: 'enfia', title: 'Εκκαθαριστικό ΕΝΦΙΑ', provider: 'ΑΑΔΕ', tax_year: 2026, confidence: 84 },
  e2: { doc_type: 'tax', subtype: 'e2', title: 'Αναλυτική κατάσταση μισθωμάτων (Ε2)', tax_year: 2025, issue_date: '2026-06-12', confidence: 90 },
  payment: { doc_type: 'payment', title: 'Απόδειξη πληρωμής', provider: 'Πάροχος Ενέργειας Α.Ε.', category: 'electricity', amount: 84.5, issue_date: '2026-10-02', confidence: 86 },
};

function ScanReviewScene() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const doc = SCAN_REVIEW_DOCS[params.get('doc') || 'bill'] || SCAN_REVIEW_DOCS.bill;
    const orig = window.fetch.bind(window);
    window.fetch = async (url, init) => (String(url).includes('/api/anthropic')
      ? new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(doc) }] }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      : orig(url, init));
    // Μια σελίδα εγγράφου, σε καμβά: λευκό χαρτί, επικεφαλίδα, γραμμές χρεώσεων.
    const c = document.createElement('canvas');
    c.width = 620; c.height = 860;
    const g = c.getContext('2d');
    if (!g) return;
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#111111'; g.font = 'bold 26px sans-serif'; g.fillText('Λογαριασμός', 40, 70);
    g.font = '16px sans-serif';
    for (let i = 0; i < 14; i++) g.fillRect(40, 120 + i * 44, 300 + (i * 37) % 200, 10);
    c.toBlob(b => {
      const input = [...(ref.current?.querySelectorAll<HTMLInputElement>('input[type=file]') || [])].pop();
      if (!b || !input) return;
      const dt = new DataTransfer();
      dt.items.add(new File([b], 'logariasmos-revmatos-avgoustos-2026.png', { type: 'image/png' }));
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, 'image/png');
    return () => { window.fetch = orig; };
  }, []);
  return (
    <div ref={ref}>
      <Modal open onClose={() => {}} size="lg" title="Σάρωση εγγράφου">
        <DocumentScan propertyId="p0" userId="u1" properties={BENCH_PROPS} onSaved={async () => {}} onBusyChange={() => {}} onManual={() => {}} />
      </Modal>
    </div>
  );
}

const ENFIA_BENCH_FORM: EnfiaSettings = { ...ENFIA_DEFAULTS, enfiaSqm: '85', enfiaZone: '751_1500', enfiaFloor: 'second', enfiaOwnership: '100' };
function EnfiaBench({ bill }: { bill: string }) {
  const [s, setS] = useState<EnfiaSettings>(() => {
    const own = enfiaForYear(ENFIA_BENCH_FORM, 2026).estimate;
    return { ...ENFIA_BENCH_FORM, enfiaAnnual: bill === 'same' ? own.toFixed(2) : bill };
  });
  return <EnfiaPanel propertyId="p0" userId="u1" year={2026}
    enfia={{ settings: s, update: p => setS(x => ({ ...x, ...p })), loading: false, now: enfiaForYear(s, 2026) }} />;
}

const VIEWS: Record<string, () => React.ReactElement> = {
  // Τα λογιστικά γραφεία (scripts/perf-bench/firms.tsx).
  ...FIRM_VIEWS,
  // Οι μετρήσεις του διαχειριστή (scripts/perf-bench/metriseis.tsx).
  ...METRICS_VIEWS,
  ...MYDATA_VIEWS,
  // Η εισαγωγή από το myAADE, σε όλες τις καταστάσεις της. Το ίδιο το
  // παράθυρο για την επιλογή αρχείου και την προεπισκόπηση· για το «Έτοιμο» και
  // το σφάλμα αρχείου οι ίδιες οθόνες του MyaadeSteps, με σταθερά δεδομένα.
  myaade: () => <MyaadeImport userId="u1" limit={3} onUpgrade={() => {}} onClose={() => {}} onSaved={() => {}} />,
  myaadeReview: () => <MyaadeImport userId="u1" limit={3} onUpgrade={() => {}} onClose={() => {}} onSaved={() => {}}
    initialDoc={MYAADE_ACT.status === 'ok' ? MYAADE_ACT.doc : undefined} />,
  myaadeDone: () => (
    <Modal open onClose={() => {}} size="md" title="Εισαγωγή από το myAADE" footerInfo="Αναίρεση έως 31/10/2026 12:15"
      footer={<><Btn variant="ghost">Αναίρεση</Btn><Btn variant="secondary">Τέλος</Btn><Btn variant="primary">Δες τις δόσεις</Btn></>}>
      <style>{MYAADE_CSS}</style>
      <DoneView s={{ created: 1, filled: 2, enfia: { year: 2026, total: 843.2, instalments: 12 }, leftOut: 1 }} onUpgrade={() => {}} />
    </Modal>
  ),
  myaadeError: () => (
    <Modal open onClose={() => {}} size="md" title="Εισαγωγή από το myAADE">
      <style>{MYAADE_CSS}</style>
      <CenterState tone="negative" title="Δεν το αναγνωρίσαμε" info="Δεν το αναγνωρίσαμε ως πράξη ΕΝΦΙΑ του myAADE."
        action={{ label: 'Δοκίμασε άλλο αρχείο', onClick: () => {} }}>
        <span style={{ ...TT.body, color: 'var(--text-secondary)' }}>Χρειαζόμαστε την πράξη ΕΝΦΙΑ, όπως την αποθηκεύεις από το myAADE.</span>
      </CenterState>
    </Modal>
  ),
  // Η μαζική καταχώρηση: η κάρτα στο «Νέο ακίνητο», το Ε9 με τρία ακίνητα, το
  // ταβάνι των 20, το όριο του πακέτου και το λάθος έγγραφο. Η κάρτα φαίνεται
  // πλέον σε κάθε νέα καταχώρηση (10/11/2026)· η σκηνή δείχνει τη μακρύτερη
  // εκδοχή της, με ακίνητα, ώστε οι σαρωτές να κρίνουν και τη δεύτερη πρόταση.
  bulkWizard: () => <AddPropertyWizard userId="u1" onClose={() => {}} onSaved={() => {}} onBulkImport={() => {}} hasProperties />,
  // Η εισαγωγή από Excel: άδεια, με ερώτηση στήλης και έτοιμη για έλεγχο.
  sheetPick: () => <SheetImport userId="u1" limit={3} onUpgrade={() => {}} onClose={() => {}} onSaved={() => {}} />,
  sheetAsk: () => <SheetImport userId="u1" limit={5} onUpgrade={() => {}} onClose={() => {}} onSaved={() => {}} initialText={'Διεύθυνση;Ενοικιαστής;Ποσό;Έναρξη\nΣόλωνος 42;Μαρία Παπαδοπούλου;650;1/9/2025'} />,
  sheetReview: () => <SheetImport userId="u1" limit={5} onUpgrade={() => {}} onClose={() => {}} onSaved={() => {}} initialText={'Ακίνητο;Όροφος;τ.μ.;Ενοικιαστής;ΑΦΜ;Κινητό;Ενοίκιο;Εγγύηση;Έναρξη;Λήξη\nΣόλωνος 42;3;72;Μαρία Παπαδοπούλου;123456789;6900000000;650;1300;1/9/2025;31/8/2028\nΙπποκράτους 18;4;58;Νίκος Νικολάου;;6911111111;540,50;;1/1/2026;31/12/2028\nΚατάστημα Πατησίων;Ισόγειο;95;Καφέ Πλατεία ΟΕ;;;1.200;2.400;1/1/2024;'} />,
  bulkE9: () => <MyaadeImport userId="u1" limit={3} onUpgrade={() => {}} onClose={() => {}} onSaved={() => {}} initialDoc={bulkDoc(3)} />,
  bulkMany: () => <MyaadeImport userId="u1" limit={Infinity} onUpgrade={() => {}} onClose={() => {}} onSaved={() => {}} initialDoc={bulkDoc(23)} />,
  bulkPlan: () => <MyaadeImport userId="u1" limit={1} onUpgrade={() => {}} onClose={() => {}} onSaved={() => {}} initialDoc={bulkDoc(3)} />,
  bulkWrongDoc: () => <MyaadeImport userId="u1" limit={3} onUpgrade={() => {}} onClose={() => {}} onSaved={() => {}} initialFailure={wrongDoc(INCOME_TAX_REASON)} />,
  // «Σήμερα» (TodayPanel.tsx): με τις τρεις μορφές γραμμής και η ήρεμη γραμμή,
  // μέσα στο ίδιο «χαρτί» με την Επισκόπηση.
  todayActions: () => <div className="ov-root ds-money ds-flow"><TodayPanel net={TODAY_NET} month={Number(TODAY_ISO.slice(5, 7))} actions={TODAY_ACTIONS} onNavigate={() => {}} onRentPaid={() => {}} onRentDetails={() => {}} onRentLate={() => {}} onDone={() => {}} /></div>,
  todayCalm: () => <div className="ov-root ds-money ds-flow"><TodayPanel net={TODAY_NET} month={Number(TODAY_ISO.slice(5, 7))} actions={[]} onNavigate={() => {}} onRentPaid={() => {}} onRentDetails={() => {}} onRentLate={() => {}} onDone={() => {}} /></div>,
  // ΑΠΟ ΤΟ ΕΝΟΙΚΙΟ ΣΤΟ ΚΑΘΑΡΟ (charts/Waterfall.tsx) με το παράδειγμα της
  // εφαρμογής (lib/demo/sample.ts): εισπράξεις, δαπάνες, φόρος από την
  // `incomeStatement`, ΕΝΦΙΑ από τη μηχανή και καθαρό πριν από το δάνειο. Κανένα
  // ποσό με το χέρι. Στο πλάτος της σελίδας και σε στενό κουτί των 288, όπου
  // παίρνει το σχήμα δύο γραμμών. Για στιγμιότυπα, όχι στο scripts/lib/scenes.mjs.
  waterfall: () => {
    const d = demoSummary(TODAY_ISO);
    const L = NET_PARTS_LABELS;
    const fig = <NetWaterfall format={feDemo} income={{ label: L.income, amount: d.collected }}
      parts={[{ label: L.expenses, amount: d.otherCash }, { label: L.taxShareShort, full: L.tax, amount: d.statement.incomeTax }, { label: L.enfia, amount: d.enfia }]}
      net={{ label: L.net, amount: d.statement.netBeforeLoan }} />;
    return <div className="ov-root ds-money ds-flow" style={{ padding: 16, display: 'grid', gap: 32 }}>{fig}<div style={{ width: 288 }}>{fig}</div></div>;
  },
  overview: () => <OverviewTab prop={OVERVIEW_PROPERTY as never} properties={OVERVIEW_PROPERTIES as never} userId="u1" onNavigate={() => {}} tabVisible={() => true} />,
  overviewNews: () => <OverviewTab prop={OVERVIEW_PROPERTY as never} properties={OVERVIEW_PROPERTIES as never} userId="u1" onNavigate={() => {}} tabVisible={() => true} />,
  overviewFirmNotice: () => <OverviewTab prop={OVERVIEW_PROPERTY as never} properties={OVERVIEW_PROPERTIES as never} userId="u1" onNavigate={() => {}} tabVisible={() => true} />,
  overviewCorrection: () => <OverviewTab prop={OVERVIEW_PROPERTY as never} properties={OVERVIEW_PROPERTIES as never} userId="u1" onNavigate={() => {}} tabVisible={() => true} />,
  // Ο απλός χώρος του ιδιώτη (lib/nav/workspace.ts): η ίδια Επισκόπηση, με τα τέσσερα πρώτα.
  overviewOwner: () => <OverviewTab prop={OVERVIEW_PROPERTY as never} properties={OVERVIEW_PROPERTIES as never} userId="u1" onNavigate={() => {}} tabVisible={() => true} simple />,
  // Ο ιδιώτης με ένα νοικιασμένο διαμέρισμα: οι 12 μήνες με ανείσπρακτες δόσεις.
  overviewRented: () => { const own = OVERVIEW_PROPERTIES.filter(p => p.id === 'p1'); return <OverviewTab prop={own[0] as never} properties={own as never} userId="u1" onNavigate={() => {}} tabVisible={() => true} simple />; },
  // myDATA στην Επισκόπηση: χωρίς σύνδεση (κάρτα) και με σύνδεση (γραμμή).
  mydataOverviewNone: () => <OverviewTab prop={OVERVIEW_PROPERTY as never} properties={OVERVIEW_PROPERTIES as never} userId="u1" onNavigate={() => {}} tabVisible={() => true} />,
  mydataOverviewConnected: () => <OverviewTab prop={OVERVIEW_PROPERTY as never} properties={OVERVIEW_PROPERTIES as never} userId="u1" onNavigate={() => {}} tabVisible={() => true} />,
  portfolio: () => <PortfolioTab properties={bench.properties} userId="u1" onSelectProperty={() => {}} onChangeStatus={() => {}} />,
  cash: () => <CashHero cash={cash} showIncome onNavigate={() => {}} onRecordRent={() => {}} />,
  rent: () => <RentReceived onClose={() => {}} lines={lines} supabase={supabase} propertyId={null} tenantId={null} leaseViaBank today="2026-08-23" onSaved={() => {}} />,
  inbox: () => <InboundInbox propertyId="p0" userId="u1" propertyName="Ακίνητο 1" onFiled={() => {}} />,
  inboxAuto: () => <InboundInbox propertyId="p0" userId="u1" propertyName="Ακίνητο 1" onFiled={() => {}} />,
  providers: () => <ProvidersAdmin />,
  ledger: () => <ExpenseLedger propertyId="p0" userId="u1" />,
  // Η ΚΑΡΤΕΛΑ ΟΛΟΚΛΗΡΗ, ΟΧΙ ΜΟΝΟ ΤΟ ΒΙΒΛΙΟ. Η σκηνή «ledger» αποδίδει σκέτο το
  // ExpenseLedger, οπότε η σειρά καρτελών, η γραμμή τράπεζας και η κύρια
  // ενέργεια δεν μετρήθηκαν ποτέ από κανέναν έλεγχο: ό,τι ζει στο TabFinances
  // ήταν αόρατο στον πάγκο. Εδώ μπαίνει το πραγματικό κέλυφος.
  finances: () => <TabFinances propertyId="p0" userId="u1" propertyName="Στούντιο Κουκάκι" onScan={() => {}} />,
  checklist: () => <TabChecklist propertyId="p0" userId="u1" />,
  // Με `str` όλα τα ακίνητα του λογαριασμού, ίδιου τύπου: ο κανόνας των τριών βραχυχρόνιων τα μετρά όλα.
  compare: () => <TabComparison properties={(params.get('str') ? (bench.rows.user_properties as object[]).map(p => ({ ...p, prop_type: 'apartment' })) : comparePair) as never} userId="u1" />,
  loan: () => <LoanScene />,
  // ══ Η ΣΥΜΒΟΥΛΕΥΤΙΚΗ ΔΑΝΕΙΟΥ ΔΕΝ ΕΙΧΕ ΜΕΤΡΗΘΕΙ ΠΟΤΕ ══════════════════════
  // Η σκηνή «loan» στήνει ΜΟΝΟ τον υπολογιστή. Ολο το υπόλοιπο της καρτέλας —
  // η ανάλυση σεναρίου, η πιθανότητα έγκρισης, η σύγκριση τραπεζών, τα κρατικά
  // προγράμματα, ο οδηγός — δηλαδή το μεγαλύτερο και πιο σύνθετο κομμάτι της
  // εφαρμογής, δεν το άνοιγε καμία σάρωση: ούτε η διάταξη, ούτε ο κάθετος
  // χώρος, ούτε η στοίχιση χειριστηρίων, ούτε η προσβασιμότητα.
  loanAdvisor: () => <TabLoan propertyId="p0" userId="u1" propertyValue={185000} propertySqm={78} propertyYearBuilt={1998} />,
  pricing: () => <TabPricing propertyId="p0" userId="u1" propertyName="Στούντιο Κουκάκι" propertySqm={42} />,
  bills: () => <TabBills propertyId="p0" userId="u1" />,
  // Ακίνητο χωρίς κανένα συμβόλαιο: και οι οκτώ κατηγορίες στη σειρά «Πρόσθεσε».
  // Για στιγμιότυπα, όχι στο scripts/lib/scenes.mjs.
  billsEmpty: () => <TabBills propertyId="p9" userId="u1" />,
  // «ΤΑΙΡΙΑΖΕΙ ΜΕ ΤΟ ΕΚΚΑΘΑΡΙΣΤΙΚΟ» (21/12/2026): ο πίνακας ΕΝΦΙΑ με φετινό ποσό
  // ΚΑΙ φόρμα εκτίμησης. Το ποσό του `enfiaSame` είναι η εκτίμηση της ίδιας της
  // μηχανής για τη φόρμα, οπότε η σκηνή δείχνει «Ίδιο ποσό»· το `enfiaDiffer`
  // έχει άλλο ποσό εκκαθαριστικού. Για στιγμιότυπα, όχι στο scripts/lib/scenes.mjs.
  enfiaSame: () => <EnfiaBench bill="same" />,
  enfiaDiffer: () => <EnfiaBench bill="264.4" />,
  // Το σύνολο του ΑΦΜ γραμμένο στο πεδίο του ακινήτου: ουδέτερη πρόταση, όχι «Διαφέρει».
  enfiaTotal: () => <EnfiaBench bill="612.9" />,
  budget: () => <BillsBudget propertyId="p0" userId="u1" />,
  budgetPro: () => <BillsBudget propertyId="p0" userId="u1" profileType="professional" />,
  contacts: () => <TabContacts propertyId="p0" userId="u1" />,
  // Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ (Ε9): η οθόνη χωρίς ακίνητο, πάνω στο χαρτί σχεδίου. Για
  // στιγμιότυπα (`?c=e9onboard`)· όχι στο scripts/lib/scenes.mjs.
  e9onboard: () => <E9Onboard userId="u1" limit={3} onUpgrade={() => {}} onDone={() => {}} />,
  // ΚΕΦΑΛΙΔΑ ΚΑΙ ΚΕΝΗ ΣΕΛΙΔΑ (`?c=emptyPage`): το PageTitle και το EmptyState
  // `page`, όπως τα δείχνει η Απόδοση σε ακίνητο χωρίς μίσθωση. Για στιγμιότυπα
  // του πλέγματος· όχι στο scripts/lib/scenes.mjs.
  emptyPage: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <PageTitle title="Απόδοση" sub="Κενό · χωρίς μίσθωση δεν υπολογίζεται απόδοση" />
      <EmptyState page title="Γιατί δεν υπάρχει απόδοση"
        icon={<svg aria-hidden="true" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M3 3v18h18" /><path d="m7 15 4-4 3 3 5-6" /></svg>}
        hint="Η απόδοση μετρά ό,τι αποδίδει το ακίνητο από μίσθωση. Όταν δηλώσεις μίσθωση, η καρτέλα υπολογίζει με τα πραγματικά έσοδα και τις δαπάνες του έτους."
        points={['Καθαρή απόδοση του έτους', 'Έσοδα και δαπάνες ανά μήνα', 'Σύγκριση με το προηγούμενο έτος']}
        action={<Btn variant="secondary">Δήλωση μίσθωσης</Btn>} />
    </div>
  ),
  wizard: () => <AddPropertyWizard userId="u1" onClose={() => {}} onSaved={() => {}} />,
  // Ο πρώτος ενοικιαστής σε μία οθόνη, από την πρώτη ματιά και την Επισκόπηση.
  tenantQuick: () => <NewTenantQuick userId="u1" property={{ id: 'p0', name: 'Σόλωνος 42', prop_type: null, target_rent: 650 }} onClose={() => {}} onSaved={() => {}} onFull={() => {}} />,
  // Η ΟΘΟΝΗ ΤΟΥ ΑΚΙΝΗΤΟΥ: τα στοιχεία του, όπως ανοίγουν από το «Επεξεργασία
  // στοιχείων» της μπάρας, στις τρεις καρτέλες τους.
  propEdit: () => <AddPropertyWizard userId="u1" onClose={() => {}} onSaved={() => {}} existing={PROP_EDIT as never} />,
  propEditBasics: () => <AddPropertyWizard userId="u1" onClose={() => {}} onSaved={() => {}} existing={PROP_EDIT as never} focus="basics" />,
  propEditMoney: () => <AddPropertyWizard userId="u1" onClose={() => {}} onSaved={() => {}} existing={PROP_EDIT as never} focus="rent" />,
  roi: () => <TabRentROI propertyId="p0" userId="u1" propertyValue={(bench.rows.user_properties[0] as { value: number }).value} />,
  // ═══ ΟΙ ΚΛΕΙΔΩΜΕΝΕΣ ΕΝΟΤΗΤΕΣ ΔΕΝ ΜΕΤΡΗΘΗΚΑΝ ΠΟΤΕ ═══════════════════════════
  // Ολες οι σκηνές τρέχουν με τις προεπιλογές των στηριγμάτων, δηλαδή
  // `plan = 'free'` και `profileType = 'individual'`. Στην Αποδοση αυτό κόβει
  // δύο ολόκληρες ενότητες, την Επενδυτική ανάλυση και την Αναλυση
  // ευαισθησίας, μαζί με τα χειριστήρια «Ορίζοντας ανατοκισμού» και «Ορίζοντας
  // κατοχής», τα τέσσερα MetricTile του IRR και τον πίνακα παραδοχών. Καμία
  // σάρωση δεν τα είχε δει ΠΟΤΕ: μετρούσαμε τη μισή καρτέλα και το λέγαμε
  // «καθαρή». Το ίδιο ισχύει για τη Λογιστική με το ημερολόγιο άρθρων.
  //
  // Οι δύο σκηνές δεν αντικαθιστούν τις ελεύθερες: ΚΑΙ ΟΙ ΔΥΟ καταστάσεις
  // υπάρχουν σε πραγματικούς χρήστες, οπότε και οι δύο μετριούνται.
  'roi-pro': () => <TabRentROI propertyId="p0" userId="u1" propertyValue={185000} profileType="professional" legalForm="company" plan="agency" />,
  'accounting-sole': () => <TabAccounting propertyId="p0" userId="u1" profileType="professional" legalForm="sole_trader" plan="agency" />,
  'accounting-pro': () => <TabAccounting propertyId="p0" userId="u1" profileType="professional" legalForm="company" plan="agency" />,
  // Η ΛΟΓΙΣΤΙΚΗ ΤΟΥ «ΙΔΙΟΚΤΗΤΗ+» (24/11/2026). Από εδώ ο ιδιώτης βρίσκει την
  // εισαγωγή κινήσεων τράπεζας, χωρίς τον επαγγελματικό τρόπο. Στο p1, που
  // έχει μισθωτή και ανεξόφλητα ενοίκια για να ταιριάξουν. Με τον δικό της
  // ToastHost: το «Καταχώρηση όλων» λέει τι έγραψε και δίνει αναίρεση εκεί.
  'accounting-owner': () => <><TabAccounting propertyId="p1" userId="u1" plan="owner" /><ToastHost /></>,
  // ΣΤΟ p1, ΟΧΙ ΣΤΟ p0. Το p0 είναι βραχυχρόνιο (`short = i % 4 === 0`) και δεν
  // έχει μισθωτή: η σκηνή απέδιδε την ΚΕΝΗ κατάσταση και η κάρτα ενοικιαστή —
  // με τη λωρίδα μεγεθών και τις κομμένες ετικέτες της — δεν είχε δει σαρωτή ποτέ.
  tenant: () => <TabTenant propertyId="p1" userId="u1" onStartHandover={() => {}} />,
  scan: () => (
    <Modal open onClose={() => {}} size="lg" title="Σάρωση εγγράφου">
      {/* `&bulk=1`: και η πέμπτη επιλογή, «Πολλά ακίνητα από Ε9 ή ΕΝΦΙΑ», όπως στην εφαρμογή. */}
      <DocumentScan propertyId="p0" userId="u1" properties={BENCH_PROPS} onSaved={async () => {}} onBusyChange={() => {}} onManual={() => {}}
        onBulkImport={params.get('bulk') === '1' ? () => {} : undefined} />
    </Modal>
  ),
  scanReview: () => <ScanReviewScene />,
  inventory: () => <TabInventory propertyId="p0" userId="u1" />,
  // ═══ ΟΙ ΡΥΘΜΙΣΕΙΣ ΔΕΝ ΕΙΧΑΝ ΔΕΙ ΠΟΤΕ ΣΑΡΩΤΗ ══════════════════════════════
  // Καμία από τις πέντε σαρώσεις δεν τις απέδιδε, γιατί δεν υπήρχαν εδώ. Είναι
  // η καρτέλα με τα περισσότερα πεδία και τους περισσότερους διακόπτες της
  // εφαρμογής, δηλαδή ακριβώς εκεί που η στοίχιση σπάει πρώτη. Και οι δύο
  // μορφές του χρήστη, γιατί η επαγγελματική δείχνει επιπλέον ενότητες.
  settings: () => <TabSettings propertyId="p0" userId="u1" />,
  mydataSettings: () => <TabSettings propertyId="p0" userId="u1" onMydata={() => {}} />,
  settingsPro: () => <TabSettings propertyId="p0" userId="u1" profileType="professional" />,
  accounting: () => <TabAccounting propertyId="p0" userId="u1" />,
  // Η ΚΕΝΗ ΟΘΟΝΗ ΤΗΣ ΛΟΓΙΣΤΙΚΗΣ, ΣΤΙΣ ΔΥΟ ΑΚΡΕΣ ΤΗΣ. Το κύριο κουμπί της έστελνε
  // πάντα στον Ενοικιαστή, καρτέλα αόρατη σε έξι από τις επτά καταστάσεις: ο
  // χρήστης προσγειωνόταν σιωπηλά στην Επισκόπηση. Καμία σκηνή δεν την απέδιδε,
  // οπότε το λάθος δεν φαινόταν πουθενά. Το ακίνητο «p9» δεν υπάρχει στα
  // πλαστά δεδομένα, άρα η καρτέλα μένει κενή — που είναι ακριβώς το ζητούμενο.
  accountingEmpty: () => <TabAccounting propertyId="p9" userId="u1" status="vacant" />,
  accountingShort: () => <TabAccounting propertyId="p9" userId="u1" status="rent_short" />,
  calendar: () => <TabCalendar propertyId="p0" userId="u1" openTasks={3} onOpenTasks={() => {}} />,
  clients: () => <TabClients userId="u1" />,
  documents: () => <TabDocuments propertyId="p0" userId="u1" />,
  // Οι κάρτες ανταμοιβής δεν είχαν ΚΑΜΙΑ κάλυψη: η καρτέλα ζει πίσω από
  // λογαριασμό, οπότε ούτε ο σαρωτής διάταξης ούτε ο έλεγχος προσβασιμότητας
  // την είχαν δει ποτέ.
  // Η ΑΞΙΟΠΟΙΗΣΗ ΔΕΝ ΕΙΧΕ ΣΚΗΝΗ. Τέσσερις καταστάσεις ακινήτου, τέσσερις
  // διαφορετικές οθόνες· καμία δεν είχε περάσει ποτέ από σαρωτή διάταξης ή
  // από έλεγχο προσβασιμότητας: η καρτέλα ζει πίσω από λογαριασμό ΚΑΙ πίσω από
  // συγκεκριμένη κατάσταση. Μπαίνουν οι δύο πιο πλούσιες (κενό: σύγκριση επτά
  // επιλογών· ανακαίνιση: ομάδες βημάτων και προγράμματα χρηματοδότησης) και η
  // πώληση, που είναι η μόνη με πίνακα ποσών.
  plan: () => <TabPlan propertyId="p0" userId="u1" status="vacant" property={PLAN_PROPERTY} onEdit={() => {}} />,
  planReno: () => <TabPlan propertyId="p0" userId="u1" status="renovation" property={PLAN_PROPERTY} />,
  planSale: () => <TabPlan propertyId="p0" userId="u1" status="for_sale" property={PLAN_PROPERTY} />,
  // Η ΑΜΦΙΣΒΗΤΟΥΜΕΝΗ ΚΑΤΑΣΤΑΣΗ: η ερώτηση «Τι είδους εκκρεμότητα είναι» και η
  // κάρτα «Αναφορά». Ο ιδιοκτήτης τις φωτογράφισε (14/11/2026) και καμία σκηνή
  // δεν τις απέδιδε. Για στιγμιότυπα (`?c=planDispute`)· ΔΕΝ είναι ακόμη στο
  // scripts/lib/scenes.mjs: εκεί θα πρόσθετε στις καστάνιες της Νόας τη δική
  // της επιφάνεια (2.008 px² στο πρώτο κάδρο, τέσσερα χειριστήρια τηλεφώνου)
  // και η βάση ανεβαίνει μόνο με απόφαση ανθρώπου.
  planDispute: () => <TabPlan propertyId="p0" userId="u1" status="disputed" property={PLAN_PROPERTY} />,
  // ═══ ΟΙ ΡΥΘΜΙΣΕΙΣ ΔΕΝ ΕΙΧΑΝ ΠΟΤΕ ΣΚΗΝΗ ══════════════════════════════════════
  // Τα «Στοιχεία τιμολόγησης» είναι η πυκνότερη φόρμα της εφαρμογής (έντεκα
  // πεδία σε τέσσερις στήλες) και η «Επωνυμία στις αναφορές» η μόνη με ανέβασμα
  // αρχείου δίπλα σε πεδία. Καμία από τις δύο δεν είχε περάσει ποτέ από σαρωτή
  // διάταξης ή από έλεγχο προσβασιμότητας: ζουν πίσω από λογαριασμό, οπότε ούτε
  // ο πάγκος ούτε οι δημόσιες σελίδες τις έβλεπαν. Ο χρήστης τις είδε.
  billing: () => <Billing userId="u1" />,
  // Λογαριασμός → Πακέτο → Διαχείριση (scripts/perf-bench/paketa.tsx). Για στιγμιότυπα, όχι στο scenes.mjs.
  paketa: () => <PaketaScene params={params} />,
  branding: () => <ReportBranding userId="u1" plan="agency" onUpgrade={() => {}} />,
  referral: () => <TabReferral userId="u1" plan="solo" profileType="individual" />,
  referralPro: () => <TabReferral userId="u1" plan="agency" profileType="professional" />,
  modal: () => <ModalDemo />,
  modalNested: () => <ModalNestedDemo />,
  calendarDay: () => <DaySheetDemo />,
  select: () => <SelectDemo />,
};

// Το κέλυφος, όπως ακριβώς το γράφει το app/dashboard/page.tsx.
//
// ΚΑΙ Η ΜΠΑΡΑ ΜΕΣΑ, ΓΙΑΤΙ ΕΚΕΙ ΗΤΑΝ ΤΟ ΣΦΑΛΜΑ. Ο πάγκος έστηνε μόνο
// «.app-shell > .app-main > .app-content», οπότε η μπάρα δεν αποδιδόταν ποτέ
// και κανένας έλεγχος δεν την είδε. Ο χρήστης την είδε: με δεύτερη γραμμή
// (κατοικία, τετραγωνικά, διεύθυνση) το περιεχόμενό της ξεχείλιζε κάτω από το
// καρφωμένο ύψος των 64 και το κυλιόμενο περιεχόμενο περνούσε από κάτω του.
// Οι δύο γραμμές γράφονται εδώ με το ΙΔΙΟ σχήμα που γράφει η σελίδα.
// ═══════════════════════════════════════════════════════════════════════════
// Η ΜΠΑΡΑ ΕΙΝΑΙ Η ΠΡΑΓΜΑΤΙΚΗ ΜΠΑΡΑ, ΟΧΙ ΣΚΙΤΣΟ ΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΗΤΑΝ ΚΑΙ ΤΙ ΚΟΣΤΙΣΕ. Η μπάρα γραφόταν εδώ ως ωμό `innerHTML`, με ένα
// `<button style="font-size:16px;font-weight:700">` στη θέση του επιλογέα
// ακινήτου. Το πραγματικό `PropertySwitcher` όμως φοράει την κλάση
// `.topbar-switch-name`, που έχει `white-space: nowrap` και αποσιωπητικά.
//
// Αποτέλεσμα: στα 360 ο πάγκος έδειχνε έναν μακρύ τίτλο διαμερίσματος με
// διεύθυνση, όροφο και περιοχή σπασμένο σε ΠΕΝΤΕ σειρές και τη
// μπάρα να πιάνει 420 από τα 800 εικονοστοιχεία της οθόνης. Στην εφαρμογή ο
// ίδιος τίτλος κόβεται σε ΜΙΑ σειρά. Ο πάγκος δεν έδειχνε σφάλμα του προϊόντος·
// έδειχνε σφάλμα του πάγκου· θα με είχε στείλει να «διορθώσω» κάτι που
// δούλευε.
//
// ΤΩΡΑ Η ΜΠΑΡΑ ΑΠΟΔΙΔΕΤΑΙ ΜΕ REACT, ΜΕ ΤΟ ΙΔΙΟ COMPONENT. Οτι αλλάζει στο
// PropertySwitcher αλλάζει και εδώ, χωρίς να το θυμηθεί κανείς.
// Οι διευθύνσεις είναι προφανώς πλασματικές, όπως κάθε παράδειγμα του έργου·
// το μήκος του πρώτου τίτλου μένει, γιατί αυτό δοκιμάζει την αποκοπή.
const BENCH_PROPS = [
  { id: 'p0', name: 'Διαμέρισμα Σόλωνος 42, τρίτος όροφος, κέντρο Αθήνας', status: params.get('story') ? 'Μακροχρόνια μίσθωση' : 'Βραχυχρόνια μίσθωση', address: 'Οδός Παραδείγματος 12, Αθήνα' },
  { id: 'p1', name: 'Στούντιο στο κέντρο', status: 'Μακροχρόνια μίσθωση', address: 'Σόλωνος 44, Αθήνα' },
];

function BenchTopbar() {
  const [id, setId] = useState('p0');
  return (
    <header className="app-topbar has-bnav">
      <button className="nav-toggle" aria-label="Μενού">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
      </button>
      {/* ΜΙΑ ΣΕΙΡΑ (10/12/2026): η κατάσταση είναι ο υπότιτλος του επιλογέα και
          το μενού της ζει στο πάνελ του, όπως στη σελίδα. */}
      {/* Στο Χαρτοφυλάκιο η μπάρα λέει «Όλα τα ακίνητα», όπως η σελίδα. */}
      {which === 'portfolio'
        ? <div className="topbar-main topbar-scope"><span className="topbar-switch-name">Όλα τα ακίνητα</span></div>
        : <div className="topbar-main">
            <PropertySwitcher items={BENCH_PROPS} activeId={id} onSelect={setId} onAdd={() => {}} canAdd
              subtitle={BENCH_PROPS.find(p => p.id === id)?.status} footer={() => null} />
          </div>}
      <NewsChip userId="u1" onNavigate={() => {}} />
      <button aria-label="Αναζήτηση" className="topbar-search" style={{ display: 'flex', alignItems: 'center', gap: 8, height: T.h.md, padding: '0 10px 0 12px', borderRadius: T.radius.modal, border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', flexShrink: 0 }}>
        <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
        <span className="desktop-only" style={{ fontSize: 11, fontFamily: T.font.mono, color: 'var(--text-tertiary)', border: '1px solid var(--border-subtle)', borderRadius: 6, padding: '1px 5px' }}>Ctrl K</span>
      </button>
    </header>
  );
}

// ═══ ΚΑΙ Η ΚΑΤΩ ΠΛΟΗΓΗΣΗ (02/11/2026) ════════════════════════════════════
// Ο πάγκος δεν απέδιδε ποτέ την `.bottom-nav`, οπότε κάθε στιγμιότυπο τηλεφώνου
// έδειχνε περιεχόμενο εκεί όπου στην εφαρμογή κάθεται η μπάρα· και ο έλεγχος
// της Νόας μετρούσε το κουμπί πάνω σε κάτι που δεν φαίνεται. Ιδια λίστα
// (shell/BottomNav.tsx) με τη σελίδα· το CSS την κρύβει πάνω από τα 768, όπως και εκεί.
function BenchBottomNav() {
  return (
    <BottomNav ids={[BOTTOM_FIXED[0], BOTTOM_FIXED[1], 'finances']} nav="overview" label="Κύρια πλοήγηση" tabName={navLabel}
      onNav={() => {}} onScan={() => {}} onMore={() => {}} scanLabel="Σάρωση" moreLabel="Περισσότερα"
      moreTitle="Περισσότερα" moreBadge={false} moreOpen={false} />
  );
}

const shell = document.createElement('div');
// Η πύλη του λογιστή αποδίδεται γυμνή, όπως τη σερβίρει η διαδρομή της (δες
// FIRM_PORTAL_SCENES στο firms.tsx): χωρίς μπάρα ακινήτου, χωρίς κάτω πλοήγηση.
const portal = FIRM_PORTAL_SCENES.has(which);
if (portal) {
  // Η ΚΛΑΣΗ `.app-content` ΜΕΝΕΙ ΓΙΑ ΤΟΥΣ ΣΑΡΩΤΕΣ, ΧΩΡΙΣ ΤΑ ΓΕΜΙΣΜΑΤΑ ΤΗΣ. Οι
  // σαρωτές περιμένουν και μετρούν μέσα της· τα κενά και το ύψος της όμως είναι
  // του κελύφους του πίνακα και η πύλη δεν τα έχει. Το δάπεδο αφής της το έχει
  // και η πύλη, με την `.po-floor`.
  shell.className = 'app-content bench-portal';
  shell.setAttribute('style', 'padding:0;margin:0;height:100dvh;overflow-y:auto;display:block');
  document.body.appendChild(shell);
} else {
  shell.className = 'app-shell';
  shell.innerHTML = '<main class="app-main"><div class="bench-topbar"></div><div class="app-content"></div></main><div class="bench-bottomnav"></div>';
  document.body.appendChild(shell);
  createRoot(shell.querySelector('.bench-topbar') as HTMLElement).render(<BenchTopbar />);
  createRoot(shell.querySelector('.bench-bottomnav') as HTMLElement).render(<BenchBottomNav />);
}
const host = portal ? shell : shell.querySelector('.app-content') as HTMLElement;

// ═══ ΑΓΝΩΣΤΗ ΣΚΗΝΗ: ΦΩΝΑΖΕΙ, ΔΕΝ ΓΥΡΝΑΕΙ ΣΙΩΠΗΛΑ ΣΤΟ ΧΑΡΤΟΦΥΛΑΚΙΟ ═══════════
//
// Εγραφε `VIEWS[which] || VIEWS.portfolio`. Μια σκηνή γραμμένη λάθος στον
// σαρωτή, ή γραμμένη εκεί πριν προστεθεί εδώ, απέδιδε ΤΟ ΧΑΡΤΟΦΥΛΑΚΙΟ: ο
// σαρωτής μετρούσε την ίδια οθόνη ξανά και ξανά και έβγαινε πράσινος για
// καρτέλες που δεν είχε ανοίξει ποτέ. Το ίδιο αρχείο κρατάει ήδη σημείωση για
// σκηνή που έβγαινε ΚΕΝΗ και έδινε «πράσινο» επειδή σε κενή σελίδα δεν υπάρχει
// τίποτα κομμένο. Η σιωπηλή επιστροφή είναι η ίδια παγίδα με άλλο ρούχο.
const View: () => React.ReactElement = VIEWS[which] || (() => (
  <div data-bench-unknown={which} style={{ padding: 24, fontFamily: T.font.sans, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
    ΑΓΝΩΣΤΗ ΣΚΗΝΗ «{which}». Πρόσθεσέ την στο VIEWS του scripts/perf-bench/mobile.tsx.
  </div>
));
window.__t.start = performance.now();
// Η Νόα ζει στον πίνακα του ιδιοκτήτη· η πύλη του λογιστή δεν την έχει.
const withNoa = params.get('noa') === '1' && !portal;
// Ο ΣΤΟΙΧΕΙΟΘΕΤΗΣ ΤΗΣ ΕΦΑΡΜΟΓΗΣ ΜΠΑΙΝΕΙ ΚΑΙ ΕΔΩ, όπως στο app/dashboard/page.tsx:
// αλλιώς οι σαρωτές θα μετρούσαν κείμενο που ο χρήστης δεν βλέπει ποτέ έτσι.
// Και ο υποδοχέας επιβεβαίωσης, όπως στο app/layout.tsx: χωρίς αυτόν το «Να
// φύγουν οι αλλαγές;» του οδηγού (19/10/2026) δεν θα εμφανιζόταν ποτέ εδώ.
const scene = withNoa
  ? <><Typesetter /><JustifyPolish /><View /><ConfirmHost /><PropertyAssistant propertyId={params.get('noaProp') || 'p1'} userId="u1" propContext={{ name: params.get('noaName') || 'Ακίνητο 2' }} onNavigate={() => {}} onScan={() => {}} assistantLocked={params.get('locked') === '1'} /></>
  : <><Typesetter /><JustifyPolish /><View /><ConfirmHost /></>;
// ═══ Η ΑΓΓΛΙΚΗ ΕΦΑΡΜΟΓΗ (`&lang=en`) ═════════════════════════════════════════
// Οπως τη στήνει το app/dashboard/layout.tsx για όποιον διάλεξε English: η
// ρίζα λέει `lang="en"`, ο πάροχος δίνει τη γλώσσα και τα λεξικά κατεβαίνουν
// πριν από την πρώτη απόδοση, όπως στο `withAppEn` των καρτελών. Χωρίς την
// παράμετρο ο πάγκος αποδίδει ό,τι απέδιδε, ίδιο ως το byte.
if (params.get('lang') === 'en') {
  document.documentElement.lang = 'en';
  const keys: AppEnKey[] = ['shell', 'settings', 'overview', 'expenses', 'tenants', 'errors', 'contracts', 'budget', 'myaade', 'wizard', 'enfia'];
  void Promise.all(keys.map(loadAppEn)).then(() =>
    createRoot(host).render(<AppLocaleProvider locale="en">{scene}</AppLocaleProvider>));
} else {
  createRoot(host).render(scene);
}
requestAnimationFrame(() => { window.__t.firstPaint = performance.now(); });

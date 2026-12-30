// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΦΑΡΜΟΓΗ ΣΕ ΔΥΟ ΓΛΩΣΣΕΣ: ΤΑ ΕΛΛΗΝΙΚΑ ΜΕΝΟΥΝ ΙΔΙΑ, ΤΑ ΑΓΓΛΙΚΑ ΕΙΝΑΙ ΑΓΓΛΙΚΑ
// ─────────────────────────────────────────────────────────────────────────
// Αποδίδει κομμάτια του κελύφους (lib/i18n/appEn.tsx) τρεις φορές: χωρίς
// πάροχο (όπως πριν), με πάροχο «el» και με πάροχο «en». Οι δύο πρώτες
// πρέπει να είναι ΙΔΙΕΣ ως το byte· η τρίτη να μην έχει ελληνικό γράμμα
// έξω από ό,τι έγραψε ο χρήστης και το «Ελληνικά» του επιλογέα.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppLocaleProvider, loadAppEn } from '@/lib/i18n/appEn';
import { appLocale, isAppPath, metaLocale, msgLocale, LOCALE_META_KEY, MSG_LOCALE_META_KEY } from '@/lib/i18n/locale';
import { signupData } from '@/lib/auth/signupConsent';
import { SAY, dbReason, failed as failedEl } from '@/lib/core/dbError';
import { BY_CODE_EN, SAY_EN, failedEn } from '@/lib/i18n/en/app/errors';
import PropertySwitcher from './components/PropertySwitcher';
import { CommandPalette } from './components/CommandPalette';
import LanguageSetting from './components/LanguageSetting';
import MsgLanguageSetting from './components/MsgLanguageSetting';
import AgendaPanel from './components/AgendaPanel';
import CashHero from './components/CashHero';
import RentTap from './components/RentTap';
import StartPanel from './components/StartPanel';
import E9Onboard from './components/E9Onboard';
import ExpenseCompare from './components/ExpenseCompare';
import { CATEGORIES } from '@/lib/expenses/taxonomy';
import { CATEGORY_EN } from '@/lib/i18n/en/app/categories';
import { EXPENSES_EN } from '@/lib/i18n/en/app/expenses';
import type { Spend } from '@/lib/expenses/compare';
import { computeInsights, type InsightInput } from '@/lib/insights/engine';
import { computeObligations } from './components/obligations';
import { INSIGHTS_EN, OBLIGATIONS_EN } from '@/lib/i18n/en/app/overview';
import type { AgendaItem } from '@/lib/home/agenda';
import type { CashPosition } from '@/lib/home/cash';
import type { StartPanelState } from '@/lib/home/start';
import { useAppEn } from '@/lib/i18n/appEn';
import { TenantSummary } from './components/TabTenant';
import { PaymentsView, DepositView } from './components/TabTenantMoney';
import { DashboardView, CommView, LegalTaxView, DamagesView, MaintenanceView } from './components/TabTenantCare';
import { RenewalView } from './components/TabTenantMoney';
import type { PropertyRentTax } from '@/lib/facts/rentTax';
import { PaymentBars, MissingCriticalBar, FilePickRow, leaseAlerts } from './components/TabTenantParts';
import { ServicesEditor } from './components/TabTenantHelpers';
import { PeaLeaseNotice } from './components/PeaLeaseNotice';
import RentReceived from './components/RentReceived';
import { TENANTS_EN } from '@/lib/i18n/en/app/tenants';
import { TENANT_FIELDS } from '@/lib/property/fields';
import { PAY_METHODS } from './components/TabTenantTypes';
import { ID_DOCS } from './components/TabTenantHelpers';
import type { Tenant, RentPayment } from './components/TabTenantTypes';
import type { FieldDecision } from '@/lib/property/fields';
import type { CashLine } from '@/lib/home/cash';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ACCOUNTING_EN } from '@/lib/i18n/en/app/accounting';
import { yearReady, type YearReadyInput } from '@/lib/accounting/yearReady';
import { requirementsFor, LEGAL_FORMS } from '@/lib/accounting/dossier';
import { STATUSES } from '@/lib/property/status';
import { YearReadyMeter, YearReadySkeleton } from './components/YearReadyMeter';
import { useYearFile } from './components/YearReadyCard';
import MeetingPackCard from './components/MeetingPackCard';
import E2PrefilledImport from './components/E2PrefilledImport';
import { EditDetailsLink } from './components/EditDetailsLink';
import { AccountingReadFailed, AccountingStart } from './components/TabAccounting';
import { reconcilePrefilled, type AppLeaseLine } from '@/lib/billing/e2Reconcile';
import type { AadeE2Row } from '@/lib/tax/aadeE2';
import { incomeStatement } from '@/lib/accounting/statement';
import { CashFlowFold, TrialBalanceFold } from './components/accounting/AdvancedTools';
import { CALENDAR_EN } from '@/lib/i18n/en/app/calendar';
import { ENFIA_EN } from '@/lib/i18n/en/app/enfia';
import { CATEGORIES as CAL_CATEGORIES, STATUSES as CAL_STATUSES, PRIORITIES as CAL_PRIORITIES, RECURRING_OPTIONS, EMPTY_FORM } from './components/calendar/model';
import { PAST_LABEL } from '@/lib/calendar/pastState';
import { ENFIA_FLOOR_LABEL } from '@/lib/billing/enfiaFloors';
import { enfiaAgeChoices } from '@/lib/billing/enfia';
import { EventCard } from './components/calendar/EventCard';
import { EventModal } from './components/calendar/EventModal';
import { SubscribeModal } from './components/calendar/SubscribeModal';
import { DaySheet } from './components/calendar/MonthView';
import CalendarFeedRow from './components/CalendarFeedRow';
import { NOA_EN } from '@/lib/i18n/en/app/noa';
import { suggestedOpeners, greeting as noaGreeting, type OpenerContext } from '@/lib/assistant/openers';
import { AssistantSettings } from './components/assistant/AssistantSettings';
// Φάση 10: Φάκελος ακινήτου και Δάνειο
import { FolderBrowser, type BrowserFile } from './components/archive/FolderBrowser';
import { ArchiveFilters, ActiveFilterTags, type FilterFacet } from './components/archive/ArchiveFilters';
import { archiveShowMap } from './components/archive/useArchiveShow';
import { MonthGroups, MissingRow } from './components/archive/MonthGroups';
import { folderTree, NO_PROVIDER, NO_YEAR, PHOTOS } from '@/lib/archive/tree';
import { KINDS as ARCHIVE_KINDS } from '@/lib/archive/naming';
import { ARCHIVE_CATEGORIES } from '@/lib/billing/documents';
import { ARCHIVE_FOLDERS } from '@/lib/archive/folders';
import { PHOTO_CATEGORIES } from '@/lib/billing/scanPrompt';
import { SavedLoans } from './components/loan/SavedLoans';
import { Scenarios } from './components/loan/calc/Scenarios';
import DocChecklist from './components/DocChecklist';
import ApprovalPanel from './components/ApprovalPanel';
import { fmtEur, type SavedLoan, type LoanScenario } from './components/TabLoanData';
import { loanOptionsEn, euriborPeriodEn } from './components/loan/calc/enOptions';
import { MONTH_MEAN } from '@/lib/market/ecb';
// Φάση 11: Βραχυχρόνια, Επισκέπτες, Εξοπλισμός
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { FIXED_HOLIDAYS, recommendPrices, type PriceFactorKey } from '@/lib/pricing/dynamicPricing';
import { shortTermCashflow } from '@/lib/tax/shortTermCashflow';
import { AMA_COPY, AMA_DEACTIVATED } from '@/lib/property/ama';
import { STAY_CHANNELS, NOTE_KINDS } from '@/lib/clients/clients';
import { MSG_TEMPLATES, RETURN_DISCOUNT_PCT } from '@/lib/clients/messages';
import { AMOUNT_BASIS_LABELS } from '@/lib/clients/stayAmounts';
import { DOC_KINDS } from './components/clients/model';
import { INVENTORY_CATEGORIES, ROOM_PRESETS, CONDITIONS, STARTER_PACK, DEFAULT_MAINTENANCE, type InventoryItem } from './components/inventory/model';
import { inventoryShowMap } from './components/inventory/useInventoryShow';
import { calcAgeDisplay, warrantyStatus } from './components/inventory/calc';
import { replacementSuggestion } from '@/lib/inventory/depreciation';
import { ENERGY_MODE_LABEL } from '@/lib/property/energy';
import { MaintenanceTab } from './components/inventory/MaintenanceTab';
import { HandoverTab } from './components/inventory/HandoverTab';
import { RepairModal } from './components/inventory/RepairModal';
import { BulkImportModal } from './components/inventory/BulkImportModal';
import { InlineConditionEdit, RoomInput, ReplacementHint } from './components/inventory/Bits';
import ClientCompose from './components/ClientCompose';
import { EmailStayModal, IcalImportModal } from './components/clients/ImportModals';
import TabPricing from './components/TabPricing';
import TabInventory from './components/TabInventory';
// Φάση 12: Επαφές, Εκκρεμότητες, Αποδόσεις
import TabContacts from './components/TabContacts';
import TabChecklist from './components/TabChecklist';
import TabRentROI from './components/TabRentROI';
import TabComparison from './components/TabComparison';
import { ContactRow, CompactRow } from './components/contacts/ContactCard';
import { QuickExpenseModal, QuickCalendarModal, QRCodeModal } from './components/contacts/modals';
import { GROUPS } from './components/contacts/model';
import { CONTACT_FIELDS } from '@/lib/property/fields';
import { ItemModal } from './components/checklist/ItemModal';
import { ItemRow } from './components/checklist/ItemRow';
import { TemplateModal } from './components/checklist/TemplateModal';
import { TimelineView } from './components/checklist/TimelineView';
import { ReceiptScanModal } from './components/checklist/ReceiptScanModal';
import { ExportMenu } from './components/checklist/Bits';
import SmartSuggestions from './components/SmartSuggestions';
import { TEMPLATES, ITEM_TAGS, RECURRING_OPTIONS as TASK_RECURRING } from './components/checklist/model';
import { TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES } from '@/lib/checklist/taxonomy';
import { LeversSection, SourcesCard } from './components/roi/ClosingSections';
import { GradeLine } from './components/roi/Bits';
import { SensitivitySection } from './components/roi/InvestSections';
import { HistorySection } from './components/roi/MarketSections';
import { sensitivityScenarios, SENSITIVITY_DEFS } from './components/roi/model';
import { GLOSSARY } from '@/lib/market/glossary';
import { BENCHMARKS } from '@/lib/market/greekMarket';
import { yieldCostParts, MODELLED_COST_KINDS } from '@/lib/facts/yield';
import { SPITI_MOU, SPITI_MOU_FUNDING } from '@/lib/loans/recommend';
import { fe, fpRate } from '@/lib/core/format';
import { ACCOUNTANT_EN } from '@/lib/i18n/en/app/accountant';
import { gapsOf, readinessOf, aadeStateLabel, type AadeState, type ClientCounts } from '@/lib/data/accountant';
import { reasonText, ENTRY_LABEL, ACTION_LABEL, ROLE_HINT } from '@/lib/data/firms';
import { ROLE_LABEL } from '@/lib/data/firmRoles';
import { KIND_LABEL } from '@/lib/data/firmWords';
import { INVITE_STATUS_LABEL } from '@/lib/data/accountantInvites';
import { ASK_CHANNEL_LABEL } from '@/lib/accountant/ask';
import { EXPORT_FORMATS } from '@/lib/accounting/exportFormats';
import { lastMove } from '@/app/accountant/bulk';
import { PortalBar } from '@/app/accountant/Chrome';
import FirmTermsCheck from '@/app/accountant/workspace/FirmTerms';
import SecondStep from '@/app/accountant/workspace/SecondStep';
import RequestSheet from '@/app/accountant/workspace/RequestSheet';
import BulkInvite from '@/app/accountant/workspace/BulkInvite';
import FirmEntry from '@/app/accountant/workspace/FirmEntry';
import FirmView from '@/app/accountant/workspace/FirmView';
import { AccessibilitySettings } from './components/AccessibilitySettings';
import WeeklyDigestSetting from './components/WeeklyDigestSetting';
import InboundAddress from './components/InboundAddress';
import NotificationSettings from './components/NotificationSettings';
import WriteToUs from './components/WriteToUs';
import { AccountantAccess } from './components/TabSettings';
import { AccountantChoice } from './components/FirmAccess';
import { activityEn } from './components/ActivityLog';
import { activityLabel } from '@/lib/activity';
import { SETTINGS_EN } from '@/lib/i18n/en/app/settings';
import { ENABLE_REASONS } from '@/lib/push/enable';
import { parseQuickAdd } from '@/lib/calendar/quickAdd';
// Φάση 13: Σχεδιασμός, Χαρτοφυλάκιο, συνεργάτες, υπόλοιπος Λογαριασμός
import TabPlan from './components/TabPlan';
import PortfolioTab from './components/PortfolioTab';
import TabReferral from './components/TabReferral';
import SecuritySettings from './components/SecuritySettings';
import ReportBranding from './components/ReportBranding';
import SettingsRoadmap from './components/SettingsRoadmap';
import SupportForm from './components/SupportForm';
import Feedback from './components/Feedback';
import PlanComparison from './components/PlanComparison';
import Billing from './components/Billing';
import { SaveNote } from './components/SettingsKit';
import { BulkActionBar } from './components/UIComponents';
import { planFor, PLAN_STATUSES, DISPUTE_KINDS, type DisputeKind } from '@/lib/property/plan';
import { LEVELS } from '@/lib/data/firms';
import { PLANS } from '@/lib/billing/plans';
import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import { RENO_39B_CAP } from '@/lib/accounting/renovation39b';
import { ANAK_CAP } from '@/lib/accounting/anakainisi2026';
import { APP_FMT } from '@/lib/i18n/en/app/format';
// Φάση 14: χρέωση και Νόα στα αγγλικά
import {
  BILLING_SCREENS_EN, SUBSCRIPTION_NOTICES, SUBSCRIPTION_NOTICES_EN, REVOKED_CHECKOUT_REFUSAL_EN,
  INVITE_ACCESS_EN, INVITE_PLAN_REFUSAL_EN, PROSTASIA_ACCESS_EN, MYDATA_ACCESS_EN,
} from '@/lib/legal/billingWords';
import { fillWords } from './components/useBillingWords';
import { testerErrorMessage, TESTER_SAY } from '@/lib/billing/billingErrors';
import { NOA_ENGLISH, wantsEnglish } from '@/lib/assistant/noaLanguage';
import { noaSystemBlocks } from './components/assistantPersona';
import { PLAN_COPY_EN as PLAN_COPY_EN14 } from '@/lib/i18n/en/plans';

let passed = 0, failed = 0;
const fails: string[] = [];
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; fails.push(name); } };

const GREEK = /[\p{Script=Greek}]/u;
/**
 * Τα σχόλια μέσα στα <style> (CSS του component) δεν είναι κείμενο της οθόνης.
 * Σάρωση με θέσεις και όχι με regex, όπως το `noScripts` του app/thema/hubs.test.ts:
 * ένα regex που κόβει ετικέτες αφήνει πάντα κάποια περίπτωση πίσω (CodeQL).
 */
const noStyles = (html: string) => {
  let out = '', i = 0;
  const low = html.toLowerCase();
  for (;;) {
    const a = low.indexOf('<style', i);
    if (a < 0) return out + html.slice(i);
    const b = low.indexOf('</style', a);
    const c = b < 0 ? -1 : low.indexOf('>', b);
    out += html.slice(i, a) + ' ';
    if (c < 0) return out;
    i = c + 1;
  }
};
/** Ό,τι σημειώνεται `lang="el"` είναι ελληνικό επίτηδες (μενού του myAADE, κείμενο προς τον ενοικιαστή). */
const noGreekMarked = (h: string) => {
  let out = '', i = 0;
  for (;;) {
    const a = h.indexOf(' lang="el"', i);
    if (a < 0) return out + h.slice(i);
    const open = h.lastIndexOf('<', a), tag = /^<(\w+)/.exec(h.slice(open))?.[1] ?? 'span';
    const gt = h.indexOf('>', a);
    // Το κλείσιμο του ΙΔΙΟΥ στοιχείου: μετρά τα εμφωλευμένα ομώνυμα (div μέσα σε div).
    let depth = 1, at = gt, end = -1;
    while (depth > 0) {
      const o = h.indexOf(`<${tag}`, at + 1), c = h.indexOf(`</${tag}>`, at + 1);
      if (c < 0) break;
      if (o >= 0 && o < c && /[\s>]/.test(h[o + tag.length + 1] ?? '')) { depth++; at = o; } else { depth--; at = c; if (!depth) end = c; }
    }
    out += h.slice(i, gt + 1);
    if (end < 0) return out;
    i = end;
  }
};
// Ό,τι έγραψε ο χρήστης (όνομα ακινήτου, ενοικιαστή, σημείωση) μένει όπως το έγραψε.
const strip = (h: string) => noGreekMarked(noStyles(h)).split('Ελληνικά').join('').split('Σπίτι Κηφισιά').join('').split('Μαρία Παπαδοπούλου').join('');

async function main() {
  // ── Ο κανόνας της γλώσσας ──────────────────────────────────────────────
  ok('το /dashboard είναι σελίδα εφαρμογής', isAppPath('/dashboard') && isAppPath('/dashboard/x') && !isAppPath('/dashboards'));
  // Φάση 8: ο χώρος του λογιστή ακολουθεί τη γλώσσα της εφαρμογής· ο δημόσιος σύνδεσμος μόνο για ανάγνωση (/accountant/[token]) μένει ελληνικός.
  ok('ο χώρος του λογιστή είναι σελίδα εφαρμογής', isAppPath('/accountant/workspace') && isAppPath('/accountant/workspace/x') && !isAppPath('/accountant/abc123') && !isAppPath('/accountant/workspaces'));
  ok('αγγλικά μόνο με ρητή επιλογή', appLocale('en') === 'en' && appLocale('el') === 'el' && appLocale(undefined) === 'el' && appLocale('fr') === 'el');
  ok('η επιλογή του λογαριασμού διαβάζεται από το δικό μας κλειδί', metaLocale({ [LOCALE_META_KEY]: 'en' }) === 'en');
  ok('το «locale» της Google ΔΕΝ είναι επιλογή', metaLocale({ locale: 'en' }) === null);
  ok('η αγγλική εγγραφή γράφει τη γλώσσα', signupData({ news: 'no' as never, locale: 'en' })[LOCALE_META_KEY] === 'en');
  ok('η ελληνική εγγραφή δεν γράφει τίποτα', !(LOCALE_META_KEY in signupData({ news: 'no' as never })));
  // ── Η γλώσσα των μηνυμάτων: επιλογή, αλλιώς γλώσσα εφαρμογής, αλλιώς ελληνικά ──
  ok('μηνύματα: η ρητή επιλογή κερδίζει', msgLocale({ [MSG_LOCALE_META_KEY]: 'el', [LOCALE_META_KEY]: 'en' }) === 'el' && msgLocale({ [MSG_LOCALE_META_KEY]: 'en' }) === 'en');
  ok('μηνύματα: χωρίς επιλογή, η γλώσσα της εφαρμογής', msgLocale({ [LOCALE_META_KEY]: 'en' }) === 'en');
  ok('μηνύματα: χωρίς τίποτα, ελληνικά', msgLocale({}) === 'el' && msgLocale(null) === 'el' && msgLocale({ [MSG_LOCALE_META_KEY]: 'fr', locale: 'en' }) === 'el');

  // ── Τα σφάλματα: ίδια αναγνώριση, αγγλική εξήγηση ─────────────────────
  ok('σφάλματα: ίδια πλήρη μηνύματα', Object.keys(SAY).sort().join() === Object.keys(SAY_EN).sort().join());
  for (const code of Object.keys(BY_CODE_EN)) ok(`σφάλμα ${code}: γνωστό και στα ελληνικά`, dbReason({ code }) !== null);
  for (const e of [{ code: '23505' }, { message: 'Failed to fetch' }, { message: 'new row violates row-level security' }, { message: 'plan_required' }, {}]) {
    const en = failedEn('The change didn’t save', e);
    ok(`σφάλμα στα αγγλικά χωρίς ελληνικό γράμμα: ${JSON.stringify(e)}`, !GREEK.test(en) && en.startsWith('The change didn’t save. '));
    ok(`σφάλμα: ο ίδιος λόγος αναγνωρίζεται και στις δύο γλώσσες: ${JSON.stringify(e)}`, (failedEl('x', e) === 'x. Δοκίμασε ξανά.') === en.endsWith(' Try again.') || 'code' in e);
  }
  for (const v of Object.values(SAY_EN)) ok(`πλήρες μήνυμα χωρίς ελληνικό γράμμα: ${v}`, !GREEK.test(v));

  await loadAppEn('shell');
  await loadAppEn('settings');
  await loadAppEn('overview');
  await loadAppEn('expenses');
  await loadAppEn('tenants');
  await loadAppEn('accounting');
  await loadAppEn('calendar');
  await loadAppEn('enfia');
  await loadAppEn('noa');
  await loadAppEn('accountant');
  await loadAppEn('archive');
  await loadAppEn('loan');
  await loadAppEn('rental');
  await loadAppEn('guests');
  await loadAppEn('inventory');
  await loadAppEn('contacts');
  await loadAppEn('checklist');
  await loadAppEn('returns');
  await loadAppEn('plan');
  await loadAppEn('portfolio');
  await loadAppEn('referral');
  await loadAppEn('account');
  await loadAppEn('billing');

  // ── Η πρώτη είσοδος από το Ε9: λίγες λέξεις, ίδιες και στα αγγλικά ─────
  {
    const SH = (await import('@/lib/i18n/en/app/shell')).SHELL_EN.empty.e9;
    ok('πρώτη είσοδος: λεξικό χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(SH)) && !GREEK.test(SH.meta('70', '1')) && !GREEK.test(SH.notFit(2)));
    const props = { userId: 'u1', limit: 3, onManual: () => {}, onUpgrade: () => {}, onDone: () => {} };
    const el = renderToStaticMarkup(createElement(E9Onboard, props));
    const en = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, createElement(E9Onboard, props)));
    const words = (h: string) => h.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length;
    ok('πρώτη είσοδος: ο τίτλος ως οκτώ λέξεις', words(el.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1] ?? 'x '.repeat(9)) <= 8);
    // ΔΥΟ ΙΣΟΤΙΜΟΙ ΔΡΟΜΟΙ (26/12/2026). Ως τότε η δοκιμή ζητούσε το «Διάλεξε αρχείο» και το
    // «Πού βρίσκω το Ε9;» στην πρώτη οθόνη και τη διεύθυνση ως τρίτη, από κάτω. Τώρα: δύο
    // κάρτες της ίδιας κλάσης, η διεύθυνση πρώτη, κανένα γεμάτο κουμπί πριν διαλέξει ο χρήστης.
    const ways = [...el.matchAll(/<button[^>]*class="e9o-row e9o-row-card"[^>]*data-way="(\w+)"/g)].map(m => m[1]);
    ok('πρώτη είσοδος: δύο ίδιες κάρτες, η διεύθυνση πρώτη και το Ε9 δεύτερο', ways.join() === 'address,e9' && el.indexOf('Γράψε τη διεύθυνση') < el.indexOf('Ανέβασε το Ε9'));
    ok('πρώτη είσοδος: ο τίτλος λέει τον σκοπό, όχι το έγγραφο', /<h1[^>]*>Το πρώτο σου ακίνητο<\/h1>/.test(el));
    ok('πρώτη είσοδος: καμία κάρτα δεν είναι δευτερεύουσα (κανένα «Δεν έχεις Ε9;», κανένα κύριο κουμπί πριν από την επιλογή)', !el.includes('Δεν έχεις Ε9') && !/<button[^>]*data-variant="primary"/.test(el));
    ok('πρώτη είσοδος: η επιλογή αρχείου του Ε9 υπάρχει στην οθόνη', /<input[^>]*type="file"/.test(el));
    ok('πρώτη είσοδος: στα αγγλικά χωρίς ελληνικό γράμμα', !GREEK.test(strip(en).replace(/<[^>]+>/g, ' ')));
    ok('πρώτη είσοδος: η γλώσσα αλλάζει από την πρώτη οθόνη', /<button[^>]*lang="en"[^>]*>English</.test(el) && /<button[^>]*lang="el"[^>]*>Ελληνικά</.test(en));
    ok('πρώτη είσοδος: ίδια δομή στις δύο γλώσσες', (el.match(/<button/g) ?? []).length === (en.match(/<button/g) ?? []).length);
  }

  // ── Φάση 13: ο Σχεδιασμός, με το περιεχόμενο του σχεδίου ──────────────
  const P13 = (await import('@/lib/i18n/en/app/plan')).PLAN_EN;
  ok('σχεδιασμός: λεξικό χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(P13)));
  const kinds13: (DisputeKind | undefined)[] = DISPUTE_KINDS.map(k => k.key);
  for (const status of PLAN_STATUSES) {
    for (const disputeKind of status === 'disputed' ? kinds13 : [undefined]) {
      const gr = planFor({ status, disputeKind, yearBuilt: 1970 })!;
      const en = P13.translate(gr);
      const words = { label: en.label, headline: en.headline, lede: en.lede, optionsTitle: en.optionsTitle, steps: en.steps, options: en.options, rules: en.rules, funding: en.funding, verify: en.verify };
      const name = `σχέδιο «${status}${disputeKind ? ` · ${disputeKind}` : ''}»`;
      ok(`${name}: όλο στα αγγλικά`, !GREEK.test(JSON.stringify(words)));
      ok(`${name}: ίδια βήματα, ίδια σειρά, ίδια πρόοδος`, en.steps.map(x => x.id).join() === gr.steps.map(x => x.id).join() && en.progress === gr.progress && en.next?.id === gr.next?.id);
      ok(`${name}: ίδιος ρόλος και ίδιες ομάδες βημάτων`, en.steps.every((x, i) => x.who === gr.steps[i].who && !!x.group === !!gr.steps[i].group));
    }
  }
  const reno13 = P13.translate(planFor({ status: 'renovation', yearBuilt: 1970 })!);
  ok('σχεδιασμός: το έτος κατασκευής φτάνει και στα αγγλικά', reno13.steps.some(x => x.detail.includes('1970')));
  ok('σχεδιασμός: το όριο της έκπτωσης φόρου από τον κώδικα', reno13.funding.some(f => f.what.includes(APP_FMT.feWhole(RENO_39B_CAP))));
  ok('σχεδιασμός: το όριο του «Ανακαινίζω» από τον κώδικα', reno13.funding.some(f => f.what.includes(APP_FMT.feWhole(ANAK_CAP))));
  ok('σχεδιασμός: κάθε είδος εκκρεμότητας στα αγγλικά', DISPUTE_KINDS.every(k => !!P13.disputeKinds[k.key]?.[0] && !!P13.disputeKinds[k.key]?.[1]));

  // ── Φάση 13: Χαρτοφυλάκιο, συνεργάτες, Λογαριασμός, πακέτα ────────────
  const PO13 = (await import('@/lib/i18n/en/app/portfolio')).PORTFOLIO_EN;
  const RF13 = (await import('@/lib/i18n/en/app/referral')).REFERRAL_EN;
  const AC13 = (await import('@/lib/i18n/en/app/account')).ACCOUNT_EN;
  const BL13 = (await import('@/lib/i18n/en/app/billing')).BILLING_EN;
  for (const [n, d] of [['χαρτοφυλάκιο', PO13], ['συνεργάτες', RF13], ['λογαριασμός', AC13], ['πακέτα', BL13]] as const) {
    ok(`${n}: λεξικό χωρίς ελληνικό γράμμα`, !GREEK.test(JSON.stringify(d)));
  }
  ok('λογιστικά γραφεία: κάθε επίπεδο με όνομα και εξήγηση', LEVELS.every(l => !!AC13.levels[l]?.[0] && !!AC13.levels[l]?.[1]));
  const day13 = AC13.daySentence({ firmId: 'f', firmName: 'Λογιστική Α', total: 3, counts: { bill: 2, document: 1 } }, AC13.days[0][1]);
  ok('λογιστικά γραφεία: η σύνοψη της μέρας στα αγγλικά', day13 === '“Λογιστική Α” recorded 2 payments and 1 document today.');
  ok('λογιστικά γραφεία: η γραμμή του ημερολογίου στα αγγλικά', AC13.logLine({ kind: 'bill', action: 'update', label: 'ΔΕΗ', fields: ['amount', 'due_date'] }) === 'Bill “ΔΕΗ” · amount and due date changed');
  ok('πακέτα: τα ονόματα από το PLAN_COPY_EN', (Object.keys(PLANS) as (keyof typeof PLANS)[]).every(id => BL13.planName(id) === PLAN_COPY_EN[id].name && AC13.planName(id) === PLAN_COPY_EN[id].name));
  ok('πακέτα: η λέξη «free» δεν γράφεται δίπλα σε πακέτο', !/\bfree\b/i.test(JSON.stringify(BL13)));
  const plansEn13 = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, createElement(PlanComparison, { profileType: 'individual', currentPlan: 'owner', paidPlan: 'free', onUpgrade: () => {} })));
  ok('πακέτα: η τιμή από τον κώδικα, όπως στα ελληνικά', plansEn13.includes(PLAN_COPY_EN.owner.name) && plansEn13.includes(fe(PLANS.owner.priceAnnual).replace(/,00€$/, '')) );
  ok('πακέτα: ο σύνδεσμος στον αγγλικό τιμοκατάλογο', plansEn13.includes('href="/en/pricing"'));
  ok('πακέτα: η δοκιμή μένει ελληνική, σημειωμένη', plansEn13.includes('lang="el"'));
  const refEn13 = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, createElement(TabReferral, { userId: 'u1', plan: 'free', profileType: 'individual' } as never)));
  // ── Φάση 14: οι λέξεις της χρέωσης στα αγγλικά, από το billingWords ─────
  ok('χρέωση: οι αγγλικές φράσεις χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify([BILLING_SCREENS_EN, SUBSCRIPTION_NOTICES_EN, REVOKED_CHECKOUT_REFUSAL_EN, INVITE_ACCESS_EN, INVITE_PLAN_REFUSAL_EN, PROSTASIA_ACCESS_EN, MYDATA_ACCESS_EN])));
  ok('χρέωση: κάθε ειδοποίηση της συνδρομής έχει αγγλικό δίδυμο με το ίδιο {date}', Object.keys(SUBSCRIPTION_NOTICES).every(k => SUBSCRIPTION_NOTICES_EN[k as keyof typeof SUBSCRIPTION_NOTICES].includes('{date}')));
  ok('χρέωση: κανένας αριθμός γραμμένος με το χέρι στις φράσεις των οθονών', !/\d/.test(JSON.stringify(BILLING_SCREENS_EN).replace(/1\.234,50€|02\/11\/2026/g, '')));
  ok('χρέωση: η λέξη «free» δεν γράφεται δίπλα σε πακέτο', !/\bfree\b/i.test(JSON.stringify(BILLING_SCREENS_EN)));
  ok('χρέωση: τα κενά γεμίζουν από τον κώδικα', fillWords(BILLING_SCREENS_EN.subscription.renews, { date: '02/11/2026' }) === 'Renews on 02/11/2026' && fillWords('{x} {y}', { x: 1 }) === '1 {y}');
  ok('χρέωση: το πακέτο χωρίς συνδρομή με το όνομα του PLAN_COPY_EN', SUBSCRIPTION_NOTICES_EN.refund.includes(`“${PLAN_COPY_EN14.free.name}”`));
  const say14 = BILLING_SCREENS_EN.subscription.testerSay;
  ok('κωδικός δοκιμαστή: αγγλικές αρνήσεις, όχι ο ελληνικός λόγος του διακομιστή', testerErrorMessage(401, { error: 'Ελληνικό' }, say14) === say14.wrong && testerErrorMessage(429, { error: 'Ελληνικό' }, say14) === say14.tooMany && testerErrorMessage(500, null, say14) === say14.server);
  ok('κωδικός δοκιμαστή: στα ελληνικά ίδια συμπεριφορά', testerErrorMessage(401, { error: 'Λάθος' }) === 'Λάθος' && testerErrorMessage(500, null) === TESTER_SAY.server);
  // ── Φάση 14: η Νόα στα αγγλικά ──────────────────────────────────────
  ok('Νόα: το μπλοκ της γλώσσας στα αγγλικά, χωρίς ελληνικό γράμμα', !GREEK.test(NOA_ENGLISH) && /Reply in clear, natural English/.test(NOA_ENGLISH));
  ok('Νόα: τα ονόματα των οθονών όπως το αγγλικό μενού', /“Account”/.test(NOA_ENGLISH) && /“Overview”/.test(NOA_ENGLISH));
  ok('Νόα: μόνο το ακριβές «en» ζητά αγγλικά', wantsEnglish('en') && !wantsEnglish('EN') && !wantsEnglish(true) && !wantsEnglish(undefined));
  const blocks14 = noaSystemBlocks([{ role: 'user', content: 'x' }], 'p');
  ok('Νόα: τα δύο ελληνικά μπλοκ δεν άλλαξαν', !!blocks14 && blocks14.length === 2 && blocks14[1].text === 'p');
  ok('συνεργάτες: οι ανταμοιβές μένουν ελληνικές και το λέει', refEn13.includes(RF13.rewardsGreek) && refEn13.includes('lang="el"') && refEn13.includes('href="/en/terms#systaseis"'));

  // ── Φάση 12: Επαφές ──────────────────────────────────────────────────
  const C12 = (await import('@/lib/i18n/en/app/contacts')).CONTACTS_EN;
  ok('επαφές: λεξικό χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(C12)));
  ok('επαφές: κάθε ομάδα και κάθε ρόλος στα αγγλικά', GROUPS.every(g => !!C12.groups[g.id] && g.roles.every(r => !!C12.roles[r.value])));
  ok('επαφές: κάθε πεδίο με όνομα και «γιατί»', CONTACT_FIELDS.every(f => !!C12.fields[f.id]?.[0] && !!C12.fields[f.id]?.[1]));

  // ── Φάση 12: Εκκρεμότητες ────────────────────────────────────────────
  const K12 = (await import('@/lib/i18n/en/app/checklist')).CHECKLIST_EN;
  ok('εκκρεμότητες: λεξικό χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(K12)));
  ok('εκκρεμότητες: κατηγορίες, προτεραιότητες, καταστάσεις, επαναλήψεις', TASK_CATEGORIES.every(c => !!K12.cats[c.id]) && TASK_PRIORITIES.every(p => !!K12.pris[p.value]) && TASK_STATUSES.every(x => !!K12.statuses[x.value]) && TASK_RECURRING.every(r => !!K12.recurs[r.value]));
  ok('εκκρεμότητες: ετικέτες στην ίδια σειρά', K12.tagNames.length === ITEM_TAGS.length);
  for (const [key, t] of Object.entries(TEMPLATES)) {
    const en = K12.tpls[key];
    ok(`πρότυπο «${key}»: αγγλικό όνομα και εργασίες στο ίδιο πλήθος`, !!en?.label && (key === 'str_specs' ? !en.items : en.items?.length === t.items.length));
  }
  ok('εκκρεμότητες: η κουκκίδα προθεσμίας στα αγγλικά', K12.obligationsCta(1) === 'Add 1 obligation' && K12.obligationsCta(3) === 'Add 3 obligations');

  // ── Φάση 12: Αποδόσεις ───────────────────────────────────────────────
  const RO12 = (await import('@/lib/i18n/en/app/returns')).RETURNS_EN;
  ok('αποδόσεις: λεξικό χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(RO12)));
  ok('αποδόσεις: το αγγλικό γλωσσάριο έχει μόνο υπαρκτούς όρους και κανέναν αριθμό', Object.entries(RO12.glossary).every(([k, v]) => k in GLOSSARY && !/\d/.test(v)));
  ok('αποδόσεις: κάθε εναλλακτική επένδυση, κάθε σενάριο, κάθε βαθμός', BENCHMARKS.every(b => !!RO12.bench[b.key]) && SENSITIVITY_DEFS.every(d => !!RO12.sensLabel[d.key]) && ['A', 'B', 'C', 'D', 'F'].every(g => !!RO12.gradeLabel[g]));
  ok('αποδόσεις: κάθε εκτιμώμενο κόστος', MODELLED_COST_KINDS.every(k => !!RO12.costKinds[k]));
  const parts12 = { recorded: 1200, stayFees: 300, modelled: 150 };
  const fe12 = (n: number) => `${n}€`;
  ok('αποδόσεις: τα κόστη με την ίδια σειρά και τα ίδια ποσά', ['1200€', '300€', '150€'].every(x => RO12.costParts(parts12, fe12).includes(x) && yieldCostParts(parts12, fe12).includes(x)));

  // ── Φάση 11: ένα κενό που έμενε έξω από το JSX γινόταν δύο ─────────────
  // Το εργαλείο της φάσης 10 έκοβε το κείμενο JSX από την πρώτη λέξη και άφηνε το
  // κενό μπροστά της έξω: «{x} {LN ? … : ' τον μήνα'}» αποδιδόταν «x  τον μήνα».
  const tsxFiles = (dir: string): string[] => readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? tsxFiles(p) : /\.tsx$/.test(f) ? [p] : [];
  });
  for (const f of tsxFiles(join(process.cwd(), 'app/dashboard/components'))) {
    const twice = readFileSync(f, 'utf8').match(/[^\s] +\{(\w+) \? \1\.\w+ : ' [^']*'\}/g) ?? [];
    ok(`χωρίς διπλό κενό στο JSX: ${f.replace(/.*components\//, '')}`, twice.length === 0);
  }

  // ── Φάση 11: Βραχυχρόνια ─────────────────────────────────────────────
  const R11 = (await import('@/lib/i18n/en/app/rental')).RENTAL_EN;
  ok('βραχυχρόνια: λεξικό χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(R11)));
  ok('βραχυχρόνια: κάθε σταθερή αργία στα αγγλικά', Object.keys(FIXED_HOLIDAYS).every(k => !!R11.holidays[k] && !GREEK.test(R11.holidays[k])));
  const factorKeys = new Set<PriceFactorKey>();
  for (const day of recommendPrices('2026-01-01', 366, { base: 100, today: '2026-01-01', bookedDates: new Set(['2026-01-03', '2026-08-14', '2026-08-16']) })) for (const f of day.factors) factorKeys.add(f.key);
  ok('βραχυχρόνια: κάθε παράγοντας έχει κλειδί και αγγλική πηγή', factorKeys.size >= 4 && [...factorKeys].every(k => !!R11.factorSource[k]));
  const cf = shortTermCashflow({ grossRevenue: 10000, platformFees: 1000, operatingExpenses: 500, municipalTax: 50, levyShortfall: 20, incomeTax: 900 } as never);
  ok('βραχυχρόνια: κάθε βήμα του καθαρού στα αγγλικά', cf.steps.length === 7 && cf.steps.every(st => !!R11.steps[st.key] && !!R11.stepNote(st.key, false, '0,5%')));
  ok('ΑΜΑ: κάθε κατάσταση στα αγγλικά', Object.keys(AMA_COPY).every(k => !!R11.amaCopy[k as keyof typeof R11.amaCopy]));
  ok('ΑΜΑ: ο αριθμός από το AMA_DEACTIVATED', R11.amaMissing(AMA_DEACTIVATED.year, '12.145').includes(`In ${AMA_DEACTIVATED.year}, 12.145 listings`));

  // ── Φάση 11: Επισκέπτες ──────────────────────────────────────────────
  const G11 = (await import('@/lib/i18n/en/app/guests')).GUESTS_EN;
  ok('επισκέπτες: λεξικό χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(G11)));
  ok('επισκέπτες: κανάλια, σχόλια, έγγραφα, βάση ποσού', STAY_CHANNELS.every(c => !!G11.channels[c]) && NOTE_KINDS.every(k => !!G11.noteKinds[k]) && DOC_KINDS.every(k => !!G11.docKinds[k]) && Object.keys(AMOUNT_BASIS_LABELS).every(k => k in G11.basis));
  const ctx11 = { clientName: 'Anna Smith', propertyName: 'Sea View', address: 'Odos 1', checkIn: '2026-07-01', checkOut: '2026-07-05' };
  for (const t of MSG_TEMPLATES) {
    const m = G11.buildMessage(t.id, ctx11);
    ok(`μήνυμα «${t.id}»: αγγλικό, με όνομα και κατάλυμα`, !!G11.msgLabel[t.id] && !GREEK.test(m) && m.includes('Anna') && m.includes('Sea View'));
  }
  ok('μήνυμα επιστροφής: η έκπτωση από τη σταθερά', G11.buildMessage('returning', ctx11).includes(`${RETURN_DISCOUNT_PCT}%`) && G11.buildMessage('returning', { ...ctx11, discountPct: 15 }).includes('15%'));
  ok('μήνυμα: η ημέρα άφιξης χωρίς μετατόπιση ζώνης', G11.buildMessage('welcome', ctx11).includes('1 July'));

  // ── Φάση 11: Εξοπλισμός ──────────────────────────────────────────────
  const IV11 = (await import('@/lib/i18n/en/app/inventory')).INVENTORY_EN;
  ok('εξοπλισμός: λεξικό χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(IV11)));
  ok('εξοπλισμός: λίστες στο ίδιο μήκος με τις ελληνικές', IV11.categories.length === INVENTORY_CATEGORIES.length && IV11.rooms.length === ROOM_PRESETS.length && IV11.conditions.length === CONDITIONS.length && IV11.starterNames.length === STARTER_PACK.length && IV11.maintTasks.length === DEFAULT_MAINTENANCE.length);
  const ivMap = inventoryShowMap(IV11);
  for (const v of [...INVENTORY_CATEGORIES, ...ROOM_PRESETS, ...CONDITIONS]) ok(`εξοπλισμός: «${v}» φαίνεται αγγλικά`, !GREEK.test(ivMap.get(v) ?? 'Ω'));
  ok('εξοπλισμός: κάθε τρόπος μέτρησης ρεύματος', Object.keys(ENERGY_MODE_LABEL).every(k => !!IV11.energyMode[k as keyof typeof IV11.energyMode]));
  ok('εξοπλισμός: ηλικία και εγγύηση στα αγγλικά, τα ελληνικά ίδια', calcAgeDisplay('2020-01-01', IV11).includes('years') && GREEK.test(calcAgeDisplay('2020-01-01')) && warrantyStatus('', IV11).label === 'No warranty' && warrantyStatus('') .label === 'Χωρίς εγγύηση');
  const oldItem = { category: 'Έπιπλα', purchase_value: 500, purchase_date: '2000-01-01', condition: 'Κακή', warranty_expiry: '' } as never;
  const repl11 = replacementSuggestion(oldItem);
  ok('εξοπλισμός: κάθε λόγος αντικατάστασης έχει κλειδί', !!repl11.codes && repl11.codes.length === repl11.reasons.length && repl11.codes.every(c => !!IV11.replReason[c]));

  // ── Φάση 10: ο Φάκελος ακινήτου ─────────────────────────────────────
  const AR = (await import('@/lib/i18n/en/app/archive')).ARCHIVE_EN;
  ok('φάκελος: κάθε είδος, ράφι και κατηγορία φωτογραφίας στα αγγλικά, στην ίδια σειρά',
    AR.kinds.length === ARCHIVE_KINDS.length && AR.categories.length === ARCHIVE_CATEGORIES.length && AR.photoCats.length === PHOTO_CATEGORIES.length && ARCHIVE_FOLDERS.every(f => !!AR.archiveFolders[f.key]));
  const showMap = archiveShowMap(AR);
  for (const v of [...ARCHIVE_KINDS, ...ARCHIVE_CATEGORIES, ...PHOTO_CATEGORIES, ...ARCHIVE_FOLDERS.map(f => f.label), NO_PROVIDER, NO_YEAR, PHOTOS])
    ok(`φάκελος: «${v}» φαίνεται αγγλικά`, !!showMap.get(v) && !GREEK.test(showMap.get(v)!));
  ok('φάκελος: λεξικό χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(AR)));

  // ── Φάση 10: το Δάνειο ───────────────────────────────────────────────
  const LN10 = (await import('@/lib/i18n/en/app/loan')).LOAN_EN;
  const opts10 = loanOptionsEn(LN10);
  for (const [k, list] of Object.entries(opts10)) ok(`δάνειο: οι επιλογές «${k}» στα αγγλικά`, list.length > 0 && list.every(o => !!o.label && !GREEK.test(`${o.label} ${o.description ?? ''}`)));
  ok('δάνειο: λεξικό χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(LN10)) && !GREEK.test(Object.values(LN10).filter(v => typeof v === 'function').map(f => String(f)).join(' ')));
  // «Σπίτι μου ΙΙ»: κανένα όριο γραμμένο με το χέρι στο αγγλικό κείμενο, όλα από το SPITI_MOU.
  const half = LN10.spitiMouIiHalf(fpRate(SPITI_MOU_FUNDING.interestFreeShare * 100), fe(SPITI_MOU.incomeSingle), fe(SPITI_MOU.incomeMarriedBase), fe(SPITI_MOU.incomePerChild), SPITI_MOU.maxSqm);
  ok('Σπίτι μου ΙΙ: τα όρια εισοδήματος από τα δεδομένα', half.includes(fe(SPITI_MOU.incomeSingle)) && half.includes(fe(SPITI_MOU.incomeMarriedBase)) && half.includes(`${SPITI_MOU.maxSqm} sq m`));
  ok('Σπίτι μου ΙΙ: κανένα ποσό γραμμένο με το χέρι στο λεξικό', !/\d\.\d{3},\d{2}€/.test(JSON.stringify(LN10)));
  ok('δάνειο: μέσος όρος μήνα στα αγγλικά', euriborPeriodEn(LN10, '2026-09-30', MONTH_MEAN).includes('September 2026') && euriborPeriodEn(LN10, '2026-09-30', 'x') === '30/09/2026');

  // ── Φάση 8: ο χώρος του λογιστή και τα γραφεία ──────────────────────
  const A8 = ACCOUNTANT_EN;
  const keysMatch = (a: object, b: object) => JSON.stringify(Object.keys(a).sort()) === JSON.stringify(Object.keys(b).sort());
  ok('γραφείο: κάθε ρόλος έχει αγγλικό όνομα και περιγραφή', keysMatch(A8.role, ROLE_LABEL) && keysMatch(A8.roleHint, ROLE_HINT));
  ok('γραφείο: κάθε είδος γραφείου, εγγραφής και ενέργειας του ιστορικού', keysMatch(A8.kind, KIND_LABEL) && keysMatch(A8.entry, ENTRY_LABEL) && keysMatch(A8.accessAction, ACTION_LABEL));
  ok('πρόσκληση: κάθε κατάσταση και κάθε κανάλι αιτήματος', keysMatch(A8.inviteStatus, INVITE_STATUS_LABEL) && keysMatch(A8.channel, ASK_CHANNEL_LABEL));
  const reasons = ['not_allowed', 'dpa', 'property', 'type', 'size', 'no_loan', 'already_paid', 'future', 'not_payable', 'paid_at', 'amount', 'too_late', 'not_ours', 'window', 'mfa_required', 'not_manager', 'last_manager', 'email', 'afm', 'name', 'in_other_firm', 'firm_account', 'terms_version', 'owner_account'];
  const fallbackEl = reasonText('x-unknown'), fallbackEn = A8.reason('x-unknown');
  for (const r of reasons) ok(`γραφείο: ο λόγος «${r}» έχει δική του αγγλική πρόταση`, reasonText(r) !== fallbackEl && A8.reason(r) !== fallbackEn && !GREEK.test(A8.reason(r)));
  // Η μορφή των αρχείων: κάθε μορφή έχει αγγλικό όνομα και περιγραφή.
  for (const f of EXPORT_FORMATS) ok(`μορφή αρχείων ${f.id}: αγγλικά`, !!A8.formatLabel[f.id] && !!A8.formatHint[f.id]);
  // Οι εκκρεμότητες: ίδιο πλήθος, ίδια σειρά, ίδιος αριθμός με τα ελληνικά.
  const c8 = { ownerId: 'o1', name: 'Μαρία Παπαδοπούλου', afm: null, properties: 2, expenses: 5, uncategorised: 3, noSupplierAfm: 1, staysNoFee: 2, rentsUnpaid: 4,
    lastActivity: null, requests: [], e2: { aadeRows: 3, aadeChangedAt: null, packs: [{ ownerAfm: '123456783', filePath: null, checkedAt: '2026-10-01', differences: 2, missingCount: 0, sharedAt: null, sizeBytes: null }] } } as unknown as ClientCounts;
  const g8 = gapsOf(c8);
  const st8: AadeState = { kind: 'differences', count: 2 };
  const en8 = g8.map(g => A8.gap(g.key, c8, st8));
  ok('εκκρεμότητες: κάθε κλειδί έχει αγγλική φράση', g8.length >= 6 && en8.every((t, i) => t !== g8[i].key && !GREEK.test(t)));
  ok('εκκρεμότητες: οι αριθμοί από τον πελάτη', en8.some(t => t.startsWith('3 expenses')) && en8.some(t => t.startsWith('1 expense ')) && en8.some(t => t.startsWith('4 unpaid')) && en8.includes('2 differences from the prefilled E2'));
  ok('εκκρεμότητες: ακίνητο που λείπει', A8.gap(gapsOf({ ...c8, properties: 0 })[0].key, c8, st8) === 'Has not entered any property');
  for (const n of [0, 1, 3]) for (const b of [0, 1]) {
    const gaps = Array.from({ length: n }, (_, i) => ({ key: `k${i}`, item: 'x', blocking: i < b }));
    const el = readinessOf(gaps).label;
    const en = A8.readiness(gaps.length, readinessOf(gaps).blocking);
    ok(`ετοιμότητα ${n}/${b}: ίδια κατάσταση`, (el === 'Έτοιμος') === (en === 'Ready') && (el === 'Σχεδόν έτοιμος') === (en === 'Almost ready') && (el === 'Με εκκρεμότητες') === (en === 'With open items'));
  }
  const aadeStates: AadeState[] = [{ kind: 'not_uploaded' }, { kind: 'pending', uploadedAt: '2026-10-02' }, { kind: 'pending', uploadedAt: null, last: { count: 1, checkedAt: '2026-09-30' } }, { kind: 'matches' }, { kind: 'differences', count: 1 }, { kind: 'differences', count: 5 }];
  for (const s of aadeStates) ok(`σύγκριση ΑΑΔΕ ${s.kind}: αγγλικά με τις ίδιες ημερομηνίες`, !GREEK.test(A8.aade(s)) && (aadeStateLabel(s).match(/\d{2}\/\d{2}\/\d{4}/g) ?? []).join() === (A8.aade(s).match(/\d{2}\/\d{2}\/\d{4}/g) ?? []).join());
  const now8 = Date.parse('2026-12-01T10:00:00Z');
  for (const [iso, en] of [[null, 'No activity yet'], ['2026-12-01T08:00:00Z', 'Activity today'], ['2026-11-30T08:00:00Z', 'Activity yesterday'], ['2026-11-21T08:00:00Z', 'Activity 10\u00a0days ago'], ['2026-06-01T08:00:00Z', 'Activity 6\u00a0months ago'], ['2023-06-01T08:00:00Z', 'Activity 3\u00a0years ago']] as const) {
    ok(`τελευταία κίνηση ${iso}: «${en}»`, lastMove(iso, now8, A8.move) === en);
    ok(`τελευταία κίνηση ${iso}: τα ελληνικά ίδια`, lastMove(iso, now8) === lastMove(iso, now8, undefined) && GREEK.test(lastMove(iso, now8)));
  }
  ok('βιβλία: λέει ότι τα αρχεία είναι ελληνικά', A8.books(3).startsWith('3 books downloaded') && A8.books(3).includes('in Greek') && !A8.books(0).includes('Greek'));
  ok('φάκελοι: ίδιο αποτέλεσμα, στα αγγλικά', A8.packsDone(2, 'each', ['Μαρία Παπαδοπούλου']).startsWith('2 folders downloaded one by one') && A8.packsDone(0, 'one', []) === 'No folder was downloaded.');

  // ── Φάση 7: το περίβλημα της Νόας ────────────────────────────────────
  const noaCtxs: (OpenerContext | null)[] = [
    null, { setup: true }, {},
    { propertyName: 'Σπίτι Κηφισιά', monthlyRent: 650, expensesYtd: 1200, propertyValue: 180000, hasLoan: true, openTasks: 2 },
    { propertyCount: 3, overdueRent: 650, nextDeadline: 'Σπίτι Κηφισιά', isShortTerm: true, comparable: true },
    { openTasks: 1 },
  ];
  for (const [i, c] of noaCtxs.entries()) {
    ok(`Νόα ${i}: ίδιο πλήθος προτεινόμενων ερωτήσεων`, NOA_EN.openers(c).length === suggestedOpeners(c).length);
    ok(`Νόα ${i}: ερωτήσεις και χαιρετισμός χωρίς ελληνικό γράμμα`, !GREEK.test(strip([...NOA_EN.openers(c), NOA_EN.greeting(c)].join(' '))));
    // Φάση 14: η Νόα απαντά στα αγγλικά· ο χαιρετισμός δεν λέει πια «in Greek».
    ok(`Νόα ${i}: ο χαιρετισμός δεν λέει ότι απαντά στα ελληνικά`, !/in Greek/i.test(NOA_EN.greeting(c)));
    ok(`Νόα ${i}: τα ελληνικά δεν άλλαξαν`, typeof noaGreeting('Νόα', c) === 'string');
  }
  ok('Νόα: λεξικό χωρίς ελληνικό γράμμα, χωρίς «assistant»', !GREEK.test(JSON.stringify(NOA_EN)) && !/assistant/i.test(JSON.stringify(NOA_EN)));
  ok('Νόα: το υπόλοιπο ερωτήσεων', NOA_EN.remaining(3, 20, true) === '3 of 20 questions left today');

  // ── Φάση 6: Ημερολόγιο και ΕΝΦΙΑ ─────────────────────────────────────
  ok('ημερολόγιο: κάθε κατηγορία, κατάσταση, προτεραιότητα, επανάληψη έχει αγγλικό όνομα',
    Object.keys(CAL_CATEGORIES).every(k => !!CALENDAR_EN.cat[k]) && Object.keys(CAL_STATUSES).every(k => !!CALENDAR_EN.status[k])
    && Object.keys(CAL_PRIORITIES).every(k => !!CALENDAR_EN.priority[k]) && RECURRING_OPTIONS.every(o => !!CALENDAR_EN.repeat[o.value]));
  ok('ημερολόγιο: κάθε κατάσταση προθεσμίας έχει αγγλικό όνομα', Object.keys(PAST_LABEL).every(k => !!CALENDAR_EN.past[k]));
  ok('ημερολόγιο: προθεσμία στα αγγλικά', CALENDAR_EN.dueStart(0) === 'Today' && CALENDAR_EN.dueStart(3) === 'In 3 days' && CALENDAR_EN.dueStart(-2) === '2 days ago');
  ok('ημερολόγιο: η γραμμή των ειδοποιήσεων', CALENDAR_EN.alert(2, 1) === '2 overdue · 1 expires' && CALENDAR_EN.alert(0, 0) === null);
  ok('ΕΝΦΙΑ: κάθε όροφος έχει αγγλικό όνομα', Object.keys(ENFIA_FLOOR_LABEL).every(k => !!ENFIA_EN.floors[k]));
  for (const y of [2025, 2026, 2027]) for (const b of enfiaAgeChoices(y)) {
    const en = ENFIA_EN.age(b.key, b.label.match(/\d+/g) ?? []);
    ok(`ΕΝΦΙΑ ${y}: παλαιότητα ${b.key} στα αγγλικά, με τους ίδιους αριθμούς`, !GREEK.test(en) && en !== ENFIA_EN.dontKnow && (b.label.match(/\d+/g) ?? []).every(n => en.includes(n)));
  }
  ok('ΕΝΦΙΑ: ζώνη από την τιμή της επιλογής', ENFIA_EN.zoneLabel('751_1500') === '751 to 1.500€ per m²' && ENFIA_EN.zoneLabel('0_750') === 'Up to 750€ per m²' && ENFIA_EN.zoneLabel('over_5000') === 'Over 5.000€ per m²');
  ok('ημερολόγιο και ΕΝΦΙΑ: λεξικά χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(CALENDAR_EN)) && !GREEK.test(JSON.stringify(ENFIA_EN)));

  // ── Η Λογιστική: ο μετρητής μετρά τα ίδια, λέει τα αγγλικά ─────────────
  const reqIds = new Set<string>();
  for (const form of LEGAL_FORMS) for (const books of ['none', 'single_entry', 'double_entry'] as const) {
    for (const r of requirementsFor({ form, books, statuses: STATUSES.map(st => st.key), hasRenovation: true, hasLoan: true, ownershipChanged: true })) reqIds.add(r.id);
  }
  ok('κάθε δικαιολογητικό του φακέλου έχει αγγλικό τίτλο', reqIds.size > 20 && [...reqIds].every(id => !!ACCOUNTING_EN.docs[id]));
  ok('αγγλικοί τίτλοι δικαιολογητικών χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(ACCOUNTING_EN)));
  const yrIn: YearReadyInput = {
    year: 2026, throughMonth: 11,
    properties: [
      { id: 'a', name: 'Σπίτι Κηφισιά', longTerm: true, rent: [{ month: 1, paid: true }, { month: 2, paid: false }, { month: 3, paid: false }], atak: '' },
      { id: 'b', name: 'Σπίτι Κηφισιά', longTerm: true, rent: [], atak: null },
    ],
    expenses: [{ category: null }, { category: null }, { category: 'water' }], mydata: false,
    docs: [{ id: 'lease_contract', title: 'Μισθωτήριο συμβόλαιο', done: false }],
  };
  const elYr = yearReady(yrIn), enYr = yearReady(yrIn, ACCOUNTING_EN.ready);
  ok('μετρητής: ίδια βήματα, ίδια σειρά, ίδιος αριθμός', elYr.items.map(i => `${i.key}:${i.fix}`).join() === enYr.items.map(i => `${i.key}:${i.fix}`).join() && elYr.done === enYr.done && elYr.total === enYr.total && elYr.items.length === 3);
  ok('μετρητής: τα ελληνικά δεν άλλαξαν', JSON.stringify(yearReady(yrIn, undefined)) === JSON.stringify(elYr));
  for (const i of enYr.items) ok(`μετρητής: βήμα χωρίς ελληνικό γράμμα (${i.label})`, !GREEK.test(strip(i.label)));
  // Κύμα 1: με πολλά ακίνητα η γραμμή μετρά ακίνητα, στα ελληνικά και στα αγγλικά.
  ok('μετρητής: η γραμμή στα αγγλικά', enYr.headline.startsWith(`${elYr.propsReady} of ${elYr.propsTotal} properties ready for your accountant`) && !GREEK.test(enYr.headline));
  for (const g of enYr.groups ?? []) ok(`μετρητής: ομάδα χωρίς ελληνικό γράμμα στα βήματα (${g.propertyId ?? 'common'})`, g.items.every(i => !GREEK.test(strip(i.label))));
  const yrLater: YearReadyInput = { ...yrIn, properties: [yrIn.properties[0]], expenses: [{ category: null }], mydata: undefined, docs: [{ id: 'e2_prefilled', title: 'Τ', done: false }, { id: 'lease_contract', title: 'Τ', done: false }] };
  const enLater = yearReady(yrLater, ACCOUNTING_EN.ready);
  ok('μετρητής: τίτλος δικαιολογητικού από το αναγνωριστικό του', enLater.items.some(i => i.label === ACCOUNTING_EN.docs.e2_prefilled) && enLater.items.every(i => !GREEK.test(strip(i.label))));
  const yrDone: YearReadyInput = { ...yrIn, properties: [{ ...yrIn.properties[0], rent: [{ month: 1, paid: true }], atak: '01234567890' }], expenses: [], mydata: true, docs: [] };
  ok('μετρητής: έτοιμη χρονιά στα αγγλικά', yearReady(yrDone, ACCOUNTING_EN.ready).headline === 'Your 2026 is ready for your accountant' && yearReady(yrDone).headline === yearReady(yrDone, undefined).headline);
  // ── Φάση 5β: τα ευρήματα του Ε2, ο φάκελος, η κατάσταση αποτελεσμάτων ──
  const T1 = '123456783';
  const lease = (o: Partial<AppLeaseLine> = {}): AppLeaseLine => ({
    key: 'p1:0', propertyId: 'p1', propertyName: 'Σπίτι Κηφισιά', atak: '01234567890', tenantName: 'Μαρία Παπαδοπούλου', tenantAfm: T1,
    months: 12, monthly: 600, ownershipPct: 100, gross: 7200, incomeColumn: 13, from: '2025-01-01', to: '2025-12-31',
    monthsFromRecords: true, estimated: false, shortTerm: false, declRef: null, ...o,
  });
  const row = (o: Partial<AadeE2Row> = {}): AadeE2Row => ({
    rowNo: 1, atak: '01234567890', address: 'Σπίτι Κηφισιά', category: null, tenantName: null, tenantAfm: T1,
    from: '2025-01-01', to: '2025-12-31', months: 12, monthlyRent: 600, ownershipPct: 100, gross: 7200, incomeColumn: 13, leaseDeclRef: null, ...o,
  });
  const e2Cases: [AppLeaseLine[], AadeE2Row[]][] = [
    [[lease()], [row()]],
    [[lease()], [row({ months: 10, gross: 6000 })]],
    [[lease({ ownershipPct: 50, gross: 3600 })], [row({ ownershipPct: 100 })]],
    [[lease({ incomeColumn: 16 })], [row({ incomeColumn: 15, tenantAfm: '000000000' })]],
    [[lease(), lease({ key: 'p2:0', atak: null, tenantAfm: null })], [row(), row({ rowNo: 2, atak: '09999999999', tenantAfm: '094014201', gross: 1200, months: 2 })]],
  ];
  for (const [i, [a, b]] of e2Cases.entries()) {
    const el = reconcilePrefilled(a, b), en = reconcilePrefilled(a, b, ACCOUNTING_EN.e2Find);
    ok(`Ε2 ${i}: ίδια ευρήματα στις δύο γλώσσες`, JSON.stringify(el.lines.map(l => [l.status, l.findings.map(f => [f.kind, f.fixIn, f.diff])])) === JSON.stringify(en.lines.map(l => [l.status, l.findings.map(f => [f.kind, f.fixIn, f.diff])])) && el.differences === en.differences);
    ok(`Ε2 ${i}: τα ελληνικά δεν άλλαξαν`, JSON.stringify(reconcilePrefilled(a, b, undefined)) === JSON.stringify(el));
    const text = [en.headline ?? '', ...en.lines.flatMap(l => [...l.findings.flatMap(f => [f.text, f.action, ...(f.reasons ?? []).map(r => r.text)])])].join(' ');
    ok(`Ε2 ${i}: ευρήματα χωρίς ελληνικό γράμμα`, !GREEK.test(strip(text)));
  }
  const dossierReqs = new Map<string, { why?: string; trap?: string }>();
  for (const form of LEGAL_FORMS) for (const books of ['none', 'single_entry', 'double_entry'] as const) {
    for (const r of requirementsFor({ form, books, statuses: STATUSES.map(st => st.key), hasRenovation: true, hasLoan: true, ownershipChanged: true })) dossierReqs.set(r.id, r);
  }
  ok('φάκελος: κάθε εξήγηση στα αγγλικά', [...dossierReqs].every(([id, r]) => !r.why || !!ACCOUNTING_EN.dossier.why[id]));
  ok('φάκελος: κάθε παγίδα στα αγγλικά', [...dossierReqs].every(([id, r]) => !r.trap || !!ACCOUNTING_EN.dossier.trap[id]));
  for (const m of [{ missing: 0, blocking: 0, bYours: 0, yours: 0, waitOwner: 0, waitAcc: 0, gaps: 0 }, { missing: 3, blocking: 0, bYours: 0, yours: 1, waitOwner: 1, waitAcc: 2, gaps: 0 }, { missing: 4, blocking: 2, bYours: 1, yours: 2, waitOwner: 0, waitAcc: 0, gaps: 1 }, { missing: 2, blocking: 2, bYours: 0, yours: 0, waitOwner: 0, waitAcc: 0, gaps: 0 }]) {
    ok(`φάκελος: η φράση στα αγγλικά ${JSON.stringify(m)}`, ACCOUNTING_EN.dossier.message(m).length > 10 && !GREEK.test(ACCOUNTING_EN.dossier.message(m)));
  }
  const stmtLines = [
    ...incomeStatement({ regime: 'business', grossIncome: 12000, itemizedExpenses: 900, depreciation: 120, loanInterest: 200, buildingDepreciation: 300, ekfaContributions: 600, businessForm: 'company', companyDistribution: 50 } as never).lines,
    ...incomeStatement({ regime: 'individual_longterm', grossIncome: 9000 }).lines,
  ];
  ok('κατάσταση αποτελεσμάτων: κάθε γραμμή έχει αγγλικό όνομα', stmtLines.length > 5 && stmtLines.every(l => !!ACCOUNTING_EN.tax.line(l.key, { business: true, rate: '5%', dividend: '5%', enfia: 'declared', claimed: false, kind: l.kind })));
  ok('μετρητής: χωρίς ακίνητο', yearReady({ ...yrIn, properties: [] }, ACCOUNTING_EN.ready).headline === 'Add your first property');

  // ── Ο ενοικιαστής: οι τιμές της βάσης μένουν ελληνικές, η οθόνη τις λέει αγγλικά ──
  ok('κάθε τρόπος πληρωμής έχει αγγλικό όνομα', TENANTS_EN.payMethods.length === PAY_METHODS.length);
  ok('κάθε έγγραφο ταυτοποίησης έχει αγγλικό όνομα', TENANTS_EN.idDocs.length === ID_DOCS.length);
  ok('κάθε πεδίο ενοικιαστή του μητρώου έχει αγγλικό όνομα και «γιατί»', TENANT_FIELDS.filter(f => f.id.startsWith('tenant.')).every(f => !!TENANTS_EN.fields[f.id]?.[0] && !!TENANTS_EN.fields[f.id]?.[1]));
  ok('αγγλικό λεξικό ενοικιαστή χωρίς ελληνικό γράμμα', !GREEK.test(JSON.stringify(TENANTS_EN)));
  ok('τακτικό αριθμητικό της ημέρας πληρωμής', TENANTS_EN.form.dueDay(1) === '1st' && TENANTS_EN.form.dueDay(2) === '2nd' && TENANTS_EN.form.dueDay(11) === '11th' && TENANTS_EN.form.dueDay(23) === '23rd');
  ok('η γραμμή ενοικίου από τη δόση', TENANTS_EN.received.line(2026, 1) === 'Rent for January 2026');
  ok('το κουμπί καταχώρησης με το ποσό όπως στα ελληνικά', TENANTS_EN.received.recordLabel(2, '1.234,50€') === 'Record 2 installments · 1.234,50€');
  const tenantRow = {
    id: 't1', property_id: 'p1', user_id: 'u1', full_name: 'Μαρία Παπαδοπούλου', email: 'm@example.com', phone: '6900000000',
    profession: null, afm: null, id_doc_type: null, id_doc_number: null, iban: null, notes: null,
    lease_type: 'annual', lease_category: null, lease_start: '2026-01-01', lease_end: '2026-12-31', custom_lease_days: null,
    monthly_rent: 650, payment_frequency: 'monthly', pending_rent: null, pending_rent_from: null,
    deposit_amount: 1300, deposit_returned: false, deposit_return_date: null, e_payment: true, streaming: null, cleaning: null, extra_perks: null,
    parking_included: false, parking_extra: false, parking_extra_price: null, lease_doc_url: null, lease_doc_name: null, lease_doc_external_url: null,
    status: 'active', rent_due_day: 5, deposit_method: 'Τραπεζική κατάθεση', deposit_paid_on: '2026-01-01', move_out_date: null,
    furnishing: 'furnished', rent_iban: null, aade_lease_decl_ref: null, created_at: '2026-01-01',
  } as Tenant;
  const pay = (m: number, paid: boolean, late = 0, extra: Partial<RentPayment> = {}): RentPayment => ({
    id: `r${m}`, tenant_id: 't1', property_id: 'p1', user_id: 'u1', period_month: m, period_year: 2026, amount: 650,
    base_rent: 650, services_charge: null, paid, paid_date: paid ? `2026-${String(m).padStart(2, '0')}-0${5 + Math.min(late, 4)}` : null,
    days_late: late, notes: null, method: paid ? 'Μετρητά' : null, receipt_url: null, receipt_doc_id: null,
    due_date: `2026-${String(m).padStart(2, '0')}-05`, tenant_declared: null, tenant_declared_at: null, tenant_note: null, created_at: '2026-01-01', ...extra,
  });
  const payments = [pay(1, true), pay(2, true, 3), pay(3, false), pay(4, false, 0, { tenant_declared: true }), pay(5, false)];
  const enAlerts = leaseAlerts(payments, tenantRow, TENANTS_EN.alerts), elAlerts = leaseAlerts(payments, tenantRow);
  ok('ειδοποιήσεις μίσθωσης: ίδιο πλήθος και επίπεδα', enAlerts.map(a => a.level).join() === elAlerts.map(a => a.level).join() && elAlerts.length > 0);
  for (const a of enAlerts) ok(`ειδοποίηση μίσθωσης: χωρίς ελληνικό γράμμα (${a.text})`, !GREEK.test(a.text));
  const missingFields = TENANT_FIELDS.filter(f => f.id === 'tenant.afm' || f.id === 'tenant.rent_iban').map(f => ({ id: f.id, label: f.label })) as FieldDecision[];
  const Summary = () => { const E = useAppEn('tenants'); return createElement(TenantSummary, { rent: 1300, leases: 2, arrears: 650, arrearsCount: 1, deposits: 2600, past: 1, en: E?.summary }); };
  const Missing = () => { const E = useAppEn('tenants'); return createElement(MissingCriticalBar, { missing: missingFields, en: E ? { head: E.missing, fields: E.fields } : undefined }); };
  const Pick = () => { const E = useAppEn('tenants'); return createElement(FilePickRow, { label: E ? 'Signed lease' : 'Υπογεγραμμένο μισθωτήριο', busy: false, docs: [], onPick: () => {}, en: E?.file }); };
  const Services = () => { const E = useAppEn('tenants'); return createElement(ServicesEditor, { value: [{ name: '', cost: 20, payer: 'split' }], onChange: () => {}, en: E ? { ...E.services, payer: E.payer } : undefined }); };
  const Pea = () => { const E = useAppEn('tenants'); return createElement(PeaLeaseNotice, { peaExpiry: '2025-01-01', propType: 'apartment', leaseStart: '2026-12-01', en: E?.pea }); };
  const PeaMissing = () => { const E = useAppEn('tenants'); return createElement(PeaLeaseNotice, { peaExpiry: null, propType: 'apartment', leaseStart: '2026-12-01', en: E?.pea }); };
  const rentLines: CashLine[] = [
    { label: 'Ενοίκιο Σεπτεμβρίου 2026', amount: 650, due: '2026-09-05', daysLeft: -40, rent: { id: 'a', year: 2026, month: 9 } },
    { label: 'Ενοίκιο Οκτωβρίου 2026', amount: 650, due: '2026-10-05', daysLeft: -10, rent: { id: 'b', year: 2026, month: 10 } },
  ] as CashLine[];
  const supa = {} as SupabaseClient;
  const Meter = (p: { input: YearReadyInput; primary?: boolean }) => { const E = useAppEn('accounting'); return createElement(YearReadyMeter, { r: yearReady(p.input, E?.ready), onFix: () => {}, primary: p.primary, framed: !p.primary }); };
  // Το αρχείο της χρονιάς είναι πλέον γραμμή του «⋯» του φακέλου (useYearFile).
  const YearFile = () => { const it = useYearFile({ userId: 'u1', year: 2026, book: accBook, propName: 'Σπίτι Κηφισιά', ready: false }); return createElement('p', null, it?.label, ' ', it?.description); };
  const accBook = [{ date: '2026-03-05', type: 'income' as const, category: 'rent', description: 'Ενοίκιο', amount: 650, source: 'rent' }];
  const packDossier = { form: 'individual', books: 'none', have: [], properties: [{ id: 'p1', name: 'Σπίτι Κηφισιά', status: 'rent_long' }] } as never;

  // ── Οι δαπάνες: κάθε κατηγορία της ταξινομίας έχει αγγλικό όνομα ────────
  ok('κάθε κατηγορία έχει αγγλικό όνομα', CATEGORIES.every(c => !!CATEGORY_EN[c.slug]));
  ok('προθεσμία δαπάνης στα αγγλικά', EXPENSES_EN.due(-3).text === 'overdue by 3 days' && EXPENSES_EN.due(-3).late && EXPENSES_EN.due(4).text === 'due in 4 days');
  ok('συχνότητα στα αγγλικά', EXPENSES_EN.cadence(2) === 'every two months' && EXPENSES_EN.cadence(5) === 'every 5 months');
  const spend = (month: string, category: string, amount: number): Spend => ({ date: `${month}-10`, category, amount } as Spend);
  const spends: Spend[] = [
    spend('2026-08', 'electricity', 60), spend('2026-08', 'water', 20),
    spend('2026-09', 'electricity', 140), spend('2026-09', 'water', 25),
    spend('2026-10', 'electricity', 70), spend('2026-10', 'water', 20),
  ];

  // ── Οι παρατηρήσεις: ίδιοι κανόνες, ίδιο πλήθος, αγγλικό κείμενο ────────
  const NOW = new Date('2026-07-06T10:00:00').getTime();
  const inDays = (n: number) => new Date(NOW + n * 86400000).toISOString().slice(0, 10);
  const inp: InsightInput = {
    now: NOW,
    property: { status_detail: 'vacant', insurance_expiry: inDays(-3) },
    tenant: null, rent: 700, propValue: 200000, grossYield: 4, netYield: 2, expensesYTD: 3000,
    expenses: [], loanPayment: 900,
    bills: [{ category: 'electricity', amount: 900, paid: false, due_date: inDays(-4) }],
    tasks: [{ due_date: inDays(-2) }], checklist: [{ due_date: inDays(-2), status: 'open' }],
    inventory: [{ warranty_expiry: inDays(10), name: 'Boiler' }],
  };
  const elIns = computeInsights(inp), enIns = computeInsights(inp, INSIGHTS_EN);
  ok('παρατηρήσεις: ίδια σειρά και ίδια αναγνωριστικά', elIns.map(i => i.id).join() === enIns.map(i => i.id).join() && elIns.length >= 8);
  ok('παρατηρήσεις: τα ελληνικά δεν άλλαξαν', JSON.stringify(computeInsights(inp, undefined)) === JSON.stringify(elIns));
  for (const i of enIns) ok(`παρατήρηση ${i.id}: χωρίς ελληνικό γράμμα`, !GREEK.test(`${i.title} ${i.detail} ${i.metric ?? ''}`));

  // ── Οι υποχρεώσεις: αγγλικοί τίτλοι, ίδιες ημερομηνίες ────────────────
  const prop = { id: 'p', status_detail: 'rented', rental_mode: 'long', insurance_expiry: '2026-12-01', enfia: 300 };
  const ten = { id: 't', lease_start: '2026-11-01', lease_end: '2027-10-31' };
  const now = new Date('2026-11-17T10:00:00Z');
  const elObl = computeObligations(prop as never, ten as never, [{ task: 'Boiler service', next_due: '2026-12-10' }], now, 'long_term');
  const enObl = computeObligations(prop as never, ten as never, [{ task: 'Boiler service', next_due: '2026-12-10' }], now, 'long_term', {}, [], OBLIGATIONS_EN);
  ok('υποχρεώσεις: ίδιες ημερομηνίες', elObl.map(o => `${o.id}@${o.date}`).join() === enObl.map(o => `${o.id}@${o.date}`).join() && elObl.length > 3);
  for (const o of enObl) ok(`υποχρέωση ${o.id}: χωρίς ελληνικό γράμμα`, !GREEK.test(`${o.title} ${o.note}`));

  // ── Η λίστα, το Ταμείο και το «Από πού ξεκινάς» ──────────────────────
  const agenda: AgendaItem[] = [
    { key: 'a', title: 'X', note: '', due: '2026-11-20', daysLeft: 3, action: { label: 'Δάνειο', tab: 'loan' }, origin: 'insight', weight: 5, amount: { value: 35.66, estimate: true } } as AgendaItem,
    { key: 'b', title: 'Y', note: '', due: null, daysLeft: -2, action: null, origin: 'obligation', weight: 5 } as AgendaItem,
  ];
  const sideOf = (n: number) => ({ total: n * 10, count: n, overdue: n * 5, overdueCount: n ? 1 : 0, lines: n ? [{ daysLeft: -4 }] : [] });
  const cash = { owedToMe: sideOf(2), owedByMe: sideOf(3) } as unknown as CashPosition;
  const start = { visible: true, open: 2, daysLeft: 12, hasProperty: false, steps: [
    { key: 'property', title: 'Τ', hint: 'Η', nav: 'add', cta: 'Κ', done: true },
    { key: 'document', title: 'Τ', hint: 'Η', nav: 'scan', cta: 'Κ', done: false },
  ] } as unknown as StartPanelState;
  const nav = () => {};
  const item11 = { id: 'i1', property_id: 'p1', user_id: 'u1', name: 'Bosch', category: INVENTORY_CATEGORIES[1], room: ROOM_PRESETS[2], brand: 'Bosch', model: 'X', serial_number: 'S1', purchase_value: 500, current_value: 0, purchase_date: '2020-01-01', warranty_expiry: '2027-01-01', condition: CONDITIONS[3], notes: '', photo_url: '', photos: [], energy_class: 'A', power_watts: 0, daily_hours_use: 0, energy_mode: null, kwh_per_100_cycles: 0, cycles_per_month: 0, annual_kwh: 0, replacement_cost: 600 } as unknown as InventoryItem;
  const contact12 = { id: 'c1', property_id: 'p1', user_id: 'u1', role: 'plumber', full_name: 'Nikos', phone: '6900000000', email: null, notes: null, _extra: { tags: ['x'] } } as never;
  const task12 = { id: 'i1', property_id: 'p1', user_id: 'u1', category: 'maintenance', description: 'Boiler', note: null, completed: false, completed_at: null, created_at: '2026-01-01', priority: 'critical', due_date: '2026-11-20', recurring: 'yearly', assigned_contact_id: null, assigned_contact_name: 'Nikos', estimated_cost: 100, actual_cost: 0, status: 'pending', template_id: null, sort_order: 0 } as never;
  const prop13 = { id: 'p1', name: 'Σπίτι Κηφισιά', prop_type: 'apartment', value: 200000, year_built: 1970, sqm: 80 };
  const props12 = [{ id: 'p1', name: 'A', status_detail: 'rent_long', prop_type: 'apartment' }, { id: 'p2', name: 'B', status_detail: 'rent_long', prop_type: 'apartment' }] as never;
  const handover11 = { id: 'h', property_id: 'p1', handover_type: 'check_in' as const, tenant_name: 'Anna', tenant_phone: '', handover_date: '2026-10-01', notes: '', items_snapshot: [{ item_id: 'i1', name: 'Bosch', category: INVENTORY_CATEGORIES[1], condition_at_handover: CONDITIONS[3], condition_notes: '', photo_url: '' }], created_at: '2026-10-01' };
  const archiveFile = (id: string, kind: string, nameDate: string | null, value: number | null): BrowserFile => ({ id, kind, provider: null, nameDate, value, fileName: `${id}.pdf`, title: id, date: nameDate, isImage: false, url: null, downloadUrl: null, originalName: null, afm: null, sizeBytes: 1200 });
  const archiveNodes = folderTree([archiveFile('a1', ARCHIVE_KINDS[0], '2026-03-01', 35.66), archiveFile('a2', ARCHIVE_KINDS[1], null, null)]);
  // Ο Φάκελος δίνει στα κομμάτια του ετικέτες ήδη στη γλώσσα της οθόνης (TabDocuments): το ίδιο κι εδώ.
  function ArchiveCaller({ part }: { part: 'tree' | 'empty' | 'filters' | 'tags' }) {
    const AR10 = useAppEn('archive');
    const facets: FilterFacet[] = [{ key: 'category', label: AR10 ? AR10.facets.category : 'Είδος', options: [{ value: ARCHIVE_KINDS[0], count: 1, selected: true }, { value: ARCHIVE_KINDS[1], count: 1, selected: false }] }];
    const root = AR10 ? AR10.foldersTitle : 'Φάκελοι';
    if (part === 'filters') return createElement(ArchiveFilters, { facets, onToggle: nav, onClear: nav, resultCount: 2 });
    if (part === 'tags') return createElement(ActiveFilterTags, { facets, onToggle: nav, onClear: nav });
    return createElement(FolderBrowser<BrowserFile>, { nodes: part === 'tree' ? archiveNodes : [], focused: part === 'tree', rootLabel: root, onOpen: nav, onUpload: nav });
  }
  const savedLoan = { id: 'l1', property_id: 'p1', user_id: 'u1', bank: 'Alpha Bank', loan_type: 'purchase', amount: 120000, property_value: 180000, rate: 3.5, rate_type: 'variable', years: 25, start_date: '2022-01-01', status: 'active', notes: '' } as SavedLoan;
  const loanScens: LoanScenario[] = [{ id: 's1', label: 'A', amount: 120000, rate: 3.5, years: 25, rateType: 'variable' }, { id: 's2', label: 'B', amount: 120000, rate: 3.2, years: 30, rateType: 'fixed' }];
  const rentTap = { id: 'r1', amount: 500, due: '2026-11-05', year: 2026, month: 11, tenantId: 't1', label: 'Ενοίκιο Νοεμβρίου' };
  const more: [string, () => ReactElement][] = [
    ['λίστα', () => createElement(AgendaPanel, { items: agenda, total: 4, onNavigate: nav })],
    ['άδεια λίστα', () => createElement(AgendaPanel, { items: [], total: 0, onNavigate: nav, incomplete: true })],
    ['ταμείο', () => createElement(CashHero, { cash, showIncome: true, onNavigate: nav, onRecordRent: nav })],
    ['ήσυχο ταμείο', () => createElement(CashHero, { cash: { owedToMe: sideOf(0), owedByMe: sideOf(0) } as unknown as CashPosition, showIncome: false, onNavigate: nav, onRecordRent: null })],
    // «Πληρώθηκε» σε ένα πάτημα: η δόση του μήνα, στο ταμείο με οφειλή και στο ήσυχο.
    ['πληρώθηκε σε ένα πάτημα', () => createElement(CashHero, { cash, showIncome: true, onNavigate: nav, onRecordRent: nav, rentTap: createElement(RentTap, { tap: rentTap, onPaid: nav, onDetails: nav }) })],
    ['πληρώθηκε, ήσυχο ταμείο', () => createElement(CashHero, { cash: { owedToMe: sideOf(0), owedByMe: sideOf(0) } as unknown as CashPosition, showIncome: true, onNavigate: nav, onRecordRent: null, rentTap: createElement(RentTap, { tap: rentTap, onPaid: nav, onDetails: nav }) })],
    ['από πού ξεκινάς', () => createElement(StartPanel, { state: start, collapsed: false, onToggle: nav, onNavigate: nav, onPreview: nav })],
    ['σύγκριση μηνών', () => createElement(ExpenseCompare, { spends, today: new Date('2026-11-17T10:00:00Z') })],
    ['από πού ξεκινάς, κλειστό', () => createElement(StartPanel, { state: start, collapsed: true, onToggle: nav, onNavigate: nav, onPreview: nav })],
    ['σύνοψη ενοικιαστών', () => createElement(Summary)],
    ['τι λείπει για τη δήλωση', () => createElement(Missing)],
    ['ανέβασμα αρχείου', () => createElement(Pick)],
    ['υπηρεσίες', () => createElement(Services)],
    ['ΠΕΑ που έληξε', () => createElement(Pea)],
    ['ΠΕΑ που λείπει', () => createElement(PeaMissing)],
    ['γράφημα πληρωμών', () => createElement(PaymentBars, { payments })],
    ['άδειο γράφημα πληρωμών', () => createElement(PaymentBars, { payments: [] })],
    ['επισκόπηση ενοικιαστή', () => createElement(DashboardView, { tenant: tenantRow, payments, propertyCount: 1 })],
    ['είσπραξη ενοικίων', () => createElement(PaymentsView, { tenant: tenantRow, propertyId: 'p1', userId: 'u1', payments, onRefresh: nav, plan: 'agency' })],
    ['είσπραξη χωρίς δόσεις', () => createElement(PaymentsView, { tenant: tenantRow, propertyId: 'p1', userId: 'u1', payments: [], onRefresh: nav })],
    ['επικοινωνία', () => createElement(CommView, { tenant: tenantRow, propertyId: 'p1', userId: 'u1' })],
    ['νομικά και φόρος', () => createElement(LegalTaxView, { tenant: tenantRow, propertyCount: 2, rentTax: { income: { annual: 7800, estimated: true }, tax: 900, consolidated: { count: 2, totalTaxable: 12000 } } as unknown as PropertyRentTax })],
    ['νομικά, επαγγελματική με μετρητά', () => createElement(LegalTaxView, { tenant: { ...tenantRow, lease_category: 'commercial', e_payment: false } as Tenant, propertyCount: 1, rentTax: { income: { annual: 7800, estimated: false }, tax: 900, consolidated: null } as unknown as PropertyRentTax })],
    ['φθορές', () => createElement(DamagesView, { tenant: tenantRow, propertyId: 'p1', userId: 'u1', damages: [{ id: 'd1', tenant_id: 't1', property_id: 'p1', user_id: 'u1', occurred_on: '2026-03-01', description: 'Μαρία Παπαδοπούλου', cost: 80, charged_to_tenant: true, repaired: true, repaired_on: '2026-03-05', notes: null, created_at: '2026-03-01' }], onRefresh: nav })],
    ['άδειες φθορές', () => createElement(DamagesView, { tenant: tenantRow, propertyId: 'p1', userId: 'u1', damages: [], onRefresh: nav })],
    ['αιτήματα βλάβης', () => createElement(MaintenanceView, { tenant: tenantRow, propertyId: 'p1', userId: 'u1', requests: [{ id: 'm1', property_id: 'p1', user_id: 'u1', tenant_id: 't1', title: 'Μαρία Παπαδοπούλου', description: null, contact: null, category: null, status: 'in_progress', resolved_at: null, photos: null, assignee_name: null, assignee_contact: null, created_at: '2026-10-01' }], others: [{ id: 'm2', property_id: 'p1', user_id: 'u1', tenant_id: 't0', title: 'Μαρία Παπαδοπούλου', description: null, contact: null, category: null, status: 'done', resolved_at: '2026-02-01', photos: null, assignee_name: null, assignee_contact: null, created_at: '2026-01-01' }], onRefresh: nav })],
    ['ανανέωση και αναπροσαρμογή', () => createElement(RenewalView, { tenant: { ...tenantRow, lease_end: '2026-11-30' } as Tenant, userId: 'u1', comps: [], sqm: null })],
    ['ανανέωση, επαγγελματική με συγκρίσιμα', () => createElement(RenewalView, { tenant: { ...tenantRow, lease_category: 'commercial', lease_start: '2020-01-01' } as Tenant, userId: 'u1', comps: [{ id: 'c1', property_id: 'p1', title: 'x', area: null, sqm: 50, rent: 600, rent_per_sqm: null, listing_type: 'rent', source: null, url: null }, { id: 'c2', property_id: 'p1', title: 'y', area: null, sqm: 120, rent: 1100, rent_per_sqm: null, listing_type: 'rent', source: null, url: null }], sqm: 60 })],
    ['μετρητής χρονιάς', () => createElement(Meter, { input: yrIn })],
    ['μετρητής στην αρχική', () => createElement(Meter, { input: yrIn, primary: true })],
    ['μετρητής, έτοιμη χρονιά', () => createElement(Meter, { input: { ...yrIn, properties: [{ ...yrIn.properties[0], rent: [{ month: 1, paid: true }], atak: '01234567890' }], expenses: [], mydata: true, docs: [] } })],
    ['σκελετός μετρητή', () => createElement(YearReadySkeleton)],
    ['αρχείο για τον λογιστή', () => createElement(YearFile)],
    ['πακέτο για τον λογιστή', () => createElement(MeetingPackCard, { userId: 'u1', year: 2026, ownerName: null, dossier: packDossier })],
    ['προσυμπληρωμένο Ε2', () => createElement(E2PrefilledImport, { ownerId: 'u1', year: 2026, afms: ['123456783'], known: [{ atak: '01234567890', name: 'Σπίτι Κηφισιά' }], onClose: nav, onSaved: nav })],
    ['επεξεργασία στοιχείων, ένα ακίνητο', () => createElement(EditDetailsLink, { properties: [{ id: 'p1', name: 'Σπίτι Κηφισιά' }], onEdit: nav })],
    ['επεξεργασία στοιχείων, πολλά', () => createElement(EditDetailsLink, { properties: Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, name: i ? 'Σπίτι Κηφισιά' : null })), onEdit: nav })],
    ['επεξεργασία στοιχείων, από το μενού', () => createElement(EditDetailsLink, { properties: [{ id: 'p1', name: 'Σπίτι Κηφισιά' }] })],
    ['ταμειακές ροές', () => createElement(CashFlowFold, { cashOpen: true, setCashOpen: nav, cash: Array.from({ length: 12 }, (_, i) => ({ income: i % 3 ? 650 : 0, expense: i % 4 ? 80 : 0 })), year: 2026, maxCash: 650 } as never)],
    ['κενό ισοζύγιο', () => createElement(TrialBalanceFold, { balanceOpen: true, setBalanceOpen: nav, trial: [], year: 2026, jTotals: { debit: 0, credit: 0, balanced: true } } as never)],
    ['γεγονός ημερολογίου', () => createElement(EventCard, { event: { id: 'e1', title: 'Σπίτι Κηφισιά', category: 'bills', event_date: '2026-12-05', event_time: '10:00', amount: 80, status: 'pending', priority: 'medium', recurring: true, recurring_interval: 'monthly', notes: null, source: 'manual', property_id: 'p1', user_id: 'u1' } as never, onToggleStatus: nav, onEdit: nav, onDelete: nav })],
    ['νέο γεγονός', () => createElement(EventModal, { form: { ...EMPTY_FORM, title: 'Σπίτι Κηφισιά', event_date: '2026-12-08', event_time: '10:00', amount: '50', recurring: true, recurrence_end_mode: 'count' }, setForm: nav, onSave: nav, onClose: nav, editing: false, saving: false, conflicts: 2 } as never)],
    ['συνδρομή ημερολογίου', () => createElement(SubscribeModal, { token: null, propertyId: 'p1', onClose: nav })],
    ['ημέρα του μήνα', () => createElement(DaySheet, { date: '2026-12-08', events: [], onClose: nav, onPick: nav, onNew: nav } as never)],
    ['ημερολόγιο προθεσμιών', () => createElement(CalendarFeedRow, { userId: 'u1' })],
    ['ρυθμίσεις της Νόας', () => createElement(AssistantSettings, { draft: { memory: true, compare: true, formal: false }, onSave: nav, onCancel: nav, onClearMemory: nav, hasMemory: true, facts: [{ id: 'f1', text: 'Σπίτι Κηφισιά' }], onForgetFact: nav, onForgetAllFacts: nav } as never)],
    ['πύλη λογιστή: μπάρα', () => createElement(PortalBar, { year: 2026, onYear: nav, back: { href: '/accountant/workspace', label: 'Μαρία Παπαδοπούλου' } })],
    ['όροι επεξεργασίας γραφείου', () => createElement(FirmTermsCheck, { id: 't1', checked: false, onChange: nav })],
    ['δεύτερο βήμα', () => createElement(SecondStep, { onDone: nav })],
    ['αίτημα προς τον πελάτη, ένα', () => createElement(RequestSheet, { target: { ownerId: 'o1', ownerName: 'Μαρία Παπαδοπούλου', items: [{ key: g8[0].key, item: g8[0].item }], labels: Object.fromEntries(g8.map(g => [g.key, A8.gap(g.key, c8, st8)])) }, year: 2026, onClose: nav, onSend: async () => true })],
    ['αίτημα προς τον πελάτη, όλα με κανάλια', () => createElement(RequestSheet, { target: { ownerId: 'o1', ownerName: 'Μαρία Παπαδοπούλου', items: g8.slice(0, 3).map(g => ({ key: g.key, item: g.item })), contact: { email: 'm@example.gr', phone: '6900000000' }, labels: Object.fromEntries(g8.map(g => [g.key, A8.gap(g.key, c8, st8)])) }, year: 2026, onClose: nav, onSend: async () => true })],
    ['πρόσκληση πελατών με email', () => createElement(BulkInvite, { db: supa, label: {} })],
    ['νέα εγγραφή για πελάτη', () => createElement(FirmEntry, { db: supa, ownerId: 'o1', ownerName: 'Μαρία Παπαδοπούλου', kind: 'tenant', onClose: nav })],
    ['νέα πληρωμή για πελάτη', () => createElement(FirmEntry, { db: supa, ownerId: 'o1', ownerName: 'Μαρία Παπαδοπούλου', kind: 'bill', onClose: nav })],
    ['το γραφείο', () => createElement(FirmView)],
    ['λογαριασμός: προσβασιμότητα', () => createElement(AccessibilitySettings)],
    ['λογαριασμός: εβδομαδιαία σύνοψη', () => createElement(WeeklyDigestSetting)],
    ['λογαριασμός: διεύθυνση για λογαριασμούς', () => createElement(InboundAddress, { userId: 'u1' })],
    ['λογαριασμός: ειδοποιήσεις', () => createElement(NotificationSettings, { userId: 'u1' })],
    ['λογαριασμός: πρόσβαση λογιστή', () => createElement(AccountantAccess, { userId: 'u1' })],
    ['λογαριασμός: βλέπει ή και καταχωρεί', () => createElement(AccountantChoice, { see: createElement(AccountantAccess, { userId: 'u1', embedded: true }) })],
    // Φάση 10: Φάκελος ακινήτου και Δάνειο
    ['φάκελος: φάκελοι με αρχεία', () => createElement(ArchiveCaller, { part: 'tree' })],
    ['φάκελος: άδειος', () => createElement(ArchiveCaller, { part: 'empty' })],
    ['φάκελος: φίλτρα', () => createElement(ArchiveCaller, { part: 'filters' })],
    ['φάκελος: ενεργά φίλτρα', () => createElement(ArchiveCaller, { part: 'tags' })],
    // Οι μήνες με την ανοιχτή ομάδα «Λείπει το χαρτί»: ετικέτα, aria και «Ανέβασμα» στα αγγλικά.
    ['φάκελος: λείπει το χαρτί', () => createElement(MissingRow, { e: { id: 'b1', name: 'Bill', value: 69, date: '2026-10-28' }, onUpload: nav })],
    ['φάκελος: μήνες', () => createElement(MonthGroups<{ id: string }>, { groups: [{ key: '2026-10', label: 'x', items: [{ id: 'a' }] }], missing: [{ id: 'b1', name: 'Bill', value: 69, date: '2026-10-28' }], renderFiles: () => null, onUpload: nav })],
    ['δάνειο: αποθηκευμένα, κανένα', () => createElement(SavedLoans, { savedLoans: [], exportSavedLoans: nav, deleteLoan: nav } as never)],
    ['δάνειο: αποθηκευμένα, ένα', () => createElement(SavedLoans, { savedLoans: [savedLoan], exportSavedLoans: nav, deleteLoan: nav } as never)],
    ['δάνειο: σενάρια', () => createElement(Scenarios, { scenarios: loanScens, totalInt: 40000, editingId: null, setEditingId: nav, updScen: nav, applyScen: nav, delScen: nav, scenChart: [] } as never)],
    ['δάνειο: δικαιολογητικά', () => createElement(DocChecklist, { docs: [{ name: 'Tax return E1' }] })],
    ['δάνειο: έγκριση', () => createElement(ApprovalPanel, { amount: 120000, years: 25, ratePct: 3.5, propertyValue: 180000, incomeMonthly: 2500, fmtEur })],
    // Φάση 11: Βραχυχρόνια, Επισκέπτες, Εξοπλισμός
    ['βραχυχρόνια: η καρτέλα', () => createElement(TabPricing, { propertyId: 'p1', userId: 'u1' } as never)],
    ['επισκέπτες: μαζικό μήνυμα', () => createElement(ClientCompose, { open: true, onClose: nav, clients: [], supabase: supa })],
    ['επισκέπτες: εισαγωγή από email', () => createElement(EmailStayModal, { emailOpen: true, setEmailOpen: nav, emailDraft: null, parseEmail: nav, emailBusy: false, emailText: '', setEmailDraft: nav, saveEmailStay: nav, setEmailText: nav, emailErr: '', fGrid: {} } as never)],
    ['επισκέπτες: εισαγωγή iCal', () => createElement(IcalImportModal, { icalOpen: true, setIcalOpen: nav, icalEvents: null, importIcal: nav, icalBusy: false, icalPropertyId: 'p1', setIcalPropertyId: nav, props: [{ id: 'p1', name: 'Sea View' }], icalChannel: 'airbnb', setIcalChannel: nav, secHead: (t: string) => t, icalUrl: '', setIcalUrl: nav, fetchIcalFromUrl: nav, saveIcalFeed: nav, icalFeedsFailed: false, loadIcalFeeds: nav, icalFeeds: [{ id: 'f', property_id: 'p1', channel: 'other', url: 'https://x', last_synced_at: '2026-10-01', last_status: 'ok' }], syncIcalNow: nav, delIcalFeed: nav, icalText: '', setIcalText: nav, parseIcalInput: nav, icalIncludeBlocked: false, setIcalIncludeBlocked: nav, icalMsg: null } as never)],
    ['εξοπλισμός: η καρτέλα', () => createElement(TabInventory, { propertyId: 'p1', userId: 'u1' } as never)],
    ['εξοπλισμός: συντήρηση, καμία', () => createElement(MaintenanceTab, { items: [item11], schedules: [], propertyId: 'p1', userId: 'u1', onSaved: nav })],
    ['εξοπλισμός: συντήρηση, μία', () => createElement(MaintenanceTab, { items: [item11], schedules: [{ id: 's', property_id: 'p1', user_id: 'u1', item_id: 'i1', item_name: '', task: 'Boiler', interval_months: 12, last_done: '2026-01-01', next_due: '2026-12-10', notes: '', est_cost: 80 }], propertyId: 'p1', userId: 'u1', onSaved: nav })],
    ['εξοπλισμός: πρωτόκολλα, κανένα', () => createElement(HandoverTab, { items: [item11], handovers: [], propertyId: 'p1', userId: 'u1', onSaved: nav })],
    ['εξοπλισμός: πρωτόκολλα, ένα', () => createElement(HandoverTab, { items: [item11], handovers: [handover11], propertyId: 'p1', userId: 'u1', onSaved: nav })],
    ['εξοπλισμός: επισκευές', () => createElement(RepairModal, { item: item11, repairs: [{ id: 'r', item_id: 'i1', user_id: 'u1', repair_date: '2026-01-01', cost: 400, technician: 'Nikos', description: 'Fix' } as never], onAdd: nav, onClose: nav, propertyId: 'p1', userId: 'u1' })],
    ['εξοπλισμός: μαζική εισαγωγή', () => createElement(BulkImportModal, { propertyId: 'p1', userId: 'u1', onImported: nav, onClose: nav })],
    ['εξοπλισμός: κατάσταση', () => createElement(InlineConditionEdit, { item: item11, onUpdate: nav })],
    ['εξοπλισμός: χώρος', () => createElement(RoomInput, { value: ROOM_PRESETS[2], onChange: nav })],
    ['εξοπλισμός: πρόταση αντικατάστασης', () => createElement(ReplacementHint, { item: item11 })],
    // Φάση 12: Επαφές, Εκκρεμότητες, Αποδόσεις
    ['επαφές: η καρτέλα', () => createElement(TabContacts, { propertyId: 'p1', userId: 'u1' } as never)],
    ['επαφές: γραμμή', () => createElement(ContactRow, { contact: contact12, onOpen: nav })],
    ['επαφές: γραμμή πίνακα', () => createElement(CompactRow, { contact: contact12, onEdit: nav, onDelete: nav })],
    ['επαφές: νέα δαπάνη', () => createElement(QuickExpenseModal, { contact: contact12, propertyId: 'p1', userId: 'u1', onClose: nav, onSaved: nav })],
    ['επαφές: νέο ραντεβού', () => createElement(QuickCalendarModal, { contact: contact12, propertyId: 'p1', userId: 'u1', onClose: nav, onSaved: nav })],
    ['επαφές: QR', () => createElement(QRCodeModal, { contact: contact12, onClose: nav })],
    ['εκκρεμότητες: η καρτέλα', () => createElement(TabChecklist, { propertyId: 'p1', userId: 'u1' } as never)],
    ['εκκρεμότητες: νέα', () => createElement(ItemModal, { contacts: [], onSave: nav, onClose: nav } as never)],
    ['εκκρεμότητες: επεξεργασία', () => createElement(ItemModal, { item: task12, contacts: [], onSave: nav, onClose: nav } as never)],
    ['εκκρεμότητες: γραμμή', () => createElement(ItemRow, { item: task12, allItems: [task12], onToggle: nav, onEdit: nav, onDelete: nav, onAddToCalendar: nav, onScanReceipt: nav, onDuplicate: nav })],
    ['εκκρεμότητες: πρότυπα', () => createElement(TemplateModal, { onSelect: nav, onLoadObligations: nav, onClose: nav, ctx: { status: 'rent_long', business: false, doubleEntry: false, propertyCount: 3 } as never, pending: [], smart: [] })],
    ['εκκρεμότητες: χρονολόγιο', () => createElement(TimelineView, { items: [task12], onEdit: nav })],
    ['εκκρεμότητες: παραστατικό', () => createElement(ReceiptScanModal, { item: task12, propertyId: 'p1', userId: 'u1', onClose: nav, onSaved: nav })],
    ['εκκρεμότητες: εξαγωγή', () => createElement(ExportMenu, { onExcel: nav, onPdf: nav, onHandover: nav })],
    ['εκκρεμότητες: προτάσεις', () => createElement(SmartSuggestions, { userId: 'u1', propertyId: 'p1' })],
    ['αποδόσεις: η καρτέλα', () => createElement(TabRentROI, { propertyId: 'p1', userId: 'u1' } as never)],
    ['αποδόσεις: σύγκριση ακινήτων', () => createElement(TabComparison, { properties: props12, userId: 'u1', onNavigate: nav } as never)],
    ['αποδόσεις: μοχλοί', () => createElement(LeversSection, { pro: false })],
    ['αποδόσεις: πηγές', () => createElement(SourcesCard)],
    ['αποδόσεις: βαθμός', () => createElement(GradeLine, { grade: { grade: 'B', score: 70, label: 'Πολύ καλή απόδοση' }, note: 'x' })],
    ['αποδόσεις: ευαισθησία', () => createElement(SensitivitySection, { scenarios: sensitivityScenarios({ nVal: 200000, ltv: '50', loanRate: '4', nLoanYears: 20, grossYieldExact: 5, opexPctOfRent: 20, ifree: '0', netYield: 4, nAppr: 2 }), term: 'short', breakEvenOcc: 55 })],
    ['αποδόσεις: ιστορική διαδρομή', () => createElement(HistorySection, { histYears: '10', setHistYears: nav, hist: [{ year: 2016, value: 100 }, { year: 2026, value: 150 }], histStart: 100, histEnd: 150 } as never)],
    // Φάση 13: Σχεδιασμός, Χαρτοφυλάκιο, συνεργάτες, υπόλοιπος Λογαριασμός
    ['σχεδιασμός: κενό', () => createElement(TabPlan, { propertyId: 'p1', userId: 'u1', status: 'vacant', property: prop13 } as never)],
    ['σχεδιασμός: αμφισβητούμενο', () => createElement(TabPlan, { propertyId: 'p1', userId: 'u1', status: 'disputed', property: prop13 } as never)],
    ['σχεδιασμός: πώληση', () => createElement(TabPlan, { propertyId: 'p1', userId: 'u1', status: 'for_sale', property: prop13 } as never)],
    ['σχεδιασμός: ανακαίνιση', () => createElement(TabPlan, { propertyId: 'p1', userId: 'u1', status: 'renovation', property: prop13 } as never)],
    ['χαρτοφυλάκιο: χωρίς ακίνητα', () => createElement(PortfolioTab, { properties: [], userId: 'u1', onSelectProperty: nav } as never)],
    ['χαρτοφυλάκιο: φόρτωση', () => createElement(PortfolioTab, { properties: [prop13], userId: 'u1', onSelectProperty: nav } as never)],
    ['συνεργάτες: ιδιώτης', () => createElement(TabReferral, { userId: 'u1', plan: 'free', profileType: 'individual' } as never)],
    ['συνεργάτες: επαγγελματίας', () => createElement(TabReferral, { userId: 'u1', plan: 'agency', profileType: 'professional' } as never)],
    ['ασφάλεια', () => createElement(SecuritySettings)],
    ['επωνυμία: κλειδωμένη', () => createElement(ReportBranding, { userId: 'u1', plan: 'free', onUpgrade: nav } as never)],
    ['τι έρχεται', () => createElement(SettingsRoadmap, { userId: 'u1', releaseFrom: 'owner' } as never)],
    ['υποστήριξη', () => createElement(SupportForm, { plan: 'agency' } as never)],
    ['γνώμη', () => createElement(Feedback, { target: 'general', embedded: true } as never)],
    ['σύγκριση πακέτων', () => createElement(PlanComparison, { profileType: 'professional', currentPlan: 'owner', paidPlan: 'owner', onUpgrade: nav } as never)],
    ['τιμολόγηση', () => createElement(Billing, { userId: 'u1' } as never)],
    ['αποθήκευση: σφάλμα', () => createElement(SaveNote, { state: 'error' })],
    ['αποθήκευση: έγινε', () => createElement(SaveNote, { state: 'saved' })],
    ['μαζική επιλογή', () => createElement(BulkActionBar, { count: 2, countLabel: '2', actions: [], onClear: nav } as never)],
    ['λογιστική που δεν διαβάστηκε', () => createElement(AccountingReadFailed, { onRetry: nav })],
    ['άδεια χρονιά, μακροχρόνια', () => createElement(AccountingStart, { year: 2026, income: { tab: 'tenant', label: 'Καταχώρηση ενοικίου', noun: 'ενοίκια' }, onIncome: nav, onExpense: nav })],
    ['άδεια χρονιά, χωρίς έσοδο', () => createElement(AccountingStart, { year: 2026, income: null, onIncome: nav, onExpense: nav })],
    ['εγγύηση', () => createElement(DepositView, { tenant: tenantRow, payments, damages: [], onReturned: nav })],
    ['είσπραξη από την Επισκόπηση', () => createElement(RentReceived, { onClose: nav, lines: rentLines, supabase: supa, propertyId: 'p1', tenantId: 't1', leaseViaBank: false, today: '2026-10-15', onSaved: nav })],
    ['μία δόση από την Επισκόπηση', () => createElement(RentReceived, { onClose: nav, lines: rentLines.slice(0, 1), supabase: supa, propertyId: 'p1', tenantId: 't1', leaseViaBank: true, today: '2026-10-15', onSaved: nav })],
  ];

  const items = [{ id: 'p1', name: 'Σπίτι Κηφισιά', status: '', address: null }];
  const screens: [string, () => ReactElement][] = [
    ['επιλογέας ακινήτου', () => createElement(PropertySwitcher, { items, activeId: 'p1', onSelect: () => {}, onAdd: () => {} })],
    ['κενός επιλογέας', () => createElement(PropertySwitcher, { items: [], activeId: null as unknown as string, onSelect: () => {}, onAdd: () => {} })],
    ['αναζήτηση', () => createElement(CommandPalette, { open: true, onClose: () => {}, items: [{ id: 'a', label: 'x', action: () => {} }] })],
    ['γλώσσα', () => createElement(LanguageSetting)],
    ['γλώσσα μηνυμάτων', () => createElement(MsgLanguageSetting)],
    ...more,
  ];
  for (const [name, el] of screens) {
    const before = renderToStaticMarkup(el());
    const greek = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'el' }, el()));
    const english = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, el()));
    ok(`${name}: τα ελληνικά ίδια ως το byte`, before === greek);
    ok(`${name}: τα ελληνικά είναι ελληνικά`, GREEK.test(strip(greek)));
    ok(`${name}: τα αγγλικά χωρίς ελληνικό γράμμα`, !GREEK.test(strip(english)));
    ok(`${name}: τα αγγλικά διαφέρουν`, english !== greek);
  }
  // ── Τα ποσά στα αγγλικά γράφονται όπως στα ελληνικά (απόφαση ιδιοκτήτη, lib/i18n/en/app/format.ts) ──
  const enAgenda = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, more[0][1]()));
  ok('ποσό στα αγγλικά: «35,66€», όχι «€35.66»', enAgenda.includes('35,66€') && !enAgenda.includes('€35'));
  const enCash = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, more[2][1]()));
  ok('ταμείο στα αγγλικά: «30,00€»', enCash.includes('30,00€'));
  ok('παρατήρηση στα αγγλικά: ποσά με ελληνική γραφή', enIns.some(i => /\d,\d{2}€/.test(`${i.detail} ${i.metric ?? ''}`)) && !enIns.some(i => /€\d/.test(`${i.detail} ${i.metric ?? ''}`)));
  const enPay = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, createElement(PaymentsView, { tenant: tenantRow, propertyId: 'p1', userId: 'u1', payments, onRefresh: nav })));
  ok('είσπραξη στα αγγλικά: «650,00€» και ημερομηνία «05/03/2026»', enPay.includes('650,00€') && enPay.includes('05/03/2026') && !enPay.includes('€650'));
  ok('είσπραξη στα αγγλικά: ο τρόπος της βάσης γράφεται αγγλικά', enPay.includes('Cash'));
  const enRr = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, more[more.length - 2][1]()));
  ok('είσπραξη από την Επισκόπηση: μήνας από τη δόση', enRr.includes('September 2026') || enRr.includes('Rent for September'));
  // ── Ό,τι φεύγει προς τον λογιστή μένει ελληνικό και η οθόνη το λέει ──
  const enFile = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, more.find(m => m[0] === 'αρχείο για τον λογιστή')![1]()));
  ok('αρχείο για τον λογιστή: λέει ότι είναι στα ελληνικά', enFile.includes(ACCOUNTING_EN.greekFile) && enFile.includes('File for your accountant'));
  const enPack = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, more.find(m => m[0] === 'πακέτο για τον λογιστή')![1]()));
  ok('πακέτο: λέει ότι τα αρχεία είναι στα ελληνικά', enPack.includes('The files are in Greek'));
  const lang = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, createElement(LanguageSetting)));
  ok('ο επιλογέας λέει «Language»', lang.includes('Language'));

  // ── Φάση 8: τα αιτήματα φεύγουν ελληνικά, οι όροι δεσμεύουν στα ελληνικά ──
  const enAsk = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, more.find(m => m[0] === 'αίτημα προς τον πελάτη, ένα')![1]()));
  ok('αίτημα: η οθόνη δείχνει την αγγλική φράση', enAsk.includes(A8.gap(g8[0].key, c8, st8)) && enAsk.includes('Ask for it'));
  const enTerms = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, createElement(FirmTermsCheck, { id: 't1', checked: false, onChange: nav })));
  ok('όροι: σύνδεσμος στην αγγλική μετάφραση και ότι δεσμεύει το ελληνικό', enTerms.includes('href="/en/terms#grafeia"') && enTerms.includes(A8.termsGreek));
  const elTerms = renderToStaticMarkup(createElement(FirmTermsCheck, { id: 't1', checked: false, onChange: nav }));
  ok('όροι: στα ελληνικά ο ελληνικός σύνδεσμος', elTerms.includes('href="/terms#grafeia"'));

  // ── Φάση 9: ο Λογαριασμός και η γρήγορη καταχώρηση ───────────────────
  const S9 = SETTINGS_EN;
  ok('ειδοποιήσεις συσκευής: κάθε λόγος στα αγγλικά', JSON.stringify(Object.keys(S9.device.reasons).sort()) === JSON.stringify(Object.keys(ENABLE_REASONS).sort()));
  const acts = ['password_changed', 'mfa_enabled', 'mfa_disabled', 'signed_out_all', 'org_renamed', 'member_invited', 'member_role_changed', 'member_revoked', 'member_edit_granted', 'member_edit_revoked', 'member_left', 'dpa_accepted', 'property_deleted', 'accountant_level', 'accountant_revoked', 'lease_declaration_submitted'];
  for (const a of acts) {
    const row = { id: 'a', action: a, created_at: '2026-11-30T10:00:00Z', actor_email: null, metadata: { email: 'm@example.gr', role: 'admin', reference: '123' } } as never;
    const en = activityEn(S9.activity, row);
    ok(`δραστηριότητα «${a}»: αγγλικά`, en !== a && !GREEK.test(en) && activityLabel(row) !== a);
  }
  ok('δραστηριότητα: άγνωστη ενέργεια, ποτέ το κλειδί', !activityEn(S9.activity, { action: 'x_y', metadata: {} } as never).includes('x_y') && !activityLabel({ action: 'x_y', metadata: {} } as never).includes('x_y'));
  const writeEn = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, createElement(WriteToUs, { en: S9.writeUs })));
  const writeEl = renderToStaticMarkup(createElement(WriteToUs, {}));
  // Φάση 13: οι δύο φόρμες έχουν πια δικό τους λεξικό· τίποτα δεν μένει ελληνικό.
  ok('γράψε μας: η φόρμα στα αγγλικά, χωρίς ελληνικό κομμάτι', writeEn.includes('Your message') && !writeEn.includes('lang="el"') && !GREEK.test(strip(writeEn)) && !writeEl.includes('lang="el"'));
  const qaEn = renderToStaticMarkup(createElement(AppLocaleProvider, { locale: 'en' }, createElement(EventModal, { form: { ...EMPTY_FORM, title: 'Boiler service tomorrow 10am', event_date: '', event_time: '' }, setForm: nav, onSave: nav, onClose: nav, editing: false, saving: false, conflicts: 0 } as never)));
  ok('γρήγορη καταχώρηση στα αγγλικά: «tomorrow 10am»', qaEn.includes('10:00') && qaEn.includes('Boiler service»'));
  ok('γρήγορη καταχώρηση στα ελληνικά: χωρίς αγγλικές λέξεις', parseQuickAdd('Boiler service tomorrow 10am', new Date()).date === null);

  if (failed) {
    console.error(`✗ ${failed} αποτυχίες:\n  ` + fails.join('\n  '));
    process.exit(1);
  }
  console.log(`✓ appLocale: ${passed} έλεγχοι`);
}
void main();

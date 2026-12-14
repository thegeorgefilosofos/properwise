'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΦΑΡΜΟΓΗ ΣΤΑ ΑΓΓΛΙΚΑ: ΛΕΞΙΚΟ ΑΝΑ ΟΘΟΝΗ, ΜΟΝΟ ΓΙΑ ΟΠΟΙΟΝ ΤΟ ΔΙΑΛΕΞΕ
// ─────────────────────────────────────────────────────────────────────────
// Ο πίνακας (/dashboard) κρατά τη διεύθυνσή του και η γλώσσα του έρχεται από
// την επιλογή του χρήστη (lib/i18n/locale.ts, appLocale). Το layout του τη
// δηλώνει με τον `AppLocaleProvider`, οπότε και το `useLocale()` την ξέρει.
//
// ΓΙΑΤΙ ΔΥΝΑΜΙΚΟ import(). Το ίδιο μέτρημα με τις αγγλικές σελίδες
// (lib/i18n/toolEn.ts, scripts/guard-en-client.mjs): λεξικό που εισάγεται
// στατικά από component πελάτη κατεβαίνει ΚΑΙ στον Ελληνα χρήστη. Εδώ κάθε
// λεξικό είναι δικό του κομμάτι (chunk) και κατεβαίνει μόνο όταν η γλώσσα
// είναι αγγλικά και η οθόνη του ανοίξει. Ο Ελληνας χρήστης δεν κατεβάζει
// τίποτα: το `useAppEn()` δίνει `null` και τα ελληνικά μένουν εκεί που ήταν,
// ίδια ως το τελευταίο byte.
//
// ΝΕΑ ΟΘΟΝΗ = ΕΝΑ ΚΛΕΙΔΙ ΣΤΟ `AppEn` ΚΑΙ ΕΝΑ ΣΤΟ `LOADERS`. Οι καρτέλες που
// φορτώνουν αργά (app/dashboard/components/lazyTabs.tsx) περιμένουν το λεξικό
// τους μέσα στον ίδιο φορτωτή (`withAppEn`), ώστε να μη δείξουν ούτε ένα
// καρέ ελληνικά σε όποιον διάλεξε αγγλικά.
// ═══════════════════════════════════════════════════════════════════════════
import { useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from './locale';
import { LocaleOverrideContext } from './useLocale';
import type { SHELL_EN } from './en/app/shell';
import type { SETTINGS_EN } from './en/app/settings';
import type { OVERVIEW_EN } from './en/app/overview';
import type { EXPENSES_EN } from './en/app/expenses';
import type { TENANTS_EN } from './en/app/tenants';
import type { ERRORS_EN } from './en/app/errors';
import type { ACCOUNTING_EN } from './en/app/accounting';
import type { CALENDAR_EN } from './en/app/calendar';
import type { ENFIA_EN } from './en/app/enfia';
import type { NOA_EN } from './en/app/noa';
import type { ACCOUNTANT_EN } from './en/app/accountant';
import type { ARCHIVE_EN } from './en/app/archive';
import type { LOAN_EN } from './en/app/loan';
import type { RENTAL_EN } from './en/app/rental';
import type { GUESTS_EN } from './en/app/guests';
import type { INVENTORY_EN } from './en/app/inventory';
import type { CONTACTS_EN } from './en/app/contacts';
import type { CHECKLIST_EN } from './en/app/checklist';
import type { RETURNS_EN } from './en/app/returns';
import type { PLAN_EN } from './en/app/plan';
import type { PORTFOLIO_EN } from './en/app/portfolio';
import type { REFERRAL_EN } from './en/app/referral';
import type { ACCOUNT_EN } from './en/app/account';
import type { BILLING_EN } from './en/app/billing';
import type { CONTRACTS_EN } from './en/app/contracts';
import type { BUDGET_EN } from './en/app/budget';
import type { MYAADE_EN } from './en/app/myaade';
import type { WIZARD_EN } from './en/app/wizard';

/** Ενα κλειδί ανά οθόνη ή ομάδα οθονών. */
export type AppEn = {
  shell: typeof SHELL_EN;
  settings: typeof SETTINGS_EN;
  overview: typeof OVERVIEW_EN;
  expenses: typeof EXPENSES_EN;
  tenants: typeof TENANTS_EN;
  /** Η Λογιστική, ο μετρητής «Έτοιμη για τον λογιστή» και το Ε2 (φάση 5). */
  accounting: typeof ACCOUNTING_EN;
  /** Το Ημερολόγιο και οι προθεσμίες (φάση 6). */
  calendar: typeof CALENDAR_EN;
  /** Οι πίνακες του ΕΝΦΙΑ (φάση 6). */
  enfia: typeof ENFIA_EN;
  /** Το περίβλημα της Νόας (φάση 7). Οι απαντήσεις της μένουν ελληνικές. */
  noa: typeof NOA_EN;
  /** Ο χώρος του λογιστή και τα γραφεία (φάση 8). Τα αρχεία μένουν ελληνικά. */
  accountant: typeof ACCOUNTANT_EN;
  /** Ο Φάκελος ακινήτου (φάση 10). Ονόματα αρχείων και κατηγορίες μένουν ελληνικά. */
  archive: typeof ARCHIVE_EN;
  /** Το Δάνειο (φάση 10). Οι κανόνες των προγραμμάτων μένουν ελληνικοί. */
  loan: typeof LOAN_EN;
  rental: typeof RENTAL_EN;
  guests: typeof GUESTS_EN;
  inventory: typeof INVENTORY_EN;
  contacts: typeof CONTACTS_EN;
  checklist: typeof CHECKLIST_EN;
  returns: typeof RETURNS_EN;
  /** Ο Σχεδιασμός με το περιεχόμενο του σχεδίου (φάση 13). */
  plan: typeof PLAN_EN;
  portfolio: typeof PORTFOLIO_EN;
  /** Το Πρόγραμμα συνεργατών· οι λέξεις χρέωσης έρχονται από τον διακομιστή. */
  referral: typeof REFERRAL_EN;
  /** Ο υπόλοιπος Λογαριασμός: ομάδα, ασφάλεια, επωνυμία, γραφεία, «Τι έρχεται», «Γράψε μας» (φάση 13). */
  account: typeof ACCOUNT_EN;
  /** Η σύγκριση πακέτων και τα στοιχεία τιμολόγησης· η συνδρομή μένει ελληνική. */
  billing: typeof BILLING_EN;
  /** Τα σφάλματα των ειδοποιήσεων (toast), δίδυμο του lib/core/dbError.ts. */
  errors: typeof ERRORS_EN;
  /** Τα Συμβόλαια (TabBills) και η ειδοποίηση «πληρώνεις παραπάνω». Τα πάνελ των κατηγοριών μένουν ελληνικά. */
  contracts: typeof CONTRACTS_EN;
  /** Ο Προϋπολογισμός (BillsBudget) με τα μηνύματα του useBudget. */
  budget: typeof BUDGET_EN;
  /** Η εισαγωγή του Ε9 και της πράξης ΕΝΦΙΑ από το myAADE (MyaadeImport, MyaadeSteps). */
  myaade: typeof MYAADE_EN;
  /** Ο οδηγός νέου ακινήτου και η επεξεργασία του (AddPropertyWizard, BulkImportCard). */
  wizard: typeof WIZARD_EN;
};
export type AppEnKey = keyof AppEn;

const LOADERS: { [K in AppEnKey]: () => Promise<AppEn[K]> } = {
  shell: () => import('./en/app/shell').then(m => m.SHELL_EN),
  settings: () => import('./en/app/settings').then(m => m.SETTINGS_EN),
  overview: () => import('./en/app/overview').then(m => m.OVERVIEW_EN),
  expenses: () => import('./en/app/expenses').then(m => m.EXPENSES_EN),
  tenants: () => import('./en/app/tenants').then(m => m.TENANTS_EN),
  accounting: () => import('./en/app/accounting').then(m => m.ACCOUNTING_EN),
  calendar: () => import('./en/app/calendar').then(m => m.CALENDAR_EN),
  enfia: () => import('./en/app/enfia').then(m => m.ENFIA_EN),
  noa: () => import('./en/app/noa').then(m => m.NOA_EN),
  accountant: () => import('./en/app/accountant').then(m => m.ACCOUNTANT_EN),
  archive: () => import('./en/app/archive').then(m => m.ARCHIVE_EN),
  loan: () => import('./en/app/loan').then(m => m.LOAN_EN),
  rental: () => import('./en/app/rental').then(m => m.RENTAL_EN),
  guests: () => import('./en/app/guests').then(m => m.GUESTS_EN),
  inventory: () => import('./en/app/inventory').then(m => m.INVENTORY_EN),
  contacts: () => import('./en/app/contacts').then(m => m.CONTACTS_EN),
  checklist: () => import('./en/app/checklist').then(m => m.CHECKLIST_EN),
  returns: () => import('./en/app/returns').then(m => m.RETURNS_EN),
  plan: () => import('./en/app/plan').then(m => m.PLAN_EN),
  portfolio: () => import('./en/app/portfolio').then(m => m.PORTFOLIO_EN),
  referral: () => import('./en/app/referral').then(m => m.REFERRAL_EN),
  account: () => import('./en/app/account').then(m => m.ACCOUNT_EN),
  billing: () => import('./en/app/billing').then(m => m.BILLING_EN),
  errors: () => import('./en/app/errors').then(m => m.ERRORS_EN),
  contracts: () => import('./en/app/contracts').then(m => m.CONTRACTS_EN),
  budget: () => import('./en/app/budget').then(m => m.BUDGET_EN),
  myaade: () => import('./en/app/myaade').then(m => m.MYAADE_EN),
  wizard: () => import('./en/app/wizard').then(m => m.WIZARD_EN),
};

const cache: Partial<AppEn> = {};
const pending: Partial<Record<AppEnKey, Promise<void>>> = {};
const listeners = new Set<() => void>();
let version = 0;

const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const snapshot = () => version;
const serverSnapshot = () => 0;

/**
 * Κατεβάζει το λεξικό μιας οθόνης, μία φορά. Αν το κομμάτι δεν κατέβει
 * (δίκτυο), η οθόνη μένει ελληνική και η επόμενη ζήτηση ξαναδοκιμάζει: ποτέ
 * κενά πεδία.
 */
export function loadAppEn(key: AppEnKey): Promise<void> {
  if (cache[key]) return Promise.resolve();
  const running = pending[key];
  if (running) return running;
  const p = LOADERS[key]().then(
    dict => { (cache as Record<AppEnKey, unknown>)[key] = dict; version++; listeners.forEach(l => l()); },
    () => { delete pending[key]; },
  );
  pending[key] = p;
  return p;
}

/** Η γλώσσα της σελίδας όπως την έγραψε η ρίζα (`<html lang>`), στον περιηγητή. */
const pageIsEn = (): boolean => typeof document !== 'undefined' && document.documentElement.lang === 'en';

/**
 * Φορτωτής καρτέλας που περιμένει και τα λεξικά της, μόνο στα αγγλικά. Στα
 * ελληνικά είναι ο ίδιος φορτωτής, χωρίς καμία επιπλέον αναμονή.
 */
export function withAppEn<M>(keys: readonly AppEnKey[], load: () => Promise<M>): () => Promise<M> {
  return () => (pageIsEn()
    ? Promise.all([load(), ...keys.map(loadAppEn)]).then(([m]) => m)
    : load());
}

/** Το λεξικό μιας οθόνης στα αγγλικά, ή `null` στα ελληνικά (και όσο κατεβαίνει). */
export function useAppEn<K extends AppEnKey>(key: K): AppEn[K] | null {
  const en = useContext(LocaleOverrideContext) === 'en';
  useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  useEffect(() => { if (en) void loadAppEn(key); }, [en, key]);
  return en ? (cache[key] ?? null) : null;
}

/** Η γλώσσα της εφαρμογής, για όσα σημεία τη θέλουν στη ρίζα της σελίδας. */
export function AppLocaleProvider({ locale, children }: { locale: Locale; children?: ReactNode }) {
  return <LocaleOverrideContext.Provider value={locale}>{children}</LocaleOverrideContext.Provider>;
}

/**
 * Γράφει την επιλογή στο cookie `pw_lang`, που διαβάζει το proxy.ts. Είναι το
 * ίδιο cookie με τον επιλογέα των δημόσιων σελίδων (app/LangSwitcher.tsx),
 * περιγραμμένο ήδη στην πολιτική απορρήτου.
 */
export function rememberAppLocale(locale: Locale): void {
  try {
    document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;
  } catch { /* χωρίς cookies η αλλαγή δεν κρατιέται· η σελίδα μένει ως έχει */ }
}

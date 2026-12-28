'use client';

import { settingsRow, hasAnySetting } from '@/lib/property/settingsRow';
import { useState, useEffect, useId, useRef, cloneElement, isValidElement, Children, Fragment } from 'react';
import { track, trackOnboarding, PRODUCT_EVENTS } from '@/lib/analytics/events';
import { HEATING_TYPES, normalizeHeating } from '@/lib/property/heating';
import { createClient } from '@/lib/supabase/client';
import * as properties from '@/lib/data/properties';
// Το προφίλ χρέωσης έχει ένα σπίτι: lib/data/billing.
import * as billing from '@/lib/data/billing';
import * as billStore from '@/lib/data/bills';
import { readCoOwners, mergeCoOwnerNames, hasCoOwnerDetails, writeCoOwners } from '@/lib/property/coOwners';
import { cleanDigits, powerSupplyFromNote, E2_POWER_SUPPLY_DIGITS } from '@/lib/property/powerSupply';
import { T, fe, fp, Modal, TT, Btn, ChipToggle, Segmented } from '@/components/Theme';
import { CustomSelect, DatePicker } from './UIComponents';
import { cleanAma, isValidAmaFormat, amaLengthLooksUnusual } from '@/lib/property/ama';
import { ATAK_SOURCE, ATAK_DIGITS, atakDigits, isAtak } from '@/lib/property/atak';
import { grossYieldOf } from '@/lib/property/grossYield';
import { STATUSES, BY_KEY, readStatus, writeStatus, type PropertyStatus } from '@/lib/property/status';
import { syncOwnerTaxDeadlines } from '@/lib/calendar/taxSync';
import { propertyTypeLabel, LAND_LIKE_TYPES } from '@/lib/property/types';
import { fillOnlyEmpty, firstFilled } from '@/lib/core/prefill';
import { fieldPlacement, PROPERTY_FIELDS, TENANT_FIELDS, OBJ_VALUE_WHOLE, type FieldContext, type Placement } from '@/lib/property/fields';
import { failed } from '@/lib/core/dbError';
import { notifyError } from '@/components/Toast';
import { PEA_CLASSES } from '@/lib/property/pea';
import { cleanPeaNumber, isoDay, peaReminderDrafts, PEA_NUMBER_MAX, PEA_REMINDER_DAYS } from '@/lib/property/peaExpiry';
import { syncPeaReminders } from '@/lib/calendar/peaSync';
import { athensToday } from '@/lib/core/time';
import { STR_BUSINESS_LABELS } from '@/lib/facts/strBusiness';
import type { TaxpayerPropInput } from '@/lib/accounting/taxpayerIncome';
import { firstTaxOf, taxDeadlineRow, enfiaDeadline, enfiaSplitText, enfiaSplitParts } from '@/lib/onboarding/firstTax';
import { stepLabels, PRIMARY_TYPES, MORE_TYPES, PRIMARY_STATUSES, MORE_STATUSES, DEFAULT_STATUS, typeNeedsMore, statusNeedsMore, defaultPropertyName } from '@/lib/onboarding/steps';
import type { EnfiaWizardInitial } from '@/lib/tools/enfiaCarry';
import { draftKey, readDraft, writeDraft, clearDraft, sameDraft, restoreDraft } from '@/lib/ui/dismiss';
import { confirmDiscard } from '@/components/ConfirmDialog';
import { useBackButton } from '@/components/useBackButton';
import { BulkImportCard } from './BulkImportCard';
import * as tenantStore from '@/lib/data/tenants';
import { ensureDpa } from '@/lib/legal/dpa';
import { blank, tenantDefaults, tenantFormProblem, tenantRow, formDueDay } from './TabTenantTypes';
import { leaseTermOf, LEASE_CATEGORY_LABELS, type LeaseCategory } from './TabTenantHelpers';
import { afterTenantSaved } from './tenantSaved';
import { enfiaGuess, enfiaGuessable } from '@/lib/onboarding/enfiaGuess';
import { useAppEn } from '@/lib/i18n/appEn';
import type { WizardEn } from '@/lib/i18n/en/app/wizard';

// Η ενεργειακή κλάση (ΠΕΑ) ζει στο lib/property/pea.ts: τη γράφει και η σάρωση
// του πιστοποιητικού, με το ίδιο λεξιλόγιο.

// ΤΟ ΛΕΞΙΛΟΓΙΟ ΤΩΝ ΚΑΤΑΣΤΑΣΕΩΝ ΔΕΝ ΞΑΝΑΓΡΑΦΕΤΑΙ ΕΔΩ.
//
// Υπήρχε δεύτερος πίνακας ετικετών και είχε ήδη αποκλίνει από τον κανονικό:
// η κεφαλίδα του ακινήτου έλεγε «Μακροχρόνια μίσθωση», ο οδηγός «Ενοικιάζεται»·
// η κεφαλίδα «Βραχυχρόνια μίσθωση», ο οδηγός «Εποχιακό»· και το «Προς πώληση»
// γραφόταν με δύο διαφορετικές κεφαλαιοποιήσεις. Ίδιο πεδίο, ίδια βάση, τρεις
// διαφωνίες — ο χρήστης δεν μπορούσε να ξέρει ότι μιλάει για το ίδιο πράγμα.
//
// Πηγή είναι το `lib/property/status.ts`, που κρατά και τις επεξηγήσεις και
// ξέρει τι γράφεται στη βάση (`writeStatus`) για κάθε επιλογή.

// Τύποι χωρίς όροφο / έτος κατασκευής (γη & βοηθητικοί χώροι): lib/property/types.ts
const LAND_LIKE = LAND_LIKE_TYPES;
// ── ΤΟ ΕΣΟΔΟ ΤΗΣ ΒΡΑΧΥΧΡΟΝΙΑΣ ΤΟ ΛΕΕΙ Ο ΙΔΙΟΚΤΗΤΗΣ, ΔΕΝ ΤΟ ΜΑΝΤΕΥΕΙ Η ΟΘΟΝΗ ──
//
// Εδώ ζούσε `const OCCUPANCY = 0.6`: ο οδηγός ζητούσε τιμή ανά διανυκτέρευση
// και έγραφε στο `target_rent` το `τιμή × 365 × 0,6 / 12`. Το εξήντα τοις εκατό
// δεν βγήκε από πουθενά — δεν είναι μέτρηση, δεν είναι πηγή, δεν είναι δική του
// υπόθεση. Και το `target_rent` δεν μένει στον οδηγό: το `computeYields` το
// πολλαπλασιάζει ×12 στη Σύγκριση, στις Αποδόσεις, στο Χαρτοφυλάκιο και στη
// δανειακή ικανότητα και το `buildE2Row` το χρησιμοποιεί ως ακαθάριστο σε
// ΦΟΡΟΛΟΓΙΚΟ ΕΝΤΥΠΟ όταν λείπουν καταγεγραμμένες διαμονές. Για 70€ τη νύχτα
// ήταν 15.330€ τον χρόνο, ενώ ο ίδιος άνθρωπος είχε εισπράξει 6.300€.
//
// Ο ίδιος ο δημόσιος υπολογιστής (ShortVsLongCalculator) το κάνει ήδη σωστά:
// ΖΗΤΑΕΙ την πληρότητα, δείχνει πίνακα ευαισθησίας και γράφει ρητά ότι τα ποσά
// απαντούν για την πληρότητα που μάντεψε ο χρήστης. Ο οδηγός ήταν η μοναδική
// οθόνη που μάντευε μόνη της.
//
// Τώρα ρωτά κατευθείαν το μέσο μηνιαίο έσοδο — αριθμό που ο ιδιοκτήτης βλέπει
// στις πληρωμές του. Ενα πεδίο αντί για δύο, καμία σταθερά και το άνοιγμα για
// επεξεργασία ξαναδείχνει ακριβώς ό,τι γράφτηκε.

// ΤΕΣΣΕΡΑ ΒΗΜΑΤΑ, ΟΧΙ ΠΕΝΤΕ (αξιολόγηση χρήστη, 20/10/2026). Το τέταρτο,
// «Επαφές», ήταν ένα κουμπί «Περισσότερα» και τίποτα άλλο: κάθε πεδίο του
// (ιδιοκτήτης, πάροχοι, διαχειριστής, ασφάλεια) είναι σπάνιο στο μητρώο
// πεδίων, τα στοιχεία του ιδιοκτήτη έρχονται από το προφίλ και οι πάροχοι από
// την πρώτη σάρωση. Ενα ολόκληρο βήμα για ένα πάτημα που κανείς δεν χρειάζεται
// την πρώτη μέρα. Τα ίδια πεδία ζουν τώρα στη «Σύνοψη», κλειστά, κάτω από τα
// στοιχεία που θα αποθηκευτούν: κανένα δεν χάθηκε, ο οδηγός παραμένει ο μόνος
// τους επεξεργαστής.
//
// ΚΑΙ ΔΥΟ ΟΘΟΝΕΣ ΓΙΑ ΝΕΟ ΑΚΙΝΗΤΟ (κριτική σχεδίασης, 13/11/2026). Η υποδοχή
// υπόσχεται τρία βήματα (lib/onboarding/steps.ts): τύπος, μίσθωμα, ο φόρος σου.
// Ο νέος οδηγός είναι ακριβώς αυτά: «Τύπος ακινήτου», «Μίσθωμα» με τον φόρο να
// βγαίνει καθώς γράφεται· η αποθήκευση ανοίγει την Επισκόπηση με τον φόρο
// στην κορυφή. Τα «Βασικά» (διεύθυνση, ΑΤΑΚ, εμβαδόν, ΠΕΑ) συμπληρώνονται μετά,
// από τη λίστα «Από πού ξεκινάς», που ανοίγει αυτόν τον οδηγό στο σωστό βήμα.
// Η επεξεργασία κρατά τρεις ενότητες, ως καρτέλες: όποιος διορθώνει ξέρει πού
// πάει και αποθηκεύει από όποια θέλει.
//
// ΚΑΡΤΕΛΕΣ, ΟΧΙ ΒΗΜΑΤΑ (κριτική σχεδίασης r2, 13/11/2026). Η επεξεργασία που
// άνοιγε από το «Συμπλήρωση» έδειχνε τη ράγα των τεσσάρων αριθμημένων κόμβων
// και διαβαζόταν σαν υποχρεωτικός οδηγός. Τώρα είναι τρεις καρτέλες χωρίς
// αριθμούς. Η «Σύνοψη» έφυγε: επαναλάμβανε όσα φαίνονται ήδη στις καρτέλες.
// Οι επαφές της (ιδιοκτήτης, πάροχοι, διαχειριστής, ασφάλεια) ζουν κλειστές
// στο τέλος των «Βασικών», το ίδιο κουτί με την ίδια ετικέτα.
const EDIT_STEPS = ['Τύπος', 'Βασικά', 'Οικονομικά'];
type Page = 'type' | 'basics' | 'money' | 'tenant';
const EDIT_PAGES: readonly Page[] = ['type', 'basics', 'money'];
const NEW_PAGES: readonly Page[] = ['type', 'money'];
// «ΠΟΙΟΣ ΤΟ ΝΟΙΚΙΑΖΕΙ;» (πάνελ πελατών, εύρημα 13). Στη μακροχρόνια μίσθωση ο
// οδηγός κρατούσε μόνο το μίσθωμα· ενοικιαστής, έναρξη και λήξη ζούσαν σε άλλη
// καρτέλα, κάτω από το «Περισσότερα». Τώρα μια τρίτη οθόνη, ΠΡΟΑΙΡΕΤΙΚΗ: το
// «Μίσθωμα» αποθηκεύει όπως πριν, με το ίδιο πλήθος πατημάτων (e2e:klik). Μια
// γραμμή του ανοίγει αυτή την οθόνη για όποιον θέλει. Στη ράγα μένει κάτω
// από το «Μίσθωμα»: δεν υπόσχεται βήμα που οι περισσότεροι δεν θα δουν.
const LEASE_PAGES: readonly Page[] = ['type', 'money', 'tenant'];

/** Μια γραμμή φόρμας: ποιο πεδίο είναι, πόσο πλάτος πιάνει και το χειριστήριό του. */
interface FormRow { id: string; span: 'auto' | 'full'; node: React.ReactNode; label?: string; group?: string }

/** Η ετικέτα όπως τη γράφει το μητρώο. Αγνωστο id → το ίδιο το id, ώστε να φαίνεται. */
const labelOf = (id: string) => PROPERTY_FIELDS.find(f => f.id === id)?.label ?? id;
/** Οι ετικέτες του ενοικιαστή, από το ίδιο μητρώο με την καρτέλα «Ενοικιαστές». */
const tenantLabelOf = (id: string) => TENANT_FIELDS.find(f => f.id === id)?.label ?? id;

// ── property_settings (χωριστός πίνακας, keyed by property_id) ───────────────
// Ίδια πεδία/ετικέτες με την καρτέλα «Ρυθμίσεις» (TabSettings).
interface PropertySettings {
  owner_name: string; owner_afm: string; owner_phone: string; owner_email: string;
  electricity_provider: string; water_provider: string; internet_provider: string;
  property_manager: string; property_manager_phone: string;
  insurance_company: string; insurance_policy: string; insurance_expiry: string; notes: string;
}
const INIT_SETTINGS: PropertySettings = {
  owner_name: '', owner_afm: '', owner_phone: '', owner_email: '',
  electricity_provider: '', water_provider: '', internet_provider: '',
  property_manager: '', property_manager_phone: '',
  insurance_company: '', insurance_policy: '', insurance_expiry: '', notes: '',
};

/**
 * Ό,τι γράφει ο χρήστης στον οδηγό, σε ένα αντικείμενο: για το «υπάρχουν
 * αλλαγές;» και για το πρόχειρο (lib/ui/dismiss.ts). Το βήμα δεν είναι αλλαγή.
 */
interface WizardForm {
  propType: string; statusKey: PropertyStatus | null; ama: string;
  name: string; address: string; postalCode: string; atak: string; sqm: string; floor: string; yearBuilt: string;
  value: string; objValue: string; enfia: string; purchasePrice: string; purchaseDate: string;
  rent: string; ownership: string; coOwners: string[];
  peaClass: string; heating: string; parking: string; storageSqm: string; powerSupply: string; bedrooms: string;
  peaNumber: string; peaIssued: string; peaExpiry: string;
  settings: PropertySettings;
  /** Το ποσό του ΕΝΦΙΑ είναι η εκτίμηση του «Δεν το ξέρω» και όχι του εκκαθαριστικού. */
  enfiaEstimate: boolean;
  /** «Ποιος το νοικιάζει;»: μόνο σε νέο ακίνητο με μακροχρόνια μίσθωση. */
  tenantName: string; leaseStart: string; leaseEnd: string; leaseCategory: LeaseCategory | '';
}
const WIZARD_DRAFT = 'property_wizard';
const STATUS_MISSING = 'Διάλεξε κατάσταση για να συνεχίσεις.';
// ΠΟΥ ΒΡΙΣΚΕΤΑΙ Η ΑΝΤΙΚΕΙΜΕΝΙΚΗ (πάνελ πελατών, εύρημα 12). Το συμβόλαιο
// αγοράς ή γονικής παροχής τη γράφει πάντα, γιατί από αυτήν βγαίνει ο φόρος
// μεταβίβασης. Το Ε9 όχι: κρατά τα στοιχεία του ακινήτου, όχι την αξία του.
// Και ολόκληρη, όχι το μερίδιο: ο ΕΝΦΙΑ κόβει μόνος του το ποσοστό.
const OBJ_WHERE = 'Γράφεται στο συμβόλαιο.';
const TENANT_NEEDS_DPA = 'Για τα στοιχεία του ενοικιαστή χρειάζεται αποδοχή της σύμβασης επεξεργασίας. Με «Αργότερα» αποθηκεύεται μόνο το ακίνητο.';
/** Στο «Ποιος το νοικιάζει;» το όνομα είναι προαιρετικό: το μήνυμα λέει και τον δρόμο χωρίς αυτό. */
const TENANT_PROBLEM = {
  full_name: 'Γράψε το ονοματεπώνυμο του ενοικιαστή ή πάτησε «Αργότερα».',
  lease_category: 'Διάλεξε είδος μίσθωσης: κατοικία ή επαγγελματική.',
  rent_iban: 'Έλεγξε τον IBAN.',
} as const;

// ── Εικονίδια ανά τύπο ακινήτου (inline SVG, currentColor) ──────────────────
function TypeIcon({ type }: { type: string }) {
  const p = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (type) {
    case 'apartment': // κτίριο διαμερισμάτων
      return <svg aria-hidden="true" {...p}><rect x="5" y="3" width="14" height="18" rx="1" /><path d="M9 7h.01M12 7h.01M15 7h.01M9 11h.01M12 11h.01M15 11h.01M9 15h.01M15 15h.01" /><path d="M11 21v-3h2v3" /></svg>;
    case 'house': // μονοκατοικία
      return <svg aria-hidden="true" {...p}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /><path d="M10 20v-6h4v6" /></svg>;
    case 'studio': // ενιαίος χώρος
      return <svg aria-hidden="true" {...p}><rect x="4" y="4" width="16" height="16" rx="1.5" /><path d="M4 14h16M14 4v10" /></svg>;
    case 'maisonette': // δύο επίπεδα
      return <svg aria-hidden="true" {...p}><path d="M4 21V9l8-6 8 6v12" /><path d="M4 13h16" /><path d="M10 21v-4h4v4" /></svg>;
    case 'office': // γραφείο
      return <svg aria-hidden="true" {...p}><rect x="4" y="3" width="16" height="18" rx="1" /><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2" /></svg>;
    case 'shop': // κατάστημα / storefront
      return <svg aria-hidden="true" {...p}><path d="M4 9l1-4h14l1 4" /><path d="M4 9a2 2 0 004 0 2 2 0 004 0 2 2 0 004 0 2 2 0 004 0" /><path d="M5 11v9h14v-9" /><path d="M9 20v-5h4v5" /></svg>;
    case 'warehouse': // αποθήκη
      return <svg aria-hidden="true" {...p}><path d="M3 21V8l9-4 9 4v13" /><path d="M3 21h18" /><rect x="7" y="12" width="10" height="9" /><path d="M7 16h10" /></svg>;
    case 'land': // οικόπεδο / πινακίδα
      return <svg aria-hidden="true" {...p}><path d="M4 20h16" /><path d="M6 20V6l7-2v16" /><path d="M13 8h5v5h-5" /></svg>;
    case 'parking': // parking
      return <svg aria-hidden="true" {...p}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M9 16V8h3.5a2.5 2.5 0 010 5H9" /></svg>;
    case 'storage': // αποθήκη κτιρίου / κιβώτιο
      return <svg aria-hidden="true" {...p}><rect x="4" y="6" width="16" height="14" rx="1" /><path d="M4 10h16" /><path d="M10 6V4h4v2" /><path d="M10 14h4" /></svg>;
    case 'villa': // φαρδύ σπίτι με δύο παράθυρα· η πισίνα στα 24 διαβαζόταν ως γάντζος
      return <svg aria-hidden="true" {...p}><path d="M2 11l10-7 10 7" /><path d="M4 10v10h16V10" /><path d="M9 20v-5h6v5M8 13h.01M16 13h.01" /></svg>;
    default: // other: «κάτι άλλο», όχι το (i) της πληροφορίας
      return <svg aria-hidden="true" {...p}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 12h.01M12 12h.01M16 12h.01" /></svg>;
  }
}

const num = (s: string) => { const v = parseFloat(s.replace(',', '.')); return isNaN(v) ? null : v; };

// ── Στυλ inputs (ίδιο look με το υπάρχον modal) ─────────────────────────────
const inputStyle: React.CSSProperties = {
  // Ύψος από την κοινή κλίμακα: ήταν καρφωμένο 40 σε ~25 πεδία του οδηγού, άρα
  // δεν ακολουθούσε το 44 που ζητά ο δείκτης-δάχτυλο (globals.css, pointer: coarse).
  width: '100%', padding: '10px 16px', height: T.h.lg, borderRadius: T.radius.xs,
  // ΤΟ ΟΡΙΟ ΤΟΥ ΠΕΔΙΟΥ, ΟΧΙ ΤΗΣ ΚΑΡΤΑΣ (κριτική σχεδίασης r6). Οι ημερομηνίες και οι
  // επιλογείς φορούσαν ήδη το --border-control (WCAG 1.4.11, 3:1)· τα πεδία κειμένου
  // το αχνό --border-default των καρτών, οπότε δίπλα δίπλα διέφεραν.
  border: '1px solid var(--border-control)', background: 'var(--bg-surface)',
  color: 'var(--text-primary)', fontSize: 14, fontFamily: T.font.sans,
  letterSpacing: 0, outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.15s, box-shadow 0.15s',
};
const numInputStyle: React.CSSProperties = { ...inputStyle, fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' };
/**
 * ΚΑΘΕ ΠΟΣΟ ΜΕ ΤΟ «€» ΜΕΣΑ ΣΤΟ ΠΕΔΙΟ (κριτική σχεδίασης r10). Το μίσθωμα και ο
 * ΕΝΦΙΑ το είχαν ως κατάληξη από το r2· η εμπορική, η αντικειμενική και η τιμή
 * αγοράς, στο ίδιο ανοιχτό κουτί από κάτω τους, το έγραφαν ακόμη στην ετικέτα
 * («Εμπορική αξία (€)»). Δύο γραφές της ίδιας μονάδας σε μία οθόνη. Το ίδιο και
 * το «%» του ποσοστού. Το πρώτο ντόπιο <input> παίρνει το id της ετικέτας
 * (`nameControl` κατεβαίνει στο <div>).
 */
const suffixInputStyle: React.CSSProperties = { ...numInputStyle, paddingRight: 36 };
// Συνάρτηση και όχι component: το `nameControl` κατεβαίνει μόνο σε ντόπιο <div>.
const suffixed = (unit: string, input: React.ReactElement) =>
  <div className="wiz-suffix">{input}<span aria-hidden>{unit}</span></div>;
const fieldCell: React.CSSProperties = { display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' };
const labelStyle: React.CSSProperties = {
  ...TT.label, display: 'flex', alignItems: 'flex-end', minHeight: 28, lineHeight: 1.3, marginBottom: 6,
};
/**
 * Ο τίτλος μιας ΟΜΑΔΑΣ επιλογών (Τύπος ακινήτου, Κατάσταση), όχι ετικέτα πεδίου
 * σε πλέγμα (κριτική σχεδίασης r10). Το ελάχιστο ύψος 28 του `labelStyle`
 * υπάρχει για να στοιχίζονται δίγραμμες ετικέτες δίπλα δίπλα· εδώ δεν έχει
 * γείτονα και πρόσθετε 10 αόρατα πάνω από το κείμενο, οπότε το πρώτο ερώτημα
 * καθόταν 42 κάτω από τη ράγα και το δεύτερο 35 κάτω από το πρώτο.
 */
const groupLabelStyle: React.CSSProperties = { ...TT.label, lineHeight: 1.3, margin: 0 };

// Όροφοι (ελληνική ονοματολογία): κείμενο, όχι αριθμός.
const FLOOR_OPTS = ['Υπόγειο', 'Ημιυπόγειο', 'Ισόγειο', 'Υπερυψωμένο ισόγειο', 'Ημιώροφος', '1ος', '2ος', '3ος', '4ος', '5ος', '6ος', '7ος και άνω', 'Δώμα / Ρετιρέ'];
const onFocus = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = 'var(--accent)'; e.target.style.boxShadow = '0 0 0 3px var(--accent-dim)'; };
const onBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = 'var(--border-control)'; e.target.style.boxShadow = 'none'; };


// ── Η ΕΤΙΚΕΤΑ ΔΙΝΕΙ ΤΟ ΟΝΟΜΑ, ΔΕΝ ΚΑΘΕΤΑΙ ΑΠΛΩΣ ΑΠΟ ΠΑΝΩ ────────────────────
//
// Η <label> ήταν ΑΔΕΛΦΟΣ του πεδίου μέσα σε <div>: ούτε htmlFor, ούτε id, ούτε
// τύλιγμα. Ο βλέπων διάβαζε το κείμενο από πάνω· ο αναγνώστης οθόνης άκουγε
// «επεξεργασία κειμένου» και τίποτε άλλο. Μετρημένα, 36 πεδία του οδηγού: 31
// ντόπια (30 <input> και 1 <textarea>), 3 CustomSelect και 2 DatePicker.
//
// Ενα id ανά στιγμιότυπο, από το useId. Στα ντόπια γίνεται id + htmlFor, οπότε
// το κλικ στην ετικέτα εστιάζει πλέον στο πεδίο, όπως παντού αλλού· στα σύνθετα
// γίνεται ariaLabel, που και τα δύο το δέχονται ήδη. Τα 36 σημεία κλήσης δεν
// άλλαξαν ούτε κατά μία λέξη.
/**
 * Βάζει όνομα στο ΠΡΩΤΟ χειριστήριο ενός πεδίου, όπου κι αν βρίσκεται.
 *
 * Επιστρέφει και το αν βρέθηκε ντόπιο στοιχείο, γιατί μόνο τότε έχει νόημα το
 * `htmlFor`: ένα CustomSelect παίρνει `ariaLabel` και δεν έχει id να δείξει.
 */
function nameControl(node: React.ReactNode, id: string, label: string): { node: React.ReactNode; native: boolean } {
  let done = false;
  let native = false;
  const walk = (n: React.ReactNode): React.ReactNode => {
    if (done || !isValidElement(n)) return n;
    const el = n as React.ReactElement<{ children?: React.ReactNode }>;
    if (typeof el.type === 'string') {
      // Πλαίσιο ή ομάδα: κατέβα μέσα του, μη το ονομάσεις.
      if (el.type === 'div' || el.type === 'span') {
        return cloneElement(el, undefined, Children.map(el.props.children, walk));
      }
      done = true; native = true;
      return cloneElement(el as React.ReactElement<Record<string, unknown>>, { id });
    }
    if (el.type === Fragment) {
      return cloneElement(el, undefined, Children.map(el.props.children, walk));
    }
    done = true;
    return cloneElement(el as React.ReactElement<Record<string, unknown>>, { ariaLabel: label });
  };
  const out = Children.map(node, walk);
  return { node: out, native };
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const id = useId();
  // ══════════════════════════════════════════════════════════════════════════
  // ΤΟ ΧΕΙΡΙΣΤΗΡΙΟ ΔΕΝ ΕΙΝΑΙ ΠΑΝΤΑ ΤΟ ΜΟΝΟ ΠΑΙΔΙ
  //
  // Η πρώτη γραφή κοίταζε μόνο το `isValidElement(children)`. Ισχυε όσο κάθε
  // πεδίο ήταν ένα σκέτο <input>. Μόλις τρία πεδία απέκτησαν και δεύτερο
  // κομμάτι —η υποσημείωση του ΑΤΑΚ, η λίστα συνιδιοκτητών, η γραμμή «ήρθαν
  // από το προφίλ σου»— τα παιδιά έγιναν ΠΙΝΑΚΑΣ, το `isValidElement` γύρισε
  // ψευδές και τα τρία πεδία έμειναν ΧΩΡΙΣ ΟΝΟΜΑ: η ετικέτα από πάνω δεν
  // έδειχνε πουθενά, ο αναγνώστης οθόνης διάβαζε «πλαίσιο κειμένου».
  //
  // Τώρα ψάχνεται το ΠΡΩΤΟ ντόπιο στοιχείο σε όποια μορφή κι αν έρθουν τα
  // παιδιά. Ντόπιο σημαίνει τύπος-συμβολοσειρά («input», «textarea»)· τα
  // σύνθετα (CustomSelect, DatePicker) έχουν συνάρτηση για τύπο και παίρνουν
  // `ariaLabel` αντί για id.
  // ══════════════════════════════════════════════════════════════════════════
  // ΚΑΙ ΤΟ ΚΑΤΕΒΑΙΝΕΙ ΜΕΣΑ ΣΤΟ FRAGMENT. Το `Children.toArray` σε ένα «<>…</>»
  // επιστρέφει ΕΝΑ παιδί, το ίδιο το fragment, του οποίου ο τύπος είναι
  // Symbol και όχι συμβολοσειρά — δηλαδή ένα σκέτο «βρες το πρώτο έγκυρο»
  // θα κολλούσε στο περιτύλιγμα και θα ονόμαζε αυτό. Η αναδρομή σταματά στο
  // πρώτο ντόπιο στοιχείο και δεν κοιτάζει βαθύτερα: όταν ένα πεδίο κρύβει
  // τρία <input> μέσα σε <div>, καθένα έχει τη ΔΙΚΗ του ετικέτα και δεν
  // επιτρέπεται να δανειστεί αυτή του γονέα.
  const named = nameControl(children, id, label);
  // Στο πλέγμα των δύο στηλών μια ετικέτα μπορεί να γίνει δίγραμμη (στα 375 η
  // «Αριθμός ασφαλιστηρίου» δίπλα στην «Ασφαλιστική»). Το κελί τεντώνει στο
  // ύψος της σειράς και το πεδίο κάθεται στη βάση του: τα πεδία μιας σειράς
  // στοιχίζονται χωρίς να μακραίνει κανένα.
  return <div style={fieldCell}><label htmlFor={named.native ? id : undefined} style={labelStyle}>{label}</label>{named.node}</div>;
}


interface ExistingProperty {
  id: string; name?: string | null; prop_type?: string | null; address?: string | null;
  postal_code?: string | null; sqm?: number | null; floor?: number | string | null; year_built?: number | null;
  value?: number | null; purchase_price?: number | null; target_rent?: number | null;
  ownership?: number | string | null; status_detail?: string | null; atak?: string | null;
  obj_value?: number | string | null; enfia?: number | string | null; pea_class?: string | null;
  heating?: string | null; purchase_date?: string | null; parking_spaces?: number | string | null;
  storage_sqm?: number | string | null; bedrooms?: number | string | null; rental_mode?: string | null;
  co_owners?: unknown; ama?: string | null; power_supply_no?: string | null;
  pea_number?: string | null; pea_issued?: string | null; pea_expiry?: string | null;
}
const s = (v: number | string | null | undefined) => (v == null ? '' : String(v));

// ── Layout helpers ──────────────────────────────────────────────────────────
const grid2: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 16 };
const grid3: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: 16 };

/**
 * Μια γραμμή της φόρμας: ταυτότητα πεδίου, πλάτος και το ίδιο το χειριστήριο.
 *
 * Η ΕΤΙΚΕΤΑ ΕΡΧΕΤΑΙ ΑΠΟ ΤΟ ΜΗΤΡΩΟ, εκτός αν το πεδίο αλλάζει όνομα ανάλογα με
 * την περίπτωση: το «Εμβαδόν» γίνεται «Εμβαδόν οικοπέδου» και ο «Στόχος
 * ενοικίου» γίνεται «Μέσο μηνιαίο έσοδο». Σε αυτές τις περιπτώσεις η οθόνη
 * περνά τη δική της, γιατί το μητρώο κρατά τον ΛΟΓΟ του πεδίου και όχι τη
 * διατύπωση της στιγμής.
 */
const row = (id: string, span: 'auto' | 'full', node: React.ReactNode, label?: string, group?: string): FormRow =>
  ({ id, span, node, label, group });
/** Οι επαφές μέσα στο ίδιο «Περισσότερα» με τα στοιχεία του ακινήτου, με δικό τους υπότιτλο. */
const CONTACTS = 'Επαφές';
/**
 * ΓΡΑΜΜΕΣ ΠΟΥ ΕΙΝΑΙ ΟΜΑΔΑ ΠΕΔΙΩΝ, ΟΧΙ ΠΕΔΙΟ (κριτική σχεδίασης r6). Το «Στοιχεία
 * ΠΕΑ» γραφόταν με την έντονη ετικέτα πεδίου, πάνω από τρεις ετικέτες ίδιου
 * βάρους, μέσα στον υπότιτλο «Ακίνητο» που ήταν μικρός και αχνός: το παιδί
 * ξεπερνούσε τον γονιό. Τώρα κάθε ομάδα γράφει το όνομά της όπως οι υπότιτλοι.
 */
const CLUSTERS = new Set(['prop.pea_cert', 'prop.providers', 'prop.manager', 'prop.insurance']);

/**
 * Το σώμα ενός βήματος: ό,τι χρειάζεται τώρα και από κάτω ένα κουμπί για ό,τι
 * χρειάζεται κάποτε.
 *
 * ΤΟ JSX ΔΕΝ ΑΠΟΦΑΣΙΖΕΙ ΤΙΠΟΤΑ. Η σειρά των γραμμών είναι η σειρά που τις
 * γράφει η οθόνη· το ΠΟΥ πάει η καθεμία το λέει το μητρώο. Ετσι ένας κανόνας
 * που αλλάζει (π.χ. τα υπνοδωμάτια γίνονται βασικά και στη μακροχρόνια)
 * αλλάζει σε ΕΝΑ σημείο και όχι σε τρία βήματα φόρμας.
 *
 * ΚΑΙ ΖΕΙ ΣΤΟ ΕΠΙΠΕΔΟ ΤΟΥ ΑΡΧΕΙΟΥ, ΟΧΙ ΜΕΣΑ ΣΤΟΝ ΟΔΗΓΟ. Γραμμένο μέσα στο
 * component, ο τύπος του θα ήταν ΝΕΟΣ σε κάθε απόδοση: η React θα το θεωρούσε
 * άλλο στοιχείο, θα ξήλωνε το προηγούμενο και θα προσάρτιζε καινούριο. Δηλαδή
 * το «Περισσότερα» θα έκλεινε μόνο του σε κάθε πληκτρολόγηση και ο χρήστης θα
 * έχανε το κουτί που έγραφε. Το `react-hooks/static-components` το είπε και
 * είχε δίκιο.
 */
function StepBody({ rows, place, after, W, defaultOpen = false }: {
  rows: FormRow[];
  /** Τα αγγλικά του οδηγού· `null` στα ελληνικά. */
  W?: WizardEn | null;
  place: (id: string) => Placement;
  after?: React.ReactNode;
  /** Ανοιχτό από την αρχή: όταν ο οδηγός ανοίγει για να γραφτεί ακριβώς κάτι από μέσα. */
  defaultOpen?: boolean;
}) {
  // Η κεφαλίδα του κλειστού κουτιού (με το πλήθος σε παρένθεση), του ανοιχτού,
  // και ο υπότιτλος των γραμμών χωρίς δική τους ομάδα.
  const moreTitle = W ? W.more : 'Περισσότερα στοιχεία';
  const lessTitle = W ? W.less : 'Λιγότερα στοιχεία';
  const groupTitle = W ? W.property : 'Ακίνητο';
  const labelFor = (id: string) => W?.label[id] ?? labelOf(id);
  const [open, setOpen] = useState(defaultOpen);
  const core = rows.filter(r => place(r.id) === 'core');
  // Η ΣΕΙΡΑ ΤΩΝ ΚΡΥΜΜΕΝΩΝ ΒΓΑΙΝΕΙ ΑΠΟ ΤΟ ΜΗΤΡΩΟ. Το JSX γράφει πρώτα όσα
  // ΣΥΝΗΘΩΣ φαίνονται και μετά τα σπάνια· όταν ένας κανόνας στέλνει κάποιο από
  // τα πρώτα στα «Περισσότερα» (τα υπνοδωμάτια σε μακροχρόνια μίσθωση), εκείνο
  // εμφανιζόταν ΠΡΩΤΟ στη λίστα, πριν από τον ταχυδρομικό κώδικα. Δύο
  // διαφορετικές σειρές για την ίδια φόρμα, ανάλογα με την κατάσταση του
  // ακινήτου, κάνουν τον χρήστη να ψάχνει.
  const order = new Map(PROPERTY_FIELDS.map((f, i) => [f.id, i]));
  const more = rows.filter(r => place(r.id) === 'more')
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  const cell = (r: FormRow) => {
    const label = r.label ?? labelFor(r.id);
    return (
      <div key={r.id} style={r.span === 'full' ? { gridColumn: '1 / -1' } : undefined}>
        {CLUSTERS.has(r.id)
          ? <div role="group" aria-label={label}><div className="wiz-more-head" aria-hidden="true">{label}</div>{r.node}</div>
          : <Field label={r.label ?? labelFor(r.id)}>{r.node}</Field>}
      </div>
    );
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {core.length > 0 && <div style={grid2}>{core.map(cell)}</div>}
      {after}
      {more.length > 0 && (
        <>
          {/* ΗΣΥΧΗ ΑΠΟΚΑΛΥΨΗ, ΟΧΙ ΤΡΙΤΗ ΚΑΡΤΑ (κριτική σχεδίασης r2, 13/11/2026).
              Ηταν κουτί με περίγραμμα και φόντο που απαριθμούσε δύο ονόματα
              («… και 4 ακόμη»): δύο γραμμές στα 375, κομμένο στα 320 και δίπλα
              στην κάρτα του φόρου διαβαζόταν σαν τρίτη κάρτα. Τώρα ένα κουμπί
              κειμένου με το πλήθος σε παρένθεση, 44 ύψος, χωρίς πλαίσιο. */}
          <button
            type="button"
            data-more
            className="wiz-disclose"
            onClick={() => setOpen(o => !o)}
            aria-expanded={open}
          >
            <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s' }}><path d="m9 18 6-6-6-6" /></svg>
            <span>{open ? lessTitle : `${moreTitle} (${more.length})`}</span>
          </button>
          {/* ΔΥΟ ΥΠΟΤΙΤΛΟΙ ΟΤΑΝ ΤΟ ΚΟΥΤΙ ΑΝΟΙΞΕΙ (κριτική σχεδίασης r4). Δεκαεπτά πεδία
              σε ένα πλέγμα γίνονταν συρτάρι με ό,τι να 'ναι· τώρα «Ακίνητο» και
              «Επαφές», ίδια σειρά με το μητρώο μέσα σε κάθε ομάδα. */}
          {open && (() => {
            const names = [...new Set(more.map(r => r.group ?? groupTitle))];
            if (names.length < 2) return <div style={grid2}>{more.map(cell)}</div>;
            return names.map(n => (
              <div key={n} className="wiz-more-group">
                <div className="wiz-more-head">{n}</div>
                <div style={grid2}>{more.filter(r => (r.group ?? groupTitle) === n).map(cell)}</div>
              </div>
            ));
          })()}
        </>
      )}
    </div>
  );
}

export default function AddPropertyWizard({ userId, onClose, onSaved, existing, focus, initial, onBulkImport, onSheetImport, hasProperties = false, otherProperties }: {
  userId: string; onClose: () => void; onSaved: (propertyId: string | null) => void; existing?: ExistingProperty | null;
  /** Τα υπόλοιπα ακίνητα του ιδιώτη: κρίνουν αν η βραχυχρόνια είναι επιχειρηματική. */
  otherProperties?: readonly TaxpayerPropInput[];
  /**
   * Ο,ΤΙ ΕΓΡΑΨΕ ΗΔΗ Ο ΕΠΙΣΚΕΠΤΗΣ ΣΤΟΝ ΥΠΟΛΟΓΙΣΤΗ ΕΝΦΙΑ (lib/tools/enfiaCarry.ts):
   * τετραγωνικά, ποσοστό, όροφος, βοηθητικοί χώροι. Μόνο σε νέο ακίνητο· στην
   * επεξεργασία μιλά το ίδιο το ακίνητο. Ο όροφος περνά μόνο αν είναι μία από
   * τις επιλογές του οδηγού.
   */
  initial?: EnfiaWizardInitial;
  /**
   * ΑΠΟ ΠΟΥ ΑΝΟΙΓΕΙ Ο ΟΔΗΓΟΣ. Η Λογιστική ζητά το ΑΦΜ του ιδιοκτήτη· με
   * `owner_afm` ο οδηγός ανοίγει στα «Βασικά» με τις επαφές ανοιχτές και τον
   * κέρσορα στο ΑΦΜ, αντί ο χρήστης να ψάξει καρτέλες για να το βρει.
   */
  focus?: 'owner_afm' | 'rent' | 'basics' | 'enfia' | null;
  /**
   * Η ΜΑΖΙΚΗ ΚΑΤΑΧΩΡΗΣΗ ΩΣ ΠΡΩΤΗ ΕΠΙΛΟΓΗ. Ο πίνακας τη δίνει σε ΚΑΘΕ νέα
   * καταχώρηση, με ή χωρίς ακίνητα (απόφαση ιδιοκτήτη 10/11/2026· ως τις
   * 09/11 μόνο χωρίς κανένα). Από την κριτική σχεδίασης r3 στέκει ως μία
   * ήσυχη γραμμή ΚΑΤΩ από την κατάσταση, σε κάθε πλάτος· ανοίγει την
   * εισαγωγή από Ε9 ή πράξη ΕΝΦΙΑ. Στην επεξεργασία δεν φαίνεται.
   */
  onBulkImport?: () => void;
  /** Ανοίγει την εισαγωγή από Excel (SheetImport.tsx). */
  onSheetImport?: () => void;
  /** Ο χρήστης έχει ήδη ακίνητα: η γραμμή λέει πώς τα βρίσκει η εισαγωγή. */
  hasProperties?: boolean;
}) {
  const supabase = createClient();
  // Η ΑΓΓΛΙΚΗ ΕΚΔΟΧΗ (lib/i18n/en/app/wizard.ts). Στα ελληνικά `null`: τίποτα δεν αλλάζει.
  const W = useAppEn('wizard');
  const S = useAppEn('shell');
  const X = useAppEn('errors');
  const fail = (el: string, en: string, e: unknown) => (W && X ? X.failed(en, e) : failed(el, e));
  const typeLabel = (t: string) => (W ? W.type(t) : propertyTypeLabel(t));
  const contacts = W ? W.contacts : CONTACTS;
  const isEdit = !!existing?.id;
  const seed = existing ? undefined : initial;
  const focusAfm = isEdit && focus === 'owner_afm';

  // ══════════════════════════════════════════════════════════════════════════
  // ΤΟ ΠΑΡΑΘΥΡΟ ΔΕΝ ΧΑΝΕΙ Ο,ΤΙ ΓΡΑΦΤΗΚΕ (έλεγχος 19/10/2026)
  //
  // Ένα σύρσιμο επιλογής κειμένου έξω από το πλαίσιο ή ένα αθέλητο Escape
  // έσβηνε πέντε βήματα. Τώρα:
  //   • `pristine` είναι η φόρμα όπως άνοιξε. Όσο η τρέχουσα διαφέρει, κάθε
  //     δρόμος κλεισίματος (φόντο, Escape, «×», «Ακύρωση») ρωτά πρώτα.
  //   • Σε νέο ακίνητο η φόρμα γράφεται ως πρόχειρο στο sessionStorage και
  //     ξαναγεμίζει στο επόμενο άνοιγμα στην ίδια καρτέλα. Σβήνει με την
  //     αποθήκευση, με το «Κλείσιμο χωρίς αποθήκευση» και με την αποσύνδεση.
  //   • Η προσυμπλήρωση από το προφίλ και η φόρτωση των ρυθμίσεων ενημερώνουν
  //     ΚΑΙ το `pristine`: δεν είναι αλλαγές του χρήστη.
  // ══════════════════════════════════════════════════════════════════════════
  const formKey = draftKey(WIZARD_DRAFT, userId);
  const [pristine, setPristine] = useState<WizardForm>(() => {
    const known = readCoOwners(existing?.co_owners);
    return {
      propType: existing?.prop_type || 'apartment',
      // ΜΙΑ κατάσταση, στο λεξιλόγιο της εφαρμογής (βλ. `statusKey` πιο κάτω).
      // ΠΡΟΕΠΙΛΕΓΜΕΝΗ Η ΣΥΧΝΟΤΕΡΗ (16/12/2026): η μακροχρόνια μίσθωση, η πρώτη
      // της λίστας. Ήταν κενή και το «Συνέχεια» δεν προχωρούσε πριν από δεύτερο
      // πάτημα· τώρα ο συνηθισμένος ιδιοκτήτης συνεχίζει με ένα. Αλλάζει με ένα
      // πάτημα σε άλλη κατάσταση.
      statusKey: existing ? readStatus(existing) : DEFAULT_STATUS,
      ama: cleanAma(existing?.ama || ''),
      name: existing?.name || '', address: existing?.address || '', postalCode: existing?.postal_code || '',
      // Το 0 είναι το «δεν δόθηκε» της βάσης (NOT NULL, προεπιλογή 0): ανοίγει
      // κενό, όχι «0», όπως το δείχνει και η σύνοψη (ABSENT).
      atak: existing?.atak || '', sqm: (Number(existing?.sqm) > 0 ? s(existing?.sqm) : '') || seed?.sqm || '',
      floor: s(existing?.floor) || (seed?.floor && FLOOR_OPTS.includes(seed.floor) ? seed.floor : ''),
      yearBuilt: s(existing?.year_built),
      value: s(existing?.value), objValue: s(existing?.obj_value), enfia: s(existing?.enfia),
      purchasePrice: s(existing?.purchase_price), purchaseDate: existing?.purchase_date || '',
      // Στη βραχυχρόνια το πεδίο ζητά τιμή ΑΝΑ ΔΙΑΝΥΚΤΕΡΕΥΣΗ, ενώ η βάση κρατά
      // μηνιαίο. Το πεδίο φόρτωνε ωμό το `target_rent`: άνοιγες ένα Airbnb ακίνητο
      // για να αλλάξεις τη διεύθυνση και έβρισκες 3.000 στην «τιμή ανά
      // διανυκτέρευση», με την προεπισκόπηση να λέει 657.000€ ετήσια έσοδα. Κάθε
      // αποθήκευση πολλαπλασίαζε ξανά το νούμερο.
      rent: s(existing?.target_rent),
      ownership: s(existing?.ownership) || seed?.ownership || '100',
      coOwners: known.length ? known.map(c => c.name) : [''],
      peaClass: existing?.pea_class || '', heating: normalizeHeating(existing?.heating),
      parking: s(existing?.parking_spaces), storageSqm: s(existing?.storage_sqm) || seed?.storageSqm || '',
      powerSupply: existing?.power_supply_no || '', bedrooms: s(existing?.bedrooms),
      peaNumber: existing?.pea_number || '', peaIssued: isoDay(existing?.pea_issued), peaExpiry: isoDay(existing?.pea_expiry),
      settings: INIT_SETTINGS,
      enfiaEstimate: false,
      tenantName: '', leaseStart: '', leaseEnd: '', leaseCategory: '',
    };
  });
  // Το πρόχειρο διαβάζεται ΜΙΑ φορά, μόνο για νέο ακίνητο και μόνο ό,τι έχει
  // τον σωστό τύπο (`restoreDraft`). Κατάσταση εκτός λίστας δεν περνά.
  const [draft] = useState<{ form: WizardForm; step: number } | null>(() => {
    if (isEdit) return null;
    const d = readDraft<Partial<WizardForm> & { step?: unknown }>(formKey);
    if (!d) return null;
    const form = restoreDraft(pristine as unknown as Record<string, unknown>, d) as unknown as WizardForm;
    if (form.statusKey !== null && !STATUSES.some(x => x.key === form.statusKey)) form.statusKey = null;
    if (!form.coOwners.length) form.coOwners = [''];
    if (sameDraft(form, pristine)) return null;
    // Πρόχειρο από τον οδηγό των πέντε βημάτων: το παλιό 4 (Σύνοψη) και το
    // παλιό 3 (Επαφές) πέφτουν και τα δύο στη Σύνοψη, όπου ζουν πια οι επαφές.
    // Και πρόχειρο από τον οδηγό των τεσσάρων: πέφτει στο «Μίσθωμα», το τελευταίο του νέου.
    const step = typeof d.step === 'number' && Number.isInteger(d.step) && d.step >= 0 ? Math.min(d.step, NEW_PAGES.length - 1) : 0;
    return { form, step };
  });
  const start = draft?.form ?? pristine;

  // Η Επισκόπηση ανοίγει την επεξεργασία στο μίσθωμα που λείπει («Οικονομικά»)
  // και η λίστα «Από πού ξεκινάς» στα «Βασικά», όχι στον τύπο.
  const focusRent = isEdit && focus === 'rent';
  const focusBasics = isEdit && focus === 'basics';
  // Η Επισκόπηση του ακινήτου που δεν νοικιάζεται ζητά τον ΕΝΦΙΑ που λείπει: τα
  // «Οικονομικά», με το πεδίο ορατό και τον δρομέα μέσα του.
  const focusEnfia = isEdit && focus === 'enfia';
  const [step, setStep] = useState(focusAfm ? EDIT_PAGES.indexOf('basics') : focusRent || focusEnfia ? EDIT_PAGES.indexOf('money') : focusBasics ? EDIT_PAGES.indexOf('basics') : draft?.step ?? 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  // Αλλαγή βήματος = νέα προσπάθεια· το παλιό σφάλμα δεν αφορά πια την οθόνη.
  const goStep = (next: (s: number) => number) => { setError(''); setStep(next); };
  // Id του ακινήτου που δημιουργήθηκε σε προηγούμενη, μισοτελειωμένη προσπάθεια
  // αποθήκευσης (βλ. save()) — κρατά το «δοκίμασε ξανά» πάνω στο ίδιο ακίνητο.
  const [createdId, setCreatedId] = useState<string | null>(null);

  const [propType, setPropType] = useState(start.propType);
  // «Άλλος τύπος…» και «Άλλη κατάσταση…»: ανοιχτά από την αρχή όταν η επιλογή ζει εκεί.
  // Ηταν «Όλοι οι τύποι» και «Όλες οι καταστάσεις» και διαβάζονταν ως φίλτρο (πάνελ πελατών, εύρημα 14).
  const [moreTypes, setMoreTypes] = useState(() => typeNeedsMore(start.propType));
  // ΜΙΑ κατάσταση, στο λεξιλόγιο της εφαρμογής. Η μετάφραση προς τις δύο
  // στήλες της βάσης γίνεται από το `writeStatus`, που τις γράφει ΜΑΖΙ.
  //
  // ΚΑΜΙΑ ΠΡΟΕΠΙΛΟΓΗ ΣΕ ΝΕΟ ΑΚΙΝΗΤΟ. Ηταν «Κενό» φωτισμένο από την αρχή, οπότε
  // ένα γρήγορο «Συνέχεια» έγραφε λάθος κατάσταση. Η κατάσταση κρίνει καρτέλες
  // και φορολογία. Το πρώτο βήμα δεν προχωρά χωρίς επιλογή (`canNext`).
  const [statusKey, setStatusKey] = useState<PropertyStatus | null>(start.statusKey);
  // Η προεπιλογή δεν είναι επιλογή του χρήστη: ώσπου να πατήσει κατάσταση, η
  // μαζική από το Ε9 μένει ο κύριος δρόμος (απόφαση 29/11/2026, BulkImportCard).
  const [statusPicked, setStatusPicked] = useState(() => !!draft);
  const [moreStatuses, setMoreStatuses] = useState(() => statusNeedsMore(start.statusKey));
  // Η μακροχρόνια μίσθωση ΝΕΟΥ ακινήτου έχει και την οθόνη «Ποιος το νοικιάζει;».
  const pages = isEdit ? EDIT_PAGES : statusKey === 'rent_long' ? LEASE_PAGES : NEW_PAGES;
  const page = pages[Math.min(step, pages.length - 1)];
  // Από το δεύτερο βήμα και μετά η επιλογή υπάρχει πάντα· το «vacant» εδώ μόνο
  // ικανοποιεί τον τύπο και δεν φτάνει ποτέ στη βάση.
  const status: PropertyStatus = statusKey ?? 'vacant';
  // Η βραχυχρόνια ΔΕΝ είναι πια ξεχωριστός διακόπτης: είναι μία από τις επτά καταστάσεις.
  const airbnb = statusKey === 'rent_short';
  // ΑΜΑ: πεδίο ΤΟΥ ΑΚΙΝΗΤΟΥ, ζητούμενο τη στιγμή που η κατάσταση γίνεται
  // βραχυχρόνια — όχι κρυμμένο σε accordion άλλης καρτέλας πίσω από τρίτο
  // διακόπτη (βλ. AMA_DEACTIVATIONS).
  const [ama, setAma] = useState(start.ama);

  const [name, setName] = useState(start.name);
  const [address, setAddress] = useState(start.address);
  const [postalCode, setPostalCode] = useState(start.postalCode);
  const [atak, setAtak] = useState(start.atak);
  const [sqm, setSqm] = useState(start.sqm);
  const [floor, setFloor] = useState(start.floor);
  const [yearBuilt, setYearBuilt] = useState(start.yearBuilt);

  const [value, setValue] = useState(start.value);
  const [objValue, setObjValue] = useState(start.objValue);
  const [enfia, setEnfia] = useState(start.enfia);
  const [purchasePrice, setPurchasePrice] = useState(start.purchasePrice);
  const [purchaseDate, setPurchaseDate] = useState(start.purchaseDate);
  const [rent, setRent] = useState(start.rent);
  const [ownership, setOwnership] = useState(start.ownership);
  // Συνιδιοκτήτες: όταν το ποσοστό < 100%, ζητάμε πλήθος (1–99) και ονόματα.
  // Η στήλη κρατά αντικείμενα {name, afm, pct, address}· ο οδηγός αλλάζει μόνο
  // ονόματα και τα υπόλοιπα (από την Κατανομή σε συνιδιοκτήτες) ξαναδένονται
  // στην αποθήκευση με το `mergeCoOwnerNames`.
  const knownCoOwners = readCoOwners(existing?.co_owners);
  const [coOwners, setCoOwners] = useState<string[]>(start.coOwners);
  const setCoOwnerCount = (n: number) => {
    const c = Math.max(1, Math.min(99, Math.floor(n) || 1));
    setCoOwners(prev => {
      const next = prev.slice(0, c);
      while (next.length < c) next.push('');
      return next;
    });
  };
  const setCoOwnerAt = (i: number, val: string) => setCoOwners(prev => prev.map((v, idx) => idx === i ? val : v));
  const [peaClass, setPeaClass] = useState(start.peaClass);
  // Τα στοιχεία του πιστοποιητικού: ο αριθμός μπαίνει στη δήλωση μίσθωσης και
  // από τη λήξη βγαίνουν οι υπενθυμίσεις (lib/property/peaExpiry.ts).
  const [peaNumber, setPeaNumber] = useState(start.peaNumber);
  const [peaIssued, setPeaIssued] = useState(start.peaIssued);
  const [peaExpiry, setPeaExpiry] = useState(start.peaExpiry);
  const peaDatesBad = !!peaIssued && !!peaExpiry && peaIssued > peaExpiry;
  const [heating, setHeating] = useState(start.heating);
  const [parking, setParking] = useState(start.parking);
  const [storageSqm, setStorageSqm] = useState(start.storageSqm);
  // Ε2 στήλη 18: ο αριθμός παροχής ρεύματος, όπως τον γράφει ο χρήστης.
  const [powerSupply, setPowerSupply] = useState(start.powerSupply);
  const powerCheck = cleanDigits(powerSupply);
  // Πρόταση από σαρωμένο λογαριασμό ρεύματος. Δεν γράφεται μόνη της: ο
  // χρήστης την επιβεβαιώνει με ένα πάτημα, γιατί η σάρωση μπορεί να διάβασε
  // αριθμό λογαριασμού πελάτη αντί για παροχή.
  const [powerHint, setPowerHint] = useState<string | null>(null);
  useEffect(() => {
    if (!existing?.id || existing.power_supply_no) return;
    let active = true;
    billStore.ofProperty<{ notes: string | null; created_at: string | null }>(
      supabase, existing.id, 'notes,created_at', userId, { category: 'electricity' },
    ).then(rows => {
      if (!active) return;
      const latest = [...rows].sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')));
      setPowerHint(latest.map(r => powerSupplyFromNote(r.notes)).find(Boolean) ?? null);
    });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.id]);
  const [bedrooms, setBedrooms] = useState(start.bedrooms);
  const [enfiaEstimate, setEnfiaEstimate] = useState(start.enfiaEstimate);
  // Τα πεδία της εκτίμησης (εμβαδόν, αντικειμενική) ανοιχτά κάτω από τον ΕΝΦΙΑ.
  const [estimating, setEstimating] = useState(start.enfiaEstimate);
  const [tenantName, setTenantName] = useState(start.tenantName);
  const [leaseStart, setLeaseStart] = useState(start.leaseStart);
  const [leaseEnd, setLeaseEnd] = useState(start.leaseEnd);
  const [leaseCategory, setLeaseCategory] = useState<LeaseCategory | ''>(start.leaseCategory);
  // Ο ενοικιαστής που γράφτηκε σε προηγούμενη, μισοτελειωμένη αποθήκευση: το
  // «δοκίμασε ξανά» δεν τον γράφει δεύτερη φορά (όπως το `createdId`).
  const [tenantId, setTenantId] = useState<string | null>(null);

  // property_settings (μόνο για υπάρχον ακίνητο υπάρχει ήδη γραμμή· για νέο τη δημιουργούμε στο save)
  const [settings, setSettings] = useState<PropertySettings>(start.settings);
  const setSf = (k: keyof PropertySettings) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setSettings(p => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    if (!existing?.id) return;
    let active = true;
    supabase.from('property_settings').select('*').eq('property_id', existing.id).maybeSingle()
      .then(({ data }) => {
        if (!active || !data) return;
        const loaded = { ...INIT_SETTINGS, ...(data as Partial<PropertySettings>) };
        setSettings(loaded);
        setPristine(p => ({ ...p, settings: loaded }));
      });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.id]);

  // ── Ο ΙΔΙΟΚΤΗΤΗΣ ΕΙΝΑΙ Ο ΙΔΙΟΣ ΣΕ ΚΑΘΕ ΑΚΙΝΗΤΟ ΤΟΥ ────────────────────────
  //
  // Ο πίνακας `property_settings` έχει `UNIQUE (property_id)`, άρα κρατά τα
  // στοιχεία ιδιοκτήτη ΑΝΑ ΑΚΙΝΗΤΟ. Ο οδηγός τα ζητούσε κενά κάθε φορά: όνομα,
  // ΑΦΜ, τηλέφωνο, email — τέσσερα πεδία επί κάθε νέο ακίνητο, για το ίδιο
  // ακριβώς πρόσωπο. Το ΑΦΜ είναι εννιά ψηφία που πληκτρολογούνται λάθος· και
  // αρκεί ένα λάθος ψηφίο σε ένα ακίνητο για να κοπεί η δήλωση μισθωτηρίου.
  //
  // Η μία πηγή είναι το προφίλ του χρήστη (`billing_profiles`, μία γραμμή ανά
  // χρήστη) — εκεί όπου ήδη συμπληρώνει τα ίδια στοιχεία για τα παραστατικά.
  // Δεν αντιγράφουμε από «κάποιο άλλο ακίνητο»: αυτό θα διαιώνιζε το λάθος του
  // πρώτου. Το email έρχεται από τον λογαριασμό σύνδεσης, που είναι βέβαιο.
  //
  // Ισχύει ΜΟΝΟ για νέο ακίνητο και μόνο σε κενά πεδία: αν ο χρήστης πρόλαβε
  // να γράψει κάτι όσο φόρτωνε, ό,τι έγραψε μένει (fillOnlyEmpty).
  useEffect(() => {
    if (existing?.id) return;
    let active = true;
    (async () => {
      const [prof, { data: auth }] = await Promise.all([
        billing.profile<Record<string, string | null>>(
          supabase, userId, 'owner_name, full_name, company_name, afm, phone'),
        supabase.auth.getUser(),
      ]);
      if (!active) return;
      const p = prof;
      const proposed = {
        // ΚΑΙ ΤΟ ΟΝΟΜΑ ΤΗΣ ΕΓΓΡΑΦΗΣ (20.10.2026). Η φόρμα εγγραφής το γράφει στο
        // `user_metadata.full_name` και όχι στο προφίλ, οπότε σε 5 από 5
        // λογαριασμούς ο οδηγός ζητούσε ξανά το όνομα που ο χρήστης είχε δώσει
        // ένα λεπτό πριν. Μένει τελευταίο: ό,τι έγραψε στο προφίλ υπερισχύει.
        owner_name:  firstFilled(p?.owner_name, p?.full_name, p?.company_name,
          (auth?.user?.user_metadata as { full_name?: string } | undefined)?.full_name),
        owner_afm:   firstFilled(p?.afm),
        owner_phone: firstFilled(p?.phone),
        owner_email: firstFilled(auth?.user?.email),
      };
      setSettings(cur => ({ ...cur, ...fillOnlyEmpty(proposed, { ...cur }) }));
      setPristine(p => ({ ...p, settings: { ...p.settings, ...fillOnlyEmpty(proposed, { ...p.settings }) } }));
    })();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.id, userId]);

  const isLandLike = LAND_LIKE.has(propType);
  // Συνιδιοκτησία: ποσοστό < 100% ⇒ ζητάμε συνιδιοκτήτες.
  const ownershipN = num(ownership);
  const isShared = ownershipN != null && ownershipN > 0 && ownershipN < 100;
  // Airbnb ⇒ status seasonal
  const dbStatus = writeStatus(status);

  const valueN = num(value);
  const rentN = num(rent);
  // Η αντικειμενική αξία τροφοδοτεί την απόδοση όταν λείπει η εμπορική
  // (lib/property/grossYield.ts, καθρέφτης του resolveValue).
  const gy = grossYieldOf({ rent: rentN, value: valueN, objValue: num(objValue) });
  // Η ΑΠΟΔΟΣΗ ΩΣ ΓΡΑΜΜΗ, ΟΧΙ ΔΕΥΤΕΡΗ ΚΑΡΤΑ. Ηταν μπλε κουτί με δικό του μεγάλο
  // αριθμό κάτω από τον φόρο και ξανάγραφε τα ετήσια έσοδα που λέει ήδη η
  // σημείωση. Ενας κύριος αριθμός ανά κάρτα· η βάση (εμπορική ή αντικειμενική
  // αξία) γράφεται στην ετικέτα, γιατί η ίδια απόδοση λέει άλλο σε καθεμία.
  // Μέσα στην κάρτα του φόρου όταν εκείνη βγαίνει, μόνη της όταν όχι.
  const yieldRow = (solo: boolean) => gy && (
    <div className="wiz-tax-row" data-solo={solo ? '' : undefined} title={W ? W.grossYieldSub(gy.annualRent, gy.basis === 'market', gy.base) : `Ετήσια έσοδα ${fe(gy.annualRent)} επί ${gy.basis === 'market' ? 'εμπορικής' : 'αντικειμενικής'} αξίας ${fe(gy.base)}`}>
      <span style={{ minWidth: 0 }}>{W ? W.grossYieldOn(gy.basis === 'market') : `Μεικτή απόδοση · επί ${gy.basis === 'market' ? 'εμπορικής' : 'αντικειμενικής'} αξίας`}</span>
      <span className="wiz-tax-date">{fp(gy.pct)}</span>
    </div>
  );

  // ── Ο ΦΟΡΟΣ ΤΟΥ ΜΙΣΘΩΜΑΤΟΣ, ΚΑΘΩΣ ΓΡΑΦΕΤΑΙ ──────────────────────────────
  // Ο ίδιος υπολογισμός με την κάρτα του πρώτου φόρου και το πλακίδιο της
  // Επισκόπησης (lib/onboarding/firstTax.ts). Ο χρήστης βλέπει τι σημαίνει το
  // ποσό που γράφει πριν πατήσει αποθήκευση, όχι τρεις οθόνες μετά.
  //
  // ΚΑΙ ΟΙ ΠΡΟΘΕΣΜΙΕΣ ΖΟΥΝ ΣΤΗΝ ΙΔΙΑ ΚΑΡΤΑ. Ηταν δεύτερο παράθυρο μετά την
  // αποθήκευση («Το ακίνητο αποθηκεύτηκε»), ένα πέπλο ακόμη πριν φτάσει ο
  // χρήστης στην Επισκόπηση. Εδώ τις βλέπει τη στιγμή που γράφει το ποσό.
  const [today] = useState(athensToday);
  const taxLabelId = useId();
  const draftTax = statusKey
    ? firstTaxOf({ id: existing?.id ?? 'draft', ...dbStatus, target_rent: rentN != null && rentN > 0 ? rentN : null, ownership: num(ownership) ?? 100 }, today, otherProperties)
    : null;
  // Τρίτο βραχυχρόνιο: επιχειρηματικό εισόδημα, κανένα ποσό φόρου ενοικίων (lib/facts/strBusiness.ts).
  const strBusiness = !!draftTax?.strBusiness;
  const SB = W ? W.strBusiness : STR_BUSINESS_LABELS;
  // ΜΙΑ ΓΡΑΜΜΗ, Η ΔΗΛΩΣΗ ΤΟΥ ΙΔΙΟΥ ΕΙΣΟΔΗΜΑΤΟΣ (κριτική σχεδίασης r3). Το
  // ποσό είναι ο φόρος των ενοικίων του `draftTax.year`· η γραμμή είναι η
  // δήλωση που τον φορολογεί, τον επόμενο χρόνο, με την ετικέτα βεβαιότητας
  // του ημερολογίου. Η συνάρτηση `taxDeadlineRow`.
  //
  // ΑΚΙΝΗΤΟ ΠΟΥ ΔΕΝ ΝΟΙΚΙΑΖΕΤΑΙ: Η ΚΑΡΤΑ ΕΙΝΑΙ Ο ΕΝΦΙΑ (κριτική σχεδίασης r4). Το
  // βήμα λέγεται «ΕΝΦΙΑ» και η κάρτα έλεγε μόνο τι ΔΕΝ ισχύει («Φόρος
  // ενοικίων… Δεν νοικιάζεται»). Τώρα γράφει «ΕΝΦΙΑ {έτος}», το ποσό που
  // πληκτρολογεί ο χρήστης και από κάτω την επόμενη δόση από το ημερολόγιο.
  // ── «ΔΕΝ ΤΟ ΞΕΡΩ, ΥΠΟΛΟΓΙΣΜΟΣ» (πάνελ πελατών, εύρημα 12) ───────────────────
  // Η εκτίμηση ΔΕΝ γράφεται στο πεδίο ως αριθμός του χρήστη: βγαίνει σε κάθε
  // απόδοση από ό,τι γράφει τώρα η φόρμα (εμβαδόν, αξία, όροφος, μερίδιο), με
  // την ίδια μηχανή που δίνει την εκτίμηση της Επισκόπησης (lib/onboarding/enfiaGuess.ts).
  // Μόλις ο ιδιοκτήτης γράψει δικό του ποσό, μετρά εκείνο.
  // Γήπεδο ή οικόπεδο: ο πίνακας των κτισμάτων δεν ισχύει, άρα ούτε εκτίμηση.
  const canGuess = enfiaGuessable(propType);
  const guessing = enfiaEstimate && canGuess;
  const enfiaGuessed = guessing
    ? enfiaGuess({ objValue, value, sqm, yearBuilt, floor, propType, ownership, year: Number(today.slice(0, 4)) })
    : null;
  const enfiaShown = guessing ? (enfiaGuessed != null ? String(enfiaGuessed) : '') : enfia;
  const enfiaN = num(enfiaShown);
  // Οι δόσεις από το ποσό που γράφεται (κριτική σχεδίασης r5): 60€ είναι έξι, όχι δώδεκα.
  const enfiaInfo = draftTax && !draftTax.rented ? enfiaDeadline(status, today, enfiaN) : null;
  const draftRow = draftTax?.rented ? taxDeadlineRow(status, draftTax.year) : enfiaInfo?.row ?? null;
  const taxShown = !!draftTax && (draftTax.rented ? draftTax.annual > 0 : enfiaN != null && enfiaN > 0);
  // ΙΔΙΟ ΣΧΗΜΑ ΑΔΕΙΟ ΚΑΙ ΓΕΜΑΤΟ (κριτική σχεδίασης r3 και r4). Με το πρώτο
  // πλήκτρο η κάρτα ψήλωνε 33 και το «Περισσότερα» έφευγε κάτω από τον δείκτη.
  // Η μπάρα-σκελετός που κρατούσε τη θέση διαβαζόταν ως «φορτώνει». Τώρα στη
  // θέση του ποσού κάθεται η ίδια η οδηγία, στο ύψος του ποσού· η γραμμή
  // της σημείωσης κρατά το ύψος της άδεια.
  const taxLabel = draftTax ? (W ? (strBusiness ? SB.tax(draftTax.year) : draftTax.rented ? W.taxRent(draftTax.year) : W.taxEnfia(enfiaInfo?.year ?? null))
    : strBusiness ? SB.tax(draftTax.year) : draftTax.rented ? `Φόρος ενοικίων ${draftTax.year}` : enfiaInfo ? `ΕΝΦΙΑ ${enfiaInfo.year}` : 'ΕΝΦΙΑ') : '';
  // Η κάρτα λέει ότι το ποσό είναι εκτίμηση, όχι το εκκαθαριστικό.
  const taxTitle = taxLabel && enfiaGuessed != null && !draftTax?.rented ? `${taxLabel}${W ? W.estimateTag : ', εκτίμηση'}` : taxLabel;
  const taxHint = draftTax?.rented ? (W ? W.taxHintRent : 'Γράψε το μίσθωμα και ο φόρος βγαίνει εδώ.') : (W ? W.taxHintEnfia : 'Γράψε τον ΕΝΦΙΑ του εκκαθαριστικού.');
  // Η ΚΑΡΤΑ ΤΟΥ ΕΝΦΙΑ ΛΕΕΙ ΚΑΤΙ ΠΟΥ Ο ΧΡΗΣΤΗΣ ΔΕΝ ΕΓΡΑΨΕ (κριτική σχεδίασης r5): τη
  // διαίρεση σε δόσεις, από την ίδια `enfiaInstalments` με την ατζέντα. Η
  // οδηγία «Όπως γράφει το εκκαθαριστικό.» πήγε κάτω από το πεδίο, όπως στο μίσθωμα.
  // Η ΔΙΑΙΡΕΣΗ ΑΘΡΟΙΖΕΤΑΙ (r6): «11 δόσεις των 26,66€ και μία των 26,74€», όχι
  // «12 δόσεις των 26,66€, η τελευταία 26,74€» (12 × 26,66 = 319,92).
  // ΜΙΑ ΔΟΣΗ, ΚΑΜΙΑ ΔΙΑΙΡΕΣΗ (κριτική σχεδίασης r9): η γραμμή από κάτω λέει ήδη
  // «Πληρωμή σε μία δόση»· το «Σε μία δόση.» ήταν η ίδια πρόταση δεύτερη φορά.
  const enfiaSplit = enfiaInfo && enfiaInfo.count > 1 ? (W ? W.split(enfiaSplitParts(enfiaInfo)) : enfiaSplitText(enfiaInfo)) : '';
  // ΕΚΤΙΜΗΣΗ, ΟΧΙ ΠΡΟΓΡΑΜΜΑ ΔΟΣΕΩΝ (αξιολόγηση #778). Ο αριθμός και η ημερομηνία
  // της επόμενης δόσης θα έδιναν ακρίβεια εκκαθαριστικού σε ποσό που δεν είναι
  // εκκαθαριστικό. Με εκτίμηση η κάρτα κρατά μόνο το ετήσιο ποσό.
  const estimateCard = enfiaGuessed != null && !draftTax?.rented;
  const taxNote = !draftTax || !taxShown || estimateCard ? '' : strBusiness ? SB.note() : draftTax.rented ? (W ? W.taxNoteRent(draftTax.annual) : `Ενδεικτικά, για έσοδα ${fe(draftTax.annual)} τον χρόνο.`) : enfiaSplit;
  // Η γραμμή κάτω από το ποσό, στα αγγλικά από την ίδια την υποχρέωση (όχι από το ελληνικό κείμενο).
  const rowText = (r: { title: string; date: string; ob?: unknown }, o: Parameters<WizardEn['row']>[1]): [string, string] =>
    (W && r.ob ? W.row(r as Parameters<WizardEn['row']>[0], o) : null) ?? [r.title, r.date];
  const rentTaxPreview = draftTax && (
    <section className="wiz-tax" aria-labelledby={taxLabelId}>
      <div id={taxLabelId} className="wiz-tax-label">{taxTitle}</div>
      {/* Μόνο το ποσό ακούγεται όταν αλλάζει, όχι όλη η κάρτα σε κάθε πλήκτρο. */}
      <div aria-live="polite">
        <div className="wiz-tax-amount" data-empty={taxShown ? undefined : ''}>
          {taxShown ? strBusiness ? SB.omitted : fe(draftTax.rented ? draftTax.tax : enfiaN!) : taxHint}
        </div>
        {/* Με εκτίμηση η κάρτα έχει μόνο τίτλο και ποσό: χωρίς την κενή γραμμή της
            σημείωσης, ώστε να μη μένει αέρας κάτω από το ποσό σαν κάτι να λείπει. */}
        {!estimateCard && <div className="wiz-tax-note">{taxNote}</div>}
      </div>
      {estimateCard ? null : draftRow ? (
        // Η ΔΟΣΗ ΤΟΥ ΙΔΙΟΥ ΕΤΟΥΣ ΚΑΤΩ ΑΠΟ ΤΟ ΠΟΣΟ ΤΟΥ (r7, r8): όταν πέρασε, σβηστή.
        <div className="wiz-tax-row" data-past={enfiaInfo?.paidOff ? '' : undefined}>
          <span style={{ minWidth: 0 }}>{rowText(draftRow, { paidOff: enfiaInfo?.paidOff, single: enfiaInfo?.count === 1 })[0]}</span>
          <span className="wiz-tax-date">{rowText(draftRow, { paidOff: enfiaInfo?.paidOff, single: enfiaInfo?.count === 1 })[1]}</span>
        </div>
      ) : !draftTax.rented && !taxShown && (
        // ΧΩΡΙΣ ΠΟΣΟ, ΚΑΜΙΑ ΔΟΣΗ (κριτική σχεδίασης r5): το πλήθος βγαίνει από το
        // ποσό, οπότε η γραμμή λέει μόνο αυτό. Κρατά και τη θέση της γραμμής.
        <div className="wiz-tax-row" data-empty="">{W ? W.fromAmount : 'Οι δόσεις βγαίνουν από το ποσό.'}</div>
      )}
      {/* ΤΟ ΕΠΟΜΕΝΟ ΕΚΚΑΘΑΡΙΣΤΙΚΟ ΣΤΟ ΤΕΛΟΣ, ΧΩΡΙΣ ΠΟΣΟ (r6, r7, r8): όταν οι δόσεις του έτους
          τελείωσαν ή όταν το έτος δεν έχει ακόμη εκδοθεί στο ημερολόγιο, μόνο έτος
          και μήνας. Ούτε ποσό ούτε πλήθος δόσεων πριν εκδοθεί. */}
      {!draftTax.rented && taxShown && !estimateCard && enfiaInfo?.next && (
        <div className="wiz-tax-row">
          <span style={{ minWidth: 0 }}>{rowText(enfiaInfo.next, { head: Number(/\d{4}/.exec(enfiaInfo.next.title)?.[0]) || undefined, monthOnly: true })[0]}</span>
          <span className="wiz-tax-date">{rowText(enfiaInfo.next, { head: Number(/\d{4}/.exec(enfiaInfo.next.title)?.[0]) || undefined, monthOnly: true })[1]}</span>
        </div>
      )}
      {yieldRow(false)}
    </section>
  );

  // ΣΕ ΝΟΙΚΙΑΣΜΕΝΟ ΑΚΙΝΗΤΟ ΡΩΤΑΜΕ ΤΟ ΕΝΟΙΚΙΟ, ΟΧΙ ΤΟΝ ΣΤΟΧΟ (αξιολόγηση
  // χρήστη, 20/10/2026). Ο ιδιοκτήτης που μόλις διάλεξε «Μακροχρόνια μίσθωση»
  // διάβαζε «Στόχος ενοικίου» και δεν ήξερε τι να γράψει: έχει ενοίκιο, όχι
  // στόχο. Το πεδίο είναι το ίδιο (`target_rent`) και πηγαίνει εκεί όπου η
  // εφαρμογή ζητά ήδη το μίσθωμα μισθωμένου ακινήτου χωρίς καταχωρημένη μίσθωση:
  // απόδοση, φόρος ενοικίων (lib/facts/taxIncome.ts, κανόνας 4) και Ε2
  // (lib/billing/e2.ts). Μόλις γραφτεί ενοικιαστής με μίσθωμα, μετρά εκείνο,
  // οπότε δεν υπάρχει δεύτερη πηγή που να διαφωνεί. Στο κενό, στην ανακαίνιση,
  // στην πώληση και στο αμφισβητούμενο μένει «στόχος», γιατί εκεί είναι.
  const leased = statusKey === 'rent_long';
  // Το «€» ζει μέσα στο πεδίο, ως κατάληξη (κριτική σχεδίασης r2), όχι δεύτερη φορά στην ετικέτα.
  const rentLabel = W ? W.rentLabel(airbnb, leased) : airbnb ? 'Μέσο μηνιαίο έσοδο' : leased ? 'Μηνιαίο μίσθωμα' : 'Στόχος ενοικίου ανά μήνα';
  const sqmLabel = W ? W.sqm(propType === 'land') : propType === 'land' ? 'Εμβαδόν οικοπέδου (τ.μ.)' : 'Εμβαδόν (τ.μ.)';

  const canNext = page === 'type' ? !!propType && statusKey !== null : true;
  // Οι ομάδες επιλογών του πρώτου βήματος ονομάζονται από τον τίτλο τους.
  const typeGroupId = useId();
  const statusGroupId = useId();
  const statusErrId = useId();
  // Η κατάσταση που λείπει λέγεται κάτω από τις επιλογές της, όχι στο τέλος της
  // οθόνης (κριτική σχεδίασης r10): στα 390 το κουτί του σφάλματος καθόταν
  // κάτω από την τελευταία κάρτα και ο χρήστης δεν έβλεπε ποια ερώτηση έμεινε.
  const statusMissing = page === 'type' && error === STATUS_MISSING;
  const nameId = useId();
  // Οι οδηγίες κάτω από τα πεδία ακούγονται μαζί με το πεδίο (r10): ήταν σκέτο
  // κείμενο από κάτω, οπότε ο αναγνώστης οθόνης έλεγε μόνο «Μηνιαίο μίσθωμα».
  const rentHintId = useId();
  const enfiaHintId = useId();
  const amaHintId = useId();
  const leaseCatId = useId();

  // ═══ Η «ΣΥΝΕΧΕΙΑ» ΛΕΕΙ ΤΙ ΛΕΙΠΕΙ, ΔΕΝ ΣΒΗΝΕΙ ═══════════════════════════════
  // Ηταν `disabled={!canNext}`. Στα 390 η υπόδειξη «Διάλεξε μία» της
  // κατάστασης κάθεται πεντακόσια εικονοστοιχεία πάνω από το υποσέλιδο, οπότε
  // ο χρήστης έβλεπε ένα σβηστό κουμπί χωρίς λόγο. Τώρα το πάτημα λέει τι
  // λείπει και φέρνει στο βλέμμα το σημείο που το ζητά.
  const next = () => {
    if (canNext) { goStep(s => s + 1); return; }
    setError(STATUS_MISSING);
    document.getElementById(statusGroupId)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  // ΤΟ ΟΝΟΜΑ ΔΕΝ ΖΗΤΙΕΤΑΙ ΣΤΟ ΝΕΟ ΑΚΙΝΗΤΟ. Ηταν το μόνο υποχρεωτικό πεδίο που
  // ζητούσε πληκτρολόγηση και ο νέος χρήστης σταματούσε σε κενό κουτί για να
  // σκεφτεί ένα όνομα. Παίρνει τη διεύθυνση ή τον τύπο («Διαμέρισμα») και
  // αλλάζει από τα «Βασικά στοιχεία». Στην επεξεργασία το όνομα που σβήστηκε
  // ζητιέται ξανά: εκεί ο χρήστης το άλλαξε ο ίδιος.
  const finalName = name.trim() || (isEdit ? '' : defaultPropertyName(typeLabel(propType), address));
  const basicsStep = EDIT_PAGES.indexOf('basics');

  // ── Ο ΕΝΟΙΚΙΑΣΤΗΣ ΤΟΥ «ΠΟΙΟΣ ΤΟ ΝΟΙΚΙΑΖΕΙ;» ─────────────────────────────────
  // Η φόρμα της καρτέλας «Ενοικιαστές» (TabTenantTypes, `blank`), με ό,τι ξέρει
  // ήδη το ακίνητο (`tenantDefaults`: κατοικία για τύπο κατοικίας, το μίσθωμα
  // του προηγούμενου βήματος) και τα τρία πεδία της οθόνης. Ο τύπος μίσθωσης
  // βγάζει ακριβώς τη λήξη που γράφτηκε (`leaseTermOf`).
  const tenantPage = pages.indexOf('tenant');
  const knownCategory = tenantDefaults({ propType, status: 'rent_long' }).lease_category;
  const tenantForm = () => ({
    ...blank(), ...tenantDefaults({ propType, status: 'rent_long', targetRent: rentN }),
    full_name: tenantName, lease_category: (leaseCategory || knownCategory || '') as LeaseCategory | '',
    lease_start: leaseStart, lease_end: leaseEnd, ...leaseTermOf(leaseStart, leaseEnd),
  });
  const tenantTyped = !!(tenantName.trim() || leaseStart || leaseEnd || leaseCategory);

  const save = async (skipTenant = false) => {
    // «Αργότερα» ή άλλη κατάσταση από μακροχρόνια: κανένας ενοικιαστής.
    const withTenant = tenantPage >= 0 && !skipTenant && tenantTyped && !tenantId;
    if (withTenant) {
      const tf = tenantForm();
      const problem = tenantFormProblem(tf);
      const bad = problem ? (W ? W.tenant.problem : TENANT_PROBLEM)[problem.field]
        : leaseStart && leaseEnd && leaseEnd < leaseStart ? (W ? W.tenant.endBeforeStart : 'Η λήξη δεν μπορεί να είναι πριν από την έναρξη.')
        : '';
      if (bad) { setStep(tenantPage); setError(bad); return; }
      // Η σύμβαση επεξεργασίας ΠΡΙΝ από κάθε εγγραφή (lib/legal/dpa.ts): με άρνηση
      // δεν γράφεται ούτε το ακίνητο, οπότε «Αργότερα» μένει καθαρός δρόμος.
      setSaving(true);
      const dpa = await ensureDpa(supabase);
      setSaving(false);
      if (!dpa) { setStep(tenantPage); setError(W ? W.tenant.needsDpa : TENANT_NEEDS_DPA); return; }
    }
    if (!finalName) { setStep(basicsStep); setError(W ? W.nameMissing : 'Γράψε ένα όνομα για το ακίνητο.'); return; }
    if (powerCheck.error) { if (isEdit) setStep(basicsStep); setError(W ? `${W.powerPrefix}${W.powerError(powerCheck.error)}` : `Αριθμός παροχής ρεύματος: ${powerCheck.error}`); return; }
    if (peaDatesBad && !isLandLike) { if (isEdit) setStep(basicsStep); setError(W ? `${W.peaPrefix}${W.peaBad}` : 'ΠΕΑ: η λήξη δεν μπορεί να είναι πριν από την έκδοση.'); return; }
    setSaving(true); setError('');

    // Συνιδιοκτήτες: τα ονόματα του οδηγού ξαναδένονται με ΑΦΜ, ποσοστό και
    // διεύθυνση που ήξερε ήδη η βάση. Στο 100% η λίστα σβήνει, εκτός αν η
    // Κατανομή σε συνιδιοκτήτες έχει γράψει στοιχεία που ο οδηγός δεν δείχνει.
    const coOwnersOut = isShared
      ? writeCoOwners(mergeCoOwnerNames(knownCoOwners, coOwners))
      : hasCoOwnerDetails(knownCoOwners) ? writeCoOwners(knownCoOwners) : null;

    const payload = {
      name: finalName,
      prop_type: propType,
      address: address.trim() || null,
      postal_code: postalCode.trim() || null,
      atak: atak.trim() || null,
      sqm: num(sqm),
      value: valueN,
      purchase_price: num(purchasePrice),
      target_rent: rentN,
      floor: isLandLike ? null : (floor.trim() || null),
      year_built: isLandLike ? null : (yearBuilt ? parseInt(yearBuilt) : null),
      ownership: num(ownership) ?? 100,
      co_owners: coOwnersOut,
      power_supply_no: powerCheck.value,
      status_detail: dbStatus.status_detail,
      obj_value: num(objValue),
      // Η ΕΚΤΙΜΗΣΗ ΔΕΝ ΓΡΑΦΕΤΑΙ ΩΣ ΔΗΛΩΜΕΝΟ ΠΟΣΟ. Το `enfia` είναι «ο ΕΝΦΙΑ που
      // πληρώνεις» και κάθε οθόνη το διαβάζει ως εκκαθαριστικό. Με εκτίμηση
      // γράφονται μόνο εμβαδόν και αξία· η Επισκόπηση βγάζει από αυτά το ίδιο
      // ποσό με την ετικέτα της εκτίμησης (lib/facts/enfia.ts, `enfiaForYear`).
      enfia: guessing ? null : num(enfia),
      purchase_date: purchaseDate || null,
      pea_class: isLandLike ? null : (peaClass || null),
      pea_number: isLandLike ? null : cleanPeaNumber(peaNumber),
      pea_issued: isLandLike ? null : (isoDay(peaIssued) || null),
      pea_expiry: isLandLike ? null : (isoDay(peaExpiry) || null),
      heating: isLandLike ? null : (heating || null),
      parking_spaces: isLandLike ? null : (parking ? parseInt(parking) : null),
      storage_sqm: isLandLike ? null : num(storageSqm),
      bedrooms: isLandLike ? null : (bedrooms ? parseInt(bedrooms) : null),
      rental_mode: dbStatus.rental_mode,
      // Ο ΑΜΑ γράφεται μόνο όταν το ακίνητο είναι βραχυχρόνιο. Αν γυρίσει σε
      // μακροχρόνια, ΔΕΝ σβήνεται (μπορεί να ξαναγίνει Airbnb και ο αριθμός
      // μένει ο ίδιος) — απλώς παύει να ζητείται.
      ...(airbnb ? { ama: isValidAmaFormat(ama) ? ama : null } : {}),
    };
    // Η αποθήκευση είναι δύο κλήσεις: πρώτα το ακίνητο, μετά οι «Ρυθμίσεις».
    // Αν έσκαγε η δεύτερη (π.χ. χάθηκε το δίκτυο ενδιάμεσα), το ακίνητο είχε
    // ΗΔΗ δημιουργηθεί αλλά ο οδηγός το ξεχνούσε: το «Προσθήκη ακινήτου» που
    // πατούσε ο χρήστης βλέποντας το σφάλμα έκανε ΔΕΥΤΕΡΟ insert. Έβρισκε το
    // ίδιο ακίνητο δύο φορές στη λίστα — και επειδή τα ακίνητα μετρούν στο όριο
    // του πακέτου, το διπλό κατανάλωνε θέση που είχε πληρώσει.
    const savedId = existing?.id ?? createdId;
    let propertyId: string | null = savedId;
    let err: { message?: string } | null = null;
    if (savedId) {
      const { error: uErr } = await properties.update(supabase, savedId, payload, userId);
      err = uErr;
    } else {
      const { data: created, error: iErr } = await properties.add(supabase, { user_id: userId, ...payload });
      err = iErr;
      propertyId = created?.id ?? null;
      // Το κρατάμε ΠΡΙΝ από το δεύτερο βήμα: από εδώ και πέρα κάθε νέα
      // προσπάθεια ενημερώνει αυτό το ακίνητο αντί να φτιάχνει άλλο.
      if (propertyId) setCreatedId(propertyId);
    }
    if (err) { setSaving(false); setError(fail('Το ακίνητο δεν αποθηκεύτηκε', W?.notSaved ?? '', err)); return; }

    // ── ΟΙ ΠΡΟΘΕΣΜΙΕΣ ΤΟΥ ΑΚΙΝΗΤΟΥ ΜΠΑΙΝΟΥΝ ΤΩΡΑ ─────────────────────────────
    // ΕΝΦΙΑ, Ε1/Ε2, Ε9 και, για βραχυχρόνια, οι μηνιαίες δηλώσεις: στο
    // ημερολόγιο, στις υπενθυμίσεις και στη συνδρομή του κινητού, χωρίς να
    // ψάξει ο χρήστης κουμπί συγχρονισμού (lib/calendar/taxSync.ts). Χωρίς
    // αναμονή: ο οδηγός δεν καθυστερεί και αν αποτύχει, το πρόγραμμα του
    // πρωινού τις γράφει.
    if (propertyId) void syncOwnerTaxDeadlines(supabase, userId);

    // ── ΟΙ ΥΠΕΝΘΥΜΙΣΕΙΣ ΤΟΥ ΠΕΑ ΑΚΟΛΟΥΘΟΥΝ ΤΗ ΛΗΞΗ ─────────────────────────────
    // Μόνο όταν η λήξη άλλαξε: η αποθήκευση για άλλο λόγο δεν ξαναγράφει
    // υπενθυμίσεις που ο χρήστης μπορεί να έχει ήδη σημειώσει. Η κενή λήξη τις
    // σβήνει. Με αναμονή, γιατί μια υπενθύμιση που δεν γράφτηκε δεν φαίνεται.
    // ΧΩΡΙΣ ΝΑ ΣΤΑΜΑΤΑ Η ΑΠΟΘΗΚΕΥΣΗ: το ακίνητο έχει ήδη γραφτεί, οπότε οι
    // επαφές, το σκαλί της αξίας και το `onSaved` γίνονται κανονικά και η
    // αποτυχία λέγεται σε ειδοποίηση που μένει μετά το κλείσιμο του οδηγού.
    const nextExpiry = payload.pea_expiry ?? '';
    if (propertyId && nextExpiry !== isoDay(existing?.pea_expiry)) {
      const { error: pErr } = await syncPeaReminders(supabase, { propertyId, userId }, peaReminderDrafts(nextExpiry, athensToday()));
      if (pErr) notifyError(fail('Το ακίνητο αποθηκεύτηκε, αλλά οι υπενθυμίσεις λήξης του ΠΕΑ δεν μπήκαν στο ημερολόγιο', W?.peaRemindersFailed ?? '', pErr));
    }

    // ── ΤΟ ΣΚΑΛΙ ΤΗΣ ΑΞΙΑΣ ─────────────────────────────────────────────────
    // Το πρώτο ακίνητο είναι η στιγμή που η εφαρμογή αρχίζει να χρησιμεύει, το
    // δεύτερο είναι το πιο δυνατό σημάδι ότι κάποιος έμεινε. Τα δύο μετρώνται
    // χωριστά, γιατί απαντούν σε διαφορετική ερώτηση. Καταγράφεται ΜΟΝΟ σε νέο
    // ακίνητο: η επεξεργασία υπάρχοντος δεν είναι σκαλί.
    //
    // ΑΜΕΣΩΣ ΜΕΤΑ ΤΗ ΔΗΜΙΟΥΡΓΙΑ, ΟΧΙ ΣΤΟ ΤΕΛΟΣ. Αν έσκαγαν οι «Ρυθμίσεις» πιο
    // κάτω και ο χρήστης έκλεινε τον οδηγό, το ακίνητο υπήρχε και το γεγονός
    // όχι. Χωρίς αναμονή, για να μην προστεθεί γύρος πριν από τις Ρυθμίσεις·
    // το count() δεν πετάει.
    //
    // Πλήθος και μόνο, κανένα όνομα, καμία διεύθυνση, κανένα αναγνωριστικό.
    if (!savedId && propertyId) {
      void (async () => {
        const n = await properties.count(supabase, userId);
        void track(supabase, n >= 2 ? PRODUCT_EVENTS.second_property_added : PRODUCT_EVENTS.property_added, { count: n });
      })();
    }

    // property_settings: αποθήκευση μόνο αν έχει συμπληρωθεί κάτι (αποφυγή κενής γραμμής)
    // ΤΟ ΚΕΝΟ ΓΙΝΕΤΑΙ null (lib/property/settingsRow.ts): το '' στη λήξη
    // ασφάλισης, που είναι στήλη ημερομηνίας, απέρριπτε όλη τη γραμμή.
    if (propertyId && hasAnySetting(settings)) {
      const { error: sErr } = await supabase.from('property_settings')
        .upsert({ ...settingsRow(settings), property_id: propertyId, user_id: userId }, { onConflict: 'property_id' });
      // Το ακίνητο έχει ήδη αποθηκευτεί — λέμε ρητά τι έμεινε πίσω, ώστε το
      // «δοκίμασε ξανά» να μη διαβάζεται ως «ξαναφτιάξ' το από την αρχή».
      if (sErr) { setSaving(false); setError(fail('Το ακίνητο αποθηκεύτηκε, αλλά οι επαφές και οι σημειώσεις του δεν καταχωρήθηκαν', W?.settingsFailed ?? '', sErr)); return; }
    }

    // ── Ο ΕΝΟΙΚΙΑΣΤΗΣ, ΑΠΟ ΤΟΝ ΔΡΟΜΟ ΤΗΣ ΚΑΡΤΕΛΑΣ «ΕΝΟΙΚΙΑΣΤΕΣ» ────────────────
    // Ίδια γραμμή (`tenantRow`), ίδια εγγραφή, ίδιο ημερολόγιο και ίδιες δόσεις
    // (`afterTenantSaved`). Το ακίνητο έχει ήδη γραφτεί, οπότε η αποτυχία λέει
    // ακριβώς τι έμεινε πίσω και το «δοκίμασε ξανά» ενημερώνει το ίδιο ακίνητο.
    if (withTenant && propertyId) {
      // Ξανά, ακριβώς πριν από την εγγραφή: η αποδοχή ζητήθηκε στην αρχή της
      // αποθήκευσης, εδώ απλώς επιβεβαιώνεται (lib/legal/dpa.ts, χωρίς παράθυρο).
      if (!(await ensureDpa(supabase))) { setSaving(false); setStep(tenantPage); setError(W ? W.tenant.needsDpa : TENANT_NEEDS_DPA); return; }
      const tf = tenantForm();
      const { data: row, error: tErr } = await tenantStore.addReturning(supabase, propertyId, userId, tenantRow(tf, { propertyId, userId }, null));
      const newId = (row as { id?: string } | null)?.id ?? null;
      if (tErr || !newId) { setSaving(false); setError(fail('Το ακίνητο αποθηκεύτηκε, αλλά ο ενοικιαστής όχι', W?.tenant.notSaved ?? '', tErr ?? undefined)); return; }
      setTenantId(newId);
      const instErr = await afterTenantSaved(supabase, row, propertyId, userId, formDueDay(tf));
      if (instErr) notifyError(W ? W.tenant.noInstalments(instErr) : `Ο ενοικιαστής αποθηκεύτηκε, αλλά οι δόσεις ενοικίου δεν δημιουργήθηκαν. ${instErr}`);
    }

    setSaving(false);
    clearDraft(formKey);
    onSaved(propertyId);
  };

  // ── Η ΦΟΡΜΑ ΤΩΡΑ, ΤΑ «ΑΛΛΑΓΕΣ;» ΚΑΙ ΤΟ ΠΡΟΧΕΙΡΟ ─────────────────────────────
  const form: WizardForm = {
    propType, statusKey, ama, name, address, postalCode, atak, sqm, floor, yearBuilt,
    value, objValue, enfia, purchasePrice, purchaseDate, rent, ownership, coOwners,
    peaClass, heating, parking, storageSqm, powerSupply, bedrooms, peaNumber, peaIssued, peaExpiry, settings,
    enfiaEstimate, tenantName, leaseStart, leaseEnd, leaseCategory,
  };
  const dirty = !sameDraft(form, pristine);
  const formJson = JSON.stringify(form);
  // Μόνο νέο ακίνητο που δεν έχει γραφτεί ακόμη: μετά το πρώτο insert
  // (`createdId`) ένα πρόχειρο θα ξανάφτιαχνε το ίδιο ακίνητο από την αρχή.
  useEffect(() => {
    if (isEdit || saving) return;
    if (createdId || !dirty) { clearDraft(formKey); return; }
    writeDraft(formKey, { ...JSON.parse(formJson), step });
  }, [isEdit, saving, createdId, dirty, formKey, formJson, step]);

  // ══════════════════════════════════════════════════════════════════════════
  // ΤΟ ΣΥΜΦΡΑΖΟΜΕΝΟ ΠΟΥ ΚΡΙΝΕΙ ΤΙ ΦΑΙΝΕΤΑΙ
  //
  // Καμία είσοδος εδώ δεν είναι συμπέρασμα: και οι τέσσερις είναι πράγματα που
  // ο ΙΔΙΟΣ ο χρήστης δήλωσε λίγα δευτερόλεπτα νωρίτερα, στο πρώτο βήμα ή στο
  // ποσοστό ιδιοκτησίας. Ενα συμπέρασμα που πέφτει έξω κρύβει πεδίο που κάποιος
  // χρειάζεται και δεν του δίνει κανέναν τρόπο να το βρει.
  //
  // Τα `business` και `doubleEntry` μένουν ψευδή: κανένα πεδίο ΤΟΥ ΑΚΙΝΗΤΟΥ δεν
  // κρέμεται από τη νομική μορφή — αυτά κρίνουν τη φόρμα των λογιστικών, που
  // ζει αλλού.
  // ══════════════════════════════════════════════════════════════════════════
  const fieldCtx: FieldContext = {
    status,
    business: false,
    doubleEntry: false,
    // ΕΝΑ ΚΑΙ ΟΧΙ ΑΠΟ ΑΓΝΟΙΑ. Το πλήθος ακινήτων κρίνει ΜΟΝΟ την ενοποίηση
    // χαρτοφυλακίου, που ζει στη φόρμα των λογιστικών. Κανένα πεδίο του
    // ακινήτου δεν το ρωτά, οπότε ένα prop που θα έπρεπε να ταξιδέψει από τρεις
    // οθόνες ως εδώ δεν θα άλλαζε ούτε ένα κουτί.
    propertyCount: 1,
    land: isLandLike,
    shared: isShared,
  };
  const place = (id: string) => fieldPlacement(id, fieldCtx);
  // ΤΟ ΜΙΣΘΩΜΑ ΠΡΩΤΟ, Η ΑΝΤΙΚΕΙΜΕΝΙΚΗ ΣΤΑ «ΠΕΡΙΣΣΟΤΕΡΑ». Η αντικειμενική αξία
  // δεν αλλάζει τον φόρο ενοικίων που βλέπει ο χρήστης στο ίδιο βήμα και
  // ζητούσε ένα χαρτί (το Ε9) που ο νέος χρήστης σπάνια έχει μπροστά του.
  //
  // ΣΤΟ ΝΕΟ ΑΚΙΝΗΤΟ ΠΟΥ ΔΕΝ ΝΟΙΚΙΑΖΕΤΑΙ, ΚΑΝΕΝΑ ΜΙΣΘΩΜΑ (κριτική σχεδίασης r3).
  // Ιδιοχρησία ή κενό: το βήμα λέγεται «ΕΝΦΙΑ» (lib/onboarding/steps.ts) και
  // ζητά τον ΕΝΦΙΑ που πληρώνει ο χρήστης, όχι «στόχο ενοικίου». Ο στόχος
  // μένει διαθέσιμος στην επεξεργασία, στα «Οικονομικά».
  const rentedNow = statusKey === 'rent_long' || statusKey === 'rent_short';
  const enfiaStep = !isEdit && statusKey !== null && !rentedNow;
  const placeMoney = (id: string): Placement => {
    if (enfiaStep && id === 'prop.rent') return 'hidden';
    // Οσο είναι ανοιχτή η εκτίμηση, η αντικειμενική γράφεται ΕΚΕΙ, κάτω από τον
    // ΕΝΦΙΑ: δεύτερο πεδίο για την ίδια τιμή στο «Περισσότερα» θα μπέρδευε.
    if (estimating && canGuess && id === 'prop.obj_value') return 'hidden';
    if ((enfiaStep || focusEnfia) && id === 'prop.enfia') return 'core';
    return id === 'prop.obj_value' && place(id) === 'core' ? 'more' : place(id);
  };

  const railLabels = W ? (isEdit ? W.editSteps : W.railSteps(statusKey === null ? null : rentedNow))
    : isEdit ? EDIT_STEPS : stepLabels(statusKey === null ? null : rentedNow);
  const railRef = useRef<HTMLDivElement>(null);
  // Η λεπτή γραμμή κάτω από τη ράγα, μόνο όταν το σώμα έχει κυλήσει.
  useEffect(() => {
    const rail = railRef.current;
    const body = rail?.closest<HTMLElement>('.po-modal-body');
    if (!rail || !body) return;
    const sync = () => { if (body.scrollTop > 0) rail.dataset.scrolled = ''; else delete rail.dataset.scrolled; };
    sync();
    body.addEventListener('scroll', sync, { passive: true });
    return () => body.removeEventListener('scroll', sync);
  }, []);
  // Νέο βήμα, από την κορυφή: το σώμα δεν κρατά την κύλιση του προηγούμενου.
  useEffect(() => { railRef.current?.closest<HTMLElement>('.po-modal-body')?.scrollTo({ top: 0 }); }, [step]);

  // ── ΔΕΝ ΚΛΕΙΝΕΙ ΟΣΟ ΑΠΟΘΗΚΕΥΕΙ ────────────────────────────────────────────
  // Το χειρόγραφο κέλυφος έκλεινε μόνο με κλικ στο φόντο ή στο «✕». Το Modal
  // προσθέτει Escape, δηλαδή έναν δρόμο εξόδου που πατιέται κατά λάθος — και η
  // `save()` είναι ΔΥΟ εγγραφές στη σειρά (user_properties, μετά
  // property_settings). Αν το παράθυρο φύγει ανάμεσά τους, χάνεται και το
  // `createdId`: η επόμενη προσπάθεια ΞΑΝΑΦΤΙΑΧΝΕΙ το ακίνητο αντί να το
  // ενημερώσει — ακριβώς το διπλό insert που ο κώδικας της `save()` μπήκε στον
  // κόπο να αποτρέψει. Και το μήνυμα «αποθηκεύτηκε το ακίνητο, όχι οι ρυθμίσεις»
  // δεν προλαβαίνει να διαβαστεί. Όσο γράφει, το παράθυρο μένει.
  //
  // ΤΟ ΒΗΜΑ ΟΠΟΥ ΕΚΛΕΙΣΕ. Νέο ακίνητο που δεν αποθηκεύτηκε ποτέ: το σκαλί
  // `wizard_closed` λέει σε ποιο από τα τέσσερα βήματα σταμάτησε. Η επεξεργασία
  // υπάρχοντος, ή ο οδηγός που έχει ήδη γράψει το ακίνητο, δεν μετρά.
  //
  // ΚΑΙ ΔΕΝ ΚΛΕΙΝΕΙ ΧΩΡΙΣ ΕΡΩΤΗΣΗ ΟΣΟ ΥΠΑΡΧΟΥΝ ΑΛΛΑΓΕΣ. Ένας δρόμος για όλα: το
  // φόντο, το Escape, το «×» και το «Ακύρωση» περνούν από εδώ.
  const requestClose = async (): Promise<boolean> => {
    if (saving) return false;
    if (dirty && !(await confirmDiscard())) return false;
    clearDraft(formKey);
    // ΤΟ ΑΚΙΝΗΤΟ ΥΠΑΡΧΕΙ ΗΔΗ: η λίστα ανανεώνεται. Αν έσκαγε το δεύτερο βήμα και
    // ο χρήστης έκλεινε τον οδηγό, η σελίδα δεν ξαναδιάβαζε τα ακίνητα και το
    // νέο ακίνητο φαινόταν να μην αποθηκεύτηκε ποτέ (αναφορά λογιστή, 06/11/2026).
    if (createdId && !isEdit) { onSaved(createdId); return true; }
    if (!isEdit && !createdId) void trackOnboarding(supabase, { event: PRODUCT_EVENTS.wizard_closed, step: step + 1 });
    onClose();
    return true;
  };

  // ΤΟ «ΠΙΣΩ» ΤΟΥ ΠΕΡΙΗΓΗΤΗ ΕΙΝΑΙ ΤΟ «ΠΙΣΩ» ΤΟΥ ΥΠΟΣΕΛΙΔΟΥ (components/useBackButton.ts):
  // στο δεύτερο βήμα γυρίζει στο πρώτο, στο πρώτο κλείνει, με την ίδια ερώτηση
  // για τις αλλαγές. Ποτέ έξω από τον πίνακα με μισογραμμένο ακίνητο.
  useBackButton(rearm => {
    if (saving) { rearm(); return; }
    if (!isEdit && step > 0) { goStep(s => s - 1); rearm(); return; }
    void requestClose().then(closed => { if (!closed) rearm(); });
  });

  return (
    // ΠΟΛΥΒΗΜΑΤΙΚΟ, ΑΛΛΑ ΠΑΡΑΘΥΡΟ — ΟΧΙ ΟΛΟΣΕΛΙΔΗ ΕΜΠΕΙΡΙΑ.
    // Κεντραρισμένο, 640 πλάτος, με τίτλο και ενέργειες: ό,τι ακριβώς είναι το
    // Modal. Ο τίτλος μένει σταθερός και ο υπότιτλος αλλάζει ανά βήμα («Βήμα 2
    // από 5 · Βασικά»), οπότε το βήμα λέγεται μία φορά, εκεί που το περιμένει ο
    // χρήστης. Το χειρόγραφο κέλυφος δεν άκουγε Escape, δεν επέστρεφε την
    // εστίαση και δεν κλείδωνε την κύλιση του φόντου· και το «✕» του ήταν
    // 36×36 με radius 18, δηλαδή τέταρτο σχήμα κλεισίματος στην ίδια εφαρμογή.
    <Modal open onClose={requestClose} size="md" className="wiz-scrim"
      ariaLabel={W ? (isEdit ? W.editTitle : W.newTitle) : isEdit ? 'Επεξεργασία ακινήτου' : 'Νέο ακίνητο'}
      // Ο ΥΠΟΤΙΤΛΟΣ ΕΛΕΓΕ «Βήμα 1 από 5 · Τύπος» ΚΑΙ ΑΠΟ ΚΑΤΩ Η ΡΑΓΑ ΤΟ ΙΔΙΟ.
      // Η ράγα λέει περισσότερα με μια ματιά· η φράση ήταν η ίδια πληροφορία δεύτερη φορά.
      title={W ? (isEdit ? W.editTitle : W.newTitle) : isEdit ? 'Επεξεργασία ακινήτου' : 'Νέο ακίνητο'}
      // ═══ ΕΝΑ ΚΥΡΙΟ ΚΟΥΜΠΙ ΑΝΑ ΒΗΜΑ ΚΑΙ ΕΝΑ ΗΣΥΧΟ ΓΙΑ ΠΙΣΩ ═══════════════
      // Ηταν τρία: «Πίσω», «Αποθήκευση τώρα» με περίγραμμα στη μέση και
      // «Συνέχεια», με λεκτικά που άλλαζαν κάτω από τα 420 εικονοστοιχεία. Ο
      // νέος οδηγός έχει δύο οθόνες, οπότε η αποθήκευση είναι απλώς το κύριο
      // κουμπί της δεύτερης. Η επεξεργασία έχει καρτέλες στη ράγα και
      // αποθηκεύει από όποια καρτέλα. Τα λεκτικά δεν αλλάζουν με το πλάτος.
      // ΣΤΗΝ ΕΠΕΞΕΡΓΑΣΙΑ ΜΟΝΟ «Αποθήκευση». Το «Ακύρωση» έκανε ό,τι το «×» της
      // κεφαλίδας, όπως στο πρώτο βήμα του νέου ακινήτου πιο κάτω.
      footer={isEdit ? (
        <Btn variant="primary" size="lg" className="act-fill" onClick={() => void save()} disabled={saving}>{saving ? (W ? W.saving : 'Αποθήκευση…') : (W ? W.save : 'Αποθήκευση')}</Btn>
      ) : <>
        {/* ΣΤΟ ΠΡΩΤΟ ΒΗΜΑ ΜΟΝΟ «Συνέχεια» (κριτική σχεδίασης r2). Το «Ακύρωση»
            έκανε ό,τι το «×» της κεφαλίδας και στο τηλέφωνο έκοβε το κύριο
            κουμπί στη μέση· τώρα εκείνο πιάνει όλο το πλάτος (`act-fill`). */}
        {/* «ΠΟΙΟΣ ΤΟ ΝΟΙΚΙΑΖΕΙ;»: «Αργότερα» στη θέση του «Πίσω». Αποθηκεύει το
            ακίνητο χωρίς ενοικιαστή· το «Πίσω» του περιηγητή γυρίζει στο μίσθωμα. */}
        {page === 'tenant'
          ? <Btn variant="ghost" size="lg" onClick={() => void save(true)} disabled={saving}>{W ? W.tenant.later : 'Αργότερα'}</Btn>
          : step > 0 && <Btn variant="ghost" size="lg" onClick={() => goStep(s => s - 1)}>{W ? W.back : 'Πίσω'}</Btn>}
        {page === 'type'
          // Στο πρώτο βήμα, με το Ε9 ως κύριο δρόμο, το «Συνέχεια» μένει
          // δευτερεύον ώσπου να πατηθεί κατάσταση: ένα κύριο κάθε στιγμή.
          ? <Btn variant={step === 0 && !isEdit && onBulkImport && !statusPicked ? 'secondary' : 'primary'} size="lg" className="act-fill" onClick={next}>{W ? W.next : 'Συνέχεια'}</Btn>
          : <Btn variant="primary" size="lg" onClick={() => void save()} disabled={saving}>{saving ? (W ? W.saving : 'Αποθήκευση…') : (W ? W.save : 'Αποθήκευση')}</Btn>}
      </>}>

      {/* ═══ Η ΡΑΓΑ: ΙΣΕΣ ΣΤΗΛΕΣ, ΟΛΑ ΤΑ ΟΝΟΜΑΤΑ, ΚΟΛΛΗΜΕΝΗ ΣΤΗΝ ΚΟΡΥΦΗ ═════════
          ΙΣΕΣ ΣΤΗΛΕΣ. Κάθε βήμα παίρνει το ίδιο κλάσμα του πλάτους και ο κόμβος
          κάθεται στο κέντρο της στήλης του· η γραμμή ένωσης πάει από κέντρο σε
          κέντρο (globals.css, `.wiz-rail`). Ετσι τα κενά είναι ίσα σε κάθε
          πλάτος, χωρίς να μετρά κανείς ονόματα.

          ΟΛΑ ΤΑ ΟΝΟΜΑΤΑ ΦΑΙΝΟΝΤΑΙ. Στα 320 ο νέος οδηγός έχει τρία ονόματα σε
          στήλες των 90: χωρούν. Πριν,
          τα ονόματα των άλλων βημάτων έκρυβαν στο κινητό και ο χρήστης έβλεπε
          κύκλους χωρίς λόγια.

          ΚΟΛΛΗΜΕΝΗ. Σε μακρύ βήμα η ράγα έφευγε με την κύλιση και άφηνε ένα
          ορφανό όνομα στη μέση. Τώρα μένει στην κορυφή του σώματος, με μια
          λεπτή γραμμή από κάτω μόλις το σώμα κυλήσει (`data-scrolled`).

          ΣΤΟ ΝΕΟ ΑΚΙΝΗΤΟ, ΤΑ ΒΗΜΑΤΑ ΤΗΣ ΥΠΟΔΟΧΗΣ. Το τρίτο, «Ο φόρος», είναι
          ο προορισμός: η Επισκόπηση μετά την αποθήκευση. Στην επεξεργασία η
          ράγα δίνει τη θέση της σε τρεις καρτέλες (`.wiz-seg`).

          ΣΥΜΠΑΓΗΣ (κριτική σχεδίασης r2). Κεφαλίδα και ράγα έπιαναν 147 από τα
          640 ύψος στα 320· τώρα η ράγα είναι ως 64, με κόμβους 24. */}
      <div ref={railRef} className="wiz-rail" data-kind={isEdit ? 'tabs' : 'steps'}>
        {isEdit ? (
          // ΣΤΗΝ ΕΠΕΞΕΡΓΑΣΙΑ, ΚΑΡΤΕΛΕΣ: τρία τμήματα χωρίς αριθμούς και χωρίς
          // γραμμές ένωσης, ώστε να μη διαβάζονται ως βήματα που πρέπει να
          // περάσεις. Τα βέλη μετακινούν την επιλογή, όπως σε κάθε σειρά καρτελών.
          <div role="tablist" aria-label={W ? W.sections : 'Ενότητες'} className="wiz-seg"
            onKeyDown={e => {
              if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
              e.preventDefault();
              const n = railLabels.length;
              const to = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (step + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
              goStep(() => to);
              requestAnimationFrame(() => railRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[to]?.focus());
            }}>
            {railLabels.map((label, i) => (
              <button key={label} type="button" role="tab" className="wiz-tab" aria-selected={i === step} tabIndex={i === step ? 0 : -1}
                onClick={() => goStep(() => i)}>{label}</button>
            ))}
          </div>
        ) : (
          <ol aria-label={W ? W.steps : 'Βήματα'} style={{ gridTemplateColumns: `repeat(${railLabels.length}, minmax(0, 1fr))` }}>
            {railLabels.map((label, i) => {
              // Η ΟΘΟΝΗ «ΠΟΙΟΣ ΤΟ ΝΟΙΚΙΑΖΕΙ;» ΖΕΙ ΚΑΤΩ ΑΠΟ ΤΟ «ΜΙΣΘΩΜΑ»: προαιρετική, δεν
              // παίρνει δικό της κόμβο ούτε προχωρά τη ράγα.
              const at = page === 'tenant' ? pages.indexOf('money') : step;
              const done = i < at, active = i === at;
              // Ο ΤΕΛΕΥΤΑΙΟΣ ΚΟΜΒΟΣ ΕΙΝΑΙ ΠΡΟΟΡΙΣΜΟΣ, ΟΧΙ ΟΘΟΝΗ (κριτική σχεδίασης r2,
              // αξιολόγηση #778). Η «Αποθήκευση» του δεύτερου βήματος ανοίγει την
              // Επισκόπηση με τον φόρο στην κορυφή: ο κόμβος δεν γίνεται ποτέ
              // «τρέχων» μέσα στο παράθυρο. Χωρίς αριθμό, για να μην υπόσχεται τρίτη
              // οθόνη· με σημαία και συνεχές περίγραμμα, για να μη μοιάζει με κάτι
              // μισό, όπως ο διακεκομμένος κύκλος (πάνελ πελατών, εύρημα 14).
              const dest = i === railLabels.length - 1;
              // ΚΑΙ Ο ΤΡΙΤΟΣ ΚΟΜΒΟΣ ΕΧΕΙ ΑΡΙΘΜΟ (πάνελ πελατών, εύρημα 14). Ηταν
              // διακεκομμένος κύκλος χωρίς αριθμό, για να μην υποσχεθεί τρίτη οθόνη
              // (κριτική σχεδίασης r2)· διαβαζόταν ως κάτι σπασμένο. Ο φόρος είναι
              // το τρίτο βήμα: η Επισκόπηση που ανοίγει με την αποθήκευση.
              return (
                <li key={label} className="wiz-rail-col" data-reached={i <= at ? '' : undefined} aria-current={active ? 'step' : undefined}>
                  <span className="wiz-node" data-state={dest ? 'dest' : active ? 'now' : done ? 'done' : 'todo'} aria-hidden>
                    {dest ? <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4" /><path d="M5 4h12l-2.5 4L17 12H5" /></svg>
                      : done ? <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg> : i + 1}
                  </span>
                  <span className={`wiz-step${active ? ' wiz-step-on' : ''}`}>{label}</span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {/* ΤΟ ΠΡΟΧΕΙΡΟ ΛΕΓΕΤΑΙ. Χωρίς αυτή τη γραμμή, ένας οδηγός που ανοίγει
          γεμάτος μοιάζει με λάθος: «ποιος τα έγραψε αυτά;». */}
      {draft && (
        <p role="status" style={{ ...TT.bodySm, margin: 0 }}>
          {W ? W.draft : 'Συνεχίζεις από εκεί που σταμάτησες. Το πρόχειρο μένει μόνο σε αυτή την καρτέλα.'}
        </p>
      )}

      {/* STEP 1, Τύπος & Κατάσταση */}
      {page === 'type' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          {/* Η ΜΑΖΙΚΗ ΑΠΟ ΤΟ Ε9 ΠΡΩΤΗ ΚΑΙ ΚΥΡΙΑ (feedback χρήστη, 29/11/2026): ο
              γρηγορότερος δρόμος, χωρίς πληκτρολόγηση. Κύρια ώσπου να διαλεχτεί
              κατάσταση· μετά κύριο γίνεται το «Συνέχεια» (BulkImportCard). */}
          {!isEdit && onBulkImport && <BulkImportCard onStart={onBulkImport} onSheet={onSheetImport} hasProperties={hasProperties} primary={!statusPicked} />}
          <div>
            {/* ΕΝΑ ΜΟΤΙΒΟ ΓΙΑ «ΔΕΙΞΕ ΚΙ ΑΛΛΑ», ΣΤΟΥΣ ΤΥΠΟΥΣ ΚΑΙ ΣΤΙΣ ΚΑΤΑΣΤΑΣΕΙΣ
                (κριτική σχεδίασης r2). Κουμπί κειμένου στη γραμμή της ετικέτας,
                δεξιά, που δεν εξαφανίζεται: «Άλλος τύπος…» ανοίγει, «Λιγότεροι τύποι»
                κλείνει. Ηταν «Άλλο…» που αποκάλυπτε πλακίδιο με το ίδιο όνομα
                («Άλλο») και χανόταν χωρίς τρόπο να ξανακλείσει. */}
            <div className="wiz-group-head">
              <div id={typeGroupId} style={groupLabelStyle}>{W ? W.typeTitle : <>Τύπος ακινήτου</>}</div>
              <button type="button" className="wiz-more-link" aria-expanded={moreTypes} onClick={() => setMoreTypes(o => !o)}>
                {moreTypes ? (W ? W.fewerTypes : 'Λιγότεροι τύποι') : (W ? W.allTypes : 'Άλλος τύπος…')}
              </button>
            </div>
            {/* ΕΞΙ ΠΛΑΚΙΔΙΑ ΚΑΙ «ΟΛΟΙ ΟΙ ΤΥΠΟΙ». Δώδεκα πλακίδια έπιαναν μισή οθόνη
                πριν φτάσει ο χρήστης στην ερώτηση που μετρά (την κατάσταση). Οι
                έξι συνηθέστεροι τύποι φαίνονται, οι υπόλοιποι ένα πάτημα πιο κάτω
                (lib/onboarding/steps.ts). Επιλογή από τους υπόλοιπους μένει
                ορατή και με κλειστή τη λίστα. Εξι στήλες στο παράθυρο, τρεις στο
                τηλέφωνο. Το `1fr` στις γραμμές δίνει σε όλα το ύψος του ψηλότερου. */}
            <div role="group" aria-labelledby={typeGroupId} className="wiz-types">
              {[...PRIMARY_TYPES, ...MORE_TYPES.filter(t => moreTypes || t === propType)].map(t => {
                const sel = propType === t;
                return (
                  // Πλακίδιο με ΚΑΤΑΣΤΑΣΗ, όχι ενέργεια: το `aria-pressed` το δηλώνει.
                  <ChipToggle key={t} on={sel} className="wiz-type" onClick={() => setPropType(t)}>
                    <span className="wiz-type-in">
                      <TypeIcon type={t} />
                      {/* Ίδιο βάρος επιλεγμένο και μη, όπως ζητά το ChipToggle: αλλιώς το
                          λεκτικό φαρδαίνει με το πάτημα και αλλάζει γραμμές. */}
                      <span style={{ fontWeight: 500, color: sel ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{typeLabel(t)}</span>
                    </span>
                  </ChipToggle>
                );
              })}
            </div>
          </div>

          <div>
            <div className="wiz-group-head">
              <div id={statusGroupId} style={groupLabelStyle}>{W ? W.statusTitle : 'Κατάσταση'}</div>
              <button type="button" className="wiz-more-link" aria-expanded={moreStatuses} onClick={() => setMoreStatuses(o => !o)}>
                {moreStatuses ? (W ? W.fewerStatuses : 'Λιγότερες καταστάσεις') : (W ? W.allStatuses : 'Άλλη κατάσταση…')}
              </button>
            </div>
            {/* ΤΕΣΣΕΡΙΣ ΓΡΑΜΜΕΣ ΚΑΙ ΟΙ ΥΠΟΛΟΙΠΕΣ ΣΤΟ ΙΔΙΟ ΣΧΗΜΑ. Οι τέσσερις
                καταστάσεις που ζει σχεδόν κάθε ακίνητο φαίνονται με την επεξήγησή
                τους· οι τρεις σπάνιες έρχονται από κάτω ως ίδιες γραμμές, όχι ως
                πεδίο λίστας ανάμεσα σε κάρτες επιλογής (ήταν CustomSelect, άλλο
                ύψος, άλλο βάρος, άλλο χρώμα). Δύο στήλες στο παράθυρο, μία στο τηλέφωνο. */}
            <div role="group" aria-labelledby={statusGroupId} className="wiz-statuses" data-compact={isEdit ? '' : undefined}
              aria-describedby={statusMissing ? statusErrId : undefined} data-invalid={statusMissing ? '' : undefined}>
              {[...PRIMARY_STATUSES, ...MORE_STATUSES.filter(k => moreStatuses || k === statusKey)].map(key => {
                const st = BY_KEY[key];
                const sel = statusKey === key;
                return (
                  <ChipToggle key={key} on={sel} className="wiz-status" onClick={() => { setStatusKey(key); setStatusPicked(true); setError(''); }}>
                    <span className="wiz-status-in">
                      <span style={{ fontSize: 'var(--fs-base)', fontWeight: 500, color: 'var(--text-primary)' }}>{S?.status[key]?.[0] ?? st.label}</span>
                      {/* Η εξήγηση μόνο στο νέο ακίνητο: στην επεξεργασία ο ιδιοκτήτης
                          ξέρει τι σημαίνει η κατάσταση που διάλεξε ο ίδιος. */}
                      {!isEdit && <span style={{ fontSize: 'var(--fs-xs)', lineHeight: 1.4, color: 'var(--text-tertiary)' }}>{S?.status[key]?.[1] ?? st.hint}</span>}
                    </span>
                    <span className="wiz-radio" aria-hidden="true">
                      <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                    </span>
                  </ChipToggle>
                );
              })}
            </div>
            {statusMissing && (
              <p id={statusErrId} role="alert" className="wiz-field-error">
                <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
                {W ? W.statusMissing : STATUS_MISSING}
              </p>
            )}
          </div>

          {/* Ο ΔΙΑΚΟΠΤΗΣ «Βραχυχρόνια μίσθωση (Airbnb / Booking)» ΕΦΥΓΕ.
              Έκανε ό,τι ακριβώς και το chip «Βραχυχρόνια μίσθωση» — έγραφε
              την ίδια κατάσταση — και όσο ήταν αναμμένος ΝΕΚΡΩΝΕ ολόκληρη τη
              σειρά των chips (opacity 0.5, pointerEvents none). Δύο
              χειριστήρια για ένα πεδίο, με το ένα να απενεργοποιεί το άλλο:
              ο χρήστης δεν μπορούσε να καταλάβει ποιο είναι το κανονικό.
              Ο ΑΜΑ, που ήταν ο πραγματικός λόγος να ξεχωρίζει η βραχυχρόνια,
              εμφανίζεται από μόνος του μόλις επιλεγεί εκείνη η κατάσταση. */}

          {/* Ο ΑΜΑ ΕΜΦΑΝΙΖΕΤΑΙ ΤΗ ΣΤΙΓΜΗ ΠΟΥ ΤΟ ΑΚΙΝΗΤΟ ΓΙΝΕΤΑΙ ΒΡΑΧΥΧΡΟΝΙΟ.
              Δεν υπάρχει ξεχωριστός διακόπτης και δεν κρύβεται σε accordion
              άλλης καρτέλας: η κατάσταση του ακινήτου είναι η ερώτηση, ο ΑΜΑ
              είναι η αμέσως επόμενη. Δεν είναι υποχρεωτικό πεδίο εδώ (ο
              χρήστης μπορεί να μην τον έχει ακόμη) — αν λείψει, η μόνιμη
              γραμμή στους «Επισκέπτες» και στην «Τιμολόγηση» τον ζητά ξανά. */}
          {airbnb && (
            <div style={{ marginTop: -8 }}>
              <Field label={W ? W.ama : 'Αριθμός Μητρώου Ακινήτου (ΑΜΑ)'}>
                <input style={inputStyle} value={ama} onChange={e => setAma(cleanAma(e.target.value))}
                  // Η ΥΠΟΔΕΙΞΗ ΚΟΒΟΤΑΝ ΣΤΑ 320: ήθελε 234 και το πεδίο δίνει 204.
                  // Το «μόνο ψηφία» το λέει ήδη το πληκτρολόγιο που ανοίγει
                  // (inputMode numeric) και ο έλεγχος που απορρίπτει γράμματα· η
                  // πηγή δεν λέγεται πουθενά αλλού και μένει.
                  inputMode="numeric" placeholder={W ? W.amaPlaceholder : 'Από το myAADE'} aria-describedby={amaHintId}
                  onFocus={onFocus} onBlur={onBlur} />
              </Field>
              <div id={amaHintId} style={{ fontFamily: T.font.sans, fontSize: 12, color: amaLengthLooksUnusual(ama) ? 'var(--warning)' : 'var(--text-secondary)', marginTop: 6, lineHeight: 1.6 }}>
                {amaLengthLooksUnusual(ama)
                  ? (W ? W.amaUnusual(ama.length) : `Ο αριθμός έχει ${ama.length} ψηφία, που είναι ασυνήθιστο. Έλεγξέ τον στο myAADE πριν συνεχίσεις.`)
                  // Η υποχρέωση αφορά κάθε αγγελία, σε όποιον ιστότοπο. Ο αριθμός
                  // των απενεργοποιήσεων δεν μπαίνει εδώ ώσπου να έχει πηγή με
                  // ημερομηνία και τίτλο της ΑΑΔΕ (βλ. lib/property/ama.ts).
                  : (W ? W.amaNote : 'Υποχρεωτικός σε κάθε αγγελία.')}
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 2, Βασικά Στοιχεία */}
      {/* ══════════════════════════════════════════════════════════════════
          ΤΑ ΤΡΙΑ ΒΗΜΑΤΑ ΠΕΡΑΣΑΝ ΑΠΟ ΤΟ ΜΗΤΡΩΟ ΠΕΔΙΩΝ

          Κάθε πεδίο ρωτά πρώτα το `lib/property/fields.ts` αν έχει νόημα για
          ΑΥΤΟΝ τον χρήστη και αν ναι, αν το χρειάζεται τώρα ή αργότερα. Ο
          κανόνας ζει εκεί μαζί με τον γραπτό λόγο ύπαρξης του πεδίου· εδώ
          μένει μόνο η τοποθέτηση. Τρία επίπεδα, το ίδιο με τη φόρμα
          ενοικιαστή, την απογραφή και τις επαφές:

            ορατό          → το χρειάζεται από την πρώτη μέρα
            «Περισσότερα»  → υπάρχει, με ένα πάτημα, όποτε βρεθούν τα χαρτιά
            δεν υπάρχει    → δεν έχει νόημα εδώ (όροφος σε οικόπεδο)

          Ο ΛΟΓΟΣ, ΜΕΤΡΗΜΕΝΟΣ. Τα τρία βήματα έδειχναν 72 χειριστήρια, από τα
          οποία ΔΥΟ είναι υποχρεωτικά. Τώρα ένα κενό διαμέρισμα δείχνει έξι
          και μια μακροχρόνια μίσθωση επτά. Κανένα πεδίο δεν σβήστηκε: ο
          οδηγός είναι ο ΜΟΝΟΣ επεξεργαστής των ρυθμίσεων ακινήτου, οπότε ό,τι
          φύγει από εδώ δεν υπάρχει πουθενά αλλού.
          ══════════════════════════════════════════════════════════════════ */}

      {page === 'basics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <StepBody
            W={W}
            place={place}
            rows={[
              // Η ΔΙΕΥΘΥΝΣΗ ΠΡΩΤΗ, ΤΟ ΟΝΟΜΑ ΜΕΤΑ (κριτική σχεδίασης r2). Η λίστα «Από
              // πού ξεκινάς» υπόσχεται «Διεύθυνση, ΑΤΑΚ, εμβαδόν και ΠΕΑ» και ο
              // δρομέας περίμενε στο «Ονομασία». Το όνομα παίρνει ήδη τη διεύθυνση
              // όταν μένει κενό (`defaultPropertyName`), οπότε έρχεται δεύτερο.
              row('prop.address', 'full',
                <input style={inputStyle} value={address} onChange={e => setAddress(e.target.value)} placeholder={W ? W.addressPlaceholder : 'Οδός 12, Αθήνα'} onFocus={onFocus} onBlur={onBlur} autoFocus={!focusAfm} />),
              row('prop.name', 'full',
                <input id={nameId} style={inputStyle} value={name} onChange={e => { setName(e.target.value); setError(''); }} placeholder={W ? W.namePlaceholder : 'Διαμέρισμα στο κέντρο'} onFocus={onFocus} onBlur={onBlur} />),
              /* Η οδηγία ΔΕΝ ζει σε placeholder: το placeholder σβήνει με το πρώτο
                 ψηφίο, δηλαδή τη στιγμή ακριβώς που ο χρήστης το χρειάζεται. */
              row('prop.atak', 'full', <>
                <input style={numInputStyle} value={atak} onChange={e => setAtak(atakDigits(e.target.value))} inputMode="numeric" onFocus={onFocus} onBlur={onBlur} />
                {/* Η ΠΗΓΗ ΜΟΝΟ ΟΣΟ ΛΕΙΠΕΙ Ο ΑΡΙΘΜΟΣ: γραμμένος σωστά, δεν χρειάζεται πια. */}
                {!isAtak(atak) && <p style={{ ...TT.caption, marginTop: 6 }}>{W ? W.atakSource(ATAK_DIGITS) : ATAK_SOURCE}</p>}
              </>, W ? W.atakLabel : 'ΑΤΑΚ (Αριθμός Ταυτότητας Ακινήτου)'),
              row('prop.sqm', 'auto',
                <input style={numInputStyle} type="number" min={0} inputMode="decimal" value={sqm} onChange={e => setSqm(e.target.value)} onFocus={onFocus} onBlur={onBlur} />, sqmLabel),
              row('prop.pea', 'auto',
                <CustomSelect ariaLabel={W ? W.peaClass : 'Ενεργειακή κλάση (ΠΕΑ)'} value={peaClass} onChange={setPeaClass} placeholder={W ? W.choose : 'Επίλεξε'} options={PEA_CLASSES.map(c => ({ value: c, label: c }))} />, W ? W.peaClass : 'Ενεργειακή κλάση (ΠΕΑ)'),
              row('prop.pea_cert', 'full', <>
                <div style={grid3}>
                  <Field label={W ? W.peaNumber : 'Αριθμός ΠΕΑ'}><input style={inputStyle} value={peaNumber} maxLength={PEA_NUMBER_MAX} onChange={e => setPeaNumber(e.target.value)} onFocus={onFocus} onBlur={onBlur} /></Field>
                  <Field label={W ? W.peaIssued : 'Έκδοση ΠΕΑ'}><DatePicker value={peaIssued} onChange={v => { setPeaIssued(v); setError(''); }} /></Field>
                  <Field label={W ? W.peaExpiry : 'Λήξη ΠΕΑ'}><DatePicker value={peaExpiry} onChange={v => { setPeaExpiry(v); setError(''); }} /></Field>
                </div>
                <p style={{ ...TT.caption, marginTop: 6, color: peaDatesBad ? 'var(--negative)' : undefined }}>
                  {peaDatesBad ? (W ? W.peaBad : 'Η λήξη δεν μπορεί να είναι πριν από την έκδοση.') : W ? W.peaNote(PEA_REMINDER_DAYS) : `Όπως τυπώνονται στο πιστοποιητικό. Από τη λήξη μπαίνουν υπενθυμίσεις ${PEA_REMINDER_DAYS.join(' και ')} ημέρες πριν και την ημέρα της λήξης.`}
                </p>
              </>),
              row('prop.bedrooms', 'auto',
                <input style={numInputStyle} type="number" min={0} value={bedrooms} onChange={e => setBedrooms(e.target.value)} onFocus={onFocus} onBlur={onBlur} />),
              row('prop.postal_code', 'auto',
                <input style={inputStyle} value={postalCode} onChange={e => setPostalCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 5))} inputMode="numeric" placeholder={W ? W.postalPlaceholder : 'π.χ. 10431'} onFocus={onFocus} onBlur={onBlur} />),
              row('prop.floor', 'auto',
                <CustomSelect ariaLabel={W ? W.floorLabel : 'Όροφος'} value={floor} onChange={setFloor} placeholder={W ? W.choose : 'Επίλεξε'} options={FLOOR_OPTS.map((f, i) => ({ value: f, label: W?.floors[i] ?? f }))} />),
              row('prop.year_built', 'auto',
                <input style={numInputStyle} type="number" min={0} value={yearBuilt} onChange={e => setYearBuilt(e.target.value)} onFocus={onFocus} onBlur={onBlur} />),
              row('prop.heating', 'auto',
                <CustomSelect ariaLabel={W ? W.heatingLabel : 'Θέρμανση'} value={heating} onChange={setHeating} placeholder={W ? W.choose : 'Επίλεξε'} options={HEATING_TYPES.map(h => ({ value: h.value, label: W?.heating[h.value] ?? h.label }))} />),
              row('prop.parking', 'auto',
                <input style={numInputStyle} type="number" min={0} value={parking} onChange={e => setParking(e.target.value)} onFocus={onFocus} onBlur={onBlur} />),
              row('prop.power_supply_no', 'full', <>
                <input style={numInputStyle} value={powerSupply} onChange={e => { setPowerSupply(e.target.value); setError(''); }} inputMode="numeric" aria-invalid={!!powerCheck.error} onFocus={onFocus} onBlur={onBlur} />
                <p style={{ ...TT.caption, marginTop: 6, color: powerCheck.error ? 'var(--negative)' : undefined }}>
                  {powerCheck.error ? (W ? W.powerError(powerCheck.error) : powerCheck.error) : W ? W.powerHint(E2_POWER_SUPPLY_DIGITS) : `Από τον λογαριασμό ρεύματος. Στο Ε2 μπαίνουν τα ${E2_POWER_SUPPLY_DIGITS} πρώτα ψηφία, ακόμη και σε κενό ακίνητο.`}
                </p>
                {!powerSupply.trim() && powerHint && (
                  <div style={{ marginTop: 8 }}>
                    <Btn variant="secondary" onClick={() => setPowerSupply(powerHint)}>
                      {W ? W.powerFromScan(powerHint) : `Από σαρωμένο λογαριασμό: ${powerHint}`}
                    </Btn>
                  </div>
                )}
              </>, W ? W.powerLabel : 'Αριθμός παροχής ρεύματος'),
              row('prop.storage_sqm', 'auto',
                <input style={numInputStyle} type="number" min={0} inputMode="decimal" value={storageSqm} onChange={e => setStorageSqm(e.target.value)} onFocus={onFocus} onBlur={onBlur} />, W ? W.storage : 'Αποθήκη (τ.μ.)'),
              // ΟΙ ΕΠΑΦΕΣ ΣΤΟ ΙΔΙΟ «ΠΕΡΙΣΣΟΤΕΡΑ» (κριτική σχεδίασης r3). Ηταν δεύτερο
              // κουτί 57 πιο κάτω με άλλο όνομα («Επαφές, προαιρετικά»): δεκαεπτά
              // κρυμμένα πεδία πίσω από δύο λέξεις. Κανένα δεν χρειάζεται για να
              // υπάρξει το ακίνητο· τα στοιχεία του ιδιοκτήτη έρχονται από το
              // προφίλ και οι πάροχοι από την πρώτη σάρωση. Οι ετικέτες του
              // μητρώου λένε ΤΙΝΟΣ είναι το στοιχείο («Ονοματεπώνυμο ιδιοκτήτη»).
              row('prop.owner_name', 'full', <>
                {/* Λέμε από πού ήρθαν τα στοιχεία. Προσυμπληρωμένο ΑΦΜ που δεν
                    ελέγχθηκε είναι χειρότερο από κενό: φαίνεται επιβεβαιωμένο. */}
                {!existing?.id && (settings.owner_name || settings.owner_afm) && (
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, marginBottom: 6 }}>
                    {W ? W.prefilled : 'Συμπληρώθηκαν από το προφίλ. Έλεγξέ τα και άλλαξε ό,τι χρειάζεται.'}
                  </div>
                )}
                <input style={inputStyle} value={settings.owner_name} onChange={setSf('owner_name')} onFocus={onFocus} onBlur={onBlur} />
              </>, undefined, contacts),
              row('prop.owner_afm', 'auto',
                <input style={numInputStyle} value={settings.owner_afm} onChange={setSf('owner_afm')} inputMode="numeric" autoFocus={focusAfm} onFocus={onFocus} onBlur={onBlur} />, undefined, contacts),
              row('prop.owner_phone', 'auto',
                <input style={inputStyle} value={settings.owner_phone} onChange={setSf('owner_phone')} inputMode="tel" onFocus={onFocus} onBlur={onBlur} />, undefined, contacts),
              row('prop.owner_email', 'full',
                <input type="email" style={inputStyle} value={settings.owner_email} onChange={setSf('owner_email')} onFocus={onFocus} onBlur={onBlur} />, undefined, contacts),
              /* ΤΟ «ΠΡΟΓΡΑΜΜΑ» ΕΦΥΓΕ. Ζητούσε το εμπορικό όνομα του πακέτου
                 internet — κάτι που ούτε ο ίδιος ο συνδρομητής θυμάται, δεν
                 χρησιμοποιείται πουθενά στην εφαρμογή και δεν αλλάζει καμία
                 απόφαση. Μια φόρμα καταχώρησης δεν έχει δικαίωμα να ρωτά κάτι
                 που δεν πρόκειται να χρησιμοποιήσει. */
              row('prop.providers', 'full', <div style={grid3}>
                <Field label={W ? W.providers.electricity : 'Ρεύμα'}><input style={inputStyle} value={settings.electricity_provider} onChange={setSf('electricity_provider')} onFocus={onFocus} onBlur={onBlur} /></Field>
                <Field label={W ? W.providers.water : 'Νερό'}><input style={inputStyle} value={settings.water_provider} onChange={setSf('water_provider')} onFocus={onFocus} onBlur={onBlur} /></Field>
                <Field label="Ίντερνετ"><input style={inputStyle} value={settings.internet_provider} onChange={setSf('internet_provider')} onFocus={onFocus} onBlur={onBlur} /></Field>
              </div>, undefined, contacts),
              row('prop.manager', 'full', <div style={grid2}>
                <Field label={W ? W.manager.name : 'Ονοματεπώνυμο'}><input style={inputStyle} value={settings.property_manager} onChange={setSf('property_manager')} onFocus={onFocus} onBlur={onBlur} /></Field>
                <Field label={W ? W.manager.phone : 'Τηλέφωνο'}><input style={inputStyle} value={settings.property_manager_phone} onChange={setSf('property_manager_phone')} inputMode="tel" onFocus={onFocus} onBlur={onBlur} /></Field>
              </div>, undefined, contacts),
              row('prop.insurance', 'full', <div style={grid3}>
                <Field label={W ? W.insurance.company : 'Ασφαλιστική'}><input style={inputStyle} value={settings.insurance_company} onChange={setSf('insurance_company')} onFocus={onFocus} onBlur={onBlur} /></Field>
                <Field label={W ? W.insurance.policy : 'Αριθμός ασφαλιστηρίου'}><input style={inputStyle} value={settings.insurance_policy} onChange={setSf('insurance_policy')} onFocus={onFocus} onBlur={onBlur} /></Field>
                <Field label={W ? W.insurance.expiry : 'Λήξη'}><DatePicker value={settings.insurance_expiry} onChange={v => setSettings(p => ({ ...p, insurance_expiry: v }))} /></Field>
              </div>, undefined, contacts),
              row('prop.notes', 'full',
                <textarea value={settings.notes} onChange={setSf('notes')} rows={4} style={{ ...inputStyle, height: 'auto', resize: 'none' }} />, W ? W.notes : 'Σημειώσεις', contacts),
            ]}
            defaultOpen={focusAfm}
          />
        </div>
      )}

      {/* STEP 3, Οικονομικά */}
      {page === 'money' && (
        <StepBody
          W={W}
          place={placeMoney}
          rows={[
            row('prop.rent', airbnb ? 'full' : 'auto', <>
              {/* Στο νέο ακίνητο ο δρομέας περιμένει ήδη στο ποσό και το Enter
                  αποθηκεύει: το βήμα γίνεται χωρίς ποντίκι και χωρίς ψάξιμο. */}
              {/* ΧΩΡΙΣ ΑΡΙΘΜΟ-ΥΠΟΔΕΙΓΜΑ (κριτική σχεδίασης r2): το «820» δίπλα στο
                  «Γράψε το μίσθωμα» έμοιαζε ήδη γραμμένο. Το πεδίο ανοίγει κενό,
                  με το «€» ως ήσυχη κατάληξη μέσα του. */}
              <div className="wiz-suffix">
                <input style={{ ...numInputStyle, paddingRight: 36 }} type="number" min={0} inputMode="decimal" value={rent} onChange={e => setRent(e.target.value)} onFocus={onFocus} onBlur={onBlur}
                  autoFocus={(!isEdit && !enfiaStep) || (focusRent && !focusEnfia)}
                  aria-describedby={airbnb || leased ? rentHintId : undefined}
                  onKeyDown={e => { if (e.key === 'Enter' && !isEdit) { e.preventDefault(); void save(); } }} />
                <span aria-hidden>€</span>
              </div>
              {airbnb && (
                <div id={rentHintId} style={{ ...TT.caption, marginTop: 6 }}>
                  {W ? W.rentHintAirbnb : 'Τιμή ανά νύχτα επί τις νύχτες του μήνα, κατά μέσο όρο.'}
                </div>
              )}
              {leased && (
                <div id={rentHintId} style={{ ...TT.caption, marginTop: 6 }}>
                  {W ? W.rentHintLease : 'Όπως γράφει το μισθωτήριο.'}
                </div>
              )}
            </>, rentLabel),
            row('prop.obj_value', 'auto', <>
              {suffixed('€', <input style={suffixInputStyle} type="number" min={0} inputMode="decimal" value={objValue} onChange={e => setObjValue(e.target.value)} onFocus={onFocus} onBlur={onBlur} />)}
              {/* Ο ΕΝΦΙΑ κόβει μόνος του το ποσοστό ιδιοκτησίας: η αξία του
                  μεριδίου εδώ θα το έκοβε δεύτερη φορά. */}
              <div style={{ ...TT.caption, marginTop: 6 }}>
                {W ? `${W.objWhere} ${W.objWholeNeutral}` : `${OBJ_WHERE} ${OBJ_VALUE_WHOLE}`}
              </div>
            </>, W ? W.objValue : 'Αντικειμενική αξία'),
            row('prop.co_owners', 'full', <>
              <input style={numInputStyle} type="number" inputMode="numeric" min={1} max={99} value={coOwners.length}
                onChange={e => setCoOwnerCount(parseInt(e.target.value, 10))} onFocus={onFocus} onBlur={onBlur} />
              <div style={{ ...grid2, marginTop: 12 }}>
                {coOwners.map((nm, i) => (
                  <Field key={i} label={W ? W.coOwnerName(i + 1, coOwners.length > 1) : coOwners.length === 1 ? 'Όνομα συνιδιοκτήτη' : `Όνομα συνιδιοκτήτη ${i + 1}`}>
                    <input style={inputStyle} type="text" value={nm} onChange={e => setCoOwnerAt(i, e.target.value)} placeholder={W ? W.fullName : 'Ονοματεπώνυμο'} onFocus={onFocus} onBlur={onBlur} />
                  </Field>
                ))}
              </div>
            </>, W ? W.coOwnersCount : 'Αριθμός συνιδιοκτητών'),
            row('prop.value', 'auto',
              suffixed('€', <input style={suffixInputStyle} type="number" min={0} inputMode="decimal" value={value} onChange={e => setValue(e.target.value)} onFocus={onFocus} onBlur={onBlur} />), W ? W.value : 'Εμπορική αξία'),
            row('prop.purchase_price', 'auto',
              suffixed('€', <input style={suffixInputStyle} type="number" min={0} inputMode="decimal" value={purchasePrice} onChange={e => setPurchasePrice(e.target.value)} onFocus={onFocus} onBlur={onBlur} />), W ? W.purchasePrice : 'Τιμή αγοράς'),
            row('prop.purchase_date', 'auto',
              <DatePicker value={purchaseDate} onChange={setPurchaseDate} />),
            row('prop.enfia', enfiaStep || (estimating && canGuess) ? 'full' : 'auto', <>
              <div className="wiz-suffix">
                <input style={{ ...numInputStyle, paddingRight: 36 }} type="number" min={0} inputMode="decimal" value={enfiaShown}
                  onChange={e => { setEnfia(e.target.value); setEnfiaEstimate(false); }} onFocus={onFocus} onBlur={onBlur}
                  autoFocus={enfiaStep || focusEnfia}
                  aria-describedby={enfiaHintId}
                  onKeyDown={e => { if (e.key === 'Enter' && enfiaStep) { e.preventDefault(); void save(); } }} />
                <span aria-hidden>€</span>
              </div>
              {/* ΠΟΥ ΒΡΙΣΚΕΤΑΙ (εύρημα 12): σε κάθε περίπτωση, όχι μόνο στο βήμα «ΕΝΦΙΑ».
                  Με εκτίμηση, η ίδια γραμμή λέει από τι βγήκε και ότι αλλάζει. */}
              <div id={enfiaHintId} style={{ ...TT.caption, marginTop: 6 }}>
                {!guessing ? (W ? W.enfiaHint : 'Όπως γράφει το εκκαθαριστικό ΕΝΦΙΑ στο myAADE.')
                  : enfiaGuessed != null ? (W ? W.estimateNote : 'Εκτίμηση από το εμβαδόν και την αξία. Το ποσό του εκκαθαριστικού, όταν βρεθεί, γράφεται στη θέση της.')
                  : (W ? W.estimateNeeds : 'Η εκτίμηση βγαίνει μόλις γραφτούν εμβαδόν και αντικειμενική αξία.')}
              </div>
              {canGuess && !estimating && (
                <button type="button" className="wiz-disclose" onClick={() => { setEstimating(true); setEnfiaEstimate(true); }}>
                  {/* Το ίδιο βέλος με το «Περισσότερα στοιχεία»: ανοίγει πεδία από κάτω. */}
                  <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                  <span>{W ? W.estimate : 'Δεν το ξέρω, υπολογισμός'}</span>
                </button>
              )}
              {estimating && canGuess && (
                <div style={{ ...grid2, marginTop: 12 }}>
                  <Field label={sqmLabel}>
                    <input style={numInputStyle} type="number" min={0} inputMode="decimal" value={sqm} onChange={e => setSqm(e.target.value)} onFocus={onFocus} onBlur={onBlur} autoFocus={!sqm} />
                  </Field>
                  <Field label={W ? W.objValue : 'Αντικειμενική αξία'}>
                    {suffixed('€', <input style={suffixInputStyle} type="number" min={0} inputMode="decimal" value={objValue} onChange={e => setObjValue(e.target.value)} onFocus={onFocus} onBlur={onBlur} autoFocus={!!sqm && !objValue} />)}
                  </Field>
                  <div style={{ ...TT.caption, gridColumn: '1 / -1', marginTop: -8 }}>{W ? `${W.objWhere} ${W.objWholeNeutral}` : `${OBJ_WHERE} ${OBJ_VALUE_WHOLE}`}</div>
                </div>
              )}
            </>, enfiaGuessed != null ? (W ? W.enfiaEstimateLabel : 'ΕΝΦΙΑ τον χρόνο, εκτίμηση') : (W ? W.enfiaLabel : 'ΕΝΦΙΑ τον χρόνο')),
            row('prop.ownership', 'auto',
              suffixed('%', <input style={suffixInputStyle} type="number" min={0} inputMode="decimal" value={ownership} onChange={e => setOwnership(e.target.value)} max={100} onFocus={onFocus} onBlur={onBlur} />), W ? W.ownership : 'Ποσοστό ιδιοκτησίας'),
          ]}
          after={<>{rentTaxPreview || yieldRow(true)}
          {/* Η ΕΙΣΟΔΟΣ ΣΤΟ «ΠΟΙΟΣ ΤΟ ΝΟΙΚΙΑΖΕΙ;»: ήσυχη γραμμή, όχι κουμπί του
              υποσέλιδου. Το «Αποθήκευση» μένει το κύριο και το μόνο πάτημα για
              όποιον δεν έχει τώρα τα στοιχεία του ενοικιαστή. */}
          {tenantPage >= 0 && (
            <button type="button" className="wiz-disclose" onClick={() => goStep(() => tenantPage)}>
              <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
              <span>{tenantName.trim() ? (W ? W.tenant.named(tenantName.trim()) : `Ενοικιαστής: ${tenantName.trim()}`) : (W ? W.tenant.title : 'Ποιος το νοικιάζει;')}</span>
              {!tenantName.trim() && <span style={{ color: 'var(--text-tertiary)', fontWeight: 400 }}>{W ? W.tenant.optional : 'Προαιρετικό'}</span>}
            </button>
          )}</>}
        />
      )}

      {/* «ΠΟΙΟΣ ΤΟ ΝΟΙΚΙΑΖΕΙ;» (πάνελ πελατών, εύρημα 13). Τρία πεδία, όσα
          χρειάζονται για να βγουν δόσεις, υπενθύμιση λήξης και η προθεσμία της
          δήλωσης μίσθωσης. Το είδος της μίσθωσης ζητείται μόνο όταν ο τύπος του
          ακινήτου δεν το λέει ήδη (γραφείο, κατάστημα). Τα υπόλοιπα (ΑΦΜ,
          εγγύηση, συμβόλαιο) μένουν στην καρτέλα του ενοικιαστή. */}
      {page === 'tenant' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h3 style={{ ...groupLabelStyle }}>{W ? W.tenant.title : 'Ποιος το νοικιάζει;'}</h3>
            <p style={{ ...TT.caption, margin: '6px 0 0' }}>{W ? W.tenant.intro : 'Προαιρετικό. ΑΦΜ, εγγύηση και συμβόλαιο συμπληρώνονται στην καρτέλα του ενοικιαστή.'}</p>
          </div>
          <div style={grid2}>
            <div style={{ gridColumn: '1 / -1' }}>
              <Field label={W ? W.tenant.name : 'Ονοματεπώνυμο ενοικιαστή'}>
                <input style={inputStyle} value={tenantName} onChange={e => { setTenantName(e.target.value); setError(''); }} autoComplete="off" autoFocus onFocus={onFocus} onBlur={onBlur} />
              </Field>
            </div>
            {!knownCategory && (
              <div role="group" aria-labelledby={leaseCatId} style={{ gridColumn: '1 / -1' }}>
                <div id={leaseCatId} style={labelStyle}>{W ? W.tenant.category : tenantLabelOf('tenant.lease_category')}</div>
                <Segmented fill label={W ? W.tenant.category : tenantLabelOf('tenant.lease_category')} value={leaseCategory}
                  onChange={v => { setLeaseCategory(v); setError(''); }}
                  options={(['residential', 'commercial'] as const).map(c => ({ value: c, label: W ? W.tenant.categories[c] : LEASE_CATEGORY_LABELS[c] }))} />
              </div>
            )}
            <Field label={W ? W.tenant.start : tenantLabelOf('tenant.lease_start')}><DatePicker value={leaseStart} onChange={v => { setLeaseStart(v); setError(''); }} /></Field>
            <Field label={W ? W.tenant.end : tenantLabelOf('tenant.lease_end')}><DatePicker value={leaseEnd} onChange={v => { setLeaseEnd(v); setError(''); }} /></Field>
          </div>
        </div>
      )}

      {/* ΤΟ ΣΦΑΛΜΑ ΖΟΥΣΕ ΜΟΝΟ ΣΤΟ ΤΕΛΕΥΤΑΙΟ ΒΗΜΑ. Η «Αποθήκευση τώρα» υπάρχει από
          το δεύτερο βήμα και καλεί την ίδια `save()`: αν η βάση την αρνιόταν
          (όριο πακέτου, δίκτυο), το κουμπί γύριζε πίσω και δεν εμφανιζόταν
          τίποτα. Ο χρήστης νόμιζε ότι αποθηκεύτηκε. Τώρα φαίνεται σε κάθε βήμα
          και ανακοινώνεται. */}
      {error && !statusMissing && (
        <div role="alert" style={{ marginTop: 16, background: 'var(--negative-soft)', border: '1px solid var(--negative-border)', borderRadius: 10, padding: '10px 14px', fontFamily: T.font.sans, fontSize: 'var(--fs-base)', color: 'var(--negative)' }}>{error}</div>
      )}
    </Modal>
  );
}

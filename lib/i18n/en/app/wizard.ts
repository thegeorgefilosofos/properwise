// ═══════════════════════════════════════════════════════════════════════════
// Ο ΟΔΗΓΟΣ ΑΚΙΝΗΤΟΥ ΣΤΑ ΑΓΓΛΙΚΑ (app/dashboard/components/AddPropertyWizard.tsx)
// ─────────────────────────────────────────────────────────────────────────
// Νέο ακίνητο και επεξεργασία: τύπος, κατάσταση, ΑΜΑ, βασικά στοιχεία,
// οικονομικά, η κάρτα του φόρου και η κάρτα «Ανέβασε το Ε9» (BulkImportCard).
// Οροι από το docs/i18n/GLOSSARY-EN.md: «ATAK», «AMA», «objective value»,
// «energy performance certificate (PEA)», «assessment notice», «instalment».
//
// ΟΙ ΤΙΜΕΣ ΠΟΥ ΑΠΟΘΗΚΕΥΟΝΤΑΙ ΜΕΝΟΥΝ ΙΔΙΕΣ. Ο όροφος γράφεται στη βάση με τις
// ελληνικές λέξεις του (FLOORS)· εδώ αλλάζει μόνο η ετικέτα, με τη σειρά τους.
// Φτάνει μόνο στα αγγλικά, με δυναμικό import() (lib/i18n/appEn.tsx).
// ═══════════════════════════════════════════════════════════════════════════
import { FLOORS_EN } from '@/lib/i18n/en/app/places';
import { STR_BUSINESS_EN } from '@/lib/i18n/en/app/strBusiness';
import { APP_FMT } from '@/lib/i18n/en/app/format';
import { monthYearEn } from '@/lib/i18n/en/dates';
import { obligationTitleEn } from '@/lib/i18n/en/deadlines';
import type { TaxDeadlineRow } from '@/lib/onboarding/firstTax';
import type { TaxObligation } from '@/lib/tax/greekTaxCalendar';
import type { LeaseReadWords } from '@/lib/tenant/leaseWords';
import type { PropertyType } from '@/lib/property/types';

const f = APP_FMT;

const TYPES: Record<PropertyType, string> = {
  apartment: 'Apartment', house: 'House', maisonette: 'Maisonette', studio: 'Studio', villa: 'Villa',
  office: 'Office', shop: 'Shop', warehouse: 'Commercial storage unit', land: 'Plot of land',
  parking: 'Parking space', storage: 'Storage room', other: 'Other',
};

export const WIZARD_EN = {
  strBusiness: STR_BUSINESS_EN,
  newTitle: 'New property',
  editTitle: 'Edit property',
  /** Οι καρτέλες της επεξεργασίας (EDIT_STEPS). */
  editSteps: ['Type', 'Basics', 'Finances'],
  /** Η ράγα του νέου ακινήτου (lib/onboarding/steps.ts). Χωρίς μίσθωση, το δεύτερο είναι «ENFIA». */
  railSteps: (rented: boolean | null) => ['Property type', rented === false ? 'ENFIA' : 'Rent', 'Your tax'],
  sections: 'Sections',
  steps: 'Steps',
  cancel: 'Cancel',
  back: 'Back',
  next: 'Continue',
  save: 'Save',
  saving: 'Saving…',
  draftRent: 'The rent you entered in the calculator is already here.',
  draft: 'You’re picking up where you left off. The draft is kept in this tab only.',

  // ── Βήμα 1: τύπος και κατάσταση ──
  type: (t: string) => TYPES[t as PropertyType] ?? t,
  typeTitle: 'Property type',
  allTypes: 'Other type…',
  fewerTypes: 'Fewer types',
  statusTitle: 'Status',
  allStatuses: 'Other status…',
  fewerStatuses: 'Fewer statuses',
  statusMissing: 'Choose a status to continue.',
  ama: 'Property registry number (AMA)',
  amaPlaceholder: 'From myAADE',
  amaUnusual: (n: number) => `The number has ${n} digits, which is unusual. Check it on myAADE before you continue.`,
  amaNote: 'Required on every listing.',
  amaConfirm: {
    title: 'Is the AMA correct?',
    body: (ama: string) => `The AMA “${ama}” has ${ama.length} ${ama.length === 1 ? 'digit' : 'digits'}, which is unusual. Check it on myAADE.`,
    ok: 'Save as is',
    back: 'Fix it',
  },
  bulk: {
    sheet: 'Got your properties in Excel? Upload it',
    cta: 'Upload your E9',
    note: 'PDF or photo. We find the properties for you.',
    known: 'We match the ones you already have by ATAK or address.',
    or: 'or fill it in by hand',
  },

  // ── Βήμα 2: βασικά ──
  more: 'More details',
  less: 'Fewer details',
  property: 'Property',
  contacts: 'Contacts',
  /** Οι ετικέτες του μητρώου πεδίων (lib/property/fields.ts), ανά κωδικό. */
  label: {
    'prop.name': 'Property name',
    'prop.address': 'Address',
    'prop.sqm': 'Floor area',
    'prop.atak': 'ATAK',
    'prop.postal_code': 'Postcode',
    'prop.floor': 'Floor',
    'prop.year_built': 'Year built',
    'prop.pea': 'Energy class',
    'prop.pea_cert': 'Energy certificate (PEA)',
    'prop.heating': 'Heating type',
    'prop.parking': 'Parking spaces',
    'prop.bedrooms': 'Bedrooms',
    'prop.power_supply_no': 'Electricity supply number',
    'prop.storage_sqm': 'Storage room',
    'prop.obj_value': 'Objective value',
    'prop.rent': 'Rent',
    'prop.ownership': 'Ownership share',
    'prop.value': 'Market value',
    'prop.purchase_price': 'Purchase price',
    'prop.purchase_date': 'Purchase date',
    'prop.enfia': 'ENFIA you pay',
    'prop.co_owners': 'Co-owners',
    'prop.owner_name': 'Owner’s full name',
    'prop.owner_afm': 'Owner’s tax number (AFM)',
    'prop.owner_phone': 'Owner’s phone',
    'prop.owner_email': 'Owner’s email',
    'prop.providers': 'Providers',
    'prop.manager': 'Building manager',
    'prop.insurance': 'Insurance',
    'prop.notes': 'Notes',
  } as Record<string, string>,
  addressPlaceholder: '12 Main St, Athens',
  namePlaceholder: 'City-center apartment',
  atakLabel: 'ATAK (property tax ID)',
  atakSource: (d: number) => `The ATAK has ${d} digits and appears on form E9, your property register at AADE.`,
  sqm: (land: boolean) => (land ? 'Plot area (m²)' : 'Floor area (m²)'),
  peaClass: 'Energy class (PEA)',
  choose: 'Choose',
  peaNumber: 'PEA number',
  peaIssued: 'PEA issue date',
  peaExpiry: 'PEA expiry date',
  peaBad: 'The expiry date can’t be before the issue date.',
  peaNote: (days: readonly number[]) => `As printed on the certificate. We set reminders ${days.join(' and ')} days before it expires and on the day itself.`,
  postalPlaceholder: 'e.g. 10431',
  /** Οι όροφοι, με τη σειρά του FLOORS. Η τιμή που αποθηκεύεται μένει ελληνική. */
  floors: FLOORS_EN,
  heating: {
    autonomous_gas: 'Own boiler, natural gas', central_gas: 'Central, natural gas',
    autonomous_oil: 'Own boiler, heating oil', central_oil: 'Central, heating oil',
    heat_pump: 'Heat pump', ac_only: 'Air conditioning', electric: 'Electric',
    pellet: 'Pellets or wood', district: 'District heating', none: 'No heating',
  } as Record<string, string>,
  heatingLabel: 'Heating',
  floorLabel: 'Floor',
  powerLabel: 'Electricity supply number',
  powerHint: (n: number) => `On your electricity bill. Form E2 uses the first ${n} digits, even for a vacant property.`,
  powerError: (greek: string) => {
    const n = /\d+/.exec(greek)?.[0];
    return n ? `Up to ${n} digits.` : 'Digits only.';
  },
  powerFromScan: (v: string) => `From a scanned bill: ${v}`,
  storage: 'Storage room (m²)',
  prefilled: 'Filled in from your profile. Check them and change anything that’s needed.',
  providers: { electricity: 'Electricity', water: 'Water', internet: 'Internet' },
  manager: { name: 'Full name', phone: 'Phone' },
  insurance: { company: 'Insurer', policy: 'Policy number', expiry: 'Expiry date' },
  notes: 'Notes',

  // ── Βήμα 3: οικονομικά ──
  rentLabel: (airbnb: boolean, leased: boolean) => (airbnb ? 'Average monthly income' : leased ? 'Monthly rent' : 'Target rent per month'),
  rentHintAirbnb: 'Your nightly rate times the nights booked in a month, on average.',
  rentHintLease: 'As stated in the lease.',
  objValue: 'Objective value',
  /** Πού βρίσκεται η αντικειμενική (OBJ_WHERE). */
  objWhere: 'It’s stated in the title deed.',
  objWholeNeutral: 'The value of the whole property, not just the share.',
  coOwnersCount: 'Number of co-owners',
  coOwnerName: (i: number, many: boolean) => (many ? `Co-owner ${i} name` : 'Co-owner’s name'),
  fullName: 'Full name',
  value: 'Market value',
  purchasePrice: 'Purchase price',
  enfiaLabel: 'ENFIA per year',
  enfiaHint: 'As stated on the ENFIA assessment notice on myAADE.',
  enfiaOnlyOne: 'I only know one installment',
  // «Δεν το ξέρω, υπολογισμός» (lib/onboarding/enfiaGuess.ts).
  estimate: 'Not sure? Estimate it',
  enfiaEstimateLabel: 'ENFIA per year, estimate',
  estimateTag: ', estimate',
  estimateNote: 'Estimated from the floor area and the value. Replace it with the amount on the assessment notice when it’s at hand.',
  estimateNeeds: 'The estimate appears once the floor area and the objective value are filled in.',
  ownership: 'Ownership share',
  grossYieldOn: (market: boolean) => `Gross yield · on ${market ? 'market' : 'objective'} value`,
  grossYieldSub: (rent: number, market: boolean, value: number) => `Annual income of ${f.fe(rent)} on a ${market ? 'market' : 'objective'} value of ${f.fe(value)}`,

  // ── Η κάρτα του φόρου ──
  taxRent: (y: number) => `Rental income tax ${y}`,
  taxEnfia: (y: number | null) => (y ? `ENFIA ${y}` : 'ENFIA'),
  taxHintRent: 'Enter the rent and your tax appears here.',
  taxHintEnfia: 'Enter the ENFIA from your assessment notice.',
  taxNoteRent: (annual: number, year: number) => `Indicative, for income of ${f.fe(annual)} in ${year}.`,
  /** «11 instalments of 26,66€ and one of 26,74€.» (enfiaSplitParts). */
  split: (parts: { n: number; amount: number }[]) => {
    const many = (n: number, a: number) => (n === 1 ? `one installment of ${f.fe(a)}` : `${n} installments of ${f.fe(a)}`);
    const [a, b] = parts;
    if (!a) return '';
    return b ? `${many(a.n, a.amount)} and one of ${f.fe(b.amount)}.` : `${many(a.n, a.amount)}.`;
  },
  fromAmount: 'The installments follow from the amount.',
  /** Η γραμμή κάτω από το ποσό: τίτλος και ημερομηνία από την ίδια την υποχρέωση. */
  row: (row: TaxDeadlineRow, o: { paidOff?: boolean; single?: boolean; head?: number; monthOnly?: boolean }): [string, string] | null => {
    const ob = row.ob;
    if (!ob) return null;
    const when = ob.confidence === 'statutory' && !o.monthOnly ? f.date(ob.date) : monthYearEn(ob.date);
    const title = o.head != null ? `ENFIA ${o.head}`
      : ob.kind === 'income-decl' ? 'Income tax return'
      : o.paidOff ? (o.single ? obligationTitleEn(ob as TaxObligation) : 'Last installment')
      : `${obligationTitleEn(ob as TaxObligation)} ${row.amount != null ? f.fe(row.amount) : ''}`.trim();
    return [title, when];
  },

  // ── Μηνύματα ──
  nameMissing: 'Enter a name for the property.',
  basicsProblem: {
    atak: 'The ATAK has 11 digits. Complete it or leave it blank.',
    postalCode: 'The postal code has 5 digits.',
    yearBuilt: 'Check the year built.',
    ownership: 'The ownership share is from 0 to 100%.',
    ownerAfm: 'The owner’s AFM isn’t valid. Check the 9 digits.',
  },
  powerPrefix: 'Electricity supply number: ',
  peaPrefix: 'PEA: ',
  notSaved: 'The property wasn’t saved',
  peaRemindersFailed: 'The property was saved, but the PEA expiry reminders didn’t go into the calendar',
  settingsFailed: 'The property was saved, but its contacts and notes weren’t',

  // ── «Ποιος το νοικιάζει;» ──
  tenant: {
    title: 'Who rents it?',
    intro: 'You can also fill this in later.',
    name: 'Tenant’s full name',
    category: 'Lease type',
    categories: { residential: 'Residential', commercial: 'Commercial' } as Record<'residential' | 'commercial', string>,
    start: 'Lease start',
    commonStart: 'Common start dates',
    end: 'Lease end',
    without: 'Save without a tenant',
    newTitle: 'New tenant', rent: 'Monthly rent', allFields: 'All details', save: 'Save', savingNow: 'Saving…', added: 'Tenant added',
    scan: 'Fill in from the lease', scanHint: 'Photo or PDF. It is read with AI and you check it before saving.',
    scanOk: 'Filled in from the lease. Check every field below before you save.', scanOther: 'This doesn’t look like a lease. Fill in the four details here.',
    read: {
      afm: 'Tenant’s tax number', deposit: 'Deposit', dueDay: 'Rent due day',
      badAfm: 'The tax number wasn’t read clearly. Type it in from the lease.',
      afmWrong: 'The tax number isn’t valid. Correct it or leave it empty.',
      nextStep: s => `From ${f.date(s.from)} the rent becomes ${f.fe(s.rent)}. It changes by itself.`,
      laterSteps: l => `Then ${l.map(s => `${f.fe(s.rent)} from ${f.date(s.from)}`).join(', ')}. Saved in the tenant’s notes.`,
      others: l => `${l.length === 1 ? 'Second tenant' : 'Other tenants'}: ${l.map(p => p.name).join(', ')}. Saved in the notes.`,
      otherProperty: atak => `The lease has ATAK ${atak}, which differs from this property’s. Is it for another property?`,
      expired: end => `This lease ended on ${f.date(end)}. If it continues, enter the new end date.`,
      note: n => `Not saved, but the lease says: ${n}`,
      page: 'Add another page',
    } satisfies LeaseReadWords as LeaseReadWords,
    stepsFailed: 'The tenant was saved, but the rent changes weren’t. Check the amounts on the tenant’s page.',
    paidNoHint: 'After saving, you mark which ones have been paid.',
    scanWords: { busy: 'Reading…', big: (mb: number) => `The file is too large (limit ${mb} MB).`, unread: 'The document wasn’t read clearly. Try a sharper photo or a PDF.' },
    needsRent: 'Enter the monthly rent.', needsStart: 'Choose the lease start.', failed: 'The tenant wasn’t saved. Try again.',
    minYears: (years: number) => `Ends after ${years} years, the minimum for a home.`,
    paidQ: 'Has all rent up to today been paid?', paidYes: 'Yes, all', paidNo: 'Not all',
    needsPaid: 'Tell us whether rent up to today has been paid.',
    notMarked: 'The tenant was saved, but past payments weren’t marked as paid.',
    next: 'Next rent',
    problem: {
      full_name: 'Enter the tenant’s full name.',
      lease_category: 'Choose the lease type (residential or commercial).',
      rent_iban: 'Check the IBAN.',
      afm: 'The tenant’s AFM isn’t valid. Check the 9 digits.',
      lease_end: 'The end date can’t be before the start date.',
    } as Record<'full_name' | 'lease_category' | 'rent_iban' | 'afm' | 'lease_end', string>,
    endBeforeStart: 'The end date can’t be before the start date.',
    needsDpa: 'The tenant’s details need the data processing agreement to be accepted.',
    notSaved: 'The property was saved, but the tenant wasn’t',
    noInstalments: (err: string) => `The tenant was saved, but the rent installments weren’t created. ${err}`,
  },
};

export type WizardEn = typeof WIZARD_EN;

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΜΗΤΡΩΟ ΙΣΧΥΟΣ ΣΤΑ ΑΓΓΛΙΚΑ: ΟΝΟΜΑΤΑ ΚΑΝΟΝΩΝ, ΠΕΡΙΟΧΩΝ ΚΑΙ ΠΗΓΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Διευθύνσεις και ημερομηνίες μένουν στο lib/legal/validity.ts· εδώ μόνο λέξεις,
// ανά `id`. Κανόνας χωρίς αγγλικό όνομα σταματά το χτίσιμο (`ruleLabelEn`) και το
// lib/i18n/en/rules.test.ts το λέει νωρίτερα. Κανένας συντελεστής γραμμένος εδώ.
// Το διαβάζουν η μεθοδολογία (/en/methodology) και οι κόμβοι θέματος (/en/topics).
// ═══════════════════════════════════════════════════════════════════════════
import { sourceRef } from '@/lib/facts/taxLimits';

export const RULE_LABEL_EN: Readonly<Record<string, string>> = {
  'rental-brackets': 'Income tax brackets for rent from property',
  'income-tax-instalments': 'Number of installments for personal income tax',
  'deposit-interest-withholding': 'Tax withheld on deposit interest',
  'business-brackets': 'Income tax brackets for business activity',
  'first-three-years': 'First three years of a sole business: half rate and minimum income',
  'self-employed-min-income': 'Minimum deemed net income for the self-employed',
  'advance-tax': 'Rates of advance tax payment',
  'depreciation-rates': 'Depreciation rates for buildings and equipment',
  'enfia-coefficients': 'ENFIA coefficients: zone, floor and age',
  'enfia-thresholds': 'Threshold for the ENFIA surcharge and the tax-free amount of property',
  'enfia-relief-criteria': 'Income and floor area limits for ENFIA reductions',
  'enfia-instalments': 'Number and due dates of ENFIA installments',
  'climate-levy': 'Climate crisis resilience fee (TAKK)',
  'municipal-accommodation-tax': 'Municipal visitor fee on short-term stays',
  'str-registry': 'Duties under the Short-Term Rental Property Registry',
  'str-freeze': 'Freeze on new short-term rental registrations in central Athens and part of Thessaloniki',
  'lease-declaration': 'Lease declaration to AADE',
  'rent-adjustment-cap': 'Cap on commercial rent increases',
  'cpi-index': 'Consumer price index (CPI) for rent increases',
  'loan-programs': 'State housing and subsidy programs',
  'transfer-tax': 'Property transfer tax and the first-home exemption',
  'presumptive-deduction': 'Standard deduction and the condition that rent is paid through a bank',
  'vacant-rental-exemption': 'Three-year income tax exemption for vacant homes let long-term: signing window',
  'renovation-39b': 'Tax credit for upgrading buildings (Article 39B of the Income Tax Code): spending window',
  'loan-program-income-limits': 'Income and property limits of the housing loan programs',
  'spiti-mou-3': 'Spiti mou III: the terms of the joint ministerial decision',
  'new-build-vat-suspension': 'VAT suspension on new builds, with transfer tax in its place',
  'capital-gains-suspension': 'Suspension of capital gains tax on property sales',
  'vat-rates': 'VAT rates on energy and services',
  'enforcement-kpold-5221': 'Deadlines in enforcement against property (Code of Civil Procedure, Law 5221/2025 and later laws)',
  'enforcement-sources': 'Extracts and sources of the enforcement rules',
  'debt-120-doseis': 'Paying debts to AADE and e-EFKA in installments',
  'servicer-5354': 'Duties of loan servicers (Law 5354/2026)',
  'bilateral-63a': 'Special bilateral settlement procedure with the servicer',
  'rent-rebate': 'Rent rebate: amount, cap and conditions',
  'local-development-levy': 'Local Development Charge: rate, who owes it and start date',
  'zone-prices': 'Zone prices for the whole country, with their boundaries',
  'guide-lease-pol1162': 'Lease declaration: start, change and end of a lease',
  'property-register-e9': 'Form E9 and objective value: deadlines in the Property Tax Code',
  'info-declaration-fine': 'Fine for a late lease declaration or form E9',
  'inheritance-gift-tax': 'Tax on inheritance, gifts and parental gifts',
  'inheritance-renunciation': 'Accepting or renouncing an inheritance and liability for its debts',
  'civil-lease': 'Leases in the Civil Code: handover, return, receipt and time limits',
  'building-charges': 'Shared building charges: building rules, common costs and heating',
  'lease-return-order': 'Eviction order: unpaid rent and the end of a lease',
  'bed-letting-fine': 'Letting single beds: fines',
  'e9-corrections-2014-2026': 'Correcting form E9 for 2014 to 2026 without tax, interest or penalties',
};

/** Το αγγλικό όνομα ενός κανόνα. Κανόνας χωρίς όνομα σπάει το χτίσιμο. */
export function ruleLabelEn(id: string): string {
  const label = RULE_LABEL_EN[id];
  if (!label) throw new Error(`Rule without an English name: ${id} (lib/i18n/en/rules.ts)`);
  return label;
}

const ISSUE: Readonly<Record<string, string>> = { '1': 'A', '2': 'B', '4': 'D' };

/** Το όνομα της πηγής: «Government Gazette A 198/2025», «AADE», αλλιώς ο ιστότοπος (όπως το `ruleSource`). */
export function ruleSourceEn(url: string | undefined): string {
  const r = sourceRef(url);
  if (r.kind === 'fek') return `Government Gazette\u00a0${ISSUE[r.issue] ? `${ISSUE[r.issue]}\u00a0` : ''}${r.no}/${r.year}`;
  if (r.kind === 'aade') return 'AADE';
  try {
    const host = new URL(url ?? '').hostname.replace(/^www\./, '');
    return host === 'et.gr' ? 'National Printing House' : host;
  } catch {
    return 'AADE or the Government Gazette';
  }
}

/** «6 rules with their source»: η γραμμή μιας ομάδας του μητρώου (`rulesMeta`). */
export const rulesMetaEn = (rows: readonly unknown[]): string => (rows.length === 1 ? '1 rule with its source' : `${rows.length} rules with their source`);

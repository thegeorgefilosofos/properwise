// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΚΕΛΥΦΟΣ ΤΩΝ ΥΠΟΛΟΓΙΣΤΩΝ ΣΤΑ ΑΓΓΛΙΚΑ: ΕΙΣΑΓΩΓΗ, ΠΗΓΕΣ, ΠΡΟΣΚΛΗΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Τα ίδια μέρη με το app/PublicChrome.tsx (ToolLede, ToolSources, ToolCta).
// Οι πηγές λένε τους ίδιους νόμους με τα ίδια νούμερα· οι νόμοι λέγονται με
// τον αριθμό τους («Law 5246/2025»), χωρίς επινοημένο αγγλικό όνομα.
// ═══════════════════════════════════════════════════════════════════════════
import { FIRST_YEAR_NEW_BRACKETS, FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { ELECTRICITY_VAT_PCT } from '@/lib/energy/tariff';
import { COMMERCIAL_RENT_CAP_2026 } from '@/lib/documents/rentAdjustment';
import { COMMERCIAL_RENT_CAP_2027 } from '@/lib/documents/rentCap';
import { COMMERCIAL_STAMP_DUTY } from '@/lib/billing/commercialLease';
import { TRANSFER_TAX_MAIN_RATE, MUNICIPAL_SURCHARGE_RATE, NEW_BUILD_VAT_RATE } from '@/lib/accounting/transfer';
import { fmtFor } from '@/lib/core/format';
import { regulated } from '@/lib/legal/validity';

const f = fmtFor('en');
const pct = (n: number) => f.fpRate(n);
const firstOf = (y: number, m: number) => f.date(`${y}-${String(m).padStart(2, '0')}-01`);

export const TOOL_SHELL_EN = {
  eyebrow: 'Calculator',
  lede: 'The calculation runs on the device, with no sign-\u2060up required.',
  same: 'The same calculations as the PROPERWISE app. Indicative, not an official document.',
  law: (year: number) => `It applies Greek tax law for ${year}.`,
  sourcesLabel: 'Legal basis and sources',
  badge: 'Legal basis', badgeSources: 'Sources',
  checked: (d: string) => `Limits checked ${d}`,
  updated: (d: string) => `Last updated ${d}`,
  faqTitle: 'What people ask before they calculate',
  faqOver: 'FAQ',
  privacy: {
    q: 'Does the calculator store the amounts I enter?',
    a: 'No. The calculation runs on the device and no amount is kept in an account or database. Amounts go into the page address only so the page can be shared; it requires neither an email nor an account.',
  },
  guidesOver: 'Guides', guideOne: 'Read more on this topic',
  guidesMany: (n: string) => `${n[0].toUpperCase()}${n.slice(1)} guides on this topic`,
  allGuides: (n: number) => `All guides in English (${n})`,
  byline: 'Text and examples: the PROPERWISE team.',
};

/** Οι πηγές κάθε υπολογιστή (TOOL_SOURCES του PublicChrome), στα αγγλικά. */
export const TOOL_SOURCES_EN = {
  // Ο ίδιος νόμος και η ίδια υπουργική απόφαση με το RENO_39B_LAW / RENO_39B_KYA (lib/accounting/renovation39b.ts).
  reno: 'Article 39B of the Income Tax Code (Law 4172/2013), as replaced by Law 5073/2023 · Joint Ministerial Decision A.1197/2024 (Government Gazette B 7123/27.12.2024), as amended by A.1153/2025 (Government Gazette B 5933/05.11.2025)',
  e2: 'Form E2 and the E1 codes it feeds, as applied by the app’s E2 engine',
  enfia: 'ENFIA: Articles 6, 11 and 13 of the Property Tax Code (Law 5219/2025, Government Gazette A 130/18.07.2025) · AADE objective values',
  rent: `Rental income brackets: Article 40 of the Income Tax Code (Law 4172/2013), new brackets from ${firstOf(FIRST_YEAR_NEW_BRACKETS, 1)} under Law 5246/2025 · `
    + `standard deduction ${pct(PRESUMPTIVE_DEDUCTION_RATE * 100)}: Article 39(3) of the Income Tax Code · collection through a bank: Article 210 of Law 5222/2025 (penalty from ${firstOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)})`,
  short: 'Climate crisis resilience fee: Article 44 of Law 5177/2025 · tax on rental income: Articles 39–40 of the Income Tax Code, brackets of Law 5246/2025 · short-term rental registry (AMA): AADE',
  yield: `Rental income brackets ${FIRST_YEAR_NEW_BRACKETS}: Law 5246/2025 · standard deduction ${pct(PRESUMPTIVE_DEDUCTION_RATE * 100)}: Article 39(3) of the Income Tax Code · ENFIA: Article 11 of Law 5219/2025`,
  loan: 'Debt-service-to-income limit: Bank of Greece, Executive Committee Act 227/1/08.03.2024, Government Gazette B 1716/15.03.2024 (in force from 1 Jan 2025) · '
    + 'average rate on new mortgages and Euribor: European Central Bank, with Bank of Greece data',
  buy: `Transfer tax ${pct(TRANSFER_TAX_MAIN_RATE * 100)} and municipal surcharge ${pct(MUNICIPAL_SURCHARGE_RATE * 100)}, first-home exemption: `
    + `Law 5219/2025, Articles 24 to 27 and 40 to 44 · VAT on new builds ${pct(NEW_BUILD_VAT_RATE * 100)}: VAT Code (Government Gazette A 162/2024), Articles 24 and 26, `
    + `suspended until ${f.date(regulated('new-build-vat-suspension').validTo)} (Article 70, as amended by Article 17 of Law 5355/2026, Government Gazette A 188/13.11.2026) · land registry fees: Government Gazette B 64/13.01.2026 · notary’s fee: Government Gazette B 13/2012 and 2170/2015`,
  power: 'Prices: providers’ tariffs, cross-checked with the comparison tool of the energy regulator RAAEY (energycost.gr) · '
    + `ETMEAR levy: Law 4001/2011 · VAT ${pct(ELECTRICITY_VAT_PCT)} on electricity: VAT Code (Law 5144/2024), Annex III(35)`,
  adjust: `Cap of ${pct(COMMERCIAL_RENT_CAP_2026.pct)} on rent increases in existing commercial leases (Presidential Decree 34/1995), `
    + `${f.date(COMMERCIAL_RENT_CAP_2026.from)} to ${f.date(COMMERCIAL_RENT_CAP_2026.to)}: Article 59 of Law 5255/2025 · Article 96 of Law 5007/2022 · `
    + `the same cap ${f.date(COMMERCIAL_RENT_CAP_2027.from)} to ${f.date(COMMERCIAL_RENT_CAP_2027.to)}: Article 140(1) of Law 5371/2026 (Government Gazette A 221/23.12.2026) · `
    + 'CPI: ELSTAT announcement on rent adjustment (12-month change and 75% of it) · '
    + `Digital Transaction Duty ${pct(COMMERCIAL_STAMP_DUTY * 100)}: Article 6 of Law 5177/2025`,
};

// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΕΞΟΔΑ ΑΓΟΡΑΣ ΣΤΑ ΑΓΓΛΙΚΑ (/en/property-purchase-costs)
// ─────────────────────────────────────────────────────────────────────────
// Ο ίδιος υπολογισμός (lib/tools/exodaAgoras.ts) και οι ίδιες πηγές με το
// app/exoda-agoras-akinitou/lines.tsx· εδώ μόνο λέξεις και αγγλική γραφή αριθμών.
// ═══════════════════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';
import { fmtFor } from '@/lib/core/format';
import {
  TRANSFER_TAX_MAIN_RATE, MUNICIPAL_SURCHARGE_RATE, NEW_BUILD_VAT_RATE, SERVICES_VAT_RATE, NON_EU_BUYER_TRANSFER_TAX,
  CADASTRE_RATE, CADASTRE_BOOK_RATE, CADASTRE_FIXED, NOTARY_FEE_BANDS, NOTARY_FEE_FIXED,
} from '@/lib/accounting/transfer';
import type { PurchaseLine, PurchaseResult, SourceKey } from '@/lib/tools/exodaAgoras';
import type { LedgerRow } from '@/app/ToolParts';
import { SOURCES } from '@/app/exoda-agoras-akinitou/lines';

const f = fmtFor('en');
const SRC = { color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2 } as const;
export const MAIN_PCT_EN = f.fpRate(TRANSFER_TAX_MAIN_RATE * 100);
export const MUNICIPAL_PCT_EN = f.fpRate(MUNICIPAL_SURCHARGE_RATE * 100);
export const VAT_PCT_EN = f.fpRate(NEW_BUILD_VAT_RATE * 100);
export const SERVICES_VAT_PCT_EN = f.fpRate(SERVICES_VAT_RATE * 100);
export const NON_EU_PCT_EN = f.fpRate(NON_EU_BUYER_TRANSFER_TAX.mainRate * 100);
export const NON_EU_FROM_EN = f.date(NON_EU_BUYER_TRANSFER_TAX.from);

// Οι ίδιες πηγές (SOURCES του lines.tsx), με τα ίδια άρθρα, στα αγγλικά.
const SOURCE_EN: Record<Exclude<SourceKey, 'user'>, string> = {
  transferTax: 'Law 5219/2025, Articles 25 and 27',
  nonEuTransferTax: 'Law\u00a05355/2026, Article\u00a016 (Government Gazette A\u00a0188/2026)',
  newBuildVat: 'VAT Code, Articles 24 and 26',
  servicesVat: 'VAT Code, Article 26',
  cadastre: 'Joint Ministerial Decision 2/2026, Article 3 (Government Gazette B\u00a064/13.01.2026)',
  notaryScale: 'Joint Ministerial Decision 111376/2011 (Government Gazette B\u00a013/2012), as amended by 72386/2015 (B\u00a02170/2015)',
};

const permille = (n: number) => `${f.fn(n * 1000)}‰`;
export const CADASTRE_PM_EN = permille(CADASTRE_RATE);
export const CADASTRE_BOOK_PM_EN = permille(CADASTRE_RATE + CADASTRE_BOOK_RATE);
const NOTARY_TOP_PCT_EN = f.fpRate(NOTARY_FEE_BANDS[0].rate * 100);

const LABEL: Record<PurchaseLine['key'], string> = {
  transferTax: 'Transfer tax',
  vat: `VAT on new build ${VAT_PCT_EN}`,
  cadastre: 'Land registry fees',
  agent: 'Agent’s fee',
  notary: 'Notary',
  lawyer: 'Lawyer',
  other: 'Other costs',
};

const MISSING_NAME: Record<PurchaseResult['missing'][number], string> = {
  agent: 'the agent’s fee', lawyer: 'the lawyer’s fee',
};

const listEn = (items: readonly string[]) =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

export function missingSentenceEn(r: PurchaseResult): string | null {
  if (!r.missing.length) return null;
  const names = listEn(r.missing.map(m => MISSING_NAME[m]));
  return `Not included: ${names}. Quote amounts join the total once entered.`;
}

function Source({ k }: { k: SourceKey }) {
  if (k === 'user') return <>As you entered it.</>;
  return <>Source: <a href={SOURCES[k].href} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={SRC}>{SOURCE_EN[k]}</a> (Greek).</>;
}

function basis(l: PurchaseLine, r: PurchaseResult, agentPct: number): ReactNode {
  switch (l.key) {
    case 'transferTax':
      if (r.nonEuRate) return <>
        {NON_EU_PCT_EN} on {f.fe(r.taxBase)}, the higher of price and objective value, plus {MUNICIPAL_PCT_EN} of the
        tax for municipalities: a buyer tax-resident outside the EU/EEA, final contract from {NON_EU_FROM_EN}.
        The municipal tax applies to every transfer tax under Article 27 (paragraph 5).{' '}
      </>;
      return <>
        {MAIN_PCT_EN} on {f.fe(r.taxBase)}, the higher of price and objective value
        {r.exemption > 0 ? <>, after the first-home exemption of up to {f.feWhole(r.exemption)} (Article 41)</> : null},
        {' '}plus {MUNICIPAL_PCT_EN} of the tax for municipalities.{' '}
      </>;
    case 'vat':
      return <>{VAT_PCT_EN} on the price of {f.fe(r.price)}, instead of transfer tax.{' '}</>;
    case 'cadastre':
      if (l.source === 'user') return null;
      return <>{r.cadastreOperates ? CADASTRE_BOOK_PM_EN : CADASTRE_PM_EN} on {f.fe(r.taxBase)} plus {f.fe(CADASTRE_FIXED)} in fixed fees, in an area {r.cadastreOperates ? 'where the Hellenic Cadastre operates' : 'still served by a mortgage registry'}.{' '}</>;
    case 'agent':
      return <>{f.fpRate(agentPct)} of the price, {f.fe(l.net ?? 0)}, plus VAT {SERVICES_VAT_PCT_EN}. You agree the rate yourself.{' '}</>;
    case 'notary':
      if (l.source === 'notaryScale') return <>
        {f.fe(l.net ?? 0)} before VAT: a fixed {f.fe(NOTARY_FEE_FIXED)} and a rate that falls as the value rises, {NOTARY_TOP_PCT_EN} on the
        first {f.feWhole(NOTARY_FEE_BANDS[0].upTo)}. Plus VAT {SERVICES_VAT_PCT_EN}. Extra pages and copies are charged separately: ask for a quote.{' '}
      </>;
      return <>{f.fe(l.net ?? 0)} before VAT, as quoted, plus VAT {SERVICES_VAT_PCT_EN}.{' '}</>;
    case 'lawyer':
      return <>{f.fe(l.net ?? 0)} before VAT, as quoted, plus VAT {SERVICES_VAT_PCT_EN}.{' '}</>;
    case 'other':
      return null;
  }
}

export function ledgerRowsEn(r: PurchaseResult, agentPct: number): LedgerRow[] {
  return [
    ...r.lines.map(l => ({
      k: LABEL[l.key], v: f.fe(l.amount),
      sub: <>{basis(l, r, agentPct)}<Source k={l.source}/></>,
    })),
    { k: 'Total buying costs', v: f.fe(r.total), kind: 'total' as const },
  ];
}

export const BUY_EN = {
  yes: 'Yes', no: 'No',
  property: 'The property', price: 'Price', priceHint: 'The amount on the contract.',
  objective: 'Objective value',
  objectiveHint: 'If it is higher than the price, tax is calculated on it. Leave blank: same as the price.',
  newBuild: 'New build from a developer?',
  suspended: 'Is the developer under VAT suspension?',
  suspendedHint: (until: string) => `The suspension is granted at the developer’s request and applies until ${until}: in that case you pay transfer tax. Without suspension you pay VAT of ${VAT_PCT_EN} on the price. Ask the developer whether the building is under the VAT suspension and have it written in the contract.`,
  firstHome: 'First home', exemption: 'First-home exemption?',
  exemptionHint: 'There are conditions, including not already owning a home that meets the buyer’s needs and keeping the property for five years.',
  married: 'Married or in a civil partnership?', children: 'Children',
  buyer: 'The buyer',
  residence: 'Buyer’s tax residence', residenceEu: 'Greece, EU or EEA', residenceNonEu: 'Outside the EU/EEA',
  residenceHint: `Where the buyer is tax-resident on the day of the final contract, not their citizenship. From ${NON_EU_FROM_EN}, a home bought by a tax resident outside the EU/EEA pays transfer tax of ${NON_EU_PCT_EN} instead of ${MAIN_PCT_EN}.`,
  contract: 'Final contract signed', contractBefore: `Before ${NON_EU_FROM_EN}`, contractFrom: `On or after ${NON_EU_FROM_EN}`,
  contractHint: `The ${NON_EU_PCT_EN} applies to final contracts signed on or after ${NON_EU_FROM_EN}. Before that, the usual rate applies to every buyer.`,
  art42: 'Lives in Greece or will settle there permanently?',
  art42Hint: 'For a buyer tax-resident outside the EU/EEA only: a Greek citizen, a person of Greek origin from Albania, Turkey or the former Soviet Union, an EU/EEA citizen, a recognised refugee or a long-term resident who lives or will settle permanently in Greece is outside the higher rate (Article 42 of the Property Tax Code). Your notary confirms it.',
  fees: 'Fees and charges',
  operates: 'Does the Cadastre operate in the area?', operatesHint: `If it does, the fee is ${CADASTRE_BOOK_PM_EN} of the value; if a mortgage registry still operates, ${CADASTRE_PM_EN}.`,
  cadastre: 'Land registry',
  cadastreHint: ['Leave blank to use the official fees. If you have an exact amount from the ', 'Hellenic Cadastre', ' or the notary, enter it here.'] as const,
  agent: 'Agent’s fee', agentHint: `Percentage of the price before VAT; VAT of ${SERVICES_VAT_PCT_EN} is added. Zero without an agent.`,
  notary: 'Notary', notaryHint: 'Leave blank to use the official fee scale. If you have a quote, enter it before VAT.',
  lawyer: 'Lawyer', lawyerHint: 'Before VAT. Zero if you do not hire a lawyer.',
  other: 'Other costs', otherHint: 'Certificates, engineer, valuation, as you pay them.',
  finance: 'Financing', loan: 'Loan', loanHint: 'Zero if you are buying with cash.',
  paper: 'Property buying costs',
  pBase: 'Tax base', pKind: 'Type', pResidence: 'Buyer', pEu: 'Tax resident in Greece, the EU or the EEA', pNonEu: 'Tax resident outside the EU/EEA', used: 'Resale', newSuspended: 'New build, VAT suspended', newVat: 'New build, with VAT',
  costs: 'Buying costs', needPrice: 'Enter the price to see the costs.',
  share: 'Of the price', cash: 'Cash on top of the loan',
  say: (t: string, c: string) => `Buying costs ${t}. Cash on top of the loan ${c}.`,
  downPayment: 'Down payment', cashNeeded: 'Cash you need',
  cashNote: 'The calculation assumes the loan covers only the price and that the costs are paid from own funds. It does not include loan costs (application, valuation, lien registration).',
  cashMortgage: (loan: string) => [`The monthly payment on ${loan} is shown by the `, 'mortgage calculator', '.'] as const,
  notLead: 'What it includes and what it doesn’t.',
  not: 'Transfer tax, VAT on new builds, land registry fees and the notary’s scale come from the law, with the source under each line. The agent’s and lawyer’s fees go in as you enter them. Exemption limits for disability and the purchase of land are not included.',
};

export const BUY_PAGE_EN = {
  title: 'Property buying costs in Greece: transfer tax, VAT and fees',
  h1: 'Buying property in Greece: what it costs on top of the price',
  description: 'Transfer tax, VAT on new builds, notary, agent and land registry fees, and how much cash you need on top of the loan. With the source of every amount.',
  lede: 'Transfer tax or VAT, fees and how much cash you need besides the loan, with the legal source under every line.',
  ctaTitle: 'Want the costs, the loan and the property kept together?',
  ctaBody: 'PROPERWISE keeps the purchase costs with the property and the loan, so the yield starts from the actual purchase cost.',
};

export function buyFaqEn(x: { vatUntil: string; nonEu: { price: string; tax: string; eu: string }; cadastre: { price: string; book: string; old: string }; notary: { net: string; gross: string } }) {
  return [
    {
      q: 'What is the transfer tax for a buyer resident outside the EU/EEA?',
      a: `For final contracts signed on or after ${NON_EU_FROM_EN}, a buyer of a home who is tax-resident in a country outside the EU/EEA pays ${NON_EU_PCT_EN} instead of ${MAIN_PCT_EN} (Article 27(1A) of the Property Tax Code, added by Article 16 of Law 5355/2026). Buyers covered by Article 42, such as a Greek citizen who lives or will settle permanently in Greece, are outside it. Tax residence counts, not citizenship. On a price of ${x.nonEu.price} the tax is ${x.nonEu.tax} instead of ${x.nonEu.eu}, including ${MUNICIPAL_PCT_EN} of the tax for municipalities.`,
    },
    {
      q: 'What is the transfer tax on a property in Greece?',
      a: `${MAIN_PCT_EN} on the higher of the price and the objective value, plus ${MUNICIPAL_PCT_EN} of that tax for municipalities (Law 5219/2025). A first-home exemption applies under conditions.`,
    },
    {
      q: 'Do new builds pay VAT?',
      a: `New builds sold by a developer are subject to VAT of ${VAT_PCT_EN}. At the developer’s request, VAT is suspended until ${x.vatUntil} and you pay transfer tax instead (Article 70, as amended by Article 17 of Law 5355/2026). Ask the developer whether the building is under the suspension and have it written in the contract.`,
    },
    {
      q: 'What is the objective value?',
      a: 'The value the Greek state sets for each property from the zone price, size and features. Transfer tax is calculated on it when it is higher than the agreed price.',
    },
    {
      q: 'How much are the land registry fees?',
      a: `For a purchase: ${CADASTRE_BOOK_PM_EN} of the value where the Hellenic Cadastre operates, ${CADASTRE_PM_EN} where a mortgage registry still operates, plus ${f.fe(CADASTRE_FIXED)} in fixed fees. On a home worth ${x.cadastre.price} that is ${x.cadastre.book} or ${x.cadastre.old} (Joint Ministerial Decision 2/2026, Government Gazette B 64/2026, Article 3).`,
    },
    {
      q: 'How much does the notary cost?',
      a: `The law sets a scale: a fixed ${f.fe(NOTARY_FEE_FIXED)} and a rate that falls as the value rises, ${NOTARY_TOP_PCT_EN} on the first ${f.feWhole(NOTARY_FEE_BANDS[0].upTo)}. On a home worth ${x.cadastre.price} that is ${x.notary.net} before VAT and ${x.notary.gross} with VAT ${SERVICES_VAT_PCT_EN}. Extra pages and copies are charged separately, so ask for a quote. The agent’s and lawyer’s fees are agreed freely.`,
    },
    {
      q: 'When do you pay the transfer tax?',
      a: 'In full before you sign, together with the tax return, not in instalments (Articles 28 and 29 of Law 5219/2025). A notarial preliminary contract keeps the tax rate of the day it was signed if the final contract follows within two years (Article 26); for buyers outside the EU/EEA see the guide on the 15% rate.',
    },
  ];
}

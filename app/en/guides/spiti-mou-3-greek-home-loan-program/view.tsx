import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { bindRefs } from '@/lib/core/hyphenate';
import {
  SPITI_MOU, SPITI_MOU_1, SPITI_MOU_3, SPITI_MOU_FUNDING, SPITI_MOU_INCOME_BEFORE_2025_11,
  SPITI_MOU_LEGAL, SPITI_MOU_2_OUTCOME, SPITI_MOU_3_INTEREST, spitiMouStatus,
} from '@/lib/loans/recommend';
import { SPITI_MOU_3_KYA, SPITI_MOU_3_CERTIFICATE, SPITI_MOU_3_TERMS, SPITI_MOU_3_OPENING, SPITI_MOU_3_CALL, spitiMou3MaxSqm } from '@/lib/loans/spitiMou3';
import { DSTI_LIMIT, BOG_LIMITS_URL } from '@/lib/loans/dstiLimit';
import { longDateEn } from '@/lib/i18n/en/dates';
import { kyaWithGazetteEn, lawsIn, firstArticleEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { SPITI3_EN_PATH, SPITI3_EN_LABEL } from '../../../spiti-mou-3/path';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Σπίτι μου ΙΙΙ: τι ίσχυε και τι αλλάζει» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Κάθε αριθμός από το lib/loans/recommend.ts, το lib/loans/spitiMou3.ts (οι
// όροι της ΚΥΑ 214590 ΕΞ 2026, με το άρθρο τους) και το DSTI_LIMIT, όπως ο
// ελληνικός (./content.ts του φακέλου του). Οι ελληνικές προτάσεις εκεί
// (spitiMou3Line, spitiMouClosedSentence, spitiMou3TermLines) ξαναγράφονται εδώ
// στα αγγλικά από τις ΙΔΙΕΣ σταθερές και την ίδια κρίση κατάστασης
// (`spitiMouStatus`). Η ΠΕΕ 227/1/08.03.2024 της Τράπεζας της Ελλάδος και η
// έναρξή της (01/01/2025) είναι γραμμένες με το χέρι και στον ελληνικό οδηγό.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/spiti-mou-3-greek-home-loan-program';
const EL = '/odigos/spiti-mou-3-ti-allazei';
const CALC = '/en/mortgage-calculator';
const f = fmtFor('en');
const share = (x: number) => f.fpRate(x * 100);
/** «31/05/2026» (η γραφή του προγράμματος) ή ISO → «31 May 2026». */
const date = (raw: string) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
  return longDateEn(m ? `${m[3]}-${m[2]}-${m[1]}` : raw);
};

const P1 = SPITI_MOU_1, P2 = SPITI_MOU, P3 = SPITI_MOU_3, K = SPITI_MOU_3_TERMS, KYA = SPITI_MOU_3_KYA, F2 = SPITI_MOU_FUNDING;
const N1 = 'Spiti mou I', N2 = 'Spiti mou II', N3 = 'Spiti mou III';
const NAMES = [N1, N2, N3] as const;
const HDB = 'Hellenic Development Bank';
const DYPA = 'DYPA';
// Η νομική βάση του Ι: άρθρο, νόμος και η ΚΥΑ με το ΦΕΚ της, από τη μία σταθερά.
const P1_BASIS = (() => {
  const kyaAt = P1.legalBasis.indexOf('\u039a\u03a5\u0391');
  const law = lawsIn(P1.legalBasis.slice(0, kyaAt < 0 ? undefined : kyaAt))[0] ?? '';
  return `${firstArticleEn(P1.legalBasis)} of ${law}${kyaAt >= 0 ? ` and ${kyaWithGazetteEn(P1.legalBasis.slice(kyaAt))}` : ''}`;
})();
const P2_KYA = kyaWithGazetteEn(SPITI_MOU_LEGAL.kya);
const P2_AMEND = kyaWithGazetteEn(SPITI_MOU_LEGAL.incomeAmendment);

/** Η ΚΥΑ στα αγγλικά: «Joint Ministerial Decision 214590 ΕΞ 2026 (Government Gazette B 7749/21.12.2026)». */
const KYA_EN = `Joint Ministerial Decision ${KYA.number} (Government Gazette B ${KYA.fek.replace(/^\S+\s*/, '')})`;
/** Η ΚΥΑ της βεβαίωσης επιλεξιμότητας, στην ίδια γραφή. */
const CERT = SPITI_MOU_3_CERTIFICATE;
const CERT_EN = `Joint Ministerial Decision ${CERT.number} (Government Gazette B ${CERT.fek.replace(/^\S+\s*/, '')})`;
/** Η `spitiMou3Line`, στα αγγλικά. */
const LINE_3 = `The terms were set by ${KYA_EN}. The start of applications is announced by the ${HDB} and the banks; as of ${date(SPITI_MOU_3_OPENING.readOn)} it had not been announced. Approvals run until ${date(K.applicationDeadline.value)}.`;
function closedSentence(today: string): string {
  const s = spitiMouStatus(today);
  if (s.acceptsApplications) return '';
  return s.state === 'applications-closed'
    ? `For ${N2}, the application deadline passed on ${date(P2.applicationDeadline)}. Those already approved can sign until ${date(P2.contractDeadline)}.`
    : `For ${N2}, the application deadline passed on ${date(P2.applicationDeadline)}. Those approved could sign until ${date(P2.contractDeadline)}.`;
}
/** Οι όροι της ΚΥΑ, όπως το `spitiMou3TermLines`, στα αγγλικά και με το άρθρο. */
// Οι λέξεις και τα γράμματα της παραπομπής με κωδικούς: ο φύλακας του αγγλικού
// κειμένου δεν δέχεται ελληνικούς χαρακτήρες στην πηγή. «περ. στ΄» → «point (f)».
const GR_POINT: Record<string, string> = { '\u03b1': 'a', '\u03b2': 'b', '\u03b3': 'c', '\u03b4': 'd', '\u03b5': 'e', '\u03c3\u03c4': 'f', '\u03b6': 'g' };
const art = (ref: string) => ref
  .replace(/\u03ac\u03c1\u03b8\u03c1\u03bf/g, 'Article').replace(/\u03c0\u03b1\u03c1\./g, 'para.')
  .replace(/\u03c0\u03b5\u03c1\.\s*(\S+?)\u0384?\u2032?\u02b9?\u0374?(?=$|[\s,])/g, (_, l: string) => `point (${GR_POINT[l.replace(/[\u0384\u2032\u02b9\u0374\u00b4]/g, '')] ?? l})`)
  .replace(/[\u0384\u2032\u02b9\u0374\u00b4]/g, '');
const LEVY_REF = 'Article 4 para. 1.3', SECURITY_REF = 'Article 4 para. 1.8, Article 7 para. 4', AFTER_REF = 'Article 4 para. 5, 6', ORDER_REF = 'Article 6 para. 9, 10';
const ORDER = `Strictly by the day and time the application reaches the ${HDB}, until the program’s ${f.fn(K.budgetEur.value / 1e9)} billion euros run out. After that, applications join a waiting list and move forward if money is freed up.`;
const TERMS: { label: string; text: string; ref: string }[] = [
  { label: 'Age', ref: K.ageMin.ref, text: `${K.ageMin.value} to ${K.ageMax.value}, reached by 31 December of the application year. For a couple, one of the two is enough.` },
  { label: 'Income, single', ref: K.incomeSingle.ref, text: `${f.feWhole(K.incomeMin.value)} to ${f.feWhole(K.incomeSingle.value)}.` },
  { label: 'Income, couple', ref: K.incomeMarriedBase.ref, text: `${f.feWhole(K.incomeMin.value)} to ${f.feWhole(K.incomeMarriedBase.value)}, plus ${f.feWhole(K.incomeMarriedPerChild.value)} per child.` },
  { label: 'Income, single parent', ref: K.incomeSingleParentBase.ref, text: `${f.feWhole(K.incomeMin.value)} to ${f.feWhole(K.incomeSingleParentBase.value)}, plus ${f.feWhole(K.incomeSingleParentPerChild.value)} per child after the first.` },
  { label: 'Which income counts', ref: K.incomeMin.ref, text: 'Taxable income of the last tax year. If it is above the limit, the average of the last three tax years counts instead.' },
  { label: 'No suitable home', ref: K.suitableHomeBaseSqm.ref, text: `Homes already owned count as suitable above ${K.suitableHomeBaseSqm.value} m² of main space, plus ${K.suitableHomeSpouseSqm.value} for a spouse, ${K.suitableHomeFirstChildrenSqm.value} for each of the first two children and ${K.suitableHomeNextChildSqm.value} from the third. If you have a disability of ${f.fpRate(K.disabilityPct.value)} or more, the starting point is ${K.suitableHomeDisabilityBaseSqm.value} m². Only homes in full ownership or usufruct count, not bare ownership.` },
  { label: 'Property value', ref: K.maxPropertyValue.ref, text: `Up to ${f.feWhole(K.maxPropertyValue.value)}, as stated in the purchase contract.` },
  { label: 'Loan', ref: K.maxAmount.ref, text: `Up to ${f.fpRate(K.maxLtvPct.value)} of the value, at most ${f.feWhole(K.maxAmount.value)}, for ${K.minYears.value} to ${K.maxYears.value} years. You repay principal from the first month and can repay early without a penalty.` },
  { label: 'Funding', ref: `${K.programShare.ref}, 1.11, 1.12`, text: `${share(K.programShare.value)} from program funds at ${f.fpRate(K.programRatePct.value)}, the rest from the bank at its own rate. Families with three or more children, single parents and people with disabilities pay ${share(1 - K.rateSubsidyShare.value)} of the bank’s interest.` },
  { label: 'Loan levy', ref: LEVY_REF, text: 'You do not pay the levy that ordinary loans carry under Law 128/1975. Law 4438/2016, on what mortgage borrowers must be told, does not apply either: ask for all the terms in writing before you sign.' },
  { label: 'Security and costs', ref: SECURITY_REF, text: 'The home you buy is the security; no guarantor is asked for. You pay for the legal and technical check and for registering the lien.' },
  { label: 'Floor area', ref: K.maxSqm.ref, text: `Up to ${K.maxSqm.value} m² of main space; with ${K.sqmBonusAboveChildren.value + 1} children ${spitiMou3MaxSqm(K.sqmBonusAboveChildren.value + 1)} m² and ${K.sqmBonusPerChild.value} more for each further child.` },
  { label: 'Building age', ref: K.builtBy.ref, text: `Built by ${date(K.builtBy.value)}; by ${date(K.builtByDisability.value)} if you or your dependent child has a disability of ${f.fpRate(K.disabilityPct.value)} or more.` },
  { label: 'Seller', ref: 'Article 4 para. 2.1', text: 'Not a relative of the first or second degree, your spouse or your civil partner.' },
  { label: 'After the purchase', ref: AFTER_REF, text: `You cannot rent the home out for ${K.noLettingYears.value} years from the loan contract. Otherwise the loan is called in and you return, with interest, the interest that was subsidized. There is an exception if you prove you cannot live there, for example because of work in another regional unit or a permanent move abroad. You can sell only after repaying the loan.` },
  { label: 'If you miss payments', ref: K.defaultDays.ref, text: `After ${K.defaultDays.value} days in arrears the bank calls in the loan and asks for the whole amount.` },
  { label: 'Who is excluded', ref: 'Article 4 para. 1.10', text: `Anyone already financed for a first home by the HDB’s Spiti mou or by another Recovery Facility or EU program.` },
  { label: 'Application', ref: 'Article 6 para. 1', text: `At one bank only. At another only if it is rejected or goes unanswered for ${K.preapprovalMonths.value} month.` },
  { label: 'Order', ref: ORDER_REF, text: ORDER },
  { label: 'Deadlines', ref: `${K.applicationDeadline.ref}, 3`, text: `Approval by ${date(K.applicationDeadline.value)}, which may be extended; loan contract by ${date(K.contractDeadline.value)}. An approval is valid for ${K.approvalValidMonths.value} months, plus one if the purchase contract is already signed. The bank’s pre-approval lasts at least ${K.preapprovalValidMonths.value} months.` },
];
const INCOME_CHANGE = (() => {
  const b = SPITI_MOU_INCOME_BEFORE_2025_11;
  return `${P2_AMEND} raised the income limits: single people from ${f.feWhole(b.incomeSingle)} to ${f.feWhole(P2.incomeSingle)}, couples from ${f.feWhole(b.incomeMarriedBase)} to ${f.feWhole(P2.incomeMarriedBase)} (per child from ${f.feWhole(b.incomePerChild)} to ${f.feWhole(P2.incomePerChild)}), single-parent families from ${f.feWhole(b.incomeSingleParentBase)} to ${f.feWhole(P2.incomeSingleParentBase)}. The minimum stayed at ${f.feWhole(P2.incomeMin)}.`;
})();
/** Η πρόταση της εκδήλωσης ενδιαφέροντος (`spitiMou3InterestLine`), στα αγγλικά. */
const BANKS = (() => {
  const n = SPITI_MOU_3_INTEREST.banks.map(b => b.nameEn);
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0];
})();
const INTEREST = `${BANKS} already accept an expression of interest on their websites. As the banks themselves put it, it is not a loan application or a pre-approval; a bank representative gets in touch about the next steps.`;
const O2 = SPITI_MOU_2_OUTCOME;
const OUTCOME = `By ${date(O2.asOf)}, ${f.fn(O2.approvals)} loans were approved and ${f.fn(O2.contracts)} contracts worth ${f.fn(O2.contractsEur / 1e9, 2)} billion euros were signed (${O2.source.labelEn}).`;
const DSTI = `On ordinary mortgages, all loan payments together can take up to ${share(DSTI_LIMIT.firstTimeBuyer)} of net income if you have never had a housing loan and up to ${share(DSTI_LIMIT.other)} if you have. If two people borrow together, one past housing loan is enough for the lower limit. Loans under state housing programs with their own terms are exempt from this limit; there the bank judges what you can carry (Bank of Greece Executive Committee Act 227/1/08.03.2024, para. 2 and 4).`;

type Cell = { text: string; kind: 'official' | 'none'; ref?: string };
// Τα κελιά φτάνουν στο `CellView` ως όρισμα, όχι ως παιδιά, οπότε το `refsOnly()`
// του GuideShellEn δεν τα βλέπει: το «10 m²» έσπαγε σε δύο γραμμές (23/12/2026).
const off = (text: string): Cell => ({ text: bindRefs(text), kind: 'official' });
const kya = (text: string, ref: string): Cell => ({ text: bindRefs(text), kind: 'official', ref: art(ref) });
const ROWS: { label: string; cells: [Cell, Cell, Cell] }[] = [
  { label: 'Run by', cells: [off(`${DYPA}, the Public Employment Service`), off(`${HDB}, with Recovery and Resilience Facility funds`), kya(`${HDB}, with Recovery and Resilience Facility funds`, K.budgetEur.ref)] },
  { label: 'Age', cells: [off(`${P1.ageMin} to ${P1.ageMax}`), off(`${P2.ageMin} to ${P2.ageMax}`), kya(`${K.ageMin.value} to ${K.ageMax.value}; for a couple, one of the two`, K.ageMin.ref)] },
  { label: 'Income, single', cells: [off(`${f.feWhole(P1.incomeMin)} to ${f.feWhole(P1.incomeSingle)}`), off(`${f.feWhole(P2.incomeMin)} to ${f.feWhole(P2.incomeSingle)}`), kya(`${f.feWhole(K.incomeMin.value)} to ${f.feWhole(K.incomeSingle.value)}`, K.incomeSingle.ref)] },
  { label: 'Income, couple', cells: [off(`Up to ${f.feWhole(P1.incomeMarriedBase)}, plus ${f.feWhole(P1.incomePerChild)} per child`), off(`Up to ${f.feWhole(P2.incomeMarriedBase)}, plus ${f.feWhole(P2.incomePerChild)} per child`), kya(`Up to ${f.feWhole(K.incomeMarriedBase.value)}, plus ${f.feWhole(K.incomeMarriedPerChild.value)} per child`, K.incomeMarriedBase.ref)] },
  { label: 'Income, single parent', cells: [off(`Up to ${f.feWhole(P1.incomeSingleParentBase)}, plus ${f.feWhole(P1.incomePerChild)} per child after the first`), off(`Up to ${f.feWhole(P2.incomeSingleParentBase)}, plus ${f.feWhole(P2.incomePerChild)} per child after the first`), kya(`Up to ${f.feWhole(K.incomeSingleParentBase.value)}, plus ${f.feWhole(K.incomeSingleParentPerChild.value)} per child after the first`, K.incomeSingleParentBase.ref)] },
  { label: 'Property value', cells: [off(`Up to ${f.feWhole(P1.maxPropertyValue)}`), off(`Up to ${f.feWhole(P2.maxPropertyValue)}`), kya(`Up to ${f.feWhole(K.maxPropertyValue.value)}`, K.maxPropertyValue.ref)] },
  { label: 'Floor area', cells: [off(`Up to ${P1.maxSqm} m²`), off(`Up to ${P2.maxSqm} m²`), kya(`Up to ${K.maxSqm.value} m²; ${K.sqmBonusPerChild.value} m² more per child beyond the ${K.sqmBonusAboveChildren.value === 4 ? 'fourth' : `${K.sqmBonusAboveChildren.value}th`}`, K.maxSqm.ref)] },
  { label: 'Building age', cells: [off(`At least ${P1.minBuildingAgeYears} years old`), off(`Built in ${P2.maxYearBuilt} or earlier`), kya(`Built by ${date(K.builtBy.value)}`, K.builtBy.ref)] },
  { label: 'Loan amount', cells: [off(`Up to ${f.feWhole(P1.maxAmount)}`), off(`Up to ${f.feWhole(P2.maxAmount)}`), kya(`Up to ${f.feWhole(K.maxAmount.value)}`, K.maxAmount.ref)] },
  { label: 'Loan to value', cells: [off(`Up to ${f.fpRate(P1.maxLtv)}`), off(`Up to ${f.fpRate(P2.maxLtv)}`), kya(`Up to ${f.fpRate(K.maxLtvPct.value)}`, K.maxLtvPct.ref)] },
  { label: 'Term', cells: [off(`Up to ${P1.maxYears} years`), off(`${P2.minYears} to ${P2.maxYears} years`), kya(`${K.minYears.value} to ${K.maxYears.value} years`, K.maxYears.ref)] },
  { label: 'Funding', cells: [
    off(`${share(P1.interestFreeShare)} from ${DYPA} without interest, ${share(1 - P1.interestFreeShare)} from the bank at its own rate. For families with three or more children, the whole loan without interest`),
    off(`${share(F2.interestFreeShare)} without interest, ${share(1 - F2.interestFreeShare)} from the bank at its own rate. With ${F2.largeFamilyChildren} or more children, the bank’s rate is cut by ${share(F2.largeFamilyRateCut)}`),
    kya(`${share(K.programShare.value)} at ${f.fpRate(K.programRatePct.value)}, ${share(1 - K.programShare.value)} from the bank at its own rate`, K.programShare.ref),
  ] },
  { label: 'Applications', cells: [off(`${date(P1.applicationsFrom)} to ${date(P1.applicationsTo)}`), off(`Until ${date(P2.applicationDeadline)}; signing until ${date(P2.contractDeadline)}`), kya(`Approval by ${date(K.applicationDeadline.value)}; contracts by ${date(K.contractDeadline.value)}`, K.applicationDeadline.ref)] },
];

/** Τι μένει ως την έναρξη, όπως το `pendingLines` του ελληνικού. */
const BORN_YEAR = 2027;
const PENDING = [
  `The banks that will take part. The ${HDB} (HDB) published its call on ${date(SPITI_MOU_3_CALL.publishedOn)} and banks submit proposals until ${date(SPITI_MOU_3_CALL.banksBy)}. The list follows after that (Article 4 para. 3 and 4).`,
  `The announcement of the start date, on hdb.gr and the banks’ websites (${art(SPITI_MOU_3_OPENING.ref)}). On ${date(SPITI_MOU_3_OPENING.readOn)} it had not been made.`,
  'The maximum rate each bank will declare for its half of the loan, to be published by the HDB (Article 4 para. 1.11). That is a bank term, not a term of the decision.',
  `The opening of the gov.gr application for the eligibility certificate. ${CERT_EN} sets the procedure; the application runs while approvals are being made (Article 8 para. 1).`,
];
const BORN = `For applications in ${BORN_YEAR}, the age limits mean a date of birth from ${date(`${BORN_YEAR - K.ageMax.value}-01-01`)} to ${date(`${BORN_YEAR - K.ageMin.value}-12-31`)}.`;
const STEPS = [
  { title: 'Check against the decision’s terms', body: 'What counts is your age, your income for the last tax year (or the three-year average if that year is above the limit), any home you already own, and the value, floor area and year of construction of the property. ' + BORN },
  { title: 'Express interest at a bank', body: INTEREST },
  { title: 'Get the documents ready', body: 'Order counts, so having the papers ready before the start saves time. You need ID, a family status certificate issued within a month, the E1 return for the last year or three years, and the E9 return or the AADE asset register printout. For the property you need the building permit and the Electronic Building Identity (Article 5 para. 1). '
    + `For the certificate on gov.gr, register your cell phone number in the National Contact Registry (Ethniko Mitroo Epikoinonias) now and correct any mistakes in your family status and form E9. Without a registered cell phone you cannot submit the certificate application (Joint Ministerial Decision ${CERT.number}, Article 4 para. 1 and Article 6 para. 4).` },
  { title: 'Work out the payment your income can carry', body: DSTI },
  { title: 'Sign a preliminary contract only after the property is checked', body: 'Approval is given for a specific property, after pre-approval. If the property doesn’t meet the criteria, the application is rejected.' },
];

const H1 = `${N3}: who qualifies, the terms and what changes`;
const DESC =
  `Greece’s ${N3} home loan covers ages ${K.ageMin.value} to ${K.ageMax.value}, loans up to ${f.feWhole(K.maxAmount.value)} `
  + `and homes up to ${f.feWhole(K.maxPropertyValue.value)}. See the income limits and terms.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-spiti-mou-3') });
}

const REF: CSSProperties = { display: 'block', marginTop: 4, fontSize: 12, fontWeight: 500, letterSpacing: '0.01em', color: 'var(--text-tertiary)' };
const STRONG = { color: 'var(--text-primary)' } as const;
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
function CellView({ c }: { c: Cell }) {
  if (c.kind === 'none') return <td style={{ color: 'var(--text-tertiary)' }}>{c.text}</td>;
  return <td>{c.text}{c.ref && <span style={REF}>{c.ref}</span>}</td>;
}
function Ext({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>{children}</a>;
}

// The answer first (22/12/2026), 40 to 60 words, from the terms of the decision (lib/loans/spitiMou3.ts).
const QUICK = `${N3} offers state-backed home loans to people aged ${K.ageMin.value} to ${K.ageMax.value} with income of ${f.feWhole(K.incomeMin.value)} `
  + `to ${f.feWhole(K.incomeSingle.value)} for a single person (${f.feWhole(K.incomeMarriedBase.value)} for a couple, plus `
  + `${f.feWhole(K.incomeMarriedPerChild.value)} per child). It lends up to ${f.fpRate(K.maxLtvPct.value)} of the value, capped at `
  + `${f.feWhole(K.maxAmount.value)}, for a home worth up to ${f.feWhole(K.maxPropertyValue.value)} (decision ${KYA.number}).`;

export default function Page() {
  const today = athensToday();
  const closed = closedSentence(today);
  const FAQ: EnFaq[] = [
    { q: `When does ${N3} open?`, a: LINE_3 },
    { q: `Who is eligible for ${N3}?`, a: `People who reach ${K.ageMin.value} to ${K.ageMax.value} by 31 December of the application year (for a couple, one of the two), with taxable income from ${f.feWhole(K.incomeMin.value)} up to the limit for their household and no suitable home. The property is a first home worth up to ${f.feWhole(K.maxPropertyValue.value)} (${KYA_EN}, Articles 3 and 4).` },
    { q: `How do I get the eligibility certificate for ${N3}?`, a: `On gov.gr, with your TAXISnet or e-banking credentials and a one-time code sent to the cell phone you have registered in the National Contact Registry. The application runs only while approvals are being made; as of ${date(SPITI_MOU_3_OPENING.readOn)} the start had not been announced. The certificate does not mean the loan is approved. For a couple, the spouse must consent (Joint Ministerial Decision ${CERT.number}, Articles 1, 4, 6 and 8).` },
    { q: `How much can you borrow under ${N3}?`, a: `You can borrow up to ${f.fpRate(K.maxLtvPct.value)} of the contract value, at most ${f.feWhole(K.maxAmount.value)}, for ${K.minYears.value} to ${K.maxYears.value} years (${art(K.maxAmount.ref)}). ${share(K.programShare.value)} comes from program funds at ${f.fpRate(K.programRatePct.value)} and the rest from the bank at its own rate, which has not been published yet.` },
    { q: 'What happens if the money runs out?', a: `${ORDER} (Article 6 para. 9 and 10)` },
    { q: `Can a single person apply for ${N3}?`, a: `Yes, with taxable income of ${f.feWhole(K.incomeMin.value)} to ${f.feWhole(K.incomeSingle.value)} (${art(K.incomeSingle.ref)}). Divorced people without children count as single, with children as a single-parent family.` },
    { q: 'What is the expression of interest at the banks?', a: `${INTEREST} The application itself goes to one bank only, once the start is announced. Until then, what counts is the payment your income can carry; the mortgage calculator shows it.` },
    { q: `Is ${N2} still running?`, a: closed ? `${closed} ${OUTCOME} The new round is ${N3}.` : `It accepts applications until ${date(P2.applicationDeadline)}, on the terms of the body that runs it.` },
  ];
  const sections = [
    {
      id: 'spiti-mou-3', over: '1. The new one', title: `Who qualifies for ${N3}? Income limits and terms`,
      body: <>
        <p className="lg-p">{`${KYA_EN} applies from its publication (Article 15). The terms are the same at every participating bank; the bank also assesses creditworthiness and values the property.`}</p>
        <dl aria-label={`The terms of ${N3}`} style={{ margin: '18px 0 0', borderBottom: '1px solid var(--border-subtle)' }}>
          {TERMS.map(l => (
            <div key={l.label} style={{ display: 'flex', flexWrap: 'wrap', columnGap: 24, rowGap: 4, padding: '13px 0', borderTop: '1px solid var(--border-subtle)' }}>
              <dt style={{ flex: '0 0 10.5rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.5 }}>{l.label}</dt>
              <dd style={{ flex: '1 1 18rem', minWidth: 0, margin: 0, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{l.text}<span style={REF}>{art(l.ref)}</span></dd>
            </div>
          ))}
        </dl>
        <p className="lg-p" style={{ marginTop: 14, fontSize: 'var(--fs-sm)', color: 'var(--text-tertiary)' }}>{'Source: '}<Ext href={KYA.url}>{KYA_EN}</Ext>{', National Printing Office.'}</p>
      </>,
    },
    {
      id: 'still-missing', over: '2. Start', title: `When does ${N3} open?`,
      body: <>
        <p className="lg-p">Four things remain before applications open:</p>
        <ul className="lg-ul">{PENDING.map(l => <li key={l}>{l}</li>)}</ul>
      </>,
    },
    {
      id: 'from-today', over: '3. From today', title: 'What can you do now?',
      body: <>
        <ol className="lg-ul">
          {STEPS.map(st => <li key={st.title}><strong style={STRONG}>{st.title}.</strong>{` ${st.body}`}</li>)}
        </ol>
        <p className="lg-p">The <Link href={CALC} className="lp-link" style={LINK}>mortgage calculator</Link> shows the payment at banks’ current rates. A payment under the program will follow once the participating banks’ rates are published.</p>
        <p className="lg-p">Besides the loan, a purchase has transfer tax, notary fees and other costs: see <Link href="/en/property-purchase-costs" className="lp-link" style={LINK}>property purchase costs</Link>.</p>
      </>,
    },
    {
      id: 'comparison', over: '4. Comparison', title: `How does ${N3} differ from I and II?`,
      body: <>
        <p className="lg-p">{`The III column is from ${KYA_EN}; the article is under each value.`}</p>
        <div className="po-table-box" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table tbl-fixed" style={{ ['--tbl-min' as string]: '620px' }}>
              {/* A programme name never splits across two lines. */}
              <caption>{`${NAMES.map(n => n.replace(/ /g, '\u00A0')).join(', ')}: the criteria one by one`}</caption>
              <colgroup><col style={{ width: '19%' }} />{NAMES.map(n => <col key={n} style={{ width: '27%' }} />)}</colgroup>
              <thead><tr><th scope="col">Criterion</th>{NAMES.map(n => <th key={n} scope="col">{n}</th>)}</tr></thead>
              <tbody>
                {ROWS.map(row => (
                  <tr key={row.label}><th scope="row">{row.label}</th>{row.cells.map((c, i) => <CellView key={i} c={c} />)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </>,
    },
    {
      id: 'spiti-mou-1', over: '5. The first', title: `What did ${N1} offer?`,
      body: <>
        <p className="lg-p">{`The first program was run by ${DYPA}, the Public Employment Service; legal basis: ${P1_BASIS}. Applications ran from ${date(P1.applicationsFrom)} to ${date(P1.applicationsTo)}. It was for young people and couples aged ${P1.ageMin} to ${P1.ageMax}, for a first home worth up to ${f.feWhole(P1.maxPropertyValue)} and up to ${P1.maxSqm} m², in a building at least ${P1.minBuildingAgeYears} years old.`}</p>
        <p className="lg-p">{`The loan went up to ${f.feWhole(P1.maxAmount)}. ${share(P1.interestFreeShare)} came from ${DYPA} without interest and the rest from the bank at its own rate. How many loans were finally signed was not found in an official report.`}</p>
      </>,
    },
    {
      id: 'spiti-mou-2', over: '6. The second', title: `What did ${N2} offer?`,
      body: <>
        <p className="lg-p">{`The second was run by the ${HDB} with Recovery and Resilience Facility funds; legal basis: ${P2_KYA}. It raised the age limit to ${P2.ageMax}, the loan to ${f.feWhole(P2.maxAmount)} and the property value to ${f.feWhole(P2.maxPropertyValue)}. Applications closed on ${date(P2.applicationDeadline)} and signing on ${date(P2.contractDeadline)}.`}</p>
        <p className="lg-p">{OUTCOME}</p>
        <p className="lg-p">{INCOME_CHANGE}</p>
        <p className="lg-p">The limits still quoted in older articles are often the ones from before that change. The table above shows the latest.</p>
      </>,
    },
  ];
  return (
    <GuideShellEn share="en-guide-spiti-mou-3" quick={QUICK} el={EL} path={PATH} h1={H1} description={DESC} about={`Greek state-backed home loan programs ${N1}, ${N2} and ${N3}`}
      intro={<>
        <p className="lg-p">{`${N3} (“My Home III”, also spelled “Spiti mou 3”) is the next round of Greece’s state-backed home loans for young people and families. ${LINE_3}`}</p>
        {closed && <p className="lg-p">{closed}</p>}
        <p className="lg-p">This guide sets out the terms as the decision writes them, with the article next to each, what remains before the start and how they compare with I and II.</p>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>{`The terms of ${N3} are those of ${KYA_EN}, in force from ${date(KYA.publishedOn)}. The details for ${N1} and ${N2} were checked on ${date(SPITI_MOU_LEGAL.checkedAt)}.`}</div>
      </>}
      sections={sections}
      sources={[
        <>{`${N1}: ${P1_BASIS}. `}<Ext href={P1.sources.portal}>stegasi.gov.gr</Ext>{' · '}<Ext href={P1.sources.qa}>HDB questions and answers</Ext>{' · '}<Ext href={P1.sources.terms}>{`${DYPA} announcement of the terms`}</Ext>{' · '}<Ext href={P1.sources.opening}>applications open</Ext>{' · '}<Ext href={P1.sources.closing}>applications close</Ext>{'.'}</>,
        <>{`${N2}: ${P2_KYA}, as amended, most recently for income and deadlines by ${P2_AMEND}. `}<Ext href={SPITI_MOU_LEGAL.sources.kya}>the decision at the HDB</Ext>{' · '}<Ext href={SPITI_MOU_LEGAL.sources.incomeAmendment}>ministries’ announcement of the wider limits</Ext>{' · '}<Ext href={SPITI_MOU_LEGAL.sources.portal}>stegasi.gov.gr</Ext>{' · '}<Ext href={SPITI_MOU_LEGAL.sources.certificate}>eligibility certificate on gov.gr</Ext>{'.'}</>,
        <>{`${N3}, terms: ${KYA_EN}. `}<Ext href={KYA.url}>Government Gazette at the National Printing Office</Ext>{' · '}<Ext href={SPITI_MOU_3_CALL.programUrl}>program page at the HDB</Ext>{' · '}<Ext href={SPITI_MOU_3_CALL.url}>the HDB’s call to banks</Ext>{`, ${date(SPITI_MOU_3_CALL.publishedOn)}.`}</>,
        <>{`${N3}, eligibility certificate on gov.gr: ${CERT_EN}. `}<Ext href={CERT.url}>Government Gazette at the National Printing Office</Ext>{'.'}</>,
        <>{`${N3}, announcement: `}<Ext href={P3.sources.announcement}>the Prime Minister’s speech at the Fair</Ext>{' · '}<Ext href={P3.sources.pressConference}>press conference</Ext>{' · '}<Ext href={P3.sources.hdb}>HDB press release</Ext>{' · '}<Ext href={P3.sources.measures}>detailed list of the measures</Ext>{'.'}</>,
        <>{`${N2}, outcome: `}<Ext href={O2.source.url}>{O2.source.labelEn}</Ext>{` · checked on ${date(O2.checkedAt)}.`}</>,
        <>{'Expression of interest: '}{SPITI_MOU_3_INTEREST.banks.map((b, i) => <span key={b.url}>{i > 0 && ' · '}<Ext href={b.url}>{`${b.nameEn} page`}</Ext></span>)}{` · checked on ${date(SPITI_MOU_3_INTEREST.checkedAt)}.`}</>,
        <>{'Payment limit on ordinary mortgages, from 1 January 2025: '}<Ext href={BOG_LIMITS_URL}>Bank of Greece Executive Committee Act 227/1/08.03.2024 (Government Gazette B 1716/15.03.2024)</Ext>{'.'}</>,
      ]}
      faq={FAQ} faqTitle={`What people ask about ${N3}`}
      cta={{ title: SPITI3_EN_LABEL, href: SPITI3_EN_PATH, action: 'Check the criteria',
        body: <>Enter your age, income and the property’s details. The check shows which criteria of the decision you meet, with the article next to each. No sign-up. For the monthly payment, use the <Link href={CALC} className="lp-link" style={LINK}>mortgage calculator</Link>.</> }} />
  );
}

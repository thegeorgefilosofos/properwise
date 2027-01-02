import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { prerenderedKey } from '@/lib/security/staticCsp';
import { entryMetadata, entryPage, type Entry } from '../../dispatch';
import * as guides from '../view';
import * as guideEnfia from '../how-enfia-is-calculated/view';
import * as guideNetYield from '../net-rental-yield/view';
import * as guideRentalTax from '../greek-rental-income-tax-2026/view';
import * as guideAirbnb from '../airbnb-tax-greece-2026/view';
import * as guideStr from '../short-term-rental-registry-greece/view';
import * as guideEnfiaPay from '../enfia-payment-instalments-certificate/view';
import * as guideEnfiaFinal from '../enfia-certificate-finalization/view';
import * as guideReno from '../renovation-tax-credit-greece/view';
import * as guideBank from '../rent-paid-through-a-bank/view';
import * as guideCalendar from '../greek-property-tax-calendar/view';
import * as guideRentCap from '../commercial-rent-cap-greece-2026/view';
import * as guideSpiti from '../spiti-mou-3-greek-home-loan-program/view';
import * as guideNonEu from '../greece-transfer-tax-non-eu-buyers-2027/view';
import * as guideAbroad from '../owning-property-in-greece-from-abroad/view';
import * as guideLease from '../declare-a-lease-in-greece/view';
import * as guideE9 from '../greek-form-e9/view';
import * as guideE9Fix from '../correct-form-e9/view';
import * as guideInherit from '../inheriting-property-in-greece/view';
import * as guideGift from '../parental-gift-property-greece/view';
import * as guideZone from '../greek-zone-price-objective-value/view';
import * as guideReceipt from '../rent-receipt-greece/view';
import * as guideDeposit from '../rental-deposit-greece/view';
import * as guideCharges from '../shared-building-charges-greece/view';
import * as guideUnpaid from '../tenant-not-paying-rent-greece/view';
import * as guideRebate from '../rent-rebate-greece/view';
import * as guideHandover from '../property-handover-report-greece/view';
import * as guideRepairs from '../who-pays-for-repairs-rental-greece/view';
import * as guideListing from '../from-listing-to-lease-greece/view';
import * as guideLocalCharge from '../local-development-charge-greece/view';

// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΑΓΓΛΙΚΟΙ ΟΔΗΓΟΙ, ΣΕ ΔΙΚΗ ΤΟΥΣ ΣΥΝΑΡΤΗΣΗ (29/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ, ΜΕΤΡΗΜΕΝΟ. Με 24 αγγλικούς οδηγούς δίπλα στους 24 ελληνικούς, ο
// διανομέας app/en/[[...slug]] έφτασε τα 5,22 MB, πάνω από το όριο των 5,16 της
// βαρύτερης συνάρτησης (docs/perf/server.json). Το όριο δεν ανέβηκε: οι σελίδες
// μοιράστηκαν σε δύο συναρτήσεις και το σύνολο έμεινε μέσα στο δικό του όριο.
//
// Ίδιοι κανόνες με εκείνον: κάθε οδηγός είναι `view.tsx` στον φάκελό του, μπαίνει εδώ
// και στο PAGE_PAIRS (lib/i18n/paths.ts) και προαποδίδεται. Νέος αγγλικός οδηγός: μία
// εισαγωγή και μία γραμμή στον κατάλογο.
// ═══════════════════════════════════════════════════════════════════════════
const PAGES = new Map<string, Entry>([
  ['/en/guides', { view: guides }],
  ['/en/guides/how-enfia-is-calculated', { view: guideEnfia }],
  ['/en/guides/net-rental-yield', { view: guideNetYield }],
  ['/en/guides/greek-rental-income-tax-2026', { view: guideRentalTax }],
  ['/en/guides/airbnb-tax-greece-2026', { view: guideAirbnb }],
  ['/en/guides/short-term-rental-registry-greece', { view: guideStr }],
  ['/en/guides/enfia-payment-instalments-certificate', { view: guideEnfiaPay }],
  ['/en/guides/enfia-certificate-finalization', { view: guideEnfiaFinal }],
  ['/en/guides/renovation-tax-credit-greece', { view: guideReno }],
  ['/en/guides/rent-paid-through-a-bank', { view: guideBank }],
  ['/en/guides/declare-a-lease-in-greece', { view: guideLease }],
  ['/en/guides/greek-form-e9', { view: guideE9 }],
  ['/en/guides/correct-form-e9', { view: guideE9Fix }],
  ['/en/guides/inheriting-property-in-greece', { view: guideInherit }],
  ['/en/guides/parental-gift-property-greece', { view: guideGift }],
  ['/en/guides/greek-zone-price-objective-value', { view: guideZone }],
  ['/en/guides/rent-receipt-greece', { view: guideReceipt }],
  ['/en/guides/rental-deposit-greece', { view: guideDeposit }],
  ['/en/guides/shared-building-charges-greece', { view: guideCharges }],
  ['/en/guides/tenant-not-paying-rent-greece', { view: guideUnpaid }],
  ['/en/guides/rent-rebate-greece', { view: guideRebate }],
  ['/en/guides/property-handover-report-greece', { view: guideHandover }],
  ['/en/guides/who-pays-for-repairs-rental-greece', { view: guideRepairs }],
  ['/en/guides/from-listing-to-lease-greece', { view: guideListing }],
  ['/en/guides/local-development-charge-greece', { view: guideLocalCharge }],
  ['/en/guides/greek-property-tax-calendar', { view: guideCalendar }],
  ['/en/guides/commercial-rent-cap-greece-2026', { view: guideRentCap }],
  ['/en/guides/spiti-mou-3-greek-home-loan-program', { view: guideSpiti }],
  ['/en/guides/greece-transfer-tax-non-eu-buyers-2027', { view: guideNonEu }],
  ['/en/guides/owning-property-in-greece-from-abroad', { view: guideAbroad }],
]);

type Props = { params: Promise<{ slug?: string[] }> };

async function entry(params: Props['params']): Promise<Entry> {
  const { slug } = await params;
  const page = PAGES.get(['/en/guides', ...(slug ?? [])].join('/'));
  if (!page) notFound();
  return page;
}

export function generateStaticParams(): { slug: string[] }[] {
  return [...PAGES.keys()].map(key => ({ slug: prerenderedKey(key).split('/').slice(3) }));
}

export const revalidate = 86400;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return entryMetadata(await entry(params));
}

export default async function Page({ params }: Props) {
  return entryPage(await entry(params));
}

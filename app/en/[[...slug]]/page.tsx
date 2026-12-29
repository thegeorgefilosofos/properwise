import type { Metadata } from 'next';
import type { ComponentType, ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { prerenderedKey } from '@/lib/security/staticCsp';
import * as home from '../view';
import * as tools from '../tools/view';
import * as pricing from '../pricing/view';
import * as privacy from '../privacy/view';
import * as terms from '../terms/view';
import * as trust from '../trust/view';
import * as guides from '../guides/view';
import * as guideEnfia from '../guides/how-enfia-is-calculated/view';
import * as guideNetYield from '../guides/net-rental-yield/view';
import * as guideRentalTax from '../guides/greek-rental-income-tax-2026/view';
import * as guideAirbnb from '../guides/airbnb-tax-greece-2026/view';
import * as guideStr from '../guides/short-term-rental-registry-greece/view';
import * as guideEnfiaPay from '../guides/enfia-payment-instalments-certificate/view';
import * as guideReno from '../guides/renovation-tax-credit-greece/view';
import * as guideBank from '../guides/rent-paid-through-a-bank/view';
import * as guideCalendar from '../guides/greek-property-tax-calendar/view';
import * as guideRentCap from '../guides/commercial-rent-cap-greece-2026/view';
import * as guideSpiti from '../guides/spiti-mou-3-greek-home-loan-program/view';
import * as guideNonEu from '../guides/greece-transfer-tax-non-eu-buyers-2027/view';
import * as guideAbroad from '../guides/owning-property-in-greece-from-abroad/view';
import * as guideLease from '../guides/declare-a-lease-in-greece/view';
import * as guideE9 from '../guides/greek-form-e9/view';
import * as guideE9Fix from '../guides/correct-form-e9/view';
import * as guideInherit from '../guides/inheriting-property-in-greece/view';
import * as guideGift from '../guides/parental-gift-property-greece/view';
import * as guideZone from '../guides/greek-zone-price-objective-value/view';
import * as guideReceipt from '../guides/rent-receipt-greece/view';
import * as guideUnpaid from '../guides/tenant-not-paying-rent-greece/view';
import * as guideRebate from '../guides/rent-rebate-greece/view';
import * as guideHandover from '../guides/property-handover-report-greece/view';
import * as guideLocalCharge from '../guides/local-development-charge-greece/view';
import * as accountants from '../for-accountants/view';
import * as enfia from '../enfia-calculator/view';
import * as mortgage from '../mortgage-calculator/view';
import * as purchase from '../property-purchase-costs/view';
import * as reno from '../renovation-tax-credit-calculator/view';
import * as rentTax from '../rental-income-tax-calculator/view';
import * as rentYield from '../rental-yield-calculator/view';
import * as shortLong from '../short-term-vs-long-term-rental/view';
import * as raise from '../rent-increase-calculator/view';
import * as e2 from '../form-e2-guide/view';
import * as power from '../electricity-tariffs/view';
import * as deadlines from '../tax-deadlines/view';
import * as siteMap from '../sitemap/view';
import * as siteMapEl from '../../xartis/view';
import { XARTIS_INTERNAL, SYGKRISI_INTERNAL } from '../../siteCatalogCore';
import * as method from '../../methodologia/view';
import * as sygkrisi from '../../sygkrisi-excel-myaade/view';
import * as nea from '../../nea/view';
import * as typos from '../../typos/view';
import * as press from '../press/view';
import { NEA_INTERNAL } from '../../nea/path';
import { GUIDE_INTERNAL } from '../../odigos/GuideDoc';
import * as g01 from '../../odigos/forologia-enoikion-2026/view';
import * as g02 from '../../odigos/airbnb-takk-2026/view';
import * as g03 from '../../odigos/dilosi-misthosis-taxisnet/view';
import * as g04 from '../../odigos/vraxyxronia-ama-prodiagrafes-2026/view';
import * as g05 from '../../odigos/pos-ypologizetai-o-enfia/view';
import * as g06 from '../../odigos/kathari-apodosi-akinitou/view';
import * as g07 from '../../odigos/forologikes-prothesmies-idioktiton/view';
import * as g08 from '../../odigos/enoikio-meso-trapezas/view';
import * as g09 from '../../odigos/plafon-3-emporikes-misthoseis-2026/view';
import * as g10 from '../../odigos/ekptosi-forou-anakainisis/view';
import * as g11 from '../../odigos/enfia-2026-pliromi-doseis-pistopoiitiko/view';
import * as g12 from '../../odigos/spiti-mou-3-ti-allazei/view';
import * as g13 from '../../odigos/epistrofi-enoikiou/view';
import * as g14 from '../../odigos/timi-zonis-antikeimeniki-axia/view';
import * as g15 from '../../odigos/e9-dilosi-stoixeion-akiniton/view';
import * as g16 from '../../odigos/goniki-paroxi-akinitou/view';
import * as g17 from '../../odigos/klironomia-akinitou/view';
import * as g18 from '../../odigos/foros-metavivasis-agorastes-ektos-ee-2027/view';
import * as g19 from '../../odigos/akinito-stin-ellada-apo-to-exoteriko/view';
import * as g20 from '../../odigos/protokollo-paradosis-paralavis-misthiou/view';
import * as g21 from '../../odigos/apodeixi-enoikiou/view';
import * as g22 from '../../odigos/diorthosi-e9/view';
import * as g23 from '../../odigos/telos-topikis-anaptyxis/view';
import * as g24 from '../../odigos/o-enoikiastis-den-plironei/view';
import { TYPOS_INTERNAL } from '../../typos/path';
import * as spiti3 from '../../spiti-mou-3/view';
import { SPITI3_INTERNAL } from '../../spiti-mou-3/path';
import { hubView } from '../../thema/[thema]/view';
import { HUBS, hubInternal, METHOD_INTERNAL } from '../../thema/hubs';

// ═══════════════════════════════════════════════════════════════════════════
// ΟΛΟ ΤΟ /en ΕΙΝΑΙ ΜΙΑ ΣΥΝΑΡΤΗΣΗ ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ, ΟΧΙ ΔΕΚΑΕΝΝΕΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (02.11.2026). Κάθε `page.tsx` γίνεται δική του συνάρτηση.
// Κάθε συνάρτηση ανεβαίνει ΧΩΡΙΣΤΑ σε κάθε ανάπτυξη με τον χρόνο εκτέλεσης του
// Next και τα κοινά κομμάτια μέσα της (~2,5 MB). Οι δεκαεννέα αγγλικές σελίδες
// ανέβασαν το βάρος ανά ανάπτυξη από 180 σε 233 MB, πάνω από το όριο του
// `npm run perf:server` (docs/perf/server.json). Ιδια λύση με τις κάρτες
// κοινοποίησης (app/og/share.ts): πολλές σελίδες, μία διαδρομή.
//
// ΣΤΑΤΙΚΕΣ ΟΣΕΣ ΔΕΝ ΕΧΟΥΝ ΣΥΝΕΔΡΙΑ (26/12/2026). Ως τότε ΟΛΕΣ αποδίδονταν ανά
// αίτημα, γιατί η CSP είχε nonce παντού (proxy.ts): κάθε επίσκεψη σε οδηγό
// έτρεχε αυτή τη συνάρτηση. Τώρα το `generateStaticParams` προαποδίδει κάθε
// σελίδα του καταλόγου. Οι φόρμες λογαριασμού, η υπαναχώρηση και η έρευνα
// κρατούν το nonce τους και πέρασαν σε δεύτερο διανομέα, που αποδίδει ανά
// αίτημα (app/ana/[[...slug]]/page.tsx): μια διαδρομή που προαποδίδει δεν
// μπορεί να αποδώσει ανά αίτημα ούτε μία από τις σελίδες της.
//
// ΚΑΘΕ ΣΕΛΙΔΑ ΜΕΝΕΙ ΣΤΟΝ ΦΑΚΕΛΟ ΤΗΣ: `view.tsx` αντί για `page.tsx` και
// `frame.tsx` αντί για `layout.tsx`. Φάκελος χωρίς `page.tsx` δεν είναι
// διαδρομή, οπότε το αίτημα φτάνει εδώ. Ο φύλακας των ζευγών διαβάζει τον
// κατάλογο από κάτω (scripts/guard-i18n-pairs.mjs): νέα αγγλική σελίδα μπαίνει
// ΚΑΙ εδώ ΚΑΙ στο PAGE_PAIRS του lib/i18n/paths.ts.
// ═══════════════════════════════════════════════════════════════════════════

type Meta = { metadata?: Metadata; generateMetadata?: () => Metadata | Promise<Metadata> };
type View = Meta & { default: ComponentType };
type Frame = Meta & { default: ComponentType<{ children: ReactNode }> };

const PAGES = new Map<string, { view: View; frame?: Frame }>([
  ['/en', { view: home }],
  ['/en/tools', { view: tools }],
  ['/en/pricing', { view: pricing }],
  ['/en/privacy', { view: privacy }],
  ['/en/terms', { view: terms }],
  ['/en/trust', { view: trust }],
  ['/en/guides', { view: guides }],
  ['/en/guides/how-enfia-is-calculated', { view: guideEnfia }],
  ['/en/guides/net-rental-yield', { view: guideNetYield }],
  ['/en/guides/greek-rental-income-tax-2026', { view: guideRentalTax }],
  ['/en/guides/airbnb-tax-greece-2026', { view: guideAirbnb }],
  ['/en/guides/short-term-rental-registry-greece', { view: guideStr }],
  ['/en/guides/enfia-payment-instalments-certificate', { view: guideEnfiaPay }],
  ['/en/guides/renovation-tax-credit-greece', { view: guideReno }],
  ['/en/guides/rent-paid-through-a-bank', { view: guideBank }],
  ['/en/guides/declare-a-lease-in-greece', { view: guideLease }],
  ['/en/guides/greek-form-e9', { view: guideE9 }],
  ['/en/guides/correct-form-e9', { view: guideE9Fix }],
  ['/en/guides/inheriting-property-in-greece', { view: guideInherit }],
  ['/en/guides/parental-gift-property-greece', { view: guideGift }],
  ['/en/guides/greek-zone-price-objective-value', { view: guideZone }],
  ['/en/guides/rent-receipt-greece', { view: guideReceipt }],
  ['/en/guides/tenant-not-paying-rent-greece', { view: guideUnpaid }],
  ['/en/guides/rent-rebate-greece', { view: guideRebate }],
  ['/en/guides/property-handover-report-greece', { view: guideHandover }],
  ['/en/guides/local-development-charge-greece', { view: guideLocalCharge }],
  ['/en/guides/greek-property-tax-calendar', { view: guideCalendar }],
  ['/en/guides/commercial-rent-cap-greece-2026', { view: guideRentCap }],
  ['/en/guides/spiti-mou-3-greek-home-loan-program', { view: guideSpiti }],
  ['/en/guides/greece-transfer-tax-non-eu-buyers-2027', { view: guideNonEu }],
  ['/en/guides/owning-property-in-greece-from-abroad', { view: guideAbroad }],
  ['/en/for-accountants', { view: accountants }],
  ['/en/enfia-calculator', { view: enfia }],
  ['/en/mortgage-calculator', { view: mortgage }],
  ['/en/property-purchase-costs', { view: purchase }],
  ['/en/renovation-tax-credit-calculator', { view: reno }],
  ['/en/rental-income-tax-calculator', { view: rentTax }],
  ['/en/rental-yield-calculator', { view: rentYield }],
  ['/en/short-term-vs-long-term-rental', { view: shortLong }],
  ['/en/rent-increase-calculator', { view: raise }],
  ['/en/form-e2-guide', { view: e2 }],
  ['/en/electricity-tariffs', { view: power }],
  ['/en/tax-deadlines', { view: deadlines }],
  ['/en/sitemap', { view: siteMap }],
  ['/en/press', { view: press }],
  // Ο ΕΛΛΗΝΙΚΟΣ ΧΑΡΤΗΣ, ΞΑΝΑΓΡΑΜΜΕΝΟΣ ΕΔΩ (next.config.ts): μία συνάρτηση λιγότερη.
  [XARTIS_INTERNAL, { view: siteMapEl }],
  // ΟΙ ΚΟΜΒΟΙ ΘΕΜΑΤΟΣ ΚΑΙ Η ΜΕΘΟΔΟΛΟΓΙΑ (17/11/2026), με τον ίδιο τρόπο: ελληνικές
  // σελίδες χωρίς δική τους συνάρτηση, ένας κόμβος για κάθε γραμμή του καταλόγου.
  [METHOD_INTERNAL, { view: method }],
  // Η ΣΥΓΚΡΙΣΗ ΜΕ ΤΟ EXCEL ΚΑΙ ΤΟ myAADE (14/12/2026), με τον ίδιο τρόπο: `SYGKRISI_INTERNAL`.
  [SYGKRISI_INTERNAL, { view: sygkrisi }],
  // ΤΟ «ΤΙ ΝΕΟ» (21/12/2026), με τον ίδιο τρόπο: `NEA_INTERNAL` στο app/nea/path.ts.
  [NEA_INTERNAL, { view: nea }],
  // ΟΛΟΙ ΟΙ ΕΛΛΗΝΙΚΟΙ ΟΔΗΓΟΙ (22/12/2026), με τον ίδιο τρόπο: το next.config.ts
  // ξαναγράφει το /odigos/<slug> στο `GUIDE_INTERNAL` (app/odigos/GuideDoc.tsx).
  // Ως τότε κάθε οδηγός ήταν δικό του page.tsx, δηλαδή δική του συνάρτηση
  // (~2,1 MB η καθεμία) και το περιθώριο του docs/perf/server.json δεν χωρούσε
  // ούτε έναν νέο. Η σειρά είναι του καταλόγου (app/odigos/guides.ts).
  ...([
    ['forologia-enoikion-2026', g01],
    ['airbnb-takk-2026', g02],
    ['dilosi-misthosis-taxisnet', g03],
    ['vraxyxronia-ama-prodiagrafes-2026', g04],
    ['pos-ypologizetai-o-enfia', g05],
    ['kathari-apodosi-akinitou', g06],
    ['forologikes-prothesmies-idioktiton', g07],
    ['enoikio-meso-trapezas', g08],
    ['plafon-3-emporikes-misthoseis-2026', g09],
    ['ekptosi-forou-anakainisis', g10],
    ['enfia-2026-pliromi-doseis-pistopoiitiko', g11],
    ['spiti-mou-3-ti-allazei', g12],
    ['epistrofi-enoikiou', g13],
    ['timi-zonis-antikeimeniki-axia', g14],
    ['e9-dilosi-stoixeion-akiniton', g15],
    ['goniki-paroxi-akinitou', g16],
    ['klironomia-akinitou', g17],
    ['foros-metavivasis-agorastes-ektos-ee-2027', g18],
    ['akinito-stin-ellada-apo-to-exoteriko', g19],
    ['protokollo-paradosis-paralavis-misthiou', g20],
    ['apodeixi-enoikiou', g21],
    ['diorthosi-e9', g22],
    ['telos-topikis-anaptyxis', g23],
    ['o-enoikiastis-den-plironei', g24],
  ] as const).map(([slug, view]) => [`${GUIDE_INTERNAL}/${slug}`, { view }] as const),
  // «ΓΙΑ ΤΟΝ ΤΥΠΟ» (22/12/2026), με τον ίδιο τρόπο: `TYPOS_INTERNAL` στο app/typos/path.ts.
  [TYPOS_INTERNAL, { view: typos }],
  // «ΔΙΚΑΙΟΥΜΑΙ ΤΟ ΣΠΙΤΙ ΜΟΥ ΙΙΙ;» (23/12/2026), με τον ίδιο τρόπο: `SPITI3_INTERNAL`.
  [SPITI3_INTERNAL, { view: spiti3 }],
  ...HUBS.map(h => [hubInternal(h), { view: hubView(h) }] as const),
]);

type Props = { params: Promise<{ slug?: string[] }> };

async function entry(params: Props['params']) {
  const { slug } = await params;
  const page = PAGES.get(['/en', ...(slug ?? [])].join('/'));
  if (!page) notFound();
  return page;
}

/**
 * Ολες οι σελίδες του καταλόγου προαποδίδονται. Σελίδα με συνεδρία ή φόρμα
 * λογαριασμού ΔΕΝ μπαίνει εδώ αλλά στον δεύτερο διανομέα
 * (app/ana/[[...slug]]/page.tsx): το lib/security/staticCsp.test.ts το ελέγχει.
 */
export function generateStaticParams(): { slug: string[] }[] {
  // Σελίδα ανά αίτημα σε αυτόν τον κατάλογο σταματά το χτίσιμο, αντί να βγει χωρίς το nonce της.
  return [...PAGES.keys()].map(key => ({ slug: prerenderedKey(key).split('/').slice(2) }));
}

const metaOf = async (m?: Meta): Promise<Metadata> =>
  (m?.generateMetadata ? await m.generateMetadata() : m?.metadata) ?? {};

// Ο,τι έκανε ο Next με layout και σελίδα: τα πεδία της σελίδας νικούν.
// Οι αγγλικές σελίδες με ημερομηνίες (η χρήση στο /en/for-accountants) ανανεώνονται
// κάθε μέρα, όπως οι ελληνικές προθεσμίες (app/prothesmies/page.tsx).
export const revalidate = 86400;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { view, frame } = await entry(params);
  return { ...(await metaOf(frame)), ...(await metaOf(view)) };
}

export default async function Page({ params }: Props) {
  const { view, frame } = await entry(params);
  const V = view.default;
  if (!frame) return <V />;
  const F = frame.default;
  return <F><V /></F>;
}

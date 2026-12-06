// ═══════════════════════════════════════════════════════════════════════════
// /erevna: Η ΕΡΕΥΝΑ ΙΔΙΟΚΤΗΤΩΝ (απόφαση ιδιοκτήτη 06/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Έξι ερωτήσεις, μία ανά οθόνη, κάτω από δύο λεπτά. Ως ευχαριστώ, σύνδεσμος
// εγγραφής με δοκιμή `SURVEY_TRIAL_DAYS` ημερών (lib/billing/plans.ts).
//
// ΧΩΡΙΣ ΔΙΚΗ ΤΗΣ ΣΥΝΑΡΤΗΣΗ, όπως το /xartis και το /methodologia: το
// next.config.ts την ξαναγράφει στο `EREVNA_INTERNAL` του διανομέα του /en.
// Μία σελίδα λιγότερη στο βάρος κάθε ανάπτυξης (docs/perf/server.json).
//
// Η ΣΕΛΙΔΑ ΔΕΝ ΔΕΙΧΝΕΙ ΔΕΔΟΜΕΝΑ ΧΡΗΣΤΗ, άρα ευρετηριάζεται. Δεν μπαίνει στον
// χάρτη: είναι καμπάνια, όχι απάντηση σε αναζήτηση. Τα αποτελέσματα της
// έρευνας δεν έχουν σελίδα· τα διαβάζει ο ιδιοκτήτης από τη βάση.
//
// ΤΑ ΛΟΓΙΑ ΓΙΑ ΤΗ ΔΟΚΙΜΗ έρχονται από το billingWords (`SURVEY_TRIAL_WORDS`)
// εδώ, στον διακομιστή· περνούν ως ιδιότητες, γιατί το billingWords δεν
// φορτώνεται στον περιηγητή (τραβά τον έμπορο και το node:crypto).
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { SURVEY_TRIAL_WORDS } from '@/lib/legal/billingWords';
import { organizationNode, ORG_REF } from '@/lib/seo/organization';
import { JsonLd } from '../PublicChrome';
import { publicMetadata } from '../publicMetadata';
import { Survey } from './Survey';

export const EREVNA_PATH = '/erevna';

const TITLE = 'Έρευνα ιδιοκτητών: τι σε δυσκολεύει με τα ακίνητά σου';
const DESC = 'Έξι ερωτήσεις, δύο λεπτά. Πες μας τι σου τρώει χρόνο με τα ακίνητα, τους φόρους και τα ενοίκια. Ως ευχαριστώ, μεγαλύτερη δοκιμή στο PROPERWISE.';
const URL = siteUrl(EREVNA_PATH);

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL });

export default function Page() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      { '@type': 'WebPage', '@id': `${URL}#webpage`, url: URL, name: TITLE, description: DESC, inLanguage: 'el', publisher: ORG_REF },
    ],
  };
  const w = SURVEY_TRIAL_WORDS;
  return (
    <>
      <JsonLd data={jsonLd} />
      <Survey words={{ gift: w.gift, emailAsk: w.emailAsk, done: w.done, cta: w.cta, once: w.once }} />
    </>
  );
}

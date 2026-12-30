// ═══════════════════════════════════════════════════════════════════════════
// /erevna: Η ΕΡΕΥΝΑ ΙΔΙΟΚΤΗΤΩΝ (απόφαση ιδιοκτήτη 06/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Έως δέκα ερωτήσεις, μία ανά οθόνη, περίπου τρία λεπτά· η πρώτη χωρίζει τον
// επισκέπτη σε ομάδα και οι επόμενες αλλάζουν ανά ομάδα (lib/erevna/answers.ts).
// Ως ευχαριστώ, σύνδεσμος
// εγγραφής με δοκιμή `SURVEY_TRIAL_DAYS` ημερών (lib/billing/plans.ts).
//
// ΧΩΡΙΣ ΔΙΚΗ ΤΗΣ ΣΥΝΑΡΤΗΣΗ: το next.config.ts την ξαναγράφει στον διανομέα των
// σελίδων ανά αίτημα (app/ana/[[...slug]]/page.tsx, lib/security/staticCsp.ts).
// Μία σελίδα λιγότερη στο βάρος κάθε ανάπτυξης (docs/perf/server.json).
//
// Η ΣΕΛΙΔΑ ΔΕΝ ΔΕΙΧΝΕΙ ΔΕΔΟΜΕΝΑ ΧΡΗΣΤΗ, άρα ευρετηριάζεται. Δεν μπαίνει στον
// χάρτη: είναι καμπάνια, όχι απάντηση σε αναζήτηση. Τα αποτελέσματα της
// έρευνας δεν έχουν σελίδα· τα διαβάζει ο ιδιοκτήτης από τη βάση.
//
// ΤΑ ΛΟΓΙΑ ΓΙΑ ΤΗ ΔΟΚΙΜΗ έρχονται από το billingWords (`SURVEY_TRIAL_WORDS`)
// εδώ, στον διακομιστή· περνούν ως ιδιότητες, γιατί το billingWords δεν
// φορτώνεται στον περιηγητή (τραβά τον έμπορο και το node:crypto). Το ίδιο
// και τα ποσά των επιλογών (lib/erevna/money.ts, από το PLANS).
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { SURVEY_TRIAL_WORDS } from '@/lib/legal/billingWords';
import { organizationNode, ORG_REF } from '@/lib/seo/organization';
import { JsonLd } from '../PublicChrome';
import { publicMetadata } from '../publicMetadata';
import { spendOptions, wtpOptions } from '@/lib/erevna/money';
import { Survey } from '../ana/lazy';

export const EREVNA_PATH = '/erevna';

const TITLE = 'Έρευνα ιδιοκτητών: τι σε δυσκολεύει με τα ακίνητά σου';
const DESC = 'Τρία λεπτά για ιδιοκτήτες, διαχειριστές και ενοικιαστές. Πες μας πώς χειρίζεσαι σήμερα φόρους, ενοίκια και δηλώσεις. Ως ευχαριστώ, μεγαλύτερη δοκιμή στο PROPERWISE.';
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
      <Survey words={{ gift: w.gift, emailAsk: w.emailAsk, done: w.done, cta: w.cta, once: w.once }} money={{ spend: spendOptions(), wtp: wtpOptions(), wtpSmall: wtpOptions(true) }} />
    </>
  );
}

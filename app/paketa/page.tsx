// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΠΕΡΙΛΑΜΒΑΝΕΙ ΚΑΘΕ ΠΑΚΕΤΟ — Η ΔΗΜΟΣΙΑ ΣΕΛΙΔΑ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Ο πίνακας των δεκαέξι γραμμών ζούσε ανοιχτός μέσα στις
// Ρυθμίσεις, κάτω από τον τιμοκατάλογο. Ο συνδρομητής που μπήκε για να αλλάξει
// τη διεύθυνση τιμολόγησής του κυλούσε από πάνω του κάθε φορά, για μια
// πληροφορία που διαβάζεται ΜΙΑ φορά στη ζωή του λογαριασμού.
//
// Και ήταν κλειδωμένος πίσω από τη σύνδεση. «Τι παίρνω με τι» είναι η πρώτη
// ερώτηση που κάνει και ο επισκέπτης που δεν έχει ακόμη λογαριασμό: η απάντηση
// δεν έπρεπε να χρειάζεται εγγραφή, ούτε να λείπει από τις μηχανές αναζήτησης.
//
// ΚΑΜΙΑ ΤΙΜΗ ΓΡΑΜΜΕΝΗ ΕΔΩ. Οι τιμές ζουν στο `lib/billing/plans` και ο πίνακας
// τις ΔΙΑΒΑΖΕΙ από εκεί, όπως και οι κάρτες της αρχικής: δύο σελίδες με τιμές
// που διαβάζουν την ίδια πηγή δεν μπορούν να διαφωνήσουν. Χωρίς τιμή και
// χωρίς κουμπί, η σελίδα απαντούσε «τι παίρνω» και έστελνε τον επισκέπτη
// αλλού για το «πόσο» και για το «πώς ξεκινώ».
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { PLANS, PLAN_ORDER, RECOMMENDED_PLAN, type PlanId } from '@/lib/billing/plans';
import { PLAN_FEATURES } from '@/lib/billing/planFeatures';
import { TRIAL_OFFER_SHORT } from '@/lib/billing/trialOffer';
import { billingWords, PRICES_VAT, CANCEL_ANYTIME, BILLING_FACTS_TITLE } from '@/lib/legal/billingWords';
import { BillingFacts } from '@/components/BillingFacts';
import { PublicHeader, PublicFooter, JsonLd, WRAP, WRAP_PAD } from '../PublicChrome';
import { publicMetadata } from '../publicMetadata';
import { shareImage } from '../og/share';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumbs';
import { organizationNode, pageNode } from '@/lib/seo/organization';
import { PlanMatrix } from '@/components/PlanMatrix';
import PropertyPricing, { type PlanWords } from '@/components/PropertyPricing';
import { aiLimitsFor } from '@/lib/billing/aiLimits';
import { FaqList } from '../LandingParts';
import { PRICING_FAQ, PRICING_FREE_DESC, HOME_FAQ_TITLE } from '../landingContent';
import { ANNUAL_PAID_MONTHS, chargeNoteFor } from '@/lib/billing/pricing';
import { ANNUAL_PILL, PER_PROPERTY_CHARGE } from '@/lib/legal/billingWords';
import { ASSISTANT_TO } from '@/lib/assistant/identity';
import { PaymentsBadge } from './PaymentsBadge';
import Link from 'next/link';
import { SYGKRISI_PATH, SYGKRISI_LABEL } from '../sygkrisi-excel-myaade/path';

// Η ΛΕΞΗ ΠΟΥ ΨΑΧΝΕΙ Ο ΚΟΣΜΟΣ ΜΠΡΟΣΤΑ (έλεγχος SEO 14/12/2026). Ο τίτλος έλεγε
// «Τι περιλαμβάνει κάθε πακέτο» χωρίς τη λέξη «τιμές», που είναι το ερώτημα
// («properwise τιμές»). Η ετήσια δεν μπαίνει εδώ: δεν ισχύει ίδια για κάθε πακέτο
// (ANNUAL_AS_MONTHS, billingWords) και η πρόταση με τα ονόματα δεν χωρά.
const TITLE = 'Τιμές και πακέτα για ιδιοκτήτες ακινήτων · PROPERWISE';
// Το «Χωρίς εγγραφή» ταίριαζε σε υπολογιστή, όχι σε σελίδα τιμών.
const DESC =
  `Τιμές και δυνατότητες πακέτων: ερωτήσεις ${ASSISTANT_TO}, σάρωση εγγράφων, εξαγωγή Ε2, λογιστικό ημερολόγιο και διαχείριση χαρτοφυλακίου.`;
const PATH = '/paketa';
const URL = siteUrl(PATH);

// Απόλυτος τίτλος (publicMetadata): το TITLE έχει ήδη το «· PROPERWISE», οπότε
// το πρότυπο της ρίζας (`%s · PROPERWISE`) θα το πρόσθετε δεύτερη φορά.
export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('paketa') });

// Μόνο όσα δείχνει η κάρτα φτάνουν στον περιηγητή, όχι ολόκληρο το PLANS.
const PLAN_WORDS = Object.fromEntries(PLAN_ORDER.map(id => [id, { name: PLANS[id].name, tagline: PLANS[id].tagline, features: PLAN_FEATURES[id] }])) as unknown as Record<PlanId, PlanWords>;

export default function Page() {
  // ═══ ΜΙΑ ΑΛΗΘΕΙΑ ΓΙΑ ΤΗ ΧΡΕΩΣΗ ΣΤΗΝ ΙΔΙΑ ΟΘΟΝΗ (αξιολόγηση persona, 14/12/2026) ═══
  // Κάτω από τον υπολογιστή καθόταν πάντα μια γραμμή χρέωσης («Σήμερα χρεώνεται
  // μόνο η βασική τιμή»), λίγο πιο κάτω το `firstCharge` («δεν γίνεται καμία
  // χρέωση»). Η γραμμή χρέωσης ισχύει μόνο με ανοιχτό ταμείο· όσο η χρέωση δεν
  // έχει ενεργοποιηθεί (NOT_LIVE), κάτω από τις τιμές μπαίνει η ειδοποίηση του
  // τιμοκαταλόγου, που υπάρχει γι' αυτή τη θέση. Με ανοιχτό ταμείο λέγεται το
  // `PER_PROPERTY_CHARGE` (πότε χρεώνονται τα επιπλέον ακίνητα), μόνο όταν η
  // χρέωση ανά ακίνητο τρέχει (`PER_PROPERTY_BILLING_LIVE`).
  const words = billingWords();
  const chargeNote = chargeNoteFor(words, PER_PROPERTY_CHARGE);
  return (
    // `pub-root`: η παλέτα της αρχικής και εδώ (globals.css). Ο επισκέπτης
    // φτάνει από το «Τιμές» της αρχικής και δεν πρέπει να αλλάζει χρώμα.
    <div className="pub-root min-h-dvh" data-mode="dark">
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          organizationNode(),
          { ...pageNode('WebPage', URL, 'el'), name: TITLE, description: DESC },
          breadcrumbJsonLd([{ name: 'Πακέτα', path: PATH }]),
        ],
      }} />
      <PublicHeader current="paketa" />
      {/* Ιδια δομή κεφαλίδας με τα δωρεάν εργαλεία: μάτι, τίτλος πρώτου
          επιπέδου, μία γραμμή υπόσχεσης. Δύο δημόσιες σελίδες με την ίδια
          δουλειά δεν επιτρέπεται να έχουν δύο διατάξεις. */}
      <main style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        {/* ═══ ΕΠΑΝΑΣΧΕΔΙΑΣΗ 10/12/2026 («όχι κορυφαία, πολύ πυκνά») ═════════════
            Από πάνω προς τα κάτω: τίτλος και διακόπτης κύκλου, τέσσερις κάρτες,
            υπολογιστής, η πλήρης σύγκριση κλειστή, δοκιμή και χρέωση, ερωτήσεις.
            Κάθε αριθμός από το PLANS, το pricing.ts και το aiLimits· κάθε λέξη
            χρέωσης από το billingWords. */}
        <header className="pp-head">
          <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em', lineHeight: 1.1, margin: 0 }}>Τιμές</h1>
          <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '12px 0 0' }}>Από ένα ακίνητο ως μεγάλα χαρτοφυλάκια.</p>
        </header>
        <PropertyPricing annualPill={ANNUAL_PILL(12 - ANNUAL_PAID_MONTHS)} chargeNote={chargeNote} noaOwner={aiLimitsFor('owner').perMonth} copy={PLAN_WORDS} freeDesc={PRICING_FREE_DESC} />
        <details className="pp-compare">
          <summary>Σύγκριση όλων των δυνατοτήτων</summary>
          <PlanMatrix recommended={RECOMMENDED_PLAN} headingLevel={3} compact />
        </details>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'clamp(14px,2vw,22px)' }}><PaymentsBadge /></div>
        <BillingFacts title={BILLING_FACTS_TITLE} items={[TRIAL_OFFER_SHORT, words.firstCharge, `${PRICES_VAT} ${CANCEL_ANYTIME}`, words.moneyBack]} />
        <section className="pp-faq" aria-labelledby="pp-faq-t">
          <h2 id="pp-faq-t" className="pp-h2">{HOME_FAQ_TITLE}</h2>
          <FaqList list={PRICING_FAQ} />
          {/* Η ερώτηση πριν από την τιμή (14/12/2026): η σύγκριση με τα εργαλεία που
              έχει ήδη ο ιδιοκτήτης, app/sygkrisi-excel-myaade/view.tsx. Μόνο ο
              σύνδεσμος, χωρίς πρόταση γύρω του: η οθόνη έχει προϋπολογισμό λέξεων. */}
          {/* Ο σύνδεσμος στέκεται μόνος του, όχι μέσα σε πρόταση: θέλει στόχο αφής
              44 εικονοστοιχείων (e2e-rendered, «στόχος < 44»). Ο HubLink είναι για
              συνδέσμους μέσα σε κείμενο, γι' αυτό εδώ ο ίδιος σύνδεσμος με ύψος. */}
          <p style={{ fontSize: 15, lineHeight: 1.6, margin: '20px 0 0' }}>
            <Link href={SYGKRISI_PATH} className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>{SYGKRISI_LABEL}</Link>
          </p>
        </section>
      </main>
      <PublicFooter entry="pricing" />
    </div>
  );
}

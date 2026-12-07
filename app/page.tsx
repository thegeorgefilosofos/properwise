import { BrandLogo } from '@/components/BrandMark';
import Link from 'next/link';
import { PLANS, TRIAL_DAYS } from '@/lib/billing/plans';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { fe } from '@/lib/core/format';
import { SITE, PRODUCT_NAME, PRODUCT_TAGLINE, SHARE_IMAGE, HOME_TITLE, HOME_TITLE_LINES } from '@/lib/core/site';
import { appNode, organizationNode, websiteNode } from '@/lib/seo/organization';
import { billingWords, PRICES_VAT, NO_COMMITMENT, TRIAL_LINE } from '@/lib/legal/billingWords';
import { ASSISTANT_NAME } from '@/lib/assistant/identity';
import { createClient } from '@/lib/supabase/server';
import FaqMore from './FaqMore';
import { FaqPlus } from './FaqPlus';
import { PublicFooter, PublicNav, JsonLd } from './PublicChrome';
import { T } from '@/components/tokens';
import { hy } from '@/components/Hyphen';
import { RENTAL_TAX_BRACKETS_2026 } from '@/lib/billing/greekTax';
import { ratePct } from '@/app/odigos/taxText';
import { ACCENT, TEXT, LINE, PANEL, CARD_GAP, wrap } from './landingKit'
import {
  FAQ_VISIBLE, FAQ, faqForSchema, LANDING_PLANS, FEATURED_PLAN, SECURITY,
  HOME_KICKER, HOME_AUDIENCES, HOME_STACK, HOME_AUTO, HOME_AUTO_TITLE, HOME_FEATURES, HOME_ONLY, HOME_ONLY_TITLE, HOME_CLOSE,
} from './landingContent'
import { FaqList, SectionHead } from './LandingParts'
import { LandingStyles } from './LandingStyles'
import { HomeStyles } from './HomeStyles'
import HomeDepth from './HomeDepth'
import {
  Phone, HeroScreen, HeroFloats, E9Screen, TaxScreen, AccountantScreen, TenantScreen, ManagerScreen,
  AudienceFloats, StackLayers, FeatureFloat, Icon, I,
} from './HomeScreens'
import { languageAlternates } from '@/lib/i18n/paths'

// ═══════════════════════════════════════════════════════════════════════════
// Landing (νέα σχεδίαση 06/12/2026). Μία ιδέα στην πρώτη οθόνη: το Ε9 γίνεται
// ακίνητα, φόροι και προθεσμίες, με την εφαρμογή σε τηλέφωνο που έχει βάθος
// (CSS 3D, κανένα πακέτο). Από κάτω τέσσερις ενότητες με οθόνη η καθεμία, το
// «όσα δεν βρήκαμε αλλού» με τη ζώνη μετρήσεων, η τιμή με μια ματιά, οι συχνές
// ερωτήσεις και το κλείσιμο. Φωτεινή από προεπιλογή, σκούρα με τον διακόπτη
// της κεφαλίδας (lib/core/pubMode.ts). Server component· οι μόνοι πελάτες είναι
// ο διακόπτης, το βάθος (HomeDepth) και το «Περισσότερες ερωτήσεις».
// ═══════════════════════════════════════════════════════════════════════════

// ΤΟ ΣΗΜΑ ΣΤΟΝ ΤΙΤΛΟ: Η ΑΝΑΖΗΤΗΣΗ ΝΙΚΑΕΙ ΤΟ ΠΑΡΑΘΥΡΟ.
// Ο τίτλος της αρχικής είναι η πιο ισχυρή δήλωση μάρκας στη Google — τον βλέπει
// ΚΑΘΕ αναζητητής. Γι' αυτό μπαίνει το σήμα, ως κατάληξη μέσω του προτύπου της
// ρίζας (`%s · PROPERWISE`): keyword μπροστά, σήμα μία φορά.
//
// Το κόστος είναι μικρό και συνειδητό: στο παράθυρο της εγκατεστημένης
// εφαρμογής (manifest name + τίτλος) το σήμα εμφανίζεται δύο φορές — αλλά αυτό
// το βλέπουν μόνο όσοι έχουν εγκαταστήσει το PWA, ελάχιστοι έναντι όλων όσων
// ψάχνουν στη Google. Η «διαχείριση ακινήτων» ΔΕΝ διπλασιάζεται πια (ζει μόνο
// στον τίτλο, όχι στο manifest name), οπότε το παλιό «διπλό» έχει μαλακώσει.
// Η κάρτα κοινοποίησης κρατά το ρητό `OG_TITLE` με το σήμα μπροστά.
const TAB_TITLE = HOME_TITLE;
const OG_TITLE = `${PRODUCT_NAME} · ${TAB_TITLE}`;
// ΕΝΑ ΣΥΝΘΗΜΑ, ΚΑΤΩ ΑΠΟ 155 ΧΑΡΑΚΤΗΡΕΣ. Ηταν ~220 (κοβόταν στη Google) και
// υποσχόταν φωνή που δεν δουλεύει σε κάθε περιηγητή. Ξεκινά από το PRODUCT_TAGLINE
// που λένε ήδη το manifest και η εικόνα κοινοποίησης.
const OG_DESC = `${PRODUCT_TAGLINE} Σάρωσε έναν λογαριασμό και καταχωρείται μόνος του.`;

export const metadata = {
  // Το `metadataBase` έφυγε από εδώ: ζει στη ρίζα και ισχύει για κάθε σελίδα.
  // Ο τίτλος γράφεται ΑΠΟΛΥΤΟΣ με το σήμα ρητά στο τέλος. Το πρότυπο της ρίζας
  // (`%s · PROPERWISE`) εφαρμόζεται σε άλλες σελίδες (π.χ. «Σύνδεση · PROPERWISE»),
  // αλλά στην αρχική ΔΕΝ έβγαινε ζωντανά — ο τίτλος έμενε χωρίς μάρκα. Το κάνουμε
  // ρητό εδώ ώστε η αρχική να δηλώνει το σήμα ΑΚΡΙΒΩΣ μία φορά στη Google.
  title: { absolute: `${TAB_TITLE} · ${PRODUCT_NAME}` },
  description: OG_DESC,
  alternates: { canonical: SITE, languages: languageAlternates('/') ?? undefined },
  // Η ΕΙΚΟΝΑ ΞΑΝΑΓΡΑΦΕΤΑΙ ΕΔΩ. Ο δικός μας `openGraph` ΑΝΤΙΚΑΘΙΣΤΑ ολόκληρο
  // το αντίστοιχο της ρίζας, δεν το συμπληρώνει: χωρίς `images` η αρχική ήταν
  // η μόνη σελίδα χωρίς og:image και κάθε κοινοποίηση του properwise.gr έβγαινε
  // χωρίς εικόνα (28.09.2026, το βράδυ πριν την πρώτη ανάρτηση).
  openGraph: { title: OG_TITLE, description: OG_DESC, url: SITE, type: 'website', locale: 'el_GR', alternateLocale: ['en_US'], siteName: 'PROPERWISE', images: [SHARE_IMAGE] },
  twitter: { card: 'summary_large_image', title: OG_TITLE, description: OG_DESC, images: [SHARE_IMAGE] },
};

// ΓΙΑΤΙ ΕΦΥΓΕ Η ΤΑΙΝΙΑ ΔΥΝΑΤΟΤΗΤΩΝ: εννέα ετικέτες κεφαλαία που κυλούσαν στο κάτω
// άκρο του hero και οι εννέα έλεγαν κάτι που η σελίδα λέει ήδη πιο κάτω με
// ολοκληρωμένη πρόταση. Ήταν το πιο «σούπερ μάρκετ» στοιχείο της σελίδας: πολλά
// σήματα, μηδέν νέα πληροφορία, ακριβώς στο σημείο όπου ο επισκέπτης πρέπει να
// κοιτάξει το προϊόν. Η πρώτη οθόνη κερδίζει και ησυχία και ύψος.

// ΓΙΑΤΙ ΤΕΣΣΕΡΑ ΝΟΥΜΕΡΑ ΚΑΙ ΟΧΙ ΛΕΞΕΙΣ: η προηγούμενη εκδοχή έβαζε στη θέση του
// μεγάλου αριθμού τις λέξεις «Δάνεια» και «ΕΕ». Μια ζώνη μετρήσεων που δεν μετρά
// τίποτα ακυρώνει τον ίδιο της τον σκοπό: ο επισκέπτης μαθαίνει να την προσπερνά.
// Τώρα και τα τέσσερα είναι ελέγξιμα μεγέθη, με τη μονάδα δίπλα στο νούμερο.
// Η δήλωση για ΕΕ και GDPR έφυγε από εδώ: λεγόταν ήδη πέντε φορές στη σελίδα και
// έχει τη θέση της στην ενότητα Ασφάλεια, όπου συνοδεύεται από απόδειξη.
//
// ΤΕΣΣΕΡΑ ΝΟΥΜΕΡΑ ΙΔΙΟΥ ΒΑΡΟΥΣ. Το τέταρτο κελί έγραφε «2026» με μονάδα
// «φορολογία»: τέσσερα ψηφία δίπλα σε μονοψήφια, δηλαδή ένα κελί που τραβούσε
// τριπλάσιο βλέμμα από τα άλλα τρία — και, χειρότερα, χρονολογία στη θέση
// μέτρησης. Τα κλιμάκια της κλίμακας ενοικίων ΕΙΝΑΙ μέτρηση, τη λέει το
// lib/billing/greekTax.ts και η χρονιά ζει εκεί που ανήκει: μέσα στη λεζάντα.
// Τώρα και τα τέσσερα είναι μονοψήφια ή διψήφια και ζυγίζουν το ίδιο.
//
// ΚΑΘΕ ΝΟΥΜΕΡΟ ΕΧΕΙ ΠΗΓΗ ΜΕΣΑ ΣΤΟΝ ΚΩΔΙΚΑ ΚΑΙ ΤΗ ΦΥΛΑΕΙ ΦΡΟΥΡΟΣ.
// 7  → DOC_TYPES χωρίς το «other»            (lib/billing/documents.ts)
// 11 → PROVIDERS                              (lib/energy/catalogue.ts)
// 8  → ασφαλιστικές με διαβασμένη σελίδα, η μάρκα στη μητρική της (READ_INSURERS,
//      app/dashboard/components/insurance/catalog.ts). Έγραφε 16, γιατί μετρούσε
//      κάθε εταιρεία του καταλόγου με διεύθυνση: το Anytime της Interamerican,
//      τη Magenta, που πουλά τα προγράμματα της Hellas Direct
//      (https://www.magentainsurance.gr/home, 12/10/2026) και έξι εταιρείες που η
//      σελίδα τους δεν διαβάστηκε και δεν έχουν κανένα πρόγραμμα να διαλέξεις.
// 4  → RENTAL_TAX_BRACKETS_2026               (lib/billing/greekTax.ts)
// Ο scripts/guard-landing-stats.mjs τα ξαναμετρά. Όποιος προσθέσει πάροχο και
// ξεχάσει τη σελίδα, θα βρει κόκκινο πριν φτάσει στον επισκέπτη.
//
// ΟΙ ΛΕΖΑΝΤΕΣ ΓΡΑΦΤΗΚΑΝ ΜΕ ΜΕΤΡΟ, ΟΧΙ ΜΕ ΤΟ ΜΑΤΙ. Ήταν 74 ως 87 χαρακτήρες και
// έβγαιναν τρεις και τέσσερις γραμμές ανάκατα: δύο κελιά τέσσερις, δύο τρεις.
// Το κελί αφήνει περίπου τριάντα χαρακτήρες στη γραμμή στα 1440, οπότε το όριο
// για δύο γραμμές είναι ΕΞΗΝΤΑ. Και οι τέσσερις κάθονται ανάμεσα σε 43 και 55:
// δύο γραμμές παντού. Ο φρουρός κρατά το όριο· όποιος γράψει μακρύτερα θα βρει
// κόκκινο.
//
// ΤΑ ΠΟΣΟΣΤΑ ΤΗΣ ΚΛΙΜΑΚΑΣ ΔΕΝ ΑΠΑΡΙΘΜΟΥΝΤΑΙ ΠΙΑ. Η λεζάντα έγραφε «15, 25, 35
// και 45%»: τέσσερα νούμερα ακριβώς κάτω από το νούμερο «4», δηλαδή πέντε
// αριθμοί σε ένα κελί που έχει έναν. Ο επισκέπτης δεν χρειάζεται τα ενδιάμεσα
// σκαλιά για να καταλάβει το εύρος και τα δύο άκρα το λένε ολόκληρο. Η λέξη
// «φόρου» μπήκε στη μονάδα, γιατί χωρίς αυτήν το «κλιμάκια ενοικίων» διαβάζεται
// σαν κλίμακα τιμών ενοικίασης — που είναι άλλο πράγμα και δεν το έχουμε.
//
// ΚΑΙ ΣΤΑΜΑΤΗΣΕ ΣΤΑ ΔΕΚΑΤΕΣΣΕΡΑ ΓΡΑΜΜΑΤΑ, ΟΧΙ ΣΤΑ ΕΙΚΟΣΙΤΡΙΑ. Πρώτη γραφή ήταν
// «κλιμάκια φόρου ενοικίων». Στα 390 η ζώνη γίνεται δύο στήλες των 138px, όπου
// χωρούν δεκαέξι κεφαλαία γράμματα· τα εικοσιτρία έπιαναν δεύτερη γραμμή. Και
// επειδή οι τρεις σειρές του κελιού είναι subgrid, η δεύτερη γραμμή ΔΕΝ έμενε
// στο τέταρτο κελί: ψήλωνε τη σειρά και στα τέσσερα, αφήνοντας κενό κάτω από
// τις τρεις κοντές μονάδες. Μετρημένο σε Chromium στα 430, 390 και 360. Η λέξη
// «ενοίκια» κατέβηκε στη λεζάντα, όπου δεν κοστίζει τίποτα.
// (21/10/2026: από τα 440 και κάτω η ζώνη έγινε μία στήλη, βλ. LandingStyles·
// το όριο των δεκαέξι γραμμάτων ισχύει πια για τις δύο στήλες ως τα 1.024.)
//
// ΚΑΙ ΚΑΘΕ ΛΕΖΑΝΤΑ ΛΕΕΙ ΑΠΟ ΠΟΥ. Το «με πρόσφατο έλεγχο» δεν έλεγε πότε, ενώ
// η οθόνη των παρόχων τυπώνει τον μήνα (data/price-sources.json)· η κλίμακα
// παίρνει τον νόμο της. Η πρώτη λεζάντα ήταν η μόνη τρίστιχη στα 1440. Τα
// άκρα της κλίμακας βγαίνουν από τα κλιμάκια που υπολογίζουν· το πλήθος το
// ελέγχει απέναντί τους το guard-landing-stats. Το εύρος της κλίμακας και ο
// αριθμός του νόμου δένονται με αδιάσπαστα κενά: στη μία στήλη του τηλεφώνου
// το «ως» έμενε στο τέλος της γραμμής και το ανώτατο ποσοστό κατέβαινε μόνο του.
const SCALE_LOW = ratePct(RENTAL_TAX_BRACKETS_2026[0].rate);
const SCALE_HIGH = ratePct(RENTAL_TAX_BRACKETS_2026[RENTAL_TAX_BRACKETS_2026.length - 1].rate);
const STATS = [
  { n: '7',  u: 'είδη εγγράφων',           l: 'Λογαριασμοί, μισθωτήρια, κρατικά έγγραφα.' },
  { n: '13', u: 'πάροχοι ρεύματος',        l: 'Τα τιμολόγιά τους, με τον μήνα του τελευταίου ελέγχου.' },
  { n: '8',  u: 'ασφαλιστικές',            l: 'Κατοικία και επαγγελματική στέγη, σύγκριση ανά κάλυψη.' },
  // Το πλήθος από την ίδια κλίμακα που δίνει τα άκρα, όχι γραμμένο με το χέρι
  // (αξιολόγηση σχεδίασης 3). Ο guard-landing-stats δέχεται εδώ μόνο αυτή τη μορφή.
  { n: String(RENTAL_TAX_BRACKETS_2026.length), u: 'κλιμάκια φόρου',          l: `Στα ενοίκια, ${SCALE_LOW} ως ${SCALE_HIGH} (ν. 5246/2025).` },
];

/** Η οθόνη κάθε ενότητας, με τη σειρά του HOME_FEATURES. */
const SCREENS = [E9Screen, TaxScreen, AccountantScreen] as const;

export default async function Landing() {
  // Η συνεδρία χρησιμοποιείται ΜΟΝΟ για να γράφει το κουμπί «Πίνακας» αντί για
  // «Σύνδεση». Είναι καλλωπισμός — και δεν επιτρέπεται να ρίχνει τη δημόσια
  // αρχική σελίδα. Χωρίς αυτό το try, μια στιγμιαία αστοχία του Supabase (ή μια
  // λάθος μεταβλητή περιβάλλοντος στο build) εμφανίζει «Κάτι πήγε στραβά» σε
  // κάθε επισκέπτη, τη στιγμή που τους δείχνουμε το προϊόν για πρώτη φορά.
  let loggedIn = false;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    loggedIn = !!user;
  } catch { /* ο επισκέπτης βλέπει απλώς «Σύνδεση» */ }
  const { pricingNotice } = billingWords();
  const signupHref = withSignupEntry('/signup', 'home');
  // Η ΤΙΜΗ ΑΠΟ ΤΟΝ ΚΑΤΑΛΟΓΟ. Τα τέσσερα πακέτα της αρχικής, με τιμή και
  // υπότιτλο από το lib/billing/plans.ts· το φθηνότερο πληρωμένο δίνει το «από».
  const plans = LANDING_PLANS.map(id => PLANS[id]);
  const fromPrice = Math.min(...plans.map(p => p.priceMonthly).filter(n => n > 0));
  const arrow = <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
  const tick = <span className="hm-tick"><Icon d={I.check} size={12} /></span>;

  return (
    <div className="lp-root hm-root min-h-dvh" data-mode="dark" style={{ color: TEXT, fontFamily: T.font.sans, overflowX: 'clip', position: 'relative' }}>

      <LandingStyles />
      <HomeStyles />
      <HomeDepth />

      <a href="#main" className="skip-link">Μετάβαση στο περιεχόμενο</a>

      <div className="lp-readbar" aria-hidden="true" />

      {/* ── Nav ── */}
      <header className="lp-head" style={{ position: 'sticky', top: 0, zIndex: 50, paddingTop: 'env(safe-area-inset-top, 0px)', background: 'color-mix(in srgb, var(--bg-base) 78%, transparent)', borderBottom: `1px solid ${LINE}` }}>
        {/* ΚΕΝΟ 12, ΟΧΙ 16. Στα 320 το «Δοκιμή», με το δικό του περιθώριο από το
            «Είσοδος», έβγαινε τρία εικονοστοιχεία έξω από την οθόνη. */}
        <nav style={{ ...wrap, height: 64, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
            <BrandLogo />
          </div>
          <PublicNav signedIn={loggedIn && (
            <Link href="/dashboard" className="lp-cta lp-primary" style={{ textDecoration: 'none', fontSize: 14, fontWeight: 700, padding: '9px 18px', borderRadius: T.radius.pill, whiteSpace: 'nowrap' }}>Ο πίνακάς σου</Link>
          )} />
        </nav>
      </header>

      <main id="main">{hy(<>

      {/* ── HERO: ΜΙΑ ΙΔΕΑ, ΤΡΕΙΣ ΑΝΑΓΝΩΣΤΕΣ ─────────────────────────────────
          Ο τίτλος μένει ένας (SEO). Ο επιλογέας Ιδιοκτήτης / Ενοικιαστής /
          Διαχειριστής αλλάζει υπότιτλο, οθόνη και πλωτά δελτία ΧΩΡΙΣ JavaScript:
          τρία κουμπιά επιλογής και `:has()` στο HomeStyles. Και οι τρεις εκδοχές
          είναι στο HTML, οπότε τις διαβάζουν και οι μηχανές. */}
      <section className="hm-hero">
        <div className="hm-hero-in" style={wrap}>
          <div className="hm-hero-text">
            <p className="hm-kicker hm-rise"><i aria-hidden="true" />{HOME_KICKER}</p>
            <fieldset className="hm-aud hm-rise">
              <legend className="sr-only">Είμαι</legend>
              {HOME_AUDIENCES.map((x, i) => (
                <label key={x.id} className="hm-aud-opt">
                  <input type="radio" name="hm-aud" value={x.id} id={`hm-aud-${x.id}`} defaultChecked={i === 0} />
                  <span>{x.label}</span>
                </label>
              ))}
            </fieldset>
            <h1 className="hm-h1 hm-rise">
              <span>{HOME_TITLE_LINES[0]}</span>{' '}
              <span className="hm-h1-accent">{HOME_TITLE_LINES[1]}</span>
            </h1>
            {HOME_AUDIENCES.map(x => (
              <p key={x.id} className={`hm-lede hm-rise-2 hm-for hm-for-${x.id}`} data-nohy="">{x.lede}</p>
            ))}
            <div className="hm-ctas hm-rise-3">
              {loggedIn ? (
                <Link href="/dashboard" className="hm-cta">Άνοιξε τον πίνακά σου{arrow}</Link>
              ) : (<>
                {/* ΕΝΑ ΚΟΥΜΠΙ, ΜΙΑ ΛΕΞΗ. Η δοκιμή με τις λέξεις και τις ημέρες
                    του billingWords.ts (`TRIAL_LINE`, `TRIAL_DAYS`). */}
                <Link href={signupHref} className="hm-cta">Ξεκίνα{arrow}</Link>
                <span className="hm-cta-note">{TRIAL_LINE.many.replace('{n}', String(TRIAL_DAYS))}</span>
              </>)}
            </div>
            {/* Δύο εγγυήσεις κάτω από το κουμπί, από τις πηγές τους: πού ζουν τα
                δεδομένα (SECURITY) και η δέσμευση (billingWords.ts). */}
            <ul className="hm-trust hm-rise-3">
              <li>{tick}{SECURITY[3].t}</li>
              <li>{tick}{NO_COMMITMENT.replace(/\.$/, '')}</li>
            </ul>
          </div>
          <div className="hm-stage">
            {HOME_AUDIENCES.map(x => {
              const [Screen, floats] = x.id === 'tenant' ? [TenantScreen, <AudienceFloats key="f" who="tenant" />]
                : x.id === 'manager' ? [ManagerScreen, <AudienceFloats key="f" who="manager" />] : [HeroScreen, <HeroFloats key="f" />];
              return <div key={x.id} className={`hm-for hm-for-${x.id}`}><Phone label={x.screen} floats={floats}><Screen /></Phone></div>;
            })}
          </div>
        </div>
      </section>

      {/* ── Η ΣΤΙΓΜΗ ΣΕ ΒΑΘΟΣ: ΤΕΣΣΕΡΑ ΕΠΙΠΕΔΑ ΠΟΥ ΔΕΝΟΥΝ ΣΤΗΝ ΚΥΛΙΣΗ ───────────
          Ισομετρική στοίβα σε CSS 3D. Το HomeDepth γράφει πόσο κοντά στο κέντρο
          της οθόνης είναι (`--hm-open`)· με μειωμένη κίνηση μένει δεμένη. */}
      <section id="pos-leitourgei" className="hm-sec lp-reveal" style={{ scrollMarginTop: 72 }}>
        <div className="hm-stack-wrap" style={wrap} data-depth="stack">
          <div>
            <h2 className="hm-h2">{HOME_STACK.h}</h2>
            <ol className="hm-steps">
              {HOME_STACK.layers.map(x => <li key={x.t}><b>{x.t}</b><span>{x.d}</span></li>)}
            </ol>
          </div>
          <div className="hm-stack-stage" aria-hidden="true">
            <div className="hm-stack" data-nohy=""><StackLayers /></div>
            <div className="hm-stack-floor" />
          </div>
        </div>
      </section>

      {/* ── ΑΥΤΟΜΑΤΙΣΜΟΙ: ΤΙ ΤΡΕΧΕΙ ΜΟΝΟ ΤΟΥ ─────────────────────────────────
          Μόνο ό,τι τρέχει σήμερα, με την πηγή του στο landingContent· ό,τι δεν
          έχει ανοίξει γράφει «Έρχεται». */}
      <section className="hm-sec lp-reveal">
        <div style={wrap}>
          <h2 className="hm-h2">{HOME_AUTO_TITLE}</h2>
          <ul className="hm-auto">
            {HOME_AUTO.map(x => (
              <li key={x.t}>
                <span className="hm-auto-ico"><Icon d={I[x.icon]} size={20} /></span>
                <b>{x.t}</b><span>{x.d}</span>
                <em className={x.soon ? 'hm-state hm-state-soon' : 'hm-state'}>{x.soon ? 'Έρχεται' : 'Τρέχει'}</em>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── ΤΡΕΙΣ ΕΝΟΤΗΤΕΣ, ΜΙΑ ΙΔΕΑ Η ΚΑΘΕΜΙΑ, ΜΕ ΟΘΟΝΗ ─────────────────────── */}
      {HOME_FEATURES.map((f, i) => {
        const Screen = SCREENS[i];
        return (
          <section key={f.over} className="hm-sec lp-reveal">
            <div className={i % 2 ? 'hm-feat hm-feat-flip' : 'hm-feat'} style={wrap}>
              <div className="hm-feat-text">
                <p className="hm-over"><span>{String(i + 1).padStart(2, '0')}</span>{f.over}</p>
                <h2 className="hm-h2">{f.h}</h2>
                <p className="hm-p">{f.p}</p>
                {f.more && <Link href={f.more[0]} className="hm-link">{f.more[1]}{arrow}</Link>}
              </div>
              <div className={`hm-plate hm-tone-${i + 1}`}>
                <Phone size="md" label={f.screen} floats={<FeatureFloat i={i} />}><Screen /></Phone>
              </div>
            </div>
          </section>
        );
      })}

      {/* ── ΧΤΙΣΜΕΝΟ ΓΙΑ ΤΗΝ ΕΛΛΑΔΑ, ΜΕ ΑΠΟΔΕΙΞΗ ──────────────────────────────
          Τέσσερα πράγματα που κάνει η εφαρμογή σήμερα. Από κάτω η ζώνη
          μετρήσεων (STATS), που ο guard-landing-stats ξαναμετρά από τους
          καταλόγους της. */}
      <section className="hm-sec lp-reveal">
        <div style={wrap}>
          <div className="hm-only">
            <h2 className="hm-h2" style={{ marginBottom: 0 }}>{HOME_ONLY_TITLE}</h2>
            <ul className="hm-only-grid">
              {HOME_ONLY.map(x => <li key={x.t}><span><Icon d={I[x.icon]} size={20} /></span><div><b>{x.t}</b><p>{x.d}</p></div></li>)}
            </ul>
            <div className="lp-stats" data-nohy="" style={{ gap: CARD_GAP }}>
              {STATS.map((s, i) => (
                <div key={i} className="lp-stat" style={{ background: PANEL, border: `1px solid ${LINE}`, borderRadius: T.radius.card }}>
                  <div className="lp-stat-n">{s.n}</div>
                  <div className="lp-stat-u">{s.u}</div>
                  <p className="lp-stat-l">{s.l}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Η ΤΙΜΗ ΜΕ ΜΙΑ ΜΑΤΙΑ ───────────────────────────────────────────────
          Τιμές, ονόματα και υπότιτλοι από το PLANS. Ο αναλυτικός πίνακας ζει
          στο /paketa· εδώ μόνο το «από πόσο» και τα τέσσερα σκαλιά. */}
      <section id="pricing" className="hm-sec lp-reveal">
        <div className="hm-price" style={wrap}>
          <div>
            <h2 className="hm-h2">{`Από ${fe(fromPrice)} τον μήνα`}</h2>
            <p className="hm-p">{`«${PLANS.free.name}»: ${PLANS.free.tagline.toLowerCase()}. Για περισσότερα ακίνητα ή για τη ${ASSISTANT_NAME} διαλέγεις πακέτο.`}</p>
            {pricingNotice && <p className="hm-fine" role="note"><strong style={{ color: TEXT }}>{pricingNotice.title}</strong>{' '}{pricingNotice.body}</p>}
            <p className="hm-fine">{PRICES_VAT} {NO_COMMITMENT}</p>
            <Link href="/paketa" className="hm-link">Τι περιλαμβάνει κάθε πακέτο{arrow}</Link>
          </div>
          <div className="hm-plans">
            {LANDING_PLANS.map(id => {
              const p = PLANS[id];
              return (
                <Link key={id} href="/paketa" className={id === FEATURED_PLAN ? 'hm-plan hm-plan-on' : 'hm-plan'}>
                  <div className="hm-plan-name">{p.name}</div>
                  <div className="hm-plan-price">{fe(p.priceMonthly)}<small> /μήνα</small></div>
                  <div className="hm-plan-tag">{p.tagline}</div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FAQ: ίδια κεφαλίδα με κάθε άλλη ενότητα, ερωτήσεις σε όλο το πλάτος ── */}
      {/* ΤΟ «ΠΕΡΙΣΣΟΤΕΡΕΣ» ΕΙΝΑΙ <details>, ΟΧΙ ΚΑΤΑΣΤΑΣΗ REACT: οι κρυμμένες
          ερωτήσεις είναι μέσα στο έγγραφο και τις διαβάζουν οι μηχανές· το
          σχήμα FAQPage από κάτω τις δηλώνει όλες. */}
      <section id="faq" className="lp-reveal" style={{ ...wrap, position: 'relative', zIndex: 1, paddingBottom: 0, paddingTop: 24 }}>
        <hr className="lp-hair" />
        <div className="lp-band">
        <div className="lp-band-head"><SectionHead hair={false} over="Συχνές ερωτήσεις" title="Ό,τι ρωτούν οι ιδιοκτήτες πριν ξεκινήσουν" /></div>
        <div>
        <div style={{ borderBottom: `1px solid ${LINE}` }}>
          <FaqList list={FAQ.slice(0, FAQ_VISIBLE)} firstOpen />
        </div>
        <FaqMore>
          <summary style={{ cursor: 'pointer', listStyle: 'none', fontSize: 14, fontWeight: 600, color: ACCENT, alignItems: 'center', gap: 8 }}>
            <span className="lp-more-open">Περισσότερες ερωτήσεις</span>
            <span className="lp-more-shut">Λιγότερες ερωτήσεις</span>
            <FaqPlus />
          </summary>
          <div style={{ borderBottom: `1px solid ${LINE}` }}>
            <FaqList list={FAQ.slice(FAQ_VISIBLE)} />
          </div>
        </FaqMore>
        </div>
        </div>
      </section>

      {/* ── ΤΟ ΚΛΕΙΣΙΜΟ: Η ΕΡΩΤΗΣΗ ΤΟΥ ΙΔΙΟΚΤΗΤΗ ΚΑΙ ΜΙΑ ΑΠΑΝΤΗΣΗ ΧΩΡΙΣ ΥΠΟΣΧΕΣΗ ──
          Η απάντηση δεν δίνει λεπτά που δεν έχουμε μετρήσει· δείχνει πώς το
          μαθαίνεις μόνος σου. */}
      <section className="hm-final lp-reveal">
        <div style={wrap}>
          <h2 className="hm-h2">{HOME_CLOSE.h}</h2>
          <p className="hm-p">{HOME_CLOSE.p}</p>
          <div className="hm-ctas" style={{ justifyContent: 'center' }}>
            <Link href={loggedIn ? '/dashboard' : signupHref} className="hm-cta">{loggedIn ? 'Άνοιξε τον πίνακά σου' : 'Ξεκίνα'}{arrow}</Link>
          </div>
        </div>
      </section>

      </>)}</main>

      {/* Οργανισμός, ιστότοπος, εφαρμογή και συχνές ερωτήσεις σε ένα γράφημα.
          ΤΙ ΔΕΝ ΔΗΛΩΝΕΤΑΙ, ΕΠΙΤΗΔΕΣ: `aggregateRating` (καμία αξιολόγηση
          χρήστη), `offers` με τιμή (μόνο με ζωντανό ταμείο), `legalName`, ΑΦΜ,
          διεύθυνση (null στο μητρώο νομικής ταυτότητας ως την επιβεβαίωση). */}
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          organizationNode(),
          websiteNode(),
          appNode(OG_DESC),
          {
            '@type': 'FAQPage',
            mainEntity: faqForSchema(pricingNotice?.title ?? null).map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          },
        ],
      }} />

      {/* Το υποσέλιδο ζει μία φορά, στο PublicChrome· η αρχική δεν το ξαναγράφει. */}
      <div style={{ position: 'relative', zIndex: 1 }}><PublicFooter /></div>
    </div>
  );
}

import { BrandLogo } from '@/components/BrandMark';
import Link from 'next/link';
import { PLANS } from '@/lib/billing/plans';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { fe } from '@/lib/core/format';
import { SITE, PRODUCT_NAME, PRODUCT_TAGLINE, SHARE_IMAGE, HOME_TAB_TITLE, HOME_TITLE_LINES } from '@/lib/core/site';
import { appNode, organizationNode, websiteNode } from '@/lib/seo/organization';
import { billingWords, pricingFromLine, priceFrom, FREE_PRICE_WORDS, PRICES_VAT, NO_COMMITMENT } from '@/lib/legal/billingWords';
import { SCAN_LIMITS } from '@/lib/billing/aiLimits';
import { allRuleRows } from '@/app/thema/rules';
import { METHOD_PATH, METHOD_LABEL } from '@/app/thema/hubs';
import { createClient } from '@/lib/supabase/server';
import FaqMore from './FaqMore';
import { FaqPlus } from './FaqPlus';
import { PublicFooter, PublicNav, JsonLd } from './PublicChrome';
import { T } from '@/components/tokens';
import { hy } from '@/components/Hyphen';
import { ACCENT, TEXT, LINE, wrap } from './landingKit'
import {
  FAQ_VISIBLE, FAQ, faqForSchema, LANDING_PLANS, FEATURED_PLAN, SECURITY,
  homeNoa, HOME_KICKER, HOME_AUDIENCES, HOME_STEPS, HOME_STEPS_TITLE, HOME_STEPS_OVER, HOME_CTA, HOME_PROOF, HOME_FAQ_TITLE, HOME_RECOMMENDED, freePlanLine, HOME_FEATURES, HOME_CLOSE, NO_TAXISNET, TRUST_SHORT,
} from './landingContent'
import { FaqList } from './LandingParts'
import { LandingStyles } from './LandingStyles'
import { HomeStyles } from './HomeStyles'
import HomeDepth from './HomeDepth'
import {
  Phone, HeroSurvey, StepVignette, ReminderScreen, RentScreen, AccountantScreen, TenantScreen, ManagerScreen,
} from './HomeScreens'
import { languageAlternates } from '@/lib/i18n/paths'
import { DEMO_PROPERTY, demoSummary } from '@/lib/demo/sample'
import { athensToday } from '@/lib/core/time'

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
const TAB_TITLE = HOME_TAB_TITLE;
const OG_TITLE = `${PRODUCT_NAME} · ${TAB_TITLE}`;
// ΕΝΑ ΣΥΝΘΗΜΑ, ΚΑΤΩ ΑΠΟ 155 ΧΑΡΑΚΤΗΡΕΣ. Ηταν ~220 (κοβόταν στη Google) και
// υποσχόταν φωνή που δεν δουλεύει σε κάθε περιηγητή. Ξεκινά από το PRODUCT_TAGLINE
// που λένε ήδη το manifest και η εικόνα κοινοποίησης.
const OG_DESC = `${PRODUCT_TAGLINE} Σάρωσε έναν λογαριασμό και εγκρίνεις την καταχώρηση.`;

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

// Η ΖΩΝΗ ΜΕΤΡΗΣΕΩΝ ΕΦΥΓΕ (v7, 08/12/2026). Τα «7 είδη εγγράφων» και «13 πάροχοι
// ρεύματος» ήταν αλήθεια, αλλά δεν απαντούσαν στο ερώτημα της σελίδας: αν το
// ακίνητό μου, ο φόρος του και οι προθεσμίες του είναι στη θέση τους. Μαζί της
// έφυγε και ο φύλακας που τη μετρούσε (guard-landing-stats).

/** Η οθόνη κάθε ενότητας, με τη σειρά του HOME_FEATURES. */
const SCREENS = [ReminderScreen, RentScreen, AccountantScreen] as const;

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
  const { pricingNotice, trialBadge } = billingWords();
  // Η ΖΩΝΗ ΤΗΣ ΠΗΓΗΣ (v7): πόσοι κανόνες, πόσοι ελεγμένοι από άνθρωπο, από το
  // μητρώο lib/legal/validity.ts. Κανένας αριθμός με το χέρι.
  const rules = allRuleRows();
  const rulesChecked = rules.filter(r => r.checkedAt).length;
  const signupHref = withSignupEntry('/signup', 'home');
  // Η ΤΙΜΗ ΑΠΟ ΤΟΝ ΚΑΤΑΛΟΓΟ. Τα τέσσερα πακέτα της αρχικής, με τιμή και
  // υπότιτλο από το lib/billing/plans.ts· το φθηνότερο πληρωμένο δίνει το «από».
  const plans = LANDING_PLANS.map(id => PLANS[id]);
  const fromPrice = Math.min(...plans.map(p => p.priceMonthly).filter(n => n > 0));
  const demo = demoSummary(athensToday());
  const noa = homeNoa({ year: demo.year, collected: demo.collected, tax: demo.statement.incomeTax, property: DEMO_PROPERTY.name });
  const arrow = <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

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
            <p className="hm-kicker hm-rise">{HOME_KICKER}</p>
            <fieldset className="hm-aud hm-rise">
              <legend className="sr-only">Είμαι</legend>
              {HOME_AUDIENCES.map((x, i) => (
                <label key={x.id} className="hm-aud-opt">
                  <input type="radio" name="hm-aud" value={x.id} id={`hm-aud-${x.id}`} defaultChecked={i === 0} />
                  <span>{x.label}</span>
                </label>
              ))}
            </fieldset>
            <h1 className="hm-h1 hm-rise">{HOME_TITLE_LINES[0]}<br />{HOME_TITLE_LINES[1]}.</h1>
            <div className="hm-fade">
              {HOME_AUDIENCES.map(x => (
                <p key={x.id} className={`hm-lede hm-for hm-for-${x.id}`} data-nohy="">{x.lede[0]}{' '}<br />{x.lede[1]}</p>
              ))}
            </div>
            <div className="hm-ctas">
              {loggedIn ? (
                <Link href="/dashboard" className="hm-cta hm-cta-hero">Άνοιξε τον πίνακά σου{arrow}</Link>
              ) : (<>
                {/* ΕΝΑ ΚΟΥΜΠΙ, ΜΙΑ ΛΕΞΗ. Το χρονολόγιό του (`--hm-cta`) δείχνει το
                    κολλημένο κουμπί του κινητού όταν βγει από την οθόνη. */}
                <Link href={signupHref} className="hm-cta hm-cta-hero">{HOME_CTA}{arrow}</Link>
              </>)}
            </div>
            {/* ΕΜΠΙΣΤΟΣΥΝΗ ΚΑΤΩ ΑΠΟ ΤΟ ΚΟΥΜΠΙ (v7): ακριβώς δύο γραμμές σε κάθε πλάτος.
                Πρώτη η δοκιμή χωρίς κάρτα (billingWords), δεύτερη ότι δεν ζητάμε κωδικούς
                Taxisnet και πού ζουν τα δεδομένα (SECURITY). Κάτω από τα 440 η
                δεύτερη γραμμή γίνεται η σύντομη TRUST_SHORT, για να μη σπάσει. */}
            <p className="hm-trust">
              {loggedIn ? null : <><span className="hm-trust-line">{trialBadge}.</span><br /></>}
              <span className="hm-trust-line hm-trust-long">{NO_TAXISNET}. {SECURITY[3].t}.</span>
              <span className="hm-trust-line hm-trust-short">{TRUST_SHORT}</span>
            </p>
          </div>
          <div className="hm-stage hm-fade">
            {HOME_AUDIENCES.map(x => {
              if (x.id === 'owner') return <div key={x.id} className="hm-for hm-for-owner"><HeroSurvey label={x.screen} /></div>;
              const Screen = x.id === 'tenant' ? TenantScreen : ManagerScreen;
              return <div key={x.id} className={`hm-for hm-for-${x.id}`}><Phone label={x.screen}><Screen /></Phone></div>;
            })}
          </div>
        </div>
      </section>

      {/* ── ΠΩΣ ΔΟΥΛΕΥΕΙ: ΤΡΙΑ ΒΗΜΑΤΑ ────────────────────────────────────────
          Αντικαθιστά τους δύο πίνακες της v6. Η άγκυρα #pos-leitourgei ζει εδώ. */}
      <section id="pos-leitourgei" className="hm-sec hm-steps-sec lp-reveal" style={{ scrollMarginTop: 72 }}>
        <div style={wrap}>
          <p className="hm-over">{HOME_STEPS_OVER}</p>
          <h2 className="hm-h2">{HOME_STEPS_TITLE}</h2>
          <ol className="hm-steps">
            {HOME_STEPS.map((x, i) => (
              <li key={x.t}>
                <StepVignette step={i} />
                <span className="hm-step-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="hm-step-t">{x.t}</h3>
                <p className="hm-step-d">{x.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── ΚΑΘΕ ΠΟΣΟ ΜΕ ΤΗΝ ΠΗΓΗ ΤΟΥ ─────────────────────────────────────────
          Αμέσως μετά το «συντελεστές του νόμου» του δεύτερου βήματος: η απόδειξη.
          Αριθμοί από το μητρώο κανόνων, σύνδεσμος στη μεθοδολογία και οι τέσσερις
          εγγυήσεις ασφάλειας (SECURITY) που αλλιώς δεν φαίνονταν. */}
      <section className="hm-sec hm-proof-sec lp-reveal">
        <div style={wrap}>
          <div className="hm-proof">
            <h2 className="hm-proof-h">{HOME_PROOF.h}</h2>
            <div>
              <p className="hm-p">{HOME_PROOF.p(rules.length, rulesChecked)}</p>
              <Link href={METHOD_PATH} className="hm-link">{METHOD_LABEL}{arrow}</Link>
            </div>
          </div>
          <ul className="hm-sec4">
            {SECURITY.map(x => (
              <li key={x.t}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={x.i} /></svg>
                <b>{x.t}</b>
                <span>{x.d}</span>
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
                <p className="hm-over">{f.over}</p>
                <h2 className="hm-h2">{f.h}</h2>
                <p className="hm-p">{f.p}</p>
                {f.more && <Link href={f.more[0]} className="hm-link">{f.more[1]}{arrow}</Link>}
              </div>
              <div className="hm-plate">
                <Phone size="md" label={f.screen}><Screen /></Phone>
              </div>
            </div>
          </section>
        );
      })}

      {/* ── Η ΝΟΑ: ΜΙΑ ΕΡΩΤΗΣΗ ΚΑΙ Η ΑΠΑΝΤΗΣΗ ΤΗΣ, ΣΑΝ ΑΠΟΣΠΑΣΜΑ ─────────────
          Τα ποσά από το demoSummary (lib/demo/sample.ts) και η σημείωση ότι είναι
          δεδομένα επίδειξης. Το πακέτο από το PLANS. */}
      <section className="hm-sec lp-reveal">
        <div style={wrap}><figure className="hm-noa">
          <p className="hm-over">{PLANS.solo.tagline}<span className="hm-pill">{noa.note}</span></p>
          <blockquote className="hm-noa-q">{noa.q}</blockquote>
          <p className="hm-noa-a">{noa.a}</p>
          <figcaption className="hm-noa-cap">{noa.plan}</figcaption>
        </figure></div>
      </section>

      {/* ── Η ΤΙΜΗ ΜΕ ΜΙΑ ΜΑΤΙΑ ───────────────────────────────────────────────
          Τιμές, ονόματα και υπότιτλοι από το PLANS. Ο αναλυτικός πίνακας ζει
          στο /paketa· εδώ μόνο το «από πόσο» και τα τέσσερα σκαλιά. */}
      <section id="pricing" className="hm-sec lp-reveal">
        <div className="hm-price" style={wrap}>
          <div>
            {/* ΧΩΡΙΣ ΑΝΤΙΦΑΣΗ ΜΕ ΤΗΝ ΚΕΦΑΛΙΔΑ (v7): η κεφαλίδα λέει «Ξεκίνα χωρίς
                συνδρομή», άρα η τιμή ξεκινά από το δωρεάν πακέτο, όχι από το «από». */}
            <h2 className="hm-h2">{PLANS.free.tagline}</h2>
            <p className="hm-p">{pricingFromLine(fromPrice)}</p>
            {pricingNotice && <p className="hm-fine" role="note"><strong style={{ color: TEXT }}>{pricingNotice.title}</strong>{' '}{pricingNotice.body}</p>}
            <p className="hm-fine">{PRICES_VAT} {NO_COMMITMENT}</p>
            <Link href="/paketa" className="hm-link">Δες αναλυτικά τις τιμές{arrow}</Link>
          </div>
          <div className="hm-plans">
            {(['free', ...LANDING_PLANS] as const).map(id => {
              const p = PLANS[id];
              const free = id === 'free';
              return (
                <Link key={id} href="/paketa" className={id === FEATURED_PLAN ? 'hm-plan hm-plan-on' : 'hm-plan'}>
                  <span className="hm-plan-name">{p.name}{id === FEATURED_PLAN ? <span className="hm-pill hm-pill-on">{HOME_RECOMMENDED}</span> : null}</span>
                  {/* Η πρώτη γραμμή δεν ξαναλέει τον τίτλο: γράφει τι έχει το δωρεάν πακέτο. */}
                  <span className="hm-plan-tag">{free ? `${FREE_PRICE_WORDS.note} · ${freePlanLine(SCAN_LIMITS.free)}` : p.tagline}</span>
                  {/* ΜΟΝΟ Η ΤΙΜΗ ΕΚΚΙΝΗΣΗΣ, ΜΕ «ΑΠΟ» (A4). Το πλήρες μοντέλο, με ακίνητα
                      και χρέωση ανά επιπλέον, ζει στο /paketa. Το δωρεάν γράφει «Δωρεάν»
                      και «Χωρίς συνδρομή», όχι ποσό. */}
                  <span className="hm-plan-price">{free ? FREE_PRICE_WORDS.price : <>{priceFrom(p.priceMonthly).split(' ').map((w, i) => i === 0 ? <small key={i} className="hm-plan-from">{w}</small> : <span key={i}>{' '}{w}</span>)}</>}</span>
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
      <section id="faq" className="hm-sec lp-reveal">
        <div className="lp-band" style={wrap}>
        <div className="lp-band-head"><h2 className="hm-h2" style={{ margin: '0 0 24px' }}>{HOME_FAQ_TITLE}</h2></div>
        <div>
        <div style={{ borderBottom: `1px solid ${LINE}` }}>
          <FaqList list={FAQ.slice(0, FAQ_VISIBLE)} />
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
          <div className="hm-ctas">
            <Link href={loggedIn ? '/dashboard' : signupHref} className="hm-cta">{loggedIn ? 'Άνοιξε τον πίνακά σου' : HOME_CTA}{arrow}</Link>
          </div>
          {loggedIn ? null : <p className="hm-trust">{trialBadge}. {NO_TAXISNET}.</p>}
        </div>
      </section>

      </>)}</main>

      {/* ΚΟΛΛΗΜΕΝΟ ΚΟΥΜΠΙ ΣΤΟ ΚΙΝΗΤΟ (v7): εμφανίζεται μόλις το κουμπί του hero
          βγει από την οθόνη, με χρονολόγιο προβολής στο CSS (HomeStyles), χωρίς
          JavaScript. Έξω από το <main>, με περιθώριο για την περιοχή ασφαλείας. */}
      {loggedIn ? null : <div className="hm-sticky"><Link href={signupHref} className="hm-cta">{HOME_CTA}{arrow}</Link></div>}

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

import Link from 'next/link';
import { PLANS } from '@/lib/billing/plans';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { fmtFor } from '@/lib/core/format';
import { siteUrl } from '@/lib/core/site';
import { PUBLIC_TOOLS } from '@/lib/core/publicTools';
import { appNode, organizationNode, websiteNode, WEBSITE_ID } from '@/lib/seo/organization';
import { billingWords, billingWordsEn, freePlanPrice, PRICES_VAT, PRICES_VAT_EN, NO_COMMITMENT, NO_COMMITMENT_EN } from '@/lib/legal/billingWords';
import { ENFIA_FLOOR_SHORT } from '@/lib/billing/enfiaFloors';
import { enfiaAgeChoices } from '@/lib/billing/enfia';
import { rentalBracketsForYear } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { incomeYearFor } from '@/lib/core/declarationYear';
import { athensToday } from '@/lib/core/time';
import { RENT_FIRST_YEAR } from '@/lib/tools/rentTax';
import { SPEC as ENFIA_SPEC } from '@/lib/tools/enfiaSpec';
import { ENFIA_FLOOR_SHORT_EN, enfiaAgeChoicesEn } from '@/lib/i18n/en/tools/enfia';
import { rateScale, ratePct } from '@/app/odigos/taxText';
import { allRuleRows } from '@/app/thema/rules';
import { createClient } from '@/lib/supabase/server';
import { localHref, enPathFor } from '@/lib/i18n/paths';
import type { Locale } from '@/lib/i18n/locale';
import { T } from '@/components/tokens';
import { hy } from '@/components/Hyphen';
import FaqMore from './FaqMore';
import { FaqPlus } from './FaqPlus';
import { PublicFooter, JsonLd } from './PublicChrome';
import { HomeNav } from './HomeNav';
import { ACCENT, TEXT, LINE, wrap } from './landingKit';
import { FAQ_VISIBLE, LANDING_PLANS, FEATURED_PLAN, HOME_CALCS } from './landingContent';
import { enTools } from '@/lib/i18n/en/tools';
import { FaqList } from './LandingParts';
import { LandingStyles } from './LandingStyles';
import { HomeStyles } from './HomeStyles';
import { homeCopy, glue } from './homeCopy';
import { HeroSheet, homeFigures, methodHref } from './HomeScreens';
import { HomePhone } from './HomePhones';
import { HomeDemo, DemoCta, type HomeDemoWords } from './HomeDemo';
import { HomeSteps } from './HomeSteps';
import { HeroFirstLook, FirstLookCta } from './HeroFirstLook';
import { firstLookWords } from './firstLookWords';
import { firstLookFacts } from '@/lib/home/firstLookFacts';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΡΧΙΚΗ, ΜΙΑ ΦΟΡΑ ΓΙΑ ΔΥΟ ΓΛΩΣΣΕΣ (αρχική C, 10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Το / και το /en αποδίδουν ΑΥΤΟ το component: ίδιες ενότητες, ίδια σειρά,
// ίδιο σχέδιο, ίδιο πάνελ. Αλλάζει μόνο το αντικείμενο λέξεων του
// app/homeCopy.ts (απόφαση ιδιοκτήτη: το /en είναι οπτικά ίδιο με το /).
//
// Η ΣΕΙΡΑ. Hero με το αξονομετρικό και το υπόμνημά του, το πάνελ της
// εφαρμογής, πώς δουλεύει σε τρία βήματα (app/HomeSteps.tsx), οι κανόνες με
// την προδιαγραφή ασφάλειας, ο φάκελος του λογιστή, η τιμή με μια ματιά, οι συχνές ερωτήσεις
// και το κλείσιμο. Τίποτα άλλο: ό,τι έλεγε ξανά κάτι από αυτά έφυγε.
//
// Server component· οι μόνοι πελάτες είναι ο διακόπτης θέματος της κεφαλίδας
// και το «Περισσότερες ερωτήσεις».
// ═══════════════════════════════════════════════════════════════════════════

/** Το πλέγμα της αρχικής: 1240 περιεχόμενο, όπως η κεφαλίδα (`--hc-max`, HomeStyles). */
const hw = { ...wrap, maxWidth: 'var(--hc-max)' } as const;
const arrow = <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
/** Η γραμμή εμπιστοσύνης (hero και κλείσιμο): δύο προτάσεις που σπάνε μόνο ανάμεσά τους
    και μόνο όπου δεν χωρούν σε μία γραμμή. */
const TrustLine = ({ c }: { c: ReturnType<typeof homeCopy> }) => (
  <p className="hm-trust"><span className="hm-trust-line">{c.trust[0]}</span>{' '}<span className="hm-trust-line">{c.trust[1]}</span></p>
);

export default async function HomeLanding({ locale, description, pageName, session = false }: {
  locale: Locale; description: string; pageName: string;
  /**
   * Αν η σελίδα ρωτά τη συνεδρία. Η προαποδομένη αρχική (app/page.tsx,
   * app/en/view.tsx) ΔΕΝ τη ρωτά: μία ανάγνωση cookie θα την έκανε απόδοση ανά
   * αίτημα για όλους. Τη ρωτά μόνο η εκδοχή που σερβίρει ο διαμεσολαβητής σε
   * όποιον κουβαλά cookie συνεδρίας (lib/security/staticCsp.ts).
   */
  session?: boolean;
}) {
  const c = homeCopy(locale);
  const g = (t: string) => glue(t, locale);
  /** Ελαφριά κόλλα για στενές στήλες (βήματα, εγγυήσεις, πακέτα). */
  const gl = (t: string) => glue(t, locale, false);
  const en = locale === 'en';
  // Τα ποσά στη γραφή της γλώσσας: «€4.99» στο /en, «4,99€» στην ελληνική (22/12/2026).
  const { fe } = fmtFor(locale);
  // Η συνεδρία γράφει μόνο το κουμπί «Ο πίνακάς σου» αντί για εγγραφή. Μια
  // στιγμιαία αστοχία του Supabase δεν επιτρέπεται να ρίχνει τη δημόσια αρχική.
  let loggedIn = false;
  if (session) try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    loggedIn = !!user;
  } catch { /* ο επισκέπτης βλέπει απλώς «Σύνδεση» */ }
  const words = en ? billingWordsEn() : billingWords();
  const { pricingNotice } = words;
  const rules = allRuleRows();
  const href = (p: string) => (en ? localHref('en', p) : p);
  const signupHref = href(withSignupEntry('/signup', 'home'));
  // Ο ΠΙΝΑΚΑΣ ΕΙΝΑΙ ΕΛΛΗΝΙΚΟΣ: πλήρης πλοήγηση (σκέτο <a>), ώστε η ρίζα να ξαναγράψει το `<html lang>`.
  const dash = (className: string) => <a href="/dashboard" className={className}>{c.dashboard}{arrow}</a>;
  const plans = LANDING_PLANS.map(id => PLANS[id]);
  const fromPrice = Math.min(...plans.map(p => p.priceMonthly).filter(n => n > 0));
  const f = homeFigures();
  const faq = c.faq.list();
  const how = methodHref(c);
  const free = freePlanPrice(locale);
  // ── Ο ΖΩΝΤΑΝΟΣ ΥΠΟΛΟΓΙΣΜΟΣ, ΚΑΤΩ ΑΠΟ ΤΟ ΠΑΝΕΛ ──────────────────────────────
  // Η χρονιά εισοδήματος είναι αυτή που ανοίγει ο υπολογιστής φόρου ενοικίων
  // σήμερα (lib/core/declarationYear.ts). Ο όροφος και η παλαιότητα είναι του
  // παραδείγματος ΕΝΦΙΑ (lib/tools/enfiaSpec.ts) και λέγονται στη γραμμή της
  // πηγής· η κλίμακα και η έκπτωση από τις σταθερές που υπολογίζουν.
  const demoYear = incomeYearFor('', athensToday(), RENT_FIRST_YEAR);
  const floorKey = ENFIA_SPEC.orofos as keyof typeof ENFIA_FLOOR_SHORT;
  const ageLabel = (en ? enfiaAgeChoicesEn(f.year) : enfiaAgeChoices(f.year)).find(a => a.key === ENFIA_SPEC.palaiotita)?.label ?? '';
  const dw = c.demo;
  const demoWords: HomeDemoWords = {
    title: dw.card, example: dw.example, reset: dw.reset, fields: dw.fields,
    enfia: dw.enfia(f.year), enfiaSrc: dw.enfiaSrc(en ? ENFIA_FLOOR_SHORT_EN[floorKey] : ENFIA_FLOOR_SHORT[floorKey], ageLabel),
    tax: dw.tax(demoYear), taxSrc: dw.taxSrc(rateScale(rentalBracketsForYear(demoYear)), ratePct(PRESUMPTIVE_DEDUCTION_RATE)),
    net: dw.net, netSrc: dw.netSrc, empty: dw.empty, note: dw.note, live: dw.live,
  };
  // ── Η ΠΡΩΤΗ ΜΑΤΙΑ ΤΟΥ HERO ─────────────────────────────────────────────
  // Προθεσμία και φάκελος εδώ, ανά αίτημα· ο φόρος στον περιηγητή, από την ίδια
  // μηχανή με την κάρτα από κάτω (lib/home/firstLook.ts).
  const first = firstLookFacts(c.deadlineTitle);
  const firstWords = firstLookWords(c, first, demoWords.taxSrc);
  const signupPath = href('/signup');
  // Οι τέσσερις υπολογισμοί της δεύτερης ενότητας, στη γλώσσα της σελίδας.
  const calcs = HOME_CALCS.tools.map(p => {
    if (!en) { const t = PUBLIC_TOOLS.find(x => x.href === p)!; return { href: t.href, label: t.label, gives: t.gives }; }
    const t = enTools().find(x => x.href === enPathFor(p))!; return { href: t.href, label: t.label, gives: t.gives };
  });
  // Με την κάρτα ο υπότιτλος λέει τι κάνεις τώρα· ο συνδεδεμένος κρατά τον γενικό.
  const lede = loggedIn ? c.lede : c.first.lede;
  // Το ελληνικό κείμενο συλλαβίζεται (hy)· το αγγλικό μένει όπως γράφτηκε.
  const body = (x: React.ReactNode) => (en ? x : hy(x));

  return (
    <div className="lp-root hm-root min-h-dvh" data-mode="dark" style={{ color: TEXT, fontFamily: T.font.sans, overflowX: 'clip', position: 'relative' }}>
      <LandingStyles />
      <HomeStyles />

      <a href="#main" className="skip-link">{c.skip}</a>
      <div className="lp-readbar" aria-hidden="true" />

      <HomeNav locale={locale} loggedIn={loggedIn} dashboard={c.dashboard} home />

      <main id="main">{body(<>

      {/* ── HERO: ΤΟ ΑΚΡΙΒΕΣ ΣΧΕΔΙΟ ────────────────────────────────────────
          Αριστερά ο τίτλος, το κουμπί και η εμπιστοσύνη. Δεξιά ένα μονόχρωμο
          αξονομετρικό πάνω σε αχνό χαρτί σχεδίου και το υπόμνημά του. Το
          ποσό και η ημερομηνία είναι HTML, από τον κώδικα. */}
      <section className="hc-hero po-grid">
        <div className="hc-hero-in" style={hw}>
          <div className="hc-copy">
            <p className="hc-kicker">{c.kicker}</p>
            {/* Η δεύτερη γραμμή δεν σπάει ποτέ: στο κινητό καμία γραμμή δεν τελειώνει
                σε «την» και το «σου.» δεν μένει μόνο του (μέγεθος στο HomeStyles). */}
            <h1 className="hc-h1">{g(c.h1[0])}{' '}<br className="hc-br" />{en ? g(c.h1[1]) : c.h1[1].replace(/ /g, '\u00A0')}</h1>
            {/* ΤΑ ΚΟΨΙΜΑΤΑ ΤΟΥ ΥΠΟΤΙΤΛΟΥ ΕΙΝΑΙ ΕΛΕΓΧΟΜΕΝΑ: στον υπολογιστή μία πρόταση ανά
                γραμμή· στο κινητό το ίδιο με την κάρτα, ενώ ο γενικός του συνδεδεμένου σπάει
                και πριν από το «και» της πρώτης. */}
            <p className="hc-lede" data-nohy="">{g(lede[0])}{' '}{loggedIn && <br className="hc-br-m" />}{g(lede[1])}{' '}<br className="hc-br-l" />{g(lede[2])}</p>
            {/* Η ΠΡΩΤΗ ΜΑΤΙΑ ΑΝΤΙ ΓΙΑ ΚΟΥΜΠΙ ΕΓΓΡΑΦΗΣ (23/12/2026). Το κουμπί ζητούσε
                λογαριασμό πριν φανεί οτιδήποτε δικό του. Τώρα ένα πεδίο (το μηνιαίο
                ενοίκιο) και τρεις απαντήσεις: φόρος, προθεσμία, φάκελος. Το κουμπί
                έρχεται μετά και κουβαλά το ποσό στο πρώτο ακίνητο. Ο συνδεδεμένος
                βλέπει ό,τι έβλεπε: τον πίνακά του. */}
            {loggedIn
              ? <div className="hm-ctas">{dash('hm-cta hm-cta-hero')}</div>
              : <HeroFirstLook w={firstWords} facts={first} locale={locale} signup={signupPath} />}
            {/* ΕΜΠΙΣΤΟΣΥΝΗ ΚΑΤΩ ΑΠΟ ΤΟ ΚΟΥΜΠΙ: οι κωδικοί και η βάση στην ΕΕ. Η δοκιμή
                λέγεται μόνο στην ενότητα των τιμών (απόφαση ιδιοκτήτη, 10/12/2026).
                Μία γραμμή· στα πολύ στενά δύο, μία ανά πρόταση. */}
            <TrustLine c={c} />
          </div>
          {/* Στη μία στήλη (ως 1100) το κτίριο στέκεται ΠΑΝΩ από την κάρτα του ενοικίου
              (απόφαση ιδιοκτήτη, 27/12/2026): σειρά στο HomeStyles, `.hc-copy`. */}
          <HeroSheet c={c} />
        </div>
      </section>

      {/* ── ΟΙ ΥΠΟΛΟΓΙΣΜΟΙ ΧΩΡΙΣ ΕΓΓΡΑΦΗ, ΑΜΕΣΩΣ ΜΕΤΑ ΤΟ HERO (26/12/2026) ──────
          Ήταν ο τελευταίος σύνδεσμος της σελίδας. Τέσσερις κάρτες με το όνομα και
          το «τι δίνει» του καταλόγου (lib/core/publicTools.ts) και ένας σύνδεσμος
          στον κόμβο. Καμία δεύτερη εγγραφή εδώ: το κύριο κουμπί μένει ένα. */}
      <section className="hm-sec hk-sec" aria-labelledby="hk-h">
        <div style={hw}>
          <div className="hk-head">
            <div>
              <p className="hm-over">{c.calcs.over}</p>
              <h2 id="hk-h" className="hm-h2">{g(c.calcs.h)}</h2>
            </div>
            <p className="hm-p">{gl(c.calcs.p(PUBLIC_TOOLS.length))}</p>
          </div>
          <ul className="hk-grid">
            {calcs.map(t => (
              <li key={t.href}>
                <Link href={t.href} className="hk-card">
                  <span className="hk-t">{t.label}</span>
                  <span className="hk-d">{gl(t.gives)}</span>
                  <span className="hk-go" aria-hidden="true"><span className="hk-go-t">{c.calcs.go}</span>{arrow}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={c.calcs.all[0]} className="hm-link hk-all">{c.calcs.all[1]}{arrow}</Link>
        </div>
      </section>

      {/* ── Η ΕΦΑΡΜΟΓΗ, ΟΠΩΣ ΕΙΝΑΙ ───────────────────────────────────────────
          Τρεις πραγματικές οθόνες σε πλαίσιο τηλεφώνου (app/HomePhones.tsx): η
          χρονιά του ακινήτου, η σάρωση ενός λογαριασμού και μια απάντηση της Νόα.
          Ως 26/12/2026 εδώ στεκόταν ένα «παράθυρο» ζωγραφισμένο σε HTML. */}
      <section className="hm-sec" aria-labelledby="hc-panel-h">
        <div style={hw}>
          <div className="hc-head">
            <p className="hm-over">{c.panel.over}</p>
            <h2 id="hc-panel-h" className="hm-h2">{g(c.panel.title)}</h2>
          </div>
          <ul className="hp-row">
            {c.panel.shots.map(x => (
              <li key={x.name}><HomePhone name={x.name} alt={x.alt}><b>{x.t}</b><span>{gl(x.d)}</span></HomePhone></li>
            ))}
          </ul>
          <p className="hp-note">{c.panel.note}</p>
        </div>
      </section>

      {/* ── ΔΟΚΙΜΑΣΕ ΜΕ ΤΟ ΔΙΚΟ ΣΟΥ ΑΚΙΝΗΤΟ (κύμα 2, 22/12/2026) ─────────────
          Το πάνελ από πάνω δείχνει το ακίνητο του παραδείγματος· εδώ ο επισκέπτης
          βάζει το δικό του. Απόφαση ιδιοκτήτη: όχι στο hero, ούτε στις σελίδες
          των υπολογιστών (έχουν ήδη τον πλήρη). Οι αριθμοί από τις συναρτήσεις
          των τριών υπολογιστών (lib/tools/homeDemo.ts). Ένα κουμπί, με τη λέξη
          της κεφαλίδας· μετά από αλλαγή κουβαλά τα πεδία του ΕΝΦΙΑ στην εγγραφή. */}
      <section className="hm-sec hd-sec" aria-labelledby="hd-sec-h">
        <div className="hd-grid" style={hw}>
          <div className="hd-text">
            <p className="hm-over">{dw.over}</p>
            <h2 id="hd-sec-h" className="hm-h2">{g(dw.h)}</h2>
            <p className="hm-p">{gl(dw.p)}</p>
          </div>
          <HomeDemo words={demoWords} year={demoYear} locale={locale} carry={!en && !loggedIn} />
          {/* Στο κινητό το κουμπί έρχεται μετά την κάρτα: πρώτα δοκιμάζεις, μετά γράφεσαι. */}
          {loggedIn ? null : <div className="hm-ctas hd-cta"><DemoCta href={signupHref} className="hm-cta">{c.cta}{arrow}</DemoCta></div>}
        </div>
      </section>

      {/* ── ΠΩΣ ΔΟΥΛΕΥΕΙ: ΤΡΙΑ ΒΗΜΑΤΑ ──────────────────────────────────── */}
      <section id={c.steps.id} className="hm-sec lp-reveal" style={{ scrollMarginTop: 72 }}>
        <div style={hw}>
          <div className="hc-head">
            <p className="hm-over">{c.steps.over}</p>
            <h2 className="hm-h2">{c.steps.title}</h2>
          </div>
          <HomeSteps c={c} year={f.year} gl={gl} />
        </div>
      </section>

      {/* ── ΚΑΝΟΝΕΣ ΚΑΙ ΑΣΦΑΛΕΙΑ: Η ΠΗΓΗ ΚΑΙ ΜΙΑ ΠΡΟΔΙΑΓΡΑΦΗ ───────────────────
          Αριστερά ο τίτλος, οι κανόνες με το πλήθος τους από το μητρώο
          (allRuleRows, lib/legal/validity.ts) και η μεθοδολογία. Δεξιά πέντε
          γραμμές ετικέτα και γεγονός, χωρίς εικονίδια και κάρτες· κάθε γεγονός
          ελέγχεται στο σημείο που γράφει το SECURITY (app/landingContent.ts). */}
      <section className="hm-sec lp-reveal" aria-labelledby="hm-proof-h">
        <div style={hw}>
          {/* Κάθε σύνδεσμος κάτω από το δικό του μπλοκ: η μεθοδολογία αμέσως μετά
              την παράγραφο, η σελίδα «Ποιοι είμαστε» κάτω από την προδιαγραφή.
              Σε κοινή σειρά η μεθοδολογία έμενε μετέωρη, μακριά από το κείμενό της. */}
          <div className="hm-proof">
            <div className="hm-proof-text">
              {/* Στα 320 ο τίτλος δεν χωρά σε μία γραμμή: σπάει μετά το «και», ποτέ πριν. */}
              <h2 id="hm-proof-h" className="hm-h2">{en ? c.proof.h : c.proof.h.replace(' και ', '\u00A0και ')}</h2>
              {/* Ελαφριά κόλλα: με τη δυνατή η πρώτη γραμμή έμενε μισή. */}
              <p className="hm-p">{gl(c.proof.p(rules.length))}</p>
              <Link href={how} className="hm-link hm-proof-more">{c.proof.link[1]}{arrow}</Link>
            </div>
            <dl className="hm-spec">
              {c.security.map(x => (
                <div key={x.k}><dt>{x.k}</dt><dd>{gl(x.v)}</dd></div>
              ))}
            </dl>
            <Link href={href(c.proof.trust[0])} className="hm-link hm-spec-more">{c.proof.trust[1]}{arrow}</Link>
          </div>
        </div>
      </section>

      {/* ── Ο ΦΑΚΕΛΟΣ ΤΟΥ ΛΟΓΙΣΤΗ ─────────────────────────────────────────── */}
      <section className="hm-sec lp-reveal">
        <div className="hm-feat" style={hw}>
          <div className="hm-feat-text">
            <p className="hm-over">{c.accountant.over}</p>
            <h2 className="hm-h2">{g(c.accountant.h)}</h2>
            <p className="hm-p">{gl(c.accountant.p)}</p>
            <Link href={c.accountant.more[0]} className="hm-link">{c.accountant.more[1]}{arrow}</Link>
          </div>
          <div className="hm-feat-shot">
            <HomePhone name="accounting" alt={c.accountant.screen} />
          </div>
        </div>
      </section>

      {/* ── Η ΤΙΜΗ ΜΕ ΜΙΑ ΜΑΤΙΑ ─────────────────────────────────────────────
          Τιμές, ονόματα και υπότιτλοι από το PLANS (lib/billing/plans.ts). */}
      <section id="pricing" className="hm-sec lp-reveal">
        <div className="hm-price" style={hw}>
          <div>
            <h2 className="hm-h2">{g(c.pricing.title)}</h2>
            <p className="hm-p">{gl(c.pricing.from(fromPrice))}</p>
            {pricingNotice && <p className="hm-fine" role="note"><strong style={{ color: TEXT }}>{pricingNotice.title}</strong>{' '}{pricingNotice.body}</p>}
            <p className="hm-fine">{en ? `${PRICES_VAT_EN} ${NO_COMMITMENT_EN}` : `${PRICES_VAT} ${NO_COMMITMENT}`}</p>
            <Link href={c.pricing.more[0]} className="hm-link">{c.pricing.more[1]}{arrow}</Link>
          </div>
          <div className="hm-plans">
            {(['free', ...LANDING_PLANS] as const).map(id => {
              const p = PLANS[id], w = c.pricing.plan(id);
              return (
                <Link key={id} href={c.pricing.more[0]} className={id === FEATURED_PLAN ? 'hm-plan hm-plan-on' : 'hm-plan'}>
                  <span className="hm-plan-name">{w.name}{id === FEATURED_PLAN ? <span className="hm-pill hm-pill-on">{c.pricing.recommended}</span> : null}</span>
                  {/* ΤΟ «ΧΩΡΙΣ ΣΥΝΔΡΟΜΗ» ΖΕΙ ΣΤΗΝ ΠΕΡΙΓΡΑΦΗ: κάτω από το «Δωρεάν» έκανε τη
                      γραμμή διπλή και ψηλότερη από τις άλλες (απόφαση ιδιοκτήτη, 10/12/2026). */}
                  <span className="hm-plan-tag">{gl(id === 'free' ? c.pricing.free(free?.line ?? null) : w.tagline)}</span>
                  {/* ΔΥΟ ΣΤΗΛΕΣ: το ποσό δεξιά σε μία ακμή, η μονάδα σε σταθερό πλάτος μετά.
                      Το δωρεάν πακέτο αφήνει τη στήλη κενή: τα ποσά ξεκινούν από το πρώτο
                      πληρωμένο· το «Χωρίς συνδρομή» το λέει ήδη η περιγραφή (απόφαση
                      ιδιοκτήτη, 10/12/2026). Το κενό κελί κρατά το πλέγμα στη θέση του.
                      Η τιμή είναι τιμή εκκίνησης με «από» (A4): η ανάλυση ανά ακίνητο ζει
                      στο /paketa. */}
                  <span className="hm-plan-price" aria-hidden={id === 'free' ? true : undefined}>
                    {id !== 'free' && <span className="hm-plan-amt"><small className="hm-plan-from">{c.pricing.priceFrom}</small>{' '}{fe(p.priceMonthly)}</span>}
                    {id !== 'free' && <small className="hm-plan-unit">{c.pricing.perMonth}</small>}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────────────
          Το «Περισσότερες» είναι <details>: οι κρυμμένες ερωτήσεις είναι στο
          έγγραφο και τις δηλώνει όλες το σχήμα FAQPage από κάτω. */}
      <section id="faq" className="hm-sec lp-reveal">
        <div className="lp-band" style={hw}>
          <div className="lp-band-head"><h2 className="hm-h2" style={{ margin: '0 0 24px' }}>{c.faq.title}</h2></div>
          <div>
            <div style={{ borderBottom: `1px solid ${LINE}` }}>
              <FaqList list={[...faq.slice(0, FAQ_VISIBLE)]} />
            </div>
            <FaqMore>
              <summary style={{ cursor: 'pointer', listStyle: 'none', fontSize: 14, fontWeight: 600, color: ACCENT, alignItems: 'center', gap: 8 }}>
                <span className="lp-more-open">{c.faq.more}</span>
                <span className="lp-more-shut">{c.faq.less}</span>
                <FaqPlus />
              </summary>
              <div style={{ borderBottom: `1px solid ${LINE}` }}>
                <FaqList list={[...faq.slice(FAQ_VISIBLE)]} />
              </div>
            </FaqMore>
          </div>
        </div>
      </section>

      {/* ── ΤΟ ΚΛΕΙΣΙΜΟ ──────────────────────────────────────────────────── */}
      <section className="hm-final lp-reveal">
        <div style={hw}>
          <div className="hm-final-in">
            {/* Κάτι νέο, όχι το hero ξανά, με σύνδεσμο αντί για δεύτερο κουμπί εγγραφής
                (κριτική 10/12/2026). Από 26/12/2026 οι υπολογισμοί είναι η δεύτερη
                ενότητα· εδώ η πόρτα για όποιον νοικιάζει ή αγοράζει. */}
            <h2 className="hm-h2">{g(c.close.h)}</h2>
            <p className="hm-p">{gl(c.close.p)}</p>
            <Link href={c.close.link[0]} className="hm-link">{c.close.link[1]}{arrow}</Link>
          </div>
        </div>
      </section>

      </>)}</main>

      {/* ΚΟΛΛΗΜΕΝΟ ΚΟΥΜΠΙ ΣΤΟ ΚΙΝΗΤΟ: εμφανίζεται όταν το σχέδιο βγει από την
          οθόνη, με χρονολόγιο προβολής στο CSS (HomeStyles), χωρίς JavaScript. */}
      {loggedIn ? null : <div className="hm-sticky"><FirstLookCta signup={signupPath} className="hm-cta" saved={c.first.cta} plain={c.cta}>{arrow}</FirstLookCta></div>}

      {/* Οργανισμός, ιστότοπος, εφαρμογή και συχνές ερωτήσεις σε ένα γράφημα.
          ΤΙ ΔΕΝ ΔΗΛΩΝΕΤΑΙ, ΕΠΙΤΗΔΕΣ: `aggregateRating`, `offers` με τιμή,
          `legalName`, ΑΦΜ, διεύθυνση. */}
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          organizationNode(),
          ...(en ? [{ '@type': 'WebPage', '@id': `${siteUrl('/en')}#webpage`, url: siteUrl('/en'), name: pageName, inLanguage: 'en', isPartOf: { '@id': WEBSITE_ID } }] : []),
          websiteNode(),
          appNode(description),
          {
            '@type': 'FAQPage',
            ...(en ? { inLanguage: 'en' } : {}),
            mainEntity: faq.map(q => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.q === c.faq.priceQ && pricingNotice ? `${q.a} ${pricingNotice.title}` : q.a } })),
          },
        ],
      }} />

      {/* Το υποσέλιδο ζει μία φορά, στο PublicChrome. */}
      <div style={{ position: 'relative', zIndex: 1 }}><PublicFooter locale={locale} home /></div>
    </div>
  );
}

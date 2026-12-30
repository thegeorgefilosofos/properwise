'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΕΛΙΔΑ ΤΙΜΩΝ: ΔΙΑΚΟΠΤΗΣ, ΤΕΣΣΕΡΙΣ ΚΑΡΤΕΣ, ΥΠΟΛΟΓΙΣΤΗΣ (απόφαση ιδιοκτήτη A4)
// ─────────────────────────────────────────────────────────────────────────
// Επανασχεδίαση 10/12/2026 («πολύ πυκνά και όχι κορυφαία»). Ένας διακόπτης
// ετήσιας/μηνιαίας στην κορυφή οδηγεί ΚΑΙ τις κάρτες ΚΑΙ τον υπολογιστή: η
// ετήσια τιμή δεν χρειάζεται δεύτερη γραμμή κάτω από κάθε ποσό.
//
// ΚΑΝΕΝΑ ΠΟΣΟ ΓΡΑΜΜΕΝΟ ΕΔΩ. Ποσά, όρια και πλήθη από το PLANS· η τελική τιμή
// από την `priceForProperties`, την ίδια με το ταμείο και το τεστ, που διαβάζει
// τον διακόπτη `PER_PROPERTY_BILLING_LIVE` (κλειστός: η βάση ως το όριο· ανοιχτός:
// βάση συν τα επιπλέον, όσα χρεώνει ο μετρητής του εμπόρου). Οι λέξεις
// χρέωσης («2 μήνες λιγότερο») έρχονται έτοιμες από το billingWords (`annualPill`).
// Οι ερωτήσεις της Νόας έρχονται από τον διακομιστή (`noaOwner`), ώστε το
// aiLimits να μη φτάνει στον περιηγητή.
//
// ΤΟ ΜΠΛΕ ΜΟΝΟ ΣΤΗΝ ΚΥΡΙΑ ΚΛΗΣΗ ΚΑΙ ΣΤΟ ΠΡΟΤΕΙΝΟΜΕΝΟ. Η όψη ζει στις `.pp-*`
// του globals.css.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useState } from 'react';
import { Segmented, Btn } from '@/components/Theme';
import { T } from '@/components/tokens';
import { PLANS, RECOMMENDED_PLAN, type BillingCycle, type PlanId } from '@/lib/billing/plans';
import { priceForProperties, PER_PROPERTY_BILLING_LIVE } from '@/lib/billing/pricing';
import { fmtFor } from '@/lib/core/format';
import { localHref } from '@/lib/i18n/paths';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import type { Locale } from '@/lib/i18n/locale';

const CARDS: readonly PlanId[] = ['free', 'owner', 'agency', 'office'];
const SELLING: readonly PlanId[] = ['owner', 'agency', 'office'];
const MAX_COUNT = 200;

const WORDS = {
  el: {
    monthly: 'Μηνιαία', annual: 'Ετήσια', cycleLabel: 'Κύκλος χρέωσης',
    perMonth: '/μήνα', perYear: '/χρόνο', from: 'από', noSub: 'Χωρίς συνδρομή',
    properties: (n: number) => (n === 1 ? '1 ακίνητο' : `${n} ακίνητα`),
    upTo: (n: number) => `έως ${n}`,
    upToProps: (n: number) => `έως ${n} ακίνητα`, noLimit: 'Χωρίς όριο ακινήτων',
    many: (n: number) => `${n}+ ακίνητα`,
    start: 'Ξεκίνα', plan: (name: string) => ` με το πακέτο «${name}»`,
    recommended: 'Προτείνεται',
    inherits: (prev: string) => `Όλα του «${prev}» και:`,
    noa: (n: number) => `Νόα: ${n} ερωτήσεις τον μήνα`,
    calcTitle: 'Υπολογισμός τιμής', calcLabel: 'Πλήθος ακινήτων', less: 'Λιγότερα', more: 'Περισσότερα',
    cheapest: 'Η φθηνότερη επιλογή',
    rule: (parts: string) => `Κάθε ακίνητο πάνω από όσα περιλαμβάνει η βάση: ${parts} τον μήνα.`,
    rulePart: (amount: string, name: string) => `+${amount} στο «${name}»`,
  },
  en: {
    monthly: 'Monthly', annual: 'Annual', cycleLabel: 'Billing cycle',
    perMonth: '/month', perYear: '/year', from: 'from', noSub: 'No subscription',
    properties: (n: number) => (n === 1 ? '1 property' : `${n} properties`),
    upTo: (n: number) => `up to ${n}`,
    upToProps: (n: number) => `up to ${n} properties`, noLimit: 'No property limit',
    many: (n: number) => `${n}+ properties`,
    start: 'Get started', plan: (name: string) => ` on the “${name}” plan`,
    recommended: 'Recommended',
    inherits: (prev: string) => `Everything in “${prev}”, plus:`,
    noa: (n: number) => `Noa: ${n} questions a month`,
    calcTitle: 'Price calculator', calcLabel: 'Number of properties', less: 'Fewer', more: 'More',
    cheapest: 'Lowest price',
    rule: (parts: string) => `Each property above those included in the base: ${parts} a month.`,
    rulePart: (amount: string, name: string) => `+${amount} on “${name}”`,
  },
} as const;

/** Οι γραμμές ορίου ακινήτων αφαιρούνται από τη λίστα: τις λέει ήδη η ήσυχη γραμμή.
 *  Και η «Νέες δυνατότητες νωρίτερα»: χωρίς ημερομηνία και χωρίς περιεχόμενο δεν
 *  λέει τι αγοράζεται (απόφαση ιδιοκτήτη 10/12/2026). Η σειρά διάθεσης ζει στους Όρους. */
const LIMIT_LINE = /^(Έως \d|Χωρίς όριο ακινήτων|Up to \d|No property limit|Νέες δυνατότητες νωρίτερα|Early access to new features)/;

export interface PropertyPricingProps {
  locale?: Locale;
  /** «2 μήνες λιγότερο», από το billingWords (`ANNUAL_PILL`). */
  annualPill: string;
  /** Η γραμμή κάτω από τον υπολογιστή, από το billingWords: χωρίς ανοιχτό ταμείο
   *  η ειδοποίηση του τιμοκαταλόγου· με ανοιχτό ταμείο το `PER_PROPERTY_CHARGE`, μόνο
   *  όταν λέγεται τιμή ανά ακίνητο (`PER_PROPERTY_BILLING_LIVE`)· αλλιώς `null`. */
  chargeNote: string | null;
  /** Η περιγραφή της δωρεάν κάρτας: η δική της ταμπέλα ξαναλέει την τιμή («Χωρίς συνδρομή»). */
  freeDesc: string;
  /** Οι μηνιαίες ερωτήσεις του «Ιδιοκτήτης+» (aiLimits, στον διακομιστή). */
  noaOwner: number;
  /** Όνομα, περιγραφή και λίστα κάθε πακέτου στη γλώσσα της σελίδας: τα
   *  αγγλικά μένουν στον διακομιστή (guard-en-client). */
  copy: Record<PlanId, PlanWords>;
}

export interface PlanWords { name: string; tagline: string; features: readonly string[] }

export default function PropertyPricing({ locale = 'el', annualPill, chargeNote, noaOwner, copy, freeDesc }: PropertyPricingProps) {
  const L = WORDS[locale], F = fmtFor(locale);
  const [cycle, setCycle] = useState<BillingCycle>('annual');
  const [count, setCount] = useState(3);
  // Όσο γράφει ο χρήστης, το πεδίο κρατά αυτό που έγραψε. Με διόρθωση σε κάθε πλήκτρο το
  // σβήσιμο γινόταν «1» και το «2» μετά «12»: τιμή για άλλο πλήθος ακινήτων.
  const [typing, setTyping] = useState<string | null>(null);
  const uid = useId();

  const name = (id: PlanId) => copy[id].name;
  const tagline = (id: PlanId) => (id === 'free' ? freeDesc : copy[id].tagline);
  // Ακέραιο ποσό χωρίς «,00»: «299€» και όχι «299,00€».
  const money = (n: number) => (Number.isInteger(n) ? F.feWhole(n) : F.fe(n));
  const features = (id: PlanId) => copy[id].features.filter(f => !LIMIT_LINE.test(f));
  const suffix = cycle === 'annual' ? L.perYear : L.perMonth;
  const quiet = (id: PlanId) => {
    const p = PLANS[id];
    // ΧΩΡΙΣ ΧΡΕΩΣΗ ΑΝΑ ΑΚΙΝΗΤΟ (απόφαση ιδιοκτήτη 14/12/2026): το όριο, όχι η βάση.
    if (!PER_PROPERTY_BILLING_LIVE && p.propertyCap !== p.includedProperties) {
      return Number.isFinite(p.propertyCap) ? L.upToProps(p.propertyCap) : L.noLimit;
    }
    if (!Number.isFinite(p.propertyCap)) return L.many(p.includedProperties);
    if (p.propertyCap === p.includedProperties) return L.properties(p.includedProperties);
    return `${L.properties(p.includedProperties)}, ${L.upTo(p.propertyCap)}`;
  };
  const href = (id: PlanId) => localHref(locale, withSignupEntry(id === 'free' ? '/signup' : `/signup?plan=${id}&cycle=${cycle}`, 'pricing'));

  // ΜΕ ΕΝΑ ΑΚΙΝΗΤΟ ΤΟ ΦΘΗΝΟΤΕΡΟ ΕΙΝΑΙ ΧΩΡΙΣ ΣΥΝΔΡΟΜΗ: η γραμμή έλεγε «49,90€» κάτω από
  // μια κάρτα «Χωρίς συνδρομή» για το ίδιο πλήθος.
  const all = [...(count <= PLANS.free.propertyCap ? [{ id: 'free' as PlanId, value: 0 as number | null }] : []), ...SELLING.map(id => ({ id, value: priceForProperties(id, count, cycle) }))];
  const best = all.filter(p => p.value !== null).sort((a, b) => (a.value as number) - (b.value as number))[0]?.id;
  // ΜΟΝΟ ΟΣΑ ΑΛΛΑΖΟΥΝ ΜΕ ΤΟ ΠΛΗΘΟΣ (έλεγχος σχεδίασης 10/12/2026): ένα πακέτο που
  // καλύπτει ήδη τα ακίνητα στη βάση του λέει την τιμή της κάρτας του· μένει μόνο
  // αν είναι η φθηνότερη επιλογή. Ό,τι ξεπερνά το όριο του πακέτου φεύγει.
  const prices = all.filter(p => p.value !== null && (count > PLANS[p.id].includedProperties || p.id === best));
  const clamp = (n: number) => Math.min(MAX_COUNT, Math.max(1, Math.round(n) || 1));
  // Ο κανόνας ανά ακίνητο λέγεται μόνο όταν η χρέωση ανά ακίνητο ανοίξει
  // (`PER_PROPERTY_BILLING_LIVE`). Το «σήμερα μόνο η βάση» το κρίνει ο διακομιστής
  // στο `chargeNote`, με τον ίδιο διακόπτη και το `live` του ταμείου.
  const rule = PER_PROPERTY_BILLING_LIVE && L.rule(SELLING.map(id => L.rulePart(F.fe(PLANS[id].extraPropertyMonthly), name(id))).join(', '));

  return (
    <>
      <div className="pp-cycle">
        <Segmented label={L.cycleLabel} value={cycle} onChange={setCycle}
          options={[
            { value: 'annual', label: <>{L.annual}<span className="pp-pill">{annualPill}</span></> },
            { value: 'monthly', label: L.monthly },
          ]} />
      </div>

      {/* ── Τέσσερις κάρτες: όνομα, περιγραφή, τιμή, ακίνητα, κουμπί, λίστα.
          Οι ζώνες μοιράζονται σειρές (subgrid), ώστε όνομα, τιμή και κουμπί να
          στέκονται στην ίδια ευθεία σε κάθε κάρτα. ─────────────────────── */}
      <div className="pp-cards">
        {CARDS.map((id, i) => {
          const p = PLANS[id], rec = id === RECOMMENDED_PLAN, free = p.priceMonthly === 0;
          const list = id === 'owner' ? [L.noa(noaOwner), ...features(id)] : features(id);
          return (
            <section key={id} className={rec ? 'pp-card is-rec' : 'pp-card'} aria-labelledby={`${uid}-${id}`}>
              <div className="pp-card-head">
                <h2 id={`${uid}-${id}`} className="pp-name">{name(id)}</h2>
                {rec && <span className="pp-rec">{L.recommended}</span>}
              </div>
              <p className="pp-desc">{tagline(id)}</p>
              <p className="pp-price">
                {free
                  ? <span className="pp-amt pp-amt-text">{L.noSub}</span>
                  : <>{PER_PROPERTY_BILLING_LIVE && <><span className="pp-from">{L.from}</span>{' '}</>}<span className="pp-amt">{money(cycle === 'annual' ? p.priceAnnual : p.priceMonthly)}</span><span className="pp-unit">{suffix}</span></>}
              </p>
              <p className="pp-quiet">{quiet(id)}</p>
              <div className="pp-cta">
                <Btn variant={rec ? 'primary' : 'secondary'} field href={href(id)}>
                  {L.start}<span className="sr-only">{L.plan(name(id))}</span>
                </Btn>
              </div>
              <div className="pp-list">
                {i > 0 && <p className="pp-inherits">{L.inherits(name(CARDS[i - 1]))}</p>}
                <ul>
                  {list.map(f => (
                    <li key={f}>
                      <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          );
        })}
      </div>

      {/* ── Υπολογιστής: πλήθος ακινήτων, μία γραμμή ανά πακέτο. ─────────── */}
      <section className="pp-calc" aria-labelledby={`${uid}-calc`}>
        <h2 id={`${uid}-calc`} className="pp-h2">{L.calcTitle}</h2>
        {rule && <p className="pp-rule">{rule}</p>}
        <div className="pp-stepper">
          <Btn variant="secondary" onClick={() => { setTyping(null); setCount(clamp(count - 1)); }} disabled={count <= 1} title={L.less}>
            <span aria-hidden="true">−</span><span className="sr-only">{L.less}</span>
          </Btn>
          <input type="number" inputMode="numeric" min={1} max={MAX_COUNT} value={typing ?? count} aria-label={L.calcLabel}
            onChange={e => { setTyping(e.target.value); if (e.target.value.trim()) setCount(clamp(Number(e.target.value))); }}
            onBlur={() => setTyping(null)}
            style={{ width: 84, height: T.h.lg, textAlign: 'center', fontSize: 18, fontWeight: 600, borderRadius: T.radius.inner, border: '1px solid var(--border-default)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }} />
          <Btn variant="secondary" onClick={() => { setTyping(null); setCount(clamp(count + 1)); }} disabled={count >= MAX_COUNT} title={L.more}>
            <span aria-hidden="true">+</span><span className="sr-only">{L.more}</span>
          </Btn>
        </div>
        <ul className="pp-rows" aria-live="polite">
          {prices.map(({ id, value }) => (
            <li key={id} className={id === best ? 'pp-row is-best' : 'pp-row'}>
              <span className="pp-row-name">
                {name(id)}
                {id === best && <span className="pp-best">{L.cheapest}</span>}
              </span>
              <span className="pp-row-price">{money(value as number)}<span className="pp-unit">{suffix}</span></span>
            </li>
          ))}
        </ul>
        {chargeNote && <p className="pp-base-only">{chargeNote}</p>}
      </section>
    </>
  );
}

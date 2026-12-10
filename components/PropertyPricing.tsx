'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΤΙΜΗ ΑΝΑ ΑΚΙΝΗΤΟ, ΑΝΑΛΥΤΙΚΑ (απόφαση ιδιοκτήτη A4)
// ─────────────────────────────────────────────────────────────────────────
// Τρία πράγματα σε μία ενότητα της σελίδας τιμών:
//   1. για κάθε πακέτο: βάση, πόσα ακίνητα περιλαμβάνει, χρέωση ανά επιπλέον, όριο·
//   2. ο διακόπτης μηνιαίας/ετήσιας χρέωσης, με προεπιλογή την ετήσια·
//   3. «Πόσα ακίνητα έχεις;»: η τελική τιμή κάθε πακέτου, από ΤΗΝ ΙΔΙΑ συνάρτηση
//      με το ταμείο και το τεστ (lib/billing/pricing.ts).
//
// ΚΑΝΕΝΑ ΠΟΣΟ ΓΡΑΜΜΕΝΟ ΕΔΩ. Ποσά, όρια και πλήθη βγαίνουν από το PLANS. Οι
// λέξεις χρέωσης («2 μήνες δωρεάν») έρχονται έτοιμες από τον διακομιστή
// (billingWords) στο prop `annualNote`.
//
// ΤΟ ΜΠΛΕ ΜΟΝΟ ΣΤΗΝ ΚΥΡΙΑ ΚΛΗΣΗ. Ο διακόπτης και ο επιλογέας κρατούν
// ουδέτερο τόνο· η μόνη ενέργεια με το χρώμα της μάρκας είναι η εγγραφή.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useState, type ReactNode } from 'react';
import { Segmented, Btn } from '@/components/Theme';
import { T } from '@/components/tokens';
import { PLANS, type BillingCycle, type PlanId } from '@/lib/billing/plans';
import { priceForProperties } from '@/lib/billing/pricing';
import { fmtFor } from '@/lib/core/format';
import { localHref } from '@/lib/i18n/paths';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import type { Locale } from '@/lib/i18n/locale';

const SELLING: readonly PlanId[] = ['owner', 'agency', 'office'];
const MAX_COUNT = 200;

const WORDS = {
  el: {
    eyebrow: 'Τιμή ανά ακίνητο',
    title: 'Πόσο κοστίζει για τα ακίνητά σου',
    monthly: 'Μηνιαία', annual: 'Ετήσια',
    cycleLabel: 'Κύκλος χρέωσης',
    base: 'Βάση', included: 'Περιλαμβάνει', extra: 'Κάθε επιπλέον', cap: 'Όριο',
    properties: (n: number) => (n === 1 ? '1\u00A0ακίνητο' : `${n}\u00A0ακίνητα`),
    noCap: 'Χωρίς όριο', perMonth: '/μήνα', perYear: '/χρόνο', perExtra: 'ανά ακίνητο τον μήνα',
    calcTitle: 'Πόσα ακίνητα έχεις;', calcLabel: 'Πλήθος ακινήτων',
    less: 'Λιγότερα', more: 'Περισσότερα',
    overCap: (n: number) => `Έως ${n}\u00A0ακίνητα`,
    cheapest: 'Φθηνότερο για το πλήθος σου',
    start: 'Ξεκίνα',
    plan: (name: string) => ` με το πακέτο «${name}»`,
    free: (name: string) => `Το «${name}» είναι δωρεάν για ένα ακίνητο.`,
    total: 'Τελική τιμή',
  },
  en: {
    eyebrow: 'Price per property',
    title: 'What it costs for your properties',
    monthly: 'Monthly', annual: 'Annual',
    cycleLabel: 'Billing cycle',
    base: 'Base', included: 'Includes', extra: 'Each extra', cap: 'Limit',
    properties: (n: number) => (n === 1 ? '1\u00A0property' : `${n}\u00A0properties`),
    noCap: 'No limit', perMonth: '/month', perYear: '/year', perExtra: 'per property a month',
    calcTitle: 'How many properties do you have?', calcLabel: 'Number of properties',
    less: 'Fewer', more: 'More',
    overCap: (n: number) => `Up to ${n}\u00A0properties`,
    cheapest: 'Cheapest for your number',
    start: 'Get started',
    plan: (name: string) => ` on the “${name}” plan`,
    free: (name: string) => `“${name}” is free for one property.`,
    total: 'Total price',
  },
} as const;

export interface PropertyPricingProps {
  locale?: Locale;
  /** Τα ονόματα των πακέτων στη γλώσσα της σελίδας. */
  names: Record<PlanId, string>;
  /** «Η ετήσια χρέωση είναι η προεπιλογή: 2 μήνες δωρεάν.» από το billingWords. */
  annualNote: string;
  /** Το «από» του billingWords δεν χρειάζεται εδώ: κάθε ποσό γράφεται ολόκληρο. */
  freeName: string;
}

export default function PropertyPricing({ locale = 'el', names, annualNote, freeName }: PropertyPricingProps) {
  const L = WORDS[locale], F = fmtFor(locale);
  const [cycle, setCycle] = useState<BillingCycle>('annual');
  const [count, setCount] = useState(3);
  const uid = useId();

  const money = (n: number) => F.fe(n);
  const prices = SELLING.map(id => ({ id, value: priceForProperties(id, count, cycle) }));
  const best = prices.filter(p => p.value !== null).sort((a, b) => (a.value as number) - (b.value as number))[0]?.id;
  const clamp = (n: number) => Math.min(MAX_COUNT, Math.max(1, Math.round(n) || 1));
  const suffix = cycle === 'annual' ? L.perYear : L.perMonth;

  const line = { borderTop: '1px solid var(--border-subtle)' } as const;
  const cell = { padding: '12px 0', fontVariantNumeric: 'tabular-nums' } as const;
  const faint = { color: 'var(--text-tertiary)', fontSize: 'var(--fs-sm)' } as const;

  return (
    <section aria-labelledby={`${uid}-t`} style={{ marginTop: 'clamp(36px,5vw,64px)' }}>
      <div className="lp-eyebrow">{L.eyebrow}</div>
      <h2 id={`${uid}-t`} style={{ fontSize: 'clamp(22px,3vw,30px)', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.15, margin: '0 0 8px', textWrap: 'balance' }}>{L.title}</h2>
      <p style={{ ...faint, margin: '0 0 18px', lineHeight: 1.5 }}>{L.free(freeName)}</p>

      {/* ── Διακόπτης κύκλου: ετήσια από προεπιλογή ─────────────────────── */}
      <div style={{ maxWidth: 320 }}>
        <Segmented label={L.cycleLabel} fill value={cycle} onChange={setCycle}
          options={[{ value: 'annual', label: L.annual }, { value: 'monthly', label: L.monthly }]} />
      </div>
      <p style={{ ...faint, margin: '10px 0 22px' }}>{annualNote}</p>

      {/* ── Ανάλυση ανά πακέτο: όνομα και τέσσερα ζεύγη ετικέτα/τιμή, που
          τυλίγονται μόνα τους· σε στενή οθόνη γίνονται δύο στήλες, χωρίς πίνακα. */}
      <div style={{ display: 'grid' }}>
        {SELLING.map(id => {
          const p = PLANS[id];
          const base = cycle === 'annual' ? p.priceAnnual : p.priceMonthly;
          const facts: [string, ReactNode][] = [
            [L.base, <>{money(base)}<span style={faint}>{suffix}</span></>],
            [L.included, L.properties(p.includedProperties)],
            [L.extra, <>{money(cycle === 'annual' ? p.extraPropertyMonthly * 10 : p.extraPropertyMonthly)}<span style={faint}>{suffix}</span></>],
            [L.cap, Number.isFinite(p.propertyCap) ? L.properties(p.propertyCap) : L.noCap],
          ];
          return (
            <div key={id} style={{ ...line, padding: '14px 0' }}>
              <strong style={{ fontSize: 15 }}>{names[id]}</strong>
              <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px 16px', margin: '8px 0 0' }}>
                {facts.map(([k, v]) => (
                  <div key={k} style={{ fontVariantNumeric: 'tabular-nums' }}>
                    <dt style={faint}>{k}</dt>
                    <dd style={{ margin: 0 }}>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
      </div>

      {/* ── «Πόσα ακίνητα έχεις;» ──────────────────────────────────────── */}
      <h3 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em', margin: 'clamp(26px,4vw,40px) 0 10px' }}>{L.calcTitle}</h3>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Btn variant="secondary" onClick={() => setCount(clamp(count - 1))} disabled={count <= 1} title={L.less}>
          <span aria-hidden="true">−</span><span className="sr-only">{L.less}</span>
        </Btn>
        <input type="number" inputMode="numeric" min={1} max={MAX_COUNT} value={count} aria-label={L.calcLabel}
          onChange={e => setCount(clamp(Number(e.target.value)))}
          style={{ width: 84, height: T.h.lg, textAlign: 'center', fontSize: 18, fontWeight: 600, borderRadius: T.radius.inner, border: '1px solid var(--border-default)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }} />
        <Btn variant="secondary" onClick={() => setCount(clamp(count + 1))} disabled={count >= MAX_COUNT} title={L.more}>
          <span aria-hidden="true">+</span><span className="sr-only">{L.more}</span>
        </Btn>
        <span style={faint}>{L.properties(count)}</span>
      </div>

      <div role="list" aria-live="polite" style={{ display: 'grid', marginTop: 14 }}>
        {prices.map(({ id, value }) => (
          <div role="listitem" key={id} style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px', alignItems: 'center', justifyContent: 'space-between', ...line, ...cell }}>
            <span style={{ flex: '1 1 140px' }}>
              <strong style={{ fontSize: 15 }}>{names[id]}</strong>
              {id === best && <span style={{ ...faint, display: 'block' }}>{L.cheapest}</span>}
            </span>
            <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
              {value === null ? <span style={{ ...faint, fontWeight: 500 }}>{L.overCap(PLANS[id].propertyCap)}</span> : <>{money(value)}<span style={faint}>{suffix}</span></>}
            </span>
            {value !== null && id === best
              ? <Btn variant="primary" href={localHref(locale, withSignupEntry(`/signup?plan=${id}&cycle=${cycle}`, 'pricing'))}>
                  {L.start}<span className="sr-only">{L.plan(names[id])}</span>
                </Btn>
              : <span />}
          </div>
        ))}
      </div>
    </section>
  );
}

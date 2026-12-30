'use client';

// ═══════════════════════════════════════════════════════════════════════════
// UpgradeModal — εμφανίζεται όταν ο χρήστης φτάσει το όριο ακινήτων του πλάνου.
// Ήρεμο, premium, χωρίς πίεση: εξηγεί γιατί, δείχνει το προτεινόμενο πλάνο,
// και οδηγεί στη διαχείριση συνδρομής (Ρυθμίσεις → Χρέωση).
//
// ΠΑΝΩ ΣΤΟ ΚΟΙΝΟ `Modal`. Ηταν δικό του πέπλο με div: χωρίς role="dialog",
// χωρίς aria-modal, χωρίς Escape και χωρίς παγίδα εστίασης, οπότε το Tab
// έφευγε στη σελίδα από κάτω και ο αναγνώστης οθόνης δεν μάθαινε ότι άνοιξε
// παράθυρο. Το κοινό παράθυρο τα κάνει όλα αυτά σε ένα σημείο.
//
// ΤΟ ΠΛΑΤΟΣ ΑΚΟΛΟΥΘΕΙ ΤΗΝ ΚΛΙΜΑΚΑ ΤΟΥ MODAL (sm 440, lg 760). Τα παλιά 520 και
// 720 ήταν δύο από τις δεκαοκτώ τιμές που η κλίμακα ήρθε να καταργήσει
// (components/ThemeCore.tsx, MODAL_WIDTH). Κρατήθηκε το πλησιέστερο μέγεθος.
// ═══════════════════════════════════════════════════════════════════════════

import { IDENTITY } from '@/lib/legal/identity';
import { PLANS, PLAN_ORDER, SOLD_PLANS, normalizePlan, planForCount, annualPerMonth, type BillingCycle, type PlanId } from '@/lib/billing/plans';
import { PLAN_FEATURES } from '@/lib/billing/planFeatures';
import { paidPlanForProfile } from '@/lib/billing/entitlements';
import { useState } from 'react';
import { T, feAuto, Btn, Modal, Segmented } from '@/components/Theme';
import { priceForProperties, shownPrice, PER_PROPERTY_BILLING_LIVE } from '@/lib/billing/pricing';
import { markAddAfterCheckout } from '@/lib/billing/planRefresh';
import { notifyError } from '@/components/Toast';
import { useBillingWords, fillWords } from './useBillingWords';
import { hy } from '@/components/Hyphen';

/**
 * ΑΠΟ ΤΟ «ΠΡΟΣΘΗΚΗ» ΣΤΟ ΤΑΜΕΙΟ ΜΕ ΕΝΑ ΠΑΤΗΜΑ (30/12/2026). Το παράθυρο έδειχνε
 * τέσσερα πακέτα και έστελνε στις Ρυθμίσεις, όπου ο χρήστης ξαναδιάλεγε και
 * ξαναπατούσε. Όποιος δεν έχει συνδρομή βλέπει εδώ την τιμή για τα ακίνητα που θα
 * έχει και ανοίγει κατευθείαν το ταμείο του εμπόρου. Η κάρτα δίνεται εκεί, ποτέ σε
 * εμάς. Οι λέξεις από το lib/legal/billingWords.ts, η τιμή από το pricing.ts.
 */
function NextProperty({ count, words: w, note, en, onClose, onManage }: {
  count: number; words: NonNullable<ReturnType<typeof useBillingWords>>['nextProperty'] & object;
  note: string | null | undefined; en: boolean; onClose: () => void; onManage: () => void;
}) {
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [busy, setBusy] = useState(false);
  const plan = PLANS.owner;
  const price = shownPrice('owner', cycle, count);
  const go = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/billing/checkout?plan=owner&cycle=${cycle}${en ? '&lang=en' : ''}`);
      const body = await res.json().catch(() => ({})) as { url?: string | null; error?: string };
      if (body.url) { markAddAfterCheckout(); window.location.href = body.url; return; }
      if (body.error) notifyError(body.error);
    } catch { /* η κάρτα της συνδρομής λέει τι συμβαίνει */ }
    setBusy(false);
    onManage();
  };
  const line = { display: 'flex', justifyContent: 'space-between', gap: 16, fontSize: 'var(--fs-base)', color: 'var(--text-secondary)', lineHeight: 1.6 } as const;
  const num = { flexShrink: 0, fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary)', fontWeight: 600 } as const;
  return (
    <Modal open onClose={onClose} size="sm" title={w.title}
      footer={<>
        <Btn size="lg" onClick={onClose}>{w.later}</Btn>
        <Btn variant="primary" size="lg" onClick={() => void go()} disabled={busy}>{w.pay}</Btn>
      </>}>
      <div style={{ display: 'grid', gap: 16, fontFamily: T.font.sans }}>
        <p style={{ margin: 0, fontSize: 'var(--fs-base)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          {w.lead}
        </p>
        <Segmented fill label={w.cycle} value={cycle} onChange={setCycle}
          options={[{ value: 'monthly', label: w.monthly }, { value: 'annual', label: w.annual }]} />
        {price && (
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '0 8px' }}>
              <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                {feAuto(price.annual ?? price.perMonth)}
              </span>
              <span style={{ fontSize: 'var(--fs-base)', color: 'var(--text-secondary)' }}>
                {cycle === 'annual' ? w.perYear : w.perMonth}{price.count ? ` ${fillWords(w.forCount, { n: price.count })}` : ''}
              </span>
            </div>
            {PER_PROPERTY_BILLING_LIVE && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                <div style={line}><span>{w.today}</span><span style={num}>{feAuto(cycle === 'annual' ? plan.priceAnnual : plan.priceMonthly)}</span></div>
                <div style={line}><span>{w.extra}</span><span style={num}>{feAuto((priceForProperties('owner', 2, cycle) ?? 0) - (cycle === 'annual' ? plan.priceAnnual : plan.priceMonthly))}</span></div>
              </div>
            )}
          </div>
        )}
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{w.payWith}</p>
        {note && <p style={{ margin: 0, fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.55, textWrap: 'pretty' }}>{note}</p>}
        <Btn variant="ghost" onClick={onManage}>{w.all}</Btn>
      </div>
    </Modal>
  );
}

export default function UpgradeModal({ currentCount, planId, onClose, onManage }: {
  currentCount: number;
  planId: string | null | undefined;
  onClose: () => void;
  onManage: () => void;
}) {
  const current = normalizePlan(planId);
  const words = useBillingWords();
  if (current === 'free' && words?.live && words.nextProperty && currentCount < PLANS.owner.propertyCap) {
    return <NextProperty count={Math.max(2, currentCount + 1)} words={words.nextProperty} note={words.chargeNote}
      en={typeof document !== 'undefined' && document.documentElement.lang === 'en'} onClose={onClose} onManage={onManage} />;
  }
  // Η ΠΡΟΤΑΣΗ ΕΙΝΑΙ ΤΟ ΠΑΚΕΤΟ ΠΟΥ ΧΩΡΑΕΙ ΤΟ ΕΠΟΜΕΝΟ ΑΚΙΝΗΤΟ. Παλιότερα
  // περιοριζόταν στα πακέτα του τρόπου χρήσης και ο Ιδιώτης στα 3 ακίνητα
  // στελνόταν πρώτα να αλλάξει τρόπο. Από 28.09.2026 κάθε πακέτο αγοράζεται
  // από κάθε λογαριασμό και ο τρόπος χρήσης ακολουθεί την αγορά.
  const allowed = planForCount(currentCount + 1);

  // Το ταβάνι είναι του μεγαλύτερου πακέτου, όχι αυτού που έχει: ο χρήστης που
  // έληξε η δοκιμή του κρατώντας 3 ακίνητα χρειάζεται την ίδια πρόταση με τον
  // συνδρομητή στα 3.
  const atCeiling = currentCount >= PLANS[paidPlanForProfile('professional')].maxProperties;
  // Στο ταβάνι δεν υπάρχει μεγαλύτερο πακέτο: ανοίγουμε συζήτηση.
  const beyondTopPlan = atCeiling;

  // ΚΑΝΟΝΑΣ: δεν προτείνουμε ΠΟΤΕ πλάνο που δεν λύνει το πρόβλημα. Ούτε αυτό που
  // ήδη έχει (θα έγραφε «Προτεινόμενο» και «Το τρέχον πλάνο σου» στο ίδιο κουτί),
  // ούτε ένα που δεν χωράει ούτε ένα ακίνητο παραπάνω — που ήταν το χειρότερο:
  // πλήρωνες 9,90€ για ακριβώς τη χωρητικότητα που είχες ήδη εξαντλήσει.
  const recommended: PlanId | null =
    atCeiling || allowed === current || PLANS[allowed].maxProperties <= currentCount ? null : allowed;


  if (beyondTopPlan) {
    return (
      <Modal open onClose={onClose} size="sm" title="Διαχειρίζεσαι μεγάλο χαρτοφυλάκιο"
        footer={<>
          <Btn size="lg" onClick={onClose}>Κλείσιμο</Btn>
          {/* Ο προορισμός είναι mailto, άρα μένει σύνδεσμος — το `href` του Btn του δίνει την ίδια όψη με το ζευγάρι του χωρίς να γίνει κουμπί. */}
          <Btn variant="primary" size="lg" href={`mailto:${IDENTITY.supportEmail}?subject=Χαρτοφυλάκιο%20άνω%20των%20ακινήτων%20του%20πακέτου`}>Επικοινώνησε μαζί μας</Btn>
        </>}>
          {/* Η ΕΠΕΞΗΓΗΣΗ ΤΟΥ ΤΑΒΑΝΙΟΥ ΕΠΙΑΝΕ ΤΕΣΣΕΡΙΣ ΓΡΑΜΜΕΣ ΜΕ ΡΙΓΜΕΝΗ ΑΚΡΗ.
              Το παράθυρο είναι πλέον το κοινό `Modal` στο μέγεθος sm: 440 πλάτος
              μείον 2×24 γέμισμα δίνουν 392 εικονοστοιχεία, δηλαδή μέτρο ~56
              χαρακτήρων στα 14. Είναι λίγο κάτω από το εύρος 60-80 όπου η πλήρης
              στοίχιση κλείνει μόνη της τα κενά· τα σημεία τομής του `hy` τα
              κρατούν σφιχτά. Η στοίχιση μπαίνει στο στοιχείο που κρατά το
              κείμενο, τα σημεία τομής στο ίδιο το κείμενο· η διεύθυνση
              αλληλογραφίας είναι λατινική, ο συλλαβισμός δεν την αγγίζει. */}
          <p className="po-just" style={{ fontSize: 'var(--fs-base)', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
            {/* Χωρίς «στήνουμε πακέτο στα μέτρα σου» και «απαντάμε την ίδια ημέρα»:
                κανένα από τα δύο δεν το εγγυάται κάτι πίσω από την οθόνη. */}
            {hy(<>Το πακέτο «{PLANS[paidPlanForProfile('professional')].name}» καλύπτει έως {PLANS[paidPlanForProfile('professional')].maxProperties} ακίνητα και τα έχεις ήδη συμπληρώσει.
            Για περισσότερα, γράψε μας στο <strong style={{ color: 'var(--text-primary)' }}>{IDENTITY.supportEmail}</strong>.</>)}
          </p>
      </Modal>
    );
  }

  return (
    <Modal open onClose={onClose} size="lg" title="Χρειάζεσαι λίγο περισσότερο χώρο"
      subtitle={<>
        Το πακέτο σου ({PLANS[current].name}) καλύπτει {PLANS[current].maxProperties === Infinity ? 'απεριόριστα' : PLANS[current].maxProperties} {PLANS[current].maxProperties === 1 ? 'ακίνητο' : 'ακίνητα'}.{' '}
        Για να προσθέσεις κι άλλο, διάλεξε ένα πακέτο που σου ταιριάζει. Χωρίς δέσμευση, ακυρώνεις όποτε θέλεις.
      </>}
      footer={<>
        <Btn size="lg" onClick={onClose}>Όχι τώρα</Btn>
        <Btn variant="primary" size="lg" onClick={onManage}>Δες τα πακέτα και αναβάθμισε</Btn>
      </>}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 12, paddingTop: 10, fontFamily: T.font.sans }}>
          {PLAN_ORDER.filter(id => SOLD_PLANS.includes(id)).map(id => {
            const p = PLANS[id as PlanId];
            const isRec = id === recommended;
            const isCurrent = id === current;
            return (
              <div key={id} style={{ background: 'var(--bg-elevated)', border: `1px solid ${isRec ? 'color-mix(in srgb, var(--accent) 55%, transparent)' : 'var(--border-subtle)'}`, borderRadius: T.radius.card, padding: 16, position: 'relative', display: 'flex', flexDirection: 'column' }}>
                {isRec && <div style={{ position: 'absolute', top: -10, left: 16, background: 'var(--accent)', color: 'var(--accent-text)', borderRadius: T.radius.pill, padding: '3px 10px', fontSize: 'var(--fs-xs)', fontWeight: 700 }}>Προτεινόμενο</div>}
                <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: isRec ? 'var(--accent)' : 'var(--text-primary)', marginBottom: 6 }}>{p.name}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 2 }}>
                  <span style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>{feAuto(p.priceMonthly)}</span>
                  {p.priceMonthly > 0 && <span style={{ fontSize: 'var(--fs-base)', color: 'var(--text-secondary)' }}>τον μήνα</span>}
                </div>
                {/* ΚΑΤΩ ΑΠΟ ΤΟ 0,00€ ΤΟ TAGLINE, ΟΧΙ «ΓΙΑ ΠΑΝΤΑ». Από 25.09.2026 ο
                    «Ιδιοκτήτης» είναι δωρεάν πακέτο για ένα ακίνητο (με λίγες ερωτήσεις στη Νόα από 14.12.2026)·
                    υπόσχεση αιωνιότητας δίπλα σε τιμή δεν γράφεται πουθενά. Η
                    γραμμή παίρνει το tagline του ίδιου του πακέτου. */}
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', minHeight: 16 }}>
                  {p.priceAnnual > 0 ? `ή ${feAuto(p.priceAnnual)} τον χρόνο (${feAuto(annualPerMonth(id as PlanId))} τον μήνα)` : p.tagline}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '10px 0 0', lineHeight: 1.5 }}>
                  {p.maxProperties === Infinity ? 'Απεριόριστα ακίνητα' : `Έως ${p.maxProperties} ${p.maxProperties === 1 ? 'ακίνητο' : 'ακίνητα'}`}
                </div>
                {!isCurrent && (
                  <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {PLAN_FEATURES[id as PlanId].slice(0, 3).map((f, i) => (
                      <li key={i} style={{ display: 'flex', gap: 8, fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                        <svg aria-hidden="true" className="po-lead-ico" width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {isCurrent && <div style={{ marginTop: 'auto', paddingTop: 12, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontWeight: 600 }}>Το τρέχον πακέτο</div>}
              </div>
            );
          })}
        </div>
    </Modal>
  );
}

'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΤΑΜΕΙΟ: Η ΠΡΩΤΗ ΟΘΟΝΗ ΜΕΤΑ ΤΗΝ ΕΠΙΒΕΒΑΙΩΣΗ ΤΟΥ EMAIL
// ─────────────────────────────────────────────────────────────────────────
// Ο επισκέπτης διάλεξε πακέτο και κύκλο στον τιμοκατάλογο. Μέχρι τώρα η
// επιλογή του κατέληγε στον πίνακα: μια οθόνη με είκοσι καρτέλες, όπου η
// συνδρομή που μόλις ζήτησε ήταν ένα κουμπί κρυμμένο τρία κλικ μακριά, στις
// Ρυθμίσεις. Το ταμείο ανοίγει εδώ, αμέσως, με το πακέτο και τον κύκλο που
// ταξίδεψαν μαζί του από την πρώτη κάρτα που πάτησε.
//
// ── ΤΡΕΙΣ ΚΑΤΑΛΗΞΕΙΣ ΚΑΙ ΚΑΜΙΑ ΔΕΝ ΕΙΝΑΙ ΑΔΙΕΞΟΔΟ ─────────────────────
// Ο σύνδεσμος του εμπόρου: η κανονική διαδρομή και φεύγουμε αμέσως.
// Ο πίνακας: όταν δεν υπάρχει τίποτα να αγοραστεί — δοκιμαστής, ή πακέτο που
//   δεν αναγνωρίζεται. Δεν λέγεται τίποτα, γιατί δεν συνέβη τίποτα.
// Αυτή η κάρτα: όταν το ταμείο δεν άνοιξε. Όταν η χρέωση δεν είναι καν
//   ενεργή, η οθόνη αυτή δεν φορτώνεται: απαντά το page.tsx χωρίς επιλογέα. Η
//   δοκιμή τρέχει έτσι κι αλλιώς και αυτό λέγεται με λέξεις — μια σιωπηλή
//   ανακατεύθυνση θα άφηνε τον χρήστη να νομίζει ότι πλήρωσε.
//
// ΓΙΑΤΙ ΔΕΝ ΖΕΙ ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ. Η συνεδρία γεννιέται στην ανταλλαγή του
// διακριτικού (app/auth/callback) και το ταμείο είναι σύνδεσμος μιας χρήσης
// με ημερομηνία λήξης: δεν επιτρέπεται να μπει σε καμία μνήμη ενδιάμεσου.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useState } from 'react';
import { SecuredBy } from '../paketa/SecuredBy';
import { SellerLine } from '../paketa/SellerLine';
import { T } from '@/components/tokens';
import { StandaloneCard, CARD_TITLE, CARD_BODY, CARD_NOTE } from '../StandaloneCard';
import { Segmented, Btn } from '@/components/Theme';
import { authClient } from '@/lib/supabase/lazy';
import { PLANS, PLAN_ORDER, SOLD_PAID_PLANS, type PlanId, type BillingCycle } from '@/lib/billing/plans';
import { planFromParam, cycleFromParam } from '@/lib/billing/entitlements';
import { fe } from '@/lib/core/format';
import { MFA_REQUIRED } from '@/lib/auth/mfa';

/** Το πακέτο και το ποσό του, όπως γράφονται πάνω από κάθε κατάληξη. */
function describe(plan: PlanId, cyc: BillingCycle): string {
  return `${PLANS[plan].name}, ${cyc === 'annual'
    ? `με ετήσια χρέωση ${fe(PLANS[plan].priceAnnual)}`
    : `με μηνιαία χρέωση ${fe(PLANS[plan].priceMonthly)}`}`;
}

/**
 * Η δεύτερη επιλογή: το δευτερεύον κουμπί της δημόσιας πλευράς, ίδιο ύψος και
 * σχήμα με το κύριο. Ηταν σύνδεσμος ζωγραφισμένος στο χέρι, με δικό του
 * περίγραμμα και λεκτικό 14 δίπλα σε κύριο κουμπί 15.
 */
const TrialLink = () => (
  <div style={{ marginTop: 8, display: 'grid' }}><Btn variant="secondary" field href="/dashboard">Συνέχεια με τη δοκιμή</Btn></div>
);
/** Η μία ενέργεια της κάρτας όταν δεν υπάρχει επιλογή να γίνει. */
const MainAction = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <div style={{ marginTop: 24, display: 'grid' }}><Btn variant="primary" field href={href}>{children}</Btn></div>
);

type Stage = 'opening' | 'choose' | 'confirm' | 'closed' | 'anonymous';

/**
 * ΤΑ ΛΟΓΙΑ ΕΡΧΟΝΤΑΙ ΑΠΟ ΤΟΝ ΔΙΑΚΟΜΙΣΤΗ. Η οθόνη τρέχει στον περιηγητή και δεν
 * ξέρει ποιος έμπορος εισπράττει· τα ίδια κείμενα με τους Ορους της τα δίνει
 * το page.tsx (lib/legal/billingWords.ts).
 */
export default function CheckoutLanding({ priceFromWord, firstCharge, moneyBack, payWith = null, securedBy, securedHref, securedLead, securedLogo, seller = null }: { priceFromWord: string; firstCharge: string; moneyBack: string; payWith?: string | null; securedBy: string | null; securedHref: string; securedLead?: string | null; securedLogo?: { readonly viewBox: string; readonly d: string }; seller?: { line: string; termsUrl: string; termsLabel: string } | null }) {
  const [stage, setStage] = useState<Stage>('opening');
  const [note, setNote] = useState('');
  const [what, setWhat] = useState('');
  // Η σύνδεση ξέρει να γυρίσει εδώ με το πακέτο (lib/billing/entitlements.ts,
  // `checkoutLanding`), αρκεί να της το πει η διεύθυνση.
  const [signIn, setSignIn] = useState('/login');

  // Ο κύκλος του επιλογέα. Ξεκινά μηνιαίος: είναι η μικρότερη δέσμευση και
  // όποιος θέλει ετήσια το λέει μόνος του.
  const [cycle, setCycle] = useState<BillingCycle>('annual');
  // Το πακέτο που ταξίδεψε στη διεύθυνση, ώσπου να πει ο χρήστης «πληρωμή».
  const [picked, setPicked] = useState<{ plan: PlanId; cycle: BillingCycle } | null>(null);

  /**
   * Ζητά τον σύνδεσμο του ταμείου και φεύγει.
   *
   * ΤΟ ΙΔΙΟ ΜΟΝΟΠΑΤΙ ΚΑΙ ΓΙΑ ΤΙΣ ΔΥΟ ΑΦΕΤΗΡΙΕΣ — αυτόν που ήρθε με πακέτο στη
   * διεύθυνση και αυτόν που το διάλεξε εδώ. Δύο αντίγραφα θα απέκλιναν στην
   * πρώτη αλλαγή και η μία από τις δύο διαδρομές θα έσπαγε σιωπηλά.
   */
  const open = useCallback(async (plan: PlanId, cyc: BillingCycle) => {
    setStage('opening');
    setWhat(describe(plan, cyc));
    try {
      const res = await fetch(`/api/billing/checkout?plan=${plan}&cycle=${cyc}`);
      const body = await res.json() as { url?: string | null; tester?: boolean; note?: string; error?: string };
      if (body.url) { window.location.replace(body.url); return; }
      // ── Η ΣΥΝΕΔΡΙΑ ΧΡΩΣΤΑ ΤΟΝ ΕΞΑΨΗΦΙΟ ──────────────────────────────────
      // Το ταμείο είναι δημόσια σελίδα, οπότε ο διαμεσολαβητής δεν γυρίζει
      // εδώ πίσω τη μισή συνεδρία. Η διαδρομή όμως την κόβει (403). Χωρίς
      // αυτή τη γραμμή η οθόνη θα έλεγε «δεν άνοιξε» για κάτι που λύνεται με
      // έναν κωδικό: η σύνδεση τον ζητά και γυρίζει εδώ με το ίδιο πακέτο.
      if (body.error === MFA_REQUIRED) { window.location.replace(`/login?plan=${plan}&cycle=${cyc}`); return; }
      // Ο δοκιμαστής δεν έχει τι να αγοράσει: το προϊόν του δίνεται ολόκληρο.
      if (body.tester) { window.location.replace('/dashboard'); return; }
      setNote(body.note || '');
      setStage('closed');
    } catch {
      setStage('closed');
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const q = new URLSearchParams(window.location.search);
      const plan = planFromParam(q.get('plan'));

      // Η ΣΥΝΕΔΡΙΑ ΠΡΩΤΑ. Χωρίς αυτήν το ταμείο θα απαντούσε 401 και η οθόνη
      // θα έλεγε «δεν άνοιξε» για κάτι που απλώς δεν ρωτήθηκε ποτέ σωστά.
      const { data, error } = await (await authClient()).auth.getUser();
      if (!alive) return;
      // Σφάλμα ανάγνωσης δεν είναι «συνδεδεμένος». Αν δεν μπορούμε να
      // αποδείξουμε τη συνεδρία, το ταμείο θα απαντούσε 401 και η οθόνη θα
      // κατηγορούσε τη χρέωση για κάτι που δεν έφταιξε.
      if (error || !data.user) {
        if (plan) setSignIn(`/login?plan=${plan}&cycle=${cycleFromParam(q.get('cycle'))}`);
        setStage('anonymous');
        return;
      }

      // ── ΧΩΡΙΣ ΠΑΚΕΤΟ ΔΕΝ ΠΑΕΙ ΣΤΟΝ ΠΙΝΑΚΑ, ΡΩΤΑΕΙ ─────────────────────
      // ΕΔΩ ΗΤΑΝ Η ΔΙΑΡΡΟΗ ΤΟΥ ΧΩΝΙΟΥ ΚΑΙ ΗΤΑΝ ΣΤΗ ΣΥΝΗΘΕΣΤΕΡΗ ΔΙΑΔΡΟΜΗ.
      // Το κουμπί «Ξεκίνα δωρεάν» της αρχικής και της κεφαλίδας πάει στο
      // /signup ΧΩΡΙΣ πακέτο — πακέτο κουβαλά μόνο όποιος πάτησε κάρτα μέσα
      // στον τιμοκατάλογο. Ολοι οι υπόλοιποι έφταναν εδώ με άδεια διεύθυνση,
      // ανακατευθύνονταν σιωπηλά στον πίνακα και δεν τους ρωτούσε ΠΟΤΕ
      // κανείς τι πακέτο θέλουν: η δοκιμή έτρεχε τριάντα ημέρες και μετά ο
      // λογαριασμός έμενε σε αναμονή, χωρίς να έχει δει ούτε μία φορά τιμή.
      if (!plan) { setStage('choose'); return; }

      // ── ΠΡΙΝ ΑΠΟ ΤΟ ΤΑΜΕΙΟ, ΕΝΑ ΠΑΤΗΜΑ ΠΟΥ ΛΕΕΙ ΤΙ ΘΑ ΣΥΜΒΕΙ ──────────
      // Η συνδρομή χρεώνεται τη στιγμή της αγοράς, ενώ η δοκιμή των τριάντα
      // ημερών τρέχει χωρίς κάρτα για κάθε νέο λογαριασμό. Η οθόνη άνοιγε
      // το ταμείο αμέσως, λέγοντας «οι πρώτες 30 ημέρες είναι χωρίς
      // χρέωση»: ο πελάτης πλήρωνε την πρώτη μέρα αφού διάβασε το αντίθετο
      // (έλεγχος 27.09.2026, P0). Τώρα βλέπει το ποσό, ότι χρεώνεται σήμερα
      // και ότι μπορεί να συνεχίσει με τη δοκιμή χωρίς να πληρώσει τίποτα.
      const cyc = cycleFromParam(q.get('cycle'));
      setPicked({ plan, cycle: cyc });
      setWhat(describe(plan, cyc));
      setStage('confirm');
    })();
    return () => { alive = false; };
  }, [open]);

  return (
    <StandaloneCard>
        <h1 style={CARD_TITLE}>
          {stage === 'choose' ? 'Διάλεξε πακέτο' : 'Ολοκλήρωση συνδρομής'}
        </h1>

        {/* Η ΕΠΙΛΟΓΗ ΦΑΙΝΕΤΑΙ ΣΕ ΚΑΘΕ ΚΑΤΑΛΗΞΗ. Ο χρήστης την έκανε τρεις
            οθόνες πριν και ανάμεσα μεσολάβησε ένα email: το να τη δει
            γραμμένη είναι η μόνη απόδειξη ότι ταξίδεψε σωστά. */}
        {what && (
          <div style={{ ...CARD_BODY, margin: 0, paddingTop: T.sp.lg }}>
            Το πακέτο σου: <strong style={{ color: 'var(--text-primary)' }}>{what}</strong>.
          </div>
        )}

        {/* ── Ο ΕΠΙΛΟΓΕΑΣ ──────────────────────────────────────────────────
            ΤΕΣΣΕΡΙΣ ΣΕΙΡΕΣ, ΟΧΙ ΤΕΣΣΕΡΙΣ ΚΑΡΤΕΣ. Ο τιμοκατάλογος της αρχικής
            πουλάει: έχει χαρακτηριστικά, σήματα και σύγκριση. Εδώ ο χρήστης
            ΕΧΕΙ ΗΔΗ αποφασίσει να ξεκινήσει — του λείπει μόνο το ποιο. Μια
            σειρά ανά πακέτο, όνομα αριστερά, ποσό δεξιά, ίδιος άξονας με την
            κάρτα της εγγραφής.
            ΤΟ ΟΡΙΟ ΑΚΙΝΗΤΩΝ ΕΙΝΑΙ ΤΟ ΜΟΝΟ ΧΑΡΑΚΤΗΡΙΣΤΙΚΟ ΠΟΥ ΜΕΝΕΙ, γιατί
            είναι το μόνο που αποφασίζει πραγματικά ποιο πακέτο χρειάζεται. */}
        {stage === 'choose' && (
          <div style={{ paddingTop: T.sp.xl }}>
            <div style={{ marginBottom: 14 }}>
              <Segmented label="Χρέωση" fill value={cycle} onChange={setCycle}
                options={[{ value: 'monthly', label: 'Μηνιαία' }, { value: 'annual', label: 'Ετήσια' }]} />
            </div>

            <div style={{ display: 'grid', gap: 8 }}>
              {PLAN_ORDER.filter(id => SOLD_PAID_PLANS.includes(id)).map(id => {
                const p = PLANS[id];
                const price = cycle === 'annual' ? p.priceAnnual : p.priceMonthly;
                const limit = Number.isFinite(p.propertyCap)
                  ? (p.propertyCap === 1 ? '1\u00A0ακίνητο' : `Έως ${p.propertyCap}\u00A0ακίνητα`)
                  : 'Χωρίς όριο ακινήτων';
                return (
                  <button key={id} type="button" onClick={() => open(id, cycle)}
                    className="po-choice"
                    style={{ display: 'grid', gridTemplateColumns: '1fr auto', columnGap: 14, rowGap: 2,
                      alignItems: 'baseline', width: '100%', minHeight: 58, padding: '11px 14px', textAlign: 'left',
                      // ΤΟ ΠΕΡΙΓΡΑΜΜΑ ΚΑΙ ΤΟ ΦΟΝΤΟ ΤΑ ΔΙΝΕΙ Η `po-choice`. Γραμμένα εδώ,
                      // ακύρωναν την κλάση: στην οθόνη που ΖΗΤΑΕΙ ΤΗΝ ΚΑΡΤΑ, η σειρά του
                      // πακέτου δεν αντιδρούσε ούτε στο ποντίκι ούτε στο πληκτρολόγιο.
                      borderRadius: T.radius.inner, borderWidth: 1, borderStyle: 'solid',
                      cursor: 'pointer', fontFamily: T.font.sans }}>
                    <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.015em' }}>{p.name}</span>
                    <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', textAlign: 'right',
                      fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{priceFromWord} {fe(price)}</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-tertiary)' }}>{limit}</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-tertiary)', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {cycle === 'annual' ? 'τον χρόνο' : 'τον μήνα'}
                    </span>
                  </button>
                );
              })}
            </div>

            <p style={CARD_NOTE}>
              {firstCharge} {moneyBack}
            </p>
            <TrialLink />
          </div>
        )}

        {/* ΤΟ ΚΟΥΜΠΙ ΧΩΡΙΣ ΚΥΛΙΣΗ (30/12/2026, στιγμιότυπο ιδιοκτήτη από iPhone): έντεκα
            σειρές για την υπαναχώρηση το έσπρωχναν στο κάτω μισό. Πριν από το κουμπί
            μένει πότε χρεώνεται· η υπαναχώρηση ολόκληρη ακριβώς από κάτω. */}
        {stage === 'confirm' && picked && (
          <>
            <p style={CARD_NOTE}>{firstCharge}</p>
            <div style={{ marginTop: 20, display: 'grid' }}>
              <Btn variant="primary" size="lg" field onClick={() => open(picked.plan, picked.cycle)}>
                Πληρωμή {fe(picked.cycle === 'annual' ? PLANS[picked.plan].priceAnnual : PLANS[picked.plan].priceMonthly)}
              </Btn>
            </div>
            {payWith && <p style={{ ...CARD_NOTE, textAlign: 'center', margin: '10px 0 0' }}>{payWith}</p>}
            {/* ΤΟ ΣΗΜΑ ΚΑΤΩ ΑΠΟ ΤΟ ΚΟΥΜΠΙ, ΟΧΙ ΣΤΑ ΠΑΚΕΤΑ ΜΟΝΟ. Εδώ ρωτά ο πελάτης «πού
                θα δώσω την κάρτα μου»: ένα κλικ πριν ανοίξει η σελίδα του εμπόρου. */}
            {securedBy && <div style={{ textAlign: 'center' }}><SecuredBy text={securedBy} href={securedHref} lead={securedLead} logo={securedLogo} /></div>}
            {/* Ο ΠΩΛΗΤΗΣ ΠΡΙΝ ΑΠΟ ΤΗΝ ΠΛΗΡΩΜΗ (απόφαση ιδιοκτήτη 21/10/2026): από ποιον
                αγοράζεις, ποιος εκδίδει την απόδειξη και οι όροι του. */}
            <SellerLine seller={seller} />
            <TrialLink />
            <p style={CARD_NOTE}>{moneyBack}</p>
          </>
        )}

        {stage === 'opening' && (
          <div role="status" style={{ padding: '26px 0 4px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 15 }}>Ανοίγει το ταμείο…</div>
        )}

        {stage === 'closed' && (
          <>
            <p style={CARD_BODY}>
              Η πληρωμή δεν άνοιξε αυτή τη στιγμή. {note || 'Η δοκιμή σου τρέχει κανονικά και τη συνδρομή την ολοκληρώνεις όποτε θέλεις από τον «Λογαριασμό».'}
            </p>
            <MainAction href="/dashboard">Συνέχεια στην εφαρμογή</MainAction>
          </>
        )}

        {stage === 'anonymous' && (
          <>
            <p style={CARD_BODY}>
              Ο σύνδεσμος άνοιξε χωρίς ενεργή συνεδρία. Συνδέσου με το email σου
              {signIn === '/login' ? ' και συνέχισε τη συνδρομή από τον «Λογαριασμό».' : ' και η πληρωμή ανοίγει ξανά με το ίδιο πακέτο.'}
            </p>
            <MainAction href={signIn}>Σύνδεση</MainAction>
          </>
        )}
    </StandaloneCard>
  );
}

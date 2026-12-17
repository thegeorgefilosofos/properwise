// ═══════════════════════════════════════════════════════════════════════════
// Η ΟΘΟΝΗ «ΠΑΚΕΤΑ» ΜΕΣΑ ΣΤΗΝ ΕΦΑΡΜΟΓΗ, ΓΙΑ ΣΤΙΓΜΙΟΤΥΠΑ (`?c=paketa`)
// ─────────────────────────────────────────────────────────────────────────
// Λογαριασμός → Πακέτο → Διαχείριση: η σύγκριση πακέτων και η κάρτα της
// συνδρομής από κάτω, όπως τις στήνει το TabSettings. Δεν είχε σκηνή: η σκηνή
// `billing` αποδίδει μόνο την κάρτα.
//
// ΟΙ ΛΕΞΕΙΣ ΤΗΣ ΧΡΕΩΣΗΣ ΕΡΧΟΝΤΑΙ ΑΠΟ ΤΟΝ ΚΩΔΙΚΑ, ΟΠΩΣ ΣΤΗ ΔΙΑΔΡΟΜΗ. Ο πάγκος
// είναι αρχείο, οπότε το `/api/billing/words` και το probe του ταμείου δεν
// απαντούν. Το `billingWords()` τραβά τον έμπορο (node:crypto) και δεν
// χτίζεται για τον περιηγητή· όποιος φωτογραφίζει το τρέχει σε Node και το
// δίνει στη σελίδα ως `window.__billingApi` (σώμα του /words και του probe).
// Χωρίς αυτό η σκηνή μένει όπως κάθε άλλη: καμία απάντηση, καμία λέξη χρέωσης.
//
// ΔΕΝ ΕΙΝΑΙ ΣΤΟ scripts/lib/scenes.mjs: εκεί θα πρόσθετε στις καστάνιες της
// Νόας νέα επιφάνεια και η βάση ανεβαίνει μόνο με απόφαση ανθρώπου.
//
// Παράμετροι: `paid=owner|agency|office` (πληρωμένο πακέτο), `cycle=monthly|annual`
// (ο κύκλος της συνδρομής, προεπιλογή ετήσια), `trial=1`.
// ═══════════════════════════════════════════════════════════════════════════
import { useState } from 'react';
import { Paper } from '@/components/Paper';
import PlanComparison from '@/app/dashboard/components/PlanComparison';
import Billing from '@/app/dashboard/components/Billing';
import { normalizePlan } from '@/lib/billing/plans';

let installed = false;
function installBillingApi() {
  if (installed) return;
  installed = true;
  const api = (window as unknown as { __billingApi?: { words: unknown; probe: unknown } }).__billingApi;
  if (!api) return;
  const json = (b: unknown) => new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } });
  const orig = window.fetch.bind(window);
  window.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes('/api/billing/words')) return json(api.words);
    if (u.includes('/api/billing/checkout')) return json(api.probe);
    if (u.includes('/api/billing/diagnostic')) return new Response('{}', { status: 403 });
    return orig(url, init);
  };
}

// ΤΟ ΠΡΟΦΙΛ ΧΡΕΩΣΗΣ ΤΑΙΡΙΑΖΕΙ ΜΕ ΤΗΝ ΠΑΡΑΛΛΑΓΗ. Η κοινή ψεύτικη βάση έχει
// ενεργή συνδρομή «agency»· χωρίς αυτό, η παραλλαγή χωρίς συνδρομή έδειχνε
// στην κάρτα «Ενεργή» κάτω από σύγκριση που έλεγε το αντίθετο.
let profiled = false;
function installProfile(paid: string, cycle: 'monthly' | 'annual') {
  if (profiled) return;
  profiled = true;
  const w = window as unknown as { __respond?: (c: { table: string; op: string; single?: boolean }) => unknown };
  const base = w.__respond;
  const row = paid === 'free'
    ? { user_id: 'u1', plan: 'free', subscription_status: '', profile_type: 'individual', full_name: 'Λογαριασμός δοκιμών' }
    : { user_id: 'u1', plan: paid, subscription_status: 'active', billing_cycle: cycle, mor_subscription_id: 'sub_bench', mor_renews_at: '2027-03-01', profile_type: 'individual', full_name: 'Λογαριασμός δοκιμών' };
  w.__respond = c => (c.table === 'billing_profiles' && c.op === 'select' ? { data: c.single ? row : [row], error: null } : base?.(c));
}

export function PaketaScene({ params }: { params: URLSearchParams }) {
  useState(installBillingApi);
  const cycle = params.get('cycle') === 'monthly' ? 'monthly' : 'annual';
  useState(() => installProfile(normalizePlan(params.get('paid') || 'free'), cycle));
  const paid = normalizePlan(params.get('paid') || 'free');
  const current = params.get('trial') === '1' ? 'owner' : paid;
  return (
    <Paper measure="form">
      <div>
        {/* Ο κύκλος όπως τον δίνει το TabSettings: μόνο με πληρωμένο πακέτο. */}
        <PlanComparison profileType="individual" currentPlan={current} paidPlan={paid} paidCycle={paid !== 'free' ? cycle : null} onUpgrade={() => {}} />
        <Billing userId="u1" />
      </div>
    </Paper>
  );
}

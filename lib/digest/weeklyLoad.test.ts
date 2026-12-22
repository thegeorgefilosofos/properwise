// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ ΒΛΕΠΕΙ ΤΗΝ ΑΝΤΑΜΟΙΒΗ ΤΟΥ ΓΡΑΦΕΙΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Απόφαση ιδιοκτήτη 22/12/2026. Η σύνοψη τρέχει με τον ρόλο υπηρεσίας, χωρίς
// `auth.uid()`, οπότε η `my_firm_reward` του πίνακα δεν της λέει τίποτα. Μέλος
// γραφείου με την ανταμοιβή που έχει και δικά του ακίνητα έβλεπε στο email το
// χαμηλότερο πακέτο από την οθόνη. Εδώ:
//   · το πακέτο της σύνοψης παίρνει την ανταμοιβή όπως το useDashboard·
//   · η ανάγνωση ρωτά τη βάση για ΑΥΤΟΝ τον χρήστη (`firm_reward_for`) και
//     ό,τι δεν είναι σαφές «ναι» μετρά ως «όχι».
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import { weeklyPlanOf } from './weeklyLoad';
import { firmRewardFor } from '@/lib/data/firms';
import { FIRM_REWARD_PLAN } from '@/lib/billing/entitlements';

let passed = 0, failed = 0;
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const old = '2025-01-01T00:00:00Z';
const user = { id: 'u1', email: 'u@x', name: null, lang: 'el' as const, createdAt: old, trialSource: undefined };
const freeRow = { plan: 'free', trial_used_at: old };

// ── Το πακέτο της σύνοψης ─────────────────────────────────────────────────
{
  ok('χωρίς ανταμοιβή μένει το πακέτο του λογαριασμού', weeklyPlanOf(freeRow, false, false, user) === 'free');
  ok('με την ανταμοιβή του γραφείου, το πακέτο της ανταμοιβής', weeklyPlanOf(freeRow, false, true, user) === FIRM_REWARD_PLAN);
  ok('η ανταμοιβή δεν κατεβάζει υψηλότερο πακέτο', weeklyPlanOf({ ...freeRow, plan: 'agency' }, false, true, user) === 'agency');
}

// ── Η ανάγνωση της βάσης ──────────────────────────────────────────────────
async function main() {
  const calls: Array<{ fn: string; args: unknown }> = [];
  const fake = (res: { data: unknown; error: unknown }) => ({
    rpc: async (fn: string, args: unknown) => { calls.push({ fn, args }); return res; },
  }) as unknown as SupabaseClient;

  ok('ρωτά τη βάση για τον συγκεκριμένο χρήστη',
    await firmRewardFor(fake({ data: true, error: null }), 'u1') === true
    && calls[0]?.fn === 'firm_reward_for' && (calls[0]?.args as { p_uid?: string })?.p_uid === 'u1');
  ok('«όχι» από τη βάση', await firmRewardFor(fake({ data: false, error: null }), 'u1') === false);
  ok('σφάλμα ανάγνωσης: καμία ανταμοιβή', await firmRewardFor(fake({ data: true, error: { message: 'x' } }), 'u1') === false);
  ok('ό,τι δεν είναι σαφές «ναι»: όχι', await firmRewardFor(fake({ data: 'true', error: null }), 'u1') === false);

  console.log(`digest/weeklyLoad.test.ts: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}
void main();

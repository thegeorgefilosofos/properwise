// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΠΕΓΓΡΑΦΗ ΑΠΟ ΤΗΝ ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ: ΣΒΗΝΕΙ ΑΥΤΗΝ ΚΑΙ ΜΟΝΟ ΑΥΤΗΝ
// ─────────────────────────────────────────────────────────────────────────
// Το κουπόνι είναι το ίδιο με των ενημερωτικών (`email_marketing_prefs`). Το
// «σταμάτα τη σύνοψη» δεν αγγίζει τα ενημερωτικά και ένα σφάλμα της βάσης δεν
// λέγεται ποτέ «ο σύνδεσμος έληξε».
// ═══════════════════════════════════════════════════════════════════════════
import { stopWeeklyByToken, unsubscribeScope, type StopDb } from './weeklyUnsubscribe';
import { WEEKLY_DIGEST_KEY, WEEKLY_ONLY } from './weeklyPref';

let passed = 0, failed = 0;
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

function fakeDb(row: { user_id: string } | null, opts: { readError?: boolean; writeError?: boolean } = {}) {
  const writes: { id: string; meta: Record<string, unknown> }[] = [];
  const touched: string[] = [];
  const db: StopDb = {
    from(table: string) {
      touched.push(table);
      return {
        select: () => ({ eq: () => ({ maybeSingle: async () => opts.readError ? { data: null, error: { message: 'down' } } : { data: row, error: null } }) }),
      };
    },
    auth: { admin: { updateUserById: async (id: string, attrs: { user_metadata: Record<string, unknown> }) => {
      writes.push({ id, meta: attrs.user_metadata });
      return { error: opts.writeError ? { message: 'x' } : null };
    } } },
  };
  return { db, writes, touched };
}

async function main() {
  const NOW = new Date('2026-11-30T10:00:00Z');

  {
    const { db, writes, touched } = fakeDb({ user_id: 'u1' });
    const r = await stopWeeklyByToken(db, 'tok', NOW);
    ok('βρέθηκε: σταμάτησε', r === 'stopped');
    ok('γράφει μόνο τη σύνοψη, κλειστή, με χρόνο', writes.length === 1 && writes[0].id === 'u1'
      && writes[0].meta[WEEKLY_DIGEST_KEY] === false && Object.keys(writes[0].meta).length === 2);
    ok('δεν γράφει στον πίνακα των ενημερωτικών', touched.every(t => t === 'email_marketing_prefs'));
  }
  {
    const { db, writes } = fakeDb(null);
    ok('άγνωστο κουπόνι: δεν βρέθηκε', await stopWeeklyByToken(db, 'tok', NOW) === 'not_found' && writes.length === 0);
  }
  {
    const { db, writes } = fakeDb({ user_id: 'u1' }, { readError: true });
    ok('σφάλμα ανάγνωσης: σφάλμα, όχι «έληξε»', await stopWeeklyByToken(db, 'tok', NOW) === 'error' && writes.length === 0);
  }
  {
    const { db } = fakeDb({ user_id: 'u1' }, { writeError: true });
    ok('σφάλμα εγγραφής: σφάλμα', await stopWeeklyByToken(db, 'tok', NOW) === 'error');
  }

  // ── Η διεύθυνση λέει τι σταματά ─────────────────────────────────────────────
  ok('?only=weekly: μόνο η σύνοψη', unsubscribeScope(`?only=${WEEKLY_ONLY}`) === 'weekly');
  ok('χωρίς ερώτημα: όλα τα ενημερωτικά, όπως πριν', unsubscribeScope('') === 'all');
  ok('άγνωστη τιμή: όπως πριν', unsubscribeScope('?only=άλλο') === 'all');

  console.log(`digest/weeklyUnsubscribe.test.ts: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}
void main();

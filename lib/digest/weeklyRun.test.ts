// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ ΣΤΗΝ ΟΥΡΑ: ΣΕ ΠΟΙΟΝ, ΠΟΤΕ, ΜΕ ΠΟΙΟ ΚΛΕΙΔΙ
// ─────────────────────────────────────────────────────────────────────────
// Η εκτέλεση παίρνει τις αναγνώσεις ως εξαρτήσεις, ώστε εδώ να ελέγχεται η
// απόφαση χωρίς βάση: μόνο Δευτέρα, μόνο όσοι την άναψαν, τίποτα όταν δεν
// εκκρεμεί τίποτα, τίποτα όταν η ανάγνωση απέτυχε.
// ═══════════════════════════════════════════════════════════════════════════
import { runWeeklyDigest, digestUsersOf, type RunDeps, type EnqueueRow } from './weeklyRun';
import { weekKey, type WeeklyInput } from './weekly';
import { WEEKLY_DIGEST_COPY_ID, WEEKLY_DIGEST_KEY } from './weeklyPref';

let passed = 0, failed = 0;
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const APP = 'https://app.example';
const MONDAY = new Date('2026-11-30T05:00:00Z');
const TUESDAY = new Date('2026-12-01T05:00:00Z');

// ── Ποιοι λογαριασμοί ─────────────────────────────────────────────────────
{
  const raw = [
    { id: 'a', email: 'a@x', email_confirmed_at: '2026-01-01', user_metadata: { [WEEKLY_DIGEST_KEY]: true, full_name: 'Άννα' } },
    { id: 'b', email: 'b@x', email_confirmed_at: '2026-01-01', user_metadata: {} },
    { id: 'c', email: 'c@x', email_confirmed_at: null, user_metadata: { [WEEKLY_DIGEST_KEY]: true } },
    { id: 'd', email: null, email_confirmed_at: '2026-01-01', user_metadata: { [WEEKLY_DIGEST_KEY]: true } },
    { id: 'e', email: 'e@x', email_confirmed_at: '2026-01-01', user_metadata: { [WEEKLY_DIGEST_KEY]: true, msg_locale: 'en' } },
  ];
  const u = digestUsersOf(raw);
  ok('μόνο όσοι την άναψαν, με επιβεβαιωμένη διεύθυνση', u.map(x => x.id).join() === 'a,e');
  ok('το όνομα για την προσφώνηση', u[0].name === 'Άννα');
  ok('η γλώσσα των μηνυμάτων του λογαριασμού', u[0].lang === 'el' && u[1].lang === 'en');
}

const pending = (today: string): WeeklyInput => ({ appUrl: APP, lang: 'el', today, year: null, rent: [], deadlines: [], inbox: 2 });
const quiet = (today: string): WeeklyInput => ({ ...pending(today), inbox: 0 });

function deps(over: Partial<RunDeps> = {}) {
  const sent: EnqueueRow[] = [];
  const loads: string[] = [];
  const d: RunDeps = {
    users: async () => ({ rows: [
      { id: 'a', email: 'a@x', name: 'Άννα', lang: 'el' },
      { id: 'b', email: 'b@x', name: null, lang: 'el' },
      { id: 'c', email: 'c@x', name: null, lang: 'el' },
    ], error: null }),
    load: async (u, today) => { loads.push(u.id); return u.id === 'a' ? pending(today) : u.id === 'b' ? quiet(today) : null; },
    enqueue: async (row) => { sent.push(row); return { error: null }; },
    ...over,
  };
  return { d, sent, loads };
}

async function main() {
  // ── Οχι Δευτέρα: τίποτα δεν διαβάζεται ─────────────────────────────────────
  {
    const { d, sent, loads } = deps();
    const r = await runWeeklyDigest(TUESDAY, d);
    ok('Τρίτη: ούτε ανάγνωση ούτε ουρά', r.day === false && sent.length === 0 && loads.length === 0);
  }

  // ── Δευτέρα ───────────────────────────────────────────────────────────────
  {
    const { d, sent } = deps();
    const r = await runWeeklyDigest(MONDAY, d);
    ok('ένα μήνυμα: μόνο όποιος έχει κάτι', sent.length === 1 && sent[0].email === 'a@x');
    ok('απολογισμός: ένα στην ουρά, ένας ήσυχος, ένας απέτυχε', r.enqueued === 1 && r.quiet === 1 && r.failed === 1);
    ok('το αναγνωριστικό της σύνοψης', sent[0].copyId === WEEKLY_DIGEST_COPY_ID);
    ok('το κλειδί της εβδομάδας', sent[0].dedupKey === weekKey('a', '2026-11-30'));
    ok('λειτουργικό, όχι εμπορικό', sent[0].category === 'operational');
    const items = (sent[0].params.digestItems as { title: string; href: string }[]);
    // Σχετική διαδρομή: τη διεύθυνση της εφαρμογής τη βάζει το πρότυπο από τη
    // δική του ρύθμιση, ώστε Vercel και Supabase να μη χρειάζεται να συμφωνούν.
    ok('τα θέματα με τους συνδέσμους τους, ως διαδρομή της εφαρμογής', items.length === 1 && items[0].href.startsWith('/dashboard?tab='));
    ok('ο λογαριασμός στα params, για τον έλεγχο στην αποστολή', sent[0].params.userId === 'a');
  }

  // ── Αποτυχίες ─────────────────────────────────────────────────────────────
  {
    const { d, sent } = deps({ users: async () => ({ rows: [], error: { message: 'down' } }) });
    const r = await runWeeklyDigest(MONDAY, d);
    ok('οι λογαριασμοί δεν διαβάστηκαν: τίποτα, με σφάλμα', sent.length === 0 && r.error === 'down');
  }
  {
    const { d } = deps({ enqueue: async () => ({ error: { message: 'x' } }) });
    const r = await runWeeklyDigest(MONDAY, d);
    ok('η ουρά απέτυχε: μετριέται, δεν σταματά τους άλλους', r.failed === 2 && r.enqueued === 0);
  }
  {
    const { d } = deps({ load: async () => { throw new Error('boom'); } });
    const r = await runWeeklyDigest(MONDAY, d);
    ok('εξαίρεση σε έναν δεν ρίχνει την εκτέλεση', r.failed === 3);
  }

  console.log(`digest/weeklyRun.test.ts: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}
void main();

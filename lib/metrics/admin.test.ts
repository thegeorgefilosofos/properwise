// npx tsx lib/metrics/admin.test.ts
//
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΜΕΤΡΗΣΕΙΣ ΤΟΥ ΔΙΑΧΕΙΡΙΣΤΗ (21/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Κλειδώνει ότι η μετανάστευση κρατά την πόρτα του app_admins με δεύτερο βήμα,
// ότι οι λέξεις καταλόγου της βάσης είναι αυτές της εφαρμογής, ότι ο αναλυτής
// δεν αφήνει τίποτα άλλο από πλήθη να φτάσει στην οθόνη και ότι το χωνί και
// οι πίνακες αθροίζουν σωστά.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync, readdirSync } from 'node:fs';
import { parseAdminMetrics, valueFunnelLines, activeWeeks, stepTotals, signupFunnelLines, breakdownLines, recentSum, adminMetricsCsv, SOURCE_LABEL, ENTRY_LABEL, PAGE_LABEL } from './admin';
import { SIGNUP_PAGES } from '../analytics/signupPage';
import { SIGNUP_SOURCES, SIGNUP_STEPS } from '../analytics/signupFunnel';
import { SIGNUP_ENTRIES } from '../analytics/signupEntry';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

// ── 1. Η ΜΕΤΑΝΑΣΤΕΥΣΗ ──────────────────────────────────────────────────────
const dir = 'supabase/migrations';
const file = readdirSync(dir).find(f => f.startsWith('20261221120000_'));
ok('υπάρχει η μετανάστευση', !!file);
const sql = file ? readFileSync(`${dir}/${file}`, 'utf8') : '';
{
  ok('security definer με κενό search_path', /security definer\s+set search_path = ''/.test(sql));
  ok('κλειστή σε public, anon και service_role', /revoke all on function public\.metrics_admin\(integer\) from public, anon, service_role/.test(sql));
  ok('ανοιχτή μόνο στον authenticated', /grant execute on function public\.metrics_admin\(integer\) to authenticated;/.test(sql)
    && (sql.match(/grant execute/g) ?? []).length === 1);
  // Ο ίδιος κανόνας με τις πολιτικές app_admins_self και mfa_app_admins.
  ok('η πόρτα: email του διακριτικού', sql.includes("a.email = (auth.jwt() ->> 'email')"));
  ok('η πόρτα: δεύτερο βήμα', sql.includes('private.mfa_satisfied()'));
  ok('η πόρτα πριν από κάθε ανάγνωση', sql.indexOf('private.mfa_satisfied()') < sql.indexOf('public.signup_funnel f'));
  ok('έξω οι λογαριασμοί του app_admins', sql.includes('join public.app_admins a on lower(a.email) = lower(u.email)'));
  ok('ώρα Ελλάδας', (sql.match(/Europe\/Athens/g) ?? []).length >= 3);
  const fnBody = sql.slice(sql.indexOf('as $$'), sql.lastIndexOf('$$;'));
  ok('κανένα email ή αναγνωριστικό στην απάντηση', !/'(email|user_id|id|referred_user_id|referrer_user_id|amount_eur)'\s*,/.test(fnBody));
  ok('η probe τρέχει στο db-replay', readFileSync('scripts/db-replay.sh', 'utf8').includes('scripts/db/metrics-admin-probe.sql'));
}

// ── 1β. Η ΤΕΛΕΥΤΑΙΑ ΓΡΑΦΗ ΤΗΣ ΣΥΝΑΡΤΗΣΗΣ ΚΡΑΤΑ ΤΗΝ ΠΟΡΤΑ ΚΑΙ ΔΙΝΕΙ ΤΗΝ ΠΡΩΤΗ ΣΕΛΙΔΑ ──
{
  const all = readdirSync(dir).filter(f => f.endsWith('.sql')).sort().map(f => readFileSync(`${dir}/${f}`, 'utf8')).join('\n');
  const at = all.lastIndexOf('create or replace function public.metrics_admin(');
  const last = all.slice(at, all.indexOf('\n$$;', at));
  ok('η τελευταία γραφή δίνει την πρώτη σελίδα', last.includes("'by_page'") && /select f\.day, f\.step, f\.source, f\.entry, f\.page, f\.n/.test(last));
  ok('η τελευταία γραφή κρατά την πόρτα', last.includes("a.email = (auth.jwt() ->> 'email')") && last.includes('private.mfa_satisfied()') && /set search_path = ''/.test(last));
}

// ── 2. ΟΙ ΚΑΤΑΛΟΓΟΙ ΕΧΟΥΝ ΟΝΟΜΑ ────────────────────────────────────────────
ok('κάθε πηγή έχει όνομα', SIGNUP_SOURCES.every(s => !!SOURCE_LABEL[s]));
ok('κάθε είσοδος έχει όνομα', SIGNUP_ENTRIES.every(e => !!ENTRY_LABEL[e]));
ok('κάθε ομάδα πρώτης σελίδας έχει όνομα', SIGNUP_PAGES.every(e => !!PAGE_LABEL[e]));

// ── 3. Ο ΑΝΑΛΥΤΗΣ ─────────────────────────────────────────────────────────
const RAW = {
  generated_on: '2026-12-21', weeks: 2,
  snapshot: { users: 15, activated: 6, active_7d: 4, active_30d: 9, paying_now: 0 },
  weekly: [
    { week_start: '2026-12-21', signups: 1, activated: 1, d1_eligible: 0, d1_active: 0, d7_eligible: 0, d7_active: 0, d30_eligible: 0, d30_active: 0, active_users: 3, scans: 0, new_paying: 0 },
    { week_start: '2026-12-14', signups: 3, activated: 1, d1_eligible: 3, d1_active: 1, d7_eligible: 0, d7_active: 0, d30_eligible: 0, d30_active: 0, active_users: 5, scans: 2, new_paying: 0 },
  ],
  value_funnel: [{ week_start: '2026-12-21', visits: 20, signups: 1, with_property: 1, e2_exported: 0, asked_noa: 0 }],
  signup: {
    weekly: [
      { week_start: '2026-12-14', step: 'view', n: 30 }, { week_start: '2026-12-21', step: 'view', n: 20 },
      { week_start: '2026-12-21', step: 'sent', n: 1 }, { week_start: 'χθες', step: 'view', n: 99 },
    ],
    by_source: [
      { source: 'instagram', step: 'view', n: 30 }, { source: 'instagram', step: 'app_note', n: 8 },
      { source: 'direct', step: 'view', n: 20 }, { source: 'direct', step: 'submit', n: 4 }, { source: 'direct', step: 'sent', n: 3 },
      { source: 'google', step: 'google', n: 1 },
      { source: 'evil.example', step: 'view', n: 500 }, { source: 'direct', step: 'drop table', n: 5 }, { source: 'direct', step: 'view', n: -4 },
    ],
    by_entry: [{ entry: 'home', step: 'view', n: 50 }, { entry: 'home', step: 'sent', n: 3 }],
    by_page: [{ page: 'accountant', step: 'view', n: 7 }, { page: 'accountant', step: 'sent', n: 2 }, { page: '/portal/token', step: 'sent', n: 9 }],
  },
  billing: {
    by_plan: [{ plan: 'free', n: 14 }, { plan: 'owner', n: 1 }, { plan: '<b>x</b>', n: 3 }],
    paid: 0, on_trial: 0, comp: 1, hold: 0, testers: 2, trial_ever: 0,
    weekly: [{ week_start: '2026-12-21', checkout_started: 2, trial_started: 0, subscription_started: 0, email: 'a@b.gr' }],
  },
  referral: { weekly: [{ week_start: '2026-12-21', invited: 2, activated: 1, paid: 0, referred_user_id: 'x' }] },
};
{
  ok('μη απάντηση: null', parseAdminMetrics(null) === null && parseAdminMetrics({ error: 'x' }) === null);
  const m = parseAdminMetrics(RAW)!;
  ok('στιγμή', m.snapshot?.users === 15 && m.snapshot.paying_now === 0);
  ok('εβδομάδες από τη βάση', m.weekly.length === 2 && m.weekly[0].week_start === '2026-12-21');
  ok('εβδομάδες σελίδας εγγραφής: χωρίς άκυρη ημερομηνία, πρόσφατη πρώτη',
    m.signup.weekly.length === 2 && m.signup.weekly[0].week_start === '2026-12-21' && m.signup.weekly[0].counts.view === 20 && m.signup.weekly[0].counts.sent === 1);
  const t = stepTotals(m);
  ok('άγνωστη πηγή, άγνωστο βήμα και αρνητικό πλήθος δεν μετρούν', t.view === 50 && t.submit === 4 && t.sent === 3 && t.google === 1 && t.app_note === 8);
  const lines = signupFunnelLines(t);
  const at = (k: string) => lines.find(l => l.key === k)!;
  ok('χωνί: η σελίδα χωρίς ποσοστό', at('view').rate === '' && at('view').n === 50);
  ok('χωνί: φόρμα από τα ανοίγματα', at('submit').rate === '8%');
  ok('χωνί: email από τις φόρμες', at('sent').rate === '75%');
  ok('χωνί: Chrome από την οδηγία, μηδέν', at('chrome').rate === '0%');
  ok('χωνί: η βάση απέρριψε από τις φόρμες', at('error').rate === '0%');
  // Κάθε βήμα του καταλόγου έχει γραμμή: βήμα που μετριέται χωρίς γραμμή δεν το βλέπει κανείς.
  ok('χωνί: κάθε βήμα του καταλόγου στον πίνακα, μία φορά', Object.values(SIGNUP_STEPS).every(k => lines.filter(l => l.key === k).length === 1));
  ok('χωνί: ο σύνδεσμος του email μετρά από τα email που στάλθηκαν', ['confirmed', 'elsewhere', 'continued'].every(k => at(k).of === 'των email'));
  ok('χωνί: μηδενική βάση, κενό ποσοστό (όχι παύλα)', signupFunnelLines({ ...t, view: 0, google: 0 }).find(l => l.key === 'google')!.rate === '');
  const src = breakdownLines(m.signup.bySource, SIGNUP_SOURCES, SOURCE_LABEL);
  ok('πηγές: μόνο όσες έχουν κάτι, οι περισσότερες πρώτες', src.map(s => s.key).join() === 'instagram,direct,google');
  ok('πηγές: «έφτασαν» = Google ή email από τα ανοίγματα', src[1].reached === '15%' && src[0].reached === '0%' && src[2].reached === '');
  const ent = breakdownLines(m.signup.byEntry, SIGNUP_ENTRIES, ENTRY_LABEL);
  ok('είσοδοι', ent.length === 1 && ent[0].label === 'Αρχική' && ent[0].sent === 3);
  const pg = breakdownLines(m.signup.byPage, SIGNUP_PAGES, PAGE_LABEL);
  ok('πρώτη σελίδα: μόνο λέξεις του καταλόγου', pg.length === 1 && pg[0].key === 'accountant' && pg[0].sent === 2 && pg[0].view === 7);
  ok('πρώτη σελίδα: διαδρομή από τη βάση δεν περνά', !JSON.stringify(m).includes('/portal/token'));
  ok('πακέτα: μόνο λέξεις', m.billing.byPlan.map(p => p.plan).join() === 'free,owner');
  ok('πακέτα: πλήθη', m.billing.comp === 1 && m.billing.testers === 2 && m.billing.weekly[0].checkout_started === 2);
  ok('προσκλήσεις', m.referral.weekly[0].invited === 2 && m.referral.weekly[0].activated === 1);
  ok('ό,τι δεν είναι πλήθος δεν περνά', !JSON.stringify(m).includes('a@b.gr') && !JSON.stringify(m).includes('referred_user_id'));
  ok('άθροισμα πρόσφατων εβδομάδων', recentSum(m.weekly, 4, w => w.signups) === 4 && recentSum(m.weekly, 1, w => w.signups) === 1);
  const v = valueFunnelLines([...m.valueFunnel, { week_start: '2026-12-14', visits: 30, signups: 3, with_property: 0, e2_exported: 0, asked_noa: 1 }]);
  ok('χωνί αξίας: αθροίσματα και ποσοστό από το σκαλί του', v.map(x => `${x.n}:${x.rate}`).join() === '50:,4:8%,1:25%,0:0%,1:25%');
  const aw = activeWeeks(m.referral.weekly.concat({ week_start: '2026-12-14', invited: 0, activated: 0, paid: 0 }), ['invited', 'activated', 'paid']);
  ok('εβδομάδες με κίνηση και σύνολο', aw.length === 2 && aw[0].label === '21/12' && aw[1].label === 'Σύνολο' && aw[1].values.join() === '2,1,0');
  ok('καμία κίνηση: κενό', activeWeeks([{ week_start: '2026-12-14', invited: 0 }], ['invited']).length === 0);
  const csv = adminMetricsCsv(m);
  ok('CSV: με ; και όλες οι ενότητες', csv.includes('Πηγή;Ανοίγματα;Google;Επιβεβαίωση;Έφτασαν') && csv.includes('Instagram;30;0;0;0%')
    && csv.includes('Εγγραφές με πρόσκληση') && csv.includes('Ιδιοκτήτης+;1'));
}

console.log(`metrics/admin.test.ts: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);

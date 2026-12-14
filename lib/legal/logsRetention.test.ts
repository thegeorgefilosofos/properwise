// npx tsx lib/legal/logsRetention.test.ts
//
// Η Πολιτική απορρήτου λέει πόσο κρατιούνται η ουρά email και το ιστορικό
// υπενθυμίσεων με τις σταθερές του logsRetention.ts· η βάση σβήνει με την
// `private.prune_logs()`. Αν αλλάξει το ένα χωρίς το άλλο, η σελίδα υπόσχεται
// κάτι που δεν γίνεται.
import { readFileSync, readdirSync } from 'node:fs';
import { OUTBOX_SCRUB_DAYS, OUTBOX_DELETE_DAYS, NOTIFICATION_LOG_MONTHS } from './logsRetention';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

// Η ισχύουσα `prune_logs` είναι της τελευταίας μετανάστευσης που την ορίζει.
const dir = 'supabase/migrations';
const sql = readdirSync(dir).filter(f => f.endsWith('.sql')).sort().reverse()
  .map(f => readFileSync(`${dir}/${f}`, 'utf8')).find(t => t.includes('function private.prune_logs(')) ?? '';
const prune = sql.slice(sql.indexOf('function private.prune_logs('), sql.indexOf('revoke all on function private.prune_logs('));
ok('η συνάρτηση καθαρισμού βρέθηκε', prune.length > 50);

const scrub = prune.slice(prune.indexOf('update public.email_outbox'), prune.indexOf('delete from public.email_outbox'));
ok(`ουρά email: περιεχόμενο και όνομα σβήνουν στις ${OUTBOX_SCRUB_DAYS} ημέρες και στη βάση`,
  scrub.includes(`interval '${OUTBOX_SCRUB_DAYS} days'`) && scrub.includes("params = '{}'::jsonb") && scrub.includes('to_name = null'));
const del = prune.slice(prune.indexOf('delete from public.email_outbox'), prune.indexOf('delete from public.notification_log'));
ok(`ουρά email: η γραμμή σβήνει στις ${OUTBOX_DELETE_DAYS} ημέρες και στη βάση`, del.includes(`interval '${OUTBOX_DELETE_DAYS} days'`));
ok('ουρά email: μόνο σε τελική κατάσταση, ποτέ σε αναμονή', [scrub, del].every(s => s.includes("status in ('sent', 'expired', 'skipped', 'failed')")));
const nl = prune.slice(prune.indexOf('delete from public.notification_log'));
ok(`ιστορικό υπενθυμίσεων: ${NOTIFICATION_LOG_MONTHS} μήνες και στη βάση`, nl.includes(`interval '${NOTIFICATION_LOG_MONTHS} months'`));

// Η σελίδα και η αγγλική της διαβάζουν τις σταθερές, δεν τις ξαναγράφουν.
for (const f of ['app/privacy/page.tsx', 'lib/i18n/en/legal/privacy.ts']) {
  const src = readFileSync(f, 'utf8');
  for (const c of ['OUTBOX_SCRUB_DAYS', 'OUTBOX_DELETE_DAYS', 'NOTIFICATION_LOG_MONTHS']) ok(`${f}: διαβάζει το ${c}`, src.includes(`\${${c}}`));
}

console.log(`logs retention: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);

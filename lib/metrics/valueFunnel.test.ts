// npx tsx lib/metrics/valueFunnel.test.ts
//
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΧΩΝΙ ΤΗΣ ΑΞΙΑΣ: ΕΠΙΣΚΕΨΗ → ΕΓΓΡΑΦΗ → ΑΚΙΝΗΤΟ → Ε2 → ΝΟΑ (14/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Κλειδώνει ότι η συνάρτηση της βάσης δίνει ακριβώς τις στήλες που διαβάζει
// η αναφορά, ότι κάθε σκαλί διαβάζει το γεγονός που γράφει η εφαρμογή, ότι
// είναι κλειστή στον περιηγητή και ότι από τη βάση περνούν μόνο πλήθη.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync, readdirSync } from 'node:fs';
import { VALUE_STEPS, parseValueFunnelRows, valueFunnelText } from './valueFunnel';
import { PRODUCT_EVENTS } from '../analytics/events';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } };

// ── 1. Η ΜΕΤΑΝΑΣΤΕΥΣΗ ──────────────────────────────────────────────────────
const dir = 'supabase/migrations';
const file = readdirSync(dir).find(f => f.startsWith('20261214120000_'));
ok('υπάρχει η μετανάστευση του χωνιού της αξίας', !!file);
const sql = file ? readFileSync(`${dir}/${file}`, 'utf8') : '';
{
  const ret = sql.match(/returns table \(([\s\S]*?)\)\s*language/)?.[1] ?? '';
  const cols = ret.split(',').map(c => c.trim().split(/\s+/)[0]).filter(Boolean);
  ok('οι στήλες της βάσης είναι τα σκαλιά του πίνακα', JSON.stringify(cols) === JSON.stringify(['week_start', ...VALUE_STEPS.map(s => s.key)]));
  ok('κλειστή στον περιηγητή', /revoke all on function public\.metrics_value_funnel\(integer\) from public, anon, authenticated/.test(sql));
  ok('ανοιχτή μόνο στον service_role', /grant execute on function public\.metrics_value_funnel\(integer\) to service_role/.test(sql));
  ok('έξω οι λογαριασμοί του app_admins', sql.includes('public.app_admins'));
  ok('ώρα Ελλάδας', (sql.match(/Europe\/Athens/g) ?? []).length >= 3);
  ok('η επίσκεψη είναι το βήμα view του signup_funnel', sql.includes("f.step = 'view'"));
  for (const e of [PRODUCT_EVENTS.e2_exported, PRODUCT_EVENTS.assistant_asked])
    ok(`διαβάζει το ${e} που γράφει η εφαρμογή`, sql.includes(`e.event = '${e}'`));
  // Το «Ακίνητο» δεν μένει πίσω από το «Ε2»: όποιος κατέβασε Ε2 ή πέρασε δύο
  // ακίνητα μαζί είχε ακίνητο, ακόμη κι αν τα έσβησε μετά. Αλλιώς Ε2 > 100%.
  const prop = sql.match(/\(exists \(select 1 from public\.user_properties[\s\S]*?\) as has_property/)?.[0] ?? '';
  for (const e of [PRODUCT_EVENTS.property_added, PRODUCT_EVENTS.second_property_added, PRODUCT_EVENTS.e2_exported])
    ok(`το «Ακίνητο» μετρά και το ${e}`, prop.includes(`'${e}'`));
}

// ── 2. Η ΑΝΑΓΝΩΣΗ: ΜΟΝΟ ΗΜΕΡΟΜΗΝΙΑ ΚΑΙ ΜΗ ΑΡΝΗΤΙΚΟΙ ΑΚΕΡΑΙΟΙ ───────────────
{
  const rows = parseValueFunnelRows([
    { week_start: '2026-12-14', visits: 40, signups: 10, with_property: 6, e2_exported: 2, asked_noa: 3, email: 'x@y.gr' },
    { week_start: 'όχι ημερομηνία', visits: 1 },
    { week_start: '2026-12-07', visits: -4, signups: 1.5, with_property: '2', e2_exported: null, asked_noa: 0 },
  ]);
  ok('κρατά μόνο γραμμές με ημερομηνία', rows.length === 2);
  ok('κρατά μόνο τα σκαλιά', JSON.stringify(Object.keys(rows[0])) === JSON.stringify(['week_start', 'visits', 'signups', 'with_property', 'e2_exported', 'asked_noa']));
  ok('άκυρο πλήθος γίνεται 0', rows[1].visits === 0 && rows[1].signups === 0 && rows[1].e2_exported === 0);
  ok('ό,τι δεν είναι πίνακας γίνεται κενό', parseValueFunnelRows(null).length === 0 && parseValueFunnelRows({}).length === 0);

  const text = valueFunnelText(rows.slice(0, 1));
  ok('ο πίνακας λέει τα πέντε σκαλιά', ['Επισκέψεις', 'Εγγραφές', 'Ακίνητο', 'Ε2', 'Νόα'].every(l => text.includes(l)));
  ok('ποσοστό από το προηγούμενο σκαλί: Ε2 2 από 6 ακίνητα', text.includes('2 (33%)'));
  ok('η Νόα μετρά από τις εγγραφές, όχι από το Ε2', text.includes('3 (30%)'));
  ok('άδειο διάστημα', valueFunnelText([]).includes('Καμία εγγραφή ακόμη'));
}

console.log(`valueFunnel: ${pass} ✓, ${fail} ✗`);
if (fail) process.exit(1);

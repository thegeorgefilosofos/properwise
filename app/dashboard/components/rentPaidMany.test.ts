// Τρέξε: npx tsx app/dashboard/components/rentPaidMany.test.ts
import { recordRentPaidMany } from './rentPaid';
import type { SupabaseClient } from '@supabase/supabase-js';

let pass = 0, fail = 0;
const eq = (n: string, a: unknown, b: unknown) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) pass++; else { fail++; console.error(`✗ ${n}\n   πήρα ${x}\n   ήθελα ${y}`); } };

type Call = { table: string; op: string; ids: unknown; body?: Record<string, unknown> };
function fake(events: unknown[], refuse = -1) {
  const calls: Call[] = [];
  const from = (table: string) => {
    const call: Call = { table, op: 'select', ids: null };
    const chain: Record<string, unknown> = new Proxy({}, { get: (_t, k: string) => {
      if (k === 'then') return (ok: (v: unknown) => void) => { calls.push(call); ok(calls.length - 1 === refuse ? { data: null, error: { code: '42501' } } : { data: call.op === 'select' ? events : null, error: null }); };
      return (...a: unknown[]) => { if (k === 'update') { call.op = k; call.body = a[0] as Record<string, unknown>; } if (k === 'in' || k === 'eq') call.ids = a[1]; return chain; };
    } });
    return chain;
  };
  return { db: { from } as unknown as SupabaseClient, calls };
}
const refs = (due: string[]) => due.map((d, i) => ({ id: `r${i}`, due: d, year: 2026, month: Number(d.slice(5, 7)), tenantId: `t${i % 2}`, propertyId: `p${i % 2}` }));
const ev = (t: string) => ({ id: `e-${t}`, source: `tenant:${t}:rent_due`, event_date: '2026-01-05', recurrence_exdates: null, recurring: true });

void (async () => {
  const a = fake([ev('t0'), ev('t1')]);
  const r = await recordRentPaidMany(a.db, refs(['2026-11-05', '2026-11-05', '2026-12-05', '2026-12-05']), '2026-12-10', 'Τραπεζική κατάθεση');
  eq('όλες μπήκαν', [r.done, r.error], [4, null]);
  const rent = a.calls.filter(c => c.table === 'rent_payments');
  eq('ένα αίτημα ανά ημέρες καθυστέρησης', rent.map(c => [c.ids, c.body?.days_late]), [[['r0', 'r1'], 35], [['r2', 'r3'], 5]]);
  const cal = a.calls.filter(c => c.table === 'calendar_events');
  eq('μία ανάγνωση και μία εγγραφή ανά υπενθύμιση, με όλους τους μήνες', cal.map(c => [c.op, c.body?.recurrence_exdates ?? null]),
    [['select', null], ['update', ['2026-11-05', '2026-12-05']], ['update', ['2026-11-05', '2026-12-05']]]);
  const b = fake([ev('t0')], 0);
  const p = await recordRentPaidMany(b.db, refs(['2026-11-05', '2026-12-05']), '2026-12-10', null);
  eq('μία ομάδα απέτυχε: η άλλη μπαίνει και το σφάλμα λέγεται', [p.done, p.error?.code], [1, '42501']);
  eq('η υπενθύμιση κλείνει μόνο για ό,τι γράφτηκε', b.calls.find(c => c.table === 'calendar_events')?.ids, ['tenant:t1:rent_due']);
  console.log(`rentPaidMany: ${pass} πέρασαν, ${fail} απέτυχαν`);
  if (fail) process.exit(1);
})();

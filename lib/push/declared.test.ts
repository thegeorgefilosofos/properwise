// npx tsx lib/push/declared.test.ts
//
// Η ΔΗΛΩΣΗ ΤΟΥ ΕΝΟΙΚΙΑΣΤΗ ΣΤΟ ΤΗΛΕΦΩΝΟ ΤΟΥ ΙΔΙΟΚΤΗΤΗ: πότε φεύγει, πότε όχι και
// από πού βγαίνουν ο μήνας και το ποσό. Ψεύτικη βάση, κανένα δίκτυο.
import { readFileSync } from 'node:fs';
import type { SupabaseClient } from '@supabase/supabase-js';
import { declaredMessage, isDeclaredAsk, notifyDeclared, readDeclaredAsk, DECLARED_FRESH_MS } from './declared';
import type { PushMessage } from './message';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

const NOW = Date.parse('2026-12-29T12:00:00Z');
const TOKEN = 'tok_0123456789abcdef', PAY = 'ebebebeb-0000-4000-8000-0000000000da';
type Row = Record<string, unknown>;
const LINK: Row = { token: TOKEN, property_id: 'p1', user_id: 'u1', tenant_id: 't1', active: true, expires_at: null };
const RENT: Row = { id: PAY, property_id: 'p1', tenant_id: 't1', paid: false, tenant_declared: true, tenant_declared_at: '2026-12-29T11:59:00Z', amount: 650, period_month: 12 };
const SUB: Row = { id: 's1', user_id: 'u1', endpoint: 'https://fcm.googleapis.com/x', p256dh: 'a', auth: 'b', last_sent_at: null, failures: 0 };

function base(t: { link?: Row; rent?: Row; subs?: Row[]; allow?: boolean } = {}) {
  const tables: Record<string, Row[]> = {
    portal_links: [{ ...LINK, ...t.link }], rent_payments: [{ ...RENT, ...t.rent }], push_subscriptions: t.subs ?? [SUB],
  };
  const calls: string[] = [], dropped: unknown[] = [];
  const db = {
    from(name: string) {
      let rows = tables[name], del = false;
      const q = {
        select: () => q, delete: () => { del = true; return q; },
        eq: (k: string, v: unknown) => { if (del) dropped.push(v); rows = rows.filter(r => r[k] === v); return q; },
        maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
        then: (f: (r: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(f),
      };
      return q;
    },
    rpc: async (fn: string, a: Row) => { calls.push(`${fn}:${a.p_kind}:${a.p_token}:${a.p_limit}`); return { data: t.allow ?? true, error: null }; },
  } as unknown as SupabaseClient;
  return { db, calls, dropped };
}
async function run(t: Parameters<typeof base>[0] = {}, gone = false) {
  const b = base(t), msgs: PushMessage[] = [];
  const r = await notifyDeclared(b.db, { token: TOKEN, payment: PAY }, {
    now: NOW, langOf: async () => 'el',
    send: async (_s, m) => { msgs.push(m); return gone ? { sent: false, gone: true, status: 410, reason: '' } : { sent: true }; },
  });
  return { ...b, r, msgs };
}

async function main() {
  const good = await run();
  ok('φρέσκια δήλωση: μία ειδοποίηση', good.r.sent === 1 && good.msgs.length === 1);
  ok('ο μήνας και το ποσό από τη βάση', /Δεκεμβρίου/.test(good.msgs[0]?.body ?? '') && /650,00€/.test(good.msgs[0]?.body ?? ''));
  ok('μία φορά ανά δόση', good.calls.join() === `allow_public_submit:declpush:${PAY}:1`);
  ok('δεύτερη φορά την ίδια ημέρα: τίποτα', (await run({ allow: false })).msgs.length === 0);
  ok('δόση που δεν δηλώθηκε: τίποτα', (await run({ rent: { tenant_declared: false } })).msgs.length === 0);
  ok('δόση που πληρώθηκε: τίποτα', (await run({ rent: { paid: true } })).msgs.length === 0);
  ok('δόση άλλου ακινήτου: τίποτα', (await run({ rent: { property_id: 'p2' } })).msgs.length === 0);
  ok('δόση άλλου ενοικιαστή: τίποτα', (await run({ rent: { tenant_id: 't2' } })).msgs.length === 0);
  ok('παλιά δήλωση: τίποτα', (await run({ rent: { tenant_declared_at: new Date(NOW - DECLARED_FRESH_MS - 1000).toISOString() } })).msgs.length === 0);
  ok('δήλωση χωρίς ώρα: τίποτα', (await run({ rent: { tenant_declared_at: null } })).msgs.length === 0);
  ok('κλειστός σύνδεσμος: τίποτα', (await run({ link: { active: false } })).msgs.length === 0);
  ok('ληγμένος σύνδεσμος: τίποτα', (await run({ link: { expires_at: '2026-12-01T00:00:00Z' } })).msgs.length === 0);
  const none = await run({ subs: [] });
  ok('χωρίς συσκευή: τίποτα και δεν ξοδεύεται το όριο', none.msgs.length === 0 && none.calls.length === 0);
  ok('συσκευή άλλου χρήστη: τίποτα', (await run({ subs: [{ ...SUB, user_id: 'u2' }] })).msgs.length === 0);
  const dead = await run({}, true);
  ok('νεκρή συνδρομή: σβήνεται', dead.r.sent === 0 && dead.dropped.join() === 's1');

  ok('το αίτημα αναγνωρίζεται', isDeclaredAsk({ op: 'declared' }) && !isDeclaredAsk({ op: 'file' }) && !isDeclaredAsk(null));
  ok('κακό κουπόνι ή δόση: άρνηση', 'error' in readDeclaredAsk({ token: '../x', payment: PAY }) && 'error' in readDeclaredAsk({ token: TOKEN, payment: '1' }));
  ok('ο τίτλος χωρά στην κλειδωμένη οθόνη', ['el', 'en'].every(l => declaredMessage({ month: 12, amount: 12345.6 }, l as 'el').title.length <= 48 && declaredMessage({ month: 12, amount: 12345.6 }, l as 'el').body.length <= 140));

  const route = readFileSync('app/api/portal/upload-url/route.ts', 'utf8'), page = readFileSync('app/portal/[token]/page.tsx', 'utf8');
  ok('η διαδρομή: προέλευση, σώμα, κλειδί, ειδοποίηση', route.indexOf('sameOrigin(request.headers)') < route.indexOf('readDeclaredAsk(')
    && route.indexOf('readDeclaredAsk(') < route.indexOf('createServiceClient()') && route.indexOf('createServiceClient()') < route.indexOf('notifyDeclared('));
  ok('η σελίδα ειδοποιεί μόνο αφού η βάση δεχτεί τη δήλωση', page.indexOf("op: 'declared'") > page.indexOf("if (outcome !== 'ok')"));

  console.log(fail === 0 ? `✓ δήλωση ενοικιαστή: ${pass} έλεγχοι` : `✗ ${fail} απέτυχαν`);
  if (fail) process.exit(1);
}
void main();

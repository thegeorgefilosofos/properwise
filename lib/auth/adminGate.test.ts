// npx tsx lib/auth/adminGate.test.ts
//
// Γ1: η οθόνη «Πάροχοι» ανοίγει ΜΟΝΟ σε διαχειριστή. Χωρίς συνεδρία, χωρίς
// γραμμή στο app_admins ή με σφάλμα ανάγνωσης: όχι.
import { adminGate } from './adminGate';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

type Admin = { data: { email: string } | null; error: { message: string } | null };
const client = (user: { email?: string } | null, admin: Admin) => {
  const asked: string[] = [];
  const db = {
    asked,
    auth: {
      getUser: async () => ({ data: { user }, error: null }),
      getSession: async () => ({ data: { session: null }, error: null }),
    },
    from: (table: string) => {
      asked.push(table);
      const q = { select: () => q, eq: (_c: string, v: string) => { asked.push(v); return q; }, maybeSingle: async () => admin };
      return q;
    },
  };
  return db as unknown as Parameters<typeof adminGate>[0] & { asked: string[] };
};

(async () => {
  const yes: Admin = { data: { email: 'admin@probe.test' }, error: null };
  const no: Admin = { data: null, error: null };
  ok('διαχειριστής: περνά', await adminGate(client({ email: 'admin@probe.test' }, yes)) === 'ok');
  const c = client({ email: ' admin@probe.test ' }, yes);
  await adminGate(c);
  ok('ρωτά τον κατάλογο app_admins με το δικό του email', c.asked[0] === 'app_admins' && c.asked[1] === 'admin@probe.test');
  ok('χωρίς συνεδρία: σύνδεση', await adminGate(client(null, yes)) === 'signin');
  ok('απλός χρήστης: όχι', await adminGate(client({ email: 'user@probe.test' }, no)) === 'not_admin');
  ok('χωρίς email: όχι', await adminGate(client({}, yes)) === 'not_admin');
  ok('σφάλμα ανάγνωσης: όχι (κλειστά)', await adminGate(client({ email: 'admin@probe.test' }, { data: null, error: { message: 'x' } })) === 'error');
  console.log(`admin gate: ${pass} ✓ · ${fail} ✗`);
  if (fail) process.exit(1);
})();

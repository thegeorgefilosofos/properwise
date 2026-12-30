// npx tsx lib/rent/settleFromBank.test.ts
// Η κίνηση της τράπεζας γράφει τον πληρωτή, δηλαδή στοιχείο τρίτου. Χωρίς
// αποδοχή της τρέχουσας σύμβασης επεξεργασίας δεν γράφεται τίποτα: ούτε η δόση
// ούτε η απόδειξη. Με αποδοχή γράφονται και τα δύο.
import { settleFromBank, type BankSettlement } from './settleFromBank';
import { DPA_VERSION } from '@/lib/legal/dpa';
import type { Db } from '@/lib/data/rentBank';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

/** Διπλός της βάσης: καταγράφει κάθε εγγραφή, ανά πίνακα. */
function fakeDb(meta: Record<string, unknown>, fail: Partial<Record<string, boolean>> = {}, open = true) {
  const writes: string[] = [];
  const done = (table: string) => ({ error: fail[table] ? { message: 'boom' } : null });
  const db = {
    auth: { getUser: async () => ({ data: { user: { id: 'u1', user_metadata: meta } }, error: null }) },
    from: (table: string) => ({
      update: () => ({ eq: () => {
        writes.push(`update:${table}`);
        const all = async () => ({ ...done(table), data: open ? [{ id: 'r1' }] : [] });
        return { not: () => ({ select: all }), then: (a: (x: unknown) => unknown) => all().then(a) };
      } }),
      insert: async () => { writes.push(`insert:${table}`); return done(table); },
    }),
  };
  return { db: db as unknown as Db, writes };
}

const LIST: BankSettlement[] = [{
  payment: { id: 'r1', due_date: '2026-09-05' },
  match: { rent_payment_id: 'r1', booked_on: '2026-09-06', amount: 450, payer: 'ΜΙΣΘΩΤΗΣ ΔΥΟ', reference: 'ΕΜΒΑΣΜΑ RF00', matched_by: 'rf', line_key: 'k1' },
}];

(async () => {
  {
    const { db, writes } = fakeDb({});
    const r = await settleFromBank(db, 'u1', LIST, 'Τραπεζική κατάθεση');
    ok(r.refused === 'dpa', 'χωρίς αποδοχή: η εξόφληση αρνείται με λόγο «dpa»');
    ok(r.ids.length === 0, 'χωρίς αποδοχή: καμία δόση δεν εξοφλείται');
    ok(writes.length === 0, `χωρίς αποδοχή: καμία εγγραφή στη βάση (έγιναν: ${writes.join(', ') || 'καμία'})`);
  }
  {
    const { db, writes } = fakeDb({ dpa_version: '2026-11-09' });
    const r = await settleFromBank(db, 'u1', LIST, 'Τραπεζική κατάθεση');
    ok(r.refused === 'dpa' && writes.length === 0, 'με αποδοχή ΠΑΛΙΑΣ έκδοσης: καμία εγγραφή');
  }
  {
    const { db, writes } = fakeDb({ dpa_version: DPA_VERSION });
    const r = await settleFromBank(db, 'u1', LIST, 'Τραπεζική κατάθεση');
    ok(r.refused === null && r.ids.join() === 'r1', 'με αποδοχή: η δόση εξοφλείται');
    ok(writes.includes('update:rent_payments') && writes.includes('insert:rent_bank_matches'), 'με αποδοχή: δόση και απόδειξη γράφονται');
  }
  {
    const { db, writes } = fakeDb({ dpa_version: DPA_VERSION }, { rent_bank_matches: true });
    const r = await settleFromBank(db, 'u1', LIST, 'Τραπεζική κατάθεση');
    ok(r.refused === 'proof' && r.ids.length === 0, 'χωρίς απόδειξη: τίποτα δεν εξοφλείται');
    ok(writes.filter(w => w === 'update:rent_payments').length === 2, 'χωρίς απόδειξη: η δόση γυρίζει πίσω');
  }
  {
    const { db, writes } = fakeDb({ dpa_version: DPA_VERSION }, {}, false);
    const r = await settleFromBank(db, 'u1', LIST, 'Τραπεζική κατάθεση');
    ok(r.ids.length === 0 && !writes.includes('insert:rent_bank_matches') && writes.length === 1, 'δόση που έκλεισε στο μεταξύ: ούτε δεύτερη απόδειξη ούτε γύρισμα πίσω');
  }

  console.log(`\nrent/settleFromBank.ts — ${p} passed, ${f} failed`);
  if (f > 0) process.exit(1);
  console.log('όλα πέρασαν');
})();

// npx tsx app/dashboard/components/statusAsk.test.ts
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import { subscribeConfirm } from '@/components/confirmBus';
import { confirmLeavesLong } from './statusAsk';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
/** Κάθε ερώτημα γυρίζει τους ίδιους ενοικιαστές. */
const db = (rows: unknown[]) => {
  const q: unknown = new Proxy({}, { get: (_t, k) => k === 'then' ? (res: (v: unknown) => void) => res({ data: rows, error: null }) : () => q });
  return { from: () => q } as unknown as SupabaseClient;
};
void (async () => {
  let asked = '', answer = false;
  subscribeConfirm(r => { asked = r.message; r.settle(answer); });
  const lives = [{ full_name: 'Μαρία', status: 'active', move_out_date: null }];
  ok('μένει κάποιος και ο χρήστης γυρίζει πίσω', !(await confirmLeavesLong(db(lives), 'p', 'vacant', null)) && asked.includes('Μαρία'));
  answer = true;
  ok('μένει κάποιος και ο χρήστης επιμένει', await confirmLeavesLong(db(lives), 'p', 'vacant', null));
  asked = '';
  ok('έφυγε ή δεν υπάρχει: χωρίς ερώτηση', await confirmLeavesLong(db([{ ...lives[0], move_out_date: '2026-12-01' }]), 'p', 'vacant', null) && await confirmLeavesLong(db([]), 'p', 'vacant', null) && !asked);
  ok('προς μακροχρόνια: χωρίς ερώτηση', await confirmLeavesLong(db(lives), 'p', 'rent_long', null) && !asked);
  for (const f of ['AddPropertyWizard.tsx', 'shell/useDashboard.ts']) ok(`ρωτά και το ${f}`, readFileSync(join(__dirname, f), 'utf8').includes('confirmLeavesLong(supabase'));
  console.log(`statusAsk: ${pass} ✓, ${fail} ✗`);
  if (fail) process.exit(1);
})();

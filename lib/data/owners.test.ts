import { existingOwner, ownerProblem, saveOwner, type OwnerRow } from './owners';
import type { SupabaseClient } from '@supabase/supabase-js';

let pass = 0, fail = 0;
const eq = (what: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) { pass++; return; }
  fail++; console.log(`✗ ${what}: βγήκε ${JSON.stringify(got)}, ήθελε ${JSON.stringify(want)}`);
};
const A = '090000045', B = '094019245';
const owners: OwnerRow[] = [{ id: 'g', full_name: 'Γιώργος Παππάς', afm: A }, { id: 'm', full_name: 'Μαρία Ηλία', afm: null }];
eq('ίδιο ΑΦΜ, άλλη γραφή', existingOwner(owners, 'Παππάς Γ.', '090 000 045')?.id, 'g');
eq('ίδιο όνομα χωρίς τόνους', existingOwner(owners, ' ΜΑΡΙΑ  ΗΛΙΑ', '')?.id, 'm');
eq('ίδιο όνομα, άλλο ΑΦΜ: άλλο πρόσωπο', existingOwner(owners, 'Γιώργος Παππάς', B), null);
eq('χωρίς όνομα', ownerProblem(' ', A), 'name');
eq('λάθος ΑΦΜ', ownerProblem('Α', '123456789'), 'afm');
eq('χωρίς ΑΦΜ περνά', ownerProblem('Α', ''), null);

const writes: unknown[] = [];
const db = { from: () => ({
  insert: (r: unknown) => { writes.push(['insert', r]); return { select: () => ({ single: async () => ({ data: { id: 'new' }, error: null }) }) }; },
  update: (r: unknown) => { writes.push(['update', r]); return { eq: () => ({ eq: async () => ({ error: null }) }) }; },
}) } as unknown as SupabaseClient;
void (async () => {
  eq('νέος: γράφεται ως ιδιοκτήτης', [(await saveOwner(db, 'u', owners, ' Νίκος Α. ', B)).id, writes.pop()], ['new', ['insert', { user_id: 'u', type: 'owner', full_name: 'Νίκος Α.', afm: B }]]);
  eq('υπάρχων χωρίς ΑΦΜ: συμπληρώνεται', [(await saveOwner(db, 'u', owners, 'Μαρία Ηλία', B)).id, writes.pop()], ['m', ['update', { afm: B }]]);
  eq('υπάρχων: καμία εγγραφή', [(await saveOwner(db, 'u', owners, 'Γιώργος Παππάς', '')).id, writes.length], ['g', 0]);
  console.log(fail ? `✗ owners: ${fail} απέτυχαν από ${pass + fail}` : `✓ owners: ${pass} έλεγχοι πέρασαν`);
  if (fail) process.exit(1);
})();

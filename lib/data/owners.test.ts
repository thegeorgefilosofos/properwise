import { existingOwner, ownerProblem, ownerSettingsPlan, saveOwner, type OwnerRow } from './owners';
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

// Το ΑΦΜ του ιδιοκτήτη φτάνει στα στοιχεία του ακινήτου, από όπου το διαβάζουν Ε2 και πακέτο.
const g = owners[0], m = owners[1];
const at = (owner_name: string | null, owner_afm: string | null, previous: OwnerRow | null = null) => [{ property_id: 'p', owner_name, owner_afm, previous }];
const row = (owner_name: string | null, owner_afm: string | null) => [{ property_id: 'p', owner_name, owner_afm }];
eq('κενά στοιχεία: γράφονται', ownerSettingsPlan(at(null, null), g), { rows: row(g.full_name, A), clashes: [] });
eq('άλλο ΑΦΜ με το χέρι: ρωτά', ownerSettingsPlan(at('Άλλος', B), g), { rows: row(g.full_name, A), clashes: ['p'] });
eq('του προηγούμενου ιδιοκτήτη: αλλάζει χωρίς ερώτηση', ownerSettingsPlan(at(g.full_name, A, g), { full_name: 'Νίκος', afm: B }), { rows: row('Νίκος', B), clashes: [] });
eq('ο νέος χωρίς ΑΦΜ: φεύγει του προηγούμενου', ownerSettingsPlan(at(g.full_name, A, g), m), { rows: row(m.full_name, null), clashes: [] });
eq('χωρίς ΑΦΜ αλλά ίδιο όνομα: το γραμμένο μένει', ownerSettingsPlan(at('ΜΑΡΙΑ ΗΛΙΑ', B), m), { rows: [], clashes: [] });
eq('χωρίς ιδιοκτήτη: σβήνει του προηγούμενου', ownerSettingsPlan(at(g.full_name, A, g), null), { rows: row(null, null), clashes: [] });
eq('χωρίς ιδιοκτήτη: το γραμμένο με το χέρι μένει', ownerSettingsPlan(at('Άλλος', B, g), null), { rows: [], clashes: [] });
eq('ίδιος ξανά: καμία εγγραφή', ownerSettingsPlan(at(g.full_name, A, g), g), { rows: [], clashes: [] });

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

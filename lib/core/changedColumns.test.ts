// npx tsx lib/core/changedColumns.test.ts
import { changedColumns, changedKeys } from './changedColumns';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

const before = { name: 'Στούντιο', rent: '500', type: 'studio', floor: '2', owners: ['Α'], status: 'rent_long' };
const from = { name: ['name'], target_rent: ['rent'], prop_type: ['type'], floor: ['floor', 'type'], co_owners: ['owners'], status_detail: ['status'] } as const;
const row = (f: typeof before) => ({
  name: f.name, target_rent: Number(f.rent), prop_type: f.type, floor: f.type === 'land' ? null : f.floor, co_owners: f.owners, status_detail: f.status,
});
const diff = (patch: Partial<typeof before>) => { const now = { ...before, ...patch }; return changedColumns(row(now), before, now, from); };

ok('καμία αλλαγή: καμία στήλη', Object.keys(diff({})).length === 0);
ok('άλλαξε το όνομα: το μίσθωμα της άλλης καρτέλας δεν στέλνεται', JSON.stringify(diff({ name: 'Γκαρσονιέρα' })) === '{"name":"Γκαρσονιέρα"}');
ok('στήλη από δύο πεδία: ο τύπος σβήνει τον όροφο', JSON.stringify(diff({ type: 'land' })) === '{"prop_type":"land","floor":null}');
ok('πίνακας με ίδιο περιεχόμενο δεν είναι αλλαγή', !('co_owners' in diff({ owners: ['Α'] })));
ok('πίνακας με άλλο περιεχόμενο είναι', 'co_owners' in diff({ owners: ['Α', 'Β'] }));
ok('το σβήσιμο στέλνεται', diff({ rent: '' }).target_rent === 0);

ok('ρυθμίσεις: μόνο ό,τι άλλαξε, με τη γραφή της γραμμής', JSON.stringify(changedKeys({ owner_afm: null, notes: 'x' }, { owner_afm: '1', notes: 'x' }, { owner_afm: '', notes: 'x' })) === '{"owner_afm":null}');

console.log(`changedColumns: ${pass} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);

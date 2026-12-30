// npx tsx lib/property/basicsCheck.test.ts
import { basicsProblem, BASICS_PROBLEM } from './basicsCheck';
import { ATAK_DIGITS } from './atak';

let fail = 0, n = 0;
const ok = (name: string, c: boolean) => { n++; if (!c) { fail++; console.error('✗ ' + name); } };
const empty = { atak: '', postalCode: '', yearBuilt: '', ownership: '100', ownerAfm: '' };
const p = (x: Partial<typeof empty>, before = empty) => basicsProblem({ ...empty, ...x }, before, 2026);

ok('όλα κενά', p({}) === null);
ok('μισό ΑΤΑΚ', p({ atak: '12345' }) === 'atak' && p({ atak: '01234567890' }) === null);
ok('Τ.Κ.', p({ postalCode: '123' }) === 'postalCode' && p({ postalCode: '10431' }) === null);
ok('έτος', p({ yearBuilt: '3025' }) === 'yearBuilt' && p({ yearBuilt: '85' }) === 'yearBuilt' && p({ yearBuilt: '1985' }) === null && p({ yearBuilt: '2028' }) === null);
ok('ποσοστό', p({ ownership: '150' }) === 'ownership' && p({ ownership: '0' }) === 'ownership' && p({ ownership: '33.333' }) === null);
ok('ΑΦΜ', p({ ownerAfm: '123456789' }) === 'ownerAfm' && p({ ownerAfm: '090000045' }) === null);
ok('παλιά τιμή που δεν άλλαξε δεν εμποδίζει', p({ atak: '999' }, { ...empty, atak: '999' }) === null);
const nul = { atak: null, postalCode: null, yearBuilt: null, ownership: '100', ownerAfm: null };
ok('το null της βάσης είναι κενό', basicsProblem(nul, nul, 2026) === null && basicsProblem({ ...nul, ownerAfm: '123456789' }, nul, 2026) === 'ownerAfm');
ok('το κείμενο λέει τα ψηφία του κώδικα', BASICS_PROBLEM.atak.includes(`${ATAK_DIGITS} ψηφία`));
console.log(`${n - fail} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);

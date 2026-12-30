// npx tsx components/dotRow.test.ts
// Το έτοιμο κείμενο «α · β» σπάει σε μονάδες και ο σύνδεσμος μένει στη δική του.
import { createElement as h, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Dots, dotUnits } from './DotRow';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error(`✗ ${name}`); } };
const text = (n: Parameters<typeof dotUnits>[0]) => renderToStaticMarkup(h(Dots, null, n)).split('<').map(p => p.slice(p.indexOf('>') + 1)).join('');

ok('τρία κομμάτια', dotUnits('α · β · γ').length === 3);
ok('το κείμενο μένει ίδιο', text('α · β · γ') === 'α · β · γ');
ok('χωρίς «·» ένα κομμάτι', dotUnits('α β').length === 1);
ok('σύνδεσμος στη μονάδα του', dotUnits(['Πού: ', 'α · β', '\u00a0· ', h('a', { key: 'a' }, 'Άνοιξε')]).length === 3);
ok('ανοίγει τα Fragment', dotUnits(h(Fragment, null, 'α · ', h('b', null, 'β'), ' γ')).length === 2);
ok('η άνω τελεία δεν είναι διαχωριστικό', dotUnits('α· β').length === 1);
ok('κενό περιεχόμενο', dotUnits('').length === 0);
console.log(`DotRow: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);

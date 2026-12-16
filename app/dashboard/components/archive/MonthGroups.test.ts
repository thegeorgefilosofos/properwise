// npx tsx app/dashboard/components/archive/MonthGroups.test.ts
//
// ΟΙ ΜΗΝΕΣ ΑΝΟΙΓΑΝ ΣΕ ΕΚΚΡΕΜΟΤΗΤΕΣ. Ο πρώτος ανοιχτός μήνας είχε μόνο «Λείπει
// το χαρτί», ο αριθμός του μήνα έλεγε «0 αρχεία» στον αναγνώστη οθόνης και το
// όνομα του λογαριασμού επαναλάμβανε τον μήνα που γραφόταν ήδη δίπλα. Τώρα:
// μήνες μόνο με αρχεία, οι δύο πρώτοι ανοιχτοί· ΜΙΑ κλειστή ομάδα «Λείπει
// το χαρτί · N» στο τέλος.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MonthGroups, MissingRow, OPEN_MONTHS, type MissingEntry } from './MonthGroups';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, extra = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (extra ? ` (${extra})` : '')); } };

type F = { id: string };
const groups = [
  { key: '2026-10', label: 'Οκτώβριος 2026', items: [{ id: 'a' }, { id: 'b' }] },
  { key: '2026-08', label: 'Αύγουστος 2026', items: [{ id: 'c' }] },
  { key: '2026-07', label: 'Ιούλιος 2026', items: [{ id: 'd' }] },
];
const missing: MissingEntry[] = [
  { id: 'bill:1', name: 'Ρεύμα', value: 69, date: '2026-10-28' },
  { id: 'inv:1', name: 'Φωτιστικό δαπέδου · Bosch', value: null, date: null },
];
const html = renderToStaticMarkup(createElement(MonthGroups<F>, {
  groups, missing, onUpload: () => {},
  renderFiles: (items: F[]) => createElement('ul', null, items.map(i => createElement('li', { key: i.id, 'data-file': i.id }))),
}));

const toggles = [...html.matchAll(/<button[^>]*class="acc-toggle acc-month"[^>]*>/g)].map(m => m[0]);
ok('τρεις μήνες και μία ομάδα «Λείπει»', toggles.length === 4, String(toggles.length));
ok(`οι ${OPEN_MONTHS} πρώτοι μήνες ανοιχτοί`, toggles.slice(0, OPEN_MONTHS).every(t => t.includes('aria-expanded="true"')));
ok('ο τρίτος μήνας κλειστός', toggles[2].includes('aria-expanded="false"'));
ok('τα αρχεία των ανοιχτών μηνών φαίνονται', ['a', 'b', 'c'].every(id => html.includes(`data-file="${id}"`)) && !html.includes('data-file="d"'));
ok('η ομάδα «Λείπει το χαρτί» είναι η τελευταία', toggles[3].includes('Λείπει το χαρτί'));
ok('η ομάδα «Λείπει το χαρτί» κλειστή', toggles[3].includes('aria-expanded="false"'));
ok('η ομάδα λέει πόσες εγγραφές, όχι «αρχεία»', toggles[3].includes('aria-label="Λείπει το χαρτί, 2 εγγραφές"'), toggles[3]);
ok('κλειστή ομάδα: καμία γραμμή «Ανέβασμα» στην πρώτη ματιά', !html.includes('ad-missing-row'));
// Ο αριθμός του μήνα: πάντα αρχεία, ποτέ μηδέν.
const counts = [...html.matchAll(/<span class="acc-month-count">([^<]*)<\/span>/g)].map(m => m[1]);
ok('μετρητές μηνών και ομάδας', counts.join(',') === '2,1,1,2', counts.join(','));
ok('κανένας μήνας με «0 αρχεία»', !/, 0 αρχεία/.test(html));
ok('aria μήνα με ένα αρχείο', html.includes('aria-label="Αύγουστος 2026, 1 αρχείο"'));

// Χωρίς εγγραφές χωρίς χαρτί (ή με φίλτρα): καμία ομάδα.
const none = renderToStaticMarkup(createElement(MonthGroups<F>, { groups, missing: [], onUpload: () => {}, renderFiles: () => null }));
ok('χωρίς εγγραφές, χωρίς ομάδα «Λείπει»', !none.includes('Λείπει το χαρτί'));

// ── Η γραμμή ────────────────────────────────────────────────────────────
const row = renderToStaticMarkup(createElement(MissingRow, { e: missing[0], onUpload: () => {} }));
ok('το όνομα δεν επαναλαμβάνει τον μήνα', /class="po-elide ad-missing-name"[^>]*>Ρεύμα<\/span>/.test(row), row);
ok('η λέξη «Λείπει το χαρτί» δεν ξαναγράφεται σε κάθε γραμμή', !row.includes('Λείπει'));
const segs = [...row.matchAll(/<span class="ad-seg">([^<]*)<\/span>/g)].map(m => m[1]);
ok('ποσό και ημερομηνία σε κομμάτια που δεν σπάνε, η τελεία με το δεύτερο', segs.join('|') === '69,00€|· 28/10/2026', segs.join('|'));
ok('το «Ανέβασμα» λέει για ποια εγγραφή', row.includes('aria-label="Ανέβασμα: Ρεύμα"'));
const bare = renderToStaticMarkup(createElement(MissingRow, { e: { ...missing[1], value: 0 }, onUpload: () => {} }));
ok('μηδέν δεν είναι ποσό: χωρίς «0,00€»', !bare.includes('0,00'), bare);
ok('χωρίς ποσό και ημερομηνία: καμία κενή δεύτερη γραμμή', !bare.includes('ad-missing-meta'));

console.log(`archive/MonthGroups: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);

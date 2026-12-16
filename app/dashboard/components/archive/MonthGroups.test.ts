// npx tsx app/dashboard/components/archive/MonthGroups.test.ts
//
// ΟΙ ΜΗΝΕΣ ΑΝΟΙΓΑΝ ΣΕ ΕΚΚΡΕΜΟΤΗΤΕΣ. Ο πρώτος ανοιχτός μήνας είχε μόνο «Λείπει
// το χαρτί», ο αριθμός του μήνα έλεγε «0 αρχεία» στον αναγνώστη οθόνης και το
// όνομα του λογαριασμού επαναλάμβανε τον μήνα που γραφόταν ήδη δίπλα. Τώρα:
// μήνες μόνο με αρχεία, οι δύο πρώτοι ανοιχτοί· ΜΙΑ κλειστή ομάδα «Λείπει
// το χαρτί · N» στο τέλος.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { MonthGroups, MissingRow, Segs, OPEN_MONTHS, type MissingEntry } from './MonthGroups';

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
const segs = [...row.matchAll(/<span class="ad-seg-t" title="[^"]*">([^<]*)<\/span>/g)].map(m => m[1]);
ok('ποσό και ημερομηνία σε κομμάτια που δεν σπάνε, χωρίς τελεία στο κείμενο', segs.join('|') === '69,00€|28/10/2026', segs.join('|'));
ok('το «Ανέβασμα» λέει για ποια εγγραφή και ποια μέρα', row.includes('aria-label="Ανέβασμα: Ρεύμα, 28/10/2026"'), row);
const bare = renderToStaticMarkup(createElement(MissingRow, { e: { ...missing[1], value: 0 }, onUpload: () => {} }));
ok('μηδέν δεν είναι ποσό: χωρίς «0,00€»', !bare.includes('0,00'), bare);
ok('χωρίς ποσό και ημερομηνία: ήσυχη γραμμούλα, ίδιος ρυθμός', /<span class="ad-missing-meta ad-missing-none" aria-hidden="true"><\/span>/.test(bare), bare);
ok('CSS: η γραμμούλα είναι σχέδιο, όχι χαρακτήρας', /\.ad-missing-none::before \{[^}]*content: ''[^}]*border-top: 1px solid currentColor/.test(readFileSync('app/dashboard/components/archive/styles.ts', 'utf8')));
ok('χωρίς ημερομηνία: το «Ανέβασμα» λέει μόνο το όνομα', bare.includes('aria-label="Ανέβασμα: Φωτιστικό δαπέδου · Bosch"'));

// Κάθε κεφαλίδα λέει ποιο τμήμα ανοίγει (aria-controls → id).
const ctl = [...html.matchAll(/aria-controls="([^"]+)"/g)].map(m => m[1]);
ok('κάθε κεφαλίδα έχει aria-controls', ctl.length === 4, String(ctl.length));
ok('κάθε aria-controls δείχνει στοιχείο που υπάρχει (ανοιχτό ή κλειστό)', ctl.every(id => html.includes(`id="${id}"`)));
ok('τα κλειστά τμήματα: hidden, χωρίς περιεχόμενο', [2, 3].every(i => new RegExp(`id="${ctl[i]}"[^>]*hidden=""`).test(html)) && !html.includes('data-file="d"'));
ok('τα ids είναι μοναδικά', new Set(ctl).size === ctl.length);
// Σάρωση σε εξέλιξη: το «Ανέβασμα» περιμένει.
const busyRow = renderToStaticMarkup(createElement(MissingRow, { e: missing[0], onUpload: () => {}, busy: true }));
ok('σάρωση σε εξέλιξη: «Ανέβασμα» ανενεργό', /<button[^>]*disabled=""/.test(busyRow), busyRow);
ok('χωρίς σάρωση: «Ανέβασμα» ενεργό', !/<button[^>]*disabled=""/.test(row));

// Η γραμμή πληροφορίας: οι τελείες είναι ΧΡΩΜΑ (::before), όχι κείμενο. Ο
// περιέκτης κόβει την πρώτη τελεία κάθε σειράς, οπότε καμία σειρά δεν αρχίζει
// ούτε τελειώνει με «·» και ο αναγνώστης οθόνης δεν τις διαβάζει.
const meta = renderToStaticMarkup(createElement(Segs, { parts: ['07/08/2026', '176 KB', null, 'ΑΦΜ 099123456'] }));
ok('περιέκτης που κόβει', meta.startsWith('<span class="ad-segs"><span class="ad-segs-in">'), meta);
const pieces = [...meta.matchAll(/<span class="ad-seg-t" title="[^"]*">([^<]*)<\/span>/g)].map(m => m[1]);
ok('κάθε κομμάτι ολόκληρο, χωρίς το κενό', pieces.join('|') === '07/08/2026|176 KB|ΑΦΜ 099123456', pieces.join('|'));
ok('καμία τελεία στο κείμενο', !meta.includes('·'));
{
  const css = readFileSync('app/dashboard/components/archive/styles.ts', 'utf8');
  ok('CSS: ο περιέκτης κρύβει ό,τι βγαίνει αριστερά', /\.ad-segs \{[^}]*overflow: hidden/.test(css));
  ok('CSS: τα κομμάτια σε σειρές με κενό μιας τελείας', /\.ad-segs-in \{[^}]*flex-wrap: wrap[^}]*column-gap: 1\.1em/.test(css));
  ok('CSS: η τελεία στο κενό αριστερά, έξω από το κουτί, σιωπηλή για τον αναγνώστη', /\.ad-seg::before \{[^}]*content: '·' \/ ''[^}]*position: absolute; right: 100%; width: 1\.1em/.test(css));
  ok('CSS: κάθε κομμάτι αδιάσπαστο', /\.ad-seg \{[^}]*white-space: nowrap/.test(css));
}

// ═══ ΤΕΤΑΡΤΗ ΑΞΙΟΛΟΓΗΣΗ ═══
{
  const css = readFileSync('app/dashboard/components/archive/styles.ts', 'utf8');
  // Το `display: flex` της λίστας νικούσε το `hidden`: κουτί 8px κάτω από την κλειστή ομάδα.
  ok('κλειστή ομάδα: το τμήμα έχει hidden', new RegExp(`id="${ctl[3]}"[^>]*hidden=""[^>]*class="ad-missing-list"|class="ad-missing-list"[^>]*hidden=""|id="${ctl[3]}" hidden=""`).test(html), html.slice(html.indexOf(ctl[3]) - 20, html.indexOf(ctl[3]) + 120));
  ok('CSS: το hidden της λίστας νικά το display', /\.ad-missing-list\[hidden\] \{ display: none; \}/.test(css));
  // Σύντομο κομμάτι που δεν χωρά: αποσιωπητικά ΜΕ τίτλο, όχι σιωπηλό κόψιμο.
  const one = renderToStaticMarkup(createElement(Segs, { parts: ['Απόδειξη 00012345678901234'] }));
  ok('σύντομο κομμάτι: εσωτερικό κείμενο με τίτλο', one.includes('<span class="ad-seg"><span class="ad-seg-t" title="Απόδειξη 00012345678901234">Απόδειξη 00012345678901234</span></span>'), one);
  ok('CSS: το εσωτερικό κείμενο κόβεται με αποσιωπητικά', /\.ad-seg-t \{[^}]*overflow: hidden[^}]*text-overflow: ellipsis/.test(css));
  ok('CSS: το κομμάτι στενεύει ως το πλάτος του περιέκτη', /\.ad-seg \{[^}]*max-width: 100%/.test(css));
  ok('CSS: μακρύ κομμάτι σπάει όπου χρειαστεί', /\.ad-seg-long \{[^}]*overflow-wrap: anywhere/.test(css));
}

console.log(`archive/MonthGroups: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);

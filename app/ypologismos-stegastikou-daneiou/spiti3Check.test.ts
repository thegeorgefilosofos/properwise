// npx tsx app/ypologismos-stegastikou-daneiou/spiti3Check.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// «ΔΙΚΑΙΟΥΜΑΙ ΤΟ ΣΠΙΤΙ ΜΟΥ ΙΙΙ;» ΣΤΟΝ ΥΠΟΛΟΓΙΣΤΗ ΣΤΕΓΑΣΤΙΚΟΥ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο έλεγχος δεν έχει δική του νομική λογική: τα πεδία γίνονται είσοδος της
// `spitiMou3Check` και η κάρτα γράφει ό,τι εκείνη επιστρέφει, με το άρθρο.
// Εδώ ελέγχεται η μετάφραση των πεδίων και ότι η σελίδα έχει τα σωστά
// πεδία, ετικέτες και βοήθειες για αναγνώστη οθόνης.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement } from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { spitiMou3Check, spitiMou3SuitableHomeSqm } from '@/lib/loans/spitiMou3';
import { Spiti3Check, spiti3Input, spiti3LoanHref, EMPTY_FIELDS, type Spiti3Fields } from './Spiti3Check';
import { SPITI3_SHARE_URL } from '../spiti-mou-3/path';

let pass = 0; const fail: string[] = [];
const ok = (what: string, cond: boolean) => { if (cond) pass++; else fail.push(what); };
const TODAY = '2026-12-27';

// ── Η μετάφραση των πεδίων ──
{
  const i = spiti3Input(EMPTY_FIELDS);
  ok('άδεια φόρμα: καμία ηλικία', i.age === undefined);
  ok('άδεια φόρμα: η κατοικία που υπάρχει είναι άγνωστη', i.ownedHomeSqm === undefined);
  ok('άδεια φόρμα: κανένα «ναι» και κανένα «όχι»', spitiMou3Check(i, TODAY).criteriaMet === null);
}
const PASS: Spiti3Fields = {
  ...EMPTY_FIELDS, age: '32', household: 'married', partnerAge: '30', children: '2', income: '41.000',
  value: '240.000', sqm: '95', built: '1998', owns: 'oxi', disability: 'oxi',
};
{
  const r = spitiMou3Check(spiti3Input(PASS), TODAY);
  ok('παράδειγμα «ναι»: πληροί όλα τα κριτήρια που ελέγχει η φόρμα', r.checks.filter(c => c.id !== 'amount' && c.id !== 'years').every(c => c.state === 'pass'));
  ok('«41.000» διαβάζεται ως 41000', spiti3Input(PASS).income === 41_000);
}
{
  const r = spitiMou3Check(spiti3Input({ ...PASS, income: '52.000', built: '2012' }), TODAY);
  ok('εισόδημα πάνω από 35.000 + 2×7.000 χωρίς μέσο όρο: θέλει επιβεβαίωση, όχι «όχι»', r.checks.find(c => c.id === 'income')?.state === 'unknown');
  const avg = (v: string) => spitiMou3Check(spiti3Input({ ...PASS, income: '52.000', incomeAvg3: v }), TODAY).checks.find(c => c.id === 'income')?.state;
  ok('μέσος όρος τριετίας 48.000: περνά', avg('48.000') === 'pass');
  ok('μέσος όρος τριετίας 50.000: όχι', avg('50.000') === 'fail');
  ok('κατασκευή 2012: όχι', r.checks.find(c => c.id === 'built')?.state === 'fail');
  ok('συνολικά όχι', r.criteriaMet === false);
}
{
  // «Έχεις ήδη κατοικία πάνω από το όριο;»: ναι = κατάλληλη, όχι = καμία ή μικρότερη.
  const lim = spitiMou3SuitableHomeSqm({ married: true, children: 2 });
  ok('ναι: κατάλληλη κατοικία, άρα όχι', spitiMou3Check(spiti3Input({ ...PASS, owns: 'nai' }), TODAY).checks.find(c => c.id === 'home')?.state === 'fail');
  ok('ναι: πάνω από το όριο του νοικοκυριού', (spiti3Input({ ...PASS, owns: 'nai' }).ownedHomeSqm ?? 0) > lim);
  ok('όχι: περνά', spitiMou3Check(spiti3Input({ ...PASS, owns: 'oxi' }), TODAY).checks.find(c => c.id === 'home')?.state === 'pass');
}
ok('ζευγάρι: η ηλικία του άλλου μετρά', spiti3Input({ ...PASS, age: '58' }).partnerAge === 30);
ok('άγαμος: η ηλικία του άλλου δεν μετρά', spiti3Input({ ...PASS, household: 'single', partnerAge: '30' }).partnerAge === undefined);
ok('ΑμεΑ 67%: περνά και στην παλαιότητα και στην επιδότηση', spiti3Input({ ...PASS, disability: 'nai' }).disability67 === true
  && spiti3Input({ ...PASS, disability: 'nai' }).disabled === true);
{
  const i = spiti3Input({ ...PASS, childDisability: 'nai' });
  ok('παιδί με αναπηρία: δικό του πεδίο, όχι του αιτούντος', i.childDisability67 === true && !i.disability67 && !i.disabled);
  ok('χωρίς παιδιά η ερώτηση για το παιδί δεν μετρά', !spiti3Input({ ...PASS, children: '0', childDisability: 'nai' }).childDisability67);
}

// ── Η σελίδα ──
const html = renderToStaticMarkup(createElement(Spiti3Check, { today: TODAY })).replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
for (const label of ['Ηλικία έως 31/12', 'Οικογενειακή κατάσταση', 'Παιδιά', 'Φορολογητέο εισόδημα', 'Αξία ακινήτου', 'Κύριοι χώροι', 'Έτος κατασκευής'])
  ok(`πεδίο: ${label}`, html.includes(label));
ok('το εισόδημα λέει ότι είναι το φορολογητέο της δήλωσης, όχι μισθός επί δώδεκα', /φορολογητέο/i.test(html) && /επί δώδεκα/.test(html));
ok('κάθε πεδίο κειμένου έχει ετικέτα', [...html.matchAll(/<input id="([^"]+)"/g)].every(m => html.includes(`for="${m[1]}"`)));
ok('ομάδα πεδίων με λεζάντα', /<fieldset[\s\S]*<legend/.test(html));
ok('ζωντανή ανακοίνωση του αποτελέσματος', /aria-live/.test(html));
ok('κάθε γραμμή κριτηρίου με άρθρο', (html.match(/άρθρο \d/g) ?? []).length >= 6);
ok('κατάσταση με λέξη, όχι μόνο χρώμα', html.includes('Θέλει επιβεβαίωση'));
ok('η λέξη της ΚΥΑ: «καλύπτεται», όχι «πληρούται»', !/ληρούται|ληρούνται/.test(html));
ok('η κατάσταση σε δική της γραμμή, σε κάθε κριτήριο', (html.match(/<span style="display:block;margin-top:2px[^"]*">(Καλύπτεται|Δεν καλύπτεται|Θέλει επιβεβαίωση)</g) ?? []).length >= 6);
ok('χωρίς μπλε: κανένα var(--accent) στην κάρτα', !html.includes('var(--accent)'));
ok('χωρίς κόμμα πριν από «και»', !/,\s+και\s/.test(html.replace(/<[^>]+>/g, ' ')));

// ── Το επόμενο βήμα μετά το αποτέλεσμα (23/12/2026) ──
// Η κάρτα τελείωνε στη λίστα των κριτηρίων: κανένας σύνδεσμος, κανένα κουμπί.
ok('η δόση για το ανώτατο δάνειο: ο υπολογιστής με το ποσό', spiti3LoanHref(180_000) === '/ypologismos-stegastikou-daneiou?poso=180000');
ok('χωρίς αξία ακινήτου: κανένας σύνδεσμος δόσης', spiti3LoanHref(0) === null);
ok('κουμπί κοινοποίησης κάτω από το αποτέλεσμα', html.includes('Αντιγραφή συνδέσμου'));
ok('ο σύνδεσμος κοινοποίησης: η σελίδα του ελέγχου με utm', SPITI3_SHARE_URL.includes('/spiti-mou-3?utm_source=share'));
{
  const withCta = renderToStaticMarkup(createElement(Spiti3Check, { today: TODAY, cta: createElement('a', { className: 'lp-primary', href: '/signup' }, 'Εγγραφή') }));
  ok('η μπλε δράση μπαίνει μόνο όταν τη δίνει η σελίδα', withCta.includes('lp-primary') && !html.includes('lp-primary'));
}
// Οι δύο δράσεις μία ομάδα (23/12/2026): ίσα πλάτη, στοιβαγμένες στο κινητό,
// δίπλα δίπλα όπου χωρούν. Το πλέγμα το ορίζει η κλάση `sp3-actions` (globals.css).
ok('οι δράσεις σε μία ομάδα με την κλάση του πλέγματος', /class="po-noprint sp3-actions"/.test(html));
{
  const css = readFileSync('app/globals.css', 'utf8');
  const rule = css.match(/\.sp3-actions\s*\{[^}]*\}/)?.[0] ?? '';
  ok('πλέγμα ίσων στηλών που στοιβάζεται στο στενό', /display:\s*grid/.test(rule) && /repeat\(auto-fill,\s*minmax\(min\(100%/.test(rule));
  ok('κάθε κουμπί γεμίζει τη στήλη του χωρίς αναδίπλωση', /\.sp3-actions\s*>\s*\.po-btn\s*\{[^}]*width:\s*100%[^}]*white-space:\s*nowrap/.test(css));
}

// Στην άγκυρα #spiti-mou-3 ο επισκέπτης ήρθε από ανάρτηση: η υπόσχεση πρώτα.
ok('λέει «χωρίς εγγραφή» και ότι τίποτα δεν αποθηκεύεται', /χωρίς εγγραφή/i.test(html) && /δεν αποθηκεύεται/.test(html));

if (fail.length) { console.error(`\n✗ Spiti3Check: ${fail.length} αποτυχίες\n`); for (const f of fail) console.error('  ' + f); process.exit(1); }
console.log(`✓ Spiti3Check: ${pass} έλεγχοι πέρασαν`);

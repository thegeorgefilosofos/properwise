// npx tsx app/dashboard/components/loan/calc/stressBars.test.ts
//
// ΤΑ ΧΡΩΜΑΤΑ ΗΤΑΝ ΑΝΑΠΟΔΑ (10/12/2026). Στο «Αντοχή δόσης σε άνοδο επιτοκίου»
// η στήλη ΜΕΣΑ στο όριο ήταν στο χρώμα έμφασης και η στήλη ΠΑΝΩ από το όριο
// γκρίζα: το σενάριο που σπάει έμοιαζε ανενεργό και το ασφαλές τονισμένο. Η
// γραμμή του ορίου ήταν ουδέτερη και τα ποσά φαίνονταν μόνο με το δάχτυλο.
// Τώρα: πάνω από το όριο `--negative`, μέσα ουδέτερο, γραμμή ορίου `--negative`,
// το υπόμνημα ίδιο και η πρώτη και η χειρότερη στήλη γράφουν το ποσό τους.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { StressBars } from './charts';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, extra = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (extra ? ` (${extra})` : '')); } };

const fmt = (n: number) => `${n.toFixed(2)}€`;
const html = renderToStaticMarkup(createElement(StressBars, {
  stress: [
    { label: 'Τρέχον', rate: 3, monthly: 700 },
    { label: '+1%', rate: 4, monthly: 760 },
    { label: '+2%', rate: 5, monthly: 830 },
  ],
  limit: 800, INC: 2000, fmt, fmtPct: (n: number) => `${n}%`, fmtPct1: (n: number) => `${n.toFixed(1)}%`,
}));

// Επίπεδα χρώματα, χωρίς διαβάθμιση (οδηγία σχεδίασης 10/12/2026).
ok('καμία διαβάθμιση', !html.includes('<linearGradient'));
// Η στήλη πάνω από το όριο: ουδέτερη ως το όριο, ανοιχτό αρνητικό μόνο πάνω
// από αυτό (αξιολόγηση #745: με όλες πάνω από το όριο η ιστορία του ορίου χανόταν).
const rects = [...html.matchAll(/<rect([^>]*)>/g)].map(m => m[1]).filter(a => !a.includes('fill-opacity'));
const fillOf = (a: string) => (/fill="([^"]+)"/.exec(a) || [])[1] || '';
const over = rects.filter(a => a.includes('data-over'));
const plain = rects.filter(a => !a.includes('data-over'));
ok('ένα τμήμα «πάνω από το όριο»', over.length === 1, JSON.stringify(rects));
ok('το τμήμα πάνω από το όριο: η μεταβλητή θέματος --stress-over', fillOf(over[0] || '') === 'var(--stress-over)', fillOf(over[0] || ''));
// Η μεταβλητή: ανοιχτό αρνητικό στο φωτεινό, πλήρες αρνητικό στο σκοτεινό (αντίθεση δίπλα στις ουδέτερες).
{
  const css = readFileSync('app/globals.css', 'utf8');
  ok('--stress-over στο φωτεινό: απόχρωση του --negative', /:root\s*\{\s*--stress-over:\s*color-mix\(in srgb, var\(--negative\)/.test(css));
  ok('--stress-over στο σκοτεινό: το πλήρες --negative', /\[data-mode="dark"\]\s*\{\s*--stress-over:\s*var\(--negative\);/.test(css));
}
ok('τρεις ουδέτερες βάσεις (μέσα στο όριο και κάτω από αυτό)', plain.length === 3 && plain.every(a => !/--negative|--accent/.test(fillOf(a))), JSON.stringify(plain.map(fillOf)));
ok('η γραμμή του ορίου ζωγραφίζεται πάνω από τις στήλες', html.lastIndexOf('stroke-dasharray') > html.lastIndexOf('<rect'));
ok('το σχέδιο κόβεται γύρω στα 640', /max-width:\s*\d+px/.test(html));

const limitLine = (/<line[^>]*stroke-dasharray="4 3"[^>]*>/.exec(html) || [''])[0];
ok('η γραμμή του ορίου είναι --negative, 1px', limitLine.includes('var(--negative)') && limitLine.includes('stroke-width="1"'), limitLine);
ok('η ετικέτα του ορίου στη δεξιά άκρη', /<text[^>]*text-anchor="end"[^>]*fill:var\(--negative\)[^>]*>Όριο δόσης/.test(html));

// Το υπόμνημα με τα ίδια χρώματα με τις στήλες.
// Το υπόμνημα με το ΙΔΙΟ χρώμα με το κομμάτι της στήλης πάνω από το όριο.
const legendOver = (/background:var\(--stress-over\)[^<]*<\/span>Πάνω από το όριο δόσης/.exec(html) || [''])[0];
ok('υπόμνημα «Πάνω από το όριο»: η απόχρωση των στηλών', !!legendOver);
ok('υπόμνημα «Μέσα στο όριο»: πάντα, με ουδέτερο δείγμα', /<\/span>Μέσα στο όριο δόσης/.test(html));
ok('υπόμνημα «Μέσα στο όριο»: όχι --accent', !/background:var\(--accent\)[^<]*<\/span>Μέσα στο όριο δόσης/.test(html));

// Ποσά χωρίς δείκτη: η πρώτη και η χειρότερη στήλη.
ok('η πρώτη στήλη γράφει το ποσό της', html.includes('>700.00€<'));
ok('η χειρότερη στήλη γράφει το ποσό της', html.includes('>830.00€<'));
ok('η ενδιάμεση δεν γράφει (μόνο με δείκτη)', !html.includes('>760.00€<'));
ok('η περιγραφή για αναγνώστη οθόνης λέει τα ποσά', /role="img" aria-label="[^"]*700\.00€[^"]*830\.00€/.test(html));
ok('γραμμή πηγής κάτω από το γράφημα', html.includes('του μηνιαίου εισοδήματος'));

// ΚΑΘΕ ΣΤΗΛΗ ΜΕ ΤΗΝ ΕΤΙΚΕΤΑ ΤΗΣ (αξιολόγηση #745): στα 390 έμεναν τρεις από τις έξι
// και το γράφημα έμοιαζε σπασμένο. Σύντομες ετικέτες στον άξονα, το νόημα μία φορά από κάτω.
{
  const six = renderToStaticMarkup(createElement(StressBars, {
    stress: [
      { label: 'Τρέχον', rate: 3.5, monthly: 750 }, { label: '+0,5%', rate: 4, monthly: 790 },
      { label: '+1%', rate: 4.5, monthly: 830 }, { label: '+2%', rate: 5.5, monthly: 920 },
      { label: '6% συνολικό', rate: 6, monthly: 960 }, { label: '+3%', rate: 6.5, monthly: 1010 },
    ],
    limit: 700, INC: 2000, fmt, fmtPct: (n: number) => `${n}%`, fmtPct1: (n: number) => `${n.toFixed(1)}%`,
  }));
  const axis = [...six.matchAll(/<text[^>]*data-x="\d+"[^>]*>([^<]+)<\/text>/g)].map(m => m[1]);
  ok('έξι ετικέτες άξονα για έξι στήλες', axis.length === 6, JSON.stringify(axis));
  ok('σύντομες ετικέτες: Σήμερα, +0,5, +1, +2, 6%, +3', JSON.stringify(axis) === JSON.stringify(['Σήμερα', '+0,5', '+1', '+2', '6%', '+3']), JSON.stringify(axis));
  ok('το νόημα των ετικετών μία φορά κάτω από το γράφημα', six.includes('Επιτόκιο: «+1» είναι άνοδος μίας μονάδας'));
}

console.log(fail === 0 ? `✓ loan/stressBars: ${pass} έλεγχοι πέρασαν` : `✗ loan/stressBars: ${fail} απέτυχαν από ${pass + fail}`);
if (fail > 0) process.exit(1);

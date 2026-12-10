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
const bars = [...html.matchAll(/<rect[^>]*height="[\d.]+"[^>]*fill="([^"]+)"[^>]*>/g)].filter(m => !m[0].includes('fill-opacity')).map(m => m[1]);
ok('τρεις στήλες', bars.length === 3, JSON.stringify(bars));
ok('πάνω από το όριο: --negative', bars.filter(f => f === 'var(--negative)').length === 1, JSON.stringify(bars));
ok('μέσα στο όριο: ουδέτερο, όχι έμφαση ούτε κόκκινο', bars.filter(f => f !== 'var(--negative)').every(f => !f.includes('--accent') && !f.includes('--negative')) && bars.filter(f => f !== 'var(--negative)').length === 2, JSON.stringify(bars));

const limitLine = (/<line[^>]*stroke-dasharray="4 3"[^>]*>/.exec(html) || [''])[0];
ok('η γραμμή του ορίου είναι --negative, 1px', limitLine.includes('var(--negative)') && limitLine.includes('stroke-width="1"'), limitLine);
ok('η ετικέτα του ορίου στη δεξιά άκρη', /<text[^>]*text-anchor="end"[^>]*fill:var\(--negative\)[^>]*>Όριο δόσης/.test(html));

// Το υπόμνημα με τα ίδια χρώματα με τις στήλες.
const legendOver = (/background:var\(--negative\)[^<]*<\/span>Πάνω από το όριο δόσης/.exec(html) || [''])[0];
ok('υπόμνημα «Πάνω από το όριο»: --negative', !!legendOver);
ok('υπόμνημα «Μέσα στο όριο»: όχι --accent', !/background:var\(--accent\)[^<]*<\/span>Μέσα στο όριο δόσης/.test(html));

// Ποσά χωρίς δείκτη: η πρώτη και η χειρότερη στήλη.
ok('η πρώτη στήλη γράφει το ποσό της', html.includes('>700.00€<'));
ok('η χειρότερη στήλη γράφει το ποσό της', html.includes('>830.00€<'));
ok('η ενδιάμεση δεν γράφει (μόνο με δείκτη)', !html.includes('>760.00€<'));
ok('η περιγραφή για αναγνώστη οθόνης λέει τα ποσά', /role="img" aria-label="[^"]*700\.00€[^"]*830\.00€/.test(html));
ok('γραμμή πηγής κάτω από το γράφημα', html.includes('του μηνιαίου εισοδήματος'));

console.log(fail === 0 ? `✓ loan/stressBars: ${pass} έλεγχοι πέρασαν` : `✗ loan/stressBars: ${fail} απέτυχαν από ${pass + fail}`);
if (fail > 0) process.exit(1);

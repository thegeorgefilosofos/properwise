// npx tsx app/dashboard/components/SpitiMouPanel.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΑΝΕΛ ΟΣΟ ΤΟ «ΣΠΙΤΙ ΜΟΥ ΙΙ» ΕΙΝΑΙ ΚΛΕΙΣΤΟ (16/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Έγραφε μία γραμμή, «η προθεσμία έληξε». Για το ΙΙΙ τίποτα, ενώ οι
// τράπεζες δέχονταν ήδη εκδήλωση ενδιαφέροντος. Τώρα κάτω από τη γραμμή
// μπαίνει μια κάρτα ΙΙΙ: η πρόταση της σταθεράς, η εκδήλωση ενδιαφέροντος και
// μία ενέργεια, ο οδηγός. Από 22/12/2026 (ΚΥΑ 214590 ΕΞ 2026) η κάρτα ελέγχει
// τα κριτήρια της ΚΥΑ με τα στοιχεία του υπολογιστή, με το άρθρο τους, στη θέση
// των τριών ορίων «ανακοίνωση, όχι ΦΕΚ». Καμία δόση, κανένα όφελος.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { athensToday } from '@/lib/core/time';
import { spitiMouOpen, spitiMouClosedLine, spitiMou3Line, spitiMou3InterestLine } from '@/lib/loans/recommend';
import { SPITI_MOU_3_KYA, spitiMou3Check } from '@/lib/loans/spitiMou3';
import SpitiMouPanel from './SpitiMouPanel';

let pass = 0; const fail: string[] = [];
const ok = (what: string, cond: boolean) => { if (cond) pass++; else fail.push(what); };
const ENTITY: Record<string, string> = { amp: '&', quot: '"', '#x27': "'", lt: '<', gt: '>' };
const text = (s: string) => s.replace(/[­⁠]/g, '').replace(/&(amp|quot|#x27|lt|gt);/g, (_, e: string) => ENTITY[e]).replace(/ /g, ' ');

const today = athensToday();
if (spitiMouOpen(today)) {
  console.log('✓ SpitiMouPanel: το ΙΙ δέχεται αιτήσεις, η κάρτα ΙΙΙ δεν ελέγχεται σήμερα');
  process.exit(0);
}

const html = text(renderToStaticMarkup(createElement(SpitiMouPanel, {
  amount: 150_000, propertyValue: 200_000, years: 25, bankRatePct: 3.5,
  banks: [], euribor: 2.1, fmtEur: (n: number) => `${n} €`, fmtPct: (n: number) => `${n}%`,
})));
const body = html.replace(/<[^>]+>/g, ' ');

ok('η γραμμή του κλειστού ΙΙ μένει', html.includes(spitiMouClosedLine(today)));
ok('κάρτα ΙΙΙ με την πρόταση της σταθεράς', html.includes(spitiMou3Line()));
ok('η πρόταση στη γενική: «της Ελληνικής Αναπτυξιακής Τράπεζας»', !html.includes('της Ελληνική Αναπτυξιακή'));
ok('σήμα με το ΦΕΚ, όχι «ανακοίνωση, όχι ΦΕΚ»', html.includes(`ΦΕΚ ${SPITI_MOU_3_KYA.fek}`) && !html.includes('ανακοίνωση, όχι ΦΕΚ'));
{
  // Ίδια στοιχεία με το πάνελ από πάνω: τα κριτήρια της ΚΥΑ, ένα-ένα, με το άρθρο.
  const r = spitiMou3Check({ household: 'single', children: 0, propertyValue: 200_000, amount: 150_000, years: 25, firstHome: true }, today);
  for (const c of r.checks) ok(`κριτήριο ΚΥΑ: ${c.label}`, html.includes(c.label) && html.includes(c.ref));
  ok('αξία 200.000: περνά', r.checks.find(c => c.id === 'value')?.state === 'pass');
  ok('με άγνωστη ηλικία δεν λέει «καλύπτονται όλα τα κριτήρια»', !html.includes('Καλύπτονται όλα τα κριτήρια της ΚΥΑ'));
  ok('πεδίο για το φορολογητέο της δήλωσης, με ετικέτα', /<label for="([^"]+)"[^>]*>Φορολογητέο εισόδημα της δήλωσης/.test(html) && /inputMode="decimal"|inputmode="decimal"/.test(html));
  ok('...και λέει ότι ως τότε το εισόδημα είναι ενδεικτικό', html.includes('μηνιαίο επί δώδεκα, ενδεικτικά'));
}
ok('η εκδήλωση ενδιαφέροντος', html.includes(spitiMou3InterestLine()));
const links = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m => m[1]);
ok(`μία ενέργεια, ο οδηγός (${links.join(', ') || 'κανένας σύνδεσμος'})`, links.length === 1 && links[0] === '/odigos/spiti-mou-3-ti-allazei');
ok('καμία δόση', !/\/μήνα|τον μήνα|δόση/i.test(body));
ok('κανένα όφελος', !/άτοκ|επιδότ|εξοικονόμ/i.test(body));

if (fail.length) { console.error(`\n✗ SpitiMouPanel: ${fail.length} αποτυχίες\n`); for (const f of fail) console.error('  ✗ ' + f); process.exit(1); }
console.log(`✓ SpitiMouPanel: ${pass} έλεγχοι πέρασαν`);

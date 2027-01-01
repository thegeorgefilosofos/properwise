#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΠΙΝΑΚΕΣ ΤΗΣ ΡΑΑΕΥ, ΑΠΟ ΤΙΣ ΣΕΛΙΔΕΣ ΤΟΥ energycost.gr ΣΤΟ data/
// ─────────────────────────────────────────────────────────────────────────
// ΧΡΗΣΗ:  node scripts/energy/raaey-table-html-import.mjs <φάκελος> <ΕΕΕΕ-ΜΜ> <ΕΕΕΕ-ΜΜ-ΗΗ>
//         π.χ. /tmp/ec 2026-12 2026-12-07
//
// Ο φάκελος έχει τις τέσσερις σελίδες «Καταχωρημένα Τιμολόγια Προμήθειας» του
// energycost.gr όπως τις αποδίδει ο περιηγητής (η σελίδα περνά από έλεγχο
// JavaScript, οπότε ένα σκέτο curl παίρνει μόνο τον έλεγχο):
//
//   google-chrome --headless=new --virtual-time-budget=30000 --dump-dom <url> > <φύλλο>.html
//
// με όνομα power-residential.html, power-business.html, gas-residential.html,
// gas-business.html. Οι σελίδες ΔΕΝ μπαίνουν στο αποθετήριο (σχεδόν 2 MB).
//
// ΙΔΙΑ ΜΟΡΦΗ ΜΕ ΤΟ EXCEL (scripts/energy/raaey-import.mjs). Κάθε κελί γράφεται
// όπως το γράφει το Excel της ΡΑΑΕΥ: η κλίμακα «0KWh - 100KWh / 0.179 101KWh + /
// 0.339», η νυχτερινή «Τελική Τιμή Προμήθειας Διζωνικής Κατανάλωσης / 0.1559».
// Το χρώμα έρχεται από την κλάση του κελιού του ονόματος (color_blue κ.λπ.).
// Τίποτα δεν ερμηνεύεται εδώ· το διαβάζει το lib/energy/raaey.ts.
//
// ΔΙΑΘΕΣΙΜΟ Ή ΟΧΙ: ΤΟ ΠΕΔΙΟ ΤΗΣ ΓΡΑΜΜΗΣ, ΟΧΙ ΟΙ ΠΑΡΑΤΗΡΗΣΕΙΣ (01/01/2027). Κάθε
// <tr> γράφει data-emporika-diathesimo="1" ή "0" και η ίδια η σελίδα δείχνει από
// προεπιλογή μόνο τα «1». Εδώ διαβαζόταν μόνο η φράση «μη εμπορικά διαθέσιμο» των
// παρατηρήσεων, που λείπει από τις περισσότερες γραμμές: 94 από τα 124 οικιακά της
// σύγκρισης δεν πωλούνταν και τα 14 πρώτα ήταν όλα αποσυρμένα.
//
// Η σελίδα ανοίγει στον τρέχοντα μήνα. Για άλλον: ?rae_year[]=2026&rae_month[]=12.
//
// Γράφει το data/raaey/energycost-<μήνας>.json (κάθε γραμμή, κάθε κελί) και το
// lib/energy/raaeyLatest.json (το αντίγραφο της εφαρμογής). Ο κατάλογος το
// διαβάζει ΠΑΝΩ από τον πίνακα και την αριθμομηχανή, ΜΟΝΟ για γραμμές που
// υπάρχουν ήδη (lib/energy/raaeyCatalogue.ts): δεν προσθέτει τιμολόγια.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync, writeFileSync } from 'node:fs';

const [dir, month, readAt] = process.argv.slice(2);
if (!dir || !/^\d{4}-\d{2}$/.test(month ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(readAt ?? '')) {
  console.error('Χρήση: node scripts/energy/raaey-table-html-import.mjs <φάκελος> <ΕΕΕΕ-ΜΜ> <ΕΕΕΕ-ΜΜ-ΗΗ>');
  process.exit(2);
}

const SHEETS = {
  'power-residential': { title: 'Ρεύμα Οικιακό', url: 'https://energycost.gr/καταχωρημένα-τιμολόγια-προμήθειας-η-3/' },
  'power-business': { title: 'Ρεύμα Επαγγελματικό', url: 'https://energycost.gr/καταχωρημένα-τιμολόγια-προμήθειας-η-2/' },
  'gas-residential': { title: 'Αέριο Οικιακό', url: 'https://energycost.gr/καταχωρημένα-τιμολόγια-προμήθειας_gas/' },
  'gas-business': { title: 'Αέριο Επαγγελματικό', url: 'https://energycost.gr/καταχωρημένα-τιμολόγια-προμήθειας-ε_gas/' },
};
const HEAD = ['Πάροχος', 'Έτος', 'Μήνας', 'Ονομασία Τιμολογίου', 'Πάγιο (€/μήνα)', 'Τελική Τιμή Προμήθειας (€/ΚWh)',
  'Πάγιο με Έκπτωση με προϋπόθεση (€/μήνα)', 'Προϋπόθεση Έκπτωσης Παγίου', 'Τελική Τιμή Προμήθειας με Έκπτωση με προϋπόθεση (€/ΚWh)',
  'Προϋπόθεση Έκπτωσης Βασικής Τιμής Προμήθειας', 'Διάρκεια Σύμβασης', 'Παρατηρήσεις'];
const FIELDS = ['provider', 'year', 'month', 'name', 'fixed', 'price', 'fixedDiscounted', 'fixedCondition', 'priceDiscounted', 'priceCondition', 'duration', 'notes'];

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const unhtml = s => s.replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, e) => ENT[e]).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)));
const clean = s => unhtml(s.replace(/<br\s*\/?>/gi, ' / ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
/** Ένα κελί: κάθε <div> είναι ένα κομμάτι («0KWh - 100KWh / 0.179»), ενωμένα με κενό. */
function cell(html) {
  const divs = [...html.matchAll(/<div[^>]*>([\s\S]*?)<\/div>/g)].map(m => m[1]);
  if (divs.length && html.replace(/<div[^>]*>[\s\S]*?<\/div>/g, '').trim() === '') return divs.map(clean).filter(Boolean).join(' ');
  return clean(html);
}

const out = {
  source: 'ΡΑΑΕΥ, energycost.gr',
  note: `Πηγή: ΡΑΑΕΥ, energycost.gr, οι τέσσερις σελίδες «Καταχωρημένα Τιμολόγια Προμήθειας», ανάγνωση ${readAt.split('-').reverse().join('/')}. Μήνας δεδομένων: ${month}. Τιμές όπως δημοσιεύονται, χωρίς εκτιμήσεις· το χρώμα από την κλάση του κελιού του ονόματος.`,
  month,
  readAt,
  scope: 'table',
  sheets: {},
};
for (const [sheet, meta] of Object.entries(SHEETS)) {
  const html = readFileSync(`${dir}/${sheet}.html`, 'utf8');
  const head = [...html.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map(m => clean(m[1])).slice(0, HEAD.length);
  if (JSON.stringify(head) !== JSON.stringify(HEAD)) throw new Error(`${sheet}: άλλαξαν οι στήλες: ${head.join(' | ')}`);
  const rows = [];
  for (const m of html.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)) {
    const tds = [...m[2].matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td>/g)];
    if (tds.length === 0) continue;
    if (tds.length !== HEAD.length) throw new Error(`${sheet}: γραμμή με ${tds.length} κελιά`);
    const v = tds.map(t => cell(t[2]));
    const colour = /color_(blue|green|yellow)/.exec(tds[3][1])?.[1];
    if (!colour) throw new Error(`${sheet} «${v[3]}»: χωρίς χρώμα`);
    const sale = /data-emporika-diathesimo="([01])"/.exec(m[1])?.[1];
    if (!sale) throw new Error(`${sheet} «${v[3]}»: χωρίς πεδίο διαθεσιμότητας`);
    const r = { row: rows.length + 1, ...Object.fromEntries(FIELDS.map((f, i) => [f, v[i]])), colour, onSale: Number(sale) };
    // Η σελίδα γράφει το απόστροφο με ανάποδη κάθετο («Oct\'26»), όπως και η αριθμομηχανή.
    r.name = r.name.replace(/\\'/g, '\'');
    if (`${r.year}-${r.month.padStart(2, '0')}` !== month) throw new Error(`${sheet} «${r.name}»: άλλος μήνας ${r.year}-${r.month}`);
    rows.push(r);
  }
  if (!rows.length) throw new Error(`${sheet}: καμία γραμμή`);
  out.sheets[sheet] = { title: meta.title, url: meta.url, rows };
}
const path = `data/raaey/energycost-${month}.json`;
writeFileSync(path, `${JSON.stringify(out, null, 1)}\n`);
console.log(`✓ ${path}: ${Object.entries(out.sheets).map(([k, v]) => `${k} ${v.rows.length}`).join(', ')}`);

// ── ΤΟ ΑΝΤΙΓΡΑΦΟ ΤΗΣ ΕΦΑΡΜΟΓΗΣ, ΟΠΩΣ ΤΟΥ raaey-import.mjs ──────────────────
const KEEP = ['row', 'provider', 'name', 'fixed', 'price', 'fixedDiscounted', 'fixedCondition', 'priceDiscounted', 'priceCondition', 'duration', 'colour'];
const app = {
  _source: `ΠΑΡΑΓΕΤΑΙ από το scripts/energy/raaey-table-html-import.mjs, από το ${path}. Μην το διορθώνεις με το χέρι.`,
  month,
  readAt,
  scope: 'table',
  urls: Object.fromEntries(Object.entries(out.sheets).map(([k, v]) => [k, v.url])),
  columns: KEEP,
  gasNotes: Object.fromEntries(Object.entries(out.sheets).filter(([k]) => k.startsWith('gas-')).flatMap(([k, v]) => v.rows.filter(r => r.notes).map(r => [`${k}:${r.row}`, r.notes]))),
  rows: Object.fromEntries(Object.entries(out.sheets).map(([k, v]) => [k, v.rows.map(r => [...KEEP.map(f => r[f]), r.onSale ? 0 : 1])])),
};
const json = `{\n${Object.entries(app).map(([k, v]) => k === 'rows'
  ? ` "rows": {\n${Object.entries(v).map(([s, rs]) => `  ${JSON.stringify(s)}: [\n${rs.map(r => `   ${JSON.stringify(r)}`).join(',\n')}\n  ]`).join(',\n')}\n }`
  : ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`;
JSON.parse(json);
writeFileSync('lib/energy/raaeyLatest.json', json);
console.log(`✓ lib/energy/raaeyLatest.json: ${(json.length / 1024).toFixed(0)} KB`);

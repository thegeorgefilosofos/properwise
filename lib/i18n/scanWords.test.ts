// Η ΑΓΓΛΙΚΗ ΣΑΡΩΣΗ ΔΕΝ ΑΦΗΝΕΙ ΕΛΛΗΝΙΚΑ (02/01/2027). Το βήμα ελέγχου είχε αγγλικό
// κουμπί και ελληνικά πεδία, γιατί οι ετικέτες έρχονται από το σχήμα. Εδώ περνά
// από το λεξικό ΚΑΘΕ είδος, πεδίο, επιλογή, ράφι και προορισμός: όποιο νέο πεδίο
// μπει στο σχήμα χωρίς αγγλικά, κοκκινίζει εδώ.
import { readFileSync } from 'node:fs';
import { DOC_KINDS, KIND_OPTIONS, DOC_FIELD_LABELS, LINE_NONE, docForm, docTargets, fieldOptions, type ScannedDoc } from '@/lib/billing/documents';
import { shelfChoices } from '@/lib/archive/shelves';
import { ARCHIVE_FOLDERS } from '@/lib/archive/folders';
import { bulkOfferTitle, bulkOfferAction } from '@/lib/myaade/route';
import { duplicateNotice, type DuplicateHit } from '@/lib/expenses/duplicates';
import { scanWord, scanChoice } from './scanWords';

let passed = 0, failed = 0;
const GREEK = /\p{Script=Greek}/u;
function en(where: string, el: string | undefined) {
  if (!el) return;
  const out = scanWord(el);
  if (!GREEK.test(out)) { passed++; return; }
  failed++; console.log(`  ✗ ${where}: «${el}» → «${out}»`);
}
const eq = (name: string, got: string, want: string) => {
  if (got === want) { passed++; return; }
  failed++; console.log(`  ✗ ${name}: «${got}»`);
};

const TODAY = '2027-01-02';
const EXTRA: Partial<ScannedDoc>[] = [
  { category: 'electricity' }, { category: 'common' }, { category: 'internet', provider_country: 'IE', billing_period: 'monthly' },
];
for (const k of DOC_KINDS) {
  for (const extra of EXTRA) {
    for (const lines of [undefined, [{}, { atak: '99900000001', sqm: 80, floor: '2', year_built: 1998, address: 'Main St 1' }]]) {
      const doc = {
        doc_type: k.doc_type, ...(k.subtype ? { subtype: k.subtype } : {}), ...extra, ...(lines ? { lines } : {}),
        provider: 'x', tenant_name: 'y', title: 't', amount: 5, monthly_rent: 5, premium: 5, property_amount: 4, tax_year: 2026,
        issue_date: '2027-01-01', due_date: '2027-02-01', expiry_date: '2028-01-01', lease_start: '2027-01-01', lease_end: '2030-01-01',
        purchase_date: '2020-01-01', pea_class: 'Β', ama: '1', atak: '99900000001', sqm: 5,
      } as ScannedDoc;
      const form = docForm(doc);
      en(k.value, form?.note); en(k.value, form?.info);
      for (const g of form?.groups ?? []) {
        en(k.value, g.title);
        for (const f of g.rows.flat()) {
          en(`${k.value}.${String(f.key)}`, f.label); en(`${k.value}.${String(f.key)}`, f.hint);
          // Οι κλάσεις του ΠΕΑ («Β», «Γ») είναι όπως τυπώνονται στο πιστοποιητικό.
          if (f.options !== 'pea_class') for (const o of fieldOptions(f, doc, TODAY)) { en('επιλογή', o.label); en('ομάδα', o.header); en('περιγραφή', o.description); }
        }
      }
      for (const t of docTargets(doc, true, TODAY)) en('προορισμός', t);
      en('είδος', k.short);
    }
  }
}
for (const o of [...KIND_OPTIONS, ...shelfChoices(), LINE_NONE].map(c => scanChoice(c))) {
  for (const x of [o.label, o.header, o.description]) en('λίστα', x);
}
for (const f of ARCHIVE_FOLDERS) en('φάκελος', f.label);
// Οι γενικές ετικέτες μπαίνουν μόνο όταν λείπει το πεδίο από τη φόρμα: το «kind».
en('τύπος', DOC_FIELD_LABELS.kind);
for (const n of [0, 1, 3, 8]) { en('μαζική', bulkOfferTitle(n, 8)); en('μαζική', bulkOfferAction(n)); }

// Κάθε σταθερή φράση που η οθόνη περνά από το `w('…')` υπάρχει στο λεξικό.
const screen = readFileSync('app/dashboard/components/DocumentScan.tsx', 'utf8');
const used = [...screen.matchAll(/\bw\((?:many \? |handing \? |imported === 1 \? )?'([^']+)'/g)].map(m => m[1]);
for (const s of used) en('οθόνη', s);
if (used.length < 25) { failed++; console.log(`  ✗ βρέθηκαν μόνο ${used.length} φράσεις στην οθόνη`); }

// Οι ερωτήσεις πριν από την καταχώρηση, από τον ίδιο κώδικα που τις γράφει.
const source = readFileSync('app/dashboard/components/scanDoc.ts', 'utf8');
const from = source.slice(source.indexOf('function toQuestion'), source.indexOf('const BILLS ='));
for (const [, s] of from.matchAll(/(?:question: r\.question \|\| |question: |note: |label: |hint: |: |\|\| )'([^']*[α-ω][^']*)'/g)) {
  if (!['Ενοίκιο', 'Έναρξη'].includes(s)) en('ερώτηση', s);
}
const hit = (over: Partial<DuplicateHit>) => [{ row: { description: 'ACME', date: '2027-01-02' }, strength: 'certain', reasons: ['ίδιο ποσό 84,50€', '2 ημέρες διαφορά'], ...over }] as unknown as DuplicateHit[];
en('διπλή', duplicateNotice(hit({})));
en('διπλή', duplicateNotice([...hit({ strength: 'likely' as DuplicateHit['strength'], reasons: ['ίδιο ποσό 84,50€', '1 ημέρα διαφορά', 'ίδιος πάροχος'] }), ...hit({})]));
eq('ποσό και ημέρα μένουν', scanWord(duplicateNotice(hit({}))), 'There is already “ACME” on 02/01/2027: same amount 84,50€, 2 days apart. If it is the same expense, don’t file it twice.');

// Ο,τι έγραψε ο χρήστης ή το χαρτί μένει όπως είναι.
eq('όνομα παρόχου', scanWord('Πάροχος Ενέργειας Α.Ε.'), 'Πάροχος Ενέργειας Α.Ε.');

console.log(`scan words EN: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);

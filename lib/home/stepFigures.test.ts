// npx tsx lib/home/stepFigures.test.ts
//
// ΤΑ ΤΡΙΑ ΒΗΜΑΤΑ ΤΗΣ ΑΡΧΙΚΗΣ ΔΕΙΧΝΟΥΝ ΤΟ ΠΡΟΪΟΝ, ΟΧΙ ΠΕΡΙΓΡΑΦΗ ΤΟΥ. Η καρτέλα
// του ακινήτου γεμίζει από το Ε9, παίρνει τον ΕΝΦΙΑ και την επόμενη δόση με
// το «Πλήρωσα». Εδώ κλειδώνει ότι η γραμμή του Ε9 είναι του παραδείγματος, ότι
// ο ΕΝΦΙΑ είναι ο αριθμός της μηχανής (και ότι οι παράγοντές του βγάζουν τον
// κύριο φόρο) και ότι η δόση λέει ό,τι το πραγματικό email
// (supabase/functions/_shared/reminderEmail.ts) για την ίδια γραμμή.
import { demoEnfia, DEMO_PROPERTY } from '@/lib/demo/sample';
import { fe, grDate, grUpper } from '@/lib/core/format';
import type { CalendarEventsRow } from '@/lib/supabase/tables';
import { e9Line, e9Summary, enfiaStep, reminderStep, REMINDER_WORDS } from './stepFigures';

// Το email ζει στο Deno (εισαγωγές με «.ts», εκτός tsconfig): φορτώνεται εδώ
// με μεταβλητή διαδρομή, ώστε να το τρέχει το tsx χωρίς να το ελέγχει το tsc.
const SHARED = '../../supabase/functions/_shared/';
type Mail = { buildEmail: (rows: CalendarEventsRow[], type: string, pay?: ReadonlyMap<string, string>, lang?: 'el' | 'en') => { subject: string; html: string } };
type MailFormat = { eur: (n: unknown) => string; grDate: (iso: string) => string };

(async () => {
const { buildEmail } = await import(SHARED + 'reminderEmail.ts') as Mail;
const { eur, grDate: grDateMail } = await import(SHARED + 'format.ts') as MailFormat;

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, why = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (why ? ` (${why})` : '')); } };

// ── 1. Η ΓΡΑΜΜΗ ΤΟΥ Ε9 ΕΙΝΑΙ ΤΟ ΑΚΙΝΗΤΟ ΤΟΥ ΠΑΡΑΔΕΙΓΜΑΤΟΣ ─────────────────
{
  const l = e9Line();
  ok('Τ.Κ. του παραδείγματος', l.postcode === DEMO_PROPERTY.postalCode);
  ok('επιφάνεια με δύο δεκαδικά, όπως την τυπώνει το Ε9', l.sqm === '68,00');
  ok('όροφος και έτος του παραδείγματος', l.floor === String(DEMO_PROPERTY.floor) && l.year === String(DEMO_PROPERTY.yearBuilt));
  ok('η οδός χωρίς αριθμό και χωρίς τόνους', l.street === 'ΥΜΗΤΤΟΥ', l.street);
  // Η μία γραμμή κάτω από το όνομα του ακινήτου στο βήμα 1: η οδός, ο Τ.Κ.
  // και η επιφάνεια όπως τις τυπώνει το Ε9, με τη μονάδα της γλώσσας.
  const el = e9Summary('el'), en = e9Summary('en');
  ok('σύνοψη Ε9: οδός, Τ.Κ. και επιφάνεια του εντύπου', el === `${l.street}, ${l.postcode} · ${l.sqm}\u00A0τ.μ.`, el);
  ok('σύνοψη Ε9 στα αγγλικά με m²', en === `${l.street}, ${l.postcode} · ${l.sqm}\u00A0m²`, en);
  ok('σύνοψη Ε9: η επιφάνεια δεν σπάει από τη μονάδα της', !/ (τ\.μ\.|m²)/.test(el + en));
}

// ── 2. Ο ΕΝΦΙΑ ΕΙΝΑΙ Ο ΑΡΙΘΜΟΣ ΤΗΣ ΜΗΧΑΝΗΣ ─────────────────────────────────
for (const year of [2025, 2026, 2027]) {
  let d; try { d = demoEnfia(year); } catch { continue; }
  const s = enfiaStep(year);
  ok(`${year}: ίδιο ετήσιο ποσό με το demoEnfia`, s.annual === d.result.annual);
  const product = Math.round(DEMO_PROPERTY.sqm * s.zoneTax * s.floorCoef * s.ageCoef * 100) / 100;
  ok(`${year}: ο πολλαπλασιασμός κάτω από το ποσό βγάζει τον κύριο φόρο`, Math.abs(product - d.result.basic) < 0.011, `${product} ≠ ${d.result.basic}`);
}

// ── 3. Η ΜΙΚΡΟΓΡΑΦΙΑ ΛΕΕΙ Ο,ΤΙ ΤΟ ΠΡΑΓΜΑΤΙΚΟ EMAIL ────────────────────────
for (const today of ['2026-03-02', '2026-06-15', '2026-12-22', '2027-01-25', '2027-02-27']) {
  const r = reminderStep(today);
  ok(`${today}: υπάρχει επόμενη δόση ΕΝΦΙΑ`, !!r);
  if (!r) continue;
  ok(`${today}: η δόση είναι τουλάχιστον επτά μέρες μετά`, r.date >= today && (Date.parse(r.date) - Date.parse(today)) / 864e5 >= 7, r.date);
  ok(`${today}: η γραμμή είναι δόση ΕΝΦΙΑ του ημερολογίου`, /^tax:enfia-(first|instalment|last)-/.test(r.source), r.source);
  for (const lang of ['el', 'en'] as const) {
    const w = REMINDER_WORDS[lang];
    const row = { id: 'x', title: r.titleEl, event_date: r.date, amount: r.amount, category: 'tax', source: r.source } as unknown as CalendarEventsRow;
    const pay = new Map([['x', 'https://example.invalid/p']]);
    const { subject, html } = buildEmail([row], '7days', pay, lang);
    ok(`${today} ${lang}: ίδιο θέμα με το email`, subject === w.subject, `${subject} ≠ ${w.subject}`);
    ok(`${today} ${lang}: ίδια πρώτη γραμμή (ο τίτλος του μηνύματος)`, html.includes(w.subject));
    ok(`${today} ${lang}: ίδια ετικέτα πάνω από τη γραμμή`, html.includes(grUpper(w.eyebrow)), w.eyebrow);
    ok(`${today} ${lang}: ίδιος τίτλος γραμμής`, html.includes(r.title[lang].replace(/'/g, '&#39;')), r.title[lang]);
    ok(`${today} ${lang}: ίδια κατηγορία και ημερομηνία`, html.includes(`${w.cat} · ${grDateMail(r.date)}`) && grDateMail(r.date) === grDate(r.date));
    ok(`${today} ${lang}: ίδιο ποσό, ίδια γραφή με το fe`, r.amount != null && html.includes(eur(r.amount)) && eur(r.amount) === fe(r.amount));
    ok(`${today} ${lang}: ίδια υποσημείωση με το email`, html.includes(w.footer), w.footer);
    ok(`${today} ${lang}: «Πλήρωσα» και κουμπί όπως στο email`, html.includes(`>${w.paid}</a>`) && html.includes(w.cta));
  }
}

console.log(`${pass} ✓${fail ? `, ${fail} ✗` : ''}`);
if (fail) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });

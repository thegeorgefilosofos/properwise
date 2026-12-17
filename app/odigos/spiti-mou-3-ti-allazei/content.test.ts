// npx tsx app/odigos/spiti-mou-3-ti-allazei/content.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΟΔΗΓΟΣ «ΣΠΙΤΙ ΜΟΥ ΙΙΙ: ΤΙ ΙΣΧΥΕ ΚΑΙ ΤΙ ΑΛΛΑΖΕΙ»
// ─────────────────────────────────────────────────────────────────────────
// Κρατά τρία πράγματα: (α) κάθε αριθμός του οδηγού βγαίνει από σταθερά του
// lib/loans/recommend.ts, όχι από το χέρι· (β) στη στήλη του ΙΙΙ τα «όχι ακόμη
// επίσημο» έρχονται ΜΟΝΟ από το SPITI_MOU_3_REPORTED και μόνο με σήμα· κανένα
// κελί δεν υπόσχεται όφελος· (γ) οι ερωτήσεις της σελίδας είναι οι ίδιες
// με του FAQPage.
//
// Και τα όρια εισοδήματος του «Σπίτι μου ΙΙ» της ΚΥΑ 200108 ΕΞ 2025 (ΦΕΚ Β΄
// 6214/20.11.2025), που ελέγχθηκαν 19/10/2026 απέναντι στα 20.000/28.000/31.000
// των δημοσιευμάτων: εκείνα είναι τα όρια πριν από την τροποποίηση.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { feWhole, grDate } from '@/lib/core/format';
import {
  SPITI_MOU, SPITI_MOU_1, SPITI_MOU_3, SPITI_MOU_3_REPORTED, SPITI_MOU_FUNDING, SPITI_MOU_INCOME_BEFORE_2025_11,
  SPITI_MOU_LEGAL, spitiMou3Line, spitiMou3ReportedCaveat, spitiMou3ReportedLines, spitiMouEligibility,
  SPITI_MOU_3_INTEREST, spitiMou3InterestLine, SPITI_MOU_2_OUTCOME,
} from '@/lib/loans/recommend';
import { fn } from '@/lib/core/format';
import { COMPARISON, PROGRAM_NAMES, dstiLine, faq, incomeChangeLine, pendingLines, nowSteps } from './content';
import Page from './page';

let pass = 0; const fail: string[] = [];
const ok = (what: string, cond: boolean) => { if (cond) pass++; else fail.push(what); };

const plain = (s: string) => s.replace(/[­⁠]/g, '');
const ENTITY: Record<string, string> = { amp: '&', quot: '"', '#x27': "'", lt: '<', gt: '>' };
const unescape = (s: string) => s.replace(/&(amp|quot|#x27|lt|gt);/g, (_, e: string) => ENTITY[e]);

// ── Τα όρια του ΙΙ, όπως τα γράφει η ΚΥΑ 200108 ΕΞ 2025 ──
ok('ΙΙ: άγαμος έως 25.000€', SPITI_MOU.incomeSingle === 25_000);
ok('ΙΙ: ζευγάρι έως 35.000€', SPITI_MOU.incomeMarriedBase === 35_000);
ok('ΙΙ: 5.000€ ανά παιδί', SPITI_MOU.incomePerChild === 5_000);
ok('ΙΙ: μονογονεϊκή έως 39.000€', SPITI_MOU.incomeSingleParentBase === 39_000);
ok('ΙΙ: κατώτατο 10.000€', SPITI_MOU.incomeMin === 10_000);
ok('ΙΙ πριν από την τροποποίηση: 20.000/28.000/4.000/31.000€',
  SPITI_MOU_INCOME_BEFORE_2025_11.incomeSingle === 20_000 && SPITI_MOU_INCOME_BEFORE_2025_11.incomeMarriedBase === 28_000
  && SPITI_MOU_INCOME_BEFORE_2025_11.incomePerChild === 4_000 && SPITI_MOU_INCOME_BEFORE_2025_11.incomeSingleParentBase === 31_000);
ok('ΙΙ: η τροποποίηση με ΦΕΚ', /200108 ΕΞ 2025.*6214\/20\.11\.2025/.test(SPITI_MOU_LEGAL.incomeAmendment));
// Η χρηματοδότηση βγήκε σε σταθερά: η κρίση επιλεξιμότητας τη διαβάζει από εκεί.
{
  const e = spitiMouEligibility({ amount: 100_000, propertyValue: 150_000, years: 25, purpose: 'first_home', children: 3 }, '2026-01-15');
  ok('η επιλεξιμότητα διαβάζει το SPITI_MOU_FUNDING',
    e.interestFreeShare === SPITI_MOU_FUNDING.interestFreeShare && e.rateSubsidyShare === SPITI_MOU_FUNDING.largeFamilyRateCut);
}

// ── (α) Οι αριθμοί από σταθερές ──
const allCells = COMPARISON.flatMap(r => r.cells.map(c => c.text)).join(' | ');
for (const [what, n] of [
  ['Ι ποσό', SPITI_MOU_1.maxAmount], ['Ι αξία', SPITI_MOU_1.maxPropertyValue], ['Ι άγαμος', SPITI_MOU_1.incomeSingle],
  ['ΙΙ ποσό', SPITI_MOU.maxAmount], ['ΙΙ αξία', SPITI_MOU.maxPropertyValue], ['ΙΙ άγαμος', SPITI_MOU.incomeSingle],
  ['ΙΙ μονογονεϊκή', SPITI_MOU.incomeSingleParentBase],
] as const) ok(`ο πίνακας γράφει ${what} από τη σταθερά (${feWhole(n)})`, allCells.includes(feWhole(n)));
ok('το παλιό όριο του ΙΙ μόνο στη γραμμή της αλλαγής, όχι στον πίνακα',
  !allCells.includes(feWhole(SPITI_MOU_INCOME_BEFORE_2025_11.incomeMarriedBase))
  && incomeChangeLine().includes(feWhole(SPITI_MOU_INCOME_BEFORE_2025_11.incomeMarriedBase)));
// Κανένα ποσό με διαχωριστικό χιλιάδων γραμμένο με το χέρι στη σελίδα ή στο περιεχόμενο.
for (const f of ['app/odigos/spiti-mou-3-ti-allazei/page.tsx', 'app/odigos/spiti-mou-3-ti-allazei/content.ts']) {
  const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const hits = code.match(/\b\d{1,3}\.\d{3}\b(?!\/)/g) ?? [];
  ok(`${f}: κανένα ποσό γραμμένο με το χέρι (${hits.join(', ') || 'κανένα'})`, hits.length === 0);
}

// ── (β) Η στήλη του ΙΙΙ ──
ok('τρεις στήλες, με το ΙΙΙ από τη σταθερά', PROGRAM_NAMES.length === 3 && PROGRAM_NAMES[2] === SPITI_MOU_3.name);
const R = SPITI_MOU_3_REPORTED;
const reportedValues = [R.maxAmount, R.maxPropertyValue, R.incomeMarriedBase, R.incomePerChild].map(feWhole);
for (const row of COMPARISON) {
  const c = row.cells[2];
  ok(`ΙΙΙ «${row.label}»: γνωστό είδος κελιού`, ['official', 'reported', 'none'].includes(c.kind));
  if (c.kind === 'official') ok(`ΙΙΙ «${row.label}»: το επίσημο κελί δεν έχει όριο του Τύπου`, reportedValues.every(v => !c.text.includes(v)));
  ok(`ΙΙΙ «${row.label}»: κανένα όφελος`, !/άτοκ|επιδότ/i.test(c.text));
}
ok('ΙΙΙ: η ηλικία από το SPITI_MOU_3', COMPARISON.find(r => r.label === 'Ηλικία')!.cells[2].text.includes(String(SPITI_MOU_3.ageMax)));
ok('ΙΙΙ: το ποσό δανείου είναι «όχι ακόμη επίσημο»', COMPARISON.find(r => r.label === 'Ποσό δανείου')!.cells[2].kind === 'reported');
ok('κανένα κελί δεν λέει «άτοκο» ή «επιδότηση»', !/άτοκ|επιδότ/i.test(allCells));

// ── (γ) Η σελίδα και το FAQPage ──
const FAQ = faq('2026-10-19');
ok('4 έως 6 ερωτήσεις', FAQ.length >= 4 && FAQ.length <= 6);
ok('η ερώτηση για το ΙΙΙ απαντά με την πρόταση της σταθεράς', FAQ[0].a.startsWith(spitiMou3Line()));
ok('η ερώτηση για τα όρια του Τύπου απαντά με την επιφύλαξη', FAQ.some(f => f.a.includes(spitiMou3ReportedCaveat())));

// Το αδιάσπαστο κενό ανάμεσα σε αριθμό και μονάδα («10\u00a0τ.μ.») το βάζει η
// απόδοση (bindRefs, guard-text-glue)· εδώ ελέγχεται ότι υπάρχει το ΚΕΙΜΕΝΟ.
const html = unescape(plain(renderToStaticMarkup(Page()))).replace(/\u00a0/g, ' ');
ok('η σελίδα έχει το πλαίσιο «ανακοίνωση, όχι ακόμη ΦΕΚ»', html.includes('Τι έχει ανακοινωθεί: ανακοίνωση, όχι ακόμη ΦΕΚ'));
for (const l of spitiMou3ReportedLines()) ok(`το πλαίσιο έχει: ${l.slice(0, 40)}…`, html.includes(l));
ok('το πλαίσιο έχει την επιφύλαξη και την πηγή', html.includes(spitiMou3ReportedCaveat()) && html.includes(R.source.url));
ok('η σελίδα δείχνει πότε ελέγχθηκε', html.includes('θα ενημερωθεί όταν δημοσιευτεί η ΚΥΑ'));
ok('σύνδεσμος στον υπολογιστή στεγαστικού', html.includes('href="/ypologismos-stegastikou-daneiou"'));
ok('η υπογραφή της ομάδας', html.includes('Ομάδα PROPERWISE'));
const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
  .map(m => JSON.parse(m[1]) as { '@graph'?: { '@type': string; mainEntity?: { name: string }[] }[] });
const faqLd = ld.flatMap(x => x['@graph'] ?? []).find(n => n['@type'] === 'FAQPage');
ok('FAQPage με τις ίδιες ερωτήσεις', !!faqLd && faqLd.mainEntity!.map(e => e.name).join('|') === FAQ.map(f => f.q).join('|'));
for (const f of FAQ) ok(`η ερώτηση στη σελίδα: ${f.q}`, html.includes(f.q));

// ── (δ) Η εκδήλωση ενδιαφέροντος (16/12/2026, ερώτηση όπως την ψάχνει ο κόσμος 17/12/2026) ──
// Οι τράπεζες δέχονται ήδη εκδήλωση ενδιαφέροντος. Ο οδηγός το λέει με την
// ίδια πρόταση που λέει και το πάνελ του υπολογιστή, με τις σελίδες των
// τραπεζών ως πηγή και την ημερομηνία ελέγχου, χωρίς κανένα όφελος.
{
  const now = FAQ.find(f => f.q === 'Τι είναι η εκδήλωση ενδιαφέροντος στις τράπεζες;');
  ok('ερώτηση «Τι είναι η εκδήλωση ενδιαφέροντος στις τράπεζες;»', !!now);
  ok('...απαντά με την πρόταση της εκδήλωσης ενδιαφέροντος', !!now && now.a.includes(spitiMou3InterestLine()));
  ok('...με τον υπολογιστή', !!now && now.link?.href === '/ypologismos-stegastikou-daneiou');
  ok('...χωρίς όφελος', !!now && !/άτοκ|επιδότ/i.test(now.a));
  ok('η πρόταση λέει ότι δεν είναι αίτηση ούτε προέγκριση', /δεν είναι αίτηση δανείου ούτε προέγκριση/i.test(spitiMou3InterestLine()));
  ok('τρεις τράπεζες με επίσημη σελίδα τους', SPITI_MOU_3_INTEREST.banks.length >= 3
    && SPITI_MOU_3_INTEREST.banks.every(b => /^https:\/\/www\.(piraeusbank|eurobank|nbg)\.gr\//.test(b.url)));
  ok('η Εθνική ανάμεσά τους', SPITI_MOU_3_INTEREST.banks.some(b => b.url.startsWith('https://www.nbg.gr/')));
  for (const b of SPITI_MOU_3_INTEREST.banks) ok(`η πρόταση ονομάζει την ${b.short}`, spitiMou3InterestLine().includes(b.short));
  for (const b of SPITI_MOU_3_INTEREST.banks) ok(`η σελίδα παραπέμπει στη σελίδα της ${b.name}`, html.includes(`href="${b.url}"`));
  ok('η σελίδα γράφει πότε ελέγχθηκαν οι σελίδες των τραπεζών', html.includes(`έλεγχος στις ${grDate(SPITI_MOU_3_INTEREST.checkedAt)}`));
}

// ── (ε) Τι εκκρεμεί, τι κάνεις τώρα, πώς έκλεισε το ΙΙ (17/12/2026) ──
{
  // Ό,τι η στήλη του ΙΙΙ γράφει «Δεν έχει ανακοινωθεί» είναι και εκκρεμότητα:
  // η λίστα βγαίνει από τον πίνακα, όχι από δεύτερη λίστα με το χέρι.
  const pend = pendingLines().join(' ');
  for (const row of COMPARISON.filter(r => r.cells[2].kind === 'none')) {
    ok(`εκκρεμότητα: ${row.label}`, pend.toLowerCase().includes(row.label.toLowerCase()));
  }
  ok('εκκρεμότητα: η ΚΥΑ στο ΦΕΚ', /ΚΥΑ/.test(pend) && /ΦΕΚ/.test(pend));
  ok('εκκρεμότητα: η πρόσκληση της ΕΑΤ προς τις τράπεζες', /πρόσκληση/.test(pend));
  ok('η σελίδα έχει την ενότητα «Τι εκκρεμεί»', html.includes('id="ti-ekkremei"'));
  for (const l of pendingLines()) ok(`η σελίδα γράφει: ${l.slice(0, 40)}…`, html.includes(l));

  const steps = nowSteps();
  ok('τα βήματα ξεκινούν από την εκδήλωση ενδιαφέροντος', steps[0].body.includes(spitiMou3InterestLine()));
  ok('ένα βήμα για τα έγγραφα', steps.some(s => /έγγραφ/i.test(s.title)));
  ok('ένα βήμα με το όριο δόσης', steps.some(s => s.body.includes(dstiLine())));
  ok('κανένα βήμα δεν υπόσχεται όφελος', steps.every(s => !/άτοκ|επιδότ/i.test(s.title + s.body)));
  for (const s of steps) ok(`η σελίδα γράφει το βήμα: ${s.title}`, html.includes(s.title) && html.includes(s.body));

  // Ανακοίνωση των υπουργείων στην ΕΑΤ, 03/09/2026: «Εγκρίθηκαν 15.097 δάνεια»,
  // «Υπογράφηκαν 14.114 δανειακές συμβάσεις, ύψους 1,54 δισ. ευρώ».
  ok('ΙΙ: 15.097 εγκρίσεις', SPITI_MOU_2_OUTCOME.approvals === 15_097);
  ok('ΙΙ: 14.114 συμβάσεις', SPITI_MOU_2_OUTCOME.contracts === 14_114);
  ok('ΙΙ: 1,54 δισ. σε συμβάσεις', SPITI_MOU_2_OUTCOME.contractsEur === 1_540_000_000);
  ok('ΙΙ: η πηγή είναι η ΕΑΤ', SPITI_MOU_2_OUTCOME.source.url.startsWith('https://hdb.gr/'));
  ok('η σελίδα γράφει πόσες συμβάσεις υπογράφηκαν στο ΙΙ', html.includes(fn(SPITI_MOU_2_OUTCOME.contracts)) && html.includes(SPITI_MOU_2_OUTCOME.source.url));

  // Οι ερωτήσεις που γράφει ο κόσμος: δικαιούχοι, άγαμοι, εκδήλωση ενδιαφέροντος.
  ok('ερώτηση για τους δικαιούχους', FAQ.some(f => /Ποιοι/.test(f.q)));
  const single = FAQ.find(f => /άγαμ/i.test(f.q));
  ok('ερώτηση για τους άγαμους', !!single);
  ok('...που λέει ότι το όριο του άγαμου δεν έχει ανακοινωθεί', !!single && /δεν έχει ανακοινωθεί/.test(single.a));
  ok('ερώτηση για την εκδήλωση ενδιαφέροντος', FAQ.some(f => /εκδήλωση ενδιαφέροντος/i.test(f.q) && f.a.includes(spitiMou3InterestLine())));
  ok('η σελίδα λέει και το «Σπίτι μου 3»', html.includes('Σπίτι μου 3'));
}

// ── Οι σύνδεσμοι προς τον οδηγό ──
const calc = readFileSync('app/ypologismos-stegastikou-daneiou/page.tsx', 'utf8');
ok('ο υπολογιστής στεγαστικού δείχνει τον οδηγό από την ερώτηση για το ΙΙΙ', calc.includes("guideAt('/odigos/spiti-mou-3-ti-allazei')") && calc.includes('link: { href: SPITI_GUIDE.href'));
const data = readFileSync('app/dashboard/components/TabLoanData.tsx', 'utf8');
ok('η κάρτα του ΙΙΙ στον κατάλογο δείχνει τον οδηγό', data.includes("guide:'/odigos/spiti-mou-3-ti-allazei'"));

if (fail.length) { console.error(`\n✗ odigos spiti-mou-3: ${fail.length} αποτυχίες\n`); for (const f of fail) console.error('  ' + f); process.exit(1); }
console.log(`✓ odigos spiti-mou-3: ${pass} έλεγχοι πέρασαν`);

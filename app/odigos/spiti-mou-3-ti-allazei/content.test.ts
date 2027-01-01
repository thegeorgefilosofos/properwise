// npx tsx app/odigos/spiti-mou-3-ti-allazei/content.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΟΔΗΓΟΣ «ΣΠΙΤΙ ΜΟΥ ΙΙΙ: ΤΙ ΙΣΧΥΕ ΚΑΙ ΤΙ ΑΛΛΑΖΕΙ»
// ─────────────────────────────────────────────────────────────────────────
// Κρατά τρία πράγματα: (α) κάθε αριθμός του οδηγού βγαίνει από σταθερά, όχι
// από το χέρι· (β) η στήλη του ΙΙΙ είναι η ΚΥΑ 214590 ΕΞ 2026 (ΦΕΚ Β΄
// 7749/21.12.2026), κάθε κελί με το άρθρο του, από το SPITI_MOU_3_TERMS· (γ) οι
// ερωτήσεις της σελίδας είναι οι ίδιες με του FAQPage.
//
// Και τα όρια εισοδήματος του «Σπίτι μου ΙΙ» της ΚΥΑ 200108 ΕΞ 2025 (ΦΕΚ Β΄
// 6214/20.11.2025), που ελέγχθηκαν 19/10/2026 απέναντι στα 20.000/28.000/31.000
// των δημοσιευμάτων: εκείνα είναι τα όρια πριν από την τροποποίηση.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { feWhole, grDate } from '@/lib/core/format';
import {
  SPITI_MOU, SPITI_MOU_1, SPITI_MOU_3, SPITI_MOU_FUNDING, SPITI_MOU_INCOME_BEFORE_2025_11,
  SPITI_MOU_LEGAL, spitiMou3Line, spitiMouEligibility,
  SPITI_MOU_3_INTEREST, spitiMou3InterestLine, SPITI_MOU_2_OUTCOME,
} from '@/lib/loans/recommend';
import { SPITI_MOU_3_CERTIFICATE, SPITI_MOU_3_KYA, SPITI_MOU_3_TERMS as K, spitiMou3TermLines } from '@/lib/loans/spitiMou3';
import { fn } from '@/lib/core/format';
import { COMPARISON, PROGRAM_NAMES, dstiLine, faq, incomeChangeLine, pendingLines, nowSteps } from './content';
import Page from './view';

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
  ['Ι μονογονεϊκή', SPITI_MOU_1.incomeSingleParentBase],
  ['ΙΙ ποσό', SPITI_MOU.maxAmount], ['ΙΙ αξία', SPITI_MOU.maxPropertyValue], ['ΙΙ άγαμος', SPITI_MOU.incomeSingle],
  ['ΙΙ μονογονεϊκή', SPITI_MOU.incomeSingleParentBase],
] as const) ok(`ο πίνακας γράφει ${what} από τη σταθερά (${feWhole(n)})`, allCells.includes(feWhole(n)));
ok('το παλιό όριο του ΙΙ μόνο στη γραμμή της αλλαγής, όχι στον πίνακα',
  !allCells.includes(feWhole(SPITI_MOU_INCOME_BEFORE_2025_11.incomeMarriedBase))
  && incomeChangeLine().includes(feWhole(SPITI_MOU_INCOME_BEFORE_2025_11.incomeMarriedBase)));
// Κανένα ποσό με διαχωριστικό χιλιάδων γραμμένο με το χέρι στη σελίδα ή στο περιεχόμενο.
for (const f of ['app/odigos/spiti-mou-3-ti-allazei/view.tsx', 'app/odigos/spiti-mou-3-ti-allazei/content.ts']) {
  const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const hits = code.match(/\b\d{1,3}\.\d{3}\b(?!\/)/g) ?? [];
  ok(`${f}: κανένα ποσό γραμμένο με το χέρι (${hits.join(', ') || 'κανένα'})`, hits.length === 0);
}

// ── (β) Η στήλη του ΙΙΙ: η ΚΥΑ, κάθε κελί με το άρθρο του ──
ok('τρεις στήλες, με το ΙΙΙ από τη σταθερά', PROGRAM_NAMES.length === 3 && PROGRAM_NAMES[2] === SPITI_MOU_3.name);
for (const row of COMPARISON) {
  const c = row.cells[2];
  ok(`ΙΙΙ «${row.label}»: επίσημο κελί`, c.kind === 'official');
  ok(`ΙΙΙ «${row.label}»: με άρθρο της ΚΥΑ`, !!c.ref && /^άρθρο \d+/.test(c.ref));
}
const col3 = COMPARISON.map(r => r.cells[2].text).join(' | ');
for (const [what, n] of [['δάνειο', K.maxAmount.value], ['αξία', K.maxPropertyValue.value], ['άγαμος', K.incomeSingle.value],
  ['ζευγάρι', K.incomeMarriedBase.value], ['ανά παιδί', K.incomeMarriedPerChild.value], ['μονογονεϊκή', K.incomeSingleParentBase.value], ['κατώτατο', K.incomeMin.value]] as const)
  ok(`ΙΙΙ: ${what} από τη σταθερά (${feWhole(n)})`, col3.includes(feWhole(n)));
ok('ΙΙΙ: η ηλικία από τη σταθερά', COMPARISON.find(r => r.label === 'Ηλικία')!.cells[2].text.includes(`${K.ageMin.value} έως ${K.ageMax.value}`));
ok('ΙΙΙ: καμία «ανακοίνωση, όχι ακόμη ΦΕΚ»', !/όχι ακόμη ΦΕΚ|Δεν έχει ανακοινωθεί/.test(col3));
ok('Ι και ΙΙ: κανένα κελί με «άτοκο» ή «επιδότηση»', !/άτοκ|επιδότ/i.test(COMPARISON.flatMap(r => [r.cells[0].text, r.cells[1].text]).join(' ')));

// ── (γ) Η σελίδα και το FAQPage ──
const FAQ = faq();
ok('4 έως 8 ερωτήσεις', FAQ.length >= 4 && FAQ.length <= 8);
ok('λέει τι γίνεται όταν τελειώσουν τα χρήματα', FAQ.some(f => f.a.includes('με τη σειρά')));
ok('η ερώτηση για το ΙΙΙ απαντά με την πρόταση της σταθεράς', FAQ[0].a.startsWith(spitiMou3Line()));
ok('καμία απάντηση δεν λέει «Αναμένεται ΚΥΑ» ή «όχι ακόμη ΦΕΚ»', FAQ.every(f => !/Αναμένεται ΚΥΑ|όχι ακόμη ΦΕΚ/.test(f.a)));
ok('χωρίς κόμμα πριν από «και»', FAQ.every(f => !/,\s+και\s/.test(f.a)));

// Το αδιάσπαστο κενό ανάμεσα σε αριθμό και μονάδα («10\u00a0τ.μ.») το βάζει η
// απόδοση (bindRefs, guard-text-glue)· εδώ ελέγχεται ότι υπάρχει το ΚΕΙΜΕΝΟ.
const html = unescape(plain(renderToStaticMarkup(Page()))).replace(/\u00a0/g, ' ');
ok('η σελίδα δεν έχει πια το πλαίσιο «ανακοίνωση, όχι ακόμη ΦΕΚ»', !html.includes('όχι ακόμη ΦΕΚ') && !html.includes('Αναμένεται ΚΥΑ'));
for (const l of spitiMou3TermLines()) ok(`ο κατάλογος όρων γράφει: ${l.label}`, html.includes(l.text) && html.includes(l.ref));
ok('γραμμή «Πηγή» με το ΦΕΚ του Εθνικού Τυπογραφείου', html.includes('Πηγή: ') && html.includes(`href="${SPITI_MOU_3_KYA.url}"`) && html.includes(SPITI_MOU_3_KYA.label));
ok('η σελίδα λέει από πότε ισχύει η ΚΥΑ', html.includes(`ισχύει από τις ${grDate(SPITI_MOU_3_KYA.publishedOn)}`));
ok('το όριο δόσης δεν αφορά τα κρατικά προγράμματα', html.includes('εξαιρούνται από αυτό το όριο') && !html.includes('με ή χωρίς'));
ok('σύνδεσμος στον υπολογιστή στεγαστικού', html.includes('href="/ypologismos-stegastikou-daneiou"'));
// Ο ΟΔΗΓΟΣ ΣΤΕΛΝΕΙ ΣΤΟΝ ΕΛΕΓΧΟ (23/12/2026). Η ανάρτηση ρωτούσε «Δικαιούμαι;» και
// ο οδηγός δεν είχε κανέναν σύνδεσμο στον έλεγχο κριτηρίων: η μόνη δράση ήταν η δόση.
{
  const quickEnd = html.indexOf('</section>', html.indexOf('Σύντομη απάντηση'));
  const firstCheck = html.indexOf('href="/spiti-mou-3"');
  ok('σύνδεσμος στον έλεγχο αμέσως μετά τη σύντομη απάντηση', firstCheck > 0 && firstCheck < html.indexOf('<h2', quickEnd));
  ok('η δράση του οδηγού είναι ο έλεγχος', (html.match(/href="\/spiti-mou-3"/g) ?? []).length >= 2);
}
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
  // Η εκδήλωση ενδιαφέροντος δεν είναι αίτηση: η απάντηση δεν υπόσχεται όφελος.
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
  // Με την ΚΥΑ οι όροι δεν εκκρεμούν· εκκρεμούν η έναρξη, οι τράπεζες, τα επιτόκιά τους.
  const pend = pendingLines().join(' ');
  ok('εκκρεμότητα: η έναρξη των αιτήσεων', /έναρξης των αιτήσεων/.test(pend));
  ok('εκκρεμότητα: η πρόσκληση της ΕΑΤ προς τις τράπεζες', /πρόσκληση/.test(pend));
  ok('εκκρεμότητα: το επιτόκιο της τράπεζας λέγεται όρος της τράπεζας', /όρος της τράπεζας, όχι της ΚΥΑ/.test(pend));
  ok('εκκρεμότητα: η εφαρμογή της βεβαίωσης, με την ΚΥΑ της', pend.includes(SPITI_MOU_3_CERTIFICATE.label) && html.includes(`href="${SPITI_MOU_3_CERTIFICATE.url}"`));
  ok('καμία εκκρεμότητα «η ΚΥΑ στο ΦΕΚ»', !/Η ΚΥΑ με τους όρους/.test(pend));
  ok('η σελίδα έχει την ενότητα «Τι εκκρεμεί»', html.includes('id="ti-ekkremei"'));
  for (const l of pendingLines()) ok(`η σελίδα γράφει: ${l.slice(0, 40)}…`, html.includes(l));

  const steps = nowSteps();
  ok('τα βήματα ξεκινούν από τον έλεγχο με τους όρους της ΚΥΑ', /ΚΥΑ/.test(steps[0].title));
  ok('ένα βήμα με την εκδήλωση ενδιαφέροντος', steps.some(s => s.body.includes(spitiMou3InterestLine())));
  ok('ένα βήμα για τα έγγραφα', steps.some(s => /έγγραφ/i.test(s.title)));
  ok('ένα βήμα με το όριο δόσης', steps.some(s => s.body.includes(dstiLine())));
  ok('κανένα βήμα δεν υπόσχεται όφελος', steps.every(s => !/άτοκ|επιδότ/i.test(s.title + s.body)));
  // Το HTML διαβάζεται με απλά κενά· το ίδιο και το κείμενο του βήματος (δεμένη τελευταία λέξη, 23/12/2026).
  const sp = (t: string) => t.replace(/\u00a0/g, ' ');
  for (const s of steps) ok(`η σελίδα γράφει το βήμα: ${s.title}`, html.includes(sp(s.title)) && html.includes(sp(s.body)));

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
  ok('...με το όριο του άγαμου από τη σταθερά και το άρθρο', !!single && single.a.includes(feWhole(K.incomeSingle.value)) && single.a.includes(K.incomeSingle.ref));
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

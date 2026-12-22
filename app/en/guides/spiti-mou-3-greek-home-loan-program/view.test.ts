// npx tsx app/en/guides/spiti-mou-3-greek-home-loan-program/view.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΑΓΓΛΙΚΟΣ ΟΔΗΓΟΣ ΤΟΥ «ΣΠΙΤΙ ΜΟΥ ΙΙΙ» ΑΚΟΛΟΥΘΕΙ ΤΟΝ ΕΛΛΗΝΙΚΟ (17/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ίδιες τράπεζες, ίδιες εκκρεμότητες, ίδιος απολογισμός του ΙΙ, από τις ίδιες
// σταθερές. Από 22/12/2026 η στήλη του ΙΙΙ είναι η ΚΥΑ 214590 ΕΞ 2026, με το
// άρθρο κάτω από κάθε τιμή, όπως στον ελληνικό.
// ═══════════════════════════════════════════════════════════════════════════
import { renderToStaticMarkup } from 'react-dom/server';
import { fmtFor } from '@/lib/core/format';
import { SPITI_MOU_2_OUTCOME, SPITI_MOU_3_INTEREST } from '@/lib/loans/recommend';
import { SPITI_MOU_3_KYA, SPITI_MOU_3_TERMS as K } from '@/lib/loans/spitiMou3';
import Page from './view';

let pass = 0; const fail: string[] = [];
const ok = (what: string, cond: boolean) => { if (cond) pass++; else fail.push(what); };
const html = renderToStaticMarkup(Page()).replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\u00a0/g, ' ');
const f = fmtFor('en');

const row = /<th scope="row">Applications<\/th>([\s\S]*?)<\/tr>/.exec(html)?.[1] ?? '';
const cells = row.split('<td').slice(1);
ok('III, applications: the decision’s deadline with its article', cells.length === 3 && cells[2].includes('31 October 2027') && cells[2].includes('Article 6'));
ok('no “announced, not yet in the Gazette” left', !html.includes('not yet in the Gazette'));
ok('the decision is cited with its Gazette issue and a link', html.includes(`${SPITI_MOU_3_KYA.number}`) && html.includes(`href="${SPITI_MOU_3_KYA.url}"`) && html.includes('Source: '));
for (const n of [K.maxAmount.value, K.maxPropertyValue.value, K.incomeSingle.value, K.incomeMarriedBase.value, K.incomeSingleParentBase.value]) ok(`III limit ${f.feWhole(n)} from the constant`, html.includes(f.feWhole(n)));

for (const b of SPITI_MOU_3_INTEREST.banks) {
  ok(`links to ${b.nameEn}`, html.includes(`href="${b.url}"`));
}
ok('the interest line names the three banks', html.includes('Piraeus Bank, Eurobank and National Bank of Greece already accept an expression of interest'));
ok('not an application or a pre-approval', html.includes('not a loan application or a pre-approval'));
ok('section: what is still missing', html.includes('id="still-missing"'));
ok('the bank rate is pending, as a bank term', html.includes('That is a bank term, not a term of the decision'));
ok('II outcome: contracts signed', html.includes(f.fn(SPITI_MOU_2_OUTCOME.contracts)) && html.includes(SPITI_MOU_2_OUTCOME.source.url));
ok('FAQ: who is eligible', html.includes('Who is eligible'));
ok('FAQ: single applicants', /single/i.test(html) && html.includes('Can a single person'));
ok('also spelled Spiti mou 3', html.includes('Spiti mou 3'));
ok('no comma before “and” in the deadline line', !/, and the/.test(cells[2] ?? ''));

if (fail.length) { console.error(`\n✗ en spiti-mou-3: ${fail.length} αποτυχίες\n`); for (const x of fail) console.error('  ' + x); process.exit(1); }
console.log(`✓ en spiti-mou-3: ${pass} έλεγχοι πέρασαν`);

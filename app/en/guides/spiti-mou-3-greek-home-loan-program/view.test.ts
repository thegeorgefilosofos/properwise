// npx tsx app/en/guides/spiti-mou-3-greek-home-loan-program/view.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΑΓΓΛΙΚΟΣ ΟΔΗΓΟΣ ΤΟΥ «ΣΠΙΤΙ ΜΟΥ ΙΙΙ» ΑΚΟΛΟΥΘΕΙ ΤΟΝ ΕΛΛΗΝΙΚΟ (17/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ίδιες τράπεζες, ίδιες εκκρεμότητες, ίδιος απολογισμός του ΙΙ, από τις ίδιες
// σταθερές. Και η έναρξη του ΙΙΙ με σήμα «ανακοίνωση»: έως τις 16/12/2026 το
// αγγλικό κελί ήταν «official» ενώ το ελληνικό «reported».
// ═══════════════════════════════════════════════════════════════════════════
import { renderToStaticMarkup } from 'react-dom/server';
import { fmtFor } from '@/lib/core/format';
import { SPITI_MOU_2_OUTCOME, SPITI_MOU_3_INTEREST } from '@/lib/loans/recommend';
import Page from './view';

let pass = 0; const fail: string[] = [];
const ok = (what: string, cond: boolean) => { if (cond) pass++; else fail.push(what); };
const html = renderToStaticMarkup(Page()).replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\u00a0/g, ' ');
const f = fmtFor('en');

const row = /<th scope="row">Applications<\/th>([\s\S]*?)<\/tr>/.exec(html)?.[1] ?? '';
const cells = row.split('<td').slice(1);
ok('III, applications: marked as announced', cells.length === 3 && cells[2].includes('announced, not yet in the Gazette'));

for (const b of SPITI_MOU_3_INTEREST.banks) {
  ok(`links to ${b.nameEn}`, html.includes(`href="${b.url}"`));
}
ok('the interest line names the three banks', html.includes('Piraeus Bank, Eurobank and National Bank of Greece already accept an expression of interest'));
ok('not an application or a pre-approval', html.includes('not a loan application or a pre-approval'));
ok('section: what is still missing', html.includes('id="still-missing"'));
ok('the decision in the Gazette is pending', /Joint Ministerial Decision[^<]*Government Gazette/.test(html));
ok('II outcome: contracts signed', html.includes(f.fn(SPITI_MOU_2_OUTCOME.contracts)) && html.includes(SPITI_MOU_2_OUTCOME.source.url));
ok('FAQ: who will be eligible', html.includes('Who will be eligible'));
ok('FAQ: single applicants', /single/i.test(html) && html.includes('Can a single person'));
ok('also spelled Spiti mou 3', html.includes('Spiti mou 3'));
ok('no benefit words on the III column', !/interest-free|subsid/i.test(cells[2] ?? ''));

if (fail.length) { console.error(`\n✗ en spiti-mou-3: ${fail.length} αποτυχίες\n`); for (const x of fail) console.error('  ' + x); process.exit(1); }
console.log(`✓ en spiti-mou-3: ${pass} έλεγχοι πέρασαν`);

// npx tsx lib/i18n/en/rules.test.ts
// Κάθε κανόνας του μητρώου ισχύος έχει αγγλικό όνομα και κανένα όνομα δεν περισσεύει.
import { REGULATED } from '@/lib/legal/validity';
import { RULE_LABEL_EN, ruleSourceEn } from './rules';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

const ids = new Set(REGULATED.map(r => r.id));
for (const r of REGULATED) {
  ok(`«${r.id}» έχει αγγλικό όνομα`, !!RULE_LABEL_EN[r.id]);
  ok(`«${r.id}»: η πηγή λέγεται στα αγγλικά`, !/\p{Script=Greek}/u.test(ruleSourceEn(r.source)));
}
for (const id of Object.keys(RULE_LABEL_EN)) ok(`«${id}» υπάρχει στο μητρώο`, ids.has(id));

if (fail) { console.error(`✗ i18n/en/rules: ${fail} απέτυχαν από ${pass + fail}`); process.exit(1); }
console.log(`✓ i18n/en/rules: ${pass} έλεγχοι πέρασαν`);

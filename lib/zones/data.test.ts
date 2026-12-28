// Τα δεδομένα των τιμών ζώνης, όπως μπαίνουν στη βάση: πλήθος, δεσίματα και τιμές που
// διαβάζονται με το μάτι στο ΦΕΚ Β΄ 2375/2021 και στις διορθώσεις του 771/2022.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync('supabase/migrations/20261228180100_ta_dedomena_ton_zonon.sql', 'utf8');
const [areasSql, pricesSql] = [sql.slice(0, sql.indexOf('insert into public.zone_prices')), sql.slice(sql.indexOf('insert into public.zone_prices'))];
const areas = [...areasSql.matchAll(/^ {2}\((\d+), '((?:[^']|'')*)', '((?:[^']|'')*)'/gm)].map(m => ({ id: +m[1], name: m[2], municipality: m[3] }));
const zones = [...pricesSql.matchAll(/^ {2}\((\d+), (\d+), '([^']+)', (true|false), (\d+), (\d+), /gm)].map(m => ({ code: +m[1], area: +m[2], letter: m[3], eur: +m[6] }));

assert.equal(areas.length, 9_697, 'οικισμοί');
assert.equal(zones.length, 13_816, '13.808 του Παραρτήματος Α, μείον 5 που καταργήθηκαν, συν 13 του Ελληνικού');
assert.equal(new Set(zones.map(z => z.code)).size, zones.length, 'κάθε κωδικός μία φορά');
const ids = new Set(areas.map(a => a.id));
assert.ok(zones.every(z => ids.has(z.area)), 'κάθε ζώνη ανήκει σε οικισμό του καταλόγου');
assert.ok(zones.every(z => z.eur >= 250 && z.eur <= 10_800 && z.eur % 50 === 0), 'τιμές μέσα στα όρια του πίνακα');

const by = new Map(zones.map(z => [z.code, z]));
for (const [code, letter, eur, why] of [
  [4944, 'Α', 8_550, 'Αθήνα, 1ο διαμέρισμα'], [5108, 'Α', 10_200, 'Αθήνα, 2ο διαμέρισμα'], [5169, 'Α', 1_850, 'Αθήνα, 6ο διαμέρισμα'],
  [82, 'Α', 950, 'Δράμα'], [309, 'Α', 300, 'διόρθωση του 2022, ήταν 350'], [37_983, 'Α', 600, 'διόρθωση του 2022, ήταν 750'], [39_861, 'Α', 6_850, 'Ελληνικό'],
] as const) {
  const z = by.get(code);
  assert.ok(z && z.letter === letter && z.eur === eur, `${why}: ζώνη ${code}`);
}
for (const gone of [14_007, 13_554, 16_189, 16_280, 15_516]) assert.ok(!by.has(gone), `η ζώνη ${gone} καταργήθηκε το 2022`);
console.log(`✓ τιμές ζώνης: ${areas.length} οικισμοί, ${zones.length} ζώνες`);

// npx tsx app/en/tax-deadlines/months.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΜΗΝΕΣ ΤΩΝ ΠΡΟΘΕΣΜΙΩΝ ΣΤΑ ΑΓΓΛΙΚΑ: ΙΔΙΟ ΠΑΡΑΘΥΡΟ, ΙΔΙΕΣ ΠΡΟΘΕΣΜΙΕΣ
// ─────────────────────────────────────────────────────────────────────────
//   1. Ανοίγουν ακριβώς οι μήνες που ανοίγουν στα ελληνικά, αλλιώς 404.
//   2. Στο ευρετήριο και με hreflang μόνο όσοι είναι στον χάρτη.
//   3. Η αντιστοιχία του lib/i18n/paths.ts είναι η διαδρομή των δύο σελίδων.
//   4. Κάθε προθεσμία του μήνα υπάρχει με την ημερομηνία και την πηγή της, σε αγγλικά.
//   5. Οι σύνδεσμοι μηνών μένουν μέσα στο παράθυρο.
//   6. Ο χάρτης έχει τους ίδιους μήνες στις δύο γλώσσες.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SITE } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { enPathFor, elPathFor } from '@/lib/i18n/paths';
import { deadlineTitleEn } from '@/lib/i18n/en/deadlines';
import { deadlinesOfMonth, hasMonthPage, monthKeyOf, monthPath, monthPathEn, shiftMonth, upcomingMonths, DEADLINES_EN_PATH, PROTHESMIES_PATH } from '@/lib/seo/prothesmies';
import sitemap from '../../sitemap';
import { monthKeysEn, monthViewEn } from './months';
import * as hub from './view';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, extra = '') => { if (c) pass++; else { fail++; console.log(`  ✗ ${n}${extra ? ' — ' + extra : ''}`); } };
const escape = (s: string) => s.replace(/&/g, '&amp;');
const monthsIn = (html: string) => [...html.matchAll(/href="\/en\/tax-deadlines\/([^"]+)"/g)].map(x => x[1]);

const today = athensToday();
const current = monthKeyOf(today);
const listed = upcomingMonths(today);
const f = fmtFor('en');

ok('ο κόμβος: το ζεύγος του είναι η ρίζα των μηνών', enPathFor(PROTHESMIES_PATH) === DEADLINES_EN_PATH);
ok('προαποδίδονται ακριβώς οι μήνες του χάρτη', JSON.stringify(monthKeysEn()) === JSON.stringify(listed.map(monthPathEn)));
for (const bad of ['abc', '2026-13', '2099-12', '2000-01', '', '2026-12/x']) ok(`${bad || '(κενό)'}: 404`, monthViewEn(`${DEADLINES_EN_PATH}/${bad}`) === undefined);
ok('άλλη διαδρομή του /en: δεν είναι μήνας', monthViewEn('/en/pricing') === undefined && monthViewEn(DEADLINES_EN_PATH) === undefined);

let opened = 0;
for (let i = -14; i <= 13; i++) {
  const m = shiftMonth(current, i);
  const view = monthViewEn(monthPathEn(m));
  ok(`${m}: ανοίγει όσο ανοίγει και στα ελληνικά`, !!view === hasMonthPage(m, today));
  ok(`${m}: η αντιστοιχία των γλωσσών`, enPathFor(monthPath(m)) === monthPathEn(m) && elPathFor(monthPathEn(m)) === monthPath(m));
  if (!view) continue;
  opened++;
  const meta = view.generateMetadata();
  const desc = String(meta.description), indexed = listed.includes(m);
  const title = String((meta.title as { absolute: string }).absolute);
  ok(`${m}: περιγραφή 70 έως 160 χαρακτήρες (${desc.length})`, desc.length >= 70 && desc.length <= 160, desc);
  ok(`${m}: τίτλος έως 65 (${title.length})`, title.length <= 65, title);
  ok(`${m}: στο ευρετήριο ακριβώς όταν είναι στον χάρτη`, ((meta.robots as { index?: boolean } | undefined)?.index !== false) === indexed);
  const langs = meta.alternates?.languages as Record<string, string> | undefined;
  ok(`${m}: hreflang προς τον ελληνικό μήνα, μόνο στο ευρετήριο`, indexed
    ? langs?.el === SITE + monthPath(m) && langs?.en === SITE + monthPathEn(m) && meta.alternates?.canonical === SITE + monthPathEn(m)
    : !langs && !meta.alternates?.canonical);
  const html = renderToStaticMarkup(createElement(view.default));
  ok(`${m}: ένα h1`, (html.match(/<h1/g) ?? []).length === 1);
  for (const d of deadlinesOfMonth(m)) {
    const t = deadlineTitleEn(d);
    ok(`${m}: ${d.obligation.id} με τίτλο, ημερομηνία και πηγή`, !!t && html.includes(escape(t)) && html.includes(f.date(d.obligation.date)) && html.includes(`href="${escape(d.obligation.official_url)}"`), t);
  }
  const main = /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? '';
  ok(`${m}: κανένα ελληνικό γράμμα στο περιεχόμενο`, !/\p{Script=Greek}/u.test(main.replace(/href="[^"]*"/g, '')));
  const out = monthsIn(html).filter(x => !hasMonthPage(x, today));
  ok(`${m}: κάθε σύνδεσμος σε μήνα ανοίγει`, out.length === 0, out.join(', '));
  const nav = /<nav aria-label="Other months"[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? '';
  const sides = [shiftMonth(m, -1), shiftMonth(m, 1)].filter(x => hasMonthPage(x, today));
  ok(`${m}: η πλοήγηση δείχνει τους γειτονικούς μήνες που ανοίγουν`, JSON.stringify(monthsIn(nav)) === JSON.stringify(sides), monthsIn(nav).join(', '));
}
ok('είκοσι τέσσερις μήνες ανοίγουν, όπως στα ελληνικά', opened === 24, String(opened));

const hubHtml = renderToStaticMarkup(createElement(hub.default));
ok('ο κόμβος δείχνει όλους τους επόμενους μήνες', listed.every(m => monthsIn(hubHtml).includes(m)));

const urls = new Set(sitemap().map(r => r.url));
ok('ο χάρτης έχει τους ίδιους μήνες στις δύο γλώσσες', listed.every(m => urls.has(SITE + monthPath(m)) && urls.has(SITE + monthPathEn(m)))
  && [...urls].filter(u => u.startsWith(`${SITE}${DEADLINES_EN_PATH}/`)).length === listed.length);

console.log(fail ? `✗ en/tax-deadlines/months: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ en/tax-deadlines/months: ${pass} έλεγχοι πέρασαν`);
if (fail) process.exit(1);

// npx tsx app/en/topics/topics.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΚΟΜΒΟΙ ΘΕΜΑΤΟΣ ΣΤΑ ΑΓΓΛΙΚΑ: ΙΔΙΑ ΜΕΛΗ, ΙΔΙΕΣ ΕΡΩΤΗΣΕΙΣ, ΙΔΙΟ ΣΧΗΜΑ
// ─────────────────────────────────────────────────────────────────────────
//   1. Κάθε ελληνικός κόμβος έχει αγγλική σελίδα με τίτλο και περιγραφή στα όρια.
//   2. Η σελίδα δείχνει κάθε μέλος, κανόνα και ερώτηση· τόσες ερωτήσεις, σύνοψη
//      και κανόνες όσα η ελληνική, ώστε ερώτηση που προστίθεται μόνο στη μία να κόβει.
//   3. Αγγλικό κείμενο: χωρίς ελληνικά γράμματα, μακριά παύλα ή «free».
// ═══════════════════════════════════════════════════════════════════════════
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { enPathFor } from '@/lib/i18n/paths';
import { topicEn } from '@/lib/i18n/en/topics';
import { ruleRows } from '../../thema/rules';
import { HUBS, METHOD_PATH } from '../../thema/hubs';
import { hubCopy } from '../../thema/HubPage';
import { TopicPageEn, topicCopy, topicJsonLd } from './TopicPageEn';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const text = (html: string) => html.slice(html.indexOf('<main'), html.indexOf('</main>')).split(/<[^>]+>/).join(' ')
  .replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');

for (const h of HUBS) {
  const t = topicEn(h.slug), el = hubCopy(h), en = topicCopy(h.slug);
  ok(`${t.href}: τίτλος έως 60 (${t.title.length})`, t.title.length <= 60);
  ok(`${t.href}: περιγραφή 70–160 (${t.desc.length})`, t.desc.length >= 70 && t.desc.length <= 160);
  ok(`${t.href}: ${el.faq.length} ερωτήσεις όπως στα ελληνικά (${en.faq.length})`, en.faq.length === el.faq.length);
  el.faq.forEach((q, i) => ok(`${t.href}: η ερώτηση ${i + 1} δείχνει στην ίδια σελίδα`,
    (q.link && enPathFor(q.link.href)) === (en.faq[i]?.link && en.faq[i].link!.href.split('#')[0])));
  ok(`${t.href}: ίδια σύνοψη`, en.facts.length === el.facts.length && en.scale?.length === el.scale?.length && en.limits === el.limits);
  ok(`${t.href}: ίδια προαιρετικά μέρη`, en.deadlines === el.deadlines && !!en.extra === !!el.extra && !!en.factsNote === !!el.factsNote);

  const html = renderToStaticMarkup(createElement(TopicPageEn, { slug: h.slug }));
  const body = text(html);
  for (const m of [...h.guides, ...h.tools, METHOD_PATH, '/odigos']) ok(`${t.href}: σύνδεσμος προς ${enPathFor(m)}`, html.includes(`href="${enPathFor(m)}"`));
  for (const o of HUBS.filter(x => x !== h)) ok(`${t.href}: σύνδεσμος στο θέμα ${o.slug}`, html.includes(`href="${topicEn(o.slug).href}"`));
  for (const r of ruleRows(h.rules)) ok(`${t.href}: ο κανόνας ${r.id} με την πηγή του`, html.includes(`href="${r.href.replace(/&/g, '&amp;')}"`));
  ok(`${t.href}: ένα H1, ο τίτλος`, (html.match(/<h1\b/g) ?? []).length === 1 && body.includes(t.title));
  const graph = topicJsonLd(h)['@graph'] as { '@type'?: string; mainEntity?: unknown }[];
  const faq = graph.find(n => n['@type'] === 'FAQPage')!.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
  ok(`${t.href}: το FAQPage έχει τις ορατές ερωτήσεις`, faq.length === en.faq.length && faq.every((q, i) => q.name === en.faq[i].q && q.acceptedAnswer.text === en.faq[i].a && body.includes(q.name)));
  ok(`${t.href}: χωρίς ελληνικά (${/\p{Script=Greek}[^<]{0,20}/u.exec(body)?.[0] ?? ''})`, !/\p{Script=Greek}/u.test(body));
  ok(`${t.href}: χωρίς μακριά παύλα και «free»`, !/\u2014|\bfree\b/i.test(body.replace(/tax-free/g, '')));
  if (process.argv.includes('--print')) console.log(`\n${body.replace(/\s+/g, ' ')}\n`);
}

if (fail) { console.error(`✗ topics (en): ${fail} απέτυχαν από ${pass + fail}`); process.exit(1); }
console.log(`✓ topics (en): ${pass} έλεγχοι πέρασαν`);

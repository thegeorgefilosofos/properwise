// npx tsx app/jsonLdNodes.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΔΟΜΗΜΕΝΟ ΣΧΗΜΑ ΚΑΘΕ ΥΠΟΛΟΓΙΣΤΗ ΚΑΙ ΚΑΘΕ ΟΔΗΓΟΥ, ΟΠΩΣ ΤΟ ΑΠΟΔΙΔΕΙ Η ΣΕΛΙΔΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΕΛΕΙΠΕ (έλεγχος SEO 22/12/2026). Το `WebApplication` των υπολογιστών δεν
// είχε `@id`, `isPartOf` ούτε `dateModified`: η μηχανή δεν μπορούσε να το δέσει
// με τον ιστότοπο ούτε να ξέρει πότε άλλαξε, ενώ η σελίδα τυπώνει «Τελευταία
// ενημέρωση». Το ίδιο το `isPartOf` στο `Article` των οδηγών.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΣΕ ΚΑΘΕ ΣΕΛΙΔΑ ΤΟΥ ΚΑΤΑΛΟΓΟΥ (ελληνικά και αγγλικά):
//   1. Κάθε `application/ld+json` είναι έγκυρο JSON και κάθε κόμβος του `@graph`
//      έχει `@type` ή είναι αναφορά `@id`· καμία τιμή `undefined`/`null`.
//   2. Υπολογιστής: ένα `WebApplication` με `@id` «<url>#app», `url` ίδιο με τη
//      διεύθυνση, `isPartOf` τον ιστότοπο (WEBSITE_ID) και `dateModified` την
//      ημερομηνία της σελίδας από το PAGE_UPDATED (της ελληνικής, για τα αγγλικά).
//   3. Οδηγός (και η μεθοδολογία): ένα `Article` με `isPartOf` τον ιστότοπο και
//      `dateModified` το `updated` του καταλόγου.
//   4. Και το `Article` με δικό του `@id` «<url>#article» και `url` (έλεγχος
//      SEO, AEO και AIO 23/12/2026). Χωρίς αυτά το άρθρο ήταν ο μόνος κόμβος
//      χωρίς ταυτότητα: η μηχανή δεν μπορούσε να το αναφέρει από άλλη σελίδα ή
//      να το ταυτίσει με τη διεύθυνση που παραθέτει.
//   5. Κόμβος εργαλείων, οδηγών, προθεσμιών και πακέτα (έλεγχος SEO 30/12/2026): ένας
//      κόμβος σελίδας με `@id`, γλώσσα, ιστότοπο και εκδότη (`pageNode`). Τριάντα δύο
//      σελίδες τα έγραφαν μισά. Και `ListItem.url` μόνο σελίδα του ιστότοπου: οι
//      προθεσμίες έδειχναν εκεί σε aade.gr.
//   6. Κάθε εικόνα του `Article` με διαστάσεις.
// Οι ημερομηνίες συγκρίνονται με την πηγή τους, όχι με αριθμό γραμμένο εδώ.
// ═══════════════════════════════════════════════════════════════════════════
import { renderToReadableStream } from 'react-dom/server';
import type { ReactElement } from 'react';
import { siteUrl } from '@/lib/core/site';
import { WEBSITE_ID } from '@/lib/seo/organization';
import { PUBLIC_TOOLS } from '@/lib/core/publicTools';
import { enTools } from '@/lib/i18n/en/tools';
import { enGuides } from '@/lib/i18n/en/guides';
import { elPathFor, enPathFor } from '@/lib/i18n/paths';
import { athensToday } from '@/lib/core/time';
import { monthPathEn, upcomingMonths } from '@/lib/seo/prothesmies';
import { LISTED_GUIDES } from './odigos/guides';
import { GUIDE_INTERNAL } from './odigos/GuideDoc';
import { PAGE_UPDATED } from './pageUpdated';
import * as enDispatcher from './en/[[...slug]]/page';
import * as enGuideDispatcher from './en/guides/[[...slug]]/page';
import * as methodPage from './methodologia/view';
import { METHOD_UPDATED } from './thema/hubDates';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, extra = '') => {
  if (cond) pass++;
  else { fail++; console.log(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); }
};

type Node = Record<string, unknown>;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function graphOf(html: string, at: string): Node[] {
  const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  ok(`${at}: έχει δομημένο σχήμα`, blocks.length > 0);
  const nodes: Node[] = [];
  for (const b of blocks) {
    // Το jsonLdScript διαφεύγει το «<» ως \u003c, που το JSON.parse δέχεται αυτούσιο.
    let data: Node | null = null;
    try { data = JSON.parse(b); } catch (e) { ok(`${at}: έγκυρο JSON`, false, String(e)); continue; }
    ok(`${at}: έγκυρο JSON`, true);
    ok(`${at}: χωρίς null στο σχήμα`, !/:null\b/.test(b));
    const g = (data!['@graph'] as Node[] | undefined) ?? [data!];
    for (const n of g) ok(`${at}: κόμβος με @type ή @id`, typeof n['@type'] === 'string' || typeof n['@id'] === 'string', JSON.stringify(n).slice(0, 80));
    nodes.push(...g);
  }
  return nodes;
}

/** Ροή και όχι renderToStaticMarkup: κάποιες αγγλικές σελίδες έχουν ασύγχρονο συστατικό. */
async function html(el: ReactElement | Promise<ReactElement>): Promise<string> {
  const stream = await renderToReadableStream(await el);
  await stream.allReady;
  return new Response(stream).text();
}
const idOf = (v: unknown) => (v as { '@id'?: string } | undefined)?.['@id'];

function checkApp(nodes: Node[], at: string, url: string, updated: string | undefined) {
  const apps = nodes.filter(n => n['@type'] === 'WebApplication');
  ok(`${at}: ένα WebApplication (${apps.length})`, apps.length === 1);
  const a = apps[0] ?? {};
  ok(`${at}: url ίδιο με τη διεύθυνση`, a.url === url, String(a.url));
  ok(`${at}: @id «<url>#app»`, a['@id'] === `${url}#app`, String(a['@id']));
  ok(`${at}: isPartOf τον ιστότοπο`, idOf(a.isPartOf) === WEBSITE_ID, JSON.stringify(a.isPartOf));
  ok(`${at}: η πηγή της ημερομηνίας υπάρχει`, typeof updated === 'string' && ISO_DAY.test(updated), String(updated));
  ok(`${at}: dateModified από το PAGE_UPDATED`, a.dateModified === updated, `${a.dateModified} ≠ ${updated}`);
}

function checkArticle(nodes: Node[], at: string, url: string, updated: string) {
  const arts = nodes.filter(n => n['@type'] === 'Article');
  ok(`${at}: ένα Article (${arts.length})`, arts.length === 1);
  const a = arts[0] ?? {};
  ok(`${at}: Article με @id «<url>#article»`, a['@id'] === `${url}#article`, String(a['@id']));
  ok(`${at}: Article με url ίδιο με τη διεύθυνση`, a.url === url, String(a.url));
  ok(`${at}: isPartOf τον ιστότοπο`, idOf(a.isPartOf) === WEBSITE_ID, JSON.stringify(a.isPartOf));
  const img = a.image as { '@type'?: string; url?: string; width?: number; height?: number } | undefined;
  ok(`${at}: εικόνα με διαστάσεις`, img?.['@type'] === 'ImageObject' && !!img.url && !!img.width && !!img.height, JSON.stringify(img));
  ok(`${at}: datePublished όχι μετά το dateModified`, String(a.datePublished) <= String(a.dateModified), `${a.datePublished} > ${a.dateModified}`);
  ok(`${at}: dateModified του καταλόγου`, a.dateModified === updated, `${a.dateModified} ≠ ${updated}`);
}

/** Κόμβος σελίδας (εργαλεία, οδηγοί, προθεσμίες, πακέτα): ταυτότητα, γλώσσα, ιστότοπος, εκδότης. */
function checkHub(nodes: Node[], at: string, locale: 'el' | 'en') {
  const url = siteUrl(at);
  const pages = nodes.filter(n => n['@type'] === 'CollectionPage' || n['@type'] === 'WebPage');
  ok(`${at}: ένας κόμβος σελίδας (${pages.length})`, pages.length === 1);
  const p = pages[0] ?? {};
  ok(`${at}: @id «<url>#webpage» και url`, p['@id'] === `${url}#webpage` && p.url === url, `${p['@id']} · ${p.url}`);
  ok(`${at}: γλώσσα ${locale}`, p.inLanguage === locale, String(p.inLanguage));
  ok(`${at}: isPartOf τον ιστότοπο`, idOf(p.isPartOf) === WEBSITE_ID, JSON.stringify(p.isPartOf));
  ok(`${at}: ο εκδότης υπάρχει στο ίδιο @graph`, nodes.some(n => n['@type'] === 'Organization' && n['@id'] === idOf(p.publisher)), JSON.stringify(p.publisher));
  const items = ((p.mainEntity as { itemListElement?: { url?: string }[] } | undefined)?.itemListElement) ?? [];
  const foreign = items.filter(i => i.url && !i.url.startsWith(siteUrl('/')));
  ok(`${at}: ListItem.url μόνο σελίδα του ιστότοπου`, foreign.length === 0, foreign[0]?.url);
}

const dated = PAGE_UPDATED as Record<string, string>;
const enPage = (path: string) => (path.startsWith('/en/guides')
  ? enGuideDispatcher.default({ params: Promise.resolve({ slug: path.split('/').slice(3) }) })
  : enDispatcher.default({ params: Promise.resolve({ slug: path.split('/').slice(2) }) }));

async function main() {
  // ── Οι ελληνικοί υπολογιστές ──────────────────────────────────────────────
  for (const t of PUBLIC_TOOLS) {
    const mod = await import(`.${t.href}/page`) as { default: () => ReactElement | Promise<ReactElement> };
    checkApp(graphOf(await html(mod.default()), t.href), t.href, siteUrl(t.href), dated[t.href]);
  }
  // ── Οι αγγλικοί υπολογιστές, από τον διανομέα ─────────────────────────────
  for (const t of enTools()) {
    checkApp(graphOf(await html(enPage(t.href)), t.href), t.href, siteUrl(t.href), dated[elPathFor(t.href) ?? '']);
  }
  // ── Οι ελληνικοί οδηγοί ─────────────────────────────────────────────────
  // Από τον διανομέα, όπως τους σερβίρει το next.config.ts (/odigos/:slug →
  // `GUIDE_INTERNAL`): κανένας οδηγός δεν έχει πια δικό του page.tsx.
  for (const g of LISTED_GUIDES) {
    const page = enPage(`${GUIDE_INTERNAL}/${g.href.slice('/odigos/'.length)}`);
    checkArticle(graphOf(await html(page), g.href), g.href, siteUrl(g.href), g.updated);
  }
  // ── Οι αγγλικοί οδηγοί: ημερομηνίες του ελληνικού (lib/i18n/en/guides) ─────
  for (const g of enGuides()) {
    const el = LISTED_GUIDES.find(x => x.href === g.el);
    if (!el) continue;
    checkArticle(graphOf(await html(enPage(g.href)), g.href), g.href, siteUrl(g.href), el.updated);
  }
  // ── Η μεθοδολογία: επίσης Article ─────────────────────────────────────────
  checkArticle(graphOf(await html(methodPage.default()), '/methodologia'), '/methodologia', siteUrl('/methodologia'), METHOD_UPDATED);
  // ── Οι κόμβοι και τα πακέτα, σε δύο γλώσσες ───────────────────────────────
  for (const el of ['/ergaleia', '/odigos', '/prothesmies', '/paketa']) {
    const mod = await import(`.${el}/page`) as { default: () => ReactElement | Promise<ReactElement> };
    checkHub(graphOf(await html(mod.default()), el), el, 'el');
    const en = enPathFor(el)!;
    checkHub(graphOf(await html(enPage(en)), en), en, 'en');
  }
  for (const m of upcomingMonths(athensToday()).slice(0, 2)) checkHub(graphOf(await html(enPage(monthPathEn(m))), monthPathEn(m)), monthPathEn(m), 'en');

  console.log(fail ? `✗ jsonLdNodes: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ jsonLdNodes: ${pass} έλεγχοι πέρασαν`);
  if (fail) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });

// npx tsx app/typos/view.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// «ΓΙΑ ΤΟΝ ΤΥΠΟ» (/typos) ΚΑΙ «PRESS» (/en/press)
// ─────────────────────────────────────────────────────────────────────────
//   1. Η διαδρομή: επανεγγραφή στον διανομέα, δημόσια, ζεύγος γλώσσας.
//   2. Χάρτης και κατάλογος: sitemap.xml, /xartis, /llms.txt, με την ημερομηνία
//      του app/typos/path.ts.
//   3. Η σελίδα: ένα H1, canonical, περιγραφή 70 έως 160, ο ΕΝΑΣ οργανισμός με
//      το @id του και η διαδρομή, χωρίς δεύτερο κόμβο οργανισμού.
//   4. Τα στοιχεία από τον κώδικα: η πρόταση ταυτότητας, τα πλήθη, οι γραφές,
//      η επικοινωνία, τα κανάλια, τα αρχεία του λογότυπου υπάρχουν.
//   5. Ό,τι δεν λέγεται: «πρώτο» χωρίς «απ’ όσο γνωρίζουμε», πλήθος χρηστών,
//      βαθμολογία, «βοηθός», κόμμα πριν από «και».
// ═══════════════════════════════════════════════════════════════════════════
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readFileSync } from 'node:fs';
import type { Metadata } from 'next';
import { SITE, SOCIAL_PROFILES } from '@/lib/core/site';
import { PUBLIC_TOOLS } from '@/lib/core/publicTools';
import { IDENTITY } from '@/lib/legal/identity';
import { BRAND_ABOUT, BRAND_ALT_NAMES } from '@/lib/seo/organization';
import { languageAlternates } from '@/lib/i18n/paths';
import { MCP_CLAIM } from '@/lib/mcp/claim';
import { llmsText } from '@/lib/seo/llms';
import sitemap from '../sitemap';
import { siteCatalog, catalogEntries } from '../siteCatalog';
import { PAGE_UPDATED } from '../pageUpdated';
import { LISTED_GUIDES } from '../odigos/guides';
import { MCP_TOOLS } from '../nea/entries';
import { PRESS_EN_PATH, TYPOS_INTERNAL, TYPOS_PATH, TYPOS_UPDATED } from './path';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

/** Το ορατό κείμενο, χωρίς τα <script> του σχήματος. */
const visible = (html: string) => html.replace(/<(script|style)\b[\s\S]*?<\/\1\b[^>]*>/gi, ' ').split(/<[^>]+>/).join(' ')
  .replace(/&#x27;|&#39;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

type View = { default: ComponentType; metadata: Metadata };

async function main() {
  // ── 1. Η ΔΙΑΔΡΟΜΗ ─────────────────────────────────────────────────────────
  const config = readFileSync('next.config.ts', 'utf8');
  const proxy = readFileSync('proxy.ts', 'utf8');
  const dispatcher = readFileSync('app/en/[[...slug]]/page.tsx', 'utf8');
  ok('next.config.ts: επανεγγραφή στον διανομέα', config.includes(`{ source: "${TYPOS_PATH}", destination: "${TYPOS_INTERNAL}" }`));
  ok('διανομέας: η ελληνική και η αγγλική', dispatcher.includes('[TYPOS_INTERNAL, { view: typos }]') && dispatcher.includes(`['${PRESS_EN_PATH}', { view: press }]`));
  ok('proxy.ts: δημόσια και η εσωτερική γυρίζει στη δημόσια', proxy.includes(`"${TYPOS_PATH}",`) && proxy.includes(`pagePath === "${TYPOS_INTERNAL}"`));
  const langs = languageAlternates(TYPOS_PATH);
  ok('hreflang: ελληνικά, αγγλικά και x-default', langs?.en === SITE + PRESS_EN_PATH && langs?.el === SITE + TYPOS_PATH && langs['x-default'] === SITE + TYPOS_PATH);

  // ── 2. ΧΑΡΤΗΣ ΚΑΙ ΚΑΤΑΛΟΓΟΣ ────────────────────────────────────────────────
  const map = sitemap();
  ok('sitemap.xml: και οι δύο γλώσσες', map.some(r => r.url === SITE + TYPOS_PATH) && map.some(r => r.url === SITE + PRESS_EN_PATH));
  ok('κατάλογος: στο /xartis με την αγγλική της', catalogEntries(siteCatalog()).some(e => e.path === TYPOS_PATH && e.en?.path === PRESS_EN_PATH));
  ok(`η ημερομηνία του χάρτη (${TYPOS_UPDATED})`, PAGE_UPDATED['/typos'] === TYPOS_UPDATED);
  const llms = llmsText();
  ok('/llms.txt: η ελληνική και η αγγλική', llms.includes(`(${SITE}${TYPOS_PATH})`) && llms.includes(`(${SITE}${PRESS_EN_PATH})`));

  for (const [file, path, lang] of [['./view', TYPOS_PATH, 'el'], ['../en/press/view', PRESS_EN_PATH, 'en']] as const) {
    // ── 3. Η ΣΕΛΙΔΑ ─────────────────────────────────────────────────────────
    const mod = await import(file) as View;
    const html = renderToStaticMarkup(createElement(mod.default));
    const t = visible(html);
    const m = mod.metadata;
    const desc = typeof m.description === 'string' ? m.description : '';
    const at = `${path}: `;
    ok(at + 'ένα H1', (html.match(/<h1\b/g) ?? []).length === 1);
    ok(at + 'canonical προς τον εαυτό της', (m.alternates as { canonical?: string } | undefined)?.canonical === SITE + path);
    ok(at + `περιγραφή 70 έως 160 χαρακτήρες (${desc.length})`, desc.length >= 70 && desc.length <= 160);
    ok(at + 'σχήμα: ο οργανισμός με το @id του και η διαδρομή', html.includes(`"@id":"${SITE}/#organization"`) && html.includes('"BreadcrumbList"'));
    ok(at + 'σχήμα: ένας κόμβος οργανισμού', (html.match(/"@type":"Organization"/g) ?? []).length === 1);
    ok(at + 'σχήμα: η σελίδα έχει θέμα και κύρια οντότητα τον οργανισμό', html.includes(`"about":{"@id":"${SITE}/#organization"}`) && html.includes(`"mainEntity":{"@id":"${SITE}/#organization"}`));

    // ── 4. ΤΑ ΣΤΟΙΧΕΙΑ ΑΠΟ ΤΟΝ ΚΩΔΙΚΑ ─────────────────────────────────────────
    const first = BRAND_ABOUT[lang].slice(0, BRAND_ABOUT[lang].indexOf('. ') + 1);
    ok(at + 'η πρόταση ταυτότητας, πρώτη μετά τον τίτλο', t.includes(first) && t.indexOf(first) > t.search(/PROPERWISE (για τον Τύπο|for the press)/));
    ok(at + `τα πλήθη (${PUBLIC_TOOLS.length} υπολογιστές, ${MCP_TOOLS.length} υπολογισμοί MCP)`, t.includes(String(PUBLIC_TOOLS.length)) && t.includes(`${MCP_TOOLS.length}`));
    if (lang === 'el') ok(at + `οι οδηγοί (${LISTED_GUIDES.length})`, t.includes(`${LISTED_GUIDES.length} οδηγοί`));
    ok(at + 'οι γραφές του ονόματος', BRAND_ALT_NAMES.every(n => t.includes(n)));
    ok(at + 'η επικοινωνία από το identity', html.includes(`mailto:${IDENTITY.supportEmail}`));
    ok(at + 'τα κανάλια από το SOCIAL_PROFILES, όλα', SOCIAL_PROFILES.every(u => html.includes(`href="${u}"`)));
    ok(at + 'μεθοδολογία και «Ποιοι είμαστε»', /href="\/(methodologia|en\/methodology)"/.test(html) && /href="\/(en\/)?trust"/.test(html));
    const files = [...html.matchAll(/href="(\/brand\/[^"]+)"/g)].map(x => x[1]);
    ok(at + `τα αρχεία του λογότυπου υπάρχουν (${files.length})`, files.length >= 8 && files.every(f => existsSync('public' + f)));
    ok(at + 'η διεύθυνση του MCP', t.includes(`${SITE}/api/mcp`));

    // ── 5. Ο,ΤΙ ΔΕΝ ΛΕΓΕΤΑΙ ───────────────────────────────────────────────────
    ok(at + 'η θέση του MCP με την επιφύλαξη', t.includes(MCP_CLAIM[lang]));
    ok(at + '«πρώτ…» / «first» μόνο μαζί με την επιφύλαξη',
      t.split(/(?<=[.;])\s/).filter(s => /πρώτ|(?<!\p{L})first(?!\p{L})/iu.test(s)).every(s => /απ’ όσο γνωρίζουμε|as far as we know/.test(s)));
    ok(at + 'κανένα πλήθος χρηστών, βαθμολογία ή μαρτυρία', !/\d[\d.]*\+?\s*(χρήστ|ιδιοκτήτ|users|owners)|★|αστέρι|rating:|aggregateRating|testimonial/i.test(html));
    ok(at + 'χωρίς «βοηθό» / «assistant»', !/βοηθ|assistant/i.test(t));
    if (lang === 'el') ok(at + 'χωρίς κόμμα πριν από «και»', !/,\s*(και|κι)(?!\p{L})/u.test(t));
    ok(at + 'ο ΕΝΦΙΑ πάντα με κεφαλαία', !/Ενφια|ενφια|Enfia\b/.test(t));
  }

  console.log(fail ? `✗ typos: ${fail} απέτυχαν από ${pass + fail}` : `✓ typos: ${pass} έλεγχοι πέρασαν`);
  if (fail) process.exit(1);
}
main();

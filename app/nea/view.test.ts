// npx tsx app/nea/view.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// /nea: ΤΙ ΝΕΟ ΣΤΟ PROPERWISE
// ─────────────────────────────────────────────────────────────────────────
//   1. Η διαδρομή χωρίς νέα συνάρτηση: επανεγγραφή στον διανομέα του /en, η
//      εσωτερική διεύθυνση ανακατευθύνεται, η σελίδα είναι δημόσια.
//   2. Στον χάρτη, στον κατάλογο (άρα στο /llms.txt και στο /xartis) και στο υποσέλιδο.
//   3. Η σελίδα: ένα H1, canonical προς τον εαυτό της, σχήμα με τον οργανισμό και
//      `ItemList` με ακριβώς τα δύο ορατά κεφάλαια.
//   4. Το MCP: «Σύντομα», μόνο ο μήνας, τα εργαλεία ίδια με όσα δηλώνει ο
//      διακομιστής, το ποσό της εικόνας από τη μηχανή του ΕΝΦΙΑ.
//   5. Το myDATA: «myDATA» και «ΑΑΔΕ», ποτέ myAADE ή είσοδος με TAXISnet, ποτέ η
//      Νόα· «Σύντομα» όσο η σημαία είναι κλειστή· κανένα ποσό στα Εισερχόμενα.
//   6. Το «απ’ όσο γνωρίζουμε» αφαιρέθηκε με απόφαση ιδιοκτήτη (21/12/2026)· ο
//      ισχυρισμός του myDATA φαίνεται αμέσως κάτω από τον τίτλο, όχι σε μετα-δεδομένα.
//   8. Τα αγγλικά (/en/whats-new) δίπλα στα ελληνικά: κάθε ανακοίνωση με αγγλική κάρτα
//      ίδιου σχήματος, καμία ελληνική λέξη στην αγγλική σελίδα.
//   7. Ένα μπλε κουμπί, προς την εγγραφή με `?from=nea`. Ελληνικά με τους κανόνες.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import type { Metadata } from 'next';
import { SITE } from '@/lib/core/site';
import { fe } from '@/lib/core/format';
import { MYDATA_ON } from '@/lib/mydata/flag';
import { TRY_FREE_CTA } from '@/lib/legal/billingWords';
import { SPEC } from '@/lib/tools/enfiaSpec';
import { enfiaInputs, enfiaPublicEstimate } from '@/lib/tools/enfiaCarry';
import sitemap from '../sitemap';
import { siteCatalog, catalogEntries } from '../siteCatalog';
import { PublicFooter } from '../PublicChrome';
import { PAGE_UPDATED } from '../pageUpdated';
import { NEA_PATH, NEA_INTERNAL, NEA_UPDATED } from './path';
import { LAUNCHES, MCP, MYDATA, MCP_TOOLS, MCP_TOOL_LABEL, MCP_TOOL_LABEL_EN, PROOF, PROOF_EN, sourceWords, sourceWordsEn, TAG_EN } from './entries';
import * as enPage from '../en/whats-new/view';
import { fmtFor } from '@/lib/core/format';
import { signupCtaEn } from '@/lib/billing/trialOffer';
import { TRADEMARKS, VERIFIED } from './view';
import { taxLimitAsOf } from '@/lib/facts/taxLimits';
import { DEMO_PROPERTY, demoExpenses } from '@/lib/demo/sample';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

/** Το ορατό κείμενο, χωρίς τα <script> του σχήματος και το <style> της σελίδας. */
const visible = (html: string) => html.replace(/<(script|style)\b[\s\S]*?<\/\1\b[^>]*>/gi, ' ').split(/<[^>]+>/).join(' ')
  .replace(/&#x27;|&#39;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

async function main() {
  // ── 1. Η ΔΙΑΔΡΟΜΗ ─────────────────────────────────────────────────────────
  const config = readFileSync('next.config.ts', 'utf8');
  const proxy = readFileSync('proxy.ts', 'utf8');
  const dispatcher = readFileSync('app/en/[[...slug]]/page.tsx', 'utf8');
  ok('next.config.ts: επανεγγραφή στον διανομέα', config.includes(`{ source: "${NEA_PATH}", destination: "${NEA_INTERNAL}" }`));
  ok('διανομέας του /en: η σελίδα στον κατάλογό του', dispatcher.includes('[NEA_INTERNAL, { view: nea }]'));
  ok('proxy.ts: η διαδρομή είναι στο PUBLIC', proxy.includes(`"${NEA_PATH}",`));
  ok('proxy.ts: η εσωτερική διεύθυνση γυρίζει στη δημόσια', proxy.includes(`pagePath === "${NEA_INTERNAL}"`));

  // ── 2. ΧΑΡΤΗΣ, ΚΑΤΑΛΟΓΟΣ, ΥΠΟΣΕΛΙΔΟ ─────────────────────────────────────────
  ok('sitemap.xml: η σελίδα είναι στον χάρτη', sitemap().some(r => r.url === SITE + NEA_PATH));
  ok('κατάλογος: στο /xartis και στο /llms.txt', catalogEntries(siteCatalog()).some(e => e.path === NEA_PATH));
  ok('υποσέλιδο: σύνδεσμος στο «Τι νέο»', renderToStaticMarkup(PublicFooter({})).includes(`href="${NEA_PATH}"`));
  ok(`η ημερομηνία του χάρτη (${NEA_UPDATED})`, PAGE_UPDATED['/nea'] === NEA_UPDATED);

  // ── 4α. ΤΑ ΕΡΓΑΛΕΙΑ ΙΔΙΑ ΜΕ ΤΟΝ ΔΙΑΚΟΜΙΣΤΗ ───────────────────────────────────
  const server = readFileSync('lib/mcp/server.ts', 'utf8');
  const registered = [...server.matchAll(/registerTool\('([a-z0-9_]+)'/g)].map(m => m[1]);
  ok(`τα εργαλεία (${MCP_TOOLS.length}) είναι όσα δηλώνει το lib/mcp/server.ts (${registered.length}), με τη σειρά του`,
    registered.length === MCP_TOOLS.length && registered.every((id, i) => MCP_TOOLS[i] === id));
  ok('δύο κάρτες, το πολύ μία πρόταση και ακριβώς τρεις φράσεις των 2 έως 6 λέξεων η καθεμία',
    LAUNCHES.length === 2 && LAUNCHES.every(l => l.gains.length === 3 && l.gains.every(g => { const n = g.split(/\s+/).length; return n >= 2 && n <= 6; })
      && (!l.text || l.text.split(/[.;]\s/).length === 1)));
  ok('κάθε εργαλείο έχει ελληνικό όνομα για τη λίστα της σύνδεσης και τίποτα παραπάνω',
    MCP_TOOLS.every(id => !!MCP_TOOL_LABEL[id]) && Object.keys(MCP_TOOL_LABEL).length === MCP_TOOLS.length);
  ok('«επιβεβαιωμένη» μόνο με ανθρώπινο έλεγχο σε κάθε ομάδα του MCP',
    VERIFIED === (['enfia', 'rent', 'short', 'yield'] as const).every(g => taxLimitAsOf(g).checkedAt !== null)
    && !sourceWords(false).includes('επιβεβαιωμένη') && sourceWords(true).includes('επιβεβαιωμένη'));
  ok(`η λωρίδα απόδειξης: «${MCP_TOOLS.length} υπολογισμοί» από τον κατάλογο`, PROOF[0].startsWith(`${MCP_TOOLS.length} υπολογισμοί`));

  // ── 3. Η ΣΕΛΙΔΑ ───────────────────────────────────────────────────────────
  type View = { default: ComponentType; metadata: Metadata };
  let mod: View | null = null;
  try { mod = await import('./view') as View; } catch (e) { console.error(e); }
  ok('η σελίδα υπάρχει (app/nea/view.tsx)', mod !== null);
  if (!mod) { console.error('✗ nea: χωρίς σελίδα'); process.exit(1); }
  const html = renderToStaticMarkup(createElement(mod.default));
  const t = visible(html);
  const m = mod.metadata;
  ok('ένα H1', (html.match(/<h1\b/g) ?? []).length === 1);
  ok('canonical προς τον εαυτό της', (m.alternates as { canonical?: string } | undefined)?.canonical === SITE + NEA_PATH);
  const desc = typeof m.description === 'string' ? m.description : '';
  ok(`περιγραφή 70 έως 160 χαρακτήρες (${desc.length})`, desc.length >= 70 && desc.length <= 160);
  ok('σχήμα: ο οργανισμός και η διαδρομή', html.includes(`"@id":"${SITE}/#organization"`) && html.includes('"BreadcrumbList"'));
  const listed = [...html.matchAll(/"@type":"ListItem","position":\d+,"url":"[^"#]+#([a-z0-9-]+)"/g)].map(x => x[1]);
  const shown = [...html.matchAll(/<article id="([a-z0-9-]+)" class="nea-card"/g)].map(x => x[1]);
  ok(`ItemList: οι ορατές κάρτες με τη σειρά τους (${listed.join(', ')})`, listed.length === 2 && listed.join() === shown.join());

  // ── 4β. ΤΟ MCP ΣΤΗ ΣΕΛΙΔΑ ──────────────────────────────────────────────────
  ok('MCP: «Σύντομα» και καμία λέξη για κατάλογο ή συνεργασία', MCP.tag === 'Σύντομα' && !/διαθέσιμ\S* σε κατάλογ|στον κατάλογο|App Directory|GPT Store|συνεργ|συνεργάτ|εγκεκριμέν/i.test(t));
  ok(`MCP: ο μήνας (${MCP.when}) και καμία ημερομηνία του 2027`, !!MCP.when && t.includes(MCP.when) && !/\d{1,2}\/\d{1,2}\/2027/.test(t));
  const r = enfiaPublicEstimate(enfiaInputs(SPEC)!)!;
  ok(`MCP: το ποσό της συνομιλίας (${fe(r.annual)}) από τη μηχανή, με το παράδειγμα του υπολογιστή`, t.includes(fe(r.annual)));
  ok('κανένα ποσό γραμμένο ως κείμενο (τα ποσά της επίδειξης περνούν από το fe())', !/\d+[,.]\d{2}\s?€/.test(readFileSync('app/nea/view.tsx', 'utf8') + readFileSync('app/nea/entries.ts', 'utf8')));
  ok('τα σήματα των τρίτων: εικόνες με όνομα και η γραμμή εμπορικών σημάτων ορατή',
    html.includes('aria-label="Claude"') && html.includes('aria-label="ChatGPT"') && t.includes(TRADEMARKS)
    && ['public/brand/partners/claude.png', 'public/brand/partners/chatgpt.png'].every(f => readFileSync(f).length > 0));
  ok('χωρίς αναγνωριστικά εργαλείων στην οθόνη', MCP_TOOLS.every(id => !t.includes(id)));
  ok('η γραμμή κάτω από τον τίτλο: μία πρόταση χωρίς κόμμα (ιδιοκτήτης 21/12/2026)',
    html.includes(`<p class="nea-sub">Ρωτάς και απαντά το PROPERWISE ${sourceWords(VERIFIED)}.</p>`));
  ok('η συνομιλία: η ερώτηση, το εργαλείο, το ποσό και ο σύνδεσμος στον υπολογιστή',
    /class="nea-q">Πόσο ΕΝΦΙΑ/.test(html) && html.includes('Εκτίμηση ΕΝΦΙΑ') && html.includes('href="/ypologismos-enfia"') && html.includes('aria-label="Παράδειγμα συνομιλίας"') && /class="nea-chat-bar">.*?<span class="nea-ex">Παράδειγμα</.test(html)
    && !/class="nea-q">[^<]*ζώνης/.test(html) && t.includes('Με τιμή ζώνης'));
  ok('καμία ψεύτικη κατάσταση «ενεργό» στη σύνδεση του MCP (κυκλοφορεί Σύντομα)', !html.includes('nea-switch') && !/Ενεργή σύνδεση/.test(html));
  ok('χωρίς κόμμα πριν από «με»', !/,\s*με(?!\p{L})/u.test(t));

  // ── 5. ΤΟ myDATA ──────────────────────────────────────────────────────────
  ok('myDATA: «myDATA» και «ΑΑΔΕ» στην οθόνη', t.includes('myDATA της ΑΑΔΕ'));
  ok('myDATA: ποτέ myAADE ή είσοδος με TAXISnet', !/myAADE/i.test(t) && !/(σύνδεση|είσοδο|μπαίνεις) με (τους κωδικούς )?TAXISnet/i.test(t));
  ok('«Κωδικούς TAXISnet δεν ζητάμε» ως σημείο εμπιστοσύνης', t.includes('Κωδικούς TAXISnet δεν ζητάμε'));
  ok('τα Εισερχόμενα: με την ένδειξη «Παράδειγμα» στην κεφαλίδα τους', /class="nea-mock-h nea-inbox-h">.*?<span class="nea-ex">Παράδειγμα</.test(html));
  ok('τα Εισερχόμενα: το ακίνητο και τα ποσά από το παράδειγμα της εφαρμογής (lib/demo/sample.ts), χωρίς ΑΦΜ',
    t.includes(DEMO_PROPERTY.name) && demoExpenses(Number(NEA_UPDATED.slice(0, 4))).filter(e => e.category === 'electricity' || e.category === 'water').every(e => t.includes(fe(e.amount)))
    && !/ΑΦΜ\s*\d/.test(t));
  ok('η Νόα δεν λέγεται «βοηθός» και δεν εμφανίζεται', !/βοηθ/i.test(t) && !/Νόα/.test(t));
  ok(`myDATA: «${MYDATA_ON ? 'Διαθέσιμο' : 'Σύντομα'}» με τη σημαία ${MYDATA_ON ? 'ανοιχτή' : 'κλειστή'}`, MYDATA.tag === (MYDATA_ON ? 'Διαθέσιμο' : 'Σύντομα'));
  ok('το «απ’ όσο γνωρίζουμε» αφαιρέθηκε (απόφαση ιδιοκτήτη)', !/γνωρίζουμε/.test(t));
  ok('κανένα «πρώτο» στον τίτλο ή στην περιγραφή της σελίδας', !/πρώτ/i.test(String(m.title ?? '') + desc));

  // ── 7. ΤΟ ΚΟΥΜΠΙ ΚΑΙ Η ΓΛΩΣΣΑ ─────────────────────────────────────────────
  const blue = html.match(/class="[^"]*lp-primary[^"]*"/g) ?? [];
  ok(`ένα κύριο κουμπί (${blue.length})`, blue.length === 1);
  ok(`«${TRY_FREE_CTA}» προς /signup?from=nea`, /href="\/signup\?from=nea"[^>]*>Δοκίμασε δωρεάν</.test(html));
  ok('ΕΝΦΙΑ με κεφαλαία', !/ενφια/i.test(t.replace(/ΕΝΦΙΑ/g, '')));
  ok('χωρίς κόμμα πριν από «και»', !/,\s*(και|κι)(?!\p{L})/u.test(t));
  ok('χωρίς μακριά παύλα', !t.includes(String.fromCharCode(0x2014)));

  // ── 8. ΤΑ ΑΓΓΛΙΚΑ ΔΙΠΛΑ ΣΤΑ ΕΛΛΗΝΙΚΑ ─────────────────────────────────────────
  const GREEK = /\p{Script=Greek}/u;
  for (const l of LAUNCHES) {
    const e = l.en as typeof l.en | undefined;
    ok(`en «${l.id}»: υπάρχει αγγλική κάρτα`, !!e);
    if (!e) continue;
    ok(`en «${l.id}»: τίτλος, κείμενο και τρεις φράσεις των 2 έως 6 λέξεων, χωρίς ελληνικά`, !!e.title && !!e.text === !!l.text
      && e.gains.length === l.gains.length && e.gains.every(g => { const n = g.split(/\s+/).length; return n >= 2 && n <= 6; })
      && ![e.title, e.text ?? '', e.when ?? '', e.linkLabel ?? '', ...e.gains].some(x => GREEK.test(x)));
    ok(`en «${l.id}»: ημερομηνία και σύνδεσμος όπου έχουν και τα ελληνικά, με το ίδιο έτος`,
      !!e.when === !!l.when && !!e.linkLabel === !!l.link && /\d{4}/.exec(e.when ?? '')?.[0] === /\d{4}/.exec(l.when ?? '')?.[0]);
  }
  ok('en: κάθε εργαλείο και κάθε σήμα έχει όνομα', MCP_TOOLS.every(id => !!MCP_TOOL_LABEL_EN[id]) && Object.keys(MCP_TOOL_LABEL_EN).length === MCP_TOOLS.length && LAUNCHES.every(l => !!TAG_EN[l.tag]));
  ok('en: η λωρίδα απόδειξης με τα ίδια γεγονότα', PROOF_EN.length === PROOF.length && PROOF_EN[0] === `${MCP_TOOLS.length} calculations`);
  const enHtml = renderToStaticMarkup(createElement(enPage.default));
  const main = /<main\b[\s\S]*<\/main>/.exec(enHtml)?.[0] ?? '';
  const et = visible(main);
  ok(`en: καμία ελληνική λέξη στη σελίδα (${/\S*\p{Script=Greek}+\S*/u.exec(et)?.[0] ?? 'καμία'})`, main.length > 0 && !GREEK.test(et));
  ok('en: ίδιες κάρτες με την ίδια σειρά, ένα H1', [...main.matchAll(/<article id="([a-z0-9-]+)"/g)].map(x => x[1]).join() === shown.join() && (enHtml.match(/<h1\b/g) ?? []).length === 1);
  ok(`en: το ποσό από την ίδια μηχανή (${fmtFor('en').fe(r.annual)})`, et.includes(fmtFor('en').fe(r.annual)));
  ok('en: «verified» με την ίδια συνθήκη', et.includes(sourceWordsEn(VERIFIED)) && !sourceWordsEn(false).includes('verified'));
  ok('en: το κουμπί των αγγλικών σελίδων προς /en/signup?from=nea', new RegExp(`href="/en/signup\\?from=nea"[^>]*>${signupCtaEn()}<`).test(main));
  ok('en: canonical προς τον εαυτό της', (enPage.metadata.alternates as { canonical?: string } | undefined)?.canonical === `${SITE}/en/whats-new`);
  ok('en: οι σύνδεσμοι μένουν στα αγγλικά', [...main.matchAll(/href="(\/[^"]*)"/g)].every(x => x[1].startsWith('/en')));

  if (fail) { console.error(`✗ nea: ${fail} απέτυχαν από ${pass + fail}`); process.exit(1); }
  console.log(`✓ nea: ${pass} έλεγχοι πέρασαν`);
}

main().catch(e => { console.error(e); process.exit(1); });

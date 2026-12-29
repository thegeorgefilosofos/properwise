// npx tsx app/sygkrisi-excel-myaade/view.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// /sygkrisi-excel-myaade: Η ΣΥΓΚΡΙΣΗ ΜΕ ΤΟ EXCEL ΚΑΙ ΤΟ myAADE
// ─────────────────────────────────────────────────────────────────────────
//   1. Η διαδρομή χωρίς νέα συνάρτηση: επανεγγραφή στον διανομέα του /en, η
//      εσωτερική διεύθυνση ανακατευθύνεται, η σελίδα είναι δημόσια.
//   2. Στον χάρτη, στον κατάλογο (και άρα στο /llms.txt και στο /xartis).
//   3. Η σελίδα: ένα H1, κανονική διεύθυνση προς τον εαυτό της, σχήμα με τον
//      οργανισμό, `FAQPage` με ακριβώς τις ορατές ερωτήσεις.
//   4. Οι αριθμοί από τον κώδικα: όνομα πακέτου, ακίνητα και σαρώσεις από το PLANS.
//   6. Η αγγλική (/en/excel-myaade-comparison): ίδιες γραμμές, ίδιες ερωτήσεις, ίδια τιμή.
//   5. Ό,τι δεν υπάρχει δεν γράφεται: ούτε myDATA (σημαία κλειστή) ούτε εφαρμογή
//      κινητού. Ελληνικό κείμενο με τους κανόνες του ιδιοκτήτη.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import type { Metadata } from 'next';
import { SITE } from '@/lib/core/site';
import { PLANS, FREE_SCANS_PER_MONTH } from '@/lib/billing/plans';
import { pricingFromLine, pricingFromLineEn } from '@/lib/legal/billingWords';
import * as enPage from '../en/excel-myaade-comparison/view';
import sitemap from '../sitemap';
import { siteCatalog, catalogEntries } from '../siteCatalog';
import { SYGKRISI_PATH, SYGKRISI_INTERNAL } from '../siteCatalogCore';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

/** Το ορατό κείμενο, χωρίς τα <script> του σχήματος. */
const visible = (html: string) => html.replace(/<script\b[\s\S]*?<\/script\b[^>]*>/gi, ' ').split(/<[^>]+>/).join(' ')
  .replace(/&#x27;|&#39;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/ /g, ' ');

async function main() {
  // ── 1. Η ΔΙΑΔΡΟΜΗ ─────────────────────────────────────────────────────────
  const config = readFileSync('next.config.ts', 'utf8');
  const proxy = readFileSync('proxy.ts', 'utf8');
  const dispatcher = readFileSync('app/en/[[...slug]]/page.tsx', 'utf8');
  ok('next.config.ts: επανεγγραφή στον διανομέα', config.includes(`{ source: "${SYGKRISI_PATH}", destination: "${SYGKRISI_INTERNAL}" }`));
  ok('διανομέας του /en: η σελίδα στον κατάλογό του', dispatcher.includes('[SYGKRISI_INTERNAL, { view: sygkrisi }]'));
  ok('proxy.ts: η διαδρομή είναι στο PUBLIC', proxy.includes(`"${SYGKRISI_PATH}",`));
  ok('proxy.ts: η εσωτερική διεύθυνση γυρίζει στη δημόσια', proxy.includes(`pagePath === "${SYGKRISI_INTERNAL}"`));

  // ── 2. ΧΑΡΤΗΣ ΚΑΙ ΚΑΤΑΛΟΓΟΣ ─────────────────────────────────────────────────
  ok('sitemap.xml: η σελίδα είναι στον χάρτη', sitemap().some(r => r.url === SITE + SYGKRISI_PATH));
  ok('κατάλογος: η σελίδα είναι στον χάρτη για τον άνθρωπο και στο /llms.txt', catalogEntries(siteCatalog()).some(e => e.path === SYGKRISI_PATH));
  // Σύνδεσμος από σελίδα του ίδιου θέματος (seo-selida, βήμα 7): τα πακέτα.
  const paketa = readFileSync('app/paketa/page.tsx', 'utf8');
  ok('/paketa: σύνδεσμος προς τη σύγκριση', /<Link href=\{SYGKRISI_PATH\}[^>]*>\{SYGKRISI_LABEL\}<\/Link>/.test(paketa));
  // Μόνος του, όχι μέσα σε πρόταση: στόχος αφής 44 εικονοστοιχείων (e2e-rendered).
  ok('/paketa: ο σύνδεσμος έχει στόχο αφής 44', /<Link href=\{SYGKRISI_PATH\}[^>]*minHeight: 44/.test(paketa));

  // ── 3. Η ΣΕΛΙΔΑ ───────────────────────────────────────────────────────────
  type View = { default: ComponentType; metadata: Metadata };
  let mod: View | null = null;
  try { mod = await import('./view') as View; } catch (e) { console.error(e); }
  ok('η σελίδα υπάρχει (app/sygkrisi-excel-myaade/view.tsx)', mod !== null);
  if (mod) {
    const html = renderToStaticMarkup(createElement(mod.default));
    const t = visible(html);
    const m = mod.metadata;
    ok('ένα H1', (html.match(/<h1\b/g) ?? []).length === 1);
    ok('canonical προς τον εαυτό της', (m.alternates as { canonical?: string } | undefined)?.canonical === SITE + SYGKRISI_PATH);
    const desc = typeof m.description === 'string' ? m.description : '';
    ok(`περιγραφή 70 έως 160 χαρακτήρες (${desc.length})`, desc.length >= 70 && desc.length <= 160);
    ok('σχήμα: ο οργανισμός και η διαδρομή', html.includes(`"@id":"${SITE}/#organization"`) && html.includes('"BreadcrumbList"'));
    const faq = [...html.matchAll(/"@type":"Question","name":"([^"]+)"/g)].map(x => x[1]);
    // Μόνο οι ερωτήσεις της σελίδας (`lp-faq`), όχι οι ομάδες του μενού και του υποσέλιδου.
    const shownQ = [...html.matchAll(/class="lp-faq"[^>]*><summary[^>]*>([^<]+)</g)].map(x => x[1].trim());
    ok(`FAQPage: οι ορατές ερωτήσεις (${faq.length})`, faq.length > 0 && faq.length === shownQ.length && faq.every(q => shownQ.includes(q)));

    // ── 4. ΟΙ ΑΡΙΘΜΟΙ ΑΠΟ ΤΟΝ ΚΩΔΙΚΑ ─────────────────────────────────────────
    ok(`το πακέτο λέγεται «${PLANS.free.name}»`, t.includes(`«${PLANS.free.name}»`));
    // Η τιμή εκκίνησης από τα πακέτα που πωλούνται: το «Ιδιοκτήτης+», όχι το
    // `solo` που δεν ανοίγει ταμείο (lib/billing/plans.ts, SOLD_PLANS).
    ok(`τιμή εκκίνησης ${PLANS.owner.priceMonthly}€ από το «${PLANS.owner.name}»`, t.includes(pricingFromLine(PLANS.owner.priceMonthly)));
    ok(`οι σαρώσεις του μήνα (${FREE_SCANS_PER_MONTH}) από το PLANS`, t.includes(`Σάρωση: ${FREE_SCANS_PER_MONTH} τον μήνα`));
    ok('σύνδεσμοι στο Ε2, στον ΕΝΦΙΑ, στις προθεσμίες και στους λογιστές',
      ['/symplirosi-e2', '/ypologismos-enfia', '/prothesmies', '/logistes'].every(h => html.includes(`href="${h}"`)));

    // ── 5. Ο,ΤΙ ΔΕΝ ΥΠΑΡΧΕΙ ΚΑΙ Η ΓΛΩΣΣΑ ──────────────────────────────────────
    ok('χωρίς myDATA: η σύνδεση είναι πίσω από κλειστή σημαία', !/myDATA/i.test(t));
    ok('χωρίς εφαρμογή κινητού', !/εφαρμογή (για )?κινητ|App Store|Google Play/i.test(t));
    ok('χωρίς κόμμα πριν από «και»', !/,\s*(και|κι)(?!\p{L})/u.test(t));
    ok('χωρίς μακριά παύλα', !t.includes(String.fromCharCode(0x2014)));
    ok('χωρίς «δωρεάν» γραμμένο με το χέρι', !/δωρεάν/i.test(t));
    ok('χωρίς «σου» και «σας»', !/(^|[^\p{L}])(σου|σας)(?!\p{L})/u.test(t));

    // ── 6. Η ΑΓΓΛΙΚΗ ΣΕΛΙΔΑ ───────────────────────────────────────────────────
    const inMain = (h: string) => /<main\b[\s\S]*<\/main>/.exec(h)?.[0] ?? '';
    const en = inMain(renderToStaticMarkup(createElement(enPage.default)));
    const el = inMain(html);
    const et = visible(en);
    const count = (h: string, re: RegExp) => (h.match(re) ?? []).length;
    ok(`en: ίδιες γραμμές πίνακα (${count(en, /<tr\b/g)})`, count(en, /<tr\b/g) > 1 && count(en, /<tr\b/g) === count(el, /<tr\b/g));
    ok('en: ίδιο πλήθος ερωτήσεων και ενοτήτων', count(en, /class="lp-faq"/g) === count(el, /class="lp-faq"/g) && count(en, /<h2\b/g) === count(el, /<h2\b/g));
    ok(`en: καμία ελληνική λέξη (${/\S*\p{Script=Greek}+\S*/u.exec(et)?.[0] ?? 'καμία'})`, et.length > 0 && !/\p{Script=Greek}/u.test(et));
    ok('en: η τιμή εκκίνησης από το ίδιο πακέτο', et.includes(pricingFromLineEn(PLANS.owner.priceMonthly)));
    ok('en: canonical προς τον εαυτό της', (enPage.metadata.alternates as { canonical?: string } | undefined)?.canonical === `${SITE}/en/excel-myaade-comparison`);
    ok('en: οι σύνδεσμοι μένουν στα αγγλικά', [...en.matchAll(/href="(\/[^"]*)"/g)].every(x => x[1].startsWith('/en')));
  }

  if (fail) { console.error(`✗ sygkrisi: ${fail} απέτυχαν από ${pass + fail}`); process.exit(1); }
  console.log(`✓ sygkrisi: ${pass} έλεγχοι πέρασαν`);
}

main().catch(e => { console.error(e); process.exit(1); });

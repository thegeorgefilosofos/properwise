// npx tsx app/spiti-mou-3/view.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// «ΔΙΚΑΙΟΥΜΑΙ ΤΟ ΣΠΙΤΙ ΜΟΥ ΙΙΙ;» ΣΕ ΔΙΚΗ ΤΟΥ ΔΙΕΥΘΥΝΣΗ (/spiti-mou-3, 23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Οι αναρτήσεις έστελναν στο /ypologismos-stegastikou-daneiou#spiti-mou-3. Το #
// δεν φτάνει ποτέ στον διακομιστή, οπότε Facebook, LinkedIn και WhatsApp
// έδειχναν την κάρτα του υπολογιστή δόσης («Πόση δόση και πόσο στεγαστικό
// δάνειο») κάτω από ανάρτηση που ρωτούσε «Δικαιούμαι;». Εδώ κλειδώνει:
//   1. η διαδρομή: επανεγγραφή στον διανομέα, δημόσια, η εσωτερική γυρίζει πίσω·
//   2. χάρτης, κατάλογος, /llms.txt και ημερομηνία·
//   3. τίτλος, περιγραφή, canonical και ΔΙΚΗ της κάρτα κοινοποίησης·
//   4. ο έλεγχος στην πρώτη οθόνη, μία μπλε δράση, κοινοποίηση με utm.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import type { Metadata } from 'next';
import { SITE } from '@/lib/core/site';
import { feWhole } from '@/lib/core/format';
import { SPITI_MOU_3 } from '@/lib/loans/recommend';
import { SPITI_MOU_3_KYA, SPITI_MOU_3_TERMS as K } from '@/lib/loans/spitiMou3';
import { llmsText } from '@/lib/seo/llms';
import sitemap from '../sitemap';
import { siteCatalog, catalogEntries } from '../siteCatalog';
import { PAGE_UPDATED } from '../pageUpdated';
import { SHARE_CARDS } from '../og/shareCards';
import { SPITI3_PATH, SPITI3_INTERNAL, SPITI3_LABEL, SPITI3_SHARE_URL } from './path';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, extra = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (extra ? ` (${extra})` : '')); } };

/** Το ορατό κείμενο, χωρίς τα <script> του σχήματος. */
const visible = (html: string) => html.replace(/<(script|style)\b[\s\S]*?<\/\1\b[^>]*>/gi, ' ').split(/<[^>]+>/).join(' ')
  .replace(/&#x27;|&#39;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

type View = { default: ComponentType; metadata?: Metadata; generateMetadata?: () => Metadata };

async function main() {
  // ── 1. Η ΔΙΑΔΡΟΜΗ ─────────────────────────────────────────────────────────
  const config = readFileSync('next.config.ts', 'utf8');
  const proxy = readFileSync('proxy.ts', 'utf8');
  const dispatcher = readFileSync('app/en/[[...slug]]/page.tsx', 'utf8');
  ok('η διεύθυνση είναι σύντομη, για αυτοκόλλητο στόρι', SPITI3_PATH === '/spiti-mou-3');
  ok('next.config.ts: επανεγγραφή στον διανομέα', config.includes(`{ source: "${SPITI3_PATH}", destination: "${SPITI3_INTERNAL}" }`));
  ok('διανομέας: η σελίδα δηλωμένη', dispatcher.includes('[SPITI3_INTERNAL, { view: spiti3 }]'));
  ok('proxy.ts: δημόσια', proxy.includes(`"${SPITI3_PATH}",`));
  ok('proxy.ts: η εσωτερική γυρίζει στη δημόσια', proxy.includes(`pagePath === "${SPITI3_INTERNAL}"`));
  ok('ο τίτλος της σελίδας από το όνομα του προγράμματος', SPITI3_LABEL === `Δικαιούμαι το ${SPITI_MOU_3.name};`);

  // ── 2. ΧΑΡΤΗΣ ΚΑΙ ΚΑΤΑΛΟΓΟΣ ────────────────────────────────────────────────
  ok('sitemap.xml', sitemap().some(r => r.url === SITE + SPITI3_PATH));
  ok('κατάλογος: στο /xartis', catalogEntries(siteCatalog()).some(e => e.path === SPITI3_PATH));
  ok('/llms.txt', llmsText().includes(`(${SITE}${SPITI3_PATH})`));
  ok('ημερομηνία στον χάρτη από το app/pageUpdated.ts', /^\d{4}-\d{2}-\d{2}$/.test((PAGE_UPDATED as Record<string, string>)[SPITI3_PATH] ?? ''));

  // ── 3. ΜΕΤΑΔΕΔΟΜΕΝΑ ΚΑΙ ΚΑΡΤΑ ──────────────────────────────────────────────
  const view = await import('./view') as View;
  const meta = (view.generateMetadata ? view.generateMetadata() : view.metadata) as Metadata;
  const title = String((meta.title as { absolute?: string })?.absolute ?? meta.title);
  const desc = String(meta.description);
  ok('τίτλος: η ερώτηση της ανάρτησης', title.startsWith(SPITI3_LABEL), title);
  ok('τίτλος έως 60 χαρακτήρες', title.length <= 60, String(title.length));
  ok('περιγραφή 70 έως 160', desc.length >= 70 && desc.length <= 160, String(desc.length));
  ok('περιγραφή: ο αριθμός της ΚΥΑ', desc.includes(SPITI_MOU_3_KYA.number));
  ok('canonical στον εαυτό της', meta.alternates?.canonical === SITE + SPITI3_PATH, String(meta.alternates?.canonical));
  const og = meta.openGraph as { images?: { url: string }[]; url?: string };
  ok('δική της κάρτα κοινοποίησης', /^\/og\/spiti-mou-3\?v=[0-9a-z]{7}$/.test(og?.images?.[0]?.url ?? ''), og?.images?.[0]?.url);
  const card = SHARE_CARDS['spiti-mou-3'];
  ok('η κάρτα ρωτά ό,τι η ανάρτηση', card?.title === SPITI3_LABEL);
  ok('η κάρτα: όρια της ΚΥΑ από τον κώδικα', !!card && card.chips.includes(`Δάνειο έως ${feWhole(K.maxAmount.value)}`)
    && card.chips.includes(`Κατοικία έως ${feWhole(K.maxPropertyValue.value)}`) && card.chips.some(c => c.includes(`${K.ageMin.value} έως ${K.ageMax.value}`)));
  ok('η κάρτα: η διαδρομή της σελίδας', card?.path === SPITI3_PATH);
  // ΙΣΟΡΡΟΠΙΑ (23/12/2026): τρία γεγονότα σε μία σειρά. Το τέταρτο («ΚΥΑ …») έμενε
  // μόνο του σε δεύτερη σειρά· η ΚΥΑ πηγαίνει στην ετικέτα πάνω δεξιά.
  ok('η κάρτα: τρία γεγονότα, μία σειρά', card?.chips.length === 3, String(card?.chips.length));
  ok('η κάρτα: η ΚΥΑ στην ετικέτα', card?.over === `ΚΥΑ ${SPITI_MOU_3_KYA.number}`, card?.over);
  const guideCard = SHARE_CARDS['odigos-spiti-mou-3-ti-allazei'];
  ok('η κάρτα του οδηγού: τρία γεγονότα, μία σειρά', guideCard?.chips.length === 3, String(guideCard?.chips.length));

  // ── 4. Η ΣΕΛΙΔΑ ───────────────────────────────────────────────────────────
  const html = renderToStaticMarkup(createElement(view.default));
  const text = visible(html);
  ok('ένα H1, η ερώτηση', (html.match(/<h1\b/g) ?? []).length === 1 && new RegExp(`<h1[^>]*>${SPITI3_LABEL.replace(/[?;]/g, '.')}</h1>`).test(html.replace(/&#x27;/g, '\'')));
  ok('ο έλεγχος με τα πεδία του', text.includes('Ηλικία έως 31/12') && text.includes('Αξία ακινήτου') && text.includes('Έτος κατασκευής'));
  const h1At = html.indexOf('<h1'), fieldAt = html.indexOf('Ηλικία έως 31/12');
  ok('ο έλεγχος αμέσως μετά τον τίτλο, πριν από κάθε άλλη ενότητα', fieldAt > h1At && !html.slice(h1At, fieldAt).includes('<h2'));
  ok('λέει ότι δεν χρειάζεται εγγραφή', /χωρίς εγγραφή/i.test(text));
  ok('μία μπλε δράση στη σελίδα', (html.match(/lp-primary/g) ?? []).length === 1, String((html.match(/lp-primary/g) ?? []).length));
  ok('κουμπί κοινοποίησης', text.includes('Αντιγραφή συνδέσμου'));
  ok('σύνδεσμος στον οδηγό', html.includes('href="/odigos/spiti-mou-3-ti-allazei"'));
  ok('σύνδεσμος στον υπολογιστή δόσης', html.includes('href="/ypologismos-stegastikou-daneiou'));
  ok('ο σύνδεσμος κοινοποίησης έχει utm και δείχνει εδώ', SPITI3_SHARE_URL.startsWith(SITE + SPITI3_PATH + '?')
    && new URL(SPITI3_SHARE_URL).searchParams.get('utm_campaign') === 'spiti-mou-3'
    && new URL(SPITI3_SHARE_URL).searchParams.get('utm_medium') === 'share');
  ok('JSON-LD: η σελίδα με διαδρομή', html.includes('"BreadcrumbList"') && html.includes(`"${SITE}${SPITI3_PATH}#app"`));
  ok('η Νόα δεν λέγεται «βοηθός»', !/βοηθ[όο]ς/i.test(text));
  ok('χωρίς κόμμα πριν από «και»', !/,\s+και\s/.test(text), (text.match(/.{30},\s+και\s.{10}/) ?? [''])[0]);
}

main().then(() => {
  if (fail) { console.error(`\n✗ /spiti-mou-3: ${fail} αποτυχίες`); process.exit(1); }
  console.log(`✓ /spiti-mou-3: ${pass} έλεγχοι πέρασαν`);
});

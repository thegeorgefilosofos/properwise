// npx tsx app/en/guides/greece-transfer-tax-non-eu-buyers-2027/view.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΑΓΓΛΙΚΕΣ ΣΕΛΙΔΕΣ ΓΙΑ ΑΓΟΡΑΣΤΕΣ ΕΚΤΟΣ ΕΛΛΑΔΑΣ ΓΡΑΦΟΥΝ ΑΓΓΛΙΚΑ ΤΟΥΣ ΑΡΙΘΜΟΥΣ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο έλεγχος του #862: η σύντομη απάντηση έγραφε «15,45%» και «01/07/2027» σε
// αγγλική σελίδα. Ο Αμερικανός διαβάζει το πρώτο ως άλλο αριθμό και το δεύτερο
// ως 7 Ιανουαρίου. Εδώ: κανένας αριθμός με ελληνική γραφή στους δύο αγγλικούς
// οδηγούς και στα κείμενα του αγγλικού υπολογιστή εξόδων αγοράς· η σύντομη
// απάντηση χωρίζει τις δύο ομάδες και κρατά «Article 42», «Law 5355/2026» και
// «Article 16» σε μία γραμμή· η ελληνική κάνει το ίδιο και δεν έχει «·».
// ═══════════════════════════════════════════════════════════════════════════
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement, type ReactElement } from 'react';
import NonEu from './view';
import Abroad from '../owning-property-in-greece-from-abroad/view';
import NonEuEl from '../../../odigos/foros-metavivasis-agorastes-ektos-ee-2027/view';
import { BUY_EN, buyFaqEn, ledgerRowsEn } from '@/lib/i18n/en/tools/buy';
import { purchaseCosts } from '@/lib/tools/exodaAgoras';
import { purchaseInputOf, SPEC } from '../../../exoda-agoras-akinitou/spec';
import { shareImage, type ShareSlug } from '../../../og/share';
import { siteUrl } from '@/lib/core/site';

let pass = 0; const fail: string[] = [];
const ok = (what: string, cond: boolean) => { if (cond) pass++; else fail.push(what); };
const NB = '\u00a0';

/**
 * ΤΟ ΟΡΑΤΟ ΚΕΙΜΕΝΟ, ΜΕ ΑΝΑΛΥΣΗ ΚΑΙ ΟΧΙ ΜΕ ΣΒΗΣΙΜΟ ΕΤΙΚΕΤΩΝ (CodeQL, «Bad HTML
 * filtering regexp»). Το HTML το γράφει το React της δοκιμής, οπότε η ανάλυση
 * είναι απλή: χαρακτήρας προς χαρακτήρα, ό,τι είναι ανάμεσα σε «<» και «>» είναι
 * ετικέτα και το περιεχόμενο των <script> (JSON-LD) και <style> δεν είναι κείμενο.
 * Οι οντότητες που γράφει το React για κείμενο αποκωδικοποιούνται μία μία.
 */
const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'", '&nbsp;': NB };
function textOf(html: string): string {
  let out = '', i = 0;
  while (i < html.length) {
    const c = html[i];
    if (c === '<') {
      const end = html.indexOf('>', i);
      if (end < 0) break;
      const name = html.slice(i + 1, end).trim().split(/[\s/>]/)[0].toLowerCase();
      i = end + 1;
      if (name === 'script' || name === 'style') {
        const close = html.indexOf(`</${name}`, i);
        i = close < 0 ? html.length : html.indexOf('>', close) + 1;
      }
      out += ' ';
    } else if (c === '&') {
      const semi = html.indexOf(';', i);
      const ent = semi > i ? html.slice(i, semi + 1) : '';
      if (ENTITIES[ent] !== undefined) { out += ENTITIES[ent]; i = semi + 1; } else { out += c; i++; }
    } else { out += c; i++; }
  }
  return out;
}
/** Το περιεχόμενο της πρώτης ενότητας με αυτή την ετικέτα, χωρίς κανονική έκφραση πάνω στο HTML. */
function sectionOf(html: string, label: string): string {
  const start = html.indexOf(`<section aria-label="${label}"`);
  if (start < 0) return '';
  const end = html.indexOf('</section>', start);
  return end < 0 ? '' : html.slice(start, end);
}
const render = (el: ReactElement) => renderToStaticMarkup(el);

/** Οι ελληνικές γραφές που δεν πρέπει να εμφανιστούν σε αγγλικό κείμενο. */
const GREEK_FORMS: [string, RegExp][] = [
  ['ελληνικό δεκαδικό κόμμα («15,45»)', /\d,\d{1,2}(?!\d)/],
  ['ελληνικές χιλιάδες με τελεία («400.000»)', /\d\.\d{3}(?![\d])/],
  ['€ μετά τον αριθμό («400€»)', /\d€/],
  ['ημερομηνία ηη/μμ/εεεε («01/07/2027»)', /\b\d{2}\/\d{2}\/\d{4}\b/],
];
function englishNumbers(name: string, text: string) {
  for (const [what, re] of GREEK_FORMS) {
    const m = re.exec(text);
    ok(`${name}: χωρίς ${what}${m ? ` — «${text.slice(Math.max(0, m.index - 30), m.index + 20)}»` : ''}`, !m);
  }
}

// ── Οι δύο αγγλικοί οδηγοί, όπως τους διαβάζει ο επισκέπτης ───────────────
const nonEuHtml = render(NonEu());
englishNumbers('15% guide', textOf(nonEuHtml));
englishNumbers('owning from abroad', textOf(render(Abroad())));

// ── Τα κείμενα του αγγλικού υπολογιστή εξόδων αγοράς ───────────────────────
const strings = Object.values(BUY_EN).flatMap(v => typeof v === 'string' ? [v] : Array.isArray(v) ? v.filter(x => typeof x === 'string') : []);
englishNumbers('BUY_EN', strings.join(' | '));
englishNumbers('BUY_EN functions', [BUY_EN.suspendedHint('1 January 2027'), BUY_EN.say('€1', '€2')].join(' | '));
englishNumbers('purchase FAQ', buyFaqEn({ gains: { until: '31 December 2027', rate: '15%' }, vatUntil: '31 December 2027', nonEu: { price: '€200,000.00', tax: '€30,900.00', eu: '€6,180.00' }, cadastre: { price: '€200,000', book: '€1,223.00', old: '€1,023.00' }, notary: { gross: '€1,909.60' } }).map(x => `${x.q} ${x.a}`).join(' | '));
const nonEuResult = purchaseCosts(purchaseInputOf({ ...SPEC, katoikia: 'ektos', symvolaio: 'apo' }));
englishNumbers('purchase ledger', textOf(render(createElement('div', null,
  ...ledgerRowsEn(nonEuResult, 2).map((r, i) => createElement('p', { key: i }, r.k, ' ', r.v, ' ', r.sub ?? null))))));

// ── Η σύντομη απάντηση: δύο ομάδες, κολλημένες παραπομπές ─────────────────
const quick = (s => s.replace(/\u2060/g, ''))(textOf(sectionOf(nonEuHtml, 'Short answer')));
ok('EN quick: βρέθηκε', quick.length > 100);
ok('EN quick: «buyers resident outside the EU/EEA», όχι «non-EU buyers»', quick.includes('buyers resident outside the EU/EEA') && !quick.includes('non-EU buyers'));
ok('EN quick: οι κάτοικοι ΕΕ/ΕΟΧ ως ξεχωριστή ομάδα', quick.includes('Tax residents of Greece, the EU or the EEA are not affected'));
for (const s of ['Article 42', 'Law 5355/2026', 'Article 16']) ok(`EN quick: «${s}» με αδιάσπαστο κενό`, quick.includes(s.replace(' ', NB)));
ok('EN quick: «1 July 2027» με λέξεις', /\b1 July 2027\b/.test(quick.replace(/\u00a0/g, ' ')));
ok('EN quick: «15.45%»', quick.includes('15.45%'));

const elHtml = render(NonEuEl());
const quickEl = (s => s.replace(/\u2060/g, ''))(textOf(sectionOf(elHtml, 'Σύντομη απάντηση')));
ok('EL quick: βρέθηκε', quickEl.length > 100);
for (const s of ['άρθρου 42', 'άρθρο 16', 'ν. 5355/2026']) ok(`EL quick: «${s}» με αδιάσπαστο κενό`, quickEl.includes(s.replace(' ', NB)));
ok('EL quick: χωρίς «·» που μπορεί να πέσει σε άκρη γραμμής', !quickEl.includes('·'));
for (const [name, q] of [['EN', nonEuHtml], ['EL', elHtml]] as const) ok(`${name} quick: «ΕΕ/ΕΟΧ» δεμένο με U+2060`, /(EU|ΕΕ)\/\u2060(EEA|ΕΟΧ)/.test(q));
ok('EL quick: οι κάτοικοι ΕΕ/ΕΟΧ ως ξεχωριστή ομάδα', quickEl.replace(/\u00a0/g, ' ').includes('δεν επηρεάζονται'));

// ── Η εικόνα του Article στο JSON-LD είναι η κάρτα κοινοποίησης της σελίδας ──
// Οπως στους ελληνικούς οδηγούς (GuideParts): χωρίς `image` το Article δεν
// παίρνει εμπλουτισμένο αποτέλεσμα. Ιδια διεύθυνση με το `openGraph`.
function articleImage(html: string): string | undefined {
  const open = '<script type="application/ld+json">';
  const at = html.indexOf(open);
  if (at < 0) return undefined;
  const body = html.slice(at + open.length, html.indexOf('</script>', at));
  const graph = (JSON.parse(body) as { '@graph': { '@type': string; image?: unknown }[] })['@graph'];
  return (graph.find(n => n['@type'] === 'Article')?.image as { url?: string } | undefined)?.url;
}
for (const [name, html, slug] of [['15% guide', nonEuHtml, 'en-guide-non-eu-transfer-tax'], ['pillar', render(Abroad()), 'en-guide-owning-from-abroad']] as [string, string, ShareSlug][]) {
  ok(`${name}: Article image = η κάρτα κοινοποίησης (${String(articleImage(html))})`, articleImage(html) === siteUrl(shareImage(slug).url));
}

if (fail.length) { console.error(`\n✗ en non-EU guides: ${fail.length} αποτυχίες\n`); for (const x of fail) console.error('  ' + x); process.exit(1); }
console.log(`✓ en non-EU guides: ${pass} έλεγχοι πέρασαν`);

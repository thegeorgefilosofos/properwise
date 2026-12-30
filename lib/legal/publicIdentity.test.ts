// npx tsx lib/legal/publicIdentity.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Η ΤΑΥΤΟΤΗΤΑ ΠΟΥ ΒΛΕΠΕΙ Ο ΕΠΙΣΚΕΠΤΗΣ: ΜΑΡΚΑ, EMAIL, «ΑΘΗΝΑ, ΑΤΤΙΚΗ»
// ─────────────────────────────────────────────────────────────────────────
// Απόφαση ιδιοκτήτη (23/12/2026): οι δημόσιες σελίδες δείχνουν το PROPERWISE,
// τις διευθύνσεις email του MAIL_DOMAIN και την τοποθεσία «Αθήνα, Αττική». Όχι
// φυσικό πρόσωπο, όχι ΑΦΜ, όχι ΓΕΜΗ, όχι οδό, ούτε κατάλογο «εκκρεμών»
// στοιχείων. Όσο ένα πεδίο του IDENTITY είναι κενό, απλώς δεν υπάρχει.
//
// ΚΑΙ ΤΟ ΤΑΜΕΙΟ ΔΕΝ ΑΓΓΙΖΕΤΑΙ: χωρίς νομική οντότητα μένει κλειστό
// (sellerIdentityGaps, lib/legal/checkout.ts). Η δοκιμή το ελέγχει κι αυτό.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  IDENTITY, MAIL_DOMAIN, BRAND_LOCATION, publicIdentityRows, identityStatement, sellerIdentityGaps,
  type LegalIdentity,
} from './identity';
import { identityStatementEn } from '@/lib/i18n/en/legal/common';
import { checkoutState } from './checkout';
import { merchant, type MerchantPort } from '../billing/merchant';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

const visible = (html: string) => html.replace(/<(script|style)\b[\s\S]*?<\/\1\b[^>]*>/gi, ' ').split(/<[^>]+>/).join(' ')
  .replace(/&#x27;|&#39;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

/** Ό,τι δεν τυπώνεται ποτέ για τον φορέα όσο δεν υπάρχει νομική οντότητα. Το «φυσικό
 *  πρόσωπο» και το «full name» υπάρχουν σωστά αλλού, για τον χρήστη: εδώ μόνο οι
 *  φράσεις της ταυτότητας του φορέα. */
const NEVER_EL = ['είναι φυσικό πρόσωπο', 'δεν έχουν δημοσιευθεί', 'Ονοματεπώνυμο', 'ΓΕΜΗ', 'Η αγορά συνδρομών μένει κλειστή ώσπου'];
const NEVER_EN = ['operated by a natural person', 'have not been published', 'Full name', 'GEMI', 'Subscription purchases stay closed until'];

// ── 1. ΤΑ ΣΤΟΙΧΕΙΑ ───────────────────────────────────────────────────────────
ok('η τοποθεσία', BRAND_LOCATION.el === 'Αθήνα, Αττική' && BRAND_LOCATION.en === 'Athens, Attica');
for (const locale of ['el', 'en'] as const) {
  const rows = publicIdentityRows(locale);
  const text = rows.map(r => `${r.label} ${r.value}`).join(' | ');
  ok(`${locale}: η μάρκα`, rows.some(r => r.value === IDENTITY.tradeName));
  ok(`${locale}: η τοποθεσία`, rows.some(r => r.value === BRAND_LOCATION[locale]));
  ok(`${locale}: το email υποστήριξης του ${MAIL_DOMAIN}`, rows.some(r => r.value === IDENTITY.supportEmail) && IDENTITY.supportEmail.endsWith('@' + MAIL_DOMAIN));
  ok(`${locale}: κανένα κενό πεδίο`, rows.every(r => !!r.value && r.value.trim() !== ''));
  ok(`${locale}: όχι ΑΦΜ, ΓΕΜΗ, ΔΟΥ, τηλέφωνο, πρόσωπο`, !/ΑΦΜ|AFM|ΓΕΜΗ|GEMI|ΔΟΥ|DOY|Τηλέφωνο|Phone|Ονοματεπώνυμο|Full name/.test(text));
}
for (const [s, never] of [[identityStatement(), NEVER_EL], [identityStatementEn(), NEVER_EN]] as const) {
  ok(`η πρόταση ταυτότητας λέει μάρκα, τόπο και email: ${s}`, s.includes(IDENTITY.tradeName) && s.includes(IDENTITY.supportEmail) && (s.includes(BRAND_LOCATION.el) || s.includes(BRAND_LOCATION.en)));
  ok(`η πρόταση ταυτότητας χωρίς εκκρεμή: ${s}`, never.every(x => !s.includes(x)));
}

// Όταν υπάρξει νομική οντότητα, τα στοιχεία της φαίνονται, όπως ζητά ο νόμος.
{
  const co: LegalIdentity = { ...IDENTITY, kind: 'company', legalName: 'ΠΑΡΑΔΕΙΓΜΑ Ι.Κ.Ε.', address: 'Οδός 1, 10558 Αθήνα', afm: '123456789', phone: '2100000000', gemi: '000000000000' };
  const rows = publicIdentityRows('el', co);
  ok('με νομική οντότητα: επωνυμία, έδρα, ΑΦΜ, ΓΕΜΗ, τηλέφωνο', ['ΠΑΡΑΔΕΙΓΜΑ Ι.Κ.Ε.', 'Οδός 1, 10558 Αθήνα', '123456789', '000000000000', '2100000000'].every(v => rows.some(r => r.value === v)));
  ok('με νομική οντότητα: η πρόταση την ονομάζει', identityStatement(co).includes('ΠΑΡΑΔΕΙΓΜΑ Ι.Κ.Ε.'));
}

// ── 2. ΤΟ ΤΑΜΕΙΟ ΜΕΝΕΙ ΚΛΕΙΣΤΟ ─────────────────────────────────────────────
ok('το IDENTITY δεν συμπληρώθηκε', IDENTITY.legalName === null && IDENTITY.afm === null && IDENTITY.address === null && IDENTITY.phone === null);
ok('τα κενά του ταμείου ίδια', sellerIdentityGaps().join() === 'legalName,address,afm,phone');
{
  // Ο ίδιος ζωντανός έμπορος με το lib/legal/checkout.test.ts, χωρίς πωλητή-έμπορο:
  // εκεί κρίνει μόνο η ταυτότητα.
  const LIVE = { CREEM_API_KEY: 'κλειδί', CREEM_PRODUCTS: 'p1:solo:monthly,p2:solo:annual,p3:owner:monthly:4.99,p4:owner:annual:49.9,p5:agency:monthly,p6:agency:annual,p7:office:monthly,p8:office:annual', CREEM_WEBHOOK_SECRET: 'μυστικό' };
  const port: MerchantPort = { ...merchant(LIVE), sellerOfRecord: null };
  const s = checkoutState(LIVE, IDENTITY, port);
  ok('το ταμείο κλειστό για την ταυτότητα', s.live === false && s.closedBy === 'identity');
}

// ── 3. ΟΙ ΣΕΛΙΔΕΣ ΟΠΩΣ ΤΙΣ ΒΛΕΠΕΙ Ο ΕΠΙΣΚΕΠΤΗΣ ─────────────────────────────────
async function main() {
  const pages: [string, string, 'el' | 'en'][] = [
    ['/trust', '../../app/trust/page', 'el'],
    ['/en/trust', '../../app/en/trust/view', 'en'],
    ['/privacy', '../../app/privacy/page', 'el'],
    ['/en/privacy', '../../app/en/privacy/view', 'en'],
    ['/terms', '../../app/terms/page', 'el'],
    ['/en/terms', '../../app/en/terms/view', 'en'],
    ['/typos', '../../app/typos/view', 'el'],
    ['/en/press', '../../app/en/press/view', 'en'],
  ];
  for (const [path, file, lang] of pages) {
    const mod = await import(file) as { default: ComponentType };
    const html = renderToStaticMarkup(createElement(mod.default));
    const t = visible(html);
    const never = lang === 'el' ? NEVER_EL : NEVER_EN;
    for (const x of never) ok(`${path}: δεν γράφει «${x}»`, !t.includes(x));
    ok(`${path}: η μάρκα`, t.includes(IDENTITY.tradeName));
    ok(`${path}: το email`, html.includes(`mailto:${IDENTITY.supportEmail}`) || html.includes(`mailto:${IDENTITY.privacyEmail}`));
    if (path.endsWith('trust')) {
      ok(`${path}: η τοποθεσία`, t.includes(BRAND_LOCATION[lang]));
      ok(`${path}: και τα τρία email του ${MAIL_DOMAIN}`, [IDENTITY.supportEmail, IDENTITY.privacyEmail, IDENTITY.securityEmail].every(e => html.includes(`mailto:${e}`)));
    }
  }
  console.log(`publicIdentity: ${pass} passed, ${fail} failed`);
  if (fail) process.exit(1);
}
main().catch(e => { console.error(e); process.exit(1); });

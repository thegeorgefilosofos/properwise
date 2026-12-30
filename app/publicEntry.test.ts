// npx tsx app/publicEntry.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ «ΞΕΚΙΝΑ» ΚΑΘΕ ΣΕΛΙΔΑΣ ΛΕΕΙ ΑΠΟ ΠΟΥ ΗΡΘΕ Ο ΕΠΙΣΚΕΠΤΗΣ ΚΑΙ ΑΝΟΙΓΕΙ ΤΟΝ ΣΩΣΤΟ
// ΛΟΓΑΡΙΑΣΜΟ
// ─────────────────────────────────────────────────────────────────────────
// ΤΑ ΔΥΟ ΠΕΡΙΣΤΑΤΙΚΑ (έλεγχος χωνιού, 26/12/2026).
//   1. Το κουμπί της κεφαλίδας και ο σύνδεσμος του υποσέλιδου έγραφαν σκέτο
//      «/signup» σε κάθε σελίδα εκτός από αρχική, οδηγούς και τιμές: 173 από
//      τα 239 ανοίγματα της εγγραφής γράφτηκαν ως «άλλο».
//   2. Στη σελίδα των λογιστών το κουμπί της κεφαλίδας άνοιγε εγγραφή
//      ΙΔΙΟΚΤΗΤΗ, ενώ το κουμπί της σελίδας άνοιγε λογαριασμό γραφείου.
// Ελέγχεται το αποδομένο HTML, στις δύο γλώσσες.
// ═══════════════════════════════════════════════════════════════════════════
import { renderToStaticMarkup } from 'react-dom/server';
import { PublicHeader, PublicFooter, SIGNUP_FIRM, FIRM_CTA } from './PublicChrome';
import { SIGNUP_ENTRIES, signupEntry } from '@/lib/analytics/signupEntry';
import { accountKindFromParam } from '@/lib/auth/accountKind';
import { TOOLS_HUB } from '@/lib/core/publicTools';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, extra = '') => { if (cond) pass++; else { fail++; console.error(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); } };

const hrefs = (html: string) => [...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(m => m[1].replace(/&amp;/g, '&'));
const signups = (html: string) => hrefs(html).filter(h => /^\/(en\/)?signup(\?|$)/.test(h));
const header = (p: NonNullable<Parameters<typeof PublicHeader>[0]>) => renderToStaticMarkup(PublicHeader(p));
const footer = (p: NonNullable<Parameters<typeof PublicFooter>[0]>) => renderToStaticMarkup(PublicFooter(p));
const entryOf = (h: string) => signupEntry(h.slice(h.indexOf('?')));

// ── 1. ΤΟ ΣΗΜΕΙΟ ΕΙΣΟΔΟΥ ─────────────────────────────────────────────────────
for (const locale of ['el', 'en'] as const) {
  for (const entry of SIGNUP_ENTRIES.filter(e => e !== 'other')) {
    const h = signups(header({ locale, entry }));
    ok(`${locale}: η κεφαλίδα γράφει «${entry}»`, h.length === 1 && entryOf(h[0]) === entry, h.join(' '));
    const f = signups(footer({ locale, entry }));
    ok(`${locale}: το υποσέλιδο γράφει «${entry}»`, f.length === 1 && entryOf(f[0]) === entry, f.join(' '));
  }
  // Η γραμμή της κεφαλίδας δίνει μόνη της το σημείο εισόδου όπου υπάρχει.
  ok(`${locale}: οδηγοί → guide`, entryOf(signups(header({ locale, current: 'odigos' }))[0]) === 'guide');
  ok(`${locale}: τιμές → pricing`, entryOf(signups(header({ locale, current: 'paketa' }))[0]) === 'pricing');
  // Το ρητό όρισμα κερδίζει: η σελίδα υπολογιστή σημειώνει και τη γραμμή «Υπολογισμοί».
  const calc = header({ locale, current: 'ergaleia', entry: 'calculator' });
  ok(`${locale}: υπολογιστής → calculator, με τη γραμμή του σημειωμένη`, entryOf(signups(calc)[0]) === 'calculator' && /aria-current="page"/.test(calc));
  // Στην αρχική η εγγραφή είναι ήδη στη σελίδα: το υποσέλιδο δεν την ξαναγράφει.
  ok(`${locale}: στην αρχική το υποσέλιδο δεν έχει δεύτερη εγγραφή`, signups(footer({ locale, home: true, entry: 'home' })).length === 0);
}
ok('οι υπολογισμοί έχουν σύνδεσμο στην κεφαλίδα', hrefs(header({})).includes(TOOLS_HUB.href) && hrefs(header({ locale: 'en' })).includes('/en/tools'));

// ── 2. Η ΣΕΛΙΔΑ ΤΩΝ ΛΟΓΙΣΤΩΝ ANOΙΓΕΙ ΛΟΓΑΡΙΑΣΜΟ ΓΡΑΦΕΙΟΥ ─────────────────────
ok('ο σύνδεσμος γραφείου ανοίγει τη φόρμα του γραφείου', accountKindFromParam(new URLSearchParams(SIGNUP_FIRM.split('?')[1]).get('kind')) === 'firm');
for (const locale of ['el', 'en'] as const) {
  const html = header({ locale, current: 'logistes' });
  const all = hrefs(html).filter(h => /signup/.test(h));
  ok(`${locale}: στη σελίδα των λογιστών το κουμπί ανοίγει λογαριασμό γραφείου`, all.length === 1 && all[0] === SIGNUP_FIRM, all.join(' '));
  ok(`${locale}: …και το λέει`, html.includes(FIRM_CTA[locale].label));
  ok(`${locale}: …ενώ σε κάθε άλλη σελίδα ανοίγει ο λογαριασμός ιδιοκτήτη`, signups(header({ locale })).every(h => !h.includes('kind=')));
}

console.log(fail === 0 ? `✓ publicEntry: ${pass} έλεγχοι πέρασαν` : `✗ publicEntry: ${fail} απέτυχαν από ${pass + fail}`);
if (fail > 0) process.exit(1);

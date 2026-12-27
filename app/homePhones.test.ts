// npx tsx app/homePhones.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΟΘΟΝΕΣ ΤΗΣ ΑΡΧΙΚΗΣ ΕΙΝΑΙ ΠΡΑΓΜΑΤΙΚΑ ΑΡΧΕΙΑ, ΜΕ ΤΟ ΜΕΓΕΘΟΣ ΠΟΥ ΔΗΛΩΝΕΙ Η ΣΕΛΙΔΑ
// ─────────────────────────────────────────────────────────────────────────
// Η αρχική δείχνει στιγμιότυπα της εφαρμογής (app/HomePhones.tsx). Εδώ κρίνεται
// ότι κάθε εικόνα που ζητά η σελίδα υπάρχει στο public/, σε φωτεινό και σκούρο,
// σε 1x και 2x· ότι οι διαστάσεις της είναι αυτές που γράφει το `width` και το
// `height` (αλλιώς η σελίδα μετατοπίζεται όταν φορτώσει)· ότι φορτώνει όταν
// πλησιάσει στην οθόνη· και ότι καμία δεν ξεπερνά το βάρος που αντέχει η σελίδα.
// ═══════════════════════════════════════════════════════════════════════════
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { HOME_PHONES, HOME_PHONE_SIZE, homePhoneSrc } from './homePhones';
import { HomePhone } from './HomePhones';
import { homeCopy } from './homeCopy';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, extra = '') => { if (cond) pass++; else { fail++; console.error(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); } };

/** Πλάτος και ύψος ενός WebP από την κεφαλίδα του (VP8X, VP8L ή VP8), χωρίς βιβλιοθήκη. */
function webpSize(buf: Buffer): { w: number; h: number } | null {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8X') return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return { w: 1 + (b & 0x3fff), h: 1 + ((b >> 14) & 0x3fff) }; }
  if (kind === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  return null;
}

/** Το ανώτατο βάρος μιας εικόνας: η 2x μιας οθόνης τηλεφώνου, με περιθώριο. */
const MAX_BYTES = 64 * 1024;

for (const name of HOME_PHONES) for (const dark of [false, true]) for (const x2 of [false, true]) {
  const src = homePhoneSrc(name, dark, x2);
  const file = join('public', src);
  ok(`${src}: υπάρχει`, existsSync(file));
  if (!existsSync(file)) continue;
  const size = webpSize(readFileSync(file));
  const k = x2 ? 2 : 1;
  ok(`${src}: ${HOME_PHONE_SIZE.w * k}×${HOME_PHONE_SIZE.h * k}`, !!size && size.w === HOME_PHONE_SIZE.w * k && size.h === HOME_PHONE_SIZE.h * k, JSON.stringify(size));
  ok(`${src}: έως ${MAX_BYTES / 1024} KB`, statSync(file).size <= MAX_BYTES, `${Math.round(statSync(file).size / 1024)} KB`);
}

// Η εικόνα όπως τη γράφει η σελίδα.
{
  const html = renderToStaticMarkup(HomePhone({ name: 'overview', alt: 'Η Επισκόπηση' }));
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map(m => m[0]);
  ok('δύο εικόνες, μία ανά θέμα', imgs.length === 2 && /hp-light/.test(imgs[0]) && /hp-dark/.test(imgs[1]));
  ok('ρητό πλάτος και ύψος', imgs.every(i => i.includes(`width="${HOME_PHONE_SIZE.w}"`) && i.includes(`height="${HOME_PHONE_SIZE.h}"`)));
  ok('φορτώνει όταν πλησιάσει στην οθόνη', imgs.every(i => i.includes('loading="lazy"') && i.includes('decoding="async"')));
  ok('1x και 2x', imgs.every(i => / 1x, [^"]*@2x\.webp 2x"/.test(i)));
  ok('η περιγραφή λέγεται μία φορά', imgs[0].includes('alt="Η Επισκόπηση"') && imgs[1].includes('alt=""') && imgs[1].includes('aria-hidden="true"'));
}

// Κάθε οθόνη που ζητά το κείμενο της αρχικής υπάρχει, στις δύο γλώσσες, με περιγραφή.
for (const locale of ['el', 'en'] as const) {
  const c = homeCopy(locale);
  ok(`${locale}: τρεις οθόνες της εφαρμογής`, c.panel.shots.length === 3 && c.panel.shots.every(s => (HOME_PHONES as readonly string[]).includes(s.name)));
  ok(`${locale}: κάθε οθόνη έχει περιγραφή, τίτλο και πρόταση`, c.panel.shots.every(s => s.alt.length > 30 && s.t.length > 2 && /[.]$/.test(s.d)));
  ok(`${locale}: η σελίδα λέει ότι τα δεδομένα είναι δείγμα`, /δείγμα|sample/.test(c.panel.note));
  ok(`${locale}: η Νόα δεν λέγεται «βοηθός»`, !/βοηθ|assistant/i.test(JSON.stringify(c.panel)));
}
const landing = readFileSync('app/HomeLanding.tsx', 'utf8');
ok('η ενότητα του λογιστή δείχνει την οθόνη «Λογιστική»', landing.includes('<HomePhone name="accounting" alt={c.accountant.screen} />'));
ok('καμία ζωγραφισμένη οθόνη στην αρχική', !/AppPanel|AccountantScreen|<Phone\b/.test(landing));

console.log(fail === 0 ? `✓ homePhones: ${pass} έλεγχοι πέρασαν` : `✗ homePhones: ${fail} απέτυχαν από ${pass + fail}`);
if (fail > 0) process.exit(1);

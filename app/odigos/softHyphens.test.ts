// npx tsx app/odigos/softHyphens.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΝΕΝΑ ΜΑΛΑΚΟ ΕΝΩΤΙΚΟ (U+00AD) ΣΤΟ ΚΕΙΜΕΝΟ ΤΩΝ ΟΔΗΓΩΝ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (13.10.2026). Το HTML κάθε οδηγού είχε 285 ως 1.080 μαλακά
// ενωτικά μέσα στις λέξεις («αν\u00ADθε\u00ADκτι\u00ADκό\u00ADτη\u00ADτας») και ο κόμβος /odigos 12. Δεν
// φαίνονταν: οι οδηγοί στοιχίζονται αριστερά με `hyphens: none` από τις
// 07.10.2026. Ζούσαν όμως στο κείμενο: η αντιγραφή έφερνε τη λέξη με αόρατους
// χαρακτήρες και η αναζήτηση φράσης δεν έβρισκε ό,τι έβλεπε ο αναγνώστης. Δύο
// πηγές τα έβαζαν: το `hy()` στην απόδοση (`GuideMain`, `GuideSources`, η
// εισαγωγή του κόμβου) και ο στοιχειοθέτης στον περιηγητή (lib/ui/typeset.ts,
// από το components/JustifyPolish.tsx σε κάθε `main`).
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ.
//   1. Κάθε οδηγός του καταλόγου και ο κόμβος, αποδομένοι: κανένα U+00AD.
//   2. Το `main` τους φορά `data-nohy` και ο στοιχειοθέτης το σέβεται. Αλλιώς τα
//      ενωτικά ξαναμπαίνουν στο DOM μετά τη φόρτωση, όπου η απόδοση εδώ δεν φτάνει.
//   3. Ο καθαριστής της αντιγραφής στη ρίζα γράφει το ενωτικό ως διαφυγή, όχι
//      ως χαρακτήρα, ώστε το HTML της σελίδας να μην έχει κανένα.
//   4. Ο συλλαβισμός μένει δουλειά του περιηγητή: `lang="el"` στη ρίζα και
//      `hyphens: auto` με αριστερή στοίχιση στη στήλη του οδηγού.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readFileSync } from 'node:fs';
import { hy, refsOnly } from '@/components/Hyphen';
import { GUIDES } from './guides';
import { localeOfPath } from '@/lib/i18n/locale';

const SHY = '\u00AD';
const SHY_ENTITY = /&shy;|&#173;|&#x0*ad;/i;

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

/** Πού βρίσκεται το πρώτο ενωτικό, για να λέει η αποτυχία τι να ψάξεις. */
function around(html: string): string {
  const i = html.indexOf(SHY);
  return i < 0 ? '' : ` — «${html.slice(Math.max(0, i - 40), i + 20).split(/<[^>]+>/).join(' ').replace(SHY, '[U+00AD]')}»`;
}

async function main() {
  // Ο ΕΛΕΓΧΟΣ ΒΛΕΠΕΙ ΟΝΤΩΣ ΤΑ ΕΝΩΤΙΚΑ. Χωρίς αυτό, ένα λάθος στη σταθερά θα
  // περνούσε κάθε σελίδα ως «καθαρή».
  ok('το `hy()` βάζει ακόμη μαλακά ενωτικά (ο έλεγχος δεν είναι κενός)',
    renderToStaticMarkup(createElement('p', null, hy('Το τέλος ανθεκτικότητας στην κλιματική κρίση.'))).includes(SHY));

  // ── ΚΑΙ ΣΤΟΝ ΠΙΝΑΚΑ ΟΙ ΠΑΡΑΠΟΜΠΕΣ ΔΕΝ ΣΠΑΝΕ (22/12/2026) ───────────────────
  // Το `table` περνούσε άθικτο: «·» στην άκρη γραμμής στις κεφαλίδες γραμμών
  // και εύρη ημερομηνιών χωρισμένα μετά την παύλα. Μόνο `bindRefs`, χωρίς
  // ενωτικά ούτε δέσιμο μικρών λέξεων.
  const tbl = renderToStaticMarkup(createElement('div', null, refsOnly(
    createElement('table', null, createElement('tbody', null, createElement('tr', null,
      createElement('th', null, 'Ιδιοκτήτης · Ημερομηνία του νόμου'),
      createElement('td', null, '01/07/2026–31/12/2026 και η δόση')))))));
  ok('πίνακας: η «·» δεμένη με την προηγούμενη λέξη', tbl.includes('Ιδιοκτήτης\u00a0· Ημερομηνία'));
  ok('πίνακας: το εύρος δεν σπάει μετά την παύλα', tbl.includes('–\u206031/12/2026'));
  ok('πίνακας: καμία μικρή λέξη δεμένη (η στήλη τυλίγεται στα κενά της)', tbl.includes('και η δόση'));
  ok('πίνακας: κανένα μαλακό ενωτικό', !tbl.includes(SHY));

  // ── ΚΑΙ ΣΤΟΝ ΣΥΝΔΕΣΜΟ Η ΠΑΡΑΠΟΜΠΗ ΔΕΝ ΣΠΑΕΙ (23/12/2026) ───────────────────
  // Ο σύνδεσμος περνούσε άθικτος: «(ΦΕΚ Α΄ 198/11.11.2025)» μέσα σε <a> στις πηγές
  // έμενε μόνο του στην τελευταία γραμμή στα 320. Μόνο `bindRefs`: ούτε ενωτικά
  // ούτε δέσιμο μικρών λέξεων, ούτε στο `hy()`.
  for (const [name, wrap] of [['refsOnly', refsOnly], ['hy', hy]] as const) {
    const link = renderToStaticMarkup(createElement('div', null, wrap(
      createElement('li', null, 'Κλίμακα: ', createElement('a', { href: '/x' }, 'ν. 5246/2025 (ΦΕΚ Α΄ 198/11.11.2025)'), '.'))));
    ok(`σύνδεσμος (${name}): η παραπομπή δεμένη`, link.includes('ΦΕΚ\u00a0Α΄\u00a0198/11.11.2025'));
    ok(`σύνδεσμος (${name}): κανένα μαλακό ενωτικό μέσα στον σύνδεσμο`, !/<a[^>]*>[^<]*\u00ad/.test(link));
  }

  // Και ο κόμβος των εργαλείων (27.10.2026): ίδια σύνθεση (app/HubParts.tsx), ίδιος κανόνας.
  const routes = [{ href: '/odigos', file: './page' }, { href: '/ergaleia', file: '../ergaleia/page' },
    // Οι οδηγοί χωρίς page.tsx αποδίδονται από τον διανομέα του /en: το
    // `view.tsx` του φακέλου τους (app/odigos/GuideDoc.tsx, 22/12/2026).
    ...GUIDES.map(g => {
      const dir = `.${g.href.slice('/odigos'.length)}`;
      return { href: g.href, file: existsSync(`app/odigos/${dir.slice(2)}/page.tsx`) ? `${dir}/page` : `${dir}/view` };
    })];
  let seen = 0;
  for (const r of routes) {
    const mod = await import(r.file) as { default: () => ReactElement };
    const html = renderToStaticMarkup(createElement(mod.default));
    seen++;
    const n = html.split(SHY).length - 1;
    ok(`${r.href}: κανένα U+00AD στο HTML (βρέθηκαν ${n})${around(html)}`, n === 0);
    ok(`${r.href}: κανένα &shy; ως οντότητα`, !SHY_ENTITY.test(html));
    ok(`${r.href}: το <main> φορά data-nohy, ώστε να μη συλλαβίσει ο στοιχειοθέτης`, /<main\b[^>]*\bdata-nohy=/.test(html));
  }
  ok(`αποδόθηκαν όλοι οι οδηγοί και οι δύο κόμβοι (${seen} από ${GUIDES.length + 2})`, seen === GUIDES.length + 2);

  // ── Ο ΣΤΟΙΧΕΙΟΘΕΤΗΣ ΣΕΒΕΤΑΙ ΤΟ data-nohy ───────────────────────────────────
  const typeset = readFileSync('lib/ui/typeset.ts', 'utf8');
  const skip = /const SKIP = '([^']*)'/.exec(typeset)?.[1] ?? '';
  ok('ο στοιχειοθέτης παραλείπει ό,τι είναι μέσα σε [data-nohy]', skip.split(',').includes('[data-nohy]'));
  ok('και το κρίνει για το μπλοκ (SKIP_BLOCK από SKIP)', /const SKIP_BLOCK = SKIP\b/.test(typeset) && /el\.closest\(SKIP_BLOCK\)/.test(typeset));

  // ── ΟΥΤΕ ΣΤΟ ΣΕΝΑΡΙΟ ΤΗΣ ΡΙΖΑΣ ─────────────────────────────────────────────
  // Ο καθαριστής της αντιγραφής (app/layout.tsx) μπαίνει σε ΚΑΘΕ σελίδα. Με
  // `\u00AD` στο template literal κουβαλούσε τον ίδιο τον χαρακτήρα: τέσσερα
  // U+00AD στο HTML κάθε οδηγού, που η απόδοση της σελίδας εδώ δεν βλέπει.
  // Τα σενάρια του <head> ζουν στο app/headScripts.ts από τις 26/12/2026.
  const layout = readFileSync('app/layout.tsx', 'utf8');
  const headScripts = readFileSync('app/headScripts.ts', 'utf8');
  const copyScript = /const copyPlainScript = `([\s\S]*?)`;/.exec(headScripts)?.[1] ?? '';
  ok('ο καθαριστής της αντιγραφής βρέθηκε στη ρίζα', copyScript.includes("addEventListener('copy'"));
  ok('και γράφει το ενωτικό ως διαφυγή (\\u00AD), όχι ως χαρακτήρα',
    !copyScript.includes(SHY) && !/(^|[^\\])\\u00AD/i.test(copyScript));

  // ── Ο ΣΥΛΛΑΒΙΣΜΟΣ ΤΟΝ ΚΑΝΕΙ Ο ΠΕΡΙΗΓΗΤΗΣ ──────────────────────────────────
  // Η γλώσσα της ρίζας έρχεται από τη διαδρομή (lib/i18n/locale.ts): «el» σε
  // κάθε ελληνική σελίδα, «en» μόνο κάτω από το /en.
  ok('η ρίζα δηλώνει lang="el" στις ελληνικές σελίδες',
    /<html\b[^>]*\blang="el"/.test(layout)
    // Το `<html lang>` το γράφει το HtmlRoot από τη διαδρομή (app/HtmlRoot.tsx).
    || (/<HtmlRoot>/.test(layout) && /<html lang=\{docLocale\(path\)\}/.test(readFileSync('app/HtmlRoot.tsx', 'utf8')) && localeOfPath('/odigos/x') === 'el' && localeOfPath('/en/_odigos/x') === 'el'));
  const css = readFileSync('app/globals.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const prose = /\.gd \.lg-p, \.gd \.lg-ul li \{([^}]*hyphens[^}]*)\}/.exec(css)?.[1] ?? '';
  ok('η στήλη του οδηγού συλλαβίζεται από τον περιηγητή (hyphens: auto)', /hyphens\s*:\s*auto/.test(prose));
  // Πέρα πέρα χωρίς ελληνικό λεξικό (Firefox, Safari) ανοίγει ποτάμια λευκού.
  ok('στο κινητό στοιχίζεται αριστερά', /text-align\s*:\s*start/.test(prose) && !/justify/.test(prose));
  // ΠΕΡΑ ΠΕΡΑ ΑΠΟ ΤΗΝ ΤΑΜΠΛΕΤΑ: ΜΕΤΡΗΘΗΚΕ ΚΑΙ ΔΕΝ ΜΠΗΚΕ (22/12/2026, βλ. app/globals.css,
  // «ΠΟΙΟΤΗΤΑ ΟΔΗΓΩΝ», 1). Στον οδηγό 20–23% των κενών άνοιγαν πάνω από 0,6em
  // αντί για 1–2% με αριστερή στοίχιση. Το σώμα το κρατά αριστερά ο κανόνας
  // `!important` του `.pf-read`· η σύντομη απάντηση δεν είναι στη λίστα του,
  // άρα κανένας κανόνας δεν πρέπει να τη στοιχίζει πλήρως.
  ok('το σώμα του οδηγού μένει αριστερά σε κάθε πλάτος (.pf-read, !important)',
    /\.pf-read :is\(\.lg-p, \.lg-ul li, \.lg-just, \.po-just, \.lg-lede p, \.lg-note\) \{ text-align: left !important;/.test(css));
  const quickJustified = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)]
    .filter(([, sel, body]) => /gd-quick-p/.test(sel) && /text-align\s*:\s*justify/.test(body));
  ok(`η σύντομη απάντηση δεν στοιχίζεται πλήρως (${quickJustified.map(m => m[1].trim()).join(' | ')})`, quickJustified.length === 0);

  console.log(fail ? `✗ softHyphens: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ softHyphens: ${pass} έλεγχοι πέρασαν`);
  if (fail) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });

// npx tsx app/answerFirst.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ ΧΩΡΑΕΙ ΣΕ ΑΠΟΣΠΑΣΜΑ (έλεγχος SEO, AEO και AIO 23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΕΥΡΗΜΑ, ΜΕΤΡΗΜΕΝΟ ΣΤΗΝ ΠΑΡΑΓΩΓΗ. Η «Σύντομη απάντηση» είναι το κομμάτι που
// παραθέτει αυτούσιο μια μηχανή απαντήσεων (απόσπασμα της Google, AI Overview,
// ChatGPT, Perplexity). Οι 19 οδηγοί, οι 13 αγγλικοί και οι 20 υπολογιστές
// έπεφταν από 42 έως 60 λέξεις. Ο κόμβος /thema/enfia έβγαζε 88: ορισμό, τύπο,
// μείωση, δόσεις και ελάχιστη δόση σε ένα μπλοκ, μακρύτερο από όσο κρατά ένα
// απόσπασμα. Οι κόμβοι δεν είχαν κανένα όριο, γι' αυτό ξέφυγε.
//
// Ο ΚΑΝΟΝΑΣ. Κάθε σύντομη απάντηση οδηγού, αγγλικού οδηγού και κόμβου θέματος
// έχει από 40 έως 60 λέξεις, μετρημένες στο HTML που αποδίδεται, με τους
// αριθμούς της μηχανής μέσα. Λιγότερες δεν αρκούν για αυτοτελή απάντηση,
// περισσότερες δεν παρατίθενται ολόκληρες.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { HUBS } from './thema/hubs';
import { HubPage } from './thema/HubPage';

const ANSWER_WORDS = { min: 40, max: 60 } as const;

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

/**
 * Το ορατό κείμενο ενός κομματιού HTML, διαβασμένο χαρακτήρα προς χαρακτήρα:
 * ό,τι είναι μέσα σε ετικέτα δεν περνά ποτέ στην έξοδο, άρα δεν μένει μισή
 * ετικέτα όπως με ένα πέρασμα κανονικής έκφρασης. Οντότητα: ένας χαρακτήρας
 * (το αδιάσπαστο κενό, κενό), γιατί εδώ μετράμε λέξεις, δεν αποδίδουμε.
 */
function visibleText(fragment: string): string {
  let out = '';
  let inTag = false;
  for (let i = 0; i < fragment.length; i++) {
    const c = fragment[i];
    if (inTag) { if (c === '>') inTag = false; continue; }
    if (c === '<') { inTag = true; continue; }
    if (c === '&') {
      const end = fragment.indexOf(';', i);
      if (end > i && end - i <= 10) {
        const name = fragment.slice(i + 1, end);
        out += name === 'nbsp' || name === '#160' ? ' ' : 'x';
        i = end;
        continue;
      }
    }
    out += c === '\u00a0' ? ' ' : c;
  }
  return out.split(/\s+/).filter(Boolean).join(' ');
}

/** Το κείμενο της σύντομης απάντησης σε αποδοσμένο HTML, χωρίς ετικέτες και οντότητες. */
function quickAnswerText(html: string): string | null {
  const start = html.indexOf('class="gd-quick-p"');
  if (start < 0) return null;
  const open = html.indexOf('>', start);
  const close = html.indexOf('</p>', open);
  if (open < 0 || close < 0) return null;
  return visibleText(html.slice(open + 1, close));
}

/** Οι λέξεις όπως τις μετρά ένας αναγνώστης: ό,τι χωρίζει κενό. */
const wordCount = (s: string): number => s.split(' ').filter(Boolean).length;

// ── Ο ΜΕΤΡΗΤΗΣ ΜΕΤΡΑ ΣΩΣΤΑ ──────────────────────────────────────────────────
ok('μετρά λέξεις χωρίς ετικέτες', quickAnswerText('<p class="gd-quick-p">Ο <b>ΕΝΦΙΑ</b>&nbsp;είναι φόρος.</p>') === 'Ο ΕΝΦΙΑ είναι φόρος.');
ok('τέσσερις λέξεις', wordCount('Ο ΕΝΦΙΑ είναι φόρος.') === 4);
ok('χωρίς απάντηση: null', quickAnswerText('<p>τίποτα</p>') === null);

async function main() {
  const pages: { name: string; html: string }[] = [];

  // Οι κόμβοι θέματος.
  for (const h of HUBS) pages.push({ name: `/thema/${h.slug}`, html: renderToStaticMarkup(createElement(HubPage, { hub: h })) });

  // Οι οδηγοί, ελληνικοί και αγγλικοί: κάθε `view.tsx` του φακέλου τους.
  const dirs = ['app/odigos', 'app/en/guides'];
  for (const dir of dirs) {
    for (const slug of readdirSync(dir)) {
      const file = join(dir, slug, 'view.tsx');
      if (!existsSync(file)) continue;
      const mod = await import('./' + file.slice('app/'.length)) as { default: ComponentType };
      pages.push({ name: `${dir}/${slug}`, html: renderToStaticMarkup(createElement(mod.default)) });
    }
  }

  ok('βρέθηκαν οδηγοί και κόμβοι', pages.length >= 30);
  for (const p of pages) {
    const text = quickAnswerText(p.html);
    ok(`${p.name}: έχει σύντομη απάντηση`, text !== null);
    if (text === null) continue;
    const n = wordCount(text);
    ok(`${p.name}: ${n} λέξεις στη σύντομη απάντηση, όριο ${ANSWER_WORDS.min} έως ${ANSWER_WORDS.max}`,
      n >= ANSWER_WORDS.min && n <= ANSWER_WORDS.max);
  }

  console.log(`answerFirst: ${pass} ok, ${fail} λάθη`);
  if (fail) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });

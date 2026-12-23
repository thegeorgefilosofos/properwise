// npx tsx app/robots.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΝΕΝΑΣ ΣΑΡΩΤΗΣ ΑΝΑΖΗΤΗΣΗΣ Ή ΑΠΑΝΤΗΣΕΩΝ ΔΕΝ ΚΛΕΙΝΕΤΑΙ ΕΞΩ (23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΜΕΤΡΗΘΗΚΕ. Στην παραγωγή (23/12/2026) ο οδηγός ΕΝΦΙΑ απαντά 200 σε
// Googlebot, bingbot, OAI-SearchBot, PerplexityBot και ClaudeBot· το robots.txt
// έχει μία ομάδα `*` που επιτρέπει τα πάντα εκτός από το /dashboard.
//
// ΤΙ ΦΥΛΑΕΙ. Ο σαρωτής διαβάζει ΜΟΝΟ την πιο συγκεκριμένη ομάδα που τον ονομάζει
// (RFC 9309, 2.2.1): μόλις μπει ομάδα «User-Agent: OAI-SearchBot» με άλλους
// κανόνες, η ομάδα `*` παύει να ισχύει γι' αυτόν. Ο έλεγχος στο
// app/siteCatalog.test.ts κοιτά μόνο την `*` και δεν θα το έβλεπε.
//
// ΜΟΝΟ ΟΙ ΣΑΡΩΤΕΣ ΑΝΑΖΗΤΗΣΗΣ ΚΑΙ ΑΠΑΝΤΗΣΕΩΝ. Αυτοί αποφασίζουν αν το properwise.gr
// εμφανίζεται και παρατίθεται (Google, Bing που τροφοδοτεί και την αναζήτηση του
// ChatGPT, OAI-SearchBot, Claude-SearchBot, Perplexity). Οι σαρωτές εκπαίδευσης
// (GPTBot, ClaudeBot, Google-Extended) ΔΕΝ ελέγχονται εδώ: αν θα κλειστούν είναι
// απόφαση του ιδιοκτήτη (skill seo-ai) και δεν αλλάζει την αναζήτηση.
// ═══════════════════════════════════════════════════════════════════════════
import robots from './robots';
import sitemap from './sitemap';
import { SITE } from '@/lib/core/site';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, extra = '') => { if (c) pass++; else { fail++; console.error(`✗ ${n}${extra ? ' — ' + extra : ''}`); } };

type Rule = { userAgent?: string | string[]; allow?: string | string[]; disallow?: string | string[] };
const list = (v: string | string[] | undefined): string[] => v === undefined ? [] : Array.isArray(v) ? v : [v];

/** Η ομάδα που διαβάζει ένας σαρωτής: αυτή που τον ονομάζει, αλλιώς η `*` (RFC 9309, 2.2.1). */
function groupFor(rules: Rule[], ua: string): Rule[] {
  const named = rules.filter(r => list(r.userAgent).some(u => u.toLowerCase() === ua.toLowerCase()));
  return named.length ? named : rules.filter(r => list(r.userAgent).includes('*'));
}

/** Επιτρέπεται η διαδρομή; Κερδίζει ο μακρύτερος κανόνας, σε ισοπαλία το allow (RFC 9309, 2.2.2). */
function allowed(group: Rule[], path: string): boolean {
  let best: { len: number; allow: boolean } | null = null;
  for (const r of group) {
    for (const [pats, allow] of [[list(r.allow), true], [list(r.disallow), false]] as const) {
      for (const p of pats) {
        if (p === '' || !path.startsWith(p)) continue;
        if (!best || p.length > best.len || (p.length === best.len && allow)) best = { len: p.length, allow };
      }
    }
  }
  return best ? best.allow : true;
}

// ── Ο ΜΕΤΡΗΤΗΣ ΚΑΝΟΝΩΝ ΜΕΤΡΑ ΣΩΣΤΑ ──────────────────────────────────────────
const sample: Rule[] = [{ userAgent: '*', allow: '/', disallow: ['/dashboard'] }, { userAgent: 'OAI-SearchBot', disallow: '/' }];
ok('η ομάδα που ονομάζει τον σαρωτή υπερισχύει της *', !allowed(groupFor(sample, 'OAI-SearchBot'), '/odigos/x'));
ok('χωρίς ονομαστική ομάδα ισχύει η *', allowed(groupFor(sample, 'Googlebot'), '/odigos/x'));
ok('ο μακρύτερος κανόνας κερδίζει', !allowed(groupFor(sample, 'Googlebot'), '/dashboard/x'));

// ── ΤΟ ΠΡΑΓΜΑΤΙΚΟ robots.txt ────────────────────────────────────────────────
const SEARCH_AND_ANSWER_BOTS = [
  'Googlebot', 'Bingbot', 'Applebot', 'DuckDuckBot',
  'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User',
];
const r = robots();
const rules = (Array.isArray(r.rules) ? r.rules : [r.rules]) as Rule[];
const paths = sitemap().map(row => row.url.slice(SITE.length) || '/');
ok('ο χάρτης έχει διευθύνσεις', paths.length > 20, String(paths.length));
ok('το robots.txt δείχνει τον χάρτη', list(r.sitemap as string | string[] | undefined).includes(`${SITE}/sitemap.xml`));

for (const ua of SEARCH_AND_ANSWER_BOTS) {
  const g = groupFor(rules, ua);
  const blocked = paths.filter(p => !allowed(g, p));
  ok(`${ua}: διαβάζει κάθε σελίδα του χάρτη`, blocked.length === 0, blocked.slice(0, 3).join(', '));
  ok(`${ua}: ο πίνακας μένει κλειστός`, !allowed(g, '/dashboard'));
}

console.log(fail ? `✗ robots: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ robots: ${pass} έλεγχοι πέρασαν`);
if (fail) process.exit(1);

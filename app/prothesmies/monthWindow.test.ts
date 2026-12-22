// npx tsx app/prothesmies/monthWindow.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΑΓΙΔΑ ΑΝΙΧΝΕΥΣΗΣ ΤΩΝ ΜΗΝΩΝ (έλεγχος SEO 22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η σελίδα /prothesmies/yyyy-mm δεχόταν κάθε μήνα με προθεσμία από 2000-01 ως
// 2100-12 και ο σύνδεσμος «Επόμενος μήνας» έδενε τον έναν με τον άλλον. Μια
// ανίχνευση από την αρχική βρήκε 1.212 μήνες, 889 από αυτούς στο ευρετήριο με
// δικό τους canonical: σχεδόν ίδιες σελίδες που προβάλλουν τους σημερινούς
// κανόνες σε χρονιές που κανείς δεν έλεγξε.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΣΤΗΝ ΙΔΙΑ ΤΗ ΣΕΛΙΔΑ (generateMetadata και Page):
//   1. Μήνας μετά το παράθυρο του χάρτη (τρέχων και έντεκα μπροστά) δίνει 404,
//      όπως ο μήνας χωρίς προθεσμία: ο χάρτης και ο κατάλογος δεν τον ξέρουν.
//   2. Ο τελευταίος μήνας του παραθύρου ανοίγει, αλλά δεν δείχνει «Επόμενος
//      μήνας» έξω από το παράθυρο.
//   3. Κάθε μήνας του χάρτη ανοίγει χωρίς `noindex` (ο χάρτης δεν υπόσχεται 404).
//   4. Ο περασμένος μήνας μέσα στο παράθυρο ανοίγει, `noindex, follow`.
//
// ΚΑΙ ΤΟ ΟΡΙΟ ΠΙΣΩ (έλεγχος SEO 22/12/2026, δεύτερος γύρος). Ο «Προηγούμενος
// μήνας» έδενε ακόμη 323 περασμένους μήνες ως το 2000-01, εκτός ευρετηρίου αλλά
// ανιχνεύσιμους. Τώρα ανοίγουν οι δώδεκα μήνες πριν από τον τρέχοντα, συμμετρικά
// με τους δώδεκα μπροστά:
//   5. Μήνας πριν από το παράθυρο δίνει 404, χωρίς μεταδεδομένα.
//   6. Ο πρώτος μήνας του παραθύρου ανοίγει χωρίς «Προηγούμενος μήνας».
//   7. Κάθε μήνας του παραθύρου: στο ευρετήριο ακριβώς όταν είναι στον χάρτη,
//      και κάθε σύνδεσμός του σε μήνα οδηγεί σε μήνα που ανοίγει.
//   8. Η πλοήγηση έχει μόνο συνδέσμους: κανένα κενό στοιχείο στη θέση της
//      πλευράς που λείπει.
// ═══════════════════════════════════════════════════════════════════════════
import { renderToStaticMarkup } from 'react-dom/server';
import { athensToday } from '@/lib/core/time';
import { shiftMonth, monthKeyOf, upcomingMonths, deadlinesOfMonth } from '@/lib/seo/prothesmies';
import * as monthPage from './[mina]/page';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, extra = '') => {
  if (cond) pass++;
  else { fail++; console.log(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); }
};

const params = (mina: string) => ({ params: Promise.resolve({ mina }) });

/**
 * Οι σύνδεσμοι σε σελίδα μήνα, από τα χαρακτηριστικά της ετικέτας `<a>`: ο μήνας
 * από το `href`, η κατεύθυνση από το `rel` (`prev` ή `next`). Κανένα σβήσιμο
 * ετικετών: ο έλεγχος κοιτά ακριβώς τα χαρακτηριστικά που ισχυρίζεται.
 */
const monthLinks = (html: string) => [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].flatMap(x => {
  const month = /\bhref="\/prothesmies\/(\d{4}-\d{2})"/.exec(x[1])?.[1];
  return month ? [{ month, rel: /\brel="([^"]*)"/.exec(x[1])?.[1] ?? '', inner: x[2] }] : [];
});
/** Ο μήνας του «Προηγούμενος» (`prev`) ή του «Επόμενος» (`next`), αν υπάρχει. */
const linkTo = (html: string, rel: 'prev' | 'next') => monthLinks(html).find(l => l.rel === rel)?.month;
/** Η ετικέτα που ακούει ο αναγνώστης οθόνης: «Προηγούμενος μήνας:» ή «Επόμενος μήνας:». */
const SPOKEN = { prev: 'Προηγούμενος<span class="sr-only"> μήνας:</span>', next: 'Επόμενος<span class="sr-only"> μήνας:</span>' } as const;
const spoken = (html: string, rel: 'prev' | 'next') => monthLinks(html).filter(l => l.rel === rel).every(l => l.inner.includes(SPOKEN[rel]));

/** `notFound()` του Next ρίχνει σφάλμα με digest «NEXT_HTTP_ERROR_FALLBACK;404». */
async function is404(mina: string): Promise<boolean> {
  try {
    const el = await monthPage.default(params(mina));
    renderToStaticMarkup(el);
    return false;
  } catch (e) {
    return String((e as { digest?: string }).digest ?? '').endsWith(';404');
  }
}

async function main() {
  const today = athensToday();
  const current = monthKeyOf(today);
  const windowEnd = shiftMonth(current, 11);
  const sitemapMonths = upcomingMonths(today);

  // ── 1. Μετά το παράθυρο: 404 ─────────────────────────────────────────────────
  for (const m of ['2099-12', '2100-12', shiftMonth(windowEnd, 1), shiftMonth(windowEnd, 13)]) {
    ok(`${m}: έχει προθεσμίες στο ημερολόγιο (αλλιώς ο έλεγχος δεν λέει τίποτα)`, deadlinesOfMonth(m).length > 0);
    ok(`${m}: μετά το παράθυρο (${windowEnd}) δίνει 404`, await is404(m));
    const meta = await monthPage.generateMetadata(params(m));
    ok(`${m}: χωρίς μεταδεδομένα σελίδας (ούτε canonical)`, !meta.alternates?.canonical, JSON.stringify(meta.alternates));
  }

  // ── 2. Ο τελευταίος μήνας του παραθύρου: κανένα «Επόμενος» έξω από αυτό ───────
  const last = sitemapMonths.at(-1)!;
  ok(`ο τελευταίος μήνας του χάρτη (${last}) ανοίγει`, !(await is404(last)));
  const html = renderToStaticMarkup(await monthPage.default(params(last)));
  const linked = [...html.matchAll(/href="\/prothesmies\/(\d{4}-\d{2})"/g)].map(x => x[1]);
  const beyond = linked.filter(m => m > windowEnd);
  ok(`${last}: κανένας σύνδεσμος σε μήνα μετά το ${windowEnd}`, beyond.length === 0, beyond.join(', '));
  ok(`${last}: χωρίς «Επόμενος μήνας»`, linkTo(html, 'next') === undefined);
  ok(`${last}: με «Προηγούμενος μήνας» τον ${shiftMonth(last, -1)}`, linkTo(html, 'prev') === shiftMonth(last, -1));

  // ── 3. Κάθε μήνας του χάρτη ανοίγει και ευρετηριάζεται ────────────────────────
  for (const m of sitemapMonths) {
    ok(`${m}: του χάρτη, ανοίγει`, !(await is404(m)));
    const meta = await monthPage.generateMetadata(params(m));
    const robots = meta.robots as { index?: boolean } | undefined;
    ok(`${m}: του χάρτη, χωρίς noindex`, robots?.index !== false);
  }
  // Και μέσα στο παράθυρο ο «Επόμενος» δείχνει μόνο μήνες που ανοίγουν.
  for (const m of sitemapMonths) {
    const h = renderToStaticMarkup(await monthPage.default(params(m)));
    const next = linkTo(h, 'next');
    ok(`${m}: οι κάρτες λένε «Προηγούμενος μήνας:» και «Επόμενος μήνας:» στον αναγνώστη οθόνης`, spoken(h, 'prev') && spoken(h, 'next'));
    if (next) ok(`${m}: ο «Επόμενος» (${next}) είναι ο επόμενος μήνας του χάρτη`, next === shiftMonth(m, 1) && sitemapMonths.includes(next));
    else ok(`${m}: χωρίς «Επόμενος» μόνο ο τελευταίος μήνας του χάρτη`, m === last);
  }

  // ── 4. Ο περασμένος μήνας μέσα στο παράθυρο: ανοίγει, εκτός ευρετηρίου ─────────
  const past = shiftMonth(current, -2);
  if (deadlinesOfMonth(past).length) {
    ok(`${past}: περασμένος, ανοίγει`, !(await is404(past)));
    const meta = await monthPage.generateMetadata(params(past));
    ok(`${past}: περασμένος, noindex`, (meta.robots as { index?: boolean } | undefined)?.index === false);
  }

  // ── 5. Πριν από το παράθυρο: 404 ────────────────────────────────────────────
  const windowStart = shiftMonth(current, -12);
  for (const m of ['2000-01', '2010-06', shiftMonth(windowStart, -1), shiftMonth(windowStart, -13)]) {
    ok(`${m}: έχει προθεσμίες στο ημερολόγιο (αλλιώς ο έλεγχος δεν λέει τίποτα)`, deadlinesOfMonth(m).length > 0);
    ok(`${m}: πριν από το παράθυρο (${windowStart}) δίνει 404`, await is404(m));
    const meta = await monthPage.generateMetadata(params(m));
    ok(`${m}: χωρίς μεταδεδομένα σελίδας (ούτε canonical)`, !meta.alternates?.canonical && !meta.title, String(meta.title ?? ''));
  }

  // ── 6. Ο πρώτος μήνας του παραθύρου: κανένα «Προηγούμενος» ───────────────────
  ok(`ο πρώτος μήνας του παραθύρου (${windowStart}) ανοίγει`, !(await is404(windowStart)));
  const first = renderToStaticMarkup(await monthPage.default(params(windowStart)));
  ok(`${windowStart}: χωρίς «Προηγούμενος μήνας»`, linkTo(first, 'prev') === undefined);
  const before = [...first.matchAll(/href="\/prothesmies\/(\d{4}-\d{2})"/g)].map(x => x[1]).filter(m => m < windowStart);
  ok(`${windowStart}: κανένας σύνδεσμος σε μήνα πριν από αυτόν`, before.length === 0, before.join(', '));
  ok(`${windowStart}: με «Επόμενος μήνας» τον ${shiftMonth(windowStart, 1)}`, linkTo(first, 'next') === shiftMonth(windowStart, 1));

  // ── 7. Ολο το παράθυρο: ευρετήριο όσο ο χάρτης, σύνδεσμοι μόνο μέσα ──────────
  const opened: string[] = [];
  for (let i = -14; i <= 13; i++) {
    const m = shiftMonth(current, i);
    const inWindow = m >= windowStart && m <= windowEnd;
    ok(`${m}: ανοίγει όσο είναι μέσα στο παράθυρο`, (await is404(m)) === !inWindow);
    if (!inWindow) continue;
    opened.push(m);
    const meta = await monthPage.generateMetadata(params(m));
    const indexed = (meta.robots as { index?: boolean } | undefined)?.index !== false;
    ok(`${m}: στο ευρετήριο ακριβώς όταν είναι στον χάρτη`, indexed === sitemapMonths.includes(m));
    const h = renderToStaticMarkup(await monthPage.default(params(m)));
    const out = [...h.matchAll(/href="\/prothesmies\/(\d{4}-\d{2})"/g)].map(x => x[1]).filter(x => x < windowStart || x > windowEnd);
    ok(`${m}: κανένας σύνδεσμος έξω από το παράθυρο`, out.length === 0, out.join(', '));
    // ── 8. Η πλοήγηση: μόνο σύνδεσμοι, κανένα κενό στοιχείο-γέμισμα ──────────
    const nav = /<nav aria-label="Άλλοι μήνες"[^>]*>([\s\S]*?)<\/nav>/.exec(h)?.[1] ?? '';
    ok(`${m}: η πλοήγηση υπάρχει`, nav.length > 0);
    ok(`${m}: κανένα κενό <span> στη θέση της πλευράς που λείπει`, !/<span><\/span>/.test(nav), nav.slice(0, 200));
    const links = (nav.match(/<a /g) ?? []).length;
    ok(`${m}: ${m === windowStart || m === windowEnd ? 'ένας σύνδεσμος στην άκρη' : 'δύο σύνδεσμοι στη μέση'}`,
      links === (m === windowStart || m === windowEnd ? 1 : 2), String(links));
  }
  ok('είκοσι τέσσερις μήνες ανοίγουν', opened.length === 24, String(opened.length));

  console.log(fail ? `✗ prothesmies/monthWindow: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ prothesmies/monthWindow: ${pass} έλεγχοι πέρασαν`);
  if (fail) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });

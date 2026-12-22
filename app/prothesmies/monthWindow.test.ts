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
//   4. Ο περασμένος μήνας μένει όπως ήταν: ανοίγει, `noindex, follow`.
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
  ok(`${last}: κανένα «Επόμενος μήνας» έξω από το παράθυρο`, !/Επόμενος μήνας: /.test(html) || linked.every(m => m <= windowEnd));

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
    const next = /href="\/prothesmies\/(\d{4}-\d{2})"[^>]*>Επόμενος μήνας/.exec(h)?.[1];
    if (next) ok(`${m}: ο «Επόμενος» (${next}) είναι μήνας του χάρτη`, sitemapMonths.includes(next));
  }

  // ── 4. Ο περασμένος μήνας: όπως ήταν ─────────────────────────────────────────
  const past = shiftMonth(current, -2);
  if (deadlinesOfMonth(past).length) {
    ok(`${past}: περασμένος, ανοίγει`, !(await is404(past)));
    const meta = await monthPage.generateMetadata(params(past));
    ok(`${past}: περασμένος, noindex`, (meta.robots as { index?: boolean } | undefined)?.index === false);
  }

  console.log(fail ? `✗ prothesmies/monthWindow: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ prothesmies/monthWindow: ${pass} έλεγχοι πέρασαν`);
  if (fail) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });

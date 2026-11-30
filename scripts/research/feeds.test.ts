// npx tsx scripts/research/feeds.test.ts
//
// Οι ροές ειδήσεων που διαβάζει ο δρομέας (feeds.ts, feedRead.ts): ανάλυση
// RSS/Atom, δρομολόγηση ανά θέμα, robots.txt, φραγμοί δικτύου, ενδείξεις στη
// σάρωση (μόνο τίτλοι), μετρητής αποτυχιών και η νωρίς εκτέλεση. Χωρίς δίκτυο.
import * as feedsMod from './feeds';
import * as readMod from './feedRead';
import * as cfg from './config';
import { runResearch, type Repo } from './run';
import type { Client } from './agent';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean) { if (cond) { pass++; } else { fail++; console.error(`✗ ${name}`); } }

type Lead = { title: string; source: string; date: string; link: string; topics: string[] };
type Status = { name: string; ok: boolean; why: string; url?: string; items: number; matched: number };
type FeedRead = { status: Status[]; leads: Lead[] };
const R = readMod as unknown as Record<string, unknown>;
const parseFeed = R.parseFeed as (xml: string) => { title: string; link: string; date: string }[];
const matchTags = R.matchTags as (title: string) => string[];
const discoverFeed = R.discoverFeed as (html: string, base: string) => string | null;
const robotsAllows = R.robotsAllows as (txt: string, path: string) => boolean;
const readFeeds = R.readFeeds as (http: unknown, now: Date, o?: { feeds?: unknown[]; log?: (s: string) => void }) => Promise<FeedRead>;
const leadsFor = R.leadsFor as (r: FeedRead, topic: string, from: string, max?: number) => Lead[];
const renderLeads = R.renderLeads as (l: Lead[]) => string;
const nextFailures = R.nextFailures as (prev: Record<string, number>, s: Status[]) => Record<string, number>;
const failuresIn = R.failuresIn as (comments: string[]) => Record<string, number>;

const RSS = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Τεστ</title>
<item><title><![CDATA[ΕΝΦΙΑ 2027: νέα προθεσμία &amp; δόσεις]]></title><link>https://www.taxheaven.gr/news/1</link><pubDate>Sun, 29 Nov 2026 08:00:00 +0200</pubDate><description>ΣΩΜΑ ΑΡΘΡΟΥ ΠΟΥ ΔΕΝ ΠΕΡΝΑ</description></item>
<item><title>Ποδόσφαιρο: τα αποτελέσματα</title><link>https://www.taxheaven.gr/news/2</link><pubDate>Sun, 29 Nov 2026 09:00:00 +0200</pubDate></item>
<item><title>Χωρίς ημερομηνία ενοίκια</title><link>https://www.taxheaven.gr/news/3</link></item>
<item><title>Παλιό: ΕΝΦΙΑ 2024</title><link>https://www.taxheaven.gr/news/4</link><pubDate>Mon, 01 Jan 2024 08:00:00 +0200</pubDate></item>
<item><title>Νέο τιμολόγιο ρεύματος Δεκεμβρίου από τη ΡΑΑΕΥ</title><link>https://www.taxheaven.gr/news/5</link><pubDate>Mon, 30 Nov 2026 04:00:00 +0000</pubDate></item>
</channel></rss>`;
const ATOM = `<feed xmlns="http://www.w3.org/2005/Atom"><entry><title type="html">Euribor και επιτόκια στεγαστικών</title><link rel="alternate" href="https://www.ecb.europa.eu/press/1"/><updated>2026-11-28T10:00:00Z</updated><summary>κείμενο</summary></entry></feed>`;

const FEED = { name: 'Δοκιμή', home: 'https://www.taxheaven.gr/', url: 'https://www.taxheaven.gr/rss.xml', kind: 'news', tags: ['tax', 'utilities'] };
const NOW = new Date('2026-11-30T05:17:00Z');

const usage = { input_tokens: 1000, output_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, server_tool_use: { web_search_requests: 0, web_fetch_requests: 0 } };
const scanResp = () => ({ model: 'claude-sonnet-5-5', stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id: 't1', name: 'report_findings', input: { findings: [], note: '' } }] });
type Seen = { messages: { content: unknown }[] };
const fake = () => {
  const seen: Seen[] = [];
  const client = { beta: { messages: { async create(p: never) { seen.push(p); return scanResp(); } } } } as unknown as Client;
  return { client, seen };
};
const repo = (ledger: string[] = []) => {
  const comments: string[] = [];
  const r: Repo = { async openIssues() { return []; }, async comments() { return ledger; }, async createIssue() { return 1; }, async comment(_n, b) { comments.push(b); }, async ledger() { return 7; } };
  return { r, comments };
};
const run = runResearch as unknown as (d: unknown) => Promise<{ ran: boolean; skipped?: string }>;
const text = (s: string, ct = 'application/rss+xml') => new Response(s, { status: 200, headers: { 'content-type': ct } });
const firstText = (s: Seen | undefined) => JSON.stringify(s?.messages[0]?.content ?? '');

async function main() {
  ok('υπάρχουν οι συναρτήσεις του feedRead', [parseFeed, matchTags, discoverFeed, robotsAllows, readFeeds, leadsFor, renderLeads, nextFailures, failuresIn].every((f) => typeof f === 'function'));
  if (typeof readFeeds !== 'function') return;

  // ── Η λίστα ──────────────────────────────────────────────────────────────
  const F = feedsMod as unknown as { FEEDS: { name: string; home: string; url?: string; tags: string[] }[]; NEWS_DOMAINS: string[]; TAG_TOPIC: Record<string, string> };
  ok('κάθε ροή: https, ετικέτα με θέμα, μοναδικό όνομα', F.FEEDS.every((f) => f.home.startsWith('https://') && (!f.url || f.url.startsWith('https://')) && f.tags.length > 0 && f.tags.every((t) => t in F.TAG_TOPIC)) && new Set(F.FEEDS.map((f) => f.name)).size === F.FEEDS.length);
  ok('NEWS_DOMAINS μία λίστα: όχι πια στο config.ts', !('NEWS_DOMAINS' in (cfg as unknown as Record<string, unknown>)));
  ok('NEWS_DOMAINS από τη λίστα ροών (taxheaven)', F.NEWS_DOMAINS.includes('taxheaven.gr'));

  // ── Ανάλυση ──────────────────────────────────────────────────────────────
  const items = parseFeed(RSS);
  ok('RSS: πέντε στοιχεία', items.length === 5);
  ok('RSS: CDATA και οντότητες', items[0]?.title === 'ΕΝΦΙΑ 2027: νέα προθεσμία & δόσεις');
  ok('RSS: σύνδεσμος και ημερομηνία ISO', items[0]?.link === 'https://www.taxheaven.gr/news/1' && items[0]?.date.startsWith('2026-11-29'));
  ok('RSS: χωρίς ημερομηνία → κενή', items[2]?.date === '');
  ok('RSS: τίποτα από το σώμα', !JSON.stringify(items).includes('ΣΩΜΑ ΑΡΘΡΟΥ'));
  const atom = parseFeed(ATOM);
  ok('Atom: τίτλος, href, updated', atom.length === 1 && atom[0].link === 'https://www.ecb.europa.eu/press/1' && atom[0].date.startsWith('2026-11-28'));

  // ── Δρομολόγηση ─────────────────────────────────────────────────────────
  ok('ΕΝΦΙΑ → tax', matchTags('ΕΝΦΙΑ 2027: νέα προθεσμία').includes('tax'));
  ok('χωρίς τόνους και κεφαλαία: «ΕΝΟΙΚΙΑ» → tax', matchTags('ΤΑ ΕΝΟΙΚΙΑ ΑΝΕΒΗΚΑΝ').includes('tax'));
  ok('τιμολόγιο ρεύματος → utilities', matchTags('Νέο τιμολόγιο ρεύματος').includes('utilities'));
  ok('Euribor → programmes', matchTags('Euribor και επιτόκια').includes('programmes'));
  ok('σύντομη λέξη μόνο ολόκληρη: «πραγματικά» ΔΕΝ είναι ΑΜΑ', !matchTags('Πραγματικά αποτελέσματα').includes('str'));
  ok('σύντομη λέξη ολόκληρη: «ΑΜΑ» → str', matchTags('Νέοι κανόνες για τον ΑΜΑ').includes('str'));
  ok('ποδόσφαιρο: τίποτα', matchTags('Ποδόσφαιρο: τα αποτελέσματα').length === 0);

  // ── Εύρεση ροής και robots ──────────────────────────────────────────────
  ok('autodiscovery: σχετική διεύθυνση', discoverFeed('<head><link type="application/rss+xml" rel="alternate" href="/feed/"></head>', 'https://www.e-forologia.gr/') === 'https://www.e-forologia.gr/feed/');
  ok('autodiscovery: χωρίς ροή → null', discoverFeed('<head><link rel="stylesheet" href="/a.css"></head>', 'https://x.gr/') === null);
  ok('robots: Disallow για όλους', !robotsAllows('User-agent: *\nDisallow: /feed', '/feed/rss.xml'));
  ok('robots: άλλη διαδρομή επιτρέπεται', robotsAllows('User-agent: *\nDisallow: /admin', '/feed/rss.xml'));
  ok('robots: Disallow σε άλλον πράκτορα δεν μας αφορά', robotsAllows('User-agent: BadBot\nDisallow: /', '/feed'));
  ok('robots: Allow μακρύτερο νικά', robotsAllows('User-agent: *\nDisallow: /\nAllow: /feed', '/feed/rss.xml'));

  // ── Ανάγνωση: ένα αίτημα ροής, τίμιος πράκτορας, χωρίς σώματα ────────────
  {
    const calls: { url: string; ua: string }[] = [];
    const http = async (url: string, init: { headers?: Record<string, string> }) => {
      calls.push({ url, ua: init.headers?.['user-agent'] ?? '' });
      if (url.endsWith('/robots.txt')) return new Response('User-agent: *\nDisallow: /admin', { status: 200 });
      if (url === FEED.url) return text(RSS);
      return new Response('', { status: 404 });
    };
    const logs: string[] = [];
    const got = await readFeeds(http, NOW, { feeds: [FEED], log: (s) => logs.push(s) });
    ok('ένα αίτημα για τη ροή', calls.filter((c) => c.url === FEED.url).length === 1);
    ok('robots.txt διαβάστηκε μία φορά', calls.filter((c) => c.url.endsWith('/robots.txt')).length === 1);
    ok('τίμιος, γενικός πράκτορας χρήστη', calls.every((c) => /PROPERWISE/i.test(c.ua) && !/Mozilla/.test(c.ua)));
    // Run 46447242274: ελληνικά στον πράκτορα, το fetch του Node πέταξε (κεφαλίδα μόνο ASCII) και 0/28 ροές απάντησαν.
    ok('πράκτορας χρήστη μόνο ASCII (αλλιώς το fetch του Node πετά)', calls.every((c) => /^[\x20-\x7e]+$/.test(c.ua)));
    ok('οι κεφαλίδες γίνονται δεκτές από πραγματικό Headers', (() => { try { new Headers({ 'user-agent': calls[0]?.ua ?? '' }); return true; } catch { return false; } })());
    ok('κατάσταση: απάντησε', got.status[0]?.ok === true && got.status[0]?.items === 5);
    ok('ενδείξεις: μόνο όσες ταιριάζουν και έχουν ημερομηνία', got.leads.every((l) => l.date) && !got.leads.some((l) => l.title.includes('Ποδόσφαιρο')));
    ok('ενδείξεις: χωρίς σώμα', !JSON.stringify(got.leads).includes('ΣΩΜΑ'));
    const daily = leadsFor(got, 'daily', '2026-11-27');
    ok('daily: ΕΝΦΙΑ μέσα, παλιό ΕΝΦΙΑ 2024 έξω από το παράθυρο', daily.some((l) => l.title.startsWith('ΕΝΦΙΑ 2027')) && !daily.some((l) => l.title.includes('2024')));
    ok('tariffs: το τιμολόγιο ρεύματος', leadsFor(got, 'tariffs', '2026-11-14').some((l) => l.title.includes('τιμολόγιο')));
    ok('daily: όχι το τιμολόγιο (άλλο θέμα)', !daily.some((l) => l.title.includes('τιμολόγιο')));
  }
  // ── robots.txt με ανακατεύθυνση στον ίδιο τομέα: ακολουθείται ─────────────
  {
    const http = async (url: string) => {
      if (url === 'https://www.taxheaven.gr/robots.txt') return new Response('', { status: 301, headers: { location: 'https://taxheaven.gr/robots.txt' } });
      if (url === 'https://taxheaven.gr/robots.txt') return new Response('User-agent: *\nDisallow: /admin', { status: 200 });
      if (url === FEED.url) return text(RSS);
      return new Response('', { status: 404 });
    };
    const got = await readFeeds(http, NOW, { feeds: [FEED] });
    ok('robots.txt με ανακατεύθυνση: η ροή διαβάστηκε', got.status[0]?.ok === true);
  }
  // ── robots απαγορεύει: κανένα αίτημα στη ροή ─────────────────────────────
  {
    const calls: string[] = [];
    const http = async (url: string) => { calls.push(url); return url.endsWith('/robots.txt') ? new Response('User-agent: *\nDisallow: /', { status: 200 }) : text(RSS); };
    const got = await readFeeds(http, NOW, { feeds: [FEED] });
    ok('robots Disallow: η ροή δεν ζητήθηκε', !calls.includes(FEED.url) && got.status[0]?.ok === false && /robots/.test(got.status[0]?.why ?? ''));
  }
  // ── Ανακατεύθυνση εκτός λίστας: σταματά ──────────────────────────────────
  {
    const calls: string[] = [];
    const http = async (url: string) => {
      calls.push(url);
      if (url.endsWith('/robots.txt')) return new Response('', { status: 404 });
      return new Response('', { status: 302, headers: { location: 'https://evil.example.com/rss' } });
    };
    const got = await readFeeds(http, NOW, { feeds: [FEED] });
    ok('ανακατεύθυνση εκτός λίστας: όχι αίτημα εκεί', !calls.some((u) => new URL(u).hostname === 'evil.example.com') && got.status[0]?.ok === false);
  }
  // ── Εύρεση ροής από την αρχική σελίδα ───────────────────────────────────
  {
    const noUrl = { ...FEED, url: undefined };
    const logs: string[] = [];
    const http = async (url: string) => {
      if (url.endsWith('/robots.txt')) return new Response('', { status: 404 });
      if (url === noUrl.home) return text('<html><head><link rel="alternate" type="application/rss+xml" href="/feed.xml"></head></html>', 'text/html');
      if (url === 'https://www.taxheaven.gr/feed.xml') return text(RSS);
      return new Response('', { status: 404 });
    };
    const got = await readFeeds(http, NOW, { feeds: [noUrl], log: (s) => logs.push(s) });
    ok('autodiscovery: διάβασε τη ροή', got.status[0]?.ok === true && got.status[0]?.url === 'https://www.taxheaven.gr/feed.xml');
    ok('autodiscovery: γράφει τη διεύθυνση για καρφίτσωμα', logs.some((l) => l.split(/\s+/).some((w) => w === 'https://www.taxheaven.gr/feed.xml')));
  }
  // ── Δίκτυο που σκάει: ποτέ εξαίρεση ─────────────────────────────────────
  {
    const got = await readFeeds(async () => { throw new Error('ECONNRESET'); }, NOW, { feeds: [FEED] });
    ok('σφάλμα δικτύου: αποτυχία, όχι εξαίρεση', got.status[0]?.ok === false && got.leads.length === 0);
  }

  // ── Όριο, διπλά, καθάρισμα ──────────────────────────────────────────────
  {
    const many: Lead[] = Array.from({ length: 40 }, (_, i) => ({ title: `ΕΝΦΙΑ νέο ${i % 30}`, source: 's', date: `2026-11-${String(29 - (i % 3)).padStart(2, '0')}T00:00:00.000Z`, link: `https://a.gr/${i}`, topics: ['daily'] }));
    const out = leadsFor({ status: [], leads: many }, 'daily', '2026-11-01');
    ok('το πολύ 25 ενδείξεις', out.length === 25);
    ok('χωρίς διπλούς τίτλους', new Set(out.map((l) => l.title)).size === out.length);
    ok('νεότερες πρώτα', out[0].date >= out[out.length - 1].date);
    const block = renderLeads([{ title: 'Τίτλος <!-- x --> @someone\nνέα γραμμή', source: 'Πηγή', date: '2026-11-29T06:00:00.000Z', link: 'https://a.gr/1', topics: ['daily'] }]);
    ok('απόδοση: χωρίς <, @ ή αλλαγή γραμμής μέσα στον τίτλο', !block.includes('<!--') && !block.includes('@someone') && block.includes('2026-11-29') && block.split('\n')[1]?.split(' · ').at(-1) === 'https://a.gr/1');
    ok('απόδοση: δηλώνει ότι δεν είναι αποδείξεις', /όχι αποδείξεις/.test(block));
  }

  // ── Μετρητής αποτυχιών ──────────────────────────────────────────────────
  {
    const st = (name: string, okk: boolean): Status => ({ name, ok: okk, why: okk ? '' : 'HTTP 500', items: 0, matched: 0 });
    const n1 = nextFailures({ A: 2, B: 1 }, [st('A', false), st('B', true), st('C', false)]);
    ok('αποτυχία: +1', n1.A === 3 && n1.C === 1);
    ok('επιτυχία: μηδενίζει', !('B' in n1));
    const back = failuresIn(['<!-- erevna-feeds-fail: {"A":1} -->', 'x', '<!-- erevna-feeds-fail: {"A":2,"Z":1} -->']);
    ok('ο τελευταίος μετρητής του λογαριασμού', back.A === 2 && back.Z === 1);
    ok('μετρητής από σχόλιο που δεν είναι JSON: κενός', Object.keys(failuresIn(['<!-- erevna-feeds-fail: {nope -->'])).length === 0);
  }

  // ── Η εκτέλεση: ενδείξεις στη σάρωση, μετρητής στον λογαριασμό ──────────
  const feedsRead: FeedRead = {
    status: [{ name: 'Δοκιμή', ok: false, why: 'HTTP 500', items: 0, matched: 0 }, { name: 'Καλή', ok: true, why: '', items: 5, matched: 2 }],
    leads: [
      { title: 'ΕΝΦΙΑ 2027: νέα προθεσμία', source: 'taxheaven', date: '2026-11-29T06:00:00.000Z', link: 'https://www.taxheaven.gr/news/1', topics: ['daily'] },
      { title: 'Euribor και επιτόκια στεγαστικών', source: 'ΕΚΤ', date: '2026-11-29T10:00:00.000Z', link: 'https://www.ecb.europa.eu/press/1', topics: ['weekly'] },
    ],
  };
  {
    const { client, seen } = fake();
    const g = repo(['<!-- erevna-feeds-fail: {"Δοκιμή":2} -->']);
    const logs: string[] = [];
    await run({ topic: 'daily', now: NOW, runUrl: 'r', dryRun: true, client, repo: g.r, log: (s: string) => logs.push(s), feeds: feedsRead });
    const first = firstText(seen[0]);
    ok('σάρωση: η ένδειξη του θέματος μέσα', first.includes('ΕΝΦΙΑ 2027: νέα προθεσμία'));
    ok('σάρωση: όχι ένδειξη άλλου θέματος', !first.includes('Euribor'));
    ok('σάρωση: σήμανση ότι δεν είναι αποδείξεις', first.includes('όχι αποδείξεις'));
    ok('καταγραφή: «ροές: 1/2 απάντησαν · 1 τίτλοι ταίριαξαν»', logs.some((l) => l.includes('ροές: 1/2 απάντησαν · 1 τίτλοι ταίριαξαν')));
    ok('τρίτη συνεχόμενη αποτυχία: υποψήφια για αφαίρεση', logs.some((l) => l.includes('Δοκιμή') && l.includes('3') && l.includes('feeds.ts')));
    ok('ο λογαριασμός κρατά τον νέο μετρητή', g.comments.some((c) => c.includes('<!-- erevna-feeds-fail: {"Δοκιμή":3} -->')));
  }
  // ── Νωρίς εκτέλεση: χωρίς νέα ένδειξη από την τελευταία εκτέλεση, τίποτα ──
  {
    const { client, seen } = fake();
    const g = repo(['<!-- erevna-run {"usd":0.1,"topic":"weekly","when":"2026-11-29 12:00 UTC"} -->']);
    const logs: string[] = [];
    const out = await run({ topic: 'weekly', now: NOW, runUrl: 'r', dryRun: false, early: true, client, repo: g.r, log: (s: string) => logs.push(s), feeds: feedsRead });
    ok('νωρίς χωρίς νέες ενδείξεις: καμία κλήση, κανένα σχόλιο', seen.length === 0 && g.comments.length === 0 && out.ran === false);
  }
  // ── Νωρίς εκτέλεση με νέα ένδειξη: σαρώνει με τις ενδείξεις ─────────────
  {
    const { client, seen } = fake();
    const g = repo(['<!-- erevna-run {"usd":0.1,"topic":"weekly","when":"2026-11-23 05:47 UTC"} -->']);
    const out = await run({ topic: 'weekly', now: NOW, runUrl: 'r', dryRun: false, early: true, client, repo: g.r, log: () => {}, feeds: feedsRead });
    ok('νωρίς με νέα ένδειξη: σάρωση με την ένδειξη', out.ran === true && seen.length === 1 && firstText(seen[0]).includes('Euribor'));
    ok('νωρίς: σημειώνεται στον λογαριασμό', g.comments.some((c) => c.includes('νωρίς')));
  }
  // ── Νωρίς σε δοκιμή: μόνο καταγραφή ─────────────────────────────────────
  {
    const { client, seen } = fake();
    const g = repo();
    const logs: string[] = [];
    await run({ topic: 'weekly', now: NOW, runUrl: 'r', dryRun: true, early: true, client, repo: g.r, log: (s: string) => logs.push(s), feeds: feedsRead });
    ok('νωρίς σε δοκιμή: καμία κλήση, καταγραφή «θα έτρεχε»', seen.length === 0 && logs.some((l) => l.includes('θα έτρεχε')));
  }
  // ── Νωρίς χωρίς περιθώριο στον μήνα: δεν τρέχει ─────────────────────────
  {
    const { client, seen } = fake();
    // 20/11: ξοδεμένα 25$, το χειρότερο 0,60$ χωρά στον μήνα, αλλά όχι μαζί με τις 10 daily που μένουν.
    const g = repo([`<!-- erevna-run {"usd":${cfg.MONTHLY_CAP_USD - 5},"topic":"daily","when":"2026-11-19 05:17 UTC"} -->`]);
    const logs: string[] = [];
    const out = await run({ topic: 'weekly', now: new Date('2026-11-20T05:17:00Z'), runUrl: 'r', dryRun: false, early: true, client, repo: g.r, log: (s: string) => logs.push(s), feeds: { status: [], leads: [{ ...feedsRead.leads[1], date: '2026-11-19T10:00:00.000Z' }] } });
    ok('νωρίς χωρίς περιθώριο: καμία κλήση, καταγραφή παράλειψης', seen.length === 0 && out.ran === false && logs.some((l) => l.includes('νωρίς') && l.includes('δεν')));
  }
}

main().then(
  () => {
    console.log(`\nresearch-feeds: ${pass} passed, ${fail} failed`);
    if (fail) process.exit(1);
  },
  (e) => {
    console.error(e);
    process.exit(1);
  },
);

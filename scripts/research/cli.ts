// npx tsx scripts/research/cli.ts --topic daily|weekly|tariffs [--dry-run]
//
// Το σημείο εισόδου της ροής .github/workflows/research.yml. Χωρίς κλειδί
// βγαίνει ήσυχα με 0: μια ροή που κοκκινίζει κάθε μέρα επειδή λείπει ρύθμιση
// μαθαίνει στον παραλήπτη να μη διαβάζει τις ειδοποιήσεις.
import Anthropic from '@anthropic-ai/sdk';
import { TOPICS, type TopicId } from './config';
import { GitHub } from './github';
import { runResearch } from './run';
import { pdftotextCli } from './runnerFetch';
import { readFeeds, type FeedRead } from './feedRead';
import { TAG_TOPIC } from './feeds';

async function cli(): Promise<number> {
  const args = process.argv.slice(2);
  const topic = args[args.indexOf('--topic') + 1] as TopicId;
  if (!args.includes('--topic') || !(topic in TOPICS)) {
    console.error(`Χρήση: --topic ${Object.keys(TOPICS).join('|')} [--since ΕΕΕΕ-ΜΜ-ΗΗ] [--dry-run]`);
    return 2;
  }
  // Ανάκτηση: η runResearch ελέγχει ότι η ημερομηνία υπάρχει και είναι έως 60 ημέρες πίσω.
  const since = args.includes('--since') ? (args[args.indexOf('--since') + 1] ?? '') : undefined;
  if (!process.env.ANTHROPIC_API_KEY) {
    console.log('Δεν υπάρχει ANTHROPIC_API_KEY: ο βοηθός έρευνας μένει κλειστός, χωρίς σφάλμα.');
    return 0;
  }
  const repo = process.env.GITHUB_REPOSITORY;
  const token = process.env.GITHUB_TOKEN;
  if (!repo || !token) {
    console.error('Λείπει GITHUB_REPOSITORY ή GITHUB_TOKEN.');
    return 2;
  }
  const server = process.env.GITHUB_SERVER_URL ?? 'https://github.com';
  const runUrl = process.env.GITHUB_RUN_ID ? `${server}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}` : 'τοπική εκτέλεση';
  const now = new Date();
  const log = (s: string) => console.log(s);
  // ΡΟΕΣ ΕΙΔΗΣΕΩΝ (feedRead.ts): ο δρομέας τις διαβάζει χωρίς μοντέλο, ένα αίτημα
  // ανά ροή. Αποτυχία ροής δεν σταματά τίποτα: η σάρωση τρέχει και χωρίς ενδείξεις.
  let feeds: FeedRead | undefined;
  try {
    feeds = await readFeeds(fetch, now, { log });
    log('Ροές (όνομα · θέματα · κατάσταση · τίτλοι · ταίριαξαν):');
    for (const s of feeds.status) {
      const topics = [...new Set(s.tags.map((t) => TAG_TOPIC[t]))].join('/');
      log(`  ${s.name} · ${topics} · ${s.ok ? 'εντάξει' : s.why} · ${s.items} · ${s.matched}`);
    }
  } catch (e) {
    log(`Ροές: δεν διαβάστηκαν (${e instanceof Error ? e.message : 'σφάλμα'}).`);
  }
  const common = {
    client: new Anthropic(),
    repo: new GitHub(repo, token, fetch),
    now,
    runUrl,
    dryRun: args.includes('--dry-run'),
    // Ο δρομέας κατεβάζει μόνος του επίσημα έγγραφα που ο διακομιστής του API
    // δεν φτάνει (runnerFetch.ts: μόνο https σε επίσημους τομείς, έως 10 MB).
    http: fetch,
    pdfToText: pdftotextCli,
    feeds,
    log,
  };
  const out = await runResearch({ ...common, topic, since });
  console.log(out.ran ? `Τέλος: ${out.opened.length} νέα ζητήματα.` : `Δεν έτρεξε: ${out.skipped}.`);
  // ΝΩΡΙΣ: η δουλειά του daily τρέχει και weekly/tariffs όταν ήρθε νέα ένδειξη
  // για αυτά, μόνο αν ο μήνας χωρά και τις daily που μένουν (run.ts, earlyRoom).
  if (topic === 'daily' && since === undefined && feeds) {
    for (const t of ['weekly', 'tariffs'] as const) {
      const e = await runResearch({ ...common, topic: t, early: true });
      if (e.ran) console.log(`Νωρίς ${t}: ${e.opened.length} νέα ζητήματα.`);
    }
  }
  return 0;
}

cli().then(
  (code) => process.exit(code),
  (e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  },
);

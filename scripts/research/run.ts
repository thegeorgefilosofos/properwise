// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΕΚΤΕΛΕΣΗ ΤΟΥ ΒΟΗΘΟΥ ΕΡΕΥΝΑΣ, ΑΠΟ ΤΟΝ ΦΡΑΓΜΟ ΩΣ ΤΟ ΣΧΟΛΙΟ ΚΟΣΤΟΥΣ
// ─────────────────────────────────────────────────────────────────────────
//   1. φραγμός: διαβάζει τον λογαριασμό του μήνα· αν δεν χωράει, σταματά
//   2. σάρωση του θέματος
//   3. αφαιρεί όσα είναι ήδη ανοιχτά (αποτύπωμα στο σώμα) ή δεν αλλάζουν τιμή
//   4. επαλήθευση, μόνο αν έμεινε υποψήφιο
//   5. ένα ζήτημα ανά επαληθευμένο εύρημα, ΧΩΡΙΣ την ετικέτα `claude`
//   6. σχόλιο στον λογαριασμό με tokens, αναζητήσεις και δολάρια, ΠΑΝΤΑ,
//      ακόμη κι αν κάτι στη μέση έσκασε: τα χρήματα ξοδεύτηκαν ήδη
//
// Δεν γράφει αρχεία. Δεν αγγίζει `checkedAt`. Δεν ανοίγει PR.
// ═══════════════════════════════════════════════════════════════════════════
import { MAX_CATCHUP_DAYS, MAX_VERIFY_PER_RUN, MONTHLY_CAP_USD, RUN_HARD_CAP_USD, TOPICS, type TopicId } from './config';
import { budgetGate, canSpend, emptyTally, sumTally, usd, type Tally } from './cost';
import { isOfficial, itemsFor, locate, officialDomains, type Item } from './context';
import { callLine, DOC_VERIFY_RESERVE_USD, scan, verify, verifyWithDocument, type Client } from './agent';
import { anchorExcerpt, excerptAround, jsPdfText, runnerFetch, type HttpFetch, type PdfToText, type RunnerResult } from './runnerFetch';
import { QUESTIONS, questionMarker } from './questions';
import { resolveFek, resolveTargets } from './resolve';
import { decide } from './accept';
import { claimHash, hashesIn, isProtected, issueBody, issueTitle, labelsFor, ledgerComment, ledgerTitle, ledgerTotal, normValue, rejectedIn, RUN_MARK, type Accepted } from './issue';
import type { Finding, Verdict } from './schema';
import { DIGEST_LABELS, digestBody, digestComment, digestTitle, leadHash, leadsIn, untouched, weekOf } from './digest';
import { FEED_PRUNE_AFTER, failuresIn, leadsFor, nextFailures, renderLeads, type FeedRead, type Lead } from './feedRead';

export const LEDGER_LABEL = 'research-cost';

/** Οτι χρειάζεται από το GitHub (η κλάση GitHub ή ψεύτικο στα τεστ). */
export type Repo = {
  openIssues(label: string): Promise<{ number: number; title: string; body: string | null }[]>;
  comments(issue: number): Promise<string[]>;
  createIssue(title: string, body: string, labels: string[]): Promise<number>;
  comment(issue: number, body: string): Promise<void>;
  ledger(title: string, label: string): Promise<number>;
};

export type Deps = {
  client: Client;
  repo: Repo;
  topic: TopicId;
  now: Date;
  runUrl: string;
  dryRun: boolean;
  log: (s: string) => void;
  read?: (path: string) => string | null;
  /** Ανάκτηση: η πρώτη ημέρα του παραθύρου (ISO), το πολύ 60 ημέρες πίσω. */
  since?: string;
  /**
   * Ανάκτηση επίσημου εγγράφου από τον ίδιο τον δρομέα, όταν ο διακομιστής του
   * API δεν φτάνει στη σελίδα (runnerFetch.ts). Χωρίς αυτό (π.χ. στα τεστ),
   * δεν γίνεται καμία κλήση δικτύου από τον κώδικα.
   */
  http?: HttpFetch;
  pdfToText?: PdfToText;
  /** Οι ροές ειδήσεων που διάβασε ήδη ο δρομέας σε αυτή τη δουλειά (feedRead.ts). */
  feeds?: FeedRead;
  /**
   * Νωρίς εκτέλεση weekly ή tariffs μέσα στη δουλειά του daily: τρέχει μόνο αν
   * ήρθε νέα ένδειξη για το θέμα μετά την τελευταία του εκτέλεση και αν ο μήνας
   * χωρά και τις daily που απομένουν (earlyRoom).
   */
  early?: boolean;
};

/** Η ώρα της τελευταίας εκτέλεσης του θέματος που κόστισε κάτι, από τον λογαριασμό. */
export function lastRunOf(topic: TopicId, comments: (string | null | undefined)[]): Date | null {
  let last: Date | null = null;
  const re = new RegExp(`<!-- ${RUN_MARK} (\\{[^\\n]*?\\}) -->`);
  for (const c of comments) {
    const m = (c ?? '').match(re);
    if (!m) continue;
    try {
      const j = JSON.parse(m[1]) as { usd?: unknown; topic?: unknown; when?: unknown };
      if (typeof j.topic !== 'string' || j.topic.split(' ')[0] !== topic || !(Number(j.usd) > 0) || typeof j.when !== 'string') continue;
      const t = Date.parse(j.when.replace(' UTC', 'Z').replace(' ', 'T'));
      if (!Number.isNaN(t) && (!last || t > last.getTime())) last = new Date(t);
    } catch {
      /* χαλασμένο σχόλιο */
    }
  }
  return last;
}

/**
 * Χωράει νωρίς εκτέλεση; Ο μήνας πρέπει να χωρά το χειρότερο της κόστος ΚΑΙ τις
 * κανονικές daily εκτελέσεις ως το τέλος του (χειρότερο η καθεμία), ώστε η
 * καθημερινή σάρωση να μη μείνει ποτέ χωρίς προϋπολογισμό.
 */
export function earlyRoom(spent: number, worst: number, now: Date): { run: true } | { run: false; why: string } {
  const y = now.getUTCFullYear();
  const mo = now.getUTCMonth();
  const daysLeft = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate() - now.getUTCDate();
  const reserve = daysLeft * Math.min(TOPICS.daily.maxRunUsd, RUN_HARD_CAP_USD);
  if (spent + worst + reserve > MONTHLY_CAP_USD) return { run: false, why: `ξοδεμένα ${usd(spent)} + ${usd(worst)} + ${daysLeft} daily ως το τέλος του μήνα ${usd(reserve)} > ${usd(MONTHLY_CAP_USD)}` };
  return { run: true };
}

/** Η διεύθυνση είναι https σε επίσημο τομέα (με new URL(), όχι με σύγκριση κειμένου). */
function officialHttps(u: string | undefined, official: readonly string[]): u is string {
  if (!u) return false;
  try {
    return new URL(u).protocol === 'https:' && isOfficial(u, official);
  } catch {
    return false;
  }
}

const DAY = 86_400_000;

/** Ελέγχει το `--since`: ISO ημερομηνία που υπάρχει, όχι στο μέλλον, το πολύ 60 ημέρες πίσω. */
export function parseSince(s: string, today: string): { ok: true; since: string } | { ok: false; why: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return { ok: false, why: `«${s}» δεν είναι ΕΕΕΕ-ΜΜ-ΗΗ` };
  const t = Date.parse(`${s}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== s) return { ok: false, why: `«${s}» δεν είναι υπαρκτή ημερομηνία` };
  const days = Math.round((Date.parse(`${today}T00:00:00Z`) - t) / DAY);
  if (days < 0) return { ok: false, why: `«${s}» είναι στο μέλλον` };
  if (days > MAX_CATCHUP_DAYS) return { ok: false, why: `«${s}» είναι ${days} ημέρες πίσω, όριο ${MAX_CATCHUP_DAYS}` };
  return { ok: true, since: s };
}

/** Η πρώτη ημέρα του παραθύρου: το `since`, αλλιώς σήμερα μείον τις ημέρες του θέματος. */
export function windowFrom(days: number, today: string, since?: string): string {
  if (since) return since;
  return new Date(Date.parse(`${today}T00:00:00Z`) - days * DAY).toISOString().slice(0, 10);
}

/**
 * Η εβδομαδιαία σύνοψη (digest.ts): οι ενδείξεις που δεν έγιναν εύρημα πάνε σε
 * ΕΝΑ ζήτημα της εβδομάδας, μόνο όσες δεν υπάρχουν ήδη. Ετικέτα `research`, ποτέ
 * `claude`. Χωρίς κλήση στο API: δεν κοστίζει τίποτα.
 */
async function updateDigest(d: Deps, open: { number: number; title: string; body: string | null }[], leads: Lead[], findings: Finding[], label: string): Promise<void> {
  const left = untouched(leads, findings);
  if (!left.length) return;
  const week = weekOf(d.now);
  const title = digestTitle(week);
  const issue = open.find((i) => i.title === title);
  const have = issue ? leadsIn([issue.body, ...(await d.repo.comments(issue.number))]) : new Set<string>();
  const add = left.filter((l) => !have.has(leadHash(l.link)));
  if (!add.length) {
    d.log(`Σύνοψη «${title}»: τίποτα νέο.`);
    return;
  }
  if (d.dryRun) {
    d.log(`[δοκιμή] σύνοψη «${title}»: θα πρόσθετε ${add.length} τίτλους.`);
    return;
  }
  const n = issue?.number ?? (await d.repo.createIssue(title, digestBody(week), [...DIGEST_LABELS]));
  await d.repo.comment(n, digestComment(add, label, d.runUrl));
  d.log(`Σύνοψη #${n}: ${add.length} τίτλοι που δεν αγγίζουν τίποτα ακόμα.`);
}

export type Outcome = { ran: boolean; tally: Tally; scanned: number; verified: number; opened: number[]; skipped?: string };

/**
 * Οι κωδικοί σφάλματος με πλήθος, π.χ. «web_search:invalid_tool_input ×5».
 * Μόνο κωδικοί του API (λατινικά, κάτω παύλες): τίποτα από σελίδα τρίτου.
 */
export function errorCodes(errors: string[]): string {
  if (!errors.length) return 'κανένας';
  const counts = new Map<string, number>();
  for (const e of errors) {
    const safe = e.replace(/[^a-z0-9_:@.-]/gi, '').slice(0, 100);
    counts.set(safe, (counts.get(safe) ?? 0) + 1);
  }
  return [...counts].map(([k, n]) => `${k} ×${n}`).join(', ');
}

/** Αφαιρεί όσα δεν είναι νέα: ήδη ανοιχτά, διπλά μέσα στην ίδια σάρωση, ή ίδια τιμή με σήμερα. */
export function freshFindings(findings: Finding[], openHashes: Set<string>): Finding[] {
  const seen = new Set(openHashes);
  const out: Finding[] = [];
  for (const f of findings) {
    if (f.currentValue && normValue(f.currentValue) === normValue(f.newValue)) continue;
    const h = claimHash(f.subject, f.newValue);
    if (seen.has(h)) continue;
    seen.add(h);
    out.push(f);
  }
  return out;
}

/** Το όριο αυτής της εκτέλεσης: του θέματος, το σκληρό ανώτατο και ό,τι μένει στον μήνα. */
export function runCapFor(topicMax: number, monthLeft: number): number {
  return Math.min(topicMax, RUN_HARD_CAP_USD, monthLeft);
}

/**
 * Η σειρά της επαλήθευσης. Η δεύτερη δοκιμή επαλήθευσε μόνο το πρώτο από έξι
 * υποψήφια, με τη σειρά της σάρωσης. Πρώτα ό,τι αγγίζει προστατευμένη διαδρομή
 * (φόρος, ΕΝΦΙΑ, μητρώα), μετά τα μητρώα ισχύος και πηγών, μετά τα υπόλοιπα·
 * μέσα σε κάθε ομάδα, η μεγαλύτερη βεβαιότητα της σάρωσης.
 */
export function verificationOrder(findings: Finding[], byId: Map<string, Item>): Finding[] {
  const rank = (f: Finding): number => {
    const i = byId.get(f.subject);
    if (i && [i.where, ...i.files].some(isProtected)) return 0;
    if (/^(validity|sources)\//.test(f.subject)) return 1;
    return 2;
  };
  return [...findings].sort((a, b) => rank(a) - rank(b) || b.confidence - a.confidence);
}

export async function runResearch(d: Deps): Promise<Outcome> {
  const topic = TOPICS[d.topic];
  const iso = d.now.toISOString();
  // Ανάκτηση πέρα από το όριο: σταματά ΠΡΙΝ από κάθε κλήση και κάθε χρέωση.
  const sinceCheck = d.since === undefined ? null : parseSince(d.since, iso.slice(0, 10));
  if (sinceCheck && !sinceCheck.ok) throw new Error(`--since: ${sinceCheck.why}`);
  const catchup = !!sinceCheck;
  const label = catchup ? `${topic.id} από ${d.since}` : d.early ? `${topic.id} νωρίς` : topic.id;
  const when = `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
  const ledgerNo = await d.repo.ledger(ledgerTitle(iso.slice(0, 7)), LEDGER_LABEL);
  const ledgerComments = await d.repo.comments(ledgerNo);
  const spent = ledgerTotal(ledgerComments);
  // Η ανάκτηση παίρνει το σκληρό ανώτατο, όχι το όριο της κανονικής εκτέλεσης.
  const topicMax = catchup ? RUN_HARD_CAP_USD : topic.maxRunUsd;
  const worst = Math.min(topicMax, RUN_HARD_CAP_USD);
  const gate = budgetGate(spent, worst, MONTHLY_CAP_USD);
  d.log(`Θέμα ${label}: ξοδεμένα του μήνα ${usd(spent)} από ${usd(MONTHLY_CAP_USD)}.`);

  // ΡΟΕΣ ΕΙΔΗΣΕΩΝ: οι ενδείξεις του θέματος μέσα στο παράθυρο, μόνο τίτλοι.
  const from = windowFrom(topic.windowDays, iso.slice(0, 10), d.since);
  const leads: Lead[] = d.feeds ? leadsFor(d.feeds, topic.id, from) : [];
  if (d.feeds) {
    const answered = d.feeds.status.filter((s) => s.ok).length;
    d.log(`ροές: ${answered}/${d.feeds.status.length} απάντησαν · ${leads.length} τίτλοι ταίριαξαν`);
  }
  // Ροή που αποτυγχάνει συνεχώς γράφεται για κλάδεμα· η εκτέλεση δεν κοκκινίζει.
  // Μετρά μόνο η κανονική daily, ώστε η Δευτέρα (daily + weekly) να μη μετρά διπλά.
  let feedFails: Record<string, number> | undefined;
  if (d.feeds && topic.id === 'daily' && !d.early && !catchup) {
    feedFails = nextFailures(failuresIn(ledgerComments), d.feeds.status);
    for (const [name, n] of Object.entries(feedFails)) {
      if (n >= FEED_PRUNE_AFTER) d.log(`ροή «${name}»: απέτυχε ${n} συνεχόμενες εκτελέσεις· υποψήφια για αφαίρεση από το scripts/research/feeds.ts (η εκτέλεση συνεχίζει).`);
    }
  }

  // ΝΩΡΙΣ ΕΚΤΕΛΕΣΗ: μόνο με νέα ένδειξη και μόνο αν ο μήνας χωρά τις daily που μένουν.
  // Οτι δεν τρέχει δεν γράφει σχόλιο στον λογαριασμό: δεν ξοδεύτηκε τίποτα.
  if (d.early) {
    const last = lastRunOf(topic.id, ledgerComments);
    const fresh = leads.filter((l) => !last || Date.parse(l.date) > last.getTime());
    const skip = (why: string): Outcome => {
      d.log(`${label}: δεν τρέχει, ${why}.`);
      return { ran: false, tally: emptyTally(), scanned: 0, verified: 0, opened: [], skipped: why };
    };
    if (!fresh.length) return skip(`καμία νέα ένδειξη μετά την τελευταία εκτέλεση${last ? ` (${last.toISOString().slice(0, 16)}Z)` : ''}`);
    const room = gate.run ? earlyRoom(spent ?? 0, worst, d.now) : { run: false as const, why: gate.why };
    if (!room.run) return skip(room.why);
    if (d.dryRun) return skip(`[δοκιμή] θα έτρεχε με ${fresh.length} νέες ενδείξεις`);
    d.log(`${label}: ${fresh.length} νέες ενδείξεις μετά την τελευταία εκτέλεση.`);
  }

  let tally = emptyTally();
  const out: Outcome = { ran: false, tally, scanned: 0, verified: 0, opened: [] };
  if (!gate.run) {
    out.skipped = gate.why;
    d.log(`Δεν τρέχει: ${gate.why}.`);
    await d.repo.comment(ledgerNo, ledgerComment({ when, topic: label, tally, scanned: 0, verified: 0, opened: 0, skipped: gate.why, runUrl: d.runUrl, feedFails }));
    return out;
  }
  out.ran = true;
  const runCap = runCapFor(topicMax, gate.left);
  const rejectedBefore = rejectedIn(ledgerComments);
  const rejectedNow: string[] = [];

  try {
    const items = itemsFor(topic, d.read, { day: d.now.getUTCDate() });
    const guides = items.filter((i) => i.id.startsWith('guides/')).map((i) => i.id.replace('guides/', ''));
    d.log(`Οδηγοί σε αυτή την εκτέλεση: ${guides.length ? guides.join(', ') : 'κανένας'}.`);
    const byId = new Map<string, Item>(items.map((i) => [i.id, i]));
    const official = officialDomains(d.read);

    if (catchup) d.log(`Ανάκτηση: παράθυρο από ${from}, έως ${topic.catchup.maxSearches} αναζητήσεις και ${topic.catchup.maxFetches} ανακτήσεις.`);
    const leadBlock = renderLeads(leads);
    if (leadBlock) d.log(`Ενδείξεις στη σάρωση: ${leads.length} τίτλοι, ${leadBlock.length} χαρακτήρες.`);
    const s = await scan(d.client, topic, items, iso.slice(0, 10), runCap, { from, catchup, leads: leadBlock || undefined });
    tally = sumTally(tally, s.tally);
    // Κλήση που ξεπέρασε το χειρότερο κόστος της: η εκτέλεση σταματά εδώ.
    let stopped = !!s.overrun;
    const overran = (who: string) => {
      stopped = true;
      d.log(`  ${who}: κόστος πάνω από την εκτίμηση της κλήσης· η εκτέλεση σταματά χωρίς άλλη κλήση.`);
    };
    if (s.overrun) overran('σάρωση');
    out.scanned = s.findings.length;
    d.log(`Σάρωση: ${s.findings.length} υποψήφια, ${s.rejected.length} απορρίφθηκαν από το σχήμα, τέλος «${s.stop}». ${s.note}`);
    for (const r of s.rejected) d.log(`  σχήμα: ${r.why}`);
    d.log(`Εργαλεία ιστού: ${s.variant}, κωδικοί σφάλματος: ${errorCodes(s.toolErrors)}.`);
    for (const c of s.calls) d.log(`  κλήση σάρωσης, ${callLine(c)}`);

    const open = await d.repo.openIssues('research');
    // Οτι από τις ροές δεν έγινε εύρημα πάει στη σύνοψη της εβδομάδας. Σφάλμα εδώ
    // δεν σταματά την επαλήθευση: η σύνοψη είναι ανάγνωση, όχι έλεγχος.
    if (leads.length && !catchup) {
      try {
        await updateDigest(d, open, leads, s.findings, label);
      } catch (e) {
        d.log(`Σύνοψη: δεν ενημερώθηκε (${e instanceof Error ? e.message.slice(0, 80) : 'σφάλμα'}).`);
      }
    }
    const fresh = freshFindings(s.findings, new Set([...hashesIn(open.map((i) => i.body)), ...rejectedBefore]));
    d.log(`Νέα μετά την αφαίρεση των ήδη ανοιχτών και όσων απορρίφθηκαν αυτόν τον μήνα: ${fresh.length}.`);
    // Επαλήθευση όταν υπάρχει ΚΑΠΟΙΑ διεύθυνση: επίσημη, ή δευτερογενής που
    // δείχνει πού να ψάξει ο ελεγκτής το επίσημο κείμενο. Χωρίς καμία, θα έψαχνε
    // από το μηδέν με το ακριβό μοντέλο· μένει για την επόμενη σάρωση.
    // Ενα ζήτημα για επιβεβαιωμένο εύρημα ή απαντημένο ερώτημα. Ποτέ `claude`, ποτέ κώδικας.
    const openIssue = async (f: Finding, verdict: Verdict, item: Item, officialUrl: string) => {
      out.verified++;
      const loc = locate(item, f.currentText, d.read);
      const accepted: Accepted = { finding: f, verdict: { ...verdict, officialUrl }, item, location: loc.path, exact: loc.exact };
      const labels = labelsFor(item, loc.path, verdict.termsImpact || f.termsImpact);
      const title = issueTitle(accepted);
      const body = issueBody(accepted, topic.title, d.runUrl);
      if (d.dryRun) {
        d.log(`  [δοκιμή] θα άνοιγε: ${title} [${labels.join(', ')}]\n${body}`);
      } else {
        const n = await d.repo.createIssue(title, body, labels);
        out.opened.push(n);
        d.log(`  ζήτημα #${n}: ${title} [${labels.join(', ')}]`);
      }
    };

    // ΑΝΟΙΧΤΑ ΝΟΜΙΚΑ ΕΡΩΤΗΜΑΤΑ (questions.ts), μόνο στο daily. Ο δρομέας κατεβάζει
    // την επίσημη πηγή κατευθείαν (ο διακομιστής του API παίρνει 403 στο aade.gr)
    // και η κρίση γίνεται πάνω στο απόσπασμα: φθηνό, χωρίς αναζήτηση. Οτι δεν
    // απαντηθεί με αυτολεξεί απόσπασμα που βρίσκεται στο κείμενο είναι «αβέβαιο»
    // και δεν γράφει ποτέ αποτύπωμα απόρριψης.
    if (topic.id === 'daily' && !stopped) {
      for (const q of QUESTIONS) {
        const subject = `questions/${q.id}`;
        if (open.some((i) => (i.body ?? '').split('\n').some((l) => l.trim() === questionMarker(q.id)))) continue;
        const item = byId.get(subject);
        if (!item) continue;
        const retry = (why: string) => d.log(`  ${subject}: αβέβαιο (${why}), θα ξαναδοκιμαστεί στην επόμενη εκτέλεση.`);
        if (!d.http) { retry('ανάκτηση από τον δρομέα ανενεργή σε αυτό το περιβάλλον'); continue; }
        if (!canSpend(tally.usd, DOC_VERIFY_RESERVE_USD, runCap)) { retry('δεν χωράει στο όριο της εκτέλεσης'); continue; }
        const r = await runnerFetch(q.officialUrl, official, { fetch: d.http, pdfToText: d.pdfToText ?? jsPdfText });
        d.log(`  ${subject}: ανάκτηση από τον δρομέα: ${r.host} · HTTP ${r.status ?? '-'} · ${r.bytes} bytes · κείμενο: ${r.ok && r.text ? 'ναι' : 'όχι'}${r.ok ? '' : ` (${r.why})`}.`);
        if (!r.ok || !r.text) { retry('η επίσημη πηγή δεν κατέβηκε'); continue; }
        const ex = excerptAround(r.text, q.terms);
        if (!ex) { retry('οι όροι του ερωτήματος δεν βρέθηκαν στο έγγραφο'); continue; }
        const f: Finding = { subject, claim: q.question, currentValue: '', currentText: '', newValue: 'απάντηση από το επίσημο κείμενο', effectiveDate: '', officialUrl: r.url, secondUrl: '', confidence: 1, termsImpact: false };
        const w = await verifyWithDocument(d.client, f, item, r.url, ex, runCap, tally.usd, 'question');
        tally = sumTally(tally, w.tally);
        for (const c of w.calls) d.log(`  κλήση απάντησης ${subject}, ${callLine(c)}`);
        if (w.overrun) { overran(subject); break; }
        if (!w.verdict || w.verdict.verdict !== 'confirmed') { retry(w.verdict ? `ο ελεγκτής: ${w.verdict.verdict}` : `χωρίς κρίση: ${w.why}`); continue; }
        const dec = decide(w.verdict, official, new Map([[r.url, r.text]]));
        if (!dec.ok) { retry(dec.why); continue; }
        await openIssue(f, w.verdict, item, dec.officialUrl);
      }
    }

    const candidates = fresh.filter((f) => {
      if (f.officialUrl || f.secondUrl || resolveFek(f).length) return true;
      d.log(`  ${f.subject}: καμία διεύθυνση ούτε ΦΕΚ από τη σάρωση, χωρίς επαλήθευση.`);
      return false;
    });

    // Κρίση πάνω σε έγγραφο που κατεβάζει ο δρομέας: ένα απόσπασμα, μία κλήση χωρίς
    // εργαλεία ιστού (όπως το R1, ~0,10$). `null` όταν δεν κατέβηκε ή δεν βρέθηκαν οι όροι.
    // ΕΝΑ ΚΑΤΕΒΑΣΜΑ ΑΝΑ ΕΓΓΡΑΦΟ ΑΝΑ ΕΚΤΕΛΕΣΗ (run 46429194047: το ίδιο ΦΕΚ των
    // 825 KB κατέβηκε τρεις φορές για τρία ευρήματα).
    const downloaded = new Map<string, RunnerResult>();
    const docVerdict = async (f: Finding, item: Item, target: string, hint?: Verdict | null): Promise<{ verdict: Verdict; fetched: Map<string, string | null> } | null> => {
      if (!d.http) { d.log(`  ${f.subject}: ανάκτηση από τον δρομέα ανενεργή σε αυτό το περιβάλλον.`); return null; }
      if (!canSpend(tally.usd, DOC_VERIFY_RESERVE_USD, runCap)) { d.log(`  ${f.subject}: δεν χωράει κρίση πάνω σε έγγραφο.`); return null; }
      let r = downloaded.get(target);
      if (r) d.log(`  ${f.subject}: ήδη κατεβασμένο σε αυτή την εκτέλεση: ${r.host} · ${r.bytes} bytes.`);
      else {
        r = await runnerFetch(target, official, { fetch: d.http, pdfToText: d.pdfToText ?? jsPdfText });
        downloaded.set(target, r);
        d.log(`  ${f.subject}: ανάκτηση από τον δρομέα: ${r.host} · HTTP ${r.status ?? '-'} · ${r.bytes} bytes · κείμενο: ${r.ok && r.text ? 'ναι' : 'όχι'}${r.ok ? '' : ` (${r.why})`}.`);
      }
      if (!r.ok || !r.text) return null;
      // Αγκύρωση στο ΘΕΜΑ του ευρήματος, όχι μόνο στον αριθμό του νόμου (που στο ΦΕΚ
      // γράφεται «ΝΟΜΟΣ ΥΠ’ ΑΡΙΘΜ. 5355», μόνο στην κεφαλίδα).
      const a = anchorExcerpt(r.text, { claim: `${f.claim} ${hint?.quote ?? ''}`, newValue: hint?.newValue || f.newValue, currentValue: f.currentValue, fek: f.fek }, item.label);
      if (!a) { d.log(`  ${f.subject}: δεν βρέθηκε σημείο αναφοράς στο έγγραφο (θέμα, ημερομηνίες, άρθρα, αριθμός νόμου).`); return null; }
      d.log(`  ${f.subject}: απόσπασμα: ${a.excerpt.length} χαρακτήρες γύρω από ${a.hits.slice(0, 6).map((h) => `«${h}»`).join(', ')}.`);
      const w = await verifyWithDocument(d.client, f, item, r.url, a.excerpt, runCap, tally.usd);
      tally = sumTally(tally, w.tally);
      for (const c of w.calls) d.log(`  κλήση κρίσης πάνω στο έγγραφο ${f.subject}, ${callLine(c)}`);
      if (w.overrun) { overran(f.subject); return null; }
      if (!w.verdict) { d.log(`  ${f.subject}: χωρίς κρίση πάνω στο έγγραφο (${w.why}).`); return null; }
      return { verdict: w.verdict, fetched: new Map([[r.url, r.text]]) };
    };

    for (const f of verificationOrder(candidates, byId).slice(0, MAX_VERIFY_PER_RUN)) {
      if (stopped) break;
      if (!canSpend(tally.usd, DOC_VERIFY_RESERVE_USD, runCap)) {
        d.log('Δεν χωράει άλλη επαλήθευση σε αυτή την εκτέλεση· τα υπόλοιπα θα ξαναβρεθούν στην επόμενη.');
        break;
      }
      const item = byId.get(f.subject)!;
      // Ειδησεογραφική διεύθυνση στη θέση της επίσημης μετρά ως δευτερογενής.
      const asked = isOfficial(f.officialUrl, official) ? f : { ...f, officialUrl: '', secondUrl: f.secondUrl || f.officialUrl };
      let verdict: Verdict | null = null;
      let fetched = new Map<string, string | null>();
      let noVerdictWhy = 'καμία επίσημη πηγή δεν διαβάστηκε';
      const tried = new Set<string>();

      // 1. Ο ΔΡΟΜΕΑΣ ΠΡΩΤΑ (run 46400083216: η επαλήθευση μέσω ιστού κόστισε 0,5041$).
      // Το ΦΕΚ του ευρήματος και η επίσημη διεύθυνση της σάρωσης, χωρίς εργαλεία
      // ιστού του μοντέλου (resolve.ts).
      for (const x of resolveFek(asked)) d.log(`  ${f.subject}: ΦΕΚ: ${x.label} από ${x.from}.`);
      for (const target of resolveTargets(asked, official).slice(0, 2)) {
        if (stopped) break;
        tried.add(target);
        const got = await docVerdict(f, item, target);
        if (got) {
          verdict = got.verdict;
          fetched = got.fetched;
          if (verdict.verdict !== 'uncertain') break;
        }
      }
      if (stopped) break;

      // ΑΠΟΤΥΧΙΑ ΑΝΑΚΤΗΣΗΣ ΔΕΝ ΕΙΝΑΙ ΑΠΟΡΡΙΨΗ. Αν η επίσημη σελίδα δεν διαβάστηκε
      // (καμία δεν άνοιξε, ή άνοιξε άλλη από αυτή που ονόμασε ο ελεγκτής), η
      // κρίση είναι «αβέβαιο», όποια λέξη κι αν έγραψε και το εύρημα
      // ξαναδοκιμάζεται. Μόνο απόρριψη πάνω σε σελίδα που διαβάστηκε μπαίνει στον
      // λογαριασμό: εκείνη μπλοκάρει νέα επαλήθευση για όλο τον μήνα.
      const pageMissing = (): boolean => {
        if (!verdict || ![...fetched.keys()].some((u) => isOfficial(u, official))) return true;
        if (verdict.verdict === 'uncertain') return false;
        const x = decide(verdict, official, fetched);
        return !x.ok && x.missing === true;
      };
      const settled = (): boolean => !!verdict && verdict.verdict !== 'uncertain' && !pageMissing();

      // 2. ΤΕΛΕΥΤΑΙΑ ΛΥΣΗ: επαλήθευση μέσω ιστού. Το converse την αρνείται αν το
      // χειρότερο κόστος της (200.000 tokens ανά αναζήτηση σε επίσημους τομείς)
      // δεν χωράει στο υπόλοιπο: τότε «αβέβαιο», νέα δοκιμή αύριο.
      if (!settled()) {
        const v = await verify(d.client, asked, item, official, runCap, tally.usd, s.variant);
        tally = sumTally(tally, v.tally);
        for (const c of v.calls) d.log(`  κλήση επαλήθευσης ${f.subject}, ${callLine(c)}`);
        if (v.overrun) { overran(f.subject); break; }
        if (v.toolErrors.length) d.log(`  ${f.subject}: κωδικοί σφάλματος επαλήθευσης: ${errorCodes(v.toolErrors)}.`);
        if (v.verdict) {
          verdict = v.verdict;
          fetched = v.fetched;
        } else if (v.why === 'όριο εκτέλεσης') noVerdictWhy = 'η επαλήθευση μέσω ιστού δεν χωράει στο όριο της εκτέλεσης';
        else noVerdictWhy = `χωρίς κρίση: ${v.why}`;
        // Ο δρομέας ξαναδοκιμάζει ό,τι απέτυχε στον διακομιστή (π.χ. api.et.gr).
        if (!settled()) {
          const target = [...v.failedFetches, verdict?.officialUrl].find((u) => officialHttps(u, official) && !fetched.has(u) && !tried.has(u));
          if (target) {
            const got = await docVerdict(f, item, target, verdict);
            if (got) {
              verdict = got.verdict;
              fetched = got.fetched;
            }
          }
        }
      }
      if (!verdict || pageMissing() || verdict.verdict === 'uncertain') {
        const why = !verdict ? noVerdictWhy : verdict.verdict === 'uncertain' && !pageMissing() ? 'διφορούμενη πηγή' : 'η επίσημη σελίδα δεν διαβάστηκε';
        d.log(`  ${f.subject}: αβέβαιο (${why}), θα ξαναδοκιμαστεί στην επόμενη εκτέλεση.`);
        continue;
      }
      if (verdict.verdict === 'rejected') rejectedNow.push(claimHash(f.subject, f.newValue));
      const dec = decide(verdict, official, fetched);
      if (!dec.ok) {
        d.log(`  ${f.subject}: απορρίφθηκε, ${dec.why}.`);
        continue;
      }
      await openIssue(f, verdict, item, dec.officialUrl);
    }
  } finally {
    out.tally = tally;
    d.log(`Κόστος: ${usd(tally.usd)} · είσοδος ${tally.input} · έξοδος ${tally.output} · αναζητήσεις ${tally.searches} · ανακτήσεις ${tally.fetches}.`);
    await d.repo.comment(
      ledgerNo,
      ledgerComment({ when, topic: label, tally, scanned: out.scanned, verified: out.verified, opened: out.opened.length, runUrl: d.runUrl, rejected: rejectedNow, feedFails }),
    );
  }
  return out;
}

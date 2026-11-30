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
import { MAX_VERIFY_PER_RUN, MONTHLY_CAP_USD, TOPICS, type TopicId } from './config';
import { budgetGate, canSpend, emptyTally, sumTally, usd, type Tally } from './cost';
import { itemsFor, locate, officialDomains, type Item } from './context';
import { scan, verify, VERIFY_RESERVE_USD, type Client } from './agent';
import { decide } from './accept';
import { claimHash, hashesIn, issueBody, issueTitle, labelsFor, ledgerComment, ledgerTitle, ledgerTotal, normValue, type Accepted } from './issue';
import type { Finding } from './schema';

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
};

export type Outcome = { ran: boolean; tally: Tally; scanned: number; verified: number; opened: number[]; skipped?: string };

/**
 * Οι κωδικοί σφάλματος με πλήθος, π.χ. «web_search:invalid_tool_input ×5».
 * Μόνο κωδικοί του API (λατινικά, κάτω παύλες): τίποτα από σελίδα τρίτου.
 */
export function errorCodes(errors: string[]): string {
  if (!errors.length) return 'κανένας';
  const counts = new Map<string, number>();
  for (const e of errors) {
    const safe = e.replace(/[^a-z0-9_:]/gi, '').slice(0, 80);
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

export async function runResearch(d: Deps): Promise<Outcome> {
  const topic = TOPICS[d.topic];
  const iso = d.now.toISOString();
  const when = `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
  const ledgerNo = await d.repo.ledger(ledgerTitle(iso.slice(0, 7)), LEDGER_LABEL);
  const spent = ledgerTotal(await d.repo.comments(ledgerNo));
  const gate = budgetGate(spent, topic.maxRunUsd, MONTHLY_CAP_USD);
  d.log(`Θέμα ${topic.id}: ξοδεμένα του μήνα ${usd(spent)} από ${usd(MONTHLY_CAP_USD)}.`);

  let tally = emptyTally();
  const out: Outcome = { ran: false, tally, scanned: 0, verified: 0, opened: [] };
  if (!gate.run) {
    out.skipped = gate.why;
    d.log(`Δεν τρέχει: ${gate.why}.`);
    await d.repo.comment(ledgerNo, ledgerComment({ when, topic: topic.id, tally, scanned: 0, verified: 0, opened: 0, skipped: gate.why, runUrl: d.runUrl }));
    return out;
  }
  out.ran = true;
  const runCap = Math.min(topic.maxRunUsd, gate.left);

  try {
    const items = itemsFor(topic, d.read);
    const byId = new Map<string, Item>(items.map((i) => [i.id, i]));
    const official = officialDomains(d.read);

    const s = await scan(d.client, topic, items, iso.slice(0, 10), runCap);
    tally = sumTally(tally, s.tally);
    out.scanned = s.findings.length;
    d.log(`Σάρωση: ${s.findings.length} υποψήφια, ${s.rejected.length} απορρίφθηκαν από το σχήμα, τέλος «${s.stop}». ${s.note}`);
    for (const r of s.rejected) d.log(`  σχήμα: ${r.why}`);
    d.log(`Εργαλεία ιστού: ${s.variant}, κωδικοί σφάλματος: ${errorCodes(s.toolErrors)}.`);

    const open = await d.repo.openIssues('research');
    const fresh = freshFindings(s.findings, hashesIn(open.map((i) => i.body)));
    d.log(`Νέα μετά την αφαίρεση των ήδη ανοιχτών: ${fresh.length}.`);

    for (const f of fresh.slice(0, MAX_VERIFY_PER_RUN)) {
      if (!canSpend(tally.usd, VERIFY_RESERVE_USD, runCap)) {
        d.log('Δεν χωράει άλλη επαλήθευση σε αυτή την εκτέλεση· τα υπόλοιπα θα ξαναβρεθούν στην επόμενη.');
        break;
      }
      const item = byId.get(f.subject)!;
      const v = await verify(d.client, f, item, official, runCap, tally.usd, s.variant);
      tally = sumTally(tally, v.tally);
      if (v.toolErrors.length) d.log(`  ${f.subject}: κωδικοί σφάλματος επαλήθευσης: ${errorCodes(v.toolErrors)}.`);
      if (!v.verdict) {
        d.log(`  ${f.subject}: χωρίς κρίση (${v.why}).`);
        continue;
      }
      const dec = decide(v.verdict, official, v.fetched);
      if (!dec.ok) {
        d.log(`  ${f.subject}: απορρίφθηκε, ${dec.why}.`);
        continue;
      }
      out.verified++;
      const loc = locate(item, f.currentText, d.read);
      const accepted: Accepted = { finding: f, verdict: { ...v.verdict, officialUrl: dec.officialUrl }, item, location: loc.path, exact: loc.exact };
      const labels = labelsFor(item, loc.path, v.verdict.termsImpact || f.termsImpact);
      const title = issueTitle(accepted);
      const body = issueBody(accepted, topic.title, d.runUrl);
      if (d.dryRun) {
        d.log(`  [δοκιμή] θα άνοιγε: ${title} [${labels.join(', ')}]\n${body}`);
      } else {
        const n = await d.repo.createIssue(title, body, labels);
        out.opened.push(n);
        d.log(`  ζήτημα #${n}: ${title} [${labels.join(', ')}]`);
      }
    }
  } finally {
    out.tally = tally;
    d.log(`Κόστος: ${usd(tally.usd)} · είσοδος ${tally.input} · έξοδος ${tally.output} · αναζητήσεις ${tally.searches} · ανακτήσεις ${tally.fetches}.`);
    await d.repo.comment(
      ledgerNo,
      ledgerComment({ when, topic: topic.id, tally, scanned: out.scanned, verified: out.verified, opened: out.opened.length, runUrl: d.runUrl }),
    );
  }
  return out;
}

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΚΟΣΤΟΣ ΚΑΙ Ο ΦΡΑΓΜΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Κάθε απάντηση του API φέρνει `usage`. Το κόστος βγαίνει από εκεί × τις τιμές
// του config.ts, ποτέ από εκτίμηση. Ο φραγμός ρωτά ΠΡΙΝ από κάθε εκτέλεση: αν
// τα ξοδεμένα του μήνα συν το χειρότερο κόστος αυτής της εκτέλεσης περνούν το
// όριο, η εκτέλεση δεν γίνεται.
// ═══════════════════════════════════════════════════════════════════════════
import { CACHE_WRITE_FACTOR, PRICES, UNKNOWN_PRICE, USD_PER_SEARCH } from './config';

/** Το υποσύνολο του `usage` που χρειαζόμαστε (ταιριάζει με Usage και BetaUsage). */
export type UsageLike = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  server_tool_use?: { web_search_requests?: number | null; web_fetch_requests?: number | null } | null;
};

export type Tally = {
  usd: number;
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
  searches: number;
  fetches: number;
  calls: number;
};

export const emptyTally = (): Tally => ({ usd: 0, input: 0, output: 0, cacheWrite: 0, cacheRead: 0, searches: 0, fetches: 0, calls: 0 });

/** Δολάρια μιας απάντησης. `model`: το μοντέλο που ΑΠΑΝΤΗΣΕ (response.model). */
export function costOf(usage: UsageLike, model: string): number {
  const p = PRICES[model] ?? UNKNOWN_PRICE;
  const write = usage.cache_creation_input_tokens ?? 0;
  const read = usage.cache_read_input_tokens ?? 0;
  const searches = usage.server_tool_use?.web_search_requests ?? 0;
  return (
    (usage.input_tokens * p.input + write * p.input * CACHE_WRITE_FACTOR + read * p.cacheRead + usage.output_tokens * p.output) / 1e6 +
    searches * USD_PER_SEARCH
  );
}

export function addUsage(t: Tally, usage: UsageLike, model: string): Tally {
  return {
    usd: t.usd + costOf(usage, model),
    // Με μνήμη (cache) το `input_tokens` μετρά μόνο ό,τι ήρθε ΜΕΤΑ το τελευταίο
    // σημείο μνήμης· η πρώτη δοκιμή (30/11/2026) έγραψε «10» ενώ διαβάστηκαν
    // χιλιάδες. Η είσοδος που γράφουμε είναι ΟΛΗ: απλή + εγγραφή + ανάγνωση. Οι δύο
    // τελευταίες μένουν και χωριστά, γιατί κοστίζουν διαφορετικά (costOf).
    input: t.input + usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0),
    output: t.output + usage.output_tokens,
    cacheWrite: t.cacheWrite + (usage.cache_creation_input_tokens ?? 0),
    cacheRead: t.cacheRead + (usage.cache_read_input_tokens ?? 0),
    searches: t.searches + (usage.server_tool_use?.web_search_requests ?? 0),
    fetches: t.fetches + (usage.server_tool_use?.web_fetch_requests ?? 0),
    calls: t.calls + 1,
  };
}

export function sumTally(a: Tally, b: Tally): Tally {
  return {
    usd: a.usd + b.usd,
    input: a.input + b.input,
    output: a.output + b.output,
    cacheWrite: a.cacheWrite + b.cacheWrite,
    cacheRead: a.cacheRead + b.cacheRead,
    searches: a.searches + b.searches,
    fetches: a.fetches + b.fetches,
    calls: a.calls + b.calls,
  };
}

export type Gate = { run: true; left: number } | { run: false; why: string };

/**
 * Ο φραγμός του μήνα. Τρέχει μόνο αν `spent + worst <= cap`. Αν τα ξοδεμένα δεν
 * διαβάστηκαν (null), ΔΕΝ τρέχει: χωρίς λογαριασμό δεν ξέρουμε πόσα μένουν.
 */
export function budgetGate(spent: number | null, worst: number, cap: number): Gate {
  if (spent === null || !Number.isFinite(spent)) return { run: false, why: 'δεν διαβάστηκε το κόστος του μήνα' };
  if (spent + worst > cap) {
    return { run: false, why: `ξοδεμένα ${usd(spent)} + χειρότερο ${usd(worst)} > όριο ${usd(cap)}` };
  }
  return { run: true, left: cap - spent };
}

/** Πριν από κάθε κλήση μέσα στην εκτέλεση: χωράει ακόμη μία; */
export function canSpend(runSoFar: number, reserve: number, runCap: number): boolean {
  return runSoFar + reserve <= runCap;
}

export function usd(n: number): string {
  return `$${n.toFixed(4)}`;
}

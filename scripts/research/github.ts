// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ GITHUB: ΜΟΝΟ ΖΗΤΗΜΑΤΑ ΚΑΙ ΣΧΟΛΙΑ
// ─────────────────────────────────────────────────────────────────────────
// Το διακριτικό της ροής έχει `issues: write` και `contents: read`. Ο κώδικας
// εδώ δεν μπορεί να γράψει αρχείο ούτε να ανοίξει PR και δεν το επιχειρεί.
// Το `fetch` περνιέται απ' έξω, ώστε τα τεστ να μην αγγίζουν ποτέ το δίκτυο.
// ═══════════════════════════════════════════════════════════════════════════

export type Fetch = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

type IssueRow = { number: number; title: string; body: string | null; pull_request?: unknown };
type CommentRow = { body: string | null };

export class GitHub {
  constructor(
    private readonly repo: string,
    private readonly token: string,
    private readonly http: Fetch,
  ) {}

  private async call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const res = await this.http(`https://api.github.com/repos/${this.repo}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${this.token}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'content-type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`GitHub ${method} ${path}: ${res.status}`);
    return (await res.json()) as T;
  }

  /** Ολα τα ανοιχτά ζητήματα με μια ετικέτα (χωρίς PR), σε σελίδες των 100. */
  async openIssues(label: string): Promise<IssueRow[]> {
    const out: IssueRow[] = [];
    for (let page = 1; page <= 10; page++) {
      const rows = await this.call<IssueRow[]>(`/issues?state=open&labels=${encodeURIComponent(label)}&per_page=100&page=${page}`);
      out.push(...rows.filter((r) => !r.pull_request));
      if (rows.length < 100) break;
    }
    return out;
  }

  async comments(issue: number): Promise<string[]> {
    const out: string[] = [];
    for (let page = 1; page <= 10; page++) {
      const rows = await this.call<CommentRow[]>(`/issues/${issue}/comments?per_page=100&page=${page}`);
      out.push(...rows.map((r) => r.body ?? ''));
      if (rows.length < 100) break;
    }
    return out;
  }

  async createIssue(title: string, body: string, labels: string[]): Promise<number> {
    if (labels.includes('claude')) throw new Error('η ετικέτα claude μπαίνει μόνο από άνθρωπο');
    const r = await this.call<{ number: number }>('/issues', 'POST', { title, body, labels });
    return r.number;
  }

  async comment(issue: number, body: string): Promise<void> {
    await this.call(`/issues/${issue}/comments`, 'POST', { body });
  }

  /** Το ζήτημα του λογαριασμού του μήνα· το ανοίγει αν λείπει. */
  async ledger(title: string, label: string): Promise<number> {
    const found = (await this.openIssues(label)).find((i) => i.title === title);
    if (found) return found.number;
    return this.createIssue(
      title,
      'Ο λογαριασμός των βοηθών έρευνας για τον μήνα. Ενα σχόλιο ανά εκτέλεση, με tokens, αναζητήσεις και δολάρια. Ο φραγμός διαβάζει το σύνολο από εδώ πριν από κάθε εκτέλεση. Τεκμηρίωση: docs/org/ergaleia/erevna.md',
      [label],
    );
  }
}

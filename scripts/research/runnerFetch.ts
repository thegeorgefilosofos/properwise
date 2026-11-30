// ═══════════════════════════════════════════════════════════════════════════
// Ο ΔΡΟΜΕΑΣ ΚΑΤΕΒΑΖΕΙ ΤΟ ΕΠΙΣΗΜΟ ΕΓΓΡΑΦΟ ΟΤΑΝ Ο ΔΙΑΚΟΜΙΣΤΗΣ ΔΕΝ ΜΠΟΡΕΙ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (run 46379719377, 30/11/2026). Ο ελεγκτής βρήκε το ΦΕΚ του
// ν. 5355/2026, αλλά κάθε ανάκτηση γύρισε `web_fetch:url_not_accessible@api.et.gr`:
// ο διακομιστής ανάκτησης του API δεν φτάνει στο api.et.gr. Το ίδιο έγγραφο το
// κατεβάζει κανονικά ένας δρομέας του GitHub Actions.
//
// ΤΙ ΚΑΝΕΙ. Κατεβάζει ΜΙΑ διεύθυνση με το fetch του Node και βγάζει κείμενο:
// pdftotext (poppler-utils, εγκατεστημένο στη ροή) για PDF, με εφεδρεία τον
// αναγνώστη PDF του αποθετηρίου (lib/pdf/pdfText.ts)· απλό καθάρισμα για HTML.
//
// ΦΡΑΓΜΟΙ, ΟΛΟΙ ΠΡΙΝ ΑΠΟ ΤΟ ΔΙΚΤΥΟ ΟΠΟΥ ΓΙΝΕΤΑΙ:
//   - μόνο https και μόνο τομέας της λίστας OFFICIAL_DOMAINS, με new URL()
//   - ανακατευθύνσεις με το χέρι, το πολύ 3, η καθεμία ξαναελέγχεται
//   - το πολύ 10 MB, μετρημένα όσο φτάνουν τα bytes (όχι μόνο η δήλωση)
//   - λήξη χρόνου
// Στο αρχείο καταγραφής πάνε τομέας, bytes και αν βγήκε κείμενο. Ποτέ περιεχόμενο.
// ═══════════════════════════════════════════════════════════════════════════
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { extractPdfText } from '../../lib/pdf/pdfText';
import { isOfficial } from './context';

export const RUNNER_MAX_BYTES = 10 * 1024 * 1024;
export const RUNNER_TIMEOUT_MS = 20_000;
export const RUNNER_MAX_REDIRECTS = 3;
/** Πόσο κείμενο γύρω από κάθε όρο και πόσο συνολικά πάει στη δεύτερη κρίση. */
export const EXCERPT_RADIUS = 1500;
export const EXCERPT_MAX = 12_000;

export type HttpFetch = (url: string, init: { redirect: 'manual'; signal: AbortSignal }) => Promise<Response>;
export type PdfToText = (bytes: Uint8Array) => Promise<string | null>;
export type RunnerDeps = { fetch: HttpFetch; pdfToText: PdfToText };

export type RunnerResult =
  | { ok: true; url: string; host: string; bytes: number; status: number; text: string | null }
  | { ok: false; url: string; host: string; bytes: number; status?: number; why: string };

const hostOf = (u: URL): string => u.hostname.toLowerCase().replace(/[^a-z0-9.-]/g, '');

function allowed(raw: string, official: readonly string[]): URL | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || !isOfficial(u.href, official)) return null;
  return u;
}

/** Διαβάζει το σώμα με όριο bytes· σταματά μόλις το ξεπεράσει. */
async function readCapped(res: Response): Promise<Uint8Array | null> {
  if (!res.body) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > RUNNER_MAX_BYTES) {
      await reader.cancel().catch(() => {});
      return null;
    }
    parts.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.byteLength;
  }
  return out;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === '#') {
        const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : ' ';
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

/** Ο αναγνώστης PDF του αποθετηρίου: εφεδρεία όταν λείπει το pdftotext. */
export const jsPdfText: PdfToText = async (bytes) => {
  const r = extractPdfText(bytes);
  return r.failure ? null : r.lines.join('\n');
};

/** pdftotext από το poppler-utils· χωρίς αυτό, ο αναγνώστης του αποθετηρίου. */
export const pdftotextCli: PdfToText = async (bytes) => {
  const dir = mkdtempSync(join(tmpdir(), 'erevna-'));
  const file = join(dir, 'doc.pdf');
  try {
    writeFileSync(file, bytes);
    const text = await new Promise<string | null>((resolve) => {
      execFile('pdftotext', ['-enc', 'UTF-8', '-q', file, '-'], { timeout: 30_000, maxBuffer: 50 * 1024 * 1024 }, (err, stdout) => {
        resolve(err ? null : stdout);
      });
    });
    return text && text.trim() ? text : jsPdfText(bytes);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

/** Κατεβάζει μία επίσημη διεύθυνση και βγάζει το κείμενό της. Δεν πετά ποτέ εξαίρεση. */
export async function runnerFetch(raw: string, official: readonly string[], deps: RunnerDeps): Promise<RunnerResult> {
  let u = allowed(raw, official);
  if (!u) {
    let host = '';
    try {
      host = hostOf(new URL(raw));
    } catch {
      /* άκυρη διεύθυνση */
    }
    return { ok: false, url: raw, host, bytes: 0, why: 'όχι https σε επίσημο τομέα' };
  }
  try {
    for (let hop = 0; hop <= RUNNER_MAX_REDIRECTS; hop++) {
      const res = await deps.fetch(u.href, { redirect: 'manual', signal: AbortSignal.timeout(RUNNER_TIMEOUT_MS) });
      if (res.status >= 300 && res.status < 400) {
        const next = allowed(new URL(res.headers.get('location') ?? '', u).href, official);
        if (!next) return { ok: false, url: u.href, host: hostOf(u), bytes: 0, why: 'ανακατεύθυνση εκτός επίσημων τομέων' };
        u = next;
        continue;
      }
      if (res.status !== 200) return { ok: false, url: u.href, host: hostOf(u), bytes: 0, status: res.status, why: `HTTP ${res.status}` };
      const declared = Number(res.headers.get('content-length') ?? 0);
      if (declared > RUNNER_MAX_BYTES) return { ok: false, url: u.href, host: hostOf(u), bytes: declared, why: 'πάνω από 10 MB' };
      const body = await readCapped(res);
      if (!body) return { ok: false, url: u.href, host: hostOf(u), bytes: RUNNER_MAX_BYTES, why: 'πάνω από 10 MB' };
      const type = (res.headers.get('content-type') ?? '').toLowerCase();
      const isPdf = type.includes('pdf') || (body[0] === 0x25 && body[1] === 0x50 && body[2] === 0x44 && body[3] === 0x46);
      const text = isPdf ? await deps.pdfToText(body) : htmlToText(new TextDecoder('utf-8').decode(body));
      return { ok: true, url: u.href, host: hostOf(u), bytes: body.byteLength, status: res.status, text: text && text.trim() ? text : null };
    }
    return { ok: false, url: u.href, host: hostOf(u), bytes: 0, why: 'πολλές ανακατευθύνσεις' };
  } catch (e) {
    return { ok: false, url: u.href, host: hostOf(u), bytes: 0, why: e instanceof Error ? e.name : 'σφάλμα δικτύου' };
  }
}

/**
 * Τα κομμάτια του κειμένου γύρω από τους όρους (αριθμός νόμου, νέα τιμή,
 * αρχή του αποσπάσματος), ενωμένα και φραγμένα. `null` όταν δεν βρέθηκε κανένας
 * όρος: τότε δεν υπάρχει τι να κρίνει η δεύτερη κλήση και δεν πληρώνεται.
 */
export function excerptAround(text: string, terms: string[]): string | null {
  const hay = text.normalize('NFC');
  const low = hay.toLowerCase();
  const spans: [number, number][] = [];
  for (const t of terms.map((x) => x.normalize('NFC').toLowerCase().trim()).filter((x) => x.length >= 4)) {
    for (let i = low.indexOf(t); i >= 0 && spans.length < 40; i = low.indexOf(t, i + t.length)) {
      spans.push([Math.max(0, i - EXCERPT_RADIUS), Math.min(hay.length, i + t.length + EXCERPT_RADIUS)]);
    }
  }
  if (!spans.length) return null;
  spans.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
    else merged.push([...s]);
  }
  let out = '';
  for (const [a, b] of merged) {
    const piece = hay.slice(a, b);
    if (out.length + piece.length + 5 > EXCERPT_MAX) {
      out += `${out ? '\n[…]\n' : ''}${piece.slice(0, Math.max(0, EXCERPT_MAX - out.length - 5))}`;
      break;
    }
    out += `${out ? '\n[…]\n' : ''}${piece}`;
  }
  return out.slice(0, EXCERPT_MAX);
}

/** Οι όροι αναζήτησης μέσα στο έγγραφο: αριθμοί νόμων/ΦΕΚ, η νέα τιμή, η αρχή του αποσπάσματος. */
export function termsFor(texts: string[], literals: string[]): string[] {
  const out = new Set<string>();
  for (const t of texts) for (const m of t.matchAll(/\d{1,5}\/\d{4}/g)) out.add(m[0]);
  for (const t of literals) if (t.trim().length >= 6) out.add(t.trim().slice(0, 60));
  return [...out];
}

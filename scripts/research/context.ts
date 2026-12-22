// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΞΕΡΕΙ ΤΟ ΑΠΟΘΕΤΗΡΙΟ ΣΗΜΕΡΑ: ΤΟ ΠΛΑΙΣΙΟ ΚΑΘΕ ΘΕΜΑΤΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Το μοντέλο δεν διαβάζει τον κώδικα. Παίρνει μια λίστα εγγραφών που βγαίνουν
// από τα ΥΠΑΡΧΟΝΤΑ μητρώα, όχι από δεύτερη χειρόγραφη λίστα:
//
//   lib/legal/validity.ts          κάθε ρυθμιζόμενο μέγεθος, πού ζει, πηγή, λήξη
//   data/accounting-sources.json   νόμοι και αποφάσεις στους οποίους κλειδώσαμε
//   data/price-sources.json        πηγές και ημερομηνία ελέγχου των τιμών
//   lib/core/publicTools.ts        οι δημόσιοι υπολογιστές
//   docs/legal/*                   Οροι και Απόρρητο
//
// Κάθε εγγραφή έχει σταθερό αναγνωριστικό και θέση (αρχείο:γραμμή) που τη
// βρίσκει ο ΚΩΔΙΚΑΣ. Το μοντέλο αναφέρει μόνο το αναγνωριστικό· η γραμμή δεν
// είναι ποτέ δική του εικασία.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync, existsSync } from 'node:fs';
import { REGULATED } from '../../lib/legal/validity';
import { PUBLIC_TOOLS } from '../../lib/core/publicTools';
import { GUIDES } from '../../app/odigos/guides';
import { OFFICIAL_DOMAINS, TERMS_FILES, type Topic } from './config';
import { TOOL_FACTS } from './toolFacts';
import { QUESTIONS } from './questions';

export { TOOL_FACTS };

/**
 * Πόσοι οδηγοί μπαίνουν σε μία καθημερινή εκτέλεση. Το πλαίσιο του daily έχει
 * όριο 12.000 χαρακτήρων (κόστος: το ξαναδιαβάζει κάθε γύρος του βρόχου), άρα
 * οι φορολογικοί οδηγοί ΕΝΑΛΛΑΣΣΟΝΤΑΙ ανά ημέρα του μήνα και περνούν όλοι μέσα
 * σε λίγες ημέρες. Οι οδηγοί δανείων και προγραμμάτων είναι λίγοι και μπαίνουν
 * όλοι στο εβδομαδιαίο.
 */
export const DAILY_GUIDES_PER_RUN = 2;

/** Οι οδηγοί ενός θέματος: φορολογικοί στο daily, δάνεια/προγράμματα στο weekly. */
function guidesOf(topic: Topic): typeof GUIDES[number][] {
  if (topic.id === 'daily') return GUIDES.filter((g) => g.topic !== 'agora');
  if (topic.id === 'weekly') return GUIDES.filter((g) => g.topic === 'agora');
  return [];
}

/** Η εναλλαγή: ποιοι οδηγοί του daily μπαίνουν την ημέρα `day` (1-31). */
export function rotate<T>(list: readonly T[], day: number, per: number): T[] {
  if (list.length <= per) return [...list];
  const start = (((day - 1) * per) % list.length + list.length) % list.length;
  return Array.from({ length: per }, (_, k) => list[(start + k) % list.length]);
}

export type Item = {
  id: string;
  label: string;
  /** Τι λέει σήμερα (τιμή ή περιγραφή). */
  current: string;
  /** Τα αρχεία όπου ζει η τιμή. Το πρώτο είναι το κύριο. */
  files: string[];
  /** Η εγγραφή στο μητρώο της, ως αρχείο:γραμμή. */
  where: string;
  source: string;
  validTo: string | null;
  /** Ο νόμος ή η απόφαση που περιμένει η εγγραφή και από πότε. */
  pending?: { title: string; since: string };
};

type Reader = (path: string) => string | null;

const readRepo: Reader = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null);

/** Η πρώτη γραμμή (από 1) που περιέχει το κείμενο, ή null. */
export function lineOf(text: string | null, needle: string): number | null {
  if (!text || !needle.trim()) return null;
  const i = text.indexOf(needle);
  if (i < 0) return null;
  return text.slice(0, i).split('\n').length;
}

/**
 * Πού δείχνει ένα εύρημα. Αν το μοντέλο έδωσε απόσπασμα που ΥΠΑΡΧΕΙ σε αρχείο
 * της εγγραφής, η γραμμή του αποσπάσματος. Αλλιώς η γραμμή της εγγραφής στο
 * μητρώο της. Ποτέ γραμμή που δεν επαληθεύτηκε εδώ.
 */
export function locate(item: Item, currentText: string, read: Reader = readRepo): { path: string; exact: boolean } {
  const t = currentText.trim();
  if (t.length >= 3) {
    for (const f of item.files) {
      const n = lineOf(read(f), t);
      if (n) return { path: `${f}:${n}`, exact: true };
    }
  }
  return { path: item.where, exact: false };
}

function registryLine(file: string, needle: string, read: Reader): string {
  const n = lineOf(read(file), needle);
  return n ? `${file}:${n}` : file;
}

type AccountingEntry = { title: string; pinned?: string; uses?: string[]; watch?: string; checkedAt?: string };
type PriceSection = { checkedAt?: string; label?: string; sources?: { url: string }[]; providers?: { name: string; url: string; checkedAt?: string }[] };

function json<T>(path: string, read: Reader): T {
  const t = read(path);
  if (!t) throw new Error(`λείπει το ${path}`);
  return JSON.parse(t) as T;
}

/** Ολες οι εγγραφές που αφορούν ένα θέμα. */
export function itemsFor(topic: Topic, read: Reader = readRepo, opts: { day?: number } = {}): Item[] {
  const items: Item[] = [];
  const V = 'lib/legal/validity.ts';
  for (const r of REGULATED) {
    // Οσες περιμένουν νόμο ή απόφαση μπαίνουν σε ΚΑΘΕ καθημερινή εκτέλεση, όποιο
    // κι αν είναι το θέμα τους: το κείμενο που περιμένουν μπορεί να δημοσιευτεί
    // οποιαδήποτε μέρα και δεν πρέπει να «παλιώσει» έξω από το παράθυρο.
    if (!topic.validity.test(r.id) && !(topic.id === 'daily' && r.pending)) continue;
    items.push({
      id: `validity/${r.id}`,
      label: r.label,
      current: r.recheck,
      files: [r.where],
      where: registryLine(V, `id: '${r.id}'`, read),
      source: r.source,
      validTo: r.validTo,
      ...(r.pending ? { pending: { title: r.pending.title, since: r.pending.since } } : {}),
    });
  }

  const A = 'data/accounting-sources.json';
  const acc = json<Record<string, AccountingEntry | string[]>>(A, read);
  for (const [k, v] of Object.entries(acc)) {
    if (k === '_' || Array.isArray(v) || !topic.accounting.test(k)) continue;
    items.push({
      id: `sources/${k}`,
      label: v.title,
      current: v.pinned ?? '',
      files: v.uses ?? [],
      where: registryLine(A, `"${k}": {`, read),
      source: v.watch ?? '',
      validTo: null,
    });
  }

  const P = 'data/price-sources.json';
  const prices = json<Record<string, PriceSection | string>>(P, read);
  for (const [k, v] of Object.entries(prices)) {
    if (typeof v === 'string' || !topic.prices.test(k)) continue;
    const urls = [...(v.sources ?? []).map((s) => s.url), ...(v.providers ?? []).map((p) => p.url)];
    const checked = v.checkedAt ?? (v.providers ?? []).map((p) => `${p.name} ${p.checkedAt ?? '-'}`).join(', ');
    items.push({
      id: `prices/${k}`,
      label: `Τιμές ${k} (${v.label ?? 'ανά πάροχο'})`,
      current: `έλεγχος: ${checked}`,
      files: [P, ...topic.extraFiles.filter((f) => f.startsWith('lib/energy/'))],
      where: registryLine(P, `"${k}": {`, read),
      source: urls.slice(0, 6).join(' '),
      validTo: null,
    });
  }

  const T = 'lib/core/publicTools.ts';
  for (const t of PUBLIC_TOOLS) {
    if (!topic.tools.test(t.href)) continue;
    const facts = TOOL_FACTS[t.href]?.() ?? '';
    items.push({ id: `tools${t.href}`, label: `Υπολογιστής: ${t.label}`, current: facts, files: [T], where: registryLine(T, `'${t.href}'`, read), source: '', validTo: null });
  }

  // Οι οδηγοί, με την περιγραφή τους: βγαίνει από τις ίδιες σταθερές με τους
  // υπολογισμούς (app/odigos/guides.ts), άρα έχει τα ποσά, τα έτη και τα ονόματα
  // προγραμμάτων που γράφει η σελίδα.
  const G = 'app/odigos/guides.ts';
  const all = guidesOf(topic);
  const chosen = topic.id === 'daily' ? rotate(all, opts.day ?? 1, DAILY_GUIDES_PER_RUN) : all;
  for (const g of chosen) {
    const slug = g.href.replace('/odigos/', '');
    items.push({
      id: `guides/${slug}`,
      label: `Οδηγός: ${g.title}`,
      current: g.desc,
      files: [`app/odigos/${slug}/view.tsx`, G],
      where: registryLine(G, `href: '${g.href}'`, read),
      source: '',
      validTo: null,
    });
  }

  for (const f of topic.extraFiles) {
    items.push({ id: `file/${f}`, label: `Τιμές στο ${f}`, current: '', files: [f], where: `${f}:1`, source: '', validTo: null });
  }

  // Ανοιχτά νομικά ερωτήματα (questions.ts): στο daily, με θέση το αρχείο που
  // θα κοίταζε άνθρωπος. Τα απαντά ο κώδικας από την επίσημη πηγή (run.ts).
  if (topic.id === 'daily') {
    for (const q of QUESTIONS) {
      // Η θέση είναι ο ΚΩΔΙΚΑΣ που επηρεάζει η απάντηση (π.χ. η κλίμακα ενοικίων),
      // όχι η εγγραφή στο questions.ts· εκεί κοιτάζει ο άνθρωπος που αποφασίζει.
      items.push({ id: `questions/${q.id}`, label: `Ερώτημα: ${q.label}`, current: q.code.what, files: q.files, where: registryLine(q.code.file, q.code.needle, read), source: q.officialUrl, validTo: null });
    }
  }

  for (const f of TERMS_FILES) {
    items.push({ id: `legal/${f.split('/').pop()!.replace(/\.md$/, '')}`, label: `Νομικό κείμενο ${f}`, current: '', files: [f], where: `${f}:1`, source: '', validTo: null });
  }
  return items;
}

/** Οι επίσημοι τομείς: η σταθερή λίστα συν οι σελίδες των παρόχων από το data/price-sources.json. */
export function officialDomains(read: Reader = readRepo): string[] {
  const out = new Set<string>(OFFICIAL_DOMAINS);
  const prices = json<Record<string, PriceSection | string>>('data/price-sources.json', read);
  for (const v of Object.values(prices)) {
    if (typeof v === 'string') continue;
    for (const u of [...(v.sources ?? []), ...(v.providers ?? [])]) {
      try {
        out.add(new URL(u.url).hostname.replace(/^www\./, ''));
      } catch {
        /* άκυρη διεύθυνση στο μητρώο: δεν γίνεται επίσημη */
      }
    }
  }
  return [...out].sort();
}

/** Η διεύθυνση ανήκει σε επίσημο τομέα (ακριβώς ή υποτομέας του). */
export function isOfficial(url: string, domains: readonly string[]): boolean {
  let host: string;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    host = u.hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    return false;
  }
  return domains.some((d) => host === d || host.endsWith(`.${d}`));
}

/**
 * Πόσο από το «σήμερα» χωράει ανά είδος εγγραφής. Οι σταθερές των υπολογιστών
 * και οι περιγραφές των οδηγών ΕΙΝΑΙ οι τιμές που συγκρίνονται: παίρνουν χώρο.
 * Στο μητρώο ισχύος το «σήμερα» είναι οδηγία ελέγχου για άνθρωπο, όχι τιμή·
 * το όνομα, η λήξη και η εκκρεμότητα αρκούν στη σάρωση.
 */
function currentMax(id: string): number {
  if (id.startsWith('tools/')) return 240;
  if (id.startsWith('guides/')) return 200;
  if (id.startsWith('validity/')) return 40;
  return 80;
}

const clip = (s: string, n: number): string => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/**
 * Το πλαίσιο ως κείμενο για το μοντέλο. Σταθερή σειρά: κρατά τη μνήμη (cache)
 * έγκυρη. ΣΥΜΠΑΓΕΣ: το πλαίσιο του daily έπεφτε 21.000 χαρακτήρες και το
 * ξαναδιάβαζε κάθε γύρος του βρόχου αναζήτησης. Τα αρχεία και τις πηγές μας
 * δεν τα χρειάζεται το μοντέλο: τη θέση τη βρίσκει ο κώδικας από το `id`.
 */
export function renderItems(items: Item[]): string {
  // Η ίδια εκκρεμότητα (π.χ. ένα νομοσχέδιο) αφορά συχνά πολλές εγγραφές: γράφεται
  // ολόκληρη μία φορά και οι επόμενες παραπέμπουν στην πρώτη. Επτά φορές το ίδιο
  // νομοσχέδιο έτρωγαν ~400 χαρακτήρες από το όριο των 12.000.
  const firstOf = new Map<string, string>();
  return items
    .map((i) => {
      const parts = [`[${i.id}] ${clip(i.label, 70)}`];
      if (i.current && !i.id.startsWith('questions/')) parts.push(`σήμερα: ${clip(i.current, currentMax(i.id))}`);
      if (i.validTo) parts.push(`ως ${i.validTo}`);
      if (i.pending) {
        const key = `${i.pending.since}|${i.pending.title}`;
        const first = firstOf.get(key);
        if (first) parts.push(`ΕΚΚΡΕΜΕΙ: ίδιο με [${first}]`);
        else {
          firstOf.set(key, i.id);
          parts.push(`ΕΚΚΡΕΜΕΙ από ${i.pending.since}: ${clip(i.pending.title, 60)}`);
        }
      }
      return parts.join(' · ');
    })
    .join('\n');
}

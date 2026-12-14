// ═══════════════════════════════════════════════════════════════════════════
// ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ: «ΝΕΑ ΠΟΥ ΔΕΝ ΑΓΓΙΖΟΥΝ ΤΙΠΟΤΑ ΑΚΟΜΑ»
// ─────────────────────────────────────────────────────────────────────────
// Οι ροές ειδήσεων (feedRead.ts) δίνουν στη σάρωση τίτλους που ταιριάζουν στο
// θέμα. Οσοι δεν γίνουν εύρημα (κανένα εύρημα δεν έχει τον σύνδεσμό τους) δεν
// αγγίζουν ακόμα τίποτα στον κώδικα. Δεν χάνονται: μαζεύονται σε ΕΝΑ ζήτημα ανά
// εβδομάδα (Δευτέρα ως Κυριακή, UTC), για να τα δει άνθρωπος και να κρίνει αν
// χρειάζεται νέα εγγραφή σε μητρώο, οδηγό ή εργαλείο.
//
// Κάθε εκτέλεση προσθέτει ένα σχόλιο μόνο με ό,τι δεν υπάρχει ήδη (αποτύπωμα
// συνδέσμου στο σημάδι `erevna-lead`). Μόνο τίτλος, πηγή, ημερομηνία, σύνδεσμος.
// Ετικέτα `research`, ΠΟΤΕ `claude`: δεν είναι εργασία, είναι ανάγνωση.
// ═══════════════════════════════════════════════════════════════════════════
import { createHash } from 'node:crypto';
import { clean } from './issue';
import type { Lead } from './feedRead';
import type { Finding } from './schema';

export const LEAD_MARK = 'erevna-lead';
export const DIGEST_LABELS = ['research'] as const;
/** Το πολύ τόσοι τίτλοι σε ένα σχόλιο (ένα θέμα έχει έως 25 ενδείξεις). */
export const DIGEST_MAX_PER_COMMENT = 40;

/** Η Δευτέρα (UTC) της εβδομάδας, ΕΕΕΕ-ΜΜ-ΗΗ. */
export function weekOf(d: Date): string {
  const day = (d.getUTCDay() + 6) % 7; // Δευτέρα 0 … Κυριακή 6
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10);
}

export function digestTitle(week: string): string {
  return `Έρευνα: νέα που δεν αγγίζουν τίποτα ακόμα, εβδομάδα από ${week}`;
}

export function digestBody(week: string): string {
  return [
    `Τίτλοι από τις ροές ειδήσεων της εβδομάδας από ${week} που πέρασαν στη σάρωση ως ενδείξεις, χωρίς να γίνουν εύρημα: δεν αγγίζουν ακόμα τίποτα στον κώδικα.`,
    '',
    'Δεν είναι εργασία ούτε απόδειξη. Αν κάποιος αφορά το PROPERWISE (νέα υποχρέωση, νέο πρόγραμμα, νέο τέλος), η συνέχεια είναι νέα εγγραφή στο μητρώο ισχύος ή πηγών από άνθρωπο, με επίσημη πηγή.',
    '',
    'Κάθε εκτέλεση της έρευνας προσθέτει σχόλιο μόνο με ό,τι δεν υπάρχει ήδη. Πηγή: `scripts/research/feeds.ts`, `scripts/research/digest.ts`.',
  ].join('\n');
}

/** Σύνδεσμος ως σύγκριση: με new URL(), χωρίς θραύσμα. */
function normLink(link: string): string {
  try {
    const u = new URL(link);
    u.hash = '';
    return u.href;
  } catch {
    return link.trim();
  }
}

/** Οι ενδείξεις που δεν έγιναν εύρημα: κανένα εύρημα δεν έχει τον σύνδεσμό τους. */
export function untouched(leads: Lead[], findings: Pick<Finding, 'officialUrl' | 'secondUrl'>[]): Lead[] {
  const used = new Set(findings.flatMap((f) => [f.officialUrl, f.secondUrl]).filter(Boolean).map(normLink));
  return leads.filter((l) => !used.has(normLink(l.link)));
}

export function leadHash(link: string): string {
  return createHash('sha256').update(normLink(link)).digest('hex').slice(0, 16);
}

/** Τα αποτυπώματα που υπάρχουν ήδη στο ζήτημα και στα σχόλιά του. */
export function leadsIn(texts: (string | null | undefined)[]): Set<string> {
  const out = new Set<string>();
  const re = new RegExp(`<!-- ${LEAD_MARK}: ([0-9a-f,]+) -->`, 'g');
  for (const t of texts) for (const m of (t ?? '').matchAll(re)) for (const h of m[1].split(',')) if (/^[0-9a-f]{16}$/.test(h)) out.add(h);
  return out;
}

const safeLink = (link: string): string => {
  try {
    const u = new URL(link);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href.replace(/[\s<>`]/g, '') : '';
  } catch {
    return '';
  }
};
// Ολόκληρες ετικέτες ή σχόλια HTML από τρίτο φεύγουν πριν από το clean().
const safeTitle = (s: string, max: number) => clean(s.replace(/<[^>]*>/g, ' ').replace(/[[\]]/g, ' '), max);

export function digestComment(leads: Lead[], topic: string, runUrl: string): string {
  const list = leads.slice(0, DIGEST_MAX_PER_COMMENT);
  return [
    `<!-- ${LEAD_MARK}: ${list.map((l) => leadHash(l.link)).join(',')} -->`,
    `**${topic}** · ${list.length} τίτλοι · ${clean(runUrl, 200)}`,
    '',
    ...list.map((l) => `- ${l.date.slice(0, 10)} · ${safeTitle(l.source, 40)} · ${safeTitle(l.title, 200)} · ${safeLink(l.link)}`),
  ].join('\n');
}

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΧΩΝΙ ΤΗΣ ΑΞΙΑΣ: ΕΠΙΣΚΕΨΗ → ΕΓΓΡΑΦΗ → ΑΚΙΝΗΤΟ → Ε2 → ΝΟΑ (14/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η βάση μετρά (public.metrics_value_funnel, μετανάστευση 20261214120000)· εδώ
// ζουν η ανάγνωση και ο πίνακας της αναφοράς (npm run metrics:report).
//
// ΤΟ ΠΟΣΟΣΤΟ ΕΙΝΑΙ ΑΠΟ ΤΟ ΣΚΑΛΙ ΠΟΥ ΤΟ ΠΡΟΗΓΕΙΤΑΙ ΣΤΗ ΡΟΗ. Το Ε2 βγαίνει από
// τα ακίνητα, οπότε μετρά από το «Ακίνητο». Η ερώτηση στη Νόα δεν θέλει ούτε
// ακίνητο ούτε Ε2: μετρά από τις εγγραφές, αλλιώς ένα «150%» θα έλεγε ψέματα.
// Η πρώτη στήλη (επισκέψεις) είναι ανώνυμα ανοίγματα, όχι άνθρωποι, όπως στο
// lib/metrics/funnel.ts.
// ═══════════════════════════════════════════════════════════════════════════
import { stepRate } from './funnel';

export interface ValueFunnelRow {
  week_start: string;
  visits: number;
  signups: number;
  with_property: number;
  e2_exported: number;
  asked_noa: number;
}
type Counts = Omit<ValueFunnelRow, 'week_start'>;

/** Τα σκαλιά με τη σειρά τους: κλειδί της βάσης, όνομα στον πίνακα, από ποιο μετρά το ποσοστό. */
export const VALUE_STEPS = [
  { key: 'visits', label: 'Επισκέψεις', from: null },
  { key: 'signups', label: 'Εγγραφές', from: 'visits' },
  { key: 'with_property', label: 'Ακίνητο', from: 'signups' },
  { key: 'e2_exported', label: 'Ε2', from: 'with_property' },
  { key: 'asked_noa', label: 'Νόα', from: 'signups' },
] as const satisfies readonly { key: keyof Counts; label: string; from: keyof Counts | null }[];

const count = (v: unknown): number => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : 0;
};

/** Οι γραμμές του PostgREST, ελεγμένες: μόνο ημερομηνία και μη αρνητικοί ακέραιοι. */
export function parseValueFunnelRows(raw: unknown): ValueFunnelRow[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(String((r as Record<string, unknown>).week_start)))
    .map(r => {
      const row = { week_start: String(r.week_start) } as ValueFunnelRow;
      for (const s of VALUE_STEPS) row[s.key] = count(r[s.key]);
      return row;
    });
}

const weekLabel = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const pad = (s: string, w: number) => s + ' '.repeat(Math.max(0, w - [...s].length));

/** Η ενότητα της αναφοράς: μία γραμμή ανά εβδομάδα, το σύνολο και οι ορισμοί. */
export function valueFunnelText(rows: readonly ValueFunnelRow[]): string {
  const total = { visits: 0, signups: 0, with_property: 0, e2_exported: 0, asked_noa: 0 } as Counts;
  for (const r of rows) for (const s of VALUE_STEPS) total[s.key] += r[s.key];
  const cell = (r: Counts, s: typeof VALUE_STEPS[number]) =>
    s.from === null ? String(r[s.key]) : `${r[s.key]} (${stepRate(r[s.key], r[s.from])})`;
  const head = ['Εβδομάδα', ...VALUE_STEPS.map(s => s.label)];
  const body = rows.map(r => [weekLabel(r.week_start), ...VALUE_STEPS.map(s => cell(r, s))]);
  const all = [head, ...body, ['Σύνολο', ...VALUE_STEPS.map(s => cell(total, s))]];
  const widths = head.map((_, i) => Math.max(...all.map(r => [...r[i]].length)));
  const line = (r: string[]) => r.map((c, i) => pad(c, widths[i])).join('  ').trimEnd();
  const rule = widths.map(w => '─'.repeat(w)).join('  ');
  return [
    'ΧΩΝΙ ΤΗΣ ΑΞΙΑΣ: ΕΠΙΣΚΕΨΗ, ΕΓΓΡΑΦΗ, ΠΡΩΤΟ ΑΚΙΝΗΤΟ, ΠΡΩΤΟ Ε2, ΠΡΩΤΗ ΕΡΩΤΗΣΗ ΣΤΗ ΝΟΑ',
    '',
    [line(head), rule, ...body.map(line), rule, line(all[all.length - 1])].join('\n'),
    '',
    total.signups ? '' : 'Καμία εγγραφή ακόμη στο διάστημα.',
    'ΟΡΙΣΜΟΙ',
    '  Ε2: από το «Ακίνητο». Νόα: από τις «Εγγραφές». Τα υπόλοιπα από το προηγούμενο σκαλί.',
    '  Ε2: κατέβασαν έστω μία φορά το Ε2 (γράφεται από 14/12/2026). Νόα: έκαναν έστω μία ερώτηση.',
  ].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
}

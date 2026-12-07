// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΟ ΑΝΤΙΓΡΑΦΟ ΚΙΝΗΣΗΣ ΣΤΟ «ΕΞΟΦΛΗΘΗΚΕ»
// ─────────────────────────────────────────────────────────────────────────
// Καθαρή λογική. Τρία κλειδιά, με σειρά εμπιστοσύνης:
//
//   rf      Η αναφορά της δόσης (lib/rent/reference.ts) βρέθηκε στο κείμενο της
//           κίνησης. Δεν μαντεύει τίποτα. Βέβαιη όταν και το ποσό είναι ίσο·
//           με άλλο ποσό (μερική πληρωμή;) μένει για επιβεβαίωση.
//   name    Ιδιο ποσό και ο πληρωτής είναι ο ενοικιαστής, σε ελληνικά ή
//           λατινικά, σε όποια σειρά λέξεων. Βέβαιη.
//   amount  Μόνο ίδιο ποσό, έως 20 ημέρες από την προθεσμία. Πρόταση: δύο
//           ενοικιαστές με το ίδιο ενοίκιο δεν ξεχωρίζουν από το ποσό.
//
// Κάθε κίνηση και κάθε δόση χρησιμοποιείται μία φορά. Οι χρεώσεις (αρνητικά)
// δεν είναι ποτέ ενοίκιο. Ό,τι πίστωση περισσέψει γυρίζει ως `unmatched`, για
// ανάθεση με ένα πάτημα: η οθόνη δεν το πετά σιωπηλά.
// ═══════════════════════════════════════════════════════════════════════════
import type { StatementLine } from './statement';

export interface ExpectedRent {
  id: string;
  amount: number;
  dueDate: string;
  rf: string;
  tenantName: string;
  label: string;
}

export type MatchBy = 'rf' | 'name' | 'amount';

export interface RentLineMatch {
  expectedId: string;
  line: StatementLine;
  by: MatchBy;
  /** Βέβαιη: καταχωρείται χωρίς ερώτηση (με αναίρεση). */
  sure: boolean;
}

export interface StatementMatch {
  matches: RentLineMatch[];
  unmatched: StatementLine[];
}

const NAME_WINDOW = 45;
const AMOUNT_WINDOW = 20;

// ── Ονόματα: ελληνικά και λατινικά στο ίδιο κλειδί ─────────────────────────
const DIGRAPH: Array<[RegExp, string]> = [[/ου/g, 'u'], [/αυ/g, 'av'], [/ευ/g, 'ev'], [/μπ/g, 'b'], [/ντ/g, 'd'], [/γκ/g, 'g'], [/γγ/g, 'ng']];
const LETTER: Record<string, string> = {
  α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x',
  ο: 'o', π: 'p', ρ: 'r', σ: 's', τ: 't', υ: 'i', φ: 'f', χ: 'h', ψ: 'ps', ω: 'o',
};
/** Οι ίδιοι ήχοι με όποια λατινική γραφή διάλεξε η τράπεζα. */
const SKELETON: Array<[RegExp, string]> = [
  [/ch/g, 'h'], [/ph/g, 'f'], [/ou/g, 'u'], [/y/g, 'i'], [/w/g, 'o'], [/mp/g, 'b'], [/nt/g, 'd'], [/ks/g, 'x'], [/ck/g, 'k'], [/c/g, 'k'], [/(.)\1+/g, '$1'],
];

function wordKey(w: string): string {
  let s = w;
  for (const [re, to] of DIGRAPH) s = s.replace(re, to);
  s = [...s].map(ch => LETTER[ch] ?? ch).join('');
  for (const [re, to] of SKELETON) s = s.replace(re, to);
  return s.replace(/[^a-z0-9]/g, '');
}

/** Οι λέξεις ενός ονόματος ως λατινικός σκελετός, χωρίς τόνους, σε σταθερή σειρά. */
function tokens(name: string): string[] {
  return String(name ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ')
    .split(/[^\p{L}\p{N}]+/u).map(wordKey).filter(w => w.length >= 3);
}

/**
 * Ο πληρωτής είναι ο ενοικιαστής; Χρειάζονται δύο κοινές λέξεις, ή μία όταν
 * το ένα από τα δύο ονόματα έχει μόνο μία. Το μικρό όνομα μόνο του δεν αρκεί.
 */
export function samePayer(tenantName: string, payer: string): boolean {
  const t = new Set(tokens(tenantName)), p = new Set(tokens(payer));
  if (!t.size || !p.size) return false;
  let shared = 0;
  for (const w of t) if (p.has(w)) shared++;
  return shared >= 1 && shared >= Math.min(2, t.size, p.size);
}

/** Ολο το όνομα του ενοικιαστή μέσα στο κείμενο της κίνησης. */
function nameInText(tenantName: string, text: string): boolean {
  const t = tokens(tenantName), x = new Set(tokens(text));
  return t.length >= 2 && t.every(w => x.has(w));
}

// ── Ποσά και ημέρες ─────────────────────────────────────────────────────────
const sameMoney = (a: number, b: number) => Math.abs(a - b) <= 0.005;
const dayGap = (a: string, b: string): number => {
  const x = Date.parse(`${a}T00:00:00Z`), y = Date.parse(`${b}T00:00:00Z`);
  return Number.isNaN(x) || Number.isNaN(y) ? Infinity : Math.abs(x - y) / 86_400_000;
};
const compact = (s: string) => s.replace(/\s+/g, '').toUpperCase();

export function matchStatement(lines: readonly StatementLine[], expected: readonly ExpectedRent[]): StatementMatch {
  const credits = lines.filter(l => l.amount > 0);
  const open = [...expected].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const usedLine = new Set<StatementLine>();
  const usedExp = new Set<string>();
  const matches: RentLineMatch[] = [];
  const take = (e: ExpectedRent, l: StatementLine, by: MatchBy, sure: boolean) => {
    usedLine.add(l); usedExp.add(e.id); matches.push({ expectedId: e.id, line: l, by, sure });
  };

  // 1. Η αναφορά RF.
  for (const l of credits) {
    const hay = compact(`${l.text} ${l.payer}`);
    const e = open.find(x => !usedExp.has(x.id) && x.rf && hay.includes(x.rf));
    if (e) take(e, l, 'rf', sameMoney(l.amount, e.amount));
  }

  // 2 και 3. Για κάθε δόση, από την παλαιότερη, η πιο κοντινή κίνηση που ταιριάζει.
  const pass = (fits: (e: ExpectedRent, l: StatementLine) => boolean, window: number, by: MatchBy, sure: boolean) => {
    for (const e of open) {
      if (usedExp.has(e.id)) continue;
      let pick: StatementLine | null = null, gap = Infinity;
      for (const l of credits) {
        if (usedLine.has(l) || !sameMoney(l.amount, e.amount) || !fits(e, l)) continue;
        const g = l.date ? dayGap(l.date, e.dueDate) : window;
        if (g <= window && g < gap) { pick = l; gap = g; }
      }
      if (pick) take(e, pick, by, sure);
    }
  };
  pass((e, l) => (l.payer ? samePayer(e.tenantName, l.payer) : nameInText(e.tenantName, l.text)), NAME_WINDOW, 'name', true);
  pass(() => true, AMOUNT_WINDOW, 'amount', false);

  return { matches, unmatched: credits.filter(l => !usedLine.has(l)) };
}

// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΟ ΑΝΤΙΓΡΑΦΟ ΚΙΝΗΣΗΣ ΣΤΟ «ΕΞΟΦΛΗΘΗΚΕ»
// ─────────────────────────────────────────────────────────────────────────
// Καθαρή λογική. Τρία κλειδιά, με σειρά εμπιστοσύνης:
//
//   rf      Η αναφορά της δόσης (lib/rent/reference.ts) βρέθηκε στο κείμενο της
//           κίνησης. Βέβαιη ΜΟΝΟ όταν το ποσό είναι ίσο με τη δόση, ή με το
//           άθροισμα όσων δόσεων έχει η αιτιολογία (δύο μήνες σε μία μεταφορά).
//           Με άλλο ποσό η κίνηση δεν εξοφλεί τίποτα: γυρίζει ως `mismatched`,
//           ώστε η οθόνη να πει «600€ αντί για 650€» και να μη γράψει ποτέ
//           «Εξοφλήθηκε» για μερική πληρωμή.
//   name    Ιδιο ποσό και ο πληρωτής είναι ο ενοικιαστής, σε ελληνικά ή
//           λατινικά, σε όποια σειρά λέξεων. Βέβαιη. Και για δύο ή τρεις
//           συνεχόμενους μήνες του ίδιου ενοικιαστή, όταν το ποσό είναι το
//           άθροισμά τους.
//   amount  Μόνο ίδιο ποσό, έως 20 ημέρες από την προθεσμία. Πρόταση: δύο
//           ενοικιαστές με το ίδιο ενοίκιο δεν ξεχωρίζουν από το ποσό.
//
// Κάθε κίνηση χρησιμοποιείται μία φορά· το ίδιο κάθε δόση. Κίνηση που
// έχει ήδη εξοφλήσει δόση σε προηγούμενο ανέβασμα (`seen`, τα αποτυπώματα του
// rent_bank_matches) δεν ξαναμετρά. Οι χρεώσεις (αρνητικά) δεν είναι ποτέ
// ενοίκιο. Ό,τι πίστωση περισσέψει γυρίζει ως `unmatched`.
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

/** Κίνηση με την αναφορά μίας ή περισσότερων δόσεων, αλλά με άλλο ποσό. */
export interface AmountMismatch {
  line: StatementLine;
  expectedIds: string[];
  /** Πόσα ζητούν οι δόσεις της αναφοράς. */
  expected: number;
}

export interface StatementMatch {
  matches: RentLineMatch[];
  /** Πιστώσεις χωρίς αντιστοίχιση. */
  unmatched: StatementLine[];
  /** Η αναφορά βρέθηκε, το ποσό διαφέρει: τίποτα δεν εξοφλείται. */
  mismatched: AmountMismatch[];
  /** Κινήσεις που είχαν ήδη εξοφλήσει δόση σε προηγούμενο ανέβασμα. */
  already: number;
}

const NAME_WINDOW = 45;
const AMOUNT_WINDOW = 20;
/** Ως πόσοι συνεχόμενοι μήνες σε μία μεταφορά. */
const MAX_MONTHS = 3;

// ── Ονόματα: ελληνικά και λατινικά στο ίδιο κλειδί ─────────────────────────
const DIGRAPH: Array<[RegExp, string]> = [[/ου/g, 'u'], [/αυ/g, 'av'], [/ευ/g, 'ev'], [/μπ/g, 'b'], [/ντ/g, 'd'], [/γκ/g, 'g'], [/γγ/g, 'ng']];
const LETTER: Record<string, string> = {
  α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x',
  ο: 'o', π: 'p', ρ: 'r', σ: 's', τ: 't', υ: 'i', φ: 'f', χ: 'h', ψ: 'ps', ω: 'o',
};
/**
 * Οι ίδιοι ήχοι με όποια λατινική γραφή διάλεξε η τράπεζα. Η ΕΛΟΤ 743 γράφει
 * «ευ»/«αυ» ως EF/AF πριν από άηχο σύμφωνο (EFTHYMIOS, NAFSIKA) και EV/AV
 * αλλού (PAVLOS): το v και το f γίνονται ένα. Το «γγ» γράφεται NG, GG ή GK, το
 * «γκ» G ή GK: όλα γίνονται g.
 */
const SKELETON: Array<[RegExp, string]> = [
  [/ch/g, 'h'], [/ph/g, 'f'], [/ou/g, 'u'], [/y/g, 'i'], [/w/g, 'o'], [/mp/g, 'b'], [/nt/g, 'd'], [/ks/g, 'x'], [/ck/g, 'k'], [/c/g, 'k'],
  [/v/g, 'f'], [/ng/g, 'g'], [/gk/g, 'g'], [/(.)\1+/g, '$1'],
];

function sound(w: string): string {
  let s = w;
  for (const [re, to] of DIGRAPH) s = s.replace(re, to);
  s = [...s].map(ch => LETTER[ch] ?? ch).join('');
  for (const [re, to] of SKELETON) s = s.replace(re, to);
  return s.replace(/[^a-z0-9]/g, '');
}
const words = (name: string): string[] => String(name ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ')
  .split(/[^\p{L}\p{N}]+/u).map(sound).filter(w => w.length >= 3);

/**
 * Το ίδιο πρόσωπο με το καθημερινό και το βαφτιστικό του: ο ιδιοκτήτης γράφει
 * «Γιώργος», η τράπεζα «ΓΕΩΡΓΙΟΣ». Πρώτο το επίσημο. Μόνο ζεύγη που δεν σημαίνουν
 * και άλλο όνομα· το επώνυμο εξακολουθεί να χρειάζεται.
 */
const SAME_NAME = [
  'Γεώργιος Γιώργος Yiorgos Giorgos George', 'Ιωάννης Γιάννης Yiannis Yannis Giannis', 'Κωνσταντίνος Κώστας Κωστής Ντίνος Constantinos Costas', 'Δημήτριος Δημήτρης Μήτσος Dimitrios Dimitris',
  'Νικόλαος Νίκος Νικόλας', 'Αθανάσιος Θανάσης Νάσος', 'Παναγιώτης Πάνος Τάκης', 'Βασίλειος Βασίλης', 'Χρήστος Christos', 'Ευάγγελος Βαγγέλης', 'Αντώνιος Αντώνης', 'Αναστάσιος Τάσος Αναστάσης',
  'Σπυρίδων Σπύρος', 'Εμμανουήλ Μανώλης Μάνος', 'Μιχαήλ Μιχάλης', 'Γρηγόριος Γρηγόρης', 'Ελευθέριος Λευτέρης', 'Στυλιανός Στέλιος', 'Θεόδωρος Θοδωρής', 'Απόστολος Αποστόλης', 'Ευστάθιος Στάθης', 'Χαράλαμπος Μπάμπης Χάρης', 'Ηλίας Λιάς',
  'Αικατερίνη Κατερίνα', 'Βασιλική Βάσω Βίκυ', 'Ευαγγελία Εύα Λίτσα', 'Γεωργία Τζωρτζίνα', 'Παναγιώτα Γιώτα', 'Κωνσταντίνα Ντίνα', 'Δήμητρα Μιμή', 'Αναστασία Νατάσα Τασούλα', 'Ειρήνη Ρένα', 'Αγγελική Αγγέλα Κική',
];
const FORMAL = new Map(SAME_NAME.flatMap(row => { const [first, ...rest] = words(row); return rest.map(x => [x, first] as [string, string]); }));

/** Οι λέξεις ενός ονόματος ως λατινικός σκελετός, χωρίς τόνους, σε σταθερή σειρά. */
const tokens = (name: string): string[] => words(name).map(w => FORMAL.get(w) ?? w);

/**
 * Ο πληρωτής είναι ο ενοικιαστής; Χρειάζονται δύο κοινές λέξεις, ή μία όταν
 * το ένα από τα δύο ονόματα έχει μόνο μία. Το μικρό όνομα μόνο του δεν αρκεί.
 */
export function samePayer(tenantName: string, payer: string): boolean {
  const t = new Set(tokens(tenantName)), p = new Set(tokens(payer));
  if (!t.size || !p.size) return false;
  const shared = common(t, p);
  return shared >= 1 && shared >= Math.min(2, t.size, p.size);
}
const common = (a: ReadonlySet<string>, b: ReadonlySet<string>) => [...a].filter(w => b.has(w)).length;

/** Ολο το όνομα του ενοικιαστή μέσα στο κείμενο της κίνησης. */
function nameInText(tenantName: string, text: string): boolean {
  const t = tokens(tenantName), x = new Set(tokens(text));
  return t.length >= 2 && t.every(w => x.has(w));
}

/**
 * Πόσες λέξεις του ονόματος έχει η κίνηση. Οταν η τράπεζα δεν δίνει πληρωτή,
 * μετρά μόνο ολόκληρο το όνομα μέσα στο κείμενο· μία λέξη εκεί δεν λέει τίποτα.
 */
export function sharedWords(tenantName: string, l: Pick<StatementLine, 'payer' | 'text'>): number {
  const t = new Set(tokens(tenantName));
  return l.payer.trim() ? common(t, new Set(tokens(l.payer))) : nameInText(tenantName, l.text) ? t.size : 0;
}

// ── Ποσά και ημέρες ─────────────────────────────────────────────────────────
const sameMoney = (a: number, b: number) => Math.abs(a - b) <= 0.005;
const dayGap = (a: string, b: string): number => {
  const x = Date.parse(`${a}T00:00:00Z`), y = Date.parse(`${b}T00:00:00Z`);
  return Number.isNaN(x) || Number.isNaN(y) ? Infinity : Math.abs(x - y) / 86_400_000;
};
const compact = (s: string) => s.replace(/\s+/g, '').toUpperCase();

export function matchStatement(
  lines: readonly StatementLine[], expected: readonly ExpectedRent[], seen: ReadonlySet<string> = new Set(),
): StatementMatch {
  const fresh = lines.filter(l => l.amount > 0);
  const credits = fresh.filter(l => !seen.has(l.key));
  const open = [...expected].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const usedLine = new Set<StatementLine>();
  const usedExp = new Set<string>();
  const matches: RentLineMatch[] = [];
  const mismatched: AmountMismatch[] = [];
  const take = (es: ExpectedRent[], l: StatementLine, by: MatchBy, sure: boolean) => {
    usedLine.add(l);
    for (const e of es) { usedExp.add(e.id); matches.push({ expectedId: e.id, line: l, by, sure }); }
  };
  const sum = (es: ExpectedRent[]) => Math.round(es.reduce((t, e) => t + e.amount, 0) * 100) / 100;

  // 1. Η αναφορά RF: όλες όσες έχει η αιτιολογία, με το άθροισμά τους.
  for (const l of credits) {
    const hay = compact(`${l.text} ${l.payer}`);
    const es = open.filter(x => !usedExp.has(x.id) && x.rf && hay.includes(x.rf));
    if (!es.length) continue;
    if (sameMoney(l.amount, sum(es))) take(es, l, 'rf', true);
    else { usedLine.add(l); mismatched.push({ line: l, expectedIds: es.map(e => e.id), expected: sum(es) }); }
  }

  // 2 και 4. Για κάθε δόση, από την παλαιότερη, η πιο κοντινή κίνηση που ταιριάζει.
  const pass = (fits: (e: ExpectedRent, l: StatementLine) => boolean, window: number, by: MatchBy, sure: boolean) => {
    for (const e of open) {
      if (usedExp.has(e.id)) continue;
      let pick: StatementLine | null = null, gap = Infinity;
      for (const l of credits) {
        if (usedLine.has(l) || !sameMoney(l.amount, e.amount) || !fits(e, l)) continue;
        const g = l.date ? dayGap(l.date, e.dueDate) : window;
        if (g <= window && g < gap) { pick = l; gap = g; }
      }
      if (pick) take([e], pick, by, sure);
    }
  };
  const isPayer = (e: ExpectedRent, l: StatementLine) => (l.payer ? samePayer(e.tenantName, l.payer) : nameInText(e.tenantName, l.text));
  pass(isPayer, NAME_WINDOW, 'name', true);

  // 3. Δύο ή τρεις συνεχόμενοι μήνες του ίδιου ενοικιαστή σε μία μεταφορά,
  // μόνο με το όνομα του πληρωτή: το ποσό μόνο του δεν αρκεί για άθροισμα.
  for (const l of credits) {
    if (usedLine.has(l)) continue;
    const byTenant = new Map<string, ExpectedRent[]>();
    for (const e of open) if (!usedExp.has(e.id) && isPayer(e, l)) byTenant.set(e.tenantName, [...(byTenant.get(e.tenantName) ?? []), e]);
    let best: ExpectedRent[] | null = null, bestGap = Infinity;
    for (const list of byTenant.values()) {
      for (let i = 0; i < list.length; i++) {
        for (let k = 2; k <= MAX_MONTHS && i + k <= list.length; k++) {
          const run = list.slice(i, i + k);
          if (!sameMoney(l.amount, sum(run))) continue;
          const g = l.date ? Math.min(...run.map(e => dayGap(l.date, e.dueDate))) : NAME_WINDOW;
          if (g <= NAME_WINDOW && g < bestGap) { best = run; bestGap = g; }
        }
      }
    }
    if (best) take(best, l, 'name', true);
  }

  pass(() => true, AMOUNT_WINDOW, 'amount', false);

  return { matches, unmatched: credits.filter(l => !usedLine.has(l)), mismatched, already: fresh.length - credits.length };
}

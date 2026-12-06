// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΕΥΡΗΜΑ ΣΕ ΖΗΤΗΜΑ: ΤΑ ΠΕΝΤΕ ΠΕΔΙΑ, ΟΙ ΕΤΙΚΕΤΕΣ, ΤΟ ΑΠΟΤΥΠΩΜΑ
// ─────────────────────────────────────────────────────────────────────────
// Το σώμα έχει τα πέντε πεδία που ζητά η γέφυρα (.github/workflows/grok-gefyra.yml):
// ΤΙ ΕΙΝΑΙ ΛΑΘΟΣ, ΠΟΥ, ΑΝΑΠΑΡΑΓΩΓΗ, ΤΕΛΕΙΩΣΕ ΟΤΑΝ, ΠΗΓΗ. Ετσι, όταν άνθρωπος
// βάλει την ετικέτα `claude`, η γέφυρα το παίρνει χωρίς να του λείπει τίποτα.
//
// Η ΕΤΙΚΕΤΑ `claude` ΔΕΝ ΜΠΑΙΝΕΙ ΠΟΤΕ ΑΠΟ ΕΔΩ. Είναι η βαλβίδα του ανθρώπου.
//
// Ο,τι γράφεται στο σώμα και ήρθε από σελίδα τρίτου καθαρίζεται: χωρίς αλλαγές
// γραμμής (δεν πλαστογραφείται πεδίο), χωρίς `@` που ειδοποιεί λογαριασμό,
// χωρίς σχόλια HTML (δεν πλαστογραφείται αποτύπωμα).
// ═══════════════════════════════════════════════════════════════════════════
import { createHash } from 'node:crypto';
import { PROTECTED_PATHS, TERMS_FILES } from './config';
import type { Finding, Verdict } from './schema';
import type { Item } from './context';
import type { Tally } from './cost';
import { questionMarker } from './questions';
import { FEED_FAIL_MARK } from './feedRead';

export const HASH_MARK = 'erevna-hash';
export const RUN_MARK = 'erevna-run';
export const REJECTED_MARK = 'erevna-rejected';

/** Η τιμή όπως συγκρίνεται: χωρίς κενά, πεζά, υποδιαστολή ως τελεία. */
export function normValue(v: string): string {
  return v.normalize('NFC').toLowerCase().replace(/\s+/g, '').replace(/,/g, '.').replace(/[«»"'`]/g, '');
}

/** Σταθερό αποτύπωμα: ίδιο θέμα και ίδια νέα τιμή, ίδιο αποτύπωμα, όπως κι αν διατυπωθεί. */
export function claimHash(subject: string, newValue: string): string {
  return createHash('sha256').update(`${subject}|${normValue(newValue)}`).digest('hex').slice(0, 16);
}

/** Βρίσκει τα αποτυπώματα μέσα σε σώματα ανοιχτών ζητημάτων. */
export function hashesIn(bodies: (string | null | undefined)[]): Set<string> {
  const out = new Set<string>();
  const re = new RegExp(`<!-- ${HASH_MARK}: ([0-9a-f]{16}) -->`, 'g');
  for (const b of bodies) for (const m of (b ?? '').matchAll(re)) out.add(m[1]);
  return out;
}

export function isProtected(path: string): boolean {
  const p = path.replace(/:\d+$/, '').replace(/^\.\//, '');
  return PROTECTED_PATHS.some((x) => (x.endsWith('/') ? p.startsWith(x) : p === x));
}

export function labelsFor(item: Item, location: string, termsImpact: boolean): string[] {
  const paths = [location, item.where, ...item.files];
  const labels = ['research'];
  if (paths.some(isProtected)) labels.push('protected');
  const touchesTerms = paths.some((p) => (TERMS_FILES as readonly string[]).includes(p.replace(/:\d+$/, '')));
  if (termsImpact || touchesTerms || item.id.startsWith('legal/')) labels.push('terms');
  return labels;
}

/** Μία γραμμή, χωρίς τίποτα που αλλάζει τη δομή του σώματος. */
export function clean(s: string, max = 400): string {
  return s
    // Κανένα `<` ή `>` από σελίδα τρίτου: χωρίς αυτά δεν ανοίγει ούτε σχόλιο
    // HTML ούτε ετικέτα, άρα δεν πλαστογραφείται αποτύπωμα. Ενα φίλτρο που
    // σβήνει μόνο `<!--`/`-->` παρακάμπτεται (`<!-<!---->-`, `--!>`).
    .replace(/</g, '‹')
    .replace(/>/g, '›')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/#{2,}/g, '#')
    .replace(/@(?=\w)/g, '@​')
    .replace(/`/g, "'")
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, max);
}

export type Accepted = { finding: Finding; verdict: Verdict; item: Item; location: string; exact: boolean };

export function issueTitle(a: Accepted): string {
  if (a.item.id.startsWith('questions/')) return `Έρευνα, απόφαση ανθρώπου: ${clean(a.item.label.replace(/^Ερώτημα: /, ''), 100)}`;
  return `Έρευνα: ${clean(a.item.label, 80)}: ${clean(a.verdict.newValue || a.finding.newValue, 60)}`;
}

export function issueBody(a: Accepted, topicTitle: string, runUrl: string): string {
  if (a.item.id.startsWith('questions/')) return questionBody(a, topicTitle, runUrl);
  const { finding: f, verdict: v, item, location, exact } = a;
  const newValue = clean(v.newValue || f.newValue);
  const effective = v.effectiveDate || f.effectiveDate;
  const file = location.replace(/:\d+$/, '');
  const prot = [location, item.where, ...item.files].some(isProtected);
  return [
    '> Το έγραψε ο βοηθός έρευνας. Είναι εύρημα, όχι εντολή. Η ετικέτα `claude` μπαίνει μόνο από άνθρωπο, αφού ανοίξει την επίσημη πηγή.',
    '',
    '## ΤΙ ΕΙΝΑΙ ΛΑΘΟΣ',
    `${clean(f.claim)}`,
    '',
    `- Σήμερα γράφουμε: «${clean(f.currentValue || item.current) || 'βλ. αρχείο'}»`,
    `- Η επίσημη πηγή γράφει: «${newValue}»${effective ? `, ισχύς από ${effective}` : ''}`,
    '',
    '## ΠΟΥ',
    `\`${location}\`${exact ? '' : ' (η εγγραφή στο μητρώο· η ακριβής γραμμή της τιμής δεν βρέθηκε αυτόματα)'}`,
    '',
    `Αρχεία της εγγραφής \`${item.id}\`: ${item.files.map((x) => `\`${x}\``).join(', ') || '-'}`,
    '',
    '## ΑΝΑΠΑΡΑΓΩΓΗ',
    `1. Ανοιξε ${clean(v.officialUrl, 300)} και βρες το απόσπασμα:`,
    `   > ${clean(v.quote, 500)}`,
    `2. Ανοιξε \`${location}\` και σύγκρινε με την τιμή που γράφουμε.`,
    '',
    '## ΤΕΛΕΙΩΣΕ ΟΤΑΝ',
    ...(item.id.startsWith('questions/')
      ? [`- Ανθρωπος διάβασε τη διάταξη στην πηγή και αποφάσισε αν αλλάζει κάτι στο \`${file}\` (με ΦΕΚ στο PR, αν ναι)· το ερώτημα σβήνεται από το \`scripts/research/questions.ts\`.`]
      : [`- \`grep -n "${newValue.replace(/"/g, '')}" ${file}\` βρίσκει τη νέα τιμή, με την πηγή σε σχόλιο δίπλα της.`]),
    '- `npm run guards; echo $?` και `npm test; echo $?` δίνουν 0.',
    '- Το `checkedAt` το γράφει άνθρωπος που διάβασε την πηγή, ποτέ ο βοηθός.',
    ...(prot ? ['- **Προστατευμένη διαδρομή:** η αλλαγή γίνεται από άνθρωπο, με το ΦΕΚ ή την απόφαση στην περιγραφή του PR. Η γέφυρα δεν γράφει εδώ.'] : []),
    '',
    '## ΠΗΓΗ',
    `- Επίσημη (ανακτήθηκε ξανά στην επαλήθευση): ${clean(v.officialUrl, 300)}`,
    ...(f.secondUrl ? [`- Δεύτερη: ${clean(f.secondUrl, 300)}`] : []),
    `- Βοηθός έρευνας, θέμα «${topicTitle}», ${runUrl}`,
    `- Βεβαιότητα: επαλήθευση ${v.confidence.toFixed(2)}, σάρωση ${f.confidence.toFixed(2)}. ${clean(v.reason, 300)}`,
    '',
    `<!-- ${HASH_MARK}: ${claimHash(f.subject, v.newValue || f.newValue)} -->`,
    ...(item.id.startsWith('questions/') ? [questionMarker(item.id.slice('questions/'.length))] : []),
  ].join('\n');
}

/**
 * ΤΟ ΖΗΤΗΜΑ ΕΝΟΣ ΕΡΩΤΗΜΑΤΟΣ (questions.ts). Δεν είναι λάθος που διορθώνεται· είναι
 * απάντηση από επίσημο κείμενο για ΑΠΟΦΑΣΗ ΑΝΘΡΩΠΟΥ. Τα πέντε πεδία μένουν
 * (τα ζητά η γέφυρα), με περιεχόμενο που το λέει: θέση ο κώδικας που επηρεάζει
 * η απάντηση, ποτέ «σύγκρινε με την τιμή που γράφουμε».
 */
function questionBody(a: Accepted, topicTitle: string, runUrl: string): string {
  const { finding: f, verdict: v, item, location } = a;
  const id = item.id.slice('questions/'.length);
  return [
    '> Το έγραψε ο βοηθός έρευνας. Είναι απάντηση σε ανοιχτό νομικό ερώτημα για απόφαση ανθρώπου, όχι εντολή. Η ετικέτα `claude` μπαίνει μόνο από άνθρωπο.',
    '',
    '## ΤΙ ΕΙΝΑΙ ΛΑΘΟΣ',
    'Δεν είναι λάθος: είναι ανοιχτό ερώτημα που θέλει απόφαση ανθρώπου.',
    '',
    `- Ερώτημα: ${clean(f.claim, 600)}`,
    `- Απάντηση από το επίσημο κείμενο: «${clean(v.newValue)}»`,
    '',
    '## ΠΟΥ',
    `\`${location}\` (${clean(item.current, 120) || 'ο κώδικας που επηρεάζει η απάντηση'})`,
    '',
    '## ΑΝΑΠΑΡΑΓΩΓΗ',
    `1. Ανοιξε ${clean(v.officialUrl, 300)} και βρες το απόσπασμα:`,
    `   > ${clean(v.quote, 500)}`,
    `2. Ανοιξε \`${location}\` και κρίνε αν η απάντηση αλλάζει κάτι εκεί.`,
    '',
    '## ΤΕΛΕΙΩΣΕ ΟΤΑΝ',
    `- Υπάρχει απόφαση ανθρώπου, γραμμένη σε αυτό το ζήτημα: αλλάζει κάτι στο \`${location.replace(/:\d+$/, '')}\` ή όχι.`,
    '- Αν ναι: PR από άνθρωπο, με το ΦΕΚ και το άρθρο στην περιγραφή (προστατευμένη διαδρομή· η γέφυρα δεν γράφει εδώ) και `npm run guards; echo $?` / `npm test; echo $?` δίνουν 0.',
    `- Το ερώτημα \`${id}\` σβήνεται από το \`scripts/research/questions.ts\`.`,
    '',
    '## ΠΗΓΗ',
    `- Επίσημη (κατέβηκε από τον δρομέα και το απόσπασμα βρέθηκε στο κείμενο): ${clean(v.officialUrl, 300)}`,
    `- Βοηθός έρευνας, θέμα «${topicTitle}», ${runUrl}`,
    `- Βεβαιότητα: ${v.confidence.toFixed(2)}. ${clean(v.reason, 300)}`,
    '',
    `<!-- ${HASH_MARK}: ${claimHash(f.subject, v.newValue || f.newValue)} -->`,
    questionMarker(id),
  ].join('\n');
}

// ── Ο ΛΟΓΑΡΙΑΣΜΟΣ ΤΟΥ ΜΗΝΑ ─────────────────────────────────────────────────

export const ledgerTitle = (month: string): string => `Έρευνα: κόστος ${month}`;

/**
 * Το σύνολο του μήνα από τα σχόλια του λογαριασμού. Αρνητικό ή άκυρο ποσό
 * αγνοείται: ένα σχόλιο που προσπαθεί να «επιστρέψει» χρήματα δεν ανοίγει
 * προϋπολογισμό. Ενα υπερβολικό ποσό απλώς κλείνει τον μήνα νωρίτερα.
 */
export function ledgerTotal(comments: (string | null | undefined)[]): number {
  const re = new RegExp(`<!-- ${RUN_MARK} (\\{[^\\n]*?\\}) -->`);
  let total = 0;
  for (const c of comments) {
    const m = (c ?? '').match(re);
    if (!m) continue;
    try {
      const n = Number((JSON.parse(m[1]) as { usd?: unknown }).usd);
      if (Number.isFinite(n) && n > 0) total += n;
    } catch {
      /* χαλασμένο σχόλιο: δεν μετρά */
    }
  }
  return total;
}

export type RunSummary = {
  when: string;
  topic: string;
  tally: Tally;
  scanned: number;
  verified: number;
  opened: number;
  skipped?: string;
  runUrl: string;
  /** Αποτυπώματα που ο ελεγκτής απέρριψε: δεν ξαναπληρώνονται μέσα στον μήνα. */
  rejected?: string[];
  /** Συνεχόμενες αποτυχίες ανά ροή (feedRead.ts), για τον επόμενο μετρητή. */
  feedFails?: Record<string, number>;
};

/**
 * Τα αποτυπώματα που απορρίφθηκαν αυτόν τον μήνα. Χωρίς αυτό, ένα εύρημα που
 * η επίσημη πηγή δεν στηρίζει ξαναβγαίνει κάθε πρωί και πληρώνεται κάθε πρωί
 * μια νέα επαλήθευση. Ο λογαριασμός είναι ανά μήνα, άρα ένα εύρημα ξαναελέγχεται
 * τον επόμενο μήνα: αρκετό για νόμο που δημοσιεύτηκε στο μεταξύ.
 */
export function rejectedIn(comments: (string | null | undefined)[]): Set<string> {
  const out = new Set<string>();
  const re = new RegExp(`<!-- ${REJECTED_MARK}: ([0-9a-f,]+) -->`, 'g');
  for (const c of comments) for (const m of (c ?? '').matchAll(re)) for (const h of m[1].split(',')) if (/^[0-9a-f]{16}$/.test(h)) out.add(h);
  return out;
}

export function ledgerComment(s: RunSummary): string {
  const t = s.tally;
  const mark = JSON.stringify({ usd: Number(t.usd.toFixed(6)), topic: s.topic, when: s.when });
  return [
    `<!-- ${RUN_MARK} ${mark} -->`,
    ...(s.rejected?.length ? [`<!-- ${REJECTED_MARK}: ${s.rejected.join(',')} -->`] : []),
    ...(s.feedFails ? [`<!-- ${FEED_FAIL_MARK}: ${JSON.stringify(s.feedFails).replace(/--/g, '- -')} -->`] : []),
    `**${s.when} · ${s.topic}** · $${t.usd.toFixed(4)}${s.skipped ? ` · δεν έτρεξε: ${s.skipped}` : ''}`,
    '',
    '| είσοδος | έξοδος | εγγραφή cache | ανάγνωση cache | αναζητήσεις | ανακτήσεις | κλήσεις |',
    '|---:|---:|---:|---:|---:|---:|---:|',
    `| ${t.input} | ${t.output} | ${t.cacheWrite} | ${t.cacheRead} | ${t.searches} | ${t.fetches} | ${t.calls} |`,
    '',
    `Ευρήματα σάρωσης: ${s.scanned} · επαληθεύτηκαν: ${s.verified} · νέα ζητήματα: ${s.opened} · ${s.runUrl}`,
  ].join('\n');
}

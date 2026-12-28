// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΟ ΑΡΧΕΙΟ Ή ΤΙΣ ΕΠΙΚΟΛΛΗΜΕΝΕΣ ΓΡΑΜΜΕΣ ΣΕ ΠΙΝΑΚΑ ΚΕΛΙΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Το Excel γίνεται πρώτα CSV στη συσκευή (lib/core/csvFile.ts). Εδώ το CSV, ή ό,τι
// επικόλλησε ο χρήστης από το Excel (κελιά χωρισμένα με Tab), γίνεται γραμμές.
//
// ΓΙΑΤΙ ΟΧΙ ΤΟ `csvTable`. Κόβει σε γραμμές ΠΡΙΝ διαβάσει τα εισαγωγικά: ένα κελί με
// αλλαγή γραμμής («Κυψέλης 42, 3ος, δεξί κουδούνι» σε δύο σειρές) γινόταν δύο μισές
// εγγραφές. Και διάλεγε διαχωριστικό από την πρώτη γραμμή, που σε φύλλο με τίτλο
// («Τα ακίνητά μου») δεν έχει κανένα.
// ═══════════════════════════════════════════════════════════════════════════

/** Πάνω από τόσες γραμμές δεν είναι λίστα ακινήτων. */
export const MAX_ROWS = 2_000;
const MAX_COLS = 60;

/** Χωρίζει σε κελιά με σεβασμό στα εισαγωγικά (RFC 4180). */
function split(src: string, sep: string, maxRows = MAX_ROWS): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  const push = () => { row.push(cell); cell = ''; };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += c;
    } else if (c === '"' && cell.trim() === '') { quoted = true; cell = ''; }
    else if (c === sep) push();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      push(); rows.push(row); row = [];
      if (rows.length >= maxRows) return rows;
    } else cell += c;
  }
  if (cell !== '' || row.length) { push(); rows.push(row); }
  return rows;
}

const filled = (r: readonly string[]) => r.filter(c => c.trim() !== '').length;

/**
 * Το διαχωριστικό που δίνει τις πιο σταθερές στήλες στις πρώτες γραμμές. Το
 * κόμμα δεν κερδίζει επειδή υπάρχει: «1.200,50» και «Αθήνα, 11362» έχουν κόμμα.
 */
function pickSeparator(src: string): string {
  let best = ',', score = -1;
  for (const sep of ['\t', ';', ',', '|']) {
    const counts = split(src, sep, 30).filter(r => filled(r) > 0).map(r => r.length).filter(n => n > 1);
    if (!counts.length) continue;
    const tally = new Map<number, number>();
    for (const n of counts) tally.set(n, (tally.get(n) ?? 0) + 1);
    const [width, times] = [...tally].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
    // Πόσες γραμμές συμφωνούν και μετά πόσες στήλες. Το Tab και το «;» δεν
    // εμφανίζονται μέσα σε κείμενο, άρα προηγούνται σε ισοπαλία.
    const s = times * 100 + Math.min(width, 40) - (sep === ',' ? 60 : 0);
    if (s > score) { score = s; best = sep; }
  }
  return best;
}

const clean = (c: string): string => c.replace(/[\u00a0\u202f\u2007]/g, ' ').replace(/[\u200b\ufeff]/g, '').replace(/\s+/g, ' ').trim();

/** Το κείμενο σε πίνακα: ίσο πλάτος παντού, χωρίς κενές στήλες στο τέλος. Οι κενές γραμμές μένουν ως κενές. */
export function toTable(text: string): string[][] {
  let src = String(text ?? '').replace(/^\ufeff/, '');
  let sep: string | null = null;
  const hint = /^sep=(.)\r?\n/i.exec(src);
  if (hint) { sep = hint[1]; src = src.slice(hint[0].length); }
  if (!src.trim()) return [];
  const rows = split(src, sep ?? pickSeparator(src)).map(r => r.slice(0, MAX_COLS).map(clean));
  while (rows.length && !filled(rows[rows.length - 1])) rows.pop();
  let width = 0;
  for (const r of rows) for (let c = r.length; c > width; c--) if (r[c - 1]) { width = c; break; }
  return rows.map(r => Array.from({ length: width }, (_, c) => r[c] ?? ''));
}

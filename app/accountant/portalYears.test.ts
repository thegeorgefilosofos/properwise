// ═══════════════════════════════════════════════════════════════════════════
// Ο ΚΑΤΑΛΟΓΟΣ ΤΩΝ ΧΡΗΣΕΩΝ ΜΕΤΡΑ ΤΗ ΜΕΡΑ ΤΗΣ ΑΘΗΝΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Η προεπιλεγμένη χρήση βγαίνει από το `athensToday()`. Ο κατάλογος έβγαινε
// από το `new Date().getFullYear()`, δηλαδή από τη ζώνη του περιηγητή. Στις
// 01/01 στην Αθήνα, ένας λογιστής στη Νέα Υόρκη ζει ακόμη στις 31/12 και ο
// κατάλογος ξεκινούσε μία χρονιά πίσω από αυτόν της Αθήνας.
// ═══════════════════════════════════════════════════════════════════════════
import { portalYears } from './Chrome';
import { athensToday } from '@/lib/core/time';
import { declarationYear } from '@/lib/core/declarationYear';

// Η ζώνη και το ρολόι αλλάζουν πριν από κάθε κλήση· οι εισαγωγές δεν τα διαβάζουν.
process.env.TZ = 'America/New_York';
const RealDate = Date;
// 01/01/2027 00:30 στην Αθήνα (UTC+2) = 31/12/2026 17:30 στη Νέα Υόρκη.
const FIXED = RealDate.parse('2026-12-31T22:30:00Z');
class MockDate extends RealDate {
  constructor(...a: unknown[]) {
    if (a.length) super(...(a as [string])); else super(FIXED);
  }
  static now() { return FIXED; }
}
globalThis.Date = MockDate as DateConstructor;

let failed = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const pass = JSON.stringify(got) === JSON.stringify(want);
  if (!pass) failed++;
  console.log(`${pass ? '✓' : '✗'} ${name}${pass ? '' : ` (got ${JSON.stringify(got)}, want ${JSON.stringify(want)})`}`);
};


eq('η μέρα της Αθήνας είναι 01/01/2027', athensToday(), '2027-01-01');
eq('ο κατάλογος ξεκινά από τη χρονιά της Αθήνας', portalYears(), [2027, 2026, 2025, 2024, 2023]);
eq('η προεπιλογή είναι μέσα στον κατάλογο', portalYears().includes(declarationYear(athensToday())), true);

globalThis.Date = RealDate;
if (failed) { console.log(`\nportalYears — ${failed} failed`); process.exit(1); }
console.log('\n✓ portalYears: όλα πέρασαν');

// ═══════════════════════════════════════════════════════════════════════════
// Η «ΧΡΗΣΗ» ΤΟΥ ΦΥΛΛΟΥ ΣΕ ΤΥΠΟ ΑΚΙΝΗΤΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Χωρίς τύπο η βάση γράφει την προεπιλογή της, άρα το κατάστημα έμπαινε ως κατοικία
// (εικονικοί πελάτες, 30/12/2026). Οι λέξεις είναι όσες γράφει ο κόσμος στα φύλλα του.
// Σκέτο «Αποθήκη» είναι η αποθήκη της πολυκατοικίας· η επαγγελματική το λέει.
// ═══════════════════════════════════════════════════════════════════════════
import type { PropertyType } from '@/lib/property/types';
import { key } from './values';

// Η ΣΕΙΡΑ ΜΕΤΡΑ: «Μονοκατοικία» πριν από «κατοικία», «Επαγγελματική αποθήκη» πριν από «Αποθήκη».
const WORDS: readonly [RegExp, PropertyType][] = [
  [/ΣΤΑΘΜΕΥΣ|ΠΑΡΚΙΝ|PARKING|ΓΚΑΡΑΖ|GARAGE/, 'parking'],
  [/ΕΠΑΓΓΕΛΜ.*ΑΠΟΘΗΚ|ΑΠΟΘΗΚ.*ΕΠΑΓΓΕΛΜ|ΑΠΟΘΗΚΕΥΤ|WAREHOUSE/, 'warehouse'],
  [/ΑΠΟΘΗΚ|STORAGE/, 'storage'],
  [/ΚΑΤΑΣΤΗΜ|ΜΑΓΑΖ|SHOP|RETAIL/, 'shop'],
  [/ΓΡΑΦΕΙ|ΙΑΤΡΕΙ|OFFICE/, 'office'],
  [/ΟΙΚΟΠΕΔ|ΑΓΡΟΤΕΜ|ΧΩΡΑΦΙ|^ΑΓΡΟΣ|PLOT|^LAND/, 'land'],
  [/ΜΕΖΟΝΕΤ|MAISONETTE/, 'maisonette'],
  [/ΣΤΟΥΝΤΙΟ|STUDIO|ΓΚΑΡΣΟΝΙΕΡ/, 'studio'],
  [/^ΒΙΛΛ?Α( |$)|^VILLA/, 'villa'],
  [/ΜΟΝΟΚΑΤΟΙΚ|^HOUSE|DETACHED/, 'house'],
  [/ΔΙΑΜΕΡΙΣΜ|ΡΕΤΙΡΕ|APARTMENT|^FLAT/, 'apartment'],
];
const find = (k: string): PropertyType | null => WORDS.find(([re]) => re.test(k))?.[1] ?? null;

/** Ο τύπος από τη «Χρήση»· αλλιώς από την ΠΡΩΤΗ λέξη του ονόματος («Κατάστημα Πατησίων 10», όχι «Πάνω από το μαγαζί»). */
export function propTypeOf(use: string | null, name: string | null): PropertyType | null {
  const u = key(use ?? '');
  const byUse = find(u);
  if (byUse) return byUse;
  const words = key(name ?? '').split(' ');
  // «Θέση στάθμευσης» και «Επαγγελματική αποθήκη» είναι δύο λέξεις.
  const byName = find(/^(ΘΕΣΗ|ΕΠΑΓΓΕΛΜΑΤΙΚΗ)$/.test(words[0]) ? words.slice(0, 2).join(' ') : words[0]);
  if (byName) return byName;
  // «Επαγγελματική» χωρίς είδος: δεν είναι κατοικία και δεν μαντεύουμε τι είναι.
  return /ΕΠΑΓΓΕΛΜ|COMMERC/.test(u) ? 'other' : null;
}

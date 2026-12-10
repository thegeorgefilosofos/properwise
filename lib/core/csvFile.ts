// ═══════════════════════════════════════════════════════════════════════════
// ΑΡΧΕΙΟ ΚΙΝΗΣΕΩΝ ΣΕ ΚΕΙΜΕΝΟ CSV, ΜΕ ΤΗΝ ΚΩΔΙΚΟΣΕΛΙΔΑ ΠΟΥ ΕΧΕΙ
// ─────────────────────────────────────────────────────────────────────────
// Η «Εισαγωγή τραπεζικής κίνησης» διάβαζε με `FileReader.readAsText` και ο
// Προϋπολογισμός με `file.text()`: μόνο UTF-8. Τα ελληνικά e-banking και το
// Excel σώζουν συχνά Windows-1253 και το «Ενοίκιο» γινόταν «�������». Εδώ η
// ίδια ανάγνωση με τις διαμονές (`decodeCsv`: BOM UTF-16, αυστηρό UTF-8,
// αλλιώς Windows-1253) και το Excel στο ίδιο σημείο (lib/core/readSheet.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { decodeCsv } from '../stays/platformCsv';
import { readSheetAsCsv } from './readSheet';

/** .xlsx ή .xls: διαβάζεται ως φύλλο. */
export const isSheetName = (name: string): boolean => /\.xlsx?$/i.test(name);

/** Το κείμενο CSV του αρχείου: φύλλο Excel ή CSV σε όποια κωδικοσελίδα. */
export async function csvFileText(file: File): Promise<string> {
  if (isSheetName(file.name)) return readSheetAsCsv(file);
  return decodeCsv(new Uint8Array(await file.arrayBuffer()));
}

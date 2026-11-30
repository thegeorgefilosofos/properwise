// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΑΡΧΕΙΟ ΤΟΥ ΛΟΓΙΣΤΗ ΓΙΝΕΤΑΙ ΛΗΨΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο κατάλογος (lib/accounting/exportFormats.ts) βγάζει γραμμές ή κείμενο· εδώ
// γράφονται σε αρχείο. Φορτώνεται μόνο με το πάτημα, μέσω του `sheets.ts`,
// γιατί κουβαλά τη βιβλιοθήκη του Excel.
//
// ΤΟ PYLON ΠΑΙΡΝΕΙ ΓΥΜΝΟ ΦΥΛΛΟ. Χωρίς τίτλο, χωρίς χρώματα, χωρίς γραμμή
// συνόλου: ό,τι δεν είναι στη μορφή «Κινήσεις» θα διαβαζόταν ως κίνηση.
// ═══════════════════════════════════════════════════════════════════════════
import { XLSX, downloadWorkbook } from './xlsxStyle';
import { downloadFile } from '@/lib/core/download';
import type { ExportFile } from '@/lib/accounting/exportFormats';

export function downloadAccountantFile(file: ExportFile): boolean {
  if (file.kind === 'csv') return downloadFile(file.text, file.filename, 'text/csv;charset=utf-8');
  const ws = XLSX.utils.aoa_to_sheet(file.rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, file.sheet);
  return downloadWorkbook(wb, file.filename);
}

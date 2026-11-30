// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΑΡΧΕΙΟ ΤΟΥ ΛΟΓΙΣΤΗ ΓΙΝΕΤΑΙ ΛΗΨΗ, Ή ΜΠΑΙΝΕΙ ΣΤΟ ΠΑΚΕΤΟ
// ─────────────────────────────────────────────────────────────────────────
// Ο κατάλογος (lib/accounting/exportFormats.ts) βγάζει γραμμές ή κείμενο· εδώ
// γράφονται σε αρχείο. Φορτώνεται μόνο με το πάτημα, μέσω του `sheets.ts`,
// γιατί κουβαλά τη βιβλιοθήκη του Excel.
//
// ΤΑ ΙΔΙΑ BYTES ΣΤΗ ΛΗΨΗ ΚΑΙ ΣΤΟ ΠΑΚΕΤΟ. Το πακέτο ανά ΑΦΜ
// (meetingPackExport.ts) βάζει το αρχείο της χρονιάς μέσα στο zip με την
// `accountantFileBytes`· η λήψη της Λογιστικής γράφει το ίδιο βιβλίο.
//
// ΤΟ PYLON ΠΑΙΡΝΕΙ ΓΥΜΝΟ ΦΥΛΛΟ. Χωρίς τίτλο, χωρίς χρώματα, χωρίς γραμμή
// συνόλου: ό,τι δεν είναι στη μορφή «Κινήσεις» θα διαβαζόταν ως κίνηση.
// ═══════════════════════════════════════════════════════════════════════════
import { XLSX, downloadWorkbook, workbookBytes } from './xlsxStyle';
import { downloadFile } from '@/lib/core/download';
import type { ExportFile } from '@/lib/accounting/exportFormats';

function workbookOf(file: Extract<ExportFile, { kind: 'xlsx' }>): XLSX.WorkBook {
  const ws = XLSX.utils.aoa_to_sheet(file.rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, file.sheet);
  return wb;
}

export function downloadAccountantFile(file: ExportFile): boolean {
  if (file.kind === 'csv') return downloadFile(file.text, file.filename, 'text/csv;charset=utf-8');
  return downloadWorkbook(workbookOf(file), file.filename);
}

/** Τα bytes του αρχείου, για να μπουν μέσα στο zip του πακέτου. */
export function accountantFileBytes(file: ExportFile): Uint8Array {
  if (file.kind === 'csv') return new TextEncoder().encode(file.text);
  return workbookBytes(workbookOf(file));
}

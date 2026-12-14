// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΑΡΧΕΙΟ ΤΟΥ ΑΝΤΙΓΡΑΦΟΥ ΣΕ ΚΕΙΜΕΝΟ, ΜΕΣΑ ΣΤΗ ΣΥΣΚΕΥΗ
// ─────────────────────────────────────────────────────────────────────────
// CSV: πρώτα αυστηρό UTF-8· αν αποτύχει, Windows-1253, που χρησιμοποιούν
// πολλά ελληνικά e-banking. Excel: το πρώτο φύλλο ως CSV, σε Web Worker και
// με όρια μεγέθους και χρόνου (lib/core/readSheet.ts). Τίποτα δεν ανεβαίνει.
// ═══════════════════════════════════════════════════════════════════════════
import { readSheetAsCsv } from '../core/readSheet';

export const isSheetFile = (name: string): boolean => /\.xlsx?$/i.test(name);

export function decodeStatementText(buf: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, '');
  } catch {
    return new TextDecoder('windows-1253').decode(buf);
  }
}

/** Το κείμενο του αρχείου, έτοιμο για το `readStatement`. */
export async function statementText(file: File): Promise<string> {
  if (isSheetFile(file.name)) return readSheetAsCsv(file);
  return decodeStatementText(await file.arrayBuffer());
}

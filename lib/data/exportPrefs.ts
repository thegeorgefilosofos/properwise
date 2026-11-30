// ═══════════════════════════════════════════════════════════════════════════
// Η ΜΟΡΦΗ ΤΟΥ ΑΡΧΕΙΟΥ ΠΟΥ ΔΙΑΛΕΞΕ Ο ΛΟΓΙΣΤΗΣ (`accountant_export_prefs`)
// ─────────────────────────────────────────────────────────────────────────
// Ο λογιστής γράφει τη δική του γραμμή. Ο ιδιοκτήτης διαβάζει μόνο τη γραμμή
// του λογιστή που τον βλέπει τώρα: το λέει η RLS, όχι αυτό το αρχείο.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import { myAccountants } from './accountant';
import { readyFormatIds } from '@/lib/accounting/exportFormats';

type Db = SupabaseClient;

export interface PrefRow { accountant_id: string; format: string }

/** Η μορφή που διάλεξε ο λογιστής. `null` όταν δεν διάλεξε ή δεν διαβάστηκε. */
export async function myExportFormat(db: Db, accountantId: string): Promise<string | null> {
  const { data, error } = await db.from('accountant_export_prefs').select('format').eq('accountant_id', accountantId).maybeSingle();
  if (error || !data) return null;
  return (data as { format: string }).format;
}

/** Αποθηκεύει την επιλογή. Μόνο έτοιμη μορφή γράφεται (ίδιος έλεγχος με τη βάση). */
export async function saveExportFormat(db: Db, accountantId: string, format: string): Promise<boolean> {
  if (!readyFormatIds().includes(format)) return false;
  const { error } = await db.from('accountant_export_prefs').upsert({ accountant_id: accountantId, format }, { onConflict: 'accountant_id' });
  return !error;
}

/**
 * Ποια μορφή ισχύει για τον ιδιοκτήτη. Με δύο λογιστές μετρά ο πιο πρόσφατος
 * σύνδεσμος· η δική του γραμμή (αν είναι κι ο ίδιος λογιστής) δεν μετρά.
 */
export function pickFormat(
  prefs: readonly PrefRow[], accountants: readonly { accountantId: string; linkedAt: string }[], me: string,
): string | null {
  const byId = new Map(prefs.filter(p => p.accountant_id !== me).map(p => [p.accountant_id, p.format]));
  const ordered = [...accountants].sort((a, b) => (a.linkedAt < b.linkedAt ? 1 : a.linkedAt > b.linkedAt ? -1 : 0));
  for (const a of ordered) { const f = byId.get(a.accountantId); if (f) return f; }
  return null;
}

/** Η μορφή του λογιστή του ιδιοκτήτη και αν έχει καν λογιστή. */
export async function ownerExportFormat(db: Db, me: string): Promise<{ format: string | null; hasAccountant: boolean }> {
  const [prefs, accountants] = await Promise.all([
    db.from('accountant_export_prefs').select('accountant_id,format'),
    myAccountants(db),
  ]);
  const rows = prefs.error || !Array.isArray(prefs.data) ? [] : (prefs.data as PrefRow[]);
  return { format: pickFormat(rows, accountants, me), hasAccountant: accountants.length > 0 };
}

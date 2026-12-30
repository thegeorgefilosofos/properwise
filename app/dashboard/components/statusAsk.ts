// ΑΛΛΑΓΗ ΚΑΤΑΣΤΑΣΗΣ ΜΕ ΕΝΟΙΚΙΑΣΤΗ ΜΕΣΑ: Η ΙΔΙΑ ΕΡΩΤΗΣΗ ΑΠΟ ΚΑΘΕ ΔΡΟΜΟ (30/12/2026).
// Το μενού της μπάρας ρωτούσε, η «Επεξεργασία στοιχείων» όχι: η καρτέλα του ενοικιαστή
// έφευγε, οι δόσεις και οι υπενθυμίσεις έμεναν.
import type { SupabaseClient } from '@supabase/supabase-js';
import { confirmDialog } from '@/components/confirmBus';
import * as tenants from '@/lib/data/tenants';
import type { PropertyStatus } from '@/lib/property/status';
import type { ShellEn } from '@/lib/i18n/en/app/shell';

/** `false` μόνο όταν μένει κάποιος και ο χρήστης γύρισε πίσω. */
export async function confirmLeavesLong(db: SupabaseClient, propertyId: string, status: PropertyStatus, E: ShellEn | null): Promise<boolean> {
  if (status === 'rent_long') return true;
  const t = await tenants.current<{ full_name?: string | null }>(db, propertyId, 'full_name');
  if (!t || tenants.hasLeft(t as tenants.TenantStatus)) return true;
  const who = t.full_name?.trim() || (E ? 'Someone' : 'Ένας ενοικιαστής');
  return E ? confirmDialog(E.confirmStatus(who), { title: E.dialog.confirmTitle, confirmLabel: E.confirmStatusLabel, cancelLabel: E.dialog.cancel })
    : confirmDialog(`Στο ακίνητο υπάρχει ενοικιαστής: ${who}.\n\nΑν έφυγε, γράψε πρώτα την αποχώρηση στην καρτέλα «Ενοικιαστές». Αλλιώς τα ενοίκια και οι υπενθυμίσεις συνεχίζουν.`, { confirmLabel: 'Αλλαγή κατάστασης' });
}

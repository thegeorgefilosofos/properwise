'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΕΝΟΙΚΙΑΣΤΗΣ ΓΡΑΦΤΗΚΕ: ΗΜΕΡΟΛΟΓΙΟ, ΕΚΚΡΕΜΟΤΗΤΕΣ ΚΑΙ ΔΟΣΕΙΣ
// ─────────────────────────────────────────────────────────────────────────
// Η καρτέλα «Ενοικιαστές» (TabTenant) και ο οδηγός νέου ακινήτου («Ποιος το
// νοικιάζει;», AddPropertyWizard) περνούν από εδώ μετά την εγγραφή της γραμμής.
// Ενα βήμα που ξεχνιέται στη μία από τις δύο διαδρομές δεν βγάζει σφάλμα, βγάζει
// μηδενικό: ενοικιαστής χωρίς δόσεις και Επισκόπηση χωρίς ενοίκιο.
// ═══════════════════════════════════════════════════════════════════════════
import { syncTenantSchedule, type TenantScheduleInput } from './TabTenantHelpers';
import { syncInstalments } from './rentInstalments';
import type { Tenant } from './TabTenantTypes';

type Db = Parameters<typeof syncTenantSchedule>[0];

/**
 * Μετά την εγγραφή: πρώτα το ημερολόγιο και οι εκκρεμότητες της μίσθωσης
 * (`syncTenantSchedule`), μετά οι ίδιες οι δόσεις (`syncInstalments`). Το
 * πρώτο γεμίζει υπενθυμίσεις· το δεύτερο τον πίνακα από τον οποίο βγαίνουν η
 * ταμειακή θέση, η οφειλή, η Πύλη ενοικιαστή και το Ε2. Επιστρέφει το σφάλμα
 * των δόσεων, κενό όταν δεν υπάρχει: λέγεται, αλλά δεν ακυρώνει την αποθήκευση.
 */
export async function afterTenantSaved(
  db: Db, row: unknown, propertyId: string, userId: string, dueDay: number,
): Promise<string> {
  if (!row) return '';
  const t = row as TenantScheduleInput & Tenant;
  if (t.id) await syncTenantSchedule(db, t, propertyId, userId, 'save', { rentDueDay: dueDay });
  const { error } = await syncInstalments(db, t, propertyId, userId);
  return error;
}

// ═══════════════════════════════════════════════════════════════════════════
// ΜΗΝΥΜΑΤΑ ΚΑΙ ΑΝΑΚΟΙΝΩΣΕΙΣ ΙΔΙΟΚΤΗΤΗ ΠΡΟΣ ΕΝΟΙΚΙΑΣΤΗ (20261211160000)
// ─────────────────────────────────────────────────────────────────────────
// Μία κατεύθυνση: ο ιδιοκτήτης γράφει, ο ενοικιαστής διαβάζει στην πύλη μέσω
// της `get_portal_data`. Ενα μήνυμα που έφυγε δεν ξαναγράφεται· σβήνεται. Η
// βάση δέχεται μόνο ενοικιαστή του ίδιου ακινήτου και μόνο στο όνομα του
// συνδεδεμένου (RLS, `portal_messages`).
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import type { PortalMessagesRow } from '@/lib/supabase/tables';
import type { DbError } from '@/lib/supabase/writeResult';
import { read, type ReadResult } from './read';

const TABLE = 'portal_messages';
type Db = SupabaseClient;

/** Ίδιο όριο με το `portal_messages_body_len` της βάσης. */
export const MESSAGE_MAX = 2000;

export type MessageKind = 'message' | 'notice';
// Το `id` έχει προεπιλογή στη βάση, άρα η γεννήτρια το γράφει «ίσως κενό»· διαβασμένη γραμμή το έχει πάντα.
export type MessageRow = Pick<PortalMessagesRow, 'kind' | 'body' | 'created_at'> & { id: string };

/** Τα μηνύματα προς έναν ενοικιαστή, νεότερο πρώτο. */
export function ofTenant(db: Db, propertyId: string, tenantId: string, userId: string): Promise<ReadResult<MessageRow>> {
  return read<MessageRow>(db.from(TABLE).select('id,kind,body,created_at')
    .eq('property_id', propertyId).eq('tenant_id', tenantId).eq('user_id', userId)
    .order('created_at', { ascending: false }).limit(30));
}

export async function send(
  db: Db, m: { propertyId: string; tenantId: string; kind: MessageKind; body: string },
): Promise<{ error: DbError | null }> {
  const body = m.body.trim();
  if (!body) return { error: { message: 'Το μήνυμα είναι κενό.' } as DbError };
  if (body.length > MESSAGE_MAX) return { error: { message: `Έως ${MESSAGE_MAX} χαρακτήρες.` } as DbError };
  const { error } = await db.from(TABLE).insert({ property_id: m.propertyId, tenant_id: m.tenantId, kind: m.kind, body });
  return { error };
}

export function remove(db: Db, id: string, userId: string): PromiseLike<{ error: DbError | null }> {
  return db.from(TABLE).delete().eq('id', id).eq('user_id', userId);
}

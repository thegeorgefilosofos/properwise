// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΙΟ ΓΡΑΦΕΙΟ ΠΡΟΣΚΑΛΕΙ (/logistis/<κωδικός>, 23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η σελίδα του πελάτη γράφει «Ο λογιστής σου σε προσκαλεί» και από κάτω το
// όνομα του γραφείου. Το όνομα το διαβάζει ΜΟΝΟ ο διακομιστής, με τον πελάτη
// υπηρεσίας, γιατί ο επισκέπτης δεν έχει λογαριασμό και η RLS δεν του δείχνει
// τίποτα (όπως το lib/feedback/prizePage.ts).
//
// ΠΟΤΕ ΑΛΛΟ ΣΤΟΙΧΕΙΟ. Τρία ερωτήματα, τρεις στήλες: ο κάτοχος του κωδικού, το
// ενεργό του γραφείο και το ΟΝΟΜΑ του γραφείου. Ούτε ΑΦΜ, ούτε τηλέφωνο, ούτε
// διεύθυνση, ούτε email προσώπου. Το όνομα το έγραψε το ίδιο το γραφείο για
// να το βλέπουν οι πελάτες του (λίστα «ποιος βλέπει τον φάκελο») και το
// μοιράζεται με τον σύνδεσμο που στέλνει το ίδιο.
//
// ΠΟΤΕ «Ο ΛΟΓΙΣΤΗΣ ΣΟΥ» ΧΩΡΙΣ ΓΡΑΦΕΙΟ. Κωδικός ιδιοκτήτη, μέλος που αποχώρησε
// ή γραφείο ή μέλος χωρίς τους ΤΡΕΧΟΝΤΕΣ όρους επεξεργασίας (ο ίδιος κανόνας
// με το `private.firm_terms_ok` και το `termsGap`, FIRM_TERMS_VERSION): `none`· η
// σελίδα δείχνει ουδέτερη πρόσκληση. Βάση που δεν απαντά: `error`, η ίδια
// ουδέτερη σελίδα, ποτέ 500.
// ═══════════════════════════════════════════════════════════════════════════
import { createServiceClient, serviceClientError } from '@/lib/supabase/service';
import { isReferralCode } from '@/lib/referral/code';
import { FIRM_TERMS_VERSION } from '@/lib/legal/firms';

export type InviteFirm = { kind: 'firm'; name: string } | { kind: 'none' } | { kind: 'error' };

/** Το όριο του ονόματος στη βάση (`firms_name_len`, 20261104120000). */
const NAME_MAX = 160;

type One = PromiseLike<{ data: Record<string, unknown> | null; error: unknown }>;
interface Query {
  select(cols: string): Query;
  eq(col: string, v: unknown): Query;
  not(col: string, op: string, v: unknown): Query;
  limit(n: number): Query;
  maybeSingle(): One;
}
/** Ό,τι χρειάζεται από τον πελάτη της βάσης: τρία απλά ερωτήματα. */
export interface InviteFirmDb { from(table: string): Query }

/** Καθαρή ως προς τη βάση που της δίνεται: δοκιμάζεται με ψεύτικη. */
export async function inviteFirmFrom(db: InviteFirmDb, code: string): Promise<InviteFirm> {
  const c = String(code ?? '').trim();
  if (!isReferralCode(c)) return { kind: 'none' };
  try {
    const owner = await db.from('referral_codes').select('user_id').eq('code', c).limit(1).maybeSingle();
    if (owner.error) return { kind: 'error' };
    const userId = owner.data?.user_id;
    if (typeof userId !== 'string') return { kind: 'none' };

    const member = await db.from('firm_members').select('firm_id').eq('user_id', userId).eq('status', 'active').eq('terms_version', FIRM_TERMS_VERSION).limit(1).maybeSingle();
    if (member.error) return { kind: 'error' };
    const firmId = member.data?.firm_id;
    if (typeof firmId !== 'string') return { kind: 'none' };

    const firm = await db.from('firms').select('name').eq('id', firmId).eq('terms_version', FIRM_TERMS_VERSION).limit(1).maybeSingle();
    if (firm.error) return { kind: 'error' };
    const name = String(firm.data?.name ?? '').trim().slice(0, NAME_MAX);
    return name ? { kind: 'firm', name } : { kind: 'none' };
  } catch {
    return { kind: 'error' };
  }
}

/** Για τη σελίδα: χωρίς ρυθμίσεις του διακομιστή, ουδέτερη πρόσκληση. */
export async function inviteFirm(code: string): Promise<InviteFirm> {
  if (serviceClientError(process.env)) return { kind: 'error' };
  try {
    return await inviteFirmFrom(createServiceClient() as unknown as InviteFirmDb, code);
  } catch {
    return { kind: 'error' };
  }
}

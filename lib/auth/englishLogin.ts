// ═══════════════════════════════════════════════════════════════════════════
// ΣΥΝΔΕΣΗ ΑΠΟ ΤΟ /en: Η ΕΦΑΡΜΟΓΗ ΑΝΟΙΓΕΙ ΣΤΑ ΑΓΓΛΙΚΑ
// ─────────────────────────────────────────────────────────────────────────
// Η αγγλική εγγραφή γράφει ήδη τη γλώσσα στον λογαριασμό. Η αγγλική σύνδεση όχι:
// όποιος δεν είχε διαλέξει γλώσσα περνούσε από αγγλική σελίδα σε ελληνική εφαρμογή
// (30/12/2026). Γράφεται ίδια επιλογή με τις Ρυθμίσεις (switchAppLocale.ts), μόνο αν
// ο λογαριασμός δεν έχει καμία: η δική του επιλογή δεν αλλάζει ποτέ από εδώ.
// ═══════════════════════════════════════════════════════════════════════════
import { LOCALE_META_KEY, metaLocale, type Locale } from '@/lib/i18n/locale';
import { rememberAppLocale } from '@/lib/i18n/appEn';

interface AuthDb {
  auth: {
    getUser: () => Promise<{ data: { user: { user_metadata?: Record<string, unknown> | null } | null }; error?: unknown }>;
    updateUser: (a: { data: Record<string, unknown> }) => Promise<{ error: unknown }>;
  };
}

/** Ποτέ δεν σταματά τη σύνδεση: αν δεν γραφτεί, η εφαρμογή ανοίγει όπως πριν. */
export async function keepEnglish(db: AuthDb, remember: (l: Locale) => void = rememberAppLocale): Promise<void> {
  try {
    const { data, error: unread } = await db.auth.getUser();
    if (unread || !data.user || metaLocale(data.user.user_metadata)) return;
    const { error } = await db.auth.updateUser({ data: { [LOCALE_META_KEY]: 'en' } });
    if (!error) remember('en');
  } catch { /* χωρίς δίκτυο: η σύνδεση συνεχίζει */ }
}

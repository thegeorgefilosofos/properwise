'use client';
// Η ΑΛΛΑΓΗ ΓΛΩΣΣΑΣ, ΜΙΑ ΦΟΡΑ ΓΡΑΜΜΕΝΗ. Την καλούν ο Λογαριασμός
// (LanguageSetting.tsx) και η πρώτη οθόνη του νέου χρήστη (E9Onboard.tsx).
// Πρώτα ο λογαριασμός, μετά το cookie: το γιατί είναι στο LanguageSetting.tsx.
import { createClient } from '@/lib/supabase/client';
import { LOCALE_META_KEY, type Locale } from '@/lib/i18n/locale';
import { rememberAppLocale } from '@/lib/i18n/appEn';

/** Γράφει τη γλώσσα και ξαναφορτώνει. Με σφάλμα δεν αλλάζει τίποτα και το επιστρέφει. */
export async function switchAppLocale(next: Locale): Promise<unknown> {
  const { error } = await createClient().auth.updateUser({ data: { [LOCALE_META_KEY]: next } });
  if (error) return error;
  rememberAppLocale(next);
  window.location.reload();
  return null;
}

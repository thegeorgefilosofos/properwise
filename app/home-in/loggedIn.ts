import { createClient } from '@/lib/supabase/server';

/**
 * Αν ο επισκέπτης της αρχικής έχει συνδεθεί: γράφει μόνο το κουμπί «Μετάβαση στον
 * πίνακα» αντί για εγγραφή. ΕΔΩ ΚΑΙ ΟΧΙ ΣΤΟ HomeLanding (27/12/2026): η προαποδομένη
 * αρχική δεν ρωτά ποτέ τη συνεδρία, αλλά κουβαλούσε τον πελάτη της βάσης (0,2 MB) στη
 * συνάρτηση κάθε αγγλικής σελίδας (scripts/server-weight.mjs). Μια στιγμιαία αστοχία
 * της βάσης δεν ρίχνει τη δημόσια αρχική: ο επισκέπτης βλέπει απλώς «Σύνδεση».
 */
export async function homeLoggedIn(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    return !!user;
  } catch { return false; }
}

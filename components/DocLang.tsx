// ═══════════════════════════════════════════════════════════════════════════
// Η ΓΛΩΣΣΑ ΤΟΥ ΕΓΓΡΑΦΟΥ ΣΤΙΣ ΣΕΛΙΔΕΣ ΠΟΥ ΤΗΝ ΠΑΙΡΝΟΥΝ ΑΠΟ ΤΟΝ ΑΝΘΡΩΠΟ
// ─────────────────────────────────────────────────────────────────────────
// Ο πίνακας, ο χώρος του λογιστή και οι σελίδες παραλήπτη κρατούν τη
// διεύθυνσή τους και η γλώσσα τους έρχεται από το αίτημα (proxy.ts,
// `x-pw-locale`). Η ρίζα δεν διαβάζει πια το αίτημα (app/layout.tsx), οπότε
// το `<html lang>` τους γράφεται ελληνικό από τη διαδρομή. Αυτό εδώ το
// διορθώνει ΠΡΙΝ ενυδατωθεί η σελίδα: ο κώδικας του πίνακα ρωτά
// `document.documentElement.lang` (lib/i18n/appEn.tsx, useBillingWords) και
// πρέπει να βρει την ίδια τιμή που έβρισκε.
//
// Διαβάζει κεφαλίδες, άρα κρατά και τη σελίδα του σε απόδοση ανά αίτημα,
// δηλαδή με το nonce της CSP. Μπαίνει ΠΡΩΤΟ στο layout της σελίδας.
// ═══════════════════════════════════════════════════════════════════════════
import { headers } from 'next/headers';
import { LOCALE_HEADER } from '@/lib/i18n/locale';

export default async function DocLang() {
  const h = await headers();
  if (h.get(LOCALE_HEADER) !== 'en') return null;
  return (
    <script
      nonce={h.get('x-nonce') ?? undefined}
      dangerouslySetInnerHTML={{ __html: 'document.documentElement.lang="en"' }}
    />
  );
}

import Link from 'next/link';
import { BrandLogo } from '@/components/BrandMark';
import PubThemeSwitch from './PubThemeSwitch';
import { AUTH_KICKER, AUTH_TRUST, type AsideRow } from './authWords';

// ═══════════════════════════════════════════════════════════════════════════
// AuthAside, το πάνελ δίπλα στη φόρμα για Σύνδεση, Εγγραφή και Επαναφορά.
//
// ΣΤΗ ΓΛΩΣΣΑ ΤΗΣ ΑΡΧΙΚΗΣ (v7, 08/12/2026). Ηταν πάντα σκούρο, με σέλας,
// κουκκίδες και τρία σημάδια ελέγχου σε κύκλους: άλλη σελίδα από την αρχική
// που μόλις άφησε ο επισκέπτης. Τώρα παίρνει το θέμα της σελίδας (φωτεινό από
// προεπιλογή, σκούρο με τον διακόπτη), την κλίμακα της αρχικής (προσφώνηση,
// επικεφαλίδα 600 με σφιχτό διάστιχο, σώμα σε δεύτερο τόνο) και γραμμές
// διαχωρισμού αντί για εικονίδια. Τα βήματα αριθμούνται όπως το «Πώς
// δουλεύει» της αρχικής. Κάτω, η γραμμή εμπιστοσύνης.
//
// ΧΩΡΙΣ 'use client'. Δεν έχει κατάσταση: το αποδίδουν στον διακομιστή τα
// layout (app/{signup,login,reset-password}/layout.tsx και τα αγγλικά τους).
// Κρύβεται κάτω από τα 960 (.auth-aside στο globals.css): εκεί η φόρμα έχει
// το σήμα της (AuthMobileBrand) και τη γραμμή εμπιστοσύνης (AuthTrust).
// ═══════════════════════════════════════════════════════════════════════════

export default function AuthAside({
  headline,
  sub,
  rows,
  numbered = false,
  kicker = AUTH_KICKER,
  trust = AUTH_TRUST,
  home = '/',
  themeLabel,
}: {
  /** Μία πρόταση, σε ένα χρώμα, όπως ο τίτλος της αρχικής. */
  headline: string
  sub?: string
  /** Γραμμές κάτω από την επικεφαλίδα. Χωρίς αυτές, το πάνελ μένει ήσυχο. */
  rows?: AsideRow[]
  /** Τα βήματα της εγγραφής αριθμούνται· ό,τι δεν είναι σειρά, όχι. */
  numbered?: boolean
  kicker?: string
  trust?: string
  /** Η αρχική στη γλώσσα της σελίδας. */
  home?: string
  /** Το όνομα του διακόπτη θέματος στη γλώσσα της σελίδας. */
  themeLabel?: string
}) {
  const List = numbered ? 'ol' : 'ul'
  return (
    <div className="auth-aside">
      <div className="auth-aside-top">
        <Link href={home} className="auth-aside-home"><BrandLogo /></Link>
        <PubThemeSwitch place="aside" label={themeLabel} />
      </div>

      {/* Διακοσμητικό κείμενο, όχι επικεφαλίδα σελίδας: το h1 είναι της φόρμας,
          ώστε να υπάρχει και όταν το πάνελ κρύβεται στο κινητό. */}
      <div className="auth-aside-body">
        <p className="auth-aside-k">{kicker}</p>
        <p className="auth-aside-h">{headline}</p>
        {sub && <p className="auth-aside-sub">{sub}</p>}
        {rows && rows.length > 0 && (
          <List className="auth-aside-rows">
            {rows.map((r, i) => (
              <li key={r.label}>
                {numbered && <span className="auth-aside-n" aria-hidden="true">{i + 1}</span>}
                <span className="auth-aside-rl">{r.label}</span>
                <span className="auth-aside-rt">{r.text}</span>
              </li>
            ))}
          </List>
        )}
      </div>

      <p className="auth-aside-foot">{trust}</p>
    </div>
  )
}

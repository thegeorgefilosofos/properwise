'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «THE APP IS ALSO IN ENGLISH»: ΜΙΑ ΠΡΟΤΑΣΗ ΣΤΗΝ ΕΛΛΗΝΙΚΗ ΕΦΑΡΜΟΓΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο κανόνας είναι στο lib/i18n/langOffer.ts. Εδώ μόνο διαβάζονται ο
// περιηγητής, η συσκευή και ο λογαριασμός, και οι δύο κινήσεις:
//   «Switch to English»: η ίδια αλλαγή με τις Ρυθμίσεις (LanguageSetting).
//   «Keep Greek» ή «×»: η πρόταση κλείνει και δεν ξαναβγαίνει.
// Στον διακομιστή δεν αποδίδεται τίποτα: η ελληνική σελίδα μένει ίδια.
// ═══════════════════════════════════════════════════════════════════════════
import { useState, useSyncExternalStore } from 'react';
import { createClient } from '@/lib/supabase/client';
import { LOCALE_COOKIE, LOCALE_META_KEY, type Locale } from '@/lib/i18n/locale';
import { rememberAppLocale } from '@/lib/i18n/appEn';
import { LANG_OFFER_KEY, shouldOfferEnglish } from '@/lib/i18n/langOffer';
import { APP_LANG_OFFER_EN as T } from '@/lib/i18n/en/langOffer';

const NEVER_CHANGES = () => () => {};

/** Διαβάζει ό,τι ξέρει μόνο ο περιηγητής. Χωρίς αποθήκευση: σαν να έκλεισε. */
function readDevice(): { cookie: boolean; languages: readonly string[]; dismissed: boolean } {
  let dismissed = true;
  try { dismissed = localStorage.getItem(LANG_OFFER_KEY) === 'dismissed'; } catch { /* χωρίς αποθήκευση δεν ενοχλούμε */ }
  const cookie = document.cookie.split(';').some(c => c.trim().startsWith(`${LOCALE_COOKIE}=`));
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language ?? ''];
  return { cookie, languages, dismissed };
}

/** Η κάρτα της πρότασης, χωρίς λογική: για τη σελίδα και για τη δοκιμή. */
export function LangOfferCard({ busy, error, onSwitch, onKeep }: { busy: boolean; error: boolean; onSwitch: () => void; onKeep: () => void }) {
  return (
    <div lang="en" role="region" aria-label={T.region} className="po-noprint pw-lang-suggest">
      <p>
        {error ? T.failed : T.text}{' '}
        <button type="button" onClick={onSwitch} disabled={busy}
          style={{ background: 'none', border: 0, padding: 0, font: 'inherit', color: 'var(--accent)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 2, cursor: 'pointer', whiteSpace: 'nowrap' }}>
          {busy ? T.switching : T.switch}
        </button>
      </p>
      <button type="button" aria-label={T.keep} title={T.keep} className="pw-lang-suggest-x" onClick={onKeep} disabled={busy}>
        <svg aria-hidden="true" focusable="false" width={16} height={16} viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </div>
  );
}

export default function AppLangOffer({ locale, chosen }: { locale: Locale; chosen: Locale | null }) {
  const offer = useSyncExternalStore(NEVER_CHANGES, () => {
    const d = readDevice();
    return shouldOfferEnglish({ locale, chosen, ...d });
  }, () => false);
  const [closed, setClosed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (!offer || closed) return null;

  const keep = () => {
    setClosed(true);
    try { localStorage.setItem(LANG_OFFER_KEY, 'dismissed'); } catch { /* η συσκευή δεν κρατά· ο λογαριασμός κρατά */ }
    // Η ίδια επιλογή με τις Ρυθμίσεις: ο λογαριασμός μένει στα ελληνικά, σε κάθε συσκευή.
    void createClient().auth.updateUser({ data: { [LOCALE_META_KEY]: 'el' } });
  };
  const switchEn = async () => {
    setBusy(true);
    const { error: e } = await createClient().auth.updateUser({ data: { [LOCALE_META_KEY]: 'en' } });
    if (e) { setBusy(false); setError(true); return; }
    rememberAppLocale('en');
    window.location.reload();
  };
  return <LangOfferCard busy={busy} error={error} onSwitch={() => void switchEn()} onKeep={keep} />;
}

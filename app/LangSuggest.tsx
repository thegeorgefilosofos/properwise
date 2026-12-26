'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «THIS PAGE IS ALSO IN ENGLISH»: ΜΙΑ ΓΡΑΜΜΗ, ΟΧΙ ΑΝΑΚΑΤΕΥΘΥΝΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο περιηγητής που δεν μιλά καθόλου ελληνικά, σε ελληνική σελίδα με αγγλικό
// ζεύγος, βλέπει μία διακριτική γραμμή στα αγγλικά. Δεν τον πάμε μόνοι μας:
// η Google ζητά η ίδια διεύθυνση να δίνει την ίδια σελίδα σε όλους. Το αν θα
// φανεί το κρίνει το σενάριο του <head> (app/headScripts.ts).
//
// Και οι δύο κινήσεις θυμούνται την επιλογή (cookie `pw_lang`): «English»
// μεταφέρει και κρατά στα αγγλικά, το «×» λέει «μένω στα ελληνικά» και η
// γραμμή δεν ξαναβγαίνει.
// ═══════════════════════════════════════════════════════════════════════════
import { useState } from 'react';
import { rememberLocale } from './LangSwitcher';
import { usePagePath } from '@/lib/i18n/usePagePath';
import { isAppPath, isRecipientPath, localeOfPath } from '@/lib/i18n/locale';
import { enPathFor } from '@/lib/i18n/paths';

// ΓΡΑΦΕΤΑΙ ΠΑΝΤΑ, ΦΑΙΝΕΤΑΙ ΜΟΝΟ ΣΕ ΟΠΟΙΟΝ ΑΦΟΡΑ (26/12/2026). Το αν θα φανεί το
// έκρινε ο διακομιστής από το αίτημα και γι' αυτό καμία σελίδα δεν έμενε
// στατική. Τώρα η γραμμή υπάρχει στο HTML κάθε ελληνικής σελίδας με αγγλικό
// ζεύγος, κρυμμένη (globals.css) και την ανοίγει το σενάριο του <head> πριν τη
// ζωγραφική (app/headScripts.ts): ίδιος κανόνας, καμία μετατόπιση περιεχομένου.
export default function LangSuggest() {
  const path = usePagePath();
  const [shown, setShown] = useState(true);
  const href = localeOfPath(path) === 'el' && !isAppPath(path) && !isRecipientPath(path) ? enPathFor(path) : null;
  if (!shown || !href) return null;
  return (
    <div lang="en" role="region" aria-label="Language" className="po-noprint pw-lang-suggest">
      <p>
        This page is also available in English.{' '}
        <a href={href} hrefLang="en" onClick={() => rememberLocale('en')}>View in English</a>
      </p>
      <button type="button" aria-label="Dismiss" className="pw-lang-suggest-x"
        onClick={() => { rememberLocale('el'); setShown(false); }}>
        <svg aria-hidden="true" focusable="false" width={16} height={16} viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </div>
  );
}

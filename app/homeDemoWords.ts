// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΛΕΞΕΙΣ ΤΟΥ ΕΝΦΙΑ ΤΗΣ ΚΑΡΤΑΣ «ΤΟ ΑΚΙΝΗΤΟ ΣΟΥ», ΧΩΡΙΣ ΤΟ ΥΠΟΛΟΙΠΟ ΛΕΞΙΚΟ
// ─────────────────────────────────────────────────────────────────────────
// Τις διαβάζουν η αρχική (app/homeCopy.ts, που τις απλώνει στο `demo`) και η
// κάρτα κοινοποίησης (app/og/homeFrame.tsx). Ζούσαν μέσα στο homeCopy, που
// φέρνει πακέτα, προθεσμίες και ερωτήσεις: η συνάρτηση /og/[slug] ανέβαινε
// +124 KB για τέσσερις λέξεις (22/12/2026). Μία πηγή, δύο αναγνώστες.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Ο νόμος του ΕΝΦΙΑ, ως ετικέτα πηγής δίπλα στο ποσό. Είναι παραπομπή, όχι
 * ποσό: οι συντελεστές ζουν στο lib/billing/enfia.ts, που γράφει τον ίδιο νόμο
 * στην κεφαλίδα του (άρθρο 4 ν. 4223/2013). Ο ν. 4223/2013 κωδικοποιήθηκε στον
 * Κώδικα Φορολογίας Περιουσίας, ν. 5219/2025 (ΦΕΚ Α΄ 130/18.07.2025), που
 * καταργεί τις κωδικοποιούμενες διατάξεις (άρθρο 124): η ετικέτα γράφει τον
 * ισχύοντα κώδικα. Και τους δύο νόμους δεν τους χωρά η ετικέτα στα 320 (e2e:rendered).
 */
export const ENFIA_LAW = { el: 'ν. 5219/2025', en: 'Law 5219/2025' } as const;

/** Η παραπομπή νόμου δεν σπάει: κανένα «ν.» μόνο του στο τέλος γραμμής. */
export const nb = (s: string) => s.replace(/ /g, '\u00A0');

type Pair = readonly [string, string];
export interface HomeDemoEnfiaWords {
  example: string;
  fields: { tm: Pair; zoni: Pair; enoikio: Pair };
  enfia: (year: number) => string;
  enfiaSrc: (floor: string, age: string) => string;
}

export const HOME_DEMO_WORDS: { el: HomeDemoEnfiaWords; en: HomeDemoEnfiaWords } = {
  el: {
    example: 'Παράδειγμα',
    fields: { tm: ['Τετραγωνικά', 'τ.μ.'], zoni: ['Τιμή ζώνης', '€/τ.μ.'], enoikio: ['Ενοίκιο', '€/μήνα'] },
    enfia: y => `ΕΝΦΙΑ ${y}`,
    enfiaSrc: (floor, age) => `${nb(ENFIA_LAW.el)} · ${floor}\u00A0όροφος, ${age}`,
  },
  en: {
    example: 'Example',
    fields: { tm: ['Size', 'm²'], zoni: ['Zone price', '€/m²'], enoikio: ['Rent', '€/month'] },
    enfia: y => `ENFIA ${y}`,
    enfiaSrc: (floor, age) => `${nb(ENFIA_LAW.en)} · ${floor}\u00A0floor, ${age.toLowerCase()}`,
  },
};

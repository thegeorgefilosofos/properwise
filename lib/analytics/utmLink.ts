// ═══════════════════════════════════════════════════════════════════════════
// Ο ΣΥΝΔΕΣΜΟΣ ΠΟΥ ΛΕΕΙ ΑΠΟ ΠΟΙΑ ΑΝΑΡΤΗΣΗ ΗΡΘΕ (23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Οι αναρτήσεις του «Σπίτι μου ΙΙΙ» έφυγαν χωρίς utm. Η εφαρμογή του Instagram
// φαίνεται από το User-Agent (lib/analytics/signupFunnel.ts), η στόρι όμως δεν
// ξεχωρίζει από το πρώτο σχόλιο· ό,τι ανοίγει σε Safari από το YouTube ή
// από επικολλημένο σύνδεσμο μετρά «direct».
//
// ΤΟ ΣΧΗΜΑ. `utm_source` είναι το κανάλι, με λέξη που η εγγραφή ήδη αναγνωρίζει
// (instagram, facebook, linkedin, youtube, tiktok, x). `utm_medium` είναι η
// θέση μέσα στο κανάλι (story, comment, post, description, bio, reel).
// `utm_campaign` είναι το θέμα, ίδιο σε όλα τα κανάλια (π.χ. spiti-mou-3).
// `utm_content` προαιρετικά ξεχωρίζει δύο συνδέσμους της ίδιας θέσης.
// Τα πέντε κλειδιά περνούν στη μέτρηση (lib/analytics/pageUrl.ts).
//
// ΤΟ # ΜΕΝΕΙ ΣΤΟ ΤΕΛΟΣ. Ο σύνδεσμος της στόρι έδειχνε σε άγκυρα
// (#spiti-mou-3): το query μπαίνει πριν από αυτήν, αλλιώς γίνεται μέρος της.
// ═══════════════════════════════════════════════════════════════════════════

export type UtmSource = 'instagram' | 'facebook' | 'linkedin' | 'youtube' | 'tiktok' | 'x' | 'share';
export type Utm = { source: UtmSource; medium: string; campaign: string; content?: string };

/** Ο σύνδεσμος με τα utm, πριν από το #. Παλιά utm αντικαθίστανται· το υπόλοιπο query μένει. */
export function utmLink(url: string, u: Utm): string {
  const hashAt = url.indexOf('#');
  const hash = hashAt >= 0 ? url.slice(hashAt) : '';
  const head = hashAt >= 0 ? url.slice(0, hashAt) : url;
  const qAt = head.indexOf('?');
  const base = qAt >= 0 ? head.slice(0, qAt) : head;
  const q = new URLSearchParams(qAt >= 0 ? head.slice(qAt + 1) : '');
  for (const k of [...q.keys()]) if (k.startsWith('utm_')) q.delete(k);
  q.set('utm_source', u.source);
  q.set('utm_medium', u.medium);
  q.set('utm_campaign', u.campaign);
  if (u.content) q.set('utm_content', u.content);
  return `${base}?${q.toString()}${hash}`;
}

/**
 * Ο σύνδεσμος του κουμπιού «Κοινοποίηση» μιας σελίδας. Η πηγή δεν είναι γνωστή
 * (Viber, WhatsApp, email): ξεχωρίζει από τις αναρτήσεις με το `utm_medium`.
 */
export const SHARE_UTM = { source: 'share', medium: 'share' } as const satisfies Pick<Utm, 'source' | 'medium'>;

/** Οι θέσεις όπου μπαίνει σύνδεσμος σε μια ανάρτηση, κανάλι προς κανάλι. */
const POST_SLOTS = {
  instagramStory: { source: 'instagram', medium: 'story', content: 'sticker' },
  instagramComment: { source: 'instagram', medium: 'comment' },
  instagramBio: { source: 'instagram', medium: 'bio' },
  facebookPost: { source: 'facebook', medium: 'post' },
  facebookComment: { source: 'facebook', medium: 'comment' },
  linkedinPost: { source: 'linkedin', medium: 'post' },
  linkedinComment: { source: 'linkedin', medium: 'comment' },
  youtubeDescription: { source: 'youtube', medium: 'description' },
} as const satisfies Record<string, Omit<Utm, 'campaign'>>;

export type PostSlot = keyof typeof POST_SLOTS;

/** Ένας σύνδεσμος για κάθε θέση ανάρτησης, με την ίδια καμπάνια. */
export function postLinks(url: string, campaign: string): Record<PostSlot, string> {
  return Object.fromEntries(Object.entries(POST_SLOTS).map(([k, s]) => [k, utmLink(url, { ...s, campaign })])) as Record<PostSlot, string>;
}

// ═══════════════════════════════════════════════════════════════════════════
// ΕΝΑ ΚΕΛΙ, ΟΠΩΣ ΤΟ ΓΡΑΦΕΙ ΑΝΘΡΩΠΟΣ, ΣΕ ΤΙΜΗ
// ─────────────────────────────────────────────────────────────────────────
// «1.200,00», «1200€», «650€/μήνα», «1/9/25», «Σεπτέμβριος 2025», «6.94E+09». Κάθε
// συνάρτηση δίνει τιμή ή `null`. Ο,τι δεν διαβάζεται με βεβαιότητα μένει `null` και η
// γραμμή το λέει· καμία τιμή δεν γράφεται από μαντεψιά.
// ═══════════════════════════════════════════════════════════════════════════
import { FLOORS } from '@/lib/property/floors';
import { parseAmount, parseDate, afmDigits, isValidAfm, normalizePhone } from '@/lib/core/greek';
import { fold } from '@/lib/tax/aadeE2';
import { atakDigits, ATAK_DIGITS } from '@/lib/property/atak';

/** Κεφαλαία χωρίς τόνους, μόνο γράμματα και ψηφία, ένα κενό ανάμεσα. */
export const key = (s: string | null | undefined): string =>
  fold(String(s ?? '')).replace(/[^\p{L}\d]+/gu, ' ').trim();

/** Κελί που λέει «τίποτα»: κενό, παύλα, «δεν έχει». */
export const isBlank = (s: string): boolean => /^$|^[-–—./\\_*?]+$|^(ΟΧΙ|ΔΕΝ ΕΧΕΙ|ΔΕΝ ΥΠΑΡΧΕΙ|ΚΑΝΕΝΑΣ|ΚΑΝΕΝΑ|N A|NONE|NULL|NO)$/u.test(s.trim()) || /^(ΟΧΙ|ΔΕΝ ΕΧΕΙ|ΔΕΝ ΥΠΑΡΧΕΙ|ΚΑΝΕΝΑΣ|ΚΑΝΕΝΑ|N A|NONE|NULL)$/.test(key(s));

const ORDINALS = [/ΠΡΩΤ|FIRST/, /ΔΕΥΤΕΡ|SECOND/, /ΤΡΙΤ|THIRD/, /ΤΕΤΑΡΤ|FOURTH/, /ΠΕΜΠΤ|FIFTH/, /ΕΚΤΟΣ|ΕΚΤΟΥ|SIXTH/];

/** Ο όροφος όπως τον γράφει η φόρμα του ακινήτου: «3», «3ος όροφος» και «τρίτος» είναι «3ος». */
export function floor(raw: string): string | null {
  const k = key(raw);
  if (/ΗΜΙΥΠΟΓ|SEMI/.test(k)) return FLOORS[1];
  if (/ΥΠΟΓ|BASEMENT/.test(k) || /^-\s*\d$/.test(raw.trim())) return FLOORS[0];
  if (/ΥΠΕΡΥΨ|RAISED/.test(k)) return FLOORS[3];
  if (/ΗΜΙ ?Ω?Ο?ΡΟΦ|MEZZ/.test(k)) return FLOORS[4];
  if (/ΙΣΟΓ|^ΙΣ$|GROUND/.test(k)) return FLOORS[2];
  if (/ΔΩΜΑ|ΡΕΤΙΡ|PENTHOUSE|ROOF|TOP FLOOR/.test(k)) return FLOORS[12];
  const word = ORDINALS.findIndex(re => re.test(k));
  const nums = k.match(/\d+/g) ?? [];
  const n = word >= 0 && !nums.length ? word + 1 : nums.length === 1 ? Number(nums[0]) : NaN;
  if (n === 0) return FLOORS[2];
  return n >= 1 && n <= 60 ? FLOORS[4 + Math.min(n, 7)] : null;
}

/** Ποσό σε ευρώ. Κείμενο με δύο αριθμούς («650 + 50») δεν είναι ένα ποσό: `null`. */
export function money(raw: string): number | null {
  const s = raw.replace(/ΕΥΡΩ|EUR|EURO/giu, '').replace(/ευρώ|ευρω/giu, '');
  const nums = s.match(/\d[\d.,\s]*/g)?.map(x => x.replace(/[\s.,]+$/, '')) ?? [];
  if (nums.length !== 1) return null;
  const n = parseAmount(nums[0].replace(/\s/g, ''));
  return n !== null && n >= 0 && n < 10_000_000 && !/-\s*\d/.test(s) ? Math.round(n * 100) / 100 : null;
}

const MONTHS: readonly [RegExp, number][] = [
  [/^(ΙΑΝ|JAN)/, 1], [/^(ΦΕΒ|ΦΛΕΒ|FEB)/, 2], [/^(ΜΑΡ|MAR)/, 3], [/^(ΑΠΡ|APR)/, 4], [/^(ΜΑΙ|ΜΑΗ|MAY)/, 5], [/^(ΙΟΥΝ|JUN)/, 6],
  [/^(ΙΟΥΛ|JUL)/, 7], [/^(ΑΥΓ|AUG)/, 8], [/^(ΣΕΠ|SEP)/, 9], [/^(ΟΚΤ|OCT)/, 10], [/^(ΝΟΕ|NOV)/, 11], [/^(ΔΕΚ|DEC)/, 12],
];
const p2 = (n: number) => String(n).padStart(2, '0');
const year4 = (y: number) => (y < 100 ? (y >= 70 ? 1900 + y : 2000 + y) : y);

/** Ημερομηνία σε ISO. «09/2025» και «Σεπ 2025» είναι η πρώτη του μήνα. */
export function date(raw: string): string | null {
  const t = raw.trim().replace(/^(ΑΠΟ|ΕΩΣ|ΜΕΧΡΙ|από|έως|μέχρι)\s+/iu, '');
  if (!t) return null;
  // Ημερομηνία με ώρα («2025-09-01 00:00:00», «1/9/2025 0:00»).
  const plain = parseDate(t.replace(/[T ]\d{1,2}:\d{2}(:\d{2})?.*$/, '').replace(/\s/g, ''));
  if (plain) return plain;
  const my = /^(\d{1,2})[/.\-](\d{4})$/.exec(t);
  if (my) return parseDate(`1/${my[1]}/${my[2]}`);
  const words = /^(?:(\d{1,2})[ηης]*[\s.\-/]*)?(\p{L}+)\.?[\s.\-/']*(\d{2,4})$/u.exec(t);
  if (words) {
    const m = MONTHS.find(([re]) => re.test(key(words[2])));
    if (m) return parseDate(`${words[1] ?? 1}/${m[1]}/${year4(Number(words[3]))}`);
  }
  // Ημερομηνία του Excel που έμεινε αριθμός (στήλη με μορφή «Γενική»): ημέρες από 30/12/1899.
  if (/^\d{5}$/.test(t)) {
    const n = Number(t);
    if (n >= 32_874 && n <= 73_050) {
      const d = new Date(Date.UTC(1899, 11, 30) + n * 86_400_000);
      return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
    }
  }
  return null;
}

/** ΑΦΜ με σωστό ψηφίο ελέγχου. Το Excel τρώει το αρχικό μηδενικό: 8 ψηφία δοκιμάζονται με «0» μπροστά. */
export function afm(raw: string): string | null {
  const d = afmDigits(raw).replace(/^EL/i, '');
  if (!/^\d{7,9}$/.test(d)) return null;
  const nine = d.padStart(9, '0');
  return isValidAfm(nine) ? nine : null;
}

/** Πλήρης ΑΤΑΚ, με το μηδενικό που έφαγε το Excel. */
export function atak(raw: string): string | null {
  const t = raw.replace(/[\s.\-]/g, '');
  if (!/^\d+$/.test(t) || t.length < ATAK_DIGITS - 1 || t.length > ATAK_DIGITS) return null;
  return atakDigits(t.padStart(ATAK_DIGITS, '0'));
}

/** Ελληνικό τηλέφωνο δέκα ψηφίων ή διεθνές με «+». Δύο τηλέφωνα στο κελί: το πρώτο. */
export function phone(raw: string): string | null {
  for (const part of raw.split(/[/,;]|\s{2,}|\s-\s/)) {
    const t = part.trim();
    if (!/^[+\d][\d\s().\-]*$/.test(t)) continue;
    const n = normalizePhone(t);
    if (/^[26]\d{9}$/.test(n)) return n;
    if (/^\+/.test(t) && n.length >= 8 && n.length <= 15) return `+${t.replace(/\D/g, '')}`;
  }
  return null;
}

export function email(raw: string): string | null {
  const m = /[^\s<>;,]+@[^\s<>;,]+\.[^\s<>;,.]{2,}/.exec(raw);
  return m ? m[0].toLowerCase() : null;
}

/** Τετραγωνικά: «72», «72,5 τ.μ.», «72m2». */
export function sqm(raw: string): number | null {
  const n = money(raw.replace(/τ\.?\s?μ\.?|m2|m²|sqm|sq\.?m/giu, ''));
  return n !== null && n > 0 && n <= 100_000 ? n : null;
}

/** Ημέρα πληρωμής 1 έως 28 (μετά την 28η κάθε μήνας δεν έχει την ίδια ημέρα). */
export function dueDay(raw: string): number | null {
  const m = /(?<!\d)(\d{1,2})(?!\d)/.exec(raw);
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= 31 ? Math.min(n, 28) : null;
}

export const postcode = (raw: string): string | null => {
  const t = raw.replace(/\s/g, '');
  return /^[1-8]\d{4}$/.test(t) ? t : null;
};

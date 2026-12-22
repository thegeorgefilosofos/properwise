// ═══════════════════════════════════════════════════════════════════════════
// PROPERWISE · Κοινή βιβλιοθήκη email templates (lifecycle + marketing).
//
// ΜΙΑ πηγή αλήθειας για ΟΛΑ τα emails: ένα branded κέλυφος (P-logo header, λευκή
// κάρτα, footer/απεγγραφή/colophon), τυποποιημένη τυπογραφία, καθαρό ασπρόμαυρο
// με μοναδικό accent το μπλε του brand. Καθένα επιστρέφει { subject, html }.
//
// Καθαρό & χωρίς εξαρτήσεις (ισχύει σε Deno edge functions και σε plain TS), ώστε
// να το χρησιμοποιούν όλες οι functions αποστολής και να μη διαφέρει ποτέ η εικόνα.
//
// Segmentation ανά πακέτο (free / individual / professional) + εποχικές καμπάνιες.
// Η εξατομίκευση γίνεται με παραμέτρους (όνομα, πακέτο, ποσά…). Για μαζικά batch
// (send-client-email) υποστηρίζονται και tokens {{name}} που γεμίζει η function.
// ═══════════════════════════════════════════════════════════════════════════

import { APP_URL } from './site.ts';
import { EMAIL_LIGHT as L, EMAIL_DARK as D, EMAIL_BAND, EMAIL_TONE, type EmailTone } from './emailPalette.ts';
export type Plan = 'free' | 'individual' | 'professional';

// ═══ ΔΥΟ ΓΛΩΣΣΕΣ, ΕΝΑ ΚΕΛΥΦΟΣ ════════════════════════════════════════════
// Ο χρήστης διαλέγει στον Λογαριασμό τη γλώσσα των μηνυμάτων του
// (`user_metadata.msg_locale`, lib/i18n/locale.ts → msgLocale). Κάθε πρότυπο
// δέχεται `lang` και, χωρίς αυτό, γράφει ελληνικά ΙΔΙΑ ΩΣ ΤΟ BYTE με πριν
// (messageLang.test.ts). Τα αγγλικά λένε τα ίδια γεγονότα με τους ίδιους
// αριθμούς, σε ελληνική μορφή ποσού και ημερομηνίας («1.234,50€», «02/11/2026»).
export type Lang = 'el' | 'en';

// ═══ ΜΙΑ ΠΑΛΕΤΑ, ΔΥΟ ΘΕΜΑΤΑ ═══════════════════════════════════════════════
// Τα ονόματα είναι τα ίδια με τις κλάσεις που τυπώνει το κέλυφος: ό,τι γράφει
// `color:${INK}` παίρνει `class="ink"` — και η σκοτεινή εκδοχή του ορίζεται ΜΙΑ
// φορά στο <style>. Χωρίς αυτή τη σύμβαση, σκοτεινό θέμα σημαίνει να κυνηγάς
// 118 πρότυπα ένα ένα.
// ΟΙ ΤΙΜΕΣ ΕΡΧΟΝΤΑΙ ΑΠΟ ΤΟ emailPalette.ts, που αντιγράφει τα token της
// εφαρμογής. Εδώ ζούσε ιδιωτική παλέτα του Google (#1a73e8, #1d1d1f, #4a4f55).
const ACCENT = L.accent;
const INK = L.ink;
const TEXT = L.text;
const MUTE = L.mute;
// ΤΟ FAINT ΠΕΡΝΑ AA. Ηταν #8a9099 (3,2:1 σε λευκό) σε κείμενο 11-12px, όπου ο
// στόχος είναι 4,5:1. Είναι πλέον η 3η βαθμίδα της εφαρμογής: 6,3:1.
const FAINT = L.mute;
const RULE = L.rule;
const DEFAULT_APP = APP_URL;

// Το πλάτος του μηνύματος. 560 για τα μηνύματα προϊόντος, που κουβαλούν
// πίνακες (καταστάσεις, υπενθυμίσεις, ημερολόγιο)· 480 για μονής πράξης.
const WIDTH = 560;

// ΤΟ ΣΥΝΘΗΜΑ ΕΦΥΓΕ ΑΠΟ ΤΟ ΥΠΟΣΕΛΙΔΟ. Τυπωνόταν σε καθένα από τα 118 μηνύματα,
// σε μπλε και έντονο, κάτω από κάθε ειδοποίηση λήξης ασφαλιστηρίου. Καμία από
// τις εταιρείες που στέλνουν τα καλύτερα email δεν επαναλαμβάνει σύνθημα σε
// συναλλακτικό μήνυμα: το υποσέλιδο λέει ΠΟΙΟΣ στέλνει και ΠΩΣ σταματάς να
// λαμβάνεις. Το σύνθημα ζει στην αρχική, όπου έχει λόγο.

const esc = (v: unknown): string =>
  String(v ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] || c));

// ═══ ΤΙΜΗ ΜΕΣΑ ΣΕ ΙΔΙΟΤΗΤΑ: ΕΝΑΣ ΔΙΑΦΥΓΕΑΣ, ΜΙΑ ΣΑΡΩΣΗ ════════════════════
// Το `esc` φτάνει για κείμενο, όχι για `href="…"`: ένα εισαγωγικό στην τιμή
// έκλεινε την ιδιότητα και άνοιγε νέα (CodeQL, «incomplete HTML attribute
// sanitization»). Εδώ όλα τα ειδικά σημεία σε ΕΝΑ πέρασμα, με τον ίδιο πίνακα.
const ATTR: Record<string, string> = { '&': '&amp;', '"': '&quot;', "'": '&#39;', '<': '&lt;', '>': '&gt;' };
const escAttr = (v: unknown): string => String(v ?? '').replace(/[&"'<>]/g, c => ATTR[c] || c);

/** Σύνδεσμος απεγγραφής μόνο `https:` ή `mailto:`· οτιδήποτε άλλο δεν γίνεται σύνδεσμος. */
const safeLink = (v: unknown): string => {
  const u = String(v ?? '').trim();
  return /^(https:\/\/|mailto:)/i.test(u) ? escAttr(u) : '';
};

// ═══ ΕΛΛΗΝΙΚΑ ΚΕΦΑΛΑΙΑ ΧΩΡΙΣ ΤΟΝΟ, ΜΕ ΤΗΝ ΙΔΙΑ ΤΕΧΝΙΚΗ ΜΕ ΤΗΝ ΕΦΑΡΜΟΓΗ ══════
// ΤΟ ΣΦΑΛΜΑ, ΜΕΤΡΗΜΕΝΟ. Η προηγούμενη γραφή έκανε ΠΡΩΤΑ `toUpperCase()` και
// μετά έψαχνε τα ΠΕΖΑ «ΐ» και «ΰ» — που δεν υπάρχουν πια εκείνη τη στιγμή. Η
// JavaScript αναλύει το «ΐ» σε «Ϊ» συν χωριστό τόνο όταν το κεφαλαιοποιεί,
// οπότε η αντικατάσταση δεν έπιανε ΠΟΤΕ και ο τόνος επιβίωνε:
//
//     «αΰλος»  →  «ΑΫ́ΛΟΣ»   αντί για   «ΑΫΛΟΣ»
//
// Σε email που φεύγει σε πελάτη. Ο φύλακας uppercase-tonos υπάρχει ακριβώς
// γι' αυτό — αλλά δεν σάρωνε τον φάκελο supabase/, οπότε δεν το είδε ποτέ.
//
// Η ΕΦΑΡΜΟΓΗ ΤΟ ΕΚΑΝΕ ΗΔΗ ΣΩΣΤΑ, ΜΕ ΑΛΛΗ ΤΕΧΝΙΚΗ. Το `grUpper` του
// lib/core/format.ts αποσυνθέτει (NFD), πετά τον συνδυαστικό τόνο U+0301 και
// ξανασυνθέτει: τα διαλυτικά μένουν, ο τόνος φεύγει, καμία λίστα γραμμάτων.
// Οι δύο συναρτήσεις δεν μπορούν να μοιραστούν αρχείο —το Deno δεν φτάνει στο
// lib/— αλλά μπορούν και οφείλουν να μοιράζονται ΤΕΧΝΙΚΗ.
export const grUp = (v: string): string =>
  String(v ?? '').toUpperCase().normalize('NFD').replace(/\u0301/g, '').normalize('NFC');

export const PLAN_LABEL: Record<Plan, string> = {
  free: 'Χωρίς συνδρομή', individual: 'Ιδιώτης', professional: 'Επαγγελματίας',
};

// ═══ ΤΑ ΟΝΟΜΑΤΑ ΤΩΝ ΠΑΚΕΤΩΝ ΧΡΕΩΣΗΣ ═══════════════════════════════════════
// ΤΟ «ΙΔΙΩΤΗΣ» ΔΕΝ ΑΓΟΡΑΖΕΤΑΙ. Είναι τρόπος χρήσης (το PLAN_LABEL παραπάνω)·
// τα πακέτα λέγονται όπως στο lib/billing/plans.ts. Το Deno δεν φτάνει στο
// lib/, οπότε τα ονόματα ζουν εδώ ως αντίγραφο και ο guard-email-audience
// ελέγχει ότι είναι ίδια με την πηγή τους.
export const PACKAGE_NAME = {
  solo: 'Ιδιοκτήτης με Νόα', owner: 'Ιδιοκτήτης+', agency: 'Επαγγελματίας', office: 'Επαγγελματίας+',
} as const;
export type PackageId = keyof typeof PACKAGE_NAME;

/** Το όριο ακινήτων κάθε πακέτου (null = απεριόριστα). Αντίγραφο, με φύλακα. */
export const PACKAGE_MAX_PROPERTIES: Record<PackageId, number | null> = {
  solo: 1, owner: 10, agency: 50, office: null,
};

/**
 * Οι ερωτήσεις του δωρεάν «Ιδιοκτήτη» στη Νόα τον μήνα (απόφαση ιδιοκτήτη
 * 14/12/2026). Αντίγραφο του FREE_QUESTIONS_PER_MONTH (lib/billing/plans.ts):
 * το Deno δεν φτάνει στο lib/· το emailCopy/truth.test.ts τα συγκρίνει.
 */
export const FREE_NOA_QUESTIONS = 5;

/**
 * ΤΟ ΠΑΚΕΤΟ ΑΠΟ ΟΤΙ ΚΙ ΑΝ ΕΣΤΕΙΛΕ Ο ΚΑΛΩΝ. Τα παλιά γεγονότα περνούσαν τύπο
 * προφίλ («individual») εκεί που εννοούσαν πακέτο και το θέμα έγραφε
 * «Καλωσόρισες στο πακέτο Ιδιώτης». Ο τύπος προφίλ αντιστοιχεί στο πρώτο
 * πακέτο της οικογένειάς του· ό,τι άλλο δεν είναι πακέτο επιστρέφει null.
 */
export function packageOf(v: unknown): PackageId | null {
  const k = String(v ?? '');
  if (k in PACKAGE_NAME) return k as PackageId;
  if (k === 'individual') return 'solo';
  if (k === 'professional') return 'agency';
  return null;
}

// ── Δομικά κομμάτια σώματος (τυποποιημένα) ───────────────────────────────────
export const p = (html: string): string =>
  `<p class="tx" style="margin:0 0 14px;font-size:15px;color:${TEXT};mso-line-height-rule:exactly;line-height:25px;">${html}</p>`;
export const h = (html: string): string =>
  `<h1 class="ink h1" style="margin:0 0 12px;font-size:22px;color:${INK};font-weight:600;letter-spacing:-0.2px;mso-line-height-rule:exactly;line-height:29px;">${html}</h1>`;
// ΤΟ ΔΑΠΕΔΟ ΤΩΝ 11px ΙΣΧΥΕΙ ΚΑΙ ΕΔΩ. Η εφαρμογή δεν τυπώνει κείμενο κάτω από 11
// εικονοστοιχεία και το επιβάλλει ο guard-type-floor. Το email είναι κι αυτό
// οθόνη και μάλιστα διαβάζεται σχεδόν πάντα σε κινητό: το 10,5 ήταν το
// μικρότερο κείμενο ολόκληρου του προϊόντος, σε μέγεθος που κανένας κανόνας
// δεν θα επέτρεπε αν ζούσε μέσα στην εφαρμογή.
// ΤΟ ΧΡΩΜΑ ΕΙΝΑΙ ΟΡΙΣΜΑ, ΩΣΤΕ ΝΑ ΜΗΝ ΞΑΝΑΓΡΑΦΕΤΑΙ Η ΕΤΙΚΕΤΑ. Εννέα edge
// functions έγραφαν δικό τους eyebrow με αντιγραμμένα στυλ· ο μόνος λόγος
// που δεν καλούσαν αυτό εδώ ήταν ότι μία από αυτές το θέλει κόκκινο. Το
// αποτέλεσμα: τρία διαφορετικά μεγέθη (10,5 · 11 · 11 με monospace) και ωμό
// ελληνικό λεκτικό κάτω από `text-transform:uppercase`, δηλαδή «ΛΗΞΙΠΡΌΘΕΣΜΟ
// ΕΝΟΊΚΙΟ» με τόνο, κάθε πρωί στις 06:00.
// Ο ΤΟΝΟΣ, ΟΧΙ ΤΟ HEX. Το όρισμα ήταν ωμό χρώμα (#d93025) χωρίς κλάση, άρα στο
// σκούρο θέμα του πελάτη έμενε το κόκκινο του φωτεινού: 3,72:1.
export const eyebrow = (text: string, tone?: EmailTone): string =>
  `<p class="${tone ? EMAIL_TONE[tone].cls : 'ac'}" style="margin:0 0 7px;font-size:11px;color:${tone ? EMAIL_TONE[tone].color : ACCENT};text-transform:uppercase;letter-spacing:0.09em;font-weight:700;mso-line-height-rule:exactly;line-height:16px;">${esc(grUp(text))}</p>`;
// Η ΚΟΥΚΙΔΑ ΚΑΘΕΤΑΙ ΣΤΗ ΜΕΣΗ ΤΗΣ ΠΡΩΤΗΣ ΣΕΙΡΑΣ ΚΑΙ ΤΟ ΝΟΥΜΕΡΟ ΒΓΑΙΝΕΙ ΑΠΟ
// ΤΟ ΔΙΑΣΤΙΧΟ. Με ίδιο γέμισμα σε κουκκίδα και κείμενο, η κουκκίδα έπεφτε
// οκτώ εικονοστοιχεία ψηλότερα από τη γραμμή που σημαδεύει — φαινόταν να
// ανήκει στο κενό πάνω από αυτήν. Το κέντρο της πρώτης σειράς είναι
// 3 (γέμισμα) + 12 (μισό διάστιχο) = 15· μείον το μισό της κουκκίδας, 12.
export const bullets = (items: string[]): string =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 8px;">${items.map(it => `<tr><td style="vertical-align:top;padding:12px 12px 6px 0;width:6px;font-size:0;line-height:0;"><span class="dot" style="display:inline-block;width:6px;height:6px;border-radius:50%;background:${ACCENT};"></span></td><td class="tx" style="font-size:15px;color:${TEXT};mso-line-height-rule:exactly;line-height:24px;padding:3px 0;">${it}</td></tr>`).join('')}</table>`;

// ═══ ΤΟ ΚΟΥΜΠΙ ΣΤΟ OUTLOOK ΗΤΑΝ ΟΡΘΟΓΩΝΙΟ ═════════════════════════════════
// Η μηχανή του Word αγνοεί `border-radius` και `padding` σε <a>: το κουμπί
// έβγαινε γωνιακό και με λάθος ύψος σε κάθε Outlook 2007–2021, δηλαδή στο
// μεγαλύτερο κομμάτι των επαγγελματικών παραληπτών. Το VML `roundrect`
// ζωγραφίζει το ίδιο σχήμα με τα δικά του εργαλεία και το βλέπει ΜΟΝΟ το
// Outlook· όλοι οι υπόλοιποι βλέπουν το <a> από κάτω.
export const button = (label: string, url: string): string =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 6px;"><tr><td>`
  + `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${escAttr(url)}" style="height:46px;v-text-anchor:middle;width:220px;" arcsize="18%" stroke="f" fillcolor="${ACCENT}"><w:anchorlock/><center style="color:${L.onAccent};font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">${esc(label)}</center></v:roundrect><![endif]-->`
  + `<!--[if !mso]><!--><a class="btn" href="${escAttr(url)}" style="display:inline-block;background:${ACCENT};color:${L.onAccent};text-decoration:none;padding:13px 26px;border-radius:8px;font-weight:600;font-size:15px;mso-line-height-rule:exactly;line-height:20px;">${esc(label)}</a><!--<![endif]-->`
  + `</td></tr></table>`;
// Δύο ισότιμες πράξεις δίπλα δίπλα (π.χ. App Store · Google Play). Ξεχωριστή
// από το `button` γιατί το VML δεν στοιχίζει δύο roundrect σε μία σειρά χωρίς
// δικά τους κελιά — και επειδή εδώ καμία από τις δύο δεν είναι η κύρια.
export const buttonPair = (a: { label: string; url: string }, b: { label: string; url: string }): string => {
  const cell = (x: { label: string; url: string }, pad: string) =>
    `<td style="padding:${pad};">`
    + `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${escAttr(x.url)}" style="height:46px;v-text-anchor:middle;width:150px;" arcsize="18%" stroke="f" fillcolor="${INK}"><w:anchorlock/><center style="color:${L.page};font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">${esc(x.label)}</center></v:roundrect><![endif]-->`
    + `<!--[if !mso]><!--><a class="btn2" href="${escAttr(x.url)}" style="display:inline-block;background:${INK};color:${L.page};text-decoration:none;padding:13px 22px;border-radius:8px;font-weight:600;font-size:15px;mso-line-height-rule:exactly;line-height:20px;">${esc(x.label)}</a><!--<![endif]-->`
    + `</td>`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 6px;"><tr>${cell(a, '0 10px 0 0')}${cell(b, '0')}</tr></table>`;
};

// Δευτερεύουσα διαδρομή: κείμενο-σύνδεσμος κάτω από την κύρια πράξη.
export const linkLine = (label: string, url: string): string =>
  `<p style="margin:14px 0 0;"><a class="lnk" href="${escAttr(url)}" style="font-size:14px;color:${ACCENT};text-decoration:none;font-weight:600;">${esc(label)}</a></p>`;

export const note = (html: string): string =>
  `<p class="mu" style="margin:16px 0 0;font-size:13px;color:${MUTE};mso-line-height-rule:exactly;line-height:21px;">${html}</p>`;

// Λεπτή γραμμή. Την έγραφε καθεμία από τις εννέα functions με δικό της χρώμα.
export const divider = (margin = '22px 0'): string =>
  `<div class="rule" style="height:1px;background:${RULE};line-height:1px;font-size:0;margin:${margin};">&nbsp;</div>`;

// Τονισμένο κουτί (υπενθύμιση, προειδοποίηση, σύνοψη). Εννέα αντίγραφα του
// ίδιου σχήματος ζούσαν μέσα στις functions, με τρία διαφορετικά ραδιόσχημα.
export const callout = (html: string, tone: 'accent' | 'alert' = 'accent'): string => {
  const alert = tone === 'alert';
  const fill = alert ? L.negativeFill : L.accentFill;
  const edge = alert ? L.negativeEdge : L.accentEdge;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="${alert ? 'box-alert' : 'box'}" style="border-collapse:separate;background:${fill};border:1px solid ${edge};border-radius:10px;margin:0 0 18px;"><tr><td style="padding:15px 17px;">${html}</td></tr></table>`;
};

// Σειρά πίνακα: τίτλος + δεύτερη γραμμή αριστερά, ποσό δεξιά. Το ίδιο σχήμα
// χρησιμοποιούν υπενθυμίσεις, καταστάσεις, ημερολόγιο και ειδοποιήσεις.
// ΤΟ ΠΟΣΟ ΣΤΟΙΧΙΖΕΤΑΙ ΜΕ ΤΟΝ ΤΙΤΛΟ, ΟΧΙ ΜΕ ΤΟ ΚΕΝΤΡΟ ΤΗΣ ΣΕΙΡΑΣ. Με
// `vertical-align:middle` το ποσό έπεφτε ανάμεσα στις δύο αριστερές γραμμές,
// δηλαδή σε καμία από τις δύο: η στήλη των αριθμών διαβαζόταν μισή σειρά πιο
// χαμηλά από τη στήλη των ονομάτων. Πάνω, με το ΙΔΙΟ διάστιχο, οι δύο βάσεις
// πέφτουν η μία στην άλλη και η σειρά διαβάζεται σαν γραμμή λογαριασμού.
export const dataRow = (title: string, meta: string, right: string): string =>
  `<tr>`
  + `<td class="rule-b" style="padding:11px 0;border-bottom:1px solid ${RULE};vertical-align:top;">`
  + `<span class="ink" style="display:block;font-size:14px;color:${INK};font-weight:600;mso-line-height-rule:exactly;line-height:20px;">${esc(title)}</span>`
  + (meta ? `<span class="fa" style="display:block;font-size:12px;color:${FAINT};mso-line-height-rule:exactly;line-height:18px;">${esc(meta)}</span>` : '')
  + `</td>`
  + `<td class="rule-b" style="padding:11px 0;border-bottom:1px solid ${RULE};text-align:right;vertical-align:top;">`
  + `<span class="ink" style="font-size:14px;color:${INK};font-weight:600;mso-line-height-rule:exactly;line-height:20px;">${right}</span>`
  + `</td></tr>`;
export const dataTable = (rows: string): string =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 6px;">${rows}</table>`;
// Οπτικό «ήρωας»: ένα μεγάλο νούμερο (ποσό, ποσοστό, πληρότητα). Email-safe (table +
// inline styles, χωρίς εικόνες/SVG), δουλεύει παντού, με premium fintech αίσθηση.
export const heroStat = (value: string, label: string): string =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:2px 0 22px;">`
  + `<tr><td style="padding:2px 0 0;">`
  + `<div class="ink" style="font-size:40px;mso-line-height-rule:exactly;line-height:44px;font-weight:700;color:${INK};letter-spacing:-1.2px;">${esc(value)}</div>`
  + `<div class="fa" style="font-size:11px;color:${FAINT};text-transform:uppercase;letter-spacing:.1em;margin-top:7px;font-weight:700;mso-line-height-rule:exactly;line-height:16px;">${esc(grUp(label))}</div>`
  + `</td></tr></table>`;
// Μόνο το μικρό όνομα (πιο ζεστό): «Μαρία Παπαδοπούλου» → «Μαρία».
export const firstNameOf = (name?: string): string => (name || '').trim().split(/\s+/)[0] || '';
export const greeting = (name?: string, lang: Lang = 'el'): string => {
  const f = firstNameOf(name);
  return p(`${lang === 'en' ? 'Hi' : 'Γεια σου'}${f ? ` <b>${esc(f)}</b>` : ''},`);
};

/**
 * Η ΚΕΦΑΛΙΔΑ ΤΟΥ ΜΗΝΥΜΑΤΟΣ, ΜΙΑ ΦΟΡΑ.
 *
 * Ηταν γραμμένη δέκα φορές: εδώ και σε εννέα συναρτήσεις άκρης που φτιάχνουν
 * δικό τους HTML αντί να καλέσουν το κέλυφος. Και τα δέκα αντίγραφα είχαν
 * ξεφύγει μεταξύ τους σε μέγεθος πλακιδίου (34 ή 36), σε χρώμα κειμένου (#111
 * ή #202124) και στον τρόπο που άφηναν το κενό (gap ή margin-left).
 *
 * Στη μετονομασία σε PROPERWISE φάνηκε τι κοστίζει: το παλιό σήμα έμεινε και
 * στα δέκα, δηλαδή κάθε email έφευγε με το προηγούμενο λογότυπο δίπλα στο
 * καινούριο όνομα και χρειάστηκε να βρεθούν ένα ένα.
 */
export const emailHeader = (): string =>
  `<a href="${APP_URL}" style="text-decoration:none;display:inline-block;line-height:1;">`
  + `<img src="${APP_URL}/brand/properwise-logotypo-lefko.png" alt="PROPERWISE" width="164" height="26" style="display:block;border:0;outline:none;text-decoration:none;width:164px;height:26px;color:${D.ink};font-size:16px;font-weight:700;letter-spacing:.5px;">`
  + `</a>`;

/**
 * Η ΖΩΝΗ ΤΟΥ ΛΟΓΟΤΥΠΟΥ: ΣΤΕΡΕΟ ΝΑΥΤΙΚΟ ΜΠΛΕ, ΛΕΥΚΟ ΛΟΓΟΤΥΠΟ, ΣΕ ΚΑΘΕ ΘΕΜΑ.
 *
 * Η εφαρμογή Gmail (Android, iOS) δεν διαβάζει ούτε prefers-color-scheme ούτε
 * [data-ogsc]: αντιστρέφει μόνη της το φόντο και αφήνει τις εικόνες ως έχουν.
 * Το σκούρο σήμα στεκόταν έτσι πάνω σε σκούρο φόντο και χανόταν. Τώρα το σήμα
 * δεν εξαρτάται από το θέμα: το λευκό λογότυπο κάθεται σε δική του ζώνη με
 * bgcolor ΚΑΙ inline background (το Outlook διαβάζει το πρώτο, οι υπόλοιποι το
 * δεύτερο) και χωρίς κλάση, ώστε κανένας κανόνας του σκοτεινού θέματος να μην
 * την αγγίζει. Το Gmail δεν φωτίζει σκούρα φόντα, άρα μένει λευκό σε γραφίτη.
 * Το χρώμα είναι ο γραφίτης EMAIL_BAND (επιλογή του ιδιοκτήτη).
 */
const logoBand = (w: number): string =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${EMAIL_BAND}" style="background:${EMAIL_BAND};">`
  + `<tr><td bgcolor="${EMAIL_BAND}" class="pad" style="background:${EMAIL_BAND};padding:0 24px;">`
  + `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${w}px;margin:0 auto;">`
  + `<tr><td align="left" style="padding:22px 0;">${emailHeader()}</td></tr>`
  + `</table></td></tr></table>`;

// ── ΤΟ ΣΗΜΑ ΣΤΟ EMAIL: ΤΟ ΛΟΓΟΤΥΠΟ ΩΣ ΕΙΚΟΝΑ ─────────────────────────────────
// Επί μήνες εδώ ζούσε ΜΟΝΟ η λέξη «PROPERWISE» — όχι από τεμπελιά. Το
// ενσωματωμένο SVG το αφαιρεί το Gmail· μια εικόνα πάλι θέλει διεύθυνση που
// απαντά, τομέας όμως δεν είχε αγοραστεί ακόμη. Τώρα υπάρχει (properwise.gr),
// οπότε το λογότυπο επιστρέφει ΩΣ ΕΙΚΟΝΑ, φιλοξενούμενη στο ίδιο site
// (public/brand), όπως ήδη κάνει το email επιβεβαίωσης παραλαβής.
//
// ΜΙΑ ΕΚΔΟΣΗ, ΣΕ ΚΑΘΕ ΘΕΜΑ: το λευκό λογότυπο πάνω σε ναυτική ζώνη (logoBand).
// Το alt=«PROPERWISE» μένει ως εφεδρεία όταν ο παραλήπτης μπλοκάρει τις εικόνες.
// ── Το ΜΟΝΑΔΙΚΟ branded κέλυφος ──────────────────────────────────────────────
export function emailShell(opts: {
  bodyHtml: string; preheader?: string; unsubUrl?: string; footerNote?: string; hero?: string; width?: number; lang?: Lang;
}): string {
  const en = opts.lang === 'en';
  const w = opts.width || WIDTH;
  // ΤΟ ΠΡΟΘΕΜΑ ΕΙΝΑΙ Η ΔΕΥΤΕΡΗ ΓΡΑΜΜΗ ΣΤΗ ΛΙΣΤΑ ΚΑΙ ΗΤΑΝ ΑΓΕΜΙΣΤΗ. Χωρίς
  // γέμισμα, ο πελάτης αλληλογραφίας τραβά ό,τι βρει μετά — δηλαδή τη λέξη
  // PROPERWISE και το κείμενο του υποσέλιδου — και τα κολλά στην προεπισκόπηση.
  const pre = opts.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${esc(opts.preheader)}${'&#847;&zwnj;&nbsp;'.repeat(10)}</div>`
    : '';
  // Ο ΑΠΟΣΤΟΛΕΑΣ ΛΕΓΕΤΑΙ ΜΕ ΤΟ ΟΝΟΜΑ ΤΟΥ ΣΤΟ ΕΜΠΟΡΙΚΟ ΜΗΝΥΜΑ (π.δ. 131/2003).
  // Η ταυτότητα έρχεται από το περιβάλλον (SENDER_IDENTITY), γιατί το Deno δεν
  // φτάνει στο lib/legal/identity.ts. Κενή, δεν τυπώνεται τίποτα επινοημένο·
  // το send-lifecycle-email κρατά τότε πίσω τα προωθητικά.
  const who = senderIdentity();
  const unsub = safeLink(opts.unsubUrl);
  const foot = unsub
    ? `${en ? 'You’re receiving this email as a PROPERWISE user.' : 'Λαμβάνεις αυτό το email ως χρήστης του PROPERWISE.'}${who ? ` ${esc(who)}.` : ''} <a class="lnk" href="${unsub}" style="color:${MUTE};text-decoration:underline;">${en ? 'Unsubscribe' : 'Απεγγραφή'}</a>`
    : (opts.footerNote || 'properwise.gr');
  return `<!DOCTYPE html>
<html lang="${en ? 'en' : 'el'}" dir="ltr" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<!--[if gte mso 9]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->
<!--[if mso]><style type="text/css">body,table,td,a,p,div,span{font-family:Arial,Helvetica,sans-serif !important;}</style><![endif]-->
<style type="text/css">
:root{color-scheme:light dark;supported-color-schemes:light dark;}
body{margin:0;padding:0;width:100% !important;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;}
table{border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;}
a{text-decoration:none;}
img{border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;}
@media (prefers-color-scheme:dark){
 .bg{background:${D.page} !important;}
 .ink{color:${D.ink} !important;}
 .tx{color:${D.text} !important;}
 .mu{color:${D.mute} !important;}
 .fa{color:${D.mute} !important;}
 .ac,.lnk{color:${D.accent} !important;}
 .dot{background:${D.accent} !important;}
 .rule{background:${D.rule} !important;}
 .rule-b{border-bottom-color:${D.rule} !important;}
 .rule-t{border-top-color:${D.rule} !important;}
 .btn{background:${D.accent} !important;color:${D.onAccent} !important;}
 .btn2{background:${D.ink} !important;color:${D.page} !important;}
 .neg{color:${D.negative} !important;}
 .pos{color:${D.positive} !important;}
 .warn{color:${D.warning} !important;}
 .box{background:${D.accentFill} !important;border-color:${D.accentEdge} !important;}
 .box-alert{background:${D.negativeFill} !important;border-color:${D.negativeEdge} !important;}
}
[data-ogsc] .ink{color:${D.ink} !important;}
[data-ogsc] .tx{color:${D.text} !important;}
[data-ogsc] .mu{color:${D.mute} !important;}
[data-ogsc] .fa{color:${D.mute} !important;}
[data-ogsc] .ac,[data-ogsc] .lnk{color:${D.accent} !important;}
[data-ogsc] .neg{color:${D.negative} !important;}
[data-ogsc] .pos{color:${D.positive} !important;}
[data-ogsc] .warn{color:${D.warning} !important;}
[data-ogsb] .bg{background:${D.page} !important;}
[data-ogsb] .rule{background:${D.rule} !important;}
[data-ogsb] .btn{background:${D.accent} !important;}
[data-ogsc] .btn{color:${D.onAccent} !important;}
[data-ogsb] .btn2{background:${D.ink} !important;}
[data-ogsc] .btn2{color:${D.page} !important;}
@media only screen and (max-width:480px){
 .pad{padding-left:20px !important;padding-right:20px !important;}
 .h1{font-size:20px !important;line-height:27px !important;}
}
</style>
</head>
<body class="bg" style="margin:0;padding:0;background:${L.page};">${pre}
${logoBand(w)}
<table role="presentation" class="bg" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${L.page};">
<tr><td align="center" class="pad" style="padding:36px 24px 52px;">
<!--[if mso]><table role="presentation" width="${w}" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${w}px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<tr><td style="padding:0;">${opts.hero || ''}${opts.bodyHtml}</td></tr>
<tr><td style="padding:28px 0 0;">${divider('0 0 14px')}<p class="fa" style="margin:0;font-size:12px;color:${FAINT};mso-line-height-rule:exactly;line-height:19px;">${foot}</p></td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`;
}

/**
 * ΟΙ ΚΕΦΑΛΙΔΕΣ ΑΠΕΓΓΡΑΦΗΣ ΕΝΟΣ ΠΑΤΗΜΑΤΟΣ (RFC 2369 / RFC 8058).
 *
 * Χωρίς αυτές, το Gmail και το Yahoo κατατάσσουν τα μαζικά εμπορικά μηνύματα
 * χαμηλότερα και δεν δείχνουν δικό τους κουμπί «Απεγγραφή». Ο σύνδεσμος του
 * υποσέλιδου δεν αρκεί: είναι μέσα στο σώμα και δεν τον διαβάζει ο πάροχος.
 * Το POST φτάνει στο app/unsubscribe/[token]/one-click/route.ts.
 */
//
// Η ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ ΣΤΑΜΑΤΑ ΜΟΝΗ ΤΗΣ. Ο σύνδεσμός της τελειώνει σε
// `?only=weekly` και το ίδιο εύρος περνά στο one-click: το κουμπί του Gmail
// πάνω στη σύνοψη σβήνει τη σύνοψη, όχι τα ενημερωτικά. Αλλο ερώτημα δεν δίνει
// κεφαλίδα.
export const listUnsubscribeHeaders = (unsubUrl?: string): Record<string, string> | undefined => {
  const m = unsubUrl ? /^(.*\/unsubscribe\/[^/?#]+)(\?only=weekly)?$/.exec(unsubUrl) : null;
  return m
    ? { 'List-Unsubscribe': `<${m[1]}/one-click${m[2] ?? ''}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
    : undefined;
};

/** «Ονοματεπώνυμο · διεύθυνση» του αποστολέα, ή κενό όσο δεν έχει οριστεί. */
export function senderIdentity(): string {
  try { return (globalThis as { Deno?: { env: { get(k: string): string | undefined } } }).Deno?.env.get('SENDER_IDENTITY')?.trim() || ''; }
  catch { return ''; }
}

export interface Ctx { name?: string; appUrl?: string; unsubUrl?: string }

// Πλούσιο πλαίσιο εξατομίκευσης: ό,τι μοναδικό δεδομένο του χρήστη μπορεί να
// μπει ζωντανά στο κείμενο (το γεμίζει η send-lifecycle-email ανά χρήστη).
export interface Personal extends Ctx {
  plan?: Plan;
  properties?: number;       // πλήθος ακινήτων
  propertyName?: string;     // όνομα ακινήτου
  period?: string;           // ετικέτα περιόδου, π.χ. «Ιούλιος 2026»
  collected?: number;        // εισπράξεις περιόδου, σε EUR
  expected?: number;         // αναμενόμενα περιόδου, σε EUR
  outstanding?: number;      // ανείσπρακτα, σε EUR
  net?: number;              // καθαρό αποτέλεσμα, σε EUR
  amount?: number;           // ποσό μεμονωμένης δόσης, σε EUR
  tenantName?: string;       // όνομα ενοικιαστή
  daysOverdue?: number;      // μέρες καθυστέρησης
  deadlineDate?: string;     // ημερομηνία προθεσμίας, π.χ. «31/08»
  installmentNo?: number;    // αριθμός τρέχουσας δόσης (π.χ. ΕΝΦΙΑ 4/12)
  installmentsTotal?: number;// συνολικός αριθμός δόσεων
  portfolioValue?: number;   // αξία χαρτοφυλακίου, σε EUR
  occupancy?: number;        // πληρότητα, %
  days?: number;             // μέρες από την εγγραφή
  assistantName?: string;    // όνομα βοηθού, αν έχει οριστεί
  // Upsell / εποχικά / lifecycle
  discountPct?: number;      // ποσοστό έκπτωσης· γράφεται ΜΟΝΟ μαζί με `discountCode`
  discountCode?: string;     // ο κωδικός που εφαρμόζει την έκπτωση στο ταμείο
  trialDaysLeft?: number;    // μέρες που απομένουν στη δοκιμή
  /**
   * Αν αγοράζεται συνδρομή τώρα. Το γράφει ΜΟΝΟ ο αποστολέας, από το
   * BILLING_LIVE της συνάρτησης άκρης· ό,τι στείλει ο καλών το σκεπάζει.
   */
  billingLive?: boolean;
  daysLeft?: number;         // μέρες που απομένουν σε προθεσμία (π.χ. πριν τη διαγραφή λογαριασμού)
  invoiceAmount?: number;    // ποσό παραστατικού, σε EUR
  invoiceNumber?: string;    // αριθμός παραστατικού
  referralCode?: string;     // κωδικός σύστασης
  rewardLabel?: string;      // ετικέτα ανταμοιβής
  friendName?: string;       // όνομα προσκεκλημένου
  device?: string;           // συσκευή σύνδεσης
  location?: string;         // τοποθεσία σύνδεσης
  headline?: string;         // τίτλος (π.χ. νομοθεσία)
  summaryText?: string;      // περίληψη (π.χ. νομοθεσία, changelog, roadmap)
  // Λειτουργικά ακινήτου (operations)
  leaseEndDate?: string;     // λήξη μίσθωσης
  insurerName?: string;      // ασφαλιστική εταιρεία
  policyEndDate?: string;    // λήξη ασφαλιστηρίου
  certificateName?: string;  // όνομα πιστοποιητικού (π.χ. ΠΕΑ)
  certificateEndDate?: string; // λήξη πιστοποιητικού
  appointmentTitle?: string; // τίτλος ραντεβού/εκδήλωσης
  appointmentDate?: string;  // ημερομηνία ραντεβού
  appointmentTime?: string;  // ώρα ραντεβού
  maintenanceTitle?: string; // περιγραφή εργασίας συντήρησης
  maintenanceDate?: string;  // ημερομηνία συντήρησης
  contractorName?: string;   // όνομα συνεργάτη/συνεργείου
  billType?: string;         // είδος λογαριασμού (π.χ. ΔΕΗ, νερό)
  billDueDate?: string;      // προθεσμία λογαριασμού
  // Βραχυχρόνια μίσθωση (short-term operations)
  guestName?: string;        // όνομα επισκέπτη
  checkinDate?: string;      // ημερομηνία άφιξης
  checkoutDate?: string;     // ημερομηνία αναχώρησης
  cleaningDate?: string;     // ημερομηνία καθαρισμού
  gapNights?: number;        // κενές νύχτες
  gapFrom?: string;          // αρχή κενού διαστήματος
  gapTo?: string;            // τέλος κενού διαστήματος
  reviewsCount?: number;     // πλήθος αξιολογήσεων
  rating?: number;           // μέση βαθμολογία
  // Προϊόν / εξέλιξη / αξία (product, evolution, value)
  featureName?: string;      // όνομα νέας δυνατότητας
  featureBenefit?: string;   // όφελος νέας δυνατότητας
  assistantSkill?: string;   // νέα ικανότητα του βοηθού
  anniversaryYears?: number; // χρόνια συνεργασίας
  // Πύλη λογιστή: ο πελάτης απάντησε σε αίτημα του λογιστή του
  clientName?: string;       // όνομα του ιδιοκτήτη, όπως τον ξέρει ο λογιστής
  requestItem?: string;      // τι ακριβώς είχε ζητηθεί
  // Πύλη λογιστή: ο λογιστής προσκαλεί πελάτη να του δώσει πρόσβαση
  accountantName?: string;   // το όνομα του λογιστή, όπως το έγραψε ο ίδιος
  accountantEmail?: string;  // η διεύθυνσή του, για να τον αναγνωρίσει ο πελάτης
  token?: string;            // διακριτικό μίας χρήσης (κλήρωση αξιολόγησης: /doro/<token>)
  expiresOn?: string;        // λήξη του συνδέσμου, dd/mm/yyyy ώρα Αθήνας
  acceptDays?: number;       // ημέρες ισχύος του συνδέσμου (από τη βάση, PRIZE_ACCEPT_DAYS)
  // Συνδρομή / σχέσεις / benchmarking
  cardLast4?: string;        // τελευταία ψηφία κάρτας
  marketRent?: number;       // μέσο ενοίκιο αγοράς, σε EUR
  sharePct?: number;         // ποσοστό συνιδιοκτησίας
  // Διόρθωση λάθους δικού μας (correction_notice, public.correction_notice_enqueue)
  area?: string;             // περιοχή κανόνα (lib/legal/corrections.ts, CORRECTION_AREAS)
  summaryEl?: string;        // μία πρόταση για το τι διορθώθηκε, ελληνικά
  summaryEn?: string;        // η ίδια πρόταση, αγγλικά
  source?: string;           // η πηγή (νόμος, ΦΕΚ, απόφαση ΑΑΔΕ)
  sourceEn?: string;         // η ίδια πηγή στα αγγλικά, προαιρετική
  sourceUrl?: string;        // σύνδεσμος της πηγής, μόνο https
  correctionDate?: string;   // ημερομηνία διόρθωσης, «22/12/2026»
  // Ενοποιημένα (digests): όταν πολλά μηνύματα της ίδιας μέρας συγχωνεύονται σε ένα,
  // ο scheduler περνά εδώ τη λίστα των θεμάτων (τίτλος + σύντομη λεπτομέρεια).
  // Η εβδομαδιαία σύνοψη (`digest_weekly`) βάζει και τη διαδρομή της οθόνης
  // κάθε γραμμής (`/dashboard?tab=…`)· το πρότυπο τη δέχεται μόνο μέσα στην εφαρμογή.
  digestItems?: Array<{ title: string; detail?: string; copyId?: string; href?: string }>;
  // Φύλο παραλήπτη/ενοικιαστή (από το όνομα, βλ. gender.ts) ώστε το κείμενο να
  // απευθύνεται σωστά· 'unknown' → ουδέτερη, πάντα ασφαλής διατύπωση.
  gender?: 'male' | 'female' | 'unknown';
  tenantGender?: 'male' | 'female' | 'unknown';
}

// Επιλογή σωστού τύπου ανά φύλο· άγνωστο → ουδέτερο (ασφαλές).
export const gv = (g: 'male' | 'female' | 'unknown' | undefined, forms: { m: string; f: string; n: string }): string =>
  g === 'male' ? forms.m : g === 'female' ? forms.f : forms.n;
type Out = { subject: string; html: string };
const app = (c: Ctx) => c.appUrl || DEFAULT_APP;

// ── LIFECYCLE ────────────────────────────────────────────────────────────────

/** Τι προσθέτει κάθε πακέτο, σε τρεις γραμμές. Το όριο ακινήτων από το αντίγραφο. */
function packagePerks(pkg: PackageId): string[] {
  const max = PACKAGE_MAX_PROPERTIES[pkg];
  const limit = max == null ? 'Απεριόριστα ακίνητα' : max === 1 ? '1 ακίνητο, με όλα τα βασικά' : `Έως ${max} ακίνητα`;
  switch (pkg) {
    // Από 25.09.2026 ο «Ιδιοκτήτης» είναι δωρεάν (από 14.12.2026 με λίγες ερωτήσεις στη Νόα)· αυτό που προσθέτει
    // το πακέτο είναι ο βοηθός και περισσότερες σαρώσεις (από 10.12.2026 κάθε
    // πακέτο έχει μηνιαίο ταβάνι, lib/billing/aiLimits.ts SCAN_LIMITS).
    case 'solo': return [`${limit}.`, 'Νόα στα ελληνικά, για κάθε ερώτηση για το ακίνητό σου.', 'Περισσότερες σαρώσεις εγγράφων τον μήνα.'];
    // Οι καταστάσεις, οι βεβαιώσεις και τα PDF με QR υπάρχουν και χωρίς συνδρομή
    // (FEATURE_MIN_PLAN.rent_collection = 'free'). Εδώ μπαίνει μόνο ό,τι ανοίγει
    // το πακέτο: όριο ακινήτων, σύγκριση (FEATURE_MIN_PLAN.comparison) και η Νόα.
    case 'owner': return [`${limit}.`, 'Σύγκριση ακινήτων: ποιο αποδίδει και ποιο κοστίζει.', 'Νόα στα ελληνικά και περισσότερες σαρώσεις εγγράφων τον μήνα.'];
    case 'agency': return [`${limit}, με συγκεντρωτική εικόνα χαρτοφυλακίου.`, 'Αναφορές με την επωνυμία σου και μαζικό email πελατών.', 'Πελατολόγιο και ομάδα με ρόλους.'];
    case 'office': return [`${limit}.`, 'Αναφορές με την επωνυμία σου και μαζικό email πελατών.', 'Ομάδα χωρίς όριο χρηστών.'];
  }
}

/** Καλωσόρισμα μετά την εγγραφή · segmented ανά τύπο προφίλ. */
export function welcomeEmail(c: Ctx & { plan?: Plan }): Out {
  const plan = c.plan || 'free';
  const next: Record<Plan, string[]> = {
    free: ['Πρόσθεσε το πρώτο σου ακίνητο.', 'Δες έσοδα, δαπάνες και φόρο με τα δικά σου στοιχεία.', 'Ρώτα τη Νόα για τα ακίνητά σου.'],
    individual: ['Κατέγραψε ακίνητα, ενοικιαστές και εισπράξεις.', 'Βγάλε καταστάσεις και βεβαιώσεις ενοικίου σε PDF.', 'Άφησε τις υπενθυμίσεις να τρέχουν μόνες τους.'],
    professional: ['Δες το χαρτοφυλάκιο συγκεντρωτικά.', 'Στείλε αναφορές με την επωνυμία σου.', 'Κράτα λογιστικά, φόρους και προθεσμίες για κάθε ακίνητο.'],
  };
  const body = eyebrow('Καλώς όρισες') + h('Ξεκίνα με το PROPERWISE')
    + greeting(c.name)
    + p('Χαιρόμαστε που είσαι εδώ. Τα πρώτα βήματα:')
    + bullets(next[plan])
    + button('Άνοιξε τον πίνακα', `${app(c)}/dashboard`)
    + note('Για ό,τι χρειαστείς, απάντησε σε αυτό το email.');
  return { subject: 'Καλώς όρισες στο PROPERWISE', html: emailShell({ bodyHtml: body, preheader: 'Τα πρώτα βήματα για να ξεκινήσεις.' }) };
}

/** Αναβάθμιση συνδρομής · ευχαριστία + τι προσθέτει το πακέτο. Χωρίς πακέτο, τίποτα. */
export function planUpgradedEmail(c: Ctx & { plan: Plan | PackageId }): Out | null {
  const pkg = packageOf(c.plan);
  if (!pkg) return null;
  const name = `«${PACKAGE_NAME[pkg]}»`;
  const body = eyebrow('Αναβάθμιση') + h(`Το πακέτο σου είναι πλέον ${name}`)
    + greeting(c.name)
    + p('Ευχαριστούμε για την εμπιστοσύνη. Τι προσθέτει:')
    + bullets(packagePerks(pkg))
    + button('Άνοιξε τον πίνακα', `${app(c)}/dashboard`)
    + note('Την απόδειξη τη βρίσκεις στον Λογαριασμό, ενότητα Συνδρομή.');
  return { subject: `Καλώς όρισες στο πακέτο ${name}`, html: emailShell({ bodyHtml: body, preheader: 'Ευχαριστούμε. Να τι προσθέτει το πακέτο σου.' }) };
}

/** Υποβάθμιση/λήξη συνδρομής · ευγενικό, χωρίς πίεση, με πόρτα επιστροφής. */
export function planDowngradedEmail(c: Ctx & { plan: Plan | PackageId }): Out {
  const pkg = packageOf(c.plan);
  // ΧΩΡΙΣ ΣΥΝΔΡΟΜΗ ΔΕΝ ΣΗΜΑΙΝΕΙ «ΣΤΑΜΑΤΗΣΕ». Από 25.09.2026 ο λογαριασμός
  // συνεχίζει στο δωρεάν πακέτο «Ιδιοκτήτης» (ένα ακίνητο, τα φορολογικά,
  // σαρώσεις με μηνιαίο όριο) και δεν διαγράφεται. Από 14.12.2026 με τη Νόα,
  // FREE_NOA_QUESTIONS ερωτήσεις τον μήνα· ως τότε χωρίς αυτήν.
  const title = pkg ? `Το πακέτο σου είναι τώρα «${PACKAGE_NAME[pkg]}»` : 'Συνεχίζεις στο πακέτο «Ιδιοκτήτης», χωρίς συνδρομή';
  const body = eyebrow('Αλλαγή πακέτου') + h(title)
    + greeting(c.name)
    + p('Καταγράψαμε την αλλαγή. Τα δεδομένα σου μένουν στον λογαριασμό σου.')
    + (pkg ? '' : p(`Κρατάς ένα ακίνητο με όλα τα φορολογικά του: Ε2 για τον λογιστή, ΕΝΦΙΑ, ενοικιαστή και εισπράξεις. Χωρίς συνδρομή η Νόα απαντά σε ${FREE_NOA_QUESTIONS} ερωτήσεις τον μήνα.`))
    + p('Αν θέλεις να αλλάξεις ξανά πακέτο, η ενότητα Συνδρομή είναι στον Λογαριασμό.')
    + button('Άνοιξε τον Λογαριασμό', `${app(c)}/dashboard?tab=settings`)
    + note('Αν κάτι δεν πήγε όπως περίμενες, απάντησε σε αυτό το email και πες μας τι θα σε βοηθούσε.');
  return { subject: 'Ενημέρωση για τη συνδρομή σου', html: emailShell({ bodyHtml: body, preheader: 'Τα δεδομένα σου μένουν στον λογαριασμό σου.' }) };
}

/** Προστέθηκε νέο ακίνητο · επιβεβαίωση + επόμενες κινήσεις. */
export function newPropertyEmail(c: Ctx & { propertyName: string }): Out {
  const body = eyebrow('Νέο ακίνητο') + h('Το ακίνητο προστέθηκε')
    + greeting(c.name)
    + p(`Το <b>${esc(c.propertyName)}</b> είναι πλέον στο χαρτοφυλάκιό σου. Για να δουλέψει «μόνο του», ολοκλήρωσε:`)
    + bullets(['Στοιχεία μίσθωσης και ενοικιαστή.', 'Έσοδα και δαπάνες για αυτόματη λογιστική.', 'Υπενθυμίσεις για πληρωμές και λήξεις.'])
    + button('Άνοιξε το ακίνητο', `${app(c)}/dashboard?tab=overview`);
  return { subject: `Προστέθηκε: ${c.propertyName}`, html: emailShell({ bodyHtml: body, preheader: 'Ολοκλήρωσε τις ρυθμίσεις του ακινήτου.' }) };
}

/** Feedback μετά ~1 εβδομάδα χρήσης · ζεστό, σύντομο, χωρίς πίεση. */
export function feedbackRequestEmail(c: Ctx): Out {
  // ΧΩΡΙΣ ΚΟΥΜΠΙ. Ηταν «Πες μας τη γνώμη σου» προς τον γενικό πίνακα, ενώ η
  // σημείωση από κάτω έλεγε «απάντησε σε αυτό το email». Ο δρόμος είναι ένας.
  const body = eyebrow('Η γνώμη σου') + h('Πώς πάει μέχρι τώρα;')
    + greeting(c.name)
    + p('Πέρασε περίπου μία εβδομάδα με το PROPERWISE. Τι σου άρεσε, τι σε δυσκόλεψε, τι λείπει;')
    + p('Απάντησε σε αυτό το email. Διαβάζουμε κάθε απάντηση.');
  return { subject: 'Πώς σου φαίνεται το PROPERWISE;', html: emailShell({ bodyHtml: body, preheader: 'Τρεις ερωτήσεις, μία απάντηση σε αυτό το email.' }) };
}

/** Ανακοίνωση mobile app. */
export function mobileLaunchEmail(c: Ctx): Out {
  const body = eyebrow('Έρχεται') + h('Το PROPERWISE στο κινητό σου')
    + greeting(c.name)
    + p('Ετοιμάζουμε την εφαρμογή για κινητά. Τα ακίνητά σου, οι εισπράξεις και οι ειδοποιήσεις, όπου κι αν είσαι.')
    + bullets(['Ειδοποιήσεις σε πραγματικό χρόνο.', 'Γρήγορη καταχώρηση εσόδων και δαπανών.', 'Σάρωση εγγράφων με ένα πάτημα.'])
    + note('Θα σε ειδοποιήσουμε με email μόλις κυκλοφορήσει.');
  return { subject: 'Το PROPERWISE έρχεται στο κινητό', html: emailShell({ bodyHtml: body, preheader: 'Θα σε ειδοποιήσουμε μόλις κυκλοφορήσει.' }) };
}

/** Πρόσκληση στο πρόγραμμα προσκλήσεων. */
export function referralInviteEmail(c: Ctx): Out {
  const body = eyebrow('Προσκλήσεις') + h('Κέρδισε προτείνοντας το PROPERWISE')
    + greeting(c.name)
    + p('Ξέρεις κάποιον με ακίνητα; Πρότεινέ του το PROPERWISE και <b>κερδίζεις με κάθε ενεργή σύσταση</b>.')
    + bullets(['Μοναδικός σύνδεσμος πρόσκλησης, δικός σου.', 'Ανταμοιβή για κάθε ενεργό φίλο που φέρνεις.', 'Παρακολούθηση προσκλήσεων και ανταμοιβών σε πραγματικό χρόνο.'])
    + button('Δες το πρόγραμμα', `${app(c)}/dashboard?tab=settings`);
  return { subject: 'Πρότεινε το PROPERWISE και κέρδισε', html: emailShell({ bodyHtml: body, preheader: 'Με κάθε ενεργή σύσταση κερδίζεις.' }) };
}

/** Upsell δωρεάν → paid, με προαιρετική έκπτωση/εποχή. */
export function upsellEmail(c: Ctx & { toPlan?: Plan | PackageId; discountPct?: number; discountCode?: string; seasonLabel?: string }): Out {
  const pkg = packageOf(c.toPlan) || 'solo';
  const name = `«${PACKAGE_NAME[pkg]}»`;
  // ΕΚΠΤΩΣΗ ΧΩΡΙΣ ΚΩΔΙΚΟ ΔΕΝ ΥΠΑΡΧΕΙ. Το ταμείο εφαρμόζει έκπτωση μόνο με
  // κωδικό· ένα ποσοστό χωρίς αυτόν ήταν υπόσχεση που κανένα κουμπί δεν τηρούσε.
  const code = (c.discountCode || '').trim();
  const disc = code && c.discountPct && c.discountPct > 0 ? c.discountPct : 0;
  const seasonLine = c.seasonLabel ? ` <b>${esc(c.seasonLabel)}</b>` : '';
  const body = eyebrow(disc ? `Προσφορά${seasonLine ? ' ·' : ''}${seasonLine}` : 'Αναβάθμιση')
    + h(disc ? `${disc}% έκπτωση στο πακέτο ${name}` : `Τι προσθέτει το πακέτο ${name}`)
    + greeting(c.name)
    + p(`Αν το PROPERWISE σού είναι χρήσιμο στη δοκιμή, να τι προσθέτει το <b>${name}</b>:`)
    + bullets(packagePerks(pkg))
    + (disc ? p(`Γράψε τον κωδικό <b>${esc(code)}</b> στο ταμείο και η έκπτωση εφαρμόζεται στη χρέωση.`) : '')
    + button('Δες τη Συνδρομή', `${app(c)}/dashboard?tab=settings`)
    + note('Η Συνδρομή είναι στον Λογαριασμό. Αν δεν σε αφορά τώρα, δεν χρειάζεται να κάνεις τίποτα.');
  const subj = disc ? `${disc}% έκπτωση${c.seasonLabel ? ` · ${c.seasonLabel}` : ''} στο PROPERWISE` : `Τι προσθέτει το πακέτο ${name}`;
  return { subject: subj, html: emailShell({ bodyHtml: body, preheader: disc ? `Έκπτωση ${disc}% στο ${name} με κωδικό.` : `Τι προσθέτει το ${name}.` }) };
}

/** Ενημέρωση αλλαγής νομοθεσίας ακινήτων · brand awareness + χρησιμότητα. */
export function legislationUpdateEmail(c: Ctx & { headline: string; summaryHtml: string }): Out {
  const body = eyebrow('Νομοθεσία ακινήτων') + h(esc(c.headline))
    + greeting(c.name)
    + p(c.summaryHtml)
    + p('Δες αν αφορά το ακίνητό σου.')
    + button('Άνοιξε τον πίνακα', `${app(c)}/dashboard`)
    + note('Ενημερωτικό, με επίσημες πηγές. Για την τελική εφαρμογή, επιβεβαίωσε με τον λογιστή σου ή στο myAADE/gov.gr.');
  return { subject: `PROPERWISE · ${c.headline}`, html: emailShell({ bodyHtml: body, preheader: 'Τι αλλάζει και τι πρέπει να κάνεις.' }) };
}

// ── ΕΠΟΧΙΚΕΣ ΚΑΜΠΑΝΙΕΣ ────────────────────────────────────────────────────────
export type Season = 'black_friday' | 'cyber_monday' | 'christmas' | 'new_year';
export const SEASONS: Record<Season, { label: string; hook: string }> = {
  black_friday: { label: 'Black Friday', hook: 'Προσφορά περιορισμένης διάρκειας.' },
  cyber_monday: { label: 'Cyber Monday', hook: 'Προσφορά περιορισμένης διάρκειας.' },
  christmas:    { label: 'Χριστούγεννα', hook: 'Κλείσε τη χρονιά με τα ακίνητά σου σε τάξη.' },
  new_year:     { label: 'Πρωτοχρονιά',  hook: 'Νέα χρονιά, καθαρά βιβλία.' },
};

/** Εποχική καμπάνια (τυποποιημένη) · χτίζει πάνω στο upsell με εποχικό πλαίσιο. */
export function seasonalCampaignEmail(c: Ctx & { season: Season; toPlan?: Plan | PackageId; discountPct?: number; discountCode?: string }): Out {
  const s = SEASONS[c.season];
  return upsellEmail({ ...c, seasonLabel: s.label, toPlan: c.toPlan });
}

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΜΗΝΥΜΑ ΤΟΥ ΙΔΙΟΚΤΗΤΗ ΠΡΟΣ ΤΟΥΣ ΠΕΛΑΤΕΣ ΤΟΥ ΤΟ ΓΡΑΦΕΙ Ο ΔΙΑΚΟΜΙΣΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΑΝΟΙΓΜΑ (06.10.2026). Η send-client-email δεχόταν `bodyHtml` από τον
// περιηγητή και το έστελνε αυτούσιο από τη διεύθυνση του PROPERWISE. Η οθόνη
// (ClientCompose) έφτιαχνε καθαρό HTML από απλό κείμενο, αλλά η συνάρτηση δεν
// το ήξερε: ένας λογαριασμός «Επαγγελματία» με ένα `fetch` έστελνε σε 3.000
// διευθύνσεις την ημέρα ό,τι HTML ήθελε — φόρμα «επιβεβαίωσε την κάρτα σου»
// με το δικό μας όνομα αποστολέα. Ο έλεγχος «μόνο πελάτες του CRM» δεν
// βοηθά: τους πελάτες τους γράφει ο ίδιος.
//
// ΤΩΡΑ ΦΤΑΝΕΙ ΜΟΝΟ ΚΕΙΜΕΝΟ. Ο διακομιστής το διαφεύγει ολόκληρο και φτιάχνει
// μόνος του παραγράφους, αλλαγές γραμμής και συνδέσμους `https://`. Τίποτα
// άλλο δεν περνά. Και το υποσέλιδο λέει ΠΟΙΟΣ λογαριασμός το έστειλε, ώστε ο
// παραλήπτης να μη διαβάζει μήνυμα τρίτου ως μήνυμα του PROPERWISE.
// ═══════════════════════════════════════════════════════════════════════════


/** Σύνδεσμος μόνο `https://`· τα εισαγωγικά κόβουν, ώστε να μη σπάει το `href`. */
const HTTPS_URL = /https:\/\/[^\s<>"']+/g;

/** Το κείμενο, διαφυγμένο, με τους `https://` ως συνδέσμους. */
function linkify(text: string): string {
  let out = '';
  let last = 0;
  for (const m of text.matchAll(HTTPS_URL)) {
    // Η τελεία ή το κόμμα στο τέλος είναι της πρότασης, όχι της διεύθυνσης.
    const url = m[0].replace(/[.,;:!?)\]]+$/, '');
    const at = m.index ?? 0;
    out += esc(text.slice(last, at))
      + `<a class="lnk" href="${escAttr(url)}" target="_blank" rel="noopener noreferrer nofollow" style="color:${ACCENT};text-decoration:underline;">${esc(url)}</a>`;
    last = at + url.length;
  }
  return out + esc(text.slice(last));
}

/** Παράγραφοι από κενές γραμμές, αλλαγές γραμμής από μονές. Ό,τι άλλο, κείμενο. */
export function clientMessageBody(text: string): string {
  return String(text ?? '').replace(/\r\n?/g, '\n').trim().split(/\n{2,}/)
    .map(par => par.trim()).filter(Boolean)
    .map(par => p(par.split('\n').map(linkify).join('<br>')))
    .join('');
}

/** Ολόκληρο το μήνυμα, στο κοινό κέλυφος, με τον αποστολέα στο υποσέλιδο. */
export function clientMessageEmail(opts: { text: string; senderEmail?: string | null; lang?: Lang }): string {
  const who = (opts.senderEmail || '').trim();
  // Η ΓΛΩΣΣΑ ΤΟΥ ΑΠΟΣΤΟΛΕΑ, ΟΧΙ ΤΟΥ ΠΑΡΑΛΗΠΤΗ. Το σώμα το γράφει ο ίδιος ο
  // λογαριασμός, στη γλώσσα του· στα αγγλικά αλλάζει μόνο ό,τι προσθέτουμε εμείς.
  if (opts.lang === 'en') {
    const note = who
      ? `This message was sent by the account ${esc(who)} via PROPERWISE. If you reply, your reply goes to them.`
      : 'This message was sent by a PROPERWISE user.';
    return emailShell({ bodyHtml: clientMessageBody(opts.text), footerNote: note, lang: 'en' });
  }
  const footerNote = who
    ? `Το μήνυμα το έστειλε ο λογαριασμός ${esc(who)} μέσω PROPERWISE. Αν απαντήσεις, η απάντηση πηγαίνει σε αυτόν.`
    : 'Το μήνυμα το έστειλε χρήστης του PROPERWISE.';
  return emailShell({ bodyHtml: clientMessageBody(opts.text), footerNote });
}

/**
 * Τα {{name}} / {{email}} μέσα σε HTML: η τιμή έρχεται από το αίτημα, άρα
 * διαφεύγεται. Και τα εισαγωγικά: ένα {{name}} μπορεί να βρεθεί μέσα σε `href`.
 */
export const fillClientHtml = (html: string, r: { name?: string; email: string }): string =>
  html.replace(/\{\{\s*name\s*\}\}/g, escAttr(r.name || '')).replace(/\{\{\s*email\s*\}\}/g, escAttr(r.email));

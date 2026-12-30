// ═══════════════════════════════════════════════════════════════════════════
// Ο ΠΡΟΣΩΠΙΚΟΣ ΣΥΝΔΕΣΜΟΣ ΤΟΥ ΛΟΓΙΣΤΗ ΓΙΑ ΤΟΥΣ ΠΕΛΑΤΕΣ ΤΟΥ (23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΛΕΙΠΕ. Ο λογιστής μπορούσε να καλέσει πελάτες ΜΟΝΟ με email, ένα προς
// ένα ή σε λίστα (BulkInvite). Οι πελάτες του όμως του μιλούν στο Viber και
// στο WhatsApp και οι μισοί δεν έχουν δώσει ποτέ email. Τώρα παίρνει ΕΝΑΝ
// σύνδεσμο και ένα QR, που τα μοιράζεται όπου μιλά ήδη με τον πελάτη.
//
// ΚΑΜΙΑ ΝΕΑ ΑΠΟΔΟΣΗ. Ο σύνδεσμος είναι ο κωδικός σύστασης του λογαριασμού
// (lib/referral/code.ts) σε δική του σελίδα, /logistis/<κωδικός>. Η σελίδα
// στέλνει στην εγγραφή με `?ref=<κωδικός>`: η υπάρχουσα σύσταση γράφει ποιος
// κάλεσε ποιον (`redeem_referral`) και τη λέει ήδη η Πολιτική απορρήτου
// («προσωπικός σύνδεσμος … με πελάτες σου»). Κανένα νέο στοιχείο προσώπου.
//
// ΚΑΜΙΑ ΑΠΟΣΤΟΛΗ ΑΠΟ ΕΜΑΣ. Τα κανάλια είναι σύνδεσμοι που ανοίγουν την
// εφαρμογή του λογιστή με το μήνυμα έτοιμο (wa.me, viber, mailto), όπως το
// «Ζήτησέ το» (lib/accountant/ask.ts). Ο λογιστής διαλέγει παραλήπτη και πατά
// αποστολή ο ίδιος· τα όρια αποστολής της βάσης αφορούν μόνο τα email που
// στέλνουμε εμείς (BulkInvite) και μένουν όπως είναι.
//
// ΤΟ utm ΜΟΝΟ ΣΤΟ QR. Στο μήνυμα ο σύνδεσμος φεύγει καθαρός: ένα
// «?utm_source=…» μέσα σε μήνυμα του λογιστή στο Viber διαβάζεται ως
// παρακολούθηση και κοστίζει εμπιστοσύνη. Το QR δεν το διαβάζει κανείς, οπότε
// κουβαλά `utm_source=qr&utm_medium=logistis`. Η μέτρηση επισκεψιμότητας
// κρατά μόνο τα utm και γράφει τη σελίδα ως /logistis/kodikos
// (lib/analytics/pageUrl.ts): μετριέται πόσες προσκλήσεις άνοιξαν και πόσες
// από QR, ποτέ ποιου γραφείου.
//
// Χωρίς εισαγωγές από τη βάση ή τον περιηγητή: τα διαβάζουν η σελίδα του
// πελάτη (διακομιστής), ο χώρος του λογιστή (περιηγητής) και η σελίδα /logistes.
// Η φράση της τιμής ΔΕΝ εισάγεται εδώ: έρχεται ως όρισμα (`free`) από το
// lib/legal/billingWords.ts, στον περιηγητή μέσω του /api/billing/words, ώστε
// το αρχείο της χρέωσης να μη μπαίνει στη δέσμη του χώρου του λογιστή.
// ═══════════════════════════════════════════════════════════════════════════
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { isReferralCode } from '@/lib/referral/code';
import { TRUST_LINE } from '@/app/trustLine';
import { whatsappLink, viberLink } from '@/lib/clients/messages';
import { greeting, OWNER_REQUESTS_PATH } from './ask';

/** Η διαδρομή της σελίδας που ανοίγει ο πελάτης. */
export const CLIENT_INVITE_PATH = '/logistis';

/** Τα κανάλια, όπως θα γράφονταν στο `utm_source`. Σήμερα το κουβαλά μόνο το QR. */
export const INVITE_CHANNELS = ['link', 'qr', 'viber', 'whatsapp', 'email'] as const;
export type InviteChannel = typeof INVITE_CHANNELS[number];

const clean = (code: string | null | undefined): string | null => {
  const c = String(code ?? '').trim();
  return isReferralCode(c) ? c : null;
};

/** `/logistis/<κωδικός>`, ή `null` όταν ο κωδικός δεν έχει τη μορφή της γεννήτριας. */
export function clientInvitePath(code: string | null | undefined): string | null {
  const c = clean(code);
  return c ? `${CLIENT_INVITE_PATH}/${c}` : null;
}

/** Η πλήρης διεύθυνση, με το κανάλι ως utm όταν δίνεται. */
export function clientInviteUrl(code: string | null | undefined, channel?: InviteChannel): string | null {
  const path = clientInvitePath(code);
  if (!path) return null;
  return channel ? `${siteUrl(path)}?utm_source=${channel}&utm_medium=logistis` : siteUrl(path);
}

/**
 * Η εγγραφή από τη σελίδα του πελάτη. ΜΟΝΟ ο κωδικός σύστασης: η εγγραφή τον
 * δείχνει και τον γράφει με τον λογαριασμό (app/signup/page.tsx). Άκυρος
 * κωδικός δεν ταξιδεύει.
 */
export function clientSignupHref(code: string | null | undefined): string {
  const c = clean(code);
  return c ? `/signup?ref=${c}` : '/signup';
}

/** Όποιος έχει ήδη λογαριασμό: σύνδεση και μετά κατευθείαν στη Λογιστική. */
export function clientLoginHref(): string {
  return `/login?next=${encodeURIComponent(OWNER_REQUESTS_PATH)}`;
}

/** Το θέμα του email. */
export function inviteSubject(): string {
  return `Η δήλωση των ακινήτων σας: πρόσκληση στο ${PRODUCT_NAME}`;
}

/**
 * Το έτοιμο μήνυμα του λογιστή προς τον πελάτη, σε πληθυντικό ευγενείας όπως
 * τα αιτήματα (ask.ts). Η τιμή (`free`) είναι το `OWNER_INVITE_FREE` του
 * billingWords, αυτούσιο· χωρίς αυτό η γραμμή λέει μόνο την εμπιστοσύνη. Η εμπιστοσύνη από τη
 * γραμμή της αρχικής, ο χαιρετισμός της ώρας από το ask.ts. Υπογραφή μόνο με
 * όνομα γραφείου· χωρίς αυτό, καμία κενή γραμμή στο τέλος. Το `oneTap` μόνο για
 * γραφείο με αποδεκτούς όρους: μόνο αυτό εμφανίζεται στον πελάτη με «Αποδοχή».
 */
export function inviteMessage(o: { url: string; firm?: string | null; free?: string | null; now?: Date; oneTap?: boolean }): string {
  const lines = [
    greeting(o.now),
    `για να ετοιμάσουμε πιο εύκολα τη δήλωση των ακινήτων σας, σας προσκαλώ στο ${PRODUCT_NAME}. `
      + (o.oneTap
        ? 'Περνάτε εκεί ενοίκια και δαπάνες και με ένα «Αποδοχή» τα βλέπω κι εγώ, μόνο για ανάγνωση. Αν έχετε ήδη λογαριασμό, στείλτε μου σύνδεσμο από τη Λογιστική.'
        : 'Περνάτε εκεί ενοίκια και δαπάνες και μου στέλνετε από τη Λογιστική έναν σύνδεσμο, μόνο για ανάγνωση.'),
    [o.free, TRUST_LINE.el[0]].filter(Boolean).join(' '),
    o.url,
  ];
  const sign = o.firm?.trim();
  return `${lines.join('\n')}${sign ? `\n\n${sign}` : ''}`;
}

export interface ShareHrefs { link: string; qr: string; whatsapp: string; viber: string; email: string }

/** Οι σύνδεσμοι κάθε καναλιού· καθαρός σύνδεσμος στα μηνύματα, utm μόνο στο QR. `null` για άκυρο κωδικό. */
export function shareHrefs(o: { code: string | null | undefined; firm?: string | null; free?: string | null; now?: Date; oneTap?: boolean }): ShareHrefs | null {
  const link = clientInviteUrl(o.code);
  if (!link) return null;
  const msg = inviteMessage({ url: link, firm: o.firm, free: o.free, now: o.now, oneTap: o.oneTap });
  return {
    link,
    qr: clientInviteUrl(o.code, 'qr')!,
    whatsapp: whatsappLink('', msg),
    viber: viberLink(msg),
    email: `mailto:?subject=${encodeURIComponent(inviteSubject())}&body=${encodeURIComponent(msg)}`,
  };
}

/** Οι προσκλήσεις με email του λογιστή, ανά κατάσταση. */
export interface InviteTally { sent: number; waiting: number; accepted: number; declined: number; withdrawn: number }

/** Καθαρή συνάρτηση: κάθε γραμμή μετρά μία φορά στο `sent` και μία στην κατάστασή της. */
export function inviteTally(rows: readonly { status: string }[]): InviteTally {
  const t: InviteTally = { sent: 0, waiting: 0, accepted: 0, declined: 0, withdrawn: 0 };
  for (const r of rows) {
    t.sent++;
    if (r.status === 'sent') t.waiting++;
    else if (r.status === 'accepted') t.accepted++;
    else if (r.status === 'declined') t.declined++;
    else if (r.status === 'withdrawn') t.withdrawn++;
  }
  return t;
}

/**
 * Ο σύνδεσμος όπως τον δείχνει η οθόνη: η βάση («properwise.gr/logistis/»)
 * και ο κωδικός χωριστά. Ο κωδικός μπαίνει σε δικό του κομμάτι που δεν
 * σπάει ποτέ (μια αλλαγή γραμμής στη μέση του «PO016K06R» τον κάνει δύο
 * κωδικούς στο μάτι)· η γραμμή αλλάζει μόνο μετά την κάθετο. Η αντιγραφή
 * αντιγράφει πάντα ολόκληρη τη διεύθυνση. `null` για ό,τι δεν είναι σύνδεσμος
 * πρόσκλησης με έγκυρο κωδικό.
 */
export function linkParts(url: string | null | undefined): { base: string; code: string } | null {
  let u: URL;
  try { u = new URL(String(url ?? '')); } catch { return null; }
  const m = /^\/logistis\/([^/]+)$/.exec(u.pathname);
  if (!m || !isReferralCode(m[1])) return null;
  return { base: `${u.host}${CLIENT_INVITE_PATH}/`, code: m[1] };
}

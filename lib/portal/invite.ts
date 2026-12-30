// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΟΣΚΛΗΣΗ ΤΟΥ ΕΝΟΙΚΙΑΣΤΗ: ΕΝΑ ΜΗΝΥΜΑ, ΤΡΙΑ ΚΑΝΑΛΙΑ
// ─────────────────────────────────────────────────────────────────────────
// Ως τώρα ο ιδιοκτήτης άνοιγε την «Πύλη ενοικιαστή», πατούσε «Ενεργοποίηση»,
// αντέγραφε τον σύνδεσμο και τον επικολλούσε σε άλλη εφαρμογή. Εδώ το μήνυμα
// είναι έτοιμο και ανοίγει κατευθείαν στο Viber, στα SMS ή στο email: δύο
// πατήματα από την αρχική (κουμπί, κανάλι).
//
// ΚΑΝΕΝΑ API ΤΡΙΤΟΥ, ΚΑΜΙΑ ΑΠΟΣΤΟΛΗ ΑΠΟ ΕΜΑΣ: όπως το «Ζήτησέ το» του λογιστή
// (lib/accountant/ask.ts), οι σύνδεσμοι ανοίγουν την εφαρμογή του ιδιοκτήτη με
// το κείμενο έτοιμο. Ο ίδιος διαλέγει παραλήπτη και πατά αποστολή.
//
// Ο ΚΩΔΙΚΟΣ PIN ΔΕΝ ΤΑΞΙΔΕΥΕΙ ΜΑΖΙ ΜΕ ΤΟΝ ΣΥΝΔΕΣΜΟ. Η πύλη έχει PIN για να μη
// βλέπει το IBAN όποιος βρει τον σύνδεσμο· στο ίδιο μήνυμα θα ήταν διακοσμητικό.
// Το μήνυμα λέει ότι ο κωδικός δίνεται χωριστά και η οθόνη τον δείχνει μία φορά.
// ═══════════════════════════════════════════════════════════════════════════
import { grMobileE164 } from '@/lib/core/phone';
import { viberLink } from '@/lib/clients/messages';

export type InviteChannel = 'viber' | 'sms' | 'email';
export const INVITE_CHANNELS: readonly InviteChannel[] = ['viber', 'sms', 'email'];

export interface InviteText { subject: string; body: string }

/** Το κείμενο της πρόσκλησης, στον πληθυντικό ευγενείας. */
export function inviteText(o: { url: string; place?: string | null; withPin: boolean }): InviteText {
  const place = (o.place ?? '').trim();
  const lines = [
    'Γεια σας,',
    `αυτός είναι ο σύνδεσμος για το σπίτι${place ? ` (${place})` : ''}. Εκεί βλέπετε το ενοίκιο και τα στοιχεία της μίσθωσης και μου γράφετε αν χρειαστεί επισκευή:`,
    o.url,
    ...(o.withPin ? ['Τον κωδικό θα σας τον δώσω χωριστά.'] : []),
  ];
  return { subject: 'Ο σύνδεσμος για το σπίτι', body: lines.join('\n') };
}

/** Απλός έλεγχος μορφής, χωρίς κανονική έκφραση (ίδιος κανόνας με το lib/accountant/ask.ts). */
function looksLikeEmail(v: string): boolean {
  if (v.length > 254 || /\s/.test(v)) return false;
  const at = v.indexOf('@');
  if (at < 1 || at !== v.lastIndexOf('@')) return false;
  const domain = v.slice(at + 1);
  const dot = domain.lastIndexOf('.');
  return dot > 0 && dot < domain.length - 1;
}

/**
 * Οι σύνδεσμοι των τριών καναλιών. Με γνωστό κινητό το SMS πάει κατευθείαν
 * σε αυτό, με γνωστό email το ίδιο· χωρίς στοιχείο ανοίγουν με το κείμενο
 * έτοιμο και ο ιδιοκτήτης διαλέγει παραλήπτη. Το Viber δεν δέχεται αριθμό μαζί
 * με κείμενο αξιόπιστα, οπότε ανοίγει πάντα στην προώθηση.
 */
export function inviteHrefs(t: InviteText, c: { phone?: string | null; email?: string | null }): Record<InviteChannel, string> {
  const n = grMobileE164(c.phone);
  const to = c.email?.trim() ?? '';
  const mailTo = to && looksLikeEmail(to) ? encodeURIComponent(to).replace(/%40/g, '@') : '';
  return {
    viber: viberLink(t.body),
    // Το `?&body=` το διαβάζουν και το iOS και το Android.
    sms: `sms:${n ?? ''}?&body=${encodeURIComponent(t.body)}`,
    email: `mailto:${mailTo}?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(t.body)}`,
  };
}

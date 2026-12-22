// Η διεύθυνση, το όνομα και η ημερομηνία της σελίδας «Για τον Τύπο», σε δικό τους
// φύλλο χωρίς εισαγωγές, όπως το app/nea/path.ts: τα διαβάζουν ο χάρτης και ο
// κατάλογος χωρίς να κουβαλούν το κείμενο της σελίδας.

/**
 * «Για τον Τύπο» (22/12/2026): τα σταθερά στοιχεία της οντότητας PROPERWISE σε μία
 * σελίδα, για δημοσιογράφους, καταλόγους και μοντέλα. Από τον διανομέα του /en,
 * χωρίς δική της συνάρτηση (next.config.ts, rewrites). Η αγγλική είναι το /en/press.
 */
export const TYPOS_PATH = '/typos';
export const TYPOS_INTERNAL = '/en/_typos';
export const TYPOS_LABEL = 'Για τον Τύπο';
export const PRESS_EN_PATH = '/en/press';
export const PRESS_EN_LABEL = 'Press';
/** Η ημέρα της τελευταίας ουσιαστικής αλλαγής· ίδια με το app/pageUpdated.ts (app/typos/view.test.ts). */
export const TYPOS_UPDATED = '2026-12-22';

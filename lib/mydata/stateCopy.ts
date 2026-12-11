// ═══════════════════════════════════════════════════════════════════════════
// myDATA «ΜΟΝΟΣ ΜΟΥ»: ΤΙ ΛΕΕΙ Η ΟΘΟΝΗ ΣΕ ΚΑΘΕ ΚΑΤΑΣΤΑΣΗ (11/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης (11/12/2026): οι καταστάσεις «ακόμη πιο προσεγμένες, ποιοτικές,
// premium, σωστή έκφραση». Κανόνες φωνής (απόφαση ιδιοκτήτη 11/12/2026), που
// τους ελέγχει το stateCopy.test.ts:
//   · ουδέτερη φωνή: χωρίς «σου/μου», κουμπιά με ουσιαστικό·
//   · μία πρόταση και, αν χρειάζεται, μία γραμμή λεπτομέρειας·
//   · ήρεμα και ακριβή: χωρίς θαυμαστικό, χωρίς «REST» ή «token»·
//   · αριθμοί και ώρες μόνο από δεδομένα· χωρίς κόμμα πριν από το «και»·
//   · TAXISnet γράφεται έτσι.
// Ενας τόνος ανά κατάσταση, ίδιος με το σήμα της οθόνης (MydataConnect.tsx).
// ═══════════════════════════════════════════════════════════════════════════
import { GREECE_TZ } from '@/lib/core/time';
import { autoWindowLabel } from './autoWindow';

export type StateTone = 'ok' | 'warn' | 'wait' | 'off' | 'busy';

export interface StateLine {
  tone: StateTone;
  text: string;
  /** Η μία γραμμή λεπτομέρειας, ή τίποτα. */
  detail?: string;
}

const NBSP = '\u00a0';
const hm = new Intl.DateTimeFormat('en-GB', { timeZone: GREECE_TZ, hour: '2-digit', minute: '2-digit', hour12: false });
const ymd = new Intl.DateTimeFormat('en-GB', { timeZone: GREECE_TZ, year: 'numeric', month: '2-digit', day: '2-digit' });

/** «14:05», ώρα Αθήνας, ή κενό για ώρα που δεν διαβάζεται. */
export function athensHm(iso: string | null | undefined): string {
  const t = iso ? new Date(iso) : null;
  if (!t || !Number.isFinite(t.getTime())) return '';
  const s = hm.format(t);
  return s.replace(/^24:/, '00:');
}

/**
 * «σήμερα 04:12», «χθες 21:40» ή «09/12/2026 04:12», με τη μέρα της Αθήνας. Ανάμεσα
 * σε μέρα και ώρα μπαίνει κενό που δεν σπάει (U+00A0): η ώρα δεν πέφτει ποτέ μόνη
 * της στην επόμενη γραμμή (αξιολόγηση 11/12/2026, 390px).
 */
export function athensWhen(iso: string, now: Date = new Date()): string {
  const t = new Date(iso);
  const day = ymd.format(t);
  const today = ymd.format(now);
  const yesterday = ymd.format(new Date(now.getTime() - 86_400_000));
  const at = athensHm(iso);
  if (day === today) return `σήμερα${NBSP}${at}`;
  if (day === yesterday) return `χθες${NBSP}${at}`;
  return `${day}${NBSP}${at}`;
}

export const CHECKING: StateLine = { tone: 'busy', text: 'Έλεγχος στην ΑΑΔΕ…' };
export const FETCHING: StateLine = { tone: 'busy', text: 'Άντληση από την ΑΑΔΕ…' };
export const ACCEPTED: StateLine = { tone: 'ok', text: 'Η ΑΑΔΕ δέχτηκε το κλειδί.', detail: 'Επόμενο: όροι και «Σύνδεση».' };
export const NOT_CONNECTED: StateLine = { tone: 'off', text: 'Παραστατικά εξόδων από την ΑΑΔΕ, χωρίς κωδικούς TAXISnet.' };

/** Το αποτέλεσμα μιας άντλησης: Ν νέα ή κανένα. */
export function resultLine(added: number): StateLine {
  if (added > 0) {
    return {
      tone: 'ok',
      text: added === 1 ? 'Ήρθε 1 νέο παραστατικό.' : `Ήρθαν ${added.toLocaleString('el-GR')} νέα παραστατικά.`,
      detail: 'Βρίσκονται παρακάτω, στα Εισερχόμενα.',
    };
  }
  return { tone: 'ok', text: 'Κανένα νέο παραστατικό.', detail: 'Ό,τι εκδοθεί με αυτό το ΑΦΜ έρχεται με την επόμενη άντληση.' };
}

/**
 * Κάθε κωδικός της συνάρτησης άκρου (και της βάσης) σε μία πρόταση. Ο,τι δεν
 * αναγνωρίζεται: η ΑΑΔΕ δεν απάντησε. `waitMin`: λεπτά ως την επόμενη άντληση.
 */
export function stateFor(reason: string | null | undefined, opts: { retryAt?: string | null; waitMin?: number } = {}): StateLine {
  const at = athensHm(opts.retryAt);
  switch (reason) {
    case 'auth':
      return { tone: 'warn', text: 'Η ΑΑΔΕ δεν δέχτηκε το όνομα χρήστη ή το κλειδί.', detail: 'Νέα αντιγραφή από τα «Χρήστες».' };
    case 'key_rejected':
      return { tone: 'warn', text: 'Η ΑΑΔΕ δεν δέχεται πια το κλειδί, οπότε διαγράφηκε.', detail: 'Η άντληση συνεχίζει με νέο κλειδί από τη λίστα «Χρήστες».' };
    case 'rate':
      return at
        ? { tone: 'wait', text: `Η ΑΑΔΕ ζήτησε παύση έως τις ${at}.`, detail: 'Συνέχεια από το ίδιο σημείο.' }
        : { tone: 'wait', text: 'Η ΑΑΔΕ ζήτησε σύντομη παύση.', detail: 'Νέα προσπάθεια σε λίγα λεπτά.' };
    case 'rate_local':
      return { tone: 'wait', text: 'Πολλές δοκιμές σε λίγη ώρα.', detail: at ? `Νέα δοκιμή στις ${at}.` : 'Νέα δοκιμή αργότερα.' };
    case 'forbidden':
      return { tone: 'warn', text: 'Η ΑΑΔΕ δεν δίνει παραστατικά για αυτό το ΑΦΜ με ατομικό κλειδί.', detail: 'Η ΑΑΔΕ δεν έχει πει γιατί· η εναλλακτική είναι «Μέσω του λογιστή μου».' };
    case 'no_consent':
      return { tone: 'off', text: 'Η σύνδεση δεν ισχύει πια.', detail: 'Χρειάζεται νέα σύνδεση με κλειδί ΑΑΔΕ.' };
    case 'too_soon': {
      const n = opts.waitMin && opts.waitMin > 0 ? opts.waitMin : 0;
      return { tone: 'wait', text: 'Η άντληση μόλις ολοκληρώθηκε.', detail: n ? `Νέα άντληση σε ${n === 1 ? '1 λεπτό' : `${n} λεπτά`}.` : 'Νέα άντληση σε λίγα λεπτά.' };
    }
    case 'busy': return { tone: 'busy', text: 'Η άντληση βρίσκεται σε εξέλιξη.' };
    case 'disabled': return { tone: 'off', text: 'Η σύνδεση myDATA δεν είναι ακόμη διαθέσιμη.' };
    case 'mfa_required': return { tone: 'warn', text: 'Χρειάζεται πρώτα το δεύτερο βήμα σύνδεσης.' };
    case 'anonymous': return { tone: 'warn', text: 'Η συνεδρία έληξε.', detail: 'Χρειάζεται νέα είσοδος στον λογαριασμό.' };
    case 'bad_user': return { tone: 'warn', text: 'Το όνομα χρήστη γράφεται χωρίς κενά.' };
    case 'bad_key_shape': return { tone: 'warn', text: 'Το κλειδί έχει μόνο λατινικά γράμματα και ψηφία.' };
    case 'no_key': return { tone: 'warn', text: 'Χρειάζονται όνομα χρήστη και κλειδί.' };
    case 'error': return { tone: 'warn', text: 'Η τελευταία άντληση δεν ολοκληρώθηκε.', detail: 'Νέα προσπάθεια με «Άντληση» ή στην επόμενη αυτόματη.' };
    default: return { tone: 'wait', text: 'Η ΑΑΔΕ δεν απαντά αυτή τη στιγμή.', detail: 'Νέα προσπάθεια σε λίγα λεπτά.' };
  }
}

/** «Τελευταία άντληση: σήμερα 04:12 · αυτόματα». Από τα δεδομένα της άδειας. */
export function lastFetchLine(lastSyncAt: string | null | undefined, kind: string | null | undefined, now: Date = new Date()): string {
  if (!lastSyncAt) return '';
  return `Τελευταία άντληση: ${athensWhen(lastSyncAt, now)}${kind === 'auto' ? ' · αυτόματα' : ''}`;
}

/** Η άδεια του ίδιου, όπως τη χρειάζεται η γραμμή κατάστασης. */
export interface SelfState {
  status: string;
  lastSyncAt: string | null;
  lastKind?: string | null;
  auto?: boolean;
  keyRejectedAt?: string | null;
}

/**
 * Η μία γραμμή του δρόμου «Μόνος μου» όσο είναι συνδεδεμένος: σειρά
 * προτεραιότητας άρνηση ΑΦΜ → κλειδί που απορρίφθηκε → σφάλμα → τελευταία
 * άντληση → καμία ακόμη. Η λεπτομέρεια λέει την αυτόματη άντληση ή ότι λείπει.
 */
export function selfStateLine(c: SelfState, stored: boolean, now: Date = new Date()): StateLine {
  if (c.status === 'forbidden') return stateFor('forbidden');
  if (!stored && c.keyRejectedAt) return stateFor('key_rejected');
  if (!stored) return { tone: 'warn', text: 'Χρειάζεται ξανά το κλειδί ΑΑΔΕ.', detail: 'Όνομα χρήστη και κλειδί από τη λίστα «Χρήστες».' };
  if (c.status === 'error') return stateFor('error');
  const detail = c.auto ? `Αυτόματα κάθε μέρα, ${autoWindowLabel()}.` : AUTO_OFF.text;
  // Το «αυτόματα» λέγεται ΜΙΑ φορά, στη λεπτομέρεια (αξιολόγηση 11/12/2026): η
  // γραμμή δείχνει μόνο πότε έγινε η τελευταία άντληση.
  if (c.lastSyncAt) return { tone: 'ok', text: lastFetchLine(c.lastSyncAt, null, now), detail };
  return { tone: 'ok', text: 'Συνδεδεμένο, χωρίς άντληση ακόμη.', detail };
}

/** Αδεια με κείμενο πριν από την αυτόματη (2026-12-07.3): μόνο χειροκίνητα ως τη νέα αποδοχή. */
export const AUTO_OFF: StateLine = { tone: 'off', text: 'Η αυτόματη άντληση δεν είναι ενεργή.', detail: 'Ενεργοποιείται με αποδοχή των νέων όρων.' };

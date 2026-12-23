// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΚΑΝΑΛΙ ΤΩΝ ΛΟΓΙΣΤΩΝ ΣΕ 30 ΗΜΕΡΕΣ, ΟΠΩΣ ΤΟ ΔΙΝΕΙ Η `metrics_accountant_channel`
// ─────────────────────────────────────────────────────────────────────────
// Απόφαση ιδιοκτήτη 22/12/2026: ο σύνδεσμος του λογιστή ανοίγει και στο δωρεάν
// πακέτο και το κανάλι πρέπει να μετριέται. Η βάση (20261222170100) δίνει μόνο
// πλήθη· εδώ ελέγχονται (μη αρνητικοί ακέραιοι, αλλιώς 0) και γίνονται γραμμές
// για την οθόνη του διαχειριστή και το CSV, ώστε η οθόνη να μη διαιρεί μόνη της.
//
// ΟΙ ΟΡΙΣΜΟΙ ζουν στη συνάρτηση της βάσης, με σχόλιο ανά πεδίο· εδώ μόνο οι
// λέξεις. Τα ποσοστά με τον ίδιο κανόνα με το χωνί (`stepRate`), κενά όταν η
// βάση τους είναι μηδέν.
// ═══════════════════════════════════════════════════════════════════════════
import { csvCell } from '../core/csv';
import { fn } from '../core/format';
import { stepRate } from './funnel';

export interface AccountantChannel {
  days: number;
  activeAccountants: number;
  invitesSent: number;
  invitingAccountants: number;
  invitesSignedUp: number;
  invitesAccepted: number;
  invitesViewed: number;
  invited: { signups: number; paid: number };
  organic: { signups: number; paid: number };
}

const count = (v: unknown): number => {
  const n = Number(v);
  return typeof v !== 'boolean' && Number.isInteger(n) && n >= 0 ? n : 0;
};

/** Το JSON της βάσης, ελεγμένο. null όταν δεν μοιάζει με απάντηση. */
export function parseAccountantChannel(raw: unknown): AccountantChannel | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (!('days' in o) || !('invites_sent' in o)) return null;
  return {
    days: count(o.days),
    activeAccountants: count(o.active_accountants),
    invitesSent: count(o.invites_sent),
    invitingAccountants: count(o.inviting_accountants),
    invitesSignedUp: count(o.invites_signed_up),
    invitesAccepted: count(o.invites_accepted),
    invitesViewed: count(o.invites_viewed),
    invited: { signups: count(o.invited_signups), paid: count(o.invited_paid) },
    organic: { signups: count(o.organic_signups), paid: count(o.organic_paid) },
  };
}

export interface ChannelLine { key: string; label: string; value: string; rate: string; of: string }

const rate = (n: number, of: number) => (of ? stepRate(n, of) : '');

/** Οι γραμμές της ενότητας, με τη σειρά του χωνιού του λογιστή. */
export function accountantChannelLines(c: AccountantChannel): ChannelLine[] {
  const per = c.invitingAccountants ? fn(c.invitesSent / c.invitingAccountants, 0) : '';
  return [
    { key: 'active', label: 'Ενεργοί λογιστές', value: fn(c.activeAccountants), rate: '', of: '' },
    { key: 'inviting', label: 'Λογιστές που έστειλαν προσκλήσεις', value: fn(c.invitingAccountants), rate: '', of: '' },
    { key: 'invites', label: 'Προσκλήσεις', value: fn(c.invitesSent), rate: '', of: '' },
    { key: 'per_accountant', label: 'Προσκλήσεις ανά λογιστή', value: per, rate: '', of: '' },
    { key: 'invite_signup', label: 'Από την πρόσκληση στην εγγραφή', value: fn(c.invitesSignedUp), rate: rate(c.invitesSignedUp, c.invitesSent), of: 'από τις προσκλήσεις' },
    { key: 'invite_accept', label: 'Από την πρόσκληση στην αποδοχή', value: fn(c.invitesAccepted), rate: rate(c.invitesAccepted, c.invitesSent), of: 'από τις προσκλήσεις' },
    { key: 'invite_view', label: 'Από την αποδοχή στην πρώτη ματιά του λογιστή', value: fn(c.invitesViewed), rate: rate(c.invitesViewed, c.invitesAccepted), of: 'από τις αποδοχές' },
    { key: 'paid_invited', label: 'Συνδρομή, με πρόσκληση λογιστή', value: fn(c.invited.paid), rate: rate(c.invited.paid, c.invited.signups), of: `από ${fn(c.invited.signups)} νέους` },
    { key: 'paid_organic', label: 'Συνδρομή, χωρίς λογιστή', value: fn(c.organic.paid), rate: rate(c.organic.paid, c.organic.signups), of: `από ${fn(c.organic.signups)} νέους` },
  ];
}

/** Ενα CSV με `;`, όπως το θέλει το ελληνικό Excel. */
export function accountantChannelCsv(c: AccountantChannel): string {
  const rows = [['Κανάλι λογιστών', `${c.days} ημέρες`, 'Ποσοστό', 'Βάση']];
  for (const l of accountantChannelLines(c)) rows.push([l.label, l.value, l.rate, l.of]);
  return rows.map(r => r.map(x => csvCell(x)).join(';')).join('\r\n') + '\r\n';
}

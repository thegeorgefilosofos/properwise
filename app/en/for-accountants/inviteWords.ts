// Τα αγγλικά του στιγμιοτύπου της πρόσκλησης (app/logistes/invitePreview.ts),
// ίδια με το λεξικό του χώρου του λογιστή (lib/i18n/en/app/accountant.ts). Το
// app/logistes/invitePreview.test.ts ελέγχει ότι δεν αποκλίνουν. Εδώ και όχι στο
// λεξικό: εκείνο φορτώνεται μόνο κατ' απαίτηση και δεν μπαίνει σε σελίδα.
import type { InviteWords } from '../../logistes/invitePreview';
import { FIRM_REWARD_CLIENTS, FIRM_ACTIVE_CLIENT_DAYS } from '@/lib/billing/firmReward';

export const INVITE_WORDS_EN: InviteWords = {
  title: 'Invite clients', emails: 'Email addresses, one per line', csv: 'From a CSV file',
  sendTo: n => (n === 0 ? 'Send' : `Send to ${n}`),
  sentOf: (s, t) => `${s} sent of ${t}`,
  status: { sent: 'Sent', already_client: 'Already your client' },
  reward: {
    title: 'Firm reward',
    count: n => `${n} of ${FIRM_REWARD_CLIENTS} active clients`,
    rule: `Active client: a live link, a property and a sign-in within ${FIRM_ACTIVE_CLIENT_DAYS} days.`,
  },
};

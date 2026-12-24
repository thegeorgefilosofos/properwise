// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΛΕΞΕΙΣ ΤΗΣ ΚΑΡΤΑΣ «Ο ΣΥΝΔΕΣΜΟΣ ΣΟΥ ΓΙΑ ΠΕΛΑΤΕΣ», ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Τις διαβάζουν δύο σημεία: η κάρτα στον χώρο του λογιστή (./ClientLink.tsx)
// και το στιγμιότυπό της στη σελίδα /logistes, που δεν φορτώνει τον κώδικα
// της κάρτας (Supabase, περιηγητής). Ίδιο αρχείο, ίδιες λέξεις: το
// στιγμιότυπο δεν μπορεί να πει άλλο από την οθόνη. Χωρίς εισαγωγές.
//
// Τα αγγλικά της κάρτας ζουν στο λεξικό του χώρου (lib/i18n/en/app/accountant.ts,
// `clientLink`). Το μήνυμα προς τον πελάτη μένει ελληνικό και στα αγγλικά.
// ═══════════════════════════════════════════════════════════════════════════

const one = (n: number, a: string, b: string) => (n === 1 ? a : b);

export interface ClientLinkWords {
  title: string; intro: string; linkLabel: string; copy: string; copied: string; share: string; preview: string;
  viber: string; whatsapp: string; email: string;
  qrAlt: string; qrDownload: string; qrFile: string; qrNote: string;
  message: string; messageCopy: string; messageCopied: string;
  firmShown: (name: string) => string; firmHidden: string;
  pairTip: string;
  results: string; byLink: (joined: number, active: number) => string;
  byEmail: (sent: number, accepted: number, waiting: number) => string; resultsNote: string; failed: string;
}

export const CLIENT_LINK_EL: ClientLinkWords = {
  title: 'Ο σύνδεσμός σου για πελάτες',
  intro: 'Ένας σύνδεσμος και ένα QR για όλους τους πελάτες, για Viber, WhatsApp ή email. '
    + 'Ο\u00A0πελάτης ανοίγει λογαριασμό και σου δίνει πρόσβαση ο ίδιος· πριν από αυτό δεν φαίνεται τίποτα δικό του.',
  linkLabel: 'Ο σύνδεσμος',
  copy: 'Αντιγραφή',
  copied: 'Ο σύνδεσμος αντιγράφηκε',
  share: 'Κοινοποίηση',
  /** Ο λογιστής βλέπει τη σελίδα του πελάτη πριν στείλει οτιδήποτε. */
  preview: 'Τι βλέπει ο πελάτης',
  viber: 'Viber',
  whatsapp: 'WhatsApp',
  email: 'Ηλεκτρονικό ταχυδρομείο',
  qrAlt: 'QR με τον σύνδεσμο για πελάτες',
  qrDownload: 'Λήψη QR',
  qrFile: 'qr-prosklisi-pelaton.png',
  qrNote: 'Για το γραφείο, για τον φάκελο ή για ένα email χωρίς σύνδεσμο.',
  message: 'Το έτοιμο μήνυμα',
  messageCopy: 'Αντιγραφή μηνύματος',
  messageCopied: 'Το μήνυμα αντιγράφηκε',
  /** Τι γράφει η σελίδα του πελάτη για το γραφείο (lib/accountant/inviteFirm.ts). */
  firmShown: (name: string) => `Η σελίδα που ανοίγει ο πελάτης γράφει «Ο\u00A0λογιστής σου σε προσκαλεί» και από κάτω «${name}».`,
  firmHidden: 'Η σελίδα που ανοίγει ο πελάτης γράφει το όνομα του γραφείου μόλις αποδεχτεί τους όρους επεξεργασίας.',
  /**
   * Ο δρόμος του ενός πατήματος που ΥΠΑΡΧΕΙ ήδη: η πρόσκληση με email περιμένει
   * τη διεύθυνση και φαίνεται με «Αποδοχή» στην πρώτη οθόνη μόλις ο πελάτης
   * γραφτεί με αυτήν (AccountantInvites, `my_accountant_invites`).
   */
  pairTip: 'Για να μπει ο πελάτης στη λίστα με ένα πάτημα, στείλε του και πρόσκληση με email από την κάρτα από κάτω. Μόλις γραφτεί με την ίδια διεύθυνση, βλέπει «Αποδοχή» στην πρώτη οθόνη.',
  /** Η απάντηση των πελατών, από τα δικά του δεδομένα (σύσταση και προσκλήσεις). */
  results: 'Πώς πάνε οι προσκλήσεις',
  byLink: (joined: number, active: number) =>
    joined === 0 ? 'Με τον σύνδεσμο: καμία εγγραφή ακόμη.'
      : `Με τον σύνδεσμο: ${one(joined, '1 εγγραφή', `${joined} εγγραφές`)}, ${one(active, '1 με ακίνητο και έγγραφο', `${active} με ακίνητο και έγγραφο`)}.`,
  byEmail: (sent: number, accepted: number, waiting: number) =>
    sent === 0 ? 'Με email: καμία πρόσκληση ακόμη.'
      : `Με email: ${one(sent, '1 πρόσκληση', `${sent} προσκλήσεις`)}, ${one(accepted, '1 δεκτή', `${accepted} δεκτές`)}, ${one(waiting, '1 περιμένει', `${waiting} περιμένουν`)}.`,
  resultsNote: 'Ποιος γράφτηκε δεν φαίνεται: ο πελάτης μπαίνει στη λίστα όταν σου δώσει πρόσβαση.',
  failed: 'Ο σύνδεσμος δεν ετοιμάστηκε. Δοκίμασε ξανά σε λίγο.',
};

// Πόσες διευθύνσεις δέχεται η βάση στη μία φορά (`accountant_invite_clients`).
// Μόνο του, χωρίς εξαρτήσεις: το λέει και η σελίδα των λογιστών χωρίς να σέρνει
// το στρώμα δεδομένων ή να βαραίνει το κοινό κομμάτι των λόγων της χρέωσης
// (scripts/server-weight.mjs). Το lib/data/accountantInvites.ts το ξαναεξάγει.
export const INVITE_BATCH = 100;

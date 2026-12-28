// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΕΛΛΗΝΙΚΑ ΤΗΣ ΜΠΑΡΑΣ ΕΝΤΟΛΩΝ (⌘K)
// ─────────────────────────────────────────────────────────────────────────
// Ιδια κλειδιά με το `SHELL_EN.cmdk` (lib/i18n/en/app/shell.ts), ώστε η σελίδα
// να διαβάζει `E ? E.cmdk : CMD_EL` χωρίς διπλή γραφή ανά γραμμή. Οι λέξεις
// αναζήτησης (`CMD_KW`) δεν φαίνονται: ταιριάζουν ό,τι γράφει ο χρήστης,
// ελληνικά ή λατινικά, με την ενέργεια.
// ═══════════════════════════════════════════════════════════════════════════
import { ASSISTANT_NAME } from '@/lib/assistant/identity'

export const CMD_EL = {
  actionsGroup: 'Ενέργειες',
  propertiesGroup: 'Ακίνητα',
  tenantsGroup: 'Ενοικιαστές',
  expensesGroup: 'Δαπάνες',
  documentsGroup: 'Έγγραφα',
  deadlinesGroup: 'Προθεσμίες',
  contactsGroup: 'Επαφές',
  navGroup: 'Πλοήγηση',
  goHint: 'Μετάβαση',
  ask: `Ερώτηση στη ${ASSISTANT_NAME}`,
  scan: 'Σάρωση εγγράφου',
  collectRent: 'Είσπραξη ενοικίου',
  newExpense: 'Νέα δαπάνη',
  sendAccountant: 'Αποστολή στον λογιστή',
  sheet: 'Εισαγωγή ακινήτων από Excel',
  add: 'Προσθήκη ακινήτου',
  themeDark: 'Αλλαγή σε σκοτεινό θέμα',
  themeLight: 'Αλλαγή σε φωτεινό θέμα',
  language: 'Γλώσσα: English',
  signOut: 'Αποσύνδεση',
  expense: 'Δαπάνη',
  document: 'Έγγραφο',
}

export const CMD_KW = {
  ask: 'noa βοηθός assistant ρώτα',
  scan: 'scan σάρωσε φωτογραφία λογαριασμός απόδειξη',
  rent: 'enoikio misthoma rent πληρώθηκε',
  expense: 'dapani expense έξοδο',
  sheet: 'excel xlsx csv φύλλο πίνακας εισαγωγή ακίνητα ενοικιαστές μισθώσεις import spreadsheet',
  bulk: 'e9 enfia ανέβασμα πράξη μαζική εισαγωγή εκκαθαριστικό myaade pdf bulk import upload',
  accountant: 'logistis accountant φάκελος',
  add: 'new property add νέο',
  theme: 'theme dark light θέμα σκοτεινό φωτεινό',
  lang: 'language greek ellinika english αγγλικά γλώσσα',
  signout: 'logout sign out exit',
  tenant: 'enoikiastis μισθωτής',
}

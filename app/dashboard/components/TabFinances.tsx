'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΔΑΠΑΝΕΣ — δύο κουμπιά, όχι τρία.
//
// ΠΡΙΝ: [Λογαριασμοί] [Λοιπές δαπάνες] [Προϋπολογισμός] και πίσω από το πρώτο
// άλλες ΕΠΤΑ υποκαρτέλες. Ο ιδιοκτήτης που ήθελε να καταχωρήσει έναν λογαριασμό
// ρεύματος έκανε Δαπάνες, Λογαριασμοί, Ρεύμα και μόνο τότε έβλεπε πεδίο. Για
// έναν υδραυλικό πήγαινε αλλού, σε άλλη φόρμα, με άλλα πεδία, για το ίδιο
// ακριβώς πράγμα: χρήματα που έφυγαν.
//
// ΤΩΡΑ: [Δαπάνες] [Προϋπολογισμός].
// Ο λογαριασμός δεν είναι άλλο πράγμα από τη δαπάνη. Είναι δαπάνη που δεν την
// έχεις πληρώσει ακόμη.
//
// ΤΑ ΣΥΜΒΟΛΑΙΑ ΔΕΝ ΧΑΘΗΚΑΝ. Οι επτά υποκαρτέλες (Ρεύμα, Φυσικό αέριο,
// Κοινόχρηστα, Πάροχοι, Ασφάλεια, Υπηρεσίες) υπάρχουν ακέραιες πίσω από τον
// σύνδεσμο «Συμβόλαια και πάροχοι». Άλλαξε ο ρόλος τους, όχι το περιεχόμενο:
// έπαψαν να είναι σημείο καταχώρησης δαπάνης και έγιναν αυτό που πάντα ήταν,
// δηλαδή συμβόλαια και συγκρίσεις τιμών. Είναι σύνδεσμος και όχι κουμπί
// πλοήγησης επειδή τα συμβόλαια τα κοιτάς λίγες φορές τον χρόνο, ενώ τις
// δαπάνες κάθε φορά που μπαίνεις.
// ═══════════════════════════════════════════════════════════════════════════

import { navLabel } from '@/lib/nav/labels';
import { useEffect, useState } from 'react';
import { Btn, Segmented } from '@/components/Theme';
import { useTeamRight } from './useTeamRight';
import { Paper } from '@/components/Paper';
import ExpenseLedger from './ExpenseLedger';
import { useAppEn } from '@/lib/i18n/appEn';
import InboundInbox from './InboundInbox';
import dynamic from 'next/dynamic';
import { MYDATA_ON } from '@/lib/mydata/flag';
import { pendingAsk } from '@/lib/mydata/overview';

// Τα παραστατικά του myDATA (σημαία ως την απόφαση πακέτου): το κομμάτι
// κατεβαίνει μόνο όταν η σημαία είναι ανοιχτή, αλλιώς δεν υπάρχει καν.
const MydataInbox = MYDATA_ON ? dynamic(() => import('./MydataInbox'), { ssr: false }) : null;
// Η σύνδεση myDATA, μόνος ή μέσω λογιστή (7/12/2026), πάνω από τα «Από το myDATA».
const MydataConnect = MYDATA_ON ? dynamic(() => import('./MydataConnect'), { ssr: false }) : null;
import { BankLinkRow } from './BankLink';
import { bankLinkState } from '@/lib/bank/link';
import TabBills from './TabBills';
import { type LegalForm } from '@/lib/accounting/dossier';
import BillsBudget from './BillsBudget';
import type { LedgerFilter } from '@/lib/expenses/attention';
import { FIN_VIEWS } from '@/lib/facts/labels';

interface Props {
  propertyId: string; userId: string;
  /** Το όνομα του ακινήτου, για να λέει η ουρά των εισερχομένων πού γράφει. */
  propertyName?: string;
  /** Όλα τα ακίνητα: η ουρά φέρνει μηνύματα όλων και ο χρήστης διαλέγει πού γράφεται. */
  properties?: { id: string; name: string }[];
  profileType?: 'individual' | 'professional';
  /**
   * Η νομική μορφή, όπως δηλώθηκε στην υποδοχή. Ταξιδεύει ως εδώ για ΕΝΑ πράγμα:
   * ο τόπος παροχής των συνδρομών (ενδοκοινοτική λήψη, τρίτη χώρα) γεννά
   * υποχρέωση μόνο όταν ο λήπτης είναι υποκείμενος στον φόρο. Ο ιδιώτης
   * ιδιοκτήτης δεν έχει τίποτα να δηλώσει, οπότε δεν βλέπει τίποτα.
   */
  legalForm?: LegalForm;
  /** Αλλάζει όταν ζητείται η σύνδεση myDATA («Μόνος μου»): Δαπάνες, Εισερχόμενα, ανοιχτή φόρμα. */
  mydataNonce?: number;
  /** Το τελευταίο nonce που εξυπηρετήθηκε: η καρτέλα που ξαναστήνεται δεν ξανανοίγει. */
  handledMydataNonce?: number;
  onMydataHandled?: (nonce: number) => void;
  // ΤΟ `plan` ΕΦΥΓΕ. Δηλωνόταν ως «ορίζει τι εργαλεία βλέπει ο χρήστης μέσα στις
  // Δαπάνες» και δεν διαβαζόταν πουθενά μέσα στο σώμα: ένα prop που ταξίδευε από
  // το page.tsx ως εδώ για να μη χρησιμοποιηθεί ποτέ. Ο περιορισμός ανά πλάνο
  // ζει στο entitlements, όχι σε παράμετρο που κανείς δεν κοιτάζει.
  /** Ανοίγει το παράθυρο σάρωσης της εφαρμογής. */
  onScan?: () => void;
  /**
   * Ανοίγει ΚΑΤΕΥΘΕΙΑΝ τη φόρμα της δαπάνης (17/11/2026). Το «Νέα δαπάνη»
   * άνοιγε πρώτα τον επιλογέα «φωτογραφία, αρχείο ή χειροκίνητα» και μετά τη
   * φόρμα, η οποία όμως έχει ήδη στην κορυφή της τη ζώνη «Φωτογράφισε ή ανέβασε
   * αρχείο». Ένα παράθυρο και ένα πάτημα λιγότερα: 6 → 5 κλικ ως την
   * αποθήκευση.
   */
  onNewExpense?: () => void;
  openAddNonce?: number;
  /** Το τελευταίο αίτημα που άνοιξε ήδη φόρμα. Δες το ExpenseLedger. */
  handledAddNonce?: number;
  onAddHandled?: (nonce: number) => void;
}

type View = 'expenses' | 'budget';

// ── Η ΟΨΗ ΖΕΙ ΣΤΗ ΔΙΕΥΘΥΝΣΗ (13/11/2026) ──────────────────────────────────────
// Ηταν `useState('expenses')`: χωρίς σύνδεσμο και με επαναφορά σε κάθε
// επίσκεψη, οπότε ο Προϋπολογισμός ήθελε πάντα ένα πάτημα παραπάνω. Η καρτέλα
// ζει στο hash (useNavHistory)· η όψη μέσα της στο `?view=budget`, με
// replaceState, ώστε το «πίσω» να μη γεμίζει με αλλαγές όψης.
const readView = (): View => {
  if (typeof window === 'undefined') return 'expenses';
  try { return new URLSearchParams(window.location.search).get('view') === 'budget' ? 'budget' : 'expenses'; } catch { return 'expenses'; }
};
const writeView = (v: View) => {
  if (typeof window === 'undefined') return;
  try {
    const q = new URLSearchParams(window.location.search);
    if (v === 'budget') q.set('view', 'budget'); else q.delete('view');
    const s = q.toString();
    window.history.replaceState(window.history.state, '', window.location.pathname + (s ? `?${s}` : '') + window.location.hash);
  } catch { /* η όψη απλώς δεν θυμάται */ }
};

export default function TabFinances({
  propertyId, userId, propertyName, properties,
  profileType = 'individual', legalForm = 'individual', mydataNonce = 0, handledMydataNonce = 0, onMydataHandled, onScan, onNewExpense, openAddNonce, handledAddNonce, onAddHandled,
}: Props) {
  const [view, setViewState] = useState<View>(readView);
  // Τα αγγλικά των Δαπανών και το όνομα της καρτέλας, ή `null` στα ελληνικά.
  const E = useAppEn('expenses');
  const right = useTeamRight();
  const S = useAppEn('shell');
  const tabName = S ? S.nav.finances : navLabel('finances');
  const setView = (v: View) => { setViewState(v); writeView(v); };
  // Το φίλτρο με το οποίο ανοίγουν οι Δαπάνες από ένα τσιπ του Προϋπολογισμού.
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter | null>(null);
  const [contracts, setContracts] = useState(false);
  // ΤΟ ΚΑΘΟΛΙΚΟ ΞΑΝΑΔΙΑΒΑΖΕΙ ΟΤΑΝ ΜΠΕΙ ΓΡΑΜΜΗ ΑΠΟ ΤΑ ΕΙΣΕΡΧΟΜΕΝΑ. Χωρίς αυτό,
  // ο ιδιοκτήτης πατά «Καταχώρηση», η δαπάνη γράφεται και η λίστα από κάτω
  // συνεχίζει να μην τη δείχνει — δηλαδή μοιάζει να μην έγινε τίποτα.
  const [ledgerKey, setLedgerKey] = useState(0);
  // Τα «νέα» κάθε πηγής, για τη μία γραμμή «Εισερχόμενα · N νέα» του καθολικού.
  const [emailN, setEmailN] = useState(0);
  const [mydataN, setMydataN] = useState(0);
  // Γ1: όσα email μπήκαν μόνα τους. Δεν είναι «νέα», αλλά κρατούν τη γραμμή ορατή για την «Αναίρεση».
  const [emailAuto, setEmailAuto] = useState(0);
  // Η σύνδεση myDATA ζητήθηκε από αλλού: Δαπάνες, Εισερχόμενα ανοιχτά, «Μόνος μου».
  // Η κατάσταση αλλάζει στην απόδοση, όταν αλλάξει το nonce· το effect μόνο κυλά.
  // Μόνο νέο nonce ανοίγει (pendingAsk): επόμενη επίσκεψη στις Δαπάνες μένει ήσυχη.
  const [seenMydata, setSeenMydata] = useState(handledMydataNonce);
  const [mydataAsk, setMydataAsk] = useState(0);
  if (mydataNonce !== seenMydata) {
    setSeenMydata(mydataNonce);
    const ask = pendingAsk(mydataNonce, handledMydataNonce);
    setMydataAsk(ask);
    if (ask) { setContracts(false); setLedgerFilter(null); setViewState('expenses'); }
  }
  useEffect(() => {
    if (!mydataAsk) return;
    writeView('expenses');
    onMydataHandled?.(mydataAsk);
    const t = setTimeout(() => document.getElementById('mydata-connect')?.scrollIntoView({ block: 'start' }), 300);
    return () => clearTimeout(t);
  }, [mydataAsk, onMydataHandled]);

  const segs: { k: View; label: string }[] = [
    { k: 'expenses', label: tabName },
    { k: 'budget', label: E ? E.tabs.budget : FIN_VIEWS.budget },
  ];

  // ── ΕΝΑ ΣΤΟΙΧΕΙΟ ΕΛΕΓΧΟΥ, ΟΧΙ ΤΡΙΑ ─────────────────────────────────────────
  //
  // ΠΡΙΝ, σε μία σειρά, υπήρχαν ΤΡΕΙΣ διαφορετικές μεταχειρίσεις: γεμάτο μπλε
  // κουμπί, διάφανο κουμπί μέσα στο ίδιο πλαίσιο και υπογραμμισμένος σύνδεσμος
  // χωρίς ύψος που έπαιρνε δικό του τετράγωνο περίγραμμα στο πληκτρολόγιο. Τρία
  // σχήματα, δύο ύψη, δύο χρώματα, για την ίδια ακριβώς ενέργεια: αλλαγή όψης.
  //
  // ΤΩΡΑ όλα είναι τμήματα του ίδιου διακόπτη, με ένα ύψος και ένα σχήμα. Το
  // ΕΝΕΡΓΟ δεν είναι μπλε: είναι ανασηκωμένη επιφάνεια με έντονο κείμενο. Το
  // μπλε μένει ΜΟΝΟ για την κύρια ενέργεια της οθόνης, ώστε το μάτι να ξέρει
  // πάντα πού να πάει. Δύο μπλε σημεία στην ίδια οθόνη είναι κανένα.
  const tabs: { k: View | 'contracts'; label: string }[] = [
    ...segs.map(s => ({ k: s.k as View | 'contracts', label: s.label })),
    { k: 'contracts', label: E ? E.tabs.contracts : FIN_VIEWS.contracts },
  ];
  const active: View | 'contracts' = contracts ? 'contracts' : view;
  // Η κύρια ενέργεια ζει στη σειρά των φίλτρων του καθολικού (ExpenseLedger, `newAction`).
  // Σε ακίνητο της ομάδας νέα δαπάνη γράφει μόνο ο ιδιοκτήτης.
  const newExpense = (onNewExpense ?? onScan) && right === 'own'
    ? <Btn variant="primary" size="lg" className="fin-new" onClick={onNewExpense ?? onScan}>{E ? E.newExpense : 'Νέα δαπάνη'}</Btn>
    : null;

  return (
    <Paper flatCards>
      {/* ── ΕΝΑ h1 ΑΝΑ ΟΨΗ, ΑΠΟ ΤΗΝ ΙΔΙΑ ΤΗΝ ΟΨΗ ─────────────────────────────
          Εδώ καθόταν ένα κρυφό `<h1>Δαπάνες</h1>` για όλες τις όψεις. Στις
          Δαπάνες έβγαινε ΔΙΠΛΟ (το `PageTitle` του καθολικού έχει ήδη h1) και
          στον Προϋπολογισμό η σελίδα ανακοινωνόταν «Δαπάνες» πάνω από το
          «Προϋπολογισμός». Τώρα κάθε όψη έχει τον δικό της ορατό τίτλο:
          Δαπάνες, Προϋπολογισμός, Συμβόλαια. */}
      {/* ═══ Η ΚΥΡΙΑ ΕΝΕΡΓΕΙΑ ΕΙΝΑΙ ΠΑΝΤΑ ΟΡΑΤΗ ═══════════════
          Η σάρωση ζούσε ΜΟΝΟ μέσα στην κενή κατάσταση, δηλαδή εξαφανιζόταν τη
          στιγμή που καταχωρούνταν η πρώτη δαπάνη: ακριβώς τότε που ο χρήστης
          αρχίζει να τη χρειάζεται κάθε μήνα. Και όσο φαινόταν, καθόταν
          κεντραρισμένη στη μέση της οθόνης, τρίτη στοίχιση κάτω από αριστερά
          στοιχισμένες καρτέλες και αριστερά στοιχισμένη γραμμή τράπεζας.

          Τώρα κάθεται στην κεφαλίδα «Δαπάνες» (πιο κάτω), στη δεξιά άκρη όπου
          η εφαρμογή βάζει παντού την κύρια ενέργεια. Είναι ορατή πάντα, με ή
          χωρίς δαπάνες. */}
      <div className="ds-head fin-head">
      {/* ΤΟ ΚΟΙΝΟ `Segmented` (αξιολόγηση «πιο απλό», 29/11/2026), όχι χειροποίητη
          ράγα: ίδια όψη με κάθε άλλη επιλογή όψης της εφαρμογής. ΕΙΝΑΙ ΚΑΙ Ο
          ΤΙΤΛΟΣ: το ορατό «Δαπάνες» από κάτω έλεγε δεύτερη φορά την ίδια λέξη,
          οπότε το h1 μένει μόνο για τον αναγνώστη οθόνης. */}
      {/* Κυλά οριζόντια αντί να βγει έξω: στα 320 οι τρεις λέξεις δεν χωρούν. */}
      <div className="fin-rail-box" style={{ maxWidth: '100%', overflowX: 'auto' }}>
        <Segmented<View | 'contracts'> className="fin-rail" label={tabName} value={active}
          onChange={k => { if (k === 'contracts') { setContracts(true); } else { setContracts(false); setLedgerFilter(null); setView(k); } }}
          options={tabs.map(t => ({ value: t.k, label: t.label }))} />
      </div>
        {/* Η σάρωση αφορά ΜΟΝΟ τις δαπάνες. Στον Προϋπολογισμό και στα
            Συμβόλαια δεν υπάρχει τίποτα να σαρωθεί, οπότε δεν προσφέρεται. */}
        {/* ΛΕΓΕΤΑΙ «ΝΕΑ ΔΑΠΑΝΗ», ΓΙΑΤΙ ΑΥΤΟ ΚΑΝΕΙ. Το «Σάρωσε δαπάνη» υπόσχεται
            ΕΝΑΝ δρόμο, τη φωτογραφία, ενώ πίσω του ανοίγει οθόνη με τέσσερις:
            φωτογραφία, αρχείο, τράπεζα και χειροκίνητη καταχώρηση. Οποιος δεν
            έχει χαρτί μπροστά του δεν θα πατούσε ποτέ κουμπί που λέει «σάρωσε»
            και θα έψαχνε άλλο, που δεν υπάρχει. */}
      </div>

      {/* Ο ΤΙΤΛΟΣ ΤΩΝ ΔΑΠΑΝΩΝ ΑΜΕΣΩΣ ΜΕΤΑ ΤΙΣ ΚΑΡΤΕΛΕΣ. Ζούσε μέσα στο
          καθολικό, το οποίο ερχόταν ΜΕΤΑ την ουρά των εισερχομένων και τη
          γραμμή της τράπεζας: ο τίτλος έπεφτε τρίτος, εφτακόσια εικονοστοιχεία
          κάτω. Οι άλλες δύο όψεις έχουν τον δικό τους τίτλο. */}
      {!contracts && view === 'expenses' && (
        // ΤΟ ΚΟΥΜΠΙ ΠΑΕΙ ΣΤΗΝ ΚΕΦΑΛΙΔΑ (02.11.2026). Καθόταν στη σειρά των
        // καρτελών· στο κινητό η σειρά τυλιγόταν και το «Νέα δαπάνη» έπεφτε
        // ΠΑΝΩ από τον τίτλο «Δαπάνες», δηλαδή η ενέργεια πριν από το όνομα της
        // οθόνης. Στο `right` της κεφαλίδας κάθεται όπως σε κάθε άλλη καρτέλα:
        // δεξιά του τίτλου στον υπολογιστή, κάτω από αυτόν στο κινητό.
        <h1 className="sr-only">{tabName}</h1>
      )}
      {contracts
        ? <TabBills propertyId={propertyId} userId={userId} legalForm={legalForm} />
        : view === 'expenses'
          // Η ΤΡΑΠΕΖΑ ΠΡΟΤΕΙΝΕΤΑΙ ΕΚΕΙ ΠΟΥ ΓΕΝΝΙΕΤΑΙ Η ΑΠΟΡΙΑ. Ο χρήστης
          // κοιτάζει τι έχει καταχωρήσει και σκέφτεται «πρέπει να τα περνάω ένα
          // ένα;». Μία γραμμή, όχι κάρτα: η κάρτα θα έπαιρνε τη θέση αυτού που
          // ήρθε να δει.
          // Η ΣΕΙΡΑ ΕΙΝΑΙ Η ΙΕΡΑΡΧΙΑ: τίτλος, τα τρία νούμερα, μετά τα
          // εισερχόμενα. Η γραμμή της τράπεζας εμφανίζεται μόνο όταν η σύνδεση
          // είναι ανοιχτή· ως τότε θα ήταν υπόσχεση στην πιο ακριβή θέση.
          ? <ExpenseLedger reloadNonce={ledgerKey} inboxAlways={bankLinkState() === 'open' || emailAuto > 0 || MYDATA_ON} propertyId={propertyId} userId={userId} onScan={onScan} openAddNonce={openAddNonce} handledAddNonce={handledAddNonce} onAddHandled={onAddHandled}
              filter={ledgerFilter} onFilterChange={setLedgerFilter} inboxCount={emailN + mydataN} inboxOpenKey={mydataAsk} newAction={newExpense}
              inbox={<>
                <InboundInbox propertyId={propertyId} userId={userId} propertyName={propertyName} properties={properties}
                  onFiled={() => setLedgerKey(k => k + 1)} onCount={setEmailN} onAuto={setEmailAuto} />
                {/* ΑΝΟΙΧΤΗ ΦΟΡΜΑ, ΟΧΙ ΚΟΥΜΠΙ ΠΟΥ ΑΝΟΙΓΕΙ ΦΟΡΜΑ (10/12/2026). Οποιος ανοίγει τα
                    Εισερχόμενα χωρίς συνδεδεμένο myDATA βρίσκει κατευθείαν τα πεδία· το
                    «Σύνδεση» της κάρτας ήταν ένα πάτημα που δεν ρωτούσε τίποτα. Από τις
                    Ρυθμίσεις («Μόνος μου») ανοίγει και στη σωστή διαδρομή. */}
                {MydataConnect && <div id="mydata-connect"><MydataConnect key={mydataAsk} userId={userId} onFetched={() => setLedgerKey(k => k + 1)} defaultOpen defaultPath={mydataAsk > 0 ? 'self' : undefined} /></div>}
                {MydataInbox && <MydataInbox propertyId={propertyId} userId={userId} properties={properties}
                  onFiled={() => setLedgerKey(k => k + 1)} onCount={setMydataN} />}
                <BankLinkRow />
              </>} />
          // Η «Νέα δαπάνη» και στον Προϋπολογισμό: ίδια φόρμα, ίδια θέση. Η
          // φόρμα ζει στις Δαπάνες, οπότε η όψη αλλάζει πρώτα.
          : <BillsBudget propertyId={propertyId} userId={userId} profileType={profileType}
              onScan={onNewExpense ? () => { setView('expenses'); onNewExpense(); } : onScan}
              onOpenLedger={f => { setLedgerFilter(f); setView('expenses'); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); }}
              onOpenContracts={() => { setContracts(true); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); }} />}
    </Paper>
  );
}

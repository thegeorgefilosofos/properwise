'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΣΥΜΒΟΛΑΙΑ ΚΑΙ ΠΑΡΟΧΟΙ — και ΜΟΝΟ αυτά.
//
// ΤΙ ΥΠΗΡΧΕ ΕΔΩ ΚΑΙ ΕΦΥΓΕ. Μια δεύτερη ολόκληρη οθόνη δαπανών
// (BillsDashboard): δική της φόρμα καταχώρησης λογαριασμού, δική της λίστα με
// σήμανση πληρωμής και διαγραφή, δικά της τρία γραφήματα, δικός της «Ετήσιος
// Απολογισμός». Καθένα από αυτά υπήρχε ήδη αλλού:
//   · η φόρμα και η λίστα, στις «Δαπάνες» (ExpenseLedger)
//   · τα γραφήματα και η πρόβλεψη έτους, στον «Προϋπολογισμό» (BillsBudget)
// Δηλαδή ο ιδιοκτήτης είχε ΔΥΟ φόρμες με διαφορετικά πεδία για το ίδιο ευρώ,
// δύο λίστες που έδειχναν τα ίδια νούμερα αλλιώς και τρία σημεία να ρωτήσει
// «πόσο ξόδεψα φέτος» με τρεις πιθανές απαντήσεις.
//
// Η αρχή ήταν ήδη γραμμένη στο TabFinances και απλώς δεν είχε εφαρμοστεί ως το
// τέλος: «ο λογαριασμός δεν είναι άλλο πράγμα από τη δαπάνη — είναι δαπάνη που
// δεν την έχεις πληρώσει ακόμη» και «τα έξι εργαλεία έπαψαν να είναι σημείο
// καταχώρησης και έγιναν αυτό που πάντα ήταν, δηλαδή συμβόλαια και συγκρίσεις».
//
// ΤΙ ΜΕΝΕΙ: πόσο τρέχουν τα πάγια τον μήνα (το νούμερο πάνω στο οποίο πατά κάθε
// σύγκριση), η ειδοποίηση όταν πληρώνεις παραπάνω από ό,τι χρειάζεται και τα
// έξι εργαλεία ανά κατηγορία. Χωρίς πτυσσόμενο «Περισσότερα»: όταν δεν υπάρχει
// τίποτα μπροστά του, ένα «Περισσότερα» είναι απλώς ένα κλικ πριν το μοναδικό
// περιεχόμενο της οθόνης.
//
// ΠΟΥ ΠΗΓΕ Ο ΔΙΑΜΟΙΡΑΣΜΟΣ. Το «Ποιος πληρώνει / μερίδιό μου» ήταν το μόνο
// γνήσια μοναδικό της παλιάς φόρμας — και το διάβαζε όλη η εφαρμογή ενώ το
// έγραφε μόνο εκείνη. Ζει τώρα στη φόρμα των «Δαπανών», με τα υπόλοιπα πεδία.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useRef, useCallback } from 'react';
import { Zap, Flame, Droplet, Wifi, ShieldCheck, Building2, Repeat, Landmark, Plus, type LucideIcon } from 'lucide-react';
import { FIXED_MONTHLY_LABEL, FIN_VIEWS } from '@/lib/facts/labels';
import { createClient } from '@/lib/supabase/client';
import * as expenseStore from '@/lib/data/expenses'
import * as billStore from '@/lib/data/bills'
import { T, fe, fixedCols, Skeleton, Btn, ChipToggle, PageTitle } from '@/components/Theme';
import { mergeLedger, type LedgerEntry } from '@/lib/expenses/ledger';
import { cadenceLabel } from '@/lib/expenses/expected';
import { fixedCostsOf, UNCONTRACTED_WORDS as UW, type UncontractedCharge } from '@/lib/billing/budget';
import { CONTRACT_CHIP, CONTRACT_EMPTY_HINT, CONTRACT_LABEL, type ContractCard, type ContractKind } from '@/lib/contracts/overview';

// ── Static imports, all components must be static for Next.js App Router ────
import BillsElectricity  from './BillsElectricity';
import BillsGas          from './BillsGas';
import BillsCommon       from './BillsCommon';
import BillsProviders    from './BillsProviders';
import BillsInsurance    from './BillsInsurance';
import { type LegalForm } from '@/lib/accounting/dossier';
import BillsServices     from './BillsServices';
import ExpenseSwitchAlert from './ExpenseSwitchAlert';
import { useLoad } from '@/app/hooks/useLoad';
import { notifyError } from '@/components/Toast';
import { useAppEn } from '@/lib/i18n/appEn';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Props {
  propertyId:       string;
  userId:           string;
  /** Βλ. TabFinances: κρίνει αν οι συνδρομές ρωτούν χώρα παρόχου. */
  legalForm?:       LegalForm;
}

interface StripData {
  /**
   * Ο μέσος μήνας σε πάγια, ΜΕΤΡΗΜΕΝΟΣ. `null` όταν το ιστορικό δεν φτάνει.
   *
   * Ήταν `sum(λογαριασμοί με recurring)` με ετικέτα «/ μήνα». Κάθε γραμμή του
   * `bills` όμως είναι ΜΙΑ ΠΕΡΙΟΔΟΣ — ο χρήστης διαλέγει «Ιούλιος 2026» — και το
   * `recurring` είναι χαρακτηρισμός («Πάγιο» απέναντι σε «Εφάπαξ»), όχι
   * πρόγραμμα. Δώδεκα λογαριασμοί ΔΕΗ των 100€ έδειχναν «1.200€ / μήνα».
   */
  recurringPerMonth: number | null;
  /** Οι κάρτες συμβολαίων, υπολογισμένες από το ίδιο ιστορικό. */
  cards: ContractCard[];
  // ΤΑ ΑΛΛΑ ΤΡΙΑ ΕΦΥΓΑΝ ΜΑΖΙ ΜΕ ΤΗ ΛΙΣΤΑ. Ο μετρητής ληξιπρόθεσμων έδειχνε προς
  // μια λίστα που δεν υπάρχει πια σε αυτή την οθόνη — ένα σήμα που δεν οδηγεί
  // πουθενά είναι χειρότερο από κανένα σήμα. Το όνομα ενοικιαστή δεν είχε ποτέ
  // σχέση με τα συμβόλαια παρόχων και η ώρα τελευταίας ανάγνωσης απαντούσε σε
  // ερώτηση που δεν έκανε κανείς. Μένει το ΕΝΑ νούμερο πάνω στο οποίο πατά κάθε
  // σύγκριση τιμολογίου: πόσο τρέχουν τα πάγια τον μήνα.
  /** Επαναλαμβανόμενες χρεώσεις χωρίς κατηγορία συμβολαίου (`fixedCostsOf`). */
  uncontracted: UncontractedCharge[];
}

// ΤΟ ΔΕΥΤΕΡΟ ΣΥΝΟΛΟ ΟΝΟΜΑΤΩΝ ΕΦΥΓΕ. Ο πίνακας `TOOLS` κρατούσε έξι δικές του
// ετικέτες («Πάροχοι», «Ασφάλεια και συνδρομές», «Υπηρεσίες») δίπλα στις οκτώ
// του `CONTRACT_LABEL` — και οι δύο κατάλογοι έδειχναν τα ίδια πράγματα με
// άλλα λόγια. Δύο ονόματα για ένα πράγμα δεν είναι ευελιξία· είναι η αιτία που
// η κεφαλίδα του πάνελ διαφωνούσε με την κάρτα που μόλις πάτησες.
//
// Το εικονίδιο της κεφαλίδας έφυγε μαζί: η κάρτα από πάνω δεν έχει εικονίδιο,
// άρα δεν το αναγνώριζε κανείς ως τη συνέχειά της.

// ─── Η κάρτα ενός συμβολαίου ──────────────────────────────────────────────────
/**
 * ΕΝΑ ΕΙΚΟΝΙΔΙΟ ΑΝΑ ΚΑΤΗΓΟΡΙΑ (17/11/2026). Οκτώ γκρι κουτιά με τίτλο ήταν
 * οκτώ ίδια ορθογώνια: το μάτι έπρεπε να διαβάσει λέξεις για να βρει το νερό.
 * Το εικονίδιο βρίσκει την κατηγορία πριν από τη λέξη.
 */
const KIND_ICON: Record<ContractKind, LucideIcon> = {
  electricity: Zap, gas: Flame, water: Droplet, internet: Wifi,
  insurance: ShieldCheck, common: Building2, subscriptions: Repeat, services: Landmark,
};

/**
 * ΕΝΑ ΣΧΗΜΑ, ΔΥΟ ΚΑΤΑΣΤΑΣΕΙΣ. Η γνωστή και η άγνωστη κατηγορία έχουν το ΙΔΙΟ
 * ύψος και την ίδια στοίβα (εικονίδιο, τίτλος, ποσό, γραμμή περιγραφής): αλλιώς
 * το πλέγμα «χοροπηδά» ανάλογα με το τι έχει καταχωρήσει ο χρήστης.
 *
 * Η ΓΝΩΣΤΗ ΕΙΝΑΙ ΚΑΡΤΑ, Η ΑΓΝΩΣΤΗ ΘΕΣΗ (17/11/2026). Ηταν και οι δύο ίδιο γκρι
 * κουτί, οπότε ό,τι πληρώνεις και ό,τι λείπει διαβάζονταν ίδια. Τώρα η γνωστή
 * κάθεται σε επιφάνεια κάρτας με εικονίδιο στο απαλό χρώμα του PROPERWISE και η
 * άγνωστη σε διακεκομμένο περίγραμμα, με ουδέτερο εικονίδιο και «+».
 *
 * ΤΟ ΑΓΝΩΣΤΟ ΔΕΝ ΓΡΑΦΕΤΑΙ ΜΗΔΕΝ. Ένα «0,00€» στο αέριο σημαίνει «δεν πληρώνω
 * αέριο», ενώ η αλήθεια είναι «δεν ξέρω ακόμη». Η κενή κάρτα λέει τι λείπει και
 * πώς μπαίνει.
 */
/**
 * Στήλες για τις κάρτες με ποσό: πλήθος που διαιρεί τις κάρτες, ώστε καμία σειρά
 * να μη μένει μισή. Με όλες τις οκτώ ήταν πάντα τέσσερις· τώρα οι άδειες
 * κατηγορίες φεύγουν στη σειρά «Πρόσθεσε» και οι κάρτες είναι από μία ως οκτώ.
 */
const knownCols = (k: number): number => (k <= 5 ? Math.max(k, 1) : k === 6 ? 3 : 4);

function ContractTile({ card, active, onOpen }: { card: ContractCard; active: boolean; onOpen: () => void }) {
  const C = useAppEn('contracts');
  const period = card.everyMonths === 1 ? '' : cadenceLabel(card.everyMonths);
  // «ΚΑΘΕ ΔΙΜΗΝΟ · ΑΠΟ 5 ΛΟΓΑΡΙΑΣΜΟΥΣ» ΠΑΕΙ ΣΤΗΝ ΕΞΗΓΗΣΗ («πιο απλό», 29/11/2026).
  // Ορατός μένει μόνο ο πάροχος· το πώς βγήκε το ποσό το λέει το `title` και ο
  // αναγνώστης οθόνης. Κουμπί μέσα στο κουμπί της κάρτας (ⓘ) δεν επιτρέπεται.
  const how = !card.known ? '' : C ? C.how(card.everyMonths, card.occurrences)
    : [period, `από ${card.occurrences} ${card.occurrences === 1 ? 'λογαριασμό' : 'λογαριασμούς'}`].filter(Boolean).join(' · ');
  const meta = card.known ? (card.provider ?? '') : (C ? C.emptyHint[card.kind] : CONTRACT_EMPTY_HINT[card.kind]);
  const Icon = KIND_ICON[card.kind];

  return (
    <button type="button" onClick={onOpen} aria-pressed={active} title={how || undefined}
      className="ct-tile" data-known={card.known ? '' : undefined}>
      <span className="ct-tile-top">
        <span className="ct-tile-ico"><Icon size={17} aria-hidden="true" /></span>
        <span className="ct-tile-label">{C ? C.label[card.kind] : card.label}</span>
        {!card.known && <Plus size={16} aria-hidden="true" className="ct-tile-add" />}
      </span>
      {/* Ο τίτλος δεν μοιράζεται ποτέ γραμμή με το ποσό: «Σταθερό και
          internet» δεν χωρά δίπλα σε «4,98€» και τυλιγόταν γύρω του. Το ποσό
          είναι ΑΝΑ ΜΗΝΑ και το λέει, αλλιώς «34,50€» πάνω από «κάθε δίμηνο»
          διαβαζόταν ως το ποσό του διμήνου. */}
      {card.monthly !== null && (
        <span className="ct-tile-amount">
          <span className="ct-tile-num">{fe(card.monthly)}</span>
          <span className="ct-tile-unit">{C ? C.perMonth : 'τον μήνα'}</span>
        </span>
      )}
      {meta && <span className="ct-tile-meta">{meta}</span>}
      {how && <span className="sr-only">{how}</span>}
    </button>
  );
}

export default function TabBills({
  propertyId, userId, legalForm = 'individual',
}: Props) {
  const supabase   = createClient();
  const C          = useAppEn('contracts');
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const toolsRef   = useRef<HTMLDivElement | null>(null);

  const [tool,       setTool]       = useState<ContractKind | null>(null);
  const [strip,      setStrip]      = useState<StripData>({ recurringPerMonth: null, cards: [], uncontracted: [] });
  // Το `strip` ξεκινά με μηδενικά, οπότε η κεφαλίδα δεν έδειχνε κανένα chip και
  // μετά τα chips εμφανίζονταν μονομιάς και έσπρωχναν τη γραμμή. Δύο σκελετοί
  // κρατούν τη θέση τους όσο τρέχουν τα παράλληλα ερωτήματα.
  const [stripLoading, setStripLoading] = useState(true);

  const loadStrip = useCallback(async () => {
    if (!propertyId) return;
    try {
      // Οι δαπάνες χρειάζονται για να μη μετρηθεί δύο φορές ο πληρωμένος πάγιος:
      // ο λογαριασμός είναι το πρόγραμμα, η δαπάνη το γεγονός, δεμένα με bill_id.
      const [bills, rows] = await Promise.all([
        billStore.ofProperty(supabase, propertyId, billStore.LEDGER_COLUMNS, userId),
        expenseStore.ledger(supabase, propertyId),
      ]);

      const { entries } = mergeLedger(bills as never[], rows as never[]);
      // ΕΝΑ ΝΟΥΜΕΡΟ ΜΕ ΤΟΝ ΠΡΟΫΠΟΛΟΓΙΣΜΟ: ίδια συνάρτηση, ίδιο άθροισμα.
      const fixed = fixedCostsOf(entries as LedgerEntry[], new Date());
      const cards = fixed.cards;
      // Το σύνολο βγαίνει από τις ΙΔΙΕΣ κάρτες που βλέπει ο χρήστης. Πριν, το
      // νούμερο της κεφαλίδας ερχόταν από άλλη συνάρτηση (`recurringMonthly`)
      // και μπορούσε να μη συμφωνεί με το άθροισμα των γραμμών από κάτω — δύο
      // απαντήσεις στην ίδια ερώτηση, στην ίδια οθόνη.
      setStrip({ recurringPerMonth: fixed.perMonth || null, cards, uncontracted: fixed.uncontracted });
    } catch (e) {
      // Οχι κενή λωρίδα σαν να μην υπάρχουν πάγια: λέμε ότι δεν διαβάστηκαν.
      console.error('[TabBills] λωρίδα παγίων:', e);
      notifyError(C ? C.loadFailed : 'Τα πάγια δεν φορτώθηκαν. Δοκίμασε ανανέωση.');
    } finally { setStripLoading(false); }
  }, [propertyId, supabase, userId, C]);

  useEffect(() => {
    if (!propertyId) return;
    let mounted = true;
    const ch = supabase
      .channel(`tabbills_${propertyId}`)
      .on('postgres_changes' as const, { event: '*', schema: 'public', table: 'bills', filter: `property_id=eq.${propertyId}` }, () => { if (mounted) loadStrip(); })
      .subscribe();
    channelRef.current = ch;
    return () => { mounted = false; supabase.removeChannel(ch); channelRef.current = null; };
  }, [propertyId, loadStrip, supabase]);

  // Η ΠΡΩΤΗ ΦΟΡΤΩΣΗ ΔΕΝ ΕΙΝΑΙ ΔΟΥΛΕΙΑ ΤΗΣ ΣΥΝΔΡΟΜΗΣ. Ηταν γραμμένη μέσα στο ίδιο
  // effect που ανοίγει το κανάλι realtime, δηλαδή δύο άσχετες δουλειές με ένα
  // σώμα: «φέρε τα δεδομένα» και «άκου τις αλλαγές». Χωριστά, η καθεμία λέει
  // τι κάνει και ο κανόνας των effect βλέπει τι πραγματικά συμβαίνει.
  useLoad(loadStrip);

  // Άνοιγμα εργαλείου από αλλού (π.χ. από την ειδοποίηση «πληρώνεις παραπάνω»).
  const openTool = useCallback((id: ContractKind) => {
    setTool(id);
    // Το requestAnimationFrame περιμένει να αποδοθεί το πάνελ πριν κυλήσει σε αυτό.
    requestAnimationFrame(() => toolsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  // Χωρίς propertyId δεν τρέχει κανένα ερώτημα, άρα δεν υπάρχει τίποτα να
  // περιμένει ο σκελετός. Παράγωγη τιμή, ώστε το effect να μην γράφει state.
  const showSkeleton = stripLoading && !!propertyId;


  return (
    <div style={{ fontFamily: T.font.sans, color: 'var(--text-primary)' }}>
      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.35} }`}</style>

      {/* ── Κεφαλίδα ─────────────────────────────────────────────────────
          Η ΜΟΝΗ ΟΘΟΝΗ ΧΩΡΙΣ ΕΠΙΚΕΦΑΛΙΔΑ. Ο τίτλος ήταν <div> με μικρά κεφαλαία:
          ο αναγνώστης οθόνης ανακοίνωνε τη σελίδα χωρίς όνομα και οπτικά
          έμοιαζε με ετικέτα ενότητας δίπλα στα μεγάλα «Δαπάνες» και
          «Προϋπολογισμός». Τώρα είναι το κοινό `PageTitle`, με το όνομα της
          καρτέλας που το ανοίγει. */}
      {/* Ο ΤΕΛΕΥΤΑΙΟΣ ΥΠΟΤΙΤΛΟΣ ΣΕΛΙΔΑΣ ΕΦΥΓΕ («πιο απλό», 29/11/2026): «Τι έχεις
          και τι πληρώνεις…». Ο τίτλος και οι κάρτες το λένε. */}
      <PageTitle title={C ? C.title : FIN_VIEWS.contracts}
        right={(showSkeleton || (strip.recurringPerMonth !== null && strip.recurringPerMonth > 0)) ? (
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {/* Η ΠΡΑΣΙΝΗ ΚΟΥΚΚΙΔΑ «LIVE» ΕΦΥΓΕ. Δεν ήταν πληροφορία του ιδιοκτήτη:
              ήταν η κατάσταση μιας σύνδεσης websocket, με αγγλική λέξη και με
              σημασιολογικό πράσινο, μόνιμα στην κορυφή της οθόνης. Ό,τι έχει να
              πει μια χαμένη σύνδεση το λέει η ίδια η οθόνη όταν τα νούμερα δεν
              ανανεώνονται — και τότε αρκεί η ανανέωση της σελίδας. */}
          {showSkeleton
            ? <Skeleton w={110} h={24} r={T.radius.pill} />
            : strip.recurringPerMonth !== null && strip.recurringPerMonth > 0 && (
              // ΚΕΙΜΕΝΟ, ΟΧΙ ΧΑΠΙ (αξιολόγηση 2, Μ7): ως γεμάτο χάπι έμοιαζε με
              // κουμπί που δεν πατιέται. Το όνομα είναι το ίδιο με την Επισκόπηση.
              <span className="ct-total" title={C ? C.totalTitle : 'Το άθροισμα των καρτών από κάτω. Κάθε κατηγορία μετριέται από το ιστορικό της με διάμεσο και ο διμηνιαίος λογαριασμός μοιράζεται στους μήνες του. Κατηγορία χωρίς αρκετό ιστορικό δεν μπαίνει στο άθροισμα.'}>
                <Repeat size={14} aria-hidden="true" />
                <span>{C ? C.fixedMonthly : FIXED_MONTHLY_LABEL}</span>
                <strong>{fe(strip.recurringPerMonth)}</strong>
              </span>
            )}
        </div>
        ) : undefined} />

      {/* ── «Πληρώνεις παραπάνω» — μόνο όταν υπάρχει πραγματική διαφορά ── */}
      <ExpenseSwitchAlert propertyId={propertyId} userId={userId} onOpen={openTool} />

      {/* ── ΟΙ ΚΑΡΤΕΣ: Η ΑΠΑΝΤΗΣΗ ΠΡΙΝ ΤΗΝ ΕΡΩΤΗΣΗ ────────────────────────
          ΠΡΙΝ: έξι κλειστά chips και η γραμμή «Διάλεξε κατηγορία για να δεις το
          συμβόλαιό σου». Τρία κλικ και άδεια οθόνη πριν ο ιδιοκτήτης δει
          οτιδήποτε δικό του — και πίσω από κάθε chip ένα πάνελ εκατοντάδων
          γραμμών με καταλόγους της αγοράς.

          Η ιεραρχία ήταν ανάποδη. Κανείς δεν ανοίγει τα Συμβόλαια για να
          μελετήσει την αγορά· τα ανοίγει για να θυμηθεί τι έχει και πόσο του
          κοστίζει. Η αγορά είναι η ΔΕΥΤΕΡΗ ερώτηση και μόνο για όποιον τη
          ρωτήσει: ζει ακέραιη ένα κλικ πιο μέσα. */}
      {/* ΟΚΤΩ ΚΑΡΤΕΣ ΘΕΛΟΥΝ ΣΤΗΛΕΣ ΠΟΥ ΔΙΑΙΡΟΥΝ ΤΟ ΟΚΤΩ. Το `auto-fill` έδινε όσες
          χωρούσαν: στα 1.440 έβγαζε πέντε, δηλαδή 5+3, με τρεις κάρτες στη
          δεύτερη σειρά και κενό δίπλα τους όσο δύο. Τέσσερις στήλες δίνουν 4+4,
          δύο δίνουν 2+2+2+2: καμία σειρά μισή, σε κανένα πλάτος. */}
      {/* ΟΙ ΑΔΕΙΕΣ ΚΑΤΗΓΟΡΙΕΣ ΣΕ ΜΙΑ ΓΡΑΜΜΗ (αξιολόγηση 2, Μ7). Πέντε διακεκομμένες
          κάρτες με δύο σειρές οδηγιών η καθεμία έπιαναν τη μισή οθόνη στα 390,
          για πράγματα που ο ιδιοκτήτης δεν έχει. Κάρτα παίρνει ό,τι έχει ποσό· τα
          άλλα γίνονται κουμπιά «Πρόσθεσε», με την οδηγία στο `title`. */}
      <div ref={toolsRef}>
        {showSkeleton ? (
          <div {...fixedCols(4, 10, 'stretch')}>
            {[0, 1, 2, 3].map(i => <Skeleton key={i} h={128} r={T.radius.card} />)}
          </div>
        ) : (<>
          {strip.cards.some(c => c.known) && (
            <div {...fixedCols(knownCols(strip.cards.filter(c => c.known).length), 10, 'stretch')}>
              {strip.cards.filter(c => c.known).map(c => (
                <ContractTile key={c.kind} card={c} active={tool === c.kind}
                  onOpen={() => openTool(c.kind)} />
              ))}
            </div>
          )}
          {/* ΕΝΤΟΠΙΣΤΗΚΑΝ, ΧΩΡΙΣ ΣΥΜΒΟΛΑΙΟ: επαναλαμβανόμενες χρεώσεις που δεν
              αντιστοιχούν σε κατηγορία συμβολαίου. Δεν μπαίνουν στο άθροισμα·
              ένα πάτημα ανοίγει τη φόρμα των υπηρεσιών. */}
          {strip.uncontracted.length > 0 && (
            <ul className="ct-unc" aria-label={C ? C.uncontractedGroup : UW.group}>
              {strip.uncontracted.slice(0, 5).map(u => (
                <li key={u.key} className="ct-unc-row">
                  <span style={{ minWidth: 0 }}>
                    <span className="ct-unc-name">{u.label}</span>
                    <span className="ct-unc-meta">{fe(u.monthly)} {C ? C.perMonth : UW.perMonth} · {C ? C.uncontracted : UW.tag}</span>
                  </span>
                  <Btn variant="secondary" onClick={() => openTool('services')}>{C ? C.createContract : UW.create}</Btn>
                </li>
              ))}
            </ul>
          )}
          {strip.cards.some(c => !c.known) && (
            <div role="group" aria-label={C ? C.addGroup : 'Πρόσθεσε συμβόλαιο'} className="ct-add-row">
              <span className="ct-add-label">{C ? C.add : 'Πρόσθεσε'}</span>
              {/* ΜΙΑ ΓΡΑΜΜΗ, ΚΑΤΑ ΣΗΜΑΣΙΑ (24/12/2026). Με τα πλήρη ονόματα οι οκτώ
                  έσπαγαν σε 5+3 με άνισο κενό στη δεύτερη σειρά. Το κουμπί λέει
                  μία λέξη (CONTRACT_CHIP)· το πλήρες όνομα είναι ο τίτλος του
                  πάνελ που ανοίγει και η οδηγία στο `title`. Σε στενή οθόνη η
                  σειρά κυλά οριζόντια αντί να τυλίγει. */}
              <div className="ct-add-chips">
                {strip.cards.filter(c => !c.known).map(c => (
                  <ChipToggle key={c.kind} on={tool === c.kind} onClick={() => openTool(c.kind)} title={`${C ? C.label[c.kind] : c.label}. ${C ? C.emptyHint[c.kind] : CONTRACT_EMPTY_HINT[c.kind]}`}>
                    <Plus size={14} aria-hidden="true" />{C ? C.chip[c.kind] : CONTRACT_CHIP[c.kind]}
                  </ChipToggle>
                ))}
              </div>
            </div>
          )}
        </>)}
      </div>

      {tool && (
        <div style={{ marginTop: 16 }}>
          {/*

            ΤΟ ΟΝΟΜΑ ΤΗΣ ΚΑΡΤΑΣ ΚΑΙ ΤΟ ΟΝΟΜΑ ΤΟΥ ΠΑΝΕΛ ΗΤΑΝ ΔΙΑΦΟΡΕΤΙΚΑ.

            Επτά κάρτες οδηγούσαν σε έξι πάνελ και τα ονόματα δεν συνέπιπταν: πατούσες
            «Νερό» και άνοιγε «Πάροχοι», με internet, τηλεόραση, θέρμανση, συναγερμό και
            δημοτικά τέλη μπροστά σου· πατούσες «Συνδρομές» και άνοιγε «Ασφάλεια και
            συνδρομές», με το ασφαλιστήριο πρώτο. Ο χρήστης δεν έκανε λάθος: η οθόνη
            τού υποσχόταν ένα και του έδινε άλλο.

            Και μία ολόκληρη ενότητα δεν είχε κάρτα καθόλου. Ο υπολογιστής ΕΝΦΙΑ, το
            ιστορικό δημοτικών τελών και οι υπηρεσίες του ακινήτου ήταν το έβδομο πάνελ
            μιας αντιστοίχισης έξι θέσεων: δουλεύοντας εργαλείο, χωρίς πόρτα.

            Τώρα η αντιστοίχιση είναι ένα προς ένα. Κάθε κάρτα ανοίγει πάνελ με το ΙΔΙΟ
            όνομα και ΜΟΝΟ τα δικά της πεδία — αυτό είναι όλο το περιεχόμενο αυτού του
            χάρτη. Οι δύο περιπτώσεις που χρειάζονται δύο πάνελ τα δηλώνουν ρητά: η
            θέρμανση με το αέριο (ο ίδιος λογαριασμός ζεσταίνει το σπίτι), ο συναγερμός
            με τις συνδρομές (είναι μηνιαία συνδρομή σε εταιρεία, όχι πάροχος δικτύου).
 
          */}
          {/* Η κεφαλίδα λέει ΤΟ ΟΝΟΜΑ ΤΗΣ ΚΑΡΤΑΣ ΠΟΥ ΠΑΤΗΘΗΚΕ, από την ίδια
              πηγή με την κάρτα. Πριν διάβαζε ένα δεύτερο, δικό της λεξιλόγιο —
              και γι᾽ αυτό το «Νερό» άνοιγε «Πάροχοι». */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.sans, minWidth: 0 }}>{C ? C.label[tool] : CONTRACT_LABEL[tool]}</span>
            <Btn variant="secondary" onClick={() => setTool(null)}>
              {C ? C.close : 'Κλείσιμο'}
            </Btn>
          </div>
          <div style={{ background: 'var(--surface-raised)', border: '1px solid var(--border-raised)', borderRadius: T.radius.card, padding: T.sp.lg, boxShadow: 'var(--highlight-inset), var(--elev-1)' }}>
            {tool === 'electricity'   && <BillsElectricity propertyId={propertyId} userId={userId} onNavigateTab={t => openTool(t as ContractKind)}/>}
            {/* Ο ίδιος λογαριασμός ζεσταίνει το σπίτι: το αέριο και ο τρόπος
                θέρμανσης απαντούν στην ίδια ερώτηση και μπαίνουν μαζί. */}
            {tool === 'gas'           && (<>
              <BillsGas propertyId={propertyId} userId={userId}/>
              <BillsProviders propertyId={propertyId} userId={userId} only="heating"/>
            </>)}
            {tool === 'common'        && <BillsCommon    propertyId={propertyId} userId={userId}/>}
            {tool === 'water'         && <BillsProviders propertyId={propertyId} userId={userId} only="water"/>}
            {tool === 'internet'      && <BillsProviders propertyId={propertyId} userId={userId} only="internet"/>}
            {tool === 'insurance'     && <BillsInsurance propertyId={propertyId} userId={userId} only="insurance"/>}
            {/* Ο συναγερμός είναι μηνιαία συνδρομή σε εταιρεία, όχι πάροχος
                δικτύου: στέκει με τις υπόλοιπες συνδρομές. */}
            {tool === 'subscriptions' && (<>
              <BillsInsurance propertyId={propertyId} userId={userId} only="subscriptions" legalForm={legalForm}/>
              <BillsProviders propertyId={propertyId} userId={userId} only="security"/>
            </>)}
            {tool === 'services'      && <BillsServices  propertyId={propertyId} userId={userId}/>}
          </div>
        </div>
      )}
    </div>
  );
}

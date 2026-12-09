'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΧΡΕΙΑΖΕΤΑΙ ΤΩΡΑ — η πρώτη οθόνη της εφαρμογής.
// ─────────────────────────────────────────────────────────────────────────
// Αντικαθιστά, στην αρχική, το InsightsBoard, το ObligationsPanel και τη
// «Ρύθμιση ακινήτου» — τρεις κάρτες που έλεγαν εν μέρει τα ΙΔΙΑ πράγματα με
// διαφορετικά λόγια. Η συγχώνευση γίνεται στο `lib/home/agenda.ts`, με έλεγχο·
// εδώ μένει μόνο η εμφάνιση.
//
// ΓΙΑΤΙ ΞΑΝΑΓΡΑΦΤΗΚΕ
//
// Η προηγούμενη εκδοχή ήταν σωστή και βαρετή και το δεύτερο ακύρωνε το πρώτο:
//
//   · Η προθεσμία ήταν ΦΡΑΣΗ μέσα στη γραμμή («22 ημέρες πίσω», «σε 204
//     ημέρες»), σε 11,5px γκρι, με το ίδιο βάρος για όλα. Κάθε φράση είχε άλλο
//     μήκος, οπότε ο αριθμός καθόταν κάθε φορά αλλού και το μάτι δεν μπορούσε
//     να συγκρίνει κάθετα. Το εκπρόθεσμο δεν ξεχώριζε από το επτάμηνο.
//   · Η εξήγηση ήταν ΚΡΥΜΜΕΝΗ πίσω από κλικ. Σε οθόνη αφής δεν υπάρχει καν
//     υπόδειξη ότι υπάρχει κάτι να ανοίξει.
//   · Η μόνη «ζωντάνια» ήταν το χρώμα που εμφανιζόταν στο hover — δηλαδή
//     τίποτα σε κινητό και τίποτα πριν κουνήσεις τον δείκτη.
//
// ΤΙ ΑΛΛΑΞΕ
//
// Η προθεσμία έγινε ΣΤΗΛΗ: ο αριθμός σε δικό του, σταθερού πλάτους γκρίζωμα
// αριστερά, με ισοπλατή ψηφία και τη μονάδα από κάτω. Δέκα γραμμές στοιχίζονται
// σαν οικονομική κατάσταση και το «22» δίπλα στο «204» λέει μόνο του ποιο
// επείγει. Το `lib/home/agenda.ts` δίνει πλέον αριθμό και μονάδα ΧΩΡΙΣΤΑ
// (`dueParts`) ακριβώς γι' αυτό.
//
// Η εξήγηση φαίνεται χωρίς κλικ — αλλά μόνο όπου αλλάζει τι κάνεις: σε
// εκπρόθεσμο ή σε εκκρεμότητα χωρίς ημερομηνία. Για προθεσμία επτά μηνών ο
// τίτλος και ο αριθμός τα λένε όλα και οι πέντε επιπλέον σημειώσεις θα
// πρόσθεταν 250 εικονοστοιχεία στην πρώτη οθόνη της εφαρμογής.
//
// ΚΑΜΙΑ ΣΗΜΑΣΙΟΛΟΓΙΚΗ ΧΡΩΜΑΤΙΚΗ ΚΩΔΙΚΟΠΟΙΗΣΗ. Το επείγον λέγεται με ΘΕΣΗ (πρώτο),
// ΒΑΡΟΣ (εντονότερος αριθμός) και μια λεπτή κάθετη γραμμή στο χρώμα της μάρκας —
// όχι με κόκκινο. Το κόκκινο θα ήταν ετυμηγορία· η σειρά είναι πληροφορία.
// ═══════════════════════════════════════════════════════════════════════════

import { T, fe } from '@/components/Theme';
import { ListChecks } from 'lucide-react';
import { itemDue, overdueCount, ENFIA_IMPORT_TAB, type AgendaItem, type DueParts } from '@/lib/home/agenda';
import { openMyaadeImport } from './myaadeOpen';
import { doneLabel } from '@/lib/home/markDone';
import { useAppEn } from '@/lib/i18n/appEn';
import { navLabel } from '@/lib/nav/labels';

/** Ο τίτλος της λίστας. Σταθερά, γιατί τον αναφέρουν οδηγίες άλλων οθονών (guard-dangling-refs).
 *  «Εκκρεμότητες», όπως λέγονται παντού αλλού στην εφαρμογή (feedback χρήστη #1, 23/11/2026):
 *  ήταν «Τι χρειάζεται τώρα», δεύτερο όνομα για το ίδιο πράγμα. Από το μενού
 *  (lib/nav/labels.ts), ώστε η λίστα και η καρτέλα όπου οδηγεί να μη χωρίσουν ποτέ. */
const AGENDA_LABEL = navLabel('checklist');

export default function AgendaPanel({ items, onNavigate, incomplete = false, onDone }: {
  items: AgendaItem[];
  /** Πόσα υπάρχουν συνολικά. Δεν γράφεται στο κουμπί: η καρτέλα μετρά άλλο πράγμα (βλ. κάτω). */
  total: number;
  onNavigate: (tab: string) => void;
  /**
   * Δεν διαβάστηκαν όλες οι πηγές. Τότε το κενό δεν είναι «τίποτα»: είναι
   * «δεν ξέρουμε». Ως τις 08/10/2026 η αποτυχία έγραφε «Δεν εκκρεμεί τίποτα».
   */
  incomplete?: boolean;
  /**
   * «Πληρώθηκε» ή «Έγινε» από τη γραμμή, για όσες κλείνουν από εκεί (`doneLabel`).
   * Χωρίς αυτό η λίστα μένει όπως ήταν: η αναίρεση και η εγγραφή ζουν στον καλούντα.
   */
  onDone?: (it: AgendaItem) => void;
}) {
  // Τα αγγλικά της λίστας και τα ονόματα των καρτελών, ή `null` στα ελληνικά.
  const E = useAppEn('overview');
  const S = useAppEn('shell');
  const A = E?.agenda;
  const fmt = E ? E.f.fe : fe;
  /** Η στήλη του χρόνου στα αγγλικά: ίδιος αριθμός, αγγλικές λέξεις. */
  const due = (d: DueParts): DueParts => (!A ? d : {
    ...d,
    unit: d.value != null ? A.unit(d.value, d.overdue) : d.unit,
    word: d.word == null ? null : d.overdue && d.value == null ? A.now : d.word === 'αύριο' ? A.tomorrow : A.today,
  });
  /** Το όνομα της ενέργειας: η καρτέλα όπως τη λέει το μενού. */
  const actionLabel = (it: AgendaItem) => (S && A && it.action ? (S.nav[it.action.tab] ?? A.actions[it.action.tab] ?? it.action.label) : it.action?.label ?? '');
  const late = overdueCount(items);
  const dated = items.some(i => i.daysLeft != null);

  return (
    <div className={`agenda${dated ? '' : ' agenda--undated'}`} style={{ marginBottom: 20 }}>
      {/* Η κεφαλίδα ζει ΜΕΣΑ στην κάρτα: δύο ξεχωριστά στοιχεία (SecHdr από
          πάνω, κάρτα από κάτω) έσπαγαν τη συνοχή και πρόσθεταν 26px κενό. */}
      <div className="agenda-head">
        {/* Τίτλος ενότητας για τον αναγνώστη οθόνης· η εμφάνιση μένει ίδια. */}
        <h2 className="agenda-title"><ListChecks size={15} aria-hidden="true" className="section-ico" />{A ? A.title : AGENDA_LABEL}</h2>
        {/* ΠΛΗΘΟΣ ΜΟΝΟ ΟΤΑΝ ΚΑΤΙ ΕΧΕΙ ΛΗΞΕΙ (αξιολόγηση 2, Υ1 και Χ1). Το «5 κατά
            προτεραιότητα» μετρούσε τις γραμμές που φαίνονται ήδη από κάτω και,
            δίπλα στο «3» της καρτέλας με το ίδιο όνομα, διαβαζόταν ως αντίφαση.
            Το ληξιπρόθεσμο είναι είδηση· το πλήθος των γραμμών δεν είναι. */}
        {late > 0 && (
          <span className="agenda-count">
            {A ? A.late(late) : `${late} ${late === 1 ? 'ληξιπρόθεσμο' : 'ληξιπρόθεσμα'}`}
          </span>
        )}
      </div>

      {/* ═══ Η ΠΡΩΤΗ ΟΘΟΝΗ ΤΗΣ ΕΦΑΡΜΟΓΗΣ ΔΕΝ ΑΝΟΙΓΕΙ ΜΕ ΚΕΝΟ ΜΠΛΟΚ ═══════════
          Ηταν EmptyState με εικονίδιο, τίτλο «Δεν εκκρεμεί τίποτα» και υπόδειξη
          «Καμία προθεσμία δεν πλησιάζει και καμία εργασία δεν περιμένει
          ενέργεια»: δεκατρείς λέξεις που λένε ό,τι λένε οι τρεις του τίτλου, με
          δύο αρνήσεις. Και όλα αυτά μέσα σε κάρτα που έχει ήδη κεφαλίδα και
          κουμπί από κάτω, δηλαδή τέσσερα στοιχεία για να ανακοινωθεί το τίποτα.

          Ο τίτλος μόνος του είναι η πληροφορία. Μία γραμμή, στη ροή της κάρτας. */}
      {items.length === 0 ? (
        <p style={{ fontSize: 'var(--fs-base)', color: 'var(--text-tertiary)', margin: '4px 0 8px' }}>
          {A ? (incomplete ? A.noneIncomplete : A.none) : incomplete ? 'Δεν φορτώθηκαν όλες οι εκκρεμότητες.' : 'Δεν εκκρεμεί τίποτα.'}
        </p>
      ) : (
        <ul className="agenda-list">
          {items.map(it => {
            const d = due(itemDue(it));
            // ΟΛΗ Η ΓΡΑΜΜΗ ΕΙΝΑΙ Ο ΣΥΝΔΕΣΜΟΣ ΟΤΑΝ Ο ΜΟΝΟΣ ΔΡΟΜΟΣ ΕΙΝΑΙ ΤΟ ΗΜΕΡΟΛΟΓΙΟ
            // (κριτική σχεδίασης r3). Πέντε ίδια κουμπιά «Ημερολόγιο» γέμιζαν
            // μία στήλη και στα 1280×800 το δεύτερο καθόταν κάτω από το κουμπί
            // της Νόας. Τώρα η γραμμή πατιέται ολόκληρη (κουμπί που την
            // καλύπτει, με το όνομα της γραμμής) και δεξιά μένει ένα ήσυχο
            // βέλος. Κουμπί μένει μόνο όπου η ενέργεια είναι άλλη.
            const toCalendar = it.action?.tab === 'calendar';
            const done = onDone ? doneLabel(it.key) : null;
            return (
              <li key={it.key} className={`agenda-row${d.overdue ? ' is-late' : ''}${toCalendar ? ' agenda-row--link' : ''}`}>
                {/* Ο ΚΥΚΛΟΣ ΤΟΥ ΗΜΕΡΟΛΟΓΙΟΥ, ΟΧΙ ΚΟΥΜΠΙ ΜΕ ΚΕΙΜΕΝΟ (αξιολόγηση «πιο απλό»,
                    29/11/2026). Κάθε γραμμή είχε από κάτω ένα «Πληρώθηκε» ή «Έγινε»:
                    πέντε κουμπιά με λέξεις και γραμμές 120 εικονοστοιχείων στο
                    κινητό. Τώρα ένας κύκλος αριστερά, ίδιος με την κάρτα γεγονότος
                    του Ημερολογίου. Το όνομα της πράξης το ακούει ο αναγνώστης
                    οθόνης· η αναίρεση μένει ως έχει. */}
                {done && (
                  <button type="button" className="agenda-check" aria-label={`${done}: ${it.title}`} title={done} onClick={() => onDone!(it)}>
                    <span className="agenda-ring" aria-hidden="true">
                      <svg width={12} height={12} viewBox="0 0 12 12" fill="none"><path d="M2.5 6.3l2.2 2.2L9.5 3.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                  </button>
                )}
                {toCalendar && (
                  <button type="button" className="agenda-cover" aria-label={`${it.title}: ${actionLabel(it)}`} onClick={() => onNavigate('calendar')} />
                )}
                {/* Η ΣΤΗΛΗ ΤΟΥ ΧΡΟΝΟΥ. Σταθερό πλάτος ώστε οι αριθμοί όλων των
                    γραμμών να πέφτουν στον ίδιο άξονα, δεξιά στοιχισμένοι. */}
                <div className={`agenda-when${d.value == null && !d.word ? ' agenda-when--quiet' : ''}`} aria-hidden={false}>
                  {d.value != null ? (
                    <>
                      <span className="agenda-num">{d.value}</span>
                      <span className="agenda-unit">{d.unit}</span>
                    </>
                  ) : d.word ? (
                    <span className="agenda-word">{d.word}</span>
                  ) : (
                    // ΚΑΘΕ ΓΡΑΜΜΗ ΓΕΜΙΖΕΙ ΤΗ ΣΤΗΛΗ. Σε λίστα με μία προθεσμία οι
                    // υπόλοιπες γραμμές άφηναν κενό αριστερά και η πρώτη έμοιαζε
                    // με άλλο είδος γραμμής. Χωρίς ημερομηνία, το λέει.
                    <span className="agenda-word agenda-word--quiet">{A ? A.pending : 'εκκρεμεί'}</span>
                  )}
                </div>

                <div className="agenda-body">
                  <span className="agenda-item-title">{it.title}</span>
                  {/* ΜΙΑ ΓΡΑΜΜΗ ΑΝΑ ΕΚΚΡΕΜΟΤΗΤΑ, ΧΩΡΙΣ ΣΗΜΕΙΩΣΗ (αξιολόγηση σχεδίασης 3).
                      Η σημείωση φαινόταν στο εκπρόθεσμο και στο χωρίς ημερομηνία,
                      η προϋπόθεση της δόσης φόρου σε όλα: μία γραμμή στις πέντε
                      έβγαινε τριπλάσια σε ύψος. Ο τίτλος, ο χρόνος και το ποσό
                      λένε τι επείγει· η εξήγηση μένει στο γεγονός του Ημερολογίου
                      και στην καρτέλα όπου οδηγεί η γραμμή. */}
                </div>

                {/* ΠΟΣΟ ΚΑΙ ΕΝΕΡΓΕΙΑ ΣΤΗΝ ΙΔΙΑ ΘΕΣΗ ΣΕ ΚΑΘΕ ΓΡΑΜΜΗ. Η δόση ΕΝΦΙΑ
                    ερχόταν χωρίς ποσό και χωρίς κουμπί, ενώ οι γειτονικές είχαν
                    κουμπί: τρεις μορφές γραμμής σε μία λίστα πέντε γραμμών. */}
                {/* ΙΔΙΑ ΑΝΑΤΟΜΙΑ ΣΕ ΚΑΘΕ ΓΡΑΜΜΗ (αξιολόγηση 2, Μ11): ποσό αν υπάρχει,
                    βέλος αν η γραμμή ανοίγει. Η δόση ΕΝΦΙΑ με ποσό έχανε το βέλος
                    της, ενώ πατιόταν όπως οι υπόλοιπες. */}
                {/* ΕΝΑ ΠΑΤΗΜΑ ΓΙΑ ΤΗΝ ΠΙΟ ΣΥΧΝΗ ΚΙΝΗΣΗ (αξιολόγηση σχεδίασης 3). «Πλήρωσα
                    τη δόση» ήθελε τρία: γραμμή, εύρεση στο Ημερολόγιο, «Ολοκλήρωση».
                    Το κουμπί κάθεται πάνω από το κάλυμμα της γραμμής, οπότε το
                    υπόλοιπο της γραμμής ανοίγει ακόμη το Ημερολόγιο. */}
                {(it.amount || it.action) && (
                  <div className="agenda-side">
                    {it.amount && (
                      <span className="agenda-amt">
                        {fmt(it.amount.value)}
                        {it.amount.estimate && <span className="agenda-amt-note">{A ? A.estimate : 'εκτίμηση'}</span>}
                      </span>
                    )}
                    {it.action && !toCalendar && (
                      <button type="button" className="agenda-go" onClick={() => it.action!.tab === ENFIA_IMPORT_TAB ? openMyaadeImport() : onNavigate(it.action!.tab)}>
                        {actionLabel(it)}
                      </button>
                    )}
                    {toCalendar && (
                      <svg aria-hidden="true" className="agenda-chev" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {incomplete && items.length > 0 && (
        <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', margin: '4px 0 8px' }}>{A ? A.incomplete : 'Η λίστα μπορεί να μην είναι πλήρης.'}</p>
      )}

      {/* Το υπόλοιπο της λίστας ΔΕΝ ξαναγράφεται εδώ: ζει στις «Εκκρεμότητες»,
          που είναι η καρτέλα του.

          ΤΟ ΝΟΥΜΕΡΟ ΕΦΥΓΕ ΑΠΟ ΤΟ ΛΕΚΤΙΚΟ, ΓΙΑΤΙ ΜΕΤΡΟΥΣΕ ΑΛΛΟ ΠΡΑΓΜΑ ΑΠΟ ΑΥΤΟ
          ΠΟΥ ΥΠΟΣΧΟΤΑΝ. Το `total` είναι το μήκος του `agendaAll` (dashboard/
          page.tsx:883), που συντίθεται από ΤΡΕΙΣ πηγές: insights, υποχρεώσεις
          του νόμου και βήματα ρύθμισης. Καμία από τις τρεις δεν είναι εγγραφή
          της λίστας εκκρεμοτήτων. Ο χρήστης λοιπόν διάβαζε «Δες και τα υπόλοιπα
          1», πατούσε και έβρισκε καρτέλα που έλεγε «Καμία εργασία ακόμη».

          Ο σύνδεσμος λέει πλέον πού πάει και δεν υπόσχεται πλήθος που δεν θα
          βρεθεί εκεί. Το πλήθος καθεαυτό δεν χάνεται: η ίδια η καρτέλα το λέει
          στον υπότιτλό της, όπου είναι και σωστό. */}
      {/* ΤΟ ΚΟΥΜΠΙ ΕΧΕΙ ΤΟ ΠΛΑΤΟΣ ΤΟΥ ΛΕΚΤΙΚΟΥ ΤΟΥ (κριτική σχεδίασης r5). Σε όλο το
          πλάτος, με μικρή λίστα, η δεξιά του άκρη καθόταν κάτω από το κουμπί της
          Νόας: ένα πάτημα εκεί άνοιγε τη Νόα αντί για τις εκκρεμότητες. */}
      <div className="agenda-foot">
        <button type="button" className="agenda-more" onClick={() => onNavigate('checklist')}>
          {/* ΕΝΑ ΛΕΚΤΙΚΟ, ΓΙΑΤΙ ΠΑΕΙ ΣΤΟ ΙΔΙΟ ΜΕΡΟΣ (06/12/2026). Το «Δες λοιπές
              εκκρεμότητες» ήταν γλώσσα εγγράφου και άνοιγε την ίδια καρτέλα. */}
          {A ? A.all : 'Όλες οι εκκρεμότητες'}
        </button>
      </div>

      <style jsx>{`
        .agenda {
          border: 1px solid var(--border-subtle);
          border-radius: ${T.radius.card}px;
          /* ΒΑΘΟΣ ΠΟΥ ΦΑΙΝΕΤΑΙ ΠΑΝΤΑ, ΟΧΙ ΜΟΝΟ ΣΤΟ HOVER. Μια πολύ ήπια
             κλίση από πάνω δίνει στην επιφάνεια κατεύθυνση φωτός — η ίδια
             γλώσσα με την αρχική σελίδα, χωρίς να χρειάζεται δείκτης. */
          background:
            radial-gradient(120% 100% at 50% -20%, color-mix(in srgb, var(--accent) 5%, transparent) 0%, transparent 62%),
            var(--surface-raised);
          box-shadow: var(--highlight-inset), var(--elev-1);
          overflow: hidden;
        }
        .agenda-head {
          display: flex; align-items: baseline; justify-content: space-between;
          gap: 4px 12px; padding: 14px 18px 12px;
          border-bottom: 1px solid var(--border-subtle);
          /* Σε 320 με μεγαλωμένο κείμενο οι δύο λέξεις δεν χωρούν δίπλα δίπλα:
             μετρημένο 13 εικονοστοιχεία έξω από την κάρτα σε κλίμακα ×1,3.
             Πέφτουν σε δεύτερη σειρά αντί να βγουν έξω. */
          flex-wrap: wrap;
        }
        .agenda-title {
          margin: 0; display: inline-flex; align-items: center; gap: 8px;
          font-family: ${T.font.sans}; font-size: var(--fs-base); font-weight: 600; line-height: 1.3; color: var(--text-secondary);
        }
        .agenda-count {
          font-family: ${T.font.sans}; font-size: 12px; color: var(--text-tertiary);
          font-variant-numeric: tabular-nums; min-width: 0;
        }
        .agenda-list { list-style: none; margin: 0; padding: 0; }
        .agenda-row {
          display: grid;
          /* Η στήλη του χρόνου έχει ΣΤΑΘΕΡΟ πλάτος — εκεί στηρίζεται όλη η
             στοίχιση. Το περιεχόμενο παίρνει ό,τι περισσεύει, η ενέργεια όσο
             χρειάζεται. Σε στενή οθόνη ο χρόνος πάει πάνω από το κείμενο. */
          grid-template-columns: 72px minmax(0, 1fr) auto;
          align-items: start; gap: 16px;
          padding: 13px 18px;
          border-top: 1px solid var(--border-subtle);
          position: relative;
        }
        .agenda-row:first-child { border-top: none; }
        /* ΧΩΡΙΣ ΚΑΜΙΑ ΠΡΟΘΕΣΜΙΑ, Η ΣΤΗΛΗ ΤΟΥ ΧΡΟΝΟΥ ΔΕΝ ΚΡΑΤΙΕΤΑΙ. Ήταν πάντα
           72px, οπότε μια λίστα χωρίς ημερομηνίες άρχιζε κάθε γραμμή ενενήντα
           εικονοστοιχεία δεξιά από τον τίτλο, με άδεια στήλη αριστερά. Σε λίστα
           με ημερομηνίες η στήλη μένει και για τη γραμμή που δεν έχει: εκεί
           κρατά τον άξονα των υπολοίπων. */
        .agenda--undated .agenda-row { grid-template-columns: minmax(0, 1fr) auto; }
        .agenda--undated .agenda-when { display: none; }
        /* Το εκπρόθεσμο δηλώνεται με ΓΡΑΜΜΗ, όχι με κόκκινο φόντο. Μαζί της
           μια πολύ ήπια απόχρωση του ίδιου γαλάζιου: η γραμμή μόνη της
           φαινόταν μόνο αν την έψαχνες, ενώ ο λόγος να υπάρχει είναι να τη
           βρίσκει το μάτι χωρίς να ψάχνει. Ενα χρώμα, δύο εντάσεις. */
        .agenda-row.is-late::before {
          content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px;
          background: var(--accent);
        }
        .agenda-row.is-late { background: color-mix(in srgb, var(--accent) 4%, transparent); }
        .is-late .agenda-unit { color: var(--text-secondary); }
        /* ΚΕΝΤΡΑΡΙΣΜΕΝΗ, ΟΧΙ ΔΕΞΙΑ (21/10/2026). Δεξιά στοιχισμένο, το «9» με
           το «ημέρες» από κάτω ξεκολλούσε από τον τίτλο και κρεμόταν στη μέση της
           στήλης· κεντραρισμένο, αριθμός και μονάδα είναι ένα σημάδι. */
        .agenda-when {
          display: flex; flex-direction: column; align-items: center;
          text-align: center; padding-top: 1px;
        }
        /* 18, ΟΧΙ 19 (03.10.2026). Το 19 ήταν το μόνο μέγεθος εκτός κλίμακας μέσα
           στην εφαρμογή και ζούσε μόνο εδώ. Δεν φαινόταν στη μέτρηση επειδή
           καμία γραμμή της ατζέντας δεν έδειχνε αριθμό ημερών· η 8η δόση του
           ΕΝΦΙΑ «σε 27 ημέρες» ήταν η πρώτη. Το 18 είναι η βαθμίδα της κλίμακας
           ακριβώς από κάτω, οπότε η γραμμή δεν ψηλώνει. */
        .agenda-num {
          font-family: ${T.font.sans}; font-size: 18px; font-weight: 600;
          line-height: 1.05; letter-spacing: -0.02em;
          font-variant-numeric: tabular-nums; color: var(--text-secondary);
        }
        .is-late .agenda-num { font-weight: 700; color: var(--text-primary); }
        .agenda-unit, .agenda-word {
          font-family: ${T.font.sans}; font-size: 11px; line-height: 1.3;
          color: var(--text-tertiary); margin-top: 2px;
        }
        .agenda-word { font-size: 12px; font-weight: 600; color: var(--text-secondary); margin-top: 0; }
        .agenda-body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
        .agenda-item-title {
          font-family: ${T.font.sans}; font-size: 14px; font-weight: 600;
          line-height: 1.4; color: var(--text-primary);
        }
        .agenda-side {
          align-self: center; display: flex; flex-direction: column; align-items: flex-end;
          gap: 4px; min-width: 0;
        }
        .agenda-amt {
          display: flex; flex-direction: column; align-items: flex-end;
          font-family: ${T.font.num}; font-size: 14px; font-weight: 600; line-height: 1.3;
          color: var(--text-primary); font-variant-numeric: tabular-nums; white-space: nowrap;
        }
        .agenda-amt-note {
          font-family: ${T.font.sans}; font-size: 11px; font-weight: 400; color: var(--text-tertiary);
        }
        .agenda-word--quiet { font-weight: 400; color: var(--text-tertiary); }
        .agenda-go {
          align-self: center; flex-shrink: 0;
          height: 30px; padding: 0 14px; border-radius: 100px;
          border: 1px solid var(--border-default); background: var(--bg-elevated);
          color: var(--text-secondary);
          font-family: ${T.font.sans}; font-size: 12px; font-weight: 700;
          white-space: nowrap; cursor: pointer;
          transition: border-color .16s ${T.ease.standard}, color .16s ${T.ease.standard};
        }
        .agenda-go:hover { border-color: var(--accent); color: var(--accent); }
        .agenda-go:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
        /* Ο ΚΥΚΛΟΣ: 22 ορατά, 44 στόχος αφής. Το κουμπί είναι το τετράγωνο των
           44 (το θέλει και ο κανόνας αφής του globals.css), κεντραρισμένο στη
           στήλη των 22 με αρνητικό περιθώριο· ο κύκλος ζωγραφίζεται μέσα του.
           Πάνω από το κάλυμμα της γραμμής (z-index), ώστε το υπόλοιπο να
           ανοίγει το Ημερολόγιο. */
        .agenda-check {
          position: relative; z-index: 2; align-self: start; justify-self: center;
          width: 44px; height: 44px; margin: -10px -11px; padding: 0;
          border: none; background: transparent; border-radius: 50%;
          display: inline-flex; align-items: center; justify-content: center;
          color: transparent; cursor: pointer;
        }
        .agenda-ring {
          width: 22px; height: 22px; box-sizing: border-box; border-radius: 50%;
          border: 2px solid var(--border-default);
          display: inline-flex; align-items: center; justify-content: center;
          transition: border-color .16s ${T.ease.standard}, color .16s ${T.ease.standard};
        }
        .agenda-check:hover { color: var(--accent); }
        .agenda-check:hover .agenda-ring { border-color: var(--accent); }
        .agenda-check:focus-visible { outline: 2px solid var(--accent); outline-offset: -4px; }
        .agenda-row:has(.agenda-check) { grid-template-columns: 22px 72px minmax(0, 1fr) auto; }
        .agenda--undated .agenda-row:has(.agenda-check) { grid-template-columns: 22px minmax(0, 1fr) auto; }
        /* ΕΝΑΣ ΑΞΟΝΑΣ ΓΙΑ ΟΛΕΣ ΤΙΣ ΓΡΑΜΜΕΣ (κριτική εσωτερικού, 08/12/2026). Οσες
           δεν έχουν κύκλο ξεκινούσαν 38px αριστερότερα από όσες έχουν: κρατούν
           τη θέση του κύκλου (22px) και το κενό του (16px) ως περιθώριο. */
        .agenda:has(.agenda-check) .agenda-row:not(:has(.agenda-check)) { padding-left: calc(18px + 22px + 16px); }
        /* Η γραμμή-σύνδεσμος: το κουμπί την καλύπτει ολόκληρη, το βέλος δεξιά. */
        .agenda-cover {
          position: absolute; inset: 0; z-index: 1; width: 100%; padding: 0;
          border: 0; background: transparent; cursor: pointer;
        }
        .agenda-cover:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
        .agenda-chev { color: var(--text-tertiary); flex: none; }
        .agenda-row--link .agenda-side { flex-direction: row; align-items: center; gap: 8px; }
        .agenda-foot { border-top: 1px solid var(--border-subtle); }
        .agenda-more {
          display: inline-flex; align-items: center; min-height: 44px; text-align: left;
          padding: 0 18px; border: none;
          background: transparent; cursor: pointer;
          font-family: ${T.font.sans}; font-size: 12px; font-weight: 600;
          color: var(--text-secondary);
          transition: color .16s ${T.ease.standard}, background .16s ${T.ease.standard};
        }
        .agenda-more:hover { color: var(--text-primary); background: var(--bg-hover); }

        /* Η ΓΡΑΜΜΗ ΑΠΑΝΤΑ ΣΤΟΝ ΔΕΙΚΤΗ. Μόνο το κουμπί «πήγαινε» άλλαζε όψη,
           οπότε ολόκληρη η λίστα διαβαζόταν ως τυπωμένο χαρτί. Μία απόχρωση
           κάτω από τη γραμμή λέει ότι εδώ γίνονται πράγματα. Σε αφή δεν
           εφαρμόζεται: εκεί δεν υπάρχει δείκτης να αιωρείται. */
        .agenda-row { transition: background .16s ${T.ease.standard}; }
        @media (hover: hover) {
          .agenda-row:hover { background: var(--bg-hover); }
        }

        @media (max-width: 620px) {
          /* ═══ ΜΙΑ ΜΟΡΦΗ ΓΡΑΜΜΗΣ ΣΤΟ ΤΗΛΕΦΩΝΟ, ΜΕ ΠΟΣΟ Ή ΧΩΡΙΣ (02/11/2026) ═══════
             ΤΙ ΦΩΤΟΓΡΑΦΗΘΗΚΕ ΣΕ IPHONE. Το κουμπί κρατούσε τη δεξιά στήλη σε ΟΛΟ
             το ύψος της γραμμής, οπότε τίτλος και εξήγηση στρίμωχνονταν σε
             μισή κάρτα: «Δήλωση βραχυχρόνιας / διαμονής», «Συμπλήρωσε τον
             ταχυδρομικό / κώδικα…» δίπλα σε κενό. Και η γραμμή με ποσό είχε
             άλλη μορφή από τις υπόλοιπες (ποσό πάνω, κουμπί κάτω δεξιά).

             ΤΩΡΑ, ΣΕ ΚΑΘΕ ΓΡΑΜΜΗ: ο χρόνος, ο τίτλος με το ποσό στη δεξιά άκρη
             της ΙΔΙΑΣ σειράς, η εξήγηση σε όλο το πλάτος και η ενέργεια από
             κάτω, αριστερά, εκεί που τελειώνει η ανάγνωση. Τα δύο περιτυλίγματα
             (.agenda-body, .agenda-side) λύνονται με display: contents
             ώστε τα κομμάτια τους να πάρουν θέση στο πλέγμα της γραμμής. Οι
             αποστάσεις είναι περιθώρια και όχι row-gap: ό,τι λείπει από μια
             γραμμή (ποσό, εξήγηση, ενέργεια) δεν αφήνει κενό πίσω του. */
          /* ΤΟ ΠΛΗΘΟΣ ΚΑΤΩ ΑΠΟ ΤΟΝ ΤΙΤΛΟ (κριτική σχεδίασης r7). Στη δεξιά άκρη
             καθόταν κάτω από το κουμπί της Νόας στην πρώτη οθόνη («1 θέμα» στα 375). */
          .agenda-head { flex-direction: column; align-items: flex-start; }
          .agenda-row {
            grid-template-columns: minmax(0, 1fr) auto;
            grid-template-areas: "when when" "title amt" "go go";
            column-gap: 12px; row-gap: 0;
          }
          .agenda--undated .agenda-row { grid-template-columns: minmax(0, 1fr) auto; }
          .agenda-body, .agenda-side { display: contents; }
          .agenda-when {
            grid-area: when; flex-direction: row; align-items: baseline;
            gap: 6px; text-align: left; margin-bottom: 4px;
          }
          .agenda-item-title { grid-area: title; }
          .agenda-amt { grid-area: amt; align-self: start; }
          .agenda-go { grid-area: go; justify-self: start; margin-top: 10px; }
          .agenda-check { grid-area: chk; }
          .agenda-row:has(.agenda-check),
          .agenda--undated .agenda-row:has(.agenda-check) {
            grid-template-columns: 22px minmax(0, 1fr) auto;
            grid-template-areas: "chk when when" "chk title amt" "chk go go";
          }
          .agenda:has(.agenda-check) .agenda-row:not(:has(.agenda-check)) { padding-left: calc(18px + 22px + 12px); }
          /* Ποσό και βέλος μαζί, στη δεξιά άκρη της σειράς του τίτλου. */
          .agenda-row--link .agenda-side {
            display: flex; grid-area: amt; flex-direction: row; align-items: center; gap: 8px; align-self: start;
          }
          .agenda-row--link .agenda-amt { grid-area: auto; }
          .agenda-num { font-size: 15px; }
          /* Στο κινητό ο χρόνος είναι γραμμή ΠΑΝΩ από τον τίτλο, όχι στήλη:
             το «εκκρεμεί» δεν κρατά άξονα εδώ, μόνο ύψος. */
          .agenda-when--quiet { display: none; }
          .agenda-unit { margin-top: 0; font-size: 11px; }
        }
      `}</style>
    </div>
  );
}

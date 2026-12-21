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
// Η προθεσμία ήταν ΣΤΗΛΗ με αριθμό και μονάδα σε κάθε γραμμή. Από 10/12/2026
// είναι ΕΠΙΚΕΦΑΛΙΔΑ ΑΝΑ ΗΜΕΡΟΜΗΝΙΑ («Σε 6 ημέρες») με τις γραμμές της από κάτω
// (`groupByDue`, `dueHeading` στο lib/home/agenda.ts): το «6 ημέρες ακόμη»
// γραφόταν τρεις φορές στη σειρά.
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

import { Fragment } from 'react';
import { T, fe } from '@/components/Theme';
import { overdueCount, groupByDue, dueHeading, overdueTag, ENFIA_IMPORT_TAB, type AgendaItem } from '@/lib/home/agenda';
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
  /** Η επικεφαλίδα της ομάδας· στα αγγλικά από το λεξικό, με τον ίδιο κανόνα. */
  const heading = (it: AgendaItem): string => {
    if (!A) return dueHeading(it);
    const d = it.daysLeft;
    if (d == null) return it.pastDue ? A.groups.now : A.groups.none;
    if (d < 0) return A.groups.ago(-d);
    return d === 0 ? A.groups.today : d === 1 ? A.groups.tomorrow : A.groups.inDays(d);
  };
  /** Το όνομα της ενέργειας: η καρτέλα όπως τη λέει το μενού. */
  const actionLabel = (it: AgendaItem) => (S && A && it.action ? (S.nav[it.action.tab] ?? A.actions[it.action.tab] ?? it.action.label) : it.action?.label ?? '');
  const late = overdueCount(items);

  return (
    <div className="agenda agenda--undated" style={{ marginBottom: 20 }}>
      {/* Η κεφαλίδα ζει ΜΕΣΑ στην κάρτα: δύο ξεχωριστά στοιχεία (SecHdr από
          πάνω, κάρτα από κάτω) έσπαγαν τη συνοχή και πρόσθεταν 26px κενό. */}
      {/* ΧΩΡΙΣ ΤΟ ΚΕΦΑΛΑΙΟ «ΕΚΚΡΕΜΟΤΗΤΕΣ» ΚΑΙ ΤΟ ΕΙΚΟΝΙΔΙΟ ΤΟΥ (κριτική σχεδίασης,
          10/12/2026): η λίστα λέει μόνη της τι είναι. Ο τίτλος μένει για τον
          αναγνώστη οθόνης· ορατό μένει μόνο το πλήθος όταν κάτι έχει λήξει. */}
      <h2 className="sr-only">{A ? A.title : AGENDA_LABEL}</h2>
      {late > 0 && (
        <div className="agenda-head">
          <span className="agenda-count">
            {A ? A.late(late) : `${late} ${late === 1 ? 'ληξιπρόθεσμο' : 'ληξιπρόθεσμα'}`}
          </span>
        </div>
      )}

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
          {groupByDue(items, { lateTogether: true }).map(g => (
          <Fragment key={g.key}>
          {/* ΜΙΑ ΕΠΙΚΕΦΑΛΙΔΑ ΑΝΑ ΗΜΕΡΟΜΗΝΙΑ (κριτική σχεδίασης, 10/12/2026): το
              ίδιος αριθμός ημερών γραφόταν σε τρεις γραμμές στη σειρά. */}
          <li className={`agenda-group${g.late ? ' is-late' : ''}`}><h3 className="agenda-group-h">{g.key === 'late' ? (A ? A.groups.late : 'Εκπρόθεσμα') : heading(g.items[0])}</h3></li>
          {g.items.map(it => {
            // ΟΛΗ Η ΓΡΑΜΜΗ ΕΙΝΑΙ Ο ΣΥΝΔΕΣΜΟΣ ΟΤΑΝ Ο ΜΟΝΟΣ ΔΡΟΜΟΣ ΕΙΝΑΙ ΤΟ ΗΜΕΡΟΛΟΓΙΟ
            // (κριτική σχεδίασης r3). Πέντε ίδια κουμπιά «Ημερολόγιο» γέμιζαν
            // μία στήλη και στα 1280×800 το δεύτερο καθόταν κάτω από το κουμπί
            // της Νόας. Τώρα η γραμμή πατιέται ολόκληρη (κουμπί που την
            // καλύπτει, με το όνομα της γραμμής) και δεξιά μένει ένα ήσυχο
            // βέλος. Κουμπί μένει μόνο όπου η ενέργεια είναι άλλη.
            const toCalendar = it.action?.tab === 'calendar';
            const done = onDone ? doneLabel(it.key) : null;
            return (
              <li key={it.key} className={`agenda-row${g.late ? ' is-late' : ''}${toCalendar ? ' agenda-row--link' : ''}`}>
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
                <div className="agenda-body">
                  <span className="agenda-item-title">{A && it.key === 'stays:declare-overdue' ? A.declareOverdue(Number(/\d+/.exec(it.title)?.[0] ?? 1)) : it.title}</span>
                  {/* ΤΟ ΕΚΠΡΟΘΕΣΜΟ ΛΕΕΙ ΠΟΤΕ ΕΛΗΞΕ (κύμα 1). Η επικεφαλίδα «Πριν από 4
                      ημέρες» μετρά από σήμερα· η ημερομηνία είναι αυτή που ζητά η ΑΑΔΕ. */}
                  {overdueTag(it) && <span className="agenda-late-tag">{A ? A.overdueTag(E!.f.date(it.due!)) : overdueTag(it)}</span>}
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
                      <button type="button" className={it.action!.tab === ENFIA_IMPORT_TAB ? 'agenda-link' : 'agenda-go'} onClick={() => it.action!.tab === ENFIA_IMPORT_TAB ? openMyaadeImport() : onNavigate(it.action!.tab)}>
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
          </Fragment>
          ))}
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
          <svg aria-hidden="true" className="agenda-chev" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
        </button>
      </div>

      <style jsx>{`
        .agenda {
          border: 1px solid var(--border-subtle);
          border-radius: ${T.radius.card}px;
          /* ΒΑΘΟΣ ΠΟΥ ΦΑΙΝΕΤΑΙ ΠΑΝΤΑ, ΟΧΙ ΜΟΝΟ ΣΤΟ HOVER. Μια πολύ ήπια
             κλίση από πάνω δίνει στην επιφάνεια κατεύθυνση φωτός — η ίδια
             γλώσσα με την αρχική σελίδα, χωρίς να χρειάζεται δείκτης. */
          background: var(--surface-raised);
          box-shadow: var(--highlight-inset), var(--elev-1);
          overflow: hidden;
        }
        .agenda-head {
          display: flex; align-items: baseline; justify-content: space-between;
          gap: 4px 12px; padding: 14px 16px 12px;
          border-bottom: 1px solid var(--border-subtle);
          /* Σε 320 με μεγαλωμένο κείμενο οι δύο λέξεις δεν χωρούν δίπλα δίπλα:
             μετρημένο 13 εικονοστοιχεία έξω από την κάρτα σε κλίμακα ×1,3.
             Πέφτουν σε δεύτερη σειρά αντί να βγουν έξω. */
          flex-wrap: wrap;
        }
        /* Ο κρυφός τίτλος δεν φέρνει το μέγεθος του h2 της Επισκόπησης στη
           μέτρηση της κλίμακας (e2e:scale): ίδια γραμματοσειρά με την κάρτα. */
        .agenda > h2.sr-only { font: inherit; }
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
          padding: 12px 16px;
          border-top: 1px solid var(--border-subtle);
          position: relative;
        }
        .agenda-row:first-child { border-top: none; }
        /* Η επικεφαλίδα της ημερομηνίας: μία φορά πάνω από τις γραμμές της. */
        .agenda-group { padding: 12px 16px 2px; border-top: 1px solid var(--border-subtle); }
        .agenda-group:first-child { border-top: none; }
        .agenda-group + .agenda-row { border-top: none; }
        .agenda-group-h {
          margin: 0; font-family: ${T.font.sans}; font-size: 12px; font-weight: 600;
          line-height: 1.4; color: var(--text-secondary); font-variant-numeric: tabular-nums;
        }
        .agenda-group.is-late .agenda-group-h { color: var(--text-primary); }
        /* ΧΩΡΙΣ ΚΑΜΙΑ ΠΡΟΘΕΣΜΙΑ, Η ΣΤΗΛΗ ΤΟΥ ΧΡΟΝΟΥ ΔΕΝ ΚΡΑΤΙΕΤΑΙ. Ήταν πάντα
           72px, οπότε μια λίστα χωρίς ημερομηνίες άρχιζε κάθε γραμμή ενενήντα
           εικονοστοιχεία δεξιά από τον τίτλο, με άδεια στήλη αριστερά. Σε λίστα
           με ημερομηνίες η στήλη μένει και για τη γραμμή που δεν έχει: εκεί
           κρατά τον άξονα των υπολοίπων. */
        .agenda--undated .agenda-row { grid-template-columns: minmax(0, 1fr) auto; }
        /* Το εκπρόθεσμο δηλώνεται με ΓΡΑΜΜΗ, όχι με κόκκινο φόντο. Μαζί της
           μια πολύ ήπια απόχρωση του ίδιου χρώματος: η γραμμή μόνη της
           φαινόταν μόνο αν την έψαχνες, ενώ ο λόγος να υπάρχει είναι να τη
           βρίσκει το μάτι χωρίς να ψάχνει. Ενα χρώμα, δύο εντάσεις.
           ΚΟΚΚΙΝΟ, ΟΧΙ ΜΠΛΕ (αισθητική 95, 21/12/2026): το μπλε ανήκει μόνο στην
           κύρια ενέργεια· το εκπρόθεσμο είναι κατάσταση, ίδιο με την ετικέτα του. */
        .agenda-row.is-late::before {
          content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px;
          background: var(--negative);
        }
        .agenda-row.is-late { background: color-mix(in srgb, var(--negative) 4%, transparent); }
        .agenda-body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
        /* Η ετικέτα «Έληξε …» ζει στο globals.css (.agenda-late-tag): ίδια και στο «Σήμερα» (TodayPanel). */
        .agenda-late-tag { align-self: flex-start; }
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
        .agenda-go {
          align-self: center; flex-shrink: 0;
          height: 32px; padding: 0 14px; border-radius: ${T.radius.btn}px;
          border: 1px solid var(--border-default); background: var(--bg-elevated);
          color: var(--text-secondary);
          font-family: ${T.font.sans}; font-size: 12px; font-weight: 700;
          white-space: nowrap; cursor: pointer;
          transition: border-color .16s ${T.ease.standard}, color .16s ${T.ease.standard};
        }
        .agenda-go:hover { border-color: var(--border-strong); color: var(--text-primary); }
        /* «Ποσό από το εκκαθαριστικό»: ήσυχος σύνδεσμος στη θέση του ποσού, όχι
           βαρύ κουμπί (αξιολόγηση PR 747). */
        /* ΣΤΗ ΓΡΑΜΜΗ ΤΟΥ ΤΙΤΛΟΥ (επαναξιολόγηση PR 747): στο κέντρο της γραμμής
           καθόταν χαμηλότερα από τον τίτλο. Ο στόχος αφής μένει 44· το κείμενό του
           (κέντρο στα 22) ανεβαίνει 12 ώστε να πέφτει στο κέντρο της πρώτης
           γραμμής του τίτλου (14 × 1,4 ≈ 20, κέντρο στα 10). */
        .agenda-side:has(> .agenda-link) { align-self: start; }
        .agenda-link {
          align-self: flex-end; min-height: 44px; margin: -12px 0; padding: 0; border: 0; background: transparent;
          display: inline-flex; align-items: center; line-height: 1.4;
          font-family: ${T.font.sans}; font-size: 12px; font-weight: 600; color: var(--text-primary);
          text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; white-space: nowrap; cursor: pointer;
        }
        .agenda-link:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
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
        .agenda-check:hover { color: var(--text-primary); }
        .agenda-check:hover .agenda-ring { border-color: var(--text-primary); }
        .agenda-check:focus-visible { outline: 2px solid var(--accent); outline-offset: -4px; }
        .agenda-row:has(.agenda-check) { grid-template-columns: 22px 72px minmax(0, 1fr) auto; }
        .agenda--undated .agenda-row:has(.agenda-check) { grid-template-columns: 22px minmax(0, 1fr) auto; }
        /* ΕΝΑΣ ΑΞΟΝΑΣ ΓΙΑ ΟΛΕΣ ΤΙΣ ΓΡΑΜΜΕΣ (κριτική εσωτερικού, 08/12/2026). Οσες
           δεν έχουν κύκλο ξεκινούσαν 38px αριστερότερα από όσες έχουν: κρατούν
           τη θέση του κύκλου (22px) και το κενό του (16px) ως περιθώριο. */
        @media (min-width: 621px) { .agenda:has(.agenda-check) :is(.agenda-row:not(:has(.agenda-check)), .agenda-group) { padding-left: calc(16px + 22px + 16px); } }
        /* Η γραμμή-σύνδεσμος: το κουμπί την καλύπτει ολόκληρη, το βέλος δεξιά. */
        .agenda-cover {
          position: absolute; inset: 0; z-index: 1; width: 100%; padding: 0;
          border: 0; background: transparent; cursor: pointer;
        }
        .agenda-cover:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
        .agenda-chev { color: var(--text-tertiary); flex: none; }
        .agenda-row--link .agenda-side { flex-direction: row; align-items: center; gap: 8px; }
        /* ΜΙΑ ΔΕΞΙΑ ΑΚΡΗ ΓΙΑ ΠΟΣΑ ΚΑΙ ΣΥΝΔΕΣΜΟ (έλεγχος στοίχισης, 11/12/2026).
           Στις γραμμές με βέλος το ποσό τελειώνει 24 εικονοστοιχεία πριν από την
           άκρη (βέλος 16 + κενό 8)· ο σύνδεσμος «Ποσό από το εκκαθαριστικό», σε
           γραμμή χωρίς βέλος, τελείωνε στην άκρη. Μετρημένο στα 1024: 957 έναντι
           981. Οταν η λίστα έχει βέλη, οι γραμμές χωρίς βέλος κρατούν τη θέση του. */
        .agenda:has(.agenda-chev) .agenda-row:not(.agenda-row--link) :is(.agenda-amt, .agenda-link) { margin-right: calc(16px + 8px); }
        /* ΤΟ ΚΟΥΜΠΙ ΟΜΩΣ ΣΤΗΝ ΑΚΡΗ (αισθητική 95, 21/12/2026). Τα ποσά στοιχίζονται
           με ποσά, οι ενέργειες με ενέργειες: τα κουμπιά του «Σήμερα» από
           πάνω τελειώνουν στην άκρη, το «Εκκρεμότητες» 24 πιο μέσα (1236 έναντι
           1260 στα 1440). Ένα κουτί δεν χρειάζεται τη στήλη του βέλους. */
        .agenda-foot { border-top: 1px solid var(--border-subtle); }
        .agenda-more {
          display: inline-flex; align-items: center; gap: 4px; min-height: 44px; text-align: left;
          padding: 0 16px; border: none;
          background: transparent; cursor: pointer;
          font-family: ${T.font.sans}; font-size: 12px; font-weight: 600;
          color: var(--text-secondary);
          transition: color .16s ${T.ease.standard}, background .16s ${T.ease.standard};
        }
        .agenda-more:hover { color: var(--text-primary); background: var(--bg-hover); }
        .agenda-more:hover .agenda-chev { color: var(--text-primary); }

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
          .agenda:has(.agenda-check) :is(.agenda-group, .agenda-row:not(:has(.agenda-check))) { padding-left: calc(16px + 22px + 12px); }
          .agenda-row {
            grid-template-columns: minmax(0, 1fr) auto;
            grid-template-areas: "title amt" "tag tag" "go go";
            column-gap: 12px; row-gap: 0;
          }
          .agenda--undated .agenda-row { grid-template-columns: minmax(0, 1fr) auto; }
          .agenda-body, .agenda-side { display: contents; }
          .agenda-item-title { grid-area: title; }
          .agenda-late-tag { grid-area: tag; margin-top: 4px; justify-self: start; }
          .agenda-amt { grid-area: amt; align-self: start; }
          .agenda-go { grid-area: go; justify-self: start; margin-top: 10px; }
          .agenda-link { grid-area: amt; align-self: start; justify-self: end; margin: -12px 0; white-space: normal; text-align: right; justify-content: flex-end; max-width: 16ch; }
          .agenda-check { grid-area: chk; }
          .agenda-row:has(.agenda-check),
          .agenda--undated .agenda-row:has(.agenda-check) {
            grid-template-columns: 22px minmax(0, 1fr) auto;
            grid-template-areas: "chk title amt" "chk tag tag" "chk go go";
          }
          /* Ποσό και βέλος μαζί, στη δεξιά άκρη της σειράς του τίτλου. */
          .agenda-row--link .agenda-side {
            display: flex; grid-area: amt; flex-direction: row; align-items: center; gap: 8px; align-self: start;
          }
          .agenda-row--link .agenda-amt { grid-area: auto; }
        }
      `}</style>
    </div>
  );
}

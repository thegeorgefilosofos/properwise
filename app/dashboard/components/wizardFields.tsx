'use client';

// Τα πεδία του οδηγού νέου ακινήτου και της σύντομης φόρμας ενοικιαστή (TenantQuick.tsx):
// μία όψη, μία σύνδεση ετικέτας με χειριστήριο.
import { Children, Fragment, cloneElement, isValidElement, useId } from 'react';
import { T, TT } from '@/components/Theme';

// ── Στυλ inputs (ίδιο look με το υπάρχον modal) ─────────────────────────────
export const inputStyle: React.CSSProperties = {
  // Ύψος από την κοινή κλίμακα: ήταν καρφωμένο 40 σε ~25 πεδία του οδηγού, άρα
  // δεν ακολουθούσε το 44 που ζητά ο δείκτης-δάχτυλο (globals.css, pointer: coarse).
  width: '100%', padding: '10px 16px', height: T.h.lg, borderRadius: T.radius.xs,
  // ΤΟ ΟΡΙΟ ΤΟΥ ΠΕΔΙΟΥ, ΟΧΙ ΤΗΣ ΚΑΡΤΑΣ (κριτική σχεδίασης r6). Οι ημερομηνίες και οι
  // επιλογείς φορούσαν ήδη το --border-control (WCAG 1.4.11, 3:1)· τα πεδία κειμένου
  // το αχνό --border-default των καρτών, οπότε δίπλα δίπλα διέφεραν.
  border: '1px solid var(--border-control)', background: 'var(--bg-surface)',
  color: 'var(--text-primary)', fontSize: 14, fontFamily: T.font.sans,
  letterSpacing: 0, outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.15s, box-shadow 0.15s',
};
export const numInputStyle: React.CSSProperties = { ...inputStyle, fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' };
const fieldCell: React.CSSProperties = { display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' };
export const labelStyle: React.CSSProperties = {
  ...TT.label, display: 'flex', alignItems: 'flex-end', minHeight: 28, lineHeight: 1.3, marginBottom: 6,
};
/**
 * Ο τίτλος μιας ΟΜΑΔΑΣ επιλογών (Τύπος ακινήτου, Κατάσταση), όχι ετικέτα πεδίου
 * σε πλέγμα (κριτική σχεδίασης r10). Το ελάχιστο ύψος 28 του `labelStyle`
 * υπάρχει για να στοιχίζονται δίγραμμες ετικέτες δίπλα δίπλα· εδώ δεν έχει
 * γείτονα και πρόσθετε 10 αόρατα πάνω από το κείμενο, οπότε το πρώτο ερώτημα
 * καθόταν 42 κάτω από τη ράγα και το δεύτερο 35 κάτω από το πρώτο.
 */
export const groupLabelStyle: React.CSSProperties = { ...TT.label, lineHeight: 1.3, margin: 0 };

export const onFocus = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = 'var(--accent)'; e.target.style.boxShadow = '0 0 0 3px var(--accent-dim)'; };
export const onBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = 'var(--border-control)'; e.target.style.boxShadow = 'none'; };


// ── Η ΕΤΙΚΕΤΑ ΔΙΝΕΙ ΤΟ ΟΝΟΜΑ, ΔΕΝ ΚΑΘΕΤΑΙ ΑΠΛΩΣ ΑΠΟ ΠΑΝΩ ────────────────────
//
// Η <label> ήταν ΑΔΕΛΦΟΣ του πεδίου μέσα σε <div>: ούτε htmlFor, ούτε id, ούτε
// τύλιγμα. Ο βλέπων διάβαζε το κείμενο από πάνω· ο αναγνώστης οθόνης άκουγε
// «επεξεργασία κειμένου» και τίποτε άλλο. Μετρημένα, 36 πεδία του οδηγού: 31
// ντόπια (30 <input> και 1 <textarea>), 3 CustomSelect και 2 DatePicker.
//
// Ενα id ανά στιγμιότυπο, από το useId. Στα ντόπια γίνεται id + htmlFor, οπότε
// το κλικ στην ετικέτα εστιάζει πλέον στο πεδίο, όπως παντού αλλού· στα σύνθετα
// γίνεται ariaLabel, που και τα δύο το δέχονται ήδη. Τα 36 σημεία κλήσης δεν
// άλλαξαν ούτε κατά μία λέξη.
/**
 * Βάζει όνομα στο ΠΡΩΤΟ χειριστήριο ενός πεδίου, όπου κι αν βρίσκεται.
 *
 * Επιστρέφει και το αν βρέθηκε ντόπιο στοιχείο, γιατί μόνο τότε έχει νόημα το
 * `htmlFor`: ένα CustomSelect παίρνει `ariaLabel` και δεν έχει id να δείξει.
 */
function nameControl(node: React.ReactNode, id: string, label: string): { node: React.ReactNode; native: boolean } {
  let done = false;
  let native = false;
  const walk = (n: React.ReactNode): React.ReactNode => {
    if (done || !isValidElement(n)) return n;
    const el = n as React.ReactElement<{ children?: React.ReactNode }>;
    if (typeof el.type === 'string') {
      // Πλαίσιο ή ομάδα: κατέβα μέσα του, μη το ονομάσεις.
      if (el.type === 'div' || el.type === 'span') {
        return cloneElement(el, undefined, Children.map(el.props.children, walk));
      }
      done = true; native = true;
      return cloneElement(el as React.ReactElement<Record<string, unknown>>, { id });
    }
    // Το πεδίο ποσού αποδίδει ένα σκέτο <input> και του περνά ό,τι πάρει.
    if ((el.type as { nativeField?: boolean }).nativeField) {
      done = true; native = true;
      return cloneElement(el as React.ReactElement<Record<string, unknown>>, { id });
    }
    if (el.type === Fragment) {
      return cloneElement(el, undefined, Children.map(el.props.children, walk));
    }
    done = true;
    return cloneElement(el as React.ReactElement<Record<string, unknown>>, { ariaLabel: label });
  };
  const out = Children.map(node, walk);
  return { node: out, native };
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const id = useId();
  // ══════════════════════════════════════════════════════════════════════════
  // ΤΟ ΧΕΙΡΙΣΤΗΡΙΟ ΔΕΝ ΕΙΝΑΙ ΠΑΝΤΑ ΤΟ ΜΟΝΟ ΠΑΙΔΙ
  //
  // Η πρώτη γραφή κοίταζε μόνο το `isValidElement(children)`. Ισχυε όσο κάθε
  // πεδίο ήταν ένα σκέτο <input>. Μόλις τρία πεδία απέκτησαν και δεύτερο
  // κομμάτι —η υποσημείωση του ΑΤΑΚ, η λίστα συνιδιοκτητών, η γραμμή «ήρθαν
  // από το προφίλ σου»— τα παιδιά έγιναν ΠΙΝΑΚΑΣ, το `isValidElement` γύρισε
  // ψευδές και τα τρία πεδία έμειναν ΧΩΡΙΣ ΟΝΟΜΑ: η ετικέτα από πάνω δεν
  // έδειχνε πουθενά, ο αναγνώστης οθόνης διάβαζε «πλαίσιο κειμένου».
  //
  // Τώρα ψάχνεται το ΠΡΩΤΟ ντόπιο στοιχείο σε όποια μορφή κι αν έρθουν τα
  // παιδιά. Ντόπιο σημαίνει τύπος-συμβολοσειρά («input», «textarea»)· τα
  // σύνθετα (CustomSelect, DatePicker) έχουν συνάρτηση για τύπο και παίρνουν
  // `ariaLabel` αντί για id.
  // ══════════════════════════════════════════════════════════════════════════
  // ΚΑΙ ΤΟ ΚΑΤΕΒΑΙΝΕΙ ΜΕΣΑ ΣΤΟ FRAGMENT. Το `Children.toArray` σε ένα «<>…</>»
  // επιστρέφει ΕΝΑ παιδί, το ίδιο το fragment, του οποίου ο τύπος είναι
  // Symbol και όχι συμβολοσειρά — δηλαδή ένα σκέτο «βρες το πρώτο έγκυρο»
  // θα κολλούσε στο περιτύλιγμα και θα ονόμαζε αυτό. Η αναδρομή σταματά στο
  // πρώτο ντόπιο στοιχείο και δεν κοιτάζει βαθύτερα: όταν ένα πεδίο κρύβει
  // τρία <input> μέσα σε <div>, καθένα έχει τη ΔΙΚΗ του ετικέτα και δεν
  // επιτρέπεται να δανειστεί αυτή του γονέα.
  const named = nameControl(children, id, label);
  // Στο πλέγμα των δύο στηλών μια ετικέτα μπορεί να γίνει δίγραμμη (στα 375 η
  // «Αριθμός ασφαλιστηρίου» δίπλα στην «Ασφαλιστική»). Το κελί τεντώνει στο
  // ύψος της σειράς και το πεδίο κάθεται στη βάση του: τα πεδία μιας σειράς
  // στοιχίζονται χωρίς να μακραίνει κανένα.
  return <div style={fieldCell}><label htmlFor={named.native ? id : undefined} style={labelStyle}>{label}</label>{named.node}</div>;
}

export const grid2: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 16 };

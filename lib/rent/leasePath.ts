// ═══════════════════════════════════════════════════════════════════════════
// «ΑΠΟ ΤΗΝ ΑΓΓΕΛΙΑ ΣΤΟ ΜΙΣΘΩΤΗΡΙΟ»: ΠΕΝΤΕ ΒΗΜΑΤΑ ΠΟΥ ΚΛΕΙΝΟΥΝ ΜΟΝΑ ΤΟΥΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΚΕΝΟ. Η εφαρμογή άρχιζε από τον ενοικιαστή. Όποιος ετοίμαζε αγγελία δεν
// έβλεπε τι χρειάζεται πριν, με ποια σειρά και τι του έλειπε: το ΠΕΑ το μάθαινε
// στη δήλωση, όταν η αγγελία είχε ήδη βγει χωρίς ενεργειακή κλάση.
//
// ΚΑΝΕΝΑ ΒΗΜΑ ΔΕΝ ΤΣΕΚΑΡΕΤΑΙ ΜΕ ΤΟ ΧΕΡΙ, όπως στο lib/home/start.ts. Κλείνει από
// ό,τι υπάρχει: λήξη ΠΕΑ, έγγραφο μισθωτηρίου, καταγραφή δήλωσης, ημέρα
// καταβολής της εγγύησης, πληρωμένη δόση. Σβήνεις το έγγραφο, ξανανοίγει.
//
// ΠΟΤΕ ΦΑΙΝΕΤΑΙ. Σε ακίνητο χωρίς ενοικιαστή και σε μίσθωση που ξεκινά ή ξεκίνησε
// μέσα στις τελευταίες `FRESH_DAYS` ημέρες. Σε μίσθωση τριών ετών η λίστα θα
// ζητούσε χαρτιά που ο ιδιοκτήτης έχει στο συρτάρι του. Οι ημέρες είναι επιλογή
// προϊόντος, όχι νόμου. Κλεισμένη ολόκληρη, φεύγει.
//
// ΝΟΜΟΣ. Ενεργειακή κλάση στην αγγελία, ΠΕΑ σε νέο ενοικιαστή, αριθμός ΠΕΑ στη
// δήλωση: ν. 4122/2013, άρθρο 12 παρ. 1, 4 και 8, όπως αντικαταστάθηκε με το άρθρο
// 65 του ν. 4685/2020 (ΦΕΚ Α΄ 92/2020). Η προθεσμία της δήλωσης από το
// lib/tax/leaseDeclaration.ts, ποτέ γραμμένη εδώ.
// ═══════════════════════════════════════════════════════════════════════════
import { daysBetweenIso } from '../core/time';
import { declarationDeadline } from '../tax/leaseDeclaration';
import { isoDay, peaStateOn } from '../property/peaExpiry';
import { isLandLike } from '../property/types';

/** Πόσο μετά την έναρξη μια μίσθωση μετρά ακόμη για νέα. */
export const FRESH_DAYS = 90;

export type LeasePathKey = 'pea' | 'lease' | 'declaration' | 'deposit' | 'rent';

export interface LeasePathStep {
  key: LeasePathKey;
  done: boolean;
  /** Δεν γίνεται πριν γραφτεί ενοικιαστής: χωρίς κουμπί. */
  blocked: boolean;
  /** Η ημερομηνία που λέει η γραμμή, αν υπάρχει: λήξη ΠΕΑ ή προθεσμία δήλωσης. */
  date?: string;
  /** Η ημερομηνία πέρασε: έληξε το ΠΕΑ ή η προθεσμία. */
  late?: boolean;
}

export interface LeasePathInput {
  today: string;
  property: { prop_type?: string | null; pea_expiry?: string | null };
  tenant: { lease_start: string | null; deposit_amount: number | null; deposit_paid_on: string | null } | null;
  hasLeaseDoc: boolean;
  declared: boolean;
  rentPaid: boolean;
}

/** Η μίσθωση είναι ακόμη στην αρχή της; Χωρίς έναρξη, ναι: δεν έχει γραφτεί ακόμη. */
export function isFreshLease(leaseStart: string | null | undefined, today: string): boolean {
  const start = isoDay(leaseStart);
  return !start || daysBetweenIso(start, today) <= FRESH_DAYS;
}

/** Τα βήματα που μένουν να φανούν, ή `null` όταν η λίστα δεν έχει θέση στην οθόνη. */
export function leasePath(i: LeasePathInput): LeasePathStep[] | null {
  // Οικόπεδο, θέση στάθμευσης, αποθήκη: άλλη διαδρομή, χωρίς ΠΕΑ.
  if (isLandLike(i.property.prop_type)) return null;
  const t = i.tenant;
  if (t && !isFreshLease(t.lease_start, i.today)) return null;

  const start = isoDay(t?.lease_start);
  const pea = peaStateOn(i.property.pea_expiry, start || i.today);
  const due = start ? declarationDeadline(start) : undefined;
  const deposit = t?.deposit_amount;
  const steps: LeasePathStep[] = [
    { key: 'pea', done: pea === 'valid', blocked: false, date: isoDay(i.property.pea_expiry) || undefined, late: pea === 'expired' },
    { key: 'lease', done: !!t && i.hasLeaseDoc, blocked: false },
    { key: 'declaration', done: !!t && i.declared, blocked: !t, date: due, late: !!due && due < i.today },
    // Μηδέν σημαίνει «χωρίς εγγύηση» και κλείνει. Το κενό σημαίνει «δεν γράφτηκε».
    { key: 'deposit', done: deposit === 0 || (!!deposit && !!t?.deposit_paid_on), blocked: !t },
    { key: 'rent', done: !!t && i.rentPaid, blocked: !t },
  ];
  return steps.every(s => s.done) ? null : steps;
}

/** Το πρώτο ανοιχτό βήμα που μπορεί να γίνει σήμερα. */
export const nextLeaseStep = (steps: readonly LeasePathStep[]): LeasePathKey | null =>
  steps.find(s => !s.done && !s.blocked)?.key ?? null;

export interface LeaseDocRow { category: string | null; supplier: string | null; title: string | null; doc_date: string | null }

/**
 * Υπάρχει το μισθωτήριο αυτού του ενοικιαστή στο Αρχείο; Γράφεται από δύο σημεία:
 * η σύνταξη βάζει κατηγορία `lease` και το όνομα, η φόρμα του ενοικιαστή βάζει
 * `tenant:<id>` και τίτλο «Μισθωτήριο…». Το μισθωτήριο του προηγούμενου δεν μετρά.
 */
export function hasLeaseDoc(rows: readonly LeaseDocRow[], t: { id: string; full_name: string; lease_start: string | null }): boolean {
  const name = t.full_name.trim();
  const start = isoDay(t.lease_start);
  return rows.some(r => {
    if (r.supplier === `tenant:${t.id}`) return !!r.title?.startsWith('Μισθωτήριο');
    return r.category === 'lease' && ((!!name && r.supplier?.trim() === name) || (!!start && isoDay(r.doc_date) === start));
  });
}

export interface LeasePathWords {
  /** Ο δημόσιος οδηγός των ίδιων βημάτων, στη γλώσσα της οθόνης. */
  guide: { label: string; href: string };
  title: string;
  progress: (done: number, total: number) => string;
  steps: Record<LeasePathKey, { title: string; cta: string }>;
  /** Σε κενό ακίνητο: πρώτα γίνεται «νοικιασμένο», μετά ανοίγει η καρτέλα του ενοικιαστή. */
  vacantLease: { title: string; cta: string; note: string };
  /** Η μία γραμμή κάτω από τον τίτλο, έως 26 χαρακτήρες: χωρά σε κινητό 360. Το `date` είναι ήδη μορφοποιημένο. */
  note: (s: LeasePathStep, date: string) => string;
}

export const LEASE_PATH_WORDS: LeasePathWords = {
  title: 'Από την αγγελία στο μισθωτήριο',
  guide: { label: 'Κάθε βήμα αναλυτικά', href: '/odigos/apo-tin-aggelia-sto-misthotirio' },
  progress: (done, total) => `${done} από ${total}`,
  steps: {
    pea: { title: 'Ενεργειακή κλάση', cta: 'Συμπλήρωση' },
    lease: { title: 'Μισθωτήριο', cta: 'Σύνταξη' },
    declaration: { title: 'Δήλωση μίσθωσης', cta: 'Ετοιμασία' },
    deposit: { title: 'Εγγύηση', cta: 'Καταχώρηση' },
    rent: { title: 'Πρώτη είσπραξη', cta: 'Είσπραξη' },
  },
  vacantLease: { title: 'Μισθωτήριο', cta: 'Νοικιάστηκε', note: 'Μόλις βρεις ενοικιαστή' },
  note: (s, date) => {
    switch (s.key) {
      case 'pea':
        if (s.done) return `Σε ισχύ έως ${date}`;
        return s.late ? `Έληξε στις ${date}` : 'ΠΕΑ για την αγγελία';
      case 'lease':
        return s.done ? 'Στο Αρχείο' : 'Έτοιμο με τα στοιχεία σου';
      case 'declaration':
        if (s.done) return 'Καταγράφηκε';
        if (!date) return 'Έως τέλος επόμενου μήνα';
        return s.late ? `Έληξε στις ${date}` : `Έως ${date}`;
      case 'deposit':
        return s.done ? 'Καταχωρήθηκε' : 'Ποσό και ημέρα καταβολής';
      case 'rent':
        return s.done ? 'Εισπράχθηκε' : 'Βγαίνει και η απόδειξη';
    }
  },
};

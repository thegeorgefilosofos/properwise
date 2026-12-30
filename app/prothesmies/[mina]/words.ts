// Ο τίτλος και η περιγραφή της σελίδας ενός μήνα, από τις προθεσμίες του.
import { deadlinesOfMonth, monthLabel, monthLabelAcc } from '@/lib/seo/prothesmies';
import { HUB_NAME } from '../view';

// ΤΑ ΘΕΜΑΤΑ ΤΟΥ ΜΗΝΑ, ΑΠΟ ΤΙΣ ΔΙΚΕΣ ΤΟΥ ΠΡΟΘΕΣΜΙΕΣ (30/12/2026). Κάθε μήνας έλεγε
// «ΕΝΦΙΑ και δηλώσεις», ακόμη κι όσοι δεν έχουν δόση ΕΝΦΙΑ, όπως ο Μάιος. Τα
// ίδια είδη διαβάζει και η αγγλική σελίδα (lib/i18n/en/deadlines.ts, `topicsOf`).
const TOPICS: readonly (readonly [RegExp, string, string])[] = [
  [/^enfia-/, 'ΕΝΦΙΑ', 'ΕΝΦΙΑ'],
  [/^(e9|income-decl|income-autofile)$/, 'δηλώσεις', 'δηλώσεις'],
  [/^income-instalment$/, 'φόροι', 'φόρος εισοδήματος'],
  [/^str-/, 'βραχυχρόνια', 'βραχυχρόνια μίσθωση'],
];
const topics = (m: string) => TOPICS.filter(([re]) => deadlinesOfMonth(m).some(d => re.test(d.obligation.kind)));
const series = (t: readonly string[]) => (t.length < 2 ? t.join('') : `${t.slice(0, -1).join(', ')} και ${t[t.length - 1]}`);
/** Δύο θέματα το πολύ: με τρία ο τίτλος του Φεβρουαρίου κοβόταν στη Google. */
export const titleOf = (m: string) => `${HUB_NAME} ${monthLabel(m)}: ${series(topics(m).slice(0, 2).map(t => t[1]))}`;
export const descOf = (m: string) => {
  const n = deadlinesOfMonth(m).length, t = topics(m).map(x => x[2]);
  return `Τον ${monthLabelAcc(m)} ο ιδιοκτήτης έχει ${n === 1 ? 'μία προθεσμία' : `${n} προθεσμίες`}${t.length === 1 && n > 1 ? (n === 2 ? ' και αφορούν και οι δύο ' : ' και αφορούν όλες ') : ': '}${series(t)}. `
    + (t.length === 1 ? 'Δες πότε λήγει καθεμία, με την επίσημη πηγή.' : t.length > 2 ? 'Δες ημερομηνίες και πηγές.' : 'Δες πότε λήγουν, ποιον αφορούν και τις πηγές.');
};

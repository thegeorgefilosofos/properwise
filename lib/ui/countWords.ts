// ═══════════════════════════════════════════════════════════════════════════
// ΦΡΑΣΕΙΣ ΜΕ ΠΛΗΘΟΣ, ΣΕ ΕΝΙΚΟ ΚΑΙ ΠΛΗΘΥΝΤΙΚΟ
// ─────────────────────────────────────────────────────────────────────────
// Οι οθόνες έγραφαν τη φράση μόνο στον πληθυντικό: «Λείπουν 1 στοιχεία», «1
// εργασίες διαγράφηκαν». Συμφωνούν μαζί το ρήμα, το ουσιαστικό και η μετοχή,
// οπότε η φράση γράφεται ολόκληρη εδώ (η επιλογή αριθμού: lib/core/greek).
// ═══════════════════════════════════════════════════════════════════════════
import { fn } from '@/lib/core/format';
import { plural } from '@/lib/core/greek';

/** Η μπάρα του φακέλου ενοικιαστή, πριν από τα ονόματα των πεδίων. */
export const missingForDeclaration = (n: number): string =>
  `${plural(n, 'Λείπει', 'Λείπουν')} ${fn(n)} ${plural(n, 'στοιχείο', 'στοιχεία')} που χρειάζεται η δήλωση:`;

export const missingInstalments = (n: number): string => plural(n,
  `Λείπει ${fn(n)} μηνιαία δόση της μίσθωσης και δεν δημιουργήθηκε.`,
  `Λείπουν ${fn(n)} μηνιαίες δόσεις της μίσθωσης και δεν δημιουργήθηκαν.`);

export const instalmentsPaid = (n: number): string => plural(n, 'δόση πληρωμένη', 'δόσεις πληρωμένες');
export const instalmentsOverdue = (n: number): string => plural(n, 'ληξιπρόθεσμη', 'ληξιπρόθεσμες');

export const tasksCompleted = (n: number, again: number): string =>
  `${n} ${plural(n, 'εργασία ολοκληρώθηκε', 'εργασίες ολοκληρώθηκαν')}`
  + (again ? `, ${again} ${plural(again, 'επαναπρογραμματίστηκε', 'επαναπρογραμματίστηκαν')}` : '');
export const deleteTasksQuestion = (n: number): string => `Διαγραφή ${n} ${plural(n, 'εργασίας', 'εργασιών')};`;
export const tasksDeleted = (n: number): string => `${n} ${plural(n, 'εργασία διαγράφηκε', 'εργασίες διαγράφηκαν')}`;
export const eventsImported = (n: number): string => `${plural(n, 'Εισήχθη', 'Εισήχθησαν')} ${n} ${plural(n, 'γεγονός', 'γεγονότα')}.`;
/** Ό,τι μετρήθηκε στη μπάρα επιλογής: «1 επιλεγμένο». */
export const selectedWord = (n: number): string => plural(n, 'επιλεγμένο', 'επιλεγμένα');
export const itemsWord = (n: number): string => plural(n, 'αντικείμενο', 'αντικείμενα');

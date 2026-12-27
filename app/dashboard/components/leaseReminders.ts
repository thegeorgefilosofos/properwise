// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΔΗΛΩΣΕΙΣ ΤΗΣ ΜΙΣΘΩΣΗΣ ΣΤΟ ΗΜΕΡΟΛΟΓΙΟ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΕΣΠΑΓΕ. Οι υπενθυμίσεις email διαβάζουν ΜΟΝΟ τα γεγονότα του ημερολογίου
// (supabase/functions/send-reminders). Η δήλωση λύσης υπολογιζόταν στην
// Επισκόπηση και δεν γραφόταν πουθενά· η δήλωση νέας μίσθωσης γραφόταν μόνο ως
// εκκρεμότητα. Για καμία από τις δύο δεν έφευγε email.
//
// ΤΙ ΔΕΝ ΓΡΑΦΕΤΑΙ. Προθεσμία που έχει ήδη περάσει: η αποθήκευση ενός παλιού
// ενοικιαστή δεν στέλνει «ληξιπρόθεσμο» για κάτι περσινό. Καμία μαζική εγγραφή
// για παλιές αποχωρήσεις: γράφει μόνο η πράξη του χρήστη πάνω στον ενοικιαστή.
// ═══════════════════════════════════════════════════════════════════════════
import * as calendar from '@/lib/data/calendar';
import * as checklist from '@/lib/data/checklist';
import { athensDatePlus, athensToday } from '@/lib/core/time';
import { isClosedStatus } from '@/lib/facts/deadlines';
import { hasLeft } from '@/lib/data/tenants';
import {
  LEASE_DEADLINE, leaseDeadlineSource, legacyTerminationSource, leaseDeclDue, terminationDue,
  type LeaseDeadlineKind,
} from '@/lib/calendar/leaseDeadlines';
import { declaredForLease, declRecordOf } from './leaseFlow';

export interface LeaseReminderTenant {
  id: string;
  lease_start?: string | null;
  lease_end?: string | null;
  move_out_date?: string | null;
  status?: string | null;
}

/** Το `template_id` της εκκρεμότητας της δήλωσης (tenantScheduleRows). */
export const leaseDeclTask = (tenantId: string): string => `tenant:${tenantId}:aade_lease_decl`;

/** Τι λέει η οθόνη όταν η εγγραφή απέτυχε· η αποθήκευση του ενοικιαστή έχει ήδη γίνει. */
export const DECLARATION_NOT_SAVED = 'Η υπενθύμιση για τη δήλωση μίσθωσης δεν μπήκε στο ημερολόγιο';
export const TERMINATION_NOT_SAVED = 'Η υπενθύμιση για τη δήλωση λύσης δεν μπήκε στο ημερολόγιο';
export const REMINDERS_NOT_CLEARED = 'Οι υπενθυμίσεις των δηλώσεων έμειναν στο ημερολόγιο';
export const RENT_NOT_ENDED = 'Οι υπενθυμίσεις ενοικίου και λήξης έμειναν στο ημερολόγιο';
export const DEPOSIT_NOT_MOVED = 'Η επιστροφή εγγύησης έμεινε στην παλιά ημερομηνία';

const NONE: calendar.Outcome = { data: null, error: null };
const failedWith = (error: unknown): calendar.Outcome => ({ data: null, error: error as calendar.Outcome['error'] });

const draftOf = (kind: LeaseDeadlineKind, date: string): calendar.EventDraft => ({
  title: LEASE_DEADLINE[kind].title, notes: LEASE_DEADLINE[kind].note,
  category: 'contract', priority: 'high', event_date: date,
});

/**
 * Φέρνει την αποθηκευμένη γραμμή στην ημερομηνία που ισχύει. Επιστρέφει `null`
 * όταν δεν υπάρχει γραμμή, οπότε αποφασίζει ο καλών αν θα γραφτεί.
 *
 * Ίδια ημερομηνία: δεν αγγίζεται. Κλειστή γραμμή μένει κλειστή όσο αφορά το ίδιο
 * συμβάν (`since`: η έναρξη ή η αποχώρηση)· παλαιότερη από αυτό ανήκει στην
 * προηγούμενη μίσθωση, οπότε ξανανοίγει με τη νέα προθεσμία. Αν η νέα προθεσμία
 * έχει περάσει, η γραμμή φεύγει: θα γινόταν email «ληξιπρόθεσμο».
 */
async function alignRow(
  db: calendar.Db, rows: readonly calendar.DeadlineRow[], kind: LeaseDeadlineKind,
  date: string, since: string | null | undefined, today: string,
): Promise<calendar.Outcome | null> {
  if (!rows.length) return null;
  const keep = rows[0];
  const extra = rows.filter(r => r !== keep).map(r => r.id);
  if (extra.length) {
    const { error } = await calendar.remove(db, extra);
    if (error) return failedWith(error);
  }
  const was = String(keep.event_date ?? '').slice(0, 10);
  if (was === date || (isClosedStatus(keep.status) && was >= String(since ?? '').slice(0, 10))) return NONE;
  const { error } = date < today
    ? await calendar.remove(db, keep.id)
    : await calendar.update(db, keep.id, { event_date: date, status: 'pending', title: LEASE_DEADLINE[kind].title, notes: LEASE_DEADLINE[kind].note });
  return error ? failedWith(error) : NONE;
}

/**
 * Η δήλωση λύσης: γράφεται με την πρόωρη αποχώρηση, μετακινείται με την
 * ημερομηνία της και σβήνει όταν ο μισθωτής δεν έφυγε πρόωρα (αναίρεση).
 */
export async function syncLeaseTermination(
  db: calendar.Db, t: LeaseReminderTenant, scope: calendar.Scope, today = athensToday(),
): Promise<calendar.Outcome> {
  const source = leaseDeadlineSource(t.id, 'lease_termination');
  const legacy = legacyTerminationSource(t.id);
  const { rows, error } = await calendar.deadlineRowsWithError(db, scope.propertyId, [source, legacy]);
  if (error) return failedWith(error);

  const date = terminationDue(t);
  if (!date) {
    if (!rows.length) return NONE;
    const { error: e } = await calendar.remove(db, rows.map(r => r.id));
    return e ? failedWith(e) : NONE;
  }
  const done = await alignRow(db, rows.filter(r => r.source === source), 'lease_termination', date, t.move_out_date, today);
  if (done) return done;
  const closedBefore = rows.some(r => r.source === legacy && isClosedStatus(r.status) && String(r.event_date ?? '').slice(0, 10) === date);
  if (closedBefore || date < today) return NONE;
  const { error: e } = await calendar.add(db, scope, source, draftOf('lease_termination', date));
  return e ? failedWith(e) : NONE;
}

/**
 * Η δήλωση νέας μίσθωσης. Δεν γράφεται όταν έχει ήδη καταγραφεί στη «Δήλωση
 * μίσθωσης» ή όταν η εκκρεμότητά της έκλεισε. Η εκκρεμότητα δένεται με το
 * γεγονός, ώστε το κλείσιμό της να κλείνει και την υπενθύμιση (TabChecklist)
 * και η ειδοποίηση του κινητού να μη λέει την ίδια δήλωση δύο φορές.
 */
export async function syncLeaseDeclaration(
  db: calendar.Db, t: LeaseReminderTenant, scope: calendar.Scope, mode: 'save' | 'open', today = athensToday(),
): Promise<calendar.Outcome> {
  const date = leaseDeclDue(t);
  if (!date || hasLeft(t) || (mode === 'open' && date < today)) return NONE;
  const source = leaseDeadlineSource(t.id, 'lease_decl');
  const { rows, error } = await calendar.deadlineRowsWithError(db, scope.propertyId, [source]);
  if (error) return failedWith(error);
  const task = await checklist.byTemplateWithError(db, scope.propertyId, scope.userId, leaseDeclTask(t.id));
  if (task.error) return failedWith(task.error);

  let eventId = rows[0]?.id ?? null;
  if (eventId) {
    if (mode === 'save') {
      const aligned = await alignRow(db, rows, 'lease_decl', date, t.lease_start, today);
      if (aligned?.error) return aligned;
    }
    if (date < today) return NONE;
  } else {
    if (date < today) return NONE;
    const decl = await db.from('activity_log').select('created_at,metadata')
      .eq('user_id', scope.userId).eq('action', 'lease_declaration_submitted').eq('entity_id', scope.propertyId)
      .order('created_at', { ascending: false }).limit(1);
    if (decl.error) return failedWith(decl.error);
    if (declaredForLease(declRecordOf(decl.data?.[0]), { tenantId: t.id, leaseStart: t.lease_start })) return NONE;
    if (task.rows.length && !task.rows.some(checklist.isOpen)) return NONE;
    const { data, error: e } = await calendar.add(db, scope, source, draftOf('lease_decl', date));
    if (e || !data?.id) return failedWith(e ?? { message: 'Η υπενθύμιση δεν γράφτηκε' });
    eventId = data.id;
  }
  // Και όταν το γεγονός προϋπήρχε: η σάρωση μισθωτηρίου το γράφει πριν ανοίξει η
  // καρτέλα που δημιουργεί την εκκρεμότητα.
  const loose = task.rows.find(r => checklist.isOpen(r) && !r.calendar_event_id);
  if (!loose) return NONE;
  const link = await checklist.linkEvent(db, loose.id, eventId);
  return link.error ? failedWith(link.error) : NONE;
}

/** Η δήλωση καταγράφηκε: κλείνουν η υπενθύμιση και η εκκρεμότητά της. */
export async function closeLeaseDeclaration(
  db: calendar.Db, tenantId: string, scope: calendar.Scope,
): Promise<calendar.Outcome> {
  const { rows, error } = await calendar.deadlineRowsWithError(db, scope.propertyId, [leaseDeadlineSource(tenantId, 'lease_decl')]);
  if (error) return failedWith(error);
  const open = rows.filter(r => !isClosedStatus(r.status)).map(r => r.id);
  if (open.length) {
    const { error: e } = await calendar.updateMany(db, open, { status: 'paid' });
    if (e) return failedWith(e);
  }
  const task = await checklist.byTemplateWithError(db, scope.propertyId, scope.userId, leaseDeclTask(tenantId));
  if (task.error) return failedWith(task.error);
  const ids = task.rows.filter(checklist.isOpen).map(r => r.id);
  if (!ids.length) return NONE;
  const { error: e } = await checklist.markDoneMany(db, ids);
  return e ? failedWith(e) : NONE;
}

/** Ό,τι παύει να ισχύει με την αποχώρηση: ενοίκιο, αναπροσαρμογή και λήξη μίσθωσης (tenantScheduleRows). */
const ENDS_WITH_TENANT = ['rent_due', 'rent_adjust', 'lease_end', 'lease_end_60', 'lease_end_30'] as const;

/**
 * Σταματά ό,τι υπενθυμίζει τη μίσθωση ενός μισθωτή μετά τη `lastDay`: ενοίκιο,
 * αναπροσαρμογή, λήξη και την εκκρεμότητα «Απόφαση ανανέωσης ή αποχώρησης».
 *
 * ΤΙ ΕΣΠΑΓΕ. Η μηνιαία σειρά ενοικίου δεν έχει λήξη: ο ιδιοκτήτης έπαιρνε email
 * κάθε μήνα για ενοίκιο ανθρώπου που είχε φύγει ή διαγραφεί.
 *
 * ΤΙ ΔΕΝ ΑΓΓΙΖΕΙ. Ό,τι πέφτει ως και τη `lastDay` (ανεξόφλητο ενοίκιο οφείλεται),
 * την κατάσταση όσων έκλεισαν και κάθε άλλη πηγή. Η εγγύηση δεν σταματά: οφείλεται. Το κλειδί είναι ακριβές
 * (`tenant:<id>:…`) μέσα στο ακίνητο: ποτέ άλλος μισθωτής ή χειρόγραφο γεγονός.
 */
export async function endLeaseReminders(
  db: calendar.Db, tenantId: string, scope: calendar.Scope, lastDay: string,
): Promise<calendar.Outcome> {
  const last = String(lastDay).slice(0, 10);
  if (!tenantId || !/^\d{4}-\d{2}-\d{2}$/.test(last)) return NONE;
  const { rows, error } = await calendar.deadlineRowsWithError(db, scope.propertyId, ENDS_WITH_TENANT.map(k => `tenant:${tenantId}:${k}`));
  if (error) return failedWith(error);
  const open = rows.filter(r => !isClosedStatus(r.status));
  const after = open.filter(r => String(r.event_date ?? '').slice(0, 10) > last).map(r => r.id);
  // Η σειρά που άρχισε πριν κόβεται, δεν σβήνεται: οι περασμένες ημέρες της μένουν.
  // Και η κλειστή: σωπαίνει μόνο όσο μένει κλειστή, η αναίρεση του «Πλήρωσα»
  // (lib/reminders/payRedeem.ts) θα ξανάνοιγε όλους τους επόμενους μήνες.
  const running = rows.filter(r => r.recurring && !after.includes(r.id)
    && (!r.recurrence_until || r.recurrence_until.slice(0, 10) > last)).map(r => r.id);
  if (running.length) {
    const { error: e } = await calendar.updateMany(db, running, { recurrence_until: last });
    if (e) return failedWith(e);
  }
  if (after.length) {
    const { error: e } = await calendar.remove(db, after);
    if (e) return failedWith(e);
  }
  return dropRenewalTask(db, tenantId, scope, last);
}

/** Η ανοιχτή «Απόφαση ανανέωσης» μετά τη `last`, μαζί με το γεγονός που είναι δεμένο πάνω της. */
async function dropRenewalTask(db: calendar.Db, tenantId: string, scope: calendar.Scope, last: string): Promise<calendar.Outcome> {
  const { rows, error } = await checklist.byTemplateWithError(db, scope.propertyId, scope.userId, `tenant:${tenantId}:lease_renew`);
  if (error) return failedWith(error);
  const drop = rows.filter(r => checklist.isOpen(r) && String(r.due_date ?? '').slice(0, 10) > last);
  if (!drop.length) return NONE;
  const events = drop.map(r => r.calendar_event_id).filter((id): id is string => !!id);
  if (events.length) {
    const { error: e } = await calendar.remove(db, events);
    if (e) return failedWith(e);
  }
  const { error: e } = await checklist.removeMany(db, drop.map(r => r.id));
  return e ? failedWith(e) : NONE;
}

/**
 * Η επιστροφή εγγύησης έρχεται στην ημέρα αποχώρησης όταν αυτή είναι νωρίτερα.
 * Όχι σε ημέρα που πέρασε: θα έφευγε αμέσως ως «ληξιπρόθεσμη». Με αποχώρηση σήμερα
 * μπαίνει αύριο: το email των 08:00 έχει ήδη φύγει και το επόμενο θα έλεγε το ίδιο.
 */
export async function moveDepositReturn(
  db: calendar.Db, tenantId: string, scope: calendar.Scope, day: string, today = athensToday(),
): Promise<calendar.Outcome> {
  if (day < today) return NONE;
  const { rows, error } = await calendar.deadlineRowsWithError(db, scope.propertyId, [`tenant:${tenantId}:deposit_return`]);
  if (error) return failedWith(error);
  const later = rows.filter(r => !isClosedStatus(r.status) && String(r.event_date ?? '').slice(0, 10) > day).map(r => r.id);
  if (!later.length) return NONE;
  const { error: e } = await calendar.updateMany(db, later, { event_date: day === today ? athensDatePlus(1) : day });
  return e ? failedWith(e) : NONE;
}

/** Σβήνει τις υπενθυμίσεις των δύο δηλώσεων ενός μισθωτή που διαγράφηκε. */
export const clearLeaseReminders = (db: calendar.Db, tenantId: string, scope: calendar.Scope): Promise<calendar.Outcome> =>
  calendar.clearSource(db, scope, { sources: [leaseDeadlineSource(tenantId, 'lease_decl'), leaseDeadlineSource(tenantId, 'lease_termination')] });

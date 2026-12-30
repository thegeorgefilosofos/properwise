// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΣΤΑ ΑΓΓΛΙΚΑ (φάση 6)
// ─────────────────────────────────────────────────────────────────────────
// TabCalendar, ο μήνας, η ατζέντα, η κάρτα και η φόρμα του γεγονότος, ο
// συγχρονισμός, η συνδρομή και η γραμμή «Ημερολόγιο προθεσμιών».
//
// ΤΙ ΜΕΝΕΙ ΕΛΛΗΝΙΚΟ, ΕΠΙΤΗΔΕΣ. Ό,τι γράφεται στη βάση (τίτλοι γεγονότων που
// φτιάχνει ο συγχρονισμός, κατηγορίες δαπανών), τα αρχεία (.ics, Excel,
// εκτύπωση) και οι σημειώσεις από το lib/tax/**: σημειώνονται `lang="el"` όπου φαίνονται.
// ═══════════════════════════════════════════════════════════════════════════
import { APP_FMT } from '@/lib/i18n/en/app/format';
import { MONTHS_EN } from '@/lib/i18n/en/dates';
import { taxEventTitleEn } from '@/lib/i18n/taxTitleEn';
import { leaseTitleEn, holidayEn } from '@/lib/i18n/greekLineEn';

const f = APP_FMT;
const count = (n: number, one: string, many: string) => `${f.fn(n)} ${n === 1 ? one : many}`;
const days = (n: number) => count(n, 'day', 'days');

export const CALENDAR_EN = {
  /** Ο τίτλος όπως φαίνεται: της φορολογικής προθεσμίας από το είδος της, κάθε άλλου όπως γράφτηκε. */
  eventTitle: (e: { source?: string | null; title: string }) => taxEventTitleEn(e.source, e.title) ?? leaseTitleEn(e.source, e.title) ?? e.title,
  /** Η αργία στα αγγλικά, από το ελληνικό της όνομα (lib/calendar/greekHolidays.ts). */
  holidayName: holidayEn,
  /** Τα μηνύματα του `saved()` (χωρίς τελεία· τη βάζει το `failed`). */
  err: {
    imported: 'The events weren’t imported', expense: 'The expense wasn’t added to Expenses', moved: 'The move wasn’t saved',
    series: 'The series wasn’t updated', exception: 'The change for that day wasn’t saved', dayRemoved: 'The day wasn’t removed from the series',
    cutDate: 'The series wasn’t cut at the right date', newSeries: 'The new series wasn’t created', completion: 'The completion wasn’t saved',
    status: 'The status wasn’t saved', restClosed: 'The other installments weren’t closed', expenseRemoved: 'The expense wasn’t deleted',
    deleted: 'The event wasn’t deleted', seriesDeleted: 'The series wasn’t deleted', cut: 'The series wasn’t cut',
    bulkPaid: 'The events weren’t marked as paid', bulkDeleted: 'The events weren’t deleted',
  } as Record<string, string>,
  cat: { tax: 'Tax', financial: 'Financial', bills: 'Bills', maintenance: 'Maintenance', contract: 'Contract', tenant: 'Tenant', reminder: 'Reminder' } as Record<string, string>,
  status: { pending: 'Pending', paid: 'Paid', in_progress: 'In progress', cancelled: 'Canceled' } as Record<string, string>,
  priority: { low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical' } as Record<string, string>,
  repeat: { weekly: 'Every week', monthly: 'Every month', bimonthly: 'Every 2 months', quarterly: 'Every 3 months', biannual: 'Every 6 months', annual: 'Every year' } as Record<string, string>,
  cadence: { m1: 'every month', m2: 'every two months', m3: 'every three months', m4: 'every four months', m6: 'every six months', m12: 'every year', d1: 'every day', d7: 'every week', d14: 'every other week' } as Record<string, string>,
  past: { overdue: 'Overdue', expired: 'Expired', passed: 'Passed' } as Record<string, string>,
  whoLabel: { app: 'We prepare it', owner: 'You', accountant: 'Your accountant' } as Record<string, string>,
  confidence: { statutory: 'Date set by law', announced: 'Last year’s date' } as Record<string, string>,
  confidenceHint: { statutory: 'A fixed deadline set by law.', announced: 'The exact date is announced every year. Here we show last year’s; confirm it at the source.' } as Record<string, string>,
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  monthName: (m: number) => MONTHS_EN[m] ?? '',
  dayMonth: (d: number, m: number) => `${d} ${MONTHS_EN[m] ?? ''}`,
  dueStart: (d: number | null | undefined) => (d == null ? null : d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d === -1 ? 'Yesterday' : d > 1 ? `In ${days(d)}` : `${days(-d)} ago`),
  alert: (overdue: number, expiring: number) => {
    const parts = [overdue > 0 ? `${f.fn(overdue)} overdue` : '', expiring > 0 ? `${f.fn(expiring)} ${expiring === 1 ? 'expires' : 'expire'}` : ''].filter(Boolean);
    return parts.length ? parts.join(' · ') : null;
  },
  // TabCalendar
  noneInFile: 'No events were found in the file.',
  newShort: 'New',
  lastUpdated: (at: Date) => `Updated ${at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`,
  /** Η πηγή της γραμμής στο φύλλο της ημέρας (lib/home/agenda.ts, `SOURCE_TAG_LABEL`). */
  sourceTag: { aade: 'AADE', lease: 'Lease', bill: 'Bill', loan: 'Loan', booking: 'Booking' } as Record<string, string>,
  imported: (n: number) => `Imported ${count(n, 'event', 'events')}.`,
  fileUnread: 'The file couldn’t be read.',
  notSaved: 'The event wasn’t saved. Try again.',
  allPaid: ['Was all the tax paid?', (n: number) => `If you paid in one go, the other installments of the same return close too (${f.fn(n)}). If you pay in installments, leave them open.`, 'Close the others', 'I pay in installments'] as const,
  delExpense: ['Delete the expense too?', 'The payment had also been added to the property’s expenses from the reminder.', 'Delete expense'] as const,
  delOne: 'Delete event?',
  delMany: (n: number) => `Delete ${count(n, 'event', 'events')}?`,
  del: 'Delete',
  cancel: 'Cancel',
  tasks: 'To-dos',
  more: 'More',
  menu: { bulk: 'Select several', bulkEnd: 'Done selecting', hideFilters: 'Hide filters', refresh: 'Refresh now', phone: 'On your phone', ics: 'Download .ics', importIcs: 'Import .ics', excel: 'Download Excel (in Greek)', print: 'Print (in Greek)' },
  sync: ['Add ', 'to your phone'],
  view: 'View', month: 'Month', agenda: 'Agenda', prev: 'Previous', next: 'Next',
  searchLabel: 'Search events by title', find: 'Find', findEvent: 'Find an event',
  newEvent: 'New event',
  selected: (n: number) => `${f.fn(n)} selected`,
  paidBtn: 'Paid', selectAll: 'Select all',
  filters: 'Filters', clear: 'Clear', closeFilters: 'Close filters',
  category: 'Category', statusLabel: 'Status', all: 'All', range: 'Dates', from: 'From', to: 'To',
  presets: ['This month', 'Next 30 days', 'This year'],
  wholeMonth: 'Whole month', nothingToday: 'Nothing on this day. ',
  sections: ['Overdue', 'Past reminders', 'Next 7 days', 'In 8 to 30 days', 'Later', 'Done and canceled'],
  emptyTitle: 'No events yet',
  noneTitle: 'No events match these filters',
  scopeEdit: ['Edit a repeating event', 'Which occurrences should the changes apply to?'],
  scopeDelete: ['Delete a repeating event', 'What do you want to delete?'],
  scope: ['Only this event', 'This and the following ones', 'The whole series'],
  // EventDetails
  who: 'Who', whereLabel: 'Where', deadline: 'Deadline', sources: 'Sources',
  // Subscribe
  copied: 'Copied', copy: 'Copy',
  sub: {
    title: 'Live subscription',
    subtitle: 'Connect once and your calendar updates by itself, in Google, Apple or Outlook. It carries all your properties: events, bills coming due, rent installments and to-dos with a deadline.',
    creating: 'Creating the link…',
    link: 'Subscription link',
    linkHint: 'A personal link: it shows all your properties, with the event names. Don’t share it.',
    busy: 'Blocking on Airbnb or Booking',
    busyHint: 'Paste it into each channel’s “Import calendar”. Every booking blocks the dates everywhere, without the guest’s name.',
    manual: 'By hand in Google Calendar: “Other calendars”, then “From URL”, and paste the link.',
  },
  feed: {
    title: 'Deadlines calendar',
    desc: 'Bills, rent installments, to-dos and events, in your phone’s or computer’s calendar. You add it once and it updates by itself.',
    unavailable: 'Your account doesn’t have a calendar address yet.',
    hint: 'Anyone with the address can read your deadlines. They can’t change anything, and you can cancel it here at any time. It also expires by itself.',
    rotateHint: 'The current address stops answering at once, on every device where it was added.',
    notRotated: 'The address didn’t change',
    add: 'Add to calendar',
  },
  // EventCard
  card: {
    addTo: 'Add to a calendar', share: 'Share', apple: 'Apple / download .ics', edit: 'Edit', actions: 'Actions', select: 'Select',
    undo: 'Undo', complete: 'Complete', recurring: 'Repeating', link: 'Link', whoTitle: 'Who does this job', series: 'Repeating series',
    next: (date: string) => `next ${date}`, until: (n: number, date: string) => `${f.fn(n)} in total until ${date}`, total: '\u00a0·\u00a0total ',
    collapse: 'Collapse', expand: 'Breakdown',
  },
  // EventModal
  modal: {
    noTime: 'no time', none: 'No time', saving: 'Saving…', save: 'Save', add: 'Add', title: 'Title', titlePh: 'Boiler service, Friday 10:00',
    set: 'Set: ', date: 'Date', time: 'Time', holiday: 'Public holiday: ', weekend: 'Weekend',
    conflict: (n: number) => `You already have ${n === 1 ? 'an event' : `${f.fn(n)} events`} at that time.`,
    less: 'Less', details: 'Details', priority: 'Priority', amount: 'Amount', duration: 'Duration',
    durations: ['No duration', '30 minutes', '1 hour', '1 hour 30 minutes', '2 hours', '3 hours'],
    alsoExpense: ['Also add it to ', 'Expenses', ' and the ', 'Budget'],
    phone: 'Phone', email: 'Email address', invite: 'Invitation', byEmail: 'By email', icsFile: 'Calendar file',
    attachment: 'Link to an invoice or contract', frequency: 'Repeat frequency', ends: 'Repeat ends',
    endModes: ['Never', 'On a date', 'After a number of times'], until: 'Repeat until', count: 'Number of repeats', countPh: '12 times',
    notes: 'Notes', notesPh: 'Instructions, account number…',
  },
  // MonthView
  eventsN: (n: number) => count(n, 'event', 'events'),
  staysN: (n: number) => count(n, 'booking', 'bookings'),
  pendingTitle: 'Sum of the pending amounts, this month only',
  pending: (amount: string) => `${amount} pending`,
  paidN: (n: number) => `${f.fn(n)} paid`,
  dayAria: (d: number, m: number, events: number, guests: readonly string[]) => `${d} ${MONTHS_EN[m] ?? ''}${events ? `, ${count(events, 'event', 'events')}` : ''}${guests.length ? `, ${guests.length === 1 ? 'booking' : 'bookings'}: ${guests.join(', ')}` : ''}`,
  open: (title: string) => `Open: ${title}`,
  more3: (n: number) => `${f.fn(n)} more`,
  nights: (n: number) => count(n, 'night', 'nights'),
  arrival: (date: string) => `Arrival ${date} · no departure recorded`,
  stayRange: (a: string, b: string) => `${a} to ${b}`,
  // AutoPullPanel
  pull: {
    leases: { label: 'Rent and leases', unit: (n: number) => count(n, 'tenant', 'tenants'), empty: 'No tenants yet' },
    bookings: { label: 'Bookings', unit: (n: number) => count(n, 'booking', 'bookings'), empty: 'No bookings yet' },
    tax: { label: 'Tax (AADE)', unit: (n: number) => count(n, 'deadline', 'deadlines'), empty: 'No deadlines coming up' },
    loans: { label: 'Loan installments', unit: (n: number) => count(n, 'loan', 'loans'), empty: 'You haven’t added a loan' },
    bills: { label: 'Bills', unit: (n: number) => count(n, 'bill', 'bills'), empty: 'You haven’t added a bill' },
    maintenance: { label: 'Maintenance', unit: (n: number) => count(n, 'job', 'jobs'), empty: 'No maintenance jobs' },
  } as Record<string, { label: string; unit: (n: number) => string; empty: string }>,
  syncFailed: 'The sync didn’t finish. Try again; the data is rebuilt from its source.',
  modeHint: ['Short-term rental: I pull in the bookings with the guest’s name.', 'Long-term rental: I pull in rent collection and lease end dates.', 'I pull in everything about this property automatically.'],
  smartSync: 'Smart sync', shortTerm: 'Short-term', longTerm: 'Long-term',
  tapSource: ' Tap a source to pull it in.',
  lastSync: 'Last sync: ',
  syncing: 'Syncing…',
  updated: (n: number) => `Updated · ${f.fn(n)}`,
  dimNote: 'The faded sources don’t have data to pull in yet. As soon as you add the first entry, they light up by themselves.',
  taxNote: 'Tax deadlines come in by themselves, every morning and whenever you change the property. “Tax (AADE)” here refreshes them at once.',
  taxBasis: 'They are based on AADE’s framework (ENFIA issue and installments, returns), in Greek. Double-check:',
};

export type CalendarEn = typeof CALENDAR_EN;

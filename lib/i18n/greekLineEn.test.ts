// npx tsx lib/i18n/greekLineEn.test.ts
import { leaseTitleEn, holidayEn, bookLineEn } from './greekLineEn';
import { CALENDAR_EN } from './en/app/calendar';
import { greekHolidays } from '@/lib/calendar/greekHolidays';
import { bookEntries } from '@/lib/accounting/bookEntries';
import { tenantScheduleRows } from '@/app/dashboard/components/TabTenantHelpers';

let fail = 0, n = 0;
const ok = (name: string, c: boolean) => { n++; if (!c) { fail++; console.error('✗ ' + name); } };
const greek = /\p{Script=Greek}/u;

// Κάθε γεγονός που γράφει η μίσθωση, από την ίδια τη συνάρτηση που τα φτιάχνει.
const { events } = tenantScheduleRows({ id: 't1', full_name: 'Jane Doe', monthly_rent: 600, deposit_amount: 600, lease_start: '2026-01-01', lease_end: '2028-12-31' } as Parameters<typeof tenantScheduleRows>[0], 'p', 'u');
ok('βγήκαν γεγονότα', events.length >= 5);
for (const e of events) ok(e.title, !greek.test(CALENDAR_EN.eventTitle({ source: e.source as string, title: e.title })));
ok('εκπρόθεσμο ενοίκιο', leaseTitleEn('rent_payment:1', 'Ενοίκιο Ιανουαρίου, Jane') === 'Rent for January, Jane');
ok('χωρίς όνομα', leaseTitleEn('tenant:1:rent_due', 'Λήξη πληρωμής ενοικίου, ενοικιαστής') === 'Rent due, tenant');
ok('ο τίτλος του χρήστη μένει', leaseTitleEn('tenant:1:rent_due', 'Πάρε την Ελένη') === null && leaseTitleEn('manual', 'Λήξη μίσθωσης, Χ') === null);
for (const y of [2026, 2027]) for (const h of Object.values(greekHolidays(y))) ok(h, !greek.test(holidayEn(h)));
const [rent, stay] = bookEntries({ rent: [{ paid: true, amount: 626, period_month: 11, period_year: 2026, due_date: '2026-11-01' }] as Parameters<typeof bookEntries>[0]['rent'],
  stays: [{ check_in: '2026-10-14', gross_guest_paid: 604, channel: 'airbnb' }] as Parameters<typeof bookEntries>[0]['stays'], expenses: [], platformFees: [] });
ok('ενοίκιο στο βιβλίο', bookLineEn(rent.source, rent.description) === 'Rent for November 2026');
ok('διαμονή στο βιβλίο', !!stay && !greek.test(bookLineEn(stay.source, stay.description)));
ok('δαπάνη του χρήστη μένει', bookLineEn('expense', 'Υδραυλικός') === 'Υδραυλικός');
console.log(`${n - fail} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);

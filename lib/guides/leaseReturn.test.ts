// npx tsx lib/guides/leaseReturn.test.ts
// Οι προθεσμίες της διαταγής απόδοσης (ΚΠολΔ 637 και 640) και τα πρόστιμα του άρθρου 65 ν. 5369/2026.
import { LEASE_RETURN, BED_LETTING } from './leaseReturn';
import { SOURCES } from './sources';

let p = 0, f = 0;
const ok = (n: string, c: boolean) => { if (c) p++; else { f++; console.error('✗ ' + n); } };
ok('όχληση 15 ημέρες πριν από την αίτηση (άρθρο 637)', LEASE_RETURN.arrearsNoticeDays === 15);
ok('εκτέλεση μετά από 20 ημέρες, ή 2 μήνες στη λήξη (άρθρο 640 παρ. 3)', LEASE_RETURN.arrearsEnforceDays === 20 && LEASE_RETURN.expiryEnforceMonths === 2);
ok('πρόσκληση 3 μήνες πριν από τη λήξη (άρθρο 637)', LEASE_RETURN.expiryNoticeMonths === 3);
ok('ανακοπή σε 15 εργάσιμες (άρθρο 640 παρ. 2)', LEASE_RETURN.objectionWorkingDays === 15);
ok('κρεβάτια: 10.000€ και 5.000€ (άρθρο 65 παρ. 3)', BED_LETTING.fine === 10000 && BED_LETTING.landlordFine === 5000);
ok('οι πηγές είναι τα ΦΕΚ', SOURCES.law5303.url.endsWith('/1/2026/81/pdf') && SOURCES.law5282.url.endsWith('/1/2026/30/pdf') && SOURCES.law5369.url.endsWith('/1/2026/219/pdf'));
console.log(f ? `✗ leaseReturn: ${f} απέτυχαν` : `✓ leaseReturn: ${p} έλεγχοι πέρασαν`);
if (f) process.exit(1);

// npx tsx lib/guides/leaseCivil.test.ts
//
// Οι αριθμοί του Αστικού Κώδικα που γράφουν οι οδηγοί του πρωτοκόλλου
// παράδοσης και της απόδειξης ενοικίου (άρθρα 250, 253, 602 και 603).
import { CIVIL_LEASE, CIVIL_PAGES, LAW_1703_UNTIL, limitationEnd } from './leaseCivil';
import { SOURCES } from './sources';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

ok('φθορές: η αξίωση του εκμισθωτή παραγράφεται σε έξι μήνες από την ανάληψη (άρθρο 602)', CIVIL_LEASE.landlordDamageClaimMonths === 6);
ok('δαπάνες: η αξίωση του μισθωτή παραγράφεται σε έξι μήνες από τη λήξη (άρθρο 603)', CIVIL_LEASE.tenantExpenseClaimMonths === 6);
ok('μισθώματα: πενταετής παραγραφή (άρθρο 250 αρ. 16)', CIVIL_LEASE.rentClaimYears === 5);
ok('η παραγραφή μετρά από το τέλος του έτους (άρθρο 253)', limitationEnd(2026, CIVIL_LEASE.rentClaimYears) === '2031-12-31');
ok('κατοικία: ελάχιστη τριετία (άρθρο 2 παρ. 1 ν. 1703/1987, όπως ισχύει)', CIVIL_LEASE.residentialMinYears === 3);
ok('εγγύηση: το όριο των δύο μισθωμάτων ίσχυσε έως 30/06/1997', CIVIL_LEASE.formerDepositCapMonths === 2 && LAW_1703_UNTIL === '1997-06-30');
ok('οι νόμοι της μίσθωσης κατοικίας έχουν πηγή', SOURCES.law1703.url.endsWith('/1/1987/78/pdf') && SOURCES.law2235.url.endsWith('/1/1994/145/pdf'));
ok('η πηγή είναι το ΦΕΚ του Αστικού Κώδικα', SOURCES.civil.url.endsWith('/1/1984/164/pdf'));
ok('οι σελίδες του PDF είναι στη σειρά του Κώδικα', CIVIL_PAGES.limitation < CIVIL_PAGES.payment && CIVIL_PAGES.payment < CIVIL_PAGES.leaseStart
  && CIVIL_PAGES.leaseStart < CIVIL_PAGES.leaseDuties && CIVIL_PAGES.leaseDuties < CIVIL_PAGES.leaseEnd);

console.log(fail ? `✗ leaseCivil: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ leaseCivil: ${pass} έλεγχοι πέρασαν`);
if (fail) process.exit(1);

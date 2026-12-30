// npx tsx lib/portal/checkinForm.test.ts
import { readFileSync, readdirSync } from 'node:fs';
import { checkinProblem, CHECKIN_MAX_GUESTS, CHECKIN_ARRIVAL_BACK_DAYS, CHECKIN_ARRIVAL_AHEAD_DAYS } from './checkinForm';
import { CHECKIN_EN } from '../i18n/en/recipients';

let n = 0, fail = 0;
const ok = (name: string, c: boolean) => { n++; if (!c) { fail++; console.error('✗ ' + name); } };
const T = '2026-12-30';
const good = { idNumber: 'AB123456', nationality: 'Ελληνική', birthDate: '1990-01-01', arrival: '2027-01-10', guests: '2' };
const p = (x: Partial<typeof good>) => checkinProblem({ ...good, ...x }, T);
ok('σωστά στοιχεία', p({}) === null);
ok('χωρίς ημερομηνίες και άτομα', p({ birthDate: '', arrival: '', guests: '' }) === null);
ok('ταυτότητα και εθνικότητα', p({ idNumber: '' }) === 'idNumber' && p({ nationality: ' ' }) === 'nationality');
ok('γέννηση στο μέλλον ή τον 19ο αιώνα', p({ birthDate: '2030-01-01' }) === 'birthDate' && p({ birthDate: '1850-01-01' }) === 'birthDate');
ok('άφιξη πριν από χρόνια', p({ arrival: '2020-01-01' }) === 'arrival' && p({ arrival: '2026-12-20' }) === null && p({ arrival: '2035-01-01' }) === 'arrival');
ok('άτομα', p({ guests: '0' }) === 'guests' && p({ guests: '99999999999' }) === 'guests' && p({ guests: '4' }) === null);
// Τα όρια της σελίδας είναι τα όρια της βάσης.
const dir = 'supabase/migrations';
const sql = readdirSync(dir).filter(f => f.endsWith('.sql')).sort().map(f => readFileSync(`${dir}/${f}`, 'utf8')).filter(s => /function public\.submit_checkin/.test(s)).pop() ?? '';
ok('ίδια όρια με τη βάση', sql.includes(`current_date - ${CHECKIN_ARRIVAL_BACK_DAYS}`) && sql.includes(`current_date + ${CHECKIN_ARRIVAL_AHEAD_DAYS}`) && sql.includes(`p_guests > ${CHECKIN_MAX_GUESTS}`));
ok('και στα αγγλικά', (['idNumber', 'nationality', 'birthDate', 'arrival', 'guests'] as const).every(k => typeof CHECKIN_EN.problem[k] === 'string') && CHECKIN_EN.problem.guests.includes(String(CHECKIN_MAX_GUESTS)));
console.log(`${n - fail} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);

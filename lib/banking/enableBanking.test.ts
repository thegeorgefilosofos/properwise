// npx tsx lib/banking/enableBanking.test.ts
//
// Ο ΠΡΟΣΑΡΜΟΓΕΑΣ ΠΑΝΩ ΣΤΑ ΠΑΡΑΔΕΙΓΜΑΤΑ ΤΗΣ ΤΕΚΜΗΡΙΩΣΗΣ
// (https://enablebanking.com/docs/api/reference/, 29/12/2026). Κανένα δίκτυο.
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { enableBanking, EnableBankingError, mapTransactions, packRef, pemOf, signToken, unpackRef, EB_API } from './enableBanking';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const NOW = Date.parse('2026-12-29T12:00:00Z');
const read = (s: string) => JSON.parse(Buffer.from(s, 'base64url').toString());

// ── Το διακριτικό ──────────────────────────────────────────────────────────
{
  const [h, b, s] = signToken('app-1', privateKey, NOW).split('.');
  ok('κεφαλή: RS256 με το αναγνωριστικό της εφαρμογής', JSON.stringify(read(h)) === JSON.stringify({ typ: 'JWT', alg: 'RS256', kid: 'app-1' }));
  ok('σώμα: εκδότης, κοινό, ώρα', read(b).iss === 'enablebanking.com' && read(b).aud === 'api.enablebanking.com' && read(b).iat === NOW / 1000 && read(b).exp - read(b).iat === 300);
  ok('η υπογραφή επαληθεύεται με το δημόσιο κλειδί', createVerify('RSA-SHA256').update(`${h}.${b}`).verify(publicKey, Buffer.from(s, 'base64url')));
  ok('κλειδί με «\\n» από μεταβλητή περιβάλλοντος', pemOf(privateKey.replace(/\n/g, '\\n')) === privateKey.trim());
}

// ── Οι κινήσεις ────────────────────────────────────────────────────────────
const T = (o: object) => ({ entry_reference: '5561990681', transaction_amount: { currency: 'EUR', amount: '650.00' }, credit_debit_indicator: 'CRDT', status: 'BOOK',
  booking_date: '2026-12-29', value_date: '2026-12-28', debtor: { name: 'ΔΗΜΗΤΡΙΟΥ ΝΙΚΟΣ' }, creditor: { name: 'ΔΟΚΙΜΗ ΜΑΡΙΑ' }, remittance_information: ['RF112612EBEBEBEB00', 'ΕΝΟΙΚΙΟ'], reference_number: 'RF112612EBEBEBEB00', ...o });
{
  const [t] = mapTransactions([T({})], 'eb', new Map());
  ok('πίστωση: θετικό ποσό, ημέρα λογιστικοποίησης, πληρωτής ο εντολέας', t.amount === 650 && t.date === '2026-12-29' && t.counterparty === 'ΔΗΜΗΤΡΙΟΥ ΝΙΚΟΣ');
  ok('η αναφορά μένει στο κείμενο, μία φορά', t.description === 'RF112612EBEBEBEB00 ΕΝΟΙΚΙΟ');
  const [d] = mapTransactions([T({ credit_debit_indicator: 'DBIT' })], 'eb', new Map());
  ok('χρέωση: αρνητικό, αντισυμβαλλόμενος ο δικαιούχος', d.amount === -650 && d.counterparty === 'ΔΟΚΙΜΗ ΜΑΡΙΑ');
  ok('μόνο λογιστικοποιημένες', ['PDNG', 'HOLD', 'SCHD', 'CNCL', 'RJCT', 'OTHR', undefined].every(s => mapTransactions([T({ status: s })], 'eb', new Map()).length === 0));
  ok('χωρίς φορά, ποσό ή ημέρα: τίποτα', [{ credit_debit_indicator: 'X' }, { transaction_amount: { currency: 'EUR', amount: 'abc' } }, { transaction_amount: null }, { booking_date: null, value_date: null, transaction_date: null }]
    .every(o => mapTransactions([T(o)], 'eb', new Map()).length === 0));
  const no = { entry_reference: null };
  const a = mapTransactions([T(no), T(no)], 'eb', new Map()), b = mapTransactions([T(no), T(no)], 'eb', new Map());
  ok('χωρίς αναγνωριστικό: ίδιο αποτύπωμα σε κάθε ανάγνωση', a[0].providerTxnId === b[0].providerTxnId && a[1].providerTxnId === b[1].providerTxnId);
  ok('δύο ολόιδιες την ίδια ημέρα μετρούν ως δύο', a.length === 2 && a[0].providerTxnId !== a[1].providerTxnId);
  ok('το `transaction_id` δεν χρησιμοποιείται: αλλάζει από ανάγνωση σε ανάγνωση', mapTransactions([T({ ...no, transaction_id: 'x' })], 'eb', new Map())[0].providerTxnId === a[0].providerTxnId);
}
ok('ίδια αναφορά σε σελίδες που επικαλύπτονται: μία κίνηση', mapTransactions([T({}), T({})], 'k1', new Map()).length === 1);
ok('ίδια αναφορά με άλλο ποσό: δύο διαφορετικές', new Set(mapTransactions([T({}), T({ transaction_amount: { currency: 'EUR', amount: '5.00' } })], 'k1', new Map()).map(t => t.providerTxnId)).size === 2);
const AC = [{ uid: 'u1', key: 'k1' }, { uid: 'u2', key: 'k2' }];
ok('συνεδρία και λογαριασμοί σε μία τιμή', JSON.stringify(unpackRef(packRef('s1', AC))) === JSON.stringify({ session: 's1', accounts: AC }));
ok('ίδια αναφορά σε δύο λογαριασμούς: δύο κινήσεις', mapTransactions([T({})], 'k1', new Map())[0].providerTxnId !== mapTransactions([T({})], 'k2', new Map())[0].providerTxnId);

// ── Οι κλήσεις ─────────────────────────────────────────────────────────────
const calls: Array<{ m: string; u: string; b: Record<string, unknown> | null; a: string }> = [];
const api = (routes: Record<string, (u: URL) => [number, unknown]>) => enableBanking({ appId: 'app-1', privateKey, now: () => NOW, fetch: (async (u: string, i: RequestInit) => {
  const url = new URL(u); const m = String(i.method);
  calls.push({ m, u: url.pathname + url.search, b: i.body ? JSON.parse(String(i.body)) : null, a: (i.headers as Record<string, string>).Authorization });
  const [s, j] = (routes[`${m} ${url.pathname}`] ?? (() => [404, { error: 'NO' }]))(url);
  return new Response(JSON.stringify(j), { status: s });
}) as typeof fetch });

async function main() {
  const BANKS = { aspsps: [{ name: 'Alpha Bank', country: 'GR', logo: 'https://x/', maximum_consent_validity: 7_776_000 }] };
  const p = api({
    'GET /aspsps': () => [200, BANKS],
    'POST /auth': () => [200, { url: 'https://auth.enablebanking.com/ais/start?sessionid=1', authorization_id: 'a1', psu_id_hash: 'h' }],
    'POST /sessions': () => [200, { session_id: 's1', access: { valid_until: '2027-03-01T00:00:00Z' }, accounts: [{ uid: 'u1', identification_hash: 'H1.x/=', account_id: { iban: 'GR1601101250000000012300695' } }, { uid: 'u2', account_id: { iban: 'GR00' } }, { account_id: null }] }],
    'GET /sessions/s1': () => [200, { status: 'EXPIRED', access: { valid_until: '2027-03-01T00:00:00Z' } }],
    'DELETE /sessions/s1': () => [200, { message: 'OK' }],
    'GET /accounts/u1/transactions': u => (u.searchParams.get('continuation_key') ? [200, { transactions: [T({})], continuation_key: null }] : [200, { transactions: [], continuation_key: 'k2' }]),
  });
  const [bank] = await p.institutions('GR');
  ok('τράπεζα από χώρα και όνομα', bank.id === 'GR/Alpha Bank' && calls[0].u.includes('country=GR') && calls[0].u.includes('service=AIS'));
  ok('κάθε κλήση με διακριτικό', calls[0].a.startsWith('Bearer ey') && EB_API === 'https://api.enablebanking.com');
  const s = await p.startConnection({ institutionId: bank.id, redirectUrl: 'https://properwise.gr/api/banking', reference: 'c1' });
  const auth = calls.find(c => c.u === '/auth')!.b as { access: { valid_until: string; balances: boolean }; aspsp: object; state: string; psu_type: string };
  ok('η συγκατάθεση δεν ξεπερνά όσο δίνει η τράπεζα', Date.parse(auth.access.valid_until) <= NOW + 7_776_000_000 && Date.parse(auth.access.valid_until) > NOW + 7_700_000_000);
  ok('ζητάμε μόνο κινήσεις, όχι υπόλοιπα', auth.access.balances === false && auth.psu_type === 'personal' && auth.state === 'c1');
  ok('γυρίζει τη διεύθυνση της τράπεζας', s.authUrl.startsWith('https://auth.enablebanking.com/'));
  const f = await p.finishConnection('code', 'gr16 0110 1250 0000 0001 2300 695');
  ok('κρατιέται μόνο ο λογαριασμός είσπραξης, με σταθερό αποτύπωμα', /^s1\|u1~[0-9a-f]{12}$/.test(f.externalRef) && f.externalRef === (await p.finishConnection('code', 'GR1601101250000000012300695')).externalRef);
  ok('χωρίς ορισμένο IBAN: όσοι εγκρίθηκαν', unpackRef((await p.finishConnection('code', null)).externalRef).accounts.length === 2);
  const missed = async (accounts: unknown[]) => {
    const from = calls.length;
    const code = await api({ 'POST /sessions': () => [200, { session_id: 's1', accounts }], 'DELETE /sessions/s1': () => [200, {}] }).finishConnection('code', 'GR99').then(() => '', e => (e as EnableBankingError).code);
    return { code, closed: calls.slice(from).some(c => c.m === 'DELETE') };
  };
  const other = await missed([{ uid: 'u2', account_id: { iban: 'GR00' } }]);
  ok('ο λογαριασμός είσπραξης λείπει: κλείνει και το λέει', other.code === 'RENT_ACCOUNT_MISSING' && other.closed);
  ok('κανένας αναγνώσιμος λογαριασμός: το ίδιο', (await missed([{ account_id: { iban: 'GR99' } }])).code === 'RENT_ACCOUNT_MISSING');
  ok('ένας λογαριασμός χωρίς IBAN από την τράπεζα: δεκτός', (await missed([{ uid: 'u9', account_id: null }])).code === '');
  ok('η κατάσταση μεταφράζεται', (await p.connectionStatus('s1|u1')).status === 'expired');
  const tx = await p.transactions('s1|u1', '2026-12-20');
  ok('άδεια σελίδα με συνέχεια δεν σταματά την ανάγνωση', tx.length === 1 && calls.some(c => c.u.includes('continuation_key=k2') && c.u.includes('date_from=2026-12-20')));
  const from = calls.length;
  ok('η ώρα πέρασε: ούτε κλήση', (await p.transactions('s1|u1', null, NOW).then(() => '', e => (e as EnableBankingError).code)) === 'DEADLINE' && calls.length === from);
  ok('ατελείωτες σελίδες: σφάλμα, όχι μισή ανάγνωση', (await api({ 'GET /accounts/u1/transactions': () => [200, { transactions: [T({})], continuation_key: 'k' }] }).transactions('s1|u1', null).then(() => '', e => (e as EnableBankingError).code)) === 'TOO_MANY_PAGES');
  await p.close('s1|u1');
  ok('διακοπή', calls.some(c => c.m === 'DELETE' && c.u === '/sessions/s1'));
  let e: unknown = null;
  try { await api({ 'GET /accounts/u1/transactions': () => [429, { error: 'ASPSP_RATE_LIMIT_EXCEEDED', message: 'με στοιχεία' }] }).transactions('s1|u1', null); } catch (x) { e = x; }
  ok('σφάλμα με τον κωδικό του παρόχου, χωρίς το κείμενό του', e instanceof EnableBankingError && e.code === 'ASPSP_RATE_LIMIT_EXCEEDED' && !e.message.includes('στοιχεία'));
  console.log(fail === 0 ? `✓ enable banking: ${pass} έλεγχοι` : `✗ ${fail} απέτυχαν`);
  if (fail) process.exit(1);
}
void main();

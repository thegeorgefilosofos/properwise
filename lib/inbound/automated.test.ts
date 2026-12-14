// npx tsx lib/inbound/automated.test.ts
import { readFileSync } from 'node:fs';
import { automatedSignal, supportDisposition, STRONG_SIGNALS } from './automated';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

// Ενας άνθρωπος που γράφει στην υποστήριξη: κανένα σήμα μαζικής αποστολής.
const HUMAN_FROM = 'Μαρία Παπά <maria.papa@example.com>';
const HUMAN_HEADERS = {
  'content-type': 'multipart/alternative; boundary="000000000000abcd"',
  'message-id': '<CAF=abc@mail.gmail.com>',
  'mime-version': '1.0',
  'dkim-signature': 'v=1; a=rsa-sha256; d=example.com',
  date: 'Mon, 14 Dec 2026 10:00:00 +0200',
  received: ['from a by b', 'from c by d'],
};

// ── Ο ΑΝΘΡΩΠΟΣ ΔΕΝ ΧΑΝΕΤΑΙ ────────────────────────────────────────────────
ok(automatedSignal({ from: HUMAN_FROM, headers: HUMAN_HEADERS }) === null, 'πραγματικό ανθρώπινο μήνυμα: κανένα σήμα');
ok(automatedSignal({ from: HUMAN_FROM, headers: null }) === null, 'χωρίς κεφαλίδες κρίνεται μόνο ο αποστολέας');
ok(automatedSignal({ from: HUMAN_FROM, headers: { 'auto-submitted': 'no' } }) === null, 'Auto-Submitted: no σημαίνει άνθρωπος (RFC 3834)');
ok(automatedSignal({ from: HUMAN_FROM, headers: { precedence: 'normal' } }) === null, 'Precedence: normal δεν είναι μαζικό');
ok(automatedSignal({ from: HUMAN_FROM, headers: { 'list-unsubscribe': '' } }) === null, 'κενή κεφαλίδα δεν μετρά');
ok(automatedSignal({ from: 'newsroom.editor@example.com', headers: null }) === null, 'όνομα που απλώς περιέχει «news» δεν είναι newsletter');

// ── ΚΑΘΕ ΣΗΜΑ ΜΟΝΟ ΤΟΥ ───────────────────────────────────────────────────
ok(automatedSignal({ from: HUMAN_FROM, headers: { 'List-Unsubscribe': '<mailto:u@x.example>' } }) === 'list-unsubscribe', 'List-Unsubscribe');
ok(automatedSignal({ from: HUMAN_FROM, headers: { 'list-id': 'Νέα <news.example.com>' } }) === 'list-id', 'List-Id');
ok(automatedSignal({ from: HUMAN_FROM, headers: { Precedence: 'bulk' } }) === 'precedence', 'Precedence: bulk');
ok(automatedSignal({ from: HUMAN_FROM, headers: { precedence: 'List' } }) === 'precedence', 'Precedence: list, χωρίς διάκριση πεζών');
ok(automatedSignal({ from: HUMAN_FROM, headers: { precedence: 'junk' } }) === 'precedence', 'Precedence: junk');
ok(automatedSignal({ from: HUMAN_FROM, headers: { 'Auto-Submitted': 'auto-replied' } }) === 'auto-submitted', 'Auto-Submitted: auto-replied');
ok(automatedSignal({ from: HUMAN_FROM, headers: { 'auto-submitted': 'auto-generated; owner-email="x@y"' } }) === 'auto-submitted', 'Auto-Submitted: auto-generated με παραμέτρους');
ok(automatedSignal({ from: HUMAN_FROM, headers: { 'X-Auto-Response-Suppress': 'All' } }) === 'x-auto-response-suppress', 'X-Auto-Response-Suppress');
ok(automatedSignal({ from: HUMAN_FROM, headers: { 'feedback-id': 'a:b:c:ESP' } }) === 'feedback-id', 'Feedback-ID');
ok(automatedSignal({ from: HUMAN_FROM, headers: { 'content-type': 'multipart/report; report-type=delivery-status' } }) === 'report', 'αναφορά παράδοσης (multipart/report)');
ok(automatedSignal({ from: HUMAN_FROM, headers: { 'content-type': { value: 'multipart/report', params: { 'report-type': 'delivery-status' } } } }) === 'report', 'Content-Type ως αντικείμενο {value, params}');

// ── ΤΟ ΣΧΗΜΑ ΤΟΥ ΠΑΡΟΧΟΥ: οι List-* μαζεμένες σε αντικείμενο `list` ─────────
ok(automatedSignal({ from: HUMAN_FROM, headers: { list: { unsubscribe: { url: 'https://x.example/u' } } } }) === 'list-unsubscribe', 'list.unsubscribe (αναλυμένες κεφαλίδες)');
ok(automatedSignal({ from: HUMAN_FROM, headers: { list: { id: { id: 'news.example.com' } } } }) === 'list-id', 'list.id (αναλυμένες κεφαλίδες)');
ok(automatedSignal({ from: HUMAN_FROM, headers: [{ name: 'List-Unsubscribe', value: '<https://x.example/u>' }] }) === 'list-unsubscribe', 'κεφαλίδες ως λίστα {name, value}');

// ── Ο ΑΠΟΣΤΟΛΕΑΣ ─────────────────────────────────────────────────────────
for (const local of ['noreply', 'no-reply', 'donotreply', 'do-not-reply', 'mailer-daemon', 'notifications', 'notification', 'newsletter', 'newsletters']) {
  ok(automatedSignal({ from: `${local}@example.com`, headers: HUMAN_HEADERS }) === 'sender', `αποστολέας ${local}@`);
}
ok(automatedSignal({ from: 'Εφαρμογή <No-Reply@Example.com>', headers: null }) === 'sender', 'no-reply με όνομα και κεφαλαία');

// ── ΤΑ ΙΣΧΥΡΑ ΣΗΜΑΤΑ ΚΕΡΔΙΖΟΥΝ ΤΑ ΑΣΘΕΝΗ ────────────────────────────────
ok(automatedSignal({ from: HUMAN_FROM, headers: { precedence: 'bulk', 'auto-submitted': 'auto-generated' } }) === 'auto-submitted', 'Precedence + Auto-Submitted: λέγεται το ισχυρό');
ok(automatedSignal({ from: HUMAN_FROM, headers: { 'feedback-id': 'a:b', 'list-id': '<l.example>' } }) === 'list-id', 'Feedback-ID + List-Id: λέγεται το ισχυρό');
ok(automatedSignal({ from: HUMAN_FROM, headers: { 'x-auto-response-suppress': 'All', 'content-type': 'multipart/report' } }) === 'report', 'X-Auto-Response-Suppress + report: λέγεται το ισχυρό');

// ── Η ΑΠΟΦΑΣΗ: ΤΟ ΕΙΔΟΣ ΔΕΝ ΑΛΛΑΖΕΙ ΠΟΤΕ ─────────────────────────────────
ok([...STRONG_SIGNALS].sort().join() === 'auto-submitted,list-id,list-unsubscribe,report,sender', 'ισχυρά σήματα: αποστολέας, report, Auto-Submitted, List-Id, List-Unsubscribe');

const human = supportDisposition('support', null);
ok(human.kind === 'support' && human.forward && human.ack && human.skipReason === null, 'ανθρώπινο μήνυμα: υποστήριξη, προώθηση, επιβεβαίωση');

// support@ με ισχυρό σήμα: γράφεται, δεν προωθείται, δεν απαντιέται.
for (const sig of ['sender', 'report', 'auto-submitted', 'list-id', 'list-unsubscribe'] as const) {
  const d = supportDisposition('support', sig);
  ok(d.kind === 'support', `support@ + ${sig}: το είδος μένει support`);
  ok(d.forward === false && d.ack === false, `support@ + ${sig}: χωρίς προώθηση και απάντηση`);
  ok(d.skipReason === `automated:${sig}`, `support@ + ${sig}: ο λόγος γράφεται`);
}

// support@ με ΜΟΝΟ ασθενές σήμα (π.χ. απάντηση από helpdesk): προωθείται, χωρίς επιβεβαίωση.
for (const [name, headers] of [
  ['Feedback-ID', { 'feedback-id': 'ticket:1:helpdesk' }],
  ['X-Auto-Response-Suppress', { 'x-auto-response-suppress': 'All' }],
  ['Precedence: bulk', { precedence: 'bulk' }],
] as const) {
  const d = supportDisposition('support', automatedSignal({ from: 'Agent <agent@helpdesk.example>', headers }));
  ok(d.forward === true && d.skipReason === null, `helpdesk με μόνο ${name}: προωθείται`);
  ok(d.ack === false, `helpdesk με μόνο ${name}: χωρίς αυτόματη επιβεβαίωση`);
  ok(d.kind === 'support', `helpdesk με μόνο ${name}: το είδος μένει support`);
}

// privacy@ και security@: ΠΟΤΕ δεν παραλείπονται, ούτε με ισχυρό σήμα.
for (const kind of ['privacy', 'security'] as const) {
  for (const sig of ['sender', 'list-unsubscribe', 'report', 'feedback-id'] as const) {
    const d = supportDisposition(kind, sig);
    ok(d.kind === kind, `${kind}@ + ${sig}: το είδος μένει ${kind}`);
    ok(d.forward === true && d.skipReason === null, `${kind}@ + ${sig}: προωθείται πάντα`);
    ok(d.ack === false, `${kind}@ + ${sig}: χωρίς αυτόματη επιβεβαίωση`);
  }
  const clean = supportDisposition(kind, null);
  ok(clean.forward && clean.ack && clean.kind === kind, `${kind}@ από άνθρωπο: προώθηση και επιβεβαίωση`);
}

// ── Η ΔΙΑΔΡΟΜΗ: ΠΡΩΤΑ Η ΓΡΑΜΜΗ, ΜΕΤΑ ΟΙ ΚΕΦΑΛΙΔΕΣ ─────────────────────────
const route = readFileSync('app/api/inbound/route.ts', 'utf8');
const upsertAt = route.indexOf(".from('support_inbox').upsert(");
const headersAt = route.indexOf('SUPPORT_HEADERS_TIMEOUT_MS)');
ok(upsertAt > 0 && headersAt > upsertAt, 'η γραμμή γράφεται πριν ζητηθούν οι κεφαλίδες');
ok(!/kind:\s*['"]automated['"]/.test(route) && route.includes('kind: disposition.kind'), 'η διαδρομή δεν αλλάζει ποτέ το είδος');
ok(route.includes('forward_error: disposition.skipReason'), 'ο λόγος της παράλειψης γράφεται στη γραμμή');

console.log(`\ninbound/automated.ts — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');

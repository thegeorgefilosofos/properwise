// npx tsx lib/inbound/automated.test.ts
import { automatedSignal, supportDisposition, AUTOMATED_KIND } from './automated';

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

// ── Η ΑΠΟΦΑΣΗ ΓΙΑ ΤΟ ΤΑΧΥΔΡΟΜΕΙΟ ΥΠΟΣΤΗΡΙΞΗΣ ───────────────────────────────
const human = supportDisposition('support', null);
ok(human.kind === 'support' && human.forward && human.ack, 'ανθρώπινο μήνυμα: υποστήριξη, προώθηση, επιβεβαίωση');
const sec = supportDisposition('security', null);
ok(sec.kind === 'security' && sec.forward && sec.ack, 'το είδος της διεύθυνσης μένει όπως ήρθε');
const bulk = supportDisposition('support', 'list-unsubscribe');
ok(AUTOMATED_KIND === 'automated', 'το είδος των αυτόματων λέγεται automated');
ok(bulk.kind === 'automated', 'μαζικό μήνυμα: είδος automated, όχι support');
ok(bulk.forward === false, 'μαζικό μήνυμα: καμία προώθηση στον ιδιοκτήτη');
ok(bulk.ack === false, 'μαζικό μήνυμα: καμία αυτόματη απάντηση');

console.log(`\ninbound/automated.ts — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');

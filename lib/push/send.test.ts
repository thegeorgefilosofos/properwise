// npx tsx lib/push/send.test.ts
import { readFileSync } from 'node:fs';
import { vapidKeys, TTL_SECONDS, isPushEndpointAllowed, sendPush, VAPID_PUBLIC_ENV, VAPID_PRIVATE_ENV, VAPID_SUBJECT_ENV, type PushEnv } from './send';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };
const eq = (a: unknown, b: unknown, m: string) => ok(a === b, `${m}\n   πήρα:    ${JSON.stringify(a)}\n   περίμενα: ${JSON.stringify(b)}`);

const full = {
  [VAPID_PUBLIC_ENV]: 'BLc4xhmTsoFEGSRhL4YRLFCbfIxjkK5',
  [VAPID_PRIVATE_ENV]: 'idiotiko-kleidi',
  [VAPID_SUBJECT_ENV]: 'mailto:kapoios@example.com',
};
const without = (k: string): PushEnv => { const e: PushEnv = { ...full }; delete e[k]; return e; };
const missing = (e: PushEnv) => (vapidKeys(e) as { missing?: string }).missing;

// ── ΜΕ ΤΑ ΤΡΙΑ, ΕΤΟΙΜΟΙ ────────────────────────────────────────────────────
{
  const k = vapidKeys(full);
  ok(!('missing' in k), 'με τα τρία κλειδιά δεν λείπει τίποτα');
  eq((k as { subject: string }).subject, 'mailto:kapoios@example.com', 'το θέμα περνά όπως δόθηκε');
}

// ── ΤΟ ΜΙΣΟ ΡΥΘΜΙΣΜΕΝΟ ΕΙΝΑΙ ΑΡΥΘΜΙΣΤΟ ΚΑΙ ΛΕΓΕΤΑΙ ΟΝΟΜΑΣΤΙΚΑ ────────────
// Χωρίς το όνομα αυτού που λείπει, το 503 της διαδρομής θα ήταν γρίφος: τρεις
// μεταβλητές, καμία ένδειξη ποια.
eq(missing(without(VAPID_PUBLIC_ENV)), VAPID_PUBLIC_ENV, 'λείπει το δημόσιο και το λέει');
eq(missing(without(VAPID_PRIVATE_ENV)), VAPID_PRIVATE_ENV, 'λείπει το ιδιωτικό και το λέει');
eq(missing(without(VAPID_SUBJECT_ENV)), VAPID_SUBJECT_ENV, 'λείπει το θέμα και το λέει');
eq(missing({}), VAPID_PUBLIC_ENV, 'με άδειο περιβάλλον αναφέρεται το πρώτο που λείπει');
eq(missing({ ...full, [VAPID_PRIVATE_ENV]: '   ' }), VAPID_PRIVATE_ENV, 'κλειδί από κενά είναι κλειδί που λείπει');

// ── ΤΑ ΟΝΟΜΑΤΑ ΕΙΝΑΙ ΣΥΜΒΟΛΑΙΟ ΜΕ ΤΟ VERCEL ──────────────────────────────
// Το δημόσιο ΠΡΕΠΕΙ να ξεκινά με `NEXT_PUBLIC_`: το ίδιο κλειδί το χρειάζεται
// και ο περιηγητής για να φτιάξει συνδρομή. Το ιδιωτικό ΔΕΝ επιτρέπεται.
ok(VAPID_PUBLIC_ENV.startsWith('NEXT_PUBLIC_'), 'το δημόσιο κλειδί φτάνει στον περιηγητή');
ok(!VAPID_PRIVATE_ENV.startsWith('NEXT_PUBLIC_'), 'το ιδιωτικό δεν φεύγει ποτέ από τον διακομιστή');
ok(!VAPID_SUBJECT_ENV.startsWith('NEXT_PUBLIC_'), 'ούτε το θέμα χρειάζεται στη σελίδα');

// ── ΜΙΑ ΗΜΕΡΑ ΖΩΗΣ ─────────────────────────────────────────────────────────
// Πιο πολύ δεν έχει νόημα: την επόμενη μέρα φεύγει νέα ειδοποίηση με τα
// σημερινά δεδομένα και η χθεσινή θα μιλούσε για προθεσμίες που πέρασαν.
eq(TTL_SECONDS, 86_400, 'το μήνυμα ζει μία ημέρα στην υπηρεσία push');

// ── ΜΟΝΟ ΥΠΗΡΕΣΙΕΣ PUSH (02.10.2026) ──────────────────────────────────────
ok(isPushEndpointAllowed('https://fcm.googleapis.com/fcm/send/abc'), 'Chrome/Android');
ok(isPushEndpointAllowed('https://updates.push.services.mozilla.com/wpush/v2/x'), 'Firefox');
ok(isPushEndpointAllowed('https://web.push.apple.com/QAbc'), 'Safari');
ok(!isPushEndpointAllowed('https://169.254.169.254/latest/meta-data'), 'όχι εσωτερική διεύθυνση');
ok(!isPushEndpointAllowed('https://evil.example.com/fcm.googleapis.com'), 'όχι άλλος host με το όνομα στο μονοπάτι');
ok(!isPushEndpointAllowed('https://fcm.googleapis.com.evil.com/x'), 'όχι host που απλώς ξεκινά με το όνομα');
ok(!isPushEndpointAllowed('http://fcm.googleapis.com/x'), 'μόνο https');
ok(!isPushEndpointAllowed('https://fcm.googleapis.com:8443/x'), 'χωρίς άλλη θύρα');

(async () => {
// ── Η ΕΙΣΑΓΩΓΗ ΤΗΣ ΒΙΒΛΙΟΘΗΚΗΣ ΤΑΙΡΙΑΖΕΙ ΜΕ ΟΣΑ ΕΞΑΓΕΙ (30.11.2026) ───────────
// Το web-push 4 είναι μόνο ESM και δεν έχει default export. Το tsx το
// συγχωρούσε, το Turbopack όχι: «Export default doesn't exist in target module»
// και το `next build` έσπαγε. Ελέγχουμε τα ονόματα που εισάγει το send.ts
// απέναντι στις πραγματικές εξαγωγές του πακέτου.
{
  const src = readFileSync('lib/push/send.ts', 'utf8');
  const line = src.split('\n').find(l => /^import\s.*from\s+'web-push';/.test(l)) || '';
  const pkg = JSON.parse(readFileSync('node_modules/web-push/package.json', 'utf8'));
  const isEsm = pkg.type === 'module';
  const ns = await import('web-push') as Record<string, unknown>;
  const named = /\{([^}]*)\}/.exec(line)?.[1].split(',').map(s => s.trim().split(/\s+as\s+/)[0]).filter(Boolean) ?? [];
  const usesDefault = /^import\s+[A-Za-z_$][\w$]*\s*(,|from)/.test(line);
  ok(line !== '', 'το send.ts εισάγει το web-push');
  ok(!(usesDefault && isEsm), `default import από ESM πακέτο χωρίς default export: ${line}`);
  for (const n of named) ok(typeof ns[n] === 'function', `το web-push εξάγει το «${n}»`);
}

// ── ΜΕ ΑΚΥΡΑ ΚΛΕΙΔΙΑ, ΑΠΟΤΥΧΙΑ ΠΟΥ ΜΕΝΕΙ, ΟΧΙ ΣΚΑΣΙΜΟ ─────────────────────
// Η βιβλιοθήκη απορρίπτει τα κλειδιά πριν από οποιοδήποτε δίκτυο. Το μήνυμα
// πρέπει να είναι δικό της, όχι «cannot read properties of undefined».
{
  const r = await sendPush(
    { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', p256dh: 'x', auth: 'y' },
    { title: 't', body: 'b', url: '/' },
    { subject: 'mailto:kapoios@example.com', publicKey: 'kako', privateKey: 'kako' },
  );
  ok(r.sent === false, 'με άκυρα κλειδιά δεν «φεύγει»');
  if (!r.sent) {
    eq(r.gone, false, 'άκυρα δικά μας κλειδιά δεν σβήνουν τη συσκευή');
    ok(!/undefined|not a function/i.test(r.reason), `ο λόγος έρχεται από τη βιβλιοθήκη: ${r.reason}`);
  }
}

console.log(`\npush/send.ts — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
})().catch(e => { console.error(e); process.exit(1); });

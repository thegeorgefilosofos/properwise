// npx tsx lib/erevna/limiter.test.ts
import { createLimiter, clientKey } from './limiter';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const l = createLimiter({ limit: 3, windowMs: 60_000, maxKeys: 4 });
const t0 = 1_000_000;
ok(l.take('a', t0) && l.take('a', t0 + 1) && l.take('a', t0 + 2), 'τρεις μέσα στο παράθυρο περνούν');
ok(!l.take('a', t0 + 3), 'η τέταρτη μέσα στο παράθυρο κόβεται');
ok(l.take('b', t0 + 3), 'άλλο κλειδί έχει δικό του μετρητή');
ok(l.take('a', t0 + 60_001), 'μετά το παράθυρο ξαναπερνά');

// Το πολύ maxKeys κλειδιά στη μνήμη: ο χάρτης δεν μεγαλώνει για πάντα.
const m = createLimiter({ limit: 1, windowMs: 60_000, maxKeys: 2 });
m.take('x', t0); m.take('y', t0); m.take('z', t0);
ok(m.size() <= 2, `κρατά το πολύ 2 κλειδιά (${m.size()})`);

const h = (o: Record<string, string>) => ({ get: (k: string) => o[k.toLowerCase()] ?? null });
ok(clientKey(h({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' })) === '203.0.113.7', 'το πρώτο του x-forwarded-for');
ok(clientKey(h({ 'x-real-ip': '198.51.100.2' })) === '198.51.100.2', 'αλλιώς το x-real-ip');
ok(clientKey(h({})) === 'unknown', 'χωρίς κεφαλίδα ένα κοινό κλειδί');
ok(clientKey(h({ 'x-forwarded-for': ' '.repeat(3) })) === 'unknown', 'κενή κεφαλίδα ένα κοινό κλειδί');
ok(clientKey(h({ 'x-forwarded-for': 'a'.repeat(500) })).length <= 64, 'το κλειδί δεν μεγαλώνει πέρα από 64');

console.log(`\nerevna/limiter — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');

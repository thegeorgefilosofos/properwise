import assert from 'node:assert/strict';
import { keepPendingClient, takePendingClient, PENDING_CLIENT_KEY } from './pendingClient';
import { PERSONAL_KEY_PREFIXES } from '../localPrivacy';

const mem = () => { const m = new Map<string, string>(); const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; return { m, get: () => s }; };
const T = 'a1b2c3d4e5f6a7b8';
const hour = 3_600_000;

let s = mem();
keepPendingClient(T, 0, s.get);
assert.equal(takePendingClient(hour, s.get), T, 'ο σύνδεσμος φτάνει στον χώρο');
assert.equal(takePendingClient(hour, s.get), '', 'διαβάζεται μία φορά');

s = mem(); keepPendingClient(T, 0, s.get);
assert.equal(takePendingClient(24 * hour, s.get), '', 'μετά από μία ημέρα δεν ισχύει');
assert.equal(s.m.size, 0, 'και έχει σβηστεί');

s = mem(); keepPendingClient('<script>', 0, s.get);
assert.equal(s.m.size, 0, 'ό,τι δεν είναι κωδικός δεν γράφεται');

// Κλειστή αποθήκευση: πετά η ίδια η ανάγνωση του localStorage.
const blocked = () => { throw new Error('SecurityError'); };
assert.doesNotThrow(() => keepPendingClient(T, 0, blocked), 'το κουμπί της πύλης πηγαίνει στην εγγραφή και χωρίς αποθήκευση');
assert.equal(takePendingClient(0, blocked), '', 'χωρίς αποθήκευση ο χώρος ανοίγει όπως πριν');
assert.ok((PERSONAL_KEY_PREFIXES as readonly string[]).includes(PENDING_CLIENT_KEY), 'σβήνει στην αποσύνδεση');
console.log('✓ pendingClient: 8 έλεγχοι πέρασαν');

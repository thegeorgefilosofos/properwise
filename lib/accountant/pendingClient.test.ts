import assert from 'node:assert/strict';
import { keepPendingClient, takePendingClient } from './pendingClient';

const mem = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; };
const T = 'a1b2c3d4e5f6a7b8';
const day = 86_400_000;

let s = mem();
keepPendingClient(s, T, 0);
assert.equal(takePendingClient(s, day), T, 'ο σύνδεσμος φτάνει στον χώρο');
assert.equal(takePendingClient(s, day), '', 'διαβάζεται μία φορά');

s = mem(); keepPendingClient(s, T, 0);
assert.equal(takePendingClient(s, 7 * day), '', 'μετά από επτά ημέρες δεν ισχύει');
assert.equal(s.m.size, 0, 'και έχει σβηστεί');

s = mem(); keepPendingClient(s, '<script>', 0);
assert.equal(s.m.size, 0, 'ό,τι δεν είναι κωδικός δεν γράφεται');

const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => {} };
keepPendingClient(broken, T);
assert.equal(takePendingClient(broken), '', 'χωρίς αποθήκευση η οθόνη δουλεύει όπως πριν');
console.log('✓ pendingClient: 6 έλεγχοι πέρασαν');

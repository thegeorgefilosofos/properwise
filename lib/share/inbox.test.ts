// npx tsx lib/share/inbox.test.ts
// Η «Κοινοποίηση» από το κινητό: το αρχείο διαβάζεται μία φορά, σβήνεται και δεν
// δίνεται μετά από ένα τέταρτο. Τα ονόματα είναι ίδια στο public/sw.js.
import { readFileSync } from 'node:fs';
import { takeShared, SHARE_CACHE, SHARE_KEY, SHARE_MAX_AGE_MS } from './inbox';
import manifest from '@/app/manifest';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const storeOf = (r: Response | null) => {
  const box = { r };
  const cache = { match: async () => box.r ?? undefined, delete: async () => { const had = !!box.r; box.r = null; return had; } };
  return { box, store: { open: async () => cache as unknown as Cache } };
};
const res = (at: number, name = 'λογαριασμός.pdf') => new Response('%PDF', { headers: { 'Content-Type': 'application/pdf', 'X-Name': encodeURIComponent(name), 'X-At': String(at) } });

async function main() {
  const a = storeOf(res(1000));
  const f = await takeShared(a.store, 2000);
  ok('το αρχείο έρχεται με όνομα και τύπο', f?.name === 'λογαριασμός.pdf' && f.type === 'application/pdf' && f.size === 4);
  ok('σβήνεται με την πρώτη ανάγνωση', a.box.r === null && await takeShared(a.store, 2000) === null);
  const old = storeOf(res(0));
  ok('παλιό αρχείο δεν δίνεται και σβήνεται', await takeShared(old.store, SHARE_MAX_AGE_MS + 1) === null && old.box.r === null);
  ok('χωρίς ώρα δεν δίνεται', await takeShared(storeOf(new Response('x', { headers: { 'X-At': 'abc' } })).store, 5) === null);
  ok('χωρίς όνομα παίρνει δικό μας', (await takeShared(storeOf(res(1, '')).store, 2))?.name === 'eggrafo.pdf');
  ok('cache που σκάει δίνει null', await takeShared({ open: async () => { throw new Error('x'); } }, 1) === null);
  const sw = readFileSync('public/sw.js', 'utf8');
  ok('ο service worker έχει τα ίδια ονόματα', sw.includes(`SHARE_CACHE = '${SHARE_CACHE}'`) && sw.includes(`SHARE_KEY = '${SHARE_KEY}'`));
  const t = manifest().share_target as { action: string; method?: string };
  ok('το manifest δείχνει εκεί που ακούει ο service worker και ο proxy', t.method === 'POST'
    && sw.includes(`'${t.action}'`) && readFileSync('proxy.ts', 'utf8').includes(`"${t.action}"`));
  console.log(`${pass} ok, ${fail} fail`);
  if (fail) process.exit(1);
}
void main();

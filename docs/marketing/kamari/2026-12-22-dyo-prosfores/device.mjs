// Αποδίδει τον φορητό του device.html σε work/device.png (με διαφάνεια) και work/device.json (πού πέφτει η οθόνη).
//   CHROMIUM_PATH=/opt/pw-browsers/chromium node device.mjs [query]   π.χ. "e=15&x=1.05"
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript' };
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = p.startsWith('/three/') ? join(root, 'node_modules', p) : join(here, p);
  if (!existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const qs = process.argv[2] || '';
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
const pg = await b.newPage({ viewport: { width: 800, height: 600 } });
pg.on('pageerror', (e) => console.error('σφάλμα σελίδας:', e.message));
pg.on('console', (m) => { if (m.type() === 'error') console.error(m.text()); });
await pg.goto(`http://127.0.0.1:${server.address().port}/device.html?${qs}`);
await pg.waitForFunction(() => window.__out, null, { timeout: 600000 });
const out = await pg.evaluate(() => window.__out);
mkdirSync(join(here, 'work'), { recursive: true });
writeFileSync(join(here, 'work/device.png'), Buffer.from(out.png.split(',')[1], 'base64'));
writeFileSync(join(here, 'work/device.json'), JSON.stringify(out.meta, null, 1));
console.log(JSON.stringify(out.meta.screen), out.meta.w, out.meta.h);
await b.close(); server.close();

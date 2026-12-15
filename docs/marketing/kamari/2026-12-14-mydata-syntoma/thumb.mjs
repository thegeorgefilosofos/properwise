// v4.1: τα έξι εξώφυλλα (A, B × 1080×1920, 1080×1350, 1280×720) από το thumb.html και τα καρέ της καταγραφής.
//   CHROMIUM_PATH=… node thumb.mjs <φάκελος εξόδου>
// Ονόματα: A-mydata-thumb-9x16.png, -4x5.png, -16x9.png· B-grafimata-thumb-….
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const kam = resolve(here, '..');
const out = resolve(process.argv[2] || join(here, 'work'));
mkdirSync(out, { recursive: true });
const TYPES = { '.svg': 'image/svg+xml', '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f;
  if (p === '/globals.css') f = join(root, 'app/globals.css');
  else if (p.startsWith('/fonts/') || p.startsWith('/brand/')) f = join(root, 'public', p);
  else f = join(kam, p);
  if (!f.startsWith(root) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/2026-12-14-mydata-syntoma/thumb.html`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--disable-dev-shm-usage'] });
const SIZES = { 916: [1080, 1920, '9x16'], 45: [1080, 1350, '4x5'], 169: [1280, 720, '16x9'] };
for (const [v, name] of [['A', 'A-mydata'], ['B', 'B-grafimata']]) {
  for (const [s, [w, h, tag]] of Object.entries(SIZES)) {
    const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    pg.on('pageerror', (e) => console.error('σφάλμα σελίδας:', e.message));
    await pg.goto(`${base}?v=${v}&s=${s}`, { waitUntil: 'networkidle' });
    const info = await pg.evaluate(() => window.ready());
    const file = join(out, `${name}-thumb-${tag}.png`);
    await pg.screenshot({ path: file });
    console.log('✓', file, info.file);
    await pg.close();
  }
}
await browser.close();
server.close();

// Το εικονίδιο προφίλ με σκουφάκι, 1080×1080, σε λευκό και σκούρο φόντο, μαζί με προεπισκόπηση κύκλου.
// ΧΡΗΣΗ: CHROMIUM_PATH=… node docs/marketing/kamari/2026-12-22-dyo-prosfores/profile-xmas.mjs
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const TYPES = { '.svg': 'image/svg+xml', '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = p === '/globals.css' ? join(root, 'app/globals.css') : p.startsWith('/brand/') || p.startsWith('/fonts/') ? join(root, 'public', p) : join(here, p);
  if (!existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
for (const [v, d] of [['lefko', 1], ['skouro', 1], ['lefko', 2], ['skouro', 2], ['lefko', 3], ['skouro', 3], ['lefko', 4], ['skouro', 4]]) {
  const tag = d === 1 ? 'profile-xmas' : `profile-xmas${d}`;
  const pg = await browser.newPage({ viewport: { width: 1080, height: 1080 } });
  await pg.goto(`http://127.0.0.1:${server.address().port}/profile-xmas.html?v=${v}&d=${d}`);
  await pg.waitForFunction(() => window.done);
  await pg.screenshot({ path: join(here, `${tag}-${v}.png`) });
  // Προεπισκόπηση: όπως το δείχνει το Instagram, σε κύκλο.
  await pg.addStyleTag({ content: 'svg { clip-path: circle(50%); } body { background: #fff; }' });
  await pg.screenshot({ path: join(here, `work/${tag}-${v}-kyklos.png`) });
  await pg.close();
}
await browser.close(); server.close();
console.log('profile-xmas{,2}-{lefko,skouro}.png');

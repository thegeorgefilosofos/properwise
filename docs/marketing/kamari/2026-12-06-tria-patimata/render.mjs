// Απόδοση του reel «Τρία βήματα» (v13) με τη συνταγή του kinisi (references/texniki.md).
// Πριν: npx tsx …/facts.ts (work/facts.json) και το capture.mjs (work/shots).
//
//   CHROMIUM_PATH=… node render.mjs stills <916|45> <out.png> <t1,t2,…> [κλίμακα]   φύλλο επαφής
//   CHROMIUM_PATH=… node render.mjs png    <916|45> <out.png> <t>                  ένα καρέ στο τελικό μέγεθος (λήψη 3×, σ0,5, lanczos)
//   CHROMIUM_PATH=… node render.mjs draft  <916|45> <out.mp4>                      πρόχειρο 1×
//   CHROMIUM_PATH=… node render.mjs full   <916|45> <out.mp4>                      λήψη 3×, 8 υποκαρέ, σ0,5, lanczos, x264 της συνταγής, χωρίς ήχο
//   CHROMIUM_PATH=… node render.mjs layout <916|45> <out.json>                     κουτιά του DOM ανά καρέ (window.qaLayout), για το qa-overlap.mjs
//   PAGE=stories.html STORY=<1…4> … : τα stories (stories.html) με τις ίδιες εντολές.
//   node render.mjs mux <video.mp4> <ήχος.wav> <out.mp4>                           ήχος στα −14 LUFS (loudnorm δύο περασμάτων), κορυφή ≤ −1 dBTP
// Τα PNG των καρέ δεν γράφονται στον δίσκο: περνούν από σωλήνα στο ffmpeg.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { dirname, join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const [mode, fmt = '916', out, a4, a5] = process.argv.slice(2);

if (mode === 'mux') {
  const [video, wav, dst] = [fmt, out, a4];
  const LN = 'loudnorm=I=-14:TP=-1.5:LRA=11';
  const m = spawnSync('ffmpeg', ['-hide_banner', '-i', wav, '-af', LN + ':print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const j = JSON.parse(m.slice(m.lastIndexOf('{'), m.lastIndexOf('}') + 1));
  const af = `${LN}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=48000`;
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', video, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', af, '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-shortest', '-movflags', '+faststart', dst], { stdio: 'inherit' });
  process.exit(r.status);
}

const W = 1080, H = fmt === '45' ? 1350 : 1920;
const TYPES = { '.svg': 'image/svg+xml', '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f;
  if (p === '/globals.css') f = join(root, 'app/globals.css');
  else if (p.startsWith('/fonts/') || p.startsWith('/brand/')) f = join(root, 'public', p);
  else f = join(here, p);
  if (!f.startsWith(root) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/${process.env.PAGE||'film.html'}?f=${fmt}${process.env.QA ? '&qa=' + process.env.QA : ''}${process.env.STORY ? '&s=' + Number(process.env.STORY) : ''}`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--disable-dev-shm-usage'] });
async function openPage(dsf) {
  const pg = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf });
  pg.on('pageerror', (e) => console.error('σφάλμα σελίδας:', e.message));
  await pg.goto(url, { waitUntil: 'networkidle' });
  await pg.evaluate(() => window.ready());
  const cdp = await pg.context().newCDPSession(pg);
  return { pg, cdp };
}
async function grab({ pg, cdp }, t) {
  await pg.evaluate((t) => window.render(t), t);
  await pg.evaluate(() => document.fonts.ready);
  for (let k = 0; ; k++) {
    try { const r = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true }); return Buffer.from(r.data, 'base64'); }
    catch (e) { if (k >= 4) throw e; await new Promise((ok) => setTimeout(ok, 400)); await pg.evaluate((t) => window.render(t), t); }
  }
}
const run = (args, input) => new Promise((ok, no) => {
  const p = spawn('ffmpeg', args, { stdio: [input ? 'pipe' : 'ignore', 'inherit', 'inherit'] });
  p.on('exit', (c) => (c === 0 ? ok() : no(new Error('ffmpeg ' + c))));
  if (input) input(p.stdin);
});
const write = (stdin, buf) => new Promise((r) => (stdin.write(buf) ? r() : stdin.once('drain', r)));
const X264 = ['-c:v', 'libx264', '-crf', '12', '-preset', 'slow', '-tune', 'stillimage', '-profile:v', 'high', '-level', '4.2',
  '-x264-params', 'keyint=300:min-keyint=30:scenecut=40:deblock=-2,-2:aq-mode=3:psy-rd=1.0,0',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];

const s = await openPage(mode === 'full' || mode === 'png' ? 3 : 1);
const TL = await s.pg.evaluate(() => JSON.parse(document.getElementById('timeline').textContent));
const FPS = TL.fps, N = Math.round(TL.dur * FPS);

if (mode === 'stills') {
  const ts = a4.split(',').map(Number), scale = Number(a5 || 0.25);
  const cols = Math.min(8, ts.length), rows = Math.ceil(ts.length / cols);
  await run(['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'png', '-i', '-',
    '-vf', `scale=${Math.round(W * scale)}:-1,tile=${cols}x${rows}:padding=6:color=gray`, '-frames:v', '1', out], async (stdin) => {
    for (const t of ts) await write(stdin, await grab(s, t));
    stdin.end();
  });
} else if (mode === 'png') {
  await run(['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'png', '-i', '-', '-vf', `gblur=sigma=0.5,scale=${W}:${H}:flags=lanczos`, '-frames:v', '1', out], async (stdin) => {
    await write(stdin, await grab(s, Number(a4))); stdin.end();
  });
} else if (mode === 'layout') {
  const frames = [];
  for (let i = 0; i < N; i++) frames.push(await s.pg.evaluate(async (t) => { await window.render(t); return { t, ...window.qaLayout() }; }, i / FPS));
  writeFileSync(out, JSON.stringify(frames));
} else if (mode === 'draft') {
  await run(['-y', '-v', 'error', '-framerate', String(FPS), '-f', 'image2pipe', '-c:v', 'png', '-i', '-',
    '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', out], async (stdin) => {
    for (let i = 0; i < N; i++) await write(stdin, await grab(s, i / FPS));
    stdin.end();
  });
} else if (mode === 'full') {
  let shots = 0;
  const t0 = Date.now();
  // 8 υποκαρέ ανά καρέ (240 fps): με 4 το κινητό που ανεβαίνει άφηνε σκαλοπάτια (φαντάσματα) στο θόλωμα κίνησης.
  const K = 8;
  await run(['-y', '-v', 'error', '-framerate', String(30 * K), '-f', 'image2pipe', '-c:v', 'png', '-i', '-',
    '-vf', `gblur=sigma=0.5,scale=${W}:${H}:flags=lanczos,tmix=frames=${K}:weights='${Array(K).fill(1).join(' ')}',select='eq(mod(n\\,${K})\\,${K - 1})',setpts=N/(30*TB),format=yuv420p`,
    '-r', '30', ...X264, '-an', out], async (stdin) => {
    for (let i = 0; i < N; i++) {
      // Υποκαρέ γύρω από τον χρόνο του καρέ. Το καρέ 0 είναι το αγκίστρι, χωρίς θόλωμα (όλα ίδια στο t ≤ 0).
      const base = i / FPS;
      const ts = Array.from({ length: K }, (_, k) => Math.max(0, base + (k - (K - 1) / 2) / (30 * K)));
      const sigs = await s.pg.evaluate(async (ts) => { const o = []; for (const t of ts) o.push(await window.render(t)); return o; }, ts);
      if (sigs.every((x) => x === sigs[0])) {
        const b = await grab(s, ts[0]); shots++;
        for (let k = 0; k < K; k++) await write(stdin, b);
      } else {
        for (const t of ts) { await write(stdin, await grab(s, t)); shots++; }
      }
      if (i % 60 === 0) console.log(`καρέ ${i}/${N} · λήψεις ${shots} · ${((Date.now() - t0) / 1000).toFixed(0)}″`);
    }
    stdin.end();
  });
}
await browser.close();
server.close();
process.exit(0);

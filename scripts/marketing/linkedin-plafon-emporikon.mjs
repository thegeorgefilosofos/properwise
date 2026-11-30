// ═══════════════════════════════════════════════════════════════════════════
// LINKEDIN · ΤΡΙΤΗ 01.12.2026 · «ΠΛΑΦΟΝ ΣΤΙΣ ΕΠΑΓΓΕΛΜΑΤΙΚΕΣ ΜΙΣΘΩΣΕΙΣ»
// ─────────────────────────────────────────────────────────────────────────
// Πέντε κάθετες διαφάνειες 4:5 (1080×1350) και ένα PDF για το «Add a document».
// Η σειρά «ένας οδηγός την εβδομάδα» (docs/marketing/linkedin-seira.md), με
// γωνία: τι ισχύει ως το τέλος της χρονιάς.
//
//   1. «Η σύμβαση γράφει…»            2. Ποιον αφορά, ποιον όχι
//   3. Παράδειγμα: ο όρος απέναντι στο όριο
//   4. Τι κάνεις ως τη λήξη, με πηγές  5. Ο οδηγός
//
// Η ΜΑΡΚΑ ΜΕΝΕΙ ΜΙΑ: το πλαίσιο του linkedin-carousel.mjs (σκούρο μπλε, Inter
// και Roboto Mono από το public/fonts, ίδια κεφαλίδα, πρόοδος και κάρτες).
// Καμία γραμματοσειρά από τρίτο.
//
// ΚΑΝΕΝΑ ΠΟΣΟ Ή ΗΜΕΡΟΜΗΝΙΑ ΜΕ ΤΟ ΧΕΡΙ.
//  · Όριο, περίοδος και έτος βάσης: `COMMERCIAL_RENT_CAP_2026`
//    (lib/documents/rentCap.ts), η σταθερά που διαβάζουν ο οδηγός και η
//    ειδοποίηση αναπροσαρμογής. Οι εξαιρούμενοι εκμισθωτές: `RENT_CAP_EXEMPT`.
//  · Το παράδειγμα είναι το παράδειγμα του οδηγού (`EX` στο
//    app/odigos/plafon-3-emporikes-misthoseis-2026/page.tsx), υπολογισμένο με
//    την `computeRentAdjustment`, με ετικέτα «Παράδειγμα». Το τέλος από το
//    `COMMERCIAL_STAMP_DUTY` (lib/billing/commercialLease.ts).
//  · Η νομική βάση από την εγγραφή `commercial-rent-cap-3pct` του
//    lib/accounting/updates2026.ts· η λήξη ελέγχεται και στο μητρώο ισχύος
//    (`rent-adjustment-cap` του lib/legal/validity.ts).
//  · Οι ημέρες που μένουν μετρούν από την Τρίτη της δημοσίευσης.
//
// Ο ΣΥΝΔΕΣΜΟΣ ΤΟΥ ΠΡΩΤΟΥ ΣΧΟΛΙΟΥ ΒΓΑΙΝΕΙ ΕΔΩ, ΟΧΙ ΣΤΗ ΛΕΖΑΝΤΑ. Η διεύθυνση του
// οδηγού έχει ψηφία και η λεζάντα στο docs/marketing/keimena/ δεν γράφει ψηφίο
// (scripts/guard-post-numbers.mjs). Η μηχανή γράφει το σχόλιο στο
// `proto-sxolio.txt`, δίπλα στις εικόνες, από το `guideAt`.
//
// ΤΑ ΨΗΦΙΑ ΣΕ INTER ΜΕ ΙΣΟΠΛΑΤΑ ΨΗΦΙΑ, ΠΟΤΕ ΣΕ MONO (scripts/guard-mono-zero.mjs).
// Η μηχανή ελέγχει μετά την απόδοση ότι κανένα στοιχείο σε Mono δεν έχει ψηφίο
// και ότι τίποτα δεν κόβεται, δεν βγαίνει από τη διαφάνεια και δεν πατά πάνω σε
// άλλη κάρτα· αλλιώς σταματά.
//
// Τρέξε: npx tsx scripts/marketing/linkedin-plafon-emporikon.mjs [έξοδος] [ΕΕΕΕ-ΜΜ-ΗΗ]
// ═══════════════════════════════════════════════════════════════════════════
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { chromePath } from '../lib/chrome.mjs';
import { COMMERCIAL_RENT_CAP_2026 as CAP, RENT_CAP_EXEMPT, computeRentAdjustment } from '../../lib/documents/rentAdjustment.ts';
import { COMMERCIAL_STAMP_DUTY } from '../../lib/billing/commercialLease.ts';
import { REGULATORY_UPDATES_2026 } from '../../lib/accounting/updates2026.ts';
import { regulated } from '../../lib/legal/validity.ts';
import { guideAt } from '../../app/odigos/guides.ts';
import { athensToday } from '../../lib/core/time.ts';
import { fe, feWhole, fn, fpRate, grDate } from '../../lib/core/format.ts';

const ROOT = process.cwd();
const R = join(ROOT, 'public');
const OUT = resolve(process.argv[2] || join(ROOT, 'docs/marketing/profil/linkedin-plafon-emporikon'));
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// ── Τα γεγονότα, από τον κώδικα και τον οδηγό ────────────────────────────
const GUIDE_HREF = '/odigos/plafon-3-emporikes-misthoseis-2026';
const GUIDE = guideAt(GUIDE_HREF);
const SRC = fs.readFileSync(join(ROOT, `app${GUIDE_HREF}/page.tsx`), 'utf8');
const one = (re, what) => {
  const m = SRC.match(re);
  if (!m) throw new Error(`Δεν βρέθηκε στον οδηγό: ${what}.`);
  return m;
};
// Ο οδηγός πρέπει να λέει ό,τι λένε οι διαφάνειες.
one(/COMMERCIAL_RENT_CAP_2026 as CAP/, 'ότι το όριο έρχεται από το COMMERCIAL_RENT_CAP_2026');
one(/ακόμη κι αν ο όρος της σύμβασης δίνει μεγαλύτερο ποσοστό/, 'ότι το όριο ισχύει πάνω από τον όρο');
one(/Αν ο όρος της σύμβασης δίνει μικρότερη αναπροσαρμογή, ισχύει ο όρος/, 'ότι μικρότερος όρος ισχύει όπως είναι');
one(/Το όριο δεν ισχύει στη μίσθωση κατοικίας/, 'ότι η κατοικία μένει εκτός');
one(/Δεν ισχύει ούτε σε νέα επαγγελματική μίσθωση/, 'ότι η νέα μίσθωση μένει εκτός');
one(/Η διάταξη ορίζει το όριο μόνο για το διάστημα/, 'ότι για την επόμενη χρονιά η πηγή δεν ορίζει τίποτα');
const [, exRent, exClause, exLow] = one(/const EX = \{ rent: ([\d_]+), clause: (\d+(?:\.\d+)?), low: (\d+(?:\.\d+)?) \}/, 'το παράδειγμα (EX)');
const EX = { rent: Number(exRent.replace(/_/g, '')), clause: Number(exClause), low: Number(exLow) };
const RC = computeRentAdjustment({ currentRent: EX.rent, method: 'percent', percent: EX.clause, capPct: CAP.pct });
const RL = computeRentAdjustment({ currentRent: EX.rent, method: 'percent', percent: EX.low, capPct: CAP.pct });
if (!RC.capped) throw new Error('Στο παράδειγμα ο όρος δεν ξεπερνά το όριο· η διαφάνεια 3 θέλει άλλη διατύπωση.');
if (RL.capped) throw new Error('Ο μικρός όρος του παραδείγματος ξεπερνά το όριο· η κάρτα «ισχύει ο όρος» δεν στέκει.');
const DIFF = RC.uncappedRent - RC.newRent;

// Το μητρώο ισχύος πρέπει να λέει την ίδια περίοδο με τη σταθερά.
const REG = regulated('rent-adjustment-cap');
if (REG.validFrom !== CAP.from || REG.validTo !== CAP.to) throw new Error('Το μητρώο ισχύος και το rentCap.ts δίνουν άλλη περίοδο.');
const UPD = REGULATORY_UPDATES_2026.find(u => u.id === 'commercial-rent-cap-3pct');
if (!UPD) throw new Error('Λείπει η εγγραφή commercial-rent-cap-3pct από το updates2026.ts.');
const LAW = UPD.legalBasis;

const YEAR = Number(CAP.from.slice(0, 4));
const BASE_YEAR = YEAR - 1;
const NEXT_YEAR = YEAR + 1;
const PCT = fpRate(CAP.pct);
const FROM = grDate(CAP.from);
const TO = grDate(CAP.to);
const FACTOR = fn(1 + CAP.pct / 100, 2);
const STAMP = fpRate(COMMERCIAL_STAMP_DUTY * 100);
const stamp = rent => fe(rent * COMMERCIAL_STAMP_DUTY);
const eur = feWhole;

// Η Τρίτη της δημοσίευσης και οι ημέρες ως τη λήξη, μετρημένες από εκείνη.
const TODAY = athensToday();
const PUB = process.argv[3] || (() => {
  const t = Date.parse(`${TODAY}T00:00:00Z`);
  const dow = new Date(t).getUTCDay();
  return new Date(t + ((2 - dow + 7) % 7) * 86_400_000).toISOString().slice(0, 10);
})();
const DAYS = Math.round((Date.parse(CAP.to) - Date.parse(PUB)) / 86_400_000);
if (!(DAYS > 0 && DAYS <= 45)) throw new Error(`Μένουν ${DAYS} ημέρες ως τη λήξη: ο μετρητής θέλει 1 έως 45 (skill anartisi).`);

// Για την επόμενη χρονιά: τίποτα, ώσπου να βγει ΦΕΚ. Αν το μητρώο πάψει να το
// δείχνει ανοιχτό, η διαφάνεια 4 θέλει νέα πρόταση, όχι σιωπή.
if (!REG.pending) throw new Error('Το μητρώο δεν δείχνει πια εκκρεμότητα για την επόμενη χρονιά: ενημέρωσε πρώτα τον οδηγό.');
const PENDING = `Για το ${NEXT_YEAR} δεν υπάρχει ακόμη διάταξη. Επιβεβαίωσε πριν από την αναπροσαρμογή του Ιανουαρίου.`;

// ── Το πλαίσιο, όπως στο linkedin-carousel.mjs ───────────────────────────
const b64 = p => fs.readFileSync(p).toString('base64');
const f = n => `data:font/woff2;base64,${b64(`${R}/fonts/${n}`)}`;
const LOGO = `data:image/png;base64,${b64(`${R}/brand/properwise-logotypo-lefko.png`)}`;
// Τσεκ σε CSS: ο φύλακας brand-mark δεν δέχεται χειροποίητο SVG εκτός BrandMark.
const tick = (c = '#52c79e', s = 1) => `<i style="display:inline-block;width:${9 * s}px;height:${17 * s}px;margin:0 ${14 * s}px ${5 * s}px ${4 * s}px;border:solid ${c};border-width:0 ${4 * s}px ${4 * s}px 0;transform:rotate(45deg);flex:none"></i>`;
// Το «εκτός»: μια παύλα στη θέση του τσεκ, στο ίδιο πλάτος.
const dash = (c = '#f0c97d') => `<i style="display:inline-block;width:20px;height:4px;border-radius:2px;background:${c};margin:17px 20px 0 3px;flex:none"></i>`;
const N = 5;

const css = `
@font-face{font-family:Inter;font-weight:100 900;src:url(${f('inter-greek.woff2')})}
@font-face{font-family:Inter;font-weight:100 900;src:url(${f('inter-latin.woff2')})}
@font-face{font-family:Mono;font-weight:400 600;src:url(${f('robotomono-greek.woff2')})}
@font-face{font-family:Mono;font-weight:400 600;src:url(${f('robotomono-latin.woff2')})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1350px;overflow:hidden}
body{font-family:Inter,sans-serif;font-variant-numeric:tabular-nums;color:#f1f5fc;-webkit-font-smoothing:antialiased;position:relative;background:#060b14}
.bg{position:absolute;inset:0;
 background:radial-gradient(900px 700px at 78% 78%, rgba(21,96,212,.42), transparent 62%),
  radial-gradient(700px 500px at 8% -6%, rgba(138,180,248,.16), transparent 66%),
  linear-gradient(172deg,#0d1a30 0%,#08101d 55%,#060b14 100%)}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:54px 54px;
 mask-image:radial-gradient(720px 600px at 62% 72%,#000 10%,transparent 76%)}
.edge{position:absolute;left:0;right:0;top:0;height:1px;background:linear-gradient(90deg,transparent,rgba(138,180,248,.6),transparent)}
.pad{position:absolute;inset:0;padding:76px 80px 70px;display:flex;flex-direction:column}
.head{display:flex;justify-content:space-between;align-items:center}
.head img{height:30px;display:block}
.prog{display:flex;gap:8px}.prog b{width:34px;height:5px;border-radius:3px;background:rgba(255,255,255,.14)}.prog b.on{background:#8ab4f8;box-shadow:0 0 12px rgba(138,180,248,.7)}
.eyebrow{margin-top:70px;font-family:Mono,monospace;font-size:19px;font-weight:500;letter-spacing:.24em;color:#8ab4f8;text-transform:uppercase;display:flex;align-items:center;gap:16px}
.eyebrow:before{content:'';width:34px;height:2px;background:#8ab4f8}
h1{margin-top:26px;font-size:88px;line-height:1;font-weight:800;letter-spacing:-.045em;text-wrap:balance}
h1 .a{background:linear-gradient(95deg,#a9c8ff 0%,#5f9bff 60%,#3d7ef0 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{margin-top:28px;font-size:30px;line-height:1.38;color:#aebbd0;max-width:900px;letter-spacing:-.012em;text-wrap:pretty}
.sub b{color:#f1f5fc;font-weight:650}
.stage{flex:1;position:relative;margin:40px 0 30px}
.card{position:absolute;border-radius:28px;background:linear-gradient(180deg,rgba(28,44,72,.92),rgba(14,24,42,.94));border:1px solid rgba(255,255,255,.12);
 box-shadow:0 40px 90px rgba(0,0,0,.6),0 0 0 1px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.12);padding:34px 36px}
.lbl{font-family:Mono,monospace;font-size:17px;letter-spacing:.16em;color:#7d8da6;text-transform:uppercase}
.row{display:flex;align-items:center;justify-content:space-between;gap:18px}
.pill{font-size:20px;font-weight:650;padding:8px 18px;border-radius:99px;white-space:nowrap;display:inline-flex;align-items:center;gap:10px}
.pill:before{content:'';width:9px;height:9px;border-radius:50%;background:currentColor}
.ok{color:#5fd4a8;background:rgba(82,199,158,.14)} .bl{color:#9ec0ff;background:rgba(138,180,248,.15)} .wa{color:#f0c97d;background:rgba(229,192,123,.15)}
.t{font-size:29px;font-weight:700;letter-spacing:-.018em}
.li{display:flex;align-items:flex-start;font-size:23px;line-height:1.38;color:#d6dfec;letter-spacing:-.01em}
.foot{display:flex;justify-content:space-between;align-items:center;padding-top:28px;border-top:1px solid rgba(255,255,255,.1)}
.url{font-family:Mono,monospace;font-size:22px;letter-spacing:.06em;color:#9ec0ff}
.next{font-size:22px;font-weight:600;color:#9ec0ff;display:flex;align-items:center;gap:12px}
.led{display:flex;justify-content:space-between;align-items:baseline;gap:20px;padding:15px 0;border-top:1px solid rgba(255,255,255,.08);font-size:25px;color:#d6dfec}
.led:first-of-type{border-top:0}
.led b{font-weight:700;color:#f1f5fc;white-space:nowrap}
.src{font-size:19px;line-height:1.42;color:#aebbd0}
.src b{color:#e3eaf5;font-weight:650}
`;
const frame = (n, eyebrow, h1, sub, stage, foot) => `<!doctype html><html lang="el"><head><meta charset="utf-8"><style>${css}</style></head><body><div class="bg"></div><div class="grid"></div><div class="edge"></div>
<div class="pad"><div class="head"><img src="${LOGO}" alt="PROPERWISE"><div class="prog">${Array.from({ length: N }, (_, i) => `<b class="${i + 1 === n ? 'on' : ''}"></b>`).join('')}</div></div>
<div class="eyebrow">${eyebrow}</div><h1>${h1}</h1><div class="sub">${sub}</div>
<div class="stage">${stage}</div>
<div class="foot">${foot ?? '<div class="url">properwise.gr</div><div class="next">Σύρε <span>→</span></div>'}</div></div></body></html>`;

const ok = '#5fd4a8';

const slides = [
// 1 · Το εξώφυλλο: η φράση που έχει ακούσει
frame(1, 'Επαγγελματικες μισθωσεις',
 `«Η σύμβαση γράφει ${fpRate(EX.clause)}.»<br><span class="a">Φέτος μετρά το ${PCT}.</span>`,
 `Στις επαγγελματικές μισθώσεις που ήδη τρέχουν, η αναπροσαρμογή σταματά στο ${PCT} του μισθώματος του ${BASE_YEAR}. <b>Ό,τι κι αν γράφει ο όρος.</b>`, `
 <div class="card" style="left:0;top:14px;width:500px;padding:32px 36px;transform:rotate(-1.5deg)">
  <div class="row"><div class="lbl">Το οριο</div><span class="pill bl">ΠΔ 34/1995</span></div>
  <div style="margin-top:22px;font-size:120px;line-height:1;font-weight:800;letter-spacing:-.04em">${PCT}</div>
  <div style="margin-top:14px;font-size:22px;line-height:1.4;color:#aebbd0;white-space:nowrap">το πολύ, επί του μισθώματος του ${BASE_YEAR}</div>
  <div style="margin-top:10px;font-size:22px;line-height:1.4;color:#7d8da6">από ${FROM} έως ${TO}</div>
 </div>
 <div class="card" style="right:0;bottom:0;width:400px;padding:32px 34px">
  <div class="lbl">Μενουν</div>
  <div style="margin-top:14px;font-size:110px;line-height:1;font-weight:800;letter-spacing:-.04em;color:#f0c97d">${DAYS}</div>
  <div style="margin-top:6px;font-size:30px;font-weight:700">ημέρες</div>
  <div style="margin-top:12px;font-size:21px;line-height:1.4;color:#aebbd0">από την Τρίτη ${grDate(PUB)}<br>ως τις ${TO}</div>
 </div>`),

// 2 · Ο μηχανισμός: ποιον αφορά, ποιον όχι
frame(2, 'Ποιον αφορα',
 'Ποιον αφορά.<br><span class="a">Ποιον όχι.</span>',
 `Το ${PCT} είναι ανώτατο όριο, όχι υποχρεωτική αύξηση. <b>Αν ο όρος δίνει λιγότερο, ισχύει ο όρος.</b>`, `
 <div class="card" style="left:0;right:0;top:0;padding:26px 36px 28px">
  <div class="row"><div class="lbl">Αφορα</div><span class="pill ok">Όριο ${PCT}</span></div>
  <div style="margin-top:16px;display:flex;flex-direction:column;gap:10px">
   <div class="li">${tick(ok)}<span>Επαγγελματική ή εμπορική μίσθωση του ΠΔ 34/1995</span></div>
   <div class="li">${tick(ok)}<span>Υφιστάμενη, δηλαδή δεν υπογράφηκε μέσα στο ${YEAR}</span></div>
   <div class="li">${tick(ok)}<span>Αναπροσαρμογή από ${FROM} έως ${TO}, ακόμη και με ΔΤΚ</span></div>
  </div>
 </div>
 <div class="card" style="left:0;right:0;bottom:0;padding:26px 36px 28px">
  <div class="row"><div class="lbl">Μενει εκτος</div><span class="pill wa">Χωρίς όριο</span></div>
  <div style="margin-top:16px;display:flex;flex-direction:column;gap:10px">
   <div class="li">${dash()}<span>Η μίσθωση κατοικίας</span></div>
   <div class="li">${dash()}<span>Νέα επαγγελματική μίσθωση που υπογράφεται μέσα στο ${YEAR}</span></div>
   <div class="li">${dash()}<span>Εκμισθωτές που είναι ${RENT_CAP_EXEMPT}</span></div>
  </div>
 </div>`),

// 3 · Το παράδειγμα του οδηγού: ο όρος απέναντι στο όριο
frame(3, 'Παραδειγμα',
 `Όρος ${fpRate(EX.clause)}.<br><span class="a">Όριο ${PCT}.</span>`,
 `Το παράδειγμα του οδηγού. <b>Κρατάς το μικρότερο από τα δύο.</b>`, `
 <div class="card" style="left:0;top:0;width:540px;padding:22px 34px 18px">
  <div class="row" style="padding:6px 0 10px"><div class="lbl">Το μισθωμα</div><span class="pill wa">Παράδειγμα</span></div>
  <div class="led"><span>Μίσθωμα ${BASE_YEAR}</span><b>${eur(EX.rent)}</b></div>
  <div class="led"><span>Κατά τον όρο, ${fpRate(EX.clause)}</span><b style="color:#aebbd0;text-decoration:line-through">${eur(RC.uncappedRent)}</b></div>
  <div class="led" style="font-size:28px"><span style="font-weight:700;color:#f1f5fc">Με το όριο, ${PCT}</span><b style="font-size:36px;color:#5fd4a8">${eur(RC.newRent)}</b></div>
  <div class="led"><span>Διαφορά τον μήνα</span><b>${eur(DIFF)}</b></div>
  <div class="led"><span>Σε δώδεκα μήνες</span><b>${eur(DIFF * 12)}</b></div>
  <div style="padding:6px 0 4px;font-size:19px;line-height:1.4;color:#7d8da6">${eur(EX.rent)} × ${FACTOR} = ${eur(RC.newRent)}, το ανώτατο για το ${YEAR}.</div>
 </div>
 <div class="card" style="right:0;top:0;width:360px;padding:28px 30px">
  <div class="lbl">Αν ο ορος ηταν</div>
  <div style="margin-top:4px;font-size:24px;font-weight:700">${fpRate(EX.low)}</div>
  <div style="margin-top:16px;font-size:52px;line-height:1;font-weight:800;letter-spacing:-.04em;color:#5fd4a8">${eur(RL.newRent)}</div>
  <div style="margin-top:12px;font-size:20px;line-height:1.4;color:#aebbd0">κάτω από το όριο, ισχύει ο όρος</div>
 </div>
 <div class="card" style="right:0;top:316px;width:360px;padding:28px 30px">
  <div class="lbl">Ψηφιακο τελος</div>
  <div style="margin-top:4px;font-size:24px;font-weight:700">${STAMP} επί του μισθώματος</div>
  <div style="margin-top:16px;font-size:52px;line-height:1;font-weight:800;letter-spacing:-.04em">${stamp(RC.newRent)}</div>
  <div style="margin-top:12px;font-size:20px;line-height:1.4;color:#aebbd0">τον μήνα, αντί για ${stamp(RC.uncappedRent)}</div>
 </div>`),

// 4 · Τι κάνεις: τα βήματα και οι πηγές
frame(4, 'Τι κανεις',
 `Πριν στείλεις<br><span class="a">την ειδοποίηση.</span>`,
 `Ό,τι αναπροσαρμόζεται ως τις ${TO} μένει μέσα στο όριο. <b>Η πηγή είναι από κάτω.</b>`, `
 <div class="card" style="left:0;right:0;top:0;padding:24px 36px;display:flex;flex-direction:column;gap:12px;font-size:23px">
  <div class="li">${tick(ok)}<span>Διάβασε τον όρο: ποσοστό ή δείκτη και μήνα εφαρμογής.</span></div>
  <div class="li">${tick(ok)}<span>Σύγκρινε με το μίσθωμα του ${BASE_YEAR} × ${FACTOR}. Κράτα το μικρότερο.</span></div>
  <div class="li">${tick(ok)}<span>Με ΔΤΚ ισχύει το ίδιο: πάνω από ${PCT}, η αύξηση σταματά στο ${PCT}.</span></div>
  <div class="li">${tick(ok)}<span>Ασαφής όρος ή πιθανή εξαίρεση: δικηγόρος ή λογιστής πριν από την ειδοποίηση.</span></div>
  <div class="li"><i style="flex:none;width:12px;height:12px;border-radius:50%;background:#9ec0ff;margin:11px 21px 0 3px"></i><span style="color:#9ec0ff">${PENDING}</span></div>
 </div>
 <div class="card" style="left:0;right:0;bottom:0;padding:24px 36px">
  <div class="lbl" style="margin-bottom:10px">Πηγες</div>
  <div class="src"><b>Το όριο:</b> ${LAW}, για τις μισθώσεις του ΠΔ&nbsp;34/1995.</div>
  <div class="src" style="margin-top:6px"><b>Η περίοδος:</b> αναπροσαρμογές από ${FROM} έως ${TO}, επί του μισθώματος του ${BASE_YEAR}.</div>
 </div>`),

// 5 · Το κλείσιμο: ο οδηγός
frame(5, 'Ο οδηγος της εβδομαδας',
 `${GUIDE.title}:<br><span class="a">ποιον αφορά.</span>`,
 'Ο κανόνας, οι εξαιρέσεις και το παράδειγμα βήμα βήμα. <b>Με πηγή σε κάθε κανόνα.</b>', `
 <div class="card" style="left:0;top:10px;width:460px;padding:32px 34px">
  <div class="lbl">Ο οδηγος</div>
  <div class="t" style="margin-top:12px">${GUIDE.title}</div>
  <div style="margin-top:10px;font-size:22px;line-height:1.4;color:#aebbd0">${GUIDE.desc}</div>
 </div>
 <div class="card" style="right:0;bottom:12px;width:430px;padding:30px 34px;transform:rotate(1.5deg)">
  <div class="lbl">Θα βρεις</div>
  <div style="margin-top:16px;display:flex;flex-direction:column;gap:12px">
   ${['Ποιες μισθώσεις πιάνει το όριο', 'Ποιοι εκμισθωτές εξαιρούνται', 'Τι γίνεται με τον ΔΤΚ', 'Τον υπολογισμό της αναπροσαρμογής'].map(x => `<div class="li" style="font-size:22px">${tick(ok, 0.8)}${x}</div>`).join('')}
  </div>
 </div>`,
 `<div style="display:flex;flex-direction:column;gap:6px"><div style="font-size:30px;font-weight:800;letter-spacing:-.02em">Βάλε το ακίνητό σου σε τάξη.</div><div style="font-size:22px;line-height:1.35;color:#aebbd0">Ο σύνδεσμος είναι στο πρώτο σχόλιο.</div></div>
  <div style="padding:20px 30px;border-radius:99px;background:linear-gradient(180deg,#3d7ef0,#1560d4);box-shadow:0 14px 34px rgba(21,96,212,.55),inset 0 1px 0 rgba(255,255,255,.3);font-size:24px;font-weight:700;display:flex;align-items:center;gap:14px">properwise.gr <span>→</span></div>`),
];

// ── Απόδοση, με έλεγχο ───────────────────────────────────────────────────
const browser = await chromium.launch({ executablePath: chromePath() });
const p = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
const files = [];
const problems = [];
for (const [i, html] of slides.entries()) {
  await p.setContent(html, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  const bad = await p.evaluate(() => {
    const out = [];
    const W = 1080, H = 1350, M = 40;
    for (const el of document.querySelectorAll('.pad *')) {
      const cs = getComputedStyle(el);
      const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('');
      if (/Mono/.test(cs.fontFamily) && /\d/.test(own)) out.push(`ψηφίο σε Mono: «${own.trim()}»`);
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible') out.push(`κόβεται: «${el.textContent.trim().slice(0, 40)}»`);
      const r = el.getBoundingClientRect();
      if (r.width && (r.left < M - 30 || r.right > W - M + 30 || r.bottom > H - 30)) out.push(`βγαίνει από τη διαφάνεια: «${el.textContent.trim().slice(0, 40)}»`);
    }
    // Κείμενο που ξεχειλίζει από την κάρτα του.
    for (const c of document.querySelectorAll('.stage > .card')) {
      const cr = c.getBoundingClientRect();
      for (const el of c.querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (r.width && (r.right > cr.right + 1 || r.bottom > cr.bottom + 1)) out.push(`ξεχειλίζει από την κάρτα: «${el.textContent.trim().slice(0, 40)}»`);
      }
    }
    // Κάρτα πάνω σε κάρτα ή κάρτα που περνά το κάτω όριο της σκηνής.
    const stage = document.querySelector('.stage').getBoundingClientRect();
    const cards = [...document.querySelectorAll('.stage > .card')].map(c => c.getBoundingClientRect());
    cards.forEach((a, k) => {
      if (a.bottom > stage.bottom + 1) out.push(`κάρτα ${k + 1} περνά τη σκηνή κατά ${Math.round(a.bottom - stage.bottom)}px`);
      if (a.top < stage.top - 1) out.push(`κάρτα ${k + 1} ανεβαίνει πάνω από τη σκηνή κατά ${Math.round(stage.top - a.top)}px`);
      cards.slice(k + 1).forEach((b, j) => {
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 0 && oy > 0) out.push(`κάρτες ${k + 1} και ${k + j + 2} επικαλύπτονται`);
      });
    });
    return out;
  });
  bad.forEach(x => problems.push(`διαφάνεια ${i + 1}: ${x}`));
  const file = join(OUT, `properwise-plafon-emporikon-${i + 1}.png`);
  await p.screenshot({ path: file });
  files.push(file);
}
// Το PDF: μία σελίδα ανά διαφάνεια, ίδιο μέγεθος, για το «Add a document» του LinkedIn.
const pdf = await browser.newPage();
await pdf.setContent(`<!doctype html><html><head><style>@page{size:1080px 1350px;margin:0}body{margin:0}img{display:block;width:1080px;height:1350px;page-break-after:always}</style></head><body>${
  files.map(x => `<img src="data:image/png;base64,${b64(x)}">`).join('')}</body></html>`, { waitUntil: 'load' });
await pdf.pdf({ path: join(OUT, 'properwise-plafon-emporikon.pdf'), width: '1080px', height: '1350px', printBackground: true });
await browser.close();

// Το πρώτο σχόλιο, με τη διεύθυνση του οδηγού από το guideAt.
const UTM = 'utm_source=linkedin&utm_medium=social&utm_campaign=odigos';
fs.writeFileSync(join(OUT, 'proto-sxolio.txt'),
  `${GUIDE.title}: ποιες μισθώσεις αφορά, ποιες όχι, ποιοι εκμισθωτές εξαιρούνται και ένα παράδειγμα βήμα βήμα.\n`
  + `https://properwise.gr${GUIDE.href}?${UTM}\n`);

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('✓', files.length, 'διαφάνειες, PDF και πρώτο σχόλιο στο', OUT);

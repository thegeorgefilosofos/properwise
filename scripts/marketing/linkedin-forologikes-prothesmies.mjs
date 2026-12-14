// ═══════════════════════════════════════════════════════════════════════════
// LINKEDIN · ΤΡΙΤΗ 15.12.2026 · «ΦΟΡΟΛΟΓΙΚΕΣ ΠΡΟΘΕΣΜΙΕΣ ΙΔΙΟΚΤΗΤΗ»
// ─────────────────────────────────────────────────────────────────────────
// Πέντε κάθετες διαφάνειες 4:5 (1080×1350) και ένα PDF για το «Add a document».
// Η σειρά «ένας οδηγός την εβδομάδα» (docs/marketing/linkedin-seira.md), με
// γωνία: οι προθεσμίες της επόμενης χρονιάς σε μία σελίδα.
//
//   1. «Θα μου τα πει ο λογιστής.»     2. Ποιος κάνει τι, πόσο σίγουρη η ημερομηνία
//   3. Οι επόμενοι δώδεκα μήνες, όπως τους δείχνει ο οδηγός τη μέρα της ανάρτησης
//   4. Τι κάνεις, με πηγές              5. Ο οδηγός
//
// Η ΜΑΡΚΑ ΜΕΝΕΙ ΜΙΑ: το πλαίσιο του linkedin-carousel.mjs (σκούρο μπλε, Inter
// και Roboto Mono από το public/fonts, ίδια κεφαλίδα, πρόοδος και κάρτες).
// Καμία γραμματοσειρά από τρίτο.
//
// ΚΑΝΕΝΑ ΠΟΣΟ Ή ΗΜΕΡΟΜΗΝΙΑ ΜΕ ΤΟ ΧΕΡΙ.
//  · Οι γραμμές του πίνακα: `upcomingRows` του οδηγού
//    (app/odigos/forologikes-prothesmies-idioktiton/next.ts), δηλαδή το
//    lib/tax/greekTaxCalendar.ts που τροφοδοτεί και το Ημερολόγιο της εφαρμογής,
//    με «σήμερα» την Τρίτη της δημοσίευσης.
//  · Ποιος κάνει την ενέργεια: ο χάρτης `WHO` του οδηγού, διαβασμένος από το
//    αρχείο του· η έκδοση του εκκαθαριστικού είναι της ΑΑΔΕ. Η βεβαιότητα: `CONFIDENCE_LABEL`
//    και `CONFIDENCE_HINT`.
//  · Οι δόσεις: `ENFIA_INSTALMENTS`, `ENFIA_MIN_INSTALMENT`, `INCOME_TAX_INSTALMENTS`.
//  · Οι πηγές: οι γραμμές «Ε9», «ΕΝΦΙΑ», «Δήλωση φορολογίας εισοδήματος» της
//    τεκμηρίωσης του οδηγού (`SOURCES`), διαβασμένες από το αρχείο του.
//  · Οι ημέρες ως την επόμενη προθεσμία μετρούν από την Τρίτη της δημοσίευσης.
//  · Στις διαφάνειες δεν υπάρχει παράδειγμα· κάθε ημερομηνία είναι του
//    ημερολογίου, με τη βεβαιότητά της δίπλα.
//
// Ο ΣΥΝΔΕΣΜΟΣ ΤΟΥ ΠΡΩΤΟΥ ΣΧΟΛΙΟΥ ΒΓΑΙΝΕΙ ΕΔΩ, ΟΧΙ ΣΤΗ ΛΕΖΑΝΤΑ. Η λεζάντα στο
// docs/marketing/keimena/ δεν γράφει ψηφίο (scripts/guard-post-numbers.mjs). Η
// μηχανή γράφει το σχόλιο στο `proto-sxolio.txt`, δίπλα στις εικόνες.
//
// ΤΑ ΨΗΦΙΑ ΣΕ INTER ΜΕ ΙΣΟΠΛΑΤΑ ΨΗΦΙΑ, ΠΟΤΕ ΣΕ MONO (scripts/guard-mono-zero.mjs).
// Η μηχανή ελέγχει μετά την απόδοση ότι κανένα στοιχείο σε Mono δεν έχει ψηφίο
// και ότι τίποτα δεν κόβεται, δεν βγαίνει από τη διαφάνεια και δεν πατά πάνω σε
// άλλη κάρτα· αλλιώς σταματά.
//
// Τρέξε: npx tsx scripts/marketing/linkedin-forologikes-prothesmies.mjs [έξοδος] [ΕΕΕΕ-ΜΜ-ΗΗ]
// ═══════════════════════════════════════════════════════════════════════════
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { chromePath } from '../lib/chrome.mjs';
import { upcomingRows } from '../../app/odigos/forologikes-prothesmies-idioktiton/next.ts';
import { CONFIDENCE_LABEL, CONFIDENCE_HINT, INCOME_TAX_INSTALMENTS } from '../../lib/tax/greekTaxCalendar.ts';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT } from '../../lib/tools/enfiaSchedule.ts';
import { guideAt } from '../../app/odigos/guides.ts';
import { athensToday } from '../../lib/core/time.ts';
import { feWhole, grDate } from '../../lib/core/format.ts';
import { monthShort } from '../../lib/core/months.ts';
import { PROTHESMIES_PATH } from '../../lib/seo/prothesmies.ts';

const ROOT = process.cwd();
const R = join(ROOT, 'public');
const OUT = resolve(process.argv[2] || join(ROOT, 'docs/marketing/profil/linkedin-forologikes-prothesmies'));
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// ── Τα γεγονότα, από τον κώδικα και τον οδηγό ────────────────────────────
const GUIDE_HREF = '/odigos/forologikes-prothesmies-idioktiton';
const HUB_HREF = PROTHESMIES_PATH;
const GUIDE = guideAt(GUIDE_HREF);
const SRC = fs.readFileSync(join(ROOT, `app${GUIDE_HREF}/page.tsx`), 'utf8');
const one = (re, what) => {
  const m = SRC.match(re);
  if (!m) throw new Error(`Δεν βρέθηκε στον οδηγό: ${what}.`);
  return m;
};
// Ο οδηγός πρέπει να λέει ό,τι λένε οι διαφάνειες.
one(/rows = upcomingRows\(today\)/, 'ότι ο πίνακας βγαίνει από το upcomingRows');
one(/Το Ε9 δεν υποβάλλεται κάθε χρόνο\. Υποβάλλεται έως τέλος Ιανουαρίου μετά από κάθε μεταβολή/, 'ότι το Ε9 υποβάλλεται ως το τέλος Ιανουαρίου μετά από μεταβολή');
one(/«Περυσινή ημερομηνία» σημαίνει ότι την ακριβή ημερομηνία την ανακοινώνει η ΑΑΔΕ κάθε χρόνο/, 'την εξήγηση της περυσινής ημερομηνίας');
one(/Οι δύο υποχρεώσεις της βραχυχρόνιας δεν εμφανίζονται στον πίνακα/, 'ότι οι μηνιαίες της βραχυχρόνιας μένουν έξω από τον πίνακα');
one(/kind === 'enfia-issue' \? 'ΑΑΔΕ'/, 'ότι την έκδοση του εκκαθαριστικού την κάνει η ΑΑΔΕ');
const [, whoBody] = one(/const WHO: Record<[^>]+> = \{([^}]+)\}/, 'τον χάρτη WHO');
const WHO = Object.fromEntries([...whoBody.matchAll(/(\w+): '([^']+)'/g)].map(m => [m[1], m[2]]));
const whoOf = o => (o.kind === 'enfia-issue' ? 'ΑΑΔΕ' : WHO[o.who]);
if (!WHO.owner || !WHO.accountant) throw new Error('Ο χάρτης WHO του οδηγού άλλαξε μορφή.');
const srcLine = (head, what) => {
  const m = SRC.match(new RegExp("^\\s*[`']" + head + "([^`']+)[`']", 'm'));
  if (!m) throw new Error(`Λείπει από την τεκμηρίωση του οδηγού: ${what}.`);
  return m[1];
};
const SRC_E9 = srcLine('Ε9: ', 'η γραμμή του Ε9').replace(/\.$/, '');
const SRC_ENFIA = srcLine('ΕΝΦΙΑ: ', 'η γραμμή του ΕΝΦΙΑ').split(/\)\.\s/)[0] + ')';
const SRC_INCOME = srcLine('Δήλωση φορολογίας εισοδήματος \\(Ε1, Ε2\\): ', 'η γραμμή της δήλωσης').replace(/\.$/, '');
// «μεταβολές ως 31 Ιανουαρίου του επόμενου έτους»: η προθεσμία του Ε9, όπως τη γράφει η πηγή.
const E9_UNTIL = (SRC_E9.match(/ως ([^,]+ του επόμενου έτους)/) || [])[1];
if (!E9_UNTIL) throw new Error('Η γραμμή του Ε9 δεν λέει πια «ως … του επόμενου έτους».');

// Η Τρίτη της δημοσίευσης: «σήμερα» για τον πίνακα και αφετηρία του μετρητή.
const TODAY = athensToday();
const PUB = process.argv[3] || (() => {
  const t = Date.parse(`${TODAY}T00:00:00Z`);
  const dow = new Date(t).getUTCDay();
  return new Date(t + ((2 - dow + 7) % 7) * 86_400_000).toISOString().slice(0, 10);
})();
const YEAR = Number(PUB.slice(0, 4));
const ROWS = upcomingRows(PUB);
const NEXT = ROWS[0];
const DAYS = Math.round((Date.parse(NEXT.date) - Date.parse(PUB)) / 86_400_000);
if (!(DAYS > 0 && DAYS <= 45)) throw new Error(`Μένουν ${DAYS} ημέρες ως την επόμενη προθεσμία: ο μετρητής θέλει 1 έως 45 (skill anartisi).`);
const of = kind => {
  const r = ROWS.find(x => x.kind === kind);
  if (!r) throw new Error(`Ο πίνακας της ${PUB} δεν έχει γραμμή ${kind}.`);
  return r;
};
const AUTOFILE = of('income-autofile');
const DECL = of('income-decl');
const ISSUE = of('enfia-issue');
// Η γωνία του εξωφύλλου: οι περισσότεροι σταθμοί είναι του ιδιοκτήτη, όχι του λογιστή.
const count = who => ROWS.filter(o => whoOf(o) === who).length;
const N_OWNER = count(WHO.owner), N_ACC = count(WHO.accountant), N_AADE = count('ΑΑΔΕ');
if (!(N_OWNER > N_ACC)) throw new Error('Οι σταθμοί του ιδιοκτήτη δεν είναι πια περισσότεροι από του λογιστή: το εξώφυλλο θέλει άλλη γωνία.');
if (N_OWNER + N_ACC + N_AADE !== ROWS.length) throw new Error('Σταθμός χωρίς υπεύθυνο στον πίνακα.');
// Η λεζάντα λέει ότι οι περισσότερες ημερομηνίες είναι περυσινές, όχι του νόμου.
if (!(ROWS.filter(o => o.confidence === 'announced').length > ROWS.filter(o => o.confidence === 'statutory').length)) throw new Error('Οι περυσινές ημερομηνίες δεν είναι πια οι περισσότερες: διόρθωσε τη λεζάντα.');
// Το εξώφυλλο λέει «ο πρώτος λήγει μέσα στον μήνα».
if (NEXT.date.slice(0, 7) !== PUB.slice(0, 7)) throw new Error('Η επόμενη προθεσμία δεν πέφτει στον μήνα της δημοσίευσης: άλλαξε τη φράση του εξωφύλλου.');

// Το εκκαθαριστικό στο οποίο ανήκει μια δόση, από το κλειδί της (enfia-…-ΕΕΕΕ[-ν]).
const billOf = o => (o.id.match(/-(\d{4})(?:-\d+)?$/) || [])[1];
/** Σύντομη ονομασία για τη γραμμή της διαφάνειας· ο πλήρης τίτλος είναι στον οδηγό. */
const SHORT = {
  'enfia-instalment': o => `${o.title}, εκκαθαριστικό ${billOf(o)}`,
  'enfia-last': o => `ΕΝΦΙΑ, τελευταία δόση, εκκαθαριστικό ${billOf(o)}`,
  e9: () => 'Ε9, υπενθύμιση ελέγχου μεταβολών',
  'enfia-issue': o => `Έκδοση εκκαθαριστικού ΕΝΦΙΑ ${billOf(o)}`,
  'enfia-first': o => `ΕΝΦΙΑ, πρώτη δόση, εκκαθαριστικό ${billOf(o)}`,
  'income-autofile': () => 'Έλεγχος προσυμπληρωμένης δήλωσης',
  'income-decl': () => 'Δήλωση εισοδήματος, Ε1 και Ε2',
};
const label = o => {
  const f = SHORT[o.kind];
  if (!f) throw new Error(`Νέο είδος στον πίνακα: ${o.kind}. Δώσε του σύντομη ονομασία.`);
  return f(o);
};
const dm = iso => `${Number(iso.slice(8, 10))} ${monthShort(Number(iso.slice(5, 7)) - 1)}`;
const kindsOf = who => [...new Set(ROWS.filter(o => whoOf(o) === who).map(o => ({
  'enfia-instalment': 'δόσεις ΕΝΦΙΑ', 'enfia-last': 'δόσεις ΕΝΦΙΑ', 'enfia-first': 'δόσεις ΕΝΦΙΑ',
  'income-autofile': 'έλεγχος προσυμπληρωμένης', e9: 'Ε9', 'income-decl': 'δήλωση εισοδήματος',
  'enfia-issue': 'εκκαθαριστικό ΕΝΦΙΑ',
}[o.kind])))].join(', ');

// ── Το πλαίσιο, όπως στο linkedin-carousel.mjs ───────────────────────────
const b64 = p => fs.readFileSync(p).toString('base64');
const f = n => `data:font/woff2;base64,${b64(`${R}/fonts/${n}`)}`;
const LOGO = `data:image/png;base64,${b64(`${R}/brand/properwise-logotypo-lefko.png`)}`;
// Τσεκ σε CSS: ο φύλακας brand-mark δεν δέχεται χειροποίητο SVG εκτός BrandMark.
const tick = (c = '#52c79e', s = 1) => `<i style="display:inline-block;width:${9 * s}px;height:${17 * s}px;margin:0 ${14 * s}px ${5 * s}px ${4 * s}px;border:solid ${c};border-width:0 ${4 * s}px ${4 * s}px 0;transform:rotate(45deg);flex:none"></i>`;
const dot = c => `<i style="flex:none;width:12px;height:12px;border-radius:50%;background:${c};margin:11px 21px 0 3px"></i>`;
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
.cal{display:grid;grid-template-columns:118px 1fr;align-items:center;gap:22px;padding:13px 0;border-top:1px solid rgba(255,255,255,.08)}
.cal:first-of-type{border-top:0}
.cal .d{font-size:30px;font-weight:800;letter-spacing:-.03em;white-space:nowrap}
.cal .d small{display:block;margin-top:2px;font-size:17px;font-weight:500;color:#7d8da6;letter-spacing:0}
.cal .w{font-size:23px;font-weight:650;color:#f1f5fc;letter-spacing:-.012em;line-height:1.25}
.cal .h{margin-top:4px;font-size:18px;color:#8d9bb2;display:flex;gap:10px;align-items:center}
.cal .h i{width:8px;height:8px;border-radius:50%;flex:none}
.src{font-size:19px;line-height:1.42;color:#aebbd0}
.src b{color:#e3eaf5;font-weight:650}
`;
const frame = (n, eyebrow, h1, sub, stage, foot, h1Style = '') => `<!doctype html><html lang="el"><head><meta charset="utf-8"><style>${css}</style></head><body><div class="bg"></div><div class="grid"></div><div class="edge"></div>
<div class="pad"><div class="head"><img src="${LOGO}" alt="PROPERWISE"><div class="prog">${Array.from({ length: N }, (_, i) => `<b class="${i + 1 === n ? 'on' : ''}"></b>`).join('')}</div></div>
<div class="eyebrow">${eyebrow}</div><h1 style="${h1Style}">${h1}</h1><div class="sub">${sub}</div>
<div class="stage">${stage}</div>
<div class="foot">${foot ?? '<div class="url">properwise.gr</div><div class="next">Σύρε <span>→</span></div>'}</div></div></body></html>`;

const ok = '#5fd4a8', bl = '#9ec0ff', wa = '#f0c97d';
const confColor = o => (o.confidence === 'statutory' ? ok : wa);

const slides = [
// 1 · Το εξώφυλλο: η φράση που έχει ακούσει
frame(1, 'Φορολογικες προθεσμιες',
 '«Θα μου τα πει<br>ο λογιστής.»<br><span class="a">Τα περισσότερα όχι.</span>',
 `Από τους ${ROWS.length} σταθμούς των επόμενων δώδεκα μηνών, οι ${N_OWNER} είναι του ιδιοκτήτη, οι ${N_ACC} του λογιστή${N_AADE ? ` και ${N_AADE === 1 ? 'ένας' : N_AADE} της ΑΑΔΕ` : ''}. <b>Ο πρώτος λήγει μέσα στον μήνα.</b>`, `
 <div class="card" style="left:0;top:6px;width:520px;padding:32px 36px;transform:rotate(-1.5deg)">
  <div class="row"><div class="lbl">Επομενη προθεσμια</div><span class="pill ok">${whoOf(NEXT)}</span></div>
  <div style="margin-top:18px;font-size:28px;font-weight:700;letter-spacing:-.015em">${label(NEXT)}</div>
  <div style="margin-top:16px;font-size:96px;line-height:1;font-weight:800;letter-spacing:-.04em">${dm(NEXT.date)}</div>
  <div style="margin-top:14px;font-size:21px;line-height:1.4;color:#7d8da6">${CONFIDENCE_LABEL[NEXT.confidence]} · ${grDate(NEXT.date)}</div>
 </div>
 <div class="card" style="right:0;bottom:0;width:380px;padding:32px 34px">
  <div class="lbl">Μενουν</div>
  <div style="margin-top:14px;font-size:110px;line-height:1;font-weight:800;letter-spacing:-.04em;color:${wa}">${DAYS}</div>
  <div style="margin-top:6px;font-size:30px;font-weight:700">ημέρες</div>
  <div style="margin-top:12px;font-size:21px;line-height:1.4;color:#aebbd0">από την Τρίτη ${grDate(PUB)}</div>
 </div>`, undefined, 'font-size:84px'),

// 2 · Ο μηχανισμός: ποιος κάνει τι και πόσο σίγουρη είναι η ημερομηνία
frame(2, 'Πως διαβαζεται',
 'Ποιος το κάνει.<br><span class="a">Πόσο σίγουρο είναι.</span>',
 `Κάθε γραμμή του οδηγού έχει δύο ετικέτες. <b>Η δεύτερη λέει αν η ημερομηνία είναι ήδη γνωστή.</b>`, `
 <div class="card" style="left:0;right:0;top:0;padding:26px 36px 28px">
  <div class="row"><div class="lbl">Ποιος</div><span class="pill bl">Υπεύθυνος</span></div>
  <div style="margin-top:16px;display:flex;flex-direction:column;gap:10px">
   <div class="li">${tick(ok)}<span><b style="color:#f1f5fc">${WHO.owner}:</b> ${kindsOf(WHO.owner)}</span></div>
   <div class="li">${tick(ok)}<span><b style="color:#f1f5fc">${WHO.accountant}:</b> ${kindsOf(WHO.accountant)}</span></div>
   <div class="li">${dot(bl)}<span><b style="color:#f1f5fc">ΑΑΔΕ:</b> ${kindsOf('ΑΑΔΕ')}</span></div>
  </div>
 </div>
 <div class="card" style="left:0;right:0;bottom:0;padding:26px 36px 28px">
  <div class="lbl">Ποσο σιγουρο</div>
  <div style="margin-top:16px;display:flex;flex-direction:column;gap:16px">
   <div><span class="pill ok">${CONFIDENCE_LABEL.statutory}</span><div class="li" style="margin-top:8px">${CONFIDENCE_HINT.statutory}</div></div>
   <div><span class="pill wa">${CONFIDENCE_LABEL.announced}</span><div class="li" style="margin-top:8px">${CONFIDENCE_HINT.announced}</div></div>
  </div>
 </div>`),

// 3 · Οι επόμενοι δώδεκα μήνες, όπως τους δείχνει ο οδηγός τη μέρα της ανάρτησης
frame(3, 'Το ημερολογιο',
 `Το ${YEAR + 1}<span class="a"> σε μία σελίδα.</span>`,
 `Ο πίνακας του οδηγού την Τρίτη ${grDate(PUB)}, <b>με μετάθεση σε εργάσιμη.</b>`, `
 <div class="card" style="left:0;right:0;top:0;padding:14px 36px 12px">
  ${ROWS.map(o => `<div class="cal"><div class="d">${dm(o.date)}<small>${o.date.slice(0, 4)}</small></div>
   <div><div class="w">${label(o)}</div><div class="h"><i style="background:${confColor(o)}"></i>${whoOf(o)} · ${CONFIDENCE_LABEL[o.confidence]}</div></div></div>`).join('')}
 </div>`),

// 4 · Τι κάνεις: τα βήματα και οι πηγές
frame(4, 'Τι κανεις',
 `Πριν κλείσει<br><span class="a">το ${YEAR}.</span>`,
 'Πρώτα ό,τι λήγει νωρίτερα. <b>Η πηγή είναι από κάτω.</b>', `
 <div class="card" style="left:0;right:0;top:0;padding:24px 36px;display:flex;flex-direction:column;gap:12px;font-size:23px">
  <div class="li">${tick(ok)}<span>${label(NEXT)}: ως τις ${grDate(NEXT.date)}.</span></div>
  <div class="li">${tick(ok)}<span>Αγορά, πώληση, κληρονομιά ή τακτοποίηση μέσα στο ${YEAR}: Ε9 ως ${E9_UNTIL.replace(/ του επόμενου έτους$/, '').replace(' ', '&nbsp;')}&nbsp;${YEAR + 1}.</span></div>
  <div class="li">${tick(ok)}<span>Το εκκαθαριστικό ${billOf(ISSUE)} αναμένεται γύρω στις ${grDate(ISSUE.date)}, σε έως ${ENFIA_INSTALMENTS} δόσεις των τουλάχιστον ${feWhole(ENFIA_MIN_INSTALMENT)}.</span></div>
  <div class="li">${dot(wa)}<span style="color:#e3eaf5">Προσυμπληρωμένη ως τις ${grDate(AUTOFILE.date)}, δήλωση ως τις ${grDate(DECL.date)}, φόρος σε έως ${INCOME_TAX_INSTALMENTS} δόσεις. Περυσινές ημερομηνίες: επιβεβαίωση στην ΑΑΔΕ.</span></div>
 </div>
 <div class="card" style="left:0;right:0;bottom:0;padding:24px 36px">
  <div class="lbl" style="margin-bottom:10px">Πηγες</div>
  <div class="src"><b>Ε9:</b> ${SRC_E9}.</div>
  <div class="src" style="margin-top:6px"><b>ΕΝΦΙΑ:</b> ${SRC_ENFIA}.</div>
  <div class="src" style="margin-top:6px"><b>Ε1, Ε2:</b> ${SRC_INCOME}.</div>
 </div>`),

// 5 · Το κλείσιμο: ο οδηγός
frame(5, 'Ο οδηγος της εβδομαδας',
 `Οι προθεσμίες του ιδιοκτήτη:<br><span class="a">όλη η χρονιά.</span>`,
 'Ο πίνακας ξαναχτίζεται κάθε μέρα από το ίδιο ημερολόγιο με την εφαρμογή. <b>Με πηγή σε κάθε γραμμή.</b>', `
 <div class="card" style="left:0;top:10px;width:470px;padding:32px 34px">
  <div class="lbl">Ο οδηγος</div>
  <div class="t" style="margin-top:12px">${GUIDE.title}</div>
  <div style="margin-top:10px;font-size:22px;line-height:1.4;color:#aebbd0">${GUIDE.desc}</div>
 </div>
 <div class="card" style="right:0;bottom:12px;width:430px;padding:30px 34px;transform:rotate(1.5deg)">
  <div class="lbl">Θα βρεις</div>
  <div style="margin-top:16px;display:flex;flex-direction:column;gap:12px">
   ${['Τους επόμενους δώδεκα μήνες σε έναν πίνακα', 'Ποιος κάνει κάθε ενέργεια', 'Ημερομηνία του νόμου ή περυσινή', 'Τις μηνιαίες της βραχυχρόνιας'].map(x => `<div class="li" style="font-size:22px">${tick(ok, 0.8)}${x}</div>`).join('')}
  </div>
 </div>`,
 `<div style="display:flex;flex-direction:column;gap:6px"><div style="font-size:30px;font-weight:800;letter-spacing:-.02em">Βάλε το ακίνητό σου σε τάξη.</div><div style="font-size:22px;line-height:1.35;color:#aebbd0">Ο σύνδεσμος είναι στο πρώτο σχόλιο.</div></div>
  <div style="padding:20px 30px;border-radius:99px;background:linear-gradient(180deg,#3d7ef0,#1560d4);box-shadow:0 14px 34px rgba(21,96,212,.55),inset 0 1px 0 rgba(255,255,255,.3);font-size:24px;font-weight:700;display:flex;align-items:center;gap:14px">properwise.gr <span>→</span></div>`,
 'font-size:76px'),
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
  const file = join(OUT, `properwise-forologikes-prothesmies-${i + 1}.png`);
  await p.screenshot({ path: file });
  files.push(file);
}
// Το PDF: μία σελίδα ανά διαφάνεια, ίδιο μέγεθος, για το «Add a document» του LinkedIn.
const pdf = await browser.newPage();
await pdf.setContent(`<!doctype html><html><head><style>@page{size:1080px 1350px;margin:0}body{margin:0}img{display:block;width:1080px;height:1350px;page-break-after:always}</style></head><body>${
  files.map(x => `<img src="data:image/png;base64,${b64(x)}">`).join('')}</body></html>`, { waitUntil: 'load' });
await pdf.pdf({ path: join(OUT, 'properwise-forologikes-prothesmies.pdf'), width: '1080px', height: '1350px', printBackground: true });
await browser.close();

// Το πρώτο σχόλιο, με τις διευθύνσεις από το guideAt και τη σελίδα του μήνα.
const UTM = 'utm_source=linkedin&utm_medium=social&utm_campaign=odigos';
fs.writeFileSync(join(OUT, 'proto-sxolio.txt'),
  `${GUIDE.title}: οι επόμενοι δώδεκα μήνες σε έναν πίνακα, με το ποιος κάνει κάθε ενέργεια και αν η ημερομηνία είναι του νόμου ή περυσινή.\n`
  + `https://properwise.gr${GUIDE.href}?${UTM}\n\n`
  + `Ό,τι λήγει αυτόν και τον επόμενο μήνα, μαζί με τις μηνιαίες της βραχυχρόνιας:\n`
  + `https://properwise.gr${HUB_HREF}?${UTM}\n`);

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('✓', files.length, 'διαφάνειες, PDF και πρώτο σχόλιο στο', OUT);

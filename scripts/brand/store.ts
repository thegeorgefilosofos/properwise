// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΕΙΚΟΝΕΣ ΤΟΥ ΚΑΤΑΣΤΗΜΑΤΟΣ ΒΓΑΙΝΟΥΝ ΑΠΟ ΤΑ ΙΔΙΑ ΤΑ ΠΑΚΕΤΑ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΠΑΡΑΓΟΝΤΑΙ ΚΑΙ ΔΕΝ ΣΧΕΔΙΑΖΟΝΤΑΙ ΜΙΑ ΦΟΡΑ. Το κατάστημα δείχνει τιμή,
// όριο ακινήτων, χαρακτηριστικά και πακέτο ερωτήσεων. Και τα τέσσερα ζουν ήδη
// στον κώδικα (lib/billing/plans.ts, aiLimits.ts) και αλλάζουν. Μια εικόνα
// φτιαγμένη με το χέρι θα έλεγε την παλιά τιμή την επομένη μιας αλλαγής, σε
// σελίδα όπου ο επισκέπτης βγάζει κάρτα. Ενα λάθος νούμερο εκεί δεν είναι
// αισθητικό θέμα.
//
// ΤΡΕΙΣ ΕΙΚΟΝΕΣ ΑΝΑ ΠΑΚΕΤΟ, ΤΡΕΙΣ ΔΙΑΦΟΡΕΤΙΚΕΣ ΕΡΩΤΗΣΕΙΣ:
//   1. «Τι είναι» — τετράγωνη, η κάρτα του πακέτου όπως στην οθόνη Πακέτα.
//   2. «Τι περιλαμβάνει» — πλατιά, όρια και δυνατότητες σε στοιχισμένες γραμμές.
//   3. «Τι κοστίζει» — πλατιά, μηνιαία και ετήσια σε δύο κάρτες, γραμμή με γραμμή.
//
// ΜΟΙΑΖΟΥΝ ΜΕ ΤΗΝ ΕΦΑΡΜΟΓΗ ΟΠΩΣ ΕΙΝΑΙ ΣΗΜΕΡΑ (ανάθεση ιδιοκτήτη 17/12/2026:
// «τα θέλω τα γραφιστικά σχεδιαστικά όπως είναι τώρα το properwise»). Το παλιό
// σκούρο ναυτικό της βιτρίνας έφυγε. Το φωτεινό θέμα, τα περιγράμματα, η γωνία,
// τα διαστήματα και η σφαίρα της Νόας διαβάζονται από το app/globals.css και
// το components/tokens.ts την ώρα της απόδοσης· κανένα χρώμα δεν γράφεται εδώ.
//
// ΧΡΗΣΗ:  npx tsx scripts/brand/store.ts
//
// ΚΑΜΙΑ ΔΟΚΙΜΗ ΣΤΙΣ ΣΕΛΙΔΕΣ ΤΟΥ ΕΜΠΟΡΟΥ (27.09.2026). Οι εικόνες και η περιγραφή
// έλεγαν «30 ημέρες δωρεάν δοκιμή». Η δοκιμή όμως τρέχει ΜΕΣΑ στην εφαρμογή, από
// την ημέρα του λογαριασμού και χωρίς κάρτα (trialState στο entitlements.ts)·
// στο ταμείο του εμπόρου η χρέωση ξεκινά την ίδια μέρα. Υπόσχεση δοκιμής πάνω
// από κουμπί πληρωμής που χρεώνει αμέσως είναι παραπλανητική.
// ═══════════════════════════════════════════════════════════════════════════
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { PLANS, SOLD_PLANS, SOLD_PAID_PLANS, annualPerMonth, type PlanId } from '../../lib/billing/plans';
import { aiLimitsFor } from '../../lib/billing/aiLimits';
import { fe } from '../../lib/core/format';
import { ANNUAL_PAID_MONTHS, PER_PROPERTY_BILLING_LIVE } from '../../lib/billing/pricing';
import { ANNUAL_PILL, PRICES_VAT, CANCEL_ANYTIME } from '../../lib/legal/billingWords';
import { T } from '../../components/tokens';
import { COMPARED, distinctRows, type ComparedPlan } from '../../components/PlanMatrix';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const { chromePath } = require('../lib/chrome.mjs');
const CHROME: string = chromePath();

const ROOT = process.cwd();
const OUT = join(ROOT, 'docs/marketing/store');
mkdirSync(OUT, { recursive: true });

// ── Το σήμα διαβάζεται από το ΙΔΙΟ αρχείο που το ζωγραφίζει η εφαρμογή ──────
const markSrc = readFileSync(join(ROOT, 'components/BrandMark.tsx'), 'utf8');
const shapeBlock = markSrc.slice(markSrc.indexOf('const SHAPE = ['), markSrc.indexOf('];', markSrc.indexOf('const SHAPE = [')));
const SHAPE = [...shapeBlock.matchAll(/'([^']+)'/g)].map(m => m[1]);
const VIEWBOX = (markSrc.match(/BRAND_VIEWBOX = '([^']+)'/) || [])[1];
if (SHAPE.length !== 11 || !VIEWBOX) throw new Error('Το σήμα δεν διαβάστηκε από το BrandMark.tsx');
/** Το σήμα στο χρώμα του κειμένου, όπως το `BrandMark` (fill="currentColor"). */
const mark = (px: number) =>
  `<svg width="${px}" height="${px}" viewBox="${VIEWBOX}" fill="currentColor" fill-rule="nonzero" style="display:block;flex:none">`
  + SHAPE.map(d => `<path d="${d}"/>`).join('') + '</svg>';

// Η ΓΡΑΜΜΑΤΟΣΕΙΡΑ ΜΠΑΙΝΕΙ ΜΕΣΑ ΣΤΟ ΑΡΧΕΙΟ. Με διεύθυνση `file://` ο περιηγητής
// δεν τη φόρτωνε (η σελίδα στήνεται με setContent, χωρίς βάση) και οι εικόνες
// του καταστήματος έβγαιναν σιωπηλά σε γραμματοσειρά συστήματος αντί για Inter.
// Ιδια λύση με το scripts/marketing/shell.ts.
const FONT_DIR = join(ROOT, 'public/fonts');
const font = (file: string) =>
  `url("data:font/woff2;base64,${readFileSync(join(FONT_DIR, file)).toString('base64')}") format("woff2")`;
const FACES = `
  @font-face{font-family:Inter;src:${font('inter-greek.woff2')};font-weight:100 900;font-display:block;unicode-range:U+0370-03FF}
  @font-face{font-family:Inter;src:${font('inter-latin.woff2')};font-weight:100 900;font-display:block}`;

// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΧΡΩΜΑΤΑ ΕΙΝΑΙ ΤΗΣ ΕΦΑΡΜΟΓΗΣ, ΔΙΑΒΑΣΜΕΝΑ ΑΠΟ ΤΟ globals.css
// ─────────────────────────────────────────────────────────────────────────
// Η πρώτη εκδοχή αντέγραφε πέντε hex του σκούρου θέματος. Οταν το φωτεινό θέμα
// έγινε η όψη της εφαρμογής και της βιτρίνας, οι εικόνες έμειναν στο παλιό
// ναυτικό, γιατί κανείς δεν θυμήθηκε ότι υπήρχε αντίγραφο. Εδώ δεν υπάρχει
// αντίγραφο: κρατιούνται οι κανόνες του φύλλου που ορίζουν μεταβλητές στη ρίζα
// (μόνο οι μεταβλητές τους), οι κανόνες της σφαίρας `.noa-orb` και τα
// keyframes της. Η σελίδα στήνεται με `data-mode="light"`, το ίδιο με τον
// διακόπτη θέματος της εφαρμογής.
// ═══════════════════════════════════════════════════════════════════════════
const SHEET = readFileSync(join(ROOT, 'app/globals.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** Οι κανόνες του ανώτατου επιπέδου, με απλό ταίριασμα αγκίστρων. */
function topRules(css: string): { prelude: string; body: string }[] {
  const out: { prelude: string; body: string }[] = [];
  let start = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === ';' && !css.slice(start, i).includes('{')) { start = i + 1; continue; } // @import, @charset
    if (css[i] !== '{') continue;
    let depth = 1, j = i + 1;
    for (; j < css.length && depth; j++) depth += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0;
    out.push({ prelude: css.slice(start, i).trim(), body: css.slice(i + 1, j - 1) });
    start = j; i = j - 1;
  }
  return out;
}
const RULES = topRules(SHEET);
const THEME_CSS = RULES
  .filter(r => !r.prelude.startsWith('@') && /:root|\[data-mode/.test(r.prelude))
  .map(r => {
    const vars = [...r.body.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);?/g)].map(m => `${m[1]}:${m[2].trim()};`);
    return vars.length ? `${r.prelude}{${vars.join('')}}` : '';
  }).join('\n');
const ORB_CSS = RULES
  .filter(r => /^@keyframes noa-/.test(r.prelude) || (!r.prelude.startsWith('@') && r.prelude.includes('.noa-orb')))
  .map(r => `${r.prelude}{${r.body}}`).join('\n');
if (!/--bg-base/.test(THEME_CSS) || !/--hm-grid/.test(THEME_CSS) || !/noa-orb__body/.test(ORB_CSS))
  throw new Error('Τα tokens ή η σφαίρα δεν διαβάστηκαν από το app/globals.css');

/** Η σφαίρα της Νόας, η ίδια σήμανση με το NoaOrb.tsx (κατάσταση αναμονής, ακίνητη). */
const orb = (px: number) => `<span class="noa-orb noa-orb--idle${px <= 64 ? ' noa-orb--sm' : ''}" style="--s:${px}px"><span aria-hidden="true" class="noa-orb__layers">`
  + '<i class="noa-orb__glow"></i><i class="noa-orb__shadow"></i><i class="noa-orb__ring"></i><i class="noa-orb__pulse"></i><i class="noa-orb__body"></i>'
  + '<span class="noa-orb__fluid"><span class="noa-orb__flow"><i class="noa-orb__cloud noa-orb__cloud--a"></i><i class="noa-orb__cloud noa-orb__cloud--b"></i><i class="noa-orb__cloud noa-orb__cloud--c"></i><i class="noa-orb__cloud noa-orb__cloud--d"></i><i class="noa-orb__bloom"></i></span></span>'
  + '<i class="noa-orb__core"></i><i class="noa-orb__rim"></i><i class="noa-orb__spec"></i><i class="noa-orb__spec2"></i></span></span>';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΛΙΜΑΚΑ: Η ΕΦΑΡΜΟΓΗ ΕΠΙ ΔΥΟ
// ─────────────────────────────────────────────────────────────────────────
// Η μικρογραφία του καταστήματος δείχνει τον καμβά των 1200 σε μερικές
// εκατοντάδες εικονοστοιχεία. Γωνία και διαστήματα της εφαρμογής (T.radius,
// T.sp) μπαίνουν διπλά, ώστε η αναλογία κάρτας, γωνίας και κενού να είναι
// αυτή που βλέπει ο χρήστης στην οθόνη Πακέτα.
// ═══════════════════════════════════════════════════════════════════════════
const K = 2;
const R = T.radius.card * K;
const SP = (k: keyof typeof T.sp) => T.sp[k] * K;
/** Το περιθώριο του καμβά, ίδιο και στα δύο μεγέθη. */
const PAD = 72;
const HEAD_H = 56;
const FOOT_H = 32;
/** Η κλίμακα τύπου. Κανένα ενδιάμεσο αυθαίρετο. */
const TS = { foot: 22, chip: 24, row: 28, sub: 30, h3: 34, nameW: 60, nameC: 76, amtCard: 76, amtC: 112 };

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΛΑΙΣΙΟ ΕΙΝΑΙ ΕΝΑ ΚΑΙ ΚΑΝΕΝΑ ΚΑΡΤΕΛΑΚΙ ΔΕΝ ΤΟ ΠΑΡΑΚΑΜΠΤΕΙ
// ─────────────────────────────────────────────────────────────────────────
//     ΚΕΦΑΛΙΔΑ     σταθερό ύψος   σήμα και λέξη αριστερά, επιλογέας χρέωσης δεξιά
//     ΠΕΡΙΕΧΟΜΕΝΟ  τεντώνει       πάντα κεντραρισμένο
//     ΥΠΟΣΕΛΙΔΟ    σταθερό ύψος   τομέας αριστερά, ΦΠΑ δεξιά
//
// Κεφαλίδα και υποσέλιδο πέφτουν στο ΙΔΙΟ εικονοστοιχείο σε κάθε εικόνα του
// ίδιου μεγέθους. Μετριέται στο τέλος: αν κάποια ζώνη μετακινηθεί, το βήμα
// κοκκινίζει.
//
// ΕΝΑ ΜΠΛΕ ΑΝΑ ΕΙΚΟΝΑ. Στην εφαρμογή το μπλε μένει στο ένα κύριο στοιχείο
// (globals.css, «ΠΑΚΕΤΑ ΜΕΣΑ ΣΤΗΝ ΕΦΑΡΜΟΓΗ»). Εδώ είναι η επιλεγμένη χρέωση
// στον επιλογέα πάνω δεξιά: αυτή ξεχωρίζει τη μηνιαία από την ετήσια
// μικρογραφία. Τα τικ είναι πράσινα (--positive), όπως στη σύγκριση πακέτων.
// Η σφαίρα της Νόας έχει τη δική της διαβάθμιση και μένει μικρή, ως σήμα.
//
// ΤΟ «lang» ΔΕΝ ΕΙΝΑΙ ΤΥΠΙΚΟΤΗΤΑ, ΕΙΝΑΙ ΟΡΘΟΓΡΑΦΙΑ: χωρίς αυτό ο Chromium δεν
// εφαρμόζει τους ελληνικούς κανόνες κεφαλαιοποίησης.
// ═══════════════════════════════════════════════════════════════════════════
const shell = (w: number, h: number, body: string) => `<!doctype html><html lang="el" data-mode="light"><meta charset="utf-8"><style>
  ${FACES}
  ${THEME_CSS}
  ${ORB_CSS}
  .noa-orb, .noa-orb *{animation:none !important}
  *{box-sizing:border-box;margin:0;padding:0}
  body{width:${w}px;height:${h}px;padding:${PAD}px;position:relative;overflow:hidden;
       background:var(--bg-base);color:var(--text-primary);
       font-family:${T.font.sans};font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;
       display:flex;flex-direction:column}
  /* Το χαρτί σχεδίου της εφαρμογής (.pf-paper): αχνό πλέγμα που σβήνει. */
  .paper{position:absolute;inset:0;pointer-events:none;
       background-image:linear-gradient(var(--hm-grid) 1px, transparent 1px), linear-gradient(90deg, var(--hm-grid) 1px, transparent 1px);
       background-size:${24 * K}px ${24 * K}px;background-position:${PAD - 1}px ${PAD - 1}px;
       -webkit-mask:radial-gradient(120% 95% at 50% 0%, black 35%, transparent 100%);mask:radial-gradient(120% 95% at 50% 0%, black 35%, transparent 100%)}
  .head,.zone,.foot{position:relative}
  .head{height:${HEAD_H}px;flex:none;display:flex;align-items:center;justify-content:space-between}
  .word{display:inline-flex;align-items:center;gap:${Math.round(HEAD_H * 0.36)}px;color:var(--text-primary)}
  .word b{font-size:${Math.round(HEAD_H * 0.5)}px;font-weight:700;letter-spacing:0.2em;line-height:1;white-space:nowrap}
  .seg{display:inline-flex;gap:${2 * K}px;padding:${3 * K}px;background:var(--surface-sunken);
       border:1px solid var(--border-subtle);border-radius:${T.radius.btn * K}px}
  .seg span{font-size:${TS.chip}px;font-weight:600;line-height:1;padding:${SP('sm')}px ${SP('lg')}px;border-radius:${(T.radius.btn - 3) * K}px;color:var(--text-secondary);white-space:nowrap}
  .seg span[aria-pressed="true"]{background:var(--bg-surface);box-shadow:var(--shadow-sm);color:var(--accent)}
  .zone{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;justify-content:center;padding:${SP('section')}px 0}
  .foot{height:${FOOT_H}px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:${SP('xxl')}px;
       font-size:${TS.foot}px;color:var(--text-tertiary);line-height:1.2;white-space:nowrap}
  /* Η κάρτα του πακέτου: .pk-col[data-pop] της εφαρμογής. */
  .card{background:var(--surface-hero);border:1px solid var(--border-subtle);border-radius:${R}px;
       padding:${SP('xxl') + SP('sm')}px ${SP('xxl') + SP('sm')}px ${SP('xl')}px}
  .card[data-pop]{border-color:var(--border-strong);box-shadow:var(--highlight-inset), var(--elev-2)}
  .card[data-quiet]{background:var(--bg-surface);box-shadow:none}
  .name{display:flex;align-items:center;justify-content:space-between;gap:${SP('sm')}px;min-height:${Math.ceil(TS.chip * 1.4 + 6 * K + 2)}px}
  .name h3{font-weight:700;letter-spacing:-0.02em;line-height:1.15;white-space:nowrap}
  .chip{display:inline-flex;align-items:center;font-size:${TS.chip}px;font-weight:700;letter-spacing:0.01em;line-height:1.4;
       padding:${3 * K}px ${9 * K}px;border-radius:${T.radius.pill}px;white-space:nowrap;
       background:var(--bg-elevated);border:1px solid var(--border-subtle);color:var(--text-secondary)}
  .tagline{color:var(--text-tertiary);line-height:1.45;text-wrap:balance}
  .price{display:flex;align-items:baseline;gap:${SP('md')}px;white-space:nowrap}
  .amt{font-weight:700;letter-spacing:-0.02em;line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap}
  .unit{color:var(--text-tertiary)}
  .sub{color:var(--text-tertiary);line-height:1.45;white-space:nowrap}
  /* Οι γραμμές: .pk-row, με γραμμή από πάνω, ετικέτα αριστερά, τιμή δεξιά. */
  .row{display:flex;align-items:center;justify-content:space-between;gap:${SP('md')}px;min-height:${TS.row * 2 + 4}px;
       padding:${SP('sm') + 2}px 0;border-top:1px solid var(--border-subtle);font-size:${TS.row}px;line-height:1.4}
  .row .l{color:var(--text-secondary);min-width:0}
  .row .v{color:var(--text-primary);font-weight:600;text-align:right;white-space:nowrap;display:inline-flex;align-items:center;gap:${SP('sm') + 2}px}
  .row.ck{justify-content:flex-start;gap:${SP('md')}px}
  .row.ck svg{flex:none}
  .group{font-size:${TS.foot}px;font-weight:600;color:var(--text-tertiary);padding:${SP('lg')}px 0 ${SP('xs') * 2}px;line-height:1.3;border-top:1px solid var(--border-subtle)}
  .group + .row{border-top:none}
  /* Η πυκνή κάρτα της λίστας: ως οκτώ γραμμές στα 900 του ύψους. */
  .zone.tight{padding:${SP('lg')}px 0}
  .card.dense .row{min-height:${TS.row * 2 - 8}px;padding:${SP('xs') + 4}px 0;font-size:${TS.row - 2}px}
  .card.dense .group{padding:${SP('md')}px 0 ${SP('xs')}px}
  .eyebrow{font-size:${TS.chip}px;font-weight:600;color:var(--text-secondary);line-height:1.3;padding-bottom:${SP('sm')}px;
       border-bottom:1px solid var(--border-subtle);margin-bottom:${SP('xxl')}px}
</style><body><div class="paper"></div>${body}</body>`;

/** Ο επιλογέας χρέωσης της οθόνης Πακέτα: ετήσια πρώτη, όπως στην εφαρμογή. */
const seg = (yearly: boolean) => `<div class="seg" role="group">`
  + `<span aria-pressed="${yearly}">Ετήσια</span><span aria-pressed="${!yearly}">Μηνιαία</span></div>`;

/**
 * Η μόνη πόρτα προς τον καμβά. Οποιος γράψει αύριο τέταρτη μορφή, θα πάρει
 * αναγκαστικά την ίδια κεφαλίδα και το ίδιο υποσέλιδο.
 */
const frame = (w: number, h: number, yearly: boolean, zone: string, tight = false) => shell(w, h, `
  <div class="head"><span class="word">${mark(Math.round(HEAD_H * 0.62))}<b>PROPERWISE</b></span>${seg(yearly)}</div>
  <div class="zone${tight ? ' tight' : ''}">${zone}</div>
  <div class="foot"><span>properwise.gr</span><span>${esc(PRICES_VAT)}</span></div>`);

/** Το ποσό όπως το γράφει η εφαρμογή: `fe`, με το € κολλητά («4,99€»). */
const amt = (n: number) => fe(n);
// Το κείμενο του καταστήματος (README) ακολουθεί τον κανόνα της γραφής: «4,99 €».
const price = (n: number) => fe(n).replace(/€$/, '\u00a0€');

/** Το τικ της σύγκρισης πακέτων (PlanComparison.tsx, `Mark`), στο --positive. */
const tick = (px: number) => `<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="var(--positive)" stroke-width="2.4"
  stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;
const checkRow = (t: string) => `<div class="row ck">${tick(TS.row + 2)}<span class="l">${esc(t)}</span></div>`;

type Shot = { file: string; w: number; h: number; html: string };

// ΜΟΝΟ ΟΣΑ ΠΟΥΛΙΟΥΝΤΑΙ: το «Ιδιοκτήτης με Νόα» δεν πουλιέται πια και οι εικόνες
// του Ιδιοκτήτης+ έγραφαν «Ό,τι έχει ο «Ιδιοκτήτης με Νόα»». Το προηγούμενο
// πακέτο κρίνεται μέσα στα πωλούμενα, μαζί με τον δωρεάν «Ιδιοκτήτη».
const PAID = [...SOLD_PAID_PLANS];
const prevOf = (id: PlanId) => { const i = SOLD_PLANS.indexOf(id); return i > 0 ? PLANS[SOLD_PLANS[i - 1]] : null; };
const capOf = (id: PlanId) => { const m = PLANS[id].maxProperties;
  return m === Infinity ? 'Ακίνητα χωρίς όριο' : `${m} ${m === 1 ? 'ακίνητο' : 'ακίνητα'}`; };
/**
 * ΓΡΑΜΜΗ ΠΟΥ ΞΑΝΑΛΕΕΙ ΤΟ ΟΡΙΟ ΑΚΙΝΗΤΩΝ. Το όριο μπαίνει μία φορά, από το
 * `maxProperties` (capOf). Το φίλτρο ήξερε συγκεκριμένες διατυπώσεις και ο
 * «Επαγγελματίας+» έγραφε «Χωρίς όριο ακινήτων»: η περιγραφή του έλεγε δύο
 * φορές το ίδιο. Τώρα πιάνει κάθε γραμμή που μιλά για ακίνητα ΚΑΙ για όριο,
 * σε όποια σειρά και με όποιον τόνο κι αν είναι γραμμένη.
 */
const bare = (f: string) => f.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const isCapLine = (f: string) => /ακινητ/.test(bare(f)) && /οριο|^εως \d|απεριοριστ/.test(bare(f));
/**
 * Η ΛΙΣΤΑ ΕΙΝΑΙ ΜΙΑ, ΓΙΑ ΕΙΚΟΝΑ ΚΑΙ ΠΕΡΙΓΡΑΦΗ. Ο «Ιδιοκτήτης με Νόα» χτίζει
 * πάνω στον δωρεάν «Ιδιοκτήτη», οπότε παίρνει και τις γραμμές εκείνου (εκτός
 * από τη σάρωση, που εδώ έχει μεγαλύτερο όριο). Τα ακριβότερα λένε μόνο τι προσθέτουν
 * και το «ό,τι έχει ο …» το γράφει το κείμενο δίπλα.
 */
const listFor = (id: PlanId): string[] => {
  const p = PLANS[id];
  const inherited = id === 'solo' ? PLANS.free.features.filter(f => !f.startsWith('Σάρωση')) : [];
  return [capOf(id), ...inherited, ...p.features.filter(f => !isCapLine(f))];
};
/** Το ένα σημείο που ξεχωρίζει κάθε πακέτο, για το τετράγωνο. Πρέπει να είναι γραμμή του PLANS. */
const HIGHLIGHT: Record<string, string> = {
  solo: 'Ε2 έτοιμο για τον λογιστή',
  owner: 'Σύγκριση απόδοσης ανά ακίνητο',
  agency: 'Ομάδα με ρόλους, χωρίς όριο',
  office: 'Πρώτο στη σειρά διάθεσης',
};
for (const id of SOLD_PAID_PLANS)
  if (!listFor(id).includes(HIGHLIGHT[id])) throw new Error(`Το «${HIGHLIGHT[id]}» δεν είναι γραμμή του πακέτου ${id}`);

/**
 * ΟΙ ΓΡΑΜΜΕΣ ΜΕ ΤΙΜΗ ΕΙΝΑΙ ΤΗΣ ΣΥΓΚΡΙΣΗΣ ΠΑΚΕΤΩΝ. Ακίνητα, ερωτήσεις στη Νόα και
 * σαρώσεις τον μήνα βγαίνουν από το `distinctRows` του PlanMatrix, το ίδιο που
 * γεμίζει την κάρτα της οθόνης Πακέτα. Το ημερήσιο όριο της Νόας μένει στον
 * πίνακα του /paketa, όπως και στην εφαρμογή.
 */
const VALUE_ROWS = distinctRows(COMPARED).filter(r => typeof r.values.owner === 'string');
if (VALUE_ROWS.length !== 3) throw new Error(`Περίμενα 3 γραμμές με τιμή από το PlanMatrix, βρήκα ${VALUE_ROWS.length}`);
const valueRows = (id: PlanId) => VALUE_ROWS.map(r => {
  const v = String(r.values[id as ComparedPlan]).replace(/\s*\([^)]*\)$/, '');
  const noa = /Νόα/.test(r.label);
  return `<div class="row"><span class="l">${esc(r.label)}</span><span class="v">${noa ? orb(TS.row + 6) : ''}${esc(v)}</span></div>`;
}).join('');

const shots: Shot[] = [];

/** Τα λεφτά της ετήσιας, από την ίδια πηγή με τις τιμές. */
const round2 = (n: number) => Math.round(n * 100) / 100;
// «ΛΙΓΟΤΕΡΟ», ΠΟΤΕ «ΔΩΡΕΑΝ» (ανάθεση ιδιοκτήτη 14/12/2026). Οι εικόνες έγραφαν
// «2 μήνες δωρεάν» ενώ η αρχική, το /paketa και η κάρτα πακέτου λένε «2 μήνες
// λιγότερο» (ANNUAL_PILL). Η ετήσια δεν χαρίζει μήνες· χρεώνει ANNUAL_PAID_MONTHS
// μηνιαία ποσά. Η φράση μπαίνει ΜΟΝΟ όταν είναι ακριβής στο λεπτό: ετήσια ίση
// με ANNUAL_PAID_MONTHS × μηνιαία. Αλλιώς (π.χ. «solo», 54,90 € αντί για
// 11 × 4,99 €) λέγεται μόνο το ποσό που κερδίζεις.
const yearMath = (id: PlanId) => {
  const p = PLANS[id];
  const save = round2(p.priceMonthly * 12 - p.priceAnnual);
  const exact = round2(p.priceMonthly * ANNUAL_PAID_MONTHS) === round2(p.priceAnnual);
  return {
    exact,
    freeLabel: exact ? ANNUAL_PILL(12 - ANNUAL_PAID_MONTHS) : `κερδίζεις ${price(save)}`,
    chip: exact ? ANNUAL_PILL(12 - ANNUAL_PAID_MONTHS) : `κερδίζεις ${amt(save)}`,
    perMonth: annualPerMonth(id),
    twelve: round2(p.priceMonthly * 12),
    save,
  };
};
const CYCLES = [
  { key: 'miniaio', yearly: false },
  { key: 'etisio', yearly: true },
] as const;

// ΤΙΜΗ ΑΝΑ ΑΚΙΝΗΤΟ ΜΟΝΟ ΟΤΑΝ ΧΡΕΩΝΕΤΑΙ (απόφαση ιδιοκτήτη 14/12/2026). Ιδιος
// διακόπτης και ίδια διατύπωση με την κάρτα πακέτου της εφαρμογής.
const perProperty = (id: PlanId) => PER_PROPERTY_BILLING_LIVE && PLANS[id].extraPropertyMonthly > 0
  ? `+${amt(PLANS[id].extraPropertyMonthly)} ανά επιπλέον ακίνητο` : '';

for (const id of PAID) for (const cyc of CYCLES) {
  const p = PLANS[id];
  const y = yearMath(id);
  const yearly = cyc.yearly;
  const f = (n: string) => `${id}-${cyc.key}-${n}.png`;
  const charge = yearly ? p.priceAnnual : p.priceMonthly;
  const unit = yearly ? 'τον χρόνο' : 'τον μήνα';
  // Κάτω από το ποσό, ο άλλος κύκλος: ο αγοραστής βλέπει και τα δύο νούμερα.
  const subLine = (yearly ? `${amt(y.perMonth)} τον μήνα` : `ή ${amt(p.priceAnnual)} τον χρόνο`)
    + (perProperty(id) ? ` · ${perProperty(id)}` : '');

  // ── 1. ΤΙ ΕΙΝΑΙ. Η κάρτα του πακέτου, όπως στην οθόνη Πακέτα. ─────────────
  // Ονομα, ταγκλάιν, ποσό, οι τρεις γραμμές με τιμή και η μία δυνατότητα που
  // ξεχωρίζει το πακέτο. Ιδιο πλήθος γραμμών σε κάθε πακέτο, ώστε οι
  // μικρογραφίες να έχουν το ίδιο σχήμα η μία δίπλα στην άλλη.
  shots.push({
    file: f('1-tetragono'), w: 1200, h: 1200,
    html: frame(1200, 1200, yearly, `
      <section class="card" data-pop data-k="karta">
        <div class="name" data-k="onoma"><h3 style="font-size:${TS.nameC}px">${esc(p.name)}</h3>${yearly ? `<span class="chip">${esc(y.chip)}</span>` : ''}</div>
        <div class="tagline" data-k="ypotitlos" style="font-size:${TS.sub}px;margin-top:${SP('xs')}px">${esc(p.tagline)}</div>
        <div class="price" data-k="timi" style="padding-top:${SP('xxl')}px">
          <span class="amt" style="font-size:${TS.amtC}px">${amt(charge)}</span><span class="unit" style="font-size:${TS.sub}px">${unit}</span>
        </div>
        <div class="sub" data-k="ypo" style="font-size:${TS.sub}px;margin-top:${SP('xs')}px">${esc(subLine)}</div>
        <div data-k="grammes" style="margin-top:${SP('section')}px">${valueRows(id)}${checkRow(HIGHLIGHT[id])}</div>
      </section>`),
  });

  // ── 2. ΤΙ ΠΕΡΙΛΑΜΒΑΝΕΙ. Αριστερά το πακέτο, δεξιά η κάρτα με τις γραμμές. ──
  // Η λίστα είναι η ΙΔΙΑ με της περιγραφής (listFor), χωρίς το όριο ακινήτων
  // που το λέει ήδη η γραμμή «Ακίνητα».
  const extras = listFor(id).slice(1);
  const prev = prevOf(id);
  const lead = prev ? `Ό,τι έχει ο «${prev.name}» και επιπλέον` : 'Περιλαμβάνει';
  shots.push({
    file: f('2-perilamvanei'), w: 1600, h: 900,
    html: frame(1600, 900, yearly, `
      <div style="display:grid;grid-template-columns:520px 1fr;gap:0 ${SP('section') * 2}px;align-items:center">
        <div data-k="aristera">
          <div class="eyebrow">Τι περιλαμβάνει</div>
          <div class="name"><h3 style="font-size:${TS.nameW}px">${esc(p.name)}</h3></div>
          <div class="tagline" style="font-size:${TS.sub}px;margin-top:${SP('xs')}px">${esc(p.tagline)}</div>
          <div class="price" style="padding-top:${SP('section')}px">
            <span class="amt" style="font-size:${TS.nameW}px">${amt(charge)}</span><span class="unit" style="font-size:${TS.sub}px">${unit}</span>
          </div>
          <div class="sub" style="font-size:${TS.sub - 2}px;margin-top:${SP('xs')}px">${esc(subLine)}</div>
        </div>
        <section class="card dense" data-pop data-k="karta" style="padding-top:${SP('sm') + 4}px;padding-bottom:${SP('sm') + 4}px">
          ${valueRows(id).replace('class="row"', 'class="row" style="border-top:none"')}
          <div class="group">${esc(lead)}</div>
          ${extras.map(checkRow).join('')}
        </section>
      </div>`, true),
  });

  // ── 3. ΤΙ ΚΟΣΤΙΖΕΙ. Μηνιαία και ετήσια σε δύο κάρτες, με τις ίδιες γραμμές ──
  // στο ίδιο ύψος: «Ανά μήνα» και «Σε 12 μήνες». Η σύγκριση διαβάζεται
  // οριζόντια, χωρίς λέξη «έκπτωση». Η κάρτα του προϊόντος που αγοράζεις είναι
  // η ανασηκωμένη· η άλλη μένει επίπεδη.
  const cycleCard = (isYear: boolean) => `
      <section class="card" ${isYear === yearly ? 'data-pop' : 'data-quiet'} data-k="${isYear ? 'etisia' : 'miniaia'}" style="padding-top:${SP('xl')}px">
        <div class="name"><h3 style="font-size:${TS.h3}px">${isYear ? 'Ετήσια' : 'Μηνιαία'}</h3>${isYear ? `<span class="chip">${esc(y.chip)}</span>` : ''}</div>
        <div class="price" style="padding-top:${SP('lg')}px">
          <span class="amt" style="font-size:${TS.amtCard}px">${amt(isYear ? p.priceAnnual : p.priceMonthly)}</span><span class="unit" style="font-size:${TS.sub}px">${isYear ? 'τον χρόνο' : 'τον μήνα'}</span>
        </div>
        <div style="margin-top:${SP('lg')}px">
          <div class="row"><span class="l">Ανά μήνα</span><span class="v">${amt(isYear ? y.perMonth : p.priceMonthly)}</span></div>
          <div class="row"><span class="l">Σε 12 μήνες</span><span class="v">${amt(isYear ? p.priceAnnual : y.twelve)}</span></div>
        </div>
      </section>`;
  shots.push({
    file: f('3-timi'), w: 1600, h: 900,
    html: frame(1600, 900, yearly, `
      <div data-k="titlos" style="display:flex;align-items:baseline;justify-content:space-between;gap:${SP('xxl')}px;margin-bottom:${SP('section')}px">
        <div class="name"><h3 style="font-size:${TS.nameW}px">${esc(p.name)}</h3></div>
        <div class="tagline" style="font-size:${TS.sub}px;white-space:nowrap">${esc(CANCEL_ANYTIME)}</div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:${SP('xxl')}px">
        ${cycleCard(false)}${cycleCard(true)}
      </div>`, true),
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΙ ΤΑ ΛΕΚΤΙΚΑ, ΑΠΟ ΤΗΝ ΙΔΙΑ ΠΗΓΗ
// ─────────────────────────────────────────────────────────────────────────
// Η περιγραφή του καταστήματος λέει τιμή, όριο ακινήτων και τι περιλαμβάνεται.
// Γραμμένη με το χέρι, θα έλεγε την παλιά τιμή την επομένη μιας αλλαγής. Εδώ
// η πρόταση είναι σταθερή και τα νούμερα μπαίνουν από τα PLANS.
//
// ΤΙ ΔΕΝ ΓΡΑΦΕΤΑΙ ΠΟΥΘΕΝΑ: «δωρεάν για πάντα», «απεριόριστο» εκεί που υπάρχει
// όριο, ούτε δυνατότητα που δεν έχει κυκλοφορήσει. Το κατάστημα είναι το
// σημείο όπου ο επισκέπτης βγάζει κάρτα: ό,τι υπόσχεται πρέπει να το βρει.
// ═══════════════════════════════════════════════════════════════════════════
const PITCH: Record<string, string> = {
  solo: 'Ένα ακίνητο με τα φορολογικά του σε τάξη και έναν βοηθό να ρωτάς. Το Ε2 βγαίνει έτοιμο για τον λογιστή, η δήλωση μίσθωσης ελέγχεται πριν τη στείλεις και βλέπεις τον ΕΝΦΙΑ μαζί με τις εκπτώσεις που δικαιούσαι. Ρωτάς τη Νόα με απλά λόγια και η απάντηση βγαίνει από τα δικά σου στοιχεία, όχι από γενικές συμβουλές.',
  owner: 'Από το δεύτερο ακίνητο η ερώτηση αλλάζει: ποιο σου αποδίδει και ποιο σου κοστίζει. Εδώ όλα τα ακίνητά σου μπαίνουν στην ίδια εικόνα και συγκρίνονται με νούμερα, ένα προς ένα. Οι νέες δυνατότητες ανοίγουν σε σένα πριν από τους υπόλοιπους.',
  agency: 'Για όσους διαχειρίζονται ακίνητα άλλων. Πελατολόγιο και χαρτοφυλάκιο σε ένα σημείο, ομάδα με ρόλους ώστε ο καθένας να βλέπει ό,τι του αναλογεί και αναφορές προς τους πελάτες σου με τη δική σου επωνυμία. Για κάθε επένδυση υπολογίζονται IRR, NPV και DSCR.',
  office: 'Για το γραφείο που μεγαλώνει και δεν θέλει να μετρά ακίνητα. Βάζεις όσα διαχειρίζεσαι, χωρίς όριο. Οι νέες δυνατότητες φτάνουν πρώτα σε σένα και τα email σου στην υποστήριξη έχουν προτεραιότητα.',
};

/** Το σημείωμα παράδοσης, ίδιο σε κάθε προϊόν: η πρόσβαση ανοίγει στον λογαριασμό. */
const NOTE_TITLE = 'Πρόσβαση στο PROPERWISE';
const NOTE_BODY = [
  'Η συνδρομή σου είναι ενεργή. Συνδέσου στο https://properwise.gr/login με το email που χρησιμοποίησες στην αγορά και το πακέτο σου θα είναι ήδη ανοιχτό.',
  '',
  'Για απορίες, αλλαγή πακέτου ή ακύρωση γράψε μας στο support@properwise.gr.',
].join('\n');

/**
 * Η ΛΙΣΤΑ ΤΟΥ ΚΑΤΑΣΤΗΜΑΤΟΣ ΔΙΑΒΑΖΕΤΑΙ ΧΩΡΙΣ ΤΗΝ ΕΙΚΟΝΑ ΔΙΠΛΑ. Οι γραμμές των
 * πακέτων είναι γραμμένες για κάρτα με τικ· εδώ στέκουν μόνες τους. Το «3
 * ακίνητα» διαβάζεται ως «περιλαμβάνει τρία», ενώ είναι ταβάνι. Ο βοηθός και
 * το πακέτο ερωτήσεών του λέγονται σε μία γραμμή αντί για δύο.
 */
const STORE_WORDS: Record<string, string> = {
  'Σάρωση χωρίς όριο': 'Σάρωση εγγράφων χωρίς όριο',
  'Λογιστικό ημερολόγιο, τράπεζα': 'Λογιστικό ημερολόγιο και κινήσεις τράπεζας',
  'Πρώτο στη σειρά διάθεσης': 'Πρώτος στη σειρά για κάθε νέα δυνατότητα',
};
function storeList(id: PlanId, ai: number): string[] {
  const m = PLANS[id].maxProperties;
  const cap = m === Infinity ? 'Ακίνητα χωρίς όριο' : m === 1 ? '1 ακίνητο' : `Έως ${m} ακίνητα`;
  const noa = `Νόα στα ελληνικά: ${ai} ερωτήσεις τον μήνα`;
  const rest = listFor(id).slice(1).filter(f => f !== 'Νόα στα ελληνικά').map(f => STORE_WORDS[f] ?? f);
  return [cap, ...rest, noa];
}

function descriptionFor(id: PlanId, yearly: boolean): string {
  const p = PLANS[id];
  const prev = prevOf(id);
  const ai = aiLimitsFor(id).perMonth;
  const y = yearMath(id);
  // ΤΟ ΟΡΙΟ ΑΚΙΝΗΤΩΝ ΛΕΓΕΤΑΙ ΜΙΑ ΦΟΡΑ, ΩΣ ΚΟΥΚΚΙΔΑ. Και η κλίμακα λέγεται: στο
  // κατάστημα κάθε προϊόν στέκει ΜΟΝΟ του, οπότε χωρίς το «ό,τι έχει το …» ο
  // αγοραστής του «Ιδιοκτήτης+» θα διάβαζε λιγότερα από του φθηνότερου.
  const intro = prev ? `Όλα όσα έχει το πακέτο «${prev.name}». Επιπλέον:` : 'Περιλαμβάνει:';
  const money = yearly
    ? [
        `Ετήσια συνδρομή: ${price(p.priceAnnual)} τον χρόνο, με ΦΠΑ. Βγαίνει ${price(y.perMonth)} τον μήνα αντί για ${price(p.priceMonthly)}: κερδίζεις ${price(y.save)} τον χρόνο${y.exact ? ` (${y.freeLabel})` : ''}.`,
        'Μία χρέωση τον χρόνο. Ακυρώνεις όποτε θέλεις και η πρόσβαση μένει ως το τέλος της χρονιάς που πλήρωσες.',
      ]
    : [
        `Μηνιαία συνδρομή: ${price(p.priceMonthly)} τον μήνα, με ΦΠΑ. Χωρίς δέσμευση: ακυρώνεις όποτε θέλεις και η πρόσβαση μένει ως το τέλος του μήνα που πλήρωσες.`,
        `Αν προτιμάς ετήσια: ${price(p.priceAnnual)} τον χρόνο (${y.freeLabel}).`,
      ];
  return [
    PITCH[id], '',
    intro,
    ...storeList(id, ai).map(f => `- ${f}`), '',
    ...money, '',
    'Οι τιμές αφορούν καταναλωτές στην Ελλάδα.',
  ].join('\n');
}

function copyMarkdown(): string {
  const out: string[] = [
    `# Τα ${PAID.length * CYCLES.length} προϊόντα στο κατάστημα`,
    '',
    'Παράγεται από το `scripts/brand/store.ts`. Μην το γράψεις με το χέρι: τα',
    'νούμερα βγαίνουν από το `lib/billing/plans.ts` και το `aiLimits.ts`, οπότε',
    'μια αλλαγή τιμής ενημερώνει και το κείμενο και τις εικόνες. Ξανατρέξε το',
    'βήμα και αντίγραψε από εδώ.',
    '',
    '## Ίδια σε όλα τα προϊόντα',
    '',
    '- **Delivery:** μόνο **Private note** (σβήνεις License key και File download).',
    `  - Description: \`${NOTE_TITLE}\``,
    '  - Note:',
    '',
    '```',
    NOTE_BODY,
    '```',
    '',
    '- **Pricing:** Subscription · Currency **EUR** · Usage-based charges: τίποτα · Trial period: **κλειστό** · Tax included in price: **ανοιχτό** · Tax category: **SaaS**',
    '- **Checkout:** Custom fields: κανένα · Return URL: `https://properwise.gr/dashboard` · Abandoned cart recovery: κλειστό · Automatic affiliate enrollment: κλειστό',
    '',
  ];
  let n = 0;
  for (const id of PAID) for (const cyc of CYCLES) {
    n++;
    const p = PLANS[id];
    const yearly = cyc.yearly;
    const label = yearly ? 'Ετήσιο' : 'Μηνιαίο';
    const amount = (yearly ? p.priceAnnual : p.priceMonthly).toFixed(2);
    out.push(
      `## ${n} · PROPERWISE ${p.name} · ${label}`, '',
      `- **Images** (με αυτή τη σειρά): \`${id}-${cyc.key}-1-tetragono.png\`, \`${id}-${cyc.key}-2-perilamvanei.png\`, \`${id}-${cyc.key}-3-timi.png\``,
      `- **Name:** \`PROPERWISE ${p.name} · ${label}\``,
      `- **Price:** \`${amount}\` · **Billing period:** ${yearly ? 'Yearly' : 'Monthly'}`,
      `- **CREEM_PRODUCTS:** \`prod_…:${id}:${yearly ? 'annual' : 'monthly'}${id === 'owner' ? `:${yearly ? PLANS[id].priceAnnual : PLANS[id].priceMonthly}` : ''}\``,
      '- **Description:**', '',
      '```', descriptionFor(id, yearly), '```', '',
    );
  }
  return out.join('\n');
}

// Το tsx μεταγλωττίζει σε cjs, όπου το await στο ανώτατο επίπεδο δεν υπάρχει.
// ═══════════════════════════════════════════════════════════════════════════
// Η ΟΜΟΙΟΜΟΡΦΙΑ ΜΕΤΡΙΕΤΑΙ, ΔΕΝ ΔΗΛΩΝΕΤΑΙ
// ─────────────────────────────────────────────────────────────────────────
// «Ιδιο πλαίσιο παντού» είναι ισχυρισμός. Ενα μονό `margin` σε μια μορφή αρκεί
// για να τον ακυρώσει και κανείς δεν θα το δει στη μεμονωμένη εικόνα: φαίνεται
// μόνο όταν οι δώδεκα μπουν δίπλα δίπλα στο κατάστημα, δηλαδή μπροστά στον
// πελάτη. Εδώ οι θέσεις των τεσσάρων ζωνών διαβάζονται από τον περιηγητή, ανά
// μέγεθος καμβά και πρέπει να ταυτίζονται στο εικονοστοιχείο.
// ═══════════════════════════════════════════════════════════════════════════
type Frame = { head: number; foot: number; left: number } & Record<string, number>;
const frames = new Map<string, { file: string; f: Frame }[]>();

// ΤΙ ΣΥΓΚΡΙΝΕΤΑΙ ΜΕ ΤΙ ΚΑΙ ΓΙΑΤΙ ΟΧΙ ΤΑ ΠΑΝΤΑ ΜΕ ΟΛΑ.
// Οι τρεις μορφές έχουν διαφορετική σύνθεση: το τετράγωνο δεν οφείλει να
// στοιχίζεται με την πλατιά. Η σύγκριση γίνεται ΑΝΑ ΜΟΡΦΗ, ανάμεσα στα
// τέσσερα πακέτα: εκεί το περιεχόμενο είναι ίδιου είδους και κάθε απόκλιση
// είναι σφάλμα.
//
// ΚΑΙ ΔΕΝ ΑΡΚΕΙ ΤΟ ΠΛΑΙΣΙΟ. Πρώτη εκδοχή μετρούσε μόνο κεφαλίδα, γραμμή,
// υπογραφή και τα όρια της ζώνης. Δοκιμάστηκε με ένα μονό περιθώριο 62 αντί
// για 40 σε ΕΝΑ πακέτο και πέρασε πράσινη: η ζώνη έχει σταθερό ύψος, οπότε τα
// όριά της δεν κουνιούνται όταν μετακινηθεί κάτι ΜΕΣΑ της. Ελεγχος που δεν
// κοκκινίζει με το σφάλμα μπροστά του δεν είναι έλεγχος.
//
// Τώρα κάθε στοιχείο που οφείλει να πέφτει στο ίδιο ύψος φέρει «data-k» και
// μετριέται ονομαστικά.
//
// ΜΙΑ ΕΞΑΙΡΕΣΗ ΚΑΙ ΕΙΝΑΙ ΣΩΣΤΗ. Η λίστα έχει άλλο πλήθος γραμμών ανά πακέτο
// (τρεις στον Ιδιοκτήτη+, πέντε στον Επαγγελματία) και κεντράρεται, οπότε το
// ύψος εκκίνησής της ΟΦΕΙΛΕΙ να διαφέρει. Εκεί συγκρίνεται μόνο το πλαίσιο.
//
// ΚΑΙ ΤΙΠΟΤΑ ΔΕΝ ΒΓΑΙΝΕΙ ΕΞΩ. Μέσα σε κάθε εικόνα μετριέται ότι κανένα στοιχείο
// του περιεχομένου δεν περνά το δεξί περιθώριο ή το υποσέλιδο και ότι κανένα
// ποσό δεν σπάει σε δύο γραμμές.
const FRAME_ONLY = /2-perilamvanei\.png$/;

async function main(): Promise<void> {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  for (const s of shots) {
    const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    await pg.setContent(s.html, { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    // ΧΩΡΙΣ ΕΣΩΤΕΡΙΚΗ ΣΥΝΑΡΤΗΣΗ ΜΕΣΑ ΣΤΟ evaluate. Το esbuild κρατά τα ονόματα
    // με μια βοηθητική «__name», που δεν υπάρχει στον περιηγητή: το αποτέλεσμα
    // είναι «ReferenceError: __name is not defined» τη στιγμή της μέτρησης.
    const f: Frame = await pg.evaluate(`(function () {
      var q = document.querySelector.bind(document);
      var out = {
        head: Math.round(q('.head').getBoundingClientRect().top),
        foot: Math.round(q('.foot').getBoundingClientRect().top),
        left: Math.round(q('.word').getBoundingClientRect().left)
      };
      var right = window.innerWidth - ${PAD} + 1, floor = q('.foot').getBoundingClientRect().top + 1, bad = 0;
      var all = document.querySelectorAll('.zone *');
      for (var k = 0; k < all.length; k++) {
        var r = all[k].getBoundingClientRect();
        if (r.width && (r.right > right || r.bottom > floor)) { bad++; out['έξω:' + all[k].className + ':' + (all[k].textContent || '').trim().slice(0, 30)] = 1; }
      }
      var amts = document.querySelectorAll('.amt, .v, .sub, .unit, .chip, .name h3, .row .l, .tagline');
      for (var m = 0; m < amts.length; m++) {
        var tops = {}, tw = document.createTreeWalker(amts[m], NodeFilter.SHOW_TEXT), tn;
        while ((tn = tw.nextNode())) {
          var rg = document.createRange(); rg.selectNodeContents(tn);
          var rs = rg.getClientRects();
          for (var n = 0; n < rs.length; n++) if (rs[n].width > 1) tops[Math.round(rs[n].bottom / 8)] = 1;
        }
        if (Object.keys(tops).length > 1) { bad++; out['σπάει:' + amts[m].textContent.trim().slice(0, 40)] = 1; }
      }
      // Οι γραμμές των δύο καρτών της τιμής πέφτουν στο ίδιο ύψος.
      var mo = document.querySelectorAll('[data-k="miniaia"] .row'), ye = document.querySelectorAll('[data-k="etisia"] .row');
      for (var z = 0; z < Math.min(mo.length, ye.length); z++)
        if (Math.round(mo[z].getBoundingClientRect().top) !== Math.round(ye[z].getBoundingClientRect().top)) { bad++; out['έξω:γραμμή τιμής ' + z] = 1; }
      out.exo = bad;
      var marked = document.querySelectorAll('[data-k]');
      for (var i = 0; i < marked.length; i++) {
        var b = marked[i].getBoundingClientRect();
        out['πάνω:' + marked[i].getAttribute('data-k')] = Math.round(b.top);
        out['αριστερά:' + marked[i].getAttribute('data-k')] = Math.round(b.left);
      }
      return out;
    })()`);
    const key = s.file.replace(/^[a-z]+-/, ''); // «miniaio-1-tetragono.png»: ανά χρέωση και μορφή
    if (!frames.has(key)) frames.set(key, []);
    frames.get(key)!.push({ file: s.file, f });
    await pg.screenshot({ path: join(OUT, s.file) });
    await ctx.close();
    console.log(`  ✓ ${s.file}  ${key}`);
  }
  await browser.close();
  writeFileSync(join(OUT, 'README.md'), copyMarkdown());

  let drift = 0;
  for (const [key, rows] of frames) {
    const base = rows[0];
    const keys = FRAME_ONLY.test(key)
      ? ['head', 'foot', 'left']
      : Object.keys(base.f).filter(k => !/^(σπάει|έξω):/.test(k));
    for (const row of rows.slice(1)) {
      for (const k of keys) {
        if (row.f[k] !== base.f[k]) {
          console.error(`✗ ${row.file}: ${k} στο ${row.f[k]} ενώ το ${base.file} στο ${base.f[k]}`);
          drift++;
        }
      }
    }
    console.log(`  ${key}: ${keys.length} θέσεις ίδιες σε ${rows.length} πακέτα `
      + `(κεφαλίδα ${base.f.head}, υποσέλιδο ${base.f.foot})`);
  }
  // Τίποτα έξω από το πλαίσιο, κανένα ποσό σε δύο γραμμές, μέσα στην ίδια εικόνα.
  for (const rows of frames.values())
    for (const row of rows)
      if (row.f.exo) { console.error(`✗ ${row.file}: ${row.f.exo} στοιχεία βγαίνουν έξω ή σπάνε: ${Object.keys(row.f).filter(k => /^(σπάει|έξω):/.test(k)).join(' | ')}`); drift++; }
  if (drift) { console.error(`\n✗ ${drift} αποκλίσεις πλαισίου.`); process.exit(1); }
  console.log(`✓ ${shots.length} εικόνες και τα λεκτικά στο docs/marketing/store/`);
}

void main();

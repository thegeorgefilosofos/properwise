// npx tsx lib/mydata/guide.test.ts
//
// Ο ΟΔΗΓΟΣ «ΠΩΣ ΒΡΙΣΚΩ ΤΟ ΚΛΕΙΔΙ» (ιδιοκτήτης 11/12/2026, 14/12/2026): τα ονόματα
// της ΑΑΔΕ από ΜΙΑ σταθερά, κοινή με την οθόνη σύνδεσης και ίδια με το
// docs/product/mydata.md. Τέσσερα βήματα, λίγα λόγια, ουδέτερη φωνή, πραγματικές
// εικόνες που υπάρχουν, μικρές, με τις διαστάσεις του αρχείου.
import { readFileSync, existsSync, statSync } from 'node:fs';
import { GUIDE_STEPS, GUIDE_TITLE, GUIDE_NO_BUSINESS, FIELD_KEY, FIELD_USER } from './guide';
import { AADE_MENU } from './selfText';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

const menu = Object.values(AADE_MENU) as string[];
const connect = readFileSync('app/dashboard/components/MydataConnect.tsx', 'utf8');

// ΜΙΑ ΣΤΑΘΕΡΑ. Κάθε όνομα της ΑΑΔΕ στον οδηγό είναι τιμή του AADE_MENU και
// κάθε τιμή του AADE_MENU φαίνεται στον οδηγό.
ok('κάθε όνομα ΑΑΔΕ του οδηγού έρχεται από το AADE_MENU', GUIDE_STEPS.every(s => s.path.every(p => menu.includes(p))));
ok('ο οδηγός δείχνει όλα τα ονόματα της σταθεράς', menu.every(n => GUIDE_STEPS.some(s => s.path.includes(n))));
ok('η σειρά: myDATA, εγγραφή, νέα εγγραφή χρήστη, χρήστες και κλειδί',
  GUIDE_STEPS.flatMap(s => s.path).join('|') === [AADE_MENU.business, AADE_MENU.mydata, AADE_MENU.register, AADE_MENU.newUser, AADE_MENU.addUser, AADE_MENU.users, AADE_MENU.key].join('|'));
const doc = readFileSync('docs/product/mydata.md', 'utf8');
for (const n of menu) ok(`το «${n}» γράφεται έτσι στο docs/product/mydata.md`, doc.includes(`«${n}»`));
ok('η οθόνη σύνδεσης δείχνει τον ίδιο οδηγό', connect.includes('<MydataGuide'));
// Το τελευταίο βήμα λέει σε ποιο πεδίο μπαίνει το κλειδί, με το όνομα που έχει το πεδίο.
ok('το τελευταίο βήμα δείχνει το πεδίο «Κλειδί ΑΑΔΕ»', GUIDE_STEPS[GUIDE_STEPS.length - 1].text.includes(`«${FIELD_KEY}»`));
ok('το «Κλειδί ΑΑΔΕ» είναι η ετικέτα του πεδίου', connect.includes(`label="${FIELD_KEY}"`));
ok('το «Όνομα χρήστη ΑΑΔΕ» είναι η ετικέτα του πεδίου', connect.includes(`label="${FIELD_USER}"`));

// ΛΙΓΑ ΛΟΓΙΑ, ΟΥΔΕΤΕΡΗ ΦΩΝΗ.
const words = (t: string) => t.replace(/«[^»]*»/g, 'Χ').split(/\s+/).filter(Boolean).length;
ok('τρία ή τέσσερα βήματα', GUIDE_STEPS.length >= 3 && GUIDE_STEPS.length <= 4);
for (const s of GUIDE_STEPS) {
  ok(`βήμα «${s.id}»: το πολύ 8 λέξεις`, words(s.text) <= 8);
  ok(`βήμα «${s.id}»: ουδέτερη φωνή`, !/(^|[^\p{L}])(σου|μου|σας|εσύ)(?=$|[^\p{L}])/u.test(s.text));
  ok(`βήμα «${s.id}»: χωρίς θαυμαστικό`, !s.text.includes('!'));
  ok(`βήμα «${s.id}»: χωρίς κόμμα πριν από το «και»`, !/,\s*και(?![\p{L}\p{N}])/u.test(s.text));
  ok(`βήμα «${s.id}»: δεν ζητά κωδικούς TAXISnet εδώ`, !/κωδικ/i.test(s.text));
}
ok('ο τίτλος λέει τον χρόνο', /1 λεπτό/.test(GUIDE_TITLE));

// ΤΙΜΙΑ ΣΗΜΕΙΩΣΗ ΓΙΑ ΑΦΜ ΧΩΡΙΣ ΕΠΙΧΕΙΡΗΣΗ.
ok('η σημείωση δείχνει τον δρόμο «Μέσω του λογιστή μου»', GUIDE_NO_BUSINESS.includes('«Μέσω του λογιστή μου»'));
ok('η σημείωση δεν υπόσχεται ότι η ΑΑΔΕ δέχεται ΑΦΜ ιδιώτη', !/(δέχεται|δίνει) (πάντα|σίγουρα)|εγγυ/i.test(GUIDE_NO_BUSINESS));

// ΠΕΡΙΓΡΑΦΕΣ ΕΙΚΟΝΩΝ: ελληνικές, χτισμένες από το AADE_MENU, καμία γραμμένη με το χέρι.
for (const s of GUIDE_STEPS) {
  ok(`βήμα «${s.id}»: η περιγραφή αρχίζει «ΑΑΔΕ: » και λέει όνομα της διαδρομής`, s.alt.startsWith('ΑΑΔΕ: ') && s.path.some(p => s.alt.includes(p)));
  ok(`βήμα «${s.id}»: η περιγραφή είναι ελληνική`, /\p{Script=Greek}{4,}/u.test(s.alt.slice(6)));
}
{
  const src = readFileSync('lib/mydata/guide.ts', 'utf8');
  ok('καμία περιγραφή γραμμένη με το χέρι στο guide.ts', [...src.matchAll(/alt:\s*'([^']*)'/g)].length === 0);
}

// ΕΙΚΟΝΕΣ: AVIF και WebP, μικρές, με τις διαστάσεις που δηλώνονται.
const webpSize = (f: string) => {
  const b = readFileSync(f);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return { w: 1 + (v & 0x3fff), h: 1 + ((v >> 14) & 0x3fff) }; }
  return { w: 0, h: 0 };
};
for (const s of GUIDE_STEPS) {
  for (const ext of ['avif', 'webp']) {
    const disk = `public${s.shot.src}.${ext}`;
    ok(`υπάρχει το ${disk}`, existsSync(disk));
    ok(`το ${disk} είναι κάτω από 60 KB`, existsSync(disk) && statSync(disk).size < 60_000);
  }
  const webp = `public${s.shot.src}.webp`;
  if (existsSync(webp)) {
    const d = webpSize(webp);
    ok(`${webp}: ${s.shot.w}×${s.shot.h} όπως το αρχείο (${d.w}×${d.h})`, d.w === s.shot.w && d.h === s.shot.h);
  }
  const r = s.shot.ring;
  if (r) ok(`βήμα «${s.id}»: το δαχτυλίδι μένει μέσα στην εικόνα`, r.x >= 0 && r.y >= 0 && r.x + r.w <= 100 && r.y + r.h <= 100);
}
ok('κάθε βήμα τονίζει το σημείο που πατιέται', GUIDE_STEPS.every(s => s.shot.ring !== null));
// ΕΥΚΡΙΝΕΙΑ (αξιολόγηση 14/12/2026): στο μέγιστο πλάτος το αρχείο έχει από 1,3
// ως 2 εικονοστοιχεία ανά CSS px, ούτε θολό ούτε σμικρυμένο.
for (const s of GUIDE_STEPS) {
  ok(`βήμα «${s.id}»: πυκνότητα αρχείου ≤ 2 στο μέγιστο πλάτος`, s.shot.w / s.shot.max <= 2);
  ok(`βήμα «${s.id}»: πυκνότητα αρχείου ≥ 1,3 στο μέγιστο πλάτος`, s.shot.w / s.shot.max >= 1.3);
}

console.log(`guide: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);

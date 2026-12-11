// npx tsx lib/mydata/guide.test.ts
//
// Ο ΟΔΗΓΟΣ «ΠΩΣ ΒΓΑΙΝΕΙ ΤΟ ΚΛΕΙΔΙ» (ιδιοκτήτης 11/12/2026): τα ονόματα των μενού
// της ΑΑΔΕ από ΜΙΑ σταθερά, κοινή με την οθόνη σύνδεσης και ίδια με το
// docs/product/mydata.md [2]. Λίγα λόγια, ουδέτερη φωνή, εικόνες που υπάρχουν.
import { readFileSync, existsSync, statSync } from 'node:fs';
import { GUIDE_STEPS, GUIDE_TITLE, GUIDE_NO_BUSINESS, AADE_SHOTS } from './guide';
import { AADE_MENU } from './selfText';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

const menu = Object.values(AADE_MENU) as string[];
const aade = GUIDE_STEPS.filter(s => s.where === 'aade');
const app = GUIDE_STEPS.filter(s => s.where === 'app');

// ΜΙΑ ΣΤΑΘΕΡΑ. Κάθε όνομα της ΑΑΔΕ στον οδηγό είναι τιμή του AADE_MENU και
// κάθε τιμή του AADE_MENU φαίνεται και στον οδηγό και στην οθόνη σύνδεσης.
ok('κάθε όνομα ΑΑΔΕ του οδηγού έρχεται από το AADE_MENU', aade.every(s => s.path.every(p => menu.includes(p))));
ok('ο οδηγός δείχνει όλα τα ονόματα της σταθεράς', menu.every(n => aade.some(s => s.path.includes(n))));
ok('η σειρά στην ΑΑΔΕ: επιχειρήσεις, myDATA, εγγραφή, νέα εγγραφή, χρήστες',
  aade.flatMap(s => s.path).join('|') === [AADE_MENU.business, AADE_MENU.mydata, AADE_MENU.register, AADE_MENU.newUser, AADE_MENU.users].join('|'));
// Ιδια με την τεκμηρίωση (ΑΑΔΕ, Συχνές Ερωτήσεις, ερ. 3 και 6, docs/product/mydata.md [2]).
const doc = readFileSync('docs/product/mydata.md', 'utf8');
for (const n of menu) ok(`το «${n}» γράφεται έτσι στο docs/product/mydata.md`, doc.includes(`«${n}»`));
ok('η οθόνη σύνδεσης δείχνει τον ίδιο οδηγό (μία πηγή ονομάτων)', readFileSync('app/dashboard/components/MydataConnect.tsx', 'utf8').includes('<MydataGuide'));

// ΛΙΓΑ ΛΟΓΙΑ, ΟΥΔΕΤΕΡΗ ΦΩΝΗ.
const words = (t: string) => t.replace(/«[^»]*»/g, 'Χ').split(/\s+/).filter(Boolean).length;
for (const s of GUIDE_STEPS) {
  ok(`βήμα «${s.id}»: το πολύ 8 λέξεις`, words(s.text) <= 8);
  ok(`βήμα «${s.id}»: ουδέτερη φωνή`, !/(^|[^\p{L}])(σου|μου|σας|εσύ)(?=$|[^\p{L}])/u.test(s.text));
  ok(`βήμα «${s.id}»: χωρίς θαυμαστικό`, !s.text.includes('!'));
}
ok('ο τίτλος λέει τον χρόνο', /1 λεπτό/.test(GUIDE_TITLE));
ok('οκτώ βήματα: τέσσερα στην ΑΑΔΕ, τέσσερα στο PROPERWISE', aade.length === 4 && app.length === 4);

// ΤΙΜΙΑ ΣΗΜΕΙΩΣΗ ΓΙΑ ΑΦΜ ΧΩΡΙΣ ΕΠΙΧΕΙΡΗΣΗ: ο δρόμος του λογιστή, χωρίς υπόσχεση για την ΑΑΔΕ.
ok('η σημείωση δείχνει τον δρόμο «Μέσω του λογιστή μου»', GUIDE_NO_BUSINESS.includes('«Μέσω του λογιστή μου»'));
ok('η σημείωση δεν υπόσχεται ότι η ΑΑΔΕ δέχεται ΑΦΜ ιδιώτη', !/(δέχεται|δίνει) (πάντα|σίγουρα)|εγγυ/i.test(GUIDE_NO_BUSINESS));

// ΕΙΚΟΝΕΣ: του PROPERWISE υπάρχουν σε δύο θέματα, μικρές· της ΑΑΔΕ είναι μία γραμμή στο AADE_SHOTS.
for (const s of app) {
  const shot = s.shot as { light: string; dark: string } | null;
  ok(`βήμα «${s.id}»: στιγμιότυπο σε φωτεινό και σκοτεινό`, !!shot && typeof shot === 'object');
  for (const f of shot ? [shot.light, shot.dark] : []) {
    const disk = `public${f}`;
    ok(`υπάρχει το ${disk}`, existsSync(disk));
    ok(`το ${disk} είναι κάτω από 60 KB`, existsSync(disk) && statSync(disk).size < 60_000);
  }
  ok(`βήμα «${s.id}»: περιγραφή εικόνας`, s.alt.length > 10);
}
// Οι περιγραφές των εικόνων της ΑΑΔΕ χτίζονται από το AADE_MENU: αν η ΑΑΔΕ μετονομάσει
// ένα μενού, αλλάζει μία σταθερά και ακολουθούν και οι περιγραφές.
for (const s of aade) {
  const last = s.path[s.path.length - 1];
  ok(`ΑΑΔΕ «${s.id}»: η περιγραφή λέει το όνομα από το AADE_MENU`, s.alt.startsWith('ΑΑΔΕ: ') && s.alt.includes(s.id === 'business' ? AADE_MENU.business : last));
}
{
  const src = readFileSync('lib/mydata/guide.ts', 'utf8');
  const lit = [...src.matchAll(/alt:\s*'([^']*)'/g)].map(m => m[1]).filter(a => a.startsWith('ΑΑΔΕ'));
  ok('καμία περιγραφή ΑΑΔΕ γραμμένη με το χέρι στο guide.ts', lit.length === 0);
}
// Οι δηλωμένες διαστάσεις είναι οι πραγματικές του αρχείου (καμία μετακίνηση στο
// φόρτωμα) και η εικόνα είναι περιοχή σε πλάτος τηλεφώνου, όχι σμικρυμένη οθόνη.
const webpSize = (f: string) => {
  const b = readFileSync(f);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return { w: 1 + (v & 0x3fff), h: 1 + ((v >> 14) & 0x3fff) }; }
  return { w: 0, h: 0 };
};
for (const s of app) {
  const shot = s.shot as { light: string; dark: string; w: number; h: number };
  for (const f of [shot.light, shot.dark]) {
    const d = webpSize(`public${f}`);
    ok(`${f}: διαστάσεις ${shot.w}×${shot.h} όπως το αρχείο (${d.w}×${d.h})`, d.w === shot.w && d.h === shot.h);
  }
  ok(`βήμα «${s.id}»: περιοχή σε πλάτος τηλεφώνου (≤ 720 px με πυκνότητα 2)`, shot.w <= 720);
  ok(`βήμα «${s.id}»: όχι πολύ ψηλή για κάρτα (ύψος ≤ 1,1 × πλάτος)`, shot.h <= shot.w * 1.1);
}
for (const s of aade) ok(`ΑΑΔΕ «${s.id}»: το στιγμιότυπο έρχεται από το AADE_SHOTS`, s.shot === AADE_SHOTS[s.id as keyof typeof AADE_SHOTS]);
for (const v of Object.values(AADE_SHOTS)) ok('στιγμιότυπο ΑΑΔΕ: κενό ή αρχείο του public', v === null || (v.startsWith('/') && existsSync(`public${v}`)));

console.log(`guide: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);

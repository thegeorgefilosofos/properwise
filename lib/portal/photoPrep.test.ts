// npx tsx lib/portal/photoPrep.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Η ΦΩΤΟΓΡΑΦΙΑ ΤΗΣ ΒΛΑΒΗΣ ΦΕΥΓΕΙ ΧΩΡΙΣ ΤΗ ΘΕΣΗ ΤΟΥ ΣΠΙΤΙΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Η φωτογραφία από το κινητό κουβαλά EXIF: συντεταγμένες GPS, μοντέλο
// συσκευής, ώρα. Ανέβαινε όπως ήταν. Και ο έλεγχος τύπου κοίταζε μόνο το
// `type` που δηλώνει ο περιηγητής, δηλαδή την κατάληξη του ονόματος: ένα
// αρχείο PDF μετονομασμένο σε .jpg περνούσε. Εδώ φυλάγονται τα καθαρά μέρη:
// ποια αρχεία είναι εικόνες από τα πρώτα τους bytes, πόσο μικραίνουν, πώς
// λέγονται μετά. Η επανακωδικοποίηση (canvas) σβήνει όλα τα μεταδεδομένα.
// ═══════════════════════════════════════════════════════════════════════════
import { sniffImage, fitWithin, jpegName, SNIFF_BYTES, PHOTO_MAX_EDGE, PHOTO_SAY } from './photoPrep';

let pass = 0, fail = 0;
const fails: string[] = [];
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; fails.push(n); } };

const bytes = (...xs: (number | string)[]) => {
  const out: number[] = [];
  for (const x of xs) {
    if (typeof x === 'number') out.push(x);
    else for (const ch of x) out.push(ch.charCodeAt(0));
  }
  while (out.length < SNIFF_BYTES) out.push(0);
  return new Uint8Array(out);
};

// ── ΠΡΩΤΑ BYTES ───────────────────────────────────────────────────────────
ok('JPEG', sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0)) === 'jpeg');
ok('PNG', sniffImage(bytes(0x89, 'PNG', 0x0d, 0x0a, 0x1a, 0x0a)) === 'png');
ok('WebP', sniffImage(bytes('RIFF', 0, 0, 0, 0, 'WEBP')) === 'webp');
ok('RIFF που δεν είναι WebP (WAV): έξω', sniffImage(bytes('RIFF', 0, 0, 0, 0, 'WAVE')) === null);
ok('HEIC (ftypheic)', sniffImage(bytes(0, 0, 0, 0x18, 'ftypheic')) === 'heic');
ok('HEIF (ftypmif1)', sniffImage(bytes(0, 0, 0, 0x18, 'ftypmif1')) === 'heic');
ok('MP4 (ftypisom): έξω', sniffImage(bytes(0, 0, 0, 0x18, 'ftypisom')) === null);
ok('GIF', sniffImage(bytes('GIF89a')) === 'gif');
ok('PDF με κατάληξη .jpg: έξω', sniffImage(bytes('%PDF-1.7')) === null);
ok('HTML: έξω', sniffImage(bytes('<html>')) === null);
ok('άδειο αρχείο: έξω', sniffImage(new Uint8Array(0)) === null);
ok('κομμένο JPEG δύο bytes: έξω', sniffImage(new Uint8Array([0xff, 0xd8])) === null);

// ── ΜΕΓΕΘΟΣ ───────────────────────────────────────────────────────────────
{
  const a = fitWithin(4032, 3024, PHOTO_MAX_EDGE);
  ok('οριζόντια: η μεγάλη πλευρά στο όριο', a.width === PHOTO_MAX_EDGE && a.height === Math.round(3024 * PHOTO_MAX_EDGE / 4032));
  const b = fitWithin(3024, 4032, PHOTO_MAX_EDGE);
  ok('κάθετη: η μεγάλη πλευρά στο όριο', b.height === PHOTO_MAX_EDGE && b.width === Math.round(3024 * PHOTO_MAX_EDGE / 4032));
  const c = fitWithin(800, 600, PHOTO_MAX_EDGE);
  ok('μικρή δεν μεγαλώνει', c.width === 800 && c.height === 600);
  const d = fitWithin(0, 0, PHOTO_MAX_EDGE);
  ok('μηδενική δεν γίνεται NaN', d.width >= 1 && d.height >= 1);
}

// ── ΟΝΟΜΑ ─────────────────────────────────────────────────────────────────
ok('IMG_1234.HEIC → IMG_1234.jpg', jpegName('IMG_1234.HEIC') === 'IMG_1234.jpg');
ok('χωρίς κατάληξη', jpegName('photo') === 'photo.jpg');
ok('κενό όνομα', jpegName('') === 'photo.jpg');
ok('διπλή κατάληξη', jpegName('a.b.png') === 'a.b.jpg');

// ── ΚΕΙΜΕΝΑ ───────────────────────────────────────────────────────────────
for (const [k, v] of Object.entries(PHOTO_SAY)) {
  ok(`ουδέτερη φωνή: ${k}`, !/(^|[\s«])(σου|μου)([\s».,]|$)/.test(v));
}

console.log(fail === 0 ? `✓ photoPrep: ${pass} έλεγχοι πέρασαν` : `✗ photoPrep: ${fail} απέτυχαν από ${pass + fail}\n  ${fails.join('\n  ')}`);
if (fail > 0) process.exit(1);

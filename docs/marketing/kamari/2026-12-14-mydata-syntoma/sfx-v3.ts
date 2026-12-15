// v3: ΧΩΡΙΣ ΜΟΥΣΙΚΗ. Ο ιδιοκτήτης απέρριψε το συντεθειμένο κομμάτι («η μουσική χάλια») και δεν έχει πιστώσεις για
// πληρωμένο. Το δίκτυο του περιβάλλοντος δεν επιτρέπει λήψη από βιβλιοθήκες ελεύθερης μουσικής (Pixabay, FreePD,
// Wikimedia Commons: 403 από τον διαμεσολαβητή, 14/12/2026), οπότε καμία άδεια δεν μπορεί να ελεγχθεί εδώ.
// Παραδίδονται δύο ήχοι: σιωπή (ο κύριος, έτοιμος για μουσική της πλατφόρμας ή του ιδιοκτήτη) και αυτός εδώ, μόνο
// ήσυχοι ήχοι διεπαφής (πάτημα, πλήκτρο, πέρασμα σελίδας, κλείσιμο), χαμηλά, για να μπει από κάτω μουσική.
//
//   npx tsx sfx-v3.ts <film-v3.html> <journey.json> <έξοδος.wav>
import { readFileSync } from 'node:fs';
import { Mix } from '../../../../scripts/marketing/synth';

const [film, journey, out] = process.argv.slice(2);
if (!film || !journey || !out || out.startsWith('-')) { console.log('χρήση: npx tsx sfx-v3.ts <film-v3.html> <journey.json> <έξοδος.wav>'); process.exit(film ? 0 : 1); }
const TL = JSON.parse(/<script id="timeline" type="application\/json">([\s\S]*?)<\/script>/.exec(readFileSync(film, 'utf8'))![1]);
const J = JSON.parse(readFileSync(journey, 'utf8')) as { fps: number; frames: string[]; marks: { f: number; name: string }[] };
const tOf = (f: number) => TL.t0 + f / J.fps;
const tEnd = tOf(J.frames.length), T_END = tEnd + 0.35, dur = T_END + TL.endHold;
const m = new Mix(dur);
for (const k of J.marks) {
  const t = tOf(k.f);
  if (k.name.startsWith('tap:')) { m.click(t, 2100, 0.05, 0); m.click(t + 0.004, 1100, 0.03, 0); }
  else if (k.name === 'key') m.click(t, 3400, 0.012, 0.05);
  else if (k.name.startsWith('page:') && k.f > 0) m.whoosh(t - 0.05, 0.45, 0.018, true);
}
m.whoosh(tEnd - 0.2, 0.6, 0.02, false);
[0, 1, 2, 3].forEach((i) => m.bell(T_END + i * 0.35, [76, 79, 83, 88][i], 0.012, i % 2 ? 0.1 : -0.1));
m.reverb(0.25);
m.write(out, 1.2);
console.log(`✓ ${out} · ${dur.toFixed(2)}″ · μόνο ήχοι διεπαφής`);

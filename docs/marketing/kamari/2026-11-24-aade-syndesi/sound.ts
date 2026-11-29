// Ο ήχος της ανακοίνωσης (v6), συντεθειμένος με το scripts/marketing/synth.ts.
// Οι χρόνοι έρχονται από το χρονολόγιο του film.html (μία πηγή), σε δευτερόλεπτα.
//
//   npx tsx docs/marketing/kamari/2026-11-24-aade-syndesi/sound.ts <έξοδος.wav>
//
// Δυναμικό χτίσιμο στα 72 BPM:
//   0 έως 5″    πιάνο μόνο, αραιό: θεμελιώδης και μία νότα θέματος ανά μέτρο·
//   5 έως 12″   μπαίνουν τα έγχορδα (πατάκι) και τα αρπίσματα σε τέταρτα· «τικ» σε κάθε προσγείωση·
//   12 έως 18″  μπάσο και πιο γεμάτο πατάκι· καμπάνα στον ΜΑΡΚ·
//   18 έως 24″  αρπίσματα σε όγδοα, το θέμα μία οκτάβα πάνω· τα ακίνητα του Ε9 με νότες·
//   24″         κορύφωση: ανοιχτή συγχορδία σε όλο το εύρος με καμπάνα που αφήνεται να σβήσει ως το 29″.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Mix, n, ch, hz } from '../../../../scripts/marketing/synth';

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, 'film.html'), 'utf8');
const json = /<script id="timeline" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
if (!json) throw new Error('Λείπει το χρονολόγιο από το film.html');
const TL = JSON.parse(json[1]) as { dur: number; bpm: number; cuts: number[]; land: number[]; e9Land: number[]; close: number; bells: number[]; chords: [number, string[]][] };
const out = process.argv[2];
if (!out) throw new Error('Δώσε αρχείο εξόδου');
const BEAT = 60 / TL.bpm, TAU = 2 * Math.PI;
const [C2, C3, C4] = TL.cuts;

const m = new Mix(TL.dur);
// Πιάνο: αρμονικές με ελαφριά ανομοιογένεια, χτύπημα σφυριού, δύο ρυθμοί απόσβεσης.
const piano = (at: number, midi: number, vel: number, pan = 0, len = 3.2) => {
  const f = hz(midi), B = 0.0004;
  m.add(at, len, pan, 0.45, (t) => {
    let v = 0;
    for (let h = 1; h <= 7; h++) v += Math.sin(TAU * f * h * Math.sqrt(1 + B * h * h) * t) * Math.pow(0.62, h - 1) * Math.exp(-t * (0.9 + 0.55 * h));
    const hammer = Math.exp(-t * 90) * 0.25 * Math.sin(TAU * f * 6.1 * t);
    return (v + hammer) * Math.min(1, t / 0.004) * (0.7 * Math.exp(-t * 1.1) + 0.3 * Math.exp(-t * 0.25)) * Math.min(1, (len - t) / 0.3) * vel;
  });
};
const chords = TL.chords.map(([t, notes]) => [t, ch(...notes)] as [number, number[]]);

chords.forEach(([t, notes], ci) => {
  const end = ci + 1 < chords.length ? chords[ci + 1][0] : TL.dur;
  if (t >= TL.close - 1e-6) {
    // Κορύφωση: ανοιχτή συγχορδία σε όλο το εύρος, μαλακά αρπισμένη.
    notes.forEach((x, i) => piano(t + 0.03 * i, x, 0.05 - 0.004 * i, i % 2 ? 0.25 : -0.2, TL.dur - t));
    piano(t, notes[0] - 12, 0.06, -0.2, TL.dur - t);
    piano(t + 0.5, notes[notes.length - 1] + 12, 0.025, 0.3, TL.dur - t - 0.5);
    return;
  }
  const lvl = t < C2 ? 0.75 : t < C3 ? 0.9 : 1;
  piano(t, notes[0] - 12, 0.05 * lvl, -0.25, 3.4);
  if (t >= C2) piano(t + 0.03, notes[0] - 5, 0.03, -0.2, 3.2);
  // Θέμα: μία νότα στην αρχή κάθε μέτρου (από το 18″ μία οκτάβα πάνω).
  piano(t, notes[3] + (t >= C4 ? 24 : 12), 0.03 * lvl, 0.15, 3.0);
  // Αρπίσματα: τέταρτα από το 5″, όγδοα από το 18″.
  const step = t >= C4 ? BEAT / 2 : BEAT;
  if (t >= C2 - 1e-6) for (let k = 0, at = t; at < end - 0.05; k++, at = t + k * step) {
    const nn = [notes[1], notes[2], notes[3], notes[2]][k % 4] + 12;
    piano(at, nn, (k % 4 === 0 ? 0.026 : 0.019) * lvl, k % 2 ? 0.3 : 0.05, 2.2);
  }
});
// Έγχορδα από το 5″· πιο γεμάτα από το 12″ και φουσκώνουν προς την κορύφωση.
m.pad(chords.filter(([t]) => t >= C2 - 0.01 && t < C3 - 0.01), 0.009);
m.pad(chords.filter(([t]) => t >= C3 - 0.01), 0.014);
m.bass(chords, C3, TL.dur, 0.035);
// Οι προσγειώσεις: ένα απαλό «τικ» (το χαρτί που ακουμπά) και τα ακίνητα του Ε9 με νότες.
for (const t of TL.land) m.click(t + 0.12, 1400, 0.05, 0.1);
TL.e9Land.forEach((t, i) => piano(t + 0.1, n(['C5', 'E5', 'G5'][i % 3]), 0.03, 0.2, 2));
for (const t of TL.bells) { m.bell(t, n('C6'), 0.018, 0.2); m.bell(t + 0.12, n('G6'), 0.012, -0.2); }
m.bell(TL.close + 0.05, n('F5'), 0.03, 0); m.bell(TL.close + 0.17, n('C6'), 0.02, 0.2);
m.reverb(0.62);
m.write(out, 2.0);
console.log(`✓ ${out} · ${TL.dur.toFixed(2)}″`);

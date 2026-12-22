// Ο ήχος των τεσσάρων stories: συντεθειμένος με το scripts/marketing/synth.ts, ίδια αρμονία με την ταινία.
// ΧΡΗΣΗ (από τη ρίζα): npx tsx docs/marketing/kamari/2026-12-22-dyo-prosfores/story-sound.ts → work/story-{1..4}.wav
// Οι χρόνοι είναι του stories.html.
import { join } from 'node:path';
import { Mix, ch } from '../../../../scripts/marketing/synth';

const DIR = join(process.cwd(), 'docs/marketing/kamari/2026-12-22-dyo-prosfores/work');
const DUR = 7;
const PROG = [ch('F2', 'C3', 'A3', 'E4'), ch('D2', 'A2', 'F3', 'C4'), ch('A#1', 'F2', 'D3', 'A3'), ch('C2', 'G2', 'E3', 'A#3')];
const ARP = [[65, 69, 72, 76], [62, 65, 69, 72], [58, 62, 65, 70], [60, 64, 67, 70]];

function base(i: number) {
  const m = new Mix(DUR);
  // Κάθε story ξεκινά από άλλη συγχορδία της ίδιας προόδου, ώστε τα τέσσερα να ακούγονται σαν συνέχεια.
  const c0 = i % 4, c1 = (i + 1) % 4;
  m.pad([[0, PROG[c0]], [3.5, PROG[c1]]], .026);
  for (let t = 0.4; t < DUR - 0.6; t += 0.375) { const b = t < 3.5 ? c0 : c1, k = Math.round(t / 0.375) % 4; m.pluck(t, ARP[b][k] + 12, .01, (k - 1.5) * .25, .5); }
  return m;
}
const out = (m: Mix, n: number) => { m.reverb(.5); m.write(join(DIR, `story-${n}.wav`), 0.9); };

{ // 1 · Η ερώτηση.
  const m = base(0);
  m.bell(0.2, 81, .04); m.pluck(0.85, 77, .04, -.3); m.pluck(1.15, 81, .04, .3);
  m.whoosh(1.5, .5, .035); m.boom(2.3, .06); m.bell(2.32, 84, .035);
  out(m, 1);
}
{ // 2 · Η απάντηση: ο μετρητής, η καμπάνα στο ποσό, οι μπάρες.
  const m = base(1);
  for (let t = 0.45, k = 0; t < 1.95; t += 0.07, k++) m.click(t, 2000 + k * 45, .03, 0);
  m.boom(1.95, .08); m.bell(1.97, 84, .045); m.bell(2.1, 88, .025, .2);
  m.sweep(2.7, .9, 300, 700, .012); m.pluck(3.7, 81, .035); m.bell(3.95, 89, .03, .3);
  out(m, 2);
}
{ // 3 · Τα βήματα: ένα άγγιγμα σε κάθε αριθμό που ανάβει.
  const m = base(2);
  m.whoosh(0.6, .5, .03); [1.9, 2.5, 3.1].forEach((t, i) => { m.click(t, 1800, .05); m.pluck(t + .02, [72, 76, 79][i], .035, (i - 1) * .3); });
  m.bell(3.9, 84, .03);
  out(m, 3);
}
{ // 4 · Η προτροπή και η ευχή: καμπανάκια που ανεβαίνουν.
  const m = base(3);
  m.pluck(1.0, 77, .04); m.bell(1.05, 84, .03);
  [76, 79, 81, 84, 88].forEach((n, i) => m.bell(2.3 + i * .16, n, .032, (i - 2) * .2)); m.bell(3.4, 89, .025, .3);
  out(m, 4);
}
console.log('work/story-1..4.wav');

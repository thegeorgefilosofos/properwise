// Η μουσική και οι ήχοι της εκδοχής με φωνή του «Η τελευταία Κυριακή». Πρωτότυπα, συντεθειμένα δείγμα προς δείγμα
// με το scripts/marketing/synth.ts: κανένα κομμάτι τρίτου, κανένας ήχος άλλης εφαρμογής.
//   npx tsx docs/marketing/kamari/2026-12-19-teleutaio-savvato/music.ts → work/music.wav
//
// Ο χρόνος είναι της εκδοχής με φωνή: η ταινία κρατά δύο ακίνητα σημεία λίγο περισσότερο για να χωρέσει η φωνή
// (τη βαλίτσα στα 5,0″ για 1,7″ και το έλατο στα 33,9″ για 0,8″, voice.mjs). Το at() μεταφέρει έναν χρόνο της
// ταινίας (T του film.js) στον χρόνο της εκδοχής με φωνή.
//
// Ήπιο χριστουγεννιάτικο χαλί στα 109,5 BPM (ο ρυθμός του brief.md), Ρε μείζονα: πατάκι, μουσικό κουτί στις
// τέταρτες, καμπάνες στις στιγμές της ιστορίας. Ένα απαλό κλικ σε κάθε πάτημα, ένα δικό μας κουδουνάκι στην
// ειδοποίηση. Όλα χαμηλά: η φωνή είναι μπροστά και η μουσική χαμηλώνει ακόμη όταν μιλά (voice.mjs).
import { Mix, ch, n } from '../../../../scripts/marketing/synth';

export const HOLDS: [number, number][] = [[5.0, 1.7], [33.9, 0.8]];
export const TAIL = 0.4;
export const FILM_DUR = 38.6;
export const DUR = FILM_DUR + HOLDS.reduce((s, [, d]) => s + d, 0) + TAIL;
export const at = (t: number) => t + HOLDS.reduce((s, [a, d]) => s + (t >= a ? d : 0), 0);

// Οι στιγμές της ταινίας (film.js, T).
const T = { lug: 3.4, morph: 7.4, taps: [11.6, 12.8, 13.8, 16.3, 19.9], calm: 22.2, notif: 22.75, back: 25.4,
  gift: 30.25, end: 31.9, star: 31.9 + 0.2 + 0.85, endB: 34.7 };

if (process.argv[1]?.endsWith('music.ts')) {
  const m = new Mix(DUR);
  const BEAT = 60 / 109.5, B0 = 0.2, BAR = 4 * BEAT;
  // Δύο μέτρα ανά συγχορδία: D → Bm → G → A και ξανά από την αρχή.
  const prog = [ch('D3', 'F#3', 'A3', 'D4'), ch('B2', 'D3', 'F#3', 'B3'), ch('G2', 'B2', 'D3', 'G3'), ch('A2', 'C#3', 'E3', 'A3')];
  const chords: [number, number[]][] = [];
  for (let k = 0, t = B0; t < DUR; k++, t += 2 * BAR) chords.push([t, prog[k % 4]]);
  m.pad(chords, 0.018);
  // Μουσικό κουτί: μία νότα της συγχορδίας ανά τέταρτο, πολύ χαμηλά, ψηλά.
  for (let i = 0, t = B0; t < DUR - 1.5; i++, t += BEAT) {
    const c = chords.filter(([s]) => s <= t + 1e-6).pop()![1];
    const order = [3, 2, 1, 2];
    m.pluck(t, c[order[i % 4]] + 24, 0.022, (i % 2 ? 0.3 : -0.3), 0.45);
  }
  // Οι στιγμές.
  m.bell(at(T.lug) + 0.35, n('A5'), 0.05, -0.2);                 // η βαλίτσα ζωγραφίζεται
  m.whoosh(at(T.morph) - 0.15, 0.6, 0.035, true);                 // το πλακίδιο γίνεται κινητό
  for (const t of T.taps) m.click(at(t), 1900, 0.12, 0.1);        // πατήματα
  m.bell(at(T.calm), n('D6'), 0.045, 0.15);                       // «Όλα εντάξει»
  m.bell(at(T.notif), n('A5'), 0.07, 0.25);                       // η ειδοποίηση: δύο νότες, δικές μας
  m.bell(at(T.notif) + 0.14, n('E6'), 0.06, 0.25);
  m.whoosh(at(T.back) - 0.1, 0.55, 0.03, false);                  // το κινητό ξαναγίνεται ρολόι
  m.bell(at(T.gift) + 0.3, n('F#5'), 0.05, 0.3);                  // το δώρο
  for (const [k, note] of ['D5', 'F#5', 'A5', 'D6'].entries()) m.bell(at(T.star) + k * 0.09, n(note), 0.05, -0.3 + k * 0.2); // το αστέρι
  m.bell(at(T.endB) + 0.05, n('D5'), 0.05, 0);                    // η πρόσκληση
  m.bell(at(T.endB) + 0.05, n('A5'), 0.035, 0);
  m.reverb(0.5);
  m.write(new URL('./work/music.wav', import.meta.url).pathname, 2.0);
  console.log(`✓ work/music.wav · ${DUR.toFixed(2)}″`);
}

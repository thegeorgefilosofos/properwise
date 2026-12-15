// v4: πρωτότυπη μουσική για τα δύο καμάρια, συντεθειμένη εδώ (scripts/marketing/synth.ts + ένα μαλακό «πιάνο» σε
// αυτό το αρχείο). Κανένα δείγμα, κανένα κομμάτι τρίτου, καμία άδεια ή πληρωμή. 92 BPM, Φα μείζονα:
// Fmaj9 · Am7 · Dm9 · B♭maj9, ένα μέτρο η καθεμία.
//   σήμα (0 έως intro)      πατάκι και μία συγχορδία πιάνου
//   διαδρομή                πιάνο σε σπασμένες συγχορδίες (τέταρτα), μπάσο στη θεμελιώδη, πατάκι· από το πρώτο
//                           μέτρο μετά τη σύνδεση ήσυχος παλμός (μπότα στο 1 και στο 3, σέικερ στα όγδοα)
//   κλείσιμο                ο παλμός σταματά, λύση στο Fmaj9 με το σήμα, ουρά και σβήσιμο
// Οι χρόνοι έρχονται από το film-v4.html και την καταγραφή (work/journey.json): μία πηγή με την εικόνα.
//
//   npx tsx music-v4.ts <film-v4.html> <journey.json> <έξοδος.wav>
import { readFileSync } from 'node:fs';
import { Mix, ch, hz } from '../../../../scripts/marketing/synth';

const [film, journey, out] = process.argv.slice(2);
if (!film || !journey || !out || out.startsWith('-')) { console.log('χρήση: npx tsx music-v4.ts <film-v4.html> <journey.json> <έξοδος.wav>'); process.exit(film ? 0 : 1); }
const TL = JSON.parse(/<script id="timeline" type="application\/json">([\s\S]*?)<\/script>/.exec(readFileSync(film, 'utf8'))![1]);
const J = JSON.parse(readFileSync(journey, 'utf8')) as { fps: number; frames: string[]; marks: { f: number; name: string }[] };
const tOf = (f: number) => TL.t0 + f / J.fps;
const tEnd = tOf(J.frames.length), T_EXIT = tEnd - 0.15, T_END = tEnd + 0.35, dur = T_END + TL.endHold;
const pageDash = tOf(J.marks.find((m) => m.name === 'page:dash')!.f);

const BPM = 92, B = 60 / BPM, BAR = 4 * B, TAU = 2 * Math.PI;
const m = new Mix(dur);
const CH = [ch('A3', 'C4', 'E4', 'G4'), ch('G3', 'C4', 'E4', 'A4'), ch('F3', 'A3', 'C4', 'E4'), ch('A3', 'C4', 'D4', 'F4')];
const ROOT = ch('F2', 'A2', 'D2', 'A#1');
// Τα μέτρα: το πρώτο στο 0· η λύση (Fmaj9) στο κλείσιμο, πάνω στον χτύπο που είναι πιο κοντά.
const resolve = Math.round(T_END / B) * B;
const chordAt = (t: number) => (t >= resolve - 1e-6 ? 0 : Math.floor(t / BAR + 1e-6) % 4);
const bars = Array.from({ length: Math.ceil(dur / BAR) }, (_, k) => k * BAR);

// Μαλακό πιάνο: αρμονικές με ελαφριά ανομοιογένεια, οι ψηλές σβήνουν γρηγορότερα, ήπιο σφυράκι.
const piano = (at: number, midi: number, vel: number, pan = 0) => {
  const f = hz(midi);
  m.add(at, 3.2, pan, 0.45, (t) => {
    let v = 0;
    for (let h = 1; h <= 7; h++) v += Math.sin(TAU * f * h * (1 + 0.00035 * h * h) * t) * Math.exp(-t * (0.9 + 0.75 * h)) / Math.pow(h, 1.25);
    const hammer = Math.sin(TAU * f * 6.1 * t) * Math.exp(-t * 90) * 0.12;
    return (v + hammer) * Math.min(1, t / 0.004) * vel;
  });
};
// Πατάκι, χαμηλά, σε όλη τη διάρκεια· η λύση ξεχωριστά.
m.pad(bars.filter((t) => t < resolve - 1e-6).map((t) => [t, CH[chordAt(t)].map((n) => n - 12)] as [number, number[]]), 0.010);
m.pad([[resolve, CH[0].map((n) => n - 12)]], 0.014);
// Σήμα: μία ανοιχτή συγχορδία πιάνου.
CH[0].forEach((n, i) => piano(0.15 + i * 0.045, n, 0.05 - i * 0.006, i % 2 ? 0.2 : -0.2));
piano(0.15, ROOT[0] + 12, 0.04);
// Διαδρομή: σπασμένες συγχορδίες σε τέταρτα, με μικρές διαφορές έντασης· μία μελωδική νότα κάθε δεύτερο μέτρο.
const start = Math.ceil((TL.intro - 0.3) / B) * B;
for (let t = start; t < resolve - 1e-6; t += B) {
  const c = CH[chordAt(t)], i = Math.round((t % BAR) / B);
  const pat = [0, 2, 1, 3];
  piano(t, c[pat[i]], (i === 0 ? 0.042 : 0.03) * (0.92 + 0.08 * Math.sin(t * 3.1)), i % 2 ? 0.25 : -0.15);
  if (i === 0) piano(t, ROOT[chordAt(t)] + 12, 0.03, 0);
  if (i === 2 && Math.floor(t / BAR) % 2 === 1) piano(t + B / 2, c[3] + 12, 0.022, 0.3);
}
// Μπάσο: η θεμελιώδης, μαλακό ημίτονο.
for (const t of bars) {
  if (t < start - 1e-6 || t >= resolve - 1e-6) continue;
  const f = hz(ROOT[chordAt(t)]), len = Math.min(BAR, resolve - t) - 0.05;
  m.add(t, len, 0, 0, (x) => (Math.sin(TAU * f * x) + 0.25 * Math.sin(TAU * 2 * f * x)) * 0.05 * Math.min(1, x / 0.05) * Math.min(1, Math.max(0, (len - x) / 0.2)));
}
// Παλμός: από το πρώτο μέτρο μετά τη σύνδεση ως λίγο πριν το κλείσιμο.
const kicks: number[] = [];
const pulseFrom = Math.ceil(pageDash / BAR) * BAR, pulseTo = Math.floor(T_EXIT / B) * B;
for (let t = pulseFrom; t < pulseTo - 1e-6; t += B) {
  const i = Math.round((t % BAR) / B);
  if (i === 0 || i === 2) { m.kick(t, 0.38); kicks.push(t); }
  m.hat(t + B / 2, 0.012, 0.3); m.hat(t, 0.006, -0.3);
}
m.duck(kicks, 0.18);
// Λύση: Fmaj9 στο πιάνο, ήπια, με το σήμα του κλεισίματος.
CH[0].forEach((n, i) => piano(resolve + i * 0.06, n + 12, 0.04 - i * 0.005, i % 2 ? 0.2 : -0.2));
piano(resolve, ROOT[0] + 12, 0.04); piano(resolve, ROOT[0], 0.03);
m.reverb(0.42);
m.write(out, 2.0);
console.log(`✓ ${out} · ${dur.toFixed(2)}″ · ${BPM} BPM · λύση στο ${resolve.toFixed(2)}″`);

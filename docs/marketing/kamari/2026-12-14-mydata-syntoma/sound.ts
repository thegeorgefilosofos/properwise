// Ο ήχος των δύο καμαριών της 14/12/2026, συντεθειμένος με το scripts/marketing/synth.ts: κανένα δείγμα, καμία άδεια.
// Οι χρόνοι έρχονται από το χρονολόγιο του film.html της ταινίας (μία πηγή), στα 96 BPM, στο πλέγμα των δεκάτων έκτων.
//
//   npx tsx docs/marketing/kamari/2026-12-14-mydata-syntoma/sound.ts <film.html> <έξοδος.wav> [ήπιο|φωτεινό]
//
// Ήρεμος τόνος (kamari): πατάκι και αραιά πιτσικάτα στο αγκίστρι· από το κινητό και μετά απαλή μπότα στο 1 και στο 3,
// μπάσο σε τέταρτα και hi-hat σε όγδοα· «ταπ» σε κάθε πάτημα του δαχτύλου, απαλό σβουρ σε κάθε πέρασμα οθόνης· λύση με το
// κλείσιμο και καμπανάκια στις γραμμές του. myDATA σε Ρε ελάσσονα → Φα (ήπιο), Γραφήματα σε Ντο → Σολ (φωτεινό).
import { readFileSync } from 'node:fs';
import { Mix, ch, hz } from '../../../../scripts/marketing/synth';

const [film, out, mood = 'ήπιο'] = process.argv.slice(2);
if (!film || !out || out.startsWith('-')) { console.log('χρήση: npx tsx sound.ts <film.html> <έξοδος.wav> [ήπιο|φωτεινό]'); process.exit(film ? 0 : 1); }
const json = /<script id="timeline" type="application\/json">([\s\S]*?)<\/script>/.exec(readFileSync(film, 'utf8'));
if (!json) throw new Error('Λείπει το χρονολόγιο από το ' + film);
const TL = JSON.parse(json[1]) as {
  dur: number; bpm: number; hookIn: number[]; peek: number; rise: number; caps: number[][];
  shots: [number, string, string?][]; taps: [number, string][]; exit: number; end: number; endStep: number;
};
const B = 60 / TL.bpm, BAR = 4 * B, TAU = 2 * Math.PI;
const m = new Mix(TL.dur);
const PROG = mood === 'φωτεινό'
  ? [ch('C3', 'E3', 'G3', 'B3', 'D4'), ch('A2', 'C3', 'E3', 'G3', 'B3'), ch('F2', 'A2', 'C3', 'E3', 'G3'), ch('G2', 'B2', 'D3', 'F#3', 'A3')]
  : [ch('D3', 'F3', 'A3', 'C4', 'E4'), ch('A#2', 'D3', 'F3', 'A3', 'C4'), ch('C3', 'F3', 'G3', 'A#3', 'D4'), ch('F2', 'A3', 'C4', 'E4', 'G4')];
const ROOT = mood === 'φωτεινό' ? ch('C2', 'A1', 'F1', 'G1') : ch('D2', 'A#1', 'C2', 'F1');
const resolve = TL.end;
const chordAt = (at: number) => (at >= resolve - 1e-6 ? 3 : Math.floor(at / BAR + 1e-6) % 4);
const bars = Array.from({ length: Math.ceil(TL.dur / BAR) }, (_, k) => k * BAR);
const padAt = (from: number, to: number) => bars.filter((t) => t >= from - 1e-6 && t < to - 1e-6).map((t) => [t, PROG[chordAt(t)]] as [number, number[]]);
m.pad(padAt(0, resolve), 0.012);
m.pad([[resolve, PROG[3]]], 0.018);
const bassNote = (at: number, midi: number, g: number, len = B * 0.9) => {
  const f = hz(midi);
  m.add(at, len, 0, 0.02, (t) => {
    const env = Math.min(1, t / 0.008) * Math.min(1, Math.max(0, (len - t) / 0.05));
    const bright = Math.exp(-t * 14);
    return (Math.sin(TAU * f * t) + (0.4 + 0.3 * bright) * Math.sin(TAU * 2 * f * t)) * env * g;
  });
};
const arp = (from: number, to: number, step: number, g: number, up = 12) => {
  for (let at = Math.ceil(from / step - 1e-6) * step; at < to - 1e-6; at += step) {
    const notes = PROG[chordAt(at)], i = Math.round((at % BAR) / step);
    const pat = [1, 2, 3, 4, 3, 2, 3, 4];
    m.pluck(at, notes[pat[i % pat.length]] + up, g * (i % 4 === 0 ? 1 : 0.7), i % 2 ? 0.3 : -0.2, 0.3);
  }
};
// ── Αγκίστρι ──
arp(0, TL.rise, B, 0.024);
TL.hookIn.forEach((t, i) => m.bell(t + 0.02, PROG[0][2 + i] + 24, 0.012, i % 2 ? 0.15 : -0.15));
m.whoosh(TL.peek - 0.2, 0.7, 0.025, true);
m.whoosh(TL.rise - 0.7, 0.8, 0.04, true);
// ── Ο σφυγμός, από το κινητό ως το κλείσιμο ──
const kicks: number[] = [];
for (let at = TL.rise; at < TL.exit - 1e-6; at += B) {
  const beat = Math.round(at / B);
  if (beat % 2 === 0) { m.kick(at, 0.7); kicks.push(at); }
  m.hat(at + B / 2, 0.016, 0.35);
  bassNote(at, ROOT[chordAt(at)], 0.032);
}
arp(TL.rise, TL.exit, B / 2, 0.022);
m.whoosh(TL.exit - 0.3, 0.7, 0.04, false);
// ── Λύση ──
m.boom(resolve, 0.2);
PROG[3].forEach((x, i) => m.pluck(resolve + 0.014 * i, x + 12, 0.045, i % 2 ? 0.3 : -0.3, 0.6));
bassNote(resolve, ROOT[3], 0.045, TL.dur - resolve - 0.3);
arp(resolve, TL.dur - 1.0, B, 0.016, 24);
[0, 1, 2, 3].forEach((i) => m.bell(resolve + i * TL.endStep, PROG[3][1 + i] + 24, 0.016 - 0.002 * i, i % 2 ? 0.12 : -0.12));
m.duck(kicks, 0.25);
// ── Ηχητικός σχεδιασμός ──
TL.taps.forEach(([t], i) => { m.click(t, 2300, 0.07, i % 2 ? 0.12 : -0.12); m.click(t + 0.004, 1200, 0.045, i % 2 ? 0.12 : -0.12); });
for (const [t, , kind] of TL.shots) if (kind === 'fade') m.whoosh(t - 0.25, 0.45, 0.022, true);
m.reverb(0.5);
m.write(out, 1.6);
console.log(`✓ ${out} · ${TL.dur.toFixed(2)}″ · ${TL.bpm} BPM · ${mood}`);

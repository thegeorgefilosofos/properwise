// Ο ήχος του reel «Τρία βήματα» (v13, v14), συντεθειμένος εδώ με το scripts/marketing/synth.ts: κανένα δείγμα, καμία άδεια.
// Οι χρόνοι έρχονται από το χρονολόγιο του film.html (μία πηγή), στα 96 BPM, στο πλέγμα των δεκάτων έκτων.
//
//   npx tsx docs/marketing/kamari/2026-12-06-tria-patimata/sound.ts <έξοδος.wav>
//
// Ρε ελάσσονα → Φα μείζονα, ένα μέτρο ανά συγχορδία (Dm9 · B♭maj7 · C9sus · Fmaj9), όπως η v12, πιο αργά:
//   0 έως 3,1″     η ερώτηση: πατάκι και αραιά πιτσικάτα· καμπανάκι στο χάπι, απαλό σβουρ όταν κρυφοκοιτάζει το κινητό·
//   3,125″         το κινητό ανεβαίνει: μπότα σε κάθε χτύπο, μπάσο σε όγδοα, παλαμάκια στο 2 και στο 4, hi-hat σε δέκατα έκτα·
//                  «ταπ» σε κάθε πάτημα του δαχτύλου και σε κάθε παραστατικό που φτάνει, σβουρ σε κάθε αλλαγή σκηνής·
//   17,5″          λύση στο Fmaj9 με το κλείσιμο, καμπανάκια στις τέσσερις γραμμές του, ουρά ως το τέλος.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Mix, ch, hz } from '../../../../scripts/marketing/synth';

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, 'film.html'), 'utf8');
const json = /<script id="timeline" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
if (!json) throw new Error('Λείπει το χρονολόγιο από το film.html');
const TL = JSON.parse(json[1]) as {
  dur: number; bpm: number; cuts: number[]; taps: number[]; land: number[]; pill: number; peek: number; rise: number;
  lift: number; resolve: number; titles: number[]; stepDone: number;
};
const out = process.argv[2];
// Μια σημαία (π.χ. --help, που δοκιμάζουν οι φύλακες) δεν είναι αρχείο εξόδου: γράφαμε WAV με όνομα «--help» στη ρίζα.
if (!out || out.startsWith('-')) { console.log('χρήση: npx tsx sound.ts <έξοδος.wav>'); process.exit(out ? 0 : 1); }
const B = 60 / TL.bpm, BAR = 4 * B, TAU = 2 * Math.PI;
const m = new Mix(TL.dur);

const PROG = [ch('D3', 'F3', 'A3', 'C4', 'E4'), ch('A#2', 'D3', 'F3', 'A3', 'C4'), ch('C3', 'F3', 'G3', 'A#3', 'D4'), ch('F2', 'A3', 'C4', 'E4', 'G4')];
const ROOT = ch('D2', 'A#1', 'C2', 'F1');
const nBars = Math.ceil(TL.dur / BAR);
const chordAt = (at: number) => (at >= TL.resolve - 1e-6 ? 3 : Math.floor(at / BAR + 1e-6) % 4);
const bars = Array.from({ length: nBars }, (_, k) => k * BAR);

// Πατάκι: μία συγχορδία ανά μέτρο, η λύση ξαναχτυπά στο 17,5″.
const padAt = (from: number, to: number) => bars.filter((t) => t >= from - 1e-6 && t < to - 1e-6).map((t) => [t, PROG[chordAt(t)]] as [number, number[]]);
m.pad(padAt(0, TL.lift), 0.011);
m.pad(padAt(TL.lift - 1.0, TL.resolve), 0.013);
m.pad([[TL.resolve, PROG[3]]], 0.018);
const bassNote = (at: number, midi: number, g: number, len = B / 2 * 0.92) => {
  const f = hz(midi);
  m.add(at, len, 0, 0.02, (t) => {
    const env = Math.min(1, t / 0.006) * Math.min(1, Math.max(0, (len - t) / 0.03));
    const bright = Math.exp(-t * 18);
    return (Math.sin(TAU * f * t) + (0.45 + 0.35 * bright) * Math.sin(TAU * 2 * f * t) + 0.22 * bright * Math.sin(TAU * 3 * f * t)) * env * g;
  });
};
const arp = (from: number, to: number, step: number, g: number, up = 12) => {
  for (let at = Math.ceil(from / step - 1e-6) * step; at < to - 1e-6; at += step) {
    const notes = PROG[chordAt(at)], i = Math.round((at % BAR) / step);
    const pat = [1, 2, 3, 4, 3, 2, 3, 4];
    m.pluck(at, notes[pat[i % pat.length]] + up, g * (i % 4 === 0 ? 1 : 0.72), i % 2 ? 0.3 : -0.2, 0.28);
  }
};

// ── Η ερώτηση ──
arp(0, TL.lift, B, 0.026);
m.whoosh(TL.peek - 0.3, 0.8, 0.03, true);
m.whoosh(TL.lift - 0.9, 0.9, 0.05, true);
m.sweep(TL.lift - 0.8, 0.8, 220, 880, 0.009);

// ── Ο σφυγμός, από το κινητό ως τη λύση ──
const kicks: number[] = [];
for (let at = TL.lift; at < TL.resolve - B - 1e-6; at += B) { m.kick(at, 0.9); kicks.push(at); }
for (let at = TL.lift; at < TL.resolve - 1e-6; at += B) {
  const beat = Math.round(at / B);
  if (beat % 2 === 1) m.clap(at, 0.07);
  for (let s = 0; s < 4; s++) m.hat(at + s * B / 4, s === 2 ? 0.03 : 0.015, 0.35);
  const root = ROOT[chordAt(at)];
  bassNote(at, root, 0.036); bassNote(at + B / 2, root + 12, 0.044);
}
arp(TL.lift, TL.cuts[3], B / 2, 0.028);
arp(TL.cuts[3], TL.resolve, B / 4, 0.022, 24);
m.whoosh(TL.resolve - BAR / 2, BAR / 2, 0.055, true);
for (let i = 0; i < 8; i++) m.clap(TL.resolve - B * 2 + i * B / 4, 0.018 + 0.006 * i);

// ── Λύση ──
m.boom(TL.resolve, 0.28);
PROG[3].forEach((x, i) => m.pluck(TL.resolve + 0.012 * i, x + 12, 0.05, i % 2 ? 0.3 : -0.3, 0.6));
for (let at = TL.resolve; at < TL.dur - 0.6; at += 2 * B) { m.kick(at, 0.6); kicks.push(at); }
bassNote(TL.resolve, ROOT[3], 0.05, TL.dur - TL.resolve - 0.2);
arp(TL.resolve, TL.dur - 0.8, B, 0.02, 24);
m.duck(kicks, 0.3);

// ── Ηχητικός σχεδιασμός ──
const tap = (at: number, g = 0.07, pan = 0) => { m.click(at, 2300, g, pan); m.click(at + 0.004, 1200, g * 0.6, pan); };
TL.taps.forEach((t, i) => tap(t, 0.08, i % 2 ? 0.12 : -0.12));
TL.land.forEach((t, i) => tap(t, 0.06, i % 2 ? 0.2 : -0.2));
m.bell(TL.pill, 84, 0.022, 0); m.bell(TL.pill + 0.07, 89, 0.014, 0.1);
for (const c of TL.cuts.slice(1, -1)) m.whoosh(c - 0.45, 0.55, 0.035, true);
m.bell(TL.stepDone, 96, 0.008, 0.2);
// v14: η εφαρμογή περνά μόνη της στο επόμενο ακίνητο ADVANCE_MS μετά το πάτημα (E9Onboard.tsx, 360 ms): ένα απαλό «σβουρ»
// στο σύρσιμο. Και το σήμα ελέγχου του «Έτοιμα.» (μετά το πάτημα στο «Συνέχεια»): Ντο6 και Μι6, λίγο μετά το πάτημα.
for (const t of TL.taps.slice(1, 3)) m.whoosh(t + 0.36, 0.3, 0.018, false);
m.bell(TL.taps[4] + 0.2, 84, 0.016, 0.05); m.bell(TL.taps[4] + 0.29, 88, 0.012, -0.05);
// Κλείσιμο: Φα5, Λα5, Ντο6, Φα6 στις τέσσερις γραμμές.
[77, 81, 84, 89].forEach((n, i) => m.bell(TL.titles[i], n, 0.02 - 0.003 * i, i % 2 ? 0.12 : -0.12));
m.reverb(0.5);
m.write(out, 1.8);
console.log(`✓ ${out} · ${TL.dur.toFixed(2)}″ · ${TL.bpm} BPM`);

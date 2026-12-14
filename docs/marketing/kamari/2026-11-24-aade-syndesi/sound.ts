// Ο ήχος της ανακοίνωσης (v10), συντεθειμένος εδώ με το scripts/marketing/synth.ts: κανένα δείγμα, καμία άδεια.
// Οι χρόνοι έρχονται από το χρονολόγιο του film.html (μία πηγή). Τα γεγονότα της εικόνας είναι πάνω στο πλέγμα των
// δεκάτων έκτων στα 108 BPM, οπότε τα χτυπήματα του ήχου πέφτουν μαζί τους.
//
//   npx tsx docs/marketing/kamari/2026-11-24-aade-syndesi/sound.ts <έξοδος.wav>
//
// Ενορχήστρωση (Ρε ελάσσονα → Φα μείζονα, ένα μέτρο ανά συγχορδία: Dm9 · B♭maj7 · C9sus · Fmaj9):
//   0 έως 5,6″      εισαγωγή: πατάκι, απαλά πιτσικάτα σε όγδοα, hi-hat στα αντίχρονα από το 2ο μέτρο, ανοδικό σβουρ·
//   5,556″          ανύψωση στη στιγμή του myDATA (το παραστατικό προσγειώνεται): μπότα σε κάθε χτύπο, μπάσο που
//                   πάλλεται σε όγδοα, παλαμάκια στο 2 και στο 4, hi-hat σε δέκατα έκτα, θέμα·
//   12 έως 18″      παραλλαγή: ανοιχτά hi-hat, δεύτερη φωνή ψηλά· καμπανάκι στη λάμψη της κάρτας ΜΑΡΚ·
//   18 έως 24,4″    χτίσιμο: αρπίσματα σε δέκατα έκτα, ανοδικό σβουρ, σιωπή της μπότας ένα χτύπο πριν από τη λύση·
//   24,444″         λύση στο Fmaj9 (πρώτος χτύπος του 12ου μέτρου), μπότα στο μισό τέμπο, καμπανάκι στο
//                   «Έρχεται από το Ιδιοκτήτης+.», ουρά ως το τέλος.
// Ηχητικός σχεδιασμός: απαλά «ταπ» στις προσγειώσεις και στους προβολείς, σβουρ στις αλλαγές κεφαλαίου.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Mix, ch, hz } from '../../../../scripts/marketing/synth';

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, 'film.html'), 'utf8');
const json = /<script id="timeline" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
if (!json) throw new Error('Λείπει το χρονολόγιο από το film.html');
const TL = JSON.parse(json[1]) as {
  dur: number; bpm: number; cuts: number[]; land: number[]; markGlow: number; chip: number; chipOut: number;
  e9Land: number[]; e9Glow: number; shine: number; lift: number; resolve: number; titles: number[];
};
const out = process.argv[2];
if (!out) throw new Error('Δώσε αρχείο εξόδου');
const B = 60 / TL.bpm, BAR = 4 * B, TAU = 2 * Math.PI;
const onBeat = (t: number) => Math.round(t / B) * B;
const m = new Mix(TL.dur);

// ── Αρμονία: ένα μέτρο ανά συγχορδία, από τη λύση και μετά Fmaj9 ως το τέλος ──
const PROG = [ch('D3', 'F3', 'A3', 'C4', 'E4'), ch('A#2', 'D3', 'F3', 'A3', 'C4'), ch('C3', 'F3', 'G3', 'A#3', 'D4'), ch('F2', 'A3', 'C4', 'E4', 'G4')];
const ROOT = ch('D2', 'A#1', 'C2', 'F1');
const nBars = Math.ceil(TL.dur / BAR);
const RES = Math.round(TL.resolve / BAR);
const chordAt = (k: number) => (k >= RES ? 3 : k % 4);
const bars = Array.from({ length: nBars }, (_, k) => ({ t: k * BAR, c: chordAt(k) }));

// ── Όργανα ──
// Πατάκι με αργή είσοδο (synth.pad), δυναμώνει στην ανύψωση και στη λύση.
const padChords = (from: number, to: number) => bars.filter((b) => b.t >= from - 1e-6 && b.t < to - 1e-6).map((b) => [b.t, PROG[b.c]] as [number, number[]]);
m.pad(padChords(0, TL.lift), 0.010);
m.pad(padChords(TL.lift - 1.1, TL.resolve), 0.013);
m.pad(padChords(TL.resolve, TL.dur), 0.018);
// Μπάσο που πάλλεται σε όγδοα (αντίχρονα πιο δυνατά), με φίλτρο που ανοίγει λίγο σε κάθε νότα.
const bassNote = (at: number, midi: number, g: number, len = B / 2 * 0.92) => {
  const f = hz(midi);
  m.add(at, len, 0, 0.02, (t) => {
    const env = Math.min(1, t / 0.006) * Math.min(1, Math.max(0, (len - t) / 0.03));
    const bright = Math.exp(-t * 18);
    return (Math.sin(TAU * f * t) + (0.45 + 0.35 * bright) * Math.sin(TAU * 2 * f * t) + 0.22 * bright * Math.sin(TAU * 3 * f * t)) * env * g;
  });
};
// Πιτσικάτο (synth.pluck) για τα αρπίσματα και το θέμα.
const arp = (from: number, to: number, step: number, g: number, up = 12) => {
  for (let at = Math.ceil(from / step - 1e-6) * step; at < to - 1e-6; at += step) {
    const k = Math.floor(at / BAR + 1e-6), notes = PROG[chordAt(k)], i = Math.round((at - k * BAR) / step);
    const pat = [1, 2, 3, 4, 3, 2, 3, 4];
    m.pluck(at, notes[pat[i % pat.length]] + up, g * (i % 4 === 0 ? 1 : 0.72), i % 2 ? 0.32 : -0.18, 0.28);
  }
};
// Θέμα: τέσσερις νότες ανά μέτρο, η κορυφή της συγχορδίας.
const MOTIF = [[0, 4, 1.0], [1.5, 3, 0.75], [2, 4, 0.85], [3, 2, 0.7]] as const;
const motif = (from: number, to: number, g: number, up: number) => {
  for (const b of bars) if (b.t >= from - 1e-6 && b.t < to - 1e-6) for (const [beat, idx, v] of MOTIF) m.pluck(b.t + beat * B, PROG[b.c][idx] + up, g * v, 0.12, 0.42);
};

// ── Εισαγωγή ──
arp(0, TL.lift, B / 2, 0.030);
for (let at = BAR + B / 2; at < TL.lift - 1e-6; at += B) m.hat(at, 0.022, 0.3);
m.whoosh(TL.lift - 1.25, 1.25, 0.05, true);
m.sweep(TL.lift - 1.0, 1.0, 220, 880, 0.010);

// ── Από την ανύψωση ως τη λύση: ο σφυγμός ──
const kicks: number[] = [];
for (let at = TL.lift; at < TL.resolve - B - 1e-6; at += B) { m.kick(at, 0.94); kicks.push(at); }   // σιωπή ένα χτύπο πριν από τη λύση
for (let at = TL.lift; at < TL.resolve - 1e-6; at += B) {
  const beat = Math.round(at / B);
  if (beat % 2 === 1) m.clap(at, 0.075);                                            // 2 και 4
  for (let s = 0; s < 4; s++) m.hat(at + s * B / 4, s === 2 ? 0.032 : 0.016, 0.35);   // δέκατα έκτα, τονισμένο το αντίχρονο
  const k = Math.floor(at / BAR + 1e-6), root = ROOT[chordAt(k)];
  bassNote(at, root, 0.036); bassNote(at + B / 2, root + 12, 0.044);
}
// Παραλλαγή στο κεφάλαιο του ΜΑΡΚ: ανοιχτά hi-hat στα αντίχρονα.
for (let at = onBeat(TL.cuts[1]) + B / 2; at < TL.cuts[2]; at += B) m.hat(at, 0.03, -0.3);
arp(TL.lift, TL.cuts[2], B / 2, 0.032);
arp(TL.cuts[2], TL.resolve, B / 4, 0.026, 24);                                     // χτίσιμο: δέκατα έκτα, μία οκτάβα πάνω
motif(TL.lift, TL.resolve, 0.05, 12);
motif(TL.cuts[1], TL.resolve, 0.022, 24);                                          // δεύτερη φωνή
// Ανοδικό σβουρ και ρολό παλαμάκια στο τελευταίο μέτρο πριν από τη λύση.
m.whoosh(TL.resolve - BAR, BAR, 0.06, true);
m.sweep(TL.resolve - BAR, BAR, 180, 1200, 0.008);
for (let i = 0; i < 8; i++) m.clap(TL.resolve - B * 2 + i * B / 4, 0.02 + 0.006 * i);

// ── Λύση ──
m.boom(TL.resolve, 0.30);
PROG[3].forEach((x, i) => m.pluck(TL.resolve + 0.012 * i, x + 12, 0.05, i % 2 ? 0.3 : -0.3, 0.6));
for (let at = TL.resolve; at < TL.resolve + 2 * BAR - 1e-6; at += 2 * B) { m.kick(at, 0.7); kicks.push(at); }
for (let at = TL.resolve + B / 2; at < TL.resolve + 2 * BAR; at += B) m.hat(at, 0.016, 0.3);
for (let k = RES; k < nBars; k++) bassNote(k * BAR, ROOT[3], 0.05, BAR * 0.96);
arp(TL.resolve, TL.dur - 1.2, B, 0.022, 24);
m.duck(kicks, 0.32);

// ── Ηχητικός σχεδιασμός (μετά την πλευρική συμπίεση: καθαρός πάνω από τη μουσική) ──
const tap = (at: number, g = 0.07, pan = 0) => { m.click(at, 2300, g, pan); m.click(at + 0.004, 1200, g * 0.6, pan); };
TL.land.forEach((t, i) => tap(t, 0.07, i % 2 ? 0.15 : -0.15));
TL.e9Land.forEach((t, i) => tap(t, 0.075, i % 2 ? 0.2 : -0.2));
tap(TL.markGlow, 0.06); tap(TL.e9Glow, 0.06);
// Η κάρτα ΜΑΡΚ: ένα ταπ όταν μπαίνει και ένα απαλό ψηλό καμπανάκι στη λάμψη (TL.shine).
tap(TL.chip, 0.06);
m.bell(TL.shine, 96, 0.006, 0.25); m.bell(TL.shine + 0.09, 103, 0.004, 0.35);
// Σβουρ στις αλλαγές κεφαλαίου, να κορυφώνεται στον χτύπο.
for (const c of TL.cuts.slice(1)) { const at = onBeat(c); m.whoosh(at - 0.55, 0.7, 0.045, true); }
// Καμπανάκι στο «Έρχεται από το Ιδιοκτήτης+.» (TL.titles[2]): Φα5, Ντο6, Φα6.
const cta = TL.titles[2];
m.bell(cta, 77, 0.026, -0.1); m.bell(cta + 0.07, 84, 0.018, 0.15); m.bell(cta + 0.14, 89, 0.010, 0);
m.reverb(0.5);
m.write(out, 1.8);
console.log(`✓ ${out} · ${TL.dur.toFixed(2)}″ · ${TL.bpm} BPM`);

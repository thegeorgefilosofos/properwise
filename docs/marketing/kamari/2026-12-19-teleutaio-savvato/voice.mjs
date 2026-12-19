// Η εκδοχή με φωνή του «Η τελευταία Κυριακή»: η φωνή του ιδιοκτήτη (ElevenLabs, από το voiceover.md) σε συγχρονισμό
// με την ταινία, μαζί με τη μουσική του music.ts. 9:16 και 4:5.
//
//   cp <φωνή του ιδιοκτήτη (mp4 ή wav)> work/voice-src.m4a   (ή δώσε τη διαδρομή ως όρισμα)
//   npx tsx docs/marketing/kamari/2026-12-19-teleutaio-savvato/music.ts
//   node docs/marketing/kamari/2026-12-19-teleutaio-savvato/voice.mjs [φωνή]
//   → kamari-9x16-foni.mp4, kamari-4x5-foni.mp4
//
// Η φωνή βγήκε ως ένα κομμάτι χωρίς τις παύσεις του κειμένου. Οι 12 γραμμές βρέθηκαν μέσα της από τις σιωπές
// (silencedetect −38 dB, 0,12″) και τις συλλαβές κάθε φράσης. Κάθε γραμμή κόβεται, επιταχύνεται ελάχιστα (×1,04,
// ίδιος τόνος) και μπαίνει στη στιγμή της σκηνής της. Για να χωρέσει η φωνή, η εικόνα κρατά δύο ακίνητα σημεία λίγο
// περισσότερο (HOLDS του music.ts: η βαλίτσα και το έλατο, όπου κανένα εικονοστοιχείο δεν κινείται) και το τελευταίο
// καρέ 0,4″ ακόμη. Η κίνηση της ταινίας δεν αλλάζει πουθενά.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const W = (p) => join(here, 'work', p);
const src = process.argv[2] || W('voice-src.m4a');
if (!existsSync(src)) throw new Error('Λείπει η φωνή: ' + src);
const FPS = 30, TEMPO = 1.04;
const HOLDS = [[5.0, 1.7], [33.9, 0.8]], TAIL = 0.4;

// [αρχή, τέλος] κάθε γραμμής μέσα στη φωνή (″) και η στιγμή της στην εκδοχή με φωνή (″).
const LINES = [
  [0.00, 4.66, 0.25],   // Κυριακή, δέκα το πρωί. Αύριο, η Κατερίνα ανεβαίνει στο χωριό.   (ρολόι 10:00)
  [4.88, 9.75, 4.90],   // Η βαλίτσα περιμένει ανοιχτή. Πρώτα όμως… οι λογαριασμοί της χρονιάς. (βαλίτσα)
  [10.05, 13.08, 9.75], // Ανοίγει το Πρόπεργουάιζ. Βλέπει αμέσως τι εκκρεμεί.            (το κινητό μπαίνει)
  [13.40, 16.72, 12.85],// Τα ενοίκια που άργησαν… ήρθαν. Καταχωρούνται μαζί.              (είσπραξη)
  [16.98, 19.81, 17.30],// Του Δεκεμβρίου ήρθε νωρίς. Σχεδόν δώρο.                          (ενοίκιο)
  [20.12, 23.41, 20.30],// Η δόση του ένφια; Πληρωμένη, πριν από την προθεσμία.            (ΕΝΦΙΑ)
  [23.70, 24.58, 24.00],// Όλα εντάξει.                                                     («Όλα εντάξει για σήμερα.»)
  [24.96, 26.93, 25.10],// Ώσπου… γράφει η μαμά.                                            (η ειδοποίηση)
  [27.19, 30.54, 28.25],// Δέκα και τέσσερα. Τώρα απαντά: «Αύριο, μαμά.»                    (ρολόι 10:04)
  [30.82, 32.99, 31.60],// Και η βαλίτσα κλείνει πιο εύκολα.                                (βαλίτσα και δώρο)
  [33.30, 36.61, 33.85],// Καλά Χριστούγεννα. Σε εσένα και στους αγαπημένους σου.          (έλατο)
  [36.90, 40.37, 37.30],// Κάνε κι εσύ εγγραφή στο Πρόπεργουάιζ. Πριν φύγεις για το χωριό. (πρόσκληση)
];
const DUR = 38.6 + HOLDS.reduce((s, [, d]) => s + d, 0) + TAIL;
LINES.forEach(([a, b, t], i) => {
  const end = t + (b - a + 0.12) / TEMPO, next = LINES[i + 1] ? LINES[i + 1][2] : DUR;
  if (end > next + 0.02) throw new Error(`Η γραμμή ${i + 1} τελειώνει στα ${end.toFixed(2)}″, μετά την επόμενη (${next}″).`);
});

const run = (args) => { const r = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg ' + r.status); };

// 1 · Η φωνή: κάθε γραμμή στη θέση της, μετά καθάρισμα, παρουσία και ήπια συμπίεση.
const parts = LINES.map(([a, b, t], i) => {
  const s = Math.max(0, a - 0.05), e = b + 0.12, d = (e - s) / TEMPO;
  return `[0:a]atrim=${s.toFixed(3)}:${e.toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,atempo=${TEMPO},`
    + `afade=t=in:d=0.015,afade=t=out:st=${(d - 0.07).toFixed(3)}:d=0.07,adelay=${Math.round(t * 1000)}:all=1[l${i}]`;
});
const vf = parts.join(';') + ';' + LINES.map((_, i) => `[l${i}]`).join('') + `amix=inputs=${LINES.length}:normalize=0,`
  + `apad=whole_dur=${DUR.toFixed(3)},atrim=0:${DUR.toFixed(3)},highpass=f=75,equalizer=f=250:t=q:w=1:g=-1.5,equalizer=f=3600:t=q:w=1.2:g=1.8,`
  + 'acompressor=threshold=-22dB:ratio=2.5:attack=8:release=140:makeup=2[v]';
run(['-i', src, '-filter_complex', vf, '-map', '[v]', '-ac', '1', '-ar', '48000', W('voice.wav')]);

// 2 · Μίξη: η μουσική ~16 dB κάτω από τη φωνή και χαμηλώνει ακόμη όσο μιλά (πλευρική συμπίεση), −14 LUFS.
const mixF = '[1:a]volume=-14dB,aformat=channel_layouts=stereo[m];[0:a]aformat=channel_layouts=stereo,asplit[v1][v2];'
  + '[m][v2]sidechaincompress=threshold=0.02:ratio=5:attack=40:release=420:makeup=1[md];[v1][md]amix=inputs=2:normalize=0[mx]';
run(['-i', W('voice.wav'), '-i', W('music.wav'), '-filter_complex', mixF, '-map', '[mx]', '-ar', '48000', W('mix-raw.wav')]);
const LN = 'loudnorm=I=-14:TP=-1.5:LRA=11';
const m = spawnSync('ffmpeg', ['-hide_banner', '-i', W('mix-raw.wav'), '-af', LN + ':print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const j = JSON.parse(m.slice(m.lastIndexOf('{'), m.lastIndexOf('}') + 1));
run(['-i', W('mix-raw.wav'), '-af', `${LN}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=48000`, W('mix.wav')]);

// 3 · Η εικόνα: τα δύο ακίνητα σημεία κρατούν λίγο περισσότερο, το εξώφυλλο στο καρέ 0, μετά ο ήχος.
const X = ['-c:v', 'libx264', '-crf', '12', '-preset', 'slow', '-tune', 'stillimage', '-profile:v', 'high', '-level', '4.2', '-pix_fmt', 'yuv420p',
  '-x264-params', 'keyint=300:min-keyint=30:scenecut=40:deblock=-2,-2:aq-mode=3:psy-rd=1.0,0',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
for (const [fmt, name] of [['916', '9x16'], ['45', '4x5']]) {
  let shift = 0;
  const loops = HOLDS.map(([t, d]) => { const f = `loop=loop=${Math.round(d * FPS)}:size=1:start=${Math.round(t * FPS) + shift}`; shift += Math.round(d * FPS); return f; });
  const v = `[0:v]${loops.join(',')},setpts=N/${FPS}/TB,tpad=stop_mode=clone:stop_duration=${TAIL}[b];[1]format=rgba[c];[b][c]overlay=enable='eq(n,0)'[o]`;
  run(['-i', W(`raw-${fmt}.mp4`), '-i', W(`cover-${fmt}.png`), '-i', W('mix.wav'), '-filter_complex', v, '-map', '[o]', '-map', '2:a', '-af', 'apad', ...X,
    '-r', String(FPS), '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-t', DUR.toFixed(3), '-movflags', '+faststart', join(here, `kamari-${name}-foni.mp4`)]);
  console.log(`✓ kamari-${name}-foni.mp4`);
}

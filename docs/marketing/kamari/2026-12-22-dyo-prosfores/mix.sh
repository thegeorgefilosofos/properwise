#!/bin/sh
# Φωνή (work/voice.wav, συγχρονισμένη ανά φράση) + μουσική (work/music.wav από το sound.ts).
# Η μουσική κάθεται 14 dB κάτω και χαμηλώνει ακόμη όσο μιλά η φωνή. Μίγμα στα −14 LUFS, κορυφή −1,5 dBTP.
set -e
cd "$(dirname "$0")"
F='[0:a]aformat=channel_layouts=stereo,asplit=2[v][sc];[1:a]volume=-14dB[mu];[mu][sc]sidechaincompress=threshold=0.03:ratio=4:attack=30:release=450[md];[v][md]amix=inputs=2:normalize=0:duration=first'
M=$(ffmpeg -hide_banner -i work/voice.wav -i work/music.wav -filter_complex "$F,loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json" -f null - 2>&1 | tail -12 | tr -d ' \t\n')
g() { echo "$M" | sed -E "s/.*\"$1\":\"([^\"]*)\".*/\1/"; }
ffmpeg -v error -y -i work/voice.wav -i work/music.wav -filter_complex "$F,loudnorm=I=-14:TP=-1.5:LRA=9:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -ar 48000 work/mix.wav
for f in 9x16 4x5; do
  ffmpeg -v error -y -i kamari-$f.mp4 -i work/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart kamari-$f-fwni.mp4
done
ffmpeg -hide_banner -i work/mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -E '^\s+(I|Peak):'

#!/bin/sh
# Τα τέσσερα stories: βίντεο 7″ με ήχο (story-N.mp4) και το τελευταίο καρέ ως εικόνα (story-N.png).
# ΧΡΗΣΗ: CHROMIUM_PATH=… sh stories.sh   (ο ήχος πρώτα: npx tsx …/story-sound.ts από τη ρίζα)
set -e
cd "$(dirname "$0")"
for i in 0 1 2 3; do n=$((i + 1))
  QS="&s=$i" PAGE=stories.html node render.mjs full 916 work/story-$n-v.mp4 > work/story-$n.log 2>&1
  node render.mjs mux work/story-$n-v.mp4 work/story-$n.wav story-$n.mp4
  QS="&s=$i" PAGE=stories.html node render.mjs png 916 story-$n.png 6.95
done
echo FIN

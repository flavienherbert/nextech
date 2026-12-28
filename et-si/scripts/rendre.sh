#!/bin/bash
# rendre.sh <images totales> : rendu sans son par morceaux de 150 images dans rendu/, reprise automatique, progression dans rendu/progression.txt
cd "$(dirname "$0")/.."; N=${1:?}; mkdir -p rendu; P=rendu/progression.txt
[ -d rendu/paquet ] || npx remotion bundle src/index.ts --out-dir rendu/paquet --log=error || exit 1
echo "$(date +%T) début" >> $P
for ((a=0; a<N; a+=150)); do
  b=$((a+149<N-1 ? a+149 : N-1)); f=rendu/m$(printf %04d $a).mp4; [ -s "$f" ] && continue
  for essai in 1 2 3; do
    s=$(date +%s); rm -f rendu/tmp.mp4
    if npx remotion render rendu/paquet Video rendu/tmp.mp4 --frames=$a-$b --concurrency=4 --muted --codec=h264 --crf=13 --pixel-format=yuv420p --log=error 2>>rendu/erreurs.txt \
      && [ "$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 rendu/tmp.mp4)" = $((b-a+1)) ]; then
      mv rendu/tmp.mp4 "$f"; echo "$(date +%T) $a-$b ok $(( $(date +%s)-s ))s" >> $P; break; fi
    echo "$(date +%T) $a-$b ECHEC essai $essai" >> $P
  done
done
[ "$(ls rendu/m*.mp4 | wc -l)" = $(( (N+149)/150 )) ] && echo "$(date +%T) TERMINE" >> $P || echo "$(date +%T) INCOMPLET" >> $P

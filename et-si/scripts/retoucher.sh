#!/bin/bash
# retoucher.sh <paquet> <liste « début fin »> [fin] : re-rend seulement ces images dans rendu/r<début>-<fin>.mp4
cd "$(dirname "$0")/.."; L=$(cat "$2"); [ "$3" = fin ] && L=$(echo "$L" | tac)
echo "$L" | while read a b; do f=rendu/r$a-$b.mp4; [ -s $f ] && continue; ( set -o noclobber; : > rendu/verrou-r$a ) 2>/dev/null || continue
  npx remotion render "$1" Video $f --frames=$a-$b --concurrency=3 --muted --codec=h264 --crf=13 --pixel-format=yuv420p --log=error </dev/null; n=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 $f | tr -dc 0-9); [ "$n" = $((b-a+1)) ] && echo "$(date +%T) retouche $a-$b ok" >> rendu/progression.txt || { rm -f $f; echo "$(date +%T) retouche $a-$b ECHEC" >> rendu/progression.txt; }
done

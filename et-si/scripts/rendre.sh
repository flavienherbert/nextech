#!/bin/bash
# rendre.sh <images totales> [sens] : rendu sans son par morceaux de 150 images dans rendu/, reprise automatique, progression dans rendu/progression.txt
# COMP=<composition> choisit la vidéo (Video par défaut, Mensonge...). Un seul Chrome n'occupe que 1,5 cœur : lancer deux processus, l'un sans option, l'autre avec « fin » (il part du dernier morceau).
cd "$(dirname "$0")/.."; N=${1:?}; W=${2:-debut}; mkdir -p rendu; P=rendu/progression.txt; T=rendu/tmp-$W.mp4
[ -d rendu/paquet ] || npx remotion bundle src/index.ts --out-dir rendu/paquet --log=error || exit 1
echo "$(date +%T) début $W" >> $P; L=$(seq 0 150 $((N-1))); [ $W = fin ] && L=$(echo "$L" | tac)
for a in $L; do
  b=$((a+149<N-1 ? a+149 : N-1)); f=rendu/m$(printf %04d $a).mp4; [ -s "$f" ] && continue
  v=rendu/verrou-$a; if [ -f $v ] && kill -0 $(cat $v) 2>/dev/null; then continue; fi; echo $$ > $v
  for essai in 1 2 3; do
    s=$(date +%s); rm -f $T
    if npx remotion render rendu/paquet ${COMP:-Video} $T --frames=$a-$b --concurrency=3 --muted --codec=h264 --crf=13 --pixel-format=yuv420p --log=error 2>>rendu/erreurs.txt \
      && [ "$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 $T | tr -dc 0-9)" = $((b-a+1)) ]; then
      mv $T "$f"; echo "$(date +%T) $a-$b ok $(( $(date +%s)-s ))s" >> $P; break; fi
    echo "$(date +%T) $a-$b ECHEC essai $essai" >> $P
  done
done
[ "$(ls rendu/m*.mp4 | wc -l)" = $(( (N+149)/150 )) ] && echo "$(date +%T) TERMINE" >> $P || echo "$(date +%T) fin de $W, d'autres morceaux en cours" >> $P

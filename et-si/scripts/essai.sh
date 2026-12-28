#!/bin/bash
# essai.sh <composition> <sortie.jpg> <échelle> <colonnes> <image...> : bundle puis planche rapide (2 en parallèle)
cd "$(dirname "$0")/.."; C=$1 O=$2 E=$3 N=$4; shift 4; T=$(mktemp -d); npx remotion bundle src/index.ts --out-dir $T/b --log=error | tail -1
node scripts/planche.mjs $T/b $T/i $E ${PAR:-2} $(echo $@ | tr ' ' ,) $C | grep -i echec; n=$(ls $T/i | wc -l); ffmpeg -v error -y -pattern_type glob -i "$T/i/*.jpg" -vf "tile=${N}x$(((n+N-1)/N))" -frames:v 1 $O; rm -rf $T

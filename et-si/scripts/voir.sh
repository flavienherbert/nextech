#!/bin/bash
# voir.sh nom composition image props echelle : rend une image de contrôle depuis le paquet déjà construit
S=${SORTIE:-/tmp/voir}; mkdir -p $S; npx remotion still $S/b $2 $S/$1.jpg --frame=$3 --scale=${5:-0.5} --image-format=jpeg --props="$4" --log=error 2>&1 | grep -viE 'memory|docker|^$' | head -8

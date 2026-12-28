#!/bin/bash
# son.sh <sujet> : bruitages.py puis mise au niveau des deux pistes (mix.wav, voix-seule.wav)
cd "$(dirname "$0")/.."; D=sujets/$1/sons; ${PY:-python3} sujets/$1/bruitages.py || exit 1
scripts/niveau.sh $D/.b.wav $D/mix.wav & scripts/niveau.sh $D/.v.wav $D/voix-seule.wav & wait

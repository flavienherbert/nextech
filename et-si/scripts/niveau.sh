#!/bin/bash
# niveau.sh <entrée.wav> <sortie.wav> : -14 LUFS, crête -1,5 dB
G=$(ffmpeg -hide_banner -i $1 -af ebur128=framelog=quiet -f null - 2>&1 | grep ' I:' | grep -oE -- '-?[0-9.]+'); for i in 1 2 3; do
ffmpeg -v error -y -i $1 -af "volume=$(python3 -c "print(-14-($G))")dB,aresample=192000,alimiter=limit=0.82:attack=3:release=80:level=false,aresample=48000" $2
M=$(ffmpeg -hide_banner -i $2 -af ebur128=framelog=quiet -f null - 2>&1 | grep ' I:' | grep -oE -- '-?[0-9.]+'); G=$(python3 -c "print($G+($M)+14)"); done; echo "$2 $M LUFS"

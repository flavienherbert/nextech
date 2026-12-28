#!/bin/bash
# assembler.sh <sujet> : colle rendu/m*.mp4, ajoute le son, 45 Mo au plus -> livraisons/<sujet>.mp4 et <sujet>-sans-bruitages.mp4
set -e; cd "$(dirname "$0")/.."; D=sujets/$1/sons; mkdir -p livraisons
T=$(ls rendu/m*.mp4 | while read f; do ffprobe -v error -show_entries format=duration -of default=nk=1:nw=1 $f; done | awk '{s+=$1} END{print s}'); B=$(awk -v t=$T 'BEGIN{b=344000/t-200; print int(b<4200?b:4200)}')k  # débit qui tient sous 45 Mo
V="-c:v libx264 -preset slow -profile:v high -b:v $B -maxrate 9000k -bufsize 12000k -r 30 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
python3 scripts/coller.py  # retouches éventuelles posées à leur image exacte
ffmpeg -v error -y -i rendu/colle.mp4 -pix_fmt yuv420p $V -pass 1 -passlogfile rendu/passe -an -f null /dev/null
ffmpeg -v error -y -i rendu/colle.mp4 -pix_fmt yuv420p $V -pass 2 -passlogfile rendu/passe -an rendu/image.mp4
for x in "mix:" "voix-seule:-sans-bruitages"; do ffmpeg -v error -y -i rendu/image.mp4 -i $D/${x%%:*}.wav -map 0:v -map 1:a -c:v copy -af apad -c:a aac -b:a 192k -t $(ffprobe -v error -show_entries format=duration -of default=nk=1:nw=1 rendu/image.mp4) -movflags +faststart livraisons/$1${x#*:}.mp4; done; ls -l livraisons

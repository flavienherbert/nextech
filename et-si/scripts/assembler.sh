#!/bin/bash
# assembler.sh <sujet> : colle rendu/m*.mp4, ajoute le son, 45 Mo au plus -> livraisons/<sujet>.mp4 et <sujet>-sans-bruitages.mp4
set -e; cd "$(dirname "$0")/.."; D=sujets/$1/sons; mkdir -p livraisons; (cd rendu; ls m*.mp4 | sed "s/.*/file '&'/" > liste.txt)
V="-vf format=yuv420p -c:v libx264 -preset slow -profile:v high -b:v 4200k -maxrate 9000k -bufsize 12000k -r 30 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
ffmpeg -v error -y -f concat -safe 0 -i rendu/liste.txt $V -pass 1 -passlogfile rendu/passe -an -f null /dev/null
ffmpeg -v error -y -f concat -safe 0 -i rendu/liste.txt $V -pass 2 -passlogfile rendu/passe -an rendu/image.mp4
for x in "mix:" "voix-seule:-sans-bruitages"; do ffmpeg -v error -y -i rendu/image.mp4 -i $D/${x%%:*}.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart livraisons/$1${x#*:}.mp4; done; ls -l livraisons

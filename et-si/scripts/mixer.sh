#!/bin/bash
# mixer.sh <sujet> : voix + bruitages (baissés sous la voix) -> sons/mix.wav et sons/voix-seule.wav, -14 LUFS, crête -1 dB
set -e; D=sujets/$1/sons; DUR=${2:-72.2}
ffmpeg -v error -y -i public/voix.mp3 -af "highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,apad,atrim=0:$DUR,aformat=channel_layouts=stereo" -ar 48000 $D/.v.wav
ffmpeg -v error -y -i $D/.v.wav -i $D/bruitages.wav -filter_complex "[0]asplit[v][k];[1]volume=0.75[b];[b][k]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=260[bd];[v]volume=1.15[v2];[v2][bd]amix=2:normalize=0" $D/.m.wav
for x in m:mix v:voix-seule; do i=$D/.${x%%:*}.wav; o=$D/${x##*:}.wav
  J=$(ffmpeg -hide_banner -i $i -af loudnorm=I=-14:TP=-1.3:LRA=11:print_format=json -f null - 2>&1 | tail -12); g(){ echo "$J" | grep "\"$1\"" | grep -oE -- '-?[0-9.]+' | tail -1; }
  G=$(python3 -c "print(-14-($(g input_i)))"); ffmpeg -v error -y -i $i -af "volume=${G}dB,aresample=192000,alimiter=limit=0.84:attack=3:release=60:level=false,aresample=48000" -t $DUR $o
  echo "$o $(ffmpeg -hide_banner -i $o -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E ' I:| Peak:' | tr -s ' ' | tr '\n' ' ')"; done; rm $D/.v.wav $D/.m.wav

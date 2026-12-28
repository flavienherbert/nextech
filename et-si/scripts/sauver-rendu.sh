#!/bin/bash
# Pousse les morceaux finis sur la branche temporaire rendu-temp (index git séparé : la branche courante n'est pas touchée)
cd "$(dirname "$0")/.."; export GIT_INDEX_FILE=$(mktemp -u); git read-tree --empty
ls rendu/m*.mp4 >/dev/null 2>&1 || exit 0
for f in rendu/m*.mp4 rendu/progression.txt; do git update-index --add --cacheinfo 100644,$(git hash-object -w $f),$f; done
c=$(git commit-tree $(git write-tree) -m "Morceaux de rendu temporaires"); rm -f $GIT_INDEX_FILE
git push -q -f origin $c:refs/heads/rendu-temp && echo "sauvegardé $(ls rendu/m*.mp4 | wc -l) morceaux"

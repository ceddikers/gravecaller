#!/bin/bash
# films the raid mechanics (plan 18 section 5e/5f) and the reworked line move
# ./film-mech.sh            everything
# ./film-mech.sh 93 96 97   only those clips
cd "$(dirname "$0")"
T="$(python -c 'import tempfile,os;print(os.path.join(tempfile.gettempdir(),"mage-shots"))')"
PICK=("$@")
want() { [ ${#PICK[@]} -eq 0 ] && return 0; for w in "${PICK[@]}"; do [ "$w" = "$1" ] && return 0; done; return 1; }

want 71 && python gifc.py F-lance1 "act=lance1&dirs=1&far=420&zoom=1" 3.6 0.05 600 340 2 && cp "$T/F-lance1.mp4" shots/71-act1-revfx-lance1.mp4
# n:act:seconds:fail (fail 1 = the usual failure, 2 = the shelter's clock running out)
for m in 91:ward:17.5: 92:heart:18: 93:shelter:18: 94:ward:15:1 95:heart:18:1 96:shelter:18:1 97:shelter:18:2 98:lastpage:20: 99:lastpage:14:1; do
  IFS=: read n a d f <<< "$m"; want $n || continue
  q="act=$a&dirs=1&zoom=1"; tag=$a
  [ "$f" = 1 ] && { q="$q&fail=1"; tag=$a-fail; }
  [ "$f" = 2 ] && { q="$q&fail=2"; tag=$a-timeout; }
  python gifc.py "M-$tag" "$q" $d 0.05 640 380 2 && cp "$T/M-$tag.mp4" "shots/$n-mech-$tag.mp4"
done
echo ALLDONE

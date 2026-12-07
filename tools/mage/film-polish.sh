#!/bin/bash
# films every move with the animation polish suite (mg-polish.js) into shots/100+, and a few before/after pairs side by side
cd "$(dirname "$0")"
T="$(python -c 'import tempfile,os;print(os.path.join(tempfile.gettempdir(),"mage-shots"))')"
n=100
for m in sweep1:1.9 four1:3.8 sigil1:3.2 lance1:2.4 pages1:3.8 stone1:3.6 bind1:2.6 long1:6 hands1:3.4 hail1:4.4 glacier1:2.8 orb1:4.6 \
  comet1:4.8 vortex1:4.6 blade1:4.2 prison1:3.6 aegis1:4.6 grasp1:4.2 avalanche1:4.4 \
  unfold2:2 drag2:2.6 snap2:2.2 volley2:3.4 leap2:2.8 sigil2:3.2 savage2:3.4 heart2:3.8 hands2:3.0 shatter2:3.4 skate2:2.8 \
  pound2:3.8 javelin2:3.8 whirl2:3.4 hunt2:3.6 cage2:3.4 charge2:3.4 storm2:4.0; do
  id=${m%%:*}; d=${m##*:}
  [ -f "shots/$n-polish-$id.mp4" ] || { python gifc.py "P-$id" "act=$id&dirs=1&far=420&zoom=1" $(python -c "print($d+0.5)") 0.05 600 340 2 && cp "$T/P-$id.mp4" "shots/$n-polish-$id.mp4"; }
  n=$((n+1))
done
# before (left) and after (right)
for id in savage2:3.4 pound2:3.8 javelin2:3.8 four1:3.8; do
  m=${id%%:*}; d=${id##*:}
  python gifc.py "R-$m" "act=$m&dirs=1&far=420&zoom=1&raw=1" $(python -c "print($d+0.5)") 0.05 600 340 2
  ffmpeg -y -loglevel error -i "$T/R-$m.mp4" -i "$T/P-$m.mp4" -filter_complex hstack -c:v libx264 -crf 18 -pix_fmt yuv420p "shots/$n-compare-$m.mp4"
  n=$((n+1))
done
echo ALLDONE

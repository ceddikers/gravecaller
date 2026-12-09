# Spirit tiger redo (2026-12-09)

The user disliked the whole tiger: muddy grey "plastic", stubby tube legs, a boxy body and a weird face. It is now
built and drawn the way the crane is (the crane is liked), so the two read as the same kind of thing.

## What changed
- **`js/boss/ronin-tiger.js`, rewritten.**
  - **Its own cat skeleton.** `TigerRig` now extends `MonRig`, the crane's rig family. It is no longer the wolves' `Quad`.
    - The spine has 3 joints (hips, loins, withers) and gathers and stretches in the gallop.
    - Forelegs are near-straight columns: shoulder, elbow pointing back, wrist, short pastern, paw.
    - Hind legs are a Z: the knee points forward and the hock sits high.
    - A thick neck carries the head low.
    - The tail has 9 bones and is as long as the trunk. At rest it hangs low with the tip curled up. In the run it streams out and whips.
    - Legs are longer than before (withers 27.5 art px at k 1) and the trunk is long and low with a deep chest.
  - **The gallop** is a rotary cat gallop worked out from speed (hind, hind, fore, fore, then a gathered float). Planted paws don't slide. It also has a spine flex, a bob, and a rock that the head stays level against.
  - **Drawing** uses the monsters' own sculpt system (`KITS.tiger`, drawn with `pixMon`), like the crane:
    - Paper-white coat with only 4–5 light tones and no fur speckle.
    - White chest, belly, cheeks and muzzle.
    - Bold black stripes that start at the spine, slant back, taper to a point and sometimes fork. They are painted on the body's own surface, so they wrap round it from every side.
    - Legs dipped in ink at the paws, with dry-brush streaks running up from them, and a bar or two higher up.
    - Ink rings down the tail, which ends in black.
    - Black-backed ears with the white spot.
    - Brow and cheek marks, and a dark line from the eye.
    - One vermilion eye.
    - A white ruff of tufts on the cheeks.
    - The head is drawn 1.26× the rig's other measures.
  - **Kept as before:**
    - The external API used by the fight: `new TigerRig(size,x,y,a)` with `size 2.1 = k 1` (same in-fight size as before), the `qpose` channels, `R.t`, `R.update`, `R.onStep`, `R.J` joints, and `tgDraw(g, b)`.
    - The ink afterimage trail, burst and claws.
    - The summon: the eye lights first, then the body is written in from nose to tail with a wet, dithered edge.
  - **New:**
    - Test poses in `TG_POSES` (stand, stalk, roar, run, spring, reach, lunge).
    - Leg modes `stand` and `stalk`.
    - `tgFrame` is gone. Only `tools/ronin/tiger.html` used it.
- **`js/boss/ronin-aura.js`:**
  - `RnAura.step` now takes an optional `src.rate` (the crane is unaffected).
  - `rnAuraTiger` is rewritten to match the crane's:
    - Thin strands grow from the withers, shoulders, loins, haunches, neck, tail and elbows/hocks.
    - At rate 0.42 it sheds about as many strands per second as the crane does in the fight.
    - Drips come off the belly, chest, chin, paws and tail tip.
- **`tools/ronin/tiger.html`, rewritten:**
  - Shows the tiger on pale paper like `crane.html`.
  - Parameters: `?poses=`, `&dirs=`, `&film=`, `&head`, `&noaura`, `&dark`, `&born=`, `&size=`.
  - `&ability` runs the real move (`rnBeastStep` + `RnFx`) and films it.

## Pictures
- `tools/ronin/shots/tiger-redo/sheet.png`: the new tiger from all 8 sides, standing, galloping and pouncing, above the crane from all 8 sides (stand, call). Both are at fight scale (tiger 1.8, crane 1.35) on the same zoom.
- `tools/ronin/shots/tiger-redo/ability-side.gif` and `ability-three-quarter.gif`: the Rending Tiger ability. Each shows the eye lit first, the body written in, a short gallop, the gather, the pounce, the landing and the burst.

## Checked
- Every pose from all 8 sides, plus head close-ups, on the test page.
- `tools/ronin-fight.html?only=every`: ALL OK (25 moves).
- `?only=dragon,stance,minute,last`: ALL OK (21 checks).
- `bash tools/check.sh`: ALL OK (139 checks).

## Uncertain / next
- I could not get a picture of it in the real lit courtyard. `shot.sh` kept catching other moments or a black frame. It has only been seen on the paper test page.
- Possible next steps:
  - The shading on the haunches is still a little blocky.
  - From straight behind, the ears read as two black rounds.
  - The stand pose could take one more "cooler" pass, for example the shoulder blades riding higher as it stalks.

# Smoothing the motion (2026-12-09, after "it looks much better just smooth out movement")

The look is unchanged. Only the motion was changed.

## How it was measured
`tools/ronin/tiger.html?probe` runs the real ability (`RnFx.beast` + `rnBeastStep`) at 1/60 s and tracks 17 joints in
art px: root, O, sho, mid, hip, head, nose, jaw, 4 paws, an elbow, a knee, and 3 tail points. For each frame it records
how far each joint moved and how much that move changed from the last frame's (the "acc").
- It flags any frame whose move is more than 2.6× the frames round it, or whose acc is over 2.5.
- It prints the worst acc per joint for each phase (form, run, gather, leap, land) and an RMS over everything.
- Options: `&d=` (facing), `&trace=joint&from=&to=` (that joint frame by frame).

## What was jerky (before → after, side facing; the numbers are the same from every facing)
- **Overall:** RMS acc 2.56 → 0.76, and flagged frames 173 → 44. Most of the 44 left are the landing impact.
- **Every pose change kicked.** The pose channels eased straight at their target, so a joint reached full speed in the
  first frame of a new pose.
  - Run start: the tail end jumped 7.7 px (acc 7.5).
  - Gather start: the hind paws had acc 9.5 and the knee 9.7.
- **Pounce take-off was a cut.**
  - The height curve had an infinite slope (`sin^0.8`), and so did the forward curve (`pow 0.7`).
  - It also started from where the tiger had been the frame before, so for one frame it moved backwards.
  - Result: the head jumped 30 px in one frame (acc 31.9), the nose acc was 35, the elbow 26.5 and the root 11.5.
- **It stopped dead in the air.** Halfway through the leap its forward speed dropped from about 0.7 to 0 (`pow 1.6`),
  then picked up again.
- **The gather's speed snapped.** It dropped 30% in one frame at the start of the gather.
- **The pitch snapped mid-leap.** At 22% of the leap the target pitch jumped from 0.3 to 0.12.
- **Elbows flicked.** Forelegs held level in the pounce pointed straight against the elbow's pull, and a leg that went
  fully straight snapped flat. Elbow acc was 30–39 just before landing.
- **The paws were snapped down onto the floor** in the last 3 frames before landing.
- **The paws lagged in the pounce.** Paws in held poses eased in world space, so they trailed the body.
- **The aura strands flickered and popped.**
  - A strand's beads were chosen by their place in its trail, so the pattern swapped every 0.045 s as the trail moved on.
  - When the burst ended, all the strands still in the air vanished in one frame.
- **The old GIFs made it look worse.** They ran at 20 fps (50 ms frames), and each frame alternated between the two
  paper colours.

## What changed
- **`js/boss/ronin-tiger.js`**
  - `TigerRig.update`: the pose channels now ride a critically damped spring (ω = 21 × min(k, 2)) instead of the
    first-order ease. Every pose change starts from the speed the body already has.
  - The paws in held poses ease on a critically damped spring (ω 28). It works on their offset from the body and
    starts from their own speed, so they keep up in the pounce and carry on from the gallop.
  - Soft IK: the last 10% of a leg's reach is eased in, so joints never snap straight.
  - The elbow and knee pull now has some down in it (`U -0.4`). This makes no difference when the leg hangs down.
  - The legs reach for the floor by how high the tiger will be 0.07 s ahead, not only how high it is now.
  - The tail follows through: each bone's direction lags its target, more toward the tip (rate 34 at the root, 13 at
    the tip). It also droops as the tiger springs up and swings up as it lands.
  - `tgDraw`: a burst tiger still draws its last aura strands.
- **`js/boss/ronin-fx.js`** (`rnBeastStep` only; the move's timing, length and landing spot are the same)
  - Gather: speed goes from the run's speed to 0.3× along one curve. The crouch and pitch start from the run's.
  - `b.lx` is where this frame's step leaves the tiger.
  - Pounce, along the ground: the legs push it from the gather's speed up to its flight speed over the first 0.2 of the
    leap, then it flies at one speed.
  - Pounce, height: it is pushed up over the first 0.2 of the leap, then follows a plain arc, with its top a little
    past halfway and landing at the end.
  - Pounce, pose: the pitch goes smoothly from nose down to nose up (0.18) and over to nose down. The jaw opens on a
    ramp.
  - Landing: it skids on and slows quickly (rate 16) instead of stopping dead. The rake, splash and hit are still at
    `to`.
  - A burst beast stays until its aura strands have drifted off (3 s at most), sending no new ones.
- **`js/boss/ronin-aura.js`**
  - `rnAuraTiger` returns `steady: true`.
  - With it, each strand's beads and its taper come from each trail point's own number and the time it was left.
  - Trail points now carry `t` and `n`.
  - The crane doesn't set `steady`, so it is unchanged.
- **`tools/ronin/tiger.html`**
  - Added `&probe`.
  - A film keeps one paper colour.
  - Added `&cy=` (the camera's height in the cell).

## Pictures
- `shots/tiger-redo/ability-side.gif` (1520×600) and `ability-three-quarter.gif` (1200×920).
- Each has 97 frames at 30 fps in real time. The frame delays go 30/40/30 ms, because a GIF can't hold 33.3 ms.
- Each runs 0 to 3.2 s and is about 2.2 MB.
- Camera: fixed, zoom 0.75.
- They were made with a small script that chops `tiger.html?ability&film=20&cols=10&every=1/30&t=...` into frames.

## Checked
- `tools/ronin-fight.html`: ALL OK (62 checks).
- `bash tools/check.sh`: ALL OK (139 checks).
- Frames looked at by eye around each change of phase, from the side and from three-quarter.

## Left as is
- The landing impact (acc about 4–5) is a deliberate slam, and the burst follows 0.16 s later.
- The paws planting in the gallop (acc about 2) is a foot meeting the floor.
- The claws come out in one frame at 25% of the leap. They are small, and drawing them part-way would need new art.
- In the fight the sprite is repainted at 30 fps (`pixMon` `fast`) and placed at 60 fps. Painting it 60 times a second
  would need a `pixMon` option, and painting is not cheap.
- The ability never changes facing, so nothing snaps between the 8 directions.

# Polish 2: the binding tears, rounder haunches, ears from behind (2026-12-09)

No damage or timing changes. Pictures are in `tools/ronin/shots/polish2/`.

## The binding (his form-1 breakable part) now tears on his model
- **`js/boss/ronin-model.js`, `RN_sealed`** takes `tear`: seconds since the binding broke, or null while it is whole.
  - The three straw ropes split at their highest point, one after another down the sheath (0.09 s apart).
  - Each half unwinds off the sheath, cut end first, over about 0.5 s. It falls to hang from a knot on the underside.
  - The ends swing hard at first and settle into a slow sway (`0.7 + 2.6·e^(-2.2t)`). They thin as they unwind and fray at the tip.
  - The middle rope's paper is gone (the break's `scrap` effect throws it). The other two ropes' paper hangs from the cut ends.
  - Each paper seal splits across its middle. Both halves peel up and stay curled back, with ragged edges.
  - The vermilion brush mark is broken in two.
  - Everything is a smooth ease. Nothing pops.
  - With `tear` null the sword is drawn exactly as before.
- **`js/boss/ronin-body.js`:** `RnBody.update` counts `this.tearT` up and passes it as `m.tear`. It stays torn for the rest of form 1.
- **`js/boss/ronin.js`:**
  - `breakPart('binding')` sets `body.tearT = 0`.
  - The ink copies he sheds are drawn already torn.
- **`tools/ronin/sheet.html`:** added `&tear=s`, the binding torn s seconds before the first frame. `&tear=0&film=60&every=0.0333` films the tear.
- **`tools/ronin-fight.html`:** one new check in "the binding": the cloth is drawn torn after the break. The page now reports 65 checks.

## The tiger (`js/boss/ronin-tiger.js`, drawing only; the rig and motion are untouched)
- **Haunches.** The single haunch cone and the straight back-of-thigh cone are replaced with:
  - a thigh that swells out and forward from the hip and tapers into the knee;
  - hamstrings that curve from the sitting bone back and down into the gaskin, in two pieces so the back edge bows;
  - a rump that rounds down toward the tail.
  - From behind, the hips are now wider than the waist and round. From the side, the back of the thigh no longer reads as a flat slab.
- **Ears.** Each ear is now a round-tipped plate standing up off the skull:
  - a black back and a pale inside;
  - a small black mass at the root, which gives it body from the side;
  - a white spot ball on the back.
  - They sit higher (u 4.5) and wider (3.0), so from behind and three-quarter behind they show as black ears with white spots at the skull's top corners, against the paper.
  - From the front they show pale insides with a black rim.
  - The old four-dot "spot" overlay is gone (it looked like dice or eyes).

## Pictures (`shots/polish2/`)
- **Binding, 8 facings:**
  - `binding-before-rest.png` / `binding-after-rest.png`
  - `binding-before-down.png` / `binding-after-down.png` (torn, settled)
- **Binding tear GIFs:** `binding-tear-rest-7.gif`, `binding-tear-rest-0.gif` and `binding-tear-down1-1.gif`, each 2 s at 30 fps.
- **Tiger, 8 facings:** `tiger-before-big.png` / `tiger-after-big.png` (stand, stalk, run, spring).
- **Close-ups:** `tiger-heads-before.png` / `tiger-heads-after.png`, and `tiger-haunch-closeup-before-top-after-bottom.png`.
- **Run, three-quarter behind:** `tiger-run-back34-before.gif` / `-after.gif`.
- **Other after GIFs:** `tiger-run-side-after.gif`, `tiger-ability-side-after.gif`, `tiger-ability-back34-after.gif`.
- **Followed-camera ability, before and after:** `tiger-ability-follow-back34-*.gif`. Its camera loses the tiger at the top of the leap.

## Checked
- `bash tools/check.sh`: ALL OK (139).
- `tools/ronin-fight.html`: ALL OK (65 checks).

## Uncertain / next
- The binding tear has only been seen on the sheet page, not in the lit courtyard.
- The tear plays while he kneels (`down1`). There his sword is upright and partly behind his arm, so it reads smaller than on the rest sheet.
- From straight side-on, the near ear's white back spot shows as a small dot on the ear.
- From three-quarter behind, the far ear still lies over the back of the head rather than above it.

# The spirit dragon (RnDragonSpirit), 2026-12-09

## What was built
- `js/boss/ronin-dragon.js` (its script tag is in index.html right after ronin-crane.js, ?v=0.97.0):
  - `KITS.rnDragon` (RN_DRAGON_KIT) is an East Asian ink-painting dragon, sculpted like the crane:
    - paper-white body (a whiter ramp with few greys, no surface noise) with ink-black scale edges curved toward the tail, and an ink ridge down the spine;
    - a mane of ink strokes, two per bone, streaming back and falling; small ink spines down the tail; a brush tuft of ink strokes at the tail tip;
    - a long head (drawn 1.3 times the body's scale): skull, cheeks, a long snout with a turned-up nose, ink nostrils, ink brow strokes, a hinged jaw with fangs, old-ivory antlers with two tines each, a mane off the skull, a beard, and whiskers that trail back along the neck and wave;
    - vermilion on the belly plates, inside the mouth and in the eyes (the eyes glow).
  - Its own skeleton:
    - a spine of 36 bones along where the head has been (like the serpent's);
    - a slow swimming wave runs from the neck to the tail, and the body never goes below its own thickness off the floor;
    - four legs on bones 4 (front) and 13 (hips), solved with two-bone IK: front elbows bend back, back knees forward;
    - the legs paddle, diagonal pairs together, faster the faster it swims (up to a limit); `grip` reaches them forward;
    - three hooked ink talons and a dew claw on each foot (a Japanese dragon), and an ink tuft at each elbow and knee.
  - `rnAuraDragon(J)` gives the crane-style ink aura. Strands come off the mane, ridge, head and tail tip; drips fall from the belly, talons, chin and tail tip. Its rate is turned down (amt 0.16): the long body otherwise buried itself in strands.
  - `RnDragonSpirit` has the same API as RnSerpentSpirit: `{from, dir, k, path(sp, t) -> {x, y, u, jaw, grip} | null, onPop}`, plus `hx/hy` for onPop, `gone` for the fx list, and `step(fx, dt)` / `draw(g)` / `ground(g)` (a soft shadow).
    - Writing in: the eyes light first, then the body is written nose to tail over `write` (0.5 s).
    - When the path ends, `onPop` fires. It then swims on along its heading, slowing (speed capped at 600), and goes back to ink tail-first over `fade` (0.55 s), with a dithered wet-ink edge. The eyes go last.
    - It is drawn exactly as it lies (yaw 0, never snapped to a facing), with the sprite's root at the body's middle. The box is sized to k and kept within the 360 px buffer.
- Call sites, one line each:
  - `ronin-live.js:209` (the "Dotting the Eyes" failure): `RnSerpentSpirit` became `RnDragonSpirit`. The path and timing are unchanged.
  - `ronin-scenes.js:358` (the poem lines): `new (kind === 'dragon' ? RnDragonSpirit : RnSerpentSpirit)(...)`. The serpent line is unchanged.
- Tools:
  - `tools/ronin/dragon.html`: shows facings (`?dirs=&k=&zoom=&on=head&noaura`) or a film (`?path=eight|line|wind&film=&every=&at=&end=`).
  - `tools/ronin/dragon-gif.py` makes GIFs from that page.
  - `tools/ronin/dragon-game.html` with `dragon-game.sh` shows the real game. It steps the game by hand until the dragon is out, then N more seconds, then freezes and draws exactly that moment. `game-shot.html` can't do this, because the game keeps running until the screenshot is taken.

## Pictures
- `tools/ronin/shots/dragon/sheet.png`: 8 facings at game scale (zoom 1 = the game's pixel size), k 2.4, with its aura.
- `tools/ronin/shots/dragon/heads.png`: head close-ups from 8 sides (zoom 2.5).
- `tools/ronin/shots/dragon/swim.gif` (1.4 MB): writing in, then swimming a figure of eight, then going back to ink tail-first.
- `tools/ronin/shots/dragon/game/dot-0.3.png` and `dot-0.7.png`: the real fight, 0.3 and 0.7 s into the dragon from the failed "Dotting the Eyes" (k 3).

## Verified
- `tools/ronin-fight.html`: ALL OK, 62 checks, 0 bad, errors 0. This includes "the dragon, failed".
- `bash tools/check.sh`: ALL OK, 139 checks.
  - An earlier run failed on `ICONS is not defined`, and one game shot crashed on `newWorn is not defined`. Both came from other helpers' files being edited at the same time.
  - A duplicate `RN_RISE` in ronin-shadow.js also broke the game briefly; it was gone on the next look.

## Uncertain / for later
- In the dot failure the dragon covers the whole path in 1.1 s (about 5000 units a second), so the camera only catches it in passing. At 0.3 s it is off screen; at 0.7 s it is right over him.
- The spirit is drawn in the fx `over` layer like the serpent, but in the 0.7 s shot the General appears in front of its body. This is the same layering as every spirit.
- The mane plus the aura's young thick tongues can read as fins in some frames.
- The user hasn't seen it yet. Look and colour choices to check with them:
  - vermilion only on the belly, mouth and eyes;
  - ivory antlers;
  - three talons;
  - head at 1.3 times the body's scale.

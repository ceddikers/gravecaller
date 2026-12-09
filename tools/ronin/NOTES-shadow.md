# The Ronin General's Arise and shadow (plan 19 section 11, step 12)

Built 2026-12-09. Not committed.

## Files
- New: `js/boss/ronin-shadow.js`.
- `index.html`: one script tag, `js/boss/ronin-shadow.js?v=0.97.0`. It goes after `sovereign.js` because the file adds to PAIRS (pair.js) and ASPECTS (aspects.js).
- `js/boss/ronin.js`: removed `noArise: true` and the comment above it. Nothing else changed.
- New test tools:
  - `tools/ronin/shadow.html`: the tests, plus `?shot=` / `?batch=` pictures.
  - `tools/ronin/shadow-test.sh`: prints the results.
  - `tools/ronin/shadow-shot.sh outdir "batch=..."`: saves the pictures.
- Screenshots: `tools/ronin/shots-shadow/`.

## What was added
The shadow's kind is **`rnGeneral`** (shown as "Ronin General"). It can't be `ronin`, because `KITS.ronin` is his body art and `Monster.kit = KITS[type]`; Vorn's shadow uses the same pattern (`vorn` / `demon`).

**SHADOW_DEFS.rnGeneral**
- cost 5, field 1, boss, big, from 'ronin'.

**KITS.rnGeneral**
- Stats: hp 900, r 28, speed 235, dmg 28, armor, heavy.
- Its gate is the Ink Temple.
- Body: his own body (RnBody) in form 2 with the blade out, playing his own movements. Events, stances, floor shadow animals and blade ink are stripped out.
- Ink: his ink kit (RnFx), drawn violet. Greys map to a violet ramp by how light they are, vermilion maps to bright violet, and alpha is kept.
- Face: stays hidden under the hat in violet-black. RN_face is wrapped so that when `K.shadow` is set it uses shadow colours.

**Moves**
- **Wing Cut** (idle): a cone 2.6 wide with reach 200, for 1.3x damage. Uses his 'wing' movement and an air stroke.
- **Crane Dive** (level 10): range 120-520. One shadow crane climbs out of the blade and dives on the marked spot 0.85 s after the flick. It hits a circle of radius 90 for 2.0x damage and 6 Stagger. The crane is part of the move, not a unit.
- **The Single Line** (signature): a lane 560 long and 60 wide ahead of him.
  - The cut deals 1.0x times the boost (3x) and 10 Stagger to the first enemy.
  - At 0.6 s the click bursts the line for 2.0x times the boost (6x).

**Trait Ink Thorns** (level 5)
- Each blow he lands writes a stroke 130 long across what it hit.
- 1 s later the stroke stands up as thorns for 0.5x his damage (lane 40 wide).

**Bond Crane from Below**
- A perfect dodge wells ink up under the attacker. 0.25 s later a crane bursts up out of it.
- Damage is 1.2 / 1.5 / 1.8 / 2.2 / 2.6x the hunter's attack (Common to Marshal), with 8 Stagger.
- At most every 7 / 6.5 / 6 / 5.5 / 5 s.

**Aspect**
- +20 / 25 / 30 / 40 / 50 max mana. Mana was the one kind no boss shadow had yet.

**Pair skill Ink and Seal**, 2.6 s
- He goes beside the mark (reach 460) and writes the character 木 round it in four floor strokes, one every 0.3 s from 0.12 s.
- Each stroke hits what it crosses for his damage x 1.2 x pair power, with 3 Stagger.
- The hunter leaps at 1.35 s (80 high) and lands at 1.75 s with a heavy attack. The seal stamps there and all four strokes stand up as thorns.
- Everything within 150 or on a stroke takes the hunter's attack x 7 x skill power x pair power, plus the shadow's damage x 3 x pair power. Both hits have 20 Stagger, kb 420 and tier 4.

**Arise (with resistance)**
- He rises out of a violet ink pool at the hat's spot, clipped at the floor line. The body sinks 160 below the floor when fully down.
- Each surge's warning plays a brush stroke at the hunter and writes a floor stroke toward him, stopping 70 short.
  - Held: the stroke dries where it lies.
  - Slipped: it runs on to his feet.
- Remembered (grudge): he starts 40% up.
- Free (refused): he turns his back and sinks into the ink, and the pool and strokes dry.
- His: he comes all the way up, kneels and holds out the sword hilt first ('xoffer'). A violet seal is stamped between them when he is claimed.
- Times:
  - Fight: claimed at k = top + 2.0, the scene ends at top + 3.8.
  - Willing: claimed at 5.2, the scene ends at 7.0.
- Consistent with the secret ending: only the hat is on the floor, and he rises from its spot.

## How it was checked
- `bash tools/ronin/shadow-test.sh` gives **ALL OK: 52 checks**:
  - Arise won, lost, held, willing and knows: each ends; the shadow is gained or a grudge is left; three strokes are written; he kneels and offers; he sinks when refused.
  - The shadow fights; Wing Cut and Crane Dive at level 12.
  - The signature is never picked on its own; the cut and burst both land.
  - Ink Thorns stands up, and does nothing below level 5.
  - No Crane Dive below level 10.
  - The bond hurts the attacker and its wait is right for the grade.
  - Pair skill: four strokes, the leap and the seal, hits on all 3 targets, ends cleanly, and the shadow fights on after.
  - Data and text checks, and the hub portrait builds.
  - No console errors.
- `bash tools/check.sh` gives ALL OK (139 checks). `tools/ronin-fight.html` still gives ALL OK (62 checks).
- Screenshots, looked at:
  - `01-dirs-rest`, `02-dirs-wing`, `03-dirs-line`, `04-dirs-walk`, `05-dirs-cranes`, `06-dirs-write`, `07-dirs-offer`: all 8 facings. The face is hidden under the hat at every angle.
  - `10`-`19`: Arise stages.
  - `20`-`30`: moves, signature, pair skill, bond, trait and offer.

## Left undone / to know
- **From behind, the blade is hidden in his rest pose** (facings up and up-left). This is his own rest2 pose, the same as the boss's. Every movement shows the blade from every facing.
- The shadow-flame tongues run along the blade too; this is the stock shadow look.
- **Bug in arise.js, not fixed (not my file):** `fixArise` deletes grudge entries whose id isn't in BOSSES. Grudges for 'vorn', 'twinHale', 'twinHollow' and now 'rnGeneral' are wiped on every load, so their GRUDGE bonus never carries over. A fix would check `SHADOW_DEFS[id]` as well.
- Not added: a changelog entry (not mine to edit), talk lines, and a job-kin power (js/jobs/powers.js has one for Vorn).

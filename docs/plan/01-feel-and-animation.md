# 01 · Feel, animation and look

How to make the game stop feeling stiff. Read `00-README.md` first. For the rules the game ended up with, see the
shared sprite library: `C:\Users\Cedef\OneDrive\Documents\sprite-library\GUIDE.md` (sprites, motion, effects) and `DESIGN-PHILOSOPHY.md` (the reasons).
Effect pictures, frame by frame, are in `vfx\sheets\`.

Much of this comes from techniques already proven in Chalice (`Documents\newtry\newtry1\game`), the
user's earlier action game. Where a number is quoted "from Chalice" it was read from that code. Port
the maths into fresh modules; do not port its classes, which are tangled with co-op networking.

---

## 1. Why the current build feels stiff

Specific causes in the code as it stands:

| Cause | Where | Effect |
|---|---|---|
| The player is one rigid shape. Only the legs swing and the blade rotates around a fixed hand | `js/art.js` `drawPlayer` | No weight shift, no shoulders, no arms: the sword moves, the person does not |
| Attacks lock movement | `js/entities.js` `Player.update`, state `attack` | "You're stuck" |
| Poses snap. There is no blending between idle, attack and dash | whole player state machine | Every transition pops |
| No anticipation or follow-through. A light attack is a blade sweeping a constant arc | `updateAttack` | Hits have no wind-up to read and no settle afterwards |
| Light 1 and light 2 are the same motion mirrored | `LIGHTS` table | The chain has no rhythm |
| Wolves slide. Leg swing is a sine wave unrelated to ground speed | `drawWolf`, `phase` | Feet skate |
| Enemies do not react to hits beyond a white flash and a shove | `Wolf.takeHit` | Hits feel like they pass through |
| The boss has two pose numbers (crouch, jaw) | `Ashfang.draw` | Every move looks like the same wolf, lower |
| Facing flips instantly left or right | `fx` | Turning has no motion |
| Hit tests are circles but telegraphs are drawn as flattened ellipses | `tellCircle` vs `hitCircle` | What is drawn is not exactly what hits. This is a correctness bug, fix it first |

---

## 2. Target

A player watching ten seconds of combat should see:

- A body that leans into every start, stop and swing.
- Feet that plant and step, never slide.
- Every attack as three beats: gather, strike, settle.
- Cloth and hair arriving late.
- Enemies that buckle, stumble, fly and fall differently depending on what hit them.
- No frame where a pose changes without motion between.

---

## 3. Space and projection

Adopt Chalice's 2.5D model so bodies have real depth and any facing works.

- An entity's position is a point on the ground. Each body joint is an offset from it in three local
  axes: `fwd`, `side`, `up`.
- Screen position: `sx = x + wx`, `sy = y + wy × TILT − up`, with `TILT = 0.62`, where `(wx, wy)` is the
  joint's `fwd/side` offset rotated by the body's facing angle.
- **All gameplay distances and angles are measured on the ground**, which means dividing screen `dy` by
  `TILT`. Provide `gdist(a, b)` and `gangle(a, b)` and use them everywhere. A circle on the ground is
  then exactly the ellipse the telegraph draws. Ranges in the design files are ground units.
- Facing is a full 360° angle that turns toward its goal at a capped rate (Chalice uses 9.5 rad/s for
  the player), never a left/right flip.

---

## 4. The biped rig

One rig serves the player, the Bell Warden, the Twin Executioners, Vael and the Architect, with
different proportions and painters.

### 4.1 Joints

`pelvis, chest, neck, head, shoulderL/R, elbowL/R, handL/R, hipL/R, kneeL/R, footL/R, weaponGrip,
weaponTip`. The off hand and the weapon tip are first-class joints.

### 4.2 Channels, not keyframed bones

Each state writes a small set of **named channels**, and the joints are solved from them:

| Channel | Meaning |
|---|---|
| `crouch` | pelvis height drop |
| `torsoYaw` | twist of the chest against the hips |
| `leanFwd`, `leanSide` | whole-torso lean |
| `headPitch`, `headYaw` | head, usually looking at the target |
| `handR`, `handL` | hand targets `{fwd, side, up}` |
| `tip` | weapon tip target `{fwd, side, up}` relative to the hand |
| `footL`, `footR` | optional foot overrides for kicks, lunges and landings |
| `spin` | extra whole-body rotation for spin attacks |

Solve order: pelvis and chest from crouch and leans; shoulders from chest and `torsoYaw`; elbows by
two-bone IK from shoulder to hand; hips from pelvis; knees by two-bone IK with a pole vector from hip
to foot.

### 4.3 Feet are real points on the ground

- Each foot is a world position. It stays planted until the body has moved far enough, then steps to a
  spot ahead of the body along the velocity, with a lift curve.
- Stride length and step time follow actual ground speed, so feet never skate. (Chalice measured feet
  sliding at 60% of body speed before this was fixed and about 30% after; aim for under 15%.)
- Attacks with a step-in drive the lead foot on a smoothstep to its landing spot.
- Each footfall kicks the pelvis spring (below) and can spawn dust.

### 4.4 Upper and lower body are separate layers

This is what makes moving while attacking look right.

- **Lower layer**: the locomotion system above, always running, driven by real velocity. It handles
  forward, backward and strafing gaits relative to the facing.
- **Upper layer**: the action clip (attack, skill, hurt), writing chest, arm, head and weapon channels.
- The chest may twist up to 70° away from the hips. Past that, the feet re-plant to face the new way.
- Additive layers on top: breathing at rest, a flinch impulse when hit, look-at for the head.
- During a smash's active part the lower layer is overridden by the clip (the planted, committed frame).

### 4.5 Smoothing: nothing ever snaps

Every channel chases its target with `value += (target − value) × (1 − exp(−k × dt))`.

- Limbs `k = 24`, body `k = 15` (Chalice's shipped values).
- The weapon tip is smoothed in polar form around the hand, so a swing sweeps around the body instead
  of cutting through it.
- Strikes stay fast because the strike beat raises `k` (to about 60) for its few frames, then drops back
  so the settle is soft.
- Reset the smoothing after any gap over 250 ms (pause, tab switch).

### 4.6 Secondary motion

- **Coat tails, scarf, hair**: chains of nodes that follow their anchor with velocity lag and sway, with
  a hard limit on segment length. They trail in a dash, wrap in a spin and settle a beat after the body.
- **Springs** on the pelvis and shoulders (Chalice: stiffness 125 / damping 16 and 95 / 13), kicked by
  footfalls, landings and hits.
- **Squash and stretch**: a landing squashes the root to 85% height for 60 ms; a leap's take-off
  stretches it to 108%.

### 4.7 Parts and draw order

The body is drawn by separate painters (cloak, each leg, waist, torso, each arm, head, weapon). Each
frame they are sorted by their joint's depth so the near arm draws over the torso and the far arm under
it. One fixed rule: the blade never covers the face.

### 4.8 Build

Characters must not be thin. The player is a heroic adult build: broad shoulders and chest, thick limbs,
a coat with volume. On screen the player stands about 96 px tall at normal zoom (currently about 70).
Bosses are drawn with heavier proportions still, and lean characters are lean people, not lines.

---

## 5. How an attack is animated

### 5.1 Three beats, timed back from the hit

Timing is fixed in seconds before the hit lands, not as a fraction of the clip, so every attack lands
on the frame the game says it does.

| Beat | Lights | Smashes | What the body does |
|---|---|---|---|
| Gather | 50–90 ms | 150–300 ms | Weight goes to the back foot, the chest winds away from the target, the weapon draws back, the head stays on the target |
| Held beat | none | 30–60 ms | A tremor of strain at full coil, for heavy moves only |
| Strike | 50–80 ms | 80–110 ms | Hips fire first, then chest, then arm, then blade. The smear appears. The lead foot lands |
| Follow-through | 60–100 ms | 150–200 ms | The blade overshoots the line; the chest keeps turning; the coat catches up |
| Settle | rest of recovery | rest of recovery | Back toward guard. This is the part a cancel cuts short |

Weapon curve (from Emberfall's `draw-util.js`): wind from 0 to +1 over the first 30%, snap to −1.2 by
55%, ease back to 0.

### 5.2 Every attack gets its own silhouette

Each light, each finisher and each skill has a distinct strike pose that could be recognised as a
still frame. The motion notes in `02-combat-and-skills.md` section 3 describe them. A pose list to
author for the longsword alone: guard, four light gathers and strikes, five finisher gathers and
strikes, dash, Riposte, hurt, knockdown, get-up, Arise command (arm thrown out, palm up), Domain cast.

### 5.3 Smears, trails and impact frames

- **Smear**: keep the weapon tip's samples for 110 ms. When the tip has travelled more than 46 px, fill
  a crescent between the trail and a line 42% down the blade (Chalice's values). The crescent has a
  hard bright edge and a tapered tail; it is a shape, not a glow.
- **Afterimages** on dashes and blinks: at most one per 45 ms.
- **Impact star**: a 0.17 s star with speed lines at the contact point, sized by hit power; at most one
  per 55 ms.
- **Impact frame** for the biggest hits: one frame where the target is pure white on a darkened screen,
  then an edge-of-screen rim pulse for 0.1 s.

### 5.4 Hit weight tiers

| Tier | Used for | Hit-stop | Shake | Zoom punch | Target reaction |
|---|---|---|---|---|---|
| 1 | lights | 35 ms | 2 px | none | flinch |
| 2 | light 3–4, small skills | 55 ms | 5 px | none | stumble back a step |
| 3 | 0–2 pip finishers | 80 ms | 9 px | 0.03 | launch or knock back |
| 4 | Gravebreaker, Riposte, big skills | 120 ms | 16 px | 0.06 | knockdown; impact frame |
| 5 | counter, part break, stagger break | 180 ms | 22 px | 0.09 | boss recoil pose; impact frame |
| 6 | boss kill | 300 ms then 1.6 s slow motion | 26 px | 0.12 | death staging |

- Hit-stop freezes the simulation while the camera and effects keep running.
- Zoom punch is a spring (stiffness 110, damping 14), not a jump.
- Shake is a random offset each frame with linear decay over 0.18–0.7 s.
- Bosses also get a local 0.06 s stutter on every hit, so even lights register on a huge body.

### 5.5 Enemies react

| Reaction | Trigger | Animation |
|---|---|---|
| Flinch | tier 1 | additive: head and chest jerk away 120 ms, spring back |
| Stumble | tier 2 | one or two recovery steps backward, feet planting |
| Launch | Rising Fang and launchers on small enemies | body leaves the ground, limbs trail, lands in a heap |
| Knockdown | tier 4 | thrown down along the hit direction, slide with dust, get-up clip |
| Death | health 0 | chosen by the killing hit: crumple, thrown, or cut down mid-lunge; then dissolve into shade |
| Boss recoil | counter, part break | a unique recoil pose per boss, never a borrowed one |

---

## 6. Creature rigs

All use the same channels-and-chase system. Each needs what makes its kind of body feel alive.

| Rig | Used by | Key behaviour |
|---|---|---|
| Quadruped | wolves, Ashfang | A spine of 4–5 points; front and hind leg pairs with two-bone IK; walk, trot and gallop chosen by speed with the right footfall order; the spine bunches and stretches in a gallop; head tracks the target independently; tail as a node chain; ears and hackles react |
| Heavy biped | Bell Warden, Hale | The biped rig with slow `k`, deep coils (wind-up peak up to 1.6× for giants), a visible strain tremor at the held beat, and landings that dip and shudder |
| Spider | Matron Silk | Eight legs, each placed by IK on its own step timer in alternating groups of four; the body bobs and tilts toward the planted legs; legs reach for walls and web lines |
| Colossus parts | Forge Colossus | Hands are separate entities with their own rigs; the head and chest are on the back wall; arms are IK chains from fixed shoulders to wherever the hands are |
| Duelist | Vael | The player's rig and clips with his own timing: slower gather, faster strike |
| Wyvern | Ixa | Two legs, wings as two-bone arms with a membrane drawn between; banking in turns; wing-beat drives body bob; a long neck and tail as node chains |
| Floater | Lantern Saint | A torso with long arms over a robe that is entirely node chains; drifts with lag; the lantern swings on its own pendulum |
| Serpent | Nhal | A chain of 30–40 segments following the head's path; coils are placed by the fight script; scales catch a single light direction |
| Construct | The Architect | Geometric plates orbiting a core; the plates snap between arrangements for each move, then a biped form inside for the last act |

Each boss's moves each get their own start-up pose, their own sound and their own cue, at a speed
different from that boss's other moves. No two moves on a boss share a wind-up.

---

## 7. Look

### 7.1 Direction to pilot

The first slice used flat black silhouettes with additive glow. It reads as a prototype. Two candidate
directions, to be shown side by side on a showcase page before any are built out:

- **A. Ink and ember.** Dark, cel-shaded bodies in two or three flat tones (deep navy base, a lit plane,
  one rim light), a bold outline, and glow kept to accents: eyes, blade edge, runes.
- **B. Full cel anime.** Fully coloured characters with flat colour and bold lines; glow only on magic.

The user picks one from the showcase (player at rest, player mid-swing, Ashfang at rest). Either way:

- Whole-body outline and shading are done per character on a small offscreen layer: draw the parts,
  build a body mask, stamp a tinted copy at eight offsets for the outline, then bake shade and rim in
  with `source-atop` so the light never touches the weapon. This is the approach Chalice shipped.
- **Never** use `ctx.filter` or `shadowBlur` for this. In Chalice `ctx.filter` cost seconds per frame
  on a software-rendered canvas and `shadowBlur` was one of the slowest operations.
- One light direction for the whole scene. A body reads as one silhouette.

### 7.2 Effects

Rules carried over from earlier projects:

- **Reference first.** Before designing how any effect looks (slashes, shadow flame, lightning, fire,
  impacts), gather one to three reference images, either from the user or looked up, and name the
  traits being copied. Do not invent a style blind.
- Flat, hard-edged shapes with glow only at the core. Avoid particle soup, bloom everywhere and thin
  neon lines.
- **Shadow power is drawn as black flame tongues** with a violet-blue edge, in the anime style used for
  fire in Chalice (`flame_art.js`), not as soft glowing blobs. This is the game's signature effect: it
  rises from shadows, wraps the blade in the Domain and climbs a corpse during Arise.
- Each boss move is briefed as three panels before it is drawn:
  1. **Warning**: the floor mark plus the body tell. The most important frame; it must read at a glance
     as that move and no other.
  2. **Impact**: a hot pale core, a saturated mid colour, dark inky edges. Heavier than any player effect.
  3. **Aftermath**: what stays on the floor for a few seconds and changes where it is safe to stand.
- A dimmed room keeps every telegraph at full brightness.

### 7.3 Interface

- The blue System window fits the genre; keep it, but refine it: hairline frames, one accent colour,
  no stacked glows, square corners.
- Tooltips are in-game elements with exact numbers and the formula.
- Floating words for mechanics ("ENRAGED", "OPENING", "STAGGERED") are removed. State is shown by the
  boss's body, the room, sound and gauges. Damage numbers stay, and stay small.

---

## 8. Camera and staging

- Follow with a lerp of `dt × 7.5` and a cursor lead of about 42 px horizontally and 28 px vertically.
- Zoom punch and shake as in section 5.4.
- **Staging tools** every boss script can call:
  - `stage.letterbox(on)`: cinematic bars.
  - `stage.focus(target, zoom, seconds)`: lean the camera toward something without taking control away.
  - `stage.hold(seconds)`: the held beat. Nothing on the floor, sound drops out.
  - `stage.birdsEye(on)`: pull up and out to show the whole arena while the player keeps control.
  - `stage.dim(amount)`: darken the room; telegraphs stay bright.
  - `stage.cutTo(target, seconds)`: a short true cutscene for whole-arena changes.
- Big moments take 2–4 seconds and follow one shape: a build-up the player can see, one held beat of
  stillness, then the release. They never pop in.

---

## 9. Sound

- Every attack, skill, enemy and event has its own sound. Every boss move has its own wind-up sound,
  distinct from that boss's other moves, so fights can be read by ear.
- Keep synthesised sound for now (generated samples were tried in Chalice and shelved). Improve it by
  layering: a body (low thump), a texture (noise sweep) and a transient (click) per impact tier.
- Music: one track per gate built from layers that the fight script fades in by act, and that drop out
  entirely for a held beat.

---

## 10. Tools to build alongside

- **`showcase.html`**: every rig and clip on a turntable, with a scrubber, slow motion, onion-skin of
  the previous frames, and toggles for smoothing, outline and effects so before and after can be
  compared. The art direction pilot lives here.
- **Boss lab**: start any boss at any act with invulnerability, a move picker and a timeline readout.
- **Manual stepping**: the built-in browser throttles animation frames while its pane is hidden, so the
  loop needs a `?step` mode that advances on a timer for automated checks.

---

## 11. Performance budget

- 60 frames per second with the player, eight shadows, twelve enemies and a boss on screen.
- The outline pass is roughly fifteen full-box image draws per character per frame; measure it. If it
  costs more than 3 ms in a full fight, give small enemies a cheaper two-stamp outline.
- Particles capped at 1,400. Effects rate-limited at the source.
- Arena floors pre-rendered once per room, as now.

---

## 12. "Not stiff" checklist

Use this to judge the first milestone:

1. Hold W and left click: the character keeps walking, slower, and the legs keep stepping under the swings.
2. Stop moving suddenly: the body leans back, the coat swings forward, then settles.
3. Circle the cursor around the character at rest: the chest turns first, then the feet re-plant.
4. Freeze any frame of any attack: it is a readable pose, different from every other attack.
5. Watch the feet during a run: no visible sliding.
6. Hit a wolf with a light, then a finisher: two clearly different reactions.
7. Dash through a swing: afterimages, coat streaming, a skid and dust at the end.
8. Nothing on screen changes pose in a single frame.

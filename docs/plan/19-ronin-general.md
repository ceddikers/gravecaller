# 19 · The Ronin General (first B-rank gate boss)

The user picked him on 2026-12-08. He is a samurai warlord with a sealed and a released form, the Ichigo Bankai pose,
outfit changes, and stances that fill his blade with ink and send spirit animals out of it. The working name in code is
`ronin` until the user picks a name (section 12).

**Plan first, then build** (user, 2026-12-08). Nothing in sections 4 to 11 gets built until the user has read this.

The scenes are in `SPOILERS-ronin-general.md`, sealed like the other bosses' scenes: his entrance, the release, the last
act, the ending and his Arise. Don't show them to the user unless they ask to read them.

**Status, 2026-12-09:** the whole fight is built and in the game (not committed, not pushed). The user said on 2026-12-08
"get the whole fight made" and went to sleep. The code moved from `tools/ronin/rn-*.js` to `js/boss/ronin-*.js` (the test
pages in tools/ronin load it from there). Play it with `?lab=ronin`, or open the Ink Temple at B rank. See step 12 of
section 11 for what is still missing.

---

## 1. Where he sits in the game

- **The first B-rank gate boss.** It's the first gate after the Archmage's promotion, level 21 (to be checked against
  the XP curve). Jobs only: there's no plain hunter from C rank on (`jobs-only-after-c-rank`).
- **Three floors before him,** like every gate: their own maps, hall waves, hazards and boons. His gate's floors are in
  section 4.
- **Shadows fight with you** and potions work as usual. He uses gate-boss numbers for level 21.
- **Harder than Vorn.** He's the start of a new rank, so he can't be a step down from the last C-rank boss.
- **Length:** 6 to 7 minutes. Two forms plus a last act:
  - form 1 runs from 100% to 60%;
  - form 2 runs from 60% to 15%;
  - the last act runs from 15% to his death.
- **Raid mechanics** (from B rank on, `raid-mechanics-b-rank`): one per form plus one in the last act, with the rules in
  plan 18 §5e. They are health-gated, have a clock you can see in the world, use no text, can always be done solo, cost a
  huge hit on Normal, and end the run on Red.
- **Rewards, as with every gate boss:**
  - part breaks for crafting;
  - a link skill;
  - an Arise scene with resistance, and his shadow;
  - a socket;
  - a lost party;
  - Bestiary entries;
  - a Red version once he has been played.
- **Every boss rule applies:**
  - range tags (close, mid, far);
  - a greed list;
  - `BLUE_NOW` on counter moves;
  - knockdown tags;
  - warnings that fill their shapes;
  - moves that end beside or past the hunter, not inside;
  - `par: [fast, slow]`;
  - his own sounds, music and arena from the start (rule 17).

## 2. The idea

**"What he writes is the attack."** He fights like a calligrapher. The sword is his brush, and every move writes ink onto
the floor or into the air. **The ink stays and is read back later.** Strokes he writes now become thorns, bursts or spirits
a moment later, when he seals them.

**His seal is the trigger.** A finished piece of writing gets his vermilion seal: a square red stamp that presses into
the ink 0.4 s before it goes off. This is the one picture nobody else in the game has (DESIGN-PHILOSOPHY §5, point 3),
and it's how the fight is read:
- **Wet, glossy black ink** with a highlight on it is still live and will act.
- **Grey, dry ink** is dead and safe to stand on.
- **The red seal** means "now". It's the last warning, never the first.

**Form 2 adds stances.** His released form fills the blade with ink in one of four stances (tiger, crane, serpent,
dragon). Each stance sends out its own spirit animal. **The spirits are abilities, not units** (user rule, 2026-12-08):
- they have no health and can't be hit or targeted;
- only the move's own warning does damage;
- each one fades in from the head back, acts, and bursts into ink.

**How you tell his stance:** **his shadow on the floor takes the animal's shape** (a tiger's, a crane's, a serpent's or a
dragon's) a full second before the first move of that stance. You can read it from all 8 sides, and it needs no text.

## 3. His look (in tools/ronin, approved changes so far)

- **Both forms:**
  - The straw kasa hat stays on the whole fight, and **the face is never shown** (user rule). Under the brim there is
    only shadow, in every scene, including the last act and the ending.
  - Droopy robes like Jin from Samurai Champloo: hanging cloth sleeves and baggy hakama (user, 2026-12-08).
  - Palette: ink, paper and vermilion.
- **Form 1 (sealed):** one big sode shoulder plate, and a nodachi bound in cloth. The bound sword is the brush, and its
  tip is wrapped cloth that carries ink.
- **Form 2 (released):**
  - a black coat with tails;
  - a bare right arm covered in ink tattoos;
  - loose hair below the hat;
  - a black blade with a white edge;
  - the Bankai pose (user's request).
- **Spirit animals:** sculpted and realistic like the game's wolves (`rn-tiger.js` is the model). They are pale grey and
  paper white, with black ink only in the stripes, markings and outline, and a vermilion eye. They are never flat brush
  shapes: the user said the first brush tiger "looks stupid".

## 4. The place

**Form 1: the calligraphy school's courtyard.** A real room built into the architecture (`integrated-rooms`):
- A walled mountain temple court with a covered walkway and paper screens on three sides.
- A huge hanging scroll on the back wall, blank.
- **The floor is pale raked gravel.** Black ink has to read against it, so the floor must be light (a dark floor makes
  black ink invisible, and it's the rule for dark bosses anyway). His strokes cut through the raked lines as well as
  staining them.
- Stone ink wells sunk in the gravel at the corners, a bamboo water spout, and pines outside the wall.
- Light: overcast and soft, cool paper-white, and vermilion only in the seal and the temple's lacquered posts.

**Form 2: the ink-wash domain.** This is the proposal from 2026-12-08, not yet approved:
- a paper sky;
- ink mountains in grey washes;
- a field of planted swords.

There's no red sky (Vorn has that). How the courtyard becomes the domain is in the spoilers file. The domain floor is
paper, so ink still reads on it.

**His gate's three floors** (to be designed with the user; first ideas):
- Floor 1: the temple's outer stairs.
- Floor 2: the scriptorium, with drying racks of hanging scrolls (a hazard: ink-soaked scrolls drip, and their blots
  are live for a few seconds).
- Floor 3: the sword garden.

The monsters are his students and ink spirits (new designs, each on its own skeleton).

## 5. The ink kit (effects), redone

The user said the ink from the swing could be better (2026-12-08). Right now it's a black arc that is the same width all
along, with a thin red line. Every ink effect is redone to this standard before more moves are built.

### 5a. Ink is pixel art too

- Whole pixels, see-through only in fixed quarter steps, no smooth fades, no additive glow. Only light stays soft.
- **Four tones for ink:**

  | Tone | Colour |
  |---|---|
  | wet black | `#0b0a0e` |
  | body | `#1d1b23` |
  | wash | `#4a4752` |
  | glint | `#8a8794` |

  The glint is used only on wet heads and runs.
- **Vermilion** (`#c42e24`, dark `#6a1414`) is used only for:
  - the seal;
  - flecks of red mixed into form 2's ink (like cinnabar ink);
  - the spirits' eyes.

  It is never a neon line.
- Ink has no outline: ink is already the dark. On the domain's paper floor, a stroke gets a one-pixel shadow under it
  for depth.
- **Every effect has a cause you can see.** Ink comes off the blade where the blade is. Drips fall from strokes hanging in
  the air and leave blots right under them. A wash spreads from where the ink landed.

### 5b. A brushstroke, start to finish (the swing's ink)

Every stroke, in the air or on the floor, follows the blade's real path (sampled each frame, as `rnTrace` does now). It
has five parts:

1. **The press.** Where the stroke starts, the brush lands. It's a blunt, round, heavy blot, a little wider than the
   stroke, with a glint on its wet top edge.
2. **The body.** Its width follows the blade's speed:
   - **slow is thick and wet:** solid black with the glint along one edge;
   - **fast is thin and dry:** the stroke breaks into 3 to 5 bristle tracks with paper showing between them (flying
     white, *hihaku*). The tracks split apart and rejoin along the stroke, each a slightly different length.
3. **The lift.** The stroke ends in one of two ways:
   - a tapering point where the brush lifted slowly;
   - a hard flick that throws 6 to 12 drops off along the line of the stroke, each with a short tail.
4. **The hang** (for strokes in the air). The stroke holds still for a beat. Then ink runs down from its underside in
   2 to 4 drips, which fall to the floor and leave blots right under it. That ties the air to the floor and gives each
   blot a cause.
5. **The drying.**
   - Wet black turns to body tone from the edges inward over 0.5 s, then to wash grey, then flakes away as small dark
     flakes that drift down and settle.
   - It is never faded out with transparency.
   - Dry, grey ink on the floor stays for 6 seconds as a mark of what he wrote, harmless. That is the "dead ink"
     reading from section 2.

### 5c. The other ink effects

- **Wash:** ink spreading in the floor.
  - A wet heart with a glint, a grey bleed round it, a darker tide line at its edge, and feathered fingers where it runs
    along the raked lines of the gravel.
  - It grows fast, then slows.
  - This is today's `rnWashDraw`, kept, with the gravel fingers added.
- **Splash:** flicked drops.
  - Each drop flies in a real arc and leaves a short tail.
  - Where it lands it leaves a blot, with a few smaller blots past it in the direction it was flying.
- **Thorns:** ink standing up out of a stroke.
  - Each thorn rises with a wet glint on its leading edge and leans along the stroke. They vary in height and spacing,
    never evenly spaced like a hedge.
  - Dark at the base, with paper-white edge light on the side the light comes from, so they read against dark ink.
  - The ones filmed so far were too low in contrast.
- **The seal stamp:**
  - A square vermilion stamp (8×8 art pixels on the small ones, 24×24 on the big ones) with carved, rough-edged
    marks. The marks are abstract, not real characters, so they never read as text.
  - It presses down in 3 frames: the outline, the fill, then a darker squash at the edges.
  - A dull wooden *clack* plays with it.
  - 0.4 s after it lands, the ink it marks goes off.
- **Spirit summons** (approved with the tiger):
  - The eye lights first, then the body fills in from the head back, behind a soft edge of dithered wet ink.
  - On the hit it bursts: drops flung out from every part of its body, brushstrokes thrown out across the floor, a ring
    of thorns, and a short screen shake.
- **Paper scraps:** small torn paper flakes that turn and drift. They're for cuts through his hanging scrolls and screens,
  and for the domain.
- **Form 2's ink, by stance:** the same black ink, with one change per stance:

  | Stance | Change to the ink |
  |---|---|
  | Tiger | heavy, wet, short strokes with claw-split tails |
  | Crane | long, dry, feathered strokes; drops become small white feathers |
  | Serpent | one unbroken line that never lifts |
  | Dragon | cinnabar red mixed into the black, so its strokes have red cores |

### 5d. How it's drawn in code

Ink is drawn in code at true art-pixel size and written into the effects layer. It's never drawn with smooth canvas
paths. It's partly made by rules and partly drawn by hand, because rules alone look machine-made and hand-drawn shapes
alone can't follow the blade.

1. **A brush made of bristles.** A stroke is 3 to 7 bristles laid side by side across the brush's width, each following
   the blade's sampled path.
   - Each bristle carries its own ink load, which runs down with distance and speed.
   - When a bristle runs dry, it skips pixels where the paper's grain is high.
   - That gives flying white on its own, in the right places (fast, late in a stroke) and never evenly spaced.
   - This is the classic "hairy brush" method from computer painting.
2. **The width comes from pressure.** At each point along the path, pressure is set by how far into the stroke it is
   (heavy at the press, light at the lift) and by the blade's speed. The bristles spread apart under pressure and close
   together as it lifts.
3. **Hand-drawn pieces at the ends.** The press heads, flick ends, blot shapes, thorn shapes and the seal's marks are a
   small library of shapes drawn pixel by pixel in code (like the hand-placed pixels on the hunter). Each is stamped where
   the rules call for it, turned to the stroke's angle and picked by a hash, so no two look the same.
4. **Wet and dry per pixel.** Every ink pixel keeps two values: how much ink is there, and how wet it is.
   - **The colour** comes from those two, cut to the 4 tones.
   - **The glint** goes on wet pixels whose edge faces the light. The edge direction comes from the ink's own outline.
   - **The tide line** is darker ink on pixels at the edge of a wash.
   - **Drying** runs from the edges inward. Dry pixels step down the tones, and the last ones leave as flakes, one
     particle each.
5. **Washes spread over a grain.** A wash spreads pixel by pixel to its neighbours, faster along a fixed grain: the raked
   lines of the gravel, or the paper's fibres. Pigment piles up at the front where it stops, which makes the tide line.
6. **Partial cover is dithered in a fixed pattern** that belongs to the stroke, so nothing shimmers from frame to frame.
   Everything uses hash noise, never `Math.random`.
7. **Speed.** Each stroke keeps its own small buffer and is only redrawn when it changes. Drying steps at 12 frames a
   second.
8. **An ink lab page** (`tools/ronin/ink.html`) draws strokes from recorded blade paths. It puts every effect side by
   side with the reference pictures, at true size and at 3×, so the look is judged before it goes into any move.

**Reference pictures help.** The tiger only came good once the user sent reference sprites. The same prompt set for the
ink (strokes, washes, splatter, thorns, the seal, drying) gives the lab something to match. The prompts were given to the
user on 2026-12-08.

### 5e. How it's checked

- A sheet of every effect, frame by frame, at true pixel size, like the `sprite-library/vfx/sheets` sheets.
- Each moving effect is checked from all 8 facings.
- No effect strobes, pops or pulses in time with another.

## 6. Form 1 moves: the calligrapher (100% to 60%)

The bound sword is a brush. Each move writes first and hurts second. Most moves leave dry marks that tell you what just
happened. The four moves already filmed are kept and redone with the new kit.

Each entry lists its range and what it answers, then how it plays. Damage comes only from the warnings and the seal.

1. **Ink Stride** *(far; answers a hunter who keeps their distance)*
   - He trails the bound sword's tip on the floor behind him, then crosses the room in one low rush. The tip writes a
     long wet stroke.
   - He stops and turns. The seal presses into the stroke, and it stands up as a row of thorns.
   - Dodge the rush, then get off the line. *(Built; redo the stroke and thorns.)*
2. **The Single Line** *(mid; a counter)*
   - A long wait with his hand at his hip, then the cut is over before you see it: one black line hangs in the air across
     the room.
   - It bursts when he clicks the sword home. The draw has a blue counter window (`BLUE_NOW`), so a perfect counter cuts
     the line before it's sealed.
   - *(Built; redo the pose, which barely reads yet.)*
3. **The Planted Brush** *(close or bunched up)*
   - Both hands, point down. He jumps and drives the sword into the floor.
   - A bloom of ink spreads out round it, eight strokes are written out from it one after another, and they stand up as
     thorns.
   - *(Built; the jump and the plunge need more weight: a higher jump, a held beat at the top, gravel thrown up.)*
4. **Flicked Ink** *(mid; answers standing in front of him)* (filmed)
   - He snaps the sword in a short half circle, and a fan of drops spatters the gravel in a cone, each drop a small
     blot.
   - A beat later, the seal stamps the middle of the fan and every blot bursts at once.
   - The gaps between the blots are safe, and they're different every time.
5. **Grinding the Ink** *(close; a greed answer)* (filmed)
   - When the hunter stays close and keeps hitting, he grinds the sword's tip in circles in the gravel at his feet. A wet
     pool grows round him.
   - Then he rips the sword up in a rising spiral, and the pool goes up as a ring of ink.
   - Safe outside the ring, or right against his feet in the eye of the spiral.
6. **The Hanging Scroll** *(far; a wall to get through)* (replaced by The Blank Scroll, number 13)
   - He swings wide and level, and a long stroke at chest height unrolls across the room and drifts toward the hunter.
   - It's written fast, so parts of it are dry-brush: **the bands of flying white are the gaps you can dash through.**
     The kit's dry-brush look is the mechanic: you read where the brush ran dry.
7. **Seal Behind** *(behind; answers a hunter at his back)* (filmed)
   - Without turning, he jams the sword's pommel back into the gravel behind him.
   - A big seal stamps there, and the ink it presses bursts in a short cone behind him.
   - It's fast, and its warning shows from the moment his elbow goes back.
8. **Ink Rain** *(far; follows the hunter)* (filmed)
   - He throws ink straight up with one big rising swing.
   - It falls as drops over 2 s, landing where the hunter is and was. Each drop is a small circle that fills before it
     lands.
   - You have to keep moving, but not in a straight line.
9. **The Eight Strokes** *(showpiece of form 1, from 80%)* (filmed: the character for "eternity", whose eight strokes are the eight basic strokes)
   - He writes one giant character across the whole courtyard: eight strokes, one after another, each a lane drawn
     before it lands. He dashes between strokes, so the order is a fixed dance you can learn.
   - Then the seal: every stroke stands up as thorns at once, and the gaps between strokes are where you live.
   - The eight are the eight basic brushstrokes: dot, level, upright, hook, rise, sweep left, short sweep, sweep right.
10. **Combos** (chains show the next strike only, rule 7) (filmed; the second move starts from wherever the first left him):
    - Ink Stride into The Single Line;
    - Flicked Ink into The Planted Brush;
    - The Blank Scroll into Ink Rain.

### 6b. Shock moves: the court is part of his writing

The user asked for moves that shock the player (2026-12-08). Each one breaks a rule the player has picked up from the
moves above: that he stays on the floor, that the room is only a room, and that their own body is safe. Each stays fair:
the warning is the exact shape that hits, and it holds until it lands. Films are in `tools/ronin/shots/shock`, and the
code is in `tools/ronin/rn-shock.js`.

11. **The Ink Well** *(far; answers a hunter who keeps their distance)* (filmed)
    - He sets the bound sword point down at his feet, like a brush in an inkstone. Ink floods out round him, and he
      **sinks straight down into it**, upright and still. His hat goes under last, and the ink closes over him in rings.
    - For a moment the court is empty.
    - Then the well nearest the hunter heaves: its water swells up into a black dome under a red circle. He comes up out
      of it in a rising cut, and a column of ink goes up with him.
    - The column falls back round the well as a ring (a red band). The middle, right beside him, is safe.
12. **The Raked Garden** *(answers standing to either side of him)* (filmed)
    - One rush straight across the grooves of the raked gravel, the sword's point dragging.
    - Every fourth groove he crosses drinks the ink and carries it to both walls, racing out along the waves of the
      rake. **The whole court is ruled in black lines.** Each line is warned as the ink runs along it.
    - He turns, stamps his seal on his own line, and every inked groove stands up as thorns, from his line outward.
    - The dry grooves between are the safe rows.
13. **The Blank Scroll** *(far; a wall to get through; replaces The Hanging Scroll, number 6)* (filmed)
    - He turns his back and holds the sword out at the great blank scroll on the hall's back wall, like a brush held at
      arm's length. He writes in the air, and **the strokes appear on the scroll across the court**, huge.
    - The wet character runs down the paper, pours off its foot and across the walkway, and comes down the court as a
      tide: row after row of ink toward the front.
    - Each row is written fast, so it runs dry in two places. The bands of flying white are where you pass through, and
      they are in different places in every row.
    - The character stays on the scroll, drying, for the rest of the fight. Each use of the move writes a new one over
      the old.
14. **Becoming the Stroke** *(showpiece)* (filmed)
    - He lunges, and his body smears into a single brushstroke: one black stroke zig-zags across the court in three
      legs, like a written character, at a speed nothing else in the fight has.
    - He re-forms out of the ink at the end of the stroke, and the stroke stands up as thorns behind him.
    - Each leg is a lane shown before he takes it, all three at once, so the zig-zag can be read before it starts.
15. **Your Shadow in Ink** *(follows)* (filmed)
    - He flicks the sword at the hunter, and **the hunter's own shadow turns to wet ink**. For 2 seconds, everywhere it
      falls, it stays painted on the gravel: a trail of the hunter's own silhouettes.
    - Then his seal, and every silhouette bursts.
    - Your own path is the danger. Move in a straight line and you leave a straight wall; stand still and you leave one
      blot. A short dash out of the last one is enough.

### Form 1 raid mechanic: the Seal Comes Down (at 75%)

1. He walks to the hanging scroll, faces it, and starts writing a huge character in the air over the courtyard. **He
   can't be hurt.**
2. Above it, **his seal appears as a great vermilion block** hanging from the sky by four ink cords, and starts to come
   down.
   - **The clock** is the seal lowering and its square shadow on the gravel growing darker, over about 30 seconds.
   - No bar and no text.
3. **The job:** cut the four cords. Each cord is anchored in one of the corner ink wells.
   - Each anchor takes about 3 seconds of hitting, and shadows can help (F tap).
   - Meanwhile, every few seconds he turns from the scroll and sends a stroke at you (Ink Stride or The Hanging
     Scroll). You hit while dodging.
4. **Success:**
   - The last cord snaps, and the seal tips and crashes down on him instead of the courtyard.
   - He's thrown to one knee: an 8-second stagger, taking 50% more damage.
   - The character he wrote falls to the gravel as harmless dry ink.
5. **Failure:**
   - The seal stamps the whole courtyard, and every bit of ink he has written goes off.
   - Normal: a huge hit (65% of max health) and a 2-second freeze. Red: the run ends.

## 7. Form 2 moves: the stances (60% to 15%)

He works in **stances**. Each stance is a set of 3 or 4 moves; he uses 2 or 3 of them, then changes stance.

**Changing stance** takes 1.2 s:
- he draws two fingers of his left hand along the flat of the blade, and the ink on it changes;
- his shadow takes the next animal's shape (section 2);
- each stance has its own sound under the music (section 10).

The tiger and crane stances are there from the start of form 2. The serpent stance comes from 45%, and the dragon only
in the mechanic and the last act, so it stays rare and big.

### Tiger Stance: weight and the ground

1. **Rending Tiger** *(far; a lane, then a circle)*
   - Wide and low, blade swept back, ink pouring up the blade. A rising cut, and the tiger is summoned head first and
     roars.
   - It gallops down the lane, brakes and crouches, pounces high into the circle, and bursts into ink.
   - *(Built; the user approved the look and asked for the drama, the pounce and the burst, 2026-12-08.)*
2. **Three Claws** *(close; a combo)*
   - Three heavy diagonal cuts in a row, each leaving three parallel wet claw strokes in the gravel.
   - On the third, the tiger's forequarters lunge out of the blade for one swipe, then burst.
   - The claw strokes stay live for 1 s after each cut.
3. **The Stalk** *(mid; answers a hunter circling him)*
   - He drops into a crouch and circles the hunter at a walk. His tiger shadow circles with him, out of step.
   - Then they both strike from opposite sides: he cuts, and the shadow tiger leaps out of the floor and through you.
   - Two cones on opposite sides that show at once. Stand between them, close to him.

### Crane Stance: height and grace

1. **Falling Cranes** *(far; spots in order)*
   - Standing tall, the blade held high and level like a beak, his left arm out like a wing. A flick, and three cranes
     are written out of the blade and climb.
   - They hang over three marked spots and dive one after another, each bursting into ink and white feathers.
   - Each circle fills until its crane's impact, so the order reads from how full they are.
2. **The Wing** *(mid; a wide sweep)*
   - One huge level sweep, with the blade's ink fanning out behind it into the long feathers of a crane's wing.
   - The feathers land in a fan as dry strokes and stand up as thin white-tipped thorns.
   - One gap between the feathers, where the wing's "elbow" is.
3. **Still Water** *(a counter; answers greed)*
   - He stands perfectly still, blade low, one heel raised, like a crane in a pond.
   - If the hunter attacks, he answers with a single thrust (blue, `BLUE_NOW`). A perfect counter breaks his stance.
   - If the hunter waits, a crane bursts up out of the floor under them after 2 s.
   - Either way, the hunter has to do something.

### Serpent Stance: the line that never lifts (from 45%)

1. **The Coiling Serpent** *(follows)*
   - A serpent slithers out of a low cut and chases the hunter along the floor in an S path.
   - Then it coils round where the hunter is and tightens: a ring closing in, with one gap at its head. Get out through
     the head.
2. **Fang Draw** *(mid; two lunges)*
   - Two lightning-fast lunges, each leaving a thin, unbroken stroke behind him like a shed skin.
   - Both stand up together when the second ends.
3. **Shed Skin** *(trick)*
   - He leaves an ink copy of himself standing where he was. It does his last move again 1 s later while he does a new
     one.
   - The copy is dry grey ink, so it can't be confused with him.
   - It can't be hit, it's part of the move, and it dries away after.

### Form 2 raid mechanic: Dotting the Eyes (at 40%)

Based on the old story of the painter who left out a dragon's eyes, because the moment he painted them in, the dragon
came to life and flew off the wall.

1. He plants the blade and **paints a dragon across the whole floor**: a long winding body of wet ink, written slowly
   from the tail toward the head, with scales and a mane. **He can't be hurt.**
2. **The clock** is the painting itself: the brush moving up the body toward the head (about 30 s). When it gets there,
   he dots the eyes.
3. **The job:**
   - Along the dragon's body are five vermilion knots (like stitches in the painting). Break them all before the eyes
     are dotted.
   - Each knot is a short hit check (2 seconds of hitting). Stand on the wet painting and the ink slows you, so you pick
     your path.
   - While he paints, the stances keep coming at you: falling cranes, and the tiger down the dragon's body.
4. **Success:**
   - The painting tears along the broken knots, and the half-made dragon writhes, rips into shreds of paper, and is
     gone.
   - He's left with nothing in his hands but a dry brush: a 10-second stagger, taking 50% more damage. His inked arm can
     be broken in this window (section 8).
5. **Failure:** the eyes are dotted.
   - The dragon tears up out of the floor and sweeps the whole arena in one pass.
   - Normal: a huge hit (70%). Red: the run ends.
   - This is the dragon's only full appearance outside the last act.

### Last act (15% to his death)

The rules match plan 18 §5e: an action check, no text, and it can be done solo. The staging is in the spoilers file. In
short, the last mechanic is **one duel**, read with the kit's own language: wet ink, the seal, and a blue counter. Nothing
new to learn.

## 8. Parts (what breaks)

The hat never breaks, because his face is never shown.

| Part | Form | Where you hit it | What breaking it does |
|---|---|---|---|
| **The ink gourd** at his hip | 1 | from his left side | Ink spills down his leg. His strokes stay wet for 30% less time, so his seals come sooner but are shorter-lived, and his floor ink dries faster. Material: Ink Gourd. |
| **The binding** on the sealed sword | 1, in the Seal mechanic's stagger | the sword | The cloth tears and the edge shows. His Ink Stride and Single Line lose their thorns for the rest of form 1. Material: Bound Cloth. |
| **The inked arm** | 2, best during Dotting the Eyes' stagger | his right arm | The tattoos crack and run. His spirit animals fade in 30% slower, which gives longer warnings. Material: Living Ink. |
| **The coat tails** | 2 | from behind | Cosmetic tear, plus a small stagger. Material: Black Silk. |

## 9. The big moments

These are the showpieces (rule 11):
- **The Eight Strokes**, form 1, from 80%.
- **The Seal Comes Down.** It's caused by the player: their cuts drop it onto him.
- **The release.** The staging is in the spoilers file.
- **Dotting the Eyes.** Again caused by the player: their breaks tear the painting.
- **The last act.** The staging is in the spoilers file.

## 10. Sound, music and scoring (rule 17)

- **Sounds of his own** (sampled from the music's own kit, never `wc3-library`):

  | Moment | Sound |
  |---|---|
  | brush strokes | soft, then hard, on paper and gravel |
  | wet ink | the press slaps, ink drips |
  | dry ink | flaking ticks |
  | the seal | a dry wooden *clack* (hyoshigi-like), then the ink bursting |
  | the sealed sword | creaks of its binding |
  | the bare blade | its ring |

- **Each spirit has its own voice:**

  | Spirit | Voice |
  |---|---|
  | tiger | a breathy roar with wet ink in it |
  | crane | a thin, high call, then wingbeats |
  | serpent | a dry hiss along the gravel |
  | dragon | a low, long rumble that the floor shakes with |

- **Stance changes** each have a short sound under the music, so you can hear the stance as well as see it.
- **Music, per form** (from `music-research/japanese-bosses.md`): no Pokémon battle skeleton, no busy bass ostinato, no
  heroic major key. Use Japanese scales and a slow, heavy meter.
  - **Form 1:** spare and severe. Shakuhachi-like breathy lead, plucked koto-like strings, long silences cut by a single
    taiko hit when he seals.
  - **Form 2:** the same tune, now driven by taiko and low strings. Each stance takes the lead in turn (tiger the drums,
    crane a high flute, serpent low strings).
  - **The last act:** its own piece (see spoilers).
- **Scoring:** `par: [fast, slow]` is set from bot fights. The grades work as usual.

## 11. Build order (each step filmed as GIFs and shown before the next)

1. **This plan,** read by the user.
2. **The ink kit (§5):** the brushstroke start to finish, wash, splash, thorns, the seal and paper scraps. A sheet of each
   at true pixel size, then the swing's ink shown on one move.
3. **Redo the four filmed moves** with the new kit. The tiger keeps its body, and its strokes and burst use the new ink.
4. **The courtyard** (form 1's arena), with a pale gravel floor, so the ink is judged on the real floor.
5. **The rest of form 1's moves** (§6, numbers 4 to 9) and the combos. Done 2026-12-08, with the shock moves (§6b); films in `tools/ronin/shots/form1` and `shots/shock`.
6. **The stance system:** the change ritual and his shadow taking each animal's shape, from all 8 sides. Built 2026-12-08 (`tools/ronin/rn-stance.js`, films in `shots/stances`): two fingers drawn along the flat lay the stance's ink on the blade (tiger stripes, white crane with a red crown and black tip, grey serpent scales, vermilion dragon scales), and the shadow drains into his feet and spreads back out as the animal, side on and upright, standing out ahead of him to the side he faces. Awaiting the user's look.
7. **The crane, then the serpent, then the dragon.** Each is sculpted and realistic like the tiger, and each is approved
   on its own test page before its moves. The crane was built 2026-12-08 (`tools/ronin/rn-crane.js`, `crane.html`, pictures and
   films in `shots/crane`): a red-crowned crane with its own skeleton (six-bone S neck, backward-bending ankles, folding wings),
   seven poses (stand, call, fly, glide, rise, dive, strike) from all 8 sides, written in from the head back. Awaiting the
   user's look; the serpent comes after it is approved.
8. **Form 2's moves** (§7). Built 2026-12-08/09: tiger (tiger, claws, stalk), crane (cranes, wing, still) and serpent (fang,
   coil, shed). He changes stance every two or three moves; the serpent comes first once he is at 45%.
9. **The raid mechanics.** Built 2026-12-09 (`js/boss/ronin-live.js`): the Seal Comes Down (75%: cut four anchors in 30 s)
   and Dotting the Eyes (40%: break five knots on the painted dragon in 30 s). The death poem is the third (spoilers file).
10. **The scenes** (spoilers file). Built 2026-12-09 (`js/boss/ronin-scenes.js`): entrance, release and domain, death poem
    and duel, ending.
11. **Sounds and music.** Built 2026-12-09: `js/core/sfx-ronin.js` (made sounds over the music's taiko, rin, gong, shime
    and wood samples; never wc3-library) and `js/music/ronin.js` (three pieces in the E in scale: "Brush and Gravel",
    "The Painted World" with each stance leading in turn, and "Death Poem"). Listen in `tools/ronin/music.html`.
12. **Into the game.** Done 2026-12-09: the Ink Temple gate (`js/boss/ronin-gate.js`, B rank, level 21), his courtyard,
    parts (gourd, inked arm, coat tails), five challenges, the Bestiary (order, move names, WATCH), FIGHT AGAIN from either
    form, four first-time tips, the v0.97.0 changelog entry. Checked: every move in both forms, both mechanics won and
    lost, the release, the poem with a lost and a won duel, the ending, a real run's intro, and `tools/check.sh`.
    In-game pictures: `tools/ronin/shots-game` (taken with `bash tools/ronin/shot.sh`).
    **Polish and build pass, 2026-12-09 (user: "polish it and build"):** the Single Line's warning is blue (a counter,
    as planned) and its wind-up holds the sword at the hip; the lab's ACT 2 button works; `tools/ronin-fight.html` tests
    the whole fight (62 checks). Built: his materials, gear (The Wet Brush, The Ink Scythe, The Ink Coat, The Red Seal),
    the binding part, skills Seal (link skill) and Thorn Stroke (js/data/ronin.js, js/jobs/ronin.js, tools/ronin/NOTES-gear.md);
    his Arise, shadow and pair skill Ink and Seal (js/boss/ronin-shadow.js, NOTES-shadow.md); the temple's three floors,
    four monsters and the dripping-scroll hazard (js/boss/temple-floors.js, js/monsters/temple.js, NOTES-temple.md); the
    tiger rebuilt on its own cat skeleton in the crane's ink look (NOTES-tiger.md); a real spirit dragon (js/boss/ronin-dragon.js,
    NOTES-dragon.md). All awaiting the user's look. Since done (checked 2026-12-09): the two weapons' own sprites and
    skill versions for Seal and Thorn Stroke (NOTES-gear.md), and the blade in sight at rest and walking from all 8 sides
    (RN_SHOWN in ronin-body.js). v0.97.1 added the torn binding and his shadow's Grave Kin. Still open: his par from real play.

## 12. Questions for the user

1. **His name.** The working name is the Ronin General.
2. **The domain for form 2:**
   - a paper sky with ink mountains and planted swords (proposal);
   - or something else.
3. **His gate's floors** (§4): keep the stairs, scriptorium and sword garden, or other ideas.
4. **Gear from his parts.** First thought: a brush-sword for the Gloamblade and an ink-scythe for the Mourncaller, a hat
   cosmetic (kept closed, like the helm rule), and a seal charm. Want different?
5. **The link skill.** First thought: *Seal*. You stamp a target, and your next three hits on it burst as ink. Open to
   your ideas.

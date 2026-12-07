# 18 · The Archmage (B-rank promotion)

The user picked this after Vorn (2026-12-07): a Vindictus-style boss "like Eschar" with Keaghan's fight put in. The user
loved Keaghan, but Keaghan is a swordsman, so this is a giant battlemage. Beating him passes the B-rank promotion, which opens
B rank and the Red C-rank gates. **No move names on screen** (rule 4 in `03-bosses.md`). His name in code is `mage` until the
user picks one (section 9).

Anything after act 2 is sealed in `SPOILERS-archmage.md`, like Eschar's last act. Never show it to the user.

Designed with the raid-boss lessons in `sprite-library/DESIGN-PHILOSOPHY.md` section 5.

---

## 1. Where he sits in the game

- **The B-rank promotion**, set up like Eschar's C-rank one: `EXAMS.B` in `exam.js`. It opens once Vorn is beaten.
- **The hunter fights alone**, as in every exam. He is scaled to the hunter's level and gear, as Eschar is.
- **The hardest fight so far.** About 6–7 minutes in two acts, plus the sealed part. Act 2 starts at 55%.
- **Rewards:**
  - Promotion to B rank and a Command point.
  - Part breaks feed crafted gear: the staff-blade as a weapon, the book as a charm.
  - A link skill, an Arise scene with resistance, and his shadow.
  - Bestiary entries.
  - A Red version later (in `SPOILERS-red-gates.md`).

## 2. The idea

**"He writes the fight."** In act 1 he is a scholar-warrior who fights with a tree-trunk staff and writes spells into the air
and onto the floor. You can always read his spells, because they are drawn before they go off.

Keaghan's ideas he takes, done his own way:
- **The prison:** he traps the hunter in a page of his book.
- **A counterable combo.**
- **Explosions in two parts.**
- **Long spells the hunter can stop** with a stagger.
- **A turn in the middle.**

In act 2 the staff goes into his chest and the writing is gone. Act 2 is fast and savage, and you read his body instead: the
arms, the open chest, the crown of shards.

## 3. His look (approved models in `tools/mage`)

**Act 1** (`KITS.mage`, an upright giant):
- A hooded, robed giant with a void face, two blue eyes set far apart, and one long braided beard with iron rings.
- An iron pauldron, bigger on his right, and gauntlets with stones in them.
- A tree-trunk staff with a glowing stone held in its roots.
- A chained book at his left hip.

**Act 2, "the Opened Book"** (`KITS.mage3`, its own skeleton, Mg3Rig). The user said it is "much cooler". His body splits
down the front into two tall halves in a V:
- Pale ribs reach across the gap like teeth.
- The staff's stone hangs in the gap as his heart, tied in with threads of light.
- His hooded head peers out between the halves.
- A broken crown of shards turns around him.
- Each arm has four bones: one ends in a clawed hand, the other in the staff fused into a blade.
- He stands on long legs, up on his toes.

The four-legged act 2 (`mage2`) is kept only for comparison.

## 4. The place: the Reading Hall

A real room built into the architecture (`integrated-rooms`):
- A round scriptorium at the top of a tower: shelves built into the curved walls, ladders, chained books, tall windows with
  blue light.
- A great rune circle inlaid in the floor.
- **The feature:** the shelves and lecterns are part of the fight. His spells pull pages and books off the shelves. The
  transformation brings the shelves down, so act 2 is fought among fallen books, with a broken floor showing the circle.

## 5. Moves

Every move has:
- a range tag (close/mid/far);
- a counter flag where marked (`BLUE_NOW`);
- a knockdown tag.

Warnings follow 2.2: a staff blow 0.5–0.7 s, an area spell at least 1.2 s, a staged spell 2–4 s. Every attack fills its
warning.

### Act 1: the scholar (100% to 55%)

| Move | Range | Tell | Shape | Answer |
|---|---|---|---|---|
| Staff Sweep | close | the staff draws back low, 0.55 s | a wide arc in front | dodge out or under |
| Four Lines | close | four staff blows; before the 4th he lifts the staff high and the stone flares blue | arc, arc, thrust lane, then a slam circle | **counter the 4th** (blue) |
| Two-Part Sigil | mid | writes a circle on the floor under you; the inner disc lights first, then the outer ring | inner disc bursts, then 0.6 s later the ring | step out, then step back in |
| Page Storm | mid/far | opens the book; pages lift off the shelves | lanes of pages fly across the room one after another | read the lanes, move between them |
| Gauntlet Lance | far | his left hand points down, the gauntlet stone charges, 0.9 s | a straight beam from his hand strikes the floor and sweeps out along a lane; icicles shoot up slanted where it hits | sidestep off the lane |
| Falling Stone | far | lifts the staff; the stone rises out of its roots | it falls where you stood, a wide circle, then flies back | move off the circle |
| Bound Page | mid | the book opens toward you and a grab warning spreads, 0.8 s | **a grab** | dodge it; if caught, see the prison below |
| The Long Spell | any | plants the staff and reads aloud; a stagger bar shows, about 4 s | if it finishes, the whole room is hit except inside the floor circle's safe ring | **break his stagger bar**, or get inside the safe ring |

**Greed answer:** if the hunter keeps hitting him close up, he slams the book shut in the hunter's face, a short knockback
with a red flash first.

**The prison:** caught by Bound Page, the hunter is in a pale page-world: a small arena, ink lines and a seal-stone with a
timer. Break the stone before the timer runs out (8 s) or be thrown out with a heavy hit. Ink words crawl toward the hunter
as small blows. Once out, the hunter has a moment before he moves again.

### The turn (showpiece, at 55%)

About 5 seconds, staged, can't be interrupted:
1. He stops and drives the staff into his own chest.
2. His body swells and splits down the front.
3. His arms lengthen and new joints crack into them.
4. The runes burn open on his skin.
5. The staff fuses into his right arm as a blade.
6. The stone settles in the gap as his heart, and its shards rise into a crown.
7. He straightens into the opened pose and roars, like Eschar. The shockwave brings the shelves down.

The first time it plays in full; later tries get a shorter version, as with Eschar.

### Act 2: the Opened Book (55% to the sealed part)

| Move | Range | Tell | Shape | Answer |
|---|---|---|---|---|
| Unfold | mid | an arm folds tight to his body, 0.5 s | it unfolds across half the room in a claw rake (a long thin arc) | dodge through, not back |
| Blade Drag | mid/far | the blade drops to the floor and scrapes, 0.6 s | he lunges along a lane, the blade dragging, sparks left in a line that bursts | step off the lane |
| Rib Snap | close | the halves draw apart wide, 0.45 s | **a grab** in front: the halves clap shut on the hunter | dodge out; greed answer |
| Crown Volley | far | the crown spins faster, shards turn toward you | shards fire one at a time at where you are | keep moving sideways |
| Spider Leap | far | crouches on all four limbs | a leap, landing on you with both arms (circle) | dodge as he lands |
| Gouged Sigil | mid | claws rake runes into the floor | a two-part sigil, savage: three discs, then their rings | read the order |
| Savage Four | close | four blows, claw-blade-claw, then the halves open and the 4th is a lunge; the heart flares blue | arcs, then a lane | **counter the 4th** (blue) |
| Opened Heart | any | the opened pose, the heart burning | a sweeping beam from the heart across a cone | get behind him; hitting the heart now staggers him hard |

**Greed answer:** Rib Snap.

### 5b. Ice and reach (effects pass 2, 2026-12-07)

The user saw the first move GIFs and said the two acts were "basically the same", he had "no reach" for a mage, and asked for
"WAY more magic": all kinds of ice magic, mage hands, a frozen tundra, act 2 mixing magic with physical, and much bigger
effects. Code: `tools/mage/mg-ice.js` (the ice kit) and `tools/mage/mg-spells.js` (every move's events, the new moves).
Videos: `tools/mage/shots/31-53`.

- **Two kinds of ice, so the acts read apart.** Act 1 is clean pale ice and white. Act 2 is black ice: dark glass with cyan
  seams. Act 2 also wears black-ice talons on the claw and a rimed blade all the time.
- **The kit:** floor frost that spreads with a bright edge and rime ferns; ice spikes that strain (crack, chips, a shaking tip)
  and then rise, then shatter; icicles whose shadows come first; ice spears; frost beams that break up from the far end;
  giant spectral mage hands (rise, slam, sweep, grab; clawed in act 2); a blizzard orb; frost novas; snow; cold mist; and
  room light from every spell. Everything is about 1.6x bigger (`MG_VFX`).
- **Reach:** most act 1 spells now hit the hunter 380-460 away; the Gauntlet Lance runs 720.
- **Act 1 changes:** every staff blow freezes the floor. Staff Sweep leaves spikes in its arc a moment later. Four Lines'
  thrust throws an ice spear; the slam raises an ice crown and then an outer ring. Two-Part Sigil, Falling Stone and Page Storm
  use ice. Bound Page is two great hands closing on you. **The Long Spell is now the Frozen Tundra:** frost runs over the
  whole hall (not the safe circle), a blizzard builds, and if he finishes, ice breaks up everywhere else.
- **Act 1 new spells:** Archive Hands (a hand slams palm-first on you, then the other sweeps the floor), Hailfall (icicles rain
  over the far half, then one huge one on you), Glacier Line (three racing lines of spikes), Winter Orb (a blizzard ball
  that follows you, pulls in, then bursts into eight spears).
- **Act 2 changes (blow, then magic):** every claw rake and blade cut leaves black ice that bursts after it (Unfold's gouges,
  Blade Drag's trench, Savage Four's fans, the lunge's lane). Spider Leap lands in two rings. Opened Heart freezes a wall
  across the floor, then he smashes it toward you.
- **Act 2 new moves:** Puppet Hands (clawed ice hands pin you, he slides in with the blade), Glacier Breaker (claw punched
  into the floor sends a fan of spikes, then he tears out a slab and throws it), Rime Skate (glides a frozen curve round you,
  three cuts, spikes along the path after).

### 5c. Seven more moves per form, and every old move redone (effects pass 3, 2026-12-07)

User: "give at least 6 new moves to both forms and revfx the old ones and make them better". Code in
`tools/mage/mg-ice2.js` (new pieces and the redone effects) and `tools/mage/mg-spells2.js` (moves).
Videos in `tools/mage/shots/54-90`.

New pieces: impact stars, frost grooves cut into the floor, ice tornadoes, conjured greatswords,
orbiting shards and blades, and a rolling ice wave with gaps.

Act 1, new (reach and spells):
- **Comet** - a huge spear drops from the sky onto you, then a ring of spikes bursts outward.
- **Vortex** - two ice tornadoes cross the room on curved paths; their lanes are shown first.
- **Conjured Blade** - a giant ice sword sweeps a wide cone, then slams down a lane (blue, counter).
- **Prison** - bars rise in a ring around you; the inside bursts. Get out before it closes.
- **Aegis** - ten blades orbit him, then fire at you one at a time.
- **Grasp** - six ice fists punch up from the floor where you stand, one after another.
- **Avalanche** - a wall of ice rolls across the room; two gaps are the only way through.

Act 2, new (magic mixed with his body):
- **Pound** - three ground slams, each throws a ring of spikes.
- **Javelin** - throws the javelin, it becomes a pillar; he leaps onto it and smashes it down.
- **Whirl** - spins down the room with talons and blade, cutting every quarter second.
- **Hunt** - a line of spikes chases you across the floor and bursts where it ends.
- **Cage** - ribs of ice lean in around you, then he cleaves through them.
- **Charge** - ploughs forward behind a wave, leaving spikes in his wake, ending in a pillar.
- **Storm** - shards orbit him, close in on you, then dive all at once.

Every old move redone: slashes shed ice and snow and end in a star; blasts add a star and cracks
cut into the floor; spears and icicles flash where they land; sigils twice as thick; pages get an
ice edge and a frost trail; the stone trails snow. Bind now freezes the hunter in a block; Snap,
Drag, Unfold, Sigil, Sweep, Savage, Four Lines, Pages and Volley each got an added beat (inward
spikes, gouges, crown shards that orbit before the volley, and so on).

### 5d. Natural, polished ice (effects pass 4, 2026-12-07)

User feedback on pass 3:
- The orb "could look better".
- The beam should move forward from the boss and leave the ice path.
- Put the same care into everything.
- The mage hand looks bad and should feel part of the game.
- Ice forming should come out naturally, as a spell creating it, and look polished.
- Many things should involve ice being created and shattered.

Code in `tools/mage/mg-ice4.js` (loaded last):
- **Crystals:** a frost rune is written on the floor and draws cold motes in, then the ice grows up out of it tip first. Its fresh top stays white while it freezes. It settles into polished faces: a lit face, a shadow face, a specular strip, an inner facet, a far-edge reflection, small crystals round its foot, and one glint up the ridge. No shaking.
- **Coming out of the ground** (user: "it should shoot out and feel like it was summoned, not just enlarge"): the crystal keeps its shape and is driven up through the floor. Its tip breaks through first, it shoots past its height and settles back, with speed streaks. A dark broken hole opens at its base, floor chips and ice fly up, snow blasts up, there's a quick ring and a flash, and the biggest kick the camera.
- **Breaking:** a crack runs up the crystal, then it breaks into faceted shards that tumble, bounce, slide and melt. Every shatter also throws shards.
- **Hands:** cut crystal. Faceted segments, joints, knuckle catch-lights and crystal nails (hooked claws in act 2), a faceted palm, and a forearm whose loose pieces drift. They freeze into being from the wrist to the fingertips and break into shards when done. Hands that rise from the floor start on a frost rune and sigil.
- **Orb:** a dark glass sphere with a turning octahedron crystal, snow wound inside, a rim light and five shards circling it. It frosts the floor under it, and its shell shatters on the burst. Its soft halo is turned way down.
- **Beam (Gauntlet Lance):** the head runs out from the hand, dips to skim the floor, and the floor freezes behind it while a ridge of crystals grows up along the path. The ridge breaks from the near end outward. Its light follows the head.
- **Everything else:**
  - Cuts are solid bands of ice that break up from the tail; big ones leave crystals on the floor that shatter.
  - Sigils are written by a pen of light, with ticks, pixel runes, an inner star, and a light that runs round once written.
  - Columns, rings, sparks, motes and the stone are redrawn in the same palette.

## 5e. Raid mechanics (proposal, 2026-12-07)

From B rank on, each boss gets real raid mechanics on top of its attack patterns: a moment where **he can't be hurt**, the
hunter has to **do a job** while he keeps attacking, and **failing it costs a huge hit or the run**. This fight gets one per
form and one in the last act.

### Rules for every raid mechanic (B rank onward)

- **An action check, never a puzzle.** The job is carry, break, hit at the right time, or stand in the right place, done
  while dodging. Nothing to work out or remember.
- **No text.** No banners, no names, no "BRING THE BOOKS". He shows what to do: a glow, a sound, his voice, the floor.
- **Plainly safe from harm while it runs:** hits on him make a dull ring and a pale spark and show no number, so it never looks
  like a bug.
- **A health gate.** Each one starts at a set health mark, and his health can't drop past that mark before it starts, so it
  can't be skipped by burst damage (Lost Ark and FFXIV both do this).
- **A visible clock.** The time left is shown in the world (frost creeping in, shards falling off), not as a bar or a number.
- **Success pays well:** a long stagger, a damage window, a free part break. Doing it cleanly should feel like winning.
- **Failure by difficulty:**
  - **Normal:** a huge hit (60-75% of max health) and a short freeze. You can survive it at full health.
  - **Red:** the run ends.
- **Solo first.** One hunter can always do it alone. Shadows help (F tap at the job's object); they never do it for you.
- **In code (built 2026-12-07):** while a mechanic runs the boss sets `b.mech` (true or the mechanic's id), ignores
  damage and stagger, and tags the hits that belong to the mechanic with `mech: true` in their options. The boss frame
  greys its health and stagger bars while `b.mech` is set, and a first-time tip explains it. Pair skills shield the hunter
  from everything except `mech` hits (one ends the pair skill), and a pair skill's hold on a boss (Cocoon Cut, Cross Draw)
  is refused or let go when a mechanic starts.
- **First try is gentler.** The first time a mechanic plays in a save, its clock is 25% longer. Later tries use the real clock.

### Act 1 mechanic: the Ward (at 75%)

Reworked 2026-12-07: the user found carrying books "a bit weird" and asked for something more creative. Now you bait his
lance into the things feeding his ward (Lost Ark's "lure the attack into the object", as with Valtan's charges into
pillars).

1. He walks to the middle of the hall and plants the staff. A ring of crystals erupts round him with pages turning inside
   it. **He can't be hurt.** His reading voice starts and does not stop.
2. Three great crystal pillars erupt round the room. Each is tied to the ring by a tether of light, with cold running
   along it into the ring.
3. Frost starts creeping in from the walls across the floor. That is the clock: about 30 seconds until it reaches the
   middle.
4. **The job:** he keeps firing the Gauntlet Lance at you (the beam that sweeps out along the floor with ice erupting
   behind it).
   - Stand behind a pillar so the lane runs through it, and dash out just before the ice reaches you.
   - The ice tears the pillar apart and its tether snaps back. A third of the ring cracks away.
   - **Shadows:** tap F at a pillar and they hit it, slowly, so a pillar the lance missed can still be worn down. Not
     built yet.

**Success:** the third pillar breaks and the ring falls apart. He's thrown to one knee: an 8-second stagger, and he takes
50% more damage during it.

**Failure:** the frost reaches the middle and the whole room freezes solid, then shatters. Huge hit and a 2-second freeze on
Normal; the end of the run on Red.

### Act 2 mechanic: the Loose Heart (at 35%)

Based on Aegir's second heart (kill it in time or wipe), Kakul-Saydon's punish windows and the FFXIV "stop attacking"
windows.

1. The heart-stone tears out of the gap in his chest and flies loose around the room. With the gap empty **he can't be
   hurt**, and he hunts the hunter harder than at any other time (faster moves, no pauses).
2. **The heart beats:** its crystal shell opens (bright, about 1.2 s), then shuts (dim, about 1.8 s), with a heartbeat sound
   on every opening.
   - Hits while it's **open** fill its stagger bar.
   - Hits while it's **shut** bounce back as a shard at you.
3. **The clock:** the crown above his head loses one shard every 2.5 seconds, eight in all (20 seconds).
4. Once a beat, just before it shuts, the heart flares blue. **Counter it** for a big chunk of stagger.
5. **Shadows:** tap F at the heart and they hit it. They don't know when it's shut, so they take the bounced shards.

**Success:** the shell cracks and the heart falls. He drops face down reaching for it: a 10-second damage window, and the
crown breaks for free.

**Failure:** the last crown shard falls, the heart flies back into him supercharged, and a black-ice blast covers the whole
room. Huge hit and a slow on Normal; the end of the run on Red.

### Last-act mechanic (at 15%; rules only, the staging is in the spoilers file)

Based on Thaemine's last phase and the FFXIV "one safe place" endings.

- **He can't be hurt** for the whole thing.
- **The floor fills with marks** that go off one after another. The order is shown on the floor. Move through the gaps.
- **One safe place** appears, sealed in ice. The job is to **break it open** (three heavy attacks, or one counter) while the
  marks keep going off.
- **Near the end he shows a blue tell.** Counter it to win a few more seconds.
- **Shadows** tapped at him slow him down a little.
- At the end, anywhere but the open safe place is a huge hit on Normal and the end of the run on Red. Standing on it: you take
  nothing, and he's left wide open for the finish.

### Where these sit with what's already planned

- The prison and the Long Spell stay as ordinary moves.
- The turn (55%) stays a staged scene with no job to do.
- **Order of the fight:**
  - **Act 1:** the Ward at 75%, then the turn at 55%.
  - **Act 2:** the Loose Heart at 35%, then the last act at 15%.

### 5f. Ideas from Brelshaza's ice gates (Lost Ark, Kazeros raid; proposal 2026-12-07)

Taken from Maxroll's guides to Kazeros Brelshaza gates 1 and 2, and made solo and text-free. Pick any; they fit with §5e.

1. **Cold builds up** (from Narok's heat meter and gate 2's ice field)
   - Standing on frost his moves leave behind frosts the hunter in three steps, shown on his body (frost climbs his legs,
     then his coat), not as a bar.
   - The third step freezes him solid. Mash to break out. He follows up on anyone frozen.
   - Frost fades once he steps off the ice. This ties every ice move together: the floor matters all fight.
2. **Orbs feed his shield** (from gate 1's Perfect Guard time attack: 10+ orbs left = a huge shield)
   - Ice orbs from his orb moves stay on the floor until you break them.
   - When the Ward starts, he pulls in every orb still lying there. Each one makes the dome tougher: one more book to carry,
     or a shorter clock.
   - Cleaning up orbs during act 1 makes the mechanic easier.
3. **Freeze yourself to survive** (from gate 2's clockwise orbs; could be the act 2 mechanic in place of, or after, the
   Loose Heart)
   - He covers the outer ring of the hall in ice and five orbs circle the room. Break them one by one.
   - Then the blast builds over the whole room.
   - The only shelter is to walk into the ice ring on purpose and let it freeze you solid. The ice shell takes the blast.
   - Freeze too early and he gets free hits on you; too late and the blast lands. Then break out and stagger him.
4. **The freezing ring** (from gate 2's freeze guard; an ordinary move, not a mechanic)
   - A ring of cold rolls out from him to the walls. Dodge through it just as it reaches you.
   - A perfect dodge passes through clean; anything else freezes you.

### 5g. Built in the viewer (2026-12-07)

`tools/mage/mg-mech.js` acts out three mechanics with a scripted hunter (`sheet.html?act=ward`, `act=heart`, `act=shelter`;
add `&fail=1` for the failed run). Films: `tools/mage/shots/91-96`.
- **The Ward** (act 1, reworked as "bait the lance"):
  - A ring of crystals erupts round him, and three tethered crystal pillars erupt round the room. Frost creeps in from the
    walls.
  - He fires the sweeping lance three times. Each time the hunter stands behind a pillar and dashes out at the last
    moment; the ice tears the pillar down and its tether snaps.
  - The third throws him to one knee.
  - Failed run: the hunter dodges in the open, the lances miss the pillars, and the frost freezes the hall.
- **The Loose Heart** (act 2): the heart tears out and loops round the room, trailing threads of light: a tall cut gem in
  a cage of five dark stone shards that spread open (gem lit) and press shut (dark). It has a stagger bar and a blue flare
  to counter. He hunts with Unfold, Rib Snap, Crown Volley and Blade Drag. One
  hit on the shut shell bounces a shard back. Crown shards fall as the clock. When the bar fills, the heart drops and he
  collapses after it.
  - Failed run: the heart flies home and black ice covers the room.
- **The Shelter** (act 2, from Brelshaza):
  - Polished black ice fills the outer ring, walled off by icicles, and five orbs circle the room. The hunter breaks them.
  - The last orb broken, the icicle wall shatters all the way round: the way out is open (user's idea).
  - A clock on a set script (user's idea: the pressure is the point). A small bar over the hunter's head drains for a fixed
    7.2 s from when the orbs rise, with a pip under it per orb still circling. Ice blue, red for the last 30% while orbs are
    left. Breaking them early changes nothing: the bar always ends at the same moment. Then, if every orb is gone, the wall
    shatters and the way out opens; if any are left, they burst, the wall stays up, and he starts the blast with the hunter
    shut inside (huge hit on Normal, wipe on Red). Filmed as 97.
  - The blast's red warning covers the whole hall, out to the walls. The hunter walks onto the ice; the cold climbs him in three steps, then a crystal
    shell grows round him.
  - The blast fills the room with black-ice spikes. His shell cracks, he breaks out, and the boss is down on all fours.
  - Failed run: he stays inside and takes the blast.
- **Hit feedback** (user's ask): a blow that lands on an orb or the heart jolts it away from the blade and shakes it (no
  flashing), with the hunter's impact star, sparks and ice flecks; orbs crack a little more with each blow.
- **He channels through every mechanic** (user's ask: "oh god what's he gonna do"): a rune circle written under him, crystal
  shards orbiting his chest that multiply and speed up, light drawn in from the whole hall to his heart, rings of cold
  closing in on him faster and faster, and a halo round the heart beating quicker. It builds to the payoff and stops the
  moment the player succeeds. In the Shelter he holds a channel pose: upright, hands cupped round the heart, a slow tremble.
- **The last act's mechanic: "hold it open"** (user's pick 2026-12-07, replacing the pages-in-order version, which "didn't
  make much sense"). He pushes his halves shut on the whole hall; the gap is the clock, shown over the hunter's head as a
  bar with dark covers closing from both ends. Heavy attacks on his spine push back a little, a counter on his blue shove
  a lot, a missed shove loses a lot. Torn pages fly out of the gap at the hunter and go off a beat later. Below 30% the
  hall turns red. Held open until he tires (about 15 s): he collapses. Shut: the clap hits the whole hall. The arena is the book (user: the first version "looks like he's
  dancing"): two huge leather covers lie flat either side of him, hinged on a spine through him, and rise and lean in as
  he closes; hits knock them back down. He braces, arms raised hauling them up, with no sway. Built in
  tools/mage/mg-last.js, films 98 and 99.
  Round 2 (user: "make the book look a bit better and we'll take it", "add the counters"): the covers are a real open
  book now: leather boards with gilt corners, dim parchment pages written edge to edge, a shadowed gutter, a rune circle
  on each page, a red ribbon, page-edge stacks, a gilt spine with raised bands. They draw under the warnings. Four shoves
  (3.7, 6.9, 10.1, 13.6 s) are real counters: a blue ring round him (the shape that hits) fills for 1.05 s, the page
  edges and runes turn blue and he hunches and hauls. A heavy in the last 0.7 s counters it: the warning goes, he is
  thrown back with arms flung wide, the covers slam open. Missed: the covers slam in and the ring hits everyone in it.
  The book's entrance (user: it "shouldn't just appear randomly"): as the heart cracks, a pool of ink spreads from under
  him; the book rises out of it lying shut, cover up (leather, gilt frame, the stone's sigil); then the front cover swings
  over (slow to lift, then it drops) and lands open with a thump and dust along both edges, loose pages fluttering off.
  He takes hold as it lands.
- **Animation polish suite** (user 2026-12-07, "for everything"): tools/mage/mg-polish.js, one layer between his key poses
  and the rig, so every movement gets it. It finds each strike (a hand moving fast between keys) and each cast beat (staff
  swung hard, body dropped, runes flaring; for slow spells, the moment the runes first blaze). Strikes get a pull-back
  before (skipped where the move already winds up), a faster swing with a short hold on the impact key (damage times
  unchanged), overshoot and settle after, hips dropped into downward blows, and a short shudder through the body. Cast
  beats get a gather (sink, head down) and a recoil. The body's springs stiffen through a strike so the snap isn't
  smoothed away. `&raw=1` turns it off; `&audit=1` lists every beat found. Films 100-136, before/after pairs 137-140.
- **Film clocks are shortened:** the Ward's frost takes about 17 s and the crown about 16 s. In the game they're 30 s and
  20 s.
- **Act 2 then has two mechanics:**
  - The Shelter at 40%.
  - The Loose Heart at 25%.
  - The last act at 15%.
  - The user may cut one.
- **The last-act mechanic is not built or filmed yet,** because its staging is sealed.

## 6. Parts (what breaks)

- **Act 1:**
  - The staff's stone: Falling Stone stops for a while.
  - The gauntlet stones, left and right: the left one stops Gauntlet Lance.
  - The book: Page Storm loses lanes.
- **Act 2:**
  - The heart-stone: the big stagger. It is open to hits in the opened pose.
  - The crown: each break takes shards out of Crown Volley.
  - The blade.

## 7. The big moments

- The prison (first time: a short hint).
- The Long Spell stagger.
- The turn.
- The sealed part (spoilers file).

## 8. Sound, music, scoring (rule 17)

- **SFX:**
  - Staff blows are deep wooden cracks with a stone ring.
  - Spells are a scratching pen, then a glassy chime as they land.
  - Pages flutter.
  - The prison is muffled, with ink dripping.
  - Act 2 is cracking bone and wet tearing, a grinding blade, and shard chimes.
  - His voice in act 1 is a low murmured reading. In act 2 it is a roar.
- **Music** (his own theme in `score.js`):
  - **Act 1:** slow and solemn: low choir chanting and organ, with a cello tune.
  - **Act 2:** the same tune torn up, with heavy drums, a distorted choir and fast strings.
- **Scoring:** `par` from bot runs. His own challenge is "never bound" (dodge every Bound Page). His Dominance trick is Long
  Spells broken.

## 9. Questions for the user

1. **His name.** The placeholder is "the Archmage". Some options: **Orvane**, **Maelis**, **Ysgar**. Or one of yours.
2. **The execution** at the end of act 2: a huge hit (the default) or an instant kill.
3. **The prison:** fine as a timer and a seal-stone, or would you like something else inside?

## 10. Build order

1. Sprites and rigs in `tools/mage/` (done; the user approved act 2).
2. **Moves as GIFs, act by act**, with effects (`tools/mage/mg-fx.js`, `mg-moves.js`). Send them as they're done.
3. The Reading Hall, the prison world and the turn.
4. Parts, stagger and the Long Spell bar.
5. The fight in game as the B-rank exam, with SFX, music, tests (`tools/mage-fight.html`), bot runs and a CHANGES entry.
   Then his gear, link skill, Arise and shadow.

## 11. Into the game (user 2026-12-07: "lets put this in")

The viewer's code moved into the game as `js/boss/mage-*.js` (model, body, open, fx, moves, ice, spells, ice2, spells2,
ice4, mech, last, polish), with the fight in `js/boss/mage.js` and the room in `js/boss/mage-hall.js`. The viewer keeps
only its film stage and scripted hunter in `tools/mage/mg-view.js` and loads the rest from the game, so there is one copy.
Test with `?lab=mage` (starts the B-rank promotion with the boss lab).

**Step 1 (built 2026-12-07, not committed):**
- The B-rank promotion (`EXAMS.B`, opens once Vorn is beaten), fought in the Reading Hall: a round scriptorium, shelves
  of books between stone piers, tall windows, a rune circle inlaid in pale metal, blue braziers.
- Both forms and all 37 moves, picked by range like the other bosses, walking in when a move wants him nearer.
- Blue warnings (Four Lines' slam, Savage Four's lunge) can be countered: he's knocked down.
- Stagger and knockdowns (new down and get-up poses for both bodies), the Long Spell's stagger bar.
- A short turn at 55% (staff raised, the light gathers, he bursts open into the second form and throws the hunter back).
- The Last Page at 15%, played live: heavy attacks, and counters or heavies on his shoves. Held open, he tires and falls
  and can be finished; shut, the clap hits for 70% of the hunter's health and it comes again 24 s later.
- Grabs (Bound Page, Rib Snap) are hard hits until the prison exists. No Arise yet. Eschar's music stands in.

**Steps 2-4 (built 2026-12-07, v0.84.0):**
- The Ward, the Shelter and the Loose Heart played live (`mage-live.js`): the lance breaks the pillars it passes, orbs
  break at three hits (heavies count two), the heart can be beaten down and carried home. Failing is a hit dashing can't
  slip. While any of them runs, `b.mech` is true: the bars go grey and pair skills let go.
- The full turn, his entrance, the prison (Bound Page and Rib Snap wrap the hunter; mash free before the seal closes),
  the shelves spilling their books, the sealed ending (`mage-turn.js`; spoilers file only).
- His own SFX (`core/sfx-mage.js`) and music (`music/mage.js`, a slow form-1 piece and a fast form-2 piece).
- Parts (`mage-parts.js`): the book (act 1, the LOOSE PAGES back cosmetic) and the crown (act 2, four shards fewer);
  greed answers; bestiary and WATCH; five challenges, kept in the exam's window.
- Gear (`jobs/mage-gear.js`): Rimewrit (Written Line finisher), Reader's Mantle, The Seal-Stone.
- No Arise and no shadow (a rank-up, the user). Exams bring one boss shadow. Red C-rank gates open at B rank (rank 3).
- Tests: `tools/mage-fight.html` (57 checks).

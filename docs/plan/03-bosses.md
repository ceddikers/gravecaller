# 03 · Bosses

The boss framework and the first ten bosses. Read `00-README.md` first. The tools named here
(`stage.*`, tags, gauges) are defined in `01-feel-and-animation.md` and `02-combat-and-skills.md`.

**Spoiler note.** This file describes every boss's normal fight in full, because the plan was asked for
in full. What each boss adds in its Red Gate version is kept out, in `SPOILERS-red-gates.md`.

**References for building a boss** (shared sprite library, `C:\Users\Cedef\OneDrive\Documents\sprite-library`):
- `DESIGN-PHILOSOPHY.md` section 5 covers where a boss comes from (the user's idea, never an invented batch) and the order
  that worked: sprite approved alone, its own skeleton, one signature image, moves as GIFs, then "build it".
- `GUIDE.md` section 6 covers sculpting, dark bosses, moves, warnings and each monster's own skeleton; sections 4 and 5 cover
  motion and key poses.
- `vfx/sheets/bosses/` holds every boss in this game filmed move by move, one row per move, with warnings and both
  phases. Check a new boss's moves against these so no signature shape repeats. Chiyo's phase 2 is in its own
  SPOILERS file.
- `vfx/sheets/00-palettes.png` lists every effect palette; give a new boss colours away from the others.
- `vfx/README.md` has the recipe for each effect, and sheets 25–29 show the boss clips the user approved.
- Make the boss's sheet with `tools/vfx-sheets/bossvfx.py`: add the boss's moves to its list, run it, and look at
  the sheet before showing the user.

---

## 1. Rules for every boss

These come from the user's feedback on Chalice, Emberfall and The Seven Flames, adapted for one player.

1. **Its own idea.** Each fight is built around one idea no other fight uses. Swap test: if two bosses
   could trade names and nothing felt wrong, redo one.
2. **Its own moves.** No two bosses share a signature shape (see the ledger in section 5). No two moves
   on one boss share a wind-up pose, sound or speed.
3. **Telegraphs are never hidden**, on any difficulty. The danger is painted; the safe spot is not.
4. **No words for mechanics.** No banners, no instructions. Tells are the boss's body, objects that
   belong to the boss, the room, sound and voice. Gauges and pips without words are fine.
5. **No logic puzzles.** Mechanics test reading, reacting, positioning and nerve under pressure.
   Working out a rule over several attempts is welcome; stopping to solve a grid is not.
6. **A learnable dance.** Overwhelming the first time, fixed choreography underneath. Acts come in the
   same order every attempt; who and where a move targets reacts to the player. Mastery is rewarded with
   time on the boss and burst windows, not only survival.
7. **Chains show the next strike only.** The strike after is a faint outline. Clutter costs more than difficulty.
8. **Overlapping two moves is seasoning.** A few per act at signature moments, with single moves and
   real damage windows between.
9. **Every stagger check is something the player wants to stop**: a heal, a grab, a looming disaster.
   The boss visibly goes and does it, the bar floats over the boss, and the room reacts when it breaks.
10. **Big moments take time.** Two to four seconds, staged: build-up, one held beat, release.
11. **At least two showpieces per boss**, and at least one caused by what the player does.
12. **The place matters.** The road foreshadows the boss, the entrance comes through the place, the
    arena has one thing the boss uses naturally, and the phase turn changes the arena.
13. **Epic from boss one.** Ashfang is the tutorial and must still feel like an event.
14. **Difficulty climbs to the last boss of each rank and of the game.** Red Gates add moves, never
    just numbers, and never remove telegraphs.
15. **Skill, not stats, is tested.** No enrage timer that only gear can beat. A slow kill meets a soft
    enrage (+10% damage each time, see 2.1) and scores low Dominance; it is not a wall.
16. **Works with or without shadows.** Every mechanic has a way through for a player fielding none.
17. **Sound, music and arena are part of the design, from the first draft** (the user, 2026-12-05). Every new boss
    and every new area gets all three planned with its moves, not added afterwards:
    - **Sound effects:** its own made sounds for each move, step, voice and weapon, in the style of
      `js/core/sfx-new.js` and `tools/slice-sfx.html` (shaped parts, a little different each play, the room echo).
      Steel-clad bodies join `STEEL` in `js/core/audio.js` so the hunter's hits clang on them.
    - **Music:** its own theme (phase 2 too, for a boss) written with `js/core/score.js`, following
      `docs/plan/music-research/` and the rules in `13-score.md`. No half-step bass in 3+3+2 and no roll into the loop.
    - **Arena:** a real place built into the architecture (see rule 12), with the one thing the boss uses and
      the change at the phase turn.
18. **A target time and its own marks** (v0.52.0). Every boss has `par: [fast, slow]`: the soft enrage starts at the
    slow one (the fast one in a Red Gate, `boss/enrage.js`). A buff it gives itself (a stance, a phase haste) shows in the
    row under its bar through `BOSSES[type].status(b)`, and anything it puts on the hunter (poison, a snare) is pushed onto
    `STATUS.you` (`ui/status.js`), each with a pixel mark and plain words for what it does.
19. **Meet an early boss a few moves at a time** (plan 21, v0.99.4). For E-rank and D-rank gate bosses: phase 1 has at
    most 6 kinds of move, and each later phase adds at most 5. A boss's hardest moves are held back until it has been
    beaten once; the next fight's name card says so ("HAS NEW MOVES"). Red versions are not limited, and neither is C
    rank and up. The table is `MOVE_DEAL` in `boss/framework.js`; the quick check counts the moves.

---

## 2. Fight structure

### 2.1 Acts

- A fight is two to four **acts**, each with a name used only in the code and this document.
- An act is a fixed list of **sets** (one to three moves each). When its health gate is reached, the act
  ends at the next seam between sets (8 seconds at most). Health gates are never drawn on the bar.
- **After the list** (changed in v0.15.3). The first time through, sets come in order, so each idea is
  introduced alone. After that the whole list comes round again, shuffled, and never the same set twice
  running. Before, only the last three or four sets repeated, so a slow fight got dull. Sets that call
  for help come only the first time. The code is `nextSetOf` in `js/boss/framework.js`.
- If the player is slow, the boss gains +10% damage every three or four sets. Each act says when that
  starts (`slow`), so adding sets to a list doesn't put it off. The stack halves at the next act.
- Each act turn is a staged 3–4 second beat that adds no more than about 5 seconds.
- Recipe that works: introduce A alone; introduce B alone; A and B together; change the arena; return
  A and B in a changed form; finale.

### 2.2 Length and timing

| Rank | Target length | Acts |
|---|---|---|
| E, D | 3–4 minutes | 2–3 |
| C | 4–5 minutes | 3 |
| B | 5–6 minutes | 3 |
| A | 6–7 minutes | 3–4 |
| S | 8–9 minutes | 4 |

- Warnings: a melee swing 0.45–0.7 s of readable wind-up; an area mechanic at least 1.2 s; a
  signature or staged mechanic 2–4 s; chained strikes about 0.8–1.2 s apart.
- A decision about where to stand every 6–10 seconds; no stretch longer than about 10 seconds with
  nothing to do and nothing to hit.
- A real damage window after every set. Two lethal checks are never closer than 3 seconds.
- Boss health is set from the simulated bot fight at the expected level, scaled for a human's time on
  target (start at 45% of the bot's), then confirmed by the user's own kill times.
- A first clear should take a skilled player one to three attempts at Normal.

### 2.3 Shared systems

| System | Rule |
|---|---|
| Stagger gauge | Holds 200 (`PARTS.full`; it was 100). Fills from hits with a Stagger value; drains slowly. Full: the boss is down for 4 s and takes +30% damage |
| Stagger check | A scripted moment: the bar appears over the boss with a draining timer. Break it in time or the thing it was doing completes |
| Counter | A blue flash on the body in wind-up. A Counter-tagged hit on the front cancels the move and knocks the boss down 2.5 s |
| Break parts | Three per boss, with 5x their old health (Silk's about 3x). **Only aimed hits damage one:** stand on its side with the cursor on it or between it and the floor. Gold corners mark it, and shake a little (with its diamond under the boss bar) when it's hit. A part takes 40% of light attack and skill damage, 80% of heavy attack damage, and all of it while the boss is down, times Sunder. **A break interrupts but never knocks down:** the boss loses its attack, reels for 1 s, and starts its next set 0.45 s later. Staged moments can't be interrupted. Every boss needs `partAt(name)` and `jar()` (`js/boss/parts.js`). A break still changes the fight. Future crafting will use broken parts |
| Grab | Deeper red with a hooked outline; cannot be countered; mash to escape; shadows hitting the grabber shorten it |
| Combos | Since v0.20.0 (Thole, Eschar and Chiyo). A move can end early at its `link` time when its set has another move queued, but only once all of its hits have landed. Sets are longer, and the gaps between moves are shorter |
| Greed answers | Thole and Eschar only. If the hunter has hit the boss in the last 0.7 s and is within 300, the boss may add one extra move to the end of a set (35%, 45% and 55% by act). It snarls and a red ring flashes first. Never twice in a row, never as an act or stagger check is due, and never in the lab |
| Bigger blows | Since v0.20.0, after the user asked for larger attacks and warnings. `bigger()` in `framework.js` grows each blow's shape, and its warning with it, by the boss's `reach`: Thole 1.2, Eschar 1.2, Chiyo 1.15, and 1.18 for Ashfang, the Bell Warden, Matron Silk and Vael. Circles and cones reach further, lanes are longer and wider, and rings reach further out (the safe middle doesn't shrink). Safe pockets and hand-drawn shapes keep their size. **Thole's Outcry is left exactly as approved** |
| Following hazards | Since v0.20.0. In some moves a mark appears where the hunter is standing and hits about 1.2 s later, so standing still in a safe spot isn't enough. Thole: hands from the floor (from Act II). Eschar: falling feathers (once winged). Chiyo: petal cuts, only before she reaches for her sleeve, so the sheathe stays a clear end. They vanish when the boss is down or staggered |
| Clash | When a player smash and a clash-enabled boss strike land within 0.1 s: a short timing contest. Used sparingly, by bosses whose design calls for it |
| Attention | A boss faces whoever holds its attention. Champions hold it more strongly than the player; every boss has at least one move that punishes shadows left unattended |
| Dominance | 0–100, shown only afterwards. Perfect dodges (to 25), counters (to 15), staggers (to 15), parts broken (7.5 each, to 15), speed (to 10), no potions (5), few hits taken (to 15), plus up to 10 for the boss's own trick |
| Mastery feats | Five per boss. Four are standard (no potions; under par time; two parts broken; untouched). The fifth is that boss's own trick. Each feat gives a stat point; all five give a talent point and a title |

### 2.4 Checklist for building any boss

Its own rig or proportions and poses; five to eight moves, each briefed as warning, impact and aftermath;
one signature mechanic; one stagger check; one or two counter windows; two or three break parts with
their effects; recoil, stagger, knockdown and death poses of its own; an arena with one usable feature;
a road with two or three enemy types that foreshadow it; an entrance; an act turn that changes the
arena; two showpieces; the Arise staging; its shadow (role, basic move, signature, level-up traits);
link skill; socket; one weapon and one armour piece; five feats; its Dominance trick; its own voice
and music layers; a boss-lab entry; a simulated bot run; its Red Gate additions.

---

## 3. The questions each boss answers

Adapted from the "Finding a fight's idea" questions in Emberfall's design document. They are a guide,
not a test: an answer may be loose or deliberately broken.

1. What is happening in this room?
2. What question does the fight keep asking the player?
3. What is the rule the player learns, which explains moves they have not seen yet?
4. How does it warn before it tests, and how does the warning belong to the premise?
5. What does each act add?
6. How does it end, and how does the ending show the idea most clearly?
7. What does the Red Gate change? (in the spoiler file)
8. Where does chance come in, and how can the player read it?
9. What do the shadows do here, and what does a player without them do instead?
10. What is this fight's own?
11. What will the player talk about afterwards?

---

## 4. The run of ten

| # | Rank | Boss | Gate | Rig | The idea in a line | Teaches |
|---|---|---|---|---|---|---|
| 1 | E | Ashfang, the Kennel Alpha | Ashen Kennel | quadruped | The pack | Dodge, chain, stagger |
| 2 | D | The Bell Warden | Drowned Chapel | heavy biped | Sound has a shape | Perfect dodge, counter, back attack |
| 3 | D | Matron Silk | The Silk Hollow | spider | The floor is hers | Part breaks, tethers, clearing ground |
| 4 | C | Hale and Hollow, the Twin Executioners | Gallows Yard | two bipeds | Two bodies, one life | Target choice, using the squad |
| 5 | C | The Forge Colossus | Sunken Forge | colossus parts | You fight a place | Break damage, hiding behind things |
| 6 | B | Vael, the Oathless Blade | Hall of Broken Oaths | duelist | He reads you | Variety, restraint, the clash |
| 7 | B | Ixa, the Stormcaller | The Aerie | wyvern | Bring the sky down | Carrying a hazard, grounding a flyer |
| 8 | A | Ysolde, the Lantern Saint | The Unlit Nave | floater | Light is the enemy of shadows | Controlling the arena's light |
| 9 | A | Nhal, the Coiled Deep | The Cistern | serpent | The arena is its body | Fighting inside and outside |
| 10 | S | The Architect | The Index | construct | The System turns on you | Everything |

Vael was built second and Silk fourth, both as D-rank gates. **Thole, an eleventh boss the user asked for, is
the final D-rank boss (v0.17.0).** The order in the game is Ashfang, the Bell Warden, Silk (level 6), Vael
(level 7), then Thole (level 9, open once Vael has been beaten). Silk's gate opens once the Warden has been beaten; Vael's only needs
rank D, as before. Each later boss still needs its own place in the order and a
rank that fits. Decide both with the user before building the next one.

**Eschar (v0.18.0) is the C-rank promotion boss,** from the user's handwritten notes. It has no gate. It's fought from
the hub once Thole has been beaten, and takes the place of the C-rank exam.

**Chiyo (v0.20.0), a thirteenth boss and the user's idea, is the first C-rank boss.** Her gate, the Unswept Garden (level 12), opens
with C rank. Hale and Hollow, and the Forge Colossus, would come after her. Their levels aren't decided.

**The Living Sheath (built after v0.22.0), a fourteenth boss and the user's idea, is the second C-rank boss.** A huge serpent with
a hunter's greatsword stuck through its coil. In the first half it fights with fangs, venom and its tail (which digs and hunts you
from under the ground). Halfway it tears the sword out of itself, and from then on holds it in its jaws or wound in its tail, and
passes it between them. Its gate, the Drowned Grove (level 14), opens once Chiyo has been beaten. The concept, research and moves
are in `tools/serpent/DESIGN.md`. **It must not use Nhal's shapes: no ring of coils tightening round you, and no swallowing.**

## 5. Shape ledger

Signature shapes are owned. Do not reuse one on another boss.

| Boss | Owns |
|---|---|
| Ashfang | cage doors along the wall; a charge that can be baited into the wall; a leap off the wall that slides on past where it lands; circling the player before he strikes; rings of falling embers |
| Bell Warden | expanding rings on water; the swinging pendulum line; inside/outside by chain length, now in three widths; a throw that is dragged back along its lane; the bell rolling round a circle |
| Matron Silk | webs that stay on the floor and can be plucked all at once; the tracked ceiling shadow; the thread tether |
| Hale and Hollow | hook-into-cleave; the bond line between two bodies; weapon exchange |
| Forge Colossus | channels of molten metal running in order; hand sweeps with cover behind anvils; the arm climb |
| Vael | a boss with readable pips; the guard stance; sword rain; swords that each aim, lock and fly in turn, and fly by themselves while he keeps fighting; a cut held far too long; a harmless sidestep in mid-chain; a wide pair of cuts that closes on its gap |
| Thole | a beam that sweeps an arc out to the wall; hands that burst up along branching veins; things thrown out that come back to wherever he is, on threads that can be cut; pairs of bolts with a gap between them; a blow that starts as one move and turns out to be another |
| Eschar | a random sword being put away, which changes its moves; crystal left standing that shatters later; a blow whose copy stays along its line; flying off screen and sweeping across; feathers of light that strike their marks in turn; petals of fire or light; fire breathed in, then out as a rolling wall |
| Chiyo | a sheathe that ends a move and sets off what her cuts left behind; a giant blade somewhere else that copies her empty hand; dashes that curl round you; a cut timed by a falling petal; winding ribbons of petals; drifting clearings in a floor that's all dangerous; a branch that follows you and leaves its path behind; trees to cut down to make a safe spot; a stagger check on someone dancing between five places |
| The Living Sheath | a sword spinning by itself in the middle of the arena while the body goes round the outside (Millstone, the user's; its loop never closes in); rolling as a hoop off the walls; playing dead until you come close; its old skin left as a decoy that bursts; a wall of mud rolling across the arena; its weapon thrown like a spear and chased; one sword falling out of the sky on a mark that follows you; a spiral cut dragged under the floor; which of jaws or tail holds the sword decides what it can do, and passing it is a moment to hit it; something hunting you from under the ground and bursting up; a blade dragged under the floor that cuts up; venom that pools and poisons; shedding its skin (hug the coil, or stop it) |
| Ixa | **a new signature move, because Eschar now has the off-screen flyby (the user asked for it there)**; the carried charge; wind pushing toward an edge |
| Ysolde | a light that stays on, moves slowly and casts real shadows to hide behind (**not a quick sweep: that's Thole's**); lamps going out; stillness in the dark |
| Nhal | the tightening ring of coils; being swallowed; a draining arena |
| The Architect | a tile grid; sealed skill slots; a shadow turned against its owner; replayed echoes |

---

## 6. The bosses

### 1 · Ashfang, the Kennel Alpha (E)

- **Premise.** A hunter's kennel was swallowed by a gate; the lead hound grew into something that
  keeps the rest caged and feeds first.
- **Question.** "Where is he about to be?"
- **Rule.** He always commits in a straight line or a single leap; the wind-up shows where it ends.
- **Road.** Three rooms of collapsed kennels (four since v0.15.1; goals, doors, Spiderlings, Slag Imps, Stormlings and Leapers since v0.15.2). Enemies: Fanglings (lunge), Ridgebacks (armoured elite),
  Howlers (stand back and buff the pack; kill first).
- **Arena.** A round pit with six cage doors in the wall and torches between them.
- **Entrance.** The last cage on the far wall is already bent open. He drops from the ledge above it
  onto a carcass and looks up.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Snap Combo | head low, shoulders roll | two cone bites | sidestep, punish after the second | the second bite re-aims a little |
| Pounce | crouch, tail stiff | circle at the player's spot | dash out late | Act II: three in a row, next one outlined |
| Kennel Charge | scrapes a paw twice | long lane | sidestep; bait it into the wall | hitting a cage door collapses it on him: longer stun, and that cage is gone for good |
| Throat Lunge | **blue flash**, low growl | short fast lane | counter it, or perfect dodge | a missed counter is the hardest hit of Act I |
| Call the Kennel | howls at one cage; the door rattles for 2 s | Fanglings pour from that door | be near it and cut them down as they exit, or collapse it beforehand | Act II: two doors |
| Ember Wake (Act II) | mane flares | his charges leave burning ground | charge lanes now divide the pit | patches fade after 6 s |

- **Stagger check, the Feeding** (at about 60%). He drags the carcass to the centre and eats; his health
  climbs visibly. Break the bar to tear him off it. Broken: he is flung down and the carcass is gone.
- **Parts.** Fang (bites weaker; unlocks Alpha Lunge). Mane (no Ember Wake). Hind leg (the triple
  pounce becomes a double).
- **Acts.** I The Alpha (to ~60%). II The Kennel Opens (to ~25%): cages, embers. III Last of the Pack:
  the torches go out one by one over 3 seconds; he fights lit by his own embers, telegraphs at full
  brightness. He ends with a run of five charges, next one outlined, and collapses winded if all five miss.
- **Showpieces.** The cage collapse (player-caused). The torches going out. The winded collapse.
- **Shadows and alone.** Shadows hold the released Fanglings. Alone: collapse the cages early.
- **Ending.** He falls against the last intact cage. Arise: black flame climbs the corpse from the
  floor up and the shadow shakes itself free of it.
- **Rewards.** Shadow: Striker, cost 5; basic lunge; signature Pack Howl (all shadows attack faster for
  6 s). Link: Alpha Lunge. Socket: Pack Hunter. Forge: Alpha's Tooth (longsword: finishers bleed);
  Kennel Hide (armour: the first hit after a dash is weakened). Own feat: collapse three cages on him
  in one fight.

**Changed in v0.16.0.** 10,600 health and `might` 1.2. From Act II, landing a Pounce throws a ring of embers
until his mane breaks. His sets are longer, and each cage holds five weak Fanglings.

**As built (v0.15.0).** 8,400 health, and 15% more damage. He has shorter openings from Act II, and a
delayed third bite and two charges in a row. He also calls his pack earlier. See section 9 of
`05-progression-gear-jobs.md`.

**Added in v0.15.3**

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Circling Run (`stalk`) | gallops round the player; a lane turns with him, then he digs in and it stops | a lane straight through them, 1.3 s | sidestep once it locks | he rears up and rakes back (0.85 s), so stay out of his way back. Act II: twice, or once on a broken leg |
| Cage Leap (`rebound`) | runs to a door that still has bars (or any door, if none do) and hangs off it for 1 s | a circle where they stand, then a lane where he slides on, 1.6 s | go to the side, not straight back | from Act II the slide burns, unless his mane is broken |
| Ember Shake (`shake`, Act II on) | plants his feet and shakes like a wet dog | rings of embers 180 and 335 out, 1.25 s each, which leave burning ground | stand right beside him, then hit him while he's dizzy | Act III: a third ring. With his mane broken, he pounces instead |

**Changed in v0.20.0 (the user: "bump up the previous bosses (new moves, too)").** `reach` 1.18 (`bigger()`; cage doors, burning floor and
the Call circles keep their size, and lanes he runs along only get wider), `might` unchanged at 1.2, shorter gaps, longer mixed sets, combos (45% of his
recovery when the set goes on), a stagger bar at 85%, slightly quicker bites, and from Act II an ember lands where the hunter stands while he
circles or hangs off a door. Health is unchanged. His bites now only hit inside their cone, and charge and lunge lanes stay painted while he runs.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Scorn Kick (`kick`) | swings his rear round, haunches bunched, tail stiff, 0.65 s | a cone behind him | don't stand behind him for long | a broken hind leg: one leg, a narrower cone; from Act II, burning patches unless the mane is broken |
| Hackle Blaze (`blaze`) | head down, hackles up, flames climb his mane and he glows hotter, then goes still, 1.4 s | a circle round him | get out, then back in (it pairs with Ember Shake) | from Act II it leaves six burning patches; with the mane broken he kicks instead |

### 2 · The Bell Warden (D)

- **Premise.** The warden of a drowned chapel still rings the hours for a congregation long under water.
- **Question.** "Near him or far from him?"
- **Rule.** The chain tells the truth: the more chain he pays out, the further the danger reaches.
- **Road.** Flooded cloisters. Enemies: Drowned Thralls (slow, grab ankles), Chain Acolytes (ranged
  hooks), a Toller (rings a hand bell: a small version of the rings).
- **Arena.** A nave ankle-deep in water, so every ring travels as a visible ripple. Rafters above.
- **Entrance.** The bell tolls from the dark before he is seen; ripples arrive first.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Toll | bell lifted, dropped mouth-down | expanding ring | dash through it late | double and triple tolls at different speeds |
| Long Sweep | lets chain run through his fist | wide swing, outer band | get in close | **Short Sweep**: chain gathered up means close is the danger |
| Pendulum | hurls the bell into the rafters | a line hazard swinging across the nave on a steady beat while he fights bare-handed | fight him in time with the swing | he steps to keep the player in its path |
| Gauntlet Three | squares up | two quick punches and a delayed overhead | wait out the third | the third is the trap |
| Shoulder Rush | drops a shoulder | short lane with knockback | sidestep | knocks the player into the pendulum |
| Overhead Peal | **blue flash**, bell raised in both hands | circle | counter: the bell drops on his own head | a counter here stuns him twice as long |

- **Stagger check, the Requiem** (at about 50%). He kneels and tolls steadily. With each toll the
  water climbs, over four seconds, toward waist height, where movement is halved and Thralls rise. Break
  the bar to stop the tolling; the water drains away around him.
- **Parts.** Bell (a crack: every ring now has a gap in it). Helm (head hits crit). Chain reel
  (no Long Sweep).
- **Acts.** I The Hours (to ~50%). II The Clapper: he tears the clapper out and wields it as a mace with
  the bell as a shield on the other arm. The bell blocks everything from the front, so he must be hit
  from behind or countered.
- **Showpieces.** The bell on his own head (player-caused). The rising water. Tearing out the clapper.
- **Shadows and alone.** A shadow holding his front gives the player his back in Act II. Alone: bait
  the Gauntlet Three and step around during the delayed third.
- **Ending.** He sets the bell down gently before falling. Arise: the shadow lifts the bell and it
  rings without sound.
- **Rewards.** Shadow: champion (bond: Sanctuary); basic mace swing; signature Toll (taunts everything it hits).
  Link: Toll. Socket: Resonance. Forge: Clapper (greatblade: smashes send a short ring); Warden's
  Plate (armour: standing in water or shade restores a little health). Own feat: counter the Overhead
  Peal three times in one fight.

**As built (v0.14.0).** The gate between Ashfang and Vael: D-rank, level 4 and up (7 in
v0.14.0), opened by the D-rank exam. Two road rooms, then the nave (three since v0.15.2, with goals, doors, Spiderlings, Eels and Leapers). The rank and level were my choice, following this order. **Still to
ask the user:** whether to keep Vael's hall at D-rank or move it later. Where it differs from the design:

- *Changed in v0.16.0.* 15,500 health and full damage again (`might` 1), with shorter gaps and stronger
  parts. He has two new combinations (a haul or a charge, each straight into a short blow), and his mace
  now sends out a ring. He calls two weak Thralls at a time.
- *Numbers.* 12,000 health and 85% damage since v0.15.0 (13,000 and 100% before). He can't go below 40% before
  Act II, which starts at 52%, and his closing sequence starts at 20%. Dominance is timed at 3:30 and
  4:50, and also scores the bell landing on him.
- *Rings* run at three speeds, and the note gives the speed: deep is slow, high is quick. After the bell
  is cracked, every ring has a gap.
- *The chain.* Sweeps come singly, in pairs or as three, so he pays it out and gathers it in mid-chain.
- *The Requiem.* If it isn't broken, the nave stays flooded for 15 s.
- *Parts.* Helm (from the front), chain drum (from behind) and bell (from the sides). Without the drum,
  each Long Sweep becomes a Short Sweep. The bell can still be cracked while he is blocking with it.
- *Act II.* The bell blocks only his front. It's off his arm during some attacks, so he's open then.
- *Taunts are new.* An enemy turns to whoever taunted it for 5 s. It works on bosses too.
- *The Toller* is a stooped sexton with wax over his eyes. He carries a lit rack of votive candles, a
  big hand bell and a long snuffer. He has four moves: Ring (the Warden's ring, small and slow), Clout,
  Snuff and Wax. Wax puts his candles out, and they relight one by one. His candles light the room
  around him. He can be raised (cost 2, up to 2) and has a Bestiary page.
- *Rewards built.* His shadow (a champion since v0.15.2: bond Sanctuary, signature Toll). Its trait, Moored, means 35% less
  damage from the front. Also five feats, the Resonance socket, and the Toll link skill, learned by
  cracking his bell.
- *Built in v0.19.0.* The Clapper and Warden's Plate, with new effects (see section 5 of `05-progression-gear-jobs.md`).
- *Not built yet.* The rest point.

**Added in v0.15.3**

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Cast and Haul (`cast`) | swings the bell low behind him with both hands | a circle at the player, 1.35 s; then its lane home, 1 s | step out of the circle to one side, off the line to him | without his drum, a small Toll |
| Three Rings (`out3`, `in3`) | the bell circles over his head on more or less chain | three rings, near to far or far to near: 1.3 s, then 0.95 s each | step into the ring that has just been hit | without his drum, a Short Sweep |
| Rolling Bell (`roll`, Act II) | lays the bell on its side and draws back a foot, 1.35 s | a whole circle through the player, 2.7 s to go round | cross behind it, or stay clear | his front is open until it comes back. He fights on without it, can't start the pendulum, and won't begin anything staged |

**Changed in v0.20.0 (harder, with two new moves).** `reach` 1.18 (the pendulum, the rolling bell and its rings keep their size; the whirl's
three rings grow as a set), `might` 1.1, wind-ups ×0.92 but never under 1.2 s for area moves, combos (half his recovery when the set goes on),
shorter gaps, longer mixed sets and a stagger bar at 85%. The rolling bell's warning now starts just behind the bell, so its back half can't
hit outside it. The Long Sweep looks the same, with a bigger band.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Skimming Bell (`skim`, then a haul) | sinks low, bell out at arm's end over the water, 1.2 s | three circles in a line toward you, where the bell hops | step off the line | a broken chain drum: one splash only |
| Answering Bells (`answer`) | up on one leg, bell raised, listening, 1.2 s | a circle that follows you until 0.45 s before; then two drowned bells answer under you, each marked 1.2 s | keep moving | a cracked bell: one answer, not two. A long opening after |

### 3 · Matron Silk (D)

- **Premise.** A brood-mother has spun a whole hollow into a larder. Everything on the floor is hers to feel.
- **Question.** "Is the ground under me still mine?"
- **Rule.** Web is her ground and bare stone is the player's. She is strong on one and helpless on the other.
- **Road.** Silk tunnels with hanging cocoons. Enemies: Spiderlings (swarm, latch and slow), Weavers
  (lay web lines), Leapers (ceiling drops with a tracked shadow: her move in small).
- **Arena.** A cavern with stalagmites, egg sacs on the walls and web strands she adds to all fight.
  The player's smash finishers cut web; skills with Break burn a wide patch.
- **Entrance.** The room looks empty. A shadow crosses the floor, then she lowers herself on a thread.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Leg Stabs | rears, front legs raised | four to six leg strikes, next one drawn solid | step between them | broken legs shorten the chain |
| Web Spit | abdomen curls under | a line of web that stays and slows | choose where it lands by where you stand | she prefers to cross lines into a net |
| Thread Pull | spits a thread onto the player | a tether; she reels the player toward her jaws over 3 s | cut it with any attack, or wrap it round a stalagmite | on web she reels twice as fast |
| Ceiling Drop | climbs out of view; her shadow tracks the player | circle under the shadow | move late | lands on web: springs straight into another drop. Lands on bare stone: legs splay, long opening |
| Brood | shakes an egg sac | Spiderlings | break sacs beforehand | sacs glow shortly before she uses them |
| Cocoon Lunge | **blue flash**, low scuttle | lane, a grab at the end | counter | caught: wrapped and hoisted; mash, or shadows cut the player down |

- **Stagger check, the Larder** (at about 55%). She hauls a cocoon down from the ceiling and begins to
  feed, healing. If one of the player's shadows was cocooned earlier, it is that shadow. Break the bar
  and the cocoon falls open.
- **Parts.** Front legs, left and right (shorter Leg Stabs; breaking both no longer knocks
  her down). Spinneret (no Web Spit; Thread Pull reels slowly).
- **Acts.** I The Larder (to ~55%). II The Net: she cuts the anchor lines and the floor of web gives way
  in a staged three seconds; the fight drops to a smaller funnel of silk and stone ringed with sacs.
  III (below ~20%) she stops spinning and hunts in the open, faster, all legs.
- **Showpieces.** Making her land on stone the player cleared (player-caused). The floor falling.
- **Shadows and alone.** Shadows get webbed and cocooned, and can cut the player free. Alone: nothing
  to rescue and nothing to rescue the player; the stalagmite wrap is the answer to Thread Pull.
- **Ending.** She curls up as spiders do. Arise: the shadow unfolds leg by leg.
- **Rewards.** Shadow: Controller, cost 4; basic stab; signature Net (roots small enemies, slows a
  boss's turning). Link: Web Trap. Socket: Silkstep. Forge: Matron's Needles (Twin Fangs: back
  attacks slow); Silk Wrap (armour: the first tether, grab or root each fight fails). Own feat:
  never be reeled in.

**As built (v0.16.0).** The gate between the Bell Warden and Vael: D-rank, level 6, and open once the
Warden has been beaten. Three road rooms, then her larder. Code: `js/boss/matron.js` and
`matron-model.js` (her), `js/world/web.js` (webs), `js/monsters/weaver.js` (Weavers).

- *Numbers.* 21,000 health, speed 250 and `might` 1.75. She has three acts, which change at 62% and 26%.
- *Webs.* Up to 120 knots stay where they're laid. Running over them is half speed, but dashing is normal.
  Three lights cut a knot. Finishers, Rend and Toll go straight through. Roads have webs too, but
  never where the player comes in.
- *Moves, with their numbers in `MATRON.moves`.* Leg Stabs (four to six, then both legs), Web Spit (one or a fan
  of three), Thread Pull (toward her bite: run on stone, or cut it), Ceiling Drop (two to four; on silk she's
  straight back up, and on bare stone her legs splay for 2.4 s), the blue Cocoon Lunge (caught: wound in silk, so press to
  break free), and Brood. **New since the plan:** Pluck hits everything on a web, Net leaves a big
  patch, Barbs punish staying behind her, and she bites after a pull.
- *Egg sacs.* A finisher or three lights burst one before it hatches. They hold five, six, then seven weak
  Spiderlings, and none hatch with more than nine enemies in the room.
- *Changed from the plan.* There's no cocooned shadow to rescue, floor collapse or stalagmites. The
  stagger check, act changes and ending were redesigned around her webs, and are in the code rather
  than here to avoid spoiling them.
- *Parts.* Two front legs (1,300 each): each broken one takes a stab off her chain. Spinnerets (1,500):
  breaking them teaches Web Trap.
- *Rewards.* Her shadow costs 5: **bond Common Thread**, signature Her Net, and Larder at level 5
  (30% more damage to anything held in silk or a fallen boss). Her talent is **Silkstep**: a perfect dodge
  leaves a web that slows small and heavy enemies and adds Stagger to a boss. She also has five feats
  ("Bare stone" adds Dominance).
- *The Weaver.* A new small enemy that costs 2 Command. It holds a net between its front legs. It throws the net,
  spits a line of web, or stabs.
- *Fairness.* A hunter stood in 18 places, on stone and on silk, for her ten attack moves. Every hit was
  marked first. The shortest mark was 0.54 s, for a leg stab: it was 0.43 s until she stopped stepping
  closer half a second before each one.
- *Not in the moves test.* Her staged moments. Both Arise endings were filmed after the playthrough found a crash
  in the failed one.

**Changed in v0.20.0 (harder, with two new moves).** `reach` 1.18 (web patches, the pluck marks and the great web keep their size; the
net's drawn web grows with it), `might` 2.0, quicker tells (stabs still marked at least 0.5 s), combos (half her recovery when the set goes on),
shorter gaps, longer mixed sets, a stagger bar at 65%, and in Acts II and III venom drips from the great web onto the hunter's spot (marked 1.2 s).

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Cage (`cage`) | draws all eight legs in under her and sinks low; a glint when her aim locks, 1.3 s | a ring round her, 132 to 281 | stay under her belly or out past her feet | each broken front leg leaves a gap in the ring |
| Venom Rain (`venom`) | braces wide and rears, venom dripping, 0.8 s | 3 to 5 gobs, each marked where you stood as she threw it for 1.25 s | keep moving | they leave small webs, unless her spinnerets are broken or it's Act III |

### 4 · Hale and Hollow, the Twin Executioners (C)

**Redesigned in `14-hale-hollow-and-colossus.md` (a proposal, 2026-12-05, not approved).** The sketch below is from
2026-11-28 and overlaps bosses built since. If plan 14 is approved, it replaces this section and its ledger row.

- **Premise.** Two executioners bound by one oath share one life. One swings; one holds the condemned.
- **Question.** "Which one am I watching, and which one should I be watching?"
- **Rule.** Hollow sets up, Hale finishes. Whatever Hollow just did is the warning for Hale.
- **Road.** A prison yard. Enemies: Wardens (shield, must be flanked), Hookmen (pull the player out of
  position), Condemned (rush and explode on death).
- **Arena.** A walled yard with a central block and four gallows posts. Hooks can catch on posts.
- **Entrance.** Hale is seated, sharpening. Hollow is not there. A hook lands at the player's feet.
- **One health bar, two staggers, two wound tallies.** Damage dealt to each twin is tallied. At zero,
  the more wounded twin falls and the other makes a last stand. The last one standing is the one raised.

| Move | Who | Tell | Shape | Answer | Twist |
|---|---|---|---|---|---|
| Headsman's Drop | Hale | axe straight up, long hold | narrow lane; the axe sticks in the ground | sidestep, then punish while it is stuck | if Hollow is near, he covers Hale with a chain whirl |
| Shoulder Cleave | Hale | rests the axe on one shoulder | half the yard on that side | cross to his other side | which shoulder is the whole tell |
| Hook | Hollow | **blue flash**, underarm wind | lane; pulls the player to him | counter: he is yanked off his feet instead | hook a post and he swings round it into a kick |
| Chain Whirl | Hollow | spins the chain overhead | ring around him, safe close in | hug him | |
| The Sentence | both | Hollow hooks and holds (grab) while Hale walks over, raising the axe | a lethal cleave on the held player | the stagger check, below | |
| The Bond | both | a line of light joins them when close | both hit harder and take less | pull them apart | a shadow can hold one in place |
| Exchange (Act II) | both | they toss weapons to each other | Hale with chains: vast slow sweeps. Hollow with the axe: fast dragging dashes | relearn both | |

- **Stagger check, the Sentence.** While the player is held, the bar is on Hollow; mashing and shadows
  fill it. Broken: the chain goes slack and Hale's cleave lands on the block, sticking fast.
- **Parts.** Hale's hood (head hits crit; he becomes easier to turn). Hollow's reel (no pull; hooks
  only wound). The axe haft (Headsman's Drop no longer sticks, but hits a smaller lane).
- **Acts.** I The Yard (to ~55%). II The Exchange (to 0). III The Last Stand: about a seventh of the bar
  again, alone and wild. Hale left alone takes both weapons and smashes the posts down. Hollow left alone
  strings chain between the posts and fights from the lines.
- **Showpieces.** Baiting Headsman's Drop onto Hollow's taut chain cuts it (player-caused). The
  Exchange. The survivor kneeling over the fallen twin before the last stand.
- **Shadows and alone.** A champion holding one twin breaks the Bond. Alone: posts break the Bond, since
  a hook caught on a post pins Hollow to it for a few seconds.
- **Ending.** Arise is offered only for the last one standing. Owning both needs a second clear with
  the other left for last.
- **Rewards.** (Both are champions, and each needs a bond.) Hale: signature Headsman. Hollow: signature Hook
  and Hold. With both deployed, their signatures combine into the Sentence. Links: Headsman, Gallows
  Hook. Sockets: Sentence, Tether. Forge: Headsman's Axe (greatblade: finishers on downed enemies
  strike twice); Executioner's Hood (armour: killing an enemy during a grab frees the player). Own
  feat: finish the fight having raised each twin (two clears).

### 5 · The Forge Colossus (C)

**Redesigned in `14-hale-hollow-and-colossus.md` (a proposal, 2026-12-05, not approved).** The sketch below is from
2026-11-28 and overlaps bosses built since. If plan 14 is approved, it replaces this section and its ledger row.

- **Premise.** A forge built into a cliff was never shut down. The smith is the building.
- **Question.** "What is between me and that?"
- **Rule.** Anything he strikes with comes from the wall, and anything solid on the floor is cover.
- **Road.** Foundry halls with channels of metal in the floor. Enemies: Slag Imps (leave hot ground),
  Bellows Golems (pull and push), Ingot Bearers (carry ore; killing one leaves a block that is cover).
- **Arena.** A wide forge floor. His head, chest and shoulders fill the top wall; his two hands work the
  floor. Three anvils, a grid of channels, a quench trough along one side.
- **Entrance.** The player walks in on what looks like machinery. The furnace doors open; they are eyes.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Hand Slam | a hand lifts and its shadow darkens the floor | circle, then a ring | leave, then dash the ring | the hand stays down a moment: hit it |
| Sweep | a hand turns edge-on at one wall | the whole floor, swept across | stand behind an anvil | each sweep cracks the anvil it hits; three sweeps break one |
| Bellows | the head inhales; dust streams toward the mouth | a pull toward the mouth, then a flame cone that sweeps | run against the pull, then follow behind the sweep | the lean of the head shows which way it will sweep |
| Crucible Pour | he tips the crucible | metal runs down the channels in order | step across each channel after it has passed | metal in the quench trough makes steam: brief cover from his sight |
| Fist Rain | both hands rise out of view | circles in a marching row | walk the row | |
| Forging | he sets an ingot on the centre anvil | three hammer blows, each a floor-wide shock | the stagger check | |

- **Stagger check, the Forging** (at about 60%). He is making himself a blade. The bar is on the
  hammer hand. Not broken: Act II has a sword, with longer reach on every hand move. Broken: the ingot
  splits and half of it skitters across the floor, still glowing, to be picked up: a molten edge on the
  player's weapon for 20 seconds.
- **The climb.** A staggered hand lies flat for 6 seconds. Running onto it carries the player up the
  arm (movement is guided; attacks are free) to strike the head and chest directly.
- **Parts.** Left hand (Sweep covers less). Hammer hand (shock waves weaker). Chest plate (the core is
  exposed: the only place the last third of his health can be taken from).
- **Acts.** I The Smith (to ~60%). II Tempering (to ~30%): the floor cracks into five plates on molten
  metal; a slammed plate sinks for a while. The camera pulls up to show all five. III The Core: the
  chest opens, and he pours and sweeps without pause.
- **Showpieces.** The climb. Stealing the blade (player-caused). The floor breaking into plates.
- **Shadows and alone.** Shadows hold a hand's attention, splitting the two. Alone: anvils and ore
  blocks are the only cover, so protecting them matters.
- **Ending.** The fires go out from the eyes downward. Arise: two enormous hands of shadow push up
  through the floor.
- **Rewards.** Shadow: Artillery, cost 6; appears only as two hands; signature Hammer and Anvil. Link:
  Forge Fist. Socket: Tempered. Forge: Unfinished Blade (longsword: Charged Edge charges faster and
  burns); Slag Plate (armour: hot ground does not hurt). Own feat: break the Forging and land a
  finisher with the stolen edge.

### 6 · Vael, the Oathless Blade (B)

- **Premise.** A knight who outlived his oath waits in the hall where he broke it, for someone worth
  the fight.
- **Question.** "What have I been doing too often?"
- **Rule.** He fights with the player's own system. His chain has pips, shown above him, and his
  finisher follows from his pip count exactly as the player's does.
- **Road.** A ruined hall of honour. Enemies: Oath-ghosts with sword, spear and shield, each a single
  lesson (parry-bait, reach, guard) that Vael combines.
- **Arena.** A round throne hall hung with banners, the floor littered with hundreds of fallen swords.
- **Entrance.** He stands, bows, and plants his banner. For each shadow the player has deployed, one
  Oath-ghost rises and takes that shadow aside to duel it. The fight in the middle is one against one.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| His chain | pips light above him, one per cut | the player's own light arcs | read the pips: they name the finisher coming | he cancels his chain into a dash, as the player can |
| His finishers | pip count | Rising cut, spin, leaping slam | the same answers that work on the player's own | at four pips the slam leaves a ring |
| Guard | blade raised flat, **white edge** | none: any hit on his front is turned and answered | stop. Get behind him, wait, or use Break | lasts longer each time it catches the player |
| Draw | sheathes; a thin lane appears | three to five line dashes, next one solid | sidestep each | the last one flashes **blue** |
| Remembered | a rune lights on his blade each time the player repeats a finisher | at three runes he parries that finisher on sight | vary finishers; the runes fade as others are used | readable without a word |
| Clash | his smash meets the player's | a timing contest | win it for a long opening | |

- **Stagger check, Oathbreaker** (at about 45%). He drives his sword into the floor and every fallen
  sword in the hall lifts into the air over four seconds. Break the bar and they drop harmlessly; fail
  and they rain, in marching rows, for the rest of the act.
- **Parts.** Visor (head hits crit; he stops reading the first repeat). Guard gauntlet (Guard is brief).
- **Acts.** I The Bow (to ~70%): his chain and Guard. II Remembered (to ~45%): the runes begin, Draw is
  added. III Two Blades: he pulls a second sword from the floor; six pips, banners burning, the ring of
  planted swords closing the arena in. At about 8% the fight holds for the **Final Clash**, a longer
  contest that decides whether he dies standing or kneeling.
- **Showpieces.** The bow and the rising ghosts. The swords lifting. The Final Clash (player-caused in
  its outcome).
- **Shadows and alone.** Shadows fight their own duels at the edge; a shadow that wins its duel joins
  the middle. Alone: the purest version of the fight.
- **Ending.** If the Final Clash is won he kneels and offers the hilt. Arise: he rises already kneeling.
- **Rewards.** Shadow: Striker, cost 5; fights with the player's weapon moves; signature Draw. Link:
  Oathless Draw. Socket: Mirror. Forge: Oathless (longsword: a perfect dodge refills the pips);
  Broken Crest (armour: winning a clash heals). Own feat: win the Final Clash without him ever having
  lit three runes.

**As built (v0.12.0).** Built early, at the user's request for an "Igris-tier" death knight, as the
second gate: D-rank, level 9 and up, opened by the first Ashfang kill. (Since v0.14.0 it needs the D-rank
exam. Its suggested level was 5 from v0.15.0, and is 7 since v0.16.0, with 23,000 health and `might` 1.6. In v0.16.0 he also
got a cut he holds far too long, swords that fly while he keeps fighting, longer chains, shorter gaps, and
closes in if the player keeps away.) Two road rooms, then the hall (three since v0.15.2,
with goals, doors, Stormlings, Wardens and a Golem).
Where it differs from the design above:

- *Him.* Redesigned darker at the user's request, before they had played him. Tall, long in the leg and
  narrow in the waist. His armour is so black that only its edges catch the light. Black iron ribs close
  over a smouldering hole in his chest. His helm is a heavy brow over an empty face, with two burning
  slits, iron teeth, and one horn snapped. He has clawed hands, a fan of blades on one shoulder and
  spikes on the other, and a cloak in rags. Smoke comes off him and the dark creeps over the floor.
  Behind him is a dead sun with a cracked rim, ringed with broken swords. Those swords are his pips: one
  lights with each cut of his chain. His blade is called Vigil.
- *Stance.* He and the Oathsworn stand and walk nearly straight-legged (`upright` in the rig). Only
  moves that need it, such as leaps, dashes and kneeling, bend the knees deeply. The
  Oathsworn are relaxed but disciplined: at rest they slouch onto one leg with their arms loose, and
  they walk with long, unhurried strides (`oathRest` and `oathWalk`).
- *Erratic.* Vael moves as if something else is working his body. He sags and sways with his arms hanging,
  and irregular fits snap his head, wrench a shoulder, make him lurch or shake him (`vaelFit`). He falls
  onto his right step, drags his left leg and speeds up and slows down, at about the same average speed.
  Before a swing he may go limp, and then he is wrenched into it. **For the last 0.24 s before the blow
  he is completely still.** Afterwards he reels. Only his body does this: attack warnings, timing, hit
  areas and damage didn't change (`vaelSwing`, `vaelReel`, `vaelWalk` and `vaelRest`). His shadow moves
  this way too. The user named a FromSoftware knight as the feeling; none of its moves or look are used.
- *Numbers.* 13,000 health. Acts change at 70% and 42%, and the last stand starts at 8%. Parts: visor
  and gauntlet as designed, and the halo, which ends his longest chains. Breaking the visor stops him
  learning finishers at all. Dominance is timed at 4:00 and 5:30, and also scores never being read.
- *Added.* He sinks into a pool of dark and comes up elsewhere, and throws waves of dusk.
- *Entrance.* He faces the hunter and the squad together. The one-against-one duels aren't built.
- *Runes* run from the first act, not the second, and count from his front only.
- *Road enemies.* Oathblade (sword and shield) and Oathlance (spear). Both can be raised as shadows.
- *Rewards built.* His shadow (cost 5, Striker, signature Oathless Draw), five feats and, since
  v0.13.0, his Mirror socket.
- *Built in v0.19.0.* Oathless and The Empty Helm (which replaces Broken Crest).
- *Not built yet.* The Oathless Draw link skill, the B-rank exam, the second
  act's banners, the arena closing in, shadow duels, clashes outside the last stand, and his shadow's
  trait.

**Added in v0.15.3**

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Sidestep (`slip`) | folds at the waist and is dragged off to the player's flank, 0.44 s | none | turn with him; the next cut comes from there | his lit swords stay lit, so count them, not the cuts |
| Halo Volley (`volley`, Act II on) | his swords light, then each swings round to aim | 5 lanes, or 7 in Act III. Each has a 1.25 s warning and locks 0.46 s before it flies. They launch 0.46 s apart | keep moving across them | fewer if his halo is broken. Knock him down and the rest drop |
| Shears (`shears`, Act III) | both blades crossed, then thrown wide | both sides with a gap in front, 1 s; then the gap, 0.95 s | step into the gap, then out of it | the longer one opens again at the end |

**Changed in v0.20.0 (the user had said he was "pretty easy").** `reach` 1.18 (lanes to the wall and dash lanes only get wider; the last-stand
clash keeps its size; his slashes are drawn bigger to match), `might` 1.7, warnings quicker by act (never under 0.45 s for a cut or 1.2 s for an
area), combos, shorter gaps, longer chained sets and a stagger bar at 80%. The plain Dusk Wave can no longer hit someone standing just behind
where its warning starts.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Measure (`measure`) | side-on like a fencer, blade back flat at arm's end, 0.8 s | part of a ring, 2.7 rad wide, from 125 to 342: close under him is safe | step in, or stay well out | a broken visor widens the safe middle; a broken gauntlet narrows the arc |
| Gallows (`gallows`) | bent over, hands at his hip, blade trailing back, 0.95 s | two lanes on one line through him, ahead and behind | step to the side | a broken gauntlet: both lanes 75% as long |

### Thole, the Unyielding (D, the last of the rank)

**As built (v0.17.0).** An eleventh boss, from a sprite the user asked for and then made the "final D-Rank
boss". The full design, his moves and what changed while building are in
`tools/corrupted-knight/FIGHT-PLAN.md`, and his look is in `DESIGN.md` there.

- **Idea.** He can't put anyone down, so whatever he lets go of comes back to him or keeps hold of him.
- **Numbers.** Level 9, 36,000 health, `might` 3.8 (2.4 until v0.20.0), 12% Arise chance. Acts change at 60% and 20%. Counters on
  Litter and Bolt. A shoulder, a blade and a spine can be broken (1,700, 1,700 and 1,500).
- **Gate.** The Long Stair: three road rooms with Watchmen, Bearers and Clutches, then a round hall with four
  slabs that Bolt and Rend can break. Reaching goes round the whole ones.
- **Rewards.** Homeward (bond), Outcry (link skill, from breaking his shoulder), Hold Fast (an 11th socket),
  five feats, and up to 10 Dominance for cut threads.
- **Other bosses.** Ysolde's Wax Hands, the Architect's rotating beam and the Forge Colossus's flame overlap
  with him, so **each needs a new move or shape** when it is built.
- **Code.** `js/boss/thole*.js` and `js/monsters/watch.js`. His moves, warnings and hits share the same times.
  **The user approved Outcry's look and timing, so don't change them.** They found Reaching's first look cartoonish, so
  now the floor breaks, and dark red light from its cracks is the warning (`thole-floor.js`). They said that "looks great". They then asked for
  rot on the hands and more natural body movement, so now his hands stay planted until they tear free, and rot runs off them.
- **Tests.** `tools/thole.html` (189 checks; `&show=` films things) and `tools/duel.html?gate=stair`. Its
  `fair` line says how long each hit's spot had been painted, and marks any that wasn't as BARE.
- **Harder in v0.20.0** (the user: "Eschar and Thole both feel too easy"). Combos, greed answers, hands that follow the hunter from Act II,
  attacks 8 to 14% faster by act, harder hits and a stagger bar that fills about half as fast. Health is unchanged. **Outcry is untouched.**
- His staged moments aren't written here. Don't describe them to the user. His Red Gate version isn't built.

### Eschar, the Burnt (C-rank promotion)

**As built (v0.18.0).** The user's notes, design and move list are in `tools/eschar/FIGHT-PLAN.md`, and its look is in
`DESIGN.md` there (both are only on this computer).

- **Idea.** "Which sword is out?" Silver hits once and it's over. Crystal leaves something behind that breaks later. With
  both out, silver hits first and crystal answers.
- **Sword cycle (phase 1).** One-sword moves, then Draw, then 3 or 4 two-sword moves, then it puts one away. The one that stays
  out is random, but never the same one more than twice in a row. `form` goes by the swords it's really
  holding, so an interruption can't break the cycle.
- **Phase 2, at 50%.** It grows wings and keeps both swords. The whole scene plays the first time, then a shorter version on later
  attempts. **The user loves the full scene, so don't change it.**
- **Vigil, a stagger check at 35%.** If it isn't stopped, the light hits the whole field for about 46% of full health.
- **Fought alone,** with no shadows or potions, like the D-rank exam. This was a suggestion in the plan.
- **It scales to the hunter.** Its health comes from his attack, critical hits and attack speed, and its blows take a share of his full
  health. The numbers are in `ES_FIGHT` and `ES_BLOWS`.
- **Counters** on Turned Away and Embrace. The horns and both swords can be broken (sword hits only count while that sword is
  out). Broken horns shorten Black Bloom and White Bloom, a broken silver sword has less reach, and a broken crystal
  one leaves smaller crystals.
- **Reward.** C rank and +1 Command, once only. It can then be fought again, and the best time is kept. It can't be raised.
  There are no C-rank gates yet.
- **Code.** `js/boss/eschar*.js`, and `EXAMS.C` in `exam.js`. Hit times and places come from the
  animations. Moves in a fight start with `go()`, not `play()` (the viewer's version, which resets everything).
- **Tests.** `tools/eschar-fight.html` (`?only=` runs some of the checks and `?speed` times it), `tools/eschar/check.html` and
  `tools/duel.html?exam=C`.
- **Harder in v0.20.0** (the user: "Eschar and Thole both feel too easy"). Combos, greed answers, phase 1 builds its sets two moves at a
  time (the 3-or-4 rule still holds), falling feathers once winged, `might` 1.1 (was 0.74), Vigil 46% (was 62%, since everything else hits
  harder), shorter gaps, faster walking and flying, and a stagger bar that fills more slowly. **The transformation is untouched.**
- Its staged moments, last act and ending aren't written here. Don't describe or show them to the user.

### Chiyo, "A Thousand Ages" (C, the first of the rank)

**As built (v0.20.0).** Her moves, and how each is beaten, are in `tools/chiyo/MOVES.md`. Her look is in `DESIGN.md` there (both are
only on this computer).

- **Idea.** "Is it over?" Not until the sword is home. She sheathes into her sleeve after most of her moves (the user's rule), with a
  click and a burst of petals, and never fakes it. In phase 2, that same click makes the buds her cuts left behind bloom.
- **The blossom blade (the user's idea).** Her sword turns to petals and becomes a giant blade somewhere else. Her hand shows
  what it will do. She can't cut anyone until it comes back.
- **Numbers.** Level 12, 52,000 health, `might` 4.4 (2.8 at first), 10% Arise chance. Phase 2 starts at 55%, and the last act at 20%. Last Dance is a
  stagger check at about 30%. Counters on Hidden Smile and both slow sheathes. Her hair branch, left sleeve and sword guard
  can be broken (1,900, 1,900 and 1,700).
- **Gate.** The Unswept Garden: three blossom-covered road rooms with older enemies (**no new ones were made**), then a
  moonlit court under a huge weeping cherry.
- **Rewards.** Held Breath (bond), Elsewhere (signature), First Bloom (trait), five feats, and up to 10 Dominance from Nipped in the Bud.
  Broken parts are saved for future crafting, like Silk's and Thole's. **She has no gear, link skill or talent socket yet.**
- **Other bosses.** Pinwheel turns slowly, so the Architect's rotating beam needs a new idea (it already did, because of Thole). Weeping
  Branches is a ring that never closes in, so Nhal can still have his tightening coils.
- **Code.** `js/boss/chiyo*.js`. The fight plays the same animations as the viewer (`CH_ACTS`). `CHM` adds each move's hits, buds and timed
  events. Act options: `planted` is for anything that moves her body while her feet stay put. `wide` pulls the viewer's camera back.
  `CH_LOOK.shade` darkens her to allow for the game's glow, so she still looks like the sprite the user approved.
  A boss can now have a `shot`, which lets a scene control the camera.
- **Tests.** `tools/chiyo/`: `check.py` (13 groups), `bots.py`, `speed.py`, `check.html`, and `fight.html` (`?film=`, `?screen=`, `?road=`).
- **Made harder with Thole and Eschar,** so she stays harder than Thole and at least as hard as Eschar: combos (a move can flow into the
  next once its hits have landed and the sword is home), petal cuts that follow the hunter, attacks 6 to 16% faster by act, shorter gaps and a
  slower stagger bar. **The sheathe rule is untouched:** the petal cuts and the faster speed stop as she reaches for her sleeve, and the
  click still means the move is over. She has no greed answers.
- Her staged moments, last act and ending aren't written here. Don't describe or show them to the user. Her Red Gate version isn't built.

### 7 · Ixa, the Stormcaller (B)

**Before building her, give her a new signature move.** Eschar now has the off-screen flyby, so Strafe below and her
Stormcall link skill, which both use it, need rethinking.

- **Premise.** A storm that never leaves one peak has something nesting in it.
- **Question.** "Where will she come from, and can I make her come down?"
- **Rule.** While she flies she owns the fight; everything the player does in the air phase is about
  bringing her to the ground.
- **Road.** A climb up a storm-lashed peak. Enemies: Stormlings (dive in lanes), Galecallers (push
  toward ledges), Rod Wardens (plant small lightning rods that the player can use).
- **Arena.** An open summit with crumbling edges and four tall iron spires.
- **Entrance.** The summit is empty. Lightning lights a shape inside the cloud, twice, closer each time.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Strafe | she leaves view; wind streaks cross the summit | a lane of lightning breath, then two more, next one solid | step out of each lane | lanes cross near the spires |
| Dive | a growing shadow | circle | dash late | a **blue flash** on some dives: counter to slam her into the ground |
| Gale | wings spread, rears back | a push toward the edge | stand behind a spire | going over the edge costs health and returns the player to the centre |
| Tail Lash | grounded; tail coils | a cone behind her | do not sit directly behind | the answer to careless back attacks |
| Bite and Rake | grounded; head snakes back | two bites and a wing rake to one side | go to the wing she is not lifting | |
| Static | a crackle builds on the player | a circle around the player that grows, then bursts | carry it to a spire: the spire takes the charge | a charged spire strikes her the next time she flies past it |

- **Stagger check, the Eye** (at about 50%). She hovers at the centre and the sky darkens over three
  seconds as rings of lightning close inward. The bar is on her, in the air: ranged skills, Skybreaker,
  charged spires and flying or leaping shadows fill it. Broken: she falls out of the sky.
- **Parts.** Left wing, right wing (each shortens her flights; both broken, she cannot fly again and
  the rest is a ground fight). Tail (no Tail Lash). Horn (forge material only).
- **Acts.** I The Storm (to ~65%): mostly flying. II The Rods (to ~35%): Static begins and the spires
  matter. III Grounded or Unbroken: with both wings broken, a savage ground brawl in the rain with the
  edges crumbling inward; with wings intact, a harder mixed act with faster strafes.
- **Showpieces.** A charged spire knocking her out of a strafe (player-caused). The Eye. Her fall.
- **Shadows and alone.** Ground shadows cannot reach her in flight; the Colossus's hands and any flyer
  can. Alone: the spires do the work.
- **Ending.** She drags herself to the highest rock. Arise: the shadow takes off, and for the first
  time the camera follows something of the player's into the sky.
- **Rewards.** Shadow: Artillery, cost 5; circles off-screen and strafes; signature Stormcall. Link:
  Stormcall. Socket: Static. Forge: Stormhorn (Greatblade, and the weapon type is first granted here:
  Titanfall calls a bolt); Wyvern Scale (armour: no knockback from wind or roars). Own feat: ground her
  with both wings broken before Act III would begin.

### 8 · Ysolde, the Lantern Saint (A)

- **Premise.** A saint who carried a lantern into the dark to save people never stopped, and now burns
  away every shadow she finds, including the player's.
- **Question.** "Where is it dark?"
- **Rule.** Her light is the danger and anything that casts a shadow is safety. The player's shadows
  cannot stand in her light either.
- **Road.** A black cathedral. Enemies: Candle Bearers (small light cones), Wax Hands (grab from the
  floor), Moths (drawn to light; harmless until lit).
- **Arena.** A long nave with eight braziers and two rows of pillars. Braziers can be put out with any
  attack and she relights them. Darkness is where the player's squad is strongest.
- **Entrance.** A far-off point of light grows down the nave until it is clear how large she is.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Lantern Sweep | which hand holds the lantern | a beam sweeping from that side | stand in a pillar's cast shadow; it moves as the beam moves | the cast shadows are drawn exactly; trust them |
| Flare | she covers her own eyes | the whole nave | be in shadow, or turn the character's back to her | lit braziers shrink the pillar shadows |
| Kindle | sends out wisps | slow seekers that relight braziers | cut them down, or lead them into a dark brazier on purpose | |
| Wax Hands | the floor pales in a row | grabbing hands erupt in order | walk the row | a caught shadow is held in the light |
| Afterlight | a pale copy of her stays where she stood | the copy repeats her last sweep 3 s later | remember which hand | the copy's beam is drawn as an outline |
| Reach | **blue flash** (Act III only) | a lunging grab | counter | |

- **Stagger check, Noon** (at about 60%). She lifts the lantern overhead and the nave whitens from the
  top down over four seconds; every cast shadow shrinks toward its pillar. Break the bar before there
  is nowhere left to stand. Broken: the lantern swings wild and she is exposed.
- **Parts.** Lantern glass (the beam flickers: gaps in every sweep). Veil (head hits crit). Censer chain
  (no Kindle).
- **Acts.** I Vespers (to ~60%): sweep and flare. II Vigil (to ~35%): Afterlight and Wax Hands; the
  player starts winning the braziers. III The Unlit: the lantern goes out, by her health or by the
  player breaking it, and the nave is black. She fights on as something pale and fast that hunts by
  sound: when the bell on her wrist rings, moving draws her strike and standing still does not.
- **Showpieces.** Putting out the last brazier floods the nave with the player's own shadows
  (player-caused). Noon. The lantern going out.
- **Shadows and alone.** Shadows burn in light and are doubled in strength in the dark, so the fight is
  a struggle over the braziers. Alone: the same struggle, for cover rather than strength.
- **Ending.** In the dark, she finally lowers her arm. Arise: a lantern lights with black flame.
- **Rewards.** Shadow: Support, cost 5; casts zones of darkness; signature Black Lantern. Link: Black
  Lantern. Socket: Umbral Halo. Forge: Saint's Wick (Twin Fangs: skills cast from darkness cost less);
  Vigil Shroud (armour: standing still briefly hides the player from small enemies). Own feat: have all
  eight braziers dark at once before Act III.
- **Also unlocked here:** Monarch's Domain. The first use is staged in this fight's third act.

### 9 · Nhal, the Coiled Deep (A)

- **Premise.** A city's cistern was built around a sleeping thing, because it was easier than moving it.
- **Question.** "Which part of it is this, and where is the rest?"
- **Rule.** There is always more of it than is showing. Ripples say where the head is; the coils say
  where the player may stand.
- **Road.** Aqueduct tunnels. Enemies: Eels (lane lunges from water), Barnacle Knights (armoured; break
  the shell), Tide Priests (raise and lower water in a room).
- **Arena.** A round stone platform in a flooded cistern. Its body circles the platform in the water and
  drapes across it.
- **Entrance.** The water is still. The whole ring of it rises a hand's breadth at once.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Head Lunge | ripples gather at one point on the rim | a lane from that point | sidestep, punish the neck | two ripple points: only one is the head |
| Constrict | the ring of coils slides inward | the platform shrinks | break a scale plate on the nearest coil: it recoils | three plates round the ring |
| Tail Slam | the tail lifts behind the player | a lane with a ring | dash | |
| Tide Wall | water draws back on one side | a wave across the platform with one gap | be at the gap, behind a draped coil | a recoiled coil makes a new gap |
| Maelstrom | the platform's centre darkens | a pull to the centre, then spouts | run outward; dash the spouts | |
| Swallow | jaws open wide and stay open, hooked red | a grab lane | avoid it, or walk in on purpose | inside: 10 s in its gullet with the heart exposed. Enough damage and it spits the player out, stunned itself. Not enough and the player is spat out hurt |

- **Stagger check, the Deluge** (at about 50%). It rears to its full height and drinks; the water level
  drops visibly over four seconds. Then it will pour it all back. Break the bar and it chokes and
  collapses across the platform.
- **Parts.** Three scale plates (each exposes a soft stretch that shadows and the player can hit at any
  time; each ends one segment of Constrict). Crest (head hits crit). Jaw (Swallow is slower to close).
- **Acts.** I Still Water (to ~65%). II The Ring (to ~35%): Constrict and Tide Wall. III Beached: the
  cistern wall splits, the water drains, and the camera pulls up to show the whole serpent on the dry
  floor. A land fight among thrashing coils, with lanes between them that open and close.
- **Showpieces.** Choosing to be swallowed and cutting the way out (player-caused). The Deluge. The
  cistern draining.
- **Shadows and alone.** Shadows work on exposed stretches while the player handles the head. Alone:
  the Swallow is the main damage window, and a deliberate one.
- **Ending.** It coils around the platform one last time, loosely. Arise: the coils turn to black water.
- **Rewards.** Shadow: Controller, cost 6; rises from pools of shade; signature Undertow. Link:
  Undertow. Socket: Undertow (finisher pull). Forge: Deepfang (longsword: hits on exposed parts
  restore mana); Scale Mail (armour: grabs do half damage). Own feat: be swallowed, and get out by
  damage, twice in one fight.

### 10 · The Architect (S)

- **Premise.** The System that made the player strong has decided the result is an error.
- **Question.** "What do I still have?"
- **Rule.** It can take away anything it gave. What the player earned by their own hands, the chain,
  the dodge, the counter, it cannot touch.
- **Road.** The Index: a white, gridded space where earlier rooms hang like files. Enemies are
  constructs that each use one earlier boss's small move.
- **Arena.** A square floor of tiles in open white space, with four sigil pylons at the corners.
- **Entrance.** A System window opens as it always has. This time it is very large, and it steps out.
- **A note on text.** The Architect speaks through System windows; that is its voice, not instruction.
  Its windows show icons, counts and timers, never an explanation of what to do.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| Rows | tiles light along one edge | rows erupting in a marching sweep | step into a row that has already gone | two directions at once later |
| Cursor | a thin line pivots on the floor | a rotating beam; an arrow shows which way | walk with it | it can reverse once: the arrow flips first |
| Revoke | chains appear on one skill icon | that slot is sealed | strike the pylon bearing the same sigil | broken halo segments remove Revokes for good |
| Quest | a window with an icon, a count and a ring timer | a task inside the fight: constructs to kill, a zone to hold | finish it for a short, strong buff | fail: a Penalty, 15 s of lane hazards under the sand that fills the floor |
| Seize | lines of light rise toward the champion, or the strongest of the pack | the player's strongest deployed shadow turns on them | break the node above it (a stagger check), or beat it down | it fights at its own grade: a better shadow is a worse enemy |
| Demote | a hand passes through the player | the level number on the HUD ticks down; at five ticks, 10 s with no skills | each perfect dodge or counter restores a tick | |
| Reload | the floor flickers back to an earlier state | a pale echo of the boss repeats its last three moves from where it stood, while it acts anew | the echoes are drawn as outlines | |
| Pointer | **blue flash** | a darting lane | counter | |

- **Stagger checks.** The node during Seize. In the last act, **Delete**: tiles turn white from the
  edges inward, permanently. The bar is on the Architect. This is where Monarch's Domain is meant to be
  used: every shadow the player owns rises along the edge and holds the white back while the bar is
  broken, then a Final Clash decides it.
- **Parts.** Halo, in four segments (each removes one Revoke). Mask (head hits crit; Demote slower).
  Core (exposed while it is down; the only way to hurry the last act).
- **Acts.** I Administrator (to ~75%): a calm floating figure of plates; Rows, Cursor, Revoke.
  II Auditor (to ~50%): Quest and Demote; it recalls one signature move from three earlier bosses, in
  its own geometry. III Seizure (to ~20%): Seize and Reload. IV Architect: the plates fall away from a
  figure of cracked blue light the player's size, which fights with chain, dash and counter, the things
  it could not take. Then Delete.
- **Showpieces.** The window stepping out. The champion turning. The army holding the edge
  (player-caused). The last act's duel.
- **Shadows and alone.** Who to bring is the fight's planning question, since the best shadow is the
  one that will be turned. Alone: Seize has nothing to take and conjures a copy of the player instead.
- **Ending.** The windows close one by one. Arise is offered. It always succeeds at the earned grade.
- **Rewards.** Shadow: cost 8; rearranges its plates into copies of other shadows' signatures. Link:
  Override. No socket. Forge: Root Key (any weapon: a skill sealed, on cooldown or unaffordable can be
  used once per fight); Admin Mantle (armour: one debuff per fight is refused). Own feat: finish the
  fight without a shadow ever being seized for more than five seconds.

---

## 7. Between bosses

- Each gate is three or four rooms: two or three fights and, from D-rank on, one rest point where the
  squad can be changed.
- Room enemies exist to teach the boss's shapes in small. Each gate's elite is the boss's signature in
  miniature.
- Rank exams sit after bosses 1, 3, 5, 7 and 9. The job trial sits between bosses 2 and 3.

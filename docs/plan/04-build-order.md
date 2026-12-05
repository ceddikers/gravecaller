# 04 · Build order

How to get from the current slice to ten bosses without losing the thread. Read `00-README.md` first.

---

## 1. Pace rules

These matter more than any milestone below. They come from what went wrong on The Seven Flames, where
content was built far faster than it could be played.

1. **One milestone, one playable build, then stop** for the user to play it.
2. **Every build has a playtest checklist of about five items**, written as things to do and look for.
3. **Nothing new starts until the last thing has been played and liked.**
4. **New ideas go on the "later" list** at the bottom of this file, not into the current build.
5. **Ask before any redesign**, and propose the smallest version first.
6. **No parallel builders** unless the user asks.
7. **Never push to the live site without being told to.** The game is live at
   `https://ceddikers.github.io/gravecaller/` from the `main` branch of `ceddikers/gravecaller`.
8. **Do not describe a boss's staged moments or Red Gate moves to the user before they play them.**

Milestones 1 to 5 rebuild the core. If the game is not fun at the end of milestone 5 with one boss,
more bosses will not fix it; stop and rework there.

---

## 2. Technical groundwork

Done inside milestone 1, not as a separate invisible step.

### 2.1 Layout

Plain scripts with no build step, so the game still opens from a file and from GitHub Pages.

```
index.html
showcase.html              rig and clip viewer, art pilot
js/core/      loop, input, audio, camera, stage tools, save
js/space/     ground maths: gdist, gangle, projection, hit shapes
js/rig/       joints, IK, feet, chains, springs, chase, part sort, outline pass
js/anim/      channel poses and clips per rig
js/fx/        particles, smears, impact frames, shade flame, telegraph drawing
js/combat/    attack data, cancel rules, hit resolution, gauges, tags
js/player/    player controller, weapons, skills
js/shadows/   roster, command points, behaviour, levels, signatures
js/enemies/   small enemies per gate
js/boss/      framework (acts, sets, tells, parts, checks, counters), one file per boss
js/ui/        HUD, hub, talent tree, tooltips, System windows
js/data/      skills, talents, stats, gear, feats
tools/        sim.js (headless fights), lint-timeline.js, balance sweep
docs/plan/    these files
```

### 2.2 Loop

- Fixed simulation step of 1/120 s with rendering interpolated between steps. The same inputs give the
  same fight, which the bot runs need.
- Simulation code never touches the canvas or the DOM, so `tools/sim.js` can run a fight in Node.
- A `?step` mode advances the loop on a timer, because the app's browser pane throttles animation
  frames while hidden.

### 2.3 Checks to run on every build

- Syntax check of every script.
- `tools/lint-timeline.js` on each boss: no area warning under 1.2 s, no melee wind-up under 0.45 s, no
  two lethal checks within 3 s, no idle stretch over 10 s, every move has a named warning, impact and
  aftermath, act count and length within target.
- `tools/sim.js` with a scripted bot at the expected level for each boss: kill time, hits taken, time
  on target. Boss health is tuned from this, scaled to a human (start at 45% of the bot's time on
  target), then corrected from the user's real kill times.
- A frame-time readout in the boss lab; flag anything over 16 ms.

### 2.4 Saves

A version number in the save and a small migration function per version. Milestone 1 migrates the
existing `gravecaller_save_v1`.

---

## 3. Milestones

Sizes are relative: S is a short session, M a full one, L more than one.

### Part one: the core

**M1 · Move and swing** (L)
- Ground-space maths and exact telegraphs (fixes drawn shapes not matching hit shapes).
- Fixed-step loop and the new file layout.
- Biped rig: joints, IK, planted feet, upper and lower layers, chase smoothing, coat and hair chains, springs.
- Moving while attacking, step-in and soft magnetism, the cancel table, hold-to-chain.
- Longsword chain and all five finishers re-animated in three beats. Dash with afterimages and skid.
- Smears, impact stars, hit weight tiers, zoom-punch spring.
- `showcase.html` with the art direction pilot: styles A and B on the player at rest and mid-swing.
- The old wolves and old Ashfang stay as they are.
- **Done when** the eight items of the "not stiff" checklist in `01-feel-and-animation.md` pass.
- **Playtest:** walk and attack at once; chain into each finisher; dash out of a swing; pick art
  style A or B on the showcase page; say which attack feels weakest.

**M2 · Things that react** (M)
- Quadruped rig with real gaits; Fangling, Ridgeback and Howler rebuilt on it.
- Flinch, stumble, launch, knockdown and three deaths.
- Effects pass in the chosen style, reference first: slash crescents, shade flame, impacts, dust.
- Layered impact sounds. Mechanic words removed from the screen.
- **Done when** a light and a finisher produce visibly different reactions on every enemy.
- **Playtest:** clear the two kennel rooms; launch a Fangling and juggle it; watch a wolf run and
  check its feet; say whether hits feel heavy enough; say which sound is wrong.

**M3 · Ashfang rebuilt** (L)
- Boss framework: acts and sets, telegraph language, stage tools, break parts, stagger checks,
  counter windows, attention, soft enrage.
- Ashfang as designed in `03-bosses.md`, on the quadruped rig, with his own poses for every move.
- Dominance as designed; Arise staging with shade flame.
- Boss lab, timeline lint, first bot run.
- **Done when** the lint passes and the fight runs 3–4 minutes for the bot at human scaling.
- **Playtest:** bait a charge into a cage; break the Feeding; counter the Throat Lunge; break the
  fang; say whether the fight felt like an event.

**M4 · The hunter's kit** (L)
- Shadow Step and Riposte, the counter rule for the player, back and head attacks.
- Skill loadout screen and the first four hunter skills with their animations.
- Authority gauge (the crown), the hold-F signature wheel, shadow levels and re-forming.
- Hub rework; in-game tooltips with exact numbers.
- **Done when** a second Ashfang clear with a squad feels different from the first.
- **Playtest:** land a Riposte; fire a signature from the wheel; get a back attack while Ashfang
  faces a shadow; read one tooltip and say whether it is clear; say which skill is dull.

- **As built (v0.12.0).** Everything above, waiting for the user's feedback. Crits stay at 1.8 times (not
  1.6). Only Rising Fang and Vital Thrust can counter. Skills are learned at levels 1, 3, 6 and 9, and
  Riposte with the first Ashfang kill. Fallen shadows return after 20 s, or at once for 15 mana. Level
  traits and second bites exist only for the three kennel shadows. Formations, Presence and the Domain
  are still to come.
- **Also in v0.12.0**, at the user's request: smooth turning for the wolves, 26 new moves (7 for the
  wolves and 19 for the nine Bestiary monsters), and Vael with his hall (see `03-bosses.md`).

**M5 · The Throne, part one** (M)
- Talent tree screen with all 70 nodes laid out and locked ones shown.
- Blade and Phantom branches working, with their mutation sockets and both keystones.
- Ashfang's socket. Feats award points. Free respec.
- **Done when** two clearly different builds can be made and both can kill Ashfang.
- **Playtest:** build toward Unbroken Chain, then respec toward Afterimage; say which nodes are
  boring; say whether the tree reads as wide but not overwhelming.

- **As built (v0.13.0).** Not yet played by the user. 24 of the 70 talents can be learned: 11 Blade,
  11 Phantom, and the Ashfang and Vael sockets. Sealed: the other three branches, the Thousand Cuts and
  Mirror Veil sockets (those skills don't exist yet) and the other eight shadow sockets, which aren't
  named. The numbers are in `js/data/talents.js`, and the tooltips use the same ones.
  - *Rules.* The Throne sleeps until the first Ashfang kill, but points add up from the start. They
    aren't saved: they are level - 1, plus 1 for each boss with all five feats. A branch's rings open
    at 0, 2, 4, 6 and 8 points spent in it, so a keystone is the ninth point, at level 10 without
    feats. Taking talents back is free, one at a time or all at once, but not one that another needs.
    Each skill can also be used plain, without either version.
  - *Launcher.* Its planned effect was already in the base game. Rising Fang now launches armoured
    enemies too, but not the heaviest or rooted ones, or through a guard. Lights hold anything in the
    air up longer and deal 25% more damage to it.
  - *Severance* (longsword): 8.5x, 26 Stagger and 430 units, with cuts 0.2 s later. He can't be hit
    during the dash.
  - *Aftercut* needs a finisher of four pips or more that hits. *Finisher's Rhythm* needs three
    different finishers that hit. The Flourish spends no pips and doesn't count toward the next one.
  - *Predator* works on any side of an ordinary enemy and on boss parts. An enemy can't be exposed
    again for 6 s after it ends. *Ghost Walk* without shadows sends enemies to where he was standing.
  - *Afterimage* appears across from him, lasts 10 s and copies lights, finishers and Ripostes. It
    can't crit or break parts, and enemies ignore it.
  - *Impale* doesn't hold the hunter still. On a boss it only damages the part it struck. Twin Rend's
    crescents do 1.3x a hit, up to three hits.
  - *Pack Hunter* and *Mirror* do 40, 50, 60 or 75% by the shadow's grade. The wolf's bite is a share
    of Ashfang's damage, never the hunter's. Mirror's is a share of the Riposte. It was planned for
    Vael's milestone, but he was already in the game.
  - *Both builds work.* A bot with nine points beat both bosses on all three seeds with either
    keystone. Average times over three fights: Ashfang 40.8 s without talents, 28.9 s with Unbroken
    Chain and 32.1 s with Afterimage; Vael 76.7, 63.7 and 63.0 s. A person will take far longer. Without
    talents, eight bot fights were identical to v0.12.0.

**Checkpoint.** Decide here whether the core is fun enough to build nine more bosses on. (Not answered
yet. Milestone 6 was built first, because the user asked for more while they were at work.)

### Part two: one boss at a time

Each milestone is one boss, its gate and one system. From M9 on, each also includes that boss's Red Gate.

| # | Size | Boss and gate | New rig | System that arrives with it |
|---|---|---|---|---|
| M6 | L | Bell Warden, Drowned Chapel | heavy biped | Water floor; the D-rank exam and Command point |
| M7 | M | (job trial) | | Twin Fangs; raising ordinary enemies; Sovereign branch |
| M8 | L | Matron Silk, the Silk Hollow (**built in v0.16.0**) | spider | Persistent floor state (web); tethers |
| M9 | M | (Red Gates for bosses 1–3) | | Red Gate rules; C-rank exam (**now Eschar, built in v0.18.0**); forging the first gear |
| M10 | L | Hale and Hollow, Gallows Yard | lean and heavy biped builds | Two-body bosses; formations; Umbra branch |
| M11 | L | Forge Colossus, Sunken Forge | colossus parts | Cover; guided climb; Vessel branch; Charged Edge |
| M12 | L | Vael, Hall of Broken Oaths (**fight built early, in v0.12.0**; the rest is in `03-bosses.md`) | his own rig | Clash; weapon swap attacks; B-rank exam |
| M13 | L | Ixa, the Aerie | wyvern | Greatblade; daily quest, keys and the Penalty Zone |
| M14 | L | Ysolde, the Unlit Nave | floater | Light and cast shadows; Monarch's Domain; A-rank exam |
| M15 | L | Nhal, the Cistern | serpent | Inside-the-boss space; remaining hunter skills; titles |
| M16 | L | The Architect, the Index | construct | Sealed slots, turned shadow; the ending |

- **As built (v0.14.0): milestone 6.** Not yet played by the user. The fight, the Toller and the
  rewards are under "As built (v0.14.0)" in `03-bosses.md`.
  - *Ranks.* E to S, saved as `rank` (save version 5). Everyone starts at E. D is the only exam so far.
  - *D-rank exam.* It opens with the first Ashfang kill, from a button in the hub. It's a solo fight
    with no shadows or potions and costs nothing to retry. The opponent is the Measure: the hunter in
    pale stone, using the hunter's own attacks. It has three seals, a blow breaks at most one, and each
    seal broken adds attacks. Its health is 112 times the hunter's attack and it hits for a fixed share
    of their health, so levels and stat points give little advantage. Skills and talents still help.
    It respects Shade Step's decoy and Ghost Walk. Passing, once only, gives +1 Command and opens the
    D-rank gates.
  - *Gates.* Drowned Chapel (D-rank, level 7+, now 4+) and Hall of Broken Oaths (D-rank, level 9+, now
    5+) both need the exam. Saves that had already beaten Ashfang keep the hall, but need the exam for the chapel.
  - *Water.* Any room can be flooded with `water: true`. Level 0 is ankle deep and level 1 is
    waist deep, which halves the hunter's speed. It carries reflections, ripples and splashes.
  - *Floor rings* (`FloorRing` in `js/fx/crest.js`) are shared by the Warden, the Toller, the Measure,
    Toll and Resonance.
  - *Bots.* The slow bot beat the Warden in 101 to 116 s (Ashfang 85 to 110 s, Vael 119 to 141 s). It
    passed all eight exam tries in 52 to 77 s, with 4% to 70% of its health left. A person will take
    longer. Ashfang, Vael and their road rooms matched v0.13.0 exactly in six seeded bot runs.
  - *Speed* on this computer, average frame, over several runs: 4.0 to 6.0 ms for the Warden alone, 6.3
    to 9.8 ms in his second act with four shadows, and 5.9 to 9.7 ms for five enemies and four shadows
    on the road. At 60 fps a frame has 16.7 ms. In those three, at most 10 of 389 frames ran over. A
    stress test with 12 drowned and 8 shadows, about twice the enemies his fight allows, took 10.9 to
    15.8 ms, and 2 to 147 of its frames ran over in the final build. Results depended a lot on how busy
    the computer was: Vael's comparison fight ranged from 5.0 to 12.4 ms. Run in turn, the builds before
    and after the last room and light changes were about the same speed.

- **As built (v0.15.0): progression, Ashfang and Arise.** This isn't one of the milestones above. The
  user asked for these changes after v0.14.0, so they come before milestone 7. What was built, with the
  numbers, is in section 9 of `05-progression-gear-jobs.md`. That file also proposes gear and jobs for
  v0.19.0 to v0.22.0 (moved by v0.16.0, v0.17.0 and v0.18.0). Gear was chosen and built in v0.19.0, and v0.20.0 moved jobs to v0.21.0 to v0.23.0. **Jobs aren't approved, so ask the user before building them or milestone 7.**

- **As built (v0.15.1): the kennel's rooms.** Not one of the milestones. Gear stays at v0.16.0.
  - *Rooms.* Four before Ashfang (was two), from eight layouts in `js/world/layouts.js`: yard, columns,
    pens, run, broken, bridges, cross and den. `picks` in `ROOMS` says which ones each room can be. No
    layout repeats in a run, or in the same place two runs in a row. Until Ashfang has been beaten, the
    first room is always the open yard. `mixes` only split the same enemies into different waves, so the
    road always gives 425 XP (was 304).
  - *Blocks.* Pits and low walls stop everyone on foot. Leaps and Shade Step go over them. Gaps are at
    least 100 units wide. `Nav` finds the way round. Nothing starts an attack across a block, except a
    Howler's shriek. A shadow using a signature across one first appears on its target's side.
  - *Try Again.* In every gate, dying to the boss restarts at the boss, with full health and potions.
  - *Checks.* 419 rules (76 for the rooms), the playthrough, every screen, 64 long fights and 136
    signature checks passed. In 26 full bot runs, no bot got stuck and all eight layouts came up. 25 beat
    Ashfang; a bot that started at level 1 lost. The road took 49 to 79 s. Bots that started at level 2 or
    higher lost little health on it, so it may be too easy. Ask the user. Every layout averaged 4.5 to 6.7 ms a frame, with no slow
    frames. With random rooms off, six bot fights across the three gates matched v0.15.0 exactly.
  - *Not checked.* Sound.

- **As built (v0.15.2): goals, doors, and one champion or a pack.** Not one of the milestones. Gear stays
  at v0.16.0. Code: `js/world/goals.js`, `js/pixel/goal-art.js`, `js/shadows/bond.js`.
  - *Goals.* Slaughter (kill everything), Gatestones (break three), The Marked (kill one named enemy), Three
    Seals (stand in each), The Burning Road (outrun a wall of fire), Iron Floor (a fight on spikes) and A
    Quiet Fire (one gift and no fight). The doors explain the goals, so nothing is explained during fights.
    A small picture near the screen's edge points to a goal that is out of sight.
  - *Doors.* After the first room, there are two doors showing what's behind them and what it pays: a
    potion, healing, 50% more XP or a soul. Their rewards always differ. The kennel (four rooms) offers all
    seven goals; the D-rank gates (three rooms) offer five. A goal is never offered twice in a run, or in
    the same place two runs in a row. A quiet fire comes only in the last two rooms. Until Ashfang has been
    beaten, the first room is a plain fight in the yard.
  - *XP.* `payRoad` and `foeXp` make every room pay exactly its `xp`, whichever goal or enemies come up.
    Totals haven't changed (425, 345 and 600), so three D-rank rooms pay what two did. Enemies a goal brings in
    give no XP or souls, so they can't be farmed.
  - *Marked enemies* have more health, deal 20% more damage, attack more often, can't be staggered for
    3.2 s after a stagger, and have one trait. Bots found hunts too easy, so these numbers went up.
  - *More enemies.* Seven monsters were only in the Bestiary: Spiderling, Leaper, Imp, Golem, Stormling,
    Warden and Eel. They're now on the road, and all can be raised. **They will be less of a surprise when
    their own gates arrive.**
  - *One champion or a pack:* see sections 8.2 and 8.3 of `02-combat-and-skills.md`.
  - *Bugs fixed.* Monsters crashed the game if they died as soon as they appeared. Shadows could warp
    into the fire instead of ahead of the hunter.
  - *Checks.* 730 rules pass: 126 for rooms, 152 for goals, 32 for monsters that die as they appear, and 77
    for squads and bonds. Breaking eight of these rules on purpose made the tests fail each time. All 145
    screens and all 166 playthrough checks passed, as did the long fights and every signature. Some screens
    and fights were rerun, after the test server dropped scripts or a test used an impossible squad.
  - *Full bot runs.* All 27 beat their boss: three per gate with no shadows, a champion and a pack. Nobody got
    stuck. The road took 60 to 84 s in the kennel and 28 to 75 s in the D-rank gates. **Bots reached
    the boss with most of their health, and 20 of 27 had four or five potions (a run starts with three).**
    Ask whether the road is too easy or generous.
  - *Squads.* Six boss fights for each squad, all won by bots:

    | Gate | No shadows | Packs | Champions |
    |---|---|---|---|
    | Kennel, level 3 | 78.5 s | 68 to 74 s | 66 to 72 s |
    | Hall, level 6 | 95.7 s | 80 to 85 s | 80 to 84 s |
    | Chapel, level 5 | 91.1 s | 82 to 83 s | 81 to 89 s |

    Champions are usually safer. In the hall, bots took 29 damage with the Bell Warden, 45 with the Ridgeback and
    97 alone. Not always, though: in the chapel, Vael took as much as no shadows, and packs beat most champions.
  - *Speed.* In a quiet spell, the new rooms averaged 3 to 8 ms a frame with no slow frames. When the computer
    was busy, they averaged 5 to 12 ms, with a few slow frames. They took 0.1 to 0.4 s to build, or about
    0.6 s for the first room loaded.
  - *Not checked.* Sound (11 new sounds), and whether a person finds the rooms harder or easier than bots do.

- **As built (v0.15.3): more moves for the bosses.** Not one of the milestones. Gear stays at v0.16.0. The
  user asked for "a few more moves" in the fights, and I took that to mean the boss fights.
  - *Moves.* Nine new ones, each listed under its boss in `03-bosses.md`, with 15 new sounds. Each
    is introduced alone, then joins longer sets. The boss lab can start any of them.
  - *Dropped.* A backward kick for Ashfang, because the Ridgeback already has one.
  - *Repeating.* Bosses now mix their whole list. See section 2.1 of `03-bosses.md`.
  - *Bugs fixed.* Two lists held the same set twice, so it could come up twice running. Embers still falling
    when Ashfang died could have hurt the hunter. Longer lists would have put off every boss's enrage, so each
    act now sets when it starts. The speed lines in full-circle slashes had corners. The timing
    lint had crashed since v0.15.0.
  - *Checks.* 935 rules pass, 205 of them new. In the new ones, a hunter stands in 18 places for each new
    move. Every hit landed inside a warning, and the shortest wait for a hit was 0.64 s. Breaking 11 rules
    on purpose made the tests fail each time. All 145 screens pass; two failed at first, because the longer
    boss lab panel covered the version text. All 166 playthrough checks passed four times running, after
    fixing a test that tried to kill the hunter while he couldn't be hurt. The long fights pass. All 15
    new sounds play without errors, but nobody has heard them.
  - *Full bot runs.* All 18 beat their boss: two per gate with no shadows, a champion and a pack.
  - *Balance.* Bots won every fight on both versions, apart from one run where the test server dropped a
    script. Ashfang and the Warden (10 fights a row, before enrage went back to its old start) took
    between 5% less and 7% more time. Damage taken went from 46 to 36, 54 to 80, 34 to 38 and 13 to 15 for
    Ashfang, and from 108 to 143, 137 to 136, 68 to 62 and 78 to 96 for the Warden. **Vael came out
    easier at first:** damage taken alone fell from 111 to 88 over 24 fights. He now rests less after his
    halo swords, they hit for 19, and his sidestep is quicker. That made it 102, and clumsier
    bots took 121 against 122 (12 fights). With a Ridgeback it was still 40 against 54 (12 fights).
    The Vael fights came out exactly the same after the enrage fix: bots win before it starts, so
    only the rules test it. **Ask whether he feels easier.**
  - *Speed.* The new moves averaged 4 to 6 ms a frame with one shadow out. Three of about 10,000
    frames took longer than 16.7 ms.
  - *Not checked.* Sound, and how the new moves feel to a person. **Bots win in 60 to 90 s, so they see
    little of the later acts.** A person's fight should last 3 to 4 minutes. The rules play every new move
    from 18 spots, in most of the acts that use it.

- **As built (v0.16.0): squads, stronger bosses, Matron Silk, hordes and Gravecall.** This has milestone 8's boss,
  built early, plus requests from the user. (Gear and jobs have moved again since: see v0.17.0.)
  - *Squads and bosses.* See section 8 of `02-combat-and-skills.md`, and each boss in `03-bosses.md`.
  - *Hordes* (`js/world/horde.js`). Fanglings, Spiderlings, Slag Imps, Thralls and Oathblades are **horde
    enemies**. As enemies in a gate, they have 40% health and deal 70% damage. Shadows, the dead raised by
    Gravecall, bestiary trials and marked enemies keep their full strength.
  - *Waves.* A fight room has three waves. The first and last keep their bigger enemies and have four
    times as many small ones (up to six times as many, to reach 12). The one between is 15 or 16 small ones.
    The very first room has two waves of six. **A room still pays the same XP, so levelling isn't faster.**
  - *Arriving.* At most 14 at once, in packs of about five. Bigger enemies arrive with packs round them.
    Another pack comes when nine are left. Everything arrives well away from the player. Goals send small enemies
    in threes, each three counting as one toward the goal's limit. A Packlord doesn't call into a full room.
  - *Attacks.* Two enemies can attack at once, or up to six in a crowd. Only two of those can be bigger
    ones, and only two can be Slag Imps.
  - *Flames and Gravecall.* See sections 7.1 and 8.1 of `02-combat-and-skills.md`. The first Ashfang kill
    gives Gravecall. Older saves with Arise get it on a free key, or the hub says where to put it.
  - *Skills page.* Now a grid of icons, because the old list ran off the screen. It has room for more skills.
  - *Bugs found by the checks.* Web Trap froze the hunter for two seconds before the throw, because its
    `hold` was also read as a wind-up. Silk's failed Arise scene crashed. A raised Oathblade could have crashed
    if it was hit on the frame it got up. **The live showcase page has crashed on every finisher since v0.15.2**,
    because it never loaded `bond.js`. This build fixes it.
  - *Checks.* All 1,365 rules pass. Breaking 22 rules on purpose was caught each time. Three were missed at
    first, so three checks were added. The playthrough passes in all four gates with no failures. The
    screens were checked in two rounds; those that failed and the new ones passed when rerun. The long fights
    found nothing stuck, and every clip on the showcase plays.
  - *Full bot runs.* All 18 beat their boss: two at level 1 in the kennel, and at each gate's level two
    without shadows and two with a mixed squad.
  - *Balance* (6 fights each, better bots alone): Ashfang at level 3 took 95 s and did 63 damage, the
    Warden at level 5 109 s and 164, Silk at level 6 136 s and 181, and Vael at level 7 152 s and 240. Bots won
    6, 6, 6 and 5. Silk at level 7 with the Warden and two Spiderlings took 106 s and did 34.
    These fights ran before the leg stab fix.
  - *Rooms.* Before hordes they took 13 to 17 s. Now they take 24 to 35 s, and weaker bots lose up to 15%
    of their health in each.
  - *Speed.* Goal rooms average 3 to 9 ms a frame. **The worst case is heavier:** 15 enemies, 12 raised dead,
    two or three shadows and three kills a second average 10 to 13 ms. Up to 5% of frames go over
    16.7 ms, or 16% in the flooded chapel. In big crowds, small bodies redraw a little less often, and
    horde bodies burn away sooner with fewer flames.
  - *Not checked.* Nobody has heard the new sounds. **Nobody has played any of it, so ask how the hordes feel,
    and whether Vael and Silk are hard enough.**

- **As built (v0.17.0): Thole, and two changes to shadows.** Not one of the milestones. **Gear moved to
  v0.18.0, and jobs to v0.19.0 to v0.21.0 (v0.18.0 moved both again).** Thole is in `03-bosses.md`.
  - *Shadows (the user's decisions).* Every gate boss aims at shadows about 10% of the time, down from about 55%,
    and area attacks still hit them. `landBlow` in `combat.js` shows the damage shadows deal in violet, to the
    right of the hunter's numbers. Blows on one enemy within 0.25 s of each other add up.
  - **The 10% rule barely changes the older bosses.** The same bot with Ashfang's shadow won this many of 10,
    before and after (`duel.html`'s `&oldaim` brings back roughly the old rule): Ashfang 5 and 6, the Warden 6 and
    6, Silk 6 and 5, Vael 3 and 2. With so few fights, these differences may be chance. Only Thole was retuned.
  - *Balance.* Bot at level 9 (`smart&slow=0.5&skill=0.65`) with one Elite shadow (Ashfang, the Warden or Silk), 8
    seeds each: it won 11 of 24 against Thole and 14 of 24 against Vael. Wins took about 3:25 against Thole
    and 2:12 against Vael. Solo, a stronger bot (`slow=0.25&skill=0.97`) won 5 of 8 against Thole and 8 of 8
    against Vael. A crash fix and small fixes to warnings came after these runs.
  - *Fixed on the way.* Cutting a thread crashed the fight if it also filled his stagger bar. Outcry could hit
    ground it had already swept. Reaching's first warning appeared late, and vanished in the pause before it hit.
  - *Frame time.* 8 to 12 ms on average, with 6 shadows at 1920x1080. In each scene, 95% of frames took under
    16.7 ms. This didn't include the graphics card's own work.
  - *Not checked.* Nobody has heard the new sounds or played any of it by hand.
  - *Later the same day: stagger and parts.* A friend said bosses stagger too easily, and the user asked for
    longer staggers, tougher parts that need aiming, breaks that interrupt without a knockdown, and points
    that increase part damage. The rules are in `03-bosses.md` section 2.3, and Sunder is in
    `02-combat-and-skills.md` section 10. `js/boss/parts.js` holds the numbers.
  - *The Throne has a tab for each tree, and players now read "light attack" and "heavy attack"* (both the
    user's decisions, in `02-combat-and-skills.md`). Skills has a new PARTS card, and SMASH is now HEAVY.
  - *Fixed: Vael's body.* While he calls his swords, some twitches corrupted the position data for his whole
    body. v0.16.0 had this bug.
  - *Parts, as tested.* The same bot fought each boss 6 times with 60% aim (`duel.html`'s `&aim=0.6`), with and
    without all three Sunder talents, at level 4, 6, 8, 9 and 10. It won all 60 fights, so these show how parts
    behave, not how hard the bosses are. Health left is an average. There were no errors or unmarked hits.

    | Boss | Breaks per fight, without and with Sunder | Boss health left at the first break, without and with |
    |---|---|---|
    | Ashfang | 1.8, 2.8 | 51%, 85% |
    | Bell Warden | 1.5, 2.3 | 47%, 83% |
    | Matron Silk | 1.5, 2.8 | 35%, 74% |
    | Vael | 1.2, 2.2 | 19%, 77% |
    | Thole | 0.8, 2.3 | 32%, 80% |

  - *Tests.* All pass: `thole` (189 checks), `parts` (103, new), `talents` (1,462), `play`, `soak`, the showcase
    (25 clips), the corrupted-knight viewer (192) and the timeline check. A Thole check was wrong when his
    shadow used Reaching twice, and it's fixed. **Nobody has played any of this by hand or heard the new sounds.**
  - *Stats rebalanced (built; the user's yes).* Strength was worth far too much. They keep 3 points a level. The
    rules are in section 6 of `02-combat-and-skills.md`. More starting attack alone either made Ashfang too easy or
    left Strength far ahead, so **each level gives 2 attack**. The usual bot build (60% Strength) stays within 1
    attack of before at levels 3 to 9. Save version 9 keeps points where they are, and tells anyone who has
    spent some that they can reset them.
  - *Builds.* Damage against all Strength, with 28 points at level 9 (12 fights each, a bot that attacks 40% of the
    time, four damage skills): all Agility 76%, all Intellect 74%, all Vitality 51%, Strength with Agility 89%,
    Strength with Intellect 94%. Under the old rules, all Agility did 24 to 28% of all Strength's damage, and all
    Intellect 18 to 25% (from several bot setups). `duel.html` takes `&build=`, `&load=`, `&n=` and `&old2` (old formulas).
  - **All Intellect is still weak in boss fights:** 0 of 10 wins against Vael, 1 of 10 against Thole. Half
    Strength and half Intellect won 5 and 6. All Strength won 10 and 8, and all Agility 5 and 8 (both run before
    the bolt fix below). Bots use skills at random, so a person may do better. Faster mana
    recovery and shorter cooldowns didn't help, so neither was kept.
  - *Bosses, old formulas then new* (12 fights each, stronger bot, 60% aim): Ashfang 9 and 8 wins, the Warden 12
    and 12, Silk 12 and 11, Vael 9 and 11, Thole 10 and 11 (also before the bolt fix). Average winning times moved
    by 10% or less. These differences may be chance. **Check stats again above level 12,** where capped Agility
    and Intellect are worth far more than Strength.
  - *Fixed: two of Thole's unmarked hits* (Two Abreast, near the wall). A bolt that began past the wall had no
    warning but could hit, and on a short path one could hit up to 40 behind its line. The five replayed fights
    with the second bug, and one with the first, are clean now. `duel.html` can still say BARE at a lane's square
    corner. `mile.py` counts each BARE twice.
  - *Tests after this.* All pass: `talents` (1,493), `thole` (193), `parts` (103), `play`, `soak` and the viewer (192).
    The showcase (25 clips) passed before the last Intellect numbers and bolt fix. Not played by hand.

- **As built (v0.18.0): Eschar, the C-rank promotion boss.** Not one of the milestones, but it takes the place of the
  C-rank exam planned for M9. **Gear moves to v0.19.0, and jobs to v0.20.0 to v0.22.0.** The fight is in
  `03-bosses.md`. Pushed on 2026-12-01 at the user's request, but not yet played by the user.
  - *Added without being in the plan.* It can be fought again after a win, with the best time kept. The wings' gust pushes the hunter
    without hurting him. Health limits stop one big hit from skipping a phase. A win in `?lab=eschar` saves nothing.
  - *Save.* `escharSeen` (which scenes have been seen) is added automatically, so the version stays 9.
  - *Balance.* Solo bot (`smart&skill=0.92&slow=0.6`), 24 fights each. It won 13 at level 12, 14 at level 9 and 18 at level
    20. At level 12 it won 20 with mostly Agility, 11 with mostly Vitality, 14 with mostly Intellect, 16 fighting from
    behind, 10 aiming at parts and 13 trying to counter. No errors or unmarked hits. A sharper bot (0.98) won 10 of 12, but that was
    before Gale Step was narrowed. With potions, the 0.92 bot beat Thole 12 times out of 12. **Average winning times were 2:42 to
    3:15, so the planned 4 to 5 minutes isn't proven for a person.** The bots rarely broke a part (about 1 a fight at most)
    or countered (1.3 a fight when trying to), so those need a person.
  - *Tests.* `eschar-fight` (86 checks), the animations in eight directions (`eschar/check.html?part=0/8`),
    Thole (193), parts (103), talents (345), `play`, `soak`, the showcase (25 clips) and the timeline check.
    Two fights each against the five gate bosses and the Measure matched the version before Eschar exactly.
  - *Speed* on this computer at 1280x720, in two runs: about 4 to 6 ms a frame, with the slowest 1% at 7 to 14 ms, and single
    slow frames up to 19 ms. The last scene takes about 9 ms a frame. Thole and Vael usually take 3 to 4 ms. Painting the field takes about 0.2 s, once.
    Drawing the first frame on the test page took 0.43 s with Eschar. Thole and Vael took 0.11 to 0.15 s on their first frames, but they ran later.
  - *Not checked.* Nobody has heard its 44 sounds or played the fight by hand.

- **As built (v0.19.0): gear and crafting.** Chosen by the user. The rules, costs and items are in section 5 of
  `05-progression-gear-jobs.md`. Pushed on 2026-12-02 at the user's request, but not yet played by them.
  - *Code.* `js/data/gear.js` has the numbers, recipes and rules. `js/player/gear.js` has what items do in a fight,
    `js/pixel/gear-art.js` how they look, and `js/ui/forge.js` the Forge and the spoils window. Tooltips use the same numbers as the fight.
  - *The Forge* is a new hub tab. The hunter tries on the picked weapon or armour. A diamond marks anything he can make. Each
    material's tooltip says where it comes from. Results show the gate's materials beside the main window, and small diamonds by
    the mana bar show when an item is ready. The title screen shows what he's wearing.
  - *Save.* Version 10 adds `mats`, `items` and `worn`. Anyone who has already played sees one message about the Forge. Damaged gear data is repaired on load.
  - *Bleeding* never makes an enemy flinch, sets off a guard, or wears down a part or a stagger check. Boss health limits still work.
  - *Balance.* Bots that can be hurt. **Vael**, level 8, 24 fights per item. With nothing, they won 17, in 145 s on average:

    | Item | Won | Average win |
    |---|---|---|
    | Alpha's Tooth at 25% | 21 | 123 s |
    | Alpha's Tooth at 15% (final) | 20 | 127 s |
    | The Clapper | 19 | 132 s |
    | Oathless | 17 | 136 s |
    | Kennel Hide | 21 | 150 s |
    | Warden's Plate | 22 | 141 s |
    | The Empty Helm | 20 | 147 s |
    | Broken Leash | 15 | 144 s |
    | Loose Chain | 16 | 143 s |

    The Tooth's bleed was lowered because it helped most. Broken Leash, Loose Chain and Oathless showed no clear
    change in wins. **The bots don't play around items, so that says little about those three. Dead Sun and Toller's Candle
    weren't measured: in 8 fights each, these bots never lit all four swords, and they had no shadows.**
    **Eschar**, level 12, 16 fights per set: with nothing, 7 wins (170 s). Tooth, Plate and Chain, 11 (159 s).
    Clapper, Hide and Leash, 12 (161 s). Oathless, Helm and Sun, 10 (169 s).
    **The Bell Warden**, level 6, 12 fights each: all won, in 123 s with nothing and 111 s with Tooth, Hide and Leash.
  - *With nothing worn,* 12 bot fights (two against each gate boss and the Measure) matched v0.18.0 line for line.
  - *Tests.* `gear` (204 checks), `play` (with real clicks in the Forge), `talents` (all), Thole (193), parts (103), `eschar-fight` (86),
    one in eight of Eschar's animations, `soak`, the showcase (25 clips), 19 screens and the timeline check. `sync.html?hero` now
    includes the pounce: 8 directions, 1,640 frames, 3 single-frame blips. The real game was checked in a browser with
    `tools/live.html`, which can't save. `sprites.html` already failed in v0.18.0. Thole's full animation check
    (`corrupted-knight/check.html`) was stopped after about 10 minutes, so it wasn't rerun. His art didn't change.
  - *A bug found by the talent tests:* using a skill recalculated his stats every time. Now it only does when Dead Sun's bonus changes.
  - *Speed* in the browser at 1280x720, in Ashfang's room: 2.9 ms a frame with nothing, 3.1 to 3.7 ms with gear. The slowest
    1 to 2% were 6 to 8 ms with nothing, and 9 to 10 ms with gear.
  - *Tools.* `gear.html`, `gear-look.html`, `gear-fx.html` and `live.html`.
  - *New looks.* The user found the first armour "dorky" and asked for "more dark knightish and badass". Separate agents redid the
    armour, weapons and item icons, then his attack animations and the effects of all 9 skills and 8 variations
    (`SkillFX` in `js/fx/fx.js`). Umbral Rend is now a draw cut from his left hip, with the same timing and reach. `SkillFX` never
    uses `Math.random`. Six new ability ideas are only previews (`tools/ability-ideas.html`).
  - *Checked together (2026-12-02).* Without gear, 12 of 12 bot fights still match v0.18.0. In `skill-check.html`, all 17 skill
    versions match the game from before the effects, without gear and in three full sets. The older tests were rerun, and all passed: `gear` (204),
    `talents` (1,494), Thole (193), parts (103), `eschar-fight` (86), `play`, `soak`, 19 screens, 25 showcase clips and the
    timeline check. Without gear, the redesigned art draws all 7,104 test frames the same as the old art. With gear, over 100,140 frames in each
    art style, nothing was cut off and no weapon or plated arm significantly covered his face. `sync.html?hero`: head 5,
    chest 18, apart 4, turn 16, feet 0, tip 1. No gear, RTX 3070: 8.5 to 9.4 ms a frame in the biggest fights, against 8.7
    to 9.3 ms in v0.18.0. A crowd stress test with effects in gear averaged 30.6 ms a frame before and 34.0 ms after. It reads every
    picture back, so it isn't normal play. The balance numbers above are from before the new animations and effects, which don't change fights.
  - *Fixed in that check.* Cyclone Cut, Rising Cyclone's uppercut, Alpha Lunge and the dash cut ignored the weapon's slash colour.
  - *Known.* Without gear, the sword still crosses his face for a few frames. The user said "Leave it as is".
  - *Not checked.* Nobody has heard its sounds or played with any item. How long crafting takes a person isn't known.

- **As built (v0.47.0, "The Score"): plan 13 (`13-score.md`).** The music is played on recorded instruments.
  - Samples are in `music/samples`: VSCO 2 CE, which is CC0, and the Fluid R3 GM soundfont, which is CC-BY. The credit is shown in Options › Sound.
  - The engine is `js/core/score.js`. The songs are in `js/music/*.js`.
  - `core/music.js` picks the song for each place, gate and boss. It switches to the boss's phase 2 at act 2.
  - Each gate floor plays a quiet `-hush` piece. Its fight theme swells in when enemies are near.
  - The old synth themes are kept as a fallback.
  - The style follows Dark Souls, Bloodborne and Elden Ring (`music-research/`).
- **As built (v0.46.0, "Spare Parts"): build 5 of `11-systems-before-bosses.md`.** Not pushed. Tripline and Stair
  Lantern charms (data/gear.js, player/gear.js `Tripline`), Rourke's Dead Man's Draw (`deadDraw`, Spent Brass), trading spares in ui/chest.js (`TRADE`, `spareOf`, `tradeMat`).
- **As built (v0.45.0, "Omens"): build 4 of `11-systems-before-bosses.md`.** Not pushed. `js/world/omens.js` wraps
  Run.fresh, spawnWolf, Run.populate, RedGate.marked/step/over, enterRoom, gainXp, gainMat, startRun, the gate picker and
  Loading.gate. Picks live in `G.settings.omens[gate]`; the run keeps them in `run.omens` (RUN_KEEP).
  After the user asked for bigger effects, the numbers went up (60% health, 50% damage, +3 per pack, 50% boss health)
  and marked enemies got two of five powers (omenMark, POWERS) and come back once (r.omenRise, REVIVE).
- **As built (v0.44.0, "Finds"): build 3 of `11-systems-before-bosses.md`, and a loading screen.** Not pushed. See plan 11
  for what's in it. `js/world/finds.js` wraps Run.populate, RedGate.marked/step/over, Run.dealMems and
  FallenHunter.done; `js/ui/loading.js` holds Loading.go/step/draw, used by the gate picker, RUN AGAIN and resume.
- **As built (v0.43.1): a fix the user found (2026-12-05).** Clicking ENTER GATE in the gate picker did nothing (Enter
  on the keyboard worked). At home the attack keys are eaten every frame so he can't swing indoors, and left click is
  the light attack, so every window but the System window lost its clicks: the gate picker, the Low Gate, the slate,
  the chest. Now nothing is eaten while a window is open. Test: `tools/gate-click.html` (real mouse events).
- **As built (v0.43.0, "Music"): build 2 of `11-systems-before-bosses.md`.** Not pushed. `js/core/music.js`: themes
  as data (tempo, key, scale, a chord per bar, layers), scheduled a quarter second ahead into the MUSIC volume
  (`Sfx.deck()` in core/audio.js), picked each frame by `Music.pick()` from where he is, faded over 1.6 s. Checks:
  `tools/music.html?check`.
- **As built (v0.42.0, "First Gate"): the user's answers to plan 09's open decisions (2026-12-05).** Not pushed. Three tries
  at a Red boss (`RED.tries`, `run.redFalls`, world/red.js): the third fall throws him out and the held haul is lost;
  floor falls cost nothing. Hazard rooms give a choice of memories by how hard the room is (`HAZ_PICK` 2/3/4 by floor, a
  Red floor one harder; `Run.hazardChoice` in world/run.js; the old marks only when no memory is left). The opening
  (`js/ui/opening.js`) plays on NEW GAME on the title's Kennel stage; Escape skips it; `save.opened` marks it seen.
  Checks: `tools/v42-test.html` (27 ok). Pictures: `tools/opening/shot.html` into `tools/opening/shots/`. What comes
  next is in `11-systems-before-bosses.md`.
- **As built (v0.41.1, "Red Polish"): a polish pass the user asked for (2026-12-05).** Not pushed.
  - In the Red Hollow, a move that rings web round the hunter now tears most of it away as it snaps. A third stays on the floor,
    frayed, so the floor doesn't fill up with rings. One of Red Matron's poses leans with each pull instead of standing still.
  - Every new Red move was stepped through and cut into pose sheets (`tools/red-poses.html?b=matron|thole|vael|ashfang|bell`).
    No broken or frozen poses were found. The long Red warnings hold one pose for a second or more, but each boss still
    trembles or twitches through them.
  - The old Red test pages (`tools/red-test.html`, `red-shot.html`, `options-test.html`, `options-shot.html`) loaded the game from
    a server path, so they gave nothing when opened from disk. They load it from the folder now. `red-test` passes (45 ok).
  - Tests, one or two at a time: red-matron-deep 50 ok, red-test 45 ok, red2 34 ok. Nothing played by hand.
- **As built (v0.41.0, "Red Variations"): Red moves come out differently.** After the user asked that Red Gate moves feel
  different and that there be new ones (2026-12-04). **Not pushed; not played.** What changed is written only in
  `SPOILERS-red-gates.md`.
  - All five Red bosses (Ashfang, the Bell Warden, Matron Silk, Vael and Thole) do most of their moves a Red way and have
    three or four new Red-only moves, which come up in their Red acts. Each boss file calls its Red file only when the
    fight is Red, so the normal fights are unchanged.
  - *Checks.* One deep test per boss in `tools/`: `red-ashfang-deep-test` (74), `red-bell-deep-test` (89),
    `red-matron-deep-test` (50), `red-vael-deep-test` (63), `red-thole-deep-test` (37, in four parts). Each checks that
    every Red move hits inside its warning and misses outside it, that warnings keep the minimums, that a minute of each
    act runs without errors, and that the normal fight is the same. Not seen on screen yet.
  - *Playtest checklist.* Fight any Red boss you've already beaten. Say which moves surprised you, which felt unfair, and
    whether any new pose looks stiff.

- **As built (v0.40.0, "The Red Watch"): Red Thole.** The rest of build 7, after the user answered decision 3 with "You
  write them secretly" (2026-12-04). **Not pushed; not played.** His additions are written only in
  `SPOILERS-red-gates.md` and were never shown to the user. Outcry and phase 2's balance are untouched.
  - The Red Long Stair opens at C-rank once he is beaten. 35% more health, 20% more damage, a red cast and light, his
    additions (`js/boss/thole-red.js`), and a feat with a title. He joins the Red Roll's list.
  - *Checks.* `tools/red3-test.html`: 13 checks (his numbers, each addition, the feat, the normal fight unchanged, the gate
    opening). Not run: bots on Red, and a clear by hand.
  - *Playtest checklist.* Open the Red Long Stair. Say what you noticed first, what felt fair and what felt cheap, try for
    the feat, and say what you'll remember.

- **As built (v0.39.0, "The Roll"): the Roll, titles, scarf colours, two lost parties, and the Old Wound.** Build 8 of
  `09-home-runs-red-gates.md` (Parts C and A), after the user said "push and keep building" (2026-12-04). **Pushed after "Push it" (2026-12-04);
  not played.**
  - *The Roll* (`js/world/roll.js`). Every gate boss he has beaten, in gate order, one after another. It opens at four bosses,
    from a THE ROLL button in the Mastery tab (Pell's desk). One life: health carries, three potions to start and one more
    after each kill (six at most), and shadows come back whole for each fight. No memories or boons. Between fights there is
    a pause card with each split, the best for each boss and the time so far, and ON TO <NEXT>; it moves on by itself after 10 s.
    Each fight is a FIGHT AGAIN, so it pays nothing. It keeps how far he got, the whole time and each boss's best split. The
    first time through: the title Rollcalled and the ASH scarf. A RED button opens once every Red boss he can reach has
    been beaten on Red (at least two), with the title Red Ledger and the EMBER scarf. Dying ends it: the death screen says
    where, with ROLL AGAIN.
    Not built from the plan: the short walk between arenas is a pause card.
  - *Titles.* Chosen in the Status window at home (click one to wear it, click again to take it off; each one's tip says what
    it was for). It shows under his rank at home and in the System window. New sources: all five feats of a boss (Packbreaker,
    Hourkeeper, Silkcutter, Oathtaker, Stairwalker, Petalfall, Sheathbreaker; given on coming home, old saves included), a whole lost party,
    and the Roll and Red Roll. The title screen doesn't show it yet.
  - *Scarf colours.* The scarf the job and gear looks all keep takes the chosen colour (a look of its own on top of
    `gearStyle`). Chosen beside the titles once there is more than one.
  - *Lost parties* (`js/world/lost.js`). The Kestrel Party (the Kennel) and the Bellringers (the Chapel), four hunters each, a name and one line apiece.
    A full run's 'hunter' find (floor one or two) is the next one he hasn't found: a hunter against the wall with their
    party's lantern still burning, behind its room's pack. A window says who they were and how many are found. Two found:
    the party's memory can be offered by fallen hunters (KEPT LIGHT: a perfect dodge throws a shadow knife at whoever
    struck; THE HOURS: every third skill costs no mana). All four: a title (Lamplighter, Bellringer). Pell's registry has four
    lanterns; the first two belong to these parties and burn brighter for each one found. Other gates have no party yet.
  - *Old Wound.* A gate's 'wound' find, for the first four gates: a cracked stone with what the boss left behind (Ashfang's fang,
    the Warden's reel, Silk's spinneret, Vael's visor). Five blows break it, and that part starts the boss fight at half.
    Kept through TRY AGAIN.
  - *Checks.* `tools/roll-test.html` (lost hunters, the party memory, the title, the old wound on the boss, both party
    memories, the whole Roll with carried health and potions, the prize, a death in it, the scarf in his look, boss titles at
    home, the lantern lit). Pictures `tools/polish/shots/roll-*.png`.
  - *Playtest checklist.*
    1. Run the Roll once. Say where you died and whether you'd go again.
    2. Find a lost hunter, then go home and look at the lanterns by Pell's desk.
    3. Break an old wound and fight the boss. Did it feel worth it?
    4. Wear a title. Is anything you expected missing from the list?
    5. Is the pause between Roll fights long enough, or too long?

- **As built (v0.38.0, "More Red"): Red Matron Silk and Red Vael.** Build 7 of `09-home-runs-red-gates.md` (Part B, the
  second Red build), after the user said "keep building off the plan now" (2026-12-04). **Pushed with v0.37.0 and v0.38.0 together (2026-12-04); not played.** What
  the two gain is only in `SPOILERS-red-gates.md` (not in git); Red Thole waits for the user (decision 3 of plan 09).
  - *Opening.* The Red Silk Hollow and the Red Hall of Broken Oaths open at C-rank once their boss is beaten, on the same
    gate-card tab as the first two. Fight Again offers RED for them once a Red clear exists.
  - *The bosses.* 35% more health, 20% more damage, a red cast and red light before either moves, and their additions,
    which build on the fights as they are now (the spoilers file's first ideas were checked against v0.36.0 and v0.37.0 and
    changed where they no longer fitted). Code: `js/boss/matron-red.js`, `js/boss/vael-red.js`, called only when `this.red`
    is set. One small shared hook: `player/kit.js` counts which skills he uses in a run.
  - *Feats.* Each has its own feat and title (in `RED_FEATS`, `js/world/red.js`).
  - *Checks.* `tools/red2-test.html`: 32 checks (both Red fights' numbers and additions, their feats, the normal fights
    unchanged, the gates opening at C-rank, 25 s of each last act with no errors). The normal move tests for both still
    pass. Pictures `tools/polish/shots/red-*.png`. Not run: bots on Red (target: the strong bot wins about half), and a clear
    by hand.
  - *Playtest checklist.*
    1. Open the Red Silk Hollow. Say what you noticed first about her.
    2. Open the Red Hall. Say what you noticed first about him.
    3. Which of the new things felt fair, and which felt cheap?
    4. Try for each feat (the results screen names them once earned).
    5. Say what you'll remember from each fight.

- **As built (v0.37.0, "Broken Word"): four new moves for Vael, and names for all of his.** The last early-boss build of
  `10-early-boss-moves.md`, after the user said "build vael" (2026-12-04). **Pushed with v0.37.0 and v0.38.0 together (2026-12-04); not played.**
  - *Broken Word.* He starts a cut and stops it halfway (it hits nothing), then cuts from the other side. The floor never
    lies: the mark shows where the true cut will fall from the first moment, while his body says the other side. Act III
    puts a real cut in front of it.
  - *Kneel.* He goes down on one knee with the point in the floor for 2.4 s. Every blow the hunter lands is counted (a
    number over him, a sword lit) and he feels 60% of it. Then he rises with a blue cut: 52 degrees wide if he was left
    alone, 29 degrees wider and 5 damage heavier for each blow, up to five. It can be countered, so greed has an answer.
  - *Borrowed Blade.* He throws one of the hall's swords along a lane; it stands where it lands. After 2.6 s it is called
    home: the way back to him is marked for about a second (it follows him until the last 0.4 s) and it flies through
    whatever is between. Up to three can be out; a fourth becomes a Broken Word.
  - *Sworn Circle.* He draws the point of Vigil round on the floor: a ring 340 across the middle of the two of them. For
    10 s its edge burns whoever stands on it (every half second), and while the hunter is inside it his warnings are 12%
    shorter. It ends early if he is knocked down. Not built from the proposal: ending it when either lands three hits.
  - *How they were made.* Broken Word, the rise and the throw are new swings in his own swing engine and use poses he has
    (the right and left cuts, the rise, the thrust); Kneel and the circle are new states with their own poses (his kneel
    from the intro, and the sword dragged round). Range tags and rests for each; all his moves are named in WATCH.
  - *Checks.* `tools/vael-moves-test.html`: 18 checks (which side Broken Word falls, the count and the widening rise,
    the throw and the flight home, the cap of three, the ring's edge, inside and pace, and a minute of each act).
  - *Playtest checklist.*
    1. Broken Word: do you read the floor or his body? Is it fair once you know?
    2. Kneel: is it tempting to hit him, and can you counter the rise?
    3. Borrowed Blade: do you notice the sword standing there, and its way home?
    4. Sworn Circle: does the burning ring change how you fight, or is it just in the way? Is its edge too loud?
    5. He was "pretty easy" before. How is he now?

- **As built (v0.36.0, "The Loom"): four new moves for Matron Silk, and names for all of hers.** The third early-boss
  build of `10-early-boss-moves.md`, after the user said "build then push" (2026-12-04). Pushed with v0.33.1 to v0.35.0.
  **Not played.**
  - *Cradle.* She gathers silk watching one of his shadows (the nearest not already hanging); the mark follows it until
    the last 0.4 s. Caught, it is wound up and hoisted on a thread, out of the fight for 9 s or until he cuts it down: any
    attack of his thrown beside it. With no shadow out she nets him as before; with her spinnerets broken she bites.
  - *Tightrope.* One taut line through him to the wall (it hits, and stays as silk). Then she runs it: up to four marks
    along it, a needle into each 0.36 s apart. Then she plucks it and the whole line snaps, wider than it was laid.
    Stepping off the line avoids all three.
  - *The Loom.* Four threads laid side by side the way she faces, one of them straight through him. Then she scuttles
    to the end of the row and darts across all four; where her path crosses a thread it bursts. What is left is a grid
    of slow silk.
  - *Empty Dress (Act III).* Her shed skin is left standing where she was, reared as if to stab, pale and dark-eyed, with
    no mark on the floor in front of it. The real mark is under him: her shadow, following until the last half second.
    The skin comes apart and she falls on the spot, as from a drop (so silk under it springs her, stone splays her).
  - *How they were made.* New states in her own move machine, with new poses built from her rig's own controls (gather,
    run, pluck, the dead-still skin). The Cradle is a kind of Snare (`Cradle`, in `shadows/bond.js`). Sets: Act I has
    Tightrope, the Loom and Cradle alone; Act II pairs them (Cradle into Needlework, the Loom into the Dart, Tightrope
    into the Needle Cage); Act III adds Empty Dress. Range tags and rests for each. All her moves are named in WATCH.
  - *Checks.* `tools/matron-moves-test.html`: 20 checks (each move's hit and safe places, the cut-down, the broken
    spinnerets, the act gate, and a minute of the real fight in each act).
  - *Playtest checklist.*
    1. Cradle: is it clear your shadow is caught and how to free it? Is 9 s too long to lose it?
    2. Tightrope: do the three beats (line, needles, snap) read, and is the snap fair?
    3. The Loom: can you find the gap between threads in time, and see the dart coming?
    4. Empty Dress: do you notice the dark eyes and the mark under you, or does it feel like a cheat?
    5. With four more moves, is she too long a fight?

- **As built (v0.35.0, "Quarter Hours"): four new moves for the Bell Warden, and names for all of his.** The second
  early-boss build of `10-early-boss-moves.md`, after the user said "keep going" (2026-12-04). **Pushed with v0.36.0; not
  played.**
  - *Quarter Hours.* Four tolls where he stands, turning a quarter each time (either way round), each ringing a quarter
    of the floor out to 560 and each sooner than the last (1.1, 0.9, 0.78, 0.66 s). The safe place is always the quarter
    that has just rung. Damage 20 each.
  - *Slack Water.* He drives the bell down into the water and holds it for 1.8 s; everything within 900 is drawn in at
    175 a second (rings run inward to show it). Then it comes up: the blow under the bell, and two waves go out, a fast
    one and a slower one behind it.
  - *The Drowned Choir.* His foot comes down as for the Drowned Answer, with one bell under the hunter; then rows of
    drowned bells ring every half second, each row 150 further from him, across the whole nave. One bell in three is
    silent and the silent place moves along one with each row, so the way through is a slant. In Act II it leads into
    his clapper cuts.
  - *Chain Line.* The Long Cast, and then the chain is left lying to the bell and heaved sideways: it sweeps 110 degrees
    out to where the bell lay, and shoves. His other side is safe. Reel broken: he has no chain to cast (as before).
  - *How they were made.* All four are new strikes in his own strike engine and use poses he has (the toll, the peal,
    the stamp, the long swing); the new part is what each does. No new animation was drawn for him, unlike Ashfang's
    chain. Sets: Act I has Slack Water, Quarter Hours and Chain Line alone; Act II pairs each with a clapper move and
    adds the Choir. Range tags and a long rest for each. Every one of his moves has a name in the WATCH list.
  - *Checks.* `tools/bell-moves-test.html`: 13 checks (the quarter turns, the pull, the two waves, the marching rows, the
    side the chain sweeps, the broken reel, and a minute of the real fight in each act).
  - *Playtest checklist.*
    1. Quarter Hours: can you read which way he is turning in time, and is the last toll too quick?
    2. Slack Water: does being pulled in feel fair, and can you dash both waves?
    3. The Drowned Choir: can you see the slanting gap and walk it?
    4. Chain Line: is it clear which side the chain will sweep?
    5. Do his new moves look too much like his old ones, since they reuse his poses?

- **As built (v0.34.0, "Pack Law"): four new moves for Ashfang, and names for all of his.** The first of the four
  early-boss builds in `10-early-boss-moves.md`, after the user said "Yes, Ashfang first" (2026-12-04). **Pushed with
  v0.36.0; not played.**
  - *Choke Chain.* He takes the kennel chain on his collar in his jaws, hauls his head round, and whips it low: a band
    from 150 to 390 out over 250 degrees, and nothing close in under him. Hind leg broken: 300. The chain is drawn link
    by link from his jaws. Tell 1 s, damage 26.
    **The chain is a real chain (the user, with two pictures: "make it look like an actual chain and have it move like
    an actual chain ... give it its own physics and actual links together").** It is a row of joints with weight
    (`chainMake`, `chainStep`, `CHAIN` in `boss/ashfang.js`): each keeps its speed, falls, and drags on the floor at a
    steady rate; the links are rigid, pulled true 16 times a step, and that alone moves the far end. He works only his
    end of it (the grip of his jaws and neck eases off down the first two thirds), so the bend runs down the chain and it
    straightens as it comes round. The throw takes 0.36 s. **The chain itself is the hit:** whoever stands in the marked
    band is struck as the outer part of the chain sweeps past them, not all at once. It is drawn as heavy rusted links,
    one flat with the floor showing through it and the next edge-on through that, turned the way the chain runs. The
    blade-like arc that used to follow it is gone (dust where it scrapes instead). Afterwards he gathers it back in.
  - *Run the Bars.* He bolts for the wall while the whole outer ring (160 deep) is marked, then runs one lap in 2.6 s with
    his claws on the bars; the ring catches behind him and burns 6 s. He hits what he runs into. A door that came down on
    him earlier is rubble and throws no sparks, so the floor in front of it stays clear.
  - *Pack Law.* One bark. Up to five Fanglings out stop dead, a lane runs from each to the hunter, and they all go at
    once; then he comes last with his blue lunge (so it ends in a counter). With no wolves out it is only the lunge.
  - *Jaw Lock.* A pounce that pins: belly down for 1.15 s with the spot following until the last 0.35 s, then he lands
    on it. The hunter is held for up to 2.6 s and loses 3% of his health every half second. Four presses of any attack
    break it (he is thrown off: an opening of 1.6 s and 25 stagger), and so does any shadow hitting him. Fang broken: he
    can't hold on, and it is only the landing. While anything holds the hunter the HUD now says PRESS ANY ATTACK TO BREAK
    OUT with a diamond for each press left (this covers Matron Silk's silk too), and a tip explains it the first time.
  - *Where they come.* Act I: Choke Chain, Jaw Lock, Run the Bars on their own. Act II adds Pack Law and pairs (Choke
    Chain into Scorn Kick, Jaw Lock into Worry, Run the Bars into Cinderfall). Act III chains them harder. Range tags:
    chain and jaw at mid range, bars from far, pack from anywhere, each with a long rest.
  - *Names.* Every Ashfang move has a name in the Bestiary's WATCH list (Kennel Bite, Worry, Cinderfall, Bar-Breaker, The
    Long Run, Throat Lunge, Open the Cage, Circling Hunger, Off the Bars, Shaking Embers, Scorn Kick, Hackle Blaze, and the
    four new ones).
  - *Checks.* `tools/ashfang-moves-test.html`: 19 checks (each move's hit and safe places, the broken-part changes, the
    break-out and the shadow rescue, and a minute of the real fight with the new moves in his sets). Pictures:
    `tools/polish/shots/i-*.png`. Not done: no new sounds were made (they reuse his own and the chain's), and Red
    Ashfang's sets don't use the new moves.
  - *Playtest checklist.*
    1. Fight Ashfang (or WATCH him from the Bestiary and call each new move). Does Choke Chain read as "get in close"?
    2. Run the Bars: is 6 s of burning ring too long, and did you find the gap at a door you had dropped on him?
    3. Pack Law: with wolves out, is there room to get through, and does his lunge after it feel fair to counter?
    4. Jaw Lock: is four presses right, and can you tell what is happening while he holds you?
    5. Is he too hard now for a first boss, with the tutorial tips firing in the same fight?

- **As built (v0.33.1, "The Chest"): a polish pass over the menus, home and items.** After the user said "Push and lets
  continue polishing menus and hubs and items overall! Make sure everything is crisp" (2026-12-04). Not one of plan 09's
  builds. Every menu was pictured with a well-along save (`tools/polish/shot.html`, `shoot.sh`) and looked at. **Not
  pushed; not played.**
  - *The chest (the user's own idea, mid-pass: "maybe we dont need that list at the bottom and just show the items needed
    in the X / Y amount in the crafting. the bottom menu can just be what the player sees when they check their chest").*
    The Forge's grid of every material is gone (it ran out of the bottom of the window); the Forge shows only what the
    picked item takes, X / Y. His own chest stands against the back wall between the Low Gate and the banner
    (`homeSprite.chest` in `world/home.js`, a domed iron-banded chest with a violet clasp). F opens YOUR CHEST
    (`js/ui/chest.js`): every material in three groups (from the gates, keepsakes, broken parts) with how many he has of
    each group, and for the one under the cursor (or picked with the arrow keys) where it comes from and what it goes
    into, X / Y for each item. F or Escape shuts it. Checks: `tools/polish/chest-test.html`.
  - *The Forge.* The item rows are taller with the icon inside them (it hung over the row edges); the tabs read WEAPONS,
    ARMOUR, CHARMS and have room; the item card has the full height.
  - *The Bestiary.* Its 16 monsters were squeezed into rows too short for two lines, so the names ran over each other.
    Now the list scrolls to keep the one picked in view (the wheel scrolls it too), and a bar shows where you are.
  - *Bestiary tabs and locks (the user: "make there be tabs for normal enemies and boss monsters and make sure they're
    only viewable once you have encountered and beat them").* MONSTERS and BOSSES tabs (Tab switches). A monster shows
    once he has killed one in a gate (`s.met`, kept since v0.33.0), raised it, or cleared its gate (for older saves); a boss
    once he has beaten it. The rest are dark rows ("? ? ?", NOT YET MET / NOT YET BEATEN) that can't be picked, and each
    tab counts how many he has seen. A boss's page: where it is, times beaten, best time, his FIGHT AGAIN best, his shadow
    of it, the parts to break and what they leave, its keepsake, and FIGHT AGAIN for gate bosses. **WATCH** takes him into
    its own arena (the boss lab made for him: `startWatch` and `drawWatch` in `ui/bestiary.js`): every move of its own on
    call from a list (named from its own move names where it has them, readable ids otherwise), its acts, slow time. It
    fights as usual, but he can't be hurt and it can't fall; nothing is earned (no XP, flames, salt, records), there is no
    status window, and Pause offers BACK TO THE BESTIARY. Starting WATCH or FIGHT AGAIN no longer wipes a run he left at
    the title (FIGHT AGAIN did before). Checks: `tools/polish/bestiary-test.html` (locks, watch rules, and all nine bosses
    watched with a move called on each). Not done: the Kennel's wolves (Fangling, Ridgeback, Howler) still aren't in the
    Bestiary at all, as before; they aren't built the way its stage needs.
  - *Smaller fixes.* Talent names on the Throne sit on a dark plate, so the tree's lines don't run through them. The grade
    diamond on the gate cards no longer covers KNIGHT / ELITE, nor the bond's diamond its name in a run. The Low Gate's
    description moved clear of the title's ornament. The home's prompts no longer peek round the pause and options
    windows, and in a gate the controls window, map and run panels hide while the level-up window is up. Wrapped text
    keeps a sign with its number ("× 0.9", "= 156"). RETURN TO HUB is RETURN HOME everywhere, and other "hub" wording
    says home. The Counters entry under Skills names the path's own counter move and explains the timing.
  - *The tutorial (the user: "a tutorial level would be good, like using the Ashfang area ... Then when you go to town,
    another tutorial. Like a transparent black overlay which explains ui ... tutorials should come as you experience
    things, not all at once").* `js/ui/tutor.js`. The Ashen Kennel is the tutorial level and home the second. Each tip
    waits for the first time he meets what it explains, stops the game under a see-through black sheet with that part of
    the screen left lit and outlined, and says it in a line or two; F or a click goes on. One at a time, each once (kept
    in the save as `tut`). In a gate: moving, light attack (an enemy near), heavy attack (a pip filled), dash (hit once),
    skills, potions (hurt), level up, the floor and map, his shadows, a flame, Authority, a boss's bars, the blue flash
    (as it flashes), breaking parts. At home: the hall, the System, each place as he first walks up to it (gate, forge,
    chest, seat, desk, slate, Low Gate, talking), each System tab the first time it opens, and the gate picker. A save
    from before counts the fighting tips as seen. OPTIONS > GAME > TUTORIAL: ON, OFF, SHOW ALL AGAIN. Checks:
    `tools/polish/tutor-test.html`. Not done: nothing is scripted or staged in the Kennel itself (no special tutorial
    rooms); the tips ride on the normal first run.
  - *More polish (the user: "all polish ideas do them").* The Status window lists his titles. The Forge shows what he is
    wearing in that place under the item he is looking at. The chest is paler wood with brass bands and has a small light
    of its own. The corner map says UNCHARTED until three places are known (the map tip explains that it draws itself). The Shadows
    page has more room between its rows. FIGHT AGAIN started from the Bestiary ends back at the Bestiary.
  - *Early bosses' moves.* A proposal only: `docs/plan/10-early-boss-moves.md` (names for what Ashfang, the Bell Warden,
    Matron Silk and Vael have, and four new moves each). Nothing of it is built; it waits for the user's pick.
  - *Checked.* Overflow sweep (now also the chest, each Forge tab and the counter entry): only hover tips and the pause
    window are left, which are meant to sit on top. Yard test 0 failed. The Path screen's art is fine (it was missing
    only in a picture taken before the file loaded).
  - *Playtest checklist.*
    1. Walk to your chest and open it. Is it easy to find, and does the window tell you what you need?
    2. Open the Forge on each tab. Is anything missing now the material grid is gone?
    3. Open the Bestiary on both tabs. Are the right ones locked? WATCH a boss and call a few moves: are the names
       clear enough, and is anything there you'd rather not see before a second fight?
    4. Look over the Throne, the gate cards and the pause menu at home. Does anything still look cramped or blurry?
    5. Start a NEW GAME and play the Kennel, then walk round home. Do the tips come at the right moments, and is any
       of them too early, too late or too wordy?
    6. Anything else that doesn't look crisp to you: which screen?

- **As built (v0.33.0, "The Yard"): the yard, the post, the slate, six drills, and FIGHT AGAIN.** Build 6 of
  `09-home-runs-red-gates.md` (Parts E and C), after the user said "keep going" with builds 4 and 5 unpushed. **Pushed
  2026-12-04 (88d393d) with builds 4 and 5; not played.**
  - *The ring (`js/world/yard.js`).* Walking down into the sand in front of Brannoch's lodge draws his weapon and puts the game
    into a fight right there in the house: his deployed shadows come in as fighters, the people go on with their day. Walking
    out (moving outward past the kerb; a blow or a dash can't push him out) puts the weapon away, heals him, resets his
    cooldowns and brings his shadows back to heel. Nothing in it gives XP, flames, salt, materials or kill records, and his
    health stops at 1. Escape in the ring gives RESUME, THE SLATE, OPTIONS, STATUS and LEAVE THE RING.
  - *The training post.* A new prop with its own skeleton: a thick stake bound in chain, a dented pot helm, a stone base with
    wedges, and one iron arm on a collar with a weight hung on a chain. The arm turns on the collar (blows knock it round),
    the post rocks away from blows and sags when staggered. Its health is 60 × his attack and fills again (at once when it runs
    out, or after 4 s left alone). Three parts (helm, arm, base, 10 × his attack each) with the boss gold corners: the part
    nearest the cursor is the one aimed at. Broken, the helm lies by the base, the arm hangs and the base cracks and leans; each
    grows back after 6 s. A stagger bar (blows × 1.6) holds it down 3 s. Numbers over it stay up 0.7 s longer.
  - *What it does* (set at the slate): STILL; SWING (a marked cone every 3 s, 0.9 s warning, 6% of his health; the slate counts
    perfect dodges in a row); BLUE (the same swing, blue warning, the post tinted blue for the last 0.55 s, when a move that can
    counter, from in front, knocks the arm spinning and drops it 1.5 s); FLOOR (a circle on him, a cone, a lane or a ring, never
    the same twice, 1 s warning, every 2.2 s, counted as read or not); GRAB (a red lane, then a hooked chain that wraps him the
    way silk does: four presses to get out; 4.2 s apart); CROWD (twelve small enemies of kinds he has met, coming in from the
    edge as fast as he cuts them down, for sweeps and Gravecall).
  - *Calling a monster.* Every kind he has killed (recorded from now on, and for older saves every kind from gates he has
    cleared, and every shadow he owns) can be called in: the Bestiary trial's waves (the Kennel's wolves got their own), with
    his own build and shadows. The post stands aside until every wave is beaten. The Bestiary keeps its own viewer and trials.
  - *The slate* stands by the ring's right side (a place at home, and in the ring's pause menu). Tabs: THE POST (the six
    settings, the readouts' bests, RESET: cooldowns ready, mana and Authority full, pips empty), CALL, MOVES and DRILLS.
    In the ring the top right shows the setting, damage and stagger a second over the last 3 s with the best since he stepped
    in, the setting's own count, and the drills not done.
  - *The move slate (changed from the plan).* It lists his light attack, each heavy attack (after 0 to 4 or 5 light attacks,
    with weapon and job versions), his four skills, dash and counter, with his own keys, numbers, and a blue diamond on
    anything that can counter. **SHOW plays the move on him in the ring** (he walks up to the post and does it; any press of
    his own stops it) instead of on a small hunter drawn on the slate: the game has no second hunter to animate there.
  - *Drills.* The Chain (each heavy attack landed on the post), The Step (five perfect dodges in a row), The Answer (three
    counters), The Aim (a part broken), The Break (the stagger bar filled within 20 s of its first blow), The Word (a
    signature and six raised with Gravecall), each counted within one visit. 20 salt each, once. All six give the title
    "Yard-Proven" (kept with the Red Gate titles; titles aren't shown anywhere yet). Brannoch has three new lines: the yard
    once after a death, the drills once he has been in the ring, and all six. His idle line about the yard not being ready
    is replaced.
  - *FIGHT AGAIN (`js/world/again.js`).* A row at the bottom of the Mastery tab (Pell's desk): any gate boss he has beaten,
    NORMAL or RED (Red once its Red version is beaten), from act I, II or III (the acts each boss has). Straight into the boss
    arena with his own build and squad and three potions; no road, memories or boons. It pays nothing: no XP, salt,
    materials, feats, Arise, grades, spoils or Dispatch work, and dying to it isn't news at home. It keeps its own best time
    and best Dominance for each boss (Normal and Red apart), shown in the row and on its own results screen; a fight from
    act II or III starts once the entrance is over, at just under that act's health, and **keeps neither** (the plan only
    said no time; Dominance is skipped too because half a fight would inflate it). TRY AGAIN on death starts it over.
  - *Counters (the user, 2026-12-04: "sometimes i use my counter when the boss is charging its blue move but it never
    works").* Checked headless (`tools/counter-test.html`: every boss's blue moves, a real counter thrown from in front at
    10/40/70/90% of the flash, for the base hunter and the Mourncaller). Three causes, all fixed:
    1. **The Mourncaller's Rise Beneath (the heavy attack after one light) had lost its counter flag**, so a Mourncaller's
       heavy attack never countered anything. It counters now, like Rising Fang and Rising Gloam.
    2. **A counter pressed late in the flash landed after it ended and was refused.** Rising Fang takes about 0.2 s to
       land, so the last fifth of a short flash (Ashfang's lunge is 0.65 s) was a dead zone. Counters are now judged
       when they start (`lateCounter` in `boss/parts.js`): one started during the flash counts if it lands within 0.35 s.
       Every boss and the yard post use it. Result: every blue move counters at 10, 40 and 70% for both jobs; the only
       misses left are at 90% when the boss has already lunged past him.
    3. **Only the heavy attack after exactly one light attack counters** (plus Vital Thrust), so with two or more pips the
       heavy attack was a Crescent Reap or a Gravebreaker. A heavy attack that can't counter, thrown into a blue flash,
       now says NOT A COUNTER over him. The rule itself is unchanged.
  - *Overflow.* `tools/overflow-test.html` records every line of text and every panel, slab, button and row on 50 screens
    (title, every hub window, gates, Low Gate, slate, talk, options, pause, the ring, a floor, every boss's intro and
    fight, results, Arise, death, FIGHT AGAIN, both exams, the bestiary) and flags text out of its box, off the screen or
    on other text. Fixed: the yard panel and its footer, the yard and FIGHT AGAIN subtitles, the FIGHT AGAIN results line,
    two slate lines and the chain drill line, the Mastery grade row (COMMANDER ran into MARSHAL; now laid out by width),
    and the heavy attack line under a boss's name (the Living Sheath's long title ran over it; the line now waits until
    the name is gone). What's left on the list is meant to sit on top: hover tips and the pause window.
  - *Not done from the plan.* The Roll and titles you can pick (4.3, 4.4) are a later build. Brannoch's lines were written by
    Claude in his voice, like the others.
  - *Playtest checklist.*
    1. Walk into the ring and back out. Did drawing and sheathing feel right, and is it clear where the edge is?
    2. Set the post to SWING, then BLUE, then GRAB at the slate. Do the warnings read, and are the counter and break-out fair?
    3. Break each of the post's parts and fill its stagger bar. Do the readouts at the top right help?
    4. Open MOVES at the slate and SHOW a few. Is that a good way to learn them, or do you want the small hunter on the slate?
    5. Fight a boss again from the Mastery tab, once from the start and once from act II. Counter its blue move late in
       the flash, and on a Mourncaller. Do counters land now when you expect them to?

- **As built (v0.32.0, "The Low Gate"): one of each, and work for the ones at home.** Build 5 of `09-home-runs-red-gates.md`
  (Part F), after the user said "continue building the plan" with build 4 unpushed. **Pushed 2026-12-04 (88d393d); not played.**
  - *Decision 1 of section 11 (packs) was still open.* Built as the plan suggested: one roster line for each type, and a pack
    type can stand as several bodies (its old `max`, now `field`). Each body costs its Command; a lead's first body costs 1.
    All its bodies share one level, grade and XP. This keeps the user's "stack little guys" squads. Easy to change to one body.
  - *Repeat arises.* A type he has still drops flames at its usual chance; holding F on one sends it streaking into the
    nearest body of that shadow (or into his own shadow) for a share of a level: 20% from a horde type (Fangling, Spiderling,
    Slag Imp, Thrall, Oathblade), 30% from other small ones, 50% from a champion, twice that from a marked enemy, and 50%
    every time he kills a boss he already has (shown on the results screen). That XP can take a shadow up to 3 levels past
    his own; XP from play still stops at his level. The first-Arise gift and the A SOUL room reward follow the same rule.
  - *Grades for small shadows.* Elite at level 8, Knight at 14, Commander at 20. **The gentler steps were used** (× 1.15,
    1.3, 1.5) rather than a boss's (× 1.3, 1.7, 2.2): the plan asked for a bot check first and none was run, so the safer
    table went in. Boss shadows keep Dominance grades and their own multipliers.
  - *The wheel* shows one entry for each shadow; the nearest body does it. Pack Sense still counts the other bodies.
  - *Save version 12.* Each type with several entries keeps the best (grade, then level), the others' XP is added to it (under
    the repeat rule), and as many bodies stand out as were deployed; a lead among them stays lead. One hub notice.
  - *Dispatch (`js/shadows/dispatch.js`).* The Low Gate at home opens it once he has passed the D-rank exam (before that, it
    opens the Shadows tab). One party at D-rank, two from C. A party is 1 to 3 shadows, sent to any gate whose boss he has
    beaten; one standing with him is called back. Carry by grade 1, 2, 3, 5, 8, halved (rounded down) under the gate's
    suggested level. Salt 3.5% of the gate's run salt per point of carry, at most 40%; the gate's basic material, one per two
    points, at most 6. No dice; the window shows the exact haul before SEND. They come home with him after the next gate run
    in which he breaks an anchor or kills the boss (not exams, trials or the lab), pouring out of the Low Gate with a small
    window of what they brought. While away they earn 50% of his XP. An away shadow can't be deployed.
  - *The Shadows tab.* One line for each type, ×N for a pack that's out, AWAY for one in a party, a BODIES stepper (− n +) for
    pack types, costs with bodies counted, and the three grade levels listed.
  - *Not done from the plan.* The run-bot count of flames per run (to tune the shares) and the salt-per-hour check for
    Dispatch weren't run. The party doesn't walk out of the Low Gate as figures, only as shade bursting from it.
  - *Playtest checklist.*
    1. Load your old save. Is your squad the same? Read the notice and check the Shadows tab.
    2. Raise a type you already own and watch where the flame goes. Did it feel worth picking up?
    3. Change a pack's bodies with − and +, then take it into a gate.
    4. Send a party through the Low Gate, clear a room's anchor in a gate, and come home. Was the haul worth it?
    5. Say whether Elite, Knight and Commander small shadows feel stronger enough to notice.

- **As built (v0.31.0, "Coming Home"): the home.** Build 4 of `09-home-runs-red-gates.md` (Part D), from the approved sketch,
  after the user approved the four people (hand-toned, detailed, Brannoch without the smile, idle turning) and said "Yes, build it".
  **Pushed 2026-12-04 (88d393d); not played.**
  - *The room (`js/world/home.js`).* The hub's menu screen is gone: he walks out of the door into the house drawn from the sketch,
    lit by its own lamps, braziers, the hearth, the desk candle and the moon. Walls, props and people block him; nothing hostile can
    be there, and the attack, dash, potion and skill keys do nothing. His deployed shadows walk after him to the old hub spots, and
    keep clear of the people.
  - *Places.* [F] by the gate opens the gate picker; by the forge, the seat, the desk and the Low Gate it opens the System window on
    FORGE, THRONE, MASTERY and SHADOWS. The seat's bowls burn violet once Ashfang is dead. The gate's lamp takes the colour of the
    gate last chosen. The status key opens the window anywhere (it and Escape close it), and Escape opens the pause menu.
  - *The gate picker (`js/ui/gates.js`).* Every gate in three rank columns, with each exam under the rank it leads out of. A card
    shows the boss (dim until beaten), its rank and level, what opens it if it's locked, and once beaten its best time, feats and the
    grade of the shadow raised from it. NORMAL / RED and START ON FLOOR 3 sit under the list where they apply. Arrows, Enter, Escape
    or the mouse.
  - *People (`js/pixel/people.js`, `js/data/talk.js`, `js/ui/talk.js`).* Dagny, Pell, Brannoch and Quill, each on the hunter's
    renderer, hand-toned in all eight facings, breathing and blinking, turning head first toward him when he's near (within reason
    of where they face). [F] talks. Each has one new thing to say per visit, the most fitting one not yet heard (first visit, kills,
    raised shadows, ranks, a death last run, grudges, the job, gear he wears, Red clears, level, army size), then an everyday line.
    What was heard is saved in `said`. 21 conversations for Dagny, 22 for Pell, 21 for Brannoch and 19 for Quill, four of each
    everyday, two to four lines each. Someone with something new looks up as he comes in. Quill is there on the first visit, then
    7 times in 10. Lines type out with a blip in each person's pitch (the voices volume).
  - *Their own rooms (the user's asks after the first pictures: "give them each their own little area", then "more integrated
    ... not just a rectangle but an actual in depth room").* Two rooms are cut into the back wall and seen through their openings,
    their side walls slanting in like a stage set's; two are timber rooms built in the hall, open at the front.
    - Dagny's smithy (back left, under a strapped timber lintel): the forge is built into its back wall (dressed stone hearth,
      glowing coals, hood and flue, soot up the wall), her tools on a board beside it, racks on the side walls, embers on the
      floor; an anvil, a quench trough with tongs, a coal bin, a grindstone and a barrel. Dagny stands by the anvil.
    - Quill's bunk (an arched alcove between the next two pillars, a curtain pulled back): boards underfoot, panelled walls,
      a box bed across the back with a shelf of his things (a whittled bird, a waterskin, a candle stub), his map of the gates
      above it, a lantern with its own light, and his pack only while he's in.
    - Pell's registry (front right): a plank floor a step up from the hall, a timber-framed back wall with ledgers on shelves,
      scroll cubbies, pinned notices, the Roll, a cabinet, drawers and a lit lamp, the lost parties' four dark lanterns along its
      top, and a shuttered hatch in one side wall; the desk, a strongbox and a stack of ledgers inside.
    - Brannoch's lodge (left, open to the yard): an earth and straw floor, board walls with spears, hung swords, two old shields,
      a helm and a coil of rope, pegs and a cloak on the side wall; his bench and a bucket of practice swords. He stands at its
      front, over the yard.
    - He walks into all four. Only he goes into the smithy and the bunk: his shadows are taller than the openings, so they wait
      in the hall. The timber rooms' walls block walking; their fronts are open. The forge (F) is now at the smithy's hearth.
  - *Added to options.* TEXT SPEED (slow 26, normal 46, fast 80 letters a second, or at once), under GAME.
  - *Changed from the plan.* The yard is drawn with Brannoch in it, but training there is build 6. The first visit shows one line
    of keys low on the screen instead of a tutorial.
  - *Checked headless (Chrome).* Pictures of arriving, talking, the desk, the seat, the yard, the System window and the picker
    (a hunter partway in, and a fresh save) in `tools/home/shots/`. Escape opens and closes the pause menu, C the window, the
    attack key does nothing, F at the gate opens the picker, Enter enters the Kennel, and coming back rebuilds the house. Build 3's
    92 checks and build 2's checks still pass.
  - *Fixed in that check.* Exam bosses broke the picker (they have no shadow portrait; their plate now shows the rank letter), a
    shadow could stand on the person he was talking to, locked text ran off the cards, and the hub read a room that a gate had just
    replaced.
  - *Known.* Mirrored facings swap one-sided details on the people. The Living Sheath has no portrait yet (a "?").
  - *Not checked.* Nobody has walked it with real keys, heard the blips, or read the lines in order over many visits.
  - *Playtest checklist.*
    1. Walk the whole house. Does anything block you that shouldn't, or let you through that shouldn't?
    2. Use each place (gate, forge, seat, desk, Low Gate) once. Does each open what you expect, and does C / Escape feel right?
    3. Talk to everyone twice in one visit, then come back from a gate and talk again. Does what they say fit what you just did?
    4. Pick a gate from the picker, a locked one and a Red one. Is everything you need on the card?
    5. Does coming home feel like something? Say what you'd change first.

- **As built (v0.30.0, "Every Key"): options and key rebinding.** Build 3 of `09-home-runs-red-gates.md` (Part G), after the
  user said "continue" (with build 2 not yet played). **Pushed with build 2 after "push both" (c7365f6, 2026-12-04); not played yet.**
  - *Keys.* `js/core/binds.js` holds every action (16, in five groups) with two slots each; nothing else names a key. Mouse
    buttons count as keys (left, right, middle, both side buttons; the side ones no longer go back a page). Bindings are saved
    with the settings, only where they differ from the defaults. Labels follow the player's keyboard where the browser can say.
    The move keys also have the arrows as their second keys. Escape is fixed: pause and back.
  - *Changed from the plan.* "Interact and talk" isn't its own action: taking things already shares the Command key's hold and
    code, so it stays one action until home has people to talk to. TEXT SPEED and its blip wait for build 4, when there is talk.
  - *Every printed key follows the bindings:* the action bar, the controls window (now with ESC pause), hover tips, every
    HOLD [F] prompt (PRESS [F] when holds are set to press), the Arise key, the map, the hub's skill slots and toasts, the
    bestiary footer, the title footer, the hub's CONTROLS tab (read-only, with CHANGE KEYS).
  - *The menu (`js/ui/options.js`).* Full screen, opened from the title's OPTIONS and from the pause menu. Pages CONTROLS, SOUND,
    DISPLAY, GAME, SAVE; a line at the foot explains the row under the mouse. Every change is saved at once; DEFAULTS on each
    page, RESET ALL (with a confirm) on CONTROLS. Arrows, Enter and Escape steer it. CONTROLS: click a key cap, PRESS A KEY,
    Escape cancels, right-click clears; a key in use swaps and both rows flash; a swap or clear that would leave an action with no
    key is refused with a reason. The list scrolls (wheel or keys).
  - *Sound.* Six volumes (master, music, effects, voices, ambience, interface), each its own gain node into master. Everything
    made with `voice()` is a voice; interface and ambience are short lists in `audio.js`; the rest are effects. Parts scheduled
    later keep the kind they were made with. Master 100 is the old loudness. Music has nothing behind it yet ("NO MUSIC YET").
    Mute when the game isn't in front (on by default).
  - *Display and game.* Full screen, screen shake 0-100, impact flashes full or soft, damage numbers all / mine only / off, frame
    counter; cutscenes (moved), controls window open / folded / hidden, key tips, hold to keep attacking, holds hold or press,
    sprint out of fights, warning colours (red and blue, or amber and blue stripes, which also stripe a counter's body flash).
  - *Save.* COPY SAVE CODE, SAVE AS A FILE, LOAD FROM A FILE, or Ctrl+V on the page to paste a code. It is checked first, then a
    confirm says what it holds against yours. A damaged, foreign or newer code is refused with a plain reason. RESET SAVE (moved
    here) asks for ERASE typed. Loading and erasing are shut inside a gate.
  - *Pause.* Escape in a gate or at the hub: RESUME, OPTIONS, STATUS, and LEAVE THE GATE (a confirm; in a Red Gate it says the haul
    is lost) or MAIN MENU at home. The status key still opens the status screen directly. Nothing under a menu takes the mouse.
  - *Checked headless (Chrome), 92 checks in `tools/options-test.html`:* old settings files, every swap and clear case, RESET ALL,
    listening, a run with every action on another key (move, light attack, dash, potion, skill, status, and the old keys doing
    nothing), the pause and its leave confirm (normal and Red), each sound kind routed and each slider at 0 silencing only its kind,
    shake, numbers, warning colours, press-to-hold raising a soul, export / wipe / import, damaged and newer codes, typed ERASE, the
    menu by keys alone, and a fresh game. Build 2's 40 checks still pass. Pictures in `tools/opt/`.
  - *Not checked.* Copying to the clipboard, the file picker, full screen and real mouse side buttons need a real browser, and
    were only read in the code. `tools/play.html` was taught the pause menu and a `?rebind` switch, but it has stopped at the rank
    exam since Rourke replaced the Measure (v0.24.0), so it doesn't get far.

- **As built (v0.29.0, "Red Gates"): Red Gates.** Build 2 of `09-home-runs-red-gates.md` (Part B), after the user said
  "continue on the build". **Pushed with build 3 after "push both" (c7365f6, 2026-12-04); not played yet.** What the Red bosses gain is only in
  `SPOILERS-red-gates.md` (not in git).
  - *Opening and choosing.* A gate's Red version opens once its boss is beaten and his rank is at least one above the gate's
    (`redOpen` in `js/world/red.js`). Today that is the Red Ashen Kennel at D-rank and the Red Drowned Chapel at C-rank; the
    other gates have no Red boss yet. The hub's gate card gets NORMAL and RED tabs (the choice is kept per gate in the settings).
    Red turns the portal red, names the gate "RED ...", and the button says ENTER RED GATE. Its tooltip gives the numbers.
  - *The floor.* The gate's third floor alone, then the boss. START ON FLOOR 3 is hidden. Enemies have 60% more health and hit 30%
    harder. The first pack to wake in every hall has a marked one (its strongest, a Hunt room's traits, 3.2 times its health or at
    least 420, then the 60%). Every anchor must break. The fallen hunter and the fire stay; no Undertaker, no grave light. The
    light shifts toward red and black, softly. The HUD says RED GATE; the floor's title says THE WAY OUT IS SEALED.
  - *Sealed.* Salt and materials gathered inside are held in the run and paid when the boss dies. Dying on the floor (RISE) and
    TRY AGAIN at the boss cost nothing; RETURN TO HUB loses the haul, and the death screen says so. A saved Red run resumes as Red.
  - *Pay.* 1.5 times the floor's XP, the boss's XP and the run's salt budget. Its own record (`bosses[type].red`), so the normal
    clear count and best time are untouched.
  - *Bosses.* Red Ashfang and the Red Bell Warden: 35% more health, 20% more damage, a look that changes before they move, and new
    moves (spoilers file). Each has its own feat and title (shown on the results screen: TITLE EARNED). Titles are saved in
    `save.titles`; nothing shows them yet. The Red feats aren't listed in the hub's Mastery tab, so they don't spoil the fights.
  - *Marshal.* The fifth grade: 90 Dominance, and only on a Red kill (normal kills stay capped at Commander). 2.8 times the stats
    and a crown of black flame. Every bond and the wolf talent got a fifth value; the level-20 rise stops at Commander.
  - *The lab.* `?lab=ashfang&red` and `?lab=bell&red` start the Red fights; ACT 2 in Ashfang's lab brings what his turn would.
  - *Checked headless (Chrome), 40 checks in `tools/red-test.html`:* Red and normal Ashfang side by side (normal health, damage
    and moves unchanged), every Red Ashfang and Red Bell addition, 20 s of Red Act II, the Red run from the hub (one floor, every
    anchor, no grave light, a marked one, salt held then paid), the Marshal grade. No errors. Pictures in `tools/red/`.
  - *Not checked.* Nobody has played a whole Red run or a whole Red fight, so the numbers are first guesses. A Marshal arise and
    the results screen were only read in the code. No new sounds. The browser pane couldn't be opened this time, so it was
    checked with headless Chrome instead.

- **As built (v0.28.0, "What They Remember"): run rewards.** Build 1 of `09-home-runs-red-gates.md` (Part A), after the user said
  "Start build 1". Pushed after "Push it" (d707f4b); a freeze the user hit was fixed in v0.28.1 (30e3d24).
  - *The run is kept.* `G.save.run` is written at the start of each floor and at the boss's door (gate, seed, floor, health, mana,
    potions, memories, boons, lights, what has been paid). With a run saved, the title's CONTINUE asks RESUME THE RUN or GO HOME.
    Resuming starts that floor again from its way in. Memories, finds, lights and the fire's blood pact are never given twice, and
    the floor's experience already paid is owed back first. TRY AGAIN at a boss keeps memories, boons, lights and the borrowed dead.
    Coming home, or winning, clears the run. Code: `js/world/run.js`.
  - *Fallen hunters.* One kneels in each floor's memory place. Once its pack is dead, hold F and choose one of two memories.
    A memory lasts until he comes home. Ones he has never taken are offered first, and the two on offer never share a trigger.
  - *Eight memories* (`js/data/memories.js`, `js/player/memories.js`): Kindling (dash leaves black flame for 2 s, 35% attack every
    0.4 s), Old Grip (third light attack of a chain throws a knife, 90% attack), First Blood (after 6 s without landing a hit, the
    next heavy attack strikes as if from behind and always crits), Empty Flask (a potion throws the flask: 60% attack, 30 Stagger),
    Grief (a shadow falling fills one piece of the crown), Blood Debt (the next heavy attack adds 2 times the last hit he took, at
    most 4 times his attack), Twin Signature (a second shadow uses its signature at 50%, free), Standing Orders (Gravecall raises
    at most 6 and they stay).
  - *Changed from the plan.* A check against the talents, gear and bonds found seven of the twelve planned memories repeated
    something that exists or is planned: First Blood's wave (Long Watch), Shared Breath (Field Alchemy), Long Shadow (Aftercut and
    Vael's bond), Last Word (Gloamblade's Gravecall), Opened Door (Shared Fury), Borrowed Time (Snare, Silkstep) and Ash Cloak
    (Sanctuary, Widow's Shroud). First Blood was reworked and the other six were dropped. Empty Flask, Grief and Blood Debt are new.
    Splinters is left for later.
  - *Grave lights.* One pale flame per floor, lit by touch. Three diamonds by the floor number show them, and an arrow at the edge
    of the screen points to an unlit one within 1,100 units (the plan's "hum" was not built). All three in one run: +10 to the
    boss's Arise chance, or a sure keepsake if he already leads that boss's shadow. A run started on floor 3 can't light all three.
  - *The fire shows the floor.* Reaching a floor's fire puts the fallen hunter, the find and the grave light on the map and its legend.
  - *The Undertaker.* He stands by floor 2's fire with three boons: one free, a second for 80 Grave Salt. Ten boons: Spare Flask,
    Lantern Oil, Banked Coals, Restless Dead, Grave Tithe (6 salt a pack), Black Banner, Pall, Second Candle, Paid Toll and
    Heavy Coffin (+1 Command, never free, undone at home). **Black Banner was changed:** fallen shadows already re-form after 20 s, so
    it now re-forms all of them at once when the last one falls, at most once a minute.
  - *Their looks.* The first Undertaker and fallen hunter were flat hand-typed maps, and the user said they "look very out of
    place". Both were rebuilt in `js/pixel/run-art.js` the way the hunter is drawn: shaded shapes from the rasteriser with
    hand-picked ramps, a hand-drawn face, the coloured outline and upper-left light. The Undertaker faces us (wide dented hat, gold
    glint in his eyes, oxblood muffler, long charcoal coat, lantern low, a spade to lean on; one breathing frame). The fallen
    hunter kneels side-on, hooded head bowed onto a planted sword, ash on the cloak. The user approved them: "They fit".
  - *Finds.* The find place holds a Sealed Vault (four blows; a fifth of the gate's run salt, and one enemy sealed inside) or the
    Borrowed Dead (a strong enemy that fights as an Elite two levels under him until he comes home; no Command; only once Arise is
    unlocked). The Old Wound, Lost Hunter and Leak finds from `06-dungeons.md` are not built.
  - *On screen.* Memory and boon icons under the squad list with tooltips, on floors and at the boss. The status screen lists them
    (a short list with tooltips when there are many). The hazard-room boons are now called "marks" on screen, so "boon" means the
    Undertaker's.
  - *Checked in a browser, by script and by hand-driven clicks:* resume from the title on floors 1, 2 and 3; the memory choice by
    mouse; all eight memories in a fight; Second Candle; the shop's free and paid picks; Banked Coals; Grave Tithe; Black Banner;
    Pall; Heavy Coffin and its undoing; a vault broken with real swings; the Borrowed Dead; TRY AGAIN at Ashfang; a brand-new save.
    No console errors. `node tools/dungeons/test.js 60` passes.
  - *Fixed on the way.* The status screen showed attack with a long decimal after a Mark of Might.
  - *Not checked.* Nobody has played a whole run with it. Paid Toll, Restless Dead and Lantern Oil were only read in the code. The
    numbers are first guesses. No new sounds were made (it reuses existing ones). Only the kennel was driven; the other gates share the code.

- **As built (v0.27.4): levels keep pace with the gates, a floor-3 start, and a HUD fix.** The user asked how much grinding progression takes, then
  for these three changes. A bot (`tools/runs.html`) played 56 whole runs, 8 per gate, to measure it.
  - *Before.* XP for a level grows about 19 times from the Kennel to the Grove, and XP per run under 3 times. A hunter who cleared
    each gate once reached the Garden at level 8 (it suggests 12) and ended at 10. Rourke and Eschar gave no XP.
  - *Exam bosses give XP.* Rourke 400, Eschar 1,500 (`xp` on each in `BOSSES`). 700 and 1,200 were tried first and put a first-time
    hunter two levels over the early gates.
  - *First kill.* The first time any boss dies it is worth three times its XP (`FIRST_KILL` and `bossXp` in `data/data.js`). The
    results window and the exam's pass window say so. Saves that have already beaten a boss get nothing for it.
  - *C-rank roads.* Garden and Grove rooms pay 30% more XP (`GARDEN_ROOMS`, `GROVE_ROOMS`).
  - *After.* Level on arrival with one clear of each gate, everything cleared (suggested): Chapel 5 (4), Silk 7 (6), Hall 8 (7),
    Stair 9 (9), Garden 12 (12), Grove 13 (14), and 14 at the end. A repeat run gives 0.72 of a level in the Garden and 0.63 in the
    Grove (0.6 and 0.5 before). The early gates are now about a level over.
  - *Measured, not changed.* Every run reaches its salt ceiling (100 to 370 kills), so salt per run is just `RUN_SALT`. A run drops
    18 to 30 basic materials. The bot's road takes 7 to 7.5 minutes clearing everything and about 4 on the minimum.
  - *Fixed.* Walking through the last portal into Chiyo's fight threw an error in 3 of 8 bot runs: the floor ran one more step
    against the boss room (`Floor.update` now returns once the room has changed).
  - *Start on floor 3.* The user asked for the check box from `06-dungeons.md`. Once a gate's boss is beaten, START ON FLOOR 3
    shows between the gate's name and ENTER GATE in the hub (`tickBox` in `ui/pixui.js`; `deepOpen` and `deepStart` in
    `world/floor.js`). It is one choice for every beaten gate, kept with the settings (`G.settings.deep`). The run pays floor 3's
    share only (45% of the doubled road) and starts with three potions. Checked in the kennel with a stand-in clear.
  - *Fixed.* On a floor, the "anchors left" marks sat on the first shadow's name (the user's screenshot). They now follow
    "FLOOR 1 / 3" on the gate's line, and the run's boons sit under the last shadow, not among them.

- **As built (v0.27.3): bosses pick by range, moves rest, and every boss answers greed.** The user asked for all
  three. Every move is tagged close, mid or far (`RANGES` in `boss/framework.js`; Chiyo, Eschar, the serpent and Rourke are
  worked out from each move's own `far`). `nextSetOf` no longer plays an act's sets in order and then shuffles them: after the
  act's first set, each pick is weighted by how far off the hunter is (3 for a set whose opener suits the range, 1 for one range
  out, 0.35 for two). A move rests 8 s after it is used (longer for the big ones): one that opened a set can't open another
  until then, and a set with a resting move anywhere else in it is 0.55 times as likely. Ashfang, the Bell Warden, Matron Silk,
  Vael and Chiyo now answer greed too (`greedy()` and each one's `greed()`), with the same odds as the others.
  - *Not changed.* Eschar's first act still deals from its sword decks, so range doesn't touch it.
  - *Checked* with `tools/boss-ai-test.js` (add it to a `?lab=` page and call `runAll()`): all nine bosses, every act, with the
    hunter held at 150, 420 and 900 units. No errors; picks lean to the right range; greed is answered. Nobody has played it.

- **As built (v0.27.2): the katana at rest.** The user picked it from the list of what was left. 0.6 s after his last attack the
  katana goes back in its scabbard and his sword hand rests on the hilt (`sheathAmt` in `tickGear`, `hilted` and `PP.hilt` for the
  pose). It comes out fast as an attack starts, and Maelstrom leaves it sheathed. Base hunter and Gloamblade; the scythe has none.
  The draw cut's 1.5 s now counts from the end of his last attack, not its start.
- **As built (v0.27.0): the Living Sheath's items.** The user asked for them ("build snake items").
  - The Living Edge (weapon): light attacks leave doses of venom (class `Venom`); its finisher is Serpent's Lash (pose `LASH`),
    a long strike that bursts the venom on everything it hits.
  - *v0.27.1 (the user: "make them all new", with green for the venom).* Gloamblade: Black Coil, a snake of shadow thrown along
    the floor with green fangs (`ShadowCoil`). Mourncaller: Venom Harvest, a low green reap that leaves a poisoned pool
    (`VenomPool`) which doses whatever stands in it. Both burst venom like the base one (`venomBurst`).
  - Shed Skin (armour, three looks): a dash leaves his skin behind as a decoy, every 10 s.
  - Forked Tongue (charm): a perfect dodge envenoms the attacker.
  - New materials: Mire Scale (the grove's), Venom Sac (keepsake), Hood Plate, Coil Vertebra, Tail Barb.
- **As built (v0.26.0): polish, four armours and Chiyo's katana.** The user picked these from a polish list, and said Chiyo's weapon must be a katana.
  - *Bodies.* The serpent stays in its arena (Hoop Roll, Venom Wake). The hunter steps out of its coils. Whoever walks into the
    other is the one eased out, so a standing boss is a wall and can't be pushed (`Path.bossClear`, `Path.outOfCoils`).
  - *Finishers.* Great Toll, Oathbreaker, Widow's Line, Last Watch and Bloodwing each have their own poses.
  - *Salt.* A budget for each run (`RUN_SALT`): 100 in the kennel up to 200 in the grove. Floors could pay about 600 before.
  - *Gear.* Widow's Shroud, The Long Vigil, Bloodwing Mantle and The Unswept Robe (each with a base, Mourncaller and Gloamblade
    look), The Sleeved Katana (draw cut after a rest; its finisher is Maelstrom, the user's: a short step in, cuts in every direction round him, then a burst of damage as he sheathes it), and the Fallen Blossom charm. New materials: Swept Petal,
    Last Blossom, Cut Bough, Torn Sleeve, Sword Guard. The Forge has a tab for each slot. Numbers are in `GEAR` in `js/data/gear.js`.
  - *Maelstrom (the user's, over several rounds).* A short step in; plain thin slashes appear at random round him and stay hanging;
    on the sheathe each one flares where it hangs, and that is the big hit. He has a scabbard at his left hip and the blade
    slides into it. Gloamblade: a black katana, and Eclipse's shadow fire (`JobFX.fire`) wisping off the blade and the slashes.
    Mourncaller: Reaping Hour, pale crescents that open when the haft comes down (no pull). Class `Maelstrom` in `js/player/gear.js`.
  - *Not done:* the katana doesn't rest in its scabbard between attacks, and the serpent has no items.
  - *Tests.* Run `tools/thole.html`, `parts.html` and `gear.html` with `&road` (random floors make them flaky).
- **As built (v0.25.1): boss moves keep out of bodies.** The user asked for it, and added that ending inside a body is fine
  when it makes sense.
  - Thole, Eschar and Chiyo stop a step at the edge of whoever they're going at (`Path.keep`). Eschar's dive still lands on you.
  - A boss that has come to rest inside the hunter or a decoy eases back out the way it came (`Path.bossClear`). It doesn't
    while he's held, while it's down, or for the serpent.
  - Shadow Step comes out past a body if in range, and stops short of it if not. Aiming it at a boss used to land him in its middle.
  - Measured with `tools/duel.html &overlap`. Bot win rates are unchanged.
- **As built (v0.23.2): the Living Sheath's twenty attacks.** After v0.22.0 the user asked for "at least 20 attacks", then gave
  their own (**Millstone**: the sword spins in the middle while the body goes round the arena), then "build some more creative moves
  like that", then "make them look more clean" and a natural pickup. Pushed on "lets push it to live" (2026-12-03).
  - *The moves.* `js/boss/serpent-moves.js`. First half: Hoop Roll, Playing Dead, Venom Wake, Mire Wave. With the sword: Millstone
    (`updateMill` in serpent.js), Javelin (tail), Sky Toss (jaws), Undertow (tail), Shed Husk (any grip). A thrown sword lies where it
    lands until it goes back for it (`fetch`): it lowers its jaws onto the grip, bites, draws the blade out along its line and swings
    it up (`millCatch`, `pullStep`). 20 attacks in all, plus the two passes.
  - *Clean.* A sword away from the body is drawn as its own sprite (the body's box cut it off), eases out of the grip, lands at the
    slant it flew at, and leaves a short pale smear instead of strobing. No crescents on the throws, no sparkles, no blue cracks on
    the mud. Venom stops seeping up under the hunter while a set piece runs.
  - *Death.* It drops the sword from whatever holds it (it falls, sticks point first and rings) and curls up on its coils.
  - *Checked.* Bots: normal 2/10, good 4/10 (the same as before the new moves); long bot fights in all acts with no errors.
    *Not checked:* the sounds, and play by hand.

- **As built (v0.22.0, with the gear rework): the Living Sheath and the Drowned Grove.** The user's C-rank serpent, built after
  "please commence building" (2026-12-02). Not one of the milestones. Pushed with the gear rework as v0.22.0 on the user's
  go-ahead (2026-12-02). It dies by dropping the sword from its jaws or tail and curling up (user's asks).
  - *The fight.* `js/boss/serpent.js` (moves, aim, venom, parts, stagger check, its scenes), `serpent-body.js` (its own skeleton),
    `serpent-acts.js` (every movement), `serpent-model.js` (its look), `serpent-swamp.js` (the grove), `serpent-shadow.js` (its
    shadow and bond). 60,000 health, `might` 3.9, `reach` 1.12, level 14. Act I: Fang Strike, Tail Lash, Crushing Fall, Bile Fan,
    Underfang. At 55%: the Unsheathing. Act II: Grave Cut, Grave Wheel, Furrow Cleave, Venom Lance (jaws); Tail Reap, Tail Chop (tail);
    and Fang Strike and Bile Fan come back while the tail holds the sword. A move that needs the sword elsewhere passes it first
    (Jaws to Tail, Tail to Jaws). At 40%: **Shedding**, its stagger check (stop it, or stand against its coil when the skin bursts off).
    At 25%: the wound opens, the blade stays coated, and everything mixes.
  - *Venom.* Bile, the furrow, the lance and seeping spots poison: stacks that each take 0.6% of his health every half second for
    3 s, up to 5. **Poison can't kill.** Pools only poison (one stack every 0.8 s while he stands in one). From Act II, venom seeps up
    under him now and then (a following hazard, like the other C-rank bosses' ones).
  - *Moving.* It slithers to wherever it needs to be, every part on the head's own track, and coils up again head first. Each new
    movement starts from wherever the last one left it (channels blend in, the body eases from where it lay), so nothing jumps
    between moves. Over 90 s bot fights, the only frames where something jumps are the Crushing Fall's impact and the tail plunging in.
  - *Shared changes.* `Shape.hits` hits a long body anywhere along it (`t.segs`), and the hunter's hit sparks and numbers appear on the
    part struck (`e.hitPt`). `makeMob` can make a kit's own class (`cls`).
  - *Gate.* Three drowned road rooms (`ROOM_ART.mire`, with water) of older enemies that like the wet, then the grove. `?lab=serpent`.
  - *Its shadow.* Smaller, the sword in its jaws, its body following its head. Bond **Envenom**: heavy attacks that land leave venom
    (0.12 to 0.24 times his attack, twice a second, for 4 s). Trait **New Skin**: 30% less damage taken above half health. Signature
    **Grave Wheel**.
  - *Bots (10 each, level 14, Chiyo as an Elite shadow, dodging):* 1 win (normal) and 4 (good); Chiyo at level 12 with Thole: 2 of 8
    and 7 of 8. Lost fights ended with it at about 18%. Bots walk through pools, which a person wouldn't.
  - *Not done:* its items, its Red Gate version, new road enemies. Its broken parts are saved quietly (`serpent.hood` and so on).
  - *Not checked:* nobody has heard its sounds or played it by hand.

- **As built (v0.21.0): the first dungeon floor.** Step 1 of `06-dungeons.md`, not one of the milestones. **Jobs move to v0.22.0 to v0.24.0.**
  **Pushed on 2026-12-02. Not yet played by the user.**
  - *What.* The kennel's road becomes one generated floor (the generator's kennel floor 3: nine places, two of three anchors). Files:
    `js/world/floor.js`, `js/pixel/floor-art.js`, and `js/world/dungeon-gen.js` (a copy of the test generator, which stays in `tools/dungeons`).
  - *Shared changes.* `keepInRoom`, `Nav.way`, `payRoad`, `foeXp`, `spotNear`, `bringOne`, the marked's spawn and the wave zone use the floor's
    walls or the anchor's place when there is a floor. `bakeKennel` can cut doorways and leave its margins clear. Torches can have their own colour.
  - *Pay.* 425 XP, as the old road: the two anchors he needs share 75%, an extra anchor pays half of one, and the packs share 25%. Salt as four rooms.
  - *First time.* A player who has never beaten Ashfang meets the old road's first two rooms' enemies.
  - *Checked in the browser.* Six floors built without errors, painted in 1.0 to 1.8 s at the start. Walls hold. An enemy found its way across a whole
    floor. All goals seal their place and pay; the portal opens after two and goes to Ashfang. Rooms with enemies shut until they're cleared.
    Rising after death and the fire work. About 7 ms to draw a frame with 17 enemies. `?road` gives the old road.
  - *Not checked.* The bot tests in `tools/` still expect the road of rooms in the kennel. Nobody has played a full floor by hand.

- **As built (v0.20.0): Chiyo and the Unswept Garden.** Not one of the milestones. **Jobs move to v0.21.0 to v0.23.0.** The fight is in
  `03-bosses.md`. **Pushed on 2026-12-02. Not yet played by the user.**
  - *Save.* `chiyoSeen` (which scenes have been seen) is added automatically, so the save version stays 10.
  - *Shared changes.* A boss can set the camera for a scene (`shot`). Shadows no longer attack a boss while it changes phase, which
    also applies to Thole and Eschar. A grab can have its own sounds and colours for breaking free. Any room can have loose blossoms
    (`petals`). In the hub, champions always get the roomy spots. The Mastery tab shrinks its boss buttons when there are too many to fit.
  - *Sounds.* About 30, all made in code, including a plucked string (`koto()`).
  - *Bots,* with human-like mistakes and at level 12 for Chiyo. With Ashfang and no gear, they won 2 of 12 (184 s). With Thole and gear (Tooth, Hide and
    Sun), they won 8 of 12 (173 s). With Ashfang, level 10 bots beat Thole in 4 of 8 (156 s). **Nobody has played her yet, and
    bots don't show how hard her road is.**
  - *Fairness.* In about 1,100 hits, none landed without a warning. Standing still, fixed attacks gave at least 0.75 s of warning. Moving
    hazards can reach you sooner.
  - *Found late and fixed.* Her raised sword was cut off at the top of her drawing in some moves. In Garland, she turned 157 degrees in
    about a tenth of a second between two glides. Now she turns as she winds up. Three of her road's enemy mixes had none of the small enemies
    crowds are made of, so those rooms skipped their rush wave. Each one now has some.
  - *Tests.* Her 13 groups (93 checks) all pass (`fair` allows for moving hazards). So do `gear` (211), Thole (195), parts (103), `play` and the
    timeline check. `talents` had three failures. Two were those room mixes, and the third expected ten champions (there are now
    eleven). All three groups pass now, but `talents` hasn't been rerun in full. In unhurtable mode, the bot also played the whole gate after that fix, with no errors.
  - *Speed* in slow headless Chrome, middle frame: 14.6 ms when idle, up to 20 ms in Weeping Branches, against 13.7 ms for Thole and Vael.
    **It hasn't been measured on the user's computer.** Painting the garden the first time takes about 1 s during loading.
  - *Not checked.* Nobody has heard her sounds. The last act and ending were only tested with numbers, so nobody has seen them.
  - *Harder bosses (same version).* The user said "Eschar and Thole both feel too easy, too", then suggested larger attacks and
    warnings. Thole, Eschar and Chiyo got combos, greed answers (not Chiyo), following hazards, harder hits, slightly faster attacks,
    slower stagger bars and bigger blows (see `03-bosses.md` section 2.3). Health is unchanged. Outcry, Eschar's transformation and
    Chiyo's sheathe rule are untouched. Bot wins out of 10, strong bot then good bot (before, the strong bot won every fight):

    | Boss | Strong bot | Good bot | Time to win | Free to attack |
    |---|---|---|---|---|
    | Thole | 9 | 6 | about 2 min | 26% (was 33%) |
    | Eschar | 6 | 3 | about 2:40 | 37% (was 48%) |
    | Chiyo | 5 | 5 | about 2:30 | 47% |

    Bots only approximate a person, and they win faster than the plan's 3 to 5 minutes.
  - *Older bosses too (same version).* The user then asked to "bump up the previous bosses (new moves, too)". Ashfang, the Bell Warden,
    Matron Silk and Vael each got bigger blows (`reach` 1.18), combos, shorter gaps, longer sets, a slower stagger bar and two new moves
    (see each boss in `03-bosses.md`). Ashfang's and Vael's old fairness gaps were fixed (bites outside their cone, a wave behind its
    warning). Bot wins, weaker bot (strong bot), before → after: Ashfang 16/20 → 14/20 at level 3 (10/10 both), the Warden 9 → 7 of 10
    (10/10 both), Silk 19/20 → 8/10 (20/20 → 9/10), Vael 9 → 6 of 10 (10/10 both). `duel.html` now checks the older bosses' hits for
    warnings too; the only unwarned hits left are Silk's Pluck, whose warning is the web itself (as before).
  - *HUD (the user's requests).* A part being hit shakes a little instead of flashing (its gold corners and its diamond under the
    boss bar), and the diamond still drains as it wears down. The controls window is shorter (no attacks listed), and H or a click
    folds it to one line, remembered between runs. Keys on the action bar show a short tip when the mouse rests on them in a fight.
  - *Lanes.* `Shape.hits` now treats a lane's corners exactly, so a body just past a corner is no longer hit. This applies to every boss.
    It only removes hits.

### As built (v0.48.0 "Many Memories")

The user (2026-12-05): "we need way more memories per run to add variety", "each breakable should be used as each piece of
crafting... one for wep, one for armor, one for charm", and "the wolf item could make the LLLLR a bit more different".

- **Memories.** 27 new ones (`data/memories.js`, what they do in `player/memories.js`, icons in `ui/run-ui.js`), so 35 can be
  offered without the lost parties (42 with them). They are set off by dash, light, heavy, crit, kill, hurt, perfect dodge, skill,
  low health, full health, bosses, a fallen shadow and potions. Every anchor broken now also offers a memory (2 to choose from on
  floors 1 and 2, 3 on floor 3; `Run.anchorChoice`), on top of the fallen hunter and hazard rooms, so a full run gives about a dozen.
  The HUD lays them out ten to a row. Hooks: `strike` calls `memDmg`, `memStagger`, `memSure` and `memHit`; `Wolf.die` calls
  `memKill`; `wearPart` reads Bonebreaker; `usePotion` reads Double Dose; `shadowFell` reads Rally.
- **Crafting.** Each boss's three parts go one each to its weapon, armour and charm, and one break is enough (it was two of one
  part plus one shared part). Thole's spine is a new material, Black Spine, for the Stair Lantern. Matron Silk's two legs both give
  Widow Leg, used by the Needle and the Tripline. Eschar's silver still has no recipe (Eschar has no charm yet), and is saved quietly.
- **Feral Pounce (Alpha's Tooth, base hunter).** The leap now lands on the enemy and pins it (smaller first hit, little push), then
  three rakes in front of him (`Maul` in `player/gear.js`), each opening a new bleed, then he springs back off it and the tear bursts
  every bleed nearby and throws them back. About 1.3 s in all, against 0.85 s before. The job versions (Shadow Maw, Pack Harvest) are unchanged.
- Checked in the browser on a kennel floor: every new memory set off without errors, the anchor choice opens and pays once, all
  three rakes and the tear land, and every recipe needs exactly the parts listed above. Not played by hand.

### As built (v0.49.0 "Pale Wings")

The user (2026-12-05): Eschar's left wing breakable in phase 2; broken, "he drops the swords, physically rips the wing off ...
and then throw it off to the side, it can land anywhere, and you get the wings cosmetic after that".

- **The part.** `wingL` is a fourth part (`ES_PARTS`, wear 0.05). It exists only while he has wings and the wing is still on:
  hits from behind him on his left, or from straight behind, go to it (`partFor`). Its pip under the boss bar shows up only
  when the wings do (`partHidden`), and the pips centre themselves.
- **The scene (`ES_ACTS.rip`, 16.7 s; `rip2` is the same at double speed, 8.4 s, once it has been seen).** The wing jerks
  and hangs, he looks round at it, drops both swords, brings his right hand up and over his shoulder, pulls and strains,
  gathers himself, tears it off, staggers, looks at it in his hand, throws it away to his side (it tumbles through the air and lands 170 to 300 away, where it stays,
  with blood pools that don't fade), breathes, bent over, roars, and picks his swords back up the same way he does after the change. Nothing
  can hurt him meanwhile, and enemy shots are cleared. From then on the left wing is a bleeding stump with a snapped bone,
  and both the hooks and the feathers on that side are gone. `EsBody.lost/held` drive it; the rig's `holdW` puts his hand
  on the wing and the new left-only wing channels (`lk`, `lU` ... `lfu`) move that wing alone.
- **The cosmetic.** Breaking it gives PALE WINGS (`Backs.give('wing')` in `world/roll.js`, not in trials, the lab or WATCH).
  It's worn from a new BACK row in the status window at home (next to the scarf), saved as `G.save.back`, and drawn on the
  base hunter and both jobs by `gearWings` in `pixel/gear-art.js`: a pair of pale, half-folded wings that sway as he runs.
  From the front and the side they are drawn before everything else on him (the user: "the wings should be the furthest
  thing in the back"), held wide and high enough to show round him. From behind they cover his back, arms and shoulders,
  and only his head, scarf and a sword held out go over them (the user: "it should be shown and not covered here").
  Each wing reaches back and out from his shoulder blade and turns with him; on screen its sideways reach leans toward its
  own side and is widened, so on the diagonals neither wing points at the viewer and shrinks to a spike (the user: "the
  wings should turn correctly and always be sticking out in a natural way"). Side on, both reach back behind him.
  They move all the time (the user: "could they be a bit.. lifelike? not just static"), by springs kept on his frame
  (`wingMotion`): a slow breath that runs out to the tips, the long feathers stirring, a bounce with each stride and a
  tighter fold on the run, a little more open in a fight, a turn throwing the tips out behind it to swing back and
  settle, and every 10 seconds or so, standing still, a slow 3-second stretch (they reach further, the tips rise and the long
  feathers fan) and fold. Opening never changes which way they point, so side on they never swing round edge on.
  Worn, his frame is redrawn 20 times a second at rest instead of 10, so the motion is smooth.
  All of it was then slowed down (the user: "maybe a bit slower").
  A dash shakes 3 or 4 feathers off them (the user: "maybe dashing can make a few feathers fly off?"): `FX.shed` and
  `FX.feather` in `fx/fx.js`, called from `startDash`. Thrown back and up from his shoulders, each slows in the air, rocks
  down from side to side over a faint shadow, lies on the floor a moment and wears away a pixel at a time (about 4 s).
  Filmed in `tools/feather-film.html`.
  They go along with his body (the user: "make sure the wings go along w the body and bend when dashing too"): they tip
  about their root as his shoulders lean (forward in a dash or a lunge, back in the skid; `AB.lean` in pixel/hunter.js
  and jobs/look.js), and the wind of a dash (his real speed, a fast spring) sweeps them back, folds them in and bends
  the tips and long feathers back along the way he goes; stopping, they swing on past and settle. `tools/gear-look.html
  ?rows=dash&back=wing` shows the dash pose at full speed from every side.
  Nothing shows until he owns it.
- Checked: `tools/eschar-fight.html?only=wing` (21 checks; 16.9 s and 8.5 s) and the whole suite (107 checks; the 3 that fail fail the same way
  on the last commit: act 2 and 3 not using every set in the sample, and `examFor` before Thole). Filmed in all directions in
  `tools/eschar/film.html?act=rip`. Not played by hand.

For every boss milestone:

- **Before building:** list the moves of every boss already built and confirm the new one shares no
  signature shape. Gather effect references. Brief each move as warning, impact and aftermath.
- **Done when:** the checklist in `03-bosses.md` section 2.4 is complete, the lint passes, the bot's
  kill time is in the target range, and the fight has been cleared by hand once.
- **Playtest checklist:** five items, at least one of which is "say what you will remember from this
  fight". Do not name the staged moments in the checklist.

### As built (v0.50.0 "Safety Net")

The user (2026-12-05): "catch crashes", "any way to reduce amount of tests? ... just check systems that we made and how they
interact", and "if we can make faster loading on the site, please!"

- **Crash screen** (`js/core/crash.js`, loaded second). Every frame runs through `Crash.guard`; an error in a frame, a timer or
  a file that fails to load stops the game and shows SOMETHING BROKE in the game's own window: the error, where it happened,
  KEEP PLAYING (off if it breaks again within 3 s), COPY REPORT (version, error, place, code lines, browser) and RELOAD. The save
  from before is copied to `gravecaller_save_backup` and the last five reports are kept in `gravecaller_crashes`.
- **The quick check** (`tools/check.html`, run with `bash tools/check.sh`, about 70 s headless). One copy of the game: it starts
  clean; the data fits (icons, recipes, materials, one boss part per piece, range tags, BLUE_NOW, a song per gate and boss); the
  save round-trips and an old save loads; a bot plays every gate's first floor, every boss and Red boss through its entrance and
  phases, every weapon, and everything at once (all memories, a full set, every omen, shadows) on a floor and at a boss; home,
  its windows and the options pages draw. Run it before every push. The older test pages stay for one system in depth.
- **One script for the live site** (`tools/build-site.js`, `.github/workflows/pages.yml`). The live page loaded 164 scripts one
  after another (3.9 s before the title, measured). The workflow joins them into one `game.<hash>.js` for the deployed copy only;
  the repo's `index.html` is unchanged. Needs Pages set to deploy from GitHub Actions. `bash tools/check.sh built` checks the built page.

### As built (v0.51.0 "Catch Your Breath")

The user (2026-12-05): "dash charges is good - some memories could even increase amount of charges", "left click hits do too
much damage - part damage is ok but its actually braindead to hold down left click. maybe we can have a build for that", and
"i want more memories added ... research other similar games".

- **Dash charges** (`DASH` in `player/player.js`). Three charges, one back every 1.2 s (agility takes 0.008 s a point off,
  down to 0.8 s), at least 0.3 s from one dash to the next, and a perfect dodge gives one back. Second Wind is now +1 charge.
  Lit diamonds right of the health bar show them, the one coming back filling up.
- **Light attacks** (`LIGHT_K` in `combat/combat.js`). The light chain of every job deals 70%: holding the button was about
  4 x attack a second against 4.9 for the best chain into a finisher; now about 2.8. Part damage from lights is unchanged
  (`PARTS.lightChain`). Finishers and heavy attacks carry the damage; a light run comes from memories.
- **25 memories** (67 in all), from research into other games' run rewards (Hades and Hades II, Dead Cells, Risk of Rain 2,
  Ravenswatch, Windblown, Absolum, Lost Ark and more): dash charges (Deep Lungs, Quicksilver, Afterimage, Momentum, Clean
  Escape, Catch Breath, Spellstep, Wellspring, Splinter), a light-attack run built on timing (On the Beat counts only a press
  made after the last light landed, never a held button; Flurry, Thousand Cuts, Siphon, Sidestep), statuses with payoffs
  (Falter weakens, Cracked, Doom Mark), Quick Reply, Braced, Knife's Edge, and three with a real cost (Quicksilver, Grudge, Glass
  Blade). **Pairs**: Stormstep (On the Beat + Momentum), Reaper's Due (Doom Mark + Cracked), Cascade (Thousand Cuts + Flurry) are
  offered only while both are held, and then first. Each has its own icon. Numbers in `data/memories.js`, what they do at the
  end of `player/memories.js`.
- The quick check has a section for all of this (91 checks, about 50 s).

### As built (v0.52.0 "Short Fuse")

The user (2026-12-05): "what do you think about timers on bosses for enrage? that way there's an actual threat to being
slow", then "soft enrage is good - and i want a buff/debuff bar too assuming boss buffs itself or has a debuff from the
player. buff/debuff for player too".

- **Soft enrage** (`boss/enrage.js`). Never a wipe. Past the boss's slow target time (`par[1]`; `par[0]` in a Red Gate;
  Eschar 380 s, Rourke 290 s) it is ENRAGED: 15% faster (its whole update runs faster) and 15% harder (every hit on the hunter
  while it is enraged). It grows every 30 s, three times (45%). At twice the start it goes into a FRENZY: 65%, and at most
  0.12 s rest between attacks. Each step has a line across the screen, a ring, a shake and embers that rise off it. The clock
  stops through entrances, staged scenes, held moments and windows. Never in Ashfang's first fight, the lab, the yard, trials
  or the bestiary. A diamond right of the boss bar fills toward it; the mouse over it says when.
- **Buff and debuff rows** (`ui/status.js`). Under the boss bar and over the hunter's health: small pixel marks, gold edge for
  a buff, red for a debuff, darkening from the top as time goes, the last second blinking, stacks as a number, and the mouse
  over one says what it does and how long is left. Boss: Enraged, Wound Up (the old loop-by-loop +10%), and what the hunter put
  on it (Weakened, Slowed, Bleeding, Poisoned, Doom Mark, Cracked, Cuts, Exposed, Slipstream, Tied). Hunter: Opening (after a
  perfect dodge), Bloodrush, Adrenaline, Flurry, Momentum, Deadly Tempo, Howl, Poise, Blossom, and Poisoned (the serpent).
  **New bosses**: their own buffs come from `BOSSES[type].status(b)`, and a new debuff on the hunter is pushed onto
  `STATUS.you`.
- The quick check has a section for both (101 checks, about 40 s).

### As built (v0.52.1 "Show Me")

The user (2026-12-05): "make sure scrolling over them also shows what they do/are. make sure theres a tutorial for
basically everything ... anything important missing would be bad".

- **New tips** (`ui/tutor.js`), each the first time it is met: dash charges, an anchor (and that the portal needs them),
  being shut in a hall, the floor's fire, a fallen hunter's memories, the memory and boon row, the Undertaker, a hazard room,
  a champion (with its trait), buffs and debuffs, enrage, a Red Gate, and Omens in the gate picker. Saves that have played
  already see the new ones too.
- **Under the mouse**: the boss's stagger bar and each part diamond; a champion's bar now shows for every marked one (den
  champions and omen marks too), and the mouse on it says what its trait and powers do.
- Quick check section 10 (107 checks).

### As built (v0.52.2 "What's New")

The user (2026-12-05): "yeah a changelog in game style could be cool".

- **WHAT'S NEW** (`data/changelog.js`, `ui/news.js`): a System window on the title screen, opened by itself the first time a
  new version starts on a save that has played (`G.settings.seenVer`), and from a new WHAT'S NEW button. Each version is a
  heading with its build name; what came since the player last looked is marked NEW; the wheel scrolls it. A line about a
  boss or item the save hasn't met carries a test and stays hidden. **Every new version adds its entry in the same commit**:
  the quick check fails when `CHANGES[0].v` isn't `GAME_VERSION`.

### As built (v0.53.0 "Gilded")

The user (2026-12-05): "rarer memories and a hunter rank card could be cool, yeah lets do that".

- **Gilded memories** (`world/gild.js`). Each offer has a 15% chance (25% in a Red Gate) that one card is GILDED: gold
  frame, numbers half as strong again (`GILD_OF` says how each memory's numbers grow; seven with nothing to raise are never
  gilded). Half the time, if he holds a gildable memory, the gold card is that one instead, and taking it gilds his own.
  `Gild.sync()` applies the numbers to `MEM` each frame when the run's `gild` list changes, and `Gild.preview` shows a
  card's gilded words. Gold frame on the HUD mark, GILDED MEMORY in the status window and the toast.
- **Hunter card** (`ui/card.js`). HUNTER CARD in the System window at home: a Hunter Association licence with his portrait
  (the real rig, breathing), rank in a big diamond coloured by rank, level, path (only once chosen, the user: hidden until Eschar is beaten and a path picked), title, bosses slain, gates cleared,
  shadows and the strongest one, memories found, titles, and his four stats. Counts only, no totals. A licence number is
  made once per save.
- Quick check section 11 (114 checks).

---


### As built (v0.54.0 "Graded")

The user (2026-12-05): "Fight grade is cool, works nicely with the Arise chances - let's add a +1% to all stats for every
S grade fight, +2% for SS, +3% for SSS ... feats but call them challenges ... a talent page (throne) check".

- **Fight grade** (js/boss/grade.js, FGRADE): every gate-boss kill gets D to SSS from its Dominance (S 80, SS 90, SSS 97).
  `s.grades[type]` keeps the best per boss. Each boss's best of S/SS/SSS gives +1/2/3% to health, mana, attack, skill
  power and crit chance (Player.recalc, after gear), counted once per boss so it can't be farmed. This kill's grade
  adds S +5 / SS +10 / SSS +15 to the Arise chance (a GRADE line in ariseOdds). FIGHT AGAIN and the exams give none.
  Shown in a card left of the results, in MASTERY (spread row), on the gate picker, the hunter card and the stat tips.
- **Challenges**: feats are called challenges in every player-facing line (ids and code keep `feats`).
- **Throne audit** (a read-only pass, then checked in the code): fixed Marshal-grade sockets (Hold Fast, Silkstep, Mirror and
  Resonance had no fifth value: NaN downs and damage after a Red kill), Aftercut on cone and spin four-pip heavy attacks
  (it only fired on slams, so never for the Mourncaller's Reaping Order), Launcher on the job Rising moves (GH1, MH1),
  Blink Strike with HOLD TO KEEP ATTACKING off (player.lightDown), Heavy Rhythm telling the two Gravebreakers apart,
  clearer Rolling Edge and Heavy Rhythm text. Weak or overlapping talents (Keen, Whetted, Second Wind vs DEEP LUNGS,
  name clashes) were reported to the user with replacements, not changed.

## 4. The later list

Ideas that are good and not for now. Add to this instead of to the current milestone.

**What comes next (2026-12-03):** the user asked for a plan covering run rewards, Red Gates, a boss rush, a walkable
home, the training yard, one shadow of each type with Dispatch, and an options menu with rebinding. It is
`09-home-runs-red-gates.md`: eight builds, v0.28.0 to v0.35.0. Build 1 (run rewards) is live as v0.28.1. Build 2 (Red Gates,
v0.29.0) and build 3 (options, v0.30.0) are live and wait for the user to play them. Build 4 (the home, v0.31.0), build 5 (shadows and
Dispatch, v0.32.0) and build 6 (the yard and FIGHT AGAIN, v0.33.0) were pushed together on 2026-12-04 (88d393d), followed by the v0.33.1 polish pass (not pushed). The rest are not started.

- A hidden eleventh boss.
- A fourth weapon.
- Shadow mounts.
- Co-op. (Nothing in this plan is built for it. If it is ever wanted, it changes the loop,
  the bosses and the save, and should be its own plan.)
- Gates above S.
- Real recorded sound effects in place of synthesised ones.
- Controller support.
- An endless tower mode built from boss acts.

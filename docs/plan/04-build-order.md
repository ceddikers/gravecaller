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
| M8 | L | Matron Silk, the Silk Hollow | spider | Persistent floor state (web); tethers |
| M9 | M | (Red Gates for bosses 1–3) | | Red Gate rules; C-rank exam; forging the first gear |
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
  v0.16.0 to v0.19.0. **They aren't approved, so ask the user before building either them or milestone 7.**

For every boss milestone:

- **Before building:** list the moves of every boss already built and confirm the new one shares no
  signature shape. Gather effect references. Brief each move as warning, impact and aftermath.
- **Done when:** the checklist in `03-bosses.md` section 2.4 is complete, the lint passes, the bot's
  kill time is in the target range, and the fight has been cleared by hand once.
- **Playtest checklist:** five items, at least one of which is "say what you will remember from this
  fight". Do not name the staged moments in the checklist.

---

## 4. The later list

Ideas that are good and not for now. Add to this instead of to the current milestone.

- A hidden eleventh boss.
- A fourth weapon.
- Shadow mounts.
- Co-op. (Nothing in this plan is built for it. If it is ever wanted, it changes the loop,
  the bosses and the save, and should be its own plan.)
- Gates above S.
- Real recorded sound effects in place of synthesised ones.
- Controller support.
- An endless tower mode built from boss acts.

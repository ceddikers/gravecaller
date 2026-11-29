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

**Checkpoint.** Decide here whether the core is fun enough to build nine more bosses on.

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
